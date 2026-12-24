import { HunterBase } from "./HunterBase.mjs";
import { buildTacticalMap, chooseSpecialMobilityMove, isLuredContext } from "./tactical-ai.mjs";

export class KnightHunter extends HunterBase {
  get id() { return "knight"; }
  get code() { return "B-8"; }
  get name() { return "最后的骑士"; }
  get description() { return "每回合可跳至所在区域内周围距离1x2的8个位置"; }
  get color() { return "purple"; }
  movesThisTurn() { return 1; }

  visualStateForTurn({ phase = 1, mode = "01", plannedMoveCount = 0 } = {}) {
    return { phase, mode, plannedMoveCount, prelude: [], preludeBefore: [], preludeAfter: [] };
  }

  animationFor(action) {
    return ["idle", "attack", "move"].includes(action) ? "move_2" : action;
  }

  move(context = {}, attackContext = context) {
    const moveBudget = Number.isFinite(Number(context.moveBudget))
      ? Math.floor(Number(context.moveBudget))
      : this.movesThisTurn();
    if (moveBudget < 1 || context.skipMovement) return [];
    const nodes = Array.isArray(context.nodes) ? context.nodes : [];
    const position = this.position ?? context.hunter;
    const current = nodes.find((node) => node.id === position);
    if (!current) return [];

    const knightNeighbors = (fromId) => {
      const origin = nodes.find((node) => node.id === fromId);
      if (!origin) return [];
      return nodes.filter((node) => {
        if (node.id === fromId || node.mapLayer !== origin.mapLayer || node.disabled === true || node.blocked === true) return false;
        const rowDelta = Math.abs(Number(node.row ?? 0) - Number(origin.row ?? 0));
        const columnDelta = Math.abs(Number(node.column ?? 0) - Number(origin.column ?? 0));
        return (rowDelta === 1 && columnDelta === 2) || (rowDelta === 2 && columnDelta === 1);
      }).map((node) => node.id);
    };

    const candidateIds = knightNeighbors(position);
    if (!candidateIds.length) return [];

    const tmap = buildTacticalMap(context);
    const lured = isLuredContext(context, attackContext);
    let targetId = null;
    if (!lured && tmap.byId.has(position) && context.player && tmap.byId.has(context.player)) {
      const portalPair = tmap.portalPair;
      const knightWithPortal = (fromId) => {
        const raw = knightNeighbors(fromId);
        // 骑士跳落密道端点会触发传送到对端
        return raw.map((id) => portalPair.get(id) || id);
      };
      // 以真实落点反推首选 jump 目标，确保返回的 move.to 是马步本身而非传送终点
      const landingScores = new Map();
      const chosenLanding = chooseSpecialMobilityMove(tmap, context, {
        startId: position,
        playerId: context.player,
        candidateGenerator: knightWithPortal,
        lastNodeId: context.memory?.aiLastNodes?.primary || null,
        maxSearchHops: 10,
      });
      for (const rawId of candidateIds) {
        const landing = portalPair.get(rawId) || rawId;
        landingScores.set(rawId, landing);
      }
      if (chosenLanding) {
        targetId = candidateIds.find((rawId) => landingScores.get(rawId) === chosenLanding) || null;
      }
    }

    if (!targetId) {
      const candidates = candidateIds.map((id) => nodes.find((node) => node.id === id)).filter(Boolean);
      const coordinateDistance = (node) => this.coordinateDistance(context, node.id);
      const pathDistance = (node) => this.distanceToPlayer(context, node.id);
      targetId = candidates.slice().sort((first, second) => (
        pathDistance(first) - pathDistance(second)
        || coordinateDistance(first) - coordinateDistance(second)
        || Number(first.row ?? 0) - Number(second.row ?? 0)
        || Number(first.column ?? 0) - Number(second.column ?? 0)
        || String(first.id).localeCompare(String(second.id))
      ))[0]?.id;
    }

    if (!targetId) return [];
    return [{
      type: "move",
      from: position,
      to: targetId,
      mode: "knight",
      ignorePath: true,
      range: "knight",
      directions: 8,
      jump: true,
      consumeMove: true
    }];
  }
}
