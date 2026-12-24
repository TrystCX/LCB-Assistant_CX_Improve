import { HunterBase } from "./HunterBase.mjs";
import { buildTacticalMap, chooseCoordinatedMoves, hasGraphContext, isLuredContext } from "./tactical-ai.mjs";

export class ProtoHunter extends HunterBase {
  get id() { return "proto"; }
  get code() { return "proto"; }
  get name() { return "猎犬proto"; }
  get description() { return "线性追逐 · 每次 1 格"; }
  get color() { return "red"; }
  movesThisTurn() { return 1; }

  move(context = {}, attackContext = context) {
    if (context.skipMovement) return [];
    const lured = isLuredContext(context, attackContext);
    const floorSixUnits = Number(context.floor) === 6
      ? (context.units || []).filter((unit) => unit.role === "fixed-floor-six" && unit.position && unit.alive !== false && !unit.stationary)
      : [];

    // 具备完整图信息且非诱饵时使用统一战术引擎（6 层三犬协同包抄）
    if (!lured && hasGraphContext(context) && (context.movementMode || "path") === "path") {
      const startId = Object.prototype.hasOwnProperty.call(context, "hunter") ? context.hunter : this.position;
      const tmap = buildTacticalMap(context);
      const allConnected = floorSixUnits.every((unit) => tmap.dist(unit.position, context.player) < 1e5)
        && tmap.dist(startId, context.player) < 1e5;
      if (startId && tmap.byId.has(startId) && context.player && tmap.byId.has(context.player) && (floorSixUnits.length === 0 || allConnected || !context.pathToPlayer)) {
        const lastNodes = context.memory?.aiLastNodes || {};
        if (floorSixUnits.length > 0) {
          const specs = [
            { unitId: "primary", position: startId, budget: 1, lastNodeId: lastNodes.primary || null },
            ...floorSixUnits.map((unit) => ({
              unitId: unit.unitId,
              position: unit.position,
              budget: 1,
              lastNodeId: lastNodes[unit.unitId] || null,
            })),
          ];
          const commands = chooseCoordinatedMoves(tmap, context, specs);
          if (commands.length) return commands;
        } else {
          const smart = this.smartPathMove(context, {
            startId,
            budget: Math.max(0, Math.floor(context.moveBudget ?? this.movesThisTurn())),
            style: "balanced",
          });
          if (smart) return smart;
        }
      }
    }

    const commands = super.move(context);
    if (Number(context.floor) !== 6 || !context.pathToPlayer) return commands;

    for (const unit of floorSixUnits) {
      const path = context.pathToPlayer(unit.position);
      for (const move of super.move({ ...context, hunter: unit.position, path })) {
        commands.push({ ...move, unitId: unit.unitId });
      }
    }
    return commands;
  }
}
