import { HunterBase } from "./HunterBase.mjs";

/** C-1 喷气人：每第三回合使用喷气背包随机降落。 */
export class JetHunter extends HunterBase {
  get id() { return "jet"; }
  get code() { return "C-1"; }
  get name() { return "喷气人"; }
  get description() { return "每回合沿路线移动1格；每第3回合使用一次喷气背包移动到场上随机一格"; }
  get color() { return "cyan"; }

  visualStateForTurn({ phase = 1, turn = this.steps } = {}) {
    const jetpack = Number(turn) > 0 && Number(turn) % 3 === 0;
    const transition = jetpack ? [{ animation: "takeoff", duration: 700 }] : [];
    return {
      phase,
      mode: jetpack ? "02" : "01",
      jetpack,
      prelude: transition,
      preludeBefore: transition,
      preludeAfter: jetpack ? [{ animation: "land", duration: 650 }] : [],
      transitionTiming: jetpack ? "before-move" : undefined,
    };
  }

  animationFor(action, { mode = "01" } = {}) {
    if (action === "move") return mode === "02" ? "move_02" : "move_01";
    return action;
  }

  move(context = {}, attackContext = context) {
    const turn = Number(context.turn || this.steps);
    const useJetpack = turn > 0 && turn % 3 === 0;
    if (!useJetpack) {
      const smart = this.smartPathMove(context, { budget: 1, style: "balanced", attackContext });
      return smart || super.move({ ...context, moveBudget: 1 });
    }
    const nodes = Array.isArray(context.nodes) ? context.nodes : [];
    const candidates = nodes.filter((node) => node?.id && node.id !== this.position && node.disabled !== true && node.blocked !== true);
    if (!candidates.length) return [];
    const random = typeof context.random === "function" ? context.random : Math.random;
    const target = candidates[Math.min(candidates.length - 1, Math.max(0, Math.floor(Number(random()) * candidates.length)))];
    return [
      { type: "use-item", itemId: "m08", automatic: true, consume: false, reason: "C-1 使用一次性喷气背包" },
      { type: "move", from: this.position, to: target.id, mode: "jetpack", random: true, ignorePath: true, consumeMove: true, animation: "takeoff", landingAnimation: "land", artifactId: "m08" },
    ];
  }
}
