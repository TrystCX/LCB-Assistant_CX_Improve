import { HunterBase } from "./HunterBase.mjs";
import { gridRangeNodes } from "./grid-ranges.mjs";
import {
  TACTICAL_INFINITY,
  buildTacticalMap,
  playerOneStepTargets,
  predictPlayerIntent,
} from "./tactical-ai.mjs";

const INFINITY_DIST = TACTICAL_INFINITY;
const CONTACT_WIN_BONUS = 80000;
const SIGNAL_WIN_BONUS = 75000;
const DEFAULT_SEARCH_DEPTH = 4;

/**
 * 计算 Voronoi 安全逃生领地（保留导出以兼容既有测试与调用方）：
 * 从 AMa-10 所在格出发（禁止穿过玩家所在格），仅扩展 AMa-10 严格比玩家更先到达的节点。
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

/**
 * 计算玩家在不落脚 AMa-10 所在格的前提下，最少需要几回合（含空地连穿与曲折密道）
 * 才能重新回到 AMa-10 的 13 格信号维系区（manhattan <= 2）。
 */
function turnsToReenterSignal(tmap, amaId, playerId, playerStepsCache, maxTurns = 4) {
  if (tmap.inManhattanRange(amaId, playerId, 2)) return 0;
  const effAma = tmap.effectiveId(amaId);
  const blocked = new Set([amaId, effAma]);
  const seen = new Set([playerId]);
  let frontier = [playerId];

  for (let turn = 1; turn <= maxTurns; turn += 1) {
    const nextFrontier = [];
    for (const cur of frontier) {
      let reachable = playerStepsCache.get(cur);
      if (!reachable) {
        reachable = playerOneStepTargets(tmap, cur, { respectFirewall: true });
        playerStepsCache.set(cur, reachable);
      }
      for (const nextId of reachable) {
        if (blocked.has(nextId) || seen.has(nextId)) continue;
        if (tmap.inManhattanRange(amaId, nextId, 2)) return turn;
        seen.add(nextId);
        nextFrontier.push(nextId);
      }
    }
    if (!nextFrontier.length) return maxTurns + 2;
    frontier = nextFrontier;
  }
  return maxTurns + 1;
}

/**
 * 远距离曲折密道弹射跳板引力：
 * 若某密道对 (E, P) 物理跨度足够大（span >= 3），AMa-10 严格比玩家更先到 E，
 * 且传送到 P 后物理坐标远离玩家、有活路，则给予强引力引导 AMa-10 主动奔向 E，
 * 打破 2 步搜索视野盲区。
 */
function computePortalSlingshotBonus(tmap, amaId, playerId) {
  if (!tmap.portalPair.size) return 0;
  let bestBonus = 0;
  const amaDistMap = tmap.distancesFrom(amaId);
  const playerDistMap = tmap.distancesFrom(playerId);

  for (const [entryId, exitId] of tmap.portalPair.entries()) {
    const span = tmap.manhattanDist(entryId, exitId);
    if (span < 3) continue;

    const dAmaE = amaDistMap.get(entryId) ?? INFINITY_DIST;
    const dPlayerE = playerDistMap.get(entryId) ?? INFINITY_DIST;
    if (dAmaE >= INFINITY_DIST || dAmaE >= dPlayerE) continue;

    const exitManhattan = tmap.manhattanDist(exitId, playerId);
    const dPlayerP = playerDistMap.get(exitId) ?? INFINITY_DIST;
    const exitDeg = tmap.effectiveDegree(exitId);
    // 对端必须在 13 格范围之外、且玩家至少 2 步才能到达对端、且对端有活路
    if (exitManhattan < 3 || dPlayerP < 2 || exitDeg < 1) continue;

    const bonus = (span * 75 + Math.min(exitManhattan, 10) * 50) / (1 + dAmaE * 0.5);
    if (bonus > bestBonus) bestBonus = bonus;
  }
  return bestBonus;
}

function evaluateState(tmap, amaId, playerId, streak, plyFromRoot, meta) {
  const effAma = tmap.effectiveId(amaId);
  const effPlayer = tmap.effectiveId(playerId);
  // 玩家停在 AMa-10 同格意味着触发追猎 = AMa-10 胜利
  if (effAma === effPlayer || amaId === playerId) {
    return CONTACT_WIN_BONUS - plyFromRoot * 3000;
  }

  // 1) 信号追回回合数评分（直接衡量甩出 13 格的杀伤力）
  const reenterTurns = turnsToReenterSignal(tmap, amaId, playerId, meta.playerStepsCache, 4);
  let signalScore = 0;
  if (reenterTurns === 1) signalScore = 180;
  else if (reenterTurns === 2) signalScore = 1200;
  else if (reenterTurns >= 3) signalScore = 2600;
  if (streak >= 1 && reenterTurns >= 2 && !tmap.isExit(playerId)) {
    signalScore += 45000 - plyFromRoot * 2000;
  } else if (reenterTurns === 0 && streak >= 1) {
    // 已有 1/2 计数时，能保持在范围外就尽量别让玩家轻松重置
    signalScore -= 180;
  }

  // 2) 物理坐标甩开距离（不被双向密道压缩成假近距离）
  const physicalManhattan = Math.min(tmap.manhattanDist(amaId, playerId), 14);
  const coordEuclidean = Math.min(tmap.coordDist(amaId, playerId), 14);
  const rawGraphDist = tmap.dist(amaId, playerId);
  const graphDist = rawGraphDist >= INFINITY_DIST ? 12 : Math.min(rawGraphDist, 12);

  // 3) 远距离曲折密道弹射跳板引力 & 坏密道风险规避
  const slingshotBonus = computePortalSlingshotBonus(tmap, amaId, playerId);
  let badPortalPenalty = 0;
  if (tmap.portalPair.has(amaId)) {
    const pair = tmap.portalPair.get(amaId);
    // 仅当对端就在玩家脚边 / 1 步可反钻贴脸且物理上未甩开时扣风险分
    if ((pair === playerId || tmap.dist(pair, playerId) <= 1) && physicalManhattan < 3) {
      badPortalPenalty = 260;
    }
  }
  const playerPortalPair = tmap.portalPair.get(playerId);
  if (playerPortalPair && tmap.manhattanDist(amaId, playerPortalPair) <= 2 && physicalManhattan < 4) {
    badPortalPenalty += 120;
  }

  // 4) 环路灵活度与卡位压迫（玩家不敢踩 AMa-10，减少玩家合法安全落点 = 强压迫）
  const effectiveDeg = tmap.effectiveDegree(amaId);
  const inTwoCore = tmap.twoCore.has(amaId) || tmap.twoCore.has(effAma);
  const leafBonus = Math.min(tmap.leafDepth.get(amaId) ?? 0, 5) * 6;
  const territory = computeSafeTerritory(tmap, amaId, playerId);

  let playerReach = meta.playerStepsCache.get(playerId);
  if (!playerReach) {
    playerReach = playerOneStepTargets(tmap, playerId, { respectFirewall: true });
    meta.playerStepsCache.set(playerId, playerReach);
  }
  const playerSafeOptions = playerReach.filter((id) => id !== amaId && tmap.effectiveId(id) !== effAma);
  const bodyBlockBonus = Math.max(0, 6 - playerSafeOptions.length) * 35;

  // 5) AP 与出口/战斗资源牵制
  let apTacticalBonus = 0;
  if (meta.intent.farmDesire >= 0.5 && meta.farmAnchorIds.length) {
    const minFarmDist = Math.min(...meta.farmAnchorIds.map((id) => {
      const fd = tmap.manhattanDist(amaId, id);
      return fd >= INFINITY_DIST ? 12 : fd;
    }));
    apTacticalBonus += Math.min(minFarmDist, 8) * 30 * meta.intent.farmDesire;
  }
  if (meta.intent.exitUrgency >= 0.6 && meta.exitAnchorIds.length) {
    const minExitDist = Math.min(...meta.exitAnchorIds.map((id) => {
      const ed = tmap.dist(amaId, id);
      return ed >= INFINITY_DIST ? 10 : ed;
    }));
    apTacticalBonus += (tmap.isExit(amaId) ? -140 : Math.min(minExitDist, 5) * 18) * meta.intent.exitUrgency;
  }

  return (
    signalScore +
    slingshotBonus +
    physicalManhattan * 45 +
    coordEuclidean * 20 +
    graphDist * 18 +
    territory.count * 12 +
    territory.liveCount * 10 +
    (inTwoCore ? 55 : 0) +
    leafBonus +
    (effectiveDeg <= 1 ? -45 : Math.min(effectiveDeg, 4) * 14) +
    bodyBlockBonus +
    apTacticalBonus -
    badPortalPenalty
  );
}

/**
 * 4-ply Alpha-Beta Minimax 追逃博弈选步（胜负已翻正）：
 * - AMa-10 自身仍禁止主动踩入玩家当前格（避免开局贴脸秒杀）
 * - 推演玩家回合时：玩家被迫落到 AMa-10 同格或连续 2 回合脱离 13 格均视为 AMa-10 胜
 * - 引入 signalReenterTurns 与远距离曲折密道弹射跳板引力，主动甩爆信号区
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
          - (action.landing === lastId ? 24 : 0)
          - (action.landing === prevId ? 10 : 0),
      }))
      .sort((a, b) => b.score - a.score || a.action.landing.localeCompare(b.action.landing))[0].action;
  }

  // 红线：AMa-10 自身不主动踩玩家当前格
  const effPlayer = tmap.effectiveId(playerId);
  const safeActions = actions.filter((action) => action.landing !== playerId && tmap.effectiveId(action.landing) !== effPlayer);
  const rootActions = safeActions.length ? safeActions : actions;

  if (rootActions.length === 1) return rootActions[0];

  const intent = predictPlayerIntent(tmap, context, { playerId });
  const playerStepsCache = new Map();
  const initialStreak = Number(memory.ama10OutOfRangeStreak || 0);
  const meta = {
    outOfRangeStreak: initialStreak,
    intent,
    farmAnchorIds: intent.priorityFarmNodes.slice(0, 4).map((item) => item.id),
    exitAnchorIds: intent.priorityExitNodes.slice(0, 2).map((item) => item.id),
    playerStepsCache,
  };

  // 若脱离计数已经为 1，优先检查能否一步打出不可追回的 13 格断联绝杀（包括主动钻密道）
  if (initialStreak >= 1) {
    const instantKillActions = rootActions.filter((action) => {
      if (tmap.inManhattanRange(action.landing, playerId, 2)) return false;
      return turnsToReenterSignal(tmap, action.landing, playerId, playerStepsCache, 2) >= 2;
    });
    if (instantKillActions.length === 1) return instantKillActions[0];
    if (instantKillActions.length > 1) {
      return instantKillActions
        .map((action) => ({
          action,
          score: evaluateState(tmap, action.landing, playerId, initialStreak, 1, meta)
            - (action.landing === lastId ? 24 : 0)
            - (action.landing === prevId ? 10 : 0),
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
    const effAma = tmap.effectiveId(amaId);
    const branches = [...reachable, curPlayerId];
    // 玩家作为极小化方优先选：不撞 AMa-10、能进 13 格信号区、物理距离更近的分支
    return branches
      .map((landing) => {
        const hitAma = landing === amaId || tmap.effectiveId(landing) === effAma;
        const inSignal = tmap.inManhattanRange(amaId, landing, 2);
        const rank = (hitAma ? 1000 : 0) + (inSignal ? 0 : 100) + tmap.manhattanDist(landing, amaId);
        return { landing, hitAma, rank };
      })
      .sort((a, b) => a.rank - b.rank || a.landing.localeCompare(b.landing))
      .slice(0, 7);
  };

  function minimax(amaId, curPlayerId, streak, remainingDepth, maximizing, alpha, beta, ply) {
    if (remainingDepth <= 0) {
      return evaluateState(tmap, amaId, curPlayerId, streak, ply, meta);
    }

    if (maximizing) {
      const candidates = tmap.stepNeighbors(amaId);
      if (!candidates.length) return evaluateState(tmap, amaId, curPlayerId, streak, ply, meta);
      const effCurPlayer = tmap.effectiveId(curPlayerId);
      const nonLethal = candidates.filter((c) => c.landing !== curPlayerId && tmap.effectiveId(c.landing) !== effCurPlayer);
      const ordered = (nonLethal.length ? nonLethal : candidates)
        .map((c) => ({ landing: c.landing, d: tmap.manhattanDist(c.landing, curPlayerId) }))
        .sort((a, b) => b.d - a.d || a.landing.localeCompare(b.landing));

      let best = -Infinity;
      for (const item of ordered) {
        const score = minimax(item.landing, curPlayerId, streak, remainingDepth - 1, false, alpha, beta, ply + 1);
        if (score > best) best = score;
        if (best > alpha) alpha = best;
        if (beta <= alpha) break;
      }
      return best;
    }

    // 玩家回合：玩家踩 AMa-10 或连续 2 回合脱离 13 格（非出口）→ AMa-10 胜
    const ordered = getPlayerBranches(curPlayerId, amaId);
    let best = Infinity;
    for (const item of ordered) {
      let score;
      if (item.hitAma) {
        score = CONTACT_WIN_BONUS - (ply + 1) * 3000;
      } else {
        const nextStreak = tmap.inManhattanRange(amaId, item.landing, 2) ? 0 : streak + 1;
        if (nextStreak >= 2 && !tmap.isExit(item.landing)) {
          score = SIGNAL_WIN_BONUS - (ply + 1) * 3000;
        } else {
          score = minimax(amaId, item.landing, nextStreak, remainingDepth - 1, true, alpha, beta, ply + 1);
        }
      }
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
    .map((action) => ({ action, d: tmap.manhattanDist(action.landing, playerId) }))
    .sort((a, b) => b.d - a.d || a.action.landing.localeCompare(b.action.landing));

  for (const { action } of orderedRoot) {
    let score = minimax(action.landing, playerId, initialStreak, Math.max(0, depth - 1), false, alpha, beta, 1);
    if (lastId && action.landing === lastId) score -= 24;
    if (prevId && action.landing === prevId) score -= 10;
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
