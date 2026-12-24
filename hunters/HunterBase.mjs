import { buildTacticalMap, choosePursuitPlan, hasGraphContext, isLuredContext } from "./tactical-ai.mjs";

/**
 * 追猎者基础模板。
 * 规则类接收完整回合上下文，并返回声明式 move/attack 指令；应用层负责执行指令。
 */
export class HunterBase {
  constructor(position = null) {
    this.position = position;
    this.steps = 0;
  }

  get id() { return "base"; }
  get code() { return ""; }
  get name() { return "追猎者模板"; }
  get description() { return "自定义规则"; }
  get color() { return "red"; }

  movesThisTurn() { return 1; }

  spawnPosition(context = {}) { return context.farthestNode || this.position; }

  twistedDestination(context, nodeId) {
    const link = (context.twistedLinks || []).find(([from, to]) => from === nodeId || to === nodeId);
    return link ? (link[0] === nodeId ? link[1] : link[0]) : null;
  }

  distanceToPlayer(context = {}, nodeId = this.position) {
    if (nodeId === context.player) return 0;
    if (!(context.twistedLinks || []).length && Number.isFinite(Number(context.lineDistances?.[nodeId]))) return Number(context.lineDistances[nodeId]);
    const nodes = Array.isArray(context.nodes) ? context.nodes : [];
    const graph = new Map(nodes.map((node) => [node.id, []]));
    for (const [from, to] of context.edges || []) {
      if (graph.has(from) && graph.has(to)) { graph.get(from).push({ id: to, weight: 1 }); graph.get(to).push({ id: from, weight: 1 }); }
    }
    for (const [from, to] of context.twistedLinks || []) {
      if (graph.has(from) && graph.has(to)) { graph.get(from).push({ id: to, weight: 0 }); graph.get(to).push({ id: from, weight: 0 }); }
    }
    if (!graph.has(nodeId) || !graph.has(context.player)) return Number.MAX_SAFE_INTEGER;
    const distances = new Map([...graph.keys()].map((id) => [id, Number.MAX_SAFE_INTEGER])); const deque = [context.player]; distances.set(context.player, 0);
    while (deque.length) {
      const current = deque.shift();
      for (const next of graph.get(current) || []) {
        const distance = distances.get(current) + next.weight;
        if (distance >= distances.get(next.id)) continue;
        distances.set(next.id, distance);
        if (next.weight === 0) deque.unshift(next.id); else deque.push(next.id);
      }
    }
    return distances.get(nodeId) ?? Number.MAX_SAFE_INTEGER;
  }

  coordinateDistance(context = {}, nodeId = this.position) {
    const effectiveId = this.twistedDestination(context, nodeId) || nodeId;
    const nodes = Array.isArray(context.nodes) ? context.nodes : [];
    const playerId = this.twistedDestination(context, context.player) || context.player;
    const node = nodes.find((candidate) => candidate.id === effectiveId); const player = nodes.find((candidate) => candidate.id === playerId);
    return node && player ? Math.max(Math.abs(Number(node.row ?? 0) - Number(player.row ?? 0)), Math.abs(Number(node.column ?? 0) - Number(player.column ?? 0))) : Number.MAX_SAFE_INTEGER;
  }

  visualStateForTurn({ phase = 1, mode = "01" } = {}) {
    return { phase, mode, prelude: [] };
  }

  animationFor(action) {
    return action;
  }

  smartPathMove(context = {}, options = {}) {
    if (context.skipMovement) return [];
    const {
      startId = Object.prototype.hasOwnProperty.call(context, "hunter") ? context.hunter : this.position,
      budget = Math.max(0, Math.floor(context.moveBudget ?? this.movesThisTurn())),
      unitId = "primary",
      style = "balanced",
      attackContext = context,
      attackChecker,
      threatZoneFn,
      extraBlockedFn,
      extraBonusFn,
      stopOnAttack = true,
    } = options;
    if (budget <= 0 || !startId || !hasGraphContext(context)) return null;
    if (isLuredContext(context, attackContext) || (context.movementMode || "path") !== "path") return null;
    const tmap = buildTacticalMap(context);
    if (!tmap.byId.has(startId) || !context.player || !tmap.byId.has(context.player)) return null;
    const lastNodeId = options.lastNodeId ?? context.memory?.aiLastNodes?.[unitId] ?? null;
    const plan = choosePursuitPlan(tmap, context, {
      startId,
      playerId: context.player,
      budget,
      unitId,
      lastNodeId,
      style,
      attackChecker,
      threatZoneFn,
      extraBlockedFn,
      extraBonusFn,
      stopOnAttack,
    });
    return plan?.commands || null;
  }

  move(context = {}) {
    const path = Array.isArray(context.path) ? context.path : [];
    const budget = Math.max(0, Math.floor(context.moveBudget ?? this.movesThisTurn()));
    const mode = context.movementMode || "path";
    if (mode !== "path") return this.moveByMode(context, mode, budget);
    const commands = [];
    const twistedDestination = (nodeId) => {
      const link = (context.twistedLinks || []).find(([from, to]) => from === nodeId || to === nodeId);
      return link ? (link[0] === nodeId ? link[1] : link[0]) : null;
    };
    const isTwistedPair = (first, second) => (context.twistedLinks || []).some(([from, to]) =>
      (from === first && to === second) || (from === second && to === first));
    let index = 0; let from = path[0] || this.position; let moves = 0;
    while (from && index < path.length - 1 && moves < budget) {
      const next = path[index + 1];
      if (isTwistedPair(from, next)) {
        // A unit that starts its turn on an endpoint must spend a movement to
        // actively cross the passage. When a normal move just entered an
        // endpoint, the automatic landing at its pair is part of that same
        // paid move and is skipped below without another command.
        if (index === 0 && moves === 0) {
          commands.push({ type: "move", from, to: next, mode: "portal", consumeMove: true });
          moves += 1;
        }
        from = next; index += 1;
        continue;
      }
      commands.push({ type: "move", from, to: next, mode: "path", consumeMove: true });
      moves += 1; index += 1; from = next;
      const destination = twistedDestination(from);
      if (destination && path[index] === destination) { from = destination; index += 1; }
    }
    return commands;
  }

  moveByMode(context, mode, budget) {
    const nodes = Array.isArray(context.nodes) ? context.nodes : [];
    const current = nodes.find((node) => node.id === this.position);
    const candidates = nodes.filter((node) => node.id !== this.position && node.mapLayer === current?.mapLayer);
    if (!current || !candidates.length) return [];
    if (mode === "random-global") {
      const target = candidates[Math.floor(Math.random() * candidates.length)];
      return [{ type: "move", from: this.position, to: target.id, mode, random: true, ignorePath: true, consumeMove: true }];
    }
    const adjacent = candidates.filter((node) => Math.abs((node.row ?? 0) - (current.row ?? 0)) <= 1 && Math.abs((node.column ?? 0) - (current.column ?? 0)) <= 1);
    const target = adjacent[Math.floor(Math.random() * Math.max(1, adjacent.length))] || candidates[0];
    return Array.from({ length: Math.min(budget, 1) }, () => ({ type: "move", from: this.position, to: target.id, mode, random: true, ignorePath: true, consumeMove: true }));
  }

  attack(context = {}) {
    const rawPosition = Object.prototype.hasOwnProperty.call(context, "hunter") ? context.hunter : this.position;
    const position = this.twistedDestination(context, rawPosition) || rawPosition;
    const player = this.twistedDestination(context, context.player) || context.player;
    if (position && player && position === player) {
      return [{ type: "attack", kind: "pursuit", target: context.player, trigger: "same-node" }];
    }
    return [];
  }

  planTurn(context = {}) {
    return [...this.attack(context), ...this.move(context)];
  }

  reset(position) {
    this.position = position;
    this.steps = 0;
  }

  beginTurn(moveBudget) {
    this.steps += 1;
    return Math.max(0, Math.floor(moveBudget ?? this.movesThisTurn()));
  }
}
