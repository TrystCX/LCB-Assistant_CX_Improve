import { gridRangeNodes } from "./grid-ranges.mjs";
import { NODE_RECOGNITION_CONFIG } from "../recognition/node-matcher.mjs";
import {
  TACTICAL_INFINITY,
  buildTacticalMap,
  computeGatekeepingScore,
  predictPlayerIntent,
} from "./tactical-ai.mjs";

const nodeTypesByLabel = new Map(NODE_RECOGNITION_CONFIG.templates.flatMap(({ displayName, aliases, semanticType }) =>
  [displayName, ...aliases].map((name) => [name, semanticType])));
nodeTypesByLabel.set("林间空地", "empty").set("空节点", "empty");
const nodeTypesByAsset = new Map(NODE_RECOGNITION_CONFIG.templates
  .filter(({ assetKey }) => assetKey).map(({ assetKey, semanticType }) => [assetKey, semanticType]));
const COMBAT_TYPES = new Set(["battle", "battle_normal", "battle_elite", "battle_boss", "dangerous_enemy", "unknown_fierce", "resident"]);

export const MOVEMENT_ARTIFACTS = Object.freeze([
  { id: "m01", number: 1, name: "报废轮子", range: "axis-2", uses: 1, requiresActionPoints: true },
  { id: "m02", number: 2, name: "报废假肢", range: "adjacent-8", uses: 1, requiresActionPoints: true },
  { id: "m03", number: 3, name: "标准引擎", range: "adjacent-8", uses: 3, requiresActionPoints: true },
  { id: "m04", number: 4, name: "重弹簧", range: "nearby-12", uses: 1, requiresActionPoints: false, carryToNextArea: false },
  { id: "m05", number: 5, name: "气垫底座", range: "nearby-12", uses: 2, requiresActionPoints: true },
  { id: "m06", number: 6, name: "试作外骨骼", range: "axis-3", uses: 2, requiresActionPoints: true },
  { id: "m07", number: 7, name: "小八界", range: "random-noncombat", uses: 1, requiresActionPoints: false, carryToNextArea: false },
  { id: "m08", number: 8, name: "一次性喷气背包", range: "any", uses: 1, requiresActionPoints: false },
  { id: "m09", number: 9, name: "老妈妈的融雪", range: "noncombat", uses: 1, requiresActionPoints: true, bonus: { hope: 2 } },
  { id: "m10", number: 10, name: "坎诺特的触须", range: "merchant", uses: 2, requiresActionPoints: true, bonus: { ingots: 4 } },
  { id: "m11", number: 11, name: "结构性原理", range: "any", uses: 3, requiresActionPoints: true },
  { id: "m12", number: 12, name: "“简易遥控器”", range: "adjacent-8", uses: 1, requiresActionPoints: false, bonus: { actionPoints: 3 } },
  { id: "m13", number: 13, name: "紧急逃生座椅", range: "terminal", uses: 1, requiresActionPoints: true, requiresObservedTarget: true },
  { id: "m14", number: 14, name: "力反馈方向盘", range: "row-or-column", uses: 2, requiresActionPoints: true },
  { id: "m15", number: 15, name: "鸣笛", range: "nearby-12-combat", uses: 1, requiresActionPoints: true },
  { id: "m16", number: 16, name: "坎诺特特快", range: "incident-to-merchant", uses: 1, requiresActionPoints: true },
]);

export function resolveMovementArtifact(value) {
  const normalize = (text) => String(text || "").trim().toLowerCase().replace(/[“”\"\s]/g, "").replace("试做", "试作");
  const input = normalize(value);
  return MOVEMENT_ARTIFACTS.find((item) => item.id === input || normalize(item.name) === input) || null;
}

function artifactNodeType(node, convertedShops) {
  if (convertedShops?.has(node.id)) return "shop";
  if (node.fixedSemantic?.type) return node.fixedSemantic.type;
  if (node.type === "final") return "final";
  if (node.semanticType && !["unknown", "battle"].includes(node.semanticType)) return node.semanticType;
  const type = node.semanticType || node.type;
  if (Number(node.typeCode) === 3 && (!type || type === "battle" || type === "unknown")) return "battle_boss";
  if (type && type !== "unknown") return type;
  if (Number(node.typeCode) === 2) return "final";
  if (/^battle(?:Mid)?Boss/.test(node.assetKey || "")) return "battle_boss";
  return nodeTypesByLabel.get(node.displayName?.trim()) || nodeTypesByAsset.get(node.assetKey) || "unknown";
}

function hasRoamingResident(node) {
  return (node.nodeMarker?.markerId || node.markerId) === "rogue_6_bubble_01";
}

export function isCombatArtifactNode(node, type = node && artifactNodeType(node)) {
  return Boolean(node && (COMBAT_TYPES.has(type) || hasRoamingResident(node)));
}

function smallCompassCandidates(eligible, typeOf) {
  const occult = eligible.filter((node) => typeOf(node) === "unknown_occult");
  if (occult.length) return occult;
  const isClearing = (node) => typeOf(node) === "empty";
  const nonCombat = eligible.filter((node) => !isClearing(node));
  return nonCombat.length ? nonCombat : eligible.filter(isClearing);
}

export function artifactMoveCandidates({ nodes = [], position, artifact, memory = {}, excludedNodeIds = [] } = {}) {
  const current = nodes.find((node) => node.id === position);
  const definition = MOVEMENT_ARTIFACTS.find((item) => item.id === artifact);
  if (!current || !definition) return [];
  const dr = (node) => Math.abs(Number(node.row) - Number(current.row));
  const dc = (node) => Math.abs(Number(node.column) - Number(current.column));
  const chebyshev = (node) => Math.max(dr(node), dc(node));
  const observed = (node) => node.observed !== false && node.isObserved !== false && node.visible !== false;
  const shops = new Set(memory.artifactShopNodeIds || []);
  const typeOf = (node) => artifactNodeType(node, shops);
  const combat = (node) => isCombatArtifactNode(node, typeOf(node));
  const nonCombat = (node) => typeOf(node) !== "unknown" && !combat(node);
  let candidates = nodes.filter((node) => node.id !== position && node.disabled !== true && node.blocked !== true);
  switch (definition.range) {
    case "axis-2":
    case "axis-3": {
      const limit = definition.range === "axis-2" ? 2 : 3;
      candidates = candidates.filter((node) => chebyshev(node) <= limit && (dr(node) === 0 || dc(node) === 0));
      break;
    }
    case "adjacent-8": candidates = candidates.filter((node) => chebyshev(node) <= 1); break;
    case "nearby-12": {
      const rangeIds = new Set(gridRangeNodes(nodes, position, 12, { includeCenter: false }).map((node) => node.id));
      candidates = candidates.filter((node) => rangeIds.has(node.id));
      break;
    }
    case "random-noncombat": {
      const excluded = new Set(excludedNodeIds);
      return smallCompassCandidates(candidates.filter((node) => !excluded.has(node.id) && nonCombat(node)), typeOf);
    }
    case "noncombat": candidates = candidates.filter(nonCombat); break;
    case "merchant": candidates = candidates.filter((node) => observed(node) && ["shop", "secret_shop"].includes(typeOf(node))); break;
    case "terminal": candidates = candidates.filter((node) => observed(node) &&
      ["final", "exit_path", "battle_boss", "dangerous_enemy"].includes(typeOf(node))); break;
    case "row-or-column": candidates = candidates.filter((node) => dr(node) === 0 || dc(node) === 0); break;
    case "nearby-12-combat": {
      const rangeIds = new Set(gridRangeNodes(nodes, position, 12, { includeCenter: false }).map((node) => node.id));
      candidates = candidates.filter((node) => rangeIds.has(node.id) && combat(node));
      break;
    }
    case "incident-to-merchant": candidates = candidates.filter((node) => ["event", "incident"].includes(typeOf(node))); break;
    case "any": break;
    default: return [];
  }
  return candidates;
}

export function artifactMoveTarget(context, position, artifact, candidates, preference = "player") {
  if (!candidates.length) return null;
  if (artifact === "m07") {
    const random = typeof context.random === "function" ? context.random : Math.random;
    return candidates[Math.min(candidates.length - 1, Math.max(0, Math.floor(random() * candidates.length)))];
  }
  return [...candidates].sort(artifactTargetComparator(context, position, preference))[0];
}

function artifactTargetComparator(context, position, preference) {
  const current = context.nodes.find((node) => node.id === position);
  const manhattan = (node) => Math.abs(Number(node.row) - Number(current.row)) + Math.abs(Number(node.column) - Number(current.column));
  const distances = context.lineDistances || {};
  if (preference === "geometry") {
    const player = context.nodes.find((node) => node.id === context.player);
    const geometricDistance = (node) => Math.hypot(Number(node.row) - Number(player?.row), Number(node.column) - Number(player?.column));
    return (first, second) => geometricDistance(first) - geometricDistance(second)
      || manhattan(first) - manhattan(second) || String(first.id).localeCompare(String(second.id));
  }
  return (first, second) =>
    Number(distances[first.id] ?? Number.MAX_SAFE_INTEGER) - Number(distances[second.id] ?? Number.MAX_SAFE_INTEGER)
    || manhattan(first) - manhattan(second)
    || String(first.id).localeCompare(String(second.id));
}

// Search only the uses still available. Each edge is one legal artifact use,
// so gaps in the map cannot turn an unlimited-use route into a valid shortcut.
export function artifactMovePlan(context, position, artifact, {
  remainingUses = MOVEMENT_ARTIFACTS.find((item) => item.id === artifact)?.uses ?? 0,
  preference = "player", excludedNodeIds = [], stolen = false, tactical = false,
} = {}) {
  if (!Number.isInteger(remainingUses) || remainingUses <= 0) return [];
  const nodes = context.nodes || [];
  const byId = new Map(nodes.map((node) => [node.id, node]));
  if (!byId.has(position)) return [];
  const memory = context.memory || {};
  if (artifact === "m07") {
    const candidates = artifactMoveCandidates({ nodes, position, artifact, memory, excludedNodeIds });
    const target = artifactMoveTarget(context, position, artifact, candidates);
    return target ? [target] : [];
  }
  const excluded = new Set(excludedNodeIds);
  const candidatesByPosition = new Map();
  const candidatesAt = (from) => {
    if (candidatesByPosition.has(from)) return candidatesByPosition.get(from);
    let candidates = artifactMoveCandidates({ nodes, position: from, artifact, memory });
    if (stolen && artifact === "m16" && !candidates.length) {
      candidates = artifactMoveCandidates({ nodes, position: from, artifact: "m10", memory });
    }
    candidates = candidates.filter((node) => !excluded.has(node.id));
    candidatesByPosition.set(from, candidates);
    return candidates;
  };
  const player = byId.get(context.player);
  const distance = preference === "geometry"
    ? (node) => player ? Math.hypot(node.row - player.row, node.column - player.column) : Number.MAX_SAFE_INTEGER
    : (node) => Number(context.lineDistances?.[node.id] ?? Number.MAX_SAFE_INTEGER);

  if (tactical && context.player && byId.has(context.player)) {
    const tmap = buildTacticalMap(context);
    const intent = predictPlayerIntent(tmap, context, { playerId: context.player });
    const compareFirst = artifactTargetComparator(context, position, preference);

    // 预构建整图反向位移步数表（一次 BFS 替代重复计算，确保 44 节点大地图 < 2ms/turn）
    const reverseAdj = new Map(nodes.map((node) => [node.id, []]));
    for (const node of nodes) {
      if (node.disabled === true || node.blocked === true || excluded.has(node.id)) continue;
      for (const next of candidatesAt(node.id)) {
        reverseAdj.get(next.id)?.push(node.id);
      }
    }
    const minHops = new Map([[context.player, 0]]);
    const bfsQueue = [context.player];
    let bfsHead = 0;
    while (bfsHead < bfsQueue.length) {
      const cur = bfsQueue[bfsHead++];
      const d = minHops.get(cur);
      if (d >= 5) continue;
      for (const prev of reverseAdj.get(cur) || []) {
        if (minHops.has(prev)) continue;
        minHops.set(prev, d + 1);
        bfsQueue.push(prev);
      }
    }

    // 1) 若剩余次数内可直接命中玩家：优先用最少次数命中（第一步按 compareFirst 贴近玩家）
    const hitSearch = (from, uses, pathAcc) => {
      if (uses <= 0) return null;
      const cands = candidatesAt(from);
      const direct = cands.find((n) => n.id === context.player);
      if (direct) return [...pathAcc, direct];
      if (uses === 1) return null;
      const curHops = minHops.get(from) ?? TACTICAL_INFINITY;
      const compareHere = artifactTargetComparator(context, from, preference);
      const closer = cands
        .filter((n) => (minHops.get(n.id) ?? TACTICAL_INFINITY) < curHops && (minHops.get(n.id) ?? TACTICAL_INFINITY) <= uses - 1)
        .sort(compareHere);
      for (const next of closer) {
        const res = hitSearch(next.id, uses - 1, [...pathAcc, next]);
        if (res) return res;
      }
      return null;
    };
    const fastHit = hitSearch(position, remainingUses, []);
    if (fastHit) return fastHit;

    // 2) 完整剩余次数 DP：严守有限次数下终点距离最优契约，并以战术覆盖度/堵门打破近距离平局
    const bestByUses = new Map();
    const resolveBest = (from, uses) => {
      if (!uses) return [];
      const key = `${from}|${uses}`;
      if (bestByUses.has(key)) return bestByUses.get(key);
      const cands = candidatesAt(from);
      if (!cands.length) { bestByUses.set(key, []); return []; }
      const compareHere = artifactTargetComparator(context, from, preference);
      const plans = cands.map((next) => [next, ...(next.id === context.player ? [] : resolveBest(next.id, uses - 1))]);
      plans.sort((first, second) => {
        const firstHit = first.at(-1).id === context.player;
        const secondHit = second.at(-1).id === context.player;
        if (firstHit !== secondHit) return firstHit ? -1 : 1;
        if (firstHit) return first.length - second.length || compareHere(first[0], second[0]);
        if (second.length !== first.length) return second.length - first.length;
        const distDiff = distance(first.at(-1)) - distance(second.at(-1));
        if (Math.abs(distDiff) > 1e-9) return distDiff;
        const hopsA = minHops.get(first.at(-1).id) ?? TACTICAL_INFINITY;
        const hopsB = minHops.get(second.at(-1).id) ?? TACTICAL_INFINITY;
        if (hopsA !== hopsB) return hopsA - hopsB;
        return compareHere(first[0], second[0]);
      });
      // 在根目录仅对终点距离最优的一小批平局候选叠加堵门/覆盖度评分，兼顾智能与极速
      let result = plans[0] || [];
      if (from === position && uses === remainingUses && plans.length > 1) {
        const bestEnd = result.at(-1);
        const bestDist = distance(bestEnd);
        const bestLen = result.length;
        const tied = plans.filter((p) => p.length === bestLen && Math.abs(distance(p.at(-1)) - bestDist) <= 1e-9).slice(0, 8);
        if (tied.length > 1) {
          const scoreTie = (plan) => {
            const end = plan.at(-1);
            const nextReach = new Set(candidatesAt(end.id).map((cand) => cand.id));
            let coverage = 0;
            for (const item of intent.playerNextDistribution) {
              if (item.nodeId === end.id || nextReach.has(item.nodeId)) coverage += item.prob * 280;
            }
            return coverage + computeGatekeepingScore(tmap, intent, context.player, new Set([end.id])) * 0.7;
          };
          tied.sort((a, b) => scoreTie(b) - scoreTie(a) || compareFirst(a[0], b[0]));
          result = tied[0];
        }
      }
      bestByUses.set(key, result);
      return result;
    };
    return resolveBest(position, remainingUses);
  }

  const plansByUses = new Map();
  const bestPlan = (from, uses) => {
    if (!uses) return [];
    const key = JSON.stringify([from, uses]);
    if (plansByUses.has(key)) return plansByUses.get(key);
    const compareFirst = artifactTargetComparator(context, from, preference);
    const plans = candidatesAt(from).map((next) => [next,
      ...(next.id === context.player ? [] : bestPlan(next.id, uses - 1)),
    ]);
    plans.sort((first, second) => {
      const firstHit = first.at(-1).id === context.player;
      const secondHit = second.at(-1).id === context.player;
      if (firstHit !== secondHit) return firstHit ? -1 : 1;
      if (firstHit) return first.length - second.length || compareFirst(first[0], second[0]);
      return second.length - first.length
        || distance(first.at(-1)) - distance(second.at(-1))
        || compareFirst(first[0], second[0]);
    });
    const result = plans[0] || [];
    plansByUses.set(key, result);
    return result;
  };
  return bestPlan(position, remainingUses);
}
