import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { HUNTER_DEFINITIONS, PENDING_NAME_CODES, createHunter } from "../hunters/index.mjs";
import { DICE_MOVE_WEIGHTS, DiceHunter, rollDiceMoveDistance } from "../hunters/DiceHunter.mjs";
import { pathBetween } from "../hunters/AdvancedHunters.mjs";
import { extendFirewallTrail, findFirewallTestScenario, firewallBlocksMove, firewallBlocksPath, firewallBlocksPlayerMovement } from "../hunters/firewall.mjs";
import { flowerbedCoverageCells, landsInCressonFlowerbed, mergeFlowerbedEffect, triggerFlowerbedFlash } from "../effects/flowerbed.mjs";
import { diagonalArtilleryNodes, normalizeThreadDirection, parseBilibiliDanmaku, requiredThreadDirection } from "../hunters/thread-control.mjs";
import { fitEllipseToPoints, fitBolivarRangeEllipse } from "../hunters/bolivar-range.mjs";
import { lorentzLaserSweep } from "../hunters/lorentz-laser.mjs";
import { fixedTwentyNodeRange } from "../hunters/AdvancedHunters.mjs";

const nodes = [
  { id: "a", row: 1, column: 1, type: "empty" },
  { id: "b", row: 1, column: 2, type: "empty" },
  { id: "c", row: 1, column: 3, type: "empty" },
  { id: "d", row: 2, column: 1, type: "empty" },
  { id: "e", row: 2, column: 2, type: "empty" },
  { id: "f", row: 2, column: 3, type: "final" }
];
const appSource = readFileSync(new URL("../app.js", import.meta.url), "utf8");
const edges = [["a", "b"], ["b", "c"], ["a", "d"], ["b", "e"], ["c", "f"], ["d", "e"], ["e", "f"]];
const context = (id, extra = {}) => ({ nodes, edges, hunter: id, player: "f", turn: 1, ap: 8, apMax: 8, memory: {}, units: [{ unitId: "primary", hunterId: "c3", position: id, alive: true }], lineDistances: { a: 3, b: 2, c: 1, d: 3, e: 1, f: 0 }, ...extra });
const sourceAssetPath = (path) => path.replace(/_outlined_(?:stable|\d+[a-z]?)(?=\.webm$)/i, "");

test("the three floor-six hounds each take one step on their own route", () => {
  const hunter = createHunter("proto", "a");
  const turn = {
    floor: 6,
    path: ["a", "b", "e", "f"],
    moveBudget: hunter.beginTurn(),
    units: [
      { unitId: "proto-2", role: "fixed-floor-six", position: "c", alive: true },
      { unitId: "proto-3", role: "fixed-floor-six", position: "d", alive: true },
      { unitId: "retired", role: "fixed-floor-six", position: "b", alive: false },
    ],
    pathToPlayer: (from) => ({ c: ["c", "f"], d: ["d", "e", "f"] })[from],
  };
  const moves = hunter.move(turn).map(({ unitId = "primary", from, to }) => [unitId, from, to]);
  assert.deepEqual(moves, [["primary", "a", "b"], ["proto-2", "c", "f"], ["proto-3", "d", "e"]]);
});

test("floor-six proto hounds do not plan to cross from an island through a hunter passage", () => {
  const hunter = createHunter("proto", "island");
  const nodes = [
    { id: "island", row: 1, column: 1 },
    { id: "island-inner", row: 2, column: 1 },
    { id: "shore", row: 2, column: 2 },
    { id: "main", row: 3, column: 2 },
    { id: "main-inner", row: 3, column: 3 },
  ];
  const edges = [["island", "island-inner"], ["shore", "main"], ["main", "main-inner"]];
  const paths = [];
  const commands = hunter.move({
    floor: 6, nodes, edges, hunter: "island", player: "main-inner",
    path: ["island", "island-inner"], moveBudget: 1,
    pathToPlayer(from) {
      paths.push(from);
      if (from === "island") return ["island", "island-inner"];
      if (from === "island-inner") return ["island-inner"];
      return ["main", "main-inner"];
    },
    units: [{ unitId: "proto-2", role: "fixed-floor-six", position: "island-inner", alive: true }],
  });
  assert.deepEqual(paths, ["island-inner"]);
  assert.deepEqual(commands.filter((command) => command.type === "move").map(({ from, to }) => [from, to]),
    [["island", "island-inner"]]);
});

test("A-9 draws one direct firewall from the previous player position to the landing", () => {
  const trail = extendFirewallTrail(["a", "b"], ["b", "e", "f"], edges);
  assert.deepEqual(trail.trail, ["a", "b", "f"]);
  assert.deepEqual(trail.wallEdges, [["a", "b"], ["b", "f"]]);
  assert.deepEqual(extendFirewallTrail([], ["a", "e", "f"], []).wallEdges, [["a", "f"]]);
  assert.deepEqual(extendFirewallTrail(["a", "b"], [], []).wallEdges, [["a", "b"]]);
});

test("A-9 firewall detects a blocked straight move and allows a clear move", () => {
  const wall = [["b", "e"]];
  assert.equal(firewallBlocksMove(nodes, wall, "a", "f"), true);
  assert.equal(firewallBlocksMove(nodes, wall, "b", "c"), false);
  assert.equal(firewallBlocksMove(nodes, wall, "a", "d"), false);
  assert.equal(firewallBlocksMove(nodes, wall, "b", "e"), false);
});

test("A-9 allows leaving a seal, arriving at an endpoint, and moving along the wall", () => {
  const fixture = [
    { id: "top", row: 0, column: 1 }, { id: "bottom", row: 2, column: 1 },
    { id: "left", row: 0, column: 0 }, { id: "right", row: 0, column: 2 },
    { id: "middle", row: 1, column: 1 }, { id: "off-wall", row: 1, column: 2 },
  ];
  const wall = [["top", "bottom"]];
  for (const [from, to] of [["top", "right"], ["right", "top"], ["left", "right"], ["top", "bottom"], ["middle", "off-wall"]]) {
    assert.equal(firewallBlocksMove(fixture, wall, from, to), false, `${from} -> ${to}`);
  }
});

test("A-9 excludes a narrow endpoint fringe while retaining interior crossings at any map scale", () => {
  for (const scale of [1, 100, 500]) {
    const fixture = [
      { id: "top", row: 0, column: 1 }, { id: "bottom", row: 2, column: 1 },
      { id: "near-left", row: 0.05, column: 0 }, { id: "near-right", row: 0.05, column: 2 },
      { id: "in-left", row: 0.2, column: 0 }, { id: "in-right", row: 0.2, column: 2 },
      { id: "far-left", row: 1.95, column: 0 }, { id: "far-right", row: 1.95, column: 2 },
    ];
    const point = (node) => ({ x: 300 + node.column * scale, y: 40 + node.row * scale });
    for (const wall of [[["top", "bottom"]], [["bottom", "top"]]]) {
      assert.equal(firewallBlocksMove(fixture, wall, "near-left", "near-right", point), false);
      assert.equal(firewallBlocksMove(fixture, wall, "far-left", "far-right", point), false);
      assert.equal(firewallBlocksMove(fixture, wall, "in-left", "in-right", point), true);
      assert.equal(firewallBlocksMove(fixture, wall, "in-right", "in-left", point), true);
    }
  }
});

test("A-9 test scenario finds reachable player nodes crossed by a visible firewall", () => {
  const fixture = [
    { id: "start", row: 0, column: 0 }, { id: "target", row: 10, column: 10 },
    { id: "wall-a", row: 0, column: 10 }, { id: "wall-b", row: 10, column: 0 },
  ];
  const scenario = findFirewallTestScenario(fixture, [["start", "target"]]);
  assert.ok(scenario);
  assert.deepEqual([scenario.fromId, scenario.targetId], ["start", "target"]);
  assert.equal(firewallBlocksMove(fixture, scenario.wallEdges, scenario.fromId, scenario.targetId), true);
  assert.match(appSource, /hunter test-firewall/);
  assert.match(appSource, /火墙测试已布置/);
});

test("A-9 crossing uses rendered map coordinates when the construction is irregular", () => {
  const point = (node) => ({
    a: { x: 0, y: 0 }, f: { x: 10, y: 10 },
    b: { x: 0, y: 10 }, e: { x: 10, y: 0 },
  })[node.id];
  assert.equal(firewallBlocksMove(nodes, [["b", "e"]], "a", "f", point), true);
});

test("A-9 checks a player's direct start-to-target line, not unrelated road-route bends", () => {
  const wall = [["b", "e"]];
  assert.equal(firewallBlocksPath(nodes, wall, ["a", "b", "e", "f"]), false);
  assert.equal(firewallBlocksPath(nodes, wall, ["c", "f"]), false);
  assert.equal(firewallBlocksPath(nodes, wall, ["a"]), false);
  assert.equal(firewallBlocksPlayerMovement(nodes, wall, "a", "f", ["a", "b", "e", "f"]), true);
  assert.equal(firewallBlocksPlayerMovement(nodes, wall, "c", "f", ["c", "b", "a", "d", "e", "f"]), false);
});

test("A-9 crossing detection follows the direct player movement line, regardless of road edges", () => {
  const wall = [["b", "e"]];
  assert.equal(firewallBlocksMove(nodes, wall, "a", "f"), true);
  assert.equal(firewallBlocksPath(nodes, wall, ["a", "f"]), true);
  assert.match(appSource, /firewallBlocksPlayerMovement\(/);
  assert.match(appSource, /firewallEffect\?\.wallEdges\?\.length/);
  assert.ok(appSource.includes("if (firewallBlocked && playerActionCompleted)"));
  assert.ok(appSource.includes('applyHunterCommand({ type: "attack", target: pursuitPlayer(), trigger: "firewall-crossing" }'));
});

test("A-9 detects a crossing when the player starts on another firewall endpoint", () => {
  const fixture = [
    { id: "start", row: 1, column: 2 }, { id: "target", row: 1, column: 0 },
    { id: "top", row: 0, column: 1 }, { id: "bottom", row: 2, column: 1 },
    { id: "other", row: 2, column: 2 },
  ];
  assert.equal(firewallBlocksPlayerMovement(fixture, [["start", "other"]], "start", "target"), false);
  assert.equal(firewallBlocksPlayerMovement(fixture, [["start", "other"], ["top", "bottom"]], "start", "target"), true);
});

test("A-9 does not trigger from a route bend if the clicked straight line stays clear", () => {
  const point = (node) => ({
    a: { x: 0, y: 0 }, b: { x: 0, y: 10 }, e: { x: 10, y: 10 }, f: { x: 10, y: 0 },
    c: { x: 5, y: 5 }, d: { x: 5, y: 15 },
  })[node.id];
  const wall = [["c", "d"]];
  assert.equal(firewallBlocksMove(nodes, wall, "a", "f", point), false);
  assert.equal(firewallBlocksPlayerMovement(nodes, wall, "a", "f", ["a", "b", "e", "f"], null, point), false);
  assert.equal(firewallBlocksPlayerMovement(nodes, wall, "a", "f", ["a", "f"], null, point), false);
});

test("B-9 parses direction commands and counts a live chat message safely", () => {
  assert.equal(normalizeThreadDirection("左"), "left");
  assert.equal(normalizeThreadDirection("→"), "right");
  assert.equal(normalizeThreadDirection("向右走"), null);
  assert.deepEqual(parseBilibiliDanmaku({ cmd: "DANMU_MSG:4:0:2:2:2", info: [null, "上", [123, "viewer"]] }), {
    text: "上", userId: "123", userName: "viewer",
  });
  assert.equal(parseBilibiliDanmaku({ cmd: "SEND_GIFT", info: [null, "上"] }), null);
});

test("B-9 uses the first step toward the target and cannot step through a missing road", () => {
  const hunter = createHunter("b9", "e");
  const directed = hunter.move(context("e", { player: "b", playerMoved: true }));
  assert.deepEqual(directed.filter((command) => command.type === "move").map((command) => command.to), ["b"]);
  assert.deepEqual(hunter.move(context("e", { player: "b", edges: [] })), []);
});

test("B-9 takes up to two paid steps toward its target on a stationary player action", () => {
  const hunter = createHunter("b9", "e");
  const route = { player: "a", playerMoved: false, threadPath: ["e", "b", "a"] };
  assert.deepEqual(hunter.move(context("e", route)).map((command) => command.to), ["b", "a"]);
  assert.deepEqual(hunter.move(context("e", { ...route, threadPath: ["e", "b"] })).map((command) => command.to), ["b"]);
});

test("B-9 moves exactly one node when the player explicitly skips the turn", () => {
  const hunter = createHunter("b9", "e");
  const commands = hunter.move(context("e", {
    playerMoved: false,
    skipPlayerTurn: true,
    threadPath: ["e", "b", "a"],
    memory: {},
  }));
  assert.deepEqual(commands.filter((command) => command.type === "move").map((command) => command.to), ["b"]);
  assert.match(appSource, /advanceHunter\(\{ manualAuto: true, skipPlayerTurn: true \}\)/);
});

test("B-9 uses the same committed first step as the direction check, even with stale save data", () => {
  const memory = { threadMoveDirection: "left" };
  const hunter = createHunter("b9", "e");
  const path = ["e", "f", "c"];
  const ordinary = hunter.move(context("e", { player: "a", playerMoved: true, threadPath: path, memory }));
  assert.deepEqual(ordinary.map((command) => command.to), ["f"]);
  assert.equal(requiredThreadDirection(nodes, path), "left");
  assert.deepEqual(memory, { threadMoveDirection: "left" });
});

test("A-3 keeps A and B bombardments on opposing diagonals", () => {
  const grid = [
    { id: "a", row: 0, column: 0 }, { id: "b", row: 0, column: 1 }, { id: "c", row: 0, column: 2 },
    { id: "d", row: 1, column: 0 }, { id: "e", row: 1, column: 1 }, { id: "f", row: 1, column: 2 },
    { id: "g", row: 2, column: 0 }, { id: "h", row: 2, column: 1 }, { id: "i", row: 2, column: 2 },
  ];
  assert.deepEqual(diagonalArtilleryNodes(grid, "e", "A", 2), ["a", "e", "i"]);
  assert.deepEqual(diagonalArtilleryNodes(grid, "e", "B", 2), ["c", "e", "g"]);
});

test("A-3 plays begin, loops the artillery idle, then plays end before disappearing", () => {
  const hunter = createHunter("a3", "a");
  hunter.steps = 4;
  const waiting = hunter.visualStateForTurn({ turn: 5, memory: { artilleryTarget: "e", artilleryDue: 7 } });
  assert.deepEqual(waiting.preludeBefore, []);
  const landing = hunter.visualStateForTurn({ turn: 7, memory: { artilleryTarget: "e", artilleryFired: true, artilleryFiredTurn: 7 } });
  assert.deepEqual(landing.preludeBefore, [{ animation: "skill_begin_a", duration: 1020 }]);
  assert.equal(hunter.animationFor("idle", landing), "skill_idle_a");
  assert.equal(hunter.animationFor("attack", landing), "skill_idle_a");
  const ending = hunter.visualStateForTurn({ turn: 8, memory: { artilleryTarget: "e", artilleryFired: true, artilleryEnding: true, artilleryFiredTurn: 8 } });
  assert.deepEqual(ending.preludeBefore, [{ animation: "skill_end_a", duration: 1020 }]);
  assert.equal(hunter.animationFor("idle", ending), "idle");
});

test("A-3 locks one player cell, waits its randomized delay, attacks the locked cell and its surrounding twenty cells, then relocks", () => {
  const hunter = createHunter("a3", "a");
  const firstMemory = {};
  const initial = hunter.move(context("a", { player: "e", turn: 1, memory: firstMemory, random: () => .5 }));
  assert.equal(initial.some((command) => command.type === "move"), false);
  assert.equal(firstMemory.artilleryTarget, "e");
  assert.equal(firstMemory.artilleryDue, 3);
  assert.equal(firstMemory.artilleryDelay, 2);
  assert.equal(initial.some((command) => command.type === "effect" && command.effect === "artillery-lock" && command.nodeId === "e"), true);
  assert.deepEqual(initial.find((command) => command.effect === "artillery-lock").nodeIds, fixedTwentyNodeRange({ nodes }, "e").map((node) => node.id));

  const memory = firstMemory;
  const secondTurn = hunter.move(context("a", { player: "a", turn: 2, memory }));
  assert.equal(secondTurn.some((command) => command.type === "attack"), false);
  assert.equal(memory.artilleryTarget, "e", "movement after lock must not change the marked cell");

  const landing = hunter.move(context("a", { player: "f", turn: 3, memory }));
  const impact = landing.find((command) => command.type === "effect" && command.effect === "artillery-impact");
  assert.equal(impact.nodeIds.length, 6, "the 3x2 fixture has six real nodes within the clipped footprint");
  assert.ok(impact.nodeIds.includes("e"));
  const strike = landing.find((command) => command.type === "attack");
  assert.equal(strike.rangeType, "node-set");
  assert.deepEqual(strike.rangeNodeIds, impact.nodeIds);
  assert.equal(landing.some((command) => command.type === "attack" && command.trigger === "a3-artillery"), true);
  assert.equal(memory.artilleryFiredTurn, 3);

  const nextTurn = hunter.move(context("a", { player: "f", turn: 4, memory, random: () => .5 }));
  assert.equal(nextTurn.some((command) => command.type === "effect" && command.effect === "a3-lift"), true);
  assert.equal(memory.artilleryEnding, true, "keep the ending state until the end clip has played");
  assert.equal(memory.artilleryFired, true, "keep the large model visible during its end clip");
  assert.equal(memory.artilleryFiredTurn, 4);
  assert.equal(memory.artilleryTarget, "f", "lifting must immediately lock the player's new cell");
  assert.equal(memory.artilleryDue, 6);
});

test("A-3 assigns lock delays of one, two, and three turns with weights 20/60/20", () => {
  for (const [random, delay] of [[0, 1], [.199, 1], [.2, 2], [.799, 2], [.8, 3], [.999, 3]]) {
    const memory = {};
    createHunter("a3", "a").move(context("a", { turn: 1, memory, random: () => random }));
    assert.equal(memory.artilleryDelay, delay);
    assert.equal(memory.artilleryDue, 1 + delay);
  }
});

test("A-3 impact selects the lock cell plus twenty surrounding real map nodes", () => {
  const hunter = createHunter("a3", null);
  const mapNodes = Array.from({ length: 25 }, (_, index) => ({ id: `n${index}`, row: Math.floor(index / 5), column: index % 5 }));
  const memory = {};
  hunter.move({ nodes: mapNodes, hunter: null, player: "n12", turn: 1, memory, random: () => 0 });
  const impactTurn = memory.artilleryDue;
  const commands = hunter.move({ nodes: mapNodes, hunter: null, player: "n12", turn: impactTurn, memory, random: () => 0 });
  const impact = commands.find((command) => command.effect === "artillery-impact");
  assert.equal(impact.nodeIds.length, 21);
  assert.ok(impact.nodeIds.includes("n12"), "the locked center cell is included in the impact");
  const strike = commands.find((command) => command.type === "attack");
  assert.equal(strike.rangeType, "node-set");
  assert.deepEqual(strike.rangeNodeIds, impact.nodeIds);
});

test("A-3 begin, looping idle, and end animations are registered and rendered at the expanded size", () => {
  const manifest = JSON.parse(readFileSync(resolve("config/assets.json"), "utf8"));
  const animations = manifest.enemies.a3.animations;
  assert.match(animations.skill_begin_a.path, /a3\/skill_begin_a_outlined_1024\.webm$/);
  assert.match(animations.skill_idle_a.path, /a3\/skill_idle_a_outlined_1024\.webm$/);
  assert.equal(animations.skill_idle_a.loop, true);
  assert.match(animations.skill_end_a.path, /a3\/skill_end_a_outlined_1024\.webm$/);
  assert.equal(animations.skill_begin_a.path, animations.skill_begin.path);
  assert.equal(animations.skill_end_a.path, animations.skill_end.path);
  const app = readFileSync(resolve("app.js"), "utf8");
  assert.match(app, /const loop = definition\?\.animations\?\.\[selectedAnimation\]\?\.loop \? " loop" : ""/);
  assert.match(app, /const box = colossalA3 \? a3ColossalBox\(point\)/);
  assert.match(app, /const A3_MODEL_SCALE = 5/);
  assert.match(app, /const width = stepX \* 2\.8 \* A3_MODEL_SCALE/);
  assert.match(app, /const height = stepY \* 2\.8 \* A3_MODEL_SCALE/);
  assert.match(app, /const x = stepX \* 1\.5 \+ \(anchor\.x \/ anchor\.width - \.5\) \* referenceSize/);
  assert.match(app, /Number\(effect\.dueTurn\) - state\.hunterSteps <= 1/);
  assert.doesNotMatch(app, /锁定 · 还剩/);
  assert.match(app, /state\.hunterMemory\.artilleryEnding = false/);
  assert.match(app, /a3Visible = state\.activeHunterId !== "a3"[\s\S]*?artilleryFiredTurn/);
});

test("B-2 rolls weighted 0-4 movement with low-probability edge results", () => {
  assert.deepEqual(DICE_MOVE_WEIGHTS, [1, 3, 4, 3, 1]);
  assert.deepEqual(
    [0, .10, .34, .68, .92, .999999].map((sample) => rollDiceMoveDistance(() => sample)),
    [0, 1, 2, 3, 4, 4],
  );
  const counts = [0, 0, 0, 0, 0];
  const sampleCount = 12000;
  for (let index = 0; index < sampleCount; index += 1) counts[rollDiceMoveDistance(() => (index + .5) / sampleCount)] += 1;
  assert.deepEqual(counts, [1000, 3000, 4000, 3000, 1000]);
  assert.ok(counts[0] < counts[1]);
  assert.ok(counts[4] < counts[2]);
  const hunter = new DiceHunter("a");
  assert.equal(hunter.movesThisTurn(() => 0), 0);
  assert.equal(hunter.movesThisTurn(() => .4), 2);
});

test("all requested advanced hunter codes are registered", () => {
  const codes = new Set(HUNTER_DEFINITIONS.map((item) => item.code));
  for (const code of ["C-2", "C-3", "C-4", "C-5", "C-6", "C-7", "C-8", "B-3", "B-4", "B-5", "B-6", "B-7", "B-9", "B-10", "A-1", "A-2", "A-3", "A-4", "A-5", "A-6", "A-7", "A-8", "A-9", "A-10", "S"]) assert.ok(codes.has(code), code);
});

test("hunter definitions keep prototype first and sort numbered entries", () => {
  assert.equal(HUNTER_DEFINITIONS[0].id, "proto");
  const numbered = HUNTER_DEFINITIONS.slice(1);
  const pending = numbered.filter((definition) => PENDING_NAME_CODES.has(definition.code));
  const confirmed = numbered.filter((definition) => !PENDING_NAME_CODES.has(definition.code));
  const sortCodes = (items) => items.map((item) => item.code).slice().sort((first, second) => {
    const parse = (code) => { const match = String(code).match(/^([A-Z])-(\d+)$/); return match ? [match[1], Number(match[2])] : ["Z", Number.MAX_SAFE_INTEGER]; };
    const a = parse(first); const b = parse(second);
    return a[0].localeCompare(b[0]) || a[1] - b[1];
  });
  assert.deepEqual(confirmed.map((item) => item.code), sortCodes(confirmed));
  assert.deepEqual(pending.map((item) => item.code), sortCodes(pending));
  assert.ok(pending.every((item) => item.pendingName === true));
});

test("season labels use hunter folder names", () => {
  const source = JSON.parse(readFileSync(resolve("config/hunter.json"), "utf8"));
  for (const [id, name] of [["c5", "杰斯顿·威廉姆斯"], ["b10", "三侠客"], ["c3", "双子骑士"], ["a2", "双王"]]) {
    assert.equal(source.hunters[id].displayName, name);
  }
});

test("hunter labels hide legacy pending suffixes on the Tongue", () => {
  assert.doesNotMatch(appSource, /\(待定\)/);
  assert.match(appSource, /profile\?\.id === "b9"\) return clean\.replace/);
  const hunterIndex = readFileSync(resolve("hunters/index.mjs"), "utf8");
  assert.match(hunterIndex, /pendingName: PENDING_NAME_CODES\.has/);
});

test("A-2 uses 双王 as its compact display name while retaining both model names", () => {
  const profile = HUNTER_DEFINITIONS.find((item) => item.code === "A-2");
  assert.equal(profile.displayName, "双王");
  assert.match(profile.name, /路加萨尔古斯，历法之王/);
});

test("A-2 second-king idle remains looped like the PRTS viewer", () => {
  const assets = JSON.parse(readFileSync(resolve("config/assets.json"), "utf8"));
  assert.equal(assets.enemies.a2.unitAnimations["a2-second"].idle.loop, true);
  assert.equal(assets.enemies.a2.unitAnimations["a2-partner"].idle.loop, true);
});

test("A-2 second-king skill loop uses the automatic PRTS Skill_2_Loop export", () => {
  const assets = JSON.parse(readFileSync(resolve("config/assets.json"), "utf8"));
  const secondKing = assets.enemies.a2.unitAnimations["a2-second"].skill_2_loop;
  const legacyPartner = assets.enemies.a2.unitAnimations["a2-partner"].skill_2_loop;
  assert.equal(sourceAssetPath(secondKing.path), "enemies/a2/a2-second/skill_2_loop.webm");
  assert.equal(sourceAssetPath(legacyPartner.path), "enemies/a2/partner/skill_2_loop.webm");
  assert.equal(secondKing.loop, true);
  assert.equal(legacyPartner.loop, true);
  assert.equal(secondKing.sourceName, "skill_2_loop");
});

test("C-2, A-2 second king, and A-6 use the normalized replacement animation sets", () => {
  const assets = JSON.parse(readFileSync(resolve("config/assets.json"), "utf8"));
  assert.equal(sourceAssetPath(assets.enemies.c2.animations.idle.path), "enemies/c2/idle.webm");
  assert.equal(assets.enemies.c2.animations.idle.sourceAsset, "2/“寒灾”/“寒灾”-默认-战斗-Idle-x1.webm");
  assert.equal(assets.enemies.c2.animations.attack.sourceAsset, "2/“寒灾”/“寒灾”-默认-战斗-Attack-x1.webm");
  assert.equal(assets.enemies.a2.animations.idle.sourceAsset, "4/双王/哈兰杜汗，大地之鞭-默认-战斗-Idle-x1.webm");
  assert.equal(assets.enemies.a2.unitAnimations["a2-second"].idle.sourceAsset, "4/双王/路加萨尔古斯，历法之王-默认-战斗-Idle-x1.webm");
  assert.equal(assets.enemies.a2.unitAnimations["a2-second"].skill_2_loop.sourceAsset, "4/双王/路加萨尔古斯，历法之王-默认-战斗-Skill_2_Loop-x1.webm");
  assert.equal(sourceAssetPath(assets.enemies.a6.animations.idle.path), "enemies/a6/a_idle.webm");
  assert.equal(assets.enemies.a6.animations.die.sourceAsset, "阿米娅/“阿米娅”，炉芯终曲-默认-战斗-B_Die-x1.webm");
});

test("C-2 may cross its old trail; the player restriction is handled by the app", () => {
  const hunter = createHunter("c2", "a");
  // 等距且 d 未封印时优先走 d 以扩大封印覆盖面
  const commands = hunter.move(context("a", { memory: { visitedNodes: ["b"] } }));
  assert.equal(commands[0]?.to, "d");
  assert.equal(commands[0]?.avoidVisited, undefined);
  // 若 b 是唯一近路（移除 a-d 边），依然正常跨过已封印的旧轨迹 b
  const onlyViaVisited = edges.filter(([from, to]) => !(from === "a" && to === "d"));
  const forcedCommands = hunter.move(context("a", { edges: onlyViaVisited, memory: { visitedNodes: ["b"] } }));
  assert.equal(forcedCommands[0]?.to, "b");
  assert.equal(forcedCommands[0]?.avoidVisited, undefined);
});

test("path hunters treat a twisted passage as an immediate paired endpoint", () => {
  const portalContext = {
    nodes: [
      { id: "start", row: 1, column: 1 },
      { id: "portal-a", row: 1, column: 2 },
      { id: "portal-b", row: 5, column: 5 },
      { id: "target", row: 5, column: 6 },
    ],
    edges: [["start", "portal-a"], ["portal-b", "target"]],
    twistedLinks: [["portal-a", "portal-b"]],
    player: "target",
    hunter: "start",
  };
  assert.deepEqual(pathBetween(portalContext, "start", "target"), ["start", "portal-a", "portal-b", "target"]);
  const commands = createHunter("proto", "start").move({
    ...portalContext,
    path: pathBetween(portalContext, "start", "target"),
    moveBudget: 1,
  });
  assert.deepEqual(commands.map((command) => [command.from, command.to]), [["start", "portal-a"]]);
  const commandsWithOneRoadStepAfterPortal = createHunter("proto", "start").move({
    ...portalContext,
    path: pathBetween(portalContext, "start", "target"),
    moveBudget: 2,
  });
  assert.deepEqual(commandsWithOneRoadStepAfterPortal.map((command) => [command.from, command.to]), [["start", "portal-a"], ["portal-b", "target"]]);
});

test("a hunter standing on a twisted endpoint spends one move to transfer", () => {
  const portalContext = {
    nodes: [
      { id: "portal-a", row: 1, column: 1 },
      { id: "portal-b", row: 5, column: 5 },
      { id: "target", row: 5, column: 6 },
    ],
    edges: [["portal-b", "target"]],
    twistedLinks: [["portal-a", "portal-b"]],
    player: "target",
    hunter: "portal-a",
  };
  const hunter = createHunter("proto", "portal-a");
  const commands = hunter.move({
    ...portalContext,
    path: pathBetween(portalContext, "portal-a", "target"),
    moveBudget: 1,
  });
  assert.deepEqual(commands.map((command) => [command.from, command.to]), [["portal-a", "portal-b"]]);
  const commandsWithOneRoadStepAfterPortal = hunter.move({
    ...portalContext,
    path: pathBetween(portalContext, "portal-a", "target"),
    moveBudget: 2,
  });
  assert.deepEqual(commandsWithOneRoadStepAfterPortal.map((command) => [command.from, command.to]), [["portal-a", "portal-b"], ["portal-b", "target"]]);
});

test("B-3 does not spend a fast movement on the zero-cost portal edge", () => {
  const portalContext = {
    nodes: [
      { id: "start", row: 1, column: 1 },
      { id: "portal-a", row: 1, column: 2 },
      { id: "portal-b", row: 5, column: 5 },
      { id: "target", row: 5, column: 6 },
    ],
    edges: [["start", "portal-a"], ["portal-b", "target"]],
    twistedLinks: [["portal-a", "portal-b"]],
    player: "target",
    hunter: "start",
    memory: { kingdomNodes: ["start", "portal-a", "portal-b", "target"] },
  };
  const commands = createHunter("b3", "start").move(portalContext);
  assert.deepEqual(commands.filter((command) => command.type === "move").map((command) => [command.from, command.to]), [["start", "portal-a"], ["portal-b", "target"]]);
});

test("B-3 spends one of a two-step budget on an endpoint transfer", () => {
  const portalContext = {
    nodes: [
      { id: "portal-a", row: 1, column: 1 },
      { id: "portal-b", row: 5, column: 5 },
      { id: "target", row: 5, column: 6 },
    ],
    edges: [["portal-b", "target"]],
    twistedLinks: [["portal-a", "portal-b"]],
    player: "target",
    hunter: "portal-a",
    moveBudget: 2,
    memory: { kingdomNodes: ["portal-a", "portal-b", "target"] },
  };
  const commands = createHunter("b3", "portal-a").move(portalContext);
  assert.deepEqual(commands.filter((command) => command.type === "move").map((command) => [command.from, command.to]), [["portal-a", "portal-b"], ["portal-b", "target"]]);
});

test("B-8 uses one true knight jump and ignores road edges", () => {
  const knightNodes = [
    { id: "center", row: 3, column: 3, type: "empty" },
    { id: "near", row: 1, column: 2, type: "empty" },
    { id: "far", row: 2, column: 1, type: "empty" },
    { id: "player", row: 5, column: 5, type: "empty" },
  ];
  const hunter = createHunter("knight", "center");
  const commands = hunter.move({
    nodes: knightNodes,
    edges: [],
    hunter: "center",
    player: "player",
    lineDistances: { near: 4, far: 2, player: 0 },
  });
  assert.equal(hunter.movesThisTurn(), 1);
  assert.equal(commands.length, 1);
  assert.equal(commands[0].to, "far");
  assert.equal(commands[0].mode, "knight");
  assert.equal(commands[0].ignorePath, true);
  assert.equal(commands[0].range, "knight");
});

test("B-8 stays mounted by using Move_2 for idle, attack, and movement", () => {
  const hunter = createHunter("knight", "center");
  const visual = hunter.visualStateForTurn({ plannedMoveCount: 1 });
  assert.deepEqual(visual.preludeBefore, []);
  assert.equal(hunter.animationFor("move"), "move_2");
  assert.equal(hunter.animationFor("idle"), "move_2");
  assert.equal(hunter.animationFor("attack"), "move_2");
  assert.deepEqual(hunter.visualStateForTurn({ plannedMoveCount: 0 }).preludeBefore, []);
  assert.match(appSource, /state\.activeHunterId === "knight"[\s\S]*?createHunter\("knight"\)\.animationFor\(animation\)/);
  assert.match(appSource, /hunterId === "knight" \? Math\.round\(configuredDuration \* 1\.12\)/);
  assert.match(appSource, /state\.activeHunterId === "knight"\) return 0\.9/);
});

test("B-8 returns no move when no knight landing square exists", () => {
  const hunter = createHunter("knight", "a");
  const commands = hunter.move({
    nodes: [
      { id: "a", row: 1, column: 1, type: "empty" },
      { id: "b", row: 1, column: 2, type: "empty" },
      { id: "player", row: 1, column: 3, type: "empty" },
    ],
    edges: [["a", "b"], ["b", "player"]],
    hunter: "a",
    player: "player",
    lineDistances: { a: 2, b: 1, player: 0 },
  });
  assert.deepEqual(commands, []);
});

test("B-8 respects a zero movement budget", () => {
  const hunter = createHunter("knight", "center");
  const commands = hunter.move({
    moveBudget: 0,
    nodes: [
      { id: "center", row: 3, column: 3 },
      { id: "landing", row: 1, column: 2 },
    ],
    player: "landing",
  });
  assert.deepEqual(commands, []);
});

test("C-7 uses the old wheel every round and takes two wheel moves from round five", () => {
  const hunter = createHunter("c7", "a");
  for (let turn = 1; turn <= 4; turn += 1) {
    const commands = hunter.move(context("a", { turn, path: ["a", "b", "e", "f"] }));
    assert.equal(commands.filter((command) => command.type === "move").length, 1);
    assert.equal(commands[0]?.itemId, "m01");
    assert.equal(commands[1]?.mode, "mimic-m01");
  }
  const wheelNodes = Array.from({ length: 7 }, (_, index) => ({ id: String(index + 1), row: 1, column: index + 1 }));
  const wheelDistances = Object.fromEntries(wheelNodes.map((node) => [node.id, 7 - Number(node.id)]));
  const wheelHunter = createHunter("c7", "1");
  const fifthTurn = wheelHunter.move(context("1", { hunter: "1", turn: 5, nodes: wheelNodes, edges: wheelNodes.slice(0, -1).map((node, index) => [node.id, wheelNodes[index + 1].id]), player: "7", lineDistances: wheelDistances }));
  assert.equal(fifthTurn.filter((command) => command.type === "move").length, 2);
  assert.equal(fifthTurn.filter((command) => command.type === "use-item").length, 2);
  assert.ok(fifthTurn.filter((command) => command.type === "move").every((command) => command.artifactId === "m01"));
  assert.equal(hunter.movesThisTurn(), 1, "the class turn budget starts with one move before its fifth turn");
  hunter.steps = 5;
  assert.equal(hunter.movesThisTurn(), 2);
});

test("C-7 considers both wheel moves when the closest first landing leads to a dead end", () => {
  const nodes = [
    { id: "hunter", row: 0, column: 0 },
    { id: "dead-end", row: 0, column: 1 },
    { id: "turn", row: 1, column: 0 },
    { id: "player", row: 1, column: 2 },
  ];
  const hunter = createHunter("c7", "hunter");
  const moves = (turn) => hunter.move({ nodes, player: "player", turn })
    .filter((command) => command.type === "move").map((command) => command.to);
  assert.deepEqual(moves(4), ["dead-end"]);
  assert.deepEqual(moves(5), ["turn", "player"]);
});

test("C-3 spawns a partner and enrages one unit on turn five", () => {
  const hunter = createHunter("c3", "a");
  hunter.steps = 4;
  const early = hunter.move(context("a", { turn: 4, ap: 1, memory: {}, random: () => 0.1 }));
  assert.equal(early.some((command) => command.effect === "c3-enrage"), false);
  const commands = hunter.move(context("a", { turn: 5, ap: 8, memory: {}, random: () => 0.1 }));
  assert.ok(commands.some((command) => command.type === "spawn"));
  assert.ok(commands.some((command) => command.effect === "c3-enrage"));
  const disappearingPartner = commands.find((command) => command.type === "despawn");
  assert.equal(disappearingPartner?.unitId, "c3-second");
  assert.equal(disappearingPartner?.animation, "die");
  assert.equal(disappearingPartner?.animationDuration, 2700);

  const primaryHunter = createHunter("c3", "a"); primaryHunter.steps = 4;
  const primaryDisappears = primaryHunter.move(context("a", { turn: 5, ap: 8, memory: {}, random: () => 0.9 }))
    .find((command) => command.type === "despawn");
  assert.equal(primaryDisappears?.unitId, "primary");
  assert.equal(primaryDisappears?.animation, "die");
  assert.equal(primaryDisappears?.animationDuration, 2000);
});

test("C-3 only moves the surviving knight four steps each turn after retirement", () => {
  const route = Array.from({ length: 15 }, (_, index) => ({ id: `node-${index}` }));
  const edges = route.slice(1).map((node, index) => [route[index].id, node.id]);
  for (const [random, survivorId] of [[.1, "primary"], [.9, "c3-second"]]) {
    const units = [
      { unitId: "primary", position: route[0].id, alive: true },
      { unitId: "c3-second", position: route[1].id, alive: true }
    ];
    const [primary] = units;
    const survivor = units.find((unit) => unit.unitId === survivorId);
    const memory = { spawned: true };
    for (const turn of [5, 6, 7, 8]) {
      // The app recreates the rule object each turn and retains the session memory.
      const hunter = createHunter("c3", primary.alive ? primary.position : null);
      const commands = hunter.move({
        nodes: route, edges, memory, units, turn, player: route.at(-1).id,
        random: () => {
          assert.equal(turn, 5);
          return random;
        }
      });
      const moves = commands.filter((command) => command.type === "move");
      const origin = route.findIndex((node) => node.id === survivor.position);
      const destinations = route.slice(origin + 1, origin + 5).map((node) => node.id);
      assert.deepEqual(moves.map((command) => command.to), destinations);
      assert.ok(moves.every((command) => command.unitId === survivorId));
      assert.equal(commands.filter((command) => command.type === "despawn").length, turn === 5 ? 1 : 0);
      for (const command of commands) {
        if (command.type === "despawn") units.find((unit) => unit.unitId === command.unitId).alive = false;
        if (command.type === "move") survivor.position = command.to;
      }
    }
  }
});

test("C-3 initializes its partner in another distant map corner", () => {
  const gridNodes = Array.from({ length: 9 }, (_, index) => ({
    id: String.fromCharCode(97 + index),
    row: Math.floor(index / 3) + 1,
    column: (index % 3) + 1,
    type: "empty",
  }));
  const gridEdges = [];
  for (const first of gridNodes) for (const second of gridNodes) {
    if (first.id < second.id && Math.abs(first.row - second.row) + Math.abs(first.column - second.column) === 1) gridEdges.push([first.id, second.id]);
  }
  const spawn = createHunter("c3", "a").spawnUnits({
    nodes: gridNodes,
    edges: gridEdges,
    hunter: "a",
    player: "e",
    lineDistances: { a: 2, b: 1, c: 2, d: 1, e: 0, f: 1, g: 2, h: 1, i: 2 },
  });
  assert.equal(spawn.length, 1);
  assert.equal(spawn[0]?.unitId, "c3-second");
  assert.notEqual(spawn[0]?.position, "a");
  assert.notEqual(spawn[0]?.position, "e");
  assert.equal(gridEdges.some(([from, to]) => (from === "a" && to === spawn[0]?.position) || (from === spawn[0]?.position && to === "a")), false);
});

test("C-4 has a three-step budget and requests one item after catching the player", () => {
  const hunter = createHunter("c4", "f");
  assert.equal(hunter.movesThisTurn(), 3);
  const memory = {};
  const demand = hunter.attack({ ...context("f"), turn: 4, memory });
  assert.deepEqual(demand.map((command) => command.effect), ["c4-item-demand"]);
  assert.equal(memory.itemDemandPending, true);
  assert.deepEqual(hunter.attack({ ...context("f"), turn: 4, memory }), []);
  assert.deepEqual(hunter.attack({ ...context("e"), turn: 4, memory }), []);
  assert.deepEqual(hunter.move({ ...context("f"), turn: 5, memory: { sleepUntil: 8 }, hunter: "f" }), []);
});

test("C-4 cancels an unanswered item demand if the player leaves", () => {
  const hunter = createHunter("c4", "f");
  const memory = { itemDemandPending: true };
  hunter.move({ ...context("f"), turn: 5, player: "e", memory, hunter: "f", path: ["f", "e"] });
  assert.equal(memory.itemDemandPending, false);
});

test("B-11 requests a part every third turn without planning a path move", () => {
  const hunter = createHunter("fang", "a");
  const memory = {};
  assert.equal(hunter.move(context("a", { turn: 2, memory })).some((command) => command.effect === "fang-steal-demand"), false);
  const commands = hunter.move(context("a", { turn: 3, memory }));
  assert.ok(commands.some((command) => command.effect === "fang-steal-demand"));
  assert.equal(memory.fangDemandTurn, 3);
  assert.equal(commands.some((command) => command.type === "move"), false);
  memory.fangItemDemandPending = true;
  assert.deepEqual(hunter.move(context("a", { turn: 3, memory })), []);
  const assets = JSON.parse(readFileSync(resolve("config/assets.json"), "utf8"));
  assert.equal(assets.enemies.fang.displayName, "“老尖牙”");
  assert.equal(assets.enemies.fang.animations.attack.path, "enemies/fang/a_attack_outlined_343.webm");
  assert.equal(assets.enemies.fang.animations.idle.path, "enemies/fang/a_idle_outlined_343.webm");
  assert.equal(assets.enemies.fang.animations.move.path, "enemies/fang/a_move_outlined_343.webm");
  assert.equal(assets.enemies.fang.animations.skill.sourceAsset, "3/“老尖牙”/“老尖牙”-默认-战斗-A_Skill-x1.webm");
  assert.match(appSource, /playHunterSequence\(commandPrelude/);
  assert.match(appSource, /state\.activeHunterId === "fang" && hunter\.shouldSteal\(hunter\.steps, state\.hunterMemory\)/);
  assert.match(appSource, /playHunterSequence\(\[\{ animation: "skill", duration: 1880, waitForEnd: true \}\]/);
  assert.match(readFileSync(resolve("index.html"), "utf8"), /id="artifactChoiceCard"/);
  assert.match(appSource, /function giveSelectedItemToFang\(/);
  assert.match(appSource, /function declineFangItemDemand\(/);
});

test("A-11 Lorentz deploys on the nearest center node and rotates a full-map laser sweep by 45 degrees", () => {
  const hunter = createHunter("lorentz", null);
  assert.equal(hunter.spawnPosition({ nodes, player: "e", farthestNode: "a" }), "b");
  const grid = Array.from({ length: 25 }, (_, index) => ({ id: String(index), row: Math.floor(index / 5), column: index % 5 }));
  const points = Object.fromEntries(grid.map((node) => [node.id, { x: node.column * 100, y: node.row * 100 }]));
  const initial = lorentzLaserSweep(grid, points, -Math.PI / 2, -Math.PI / 2);
  assert.deepEqual(initial.center, { x: 200, y: 200 });
  assert.equal(initial.beamNodeIds.includes("2"), true);
  assert.equal(initial.beamNodeIds.includes("22"), false);
  const memory = { lorentzAngle: -Math.PI / 2 };
  hunter.position = "b";
  hunter.steps = 1;
  const commands = hunter.move({ nodes: grid, renderPoints: points, memory, turn: 1 });
  const sweep = commands.find((command) => command.effect === "lorentz-laser");
  assert.ok(sweep);
  assert.ok(sweep.nodeIds.length >= 5, "the 45-degree sweep covers a visible wedge of map cells");
  assert.ok(sweep.beamNodeIds.includes("4"), "the final beam points diagonally through the upper-right cell");
  const wrappedAngle = ((memory.lorentzAngle + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  assert.ok(Math.abs(wrappedAngle + Math.PI / 4) < 1e-9);
  assert.equal(hunter.attack({ nodes: grid, renderPoints: points, hunter: "b", player: sweep.nodeIds[0], memory })[0]?.trigger, "lorentz-laser-sweep");
  assert.deepEqual(hunter.attack({ nodes: grid, renderPoints: points, hunter: "b", player: "24", memory }), []);
});

test("C-5 starts on the player, heads to the closest terminal, and catches only if it arrives first", () => {
  const hunter = createHunter("c5", "e");
  assert.equal(hunter.spawnPosition({ player: "e" }), "e");
  const memory = {};
  const commands = hunter.move(context("e", { player: "e", memory }));
  assert.equal(commands[0]?.to, "f");
  assert.equal(memory.c5JestonReachedTerminal, true);
  assert.equal(hunter.attack(context("f", { hunter: "f", player: "e", memory }))[0]?.trigger, "final-node");
  const playerWins = {};
  hunter.move(context("f", { hunter: "f", player: "f", memory: playerWins }));
  assert.equal(playerWins.c5PlayerReachedTerminal, true);
  assert.deepEqual(hunter.attack(context("f", { hunter: "f", player: "f", memory: playerWins })), []);
});

test("C-5 treats floors III, V and VI battle/typeCode 3 nodes as terminals", () => {
  const nodesWithDangerousEnd = [
    { id: "a", row: 1, column: 1, type: "empty" },
    { id: "b", row: 1, column: 2, type: "empty" },
    { id: "danger", row: 1, column: 3, type: "battle", typeCode: 3 },
  ];
  const terminalContext = (floor, hunter = "a", player = "a", extra = {}) => ({
    nodes: nodesWithDangerousEnd,
    edges: [["a", "b"], ["b", "danger"]],
    floor,
    hunter,
    player,
    turn: 1,
    memory: {},
    lineDistances: { a: 0, b: 1, danger: 2 },
    ...extra,
  });
  const hunter = createHunter("c5", "a");
  for (const floor of [3, 5, 6]) {
    assert.equal(hunter.move(terminalContext(floor))[0]?.to, "b");
    assert.equal(hunter.attack(terminalContext(floor, "b", "b")).length, 0);
    assert.equal(hunter.attack(terminalContext(floor, "danger", "danger", { memory: { c5JestonReachedTerminal: true } }))[0]?.trigger, "final-node");
    assert.equal(hunter.attack(terminalContext(floor, "danger", "a", { memory: { c5JestonReachedTerminal: true } }))[0]?.trigger, "final-node");
  }
});

test("C-6 transforms at the start of turn four", () => {
  const hunter = createHunter("c6", "a");
  hunter.steps = 3;
  assert.equal(hunter.move(context("a", { turn: 3, random: () => 0 })).some((command) => command.type === "transform"), false);
  hunter.steps = 4;
  const transform = hunter.move(context("a", { turn: 4, random: () => 0 }))
    .find((command) => command.type === "transform");
  assert.equal(transform?.hunterId, "a5");
  assert.equal(transform?.animation, "2_die_begin");
  assert.equal(transform?.animationDuration, 1000);
});

test("C-8 alternates the former Jet ground and flight movement while S uses real-time pursuit", () => {
  const c8 = createHunter("c8", "a");
  c8.steps = 1;
  assert.equal(c8.move(context("a", { path: ["a", "b"] })).find((command) => command.type === "move")?.mode, "path");
  c8.steps = 2;
  assert.equal(c8.move(context("a")).find((command) => command.type === "move")?.mode, "flight");
  const s = createHunter("s", "a");
  assert.deepEqual(s.move(context("a")), []);
  assert.deepEqual(s.attack(context("a", { player: "a" })), []);
});

test("B-3, B-4, B-5 and B-10 expose their special commands", () => {
  const b3 = createHunter("b3", "a"); assert.ok(b3.move(context("a", { turn: 3 })).some((command) => command.effect === "kingdom"));
  const b4 = createHunter("b4", "a"); assert.equal(b4.movesThisTurn(), 4); assert.equal(b4.attack(context("a", { player: "a", memory: {} }))[0]?.effect, "b4-challenge-demand");
  const b5 = createHunter("b5", "a");
  for (const floor of [2, 3]) assert.equal(b5.move(context("a", { floor, random: () => 0 })).some((command) => command.effect === "flowerbed"), false);
  assert.equal(b5.attack(context("a", { floor: 2, player: "a" }))[0]?.trigger, "same-node");
  assert.deepEqual(b5.attack(context("a", { floor: 2, player: "b" })), []);
  for (const floor of [4, 5]) assert.ok(b5.move(context("a", { floor, random: () => 0 })).some((command) => command.effect === "flowerbed"));
  assert.equal(b5.move(context("a", { floor: 6, random: () => 0 })).some((command) => command.effect === "flowerbed"), false);
  const b10 = createHunter("b10", "a"); assert.equal(b10.move(context("a", { turn: 3 })).filter((command) => command.type === "spawn").length, 1);
});

test("B-5 flowerbeds cover the landing node and only its four cardinal neighbours", () => {
  const gridNodes = Array.from({ length: 9 }, (_, index) => ({ id: String.fromCharCode(97 + index), row: Math.floor(index / 3) + 1, column: (index % 3) + 1, type: "empty" }));
  const gridEdges = [];
  for (const first of gridNodes) for (const second of gridNodes) {
    if (first.id < second.id && Math.abs(first.row - second.row) + Math.abs(first.column - second.column) === 1) gridEdges.push([first.id, second.id]);
  }
  const command = createHunter("b5", "a").move({ ...context("a"), floor: 4, nodes: gridNodes, edges: gridEdges, random: () => 0 })
    .find((item) => item.type === "effect" && item.effect === "flowerbed");
  assert.deepEqual(command.nodeIds, ["b", "a", "c", "e"]);
  assert.equal(command.persistent, true);
});

test("flowerbeds persist across hunter turns and flash three times only on a landed flowerbed", () => {
  const first = mergeFlowerbedEffect([], { effect: "flowerbed", nodeIds: ["a", "b", "c", "e"] }, "3a");
  const second = mergeFlowerbedEffect(first, { effect: "flowerbed", nodeIds: ["d", "e", "f"] }, "3a");
  assert.deepEqual(second[0].nodeIds, ["a", "b", "c", "e", "d", "f"]);
  assert.equal(second[0].persistent, true);
  const flash = triggerFlowerbedFlash(second, ["x", "e"], "3a");
  assert.deepEqual(flash.nodeIds, ["e"]);
  assert.equal(flash.effects[0].flashToken, 1);
  const walk = triggerFlowerbedFlash(second, ["x", "e"], "3a", { flash: false });
  assert.deepEqual(walk.nodeIds, ["e"]);
  assert.deepEqual(walk.effects, second);
  assert.deepEqual(triggerFlowerbedFlash(second, ["x", "z"], "3a").nodeIds, []);
  assert.deepEqual(triggerFlowerbedFlash(second, ["x", "a"], "4a").nodeIds, []);
});

test("a flowerbed fills missing cardinal cells without adding playable nodes", () => {
  const map = { rows: 3, columns: 3, nodes: [{ id: "middle", row: 2, column: 2 }] };
  const cells = flowerbedCoverageCells(map, { nodeIds: ["middle"], centerIds: ["middle"] });
  assert.deepEqual(cells.map(({ key }) => key), ["1:2", "2:1", "2:2", "2:3", "3:2"]);
  assert.deepEqual(cells.filter(({ node }) => node).map(({ node }) => node.id), ["middle"]);
});

test("B-5 checks the player's destination against existing flowerbeds", () => {
  const [before] = mergeFlowerbedEffect([], { nodeIds: ["inside", "another-inside"] }, "4a");
  const [after] = mergeFlowerbedEffect([before], { nodeIds: ["new"] }, "4a");
  assert.equal(landsInCressonFlowerbed(before, "inside"), true);
  assert.equal(landsInCressonFlowerbed(before, "another-inside"), true);
  assert.equal(landsInCressonFlowerbed(before, "outside"), false);
  assert.equal(landsInCressonFlowerbed(before, "new"), false);
  assert.equal(landsInCressonFlowerbed(after, "new"), true);
  assert.equal(landsInCressonFlowerbed(undefined, "inside"), false);
});

test("B-5 jumps and plants flowerbeds within its current map layer", () => {
  const nodes = [
    { id: "main", row: 2, column: 2, mapLayer: "main" },
    { id: "ember-center", row: 2, column: 3, mapLayer: "ember" },
    { id: "ember-north", row: 1, column: 3, mapLayer: "ember" },
    { id: "ember-east", row: 2, column: 4, mapLayer: "ember" },
    { id: "ember-diagonal", row: 3, column: 4, mapLayer: "ember" },
  ];
  assert.deepEqual(createHunter("b5", "main").move({ floor: 5, nodes, random: () => 0 }), []);
  const commands = createHunter("b5", "ember-diagonal").move({ floor: 5, nodes, random: () => 0 });
  assert.equal(commands[0].to, "ember-center");
  assert.deepEqual(commands[1].nodeIds, ["ember-center", "ember-north", "ember-east"]);
});

test("B-10 summons the first companion after two completed rounds", () => {
  const gridNodes = Array.from({ length: 9 }, (_, index) => ({
    id: String.fromCharCode(97 + index),
    row: Math.floor(index / 3) + 1,
    column: (index % 3) + 1,
    type: "empty",
  }));
  const gridEdges = [];
  for (const first of gridNodes) for (const second of gridNodes) {
    if (first.id < second.id && Math.abs(first.row - second.row) + Math.abs(first.column - second.column) === 1) gridEdges.push([first.id, second.id]);
  }
  const hunter = createHunter("b10", "a");
  const turn1 = hunter.move({
    nodes: gridNodes,
    edges: gridEdges,
    hunter: "a",
    player: "e",
    memory: {},
    units: [],
    lineDistances: { a: 2, b: 1, c: 2, d: 1, e: 0, f: 1, g: 2, h: 1, i: 2 },
    turn: 1,
  });
  assert.equal(turn1.some((command) => command.type === "spawn"), false);
  const beforeSpawn = hunter.move({
    nodes: gridNodes, edges: gridEdges, hunter: "a", player: "e", memory: {}, units: [],
    random: () => .99, turn: 2,
  }).find((command) => command.type === "spawn");
  assert.equal(beforeSpawn, undefined);
  const spawn = hunter.move({
    nodes: gridNodes, edges: gridEdges, hunter: "a", player: "e", memory: {}, units: [],
    random: () => .99, turn: 3,
  }).find((command) => command.type === "spawn");
  assert.equal(spawn.unitId, "b10-zao");
  assert.ok(spawn.position !== "a" && spawn.position !== "e");
});

test("B-10 starts with only the primary unit", () => {
  const hunter = createHunter("b10", "a");
  const commands = hunter.spawnUnits(context("a", { memory: {} }));
  assert.deepEqual(commands, []);
});

test("B-10 summons zao after turn 3 and yu after turn 5", () => {
  const hunter = createHunter("b10", "a");
  const turn1 = hunter.move(context("a", { turn: 1, memory: {} }));
  assert.equal(turn1.some((command) => command.type === "spawn"), false);
  const memory = {};
  const turn2 = hunter.move(context("a", { turn: 2, memory }));
  assert.equal(turn2.find((command) => command.type === "spawn"), undefined);
  const turn3 = hunter.move(context("a", { turn: 3, memory }));
  assert.deepEqual(turn3.find((command) => command.type === "spawn")?.unitId, "b10-zao");
  const turn4 = hunter.move(context("a", {
    turn: 4,
    memory,
    units: [{ unitId: "b10-zao", hunterId: "b10", position: "c", alive: true }],
  }));
  assert.equal(turn4.find((command) => command.type === "spawn"), undefined);
  const turn5 = hunter.move(context("a", {
    turn: 5,
    memory,
    units: [{ unitId: "b10-zao", hunterId: "b10", position: "c", alive: true }],
  }));
  assert.deepEqual(turn5.find((command) => command.type === "spawn")?.unitId, "b10-yu");
});

test("B-10 moves every live unit after it has been summoned", () => {
  const hunter = createHunter("b10", "a");
  const commands = hunter.move(context("a", {
    turn: 5,
    memory: { b10ZaoSpawned: true, b10YuSpawned: true },
    units: [
      { unitId: "b10-zao", hunterId: "b10", position: "c", alive: true },
      { unitId: "b10-yu", hunterId: "b10", position: "d", alive: true },
    ],
  }));
  const movedUnitIds = new Set(commands.filter((command) => command.type === "move").map((command) => command.unitId || "primary"));
  assert.deepEqual(movedUnitIds, new Set(["primary", "b10-zao", "b10-yu"]));
});

test("B-4 has no surrounding attack ring and only requests a challenge on same-node contact", () => {
  const hunter = createHunter("b4", "a");
  assert.equal(hunter.movesThisTurn(), 4);
  for (const player of ["b", "d", "e", "f"]) assert.deepEqual(hunter.attack(context("a", { player })), []);
  assert.equal(hunter.attack(context("a", { player: "a", memory: {} }))[0]?.effect, "b4-challenge-demand");
  assert.deepEqual(createHunter("b4", "a").attack(context("a", { player: "f" })), []);
});

test("B-4 moves four path steps unless it reaches the player or awaits a challenge result", () => {
  const hunter = createHunter("b4", "a");
  // player "e" 距 "a" 仅 2 步，直接抓到玩家截停（不绕远也不无谓走满 4 步）
  const caughtShort = hunter.move(context("a", { player: "e", turn: 1 }));
  assert.equal(caughtShort.filter((command) => command.type === "move").length, 2);
  assert.equal(caughtShort.at(-1)?.to, "e");
  // player "f" 距 "a" 3 步，走 3 步抓到玩家截停
  const moved = hunter.move(context("a", { player: "f", turn: 1 }));
  assert.equal(moved.filter((command) => command.type === "move").length, 3);
  assert.equal(moved.at(-1)?.to, "f");
  assert.equal(hunter.move(context("a", { player: "a", turn: 1 } )).length, 0);
  assert.equal(hunter.attack(context("a", { player: "b" })).length, 0, "adjacent cells alone do not trigger a catch");
  assert.deepEqual(hunter.move(context("a", { memory: { b4ChallengePending: true } })), []);
});

test("B-4 contact exposes its challenge prompt instead of an adjacent attack animation", () => {
  const demand = createHunter("b4", "a").attack(context("a", { player: "a", memory: {} }))[0];
  assert.equal(demand.effect, "b4-challenge-demand");
});

test("B-7 uses the cushion's twelve nearby cells and triggers pursuit on contact", () => {
  const nodes = Array.from({ length: 25 }, (_, index) => ({ id: String(index + 1), row: Math.floor(index / 5) + 1, column: index % 5 + 1 }));
  const cushion = createHunter("b7", "13").move({ nodes, edges: [], hunter: "13", player: "25", lineDistances: {} });
  assert.equal(cushion[0].type, "use-item");
  assert.equal(cushion[0].itemId, "m05");
  assert.equal(cushion[0].automatic, true);
  assert.equal(cushion[0].consume, false);
  assert.equal(cushion[1].type, "move");
  assert.equal(cushion[1].artifactId, "m05");
  assert.equal(cushion[1].mode, "mimic-m05");
  assert.equal(cushion.filter((command) => command.type === "move").length, 1);
  assert.equal(cushion[1].artifactId, "m05");
  const hunter = createHunter("b7", "source");
  const isolatedNodes = [
    { id: "source", row: 1, column: 1 },
    { id: "diagonal", row: 2, column: 2 },
    { id: "outside", row: 3, column: 2 },
  ];
  const attack = (player) => hunter.attack({ nodes: isolatedNodes, edges: [], hunter: "source", player });
  assert.deepEqual(attack("diagonal"), []);
  assert.equal(attack("source")[0]?.trigger, "same-node");
  assert.deepEqual(attack("outside"), []);
});

test("B-6 clears a stepped summon and waits through the peace turns before resummoning", () => {
  const hunter = createHunter("b6", "a");
  hunter.steps = 4;
  const memory = { summonNode: "c", summonUntil: 7 };
  const commands = hunter.move(context("a", { player: "c", turn: 4, memory }));
  assert.ok(commands.some((command) => command.effect === "summon-clear" && command.nodeId === "c"));
  assert.equal(memory.summonNode, null);
  assert.equal(memory.peaceUntil, 6);

  hunter.steps = 5;
  const peaceCommands = hunter.move(context("a", { player: "h", turn: 5, memory, random: () => 0 }));
  assert.equal(peaceCommands.some((command) => command.effect === "summon"), false);
});

test("B-6 does not clear a summon crossed at an intermediate path node", () => {
  const hunter = createHunter("b6", "a");
  hunter.steps = 4;
  const memory = { summonNode: "c", summonUntil: 7 };
  const commands = hunter.move(context("a", {
    player: "d",
    playerMoved: true,
    playerPath: ["a", "b", "c", "d"],
    turn: 4,
    memory,
  }));
  assert.equal(commands.some((command) => command.effect === "summon-clear" && command.nodeId === "c"), false);
  assert.equal(memory.summonNode, "c");
  assert.equal(memory.peaceUntil, undefined);
});

test("B-6 clears the summon when the three-turn window expires and enters wide attack range", () => {
  const hunter = createHunter("b6", "a");
  hunter.steps = 7;
  const memory = { summonNode: "c", summonUntil: 7 };
  const commands = hunter.move(context("a", { player: "h", turn: 7, memory }));
  assert.ok(commands.some((command) => command.effect === "summon-clear" && command.nodeId === "c"));
  assert.ok(commands.some((command) => command.effect === "b6-transform"));
  assert.equal(memory.enraged, true);

  const attack = createHunter("b6", "a").attack(context("a", {
    memory: { enraged: true },
    lineDistances: { a: 3, b: 2, c: 1, d: 3, e: 1, f: 0 },
  }));
  assert.equal(attack[0]?.trigger, "b6-wide-range");
});

test("B-6 wide range uses the 5x5-without-corners mask rather than path distance", () => {
  const hunter = createHunter("b6", "a");
  const fullGrid = Array.from({ length: 49 }, (_, index) => ({ id: `g${index}`, row: Math.floor(index / 7), column: index % 7 }));
  const inRange = hunter.attack(context("a", {
    nodes: fullGrid,
    hunter: "g24",
    player: "g25",
    memory: { enraged: true },
    lineDistances: {},
  }));
  const centerAttack = hunter.attack(context("g24", {
    nodes: fullGrid,
    hunter: "g24",
    player: "g24",
    memory: { enraged: true },
    lineDistances: {},
  }));
  const outOfRange = hunter.attack(context("a", {
    nodes: [...nodes, { id: "outside", row: 1, column: 4 }],
    player: "outside",
    memory: { enraged: true },
    lineDistances: { a: 1, outside: 0 },
  }));
  assert.equal(inRange[0]?.trigger, "b6-wide-range");
  assert.equal(inRange[0]?.rangeNodeIds.length, 21);
  assert.ok(inRange[0]?.rangeNodeIds.includes("g24"));
  for (const corner of ["g8", "g12", "g36", "g40"]) assert.equal(inRange[0]?.rangeNodeIds.includes(corner), false);
  assert.equal(centerAttack[0]?.trigger, "b6-wide-range", "the center cell is part of the attack range");
  assert.deepEqual(outOfRange, []);
  const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
  assert.match(app, /const isB6WideRange = state\.activeHunterId === "b6"[\s\S]*?gridRangeNodes\(map\.nodes, state\.hunter, 20\)/);
  assert.match(app, /\$\{isB6WideRange \? "b6-wide-range" : ""\}/);
});

test("B-3 refreshes its kingdom every third turn and moves six steps when the player is covered", () => {
  const lineNodes = Array.from({ length: 8 }, (_, index) => ({ id: String.fromCharCode(97 + index), row: 1, column: index + 1, type: "empty" }));
  const lineEdges = lineNodes.slice(0, -1).map((node, index) => [node.id, lineNodes[index + 1].id]);
  const hunter = createHunter("b3", "a");
  const commands = hunter.move(context("a", {
    nodes: lineNodes,
    edges: lineEdges,
    player: "h",
    turn: 3,
    random: () => .999,
    memory: { kingdomNodes: ["a", "b", "c", "d", "e"] },
    lineDistances: Object.fromEntries(lineNodes.map((node, index) => [node.id, 7 - index])),
  }));
  assert.deepEqual(commands.filter((command) => command.type === "move").map((command) => command.to), ["b", "c", "d", "e", "f", "g"]);
  assert.equal(commands[0]?.effect, "kingdom");
  assert.equal(commands[0].castKingdom, true);
  assert.ok(!commands[0].nodeIds.includes("a"));
});

test("A-5 attacks on the same row and A-7 can cross walls", () => {
  const a5 = createHunter("a5", "a");
  assert.equal(a5.attack(context("a", { player: "c" }))[0]?.lethal, true);
  assert.deepEqual(a5.move(context("a", { player: "c", playerMoved: true })), []);
  assert.ok(a5.move(context("a", { player: "f", playerMoved: true, path: ["a", "b", "e", "f"] })).some((command) => command.type === "move"));
  const a7 = createHunter("a7", "a"); assert.ok(a7.move(context("a")).filter((command) => command.type === "move").every((command) => command.ignorePath === true));

  const lineNodes = [
    { id: "center", row: 3, column: 3, type: "empty" },
    { id: "r1", row: 3, column: 4, type: "empty" },
    { id: "r2", row: 3, column: 5, type: "empty" },
    { id: "r3", row: 3, column: 6, type: "empty" },
    { id: "l1", row: 3, column: 2, type: "empty" },
    { id: "l2", row: 3, column: 1, type: "empty" },
    { id: "u1", row: 2, column: 3, type: "empty" },
    { id: "u2", row: 1, column: 3, type: "empty" },
    { id: "d1", row: 4, column: 3, type: "empty" },
    { id: "d2", row: 5, column: 3, type: "empty" },
    { id: "player", row: 1, column: 4, type: "empty" },
  ];
  const targeted = createHunter("a7", "center").move({
    nodes: lineNodes,
    edges: [],
    hunter: "center",
    player: "player",
    lineDistances: {
      // Deliberately make the graph distances favour the right side. A-7 is
      // wall-crossing, so endpoint selection must use coordinates instead.
      center: 8, r1: 1, r2: 1, r3: 1, l1: 6, l2: 7, u1: 9, u2: 9, d1: 6, d2: 7, player: 0,
    },
  });
  assert.deepEqual(targeted.filter((command) => command.type === "move").map((command) => command.to), ["u2"]);
  assert.equal(targeted.find((command) => command.type === "move")?.artifactId, "m06");

  const gapJump = createHunter("a7", "gap-start").move({
    nodes: [
      { id: "gap-start", row: 4, column: 4, type: "empty" },
      { id: "gap-end", row: 4, column: 7, type: "empty" },
    ],
    edges: [],
    hunter: "gap-start",
    player: "gap-end",
    lineDistances: { "gap-start": 3, "gap-end": 0 },
  });
  assert.equal(gapJump.find((command) => command.type === "move")?.from, "gap-start");
  assert.equal(gapJump.find((command) => command.type === "move")?.to, "gap-end");
  assert.equal(gapJump.find((command) => command.type === "move")?.range, 3);
});

test("A-1 chooses the closest reachable node on a straight road instead of always taking the end", () => {
  const lineNodes = ["a", "b", "c", "d"].map((id, index) => ({ id, row: 1, column: index + 1, type: "empty" }));
  const hunter = createHunter("a1", "a");
  const commands = hunter.move({
    nodes: lineNodes,
    edges: [["a", "b"], ["b", "c"], ["c", "d"]],
    hunter: "a",
    player: "c",
    lineDistances: { a: 2, b: 1, c: 0, d: 1 },
  });
  assert.deepEqual(commands.map((command) => command.to), ["b", "c"]);
  assert.ok(commands.every((command) => command.ignorePath === false));
});

test("A-1 uses Move_B only when its route exceeds two cells", () => {
  const hunter = createHunter("a1", "a");
  for (const plannedMoveCount of [0, 1, 2]) assert.equal(hunter.animationFor("move", hunter.visualStateForTurn({ plannedMoveCount })), "move_a");
  assert.equal(hunter.animationFor("move", hunter.visualStateForTurn({ plannedMoveCount: 3 })), "move_b");
  assert.equal(hunter.animationFor("move", hunter.visualStateForTurn({ plannedMoveCount: 4 })), "move_b");
  assert.equal(hunter.animationFor("idle", hunter.visualStateForTurn({ plannedMoveCount: 3 })), "idle");
});

test("A-2 initializes a separated second king and moves only the opposite king", () => {
  const gridNodes = Array.from({ length: 9 }, (_, index) => ({
    id: String.fromCharCode(97 + index),
    row: Math.floor(index / 3) + 1,
    column: (index % 3) + 1,
    type: "empty",
  }));
  const gridEdges = [];
  for (const first of gridNodes) for (const second of gridNodes) {
    if (first.id < second.id && Math.abs(first.row - second.row) + Math.abs(first.column - second.column) === 1) gridEdges.push([first.id, second.id]);
  }
  const hunter = createHunter("a2", "a");
  const memory = {};
  const spawn = hunter.spawnUnits({ nodes: gridNodes, edges: gridEdges, hunter: "a", player: "b", memory, random: () => 0, lineDistances: Object.fromEntries(gridNodes.map((node) => [node.id, node.id === "b" ? 0 : 1])) });
  assert.equal(spawn.length, 1);
  assert.equal(spawn[0].unitId, "a2-second");
  assert.notEqual(spawn[0].position, "a");
  assert.notEqual(spawn[0].position, "e");
  assert.equal(gridEdges.some(([from, to]) => (from === "a" && to === spawn[0].position) || (from === spawn[0].position && to === "a")), false);
  assert.equal(memory.activeUnit, "primary");
  assert.equal(memory.a2OpeningPending, false);

  const commands = hunter.move({
    nodes: gridNodes,
    edges: gridEdges,
    hunter: "a",
    player: "b",
    memory: { spawned: true, a2Initialized: true, a2Started: true, activeUnit: "primary" },
    units: [
      { unitId: "primary", hunterId: "a2", position: "a", alive: true },
      { unitId: "a2-second", hunterId: "a2", position: spawn[0].position, alive: true },
    ],
    lineDistances: Object.fromEntries(gridNodes.map((node) => [node.id, node.id === "b" ? 0 : 1])),
  });
  assert.equal(commands.filter((command) => command.type === "move").length, 1);
  assert.equal(commands.find((command) => command.type === "move")?.unitId, "a2-second");
});

test("A-2 warns before firing and alternates which king releases the warned cannon", () => {
  const hunter = createHunter("a2", "a");
  const units = [
    { unitId: "primary", position: "a", alive: true },
    { unitId: "a2-second", position: "c", alive: true },
  ];
  const memory = { activeUnit: "primary" };
  const base = context("a", { player: "c", units, memory });
  const first = hunter.planTurn({ ...base, turn: 1 });
  assert.deepEqual(first.map(({ type, unitId, phase }) => [type, unitId, phase]), [
    ["move", "primary", undefined],
    ["warning", "primary", undefined],
    ["animation", "primary", "begin"],
    ["animation", "primary", "loop"],
  ]);
  const firstWarning = first.find(({ type }) => type === "warning");
  assert.equal(firstWarning.rangeCenter, "c");
  assert.ok(firstWarning.rangeNodeIds.includes("c"));
  assert.deepEqual(hunter.attack(base), [], "a computed warning is not live until it is displayed");
  Object.assign(memory, { a2RangeVisible: true, a2RangeNodeIds: firstWarning.rangeNodeIds });

  const held = hunter.planTurn({ ...base, player: "f", turn: 1, stunnedUnits: new Set(["primary"]) });
  assert.equal(held.find(({ type }) => type === "move")?.unitId, "a2-second");
  assert.equal(held.some(({ type }) => type === "attack"), false);
  assert.equal(memory.activeUnit, "primary");
  assert.deepEqual(memory.a2RangeNodeIds, firstWarning.rangeNodeIds);

  const second = hunter.planTurn({ ...base, player: "f", turn: 2 });
  assert.equal(second[0].animation, "skill_end");
  assert.deepEqual(second.find(({ type }) => type === "attack"),
    { type: "attack", unitId: "primary", target: "f", trigger: "twin-king-cannon-hit" });
  const move = second.find(({ type }) => type === "move");
  const secondWarning = second.find(({ type }) => type === "warning");
  assert.equal(move.unitId, "a2-second");
  assert.ok(second.indexOf(move) < second.indexOf(secondWarning));
  assert.equal(secondWarning.rangeCenter, "a");
  assert.equal(second.at(-1).animation, "skill_2_loop");
  assert.equal(secondWarning.unitId, "a2-second");
  Object.assign(memory, { a2RangeNodeIds: secondWarning.rangeNodeIds });

  const third = hunter.planTurn({ ...base, player: "a", turn: 3 });
  assert.equal(third[0].animation, "skill_2_end");
  assert.equal(third.find(({ type }) => type === "attack").unitId, "a2-second");
  assert.equal(third.find(({ type }) => type === "warning").unitId, "primary");
});

test("A-2 ignores the other king's unannounced range and keeps the announced cells fixed", () => {
  const red = { unitId: "primary", position: "red-center", alive: true };
  const yellow = { unitId: "a2-second", position: "yellow-center", alive: true };
  const hunter = createHunter("a2", red.position);
  const nodes = [
    { id: "red-center", row: 1, column: 1 },
    { id: "red-only", row: 2, column: 1 },
    { id: "yellow-center", row: 1, column: 7 },
    { id: "yellow-only", row: 2, column: 7 },
    { id: "yellow-new", row: 2, column: 10 },
  ];
  const units = [red, yellow];
  const memory = { activeUnit: "primary", a2Started: true, a2RangeVisible: true,
    a2RangeNodeIds: ["yellow-center", "yellow-only"] };
  const base = context(red.position, { nodes, edges: [], units, memory, turn: 2 });
  const commands = hunter.planTurn({ ...base, player: "red-only" });
  assert.equal(commands.some(({ type }) => type === "attack"), false);
  assert.ok(commands.find(({ type }) => type === "warning").rangeNodeIds.includes("red-only"));

  memory.activeUnit = "primary";
  yellow.position = "yellow-new";
  assert.deepEqual(hunter.attack({ ...base, player: "yellow-new" }), []);
  assert.equal(hunter.attack({ ...base, player: "yellow-only" })[0].unitId, "primary");
  memory.a2RangeVisible = false;
  assert.deepEqual(hunter.attack({ ...base, player: "yellow-only" }), []);
});

test("A-2 follows the lure while checking its cannon against the actual player", () => {
  const hunter = createHunter("a2", "a");
  const units = [
    { unitId: "primary", position: "a", alive: true },
    { unitId: "a2-second", position: "c", alive: true },
  ];
  const planAgainst = (rangeNode) => {
    const memory = { activeUnit: "primary", a2Started: true, a2RangeVisible: true, a2RangeNodeIds: [rangeNode] };
    const turn = context("a", { player: "f", units, memory, turn: 2 });
    return hunter.planTurn(turn, { ...turn, player: "b" });
  };
  const lureOnly = planAgainst("b");
  assert.equal(lureOnly.find(({ type }) => type === "move").to, "b");
  assert.equal(lureOnly.some(({ type }) => type === "attack"), false);
  assert.equal(planAgainst("f").find(({ type }) => type === "attack").target, "f");
});

test("20 surrounding nodes are 5x5 without four corners or center; center-inclusive range has 21 cells", () => {
  const nodes = Array.from({ length: 25 }, (_, index) => ({ id: `n${index}`, row: Math.floor(index / 5), column: index % 5 }));
  const result = fixedTwentyNodeRange({ nodes }, "n12").map((node) => node.id);
  assert.equal(result.length, 21);
  assert.equal(result.includes("n12"), true);
  for (const corner of ["n0", "n4", "n20", "n24"]) assert.equal(result.includes(corner), false);
  assert.equal(result.includes("n2"), true);
  assert.equal(result.includes("n10"), true);
  assert.deepEqual(
    fixedTwentyNodeRange({ nodes }, "n12", { includeCenter: false }).length,
    20,
  );
});

test("fixed twenty-node range clips to real cells at edges and never fills absent slots", () => {
  const edgeGrid = Array.from({ length: 25 }, (_, index) => ({ id: `e${index}`, row: Math.floor(index / 5), column: index % 5 }));
  const edgeRange = fixedTwentyNodeRange({ nodes: edgeGrid }, "e0");
  assert.ok(edgeRange.length < 21);
  assert.ok(edgeRange.every((node) => node.row <= 2 && node.column <= 2));
  const sparse = edgeGrid.filter((node) => node.id !== "e6" && node.id !== "e18");
  const sparseRange = fixedTwentyNodeRange({ nodes: sparse }, "e12");
  assert.equal(sparseRange.length, 19);
  assert.equal(sparseRange.some((node) => node.id === "e6" || node.id === "e18"), false);
});

test("B-6 switches to the transformed animation set and exposes Start", () => {
  const hunter = createHunter("b6", "a");
  assert.equal(hunter.animationFor("idle"), "idle");
  assert.equal(hunter.animationFor("attack"), "attack");
  assert.equal(hunter.animationFor("move"), "move");
  assert.equal(hunter.animationFor("idle", { transformed: true }), "idle_02");
  assert.equal(hunter.animationFor("attack", { transformed: true }), "attack_02");
  assert.equal(hunter.animationFor("move", { transformed: true }), "move_02");
  const assets = JSON.parse(readFileSync(resolve("config/assets.json"), "utf8"));
  assert.equal(sourceAssetPath(assets.enemies.b6.animations.start.path), "enemies/b6/start.webm");
  assert.equal(assets.enemies.b6.animations.start.sourceName, "Start");
});

test("A-4 drops one stationary stone per player action and triggers when four sides are filled", () => {
  const gridNodes = Array.from({ length: 9 }, (_, index) => ({
    id: String.fromCharCode(97 + index),
    row: Math.floor(index / 3) + 1,
    column: (index % 3) + 1,
    type: "empty",
  }));
  const gridEdges = [];
  for (const first of gridNodes) for (const second of gridNodes) {
    if (first.id < second.id && Math.abs(first.row - second.row) + Math.abs(first.column - second.column) === 1) gridEdges.push([first.id, second.id]);
  }
  const hunter = createHunter("a4", null);
  assert.deepEqual(hunter.move({ nodes: gridNodes, edges: gridEdges, hunter: null, player: "e", playerMoved: false, turn: 1, random: () => 0 }), []);
  const isolated = hunter.move({
    nodes: [{ id: "island", row: 1, column: 1, type: "empty" }],
    edges: [], hunter: null, player: "island", playerMoved: true, playerPath: ["outside", "island"],
  });
  assert.ok(isolated.some((command) => command.effect === "a4-placement-unavailable"));

  const singleStep = hunter.move({
    nodes: gridNodes,
    edges: gridEdges,
    hunter: null,
    player: "e",
    playerMoved: true,
    playerPath: ["a", "e"],
    turn: 1,
    random: () => 0,
  });
  assert.equal(singleStep.filter((command) => command.type === "spawn").length, 1);
  assert.equal(singleStep[0]?.hunterId, "a4-pawn");
  assert.equal(singleStep[0]?.stationary, true);
  assert.equal(singleStep.some((command) => command.type === "move"), false);

  const adjacentStep = hunter.move({
    nodes: gridNodes,
    edges: gridEdges,
    hunter: null,
    player: "b",
    playerMoved: true,
    playerPath: ["a", "b"],
    turn: 2,
    random: () => 0,
  });
  assert.deepEqual(adjacentStep.filter((command) => command.type === "spawn").map((command) => command.position), ["a"]);

  const multiStep = hunter.move({
    nodes: gridNodes,
    edges: gridEdges,
    hunter: null,
    player: "c",
    playerMoved: true,
    playerPath: ["a", "b", "c"],
    turn: 3,
    random: () => 0,
  });
  assert.equal(multiStep.filter((command) => command.type === "spawn").length, 1);
  assert.deepEqual(multiStep.filter((command) => command.type === "spawn").map((command) => command.position), ["f"]);

  const surrounded = hunter.move({
    nodes: gridNodes,
    edges: gridEdges,
    hunter: null,
    player: "e",
    playerMoved: true,
    playerPath: ["a", "e"],
    turn: 3,
    units: [
      { unitId: "a4-pawn-up", hunterId: "a4-pawn", position: "b", alive: true },
      { unitId: "a4-pawn-left", hunterId: "a4-pawn", position: "d", alive: true },
      { unitId: "a4-pawn-right", hunterId: "a4-pawn", position: "f", alive: true },
      { unitId: "a4-pawn-down", hunterId: "a4-pawn", position: "h", alive: true },
    ],
  });
  assert.ok(surrounded.some((command) => command.type === "attack" && command.trigger === "a4-surrounded"));
  assert.equal(surrounded.some((command) => command.type === "despawn"), false);
});

test("A-4 drops two stones when the player used an artifact to move", () => {
  const hunter = createHunter("a4", null);
  const commands = hunter.move(context("a", { player: "e", playerMoved: true, playerItemUse: "m01", playerPath: ["a", "e"] }));
  assert.equal(commands.filter((command) => command.type === "spawn").length, 2);
});

test("A-4 has no setup-time stone", () => {
  const initial = createHunter("a4", null).spawnUnits({
    nodes,
    edges,
    hunter: null,
    player: "e",
    units: [],
    turn: 1,
    random: () => 0,
  });
  assert.deepEqual(initial, []);
});

test("A-4 captures a connected stone group immediately when it has no liberties", () => {
  const gridNodes = Array.from({ length: 9 }, (_, index) => ({
    id: String.fromCharCode(97 + index),
    row: Math.floor(index / 3) + 1,
    column: (index % 3) + 1,
    type: "empty",
  }));
  const gridEdges = [];
  for (const first of gridNodes) for (const second of gridNodes) {
    if (first.id < second.id && Math.abs(first.row - second.row) + Math.abs(first.column - second.column) === 1) gridEdges.push([first.id, second.id]);
  }
  const stones = gridNodes.filter((node) => node.id !== "e").map((node) => ({
    unitId: `stone-${node.id}`, hunterId: "a4-pawn", position: node.id, alive: true,
  }));
  const commands = createHunter("a4", null).move({
    nodes: gridNodes,
    edges: gridEdges,
    player: "e",
    playerMoved: true,
    playerPath: ["d", "e"],
    units: stones,
    turn: 4,
    random: () => 0,
  });
  assert.deepEqual(commands.filter((command) => command.type === "spawn"), [], "all four adjacent slots are occupied");
  assert.deepEqual(commands.filter((command) => command.type === "despawn").map((command) => command.unitId).sort(), stones.map((stone) => stone.unitId).sort());
  assert.equal(commands.some((command) => command.type === "attack" && command.trigger === "a4-surrounded"), false, "captured stones no longer form a surround");
});

test("A-4 triggers when the only road out is occupied and the other adjacent cells have no roads", () => {
  const nodes = [
    { id: "player", row: 2, column: 2 }, { id: "road", row: 2, column: 3 },
    { id: "wall", row: 1, column: 2 }, { id: "exit", row: 2, column: 4 },
  ];
  const context = { nodes, edges: [["player", "road"], ["road", "exit"]], player: "player",
    playerMoved: true, playerPath: ["road", "player"], random: () => 0 };
  const hunter = createHunter("a4");
  assert.ok(hunter.move(context).some((command) => command.trigger === "a4-surrounded"));
  assert.equal(hunter.move({ ...context, random: () => .99 }).some((command) => command.trigger === "a4-surrounded"), false);
});

test("A-4 stepping onto a stone does not itself count as the four-side pursuit trigger", () => {
  const gridNodes = Array.from({ length: 9 }, (_, index) => ({
    id: String.fromCharCode(97 + index),
    row: Math.floor(index / 3) + 1,
    column: (index % 3) + 1,
    type: "empty",
  }));
  const gridEdges = [];
  for (const first of gridNodes) for (const second of gridNodes) {
    if (first.id < second.id && Math.abs(first.row - second.row) + Math.abs(first.column - second.column) === 1) gridEdges.push([first.id, second.id]);
  }
  const commands = createHunter("a4", null).move({
    nodes: gridNodes,
    edges: gridEdges,
    player: "e",
    playerMoved: true,
    playerPath: ["a", "e"],
    units: [{ unitId: "stone-e", hunterId: "a4-pawn", position: "e", alive: true }],
    turn: 2,
    random: () => 0,
  });
  assert.equal(commands.some((command) => command.type === "attack"), false);
});

test("A-6 has a fixed right-side spawn and A-10 opens with a warning after four turns", () => {
  const a6 = createHunter("a6", "a"); assert.equal(a6.movesThisTurn(), 0); assert.ok(a6.spawnPosition({ nodes, player: "a" }));
  const a6Memory = {};
  a6.steps = 4;
  assert.equal(a6.move(context("a", { turn: 4, memory: a6Memory })).some((command) => command.effect === "floor-lock"), false);
  a6.steps = 5;
  assert.equal(a6.move(context("a", { turn: 5, memory: a6Memory })).some((command) => command.effect === "floor-lock"), true);
  const a10 = createHunter("a10", "a"); a10.steps = 4; const commands = a10.move(context("a", { turn: 4 }));
  assert.equal(a10.movesThisTurn(), 0);
  assert.equal(commands.some((command) => command.type === "move"), false, "Bolivar never walks before takeoff");
  assert.equal(commands.some((command) => command.effect === "bolivar-warning"), true);
  assert.equal(commands.some((command) => command.effect === "bolivar-seal"), false);
});

test("A-6 registers the exported B and revive animation clips", () => {
  const assets = JSON.parse(readFileSync(resolve("config/assets.json"), "utf8"));
  const animations = assets.enemies.a6.animations;
  for (const [key, sourceName] of [["b_idle", "b_idle"], ["revive_begin", "Revive_Begin"], ["revive_end", "Revive_End"], ["b_skill_2", "B_Skill_2"]]) {
    assert.equal(animations[key]?.sourceName, sourceName);
    assert.equal(sourceAssetPath(animations[key]?.path || ""), `enemies/a6/${key}.webm`);
  }
  assert.equal(animations.b_idle.loop, true);
});

test("A-4 uses the supplied Wang idle and spawn skill clips in the fixed map display", () => {
  const assets = JSON.parse(readFileSync(resolve("config/assets.json"), "utf8"));
  const animations = assets.enemies.a4.animations;
  assert.equal(animations.idle.path, "enemies/a4/b_idle_outlined_343.webm");
  assert.equal(animations.b_idle.path, animations.idle.path);
  assert.equal(animations.a_skill_1.path, "enemies/a4/b_attack_outlined_343.webm");
  for (const clip of [animations.idle.path, animations.a_skill_1.path]) {
    assert.ok(readFileSync(resolve("assets", clip.replace(/^enemies\//, "enemies/"))).length > 0);
  }
  const page = readFileSync(resolve("index.html"), "utf8");
  assert.match(page, /id="wangHunterDisplay"[\s\S]*?id="wangHunterVideo"/);
});

test("A-10's warning and seal expand by Manhattan distance without including diagonal cells", () => {
  const hunter = createHunter("a10", "a");
  hunter.steps = 3;
  const memory = {};
  const early = hunter.move(context("a", { turn: 3, player: "f", memory }));
  assert.equal(early.some((command) => command.effect === "bolivar-takeoff"), false);
  hunter.steps = 4;
  const takeoff = hunter.move(context("a", { turn: 4, player: "f", memory }));
  assert.equal(takeoff.some((command) => command.effect === "bolivar-seal"), false);
  assert.deepEqual(takeoff.find((command) => command.effect === "bolivar-warning"), {
    type: "effect", effect: "bolivar-warning", nodeId: "f", radius: 0, nodeIds: ["f"], lethal: false
  });
  assert.equal(takeoff.find((command) => command.effect === "bolivar-takeoff")?.animation, "a_skill_1_begin");
  assert.equal(memory.bolivarTakeoffPending, true);
  memory.bolivarAirborne = true;
  hunter.steps = 5;
  const nextTurn = hunter.move(context("a", { turn: 5, player: "f", memory }));
  assert.equal(nextTurn[0].effect, "bolivar-seal");
  assert.deepEqual(nextTurn[0].nodeIds, ["f"]);
  assert.equal(nextTurn[1].effect, "bolivar-warning");
  assert.equal(nextTurn[1].radius, 1);
  assert.deepEqual(nextTurn[1].nodeIds, ["c", "e", "f"]);
  assert.deepEqual(hunter.attack(context("a", { player: "b", memory })), []);
  assert.equal(hunter.attack(context("a", { player: "f", memory }))[0]?.trigger, "bolivar-seal-ring");
  hunter.steps = 6;
  const thirdTurn = hunter.move(context("a", { turn: 6, player: "f", memory }));
  assert.equal(thirdTurn[0].radius, 1);
  assert.deepEqual(thirdTurn[0].nodeIds, ["f", "c", "e"]);
  assert.equal(thirdTurn[1].radius, 2);
  assert.deepEqual(thirdTurn[1].nodeIds, ["b", "c", "d", "e", "f"]);
  const manifest = JSON.parse(readFileSync(resolve("config/assets.json"), "utf8"));
  assert.equal(manifest.enemies.a10.animations.a_skill_1_begin.path, "enemies/a10/a_skill_1_begin_outlined_thin.webm");
  assert.equal(manifest.enemies.a10.animations.a_skill_1_begin.spriteScale, 1.65);
  assert.match(appSource, /\$\("#hunterRound"\)\.textContent = noHunter \? "—" : String\(state\.hunterSteps\)/);
  assert.match(appSource, /shape: "circle"/);
  assert.doesNotMatch(appSource, /bolivar-range-ring/);
  assert.match(readFileSync(resolve("hunters/AdvancedHunters.mjs"), "utf8"), /Math\.abs\(rowDistance\) \+ Math\.abs\(columnDistance\)/);
});

test("A-10 attacks only nodes in the sealed Manhattan range, never the still-warning outer ring", () => {
  const hunter = createHunter("a10", null);
  const memory = { bolivarAirborne: true, ultimateNode: "f", ultimateSealedRadius: 0, ultimateSealedNodeIds: ["f"], ultimateWarningRadius: 1, ultimateWarningNodeIds: ["c", "e", "f"] };
  assert.equal(hunter.attack(context("a", { player: "f", memory }))[0]?.trigger, "bolivar-seal-ring");
  assert.deepEqual(hunter.attack(context("a", { player: "b", memory })), []);
});

test("A-10 seal and warning lists contain only present nodes inside each separate range", () => {
  const hunter = createHunter("a10", null);
  const sparseNodes = [nodes[2], nodes[5]];
  const memory = { bolivarAirborne: true, ultimateNode: "f", ultimateWarningRadius: 0 };
  const commands = hunter.move(context("a", { nodes: sparseNodes, memory }));
  assert.deepEqual(commands.find((command) => command.effect === "bolivar-seal")?.nodeIds, ["f"]);
  assert.deepEqual(commands.find((command) => command.effect === "bolivar-warning")?.nodeIds, ["c", "f"]);
  assert.match(appSource, /\.filter\(\(nodeId\) => nodeLookup\.has\(nodeId\)\)/);
  assert.match(appSource, /fitBolivarRangeEllipse\(points/);
});

test("Bolivar ellipse covers padded nodes on irregular and non-square maps", () => {
  for (const points of [[{ x: 10, y: 20 }], [{ x: 0, y: 0 }, { x: 200, y: 40 }, { x: 160, y: 110 }]]) {
    const ellipse = fitEllipseToPoints(points, 20, 12);
    for (const point of points) for (const dx of [-20, 20]) for (const dy of [-12, 12]) {
      assert.ok(Math.hypot((point.x + dx - ellipse.cx) / ellipse.rx, (point.y + dy - ellipse.cy) / ellipse.ry) <= 1 + 1e-10);
    }
  }
  assert.equal(fitEllipseToPoints([]), null);
});

test("Bolivar ellipse stays centered on the initial lock on asymmetric maps", () => {
  const center = { x: 120, y: 80 };
  const points = [center, { x: 220, y: 80 }, { x: 220, y: 125 }, { x: 120, y: 35 }];
  const ellipse = fitEllipseToPoints(points, 20, 12, center);
  assert.equal(ellipse.cx, center.x);
  assert.equal(ellipse.cy, center.y);
  for (const point of points) for (const dx of [-20, 20]) for (const dy of [-12, 12]) {
    assert.ok(Math.hypot((point.x + dx - ellipse.cx) / ellipse.rx, (point.y + dy - ellipse.cy) / ellipse.ry) <= 1 + 1e-10);
  }
});

test("Bolivar's first expanded ellipse excludes unsealed diagonal nodes", () => {
  const center = { x: 200, y: 150 };
  const step = 58;
  const sealedCross = [
    center,
    { x: center.x - step, y: center.y },
    { x: center.x + step, y: center.y },
    { x: center.x, y: center.y - step },
    { x: center.x, y: center.y + step },
  ];
  const ellipse = fitBolivarRangeEllipse(sealedCross, step, step, 1, center);
  assert.equal(ellipse.cx, center.x);
  assert.equal(ellipse.cy, center.y);
  for (const point of sealedCross) {
    assert.ok(Math.hypot((point.x - ellipse.cx) / ellipse.rx, (point.y - ellipse.cy) / ellipse.ry) <= 1);
  }
  for (const point of [
    { x: center.x - step, y: center.y - step },
    { x: center.x + step, y: center.y + step },
    { x: center.x - step, y: center.y + step },
    { x: center.x + step, y: center.y - step },
  ]) {
    assert.ok(Math.hypot((point.x - ellipse.cx) / ellipse.rx, (point.y - ellipse.cy) / ellipse.ry) > 1);
  }
});

test("Bolivar waves keep the grid aspect ratio when the sealed nodes extend to one side", () => {
  const center = { x: 200, y: 150 };
  const stepX = 72;
  const stepY = 60;
  const outer = { x: center.x + 2 * stepX, y: center.y };
  for (const points of [[center], [center, outer]]) {
    const { rx, ry, cx, cy } = fitBolivarRangeEllipse(points, stepX, stepY, points.length - 1, center);
    assert.ok(Math.abs(rx / ry - stepX / stepY) < 1e-10);
    assert.equal(cx, center.x);
    assert.equal(cy, center.y);
    assert.ok(points.every(({ x, y }) => Math.hypot((x - cx) / rx, (y - cy) / ry) <= 1));
  }
});

test("sealed nodes display the seal label centered over the node icon", () => {
  assert.match(appSource, /class="sealed-node-label" x="\$\{point\.x\}" y="\$\{point\.y\}" dominant-baseline="middle">封印/);
});
