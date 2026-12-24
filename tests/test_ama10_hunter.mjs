import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { performance } from "node:perf_hooks";
import { createHunter, HUNTER_DEFINITIONS } from "../hunters/index.mjs";
import { chooseEvasionMove } from "../hunters/Ama10Hunter.mjs";

function makeGrid(rows, cols) {
  const nodes = [];
  for (let r = 1; r <= rows; r += 1) {
    for (let c = 1; c <= cols; c += 1) {
      nodes.push({ id: `r${r}c${c}`, row: r, column: c, type: "empty" });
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

test("AMa-10 spawns at the closest valid node to the player (never on the player's own node)", () => {
  const { nodes, edges } = makeGrid(5, 5);
  const hunter = createHunter("ama10");
  const spawn = hunter.spawnPosition({ nodes, edges, player: "r3c3" });
  assert.notEqual(spawn, "r3c3");
  const spawnNode = nodes.find((n) => n.id === spawn);
  const dist = Math.abs(spawnNode.row - 3) + Math.abs(spawnNode.column - 3);
  assert.equal(dist, 1);

  // 忽略 disabled / blocked 节点
  const blockedNodes = nodes.map((n) => (n.id === "r2c3" || n.id === "r3c2" || n.id === "r3c4" ? { ...n, blocked: true } : n));
  const spawn2 = hunter.spawnPosition({ nodes: blockedNodes, edges, player: "r3c3" });
  assert.equal(spawn2, "r4c3");
});

test("AMa-10 triggers same-node contact pursuit and does not flee once sharing the player's node", () => {
  const { nodes, edges } = makeGrid(3, 3);
  const hunter = createHunter("ama10", "r2c2");
  const contact = hunter.attack({ nodes, edges, hunter: "r2c2", player: "r2c2", turn: 1, memory: {} });
  assert.equal(contact.length, 1);
  assert.equal(contact[0].trigger, "same-node");
  assert.equal(contact[0].animation, "attack");

  const moves = hunter.move({ nodes, edges, hunter: "r2c2", player: "r2c2", turn: 1, memory: {} });
  assert.deepEqual(moves, []);
});

test("AMa-10 uses the 13-cell range (9+4, Manhattan distance <= 2) and catches after 2 consecutive out-of-range player turns", () => {
  const { nodes, edges } = makeGrid(7, 7);
  const hunter = createHunter("ama10", "r4c4");
  const memory = {};

  // AMa-10 先移动时不累加脱离计数
  assert.deepEqual(hunter.attack({ nodes, edges, hunter: "r4c4", player: "r1c1", turn: 1, memory }), []);
  assert.equal(memory.ama10OutOfRangeStreak, undefined);

  // 13格（曼哈顿距离 <= 2）范围验证
  assert.equal(hunter.artilleryRangeNodeIds({ nodes }, "r4c4").length, 13);
  assert.equal(hunter.isPlayerInArtilleryRange({ nodes, player: "r3c3" }, "r4c4"), true);
  assert.equal(hunter.isPlayerInArtilleryRange({ nodes, player: "r2c4" }, "r4c4"), true);
  assert.deepEqual(hunter.settlePlayerTurn({ nodes, edges, hunter: "r4c4", player: "r2c4", turn: 1, memory }), []);
  assert.equal(memory.ama10OutOfRangeStreak, 0);

  // dr=2, dc=1 -> r2c3 在 13 格范围外，第 1 回合计数 1/2 不追猎
  assert.equal(hunter.isPlayerInArtilleryRange({ nodes, player: "r2c3" }, "r4c4"), false);
  assert.deepEqual(hunter.attack({ nodes, edges, hunter: "r4c4", player: "r2c3", turn: 2, afterPlayerTurn: true, memory }), []);
  assert.equal(memory.ama10OutOfRangeStreak, 1);

  // 同一回合幂等，不重复累加
  assert.deepEqual(hunter.settlePlayerTurn({ nodes, edges, hunter: "r4c4", player: "r2c3", turn: 2, memory }), []);
  assert.equal(memory.ama10OutOfRangeStreak, 1);

  // 回到范围内计数清零
  assert.deepEqual(hunter.settlePlayerTurn({ nodes, edges, hunter: "r4c4", player: "r4c6", turn: 3, memory }), []);
  assert.equal(memory.ama10OutOfRangeStreak, 0);

  // 再次连续 2 回合在范围外 -> 第 2 回合触发追猎
  assert.deepEqual(hunter.settlePlayerTurn({ nodes, edges, hunter: "r4c4", player: "r1c1", turn: 4, memory }), []);
  assert.equal(memory.ama10OutOfRangeStreak, 1);
  const caught = hunter.settlePlayerTurn({ nodes, edges, hunter: "r4c4", player: "r1c1", turn: 5, memory });
  assert.equal(caught.length, 1);
  assert.equal(caught[0].trigger, "ama10-out-of-range");
  assert.equal(caught[0].animation, "skill_begin");
});

test("AMa-10 wires first-move turn order and blinking boundary outline markup/CSS", () => {
  const app = readFileSync("app.js", "utf8");
  const styles = readFileSync("styles.css", "utf8");
  assert.match(app, /function ama10ArtilleryRangeMarkup\(/);
  assert.match(app, /function resolveAma10AfterPlayerTurn\(/);
  const firstMoveHooks = app.match(/if \(state\.activeHunterId === "ama10" && !fullyManualControl\(\)\)/g) || [];
  assert.equal(firstMoveHooks.length, 1);
  assert.match(app, /hunter\.settlePlayerTurn\(/);
  assert.match(styles, /\.ama10-artillery-range-layer/);
  assert.match(styles, /\.ama10-range-frame/);
  assert.match(styles, /\.ama10-range-scan/);
  assert.match(styles, /@keyframes ama10-range-blink/);
  assert.match(styles, /@keyframes ama10-range-flow/);
  assert.doesNotMatch(styles, /\.map-node\.ama10-artillery-range/);
});

test("AMa-10 game-theoretic AI avoids dead-end pockets and prefers loop/high-territory branches", () => {
  // hub 距玩家 1 步，两侧分别连向：
  // - 死胡同 dead1 -> dead2（看似也能拉开距离，但安全领地极小且无环路）
  // - 环路入口 loopA，连接到 6 节点大环路（loopA-loopB-loopC-loopD-loopE-loopF-loopA）
  const nodes = [
    { id: "p", row: 3, column: 1 },
    { id: "hub", row: 3, column: 2 },
    { id: "dead1", row: 2, column: 2 },
    { id: "dead2", row: 1, column: 2 },
    { id: "loopA", row: 4, column: 2 },
    { id: "loopB", row: 4, column: 3 },
    { id: "loopC", row: 4, column: 4 },
    { id: "loopD", row: 5, column: 4 },
    { id: "loopE", row: 5, column: 3 },
    { id: "loopF", row: 5, column: 2 },
  ];
  const edges = [
    ["p", "hub"],
    ["hub", "dead1"], ["dead1", "dead2"],
    ["hub", "loopA"],
    ["loopA", "loopB"], ["loopB", "loopC"], ["loopC", "loopD"],
    ["loopD", "loopE"], ["loopE", "loopF"], ["loopF", "loopA"],
  ];

  const chosen = chooseEvasionMove({ nodes, edges }, "hub", "p", null);
  assert.ok(chosen);
  assert.equal(chosen.landing, "loopA");
});

test("AMa-10 does not stay permanently frozen in a dead-end when an exit other than the player exists", () => {
  const nodes = [
    { id: "p", row: 1, column: 1 },
    { id: "mid", row: 1, column: 2 },
    { id: "dead", row: 1, column: 3 },
  ];
  const edges = [["p", "mid"], ["mid", "dead"]];
  const chosen = chooseEvasionMove({ nodes, edges }, "dead", "p", null);
  assert.ok(chosen);
  assert.equal(chosen.landing, "mid");
});

test("AMa-10 avoids being cornered when a ring escape route is available", () => {
  const { nodes, edges } = makeGrid(3, 3);
  // AMa-10 在 r1c3，玩家在 r2c2，从 r1c3 去 r1c2 或 r2c3 都离玩家距离 1，且都不应撞向玩家 r2c2
  const chosen = chooseEvasionMove({ nodes, edges }, "r1c3", "r2c2", null);
  assert.ok(chosen);
  assert.notEqual(chosen.landing, "r2c2");
  assert.ok(["r1c2", "r2c3"].includes(chosen.landing));
});

test("AMa-10 redirects toward the instinct lure when lured", () => {
  const { nodes, edges } = makeGrid(1, 5);
  const hunter = createHunter("ama10", "r1c3");
  const lureContext = { nodes, edges, hunter: "r1c3", player: "r1c1", path: ["r1c3", "r1c2", "r1c1"], memory: {} };
  const attackContext = { nodes, edges, hunter: "r1c3", player: "r1c5", memory: {} };
  const moves = hunter.move(lureContext, attackContext);
  assert.equal(moves.length, 1);
  assert.equal(moves[0].to, "r1c2");
});

test("AMa-10 4-ply evasion runs fast on real map construction 5c (44 nodes)", () => {
  const maps = JSON.parse(readFileSync("config/map-constructions.json", "utf8"));
  const map5c = Object.values(maps.constructions || {}).find((c) => c.id === "5c");
  assert.ok(map5c && map5c.nodes.length >= 40);

  const hunter = createHunter("ama10");
  let playerPos = map5c.nodes[0].id;
  let amaPos = hunter.spawnPosition({ nodes: map5c.nodes, edges: map5c.edges, player: playerPos });
  assert.ok(amaPos && amaPos !== playerPos);

  const memory = {};
  const start = performance.now();
  for (let turn = 1; turn <= 20; turn += 1) {
    const moveCmds = hunter.move({ nodes: map5c.nodes, edges: map5c.edges, hunter: amaPos, player: playerPos, turn, memory });
    assert.ok(moveCmds.length <= 1);
    if (moveCmds[0]?.to) amaPos = moveCmds[0].to;
    assert.notEqual(amaPos, playerPos, `turn ${turn}: AMa-10 should not step onto player`);
  }
  const avgMs = (performance.now() - start) / 20;
  assert.ok(avgMs < 20, `expected <20ms/turn on 5c, got ${avgMs.toFixed(2)}ms`);
});

test("AMa-10 is registered in floors 3, 4, and 5 pools and has full assets", () => {
  const rates = JSON.parse(readFileSync("config/hunter-rates.json", "utf8"));
  const assets = JSON.parse(readFileSync("config/assets.json", "utf8"));
  assert.ok(HUNTER_DEFINITIONS.some((item) => item.id === "ama10"));
  assert.equal(rates.floorPools["2"].includes("ama10"), false);
  for (const floor of ["3", "4", "5"]) {
    assert.equal(rates.floorPools[floor].includes("ama10"), true, `floor ${floor} should include ama10`);
  }
  assert.ok(assets.enemies.ama10);
  assert.equal(Object.keys(assets.enemies.ama10.animations).length, 8);
});
