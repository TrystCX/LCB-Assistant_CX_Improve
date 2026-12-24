import { HunterBase } from "./HunterBase.mjs";

// B-2 rolls a value from 0 through 4. The edge results are intentionally
// uncommon, with the highest weight at 2.
export const DICE_MOVE_WEIGHTS = Object.freeze([1, 3, 4, 3, 1]);
const DICE_MOVE_WEIGHT_TOTAL = DICE_MOVE_WEIGHTS.reduce((sum, weight) => sum + weight, 0);

export function rollDiceMoveDistance(random = Math.random) {
  const sample = Number(random());
  const normalized = Number.isFinite(sample)
    ? Math.max(0, Math.min(sample, 0.9999999999999999))
    : 0;
  const target = normalized * DICE_MOVE_WEIGHT_TOTAL;
  let cumulative = 0;
  for (let index = 0; index < DICE_MOVE_WEIGHTS.length; index += 1) {
    cumulative += DICE_MOVE_WEIGHTS[index];
    if (target < cumulative) return index;
  }
  return DICE_MOVE_WEIGHTS.length - 1;
}

export class DiceHunter extends HunterBase {
  get id() { return "dice"; }
  get code() { return "B-2"; }
  get name() { return "震风虫"; }
  get description() { return "玩家行动前随机掷出0–4格并显示在头顶，玩家行动后按该步数沿路线移动。"; }
  get color() { return "blue"; }
  rollMoveDistance(random = Math.random) { return rollDiceMoveDistance(random); }
  movesThisTurn(random = Math.random) { return this.rollMoveDistance(random); }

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
