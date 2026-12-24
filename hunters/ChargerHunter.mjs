import { HunterBase } from "./HunterBase.mjs";

export class ChargerHunter extends HunterBase {
  get id() { return "charger"; }
  get code() { return "B-1"; }
  get name() { return "无阻冲锋官"; }
  get description() { return "每回合沿路线移动0格；每经过一回合移动格数+1"; }
  get color() { return "orange"; }
  // `steps` counts completed turns. beginTurn() increments it before reading
  // this value, so the first four turns budget exactly 0, 1, 2 and 3 moves.
  // The first turn is the setup turn described by the season rules.
  movesThisTurn() { return Math.max(0, this.steps - 1); }

  visualStateForTurn({ phase = 1, mode = "01", moveBudget = this.movesThisTurn(), plannedMoveCount = moveBudget } = {}) {
    // Stage conversion is tied to the second completed movement. A nominal
    // budget alone is insufficient when the route ends early.
    if (phase === 1 && plannedMoveCount >= 2) {
      const transition = [
        { animation: "die", duration: 1000 },
        { animation: "die_loop", duration: 500 },
        { animation: "die_end", duration: 1000 }
      ];
      return {
        phase: 2,
        mode,
        // The charger must arrive at its destination before changing phase.
        // Keep `prelude` as a compatibility alias for older consumers/tests.
        prelude: transition,
        preludeBefore: [],
        preludeAfter: transition,
        transitionTiming: "after-move",
        transitionAfterMoves: 2
      };
    }
    return { phase, mode, prelude: [], preludeBefore: [], preludeAfter: [] };
  }

  animationFor(action, { phase = 1 } = {}) {
    return phase >= 2 && ["idle", "move", "attack", "die"].includes(action) ? `${action}_2` : action;
  }

  move(context = {}, attackContext = context) {
    const budget = Math.max(0, Math.floor(context.moveBudget ?? this.movesThisTurn()));
    if (budget <= 0 || context.skipMovement) return [];
    const smart = this.smartPathMove(context, {
      budget,
      style: budget >= 3 ? "aggressive" : "balanced",
      attackContext,
    });
    return smart || super.move({ ...context, moveBudget: budget });
  }
}
