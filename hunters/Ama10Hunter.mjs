import { HunterBase } from "./HunterBase.mjs";
import { gridRangeNodes } from "./grid-ranges.mjs";
import {
  TACTICAL_INFINITY,
  buildTacticalMap,
  playerOneStepTargets,
  predictPlayerIntent,
} from "./tactical-ai.mjs";

const INFINITY_DIST = TACTICAL_INFINITY;
const CATCH_PENALTY = -100000;
const OUT_OF_RANGE_KILL_BONUS = 55000;
const STUCK_PENALTY = -4000;
const DEFAULT_SEARCH_DEPTH = 4;

/**
 * 计算 Voronoi 安全逃生领地：
 * 从 AMa-10 所在格出发（禁止穿过玩家所在格），仅扩展 AMa-10 严格比玩家更先到达的节点。
 * 死胡同口袋虽然距离远，但安全领地和活路节点极少；主干道/环路领地大，会自然胜出。
 */
export function computeSafeTerritory(tmap, amaId, playerId) {
  if (!tmap.byId.has(amaId) || amaId === playerId) {
    return { count: 0, liveCount: 0, maxDistFromPlayer: 0 };
  }
  const playerDist = tmap.distancesFrom(playerId);
  const amaDist = new Map([[amaId, 0]]);
  const queue = [amaId];
  let head = 0;
  let count = 0;
  let liveCount = 0;
  let maxDistFromPlayer = 0;

  while (head < queue.length) {
    const current = queue[head++];
    const dAma = amaDist.get(current);
    const dPlayer = playerDist.get(current) ?? INFINITY_DIST;
    if (dAma >= dPlayer && current !== amaId) continue;

    count += 1;
    if (tmap.effectiveDegree(current) >= 2) liveCount += 1;
    if (dPlayer < INFINITY_DIST && dPlayer > maxDistFromPlayer) maxDistFromPlayer = dPlayer;

    for (const action of tmap.stepNeighbors(current)) {
      const next = action.landing;
      if (next === playerId || amaDist.has(next)) continue;
      const nextPlayerDist = playerDist.get(next) ?? INFINITY_DIST;
      if (dAma + 1 >= nextPlayerDist) continue;
      amaDist.set(next, dAma + 1);
      queue.push(next);
    }
  }

  return { count, liveCount, maxDistFromPlayer };
}

function canPlayerReachArtilleryInOneStep(tmap, amaId, playerId, playerStepsCache) {
  if (tmap.inManhattanRange(amaId, playerId, 2)) return true;
  let nextTargets = playerStepsCache.get(playerId);
  if (!nextTargets) {
    nextTargets = playerOneStepTargets(tmap, playerId, { respectFirewall: true });
    playerStepsCache.set(playerId, nextTargets);
  }
  return nextTargets.some((nextId) => !tmap.isExit(nextId) && tmap.inManhattanRange(amaId, nextId, 2));
}

function evaluateState(tmap, amaId, playerId, plyFromRoot, meta) {
  const effAma = tmap.effectiveId(amaId);
  const effPlayer = tmap.effectiveId(playerId);
  if (effAma === effPlayer || amaId === playerId) {
    return CATCH_PENALTY + plyFromRoot * 5000;
  }

  const rawDist = tmap.dist(amaId, playerId);
  const d = rawDist >= INFINITY_DIST ? 20 : rawDist;
  const territory = computeSafeTerritory(tmap, amaId, playerId);
  const actions = tmap.stepNeighbors(amaId);
  let escapeExits = 0;
  for (const action of actions) {
    if (action.landing === playerId || tmap.effectiveId(action.landing) === effPlayer) continue;
    if (tmap.dist(action.landing, playerId) >= rawDist) escapeExits += 1;
  }

  const effectiveDeg = actions.length;
  const inTwoCore = tmap.twoCore.has(amaId) || tmap.twoCore.has(effAma);
  const leafBonus = Math.min(tmap.leafDepth.get(amaId) ?? 0, 5) * 6;
  const coordEuclidean = tmap.coordDist(amaId, playerId);
  const outOfRange = !tmap.inManhattanRange(amaId, playerId, 2);
  const artilleryOutBonus = outOfRange ? (meta.outOfRangeStreak >= 1 ? 360 : 260) : 0;

  // 若脱离计数已为 1，走出范围且玩家无法在 1 步（非出口逃层）追回 13 格内 → 断联绝杀！
  let signalKillBonus = 0;
  if (outOfRange && meta.outOfRangeStreak >= 1) {
    const canReenter = canPlayerReachArtilleryInOneStep(tmap, amaId, playerId, meta.playerStepsCache);
    if (!canReenter) {
      signalKillBonus = OUT_OF_RANGE_KILL_BONUS - plyFromRoot * 2000;
    }
  } else if (outOfRange && meta.outOfRangeStreak === 0) {
    if (!canPlayerReachArtilleryInOneStep(tmap, amaId, playerId, meta.playerStepsCache)) {
      signalKillBonus = 480;
    }
  }

  // 曲折密道双向风险评估：惩罚停在玩家可一步钻密道贴脸的危险格
  let portalRiskPenalty = 0;
  const playerPortalPair = tmap.portalPair.get(playerId);
  if (playerPortalPair && tmap.dist(amaId, playerPortalPair) <= 1) {
    portalRiskPenalty = 110;
  } else if (tmap.portalPair.has(amaId)) {
    const pair = tmap.portalPair.get(amaId);
    if (pair === playerId || tmap.dist(pair, playerId) <= 1) portalRiskPenalty = 90;
  }

  // AP 与出口/战斗资源牵制：
  // - 高 AP：优先远离高价值战斗集群，迫使玩家在“弃发育保信号”和“吃追猎”之间两难
  // - 低 AP：避开玩家冲向出口的主线方向，防止被顺路夹死
  let apTacticalBonus = 0;
  if (meta.intent.farmDesire >= 0.5 && meta.farmAnchorIds.length) {
    const minFarmDist = Math.min(...meta.farmAnchorIds.map((id) => {
      const fd = tmap.dist(amaId, id);
      return fd >= INFINITY_DIST ? 12 : fd;
    }));
    apTacticalBonus += Math.min(minFarmDist, 8) * 32 * meta.intent.farmDesire;
  }
  if (meta.intent.exitUrgency >= 0.6 && meta.exitAnchorIds.length) {
    const minExitDist = Math.min(...meta.exitAnchorIds.map((id) => {
      const ed = tmap.dist(amaId, id);
      return ed >= INFINITY_DIST ? 10 : ed;
    }));
    // 不在出口格贴脸等玩家撞，保持在侧翼环路牵制
    apTacticalBonus += (tmap.isExit(amaId) ? -140 : Math.min(minExitDist, 5) * 20) * meta.intent.exitUrgency;
  }

  return (
    signalKillBonus +
    territory.count * 42 +
    territory.liveCount * 28 +
    territory.maxDistFromPlayer * 18 +
    Math.min(d, 15) * 55 +
    coordEuclidean * 16 +
    (inTwoCore ? 90 : 0) +
    leafBonus +
    (effectiveDeg <= 1 ? -140 : Math.min(effectiveDeg, 4) * 18) +
    escapeExits * 35 +
    artilleryOutBonus +
    apTacticalBonus -
    portalRiskPenalty +
    (rawDist <= 1 && escapeExits === 0 ? STUCK_PENALTY : 0)
  );
}

/**
 * 4-ply Alpha-Beta Minimax 追逃博弈选步：
 * - 支持断联绝杀（outOfRangeStreak >= 1 时打出不可追回的 13 格断联）
 * - 支持玩家真实一步可达（含空地连穿与曲折密道）
 * - 支持 AP 与出口/战斗资源反向牵制
 * - 支持近 2 步短记忆轻微衰减去震荡
 */
export function chooseEvasionMove(context = {}, fromId = null, playerId = null, lastNodeId = null, depth = DEFAULT_SEARCH_DEPTH) {
  const tmap = buildTacticalMap(context);
  if (!fromId || !tmap.byId.has(fromId)) return null;
  const actions = tmap.stepNeighbors(fromId);
  if (!actions.length) return null;

  const memory = context.memory && typeof context.memory === "object" ? context.memory : {};
  const recentNodes = Array.isArray(memory.ama10RecentNodes) ? memory.ama10RecentNodes : [];
  const lastId = lastNodeId || recentNodes.at(-1) || memory.ama10LastNodeId || null;
  const prevId = recentNodes.length >= 2 ? recentNodes.at(-2) : null;

  if (!playerId || !tmap.byId.has(playerId)) {
    return actions
      .map((action) => ({
        action,
        score: (tmap.twoCore.has(action.landing) ? 90 : 0)
          + tmap.effectiveDegree(action.landing) * 20
          - (action.landing === lastId ? 18 : 0)
          - (action.landing === prevId ? 9 : 0),
      }))
      .sort((a, b) => b.score - a.score || a.action.landing.localeCompare(b.action.landing))[0].action;
  }

  const effPlayer = tmap.effectiveId(playerId);
  const safeActions = actions.filter((action) => action.landing !== playerId && tmap.effectiveId(action.landing) !== effPlayer);
  const rootActions = safeActions.length ? safeActions : actions;

  if (rootActions.length === 1) return rootActions[0];

  const intent = predictPlayerIntent(tmap, context, { playerId });
  const playerStepsCache = new Map();
  const meta = {
    outOfRangeStreak: Number(memory.ama10OutOfRangeStreak || 0),
    intent,
    farmAnchorIds: intent.priorityFarmNodes.slice(0, 4).map((item) => item.id),
    exitAnchorIds: intent.priorityExitNodes.slice(0, 2).map((item) => item.id),
    playerStepsCache,
  };

  // 如果脱离计数已经为 1，先快速检查是否存在一步即可打出“不可追回断联绝杀”的动作（包括主动钻密道）
  if (meta.outOfRangeStreak >= 1) {
    const instantKillActions = rootActions.filter((action) => {
      if (tmap.inManhattanRange(action.landing, playerId, 2)) return false;
      return !canPlayerReachArtilleryInOneStep(tmap, action.landing, playerId, playerStepsCache);
    });
    if (instantKillActions.length === 1) return instantKillActions[0];
    if (instantKillActions.length > 1) {
      return instantKillActions
        .map((action) => ({
          action,
          score: evaluateState(tmap, action.landing, playerId, 1, meta)
            - (action.landing === lastId ? 18 : 0)
            - (action.landing === prevId ? 9 : 0),
        }))
        .sort((a, b) => b.score - a.score || a.action.landing.localeCompare(b.action.landing))[0].action;
    }
  }

  const getPlayerBranches = (curPlayerId, amaId) => {
    let reachable = playerStepsCache.get(curPlayerId);
    if (!reachable) {
      reachable = playerOneStepTargets(tmap, curPlayerId, { respectFirewall: true });
      playerStepsCache.set(curPlayerId, reachable);
    }
    const branches = [...reachable, curPlayerId];
    // 限制每层最多展开前 8 个最具威胁（最靠近 AMa-10）的玩家分支，兼顾空地连穿防突脸与 <20ms 性能
    return branches
      .map((landing) => ({ landing, d: tmap.dist(landing, amaId) }))
      .sort((a, b) => a.d - b.d || a.landing.localeCompare(b.landing))
      .slice(0, 8);
  };

  function minimax(amaId, curPlayerId, remainingDepth, maximizing, alpha, beta, ply) {
    if (amaId === curPlayerId || tmap.effectiveId(amaId) === tmap.effectiveId(curPlayerId)) {
      return CATCH_PENALTY + ply * 5000;
    }
    if (remainingDepth <= 0) {
      return evaluateState(tmap, amaId, curPlayerId, ply, meta);
    }

    if (maximizing) {
      const candidates = tmap.stepNeighbors(amaId);
      if (!candidates.length) return evaluateState(tmap, amaId, curPlayerId, ply, meta);
      const effCurPlayer = tmap.effectiveId(curPlayerId);
      const nonLethal = candidates.filter((c) => c.landing !== curPlayerId && tmap.effectiveId(c.landing) !== effCurPlayer);
      const ordered = (nonLethal.length ? nonLethal : candidates)
        .map((c) => ({ landing: c.landing, d: tmap.dist(c.landing, curPlayerId) }))
        .sort((a, b) => b.d - a.d || a.landing.localeCompare(b.landing));

      let best = -Infinity;
      for (const item of ordered) {
        const score = minimax(item.landing, curPlayerId, remainingDepth - 1, false, alpha, beta, ply + 1);
        if (score > best) best = score;
        if (best > alpha) alpha = best;
        if (beta <= alpha) break;
      }
      return best;
    }

    const ordered = getPlayerBranches(curPlayerId, amaId);
    let best = Infinity;
    for (const item of ordered) {
      const score = minimax(amaId, item.landing, remainingDepth - 1, true, alpha, beta, ply + 1);
      if (score < best) best = score;
      if (best < beta) beta = best;
      if (beta <= alpha) break;
    }
    return best;
  }

  let bestAction = rootActions[0];
  let bestScore = -Infinity;
  let alpha = -Infinity;
  const beta = Infinity;

  const orderedRoot = rootActions
    .map((action) => ({ action, d: tmap.dist(action.landing, playerId) }))
    .sort((a, b) => b.d - a.d || a.action.landing.localeCompare(b.action.landing));

  for (const { action } of orderedRoot) {
    let score = minimax(action.landing, playerId, Math.max(0, depth - 1), false, alpha, beta, 1);
    if (lastId && action.landing === lastId) score -= 18;
    if (prevId && action.landing === prevId) score -= 9;
    if (score > bestScore || (score === bestScore && action.landing.localeCompare(bestAction.landing) < 0)) {
      bestScore = score;
      bestAction = action;
    }
    if (score > alpha) alpha = score;
  }

  return bestAction;
}

export class Ama10Hunter extends HunterBase {
  get id() { return "ama10"; }
  get code() { return "A-17"; }
  get name() { return "AMa-10"; }
  get description() {
    return "初始部署在距离玩家最近的节点。每回合由 AMa-10 先沿路线移动1格（主动规避围困并持续远离玩家），随后玩家行动；自身周围12格（含自身共13格）为信号维系区，若玩家连续2回合行动结束时位于范围之外，或与 AMa-10 处于同一节点，均触发追猎。";
  }
  get color() { return "cyan"; }

  spawnPosition(context = {}) {
    const tmap = buildTacticalMap(context);
    const player = context.player;
    if (!tmap.nodes.length) return super.spawnPosition(context);
    const effPlayer = player ? tmap.effectiveId(player) : null;
    const candidates = tmap.nodes.filter((node) => node.id !== player && (!effPlayer || tmap.effectiveId(node.id) !== effPlayer));
    if (!candidates.length) return super.spawnPosition(context);

    const playerNode = player ? tmap.byId.get(effPlayer) || tmap.byId.get(player) : null;
    const distFromPlayer = player ? tmap.distancesFrom(player) : new Map();

    candidates.sort((a, b) => {
      const da = distFromPlayer.get(a.id) ?? INFINITY_DIST;
      const db = distFromPlayer.get(b.id) ?? INFINITY_DIST;
      if (da !== db) return da - db;
      if (playerNode) {
        const ca = Math.hypot(Number(a.row ?? 0) - Number(playerNode.row ?? 0), Number(a.column ?? 0) - Number(playerNode.column ?? 0));
        const cb = Math.hypot(Number(b.row ?? 0) - Number(playerNode.row ?? 0), Number(b.column ?? 0) - Number(playerNode.column ?? 0));
        if (Math.abs(ca - cb) > 1e-9) return ca - cb;
      }
      return Number(a.row ?? 0) - Number(b.row ?? 0)
        || Number(a.column ?? 0) - Number(b.column ?? 0)
        || String(a.id).localeCompare(String(b.id));
    });

    return candidates[0]?.id || super.spawnPosition(context);
  }

  artilleryRangeNodeIds(context = {}, hunterPos = this.position) {
    const nodes = Array.isArray(context.nodes) ? context.nodes : [];
    const effective = this.twistedDestination(context, hunterPos) || hunterPos;
    if (!effective) return [];
    return gridRangeNodes(nodes, effective, 12, { includeCenter: true }).map((node) => node.id);
  }

  isPlayerInArtilleryRange(context = {}, hunterPos = this.position) {
    const player = context.player;
    if (!player || !hunterPos) return false;
    const effPlayer = this.twistedDestination(context, player) || player;
    const rangeIds = this.artilleryRangeNodeIds(context, hunterPos);
    return rangeIds.includes(player) || rangeIds.includes(effPlayer);
  }

  move(movementContext = {}, attackContext = movementContext) {
    if (movementContext.skipMovement) return [];
    const currentPos = Object.prototype.hasOwnProperty.call(movementContext, "hunter")
      ? movementContext.hunter
      : this.position;
    if (!currentPos) return [];

    const realPlayer = attackContext?.player ?? movementContext.player;
    const effHunter = this.twistedDestination(movementContext, currentPos) || currentPos;
    const effRealPlayer = realPlayer ? (this.twistedDestination(movementContext, realPlayer) || realPlayer) : null;

    // 已经与玩家同格时触发接触追猎，本回合不再逃离
    if (effRealPlayer && effHunter === effRealPlayer) return [];

    const memory = movementContext.memory && typeof movementContext.memory === "object" ? movementContext.memory : {};
    const recordRecent = (nodeId) => {
      if (!movementContext.memory || typeof movementContext.memory !== "object") return;
      memory.ama10LastNodeId = nodeId;
      const recent = Array.isArray(memory.ama10RecentNodes) ? [...memory.ama10RecentNodes] : [];
      recent.push(nodeId);
      if (recent.length > 2) recent.splice(0, recent.length - 2);
      memory.ama10RecentNodes = recent;
    };

    // 受到“本能的召唤（诱饵）”影响时，朝诱饵方向移动 1 步
    const isLured = Boolean(movementContext.player && attackContext?.player && movementContext.player !== attackContext.player);
    if (isLured) {
      const lureMoves = super.move({ ...movementContext, hunter: currentPos, moveBudget: 1 });
      if (lureMoves.length) recordRecent(currentPos);
      return lureMoves;
    }

    const chosen = chooseEvasionMove(movementContext, currentPos, realPlayer, memory.ama10LastNodeId || null);
    if (!chosen) return [];

    recordRecent(currentPos);
    return [{ type: "move", from: currentPos, to: chosen.moveTo, mode: chosen.mode, consumeMove: true }];
  }

  settlePlayerTurn(context = {}) {
    const currentPos = Object.prototype.hasOwnProperty.call(context, "hunter") ? context.hunter : this.position;
    const player = context.player;
    if (!currentPos || !player) return [];

    const memory = context.memory && typeof context.memory === "object" ? context.memory : {};
    const turn = Number(context.turn ?? this.steps ?? 0);
    const rangeIds = this.artilleryRangeNodeIds(context, currentPos);
    const effPlayer = this.twistedDestination(context, player) || player;
    const inRange = rangeIds.includes(player) || rangeIds.includes(effPlayer);

    // 幂等防护：同一回合重复调用不重复累加脱离计数
    if (Number.isFinite(turn) && turn > 0 && Number(memory.ama10SettledTurn) === turn) {
      const streak = Number(memory.ama10OutOfRangeStreak || 0);
      return streak >= 2
        ? [{ type: "attack", kind: "pursuit", target: player, trigger: "ama10-out-of-range", animation: "skill_begin" }]
        : [];
    }

    memory.ama10RangeNodeIds = rangeIds;
    memory.ama10SettledTurn = turn;

    if (inRange) {
      memory.ama10OutOfRangeStreak = 0;
      return [];
    }

    const nextStreak = Number(memory.ama10OutOfRangeStreak || 0) + 1;
    memory.ama10OutOfRangeStreak = nextStreak;
    if (nextStreak >= 2) {
      return [{ type: "attack", kind: "pursuit", target: player, trigger: "ama10-out-of-range", animation: "skill_begin" }];
    }
    return [];
  }

  attack(context = {}) {
    const contact = super.attack(context);
    if (contact.length) {
      return contact.map((command) => ({ ...command, animation: "attack" }));
    }
    if (!context.afterPlayerTurn) return [];
    return this.settlePlayerTurn(context);
  }
}
