import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { performance } from "node:perf_hooks";
import { createHunter } from "../hunters/index.mjs";
import { chooseTongueMovePlan, mimicArtifactMoveCommands } from "../hunters/AdvancedHunters.mjs";
import { chooseEvasionMove } from "../hunters/Ama10Hunter.mjs";
import {
  buildTacticalMap,
  chooseCoordinatedMoves,
  choosePursuitPlan,
  enumerateExactStepPlans,
  predictPlayerIntent,
} from "../hunters/tactical-ai.mjs";
import { requiredThreadDirection } from "../hunters/thread-control.mjs";

function makeGrid(rows, cols, typeFn = () => "empty") {
  const nodes = [];
  for (let r = 1; r <= rows; r += 1) {
    for (let c = 1; c <= cols; c += 1) {
      const id = `r${r}c${c}`;
      nodes.push({ id, row: r, column: c, type: typeFn(r, c), mapLayer: "main" });
    }
  }
  const edges = [];
  for (const a of nodes) {
    for (const b of nodes) {
      if (a.id < b.id && Math.abs(a.row - b.row) + Math.abs(a.column - b.column) === 1) {
        edges.push([a.id, b.id]);
      }
    }
  }
  return { nodes, edges };
}

test("strict budget enforcement: multi-step hunters use full budget unless hitting player/attack", () => {
  const { nodes, edges } = makeGrid(5, 5);
  const tmap = buildTacticalMap({ nodes, edges, player: "r5c5", ap: 8 });
  const plans3 = enumerateExactStepPlans(tmap, "r1c1", 3, { stopAtSet: new Set(["r5c5"]) });
  assert.ok(plans3.length > 0);
  for (const plan of plans3) {
    if (!plan.hitStop) assert.equal(plan.commands.length, 3);
    else assert.ok(plan.commands.length <= 3);
  }

  // 三头犬 3 步严格走满，或中途命中玩家即停
  const c4 = createHunter("c4", "r1c1");
  const c4Moves = c4.move({ nodes, edges, hunter: "r1c1", player: "r5c5", turn: 1, ap: 8, memory: {} })
    .filter((cmd) => cmd.type === "move");
  assert.equal(c4Moves.length, 3);

  // 裂兽 4 步严格走满
  const b4 = createHunter("b4", "r1c1");
  const b4Moves = b4.move({ nodes, edges, hunter: "r1c1", player: "r5c5", turn: 1, ap: 8, memory: {} })
    .filter((cmd) => cmd.type === "move");
  assert.equal(b4Moves.length, 4);

  // 仅 2 步可达玩家时提前截停
  const b4Hit = createHunter("b4", "r1c1").move({ nodes, edges, hunter: "r1c1", player: "r1c3", turn: 1, ap: 8, memory: {} })
    .filter((cmd) => cmd.type === "move");
  assert.equal(b4Hit.length, 2);
  assert.equal(b4Hit.at(-1).to, "r1c3");
});

test("twisted passages act as bidirectional shortcuts and maintain valid command.from chains", () => {
  const nodes = [
    { id: "h", row: 1, column: 1, type: "empty" },
    { id: "m1", row: 1, column: 2, type: "empty" },
    { id: "m2", row: 1, column: 3, type: "empty" },
    { id: "p", row: 1, column: 4, type: "empty" },
  ];
  const edges = [["h", "m1"], ["m2", "p"]];
  const twistedLinks = [["m1", "m2"]];
  const tmap = buildTacticalMap({ nodes, edges, twistedLinks });

  // h -> m1 (自动传 m2) -> p 共 2 步
  assert.equal(tmap.dist("h", "p"), 2);
  // m1 起点主动过门 m2 -> p 同样 2 步
  assert.equal(tmap.dist("m1", "p"), 2);

  const c4 = createHunter("c4", "h");
  const cmds = c4.move({ nodes, edges, twistedLinks, hunter: "h", player: "p", turn: 1, ap: 6, memory: {} });
  assert.equal(cmds.length, 2);
  assert.equal(cmds[0].from, "h");
  assert.equal(cmds[0].to, "m1");
  // 第二步 from 必须是自动传送后的落点 m2，而不是入口 m1
  assert.equal(cmds[1].from, "m2");
  assert.equal(cmds[1].to, "p");
});

test("AP intent differentiates low-AP exit rush from high-AP combat farming", () => {
  // 玩家在 hub，左支通向险路尽头(final)，右支通向紧急作战(battle_elite)
  const nodes = [
    { id: "p", row: 2, column: 3, type: "empty" },
    { id: "l1", row: 2, column: 2, type: "empty" },
    { id: "exit", row: 2, column: 1, type: "final", displayName: "险路尽头" },
    { id: "r1", row: 2, column: 4, type: "empty" },
    { id: "farm", row: 2, column: 5, type: "battle_elite", displayName: "紧急作战" },
    { id: "h", row: 1, column: 3, type: "empty" },
    { id: "hl", row: 1, column: 2, type: "empty" },
    { id: "hr", row: 1, column: 4, type: "empty" },
  ];
  const edges = [
    ["p", "l1"], ["l1", "exit"],
    ["p", "r1"], ["r1", "farm"],
    ["h", "p"], ["h", "hl"], ["h", "hr"],
    ["hl", "l1"], ["hr", "r1"],
  ];
  const tmap = buildTacticalMap({ nodes, edges });
  const lowApIntent = predictPlayerIntent(tmap, { nodes, edges, player: "p", ap: 2 });
  const highApIntent = predictPlayerIntent(tmap, { nodes, edges, player: "p", ap: 7 });

  assert.ok(lowApIntent.exitUrgency > 0.7);
  assert.ok(highApIntent.farmDesire > 0.8);
  assert.ok(lowApIntent.exitUrgency > highApIntent.exitUrgency);
  assert.ok(highApIntent.farmDesire > lowApIntent.farmDesire);

  // 低 AP 倾向向左封堵出口前咽喉，高 AP 倾向向右封堵战斗集群入口
  const protoLow = createHunter("proto", "h").move({ nodes, edges, hunter: "h", player: "p", ap: 2, turn: 1, memory: {} });
  const protoHigh = createHunter("proto", "h").move({ nodes, edges, hunter: "h", player: "p", ap: 7, turn: 1, memory: {} });
  assert.ok(protoLow.length === 1);
  assert.ok(protoHigh.length === 1);
  // 若直接接触玩家 p 为非出口必杀，同样合法；检验无直接接触边时（移除 h-p）明确分叉
  const edgesNoCenter = edges.filter(([a, b]) => !(a === "h" && b === "p"));
  const tmapNoCenter = buildTacticalMap({ nodes, edges: edgesNoCenter });
  const lowPlan = choosePursuitPlan(tmapNoCenter, { nodes, edges: edgesNoCenter, player: "p", ap: 2 }, { startId: "h", budget: 1 });
  const highPlan = choosePursuitPlan(tmapNoCenter, { nodes, edges: edgesNoCenter, player: "p", ap: 7 }, { startId: "h", budget: 1 });
  assert.equal(lowPlan.landing, "hl");
  assert.equal(highPlan.landing, "hr");
});

test("AMa-10 triggers unavoidable out-of-range kill when streak is 1", () => {
  // player 在 r1c1，AMa-10 在 r1c3（距离 2，恰在 13 格边缘），往 r1c4 退一步距离 3 -> 玩家一步最多到 r1c2（仍距 r1c4 曼哈顿 2，再退一步到 r1c5？）
  // 用 5 节点链 + 密道验证：AMa-10 从 r1c3 钻密道到 r5c5 瞬间断联绝杀
  const nodes = [
    { id: "p", row: 1, column: 1, type: "empty" },
    { id: "a", row: 1, column: 2, type: "empty" },
    { id: "h", row: 1, column: 3, type: "empty" },
    { id: "door", row: 1, column: 4, type: "empty" },
    { id: "far", row: 5, column: 5, type: "empty" },
    { id: "near", row: 2, column: 3, type: "empty" },
  ];
  const edges = [["p", "a"], ["a", "h"], ["h", "door"], ["h", "near"], ["a", "near"]];
  const twistedLinks = [["door", "far"]];

  const chosen = chooseEvasionMove(
    { nodes, edges, twistedLinks, memory: { ama10OutOfRangeStreak: 1 }, ap: 6 },
    "h",
    "p",
    null,
  );
  assert.equal(chosen.moveTo, "door");
  assert.equal(chosen.landing, "far");
});

test("AMa-10 accounts for empty-corridor pass-through threat when evading", () => {
  // 玩家 p 在 (1,1)，中间是空地走廊，直通 (1,4) 战斗节点；AMa-10 在 (1,3) 若去 (1,4) 会被玩家 1 AP 穿空地直接抓到
  const nodes = [
    { id: "p", row: 1, column: 1, type: "empty" },
    { id: "e1", row: 1, column: 2, type: "empty" },
    { id: "h", row: 1, column: 3, type: "empty" },
    { id: "f1", row: 1, column: 4, type: "battle" },
    { id: "safe1", row: 2, column: 3, type: "empty" },
    { id: "safe2", row: 3, column: 3, type: "empty" },
    { id: "safe3", row: 3, column: 4, type: "empty" },
    { id: "safe4", row: 2, column: 4, type: "empty" },
  ];
  const edges = [
    ["p", "e1"], ["e1", "h"], ["h", "f1"],
    ["h", "safe1"], ["safe1", "safe2"], ["safe2", "safe3"], ["safe3", "safe4"], ["safe4", "f1"],
  ];
  const chosen = chooseEvasionMove({ nodes, edges, ap: 6, memory: {} }, "h", "p", null);
  assert.ok(chosen);
  assert.notEqual(chosen.landing, "f1");
});

test("A-5 Theresis prioritizes stepping into same row or column for instant kill", () => {
  const { nodes, edges } = makeGrid(4, 4);
  const a5 = createHunter("a5", "r1c1");
  // 玩家在 r2c4，最短路原本去 r1c2 或 r2c1 距离一样，但 r2c1 直接与玩家同行斩杀！
  const cmds = a5.move({ nodes, edges, hunter: "r1c1", player: "r2c4", turn: 1, ap: 6, memory: {} });
  assert.equal(cmds.length, 1);
  assert.equal(cmds[0].to, "r2c1");
});

test("B-6 Ishar-mla uses its 20-cell attack range to strike directly", () => {
  const { nodes, edges } = makeGrid(6, 6);
  const b6 = createHunter("b6", "r1c1");
  const memory = { enraged: true };
  // 玩家在 r3c3（距 r1c1 曼哈顿 4 不在 20 格圈内；但若走到 r1c2 或 r2c1，dr=2, dc=1 -> 20 格圈命中！）
  const cmds = b6.move({ nodes, edges, hunter: "r1c1", player: "r3c3", turn: 4, ap: 6, memory });
  assert.equal(cmds.length, 1);
  const landing = nodes.find((n) => n.id === cmds[0].to);
  const dr = Math.abs(landing.row - 3);
  const dc = Math.abs(landing.column - 3);
  assert.ok(Math.max(dr, dc) <= 2 && !(dr === 2 && dc === 2), `expected ${landing.id} inside 20-cell range of r3c3`);
});

test("C-2 Frost Disaster seals the choke point blocking player access to combat/exit", () => {
  const nodes = [
    { id: "h", row: 1, column: 2, type: "empty" },
    { id: "choke", row: 2, column: 2, type: "empty" },
    { id: "side", row: 1, column: 3, type: "empty" },
    { id: "p", row: 2, column: 1, type: "empty" },
    { id: "farm1", row: 2, column: 3, type: "battle_elite" },
    { id: "farm2", row: 2, column: 4, type: "battle" },
  ];
  const edges = [["h", "choke"], ["h", "side"], ["side", "farm1"], ["p", "choke"], ["choke", "farm1"], ["farm1", "farm2"]];
  const c2 = createHunter("c2", "h");
  const cmds = c2.move({ nodes, edges, hunter: "h", player: "p", ap: 7, turn: 1, memory: { visitedNodes: ["h"] } });
  assert.equal(cmds.length, 1);
  assert.equal(cmds[0].to, "choke");
});

test("B-9 Tongue tactical route matches silk direction and cuts off illegal escape directions", () => {
  // 玩家 p 在 (2,3) 仅有右 (2,4) 邻格；喉舌在 (2,2) 向上/下/左移动时检查与 requiredThreadDirection 一致性
  const nodes = [
    { id: "p", row: 2, column: 3, type: "empty" },
    { id: "pr", row: 2, column: 4, type: "empty" },
    { id: "h", row: 2, column: 2, type: "empty" },
    { id: "hl", row: 2, column: 1, type: "empty" },
    { id: "hu", row: 1, column: 2, type: "empty" },
  ];
  const edges = [["p", "pr"], ["h", "hl"], ["h", "hu"], ["h", "p"]];
  // 喉舌走 h -> p 直接接触；移除直连验证迫使反方向违规（h->hl 需要玩家向右，h->hu 需要玩家向下 -> 玩家无向下格必违规！）
  const edgesNoDirect = [["p", "pr"], ["h", "hl"], ["h", "hu"]];
  const route = chooseTongueMovePlan({ nodes, edges: edgesNoDirect, player: "p", ap: 5 }, "h", "p");
  assert.equal(route[0], "h");
  assert.equal(route[1], "hu");
  assert.equal(requiredThreadDirection(nodes, route), "down");
});

test("Multi-unit hunters split up to flank instead of stacking on the same node", () => {
  const { nodes, edges } = makeGrid(5, 5);
  const tmap = buildTacticalMap({ nodes, edges });
  const cmds = chooseCoordinatedMoves(tmap, { nodes, edges, player: "r3c3", ap: 7 }, [
    { unitId: "primary", position: "r1c3", budget: 1 },
    { unitId: "u2", position: "r1c3", budget: 1 },
  ]);
  assert.equal(cmds.length, 2);
  const landings = cmds.map((c) => c.to);
  assert.notEqual(landings[0], landings[1], "coordinated units should avoid landing on the exact same node");
});

test("B-8 Knight uses exact knight-graph BFS instead of greedy Manhattan traps", () => {
  const { nodes, edges } = makeGrid(5, 5);
  const knight = createHunter("knight", "r1c1");
  // 骑士在 r1c1，玩家在 r2c3 -> 1 跳直杀
  const hit = knight.move({ nodes, edges, hunter: "r1c1", player: "r2c3", moveBudget: 1, memory: {} });
  assert.equal(hit.length, 1);
  assert.equal(hit[0].to, "r2c3");
});

test("C-5 Jeston picks the terminal where he holds a decisive race lead over the player", () => {
  // 两个终点：left 距玩家 1 步（杰斯顿 2 步必输）；right 距玩家 3 步（杰斯顿 1 步必胜）
  const nodes = [
    { id: "j", row: 2, column: 3, type: "empty" },
    { id: "p", row: 2, column: 1, type: "empty" },
    { id: "left", row: 1, column: 1, type: "final" },
    { id: "mid", row: 2, column: 2, type: "empty" },
    { id: "right", row: 2, column: 4, type: "exit_path", displayName: "险路小径" },
  ];
  const edges = [["p", "left"], ["p", "mid"], ["mid", "j"], ["j", "right"]];
  const c5 = createHunter("c5", "j");
  const cmds = c5.move({ nodes, edges, hunter: "j", player: "p", turn: 1, memory: {} });
  assert.equal(cmds.length, 1);
  assert.equal(cmds[0].to, "right");
});

test("Fairness: tactical AI ignores hidden mines and obeys instinct lure", () => {
  const { nodes, edges } = makeGrid(1, 5);
  const proto = createHunter("proto", "r1c3");
  const luredMoves = proto.move(
    { nodes, edges, hunter: "r1c3", player: "r1c1", path: ["r1c3", "r1c2", "r1c1"], ap: 8, memory: {} },
    { nodes, edges, hunter: "r1c3", player: "r1c5", ap: 8, memory: {} },
  );
  assert.equal(luredMoves.length, 1);
  assert.equal(luredMoves[0].to, "r1c2");

  // 即使 memory 或 context 挂上假地雷字段，也不能规避地雷节点
  const normalMoves = proto.move({
    nodes,
    edges,
    hunter: "r1c3",
    player: "r1c5",
    ap: 8,
    mines: ["r1c4"],
    memory: { mines: ["r1c4"] },
  });
  assert.equal(normalMoves[0].to, "r1c4");
});

test("A-8 / artifact tactical planning reaches the player in minimum artifact uses without getting stuck", () => {
  const { nodes, edges } = makeGrid(5, 5);
  const cmds = mimicArtifactMoveCommands(
    { nodes, edges, player: "r1c5", ap: 6, memory: {} },
    "r1c1",
    "m06",
    "primary",
    "A-7",
    { consumeArtifact: false, targetPreference: "geometry" },
  );
  const move = cmds.find((c) => c.type === "move");
  assert.ok(move);
  assert.equal(move.to, "r1c4");
});

test("Performance: all upgraded core hunters stay fast on 44-node real map construction 5c", () => {
  const maps = JSON.parse(readFileSync("config/map-constructions.json", "utf8"));
  const map5c = Object.values(maps.constructions || {}).find((c) => c.id === "5c");
  assert.ok(map5c && map5c.nodes.length >= 40);

  const cases = [
    { id: "ama10", maxAvgMs: 25 },
    { id: "proto", maxAvgMs: 15 },
    { id: "c2", maxAvgMs: 15 },
    { id: "c4", maxAvgMs: 15 },
    { id: "b4", maxAvgMs: 15 },
    { id: "b9", maxAvgMs: 15 },
    { id: "a1", maxAvgMs: 15 },
    { id: "a5", maxAvgMs: 15 },
    { id: "knight", maxAvgMs: 15 },
    { id: "a7", maxAvgMs: 15 },
    { id: "b7", maxAvgMs: 15 },
  ];

  for (const { id, maxAvgMs } of cases) {
    const hunter = createHunter(id);
    const playerPos = map5c.nodes[0].id;
    let pos = hunter.spawnPosition({ nodes: map5c.nodes, edges: map5c.edges, player: playerPos }) || map5c.nodes.at(-1).id;
    const memory = {};
    const start = performance.now();
    for (let turn = 1; turn <= 12; turn += 1) {
      hunter.position = pos;
      hunter.steps = turn;
      const cmds = hunter.move({
        nodes: map5c.nodes,
        edges: map5c.edges,
        hunter: pos,
        player: playerPos,
        turn,
        ap: Math.max(1, 8 - (turn % 7)),
        apMax: 8,
        memory,
        moveBudget: hunter.movesThisTurn(),
      });
      const lastMove = [...cmds].reverse().find((c) => c.type === "move" && c.to);
      if (lastMove) pos = lastMove.to;
    }
    const avgMs = (performance.now() - start) / 12;
    assert.ok(avgMs < maxAvgMs, `${id}: expected <${maxAvgMs}ms/turn on 5c, got ${avgMs.toFixed(2)}ms`);
  }
});
