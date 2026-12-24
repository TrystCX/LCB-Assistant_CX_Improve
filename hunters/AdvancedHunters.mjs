import { HunterBase } from "./HunterBase.mjs";
import { floorLockColumn, gridRangeNodes } from "./grid-ranges.mjs";
import { artifactMoveCandidates, artifactMovePlan, MOVEMENT_ARTIFACTS } from "./artifact-movement.mjs";
import { extendFirewallTrail } from "./firewall.mjs";
import { diagonalArtilleryNodes, movementHasDirectionComponent, requiredThreadDirection } from "./thread-control.mjs";
import { cressonFlowerbedCommand } from "../effects/flowerbed.mjs";
import { mapGridCells } from "../map-layer-layout.mjs";
import {
  TACTICAL_INFINITY,
  buildTacticalMap,
  chooseCoordinatedMoves,
  choosePursuitPlan,
  chooseSpecialMobilityMove,
  computeGatekeepingScore,
  hasGraphContext,
  isLuredContext,
  playerOneStepTargets,
  playerStepDistancesFrom,
  predictPlayerIntent,
} from "./tactical-ai.mjs";

/*
 * The original prototype only needed one shortest-path hunter.  The real
 * BlackFlow roster contains several families with small, stateful twists.
 * This module keeps those rules declarative: a hunter receives a snapshot of
 * the map and returns commands; the application remains responsible for
 * changing session state, drawing tokens and applying effects.
 */

function nodesOf(context) { return Array.isArray(context.nodes) ? context.nodes : []; }
function nodeById(context, id) { return nodesOf(context).find((node) => node.id === id) || null; }
function memoryOf(context) { return context.memory && typeof context.memory === "object" ? context.memory : {}; }
function randomOf(context) { return typeof context.random === "function" ? context.random : Math.random; }

function twistedDestination(context, nodeId) {
  const link = (context.twistedLinks || []).find(([from, to]) => from === nodeId || to === nodeId);
  return link ? (link[0] === nodeId ? link[1] : link[0]) : null;
}

function isTwistedPair(context, first, second) {
  return (context.twistedLinks || []).some(([from, to]) =>
    (from === first && to === second) || (from === second && to === first));
}

function adjacency(context, includeTwisted = true) {
  const map = new Map(nodesOf(context).map((node) => [node.id, []]));
  for (const edge of context.edges || []) {
    const [from, to] = edge || [];
    if (map.has(from) && map.has(to)) { map.get(from).push(to); map.get(to).push(from); }
  }
  if (includeTwisted) for (const [from, to] of context.twistedLinks || []) {
    if (map.has(from) && map.has(to)) { map.get(from).push(to); map.get(to).push(from); }
  }
  return map;
}

export function pathBetween(context, start, target, { includeTwisted = true } = {}) {
  if (!start || !target) return [];
  if (start === target) return [start];
  const path = weightedPath(context, start, target, { includeTwisted });
  if (path.length || target !== context.player) return path;
  return context.approachPlayer?.(start, includeTwisted) || path;
}
function weightedPath(context, start, target, { includeTwisted = true } = {}) {
  if (!start || !target) return [];
  const graph = new Map(nodesOf(context).map((node) => [node.id, []]));
  for (const edge of context.edges || []) {
    const [from, to] = edge || [];
    if (graph.has(from) && graph.has(to)) {
      graph.get(from).push({ id: to, weight: 1 });
      graph.get(to).push({ id: from, weight: 1 });
    }
  }
  if (includeTwisted) for (const [from, to] of context.twistedLinks || []) {
    if (graph.has(from) && graph.has(to)) {
      // Entering an endpoint places the unit at the paired endpoint; the
      // portal transition itself consumes no additional movement distance.
      graph.get(from).push({ id: to, weight: 0 });
      graph.get(to).push({ id: from, weight: 0 });
    }
  }
  if (!graph.has(start) || !graph.has(target)) return [];
  const distances = new Map([...graph.keys()].map((id) => [id, Number.MAX_SAFE_INTEGER]));
  const previous = new Map(); const deque = [start]; distances.set(start, 0);
  while (deque.length) {
    const current = deque.shift();
    for (const next of graph.get(current) || []) {
      const distance = distances.get(current) + next.weight;
      if (distance >= distances.get(next.id)) continue;
      distances.set(next.id, distance); previous.set(next.id, current);
      if (next.weight === 0) deque.unshift(next.id); else deque.push(next.id);
    }
  }
  if (!Number.isFinite(distances.get(target)) || distances.get(target) === Number.MAX_SAFE_INTEGER) return [];
  const path = [target]; let cursor = target;
  while (previous.has(cursor)) { cursor = previous.get(cursor); path.unshift(cursor); }
  return path;
}

function pathCost(context, path) {
  let cost = 0;
  for (let index = 0; index < path.length - 1; index += 1) {
    // Crossing is free only when it immediately follows a paid step onto the
    // entrance. Starting the turn on a portal endpoint and choosing to travel
    // through it is itself one movement.
    if (!isTwistedPair(context, path[index], path[index + 1]) || index === 0) cost += 1;
  }
  return cost;
}

export function fixedTwentyNodeRange(context, centerId, { includeCenter = true } = {}) {
  return gridRangeNodes(nodesOf(context), centerId, 20, { includeCenter });
}

function distanceToPlayer(context, id) {
  if (id === context.player) return 0;
  // A supplied distance table is normally produced by the application, but
  // it may predate the current twisted-passage links (for example in a
  // preview or an external rule test). Recompute whenever links exist so a
  // portal is treated as a zero-cost transfer to its paired endpoint.
  if (!(context.twistedLinks || []).length
    && context.lineDistances
    && Number.isFinite(Number(context.lineDistances[id]))) return Number(context.lineDistances[id]);
  const path = weightedPath(context, id, context.player);
  if (path.length) return pathCost(context, path);
  return context.lineDistances && Number.isFinite(Number(context.lineDistances[id]))
    ? Number(context.lineDistances[id])
    : Number.MAX_SAFE_INTEGER;
}

function coordinateDistance(context, id) {
  const effectiveId = twistedDestination(context, id) || id;
  const playerId = twistedDestination(context, context.player) || context.player;
  const node = nodeById(context, effectiveId); const player = nodeById(context, playerId);
  if (!node || !player) return Number.MAX_SAFE_INTEGER;
  return Math.max(Math.abs((node.row ?? 0) - (player.row ?? 0)), Math.abs((node.column ?? 0) - (player.column ?? 0)));
}

function euclideanCoordinateDistance(context, id) {
  const effectiveId = twistedDestination(context, id) || id;
  const playerId = twistedDestination(context, context.player) || context.player;
  const node = nodeById(context, effectiveId); const player = nodeById(context, playerId);
  if (!node || !player) return Number.MAX_SAFE_INTEGER;
  return Math.hypot(Number(node.row ?? 0) - Number(player.row ?? 0), Number(node.column ?? 0) - Number(player.column ?? 0));
}

function cardinalDistance(first, second) {
  if (!first || !second) return Number.MAX_SAFE_INTEGER;
  const rowDelta = Math.abs(Number(first.row ?? 0) - Number(second.row ?? 0));
  const columnDelta = Math.abs(Number(first.column ?? 0) - Number(second.column ?? 0));
  if (rowDelta !== 0 && columnDelta !== 0) return Number.MAX_SAFE_INTEGER;
  return rowDelta + columnDelta;
}

function chooseClosest(context, candidates) {
  return candidates.slice().sort((a, b) => distanceToPlayer(context, a.id) - distanceToPlayer(context, b.id) || coordinateDistance(context, a.id) - coordinateDistance(context, b.id))[0] || null;
}

function pathCommands(context, position, target, budget = 1, unitId = "primary") {
  if (context.skipMovement) return [];
  const path = pathBetween(context, position, target);
  const commands = [];
  const remainingBudget = Math.max(0, Math.floor(Number(budget) || 0)
    - Math.max(0, Math.floor(Number(context.restingPortalCosts?.[unitId] || 0))));
  let index = 0; let from = path[0]; let moves = 0;
  while (from && index < path.length - 1 && moves < remainingBudget) {
    const next = path[index + 1];
    if (isTwistedPair(context, from, next)) {
      if (index === 0 && moves === 0) {
        commands.push({ type: "move", unitId, from, to: next, mode: "portal", consumeMove: true });
        moves += 1;
      }
      from = next; index += 1;
      continue;
    }
    commands.push({ type: "move", unitId, from, to: next, mode: "path", consumeMove: true });
    moves += 1; index += 1; from = next;
    const destination = twistedDestination(context, from);
    if (destination && path[index] === destination) { from = destination; index += 1; }
  }
  return commands;
}

function adjacent8(context, position, { includeCurrent = false } = {}) {
  const current = nodeById(context, position); if (!current) return [];
  return nodesOf(context).filter((node) => (includeCurrent || node.id !== position)
    && Math.max(Math.abs((node.row ?? 0) - (current.row ?? 0)), Math.abs((node.column ?? 0) - (current.column ?? 0))) <= 1);
}

function chebyshevDistance(first, second) {
  if (!first || !second) return Number.POSITIVE_INFINITY;
  return Math.max(
    Math.abs(Number(first.row ?? 0) - Number(second.row ?? 0)),
    Math.abs(Number(first.column ?? 0) - Number(second.column ?? 0)),
  );
}

function withinChebyshevRange(context, firstId, secondId, radius = 1) {
  return chebyshevDistance(nodeById(context, firstId), nodeById(context, secondId)) <= radius;
}

function nearestFinal(context, from) {
  const finals = nodesOf(context).filter((node) => ["final", "battle_boss"].includes(node.type) || Number(node.typeCode) === 2);
  return chooseClosest({ ...context, player: from, lineDistances: null }, finals);
}

export function isC5Terminal(context, node) {
  if (!node) return false;
  // Floors III, V and VI end at the dangerous-enemy node rather than the
  // usual "险路尽头" node. The imported fixed maps encode that endpoint as
  // a battle/typeCode 3 node; recognised sessions may expose it as
  // battle_boss or by its formal display name instead.
  const floor = Number(context.floor);
  if ([3, 5, 6].includes(floor)
    && (Number(node.typeCode) === 3 || node.type === "battle")) return true;
  return ["final", "battle_boss"].includes(node.type)
    || Number(node.typeCode) === 2
    || node.displayName === "险路恶敌"
    || node.type === "exit_path"
    || node.displayName === "险路小径";
}

function nearestC5Terminal(context, from) {
  const terminals = nodesOf(context).filter((node) => isC5Terminal(context, node));
  return chooseClosest({ ...context, player: from, lineDistances: null }, terminals);
}

function direction(first, second) {
  const dr = Math.sign((second?.row ?? 0) - (first?.row ?? 0));
  const dc = Math.sign((second?.column ?? 0) - (first?.column ?? 0));
  return `${dr},${dc}`;
}

function straightRoadCommands(context, position, budget = 1, unitId = "primary", { ignorePath = false, distanceMode = "path" } = {}) {
  const current = nodeById(context, position); if (!current) return [];
  const maxSteps = Math.max(0, Math.floor(budget));
  if (!maxSteps) return [];
  const connected = (from, to) => (context.edges || []).some((edge) => edge?.includes(from) && edge?.includes(to));
  const directions = [[0, 1], [0, -1], [1, 0], [-1, 0]];
  const reachable = [];

  // Enumerate every endpoint on each straight ray instead of committing to
  // the closest first step. A-7 may choose any endpoint up to three coordinate
  // cells away; missing intermediate nodes do not block the jump.
  for (const [rowStep, columnStep] of directions) {
    const ray = nodesOf(context).map((node) => {
      const rowDelta = Number(node.row ?? 0) - Number(current.row ?? 0);
      const columnDelta = Number(node.column ?? 0) - Number(current.column ?? 0);
      const step = rowStep ? rowDelta * rowStep : columnDelta * columnStep;
      const onRay = rowStep ? columnDelta === 0 && rowDelta * rowStep > 0 : rowDelta === 0 && columnDelta * columnStep > 0;
      return { node, step, onRay };
    }).filter(({ node, step, onRay }) => node.id !== position && onRay && step <= maxSteps
      && (ignorePath || connected(position, node.id)))
      .sort((first, second) => first.step - second.step || String(first.node.id).localeCompare(String(second.node.id)));
    for (const endpoint of ray) {
      const path = [position, ...ray.filter((candidate) => candidate.step <= endpoint.step).map((candidate) => candidate.node.id)];
      reachable.push({ node: endpoint.node, steps: endpoint.step, direction: `${rowStep},${columnStep}`, path });
    }
  }
  if (!reachable.length) return [];
  const distance = (nodeId) => distanceMode === "euclidean"
    ? euclideanCoordinateDistance(context, nodeId)
    : distanceToPlayer(context, nodeId);
  reachable.sort((first, second) => distance(first.node.id) - distance(second.node.id)
    || euclideanCoordinateDistance(context, first.node.id) - euclideanCoordinateDistance(context, second.node.id)
    || first.steps - second.steps
    || Number(first.node.row ?? 0) - Number(second.node.row ?? 0)
    || Number(first.node.column ?? 0) - Number(second.node.column ?? 0)
    || String(first.node.id).localeCompare(String(second.node.id)));
  const target = reachable[0];
  return target.path.slice(1).map((to, index) => ({
    type: "move",
    unitId,
    from: target.path[index],
    to,
    mode: "line",
    ignorePath,
    range: target.steps,
    consumeMove: true,
  }));
}

function straightReachableCommands(context, position, unitId = "primary") {
  const current = nodeById(context, position); if (!current) return [];
  const edges = context.edges || [];
  const connected = (from, to) => edges.some((edge) => edge?.includes(from) && edge?.includes(to));
  const candidates = [];
  const directions = [[0, 1], [0, -1], [1, 0], [-1, 0]];
  for (const [rowStep, columnStep] of directions) {
    let from = position;
    while (true) {
      const fromNode = nodeById(context, from); if (!fromNode) break;
      const next = nodesOf(context).find((node) => Number(node.row ?? 0) - Number(fromNode.row ?? 0) === rowStep
        && Number(node.column ?? 0) - Number(fromNode.column ?? 0) === columnStep
        && connected(from, node.id));
      if (!next) break;
      candidates.push({ node: next, steps: candidates.filter((candidate) => candidate.direction === `${rowStep},${columnStep}`).length + 1, direction: `${rowStep},${columnStep}` });
      from = next.id;
    }
  }
  const target = candidates.sort((a, b) => distanceToPlayer(context, a.node.id) - distanceToPlayer(context, b.node.id)
    || a.steps - b.steps
    || Number(a.node.row ?? 0) - Number(b.node.row ?? 0)
    || Number(a.node.column ?? 0) - Number(b.node.column ?? 0)
    || String(a.node.id).localeCompare(String(b.node.id)))[0];
  if (!target) return [];
  const commands = []; let from = position;
  for (let step = 0; step < target.steps; step += 1) {
    const fromNode = nodeById(context, from); if (!fromNode) break;
    const next = nodesOf(context).find((node) => Number(node.row ?? 0) - Number(fromNode.row ?? 0) === Number(target.direction.split(",")[0])
      && Number(node.column ?? 0) - Number(fromNode.column ?? 0) === Number(target.direction.split(",")[1])
      && connected(from, node.id));
    if (!next) break;
    commands.push({ type: "move", unitId, from, to: next.id, mode: "line", ignorePath: false, consumeMove: true });
    from = next.id;
  }
  return commands;
}

function flightMove(context, position, unitId = "primary", budget = 1, preferCoordinate = false) {
  const commands = []; let from = position;
  for (let step = 0; step < budget; step += 1) {
    const candidates = adjacent8(context, from); const target = (preferCoordinate ? candidates.slice().sort((a, b) => coordinateDistance({ ...context, hunter: from }, a.id) - coordinateDistance({ ...context, hunter: from }, b.id) || distanceToPlayer({ ...context, hunter: from }, a.id) - distanceToPlayer({ ...context, hunter: from }, b.id))[0] : chooseClosest({ ...context, hunter: from }, candidates)); if (!target) break;
    commands.push({ type: "move", unitId, from, to: target.id, mode: "flight", ignorePath: true, range: 1, directions: 8, consumeMove: true }); from = target.id;
  }
  return commands;
}

function rangedAttack(context, range, extra = {}) {
  const distance = distanceToPlayer(context, context.hunter);
  return distance <= range ? [{ type: "attack", target: context.player, range, ...extra }] : [];
}

function spawnCommand(unitId, hunterId, position, extra = {}) {
  return { type: "spawn", unitId, hunterId, position, ...extra };
}

function graphDistance(context, first, second) {
  if (first === second) return 0;
  const path = pathBetween(context, first, second);
  return path.length ? pathCost(context, path) : Number.MAX_SAFE_INTEGER;
}

// Pick far-away nodes while maximizing the distance between selected nodes.
// B-10 starts at the first (primary) node, so keeping the current position as
// the anchor preserves the normal farthest spawn while placing the two extra
// hunters in other corners whenever the map has viable alternatives.
function spreadSpawnPositions(context, count = 3, anchor = context.hunter) {
  const candidates = nodesOf(context).filter((node) => node.id !== context.player);
  if (!candidates.length || count <= 0) return [];
  const ranked = candidates.map((node) => ({
    node,
    playerDistance: distanceToPlayer(context, node.id),
  })).sort((a, b) => b.playerDistance - a.playerDistance
    || Number(a.node.row ?? 0) - Number(b.node.row ?? 0)
    || Number(a.node.column ?? 0) - Number(b.node.column ?? 0)
    || String(a.node.id).localeCompare(String(b.node.id)));
  const poolSize = Math.min(ranked.length, Math.max(count * 5, count));
  const pool = ranked.slice(0, poolSize);
  const selected = [];
  const anchorEntry = pool.find((entry) => entry.node.id === anchor)
    || ranked.find((entry) => entry.node.id === anchor)
    || pool[0];
  if (anchorEntry) selected.push(anchorEntry.node.id);

  while (selected.length < count) {
    const remaining = ranked.filter((entry) => !selected.includes(entry.node.id));
    if (!remaining.length) break;
    const preferred = remaining.filter((entry) => pool.includes(entry));
    const choices = preferred.length ? preferred : remaining;
    const separated = choices.filter((entry) => selected.every((id) => graphDistance(context, entry.node.id, id) > 1));
    const available = separated.length ? separated : choices;
    available.sort((a, b) => {
      const separationA = Math.min(...selected.map((id) => graphDistance(context, a.node.id, id)));
      const separationB = Math.min(...selected.map((id) => graphDistance(context, b.node.id, id)));
      return separationB - separationA
        || b.playerDistance - a.playerDistance
        || Number(a.node.row ?? 0) - Number(b.node.row ?? 0)
        || Number(a.node.column ?? 0) - Number(b.node.column ?? 0)
        || String(a.node.id).localeCompare(String(b.node.id));
    });
    selected.push(available[0].node.id);
  }
  return selected;
}

class AdvancedHunter extends HunterBase {
  get code() { return ""; }
  get ruleClass() { return "advanced"; }
  spawnPosition(context = {}) { return context.farthestNode || this.position; }
  memory(context) { return memoryOf(context); }
  targetPath(context, position = this.position, target = context.player) { return pathBetween(context, position, target); }
}

export class C2Hunter extends AdvancedHunter {
  get id() { return "c2"; }
  get code() { return "C-2"; }
  get name() { return "“寒灾”"; }
  get description() { return "每回合沿路线移动1格；封印经过的地块，玩家进入被封印的地块时视为被追猎"; }
  move(context = {}, attackContext = context) {
    if (context.skipMovement) return [];
    const memory = this.memory(context);
    const existingVisited = new Set(Array.isArray(memory.visitedNodes) ? memory.visitedNodes : []);
    // The trail is evaluated when the player arrives. The hunter can still
    // use previous trail nodes while pursuing the player.
    const smart = this.smartPathMove(context, {
      budget: 1,
      style: "gatekeeper",
      attackContext,
      baseBlockedSet: existingVisited,
      extraBlockedFn: (plan) => {
        const nextBlocked = new Set(existingVisited);
        for (const id of plan.visited || []) nextBlocked.add(id);
        return nextBlocked;
      },
    });
    return smart || pathCommands(context, this.position, context.player, 1);
  }
}

export class C3Hunter extends AdvancedHunter {
  get id() { return "c3"; }
  get code() { return "C-3"; }
  get name() { return "腐败骑士、凋零骑士 双子骑士"; }
  get description() { return "每回合沿路线移动1格；第5回合开始后凋零骑士/腐败骑士中随机一人退场，另一人改为移动4格"; }
  movesThisTurn() { return this.steps >= 5 ? 4 : 1; }
  spawnUnits(context = {}) {
    // Keep the primary knight at the normal farthest spawn and place its
    // partner in another distant, preferably non-adjacent corner. This uses
    // the same spread policy as A-2 and B-10.
    const positions = spreadSpawnPositions(context, 2, this.position);
    const partnerPosition = positions.find((position) => position !== this.position)
      || nodesOf(context).find((node) => node.id !== context.player && node.id !== this.position)?.id
      || this.position;
    return [spawnCommand("c3-second", "c3", partnerPosition, { role: "partner" })];
  }
  move(context = {}, attackContext = context) {
    const memory = this.memory(context); const commands = [];
    const partner = (context.units || []).find((unit) => unit.unitId === "c3-second" && unit.alive !== false);
    let partnerPosition = partner?.position;
    if (!memory.spawned) {
      const [spawn] = this.spawnUnits(context);
      commands.push(spawn);
      partnerPosition ??= spawn.position;
      memory.spawned = true;
    }
    const turn = Number(context.turn || this.steps || 0);
    if (!memory.enraged && memory.enragedUnit) memory.enraged = true;
    if (turn >= 5 && !memory.enraged && !context.stunnedUnits?.size) {
      const primaryEnraged = randomOf(context)() < .5;
      memory.enraged = true; memory.enragedUnit = primaryEnraged ? "primary" : "c3-second";
      commands.push({ type: "effect", effect: "c3-enrage", unitId: memory.enragedUnit, moveBudget: 4 });
      const disappearingUnit = primaryEnraged ? "c3-second" : "primary";
      commands.push({
        type: "despawn",
        unitId: disappearingUnit,
        animation: "die",
        // The two knight models expose different-length Die clips. Keep the
        // unit visible until its complete clip has played, then remove it.
        animationDuration: disappearingUnit === "primary" ? 2000 : 2700,
        reason: "C-3 狂暴后另一名追猎者消失"
      });
    }
    if (memory.enraged) {
      const survivor = memory.enragedUnit;
      const position = survivor === "primary" ? this.position : partnerPosition;
      const smart = this.smartPathMove(context, {
        startId: position,
        unitId: survivor,
        budget: 4,
        style: "aggressive",
        attackContext,
      });
      return [...commands, ...(smart || pathCommands(context, position, context.player, 4, survivor))];
    }
    const lured = isLuredContext(context, attackContext);
    if (!context.skipMovement && !lured && hasGraphContext(context) && partner && partnerPosition) {
      const tmap = buildTacticalMap(context);
      if (tmap.byId.has(this.position) && tmap.byId.has(partnerPosition) && tmap.byId.has(context.player)) {
        const coordinated = chooseCoordinatedMoves(tmap, context, [
          { unitId: "primary", position: this.position, budget: 1, lastNodeId: memory.aiLastNodes?.primary || null },
          { unitId: "c3-second", position: partnerPosition, budget: 1, lastNodeId: memory.aiLastNodes?.["c3-second"] || null },
        ]);
        if (coordinated.length) return [...commands, ...coordinated];
      }
    }
    commands.push(...pathCommands(context, this.position, context.player, 1));
    if (partner) commands.push(...pathCommands(context, partner.position, context.player, 1, "c3-second"));
    return commands;
  }
}

export class C4Hunter extends AdvancedHunter {
  get id() { return "c4"; }
  get code() { return "C-4"; }
  get name() { return "“三头犬”"; }
  get description() { return "每回合沿路线移动3格；追上玩家后若玩家选择丢弃一件背包物品则不进入追猎并原地沉睡3回合"; }
  movesThisTurn() { return 3; }
  move(context = {}, attackContext = context) {
    const memory = this.memory(context); const position = Object.prototype.hasOwnProperty.call(context, "hunter") ? context.hunter : this.position;
    if (position !== context.player && memory.itemDemandPending) memory.itemDemandPending = false;
    if (position === context.player || Number(memory.sleepUntil || 0) >= Number(context.turn || 0)) return [];
    const smart = this.smartPathMove(context, { startId: position, budget: 3, style: "aggressive", attackContext });
    return smart || super.move(context);
  }
  attack(context = {}) {
    const memory = this.memory(context);
    if ((context.hunter ?? this.position) !== context.player || Number(memory.sleepUntil || 0) >= Number(context.turn || 0)) return [];
    if (memory.itemDemandPending) return [];
    memory.itemDemandPending = true;
    return [{ type: "effect", effect: "c4-item-demand", nodeId: context.player, reason: "C-4 追上玩家并索要一个加工品" }];
  }
}

export class C5Hunter extends AdvancedHunter {
  get id() { return "c5"; }
  get code() { return "C-5"; }
  get name() { return "杰斯顿·威廉姆斯 杰斯顿"; }
  get description() { return "杰斯顿不追猎玩家，与玩家从同一格出发；若杰斯顿比玩家先到达“险路尽头”或“险路小径”，视为玩家被追猎"; }
  spawnPosition(context = {}) { return context.player || this.position; }
  attack(context = {}) {
    const memory = memoryOf(context);
    return memory.c5JestonReachedTerminal && !memory.c5PlayerReachedTerminal
      ? [{ type: "attack", target: context.player, trigger: "final-node" }]
      : [];
  }
  move(context = {}) {
    const memory = memoryOf(context);
    if (isC5Terminal(context, nodeById(context, context.player))) memory.c5PlayerReachedTerminal = true;
    if (isC5Terminal(context, nodeById(context, this.position))) memory.c5JestonReachedTerminal = true;
    if (memory.c5PlayerReachedTerminal || memory.c5JestonReachedTerminal) return [];
    const terminals = nodesOf(context).filter((node) => isC5Terminal(context, node));
    let final = null;
    if (terminals.length && hasGraphContext(context)) {
      const tmap = buildTacticalMap(context);
      const jestonDist = tmap.distancesFrom(this.position);
      const playerDist = context.player && tmap.byId.has(context.player)
        ? playerStepDistancesFrom(tmap, context.player, { respectFirewall: true, maxSteps: 20 })
        : new Map();
      const ranked = terminals
        .map((node) => {
          const dj = jestonDist.get(node.id) ?? TACTICAL_INFINITY;
          const dp = playerDist.get(node.id) ?? TACTICAL_INFINITY;
          const lead = dp - dj; // 正数表示杰斯顿领先玩家到达
          return { node, dj, dp, lead, winning: dj < dp };
        })
        .filter((item) => item.dj < TACTICAL_INFINITY)
        .sort((a, b) => (a.winning === b.winning ? 0 : (a.winning ? -1 : 1))
          || (a.winning ? (a.dj - b.dj || b.lead - a.lead) : (b.lead - a.lead || a.dj - b.dj))
          || String(a.node.id).localeCompare(String(b.node.id)));
      final = ranked[0]?.node || null;
    }
    if (!final) final = nearestC5Terminal(context, this.position);
    const commands = final ? pathCommands(context, this.position, final.id, 1) : [];
    for (const command of commands) {
      if (command.type === "move" && isC5Terminal(context, nodeById(context, command.to))) {
        memory.c5JestonReachedTerminal = true;
        memory.c5JestonTerminal = command.to;
        break;
      }
    }
    return commands;
  }
}

export class C6Hunter extends AdvancedHunter {
  get id() { return "c6"; }
  get code() { return "C-6"; }
  get name() { return "“变形者集群”"; }
  get description() { return "每回合沿路线移动1格；第4回合开始时变为一个随机的其他追猎者"; }
  move(context = {}, attackContext = context) {
    const memory = this.memory(context);
    if (this.steps >= 4 && !memory.transformed) {
      const pool = context.bossPool || ["a5", "a6", "a7", "a8", "a10", "b6", "b7"];
      const hunterId = pool[Math.floor(randomOf(context)() * pool.length)] || "a10";
      memory.transformed = true; memory.transformedHunterId = hunterId;
      return [{
        type: "transform",
        hunterId,
        animation: "2_die_begin",
        animationDuration: 1000,
        reason: "C-6 第四回合变形"
      }];
    }
    const smart = this.smartPathMove(context, { budget: 1, style: "balanced", attackContext });
    return smart || pathCommands(context, this.position, context.player, 1);
  }
}

export class C7Hunter extends AdvancedHunter {
  get id() { return "c7"; }
  get code() { return "C-7"; }
  get name() { return "“复仇者”"; }
  get description() { return "每回合可使用加工品“报废轮子”进行移动；第5回合开始后每回合可以移动2次"; }
  movesThisTurn() { return Number(this.steps) >= 5 ? 2 : 1; }
  visualStateForTurn({ turn = this.steps, plannedMoveCount = 0 } = {}) {
    const skillMove = Number(turn) >= 5 && plannedMoveCount > 0;
    return { skillMove, preludeBefore: skillMove ? [{ animation: "skill_begin", waitForEnd: true, playbackRate: 1.5 }] : [] };
  }
  animationFor(action, { skillMove = false } = {}) {
    return action === "move" && skillMove ? "skill_loop" : action;
  }
  move(context = {}) {
    const turn = Number(context.turn || this.steps || 0);
    const commandCount = turn >= 5 ? 2 : 1;
    const options = { consumeArtifact: false, targetPreference: "geometry", excludedNodeIds: [this.position] };
    const firstTargets = artifactMoveCandidates({ nodes: nodesOf(context), position: this.position, artifact: "m01" });
    const playerIsDirectTarget = firstTargets.some((node) => node.id === context.player);
    const twoMoveTargets = commandCount > 1 && !playerIsDirectTarget
      ? firstTargets.filter((first) => artifactMoveCandidates({ nodes: nodesOf(context), position: first.id, artifact: "m01" })
        .some((second) => second.id === context.player))
      : [];
    const commands = [];
    let position = this.position;
    for (let index = 0; index < commandCount; index += 1) {
      const moveOptions = index === 0 && twoMoveTargets.length
        ? { ...options, excludedNodeIds: firstTargets.filter((node) => !twoMoveTargets.includes(node)).map((node) => node.id) }
        : options;
      const moves = mimicArtifactMoveCommands(context, position, "m01", "primary", "C-7", {
        ...moveOptions, remainingUses: commandCount - index,
      });
      const move = moves.find((command) => command.type === "move");
      if (!move) break;
      commands.push({ type: "use-item", itemId: "m01", automatic: true, consume: false, reason: "C-7 使用报废轮子" });
      commands.push(move);
      position = move.to;
      if (position === context.player) break;
    }
    return commands;
  }
}

export class C8Hunter extends AdvancedHunter {
  get id() { return "c8"; }
  get code() { return "C-8"; }
  get name() { return "火龙"; }
  get description() { return "交替移动 · 地面追逐 / 八方向飞行"; }
  animationFor(action, { mode = "01", flight = false } = {}) {
    if (action === "move") return mode === "02" ? "b_move" : "move";
    if (action === "idle") return mode === "02" ? "b_idle" : "idle";
    if (action === "attack" && mode === "02") return "b_attack";
    return action;
  }
  visualStateForTurn({ phase = 1 } = {}) {
    const flight = this.steps > 0 && this.steps % 2 === 0;
    const landing = flight;
    const takeoff = !flight ? [{ animation: "takeoff", duration: 1450 }] : [];
    const fall = landing ? [
      { animation: "fall_start", duration: 650 },
      { animation: "fall_loop", duration: 950, repeat: 2 },
      { animation: "fall_end", duration: 1000 },
    ] : [];
    return {
      phase, mode: flight ? "01" : "02", flight,
      landing,
      prelude: flight ? fall : takeoff,
      preludeBefore: [],
      preludeAfter: flight ? fall : takeoff,
      transitionTiming: "after-move",
    };
  }
  move(context = {}, attackContext = context) {
    if (this.steps % 2 === 1) {
      const smart = this.smartPathMove(context, { budget: 1, style: "balanced", attackContext });
      return smart || super.move({ ...context, moveBudget: 1 });
    }
    if (!context.skipMovement && !isLuredContext(context, attackContext) && hasGraphContext(context)) {
      const tmap = buildTacticalMap(context);
      const startId = this.position ?? context.hunter;
      if (startId && tmap.byId.has(startId) && context.player && tmap.byId.has(context.player)) {
        const targetId = chooseSpecialMobilityMove(tmap, context, {
          startId,
          playerId: context.player,
          candidateGenerator: (fromId) => adjacent8(context, fromId).map((n) => n.id),
          lastNodeId: context.memory?.aiLastNodes?.primary || null,
          maxSearchHops: 8,
        });
        if (targetId) {
          return [{ type: "move", unitId: "primary", from: startId, to: targetId, mode: "flight", ignorePath: true, range: 1, directions: 8, consumeMove: true }];
        }
      }
    }
    return flightMove(context, this.position);
  }
}

export class B3Hunter extends AdvancedHunter {
  get id() { return "b3"; }
  get code() { return "B-3"; }
  get name() { return "“皇帝的利刃”，追猎者"; }
  get description() { return "每回合沿路线移动1格<br />每第3回合随机选择一个地块并在其周围12格覆盖“国度”，玩家处于国度地块内时无法使用加工品进行移动，且皇帝的利刃改为移动6格。"; }
  move(context = {}, attackContext = context) {
    const player = attackContext?.player ?? context.player;
    const memory = this.memory(context); const kingdom = new Set(memory.kingdomNodes || []);
    const turn = Number(context.turn || this.steps || 0);
    const commands = [];
    let castKingdom = false;
    if (turn > 0 && turn % 3 === 0) {
      const candidates = nodesOf(context).filter((node) => !node.disabled && !node.blocked);
      const random = randomOf(context);
      const center = candidates.length ? candidates[Math.min(candidates.length - 1, Math.floor(random() * candidates.length))] : null;
      if (center) {
        const covered = gridRangeNodes(nodesOf(context), center.id, 12).map((node) => node.id);
        kingdom.clear(); covered.forEach((id) => kingdom.add(id));
        memory.kingdomCenter = center.id;
        castKingdom = true;
      }
    }
    // The player's current cell controls the bonus, regardless of where the
    // hunter starts or which cells it crosses during its movement.
    const movementBudget = kingdom.has(player) ? 6 : 1;
    const suppliedBudget = Number(context.moveBudget);
    const configuredBudget = Number.isFinite(suppliedBudget) && suppliedBudget !== 1
      ? Math.min(movementBudget, Math.floor(suppliedBudget))
      : movementBudget;
    const budget = Math.max(0, configuredBudget
      - Math.max(0, Math.floor(Number(context.restingPortalCosts?.primary || 0))));
    const smart = !context.skipMovement && budget > 0
      ? this.smartPathMove(context, {
        budget,
        style: kingdom.has(player) ? "aggressive" : "gatekeeper",
        attackContext,
        extraBonusFn: (plan, tmap, intent) => {
          if (!kingdom.size) return 0;
          // 优先把玩家压制在国度圈内（禁止加工品逃生）
          let bonus = kingdom.has(player) ? 80 : 0;
          if (!kingdom.has(plan.landing) && kingdom.has(player)) bonus -= 40;
          if (intent.priorityExitNodes.some((e) => !kingdom.has(e.id) && tmap.dist(plan.landing, e.id) <= 1)) bonus += 90;
          return bonus;
        },
      })
      : null;
    if (smart) {
      commands.push(...smart);
    } else {
      const path = pathBetween(context, this.position, context.player);
      let index = 0; let moves = 0;
      while (index < path.length - 1 && moves < budget) {
        const from = path[index]; const to = path[index + 1];
        if (isTwistedPair(context, from, to)) {
          // If the turn starts on the endpoint, choosing to transfer spends one
          // movement. A transfer immediately following a paid step onto the
          // endpoint is automatic and remains part of that same step.
          if (index === 0 && moves === 0) {
            commands.push({ type: "move", from, to, mode: "portal", consumeMove: true });
            moves += 1;
          }
          index += 1;
          continue;
        }
        commands.push({ type: "move", from, to, mode: "path", consumeMove: true });
        moves += 1;
        index += 1;
      }
    }
    memory.kingdomNodes = [...kingdom];
    if (kingdom.size) commands.unshift({ type: "effect", effect: "kingdom", nodeIds: [...kingdom], centerNodeId: memory.kingdomCenter, castKingdom, itemMovement: "foot-only-inside", persistent: true });
    return commands;
  }
}

export class B4Hunter extends AdvancedHunter {
  get id() { return "b4"; }
  get code() { return "B-4"; }
  get name() { return "狂躁异质裂兽"; }
  get description() { return "每回合沿路线移动4格；追上玩家后若玩家选择以当前编队阵容挑战16-12深埋地底常规模式则不进入追猎，挑战成功后狂躁异质裂兽从地图上消失"; }
  movesThisTurn() { return 4; }
  attack(context = {}) {
    const rawPosition = Object.prototype.hasOwnProperty.call(context, "hunter") ? context.hunter : this.position;
    const position = twistedDestination(context, rawPosition) || rawPosition;
    const playerId = twistedDestination(context, context.player) || context.player;
    if (!position || !playerId) return [];
    const hunterNode = nodeById(context, position);
    const playerNode = nodeById(context, playerId);
    const facing = hunterNode && playerNode && Number(playerNode.column) !== Number(hunterNode.column)
      ? (Number(playerNode.column) < Number(hunterNode.column) ? -1 : 1)
      : null;
    if (position !== playerId) return [];
    const memory = memoryOf(context);
    if (memory.b4ChallengePending) return [];
    memory.b4ChallengePending = true;
    return [{ type: "effect", effect: "b4-challenge-demand", target: context.player, ...(facing === null ? {} : { facing }) }];
  }
  move(context = {}, attackContext = context) {
    if ((context.hunter || this.position) === context.player || memoryOf(context).b4ChallengePending) return [];
    const smart = this.smartPathMove(context, { budget: 4, style: "aggressive", attackContext });
    return smart || super.move(context);
  }
}

export class B5Hunter extends AdvancedHunter {
  get id() { return "b5"; }
  get code() { return "B-5"; }
  get name() { return "无垠回荡克雷松"; }
  get description() { return "每回合随机移动到所在区域的一格。第4、5层每次移动后，会在落点留下十字形的5格花圃。玩家移动后的最终落点只要在已有花圃内，克雷松就立即连续随机移动3次。"; }
  attack(context = {}) {
    const position = context.hunter === undefined ? this.position : context.hunter;
    return position && position === context.player
      ? [{ type: "attack", target: context.player, trigger: "same-node" }]
      : [];
  }
  move(context = {}) {
    if (context.skipMovement) return [];
    const layer = nodeById(context, this.position)?.mapLayer;
    const candidates = nodesOf(context).filter((node) => node.mapLayer === layer
      && node.id !== this.position && !node.disabled && !node.blocked);
    if (!candidates.length) return [];
    const target = candidates[Math.floor(randomOf(context)() * candidates.length)];
    const commands = [{ type: "move", from: this.position, to: target.id, mode: "random-global", random: true, ignorePath: true, consumeMove: true }];
    const flowerbed = cressonFlowerbedCommand(nodesOf(context), target.id, context.floor);
    if (flowerbed) commands.push(flowerbed);
    return commands;
  }
}

export class B6Hunter extends AdvancedHunter {
  get id() { return "b6"; }
  get code() { return "B-6"; }
  get name() { return "伊莎玛拉，腐化之心"; }
  get description() { return "变身前不移动。伊莎玛拉之泪有80%概率出现在距玩家曼哈顿距离3以内的节点，20%概率出现在更远处。3回合内未抵达泪滴则变身，及时抵达可阻止变身，并在2回合后重新标记。变身后每回合沿路线移动1格，玩家处于周围20格范围内会被追猎。"; }
  spawnPosition() { return null; }
  initialCommands(context = {}, turn = 0) {
    const memory = this.memory(context);
    if (memory.enraged || memory.summonNode) return [];
    const candidates = nodesOf(context).filter((node) => node.id !== context.player && !node.disabled && !node.blocked);
    const player = nodeById(context, context.player);
    const nearby = [];
    const distant = [];
    for (const node of candidates) {
      const distance = player ? Math.abs(node.row - player.row) + Math.abs(node.column - player.column) : Infinity;
      (distance <= 3 ? nearby : distant).push(node);
    }
    const random = randomOf(context);
    const pool = nearby.length && distant.length ? (random() < .8 ? nearby : distant) : candidates;
    const target = pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];
    memory.b6Initialized = true;
    if (!target) return [];
    memory.summonNode = target.id; memory.summonUntil = Number(turn) + 3;
    return [{ type: "effect", effect: "summon", summonId: "b6-summon", nodeId: target.id, expiresTurn: memory.summonUntil }];
  }
  visualStateForTurn({ phase = 1, mode = "01", plannedMoveCount = 0, transformed = false } = {}) {
    return { phase, mode, plannedMoveCount, transformed, prelude: [] };
  }
  animationFor(action, { transformed = false } = {}) {
    if (!transformed) return action;
    return ({ idle: "idle_02", attack: "attack_02", move: "move_02" })[action] || action;
  }
  resolveArrival(context = {}) {
    const memory = this.memory(context);
    if (memory.enraged || !memory.summonNode) return [];
    const start = context.playerPath?.[0] || context.playerPrevious;
    if (context.player !== memory.summonNode && !(context.playerMoved && start === memory.summonNode)) return [];
    const nodeId = memory.summonNode;
    const turn = Number(context.turn ?? this.steps);
    memory.b6Initialized = true; memory.summonNode = null; memory.peaceUntil = turn + 2;
    return [
      { type: "effect", effect: "summon-clear", summonId: "b6-summon", nodeId, reason: "伊莎玛拉之泪已被玩家抵达，变身被阻止" },
      { type: "effect", effect: "b6-peace", turns: 2, until: memory.peaceUntil },
    ];
  }
  move(context = {}, attackContext = context) {
    const memory = this.memory(context); const commands = [];
    const turn = Number(context.turn ?? this.steps);
    if (memory.enraged) {
      const smart = this.smartPathMove(context, {
        budget: 1,
        style: "aggressive",
        attackContext,
        attackChecker: (landingId, playerId, tmap) => {
          const effLanding = tmap.effectiveId(landingId);
          const effPlayer = tmap.effectiveId(playerId);
          const rangeIds = fixedTwentyNodeRange(context, effLanding).map((n) => n.id);
          return rangeIds.includes(playerId) || rangeIds.includes(effPlayer);
        },
        threatZoneFn: (landingId, tmap) => {
          const effLanding = tmap.effectiveId(landingId);
          return new Set(fixedTwentyNodeRange(context, effLanding).map((n) => n.id));
        },
      });
      return smart || pathCommands(context, this.position, context.player, 1);
    }
    if (memory.summonNode || memory.peaceUntil != null) memory.b6Initialized = true;
    if (!memory.b6Initialized && !memory.summonNode) commands.push(...this.initialCommands(context, Math.max(0, turn - 1)));
    const peaceActive = memory.peaceUntil != null && Number(memory.peaceUntil) >= turn;
    if (!memory.summonNode && !peaceActive) commands.push(...this.initialCommands(context, turn));
    // A player action only checks its two endpoints. Passing through a summon
    // on an intermediate node does not count as stepping on it; the current
    // player position is the post-action endpoint (including a tunnel exit).
    const arrived = this.resolveArrival(context);
    if (arrived.length) commands.push(...arrived);
    else if (memory.summonNode && turn >= Number(memory.summonUntil || 0)) {
      const summonNode = memory.summonNode;
      memory.summonNode = null; memory.enraged = true; memory.b6MonsterNode = summonNode;
      commands.push({ type: "effect", effect: "b6-transform", nodeId: summonNode, attackRange: 20 });
      commands.unshift({ type: "effect", effect: "summon-clear", summonId: "b6-summon", nodeId: summonNode, reason: "B-6 召唤物倒计时结束" });
    }
    return commands;
  }
  attack(context = {}) {
    const memory = this.memory(context);
    if (Number(memory.peaceUntil || 0) >= Number(context.turn || 0)) return [];
    if (!memory.enraged) return [];
    const position = context.hunter ?? this.position;
    const nodeIds = fixedTwentyNodeRange(context, position).map((node) => node.id);
    return nodeIds.includes(context.player)
      ? [{ type: "attack", target: context.player, trigger: "b6-wide-range", range: 20, rangeType: "node-set", rangeNodeIds: nodeIds }]
      : [];
  }
}

export class B7Hunter extends AdvancedHunter {
  get id() { return "b7"; }
  get code() { return "B-7"; }
  get name() { return "安纳斯塔西奥，赎罪者"; }
  get description() { return "每回合可使用加工品“气垫底座”进行移动"; }
  move(context = {}) {
    const moves = mimicArtifactMoveCommands(context, this.position, "m05", "primary", "B-7", {
      consumeArtifact: false, targetPreference: "geometry"
    });
    return moves.some((command) => command.type === "move")
      ? [{ type: "use-item", itemId: "m05", automatic: true, consume: false, reason: "B-7 使用气垫底座" }, ...moves]
      : moves;
  }
}

export function chooseTongueMovePlan(context = {}, fromId = null, targetId = null) {
  if (!fromId || !targetId || !hasGraphContext(context)) return pathBetween(context, fromId, targetId);
  const tmap = buildTacticalMap(context);
  if (!tmap.byId.has(fromId) || !tmap.byId.has(targetId)) return pathBetween(context, fromId, targetId);
  if (fromId === targetId) return [fromId];
  const actions = tmap.stepNeighbors(fromId);
  if (!actions.length) return pathBetween(context, fromId, targetId);

  const intent = predictPlayerIntent(tmap, context, { playerId: targetId });
  const playerReach = playerOneStepTargets(tmap, targetId, { respectFirewall: true });
  const nonExitPlayerReach = playerReach.filter((id) => !tmap.isExit(id));
  const playerOnExit = tmap.isExit(targetId);

  let bestAction = null;
  let bestScore = -Infinity;

  for (const action of actions) {
    const landing = action.landing;
    const isDirectKill = landing === targetId || tmap.effectiveId(landing) === tmap.effectiveId(targetId);
    const reqDir = requiredThreadDirection(tmap.nodes, [fromId, action.moveTo]);
    let legalMoves = playerReach;
    let legalNonExitMoves = nonExitPlayerReach;
    if (reqDir) {
      legalMoves = playerReach.filter((nextId) => movementHasDirectionComponent(tmap.nodes, targetId, nextId, reqDir));
      legalNonExitMoves = legalMoves.filter((id) => !tmap.isExit(id));
    }

    // 逼玩家零合法非致命反方向步（直接违规触发追猎）给最高绝杀分
    const safeLegal = legalNonExitMoves.filter((id) => id !== landing && tmap.effectiveId(id) !== tmap.effectiveId(landing));
    let trapScore = 0;
    if (isDirectKill) {
      trapScore = playerOnExit ? 18000 : 100000;
    } else if (reqDir && playerReach.length > 0 && legalMoves.length === 0) {
      trapScore = 75000;
    } else if (reqDir && safeLegal.length === 0 && legalMoves.every((id) => !tmap.isExit(id))) {
      trapScore = 60000;
    } else if (reqDir) {
      trapScore = Math.max(0, 6 - safeLegal.length) * 140;
      // 评估被迫移动方向对玩家去出口 / 高价值点的阻断程度
      for (const safeId of safeLegal) {
        const info = tmap.meta.get(safeId);
        if (info?.isCombat) trapScore -= 85 * intent.farmDesire;
        if (tmap.effectiveDegree(safeId) <= 1) trapScore += 180;
      }
      if (safeLegal.length > 0 && !legalMoves.some((id) => tmap.isExit(id)) && intent.exitUrgency >= 0.45) {
        trapScore += 320 * intent.exitUrgency;
      }
    }

    const d = tmap.dist(landing, targetId);
    const gateScore = computeGatekeepingScore(tmap, intent, targetId, new Set([landing])) * 0.8;
    const score = trapScore - (d >= TACTICAL_INFINITY ? 20 : d) * 140 + gateScore;

    if (score > bestScore || (score === bestScore && String(action.moveTo).localeCompare(String(bestAction?.moveTo ?? "")) < 0)) {
      bestScore = score;
      bestAction = action;
    }
  }

  if (!bestAction) return pathBetween(context, fromId, targetId);
  const rest = pathBetween(context, bestAction.landing, targetId);
  if (bestAction.mode === "portal") {
    return rest.length >= 1 ? [fromId, ...rest] : [fromId, bestAction.moveTo];
  }
  const hasAutoTeleport = bestAction.moveTo !== bestAction.landing;
  if (hasAutoTeleport) {
    return rest.length >= 1 ? [fromId, bestAction.moveTo, ...rest] : [fromId, bestAction.moveTo, bestAction.landing];
  }
  return rest.length >= 1 ? [fromId, ...rest] : [fromId, bestAction.moveTo];
}

export class B9Hunter extends AdvancedHunter {
  get id() { return "b9"; }
  get code() { return "B-9"; }
  get name() { return "“剧团喉舌”"; }
  get description() { return "每回合沿路线移动1格。玩家位移须包含与喉舌预告的下一步相反的分量，斜向也可，否则触发追猎。原地行动时喉舌多走1步。本能的召唤生效时，喉舌改追诱饵，丝线限制暂停。"; }
  move(context = {}, attackContext = context) {
    if (context.skipMovement) return [];
    const lured = isLuredContext(context, attackContext);
    const hasExplicitThreadPath = Array.isArray(context.threadPath) && context.threadPath.length >= 2;
    const moveBudget = !context.skipPlayerTurn && context.playerMoved === false ? 2 : 1;
    if (hasExplicitThreadPath) {
      return super.move({ ...context, path: context.threadPath, moveBudget });
    }
    if (!lured && hasGraphContext(context)) {
      const firstPath = chooseTongueMovePlan(context, this.position, context.player);
      const firstStep = super.move({ ...context, path: firstPath, moveBudget: 1 });
      if (moveBudget <= 1 || !firstStep.length) return firstStep;
      const lastCmd = firstStep.at(-1);
      const landing = twistedDestination(context, lastCmd.to) || lastCmd.to;
      if (landing === context.player) return firstStep;
      const secondSmart = this.smartPathMove(context, { startId: landing, budget: 1, style: "aggressive", attackContext });
      if (secondSmart?.length) return [...firstStep, ...secondSmart];
      const secondPath = pathBetween(context, landing, context.player);
      return [...firstStep, ...super.move({ ...context, hunter: landing, path: secondPath, moveBudget: 1 })];
    }
    const path = context.threadPath ?? pathBetween(context, this.position, context.player);
    return super.move({ ...context, path, moveBudget });
  }
}

export class B10Hunter extends AdvancedHunter {
  get id() { return "b10"; }
  get code() { return "B-10"; }
  get name() { return "三侠客"; }
  get description() { return "首回合只有炭长矛；经过2回合后在场上随机位置召唤枣大刀，经过4回合后在场上随机位置召唤玉双剑；每回合已出场的追猎者各沿路线移动1格"; }
  spawnUnits() { return []; }
  spawnCompanion(context, unitId, role) {
    const occupied = new Set([context.player, context.hunter, ...(context.units || [])
      .filter((unit) => unit?.alive !== false).map((unit) => unit.position)].filter(Boolean));
    const candidates = nodesOf(context).filter((node) => !occupied.has(node.id));
    if (!candidates.length) return null;
    const random = randomOf(context);
    const position = candidates[Math.min(candidates.length - 1, Math.floor(random() * candidates.length))].id;
    return spawnCommand(unitId, "b10", position, { role });
  }
  move(context = {}, attackContext = context) {
    const memory = this.memory(context); const commands = [];
    const turn = Number(context.turn || 1);
    const liveUnitIds = new Set((context.units || []).filter((unit) => unit?.alive !== false).map((unit) => unit.unitId));
    // `turn` is the number of completed hunter actions.  The season wording
    // says "after two/four rounds", so companions appear on actions 3 and 5.
    if (!context.primaryStunned && turn >= 3 && !memory.b10ZaoSpawned && !liveUnitIds.has("b10-zao")) {
      const spawn = this.spawnCompanion(context, "b10-zao", "枣大刀");
      if (spawn) { commands.push(spawn); memory.b10ZaoSpawned = true; }
    }
    if (!context.primaryStunned && turn >= 5 && !memory.b10YuSpawned && !liveUnitIds.has("b10-yu")) {
      const spawn = this.spawnCompanion(context, "b10-yu", "玉双剑");
      if (spawn) { commands.push(spawn); memory.b10YuSpawned = true; }
    }
    const companions = (context.units || []).filter((unit) => unit.hunterId === "b10" && unit.alive !== false && unit.unitId && unit.unitId !== "primary" && unit.position);
    const lured = isLuredContext(context, attackContext);
    if (!context.skipMovement && !lured && hasGraphContext(context) && companions.length > 0) {
      const tmap = buildTacticalMap(context);
      if (tmap.byId.has(this.position) && tmap.byId.has(context.player)) {
        const specs = [
          { unitId: "primary", position: this.position, budget: 1, lastNodeId: memory.aiLastNodes?.primary || null },
          ...companions.map((unit) => ({
            unitId: unit.unitId,
            position: unit.position,
            budget: 1,
            lastNodeId: memory.aiLastNodes?.[unit.unitId] || null,
          })),
        ];
        const coordinated = chooseCoordinatedMoves(tmap, context, specs);
        if (coordinated.length) return [...commands, ...coordinated];
      }
    }
    const primarySmart = this.smartPathMove(context, { budget: 1, style: "balanced", attackContext });
    commands.push(...(primarySmart || pathCommands(context, this.position, context.player, 1)));
    for (const unit of companions) {
      commands.push(...pathCommands(context, unit.position, context.player, 1, unit.unitId));
    }
    return commands;
  }
}

export class A1Hunter extends AdvancedHunter {
  get id() { return "a1"; }
  get code() { return "A-1"; }
  get name() { return "“木裂”埃克提尔尼尔"; }
  get description() { return "每回合可沿路线直线移动无限格"; }
  movesThisTurn() { return 99; }
  visualStateForTurn({ phase = 1, mode = "01", plannedMoveCount = 0 } = {}) {
    // Keep the planned route length in the visual state so the renderer can
    // choose A-1's short or long movement clip.
    return { phase, mode, plannedMoveCount, prelude: [] };
  }
  animationFor(action, { plannedMoveCount = 0 } = {}) {
    // Move_B is reserved for routes longer than two cells; Move_A remains the
    // normal movement clip for shorter routes.
    if (action === "move") return Number(plannedMoveCount) >= 3 ? "move_b" : "move_a";
    return action;
  }
  move(context = {}, attackContext = context) {
    if (context.skipMovement) return [];
    const current = nodeById(context, this.position);
    if (!current) return [];
    if (!isLuredContext(context, attackContext) && hasGraphContext(context)) {
      const tmap = buildTacticalMap(context);
      const edges = context.edges || [];
      const connected = (from, to) => edges.some((edge) => edge?.includes(from) && edge?.includes(to));
      const straightRaysFrom = (fromId) => {
        const origin = tmap.byId.get(fromId);
        if (!origin) return [];
        const results = [];
        for (const [rowStep, columnStep] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
          let cursor = origin;
          const chain = [];
          while (true) {
            const next = tmap.nodes.find((node) =>
              Number(node.row ?? 0) - Number(cursor.row ?? 0) === rowStep
              && Number(node.column ?? 0) - Number(cursor.column ?? 0) === columnStep
              && connected(cursor.id, node.id));
            if (!next) break;
            chain.push(next.id);
            results.push({ id: next.id, path: [fromId, ...chain] });
            cursor = next;
          }
        }
        return results;
      };
      const rays = straightRaysFrom(this.position);
      if (rays.length && tmap.byId.has(context.player)) {
        const chosen = chooseSpecialMobilityMove(tmap, context, {
          startId: this.position,
          playerId: context.player,
          candidateGenerator: (fromId) => straightRaysFrom(fromId).map((item) => item.id),
          lastNodeId: context.memory?.aiLastNodes?.primary || null,
          maxSearchHops: 6,
        });
        const match = rays.find((item) => item.id === chosen);
        if (match) {
          return match.path.slice(1).map((to, index) => ({
            type: "move", unitId: "primary", from: match.path[index], to, mode: "line", ignorePath: false, consumeMove: true,
          }));
        }
      }
    }
    return straightReachableCommands(context, this.position, "primary");
  }
}

export class A2Hunter extends AdvancedHunter {
  get id() { return "a2"; }
  get code() { return "A-2"; }
  get name() { return "哈兰杜汗，大地之鞭、路加萨尔古斯，历法之王 双王"; }
  get displayName() { return "双王"; }
  get description() { return "哈拉杜汗，大地之鞭/路加萨尔古斯，历法之王：每回合沿路线移动1格；第2回合开始，偶数回合红王炮击黄王周围20格地块，奇数回合黄王炮击红王周围20格地块；被炮击命中视为被追猎"; }
  spawnUnits(context = {}) {
    const memory = this.memory(context);
    // The red king always opens on the first player action.  The initial
    // spawn is deliberately quiet; its first skill release is scheduled by
    // the first hunter turn, then the two kings alternate thereafter.
    if (!memory.activeUnit) memory.activeUnit = "primary";
    memory.a2Initialized = true;
    memory.a2OpeningPending = false;
    // Keep the primary unit at its normal farthest spawn and place the
    // second king in another distant corner whenever the map provides one.
    // This mirrors B-10's initial multi-unit setup, so A-2 is never shown as
    // a single hunter for the first turn.
    const positions = spreadSpawnPositions(context, 2, this.position);
    const extraPosition = positions.find((position) => position !== this.position)
      || nodesOf(context).find((node) => node.id !== context.player && node.id !== this.position)?.id
      || this.position;
    return [spawnCommand("a2-second", "a2", extraPosition, { role: "second-king" })];
  }

  a2TurnUnits(context = {}) {
    const memory = this.memory(context);
    const second = (context.units || []).find((unit) => unit.unitId === "a2-second" && unit.alive !== false);
    if (!memory.activeUnit) {
      memory.activeUnit = "primary";
      memory.a2Initialized = true;
    }
    let activeUnit = memory.activeUnit === "a2-second" && second ? "a2-second" : "primary";
    const primaryAlive = (context.units || []).some((unit) => unit.unitId === "primary" && unit.alive !== false)
      || Boolean(context.hunter || this.position);
    if (activeUnit === "primary" && !primaryAlive && second) activeUnit = "a2-second";
    const oppositeUnit = activeUnit === "primary" ? (second ? "a2-second" : "primary") : (primaryAlive ? "primary" : "a2-second");
    return { activeUnit, actingUnit: memory.a2Started ? oppositeUnit : activeUnit };
  }

  unitPosition(context, unitId) {
    if (unitId === "primary") return context.hunter || this.position;
    return (context.units || []).find((unit) => unit.unitId === unitId && unit.alive !== false)?.position || null;
  }

  skillAnimation(unitId, phase) {
    if (unitId === "a2-second") return `skill_2_${phase}`;
    return phase === "begin" ? "skill_begin" : phase === "end" ? "skill_end" : "skill_loop";
  }

  planTurn(context = {}, movementContext = context) {
    const memory = this.memory(context);
    const { activeUnit, actingUnit } = this.a2TurnUnits(context);
    const commands = [];
    if (memory.a2RangeVisible && context.stunnedUnits?.has(activeUnit)) {
      const actingPosition = this.unitPosition(context, actingUnit);
      return [
        ...pathCommands(movementContext, actingPosition, movementContext.player, context.moveBudget ?? 1, actingUnit),
        { type: "animation", unitId: actingUnit, phase: "hold" },
      ];
    }
    if (memory.a2Started) {
      commands.push(
        { type: "animation", unitId: activeUnit, phase: "end", animation: this.skillAnimation(activeUnit, "end") },
        ...this.attack(context),
        { type: "animation", unitId: activeUnit, phase: "idle", animation: "idle" },
      );
    }
    const actingPosition = this.unitPosition(context, actingUnit);
    const otherUnit = actingUnit === "primary" ? "a2-second" : "primary";
    const rangeCenter = this.unitPosition(context, otherUnit);
    const lured = isLuredContext(movementContext, context);
    const smart = !context.skipMovement && !lured && hasGraphContext(movementContext) && actingPosition
      ? (() => {
        const tmap = buildTacticalMap(movementContext);
        if (!tmap.byId.has(actingPosition) || !movementContext.player || !tmap.byId.has(movementContext.player)) return null;
        const activeWarningSet = new Set(memory.a2RangeNodeIds || []);
        const plan = choosePursuitPlan(tmap, movementContext, {
          startId: actingPosition,
          playerId: movementContext.player,
          budget: Math.max(0, Math.floor(context.moveBudget ?? 1)),
          unitId: actingUnit,
          lastNodeId: memory.aiLastNodes?.[actingUnit] || null,
          style: "gatekeeper",
          extraBonusFn: (candidate, mapRef, intent) => {
            // 2 回合炮击联动：行动的王移动后，其周围 20 格即为下下回合炮击圈，最大化覆盖玩家高概率去向
            let bonus = 0;
            const nextCannon = new Set(fixedTwentyNodeRange(movementContext, candidate.landing).map((n) => n.id));
            for (const item of intent.playerNextDistribution) {
              if (nextCannon.has(item.nodeId)) bonus += item.prob * 260;
            }
            if (activeWarningSet.size && activeWarningSet.has(candidate.landing)) bonus += 40;
            if (rangeCenter && mapRef.dist(candidate.landing, rangeCenter) <= 1) bonus -= 140;
            return bonus;
          },
        });
        return plan?.commands || null;
      })()
      : null;
    commands.push(...(smart || pathCommands(movementContext, actingPosition, movementContext.player, context.moveBudget ?? 1, actingUnit)));
    const rangeNodeIds = actingPosition && rangeCenter
      ? fixedTwentyNodeRange(context, rangeCenter).map((node) => node.id) : [];
    if (rangeNodeIds.length) commands.push({ type: "warning", unitId: actingUnit, rangeCenter, rangeNodeIds });
    commands.push(
      { type: "animation", unitId: actingUnit, phase: "begin", animation: this.skillAnimation(actingUnit, "begin") },
      { type: "animation", unitId: actingUnit, phase: "loop", animation: this.skillAnimation(actingUnit, "loop"), loop: true },
    );
    memory.lastActiveUnit = memory.a2Started ? activeUnit : null;
    memory.lastActingUnit = actingUnit;
    memory.a2Started = true;
    memory.activeUnit = actingUnit;
    memory.a2OpeningPending = false;
    return commands;
  }

  move(context = {}) {
    const memory = this.memory(context); const commands = [];
    if (!memory.spawned) { memory.spawned = true; commands.push(...this.spawnUnits(context)); }
    const sequence = this.a2TurnUnits(context);
    const position = this.unitPosition(context, sequence.actingUnit);
    if (!position) return commands;
    return [...commands, ...pathCommands(context, position, context.player, 1, sequence.actingUnit)];
  }
  attack(context = {}) {
    const memory = this.memory(context);
    const unitId = memory.activeUnit;
    if (!memory.a2Started || !memory.a2RangeVisible || !this.unitPosition(context, unitId)
      || !memory.a2RangeNodeIds?.includes(context.player)) return [];
    return [{ type: "attack", unitId, target: context.player, trigger: "twin-king-cannon-hit" }];
  }
}

export class A3Hunter extends AdvancedHunter {
  get id() { return "a3"; }
  get code() { return "A-3"; }
  get name() { return "“岁”"; }
  get description() { return "岁躯：不移动，不在场；标记玩家所在格后，等待1、2或3回合踩下，概率分别为20%、60%、20%；玩家处于周围20格内视为被追猎"; }
  spawnPosition() { return null; }
  visualStateForTurn({ phase = 1, turn = this.steps + 1, memory = {} } = {}) {
    const ending = Boolean(memory.artilleryEnding);
    const beginning = Boolean(!ending && memory.artilleryFired && Number(memory.artilleryFiredTurn) === Number(turn));
    return {
      phase,
      mode: "01",
      artilleryFiring: beginning,
      artilleryEnding: ending,
      preludeBefore: beginning
        ? [{ animation: "skill_begin_a", duration: 1020 }]
        : ending ? [{ animation: "skill_end_a", duration: 1020 }] : [],
    };
  }
  animationFor(action, visual = {}) {
    if (visual.artilleryEnding) return "idle";
    if (visual.artilleryFiring) return "skill_idle_a";
    if (action === "attack") return "idle";
    return action;
  }
  move(context = {}) {
    const memory = this.memory(context); const commands = [];
    const turn = Number(context.turn || 0);
    if (memory.artilleryFired && turn > Number(memory.artilleryFiredTurn || 0)) {
      commands.push({ type: "effect", effect: "a3-lift" });
      memory.artilleryFiredTurn = turn;
      memory.artilleryTarget = null;
      memory.artilleryDue = 0;
      memory.artilleryEnding = true;
    }
    if (!memory.artilleryTarget) {
      memory.artilleryTarget = context.player;
      const roll = randomOf(context)();
      memory.artilleryDelay = roll < .2 ? 1 : roll < .8 ? 2 : 3;
      memory.artilleryDue = turn + memory.artilleryDelay;
      commands.push({ type: "effect", effect: "artillery-lock", nodeId: context.player, nodeIds: fixedTwentyNodeRange(context, context.player).map((node) => node.id), dueTurn: memory.artilleryDue, expiresTurn: memory.artilleryDue - 1 });
    }
    if (memory.artilleryTarget && !memory.artilleryFired && turn >= Number(memory.artilleryDue || 0)) {
      memory.artilleryFired = true;
      memory.artilleryFiredTurn = turn;
      const center = nodeById(context, memory.artilleryTarget);
      const rangeNodes = center ? fixedTwentyNodeRange(context, memory.artilleryTarget) : [];
      const nodeIds = rangeNodes.map((node) => node.id);
      commands.push({ type: "effect", effect: "artillery-impact", nodeId: memory.artilleryTarget, nodeIds, anchor: "node-set", expiresTurn: turn });
    commands.push({ type: "attack", target: context.player, rangeCenter: memory.artilleryTarget, range: 20, rangeType: "node-set", rangeNodeIds: nodeIds, rangeCells: nodeIds.length, trigger: nodeIds.includes(context.player) ? "a3-artillery" : "a3-artillery-warning", effect: "city-defense-artillery", duration: 540 });
    }
    return commands;
  }
  attack() { return []; }
}

export function a4FootBlockers({ nodes = [] }, stonePositions) {
  return new Set([...stonePositions, ...nodes.filter((node) => node.disabled || node.blocked).map((node) => node.id)]);
}

export function a4BoardCells(map, { layer = "main", rowOffset = 0, columnOffset = 0 } = {}) {
  if (!map?.nodes?.length) return [];
  const rows = map.rows ?? Math.max(...map.nodes.map(({ row }) => row));
  const columns = map.columns ?? Math.max(...map.nodes.map(({ column }) => column));
  return mapGridCells({ ...map, rows, columns }).map((cell) => ({
    ...cell,
    id: cell.node?.id ?? `a4-cell:${layer}:${map.id ?? ""}:${cell.key}`,
    layer,
    row: cell.row + rowOffset,
    column: cell.column + columnOffset,
    key: `${cell.row + rowOffset}:${cell.column + columnOffset}`,
  }));
}

const A4_CARDINAL_OFFSETS = [[-1, 0], [0, -1], [0, 1], [1, 0]];

export class A4Hunter extends AdvancedHunter {
  get id() { return "a4"; }
  get code() { return "A-4"; }
  get name() { return "“望”"; }
  get description() { return "不移动；每回合在玩家的相邻空格随机部署一颗“瑕”，使用加工品移动时部署两颗。地图内没有路径的空格也能落子。玩家上下左右所有地图内邻格被棋子占满时触发追猎，内圈需四颗，边缘需三颗，角落需两颗。"; }
  spawnPosition(context = {}) { return null; }
  // A-4 has no body and therefore no setup-time unit. Stones are created only
  // after the player has actually entered one or more new nodes.
  spawnUnits() { return []; }
  move(context = {}) {
    if (!context.playerMoved) return [];

    const cells = context.a4Cells ?? a4BoardCells(context);
    const cellsById = new Map(cells.map((cell) => [cell.id, cell]));
    const playerCell = cellsById.get(context.player);
    if (!playerCell) return [];
    const cellsByCoordinate = new Map(cells.map((cell) => [`${cell.layer}:${cell.key}`, cell]));
    const cardinalNeighbors = ({ layer, row, column }) => A4_CARDINAL_OFFSETS
      .map(([dr, dc]) => cellsByCoordinate.get(`${layer}:${row + dr}:${column + dc}`))
      .filter(Boolean);
    const playerNeighbors = cardinalNeighbors(playerCell);
    const liveUnits = (context.units || []).filter((unit) => unit?.alive !== false && unit.position);
    const stones = liveUnits.filter((unit) => unit.hunterId === "a4-pawn" && cellsById.has(unit.position));
    const stonePositions = new Set(stones.map((stone) => stone.position));
    const occupiedPositions = new Set([context.player, ...liveUnits.map((unit) => unit.position)]);
    // One completed player action creates one stone. `playerPath` may contain
    // several graph nodes because a click can travel a multi-node shortest
    // route, but those intermediate nodes are not separate A-4 actions.
    const playerPath = Array.isArray(context.playerPath) ? context.playerPath : [];
    const pathNodeIds = new Set(playerPath);
    // The starting node is now vacant after a one-step move and is one of the
    // four valid neighbours of the destination. It must remain a legal drop
    // location; only intermediate path nodes other than the start stay out of
    // the candidate set.
    const playerStart = playerPath[0] || context.playerPrevious || null;
    const commands = [];
    const turn = context.turn || this.steps || 1;
    let spawnIndex = 0;

    const candidates = playerNeighbors.filter((node) =>
      !stonePositions.has(node.id)
      && !occupiedPositions.has(node.id)
      && (!pathNodeIds.has(node.id) || node.id === playerStart)
    );
    const dropCount = context.playerItemUse ? 2 : 1;
    for (let dropIndex = 0; dropIndex < dropCount && candidates.length; dropIndex += 1) {
      const target = candidates[Math.min(candidates.length - 1, Math.floor(randomOf(context)() * candidates.length))];
      if (!target) break;
      const unitId = `a4-pawn-${turn}-${spawnIndex}`;
      spawnIndex += 1;
      stonePositions.add(target.id);
      occupiedPositions.add(target.id);
      candidates.splice(candidates.indexOf(target), 1);
      commands.push(spawnCommand(unitId, "a4-pawn", target.id, {
        stationary: true,
        surroundedKills: true,
      }));
    }
    if (!spawnIndex) commands.push({ type: "effect", effect: "a4-placement-unavailable" });

    // A stone on an empty map cell shares liberties with the same four grid
    // neighbors as a stone on a road node.
    const otherOccupied = new Set(liveUnits
      .filter((unit) => unit.hunterId !== "a4-pawn")
      .map((unit) => unit.position));
    const remainingStones = new Set(stonePositions);
    const captured = [];
    const visitedStones = new Set();
    for (const seed of stonePositions) {
      if (visitedStones.has(seed)) continue;
      const group = [];
      const liberties = new Set();
      const queue = [seed];
      visitedStones.add(seed);
      while (queue.length) {
        const current = queue.pop();
        group.push(current);
        for (const { id: adjacent } of cardinalNeighbors(cellsById.get(current))) {
          if (stonePositions.has(adjacent)) {
            if (!visitedStones.has(adjacent)) { visitedStones.add(adjacent); queue.push(adjacent); }
          } else if (adjacent !== context.player && !otherOccupied.has(adjacent)) {
            liberties.add(adjacent);
          }
        }
      }
      if (liberties.size) continue;
      for (const position of group) remainingStones.delete(position);
      for (const stone of stones.filter((candidate) => group.includes(candidate.position))) {
        captured.push(stone.unitId);
      }
      for (const command of commands) {
        if (command.type === "spawn" && group.includes(command.position)) captured.push(command.unitId);
      }
    }
    for (const unitId of new Set(captured)) {
      commands.push({ type: "despawn", unitId, reason: "A-4 棋子失去所有气，被提" });
    }

    if (playerNeighbors.length && playerNeighbors.every(({ id }) => remainingStones.has(id))) {
      commands.push({ type: "attack", target: context.player, trigger: "a4-surrounded" });
    }
    return commands;
  }
}

export class A5Hunter extends AdvancedHunter {
  get id() { return "a5"; }
  get code() { return "A-5"; }
  get name() { return "特雷西斯，黑冠尊主"; }
  get description() { return "每回合沿路线移动1格；玩家任意时刻与特雷西斯处于同行或同列时，视为被追猎"; }
  attack(context = {}) {
    const rawPosition = Object.prototype.hasOwnProperty.call(context, "hunter") ? context.hunter : this.position;
    const playerId = twistedDestination(context, context.player) || context.player;
    const hunter = nodeById(context, twistedDestination(context, rawPosition) || rawPosition); const player = nodeById(context, playerId);
    if (hunter && player && (hunter.row === player.row || hunter.column === player.column)) return [{ type: "attack", target: context.player, trigger: "same-row-or-column", lethal: true }];
    return [];
  }
  move(context = {}, attackContext = context) {
    // The player acts before A-5. If the player enters its same-row or
    // same-column attack lane, resolve the lethal attack and keep A-5 in
    // place for this turn instead of moving afterward.
    if (this.attack(attackContext).length) return [];
    const smart = this.smartPathMove(context, {
      budget: 1,
      style: "aggressive",
      attackContext,
      attackChecker: (landingId, playerId, tmap) => tmap.sameRowOrCol(landingId, playerId),
      threatZoneFn: (landingId, tmap) => {
        const eff = tmap.byId.get(tmap.effectiveId(landingId)) || tmap.byId.get(landingId);
        if (!eff) return new Set([landingId]);
        return new Set(tmap.nodes.filter((n) => Number(n.row) === Number(eff.row) || Number(n.column) === Number(eff.column)).map((n) => n.id));
      },
    });
    return smart || super.move(context);
  }
}

export class A6Hunter extends AdvancedHunter {
  get id() { return "a6"; }
  get code() { return "A-6"; }
  get name() { return "“阿米娅”，炉芯终曲"; }
  get description() { return "原地行动。从第5回合起，每回合从左至右封印一列节点。玩家脚下的节点被封印，或玩家进入已封印的节点时，立即触发追猎。"; }
  spawnPosition(context = {}) {
    const nodes = nodesOf(context); const maxColumn = Math.max(...nodes.map((node) => Number(node.column || 0)), 0); const rows = nodes.map((node) => Number(node.row || 0)); const middle = (Math.min(...rows) + Math.max(...rows)) / 2;
    return nodes.filter((node) => Number(node.column) === maxColumn).sort((a, b) => Math.abs(a.row - middle) - Math.abs(b.row - middle))[0]?.id || this.position;
  }
  movesThisTurn() { return 0; }
  move(context = {}) {
    if (Number(context.turn || this.steps) < 5) return [];
    const memory = this.memory(context);
    const columns = nodesOf(context).filter((node) => node.mapLayer !== "treehole").map((node) => floorLockColumn(node));
    const maxColumn = Math.max(0, ...columns.filter(Number.isFinite));
    const nextColumn = Math.min(maxColumn, Number(memory.lockedThroughColumn || 0) + 1);
    if (nextColumn > Number(memory.lockedThroughColumn || 0)) { memory.floorLock = true; memory.lockedThroughColumn = nextColumn; return [{ type: "effect", effect: "floor-lock", columns: Array.from({ length: nextColumn }, (_, index) => index + 1), lethal: true }]; }
    return [];
  }
}

export class A7Hunter extends AdvancedHunter {
  get id() { return "a7"; }
  get code() { return "A-7"; }
  get name() { return "假想敌：铳"; }
  get description() { return "每回合可使用加工品“试作外骨骼”进行移动"; }
  move(context = {}) {
    const moves = mimicArtifactMoveCommands(context, this.position, "m06", "primary", "A-7", { consumeArtifact: false, targetPreference: "geometry" });
    return moves.length ? [{ type: "use-item", itemId: "m06", automatic: true, reason: "A-7 使用试做外骨骼" }, ...moves] : [];
  }
}

export class A8Hunter extends AdvancedHunter {
  get id() { return "a8"; }
  get code() { return "A-8"; }
  get name() { return "拟态机械"; }
  get description() { return "每回合沿路线移动1格；玩家使用加工品移动时，拟态机械可以使用相同的加工品移动"; }
  move(context = {}, attackContext = context) {
    const artifact = context.mimicArtifact || context.playerItemUse;
    if (artifact) {
      return mimicArtifactMoveCommands(context, this.position, artifact, "primary", "A-8", { tactical: !isLuredContext(context, attackContext) });
    }
    const smart = this.smartPathMove(context, { budget: 1, style: "balanced", attackContext });
    return smart || pathCommands(context, this.position, context.player, 1);
  }
}

export function mimicArtifactMoveCommands(context, position, artifact, unitId = "primary", source = "A-8", { consumeArtifact = true, targetPreference = "player", excludedNodeIds = [], stolen = false, remainingUses, tactical = true } = {}) {
  if (!artifact || context.skipMovement) return [];
  const current = nodeById(context, position);
  if (!current) return [];
  const definition = MOVEMENT_ARTIFACTS.find((item) => item.id === artifact);
  if (!definition) return [];
  const nodes = nodesOf(context);
  const memory = context.memory || {};
  let convertToShop = artifact === "m16";
  if (stolen && artifact === "m16" && !artifactMoveCandidates({ nodes, position, artifact, memory }).length) {
    convertToShop = false;
  }
  const targetContext = artifact === "m16" && !convertToShop ? { ...context, player: position } : context;
  const [target] = artifactMovePlan(targetContext, position, artifact, {
    remainingUses, preference: targetPreference, excludedNodeIds, stolen, tactical: tactical && artifact !== "m07",
  });
  if (!target) return [];
  const distance = Math.max(Math.abs(Number(target.row ?? 0) - Number(current.row ?? 0)), Math.abs(Number(target.column ?? 0) - Number(current.column ?? 0)));
  return [
    ...(consumeArtifact ? [{ type: "use-item", itemId: artifact, mimic: true, consume: false, bonus: definition.bonus, reason: `${source} 复制加工品 ${artifact}` }] : []),
    { type: "move", from: position, to: target.id, unitId, mode: `mimic-${artifact}`, ...(artifact === "m07" ? { random: true } : {}), ignorePath: true, range: distance, consumeMove: true, artifactId: artifact, ...(convertToShop ? { convertTo: "shop" } : {}) },
  ];
}

export class A9Hunter extends AdvancedHunter {
  get id() { return "a9"; }
  get code() { return "A-9"; }
  get name() { return "熔戈者，护王余火"; }
  get description() { return "一步追逐；封印玩家经过的位置，并在每次移动前后位置间形成直线火墙，穿越火墙会强制追猎"; }
  move(context = {}, attackContext = context) {
    const memory = this.memory(context);
    const { trail, wallEdges } = extendFirewallTrail(memory.burnedTrail || memory.burnedNodes || [], context.playerPath || []);
    memory.burnedTrail = trail;
    memory.burnedNodes = [...new Set([...(memory.burnedNodes || []), ...trail])];
    memory.firewallEdges = wallEdges;
    const smart = this.smartPathMove(context, { budget: 1, style: "gatekeeper", attackContext });
    const commands = smart || pathCommands(context, this.position, context.player, 1);
    if (memory.burnedNodes.length) commands.push({
      type: "effect", effect: "flame-mark", nodeIds: memory.burnedNodes,
      wallEdges, blockItemPath: true, persistent: true,
    });
    return commands;
  }
}

export class A10Hunter extends AdvancedHunter {
  get id() { return "a10"; }
  get code() { return "A-10"; }
  get name() { return "玻利瓦尔，症结之核"; }
  get description() { return "不移动；第4回合结束后，锁定玩家所在的地块；第5回合开始后对被锁定的地块释放“灾厄之口”，光束波及范围每回合扩大一圈；玩家进入被波及的地块时视为被追猎"; }
  movesThisTurn() { return 0; }
  rangeNodeIds(context, centerId, radius) {
    const center = nodeById(context, centerId);
    if (!center) return [];
    if (radius <= 0) return [centerId];
    return nodesOf(context).filter((node) => {
      const rowDistance = Number(node.row) - Number(center.row);
      const columnDistance = Number(node.column) - Number(center.column);
      return Number.isFinite(rowDistance) && Number.isFinite(columnDistance)
        && (Math.abs(rowDistance) + Math.abs(columnDistance)) <= (radius + 1e-9);
    }).map((node) => node.id);
  }
  move(context = {}) {
    const memory = this.memory(context);
    if (memory.bolivarAirborne) {
      const sealedRadius = Math.max(0, Number(memory.ultimateWarningRadius ?? 0));
      const sealedNodeIds = this.rangeNodeIds(context, memory.ultimateNode, sealedRadius);
      memory.ultimateSealedRadius = Math.max(Number(memory.ultimateSealedRadius ?? -1), sealedRadius);
      memory.ultimateSealedNodeIds = [...new Set([...(memory.ultimateSealedNodeIds || []), ...sealedNodeIds])];
      const warningRadius = sealedRadius + 1;
      const warningNodeIds = this.rangeNodeIds(context, memory.ultimateNode, warningRadius);
      memory.ultimateWarningRadius = warningRadius;
      memory.ultimateWarningNodeIds = warningNodeIds;
      return [
        { type: "effect", effect: "bolivar-seal", nodeId: memory.ultimateNode, radius: memory.ultimateSealedRadius, nodeIds: memory.ultimateSealedNodeIds, lethal: true },
        { type: "effect", effect: "bolivar-warning", nodeId: memory.ultimateNode, radius: warningRadius, nodeIds: warningNodeIds, lethal: false },
      ];
    }
    const commands = [];
    if (this.steps >= 4 && !memory.bolivarTakeoffPending) {
      memory.ultimateNode = context.player;
      memory.ultimateRadius = 0;
      memory.ultimateWarningRadius = 0;
      memory.ultimateWarningNodeIds = this.rangeNodeIds(context, memory.ultimateNode, 0);
      memory.ultimateSealedRadius = -1;
      memory.ultimateSealedNodeIds = [];
      memory.bolivarTakeoffPending = true;
      commands.push(
        { type: "effect", effect: "bolivar-warning", nodeId: memory.ultimateNode, radius: 0, nodeIds: memory.ultimateWarningNodeIds, lethal: false },
        { type: "effect", effect: "bolivar-takeoff", animation: "a_skill_1_begin", animationDuration: 2400 },
      );
    }
    return commands;
  }
  attack(context = {}) {
    const memory = this.memory(context);
    if (!memory.bolivarAirborne || !memory.ultimateNode) return super.attack(context);
    const center = nodeById(context, memory.ultimateNode);
    const player = nodeById(context, context.player);
    if (!center || !player) return [];
    const sealedNodeIds = memory.ultimateSealedNodeIds || this.rangeNodeIds(context, memory.ultimateNode, Number(memory.ultimateSealedRadius ?? -1));
    return sealedNodeIds.includes(context.player)
      ? [{ type: "attack", target: context.player, trigger: "bolivar-seal-ring", radius: memory.ultimateSealedRadius }]
      : [];
  }
}

export class SHunter extends AdvancedHunter {
  get id() { return "s"; }
  get code() { return "S"; }
  get name() { return "侵入式调用"; }
  get description() { return "从远角持续直线追向玩家脚底，入侵期间停用道具与加工品。抓取开始动画播放后，倒计时 5 秒触发追猎。玩家逃离会依次播放抓取结束与愤怒，再恢复追逐。右侧按钮或空格可切换追逐减速（−98%）。"; }
  movesThisTurn() { return 0; }
  move() { return []; }
  attack() { return []; }
}

export const ADVANCED_HUNTER_CLASSES = Object.freeze([
  C2Hunter, C3Hunter, C4Hunter, C5Hunter, C6Hunter, C7Hunter, C8Hunter,
  B3Hunter, B4Hunter, B5Hunter, B6Hunter, B7Hunter, B9Hunter, B10Hunter,
  A1Hunter, A2Hunter, A3Hunter, A4Hunter, A5Hunter, A6Hunter, A7Hunter, A8Hunter, A9Hunter, A10Hunter,
  SHunter
]);
