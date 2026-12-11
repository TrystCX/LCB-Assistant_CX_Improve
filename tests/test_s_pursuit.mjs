import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { createHunter } from "../hunters/index.mjs";
import {
  S_PURSUIT_CATCH_DISTANCE,
  S_PURSUIT_COUNTDOWN_MS,
  S_PURSUIT_SLOW_MULTIPLIER,
  S_PURSUIT_SPEED,
  beginContactGrab,
  countdownSeconds,
  completePursuitAnimation,
  farthestMapNode,
  movePointToward,
  pointDistance,
  pursuitAnimation,
  pursuitFingertip,
  resetContactCountdown,
  restorePursuitClock,
} from "../hunters/s-pursuit.mjs";

const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
const markup = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const styles = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
const assets = JSON.parse(readFileSync(new URL("../config/assets.json", import.meta.url), "utf8"));

test("S pursuit advances along a direct line at a bounded real-time speed", () => {
  const start = { x: 0, y: 0 };
  const target = { x: 300, y: 400 };
  const next = movePointToward(start, target, S_PURSUIT_SPEED / 2);
  assert.equal(pointDistance(start, next), S_PURSUIT_SPEED / 2);
  assert.ok(Math.abs(next.x / next.y - 3 / 4) < 1e-9);
  assert.deepEqual(movePointToward(start, target, 1000), target);
  assert.equal(S_PURSUIT_CATCH_DISTANCE, 6);
  assert.equal(S_PURSUIT_SPEED, 20);
  assert.equal(S_PURSUIT_SPEED * S_PURSUIT_SLOW_MULTIPLIER, .4);
});

test("S pursuit selects the farthest valid spawn candidate", () => {
  const entries = [
    { node: { id: "near" }, point: { x: 8, y: 10 } },
    { node: { id: "far" }, point: { x: 90, y: 70 } },
    { node: { id: "invalid" }, point: { x: Number.NaN, y: 1 } },
  ];
  assert.equal(farthestMapNode(entries, { x: 10, y: 10 })?.node.id, "far");
  assert.equal(farthestMapNode([], { x: 0, y: 0 }), null);
  assert.equal(farthestMapNode(entries, null), null);
});

test("S pursuit countdown uses five real seconds", () => {
  assert.equal(S_PURSUIT_COUNTDOWN_MS, 5000);
  assert.equal(countdownSeconds(7000, 2000), 5);
  assert.equal(countdownSeconds(7000, 3001), 4);
  assert.equal(countdownSeconds(7000, 7000), 0);
});

test("player movement cancels the contact countdown and returns to continuous pursuit", () => {
  const pursuit = { status: "countdown", position: { x: 42, y: 81 }, countdownEndsAt: 4000, shownSeconds: 2, lastFrameAt: 10 };
  assert.equal(resetContactCountdown(pursuit), true);
  assert.equal(pursuit.status, "releasing");
  assert.deepEqual(pursuit.position, { x: 42, y: 81 });
  assert.equal(pursuit.countdownEndsAt, 0);
  assert.equal(pursuit.shownSeconds, 0);
  assert.equal(pursuit.lastFrameAt, 0);
  assert.equal(resetContactCountdown(pursuit), false);
  pursuit.position = movePointToward(pursuit.position, { x: 100, y: 120 }, 10);
  assert.ok(pursuit.position.x > 42 && pursuit.position.y > 81, "the same hand state continues toward the new player center");
});

test("saved pauses restore as slow pursuit and countdown snapshots restore their remaining time", () => {
  const pursuit = { status: "paused", resumeStatus: "grabbing", countdownEndsAt: 0 };
  restorePursuitClock(pursuit, 500);
  assert.deepEqual(pursuit, { status: "grabbing", slowed: true, countdownEndsAt: 0 });
  const countdown = { status: "countdown", slowed: true, countdownEndsAt: 2500 };
  restorePursuitClock(countdown, 1000);
  assert.deepEqual(countdown, { status: "countdown", slowed: true, countdownEndsAt: 3500 });
});

test("the tether uses the indexed finger track through poses with competing fingertips", () => {
  const size = 8;
  const pixels = new Uint8Array(size * size * 4);
  for (const [x, y] of [[2, 2], [3, 6], [5, 3]]) pixels[(y * size + x) * 4 + 3] = 255;
  pixels[(size + 1) * 4 + 3] = 60;
  assert.deepEqual(pursuitFingertip("idle", 0, pixels, size), { x: 2.5 / 8, y: 2.5 / 8 });
  assert.deepEqual(pursuitFingertip("idle", 17, pixels, size), { x: 201 / 384, y: 331 / 384 });
  assert.deepEqual(pursuitFingertip("idle"), { x: 195 / 384, y: 237 / 384 });
  assert.deepEqual(pursuitFingertip("grab_begin", .35, pixels, size), { x: 150 / 384, y: 200 / 384 });
  assert.deepEqual(pursuitFingertip("grab_begin", Infinity), { x: 177 / 384, y: 165 / 384 });
});

test("S hunter no longer plans turn-based path moves or immediate attacks", () => {
  const hunter = createHunter("s", "a");
  assert.equal(hunter.movesThisTurn(), 0);
  assert.deepEqual(hunter.move({ path: ["a", "b"], player: "b" }), []);
  assert.deepEqual(hunter.attack({ hunter: "b", player: "b" }), []);
  assert.match(app, /if \(state\.activeHunterId === "s"\) \{[\s\S]*?startSPursuit\(\);[\s\S]*?return;\n  \}/);
});

test("S pursuit has a right-rail slow control, Space shortcut, countdown badge, and cleanup", () => {
  assert.match(markup, /id="mapRightRail"[\s\S]*?class="secondary-button" id="sPursuitSlowButton"/);
  assert.match(markup, /id="sPursuitPauseButton"/);
  assert.match(app, /event\.code !== "Space"/);
  assert.match(app, /toggleSPursuitSlow\(\)/);
  assert.match(app, /function toggleSPursuitPause\(\)/);
  assert.match(app, /pursuit\.paused = !pursuit\.paused/);
  assert.match(app, /if \(state\.sPursuit\?\.status === "chasing" && state\.sPursuit\.paused\) return/);
  assert.match(markup, /id="mapViewport"[\s\S]*?<output id="sPursuitCountdown" class="s-pursuit-countdown"[^>]* hidden>/);
  assert.match(app, /Math\.ceil\(bounds\.width \/ 34\)/);
  assert.match(app, /Math\.ceil\(bounds\.height \/ 58\)/);
  assert.match(app, /Math\.min\(bounds\.height \/ rows \* \.94, bounds\.width \/ columns \* 1\.7\)/);
  assert.match(app, /badge\.replaceChildren\(\)/);
  assert.match(styles, /\.s-pursuit-countdown\s*\{[^}]*z-index: 1000;[^}]*inset: 0;/);
  assert.doesNotMatch(app, /s-hunter-countdown/);
  assert.match(app, /玩家离开接触点，倒计时已清零/);
  assert.match(app, /foot\.matrixTransform\(matrix\)/);
  assert.match(app, /class="s-pursuit-layer"[\s\S]*?aria-label="侵入式调用追逐图层"/);
  assert.match(app, /state\.hunterPreparation && !state\.hunter \? \(state\.hunterMemory\.sPlacementPoint \|\| preparationOrigin/);
  assert.match(app, /resetContactCountdown\(state\.sPursuit\)/);
  assert.equal((app.match(/resetContactCountdown\(state\.sPursuit\)/g) || []).length, 1);
  assert.match(app, /pursuit\?\.status === "countdown"/);
  assert.doesNotMatch(app, /player-move-pause|pauseForPlayerMove|resumeAfterPlayerMovePause/);
  assert.match(app, /state\.sPursuitFrame !== null\) window\.cancelAnimationFrame/);
  assert.match(styles, /\.s-pursuit-controls/);
  assert.match(styles, /\.s-pursuit-countdown \{[\s\S]*?inset: 0;/);
});

test("S hand has its own persistent position and renders without a normal hunter node", () => {
  const pursuitStart = app.slice(app.indexOf("function startSPursuit()"), app.indexOf("function beginSPursuitGrab()"));
  const pursuitStep = app.slice(app.indexOf("function stepSPursuitFrame(now)"), app.indexOf("function toggleSPursuitSlow()"));
  assert.match(pursuitStart, /state\.activeHunterId !== "s" \|\| !state\.player/);
  assert.doesNotMatch(pursuitStart, /if \(!state\.hunter\)/);
  assert.match(pursuitStart, /position: \{ x: spawnPoint\.x, y: spawnPoint\.y \}/);
  assert.match(pursuitStep, /pursuit\.position/);
  assert.doesNotMatch(pursuitStep, /state\.hunterRenderPoint/);
  assert.match(app, /\.s-pursuit-layer \[data-hunter-unit="primary"\]/);
  assert.match(app, /isSPursuit && state\.sPursuit \? hunterMarkup/);
  assert.match(app, /hunter:\$\{state\.activeHunterId\}/);
  assert.match(app, /const hunterRoute = \["s", "corpse"\]\.includes\(state\.activeHunterId\) \? \[\]/);
  assert.match(app, /function setupSPursuitTestScenario\(\)/);
  assert.match(app, /test-s-pursuit/);
  assert.match(app, /class="s-pursuit-video"/);
  assert.doesNotMatch(app, /s-pursuit-still|hunterAnimationUrl\("grab_loop"\)/);
  assert.match(styles, /\.hunter-token\.is-moving circle:not\(\.actor-context-hit\)/);
});

test("S pursuit keeps the grab clip through countdown and capture, then plays release and anger if interrupted", () => {
  const pursuit = { status: "chasing", countdownEndsAt: 0, shownSeconds: 0, lastFrameAt: 0 };
  assert.equal(pursuitAnimation(pursuit), "idle");
  assert.equal(beginContactGrab(pursuit), true);
  assert.equal(pursuitAnimation(pursuit), "grab_begin");
  assert.equal(completePursuitAnimation(pursuit, "grab_begin", 100), true);
  assert.equal(pursuit.status, "countdown");
  assert.equal(pursuit.countdownEndsAt, 5100);
  assert.equal(pursuitAnimation(pursuit), "grab_begin");
  assert.equal(pursuitAnimation({ status: "caught" }), "grab_begin");
  assert.equal(resetContactCountdown(pursuit), true);
  assert.equal(pursuitAnimation(pursuit), "grab_end");
  assert.equal(completePursuitAnimation(pursuit, "grab_end", 200), true);
  assert.equal(pursuitAnimation(pursuit), "angry");
  assert.equal(completePursuitAnimation(pursuit, "angry", 300), true);
  assert.equal(pursuit.status, "chasing");
  assert.equal(pursuitAnimation(pursuit), "idle");
  assert.equal(completePursuitAnimation(pursuit, "grab_begin", 400), false);
});

test("S pursuit hold shows one frozen frame and restores the live surface on resume", () => {
  assert.match(app, /function holdSPursuitFrame\(video\)[\s\S]*?media\.querySelector\("\.s-pursuit-held-frame"\)\?\.remove\(\);[\s\S]*?video\.hidden = true;[\s\S]*?surface\.style\.display = "none";/);
  assert.match(app, /media\.querySelector\("\.s-pursuit-held-frame"\)\?\.remove\(\);[\s\S]*?video\.hidden = false;[\s\S]*?surface\.style\.removeProperty\("display"\);/);
});

test("S pursuit plays the countdown alarm and cuts it off on escape or capture", () => {
  assert.match(markup, /id="sPursuitCountdownMusic" type="checkbox" checked/);
  assert.match(app, /status === "countdown"\) playSPursuitCountdown\(pursuit\)/);
  assert.match(app, /function releaseSPursuitGrab\(\)[\s\S]*?stopSPursuitCountdown\(\);/);
  assert.match(app, /pursuit.status = "caught";\s+stopSPursuitCountdown\(\);/);
  const path = assets.sounds.intrusiveCall.countdown.path;
  assert.equal(path, "audio/intrusive-call/countdown-alarm.ogg");
  const audio = readFileSync(new URL("../assets/" + path, import.meta.url));
  assert.equal(audio.toString("ascii", 0, 4), "OggS");
});

test("S pursuit cannot advance until each required clip finishes and stale end events are ignored", () => {
  const pursuit = { status: "chasing" };
  beginContactGrab(pursuit);
  assert.equal(completePursuitAnimation(pursuit, "idle", 100), false);
  assert.equal(completePursuitAnimation(pursuit, "grab_begin", 100), true);
  assert.equal(completePursuitAnimation(pursuit, "grab_end", 200), false);
  resetContactCountdown(pursuit);
  assert.equal(completePursuitAnimation(pursuit, "grab_begin", 300), false);
  assert.equal(completePursuitAnimation(pursuit, "grab_end", 400), true);
  assert.equal(completePursuitAnimation(pursuit, "grab_begin", 500), false);
  assert.equal(completePursuitAnimation(pursuit, "angry", 600), true);
  assert.equal(pursuit.status, "chasing");
});

test("S hunter is renamed and uses the dedicated non-flipping media set", () => {
  assert.equal(createHunter("s", "a").name, "侵入式调用");
  assert.match(app, /s-pursuit-video/);
  assert.doesNotMatch(app, /s-hand-visual/);
  assert.match(styles, /\.s-pursuit-video\s*\{[^}]*transform: none !important/);
});

test("S target ignores stale operator video retained from the previous map", () => {
  const target = app.slice(app.indexOf("function currentSPursuitPlayerFoot("), app.indexOf("function updateSPursuitLabel()"));
  assert.match(target, /playerToken\?\.dataset\.playerMapKey === liveMapKey/);
  assert.match(target, /playerToken\?\.dataset\.playerNode === state\.player/);
  assert.match(target, /if \(!hit\) return point/);
  assert.match(target, /hit\.dataset\.operatorGroundY/);
  assert.match(app, /data-player-map-key="\$\{state\.floor\}:\$\{state\.constructionId\}"/);
});

test("S intrusion leaves map node art unchanged while touching nodes", () => {
  assert.doesNotMatch(app, /syncSPursuitNodePortraits|collectSPursuitNodeVisuals|s-node-portrait/);
  assert.doesNotMatch(app, /intrudedNodes/);
  assert.match(app, /hunterMusic\?\.select\(hunterMusicTrack\(id\), options\)/);
  assert.match(app, /function updateSPursuitLabel\(\)/);
  assert.match(styles, /\.s-pursuit-countdown \{[\s\S]*?font-size: var\(--countdown-font-size/);
});
