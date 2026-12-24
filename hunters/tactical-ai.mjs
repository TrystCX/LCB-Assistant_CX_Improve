import { NODE_RECOGNITION_CONFIG } from "../recognition/node-matcher.mjs";
import { firewallBlocksMove } from "./firewall.mjs";

export const TACTICAL_INFINITY = 1e6;
const RESOURCE_VALUE_TABLE = Object.freeze({
  battle_elite: 1.0,
  resident: 0.9,
  duel: 0.9,
  battle: 0.85,
  battle_normal: 0.85,
  unknown_fierce: 0.85,
  secret_shop: 0.7,
  wish: 0.7,
  wonderland: 0.7,
  shop: 0.6,
  event: 0.35,
  incident: 0.35,
  scout: 0.35,
  loss_gain: 0.35,
  rest: 0.2,
  light: 0.2,
  emergency_aid: 0.2,
  empty: 0,
  unknown: 0,
  unknown_occult: 0.25,
  final: 0,
  exit_path: 0,
  fate: 0,
  battle_boss: 0.8,
  portal: 0,
  door: 0,
});

const NODE_TYPE_BY_LABEL = new Map(
  NODE_RECOGNITION_CONFIG.templates.flatMap(({ displayName, aliases, semanticType }) =>
    [displayName, ...(aliases || [])].map((name) => [String(name || "").trim(), semanticType]),
  ),
);
NODE_TYPE_BY_LABEL.set("林间空地", "empty").set("空节点", "empty").set("险路尽头", "final").set("险路小径", "exit_path");

const NODE_TYPE_BY_ASSET = new Map(
  NODE_RECOGNITION_CONFIG.templates
    .filter(({ assetKey }) => assetKey)
    .map(({ assetKey, semanticType }) => [assetKey, semanticType]),
);

const COMBAT_TYPES = new Set([
  "battle",
  "battle_normal",
  "battle_elite",
  "battle_boss",
  "dangerous_enemy",
  "unknown_fierce",
  "resident",
  "duel",
]);

export function isWalkableNode(node) {
  return Boolean(node?.id) && node.disabled !== true && node.blocked !== true;
}

export function isLuredContext(movementContext, attackContext) {
  return Boolean(
    movementContext?.player
      && attackContext?.player
      && movementContext.player !== attackContext.player,
  );
}

export function hasGraphContext(context) {
  return Array.isArray(context?.nodes) && context.nodes.length > 0 && Array.isArray(context?.edges);
}

function resolveSemanticType(node, context = {}) {
  const convertedShops = new Set(context.memory?.artifactShopNodeIds || []);
  if (convertedShops.has(node.id)) return "shop";
  if (node.fixedSemantic?.type) return String(node.fixedSemantic.type);
  const rawSemantic = node.semanticType || node.type || "";
  if (rawSemantic && !["unknown", "battle"].includes(rawSemantic)) {
    if (rawSemantic === "door") return "portal";
    return String(rawSemantic);
  }
  const label = String(node.displayName || "").trim();
  if (label && NODE_TYPE_BY_LABEL.has(label)) {
    const mapped = NODE_TYPE_BY_LABEL.get(label);
    return mapped === "door" ? "portal" : mapped;
  }
  if (Number(node.typeCode) === 2) return "final";
  if (Number(node.typeCode) === 3 && [3, 5, 6].includes(Number(context.floor))) return "battle_boss";
  if (rawSemantic === "battle") return "battle";
  if (node.assetKey && NODE_TYPE_BY_ASSET.has(node.assetKey)) {
    return NODE_TYPE_BY_ASSET.get(node.assetKey);
  }
  if (Number(node.typeCode) === 3) return "battle_boss";
  return rawSemantic || "empty";
}

export function classifyNode(node, context = {}) {
  if (!node) {
    return {
      semanticType: "unknown",
      isExit: false,
      isBossTerminal: false,
      isCombat: false,
      isShop: false,
      isEmpty: false,
      isPortal: false,
      resourceValue: 0,
    };
  }
  const semanticType = resolveSemanticType(node, context);
  const label = String(node.displayName || "").trim();
  const isExit = ["final", "exit_path"].includes(semanticType)
    || Number(node.typeCode) === 2
    || label === "险路尽头"
    || label === "险路小径";
  const isBossTerminal = semanticType === "battle_boss"
    || label === "险路恶敌"
    || ([3, 5, 6].includes(Number(context.floor)) && Number(node.typeCode) === 3);
  const markerId = node.nodeMarker?.markerId || node.markerId;
  const isCombat = COMBAT_TYPES.has(semanticType) || markerId === "rogue_6_bubble_01";
  const isShop = semanticType === "shop" || semanticType === "secret_shop";
  const isEmpty = semanticType === "empty" && !isExit && !isBossTerminal;
  const isPortal = semanticType === "portal" || semanticType === "door";
  const baseValue = RESOURCE_VALUE_TABLE[semanticType] ?? 0;
  const resourceValue = isExit ? 0 : Math.max(baseValue, isCombat ? 0.85 : 0);
  return {
    semanticType,
    isExit,
    isBossTerminal,
    isCombat,
    isShop,
    isEmpty,
    isPortal,
    resourceValue,
  };
}

function compareNodeIds(a, b) {
  return String(a).localeCompare(String(b));
}

function nodeTieBreak(a, b) {
  return Number(a?.row ?? 0) - Number(b?.row ?? 0)
    || Number(a?.column ?? 0) - Number(b?.column ?? 0)
    || compareNodeIds(a?.id ?? "", b?.id ?? "");
}

function computeTwoCore(adj) {
  const degree = new Map();
  const queue = [];
  const leafDepth = new Map();
  const removed = new Set();

  for (const [id, neighbors] of adj.entries()) {
    const deg = neighbors.size;
    degree.set(id, deg);
    if (deg <= 1) {
      queue.push(id);
      leafDepth.set(id, 0);
    }
  }

  let head = 0;
  while (head < queue.length) {
    const current = queue[head++];
    if (removed.has(current)) continue;
    removed.add(current);
    const depth = leafDepth.get(current) ?? 0;
    for (const next of adj.get(current) || []) {
      if (removed.has(next)) continue;
      const nextDeg = (degree.get(next) || 0) - 1;
      degree.set(next, nextDeg);
      if (nextDeg <= 1) {
        leafDepth.set(next, Math.max(leafDepth.get(next) ?? 0, depth + 1));
        queue.push(next);
      }
    }
  }

  const twoCore = new Set();
  for (const id of adj.keys()) {
    if (!removed.has(id)) {
      twoCore.add(id);
      if (!leafDepth.has(id)) leafDepth.set(id, 99);
    }
  }
  return { twoCore, leafDepth };
}

export function buildTacticalMap(context = {}) {
  const rawNodes = Array.isArray(context.nodes) ? context.nodes : [];
  const nodes = rawNodes.filter(isWalkableNode);
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const roadAdj = new Map(nodes.map((node) => [node.id, new Set()]));
  const portalPair = new Map();

  for (const edge of context.edges || []) {
    const [from, to] = edge || [];
    if (!byId.has(from) || !byId.has(to) || from === to) continue;
    roadAdj.get(from).add(to);
    roadAdj.get(to).add(from);
  }

  for (const link of context.twistedLinks || []) {
    const [from, to] = link || [];
    if (!byId.has(from) || !byId.has(to) || from === to) continue;
    if (!portalPair.has(from)) portalPair.set(from, to);
    if (!portalPair.has(to)) portalPair.set(to, from);
  }

  const effectiveId = (id) => portalPair.get(id) || id;

  const meta = new Map();
  const exitNodeIds = [];
  const bossTerminalIds = [];
  const highValueNodeIds = [];
  let hasNonEmptyNodes = false;
  for (const node of nodes) {
    const info = classifyNode(node, context);
    if (portalPair.has(node.id)) info.isPortal = true;
    meta.set(node.id, info);
    if (info.isExit) exitNodeIds.push(node.id);
    if (info.isBossTerminal) bossTerminalIds.push(node.id);
    if (info.resourceValue >= 0.6) highValueNodeIds.push(node.id);
    if (!info.isEmpty && !info.isPortal) hasNonEmptyNodes = true;
  }

  const combinedAdj = new Map(nodes.map((node) => [node.id, new Set(roadAdj.get(node.id))]));
  for (const [from, to] of portalPair.entries()) {
    combinedAdj.get(from)?.add(to);
  }
  const { twoCore, leafDepth } = computeTwoCore(combinedAdj);

  const stepCache = new Map();
  const stepNeighbors = (nodeId) => {
    if (stepCache.has(nodeId)) return stepCache.get(nodeId);
    const byLanding = new Map();
    const roadTargets = [...(roadAdj.get(nodeId) || [])].sort(compareNodeIds);
    for (const next of roadTargets) {
      const landing = portalPair.get(next) || next;
      if (landing === nodeId || byLanding.has(landing)) continue;
      byLanding.set(landing, { moveTo: next, landing, mode: "path" });
    }
    const pair = portalPair.get(nodeId);
    if (pair && byId.has(pair) && !byLanding.has(pair)) {
      byLanding.set(pair, { moveTo: pair, landing: pair, mode: "portal" });
    }
    const result = [...byLanding.values()].sort((a, b) => compareNodeIds(a.landing, b.landing));
    stepCache.set(nodeId, result);
    return result;
  };

  // 精确行动步数 BFS：从 source 出发，每走一步 stepNeighbors 代价均为 1，
  // 自然区分“起点在密道端点主动过门耗 1 步”与“道路踏入入口当步免费瞬移”。
  const distCache = new Map();
  const distancesFrom = (sourceId) => {
    if (distCache.has(sourceId)) return distCache.get(sourceId);
    const dist = new Map();
    if (!byId.has(sourceId)) {
      distCache.set(sourceId, dist);
      return dist;
    }
    dist.set(sourceId, 0);
    const queue = [sourceId];
    let head = 0;
    while (head < queue.length) {
      const current = queue[head++];
      const d = dist.get(current);
      for (const action of stepNeighbors(current)) {
        if (dist.has(action.landing)) continue;
        dist.set(action.landing, d + 1);
        queue.push(action.landing);
      }
    }
    distCache.set(sourceId, dist);
    return dist;
  };

  const reverseDistCache = new Map();
  const reverseAdj = new Map(nodes.map((node) => [node.id, []]));
  for (const node of nodes) {
    for (const action of stepNeighbors(node.id)) {
      reverseAdj.get(action.landing)?.push(node.id);
    }
  }
  const distancesTo = (targetId) => {
    if (reverseDistCache.has(targetId)) return reverseDistCache.get(targetId);
    const dist = new Map();
    if (!byId.has(targetId)) {
      reverseDistCache.set(targetId, dist);
      return dist;
    }
    dist.set(targetId, 0);
    const queue = [targetId];
    let head = 0;
    while (head < queue.length) {
      const current = queue[head++];
      const d = dist.get(current);
      for (const prev of reverseAdj.get(current) || []) {
        if (dist.has(prev)) continue;
        dist.set(prev, d + 1);
        queue.push(prev);
      }
    }
    reverseDistCache.set(targetId, dist);
    return dist;
  };

  const dist = (fromId, toId) => {
    if (!fromId || !toId) return TACTICAL_INFINITY;
    if (fromId === toId) return 0;
    const d = distancesFrom(fromId).get(toId);
    return Number.isFinite(d) ? d : TACTICAL_INFINITY;
  };

  const coordDist = (aId, bId) => {
    const a = byId.get(effectiveId(aId)) || byId.get(aId);
    const b = byId.get(effectiveId(bId)) || byId.get(bId);
    if (!a || !b) return TACTICAL_INFINITY;
    return Math.hypot(Number(a.row ?? 0) - Number(b.row ?? 0), Number(a.column ?? 0) - Number(b.column ?? 0));
  };

  const chebyshevDist = (aId, bId) => {
    const a = byId.get(effectiveId(aId)) || byId.get(aId);
    const b = byId.get(effectiveId(bId)) || byId.get(bId);
    if (!a || !b) return TACTICAL_INFINITY;
    return Math.max(Math.abs(Number(a.row ?? 0) - Number(b.row ?? 0)), Math.abs(Number(a.column ?? 0) - Number(b.column ?? 0)));
  };

  const manhattanDist = (aId, bId) => {
    const a = byId.get(effectiveId(aId)) || byId.get(aId);
    const b = byId.get(effectiveId(bId)) || byId.get(bId);
    if (!a || !b) return TACTICAL_INFINITY;
    return Math.abs(Number(a.row ?? 0) - Number(b.row ?? 0)) + Math.abs(Number(a.column ?? 0) - Number(b.column ?? 0));
  };

  const inManhattanRange = (centerId, targetId, maxDist = 2) => {
    const center = byId.get(effectiveId(centerId)) || byId.get(centerId);
    const target = byId.get(effectiveId(targetId)) || byId.get(targetId);
    if (!center || !target) return false;
    const dr = Math.abs(Number(center.row) - Number(target.row));
    const dc = Math.abs(Number(center.column) - Number(target.column));
    if (!Number.isFinite(dr) || !Number.isFinite(dc) || !Number.isInteger(dr) || !Number.isInteger(dc)) return false;
    return dr + dc <= maxDist;
  };

  const isExit = (nodeId) => Boolean(meta.get(effectiveId(nodeId))?.isExit || meta.get(nodeId)?.isExit);
  const resourceValue = (nodeId) => meta.get(nodeId)?.resourceValue ?? 0;
  const effectiveDegree = (nodeId) => stepNeighbors(nodeId).length;
  const sameRowOrCol = (aId, bId) => {
    const a = byId.get(effectiveId(aId)) || byId.get(aId);
    const b = byId.get(effectiveId(bId)) || byId.get(bId);
    if (!a || !b) return false;
    return Number(a.row) === Number(b.row) || Number(a.column) === Number(b.column);
  };

  const shortestPathCommands = (fromId, toId, unitId = "primary") => {
    if (!fromId || !toId || fromId === toId || !byId.has(fromId) || !byId.has(toId)) return [];
    const queue = [fromId];
    const prev = new Map([[fromId, null]]);
    let head = 0;
    while (head < queue.length) {
      const cur = queue[head++];
      if (cur === toId) break;
      for (const action of stepNeighbors(cur)) {
        if (prev.has(action.landing)) continue;
        prev.set(action.landing, { from: cur, action });
        queue.push(action.landing);
      }
    }
    if (!prev.has(toId)) return [];
    const commands = [];
    let cursor = toId;
    while (prev.get(cursor)) {
      const { from, action } = prev.get(cursor);
      const cmd = { type: "move", from, to: action.moveTo, mode: action.mode, consumeMove: true };
      if (unitId !== "primary") cmd.unitId = unitId;
      commands.unshift(cmd);
      cursor = from;
    }
    return commands;
  };

  const firewallEdges = Array.isArray(context.memory?.firewallEdges) ? context.memory.firewallEdges : [];
  const firewallBlocked = (fromId, toId) => {
    if (!firewallEdges.length) return false;
    return firewallBlocksMove(nodes, firewallEdges, fromId, toId);
  };

  return {
    nodes,
    byId,
    meta,
    roadAdj,
    portalPair,
    combinedAdj,
    effectiveId,
    twoCore,
    leafDepth,
    exitNodeIds,
    bossTerminalIds,
    highValueNodeIds,
    hasNonEmptyNodes,
    firewallEdges,
    firewallBlocked,
    stepNeighbors,
    distancesFrom,
    distancesTo,
    dist,
    coordDist,
    chebyshevDist,
    manhattanDist,
    inManhattanRange,
    isExit,
    resourceValue,
    effectiveDegree,
    sameRowOrCol,
    shortestPathCommands,
  };
}

/**
 * 玩家单步徒步可达集：
 * - 带语义节点的地图：按黑流真实规则可连续穿过空地（不穿密道/封锁格/火墙）直达相邻第一层非空节点或密道对端。
 * - 纯空测试图：退化为标准 1 步邻格 + 曲折密道。
 */
export function playerOneStepTargets(tmap, fromId, {
  blockedSet = null,
  respectFirewall = true,
  includeEmptyPassThrough = true,
} = {}) {
  if (!fromId || !tmap.byId.has(fromId)) return [];
  const blocked = blockedSet || new Set();
  const usePassThrough = includeEmptyPassThrough && tmap.hasNonEmptyNodes;
  const targets = new Set();

  const canEnter = (cur, next) => {
    if (blocked.has(next)) return false;
    if (respectFirewall && tmap.firewallEdges.length && tmap.firewallBlocked(cur, next)) return false;
    return true;
  };

  if (!usePassThrough) {
    for (const action of tmap.stepNeighbors(fromId)) {
      if (!canEnter(fromId, action.moveTo)) continue;
      if (blocked.has(action.landing)) continue;
      if (action.landing !== fromId) targets.add(action.landing);
    }
    return [...targets].sort(compareNodeIds);
  }

  // BFS 穿过空地走廊
  const seen = new Set([fromId]);
  const queue = [fromId];
  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    // 起点本身在密道端点：可主动过门
    if (cur === fromId) {
      const pair = tmap.portalPair.get(fromId);
      if (pair && tmap.byId.has(pair) && !blocked.has(pair)) {
        if (!respectFirewall || !tmap.firewallEdges.length || !tmap.firewallBlocked(fromId, pair)) {
          targets.add(pair);
        }
      }
    }
    for (const next of tmap.roadAdj.get(cur) || []) {
      if (!canEnter(cur, next)) continue;
      const portalDest = tmap.portalPair.get(next);
      if (portalDest && tmap.byId.has(portalDest)) {
        if (!blocked.has(portalDest) && portalDest !== fromId) targets.add(portalDest);
        continue;
      }
      if (next !== fromId) targets.add(next);
      if (seen.has(next)) continue;
      seen.add(next);
      const info = tmap.meta.get(next);
      if (info?.isEmpty) {
        queue.push(next);
      }
    }
  }
  return [...targets].sort(compareNodeIds);
}

/**
 * 按玩家真实徒步模型计算从 startId 到所有可达节点的预计 AP 步数。
 */
export function playerStepDistancesFrom(tmap, startId, {
  blockedSet = null,
  respectFirewall = true,
  maxSteps = 12,
} = {}) {
  const dist = new Map();
  if (!startId || !tmap.byId.has(startId)) return dist;
  dist.set(startId, 0);
  const queue = [startId];
  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    const d = dist.get(cur);
    if (d >= maxSteps) continue;
    for (const next of playerOneStepTargets(tmap, cur, { blockedSet, respectFirewall })) {
      if (dist.has(next)) continue;
      dist.set(next, d + 1);
      queue.push(next);
    }
  }
  return dist;
}

/**
 * 预测玩家 AP 驱动意图与概率落点分布。
 */
export function predictPlayerIntent(tmap, context = {}, {
  playerId = context.player,
  extraBlockedSet = null,
  dangerSet = null,
  respectFirewall = true,
} = {}) {
  const apRaw = Number(context.ap);
  const ap = Number.isFinite(apRaw) ? Math.max(0, apRaw) : 8;
  const apMaxRaw = Number(context.apMax);
  const apMax = Number.isFinite(apMaxRaw) && apMaxRaw > 0 ? apMaxRaw : Math.max(8, ap);
  const baseBlocked = new Set(extraBlockedSet || []);
  const playerDist = playerStepDistancesFrom(tmap, playerId, { blockedSet: baseBlocked, respectFirewall });

  const exitDistances = tmap.exitNodeIds
    .map((id) => ({ id, dist: playerDist.get(id) ?? TACTICAL_INFINITY }))
    .filter((item) => item.dist < TACTICAL_INFINITY)
    .sort((a, b) => a.dist - b.dist || compareNodeIds(a.id, b.id));
  const nearestExitDist = exitDistances[0]?.dist ?? TACTICAL_INFINITY;

  let exitUrgency = 0;
  let farmDesire = 0.3;
  if (exitDistances.length) {
    const slack = ap - nearestExitDist;
    if (slack <= 0) { exitUrgency = 0.95; farmDesire = 0.05; }
    else if (slack === 1) { exitUrgency = 0.78; farmDesire = 0.22; }
    else if (slack === 2) { exitUrgency = 0.45; farmDesire = 0.55; }
    else { exitUrgency = 0.10; farmDesire = 0.90; }
  } else {
    exitUrgency = 0;
    farmDesire = tmap.highValueNodeIds.length ? 0.9 : 0.3;
  }

  // 构建玩家到各出口 / 高价值点的基线距离
  const farmNodes = tmap.highValueNodeIds
    .filter((id) => id !== playerId && (playerDist.get(id) ?? TACTICAL_INFINITY) < TACTICAL_INFINITY)
    .map((id) => ({ id, value: tmap.resourceValue(id), dist: playerDist.get(id) }))
    .sort((a, b) => (b.value / Math.max(1, b.dist)) - (a.value / Math.max(1, a.dist)) || compareNodeIds(a.id, b.id));

  const priorityFarmNodes = farmNodes.slice(0, 8);
  const priorityExitNodes = exitDistances.slice(0, 4);

  // 估算玩家单步落点权重
  const candidates = playerOneStepTargets(tmap, playerId, { blockedSet: baseBlocked, respectFirewall });
  const danger = dangerSet || new Set();
  const exitDistMaps = priorityExitNodes.map((item) => ({ id: item.id, map: tmap.distancesTo(item.id) }));
  const farmDistMaps = priorityFarmNodes.map((item) => ({ id: item.id, value: item.value, map: tmap.distancesTo(item.id) }));

  const weighted = [];
  for (const cand of candidates) {
    let w = 0.4;
    if (danger.has(cand)) {
      w *= 0.08;
    } else {
      const info = tmap.meta.get(cand);
      if (info?.isExit) {
        w += exitUrgency * 6.0;
      } else if (exitDistMaps.length) {
        const bestAfter = Math.min(...exitDistMaps.map((e) => e.map.get(cand) ?? TACTICAL_INFINITY));
        const bestBefore = Math.min(...exitDistMaps.map((e) => e.map.get(playerId) ?? TACTICAL_INFINITY));
        if (bestAfter < bestBefore) w += exitUrgency * 3.0;
      }
      if (info && info.resourceValue >= 0.6) {
        w += farmDesire * (2.5 + info.resourceValue * 2.5);
      } else if (farmDistMaps.length) {
        let bestGain = 0;
        for (const f of farmDistMaps) {
          const before = f.map.get(playerId) ?? TACTICAL_INFINITY;
          const after = f.map.get(cand) ?? TACTICAL_INFINITY;
          if (after < before) bestGain = Math.max(bestGain, f.value * 2.2);
        }
        w += farmDesire * bestGain;
      }
      if (tmap.effectiveDegree(cand) >= 2) w += 0.25;
      if (tmap.portalPair.has(cand)) w += 0.35;
    }
    weighted.push({ nodeId: cand, rawWeight: Math.max(0.02, w), isExit: tmap.isExit(cand) });
  }
  // 原地停留给予很低权重
  if (playerId && tmap.byId.has(playerId)) {
    weighted.push({ nodeId: playerId, rawWeight: danger.has(playerId) ? 0.01 : 0.12, isExit: tmap.isExit(playerId) });
  }

  const totalWeight = weighted.reduce((sum, item) => sum + item.rawWeight, 0) || 1;
  const playerNextDistribution = weighted
    .map((item) => ({ nodeId: item.nodeId, prob: item.rawWeight / totalWeight, isExit: item.isExit }))
    .sort((a, b) => b.prob - a.prob || compareNodeIds(a.nodeId, b.nodeId));

  return {
    ap,
    apMax,
    playerId,
    nearestExitDist,
    exitUrgency,
    farmDesire,
    priorityExitNodes,
    priorityFarmNodes,
    basePlayerDist: playerDist,
    playerNextDistribution,
    oneStepTargets: candidates,
  };
}

/**
 * 堵门与资源封锁评分：把 threatNodeSet ∪ extraBlockedSet 视作玩家不可通过/致命区。
 */
export function computeGatekeepingScore(tmap, intent, playerId, threatNodeSet, extraBlockedSet = null) {
  if (!playerId || !tmap.byId.has(playerId)) return 0;
  const blocked = new Set(extraBlockedSet || []);
  for (const id of threatNodeSet || []) blocked.add(id);
  const playerBlockedStart = blocked.has(playerId);
  blocked.delete(playerId);

  const afterDist = playerStepDistancesFrom(tmap, playerId, {
    blockedSet: blocked,
    respectFirewall: true,
    maxSteps: 10,
  });

  // 1) 出口绕行/断路得分
  let exitScore = 0;
  if (intent.priorityExitNodes.length) {
    const beforeBest = intent.nearestExitDist;
    let afterBest = TACTICAL_INFINITY;
    for (const { id } of intent.priorityExitNodes) {
      const d = afterDist.get(id);
      if (Number.isFinite(d) && d < afterBest) afterBest = d;
    }
    const delta = afterBest >= TACTICAL_INFINITY ? 6 : Math.max(0, afterBest - beforeBest);
    exitScore = delta * 180 * intent.exitUrgency;

    // 出口直接前驱门卫奖励
    if (intent.exitUrgency >= 0.45) {
      for (const { id } of intent.priorityExitNodes) {
        const neighbors = tmap.roadAdj.get(id);
        if (!neighbors) continue;
        for (const n of neighbors) {
          if (blocked.has(n)) { exitScore += 110 * intent.exitUrgency; break; }
        }
      }
    }
  }

  // 2) 高价值战斗/商店节点封锁得分
  let farmScore = 0;
  if (intent.priorityFarmNodes.length) {
    let deniedValue = 0;
    for (const { id, value, dist: before } of intent.priorityFarmNodes) {
      const after = afterDist.get(id);
      if (!Number.isFinite(after)) {
        deniedValue += value * 3.8;
      } else if (after > before) {
        deniedValue += value * Math.min(3, after - before) * 1.15;
      }
    }
    farmScore = deniedValue * 115 * intent.farmDesire;
  }

  // 3) 玩家安全可达空间压缩（扣除起点本身）
  const safeCount = Math.max(0, afterDist.size - 1);
  let liveExits = 0;
  for (const next of intent.oneStepTargets) {
    if (!blocked.has(next)) liveExits += 1;
  }
  const spaceCompression = -safeCount * 14 - liveExits * 55;
  const directCoverBonus = playerBlockedStart ? 160 : 0;

  return exitScore + farmScore + spaceCompression + directCoverBonus;
}

/**
 * 严格走满 B 步（支持绕路与左右横跳精准落位，接触/命中 stopAtSet 时允许提前截停）。
 * 返回 [{ landing, commands, stepsUsed, hitStop, visited }]。
 */
export function enumerateExactStepPlans(tmap, startId, budget, {
  stopAtSet = null,
  unitId = "primary",
  lastNodeId = null,
  maxFrontierPerStep = 48,
} = {}) {
  const maxSteps = Math.max(0, Math.floor(Number(budget) || 0));
  if (!startId || !tmap.byId.has(startId) || maxSteps <= 0) return [];

  const stopSet = stopAtSet || new Set();
  const hitPlans = [];
  const makeCmd = (from, action) => {
    const cmd = { type: "move", unitId, from, to: action.moveTo, mode: action.mode, consumeMove: true };
    return cmd;
  };

  let frontier = new Map([
    [startId, { landing: startId, commands: [], stepsUsed: 0, hitStop: false, backtracks: 0, visited: new Set([startId]) }],
  ]);
  let lastNonEmpty = [];

  for (let step = 1; step <= maxSteps; step += 1) {
    const nextFrontier = new Map();
    for (const state of frontier.values()) {
      const actions = tmap.stepNeighbors(state.landing);
      if (!actions.length) continue;
      for (const action of actions) {
        const nextLanding = action.landing;
        const isBacktrack = (state.commands.length > 0 && state.commands[state.commands.length - 1].from === nextLanding)
          || (step === 1 && lastNodeId && nextLanding === lastNodeId);
        const backtracks = state.backtracks + (isBacktrack ? 1 : 0);
        const commands = [...state.commands, makeCmd(state.landing, action)];
        const visited = new Set(state.visited);
        visited.add(action.moveTo);
        visited.add(nextLanding);

        if (stopSet.has(nextLanding)) {
          hitPlans.push({
            landing: nextLanding,
            commands,
            stepsUsed: step,
            hitStop: true,
            backtracks,
            visited,
          });
          // 命中即可截停，不继续穿过目标格
          continue;
        }

        const existing = nextFrontier.get(nextLanding);
        if (!existing || backtracks < existing.backtracks
          || (backtracks === existing.backtracks && compareNodeIds(action.moveTo, existing.commands.at(-1)?.to ?? "") < 0)) {
          nextFrontier.set(nextLanding, {
            landing: nextLanding,
            commands,
            stepsUsed: step,
            hitStop: false,
            backtracks,
            visited,
          });
        }
      }
    }

    if (!nextFrontier.size) break;
    // 对大步数前沿进行确定性剪枝，防止在超大地图上膨胀
    if (nextFrontier.size > maxFrontierPerStep) {
      const ranked = [...nextFrontier.values()].sort((a, b) => {
        const distStopA = stopSet.size ? Math.min(...[...stopSet].map((id) => tmap.dist(a.landing, id))) : 0;
        const distStopB = stopSet.size ? Math.min(...[...stopSet].map((id) => tmap.dist(b.landing, id))) : 0;
        return a.backtracks - b.backtracks
          || distStopA - distStopB
          || compareNodeIds(a.landing, b.landing);
      }).slice(0, maxFrontierPerStep);
      frontier = new Map(ranked.map((item) => [item.landing, item]));
    } else {
      frontier = nextFrontier;
    }
    lastNonEmpty = [...frontier.values()];
  }

  const exactPlans = lastNonEmpty.length && lastNonEmpty[0].stepsUsed === maxSteps ? lastNonEmpty : [];
  const results = [...hitPlans, ...(exactPlans.length ? exactPlans : lastNonEmpty)];
  return results;
}

function defaultThreatZone(landingId) {
  return new Set([landingId]);
}

function defaultAttackChecker(landingId, playerId, tmap) {
  if (!landingId || !playerId) return false;
  return landingId === playerId || tmap.effectiveId(landingId) === tmap.effectiveId(playerId);
}

/**
 * 通用单单位战术追猎选步。
 */
export function choosePursuitPlan(tmap, context = {}, options = {}) {
  const {
    startId,
    playerId = context.player,
    budget = 1,
    unitId = "primary",
    lastNodeId = null,
    style = "balanced",
    attackChecker = defaultAttackChecker,
    threatZoneFn = defaultThreatZone,
    extraBlockedFn = null,
    extraBonusFn = null,
    stopOnAttack = true,
  } = options;

  const maxSteps = Math.max(0, Math.floor(Number(budget) || 0));
  if (!startId || !tmap.byId.has(startId) || maxSteps <= 0) return null;
  if (!playerId || !tmap.byId.has(playerId)) return null;

  const intent = options.intent || predictPlayerIntent(tmap, context, {
    playerId,
    extraBlockedSet: options.baseBlockedSet || null,
  });

  // 构造可立即触发攻击/接触的 stopAtSet
  const stopAtSet = new Set();
  if (stopOnAttack) {
    for (const node of tmap.nodes) {
      if (attackChecker(node.id, playerId, tmap)) stopAtSet.add(node.id);
    }
  }

  const plans = enumerateExactStepPlans(tmap, startId, maxSteps, {
    stopAtSet,
    unitId,
    lastNodeId,
  });
  if (!plans.length) return null;

  const playerOnExit = tmap.isExit(playerId);
  const styleWeights = style === "aggressive"
    ? { distWeight: 185, gateWeight: 0.72, expectedWeight: 125 }
    : style === "gatekeeper"
      ? { distWeight: 115, gateWeight: 1.55, expectedWeight: 105 }
      : { distWeight: 150, gateWeight: 1.05, expectedWeight: 115 };

  // 先做快速一阶段粗评
  const scored = plans.map((plan) => {
    const landing = plan.landing;
    const isKill = attackChecker(landing, playerId, tmap);
    const threatZone = threatZoneFn(landing, tmap);
    const extraBlocked = extraBlockedFn ? extraBlockedFn(plan, tmap) : null;
    const directKillScore = isKill
      ? (playerOnExit ? 45000 : 100000) - plan.stepsUsed * 50
      : 0;

    // 对玩家下一步概率分布的期望距离
    let expectedDist = 0;
    for (const item of intent.playerNextDistribution) {
      const d = tmap.dist(landing, item.nodeId);
      expectedDist += item.prob * (d >= TACTICAL_INFINITY ? 20 : d);
    }
    const rawDist = tmap.dist(landing, playerId);
    const dPlayer = rawDist >= TACTICAL_INFINITY ? 20 : rawDist;
    const coord = tmap.coordDist(landing, playerId);

    const gateScore = computeGatekeepingScore(tmap, intent, playerId, threatZone, extraBlocked) * styleWeights.gateWeight;
    const twoCoreBonus = tmap.twoCore.has(landing) ? 18 : 0;
    const portalBonus = tmap.portalPair.has(landing) ? 14 : 0;
    const backtrackPenalty = plan.backtracks * 12;
    const extraBonus = extraBonusFn ? extraBonusFn(plan, tmap, intent) : 0;

    // 若不是即杀且玩家已在出口格上，尽量卡住非出口咽喉而非白跟进出口
    const exitTrapPenalty = !isKill && tmap.isExit(landing) && intent.exitUrgency < 0.7 ? 20 : 0;

    const score = directKillScore
      - dPlayer * styleWeights.distWeight
      - expectedDist * styleWeights.expectedWeight
      - coord * 12
      + gateScore
      + twoCoreBonus
      + portalBonus
      - backtrackPenalty
      - exitTrapPenalty
      + extraBonus;

    return { plan, score, isKill, threatZone, extraBlocked };
  });

  scored.sort((a, b) => b.score - a.score
    || a.plan.stepsUsed - b.plan.stepsUsed
    || nodeTieBreak(tmap.byId.get(a.plan.landing), tmap.byId.get(b.plan.landing)));

  // 对 top-6 非即杀候选做 2-ply 必杀/陷阱前瞻
  const topCandidates = scored.slice(0, 6);
  const canKillFrom = (from, target) => {
    if (attackChecker(from, target, tmap)) return true;
    const nextDist = tmap.dist(from, target);
    return nextDist <= Math.max(1, maxSteps);
  };
  for (const entry of topCandidates) {
    if (entry.isKill) continue;
    const nextMoves = playerOneStepTargets(tmap, playerId, {
      blockedSet: entry.extraBlocked || null,
      respectFirewall: true,
    });
    const nonExitMoves = nextMoves.filter((id) => !tmap.isExit(id));
    if (nonExitMoves.length > 0 && nonExitMoves.every((pNext) => canKillFrom(entry.plan.landing, pNext))) {
      entry.score += 25000;
    } else if (nextMoves.length === 0) {
      entry.score += 12000;
    }
  }

  topCandidates.sort((a, b) => b.score - a.score
    || a.plan.stepsUsed - b.plan.stepsUsed
    || nodeTieBreak(tmap.byId.get(a.plan.landing), tmap.byId.get(b.plan.landing)));

  return topCandidates[0]?.plan || null;
}

/**
 * 多单位协同合围求解器（支持 2–3 个单位分工包抄、卡出口咽喉、堵战斗门、防扎堆）。
 */
export function chooseCoordinatedMoves(tmap, context = {}, unitSpecs = []) {
  const playerId = context.player;
  const activeSpecs = unitSpecs.filter((spec) => spec?.position && tmap.byId.has(spec.position) && Math.max(0, Math.floor(spec.budget ?? 1)) > 0);
  if (!activeSpecs.length) return [];
  if (!playerId || !tmap.byId.has(playerId)) {
    return activeSpecs.flatMap((spec) => {
      const plans = enumerateExactStepPlans(tmap, spec.position, spec.budget ?? 1, { unitId: spec.unitId, lastNodeId: spec.lastNodeId });
      return plans[0]?.commands || [];
    });
  }

  const intent = predictPlayerIntent(tmap, context, { playerId });
  const playerOnExit = tmap.isExit(playerId);
  const perUnitLimit = activeSpecs.length >= 3 ? 5 : 8;

  // 为每个单位先筛选高潜候选方案
  const candidateLists = activeSpecs.map((spec) => {
    const attackChecker = spec.attackChecker || defaultAttackChecker;
    const stopAtSet = new Set();
    for (const node of tmap.nodes) {
      if (attackChecker(node.id, playerId, tmap)) stopAtSet.add(node.id);
    }
    const plans = enumerateExactStepPlans(tmap, spec.position, spec.budget ?? 1, {
      stopAtSet,
      unitId: spec.unitId,
      lastNodeId: spec.lastNodeId,
    });
    if (!plans.length) return [{ landing: spec.position, commands: [], stepsUsed: 0, isKill: false, threatZone: new Set([spec.position]) }];
    const threatZoneFn = spec.threatZoneFn || defaultThreatZone;
    const scored = plans.map((plan) => {
      const isKill = attackChecker(plan.landing, playerId, tmap);
      const d = tmap.dist(plan.landing, playerId);
      const threatZone = threatZoneFn(plan.landing, tmap);
      const base = (isKill ? (playerOnExit ? 45000 : 100000) - plan.stepsUsed * 50 : 0)
        - (d >= TACTICAL_INFINITY ? 20 : d) * 140
        + computeGatekeepingScore(tmap, intent, playerId, threatZone) * 0.5
        - plan.backtracks * 12;
      return { ...plan, isKill, threatZone, base };
    });
    scored.sort((a, b) => b.base - a.base || nodeTieBreak(tmap.byId.get(a.landing), tmap.byId.get(b.landing)));
    return scored.slice(0, perUnitLimit);
  });

  // 如果某单位可直接非出口单杀，直接锁定其单杀方案，其余单位配合封锁
  const directKillIdx = candidateLists.findIndex((list) => !playerOnExit && list[0]?.isKill);
  if (directKillIdx >= 0) {
    return candidateLists.flatMap((list) => list[0]?.commands || []);
  }

  let bestCombo = null;
  let bestScore = -Infinity;
  const chosen = new Array(activeSpecs.length);

  const evaluateCombo = () => {
    const unionThreat = new Set();
    let distSum = 0;
    let killScore = 0;
    let overlapPenalty = 0;
    let backtrackPenalty = 0;

    for (let i = 0; i < chosen.length; i += 1) {
      const plan = chosen[i];
      if (plan.isKill) killScore = Math.max(killScore, playerOnExit ? 45000 : 100000);
      for (const id of plan.threatZone) unionThreat.add(id);
      const d = tmap.dist(plan.landing, playerId);
      distSum += d >= TACTICAL_INFINITY ? 20 : d;
      backtrackPenalty += (plan.backtracks || 0) * 12;
      for (let j = i + 1; j < chosen.length; j += 1) {
        if (plan.landing === chosen[j].landing) {
          overlapPenalty += 600;
        } else if (tmap.dist(plan.landing, chosen[j].landing) <= 1 && d > 2) {
          overlapPenalty += 180;
        }
      }
    }

    // 合围效果：对玩家每个一步逃生格，计算其到“最近追猎者”的距离最小值之和（越大说明玩家越安全，取负）
    let escapeSafety = 0;
    for (const item of intent.playerNextDistribution) {
      let minDist = TACTICAL_INFINITY;
      for (const plan of chosen) {
        const d = tmap.dist(plan.landing, item.nodeId);
        if (d < minDist) minDist = d;
      }
      escapeSafety += item.prob * Math.min(20, minDist);
    }

    const gateScore = computeGatekeepingScore(tmap, intent, playerId, unionThreat) * 1.35;
    const score = killScore + gateScore - distSum * 75 - escapeSafety * 190 - overlapPenalty - backtrackPenalty;

    if (score > bestScore) {
      bestScore = score;
      bestCombo = chosen.slice();
    }
  };

  const dfs = (index) => {
    if (index === candidateLists.length) {
      evaluateCombo();
      return;
    }
    const list = candidateLists[index];
    for (let i = 0; i < list.length; i += 1) {
      chosen[index] = list[i];
      dfs(index + 1);
    }
  };
  dfs(0);

  return bestCombo ? bestCombo.flatMap((plan) => plan.commands) : [];
}

/**
 * 通用特殊位移图多步搜索器（马步 1x2 / 直线滑行 / 加工品越墙 / 8 向飞行等）。
 */
export function chooseSpecialMobilityMove(tmap, context = {}, {
  startId,
  playerId = context.player,
  candidateGenerator,
  attackChecker = defaultAttackChecker,
  threatZoneFn = defaultThreatZone,
  lastNodeId = null,
  maxSearchHops = 8,
  preferGeometry = false,
} = {}) {
  if (!startId || !tmap.byId.has(startId) || typeof candidateGenerator !== "function") return null;
  const firstCandidates = candidateGenerator(startId).filter((id) => id && id !== startId && tmap.byId.has(id));
  if (!firstCandidates.length) return null;

  if (!playerId || !tmap.byId.has(playerId)) {
    return firstCandidates.sort((a, b) => nodeTieBreak(tmap.byId.get(a), tmap.byId.get(b)))[0];
  }

  const intent = predictPlayerIntent(tmap, context, { playerId });
  const playerOnExit = tmap.isExit(playerId);

  // 在特殊位移图上反向计算每个节点到目标（玩家）的真实最少跳/位移步数
  const hopDistCache = new Map();
  const minHopsFrom = (origin, target) => {
    if (origin === target) return 0;
    const key = `${origin}>${target}`;
    if (hopDistCache.has(key)) return hopDistCache.get(key);
    const seen = new Map([[origin, 0]]);
    const queue = [origin];
    let head = 0;
    while (head < queue.length) {
      const cur = queue[head++];
      const d = seen.get(cur);
      if (d >= maxSearchHops) continue;
      for (const next of candidateGenerator(cur)) {
        if (!tmap.byId.has(next) || seen.has(next)) continue;
        if (next === target || attackChecker(next, target, tmap)) {
          hopDistCache.set(key, d + 1);
          return d + 1;
        }
        seen.set(next, d + 1);
        queue.push(next);
      }
    }
    hopDistCache.set(key, TACTICAL_INFINITY);
    return TACTICAL_INFINITY;
  };

  let bestId = firstCandidates[0];
  let bestScore = -Infinity;

  for (const cand of firstCandidates) {
    const isKill = attackChecker(cand, playerId, tmap);
    const directKillScore = isKill ? (playerOnExit ? 45000 : 100000) : 0;
    const hops = isKill ? 0 : minHopsFrom(cand, playerId);
    const suppliedLineDist = Number(context.lineDistances?.[cand]);
    const hopScore = hops >= TACTICAL_INFINITY
      ? -3500 - (Number.isFinite(suppliedLineDist) ? suppliedLineDist * 60 : 0)
      : -hops * 420;

    // 2-ply 覆盖度：落点在下一步能威胁多少玩家非出口逃生格
    const nextReach = new Set(candidateGenerator(cand));
    let threatCoverage = 0;
    let allCovered = true;
    const escapeTargets = intent.oneStepTargets.filter((id) => !tmap.isExit(id));
    for (const item of intent.playerNextDistribution) {
      if (nextReach.has(item.nodeId) || attackChecker(cand, item.nodeId, tmap)) {
        threatCoverage += item.prob * 320;
      } else if (!item.isExit && item.nodeId !== playerId) {
        allCovered = false;
      }
    }
    const trapBonus = !isKill && escapeTargets.length > 0 && allCovered ? 1800 : 0;

    const threatZone = threatZoneFn(cand, tmap);
    const gateScore = computeGatekeepingScore(tmap, intent, playerId, threatZone) * 0.75;
    const tieCoord = preferGeometry ? -tmap.coordDist(cand, playerId) * 20 : -tmap.coordDist(cand, playerId) * 10;
    const backtrackPenalty = lastNodeId && cand === lastNodeId ? 15 : 0;

    const score = directKillScore + hopScore + threatCoverage + trapBonus + gateScore + tieCoord - backtrackPenalty;
    if (
      score > bestScore
      || (score === bestScore && nodeTieBreak(tmap.byId.get(cand), tmap.byId.get(bestId)) < 0)
    ) {
      bestScore = score;
      bestId = cand;
    }
  }

  return bestId;
}
