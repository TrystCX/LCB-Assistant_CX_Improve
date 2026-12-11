import assert from "node:assert/strict";
import test from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseAnnotation, evaluateBlindSet } from "../recognition/evaluation/blind-evaluator.mjs";
import { HUNTER_DEFINITIONS } from "../hunters/index.mjs";
import { classifyOperatorAnimation, planAnimationImports } from "../ui/animation-import.mjs";
import { removeFlatSpriteBackground } from "../ui/sprite-background.mjs";

const externalSamplePath = resolve("..", "\u793a\u4f8b", "3j_8.md");

test("manual hunter placement is opt-in, selects a clicked map node, and leaves gacha automatic", () => {
  const source = readFileSync(resolve("app.js"), "utf8");
  const markup = readFileSync(resolve("index.html"), "utf8");
  assert.match(markup, /id="manualHunterPlacement"/);
  assert.match(source, /if \(!position && state\.manualHunterPlacement && !forceAuto\)/);
  assert.match(source, /function placeHunterAtNode\(nodeId, \{ keepPreparation = false/);
  assert.match(source, /if \(state\.hunterPlacementMode\) return placeHunterAtNode\(nodeId\)/);
  assert.match(source, /const keepPreparation = Boolean\(state\.hunterPreparation\)/);
  assert.match(source, /setHunterType\(result\.definition\.id, \{ forceAutoSpawn: !keepPreparation \}\)/);
  assert.match(markup, /抽卡随机征召仍由规则自动选择落点/);
});

test("player and hunters expose a compact right-click hit target with visible hover feedback", () => {
  const source = readFileSync(resolve("app.js"), "utf8");
  const style = readFileSync(resolve("styles.css"), "utf8");
  assert.match(source, /const hunterHitY = animatedHunter \? MAP_HUNTER_HIT_Y : -17/);
  assert.match(source, /const hunterHitY = state\.hunterPreparation \? 0 : \(animatedUnit \? MAP_HUNTER_HIT_Y : offsetY\)/);
  assert.match(source, /class="actor-context-hit" data-actor-context="player"[\s\S]*?r="16" tabindex="0" role="button"/);
  assert.match(source, /const hitY = url \? point\.y - OPERATOR_HIT_Y : point\.y/);
  assert.match(source, /actorHit\.setAttribute\("cy", operatorForeign \? playerPoint\.y - OPERATOR_HIT_Y : playerPoint\.y\)/);
  assert.match(source, /if \(!url\) return `<text class="player-glyph" x="\$\{point\.x\}" y="\$\{point\.y\}">♟<\/text>\$\{hitTarget\}`/);
  assert.match(source, /svg\.addEventListener\("contextmenu"[\s\S]*?openActorContextMenu\(event, actor\.dataset\.actorContext/);
  assert.match(style, /\.hunter-token:has\(> \.actor-context-hit:hover\) \.hunter-video[^\n]*drop-shadow/);
  assert.match(style, /\.actor-context-hit \{[^}]*fill-opacity: 0[^}]*stroke-opacity: 0/);
  assert.doesNotMatch(source, /data-operator-interact|operator-interact-hit/);
});

test("CV node icon labels match the recognition template names", () => {
  const source = readFileSync(resolve("app.js"), "utf8");
  const config = JSON.parse(readFileSync(resolve("config/node-recognition.json"), "utf8"));
  const start = source.indexOf("const CV_ASSET_SEMANTICS = Object.freeze({");
  const end = source.indexOf("function mergeCvPlayerFocus", start);
  const block = source.slice(start, end);
  const semantics = Object.fromEntries([...block.matchAll(/\b([\w]+): "([^"]+)"/g)].map((match) => [match[1], match[2]]));
  for (const template of config.templates) {
    if (!template.assetKey) continue;
    assert.equal(semantics[template.assetKey], template.displayName.replace(/[“”]/gu, ""), `${template.assetKey} must resolve to ${template.displayName}`);
  }
});

test("all six boss icon variants use only the verified generic node name", () => {
  const source = readFileSync(resolve("app.js"), "utf8");
  const start = source.indexOf("const BOSS_NODE_OPTIONS = Object.freeze([");
  const end = source.indexOf("\n]);", start);
  assert.notEqual(start, -1);
  assert.notEqual(end, -1);
  const block = source.slice(start, end);
  const entries = [...block.matchAll(/assetKey: "([^"]+)", label: "([^"]+)"/g)];
  assert.equal(entries.length, 6);
  assert.deepEqual(entries.map(([, assetKey]) => assetKey), [
    "battleMidBossShdbjg", "battleMidBossShsgzd", "battleMidBossShwksc",
    "battleBossCadejo", "battleBossShchmr", "battleBossShorbb"
  ]);
  assert.ok(entries.every(([, , label]) => label === "险路恶敌"));
  assert.match(source, /图标素材 \$\{optionDefinition\.assetKey\}/);
});

test("map-first menus open tool dialogs and node context actions use every command type", () => {
  const source = readFileSync(resolve("app.js"), "utf8");
  const markup = readFileSync(resolve("index.html"), "utf8");
  const styles = readFileSync(resolve("styles.css"), "utf8");
  for (const label of ["会话", "追猎者", "地图与工具"]) assert.match(markup, new RegExp(`<summary>${label}<\\/summary>`));
  assert.match(markup, /id="openOperatorPickerButton" data-open-dialog="operatorPickerDialog">角色<\/button>/);
  assert.doesNotMatch(markup, /播放角色互动/);
  assert.match(markup, /data-open-dialog="hunterPickerDialog">选择追猎者/);
  assert.match(markup, /id="operatorSelectMenu"/);
  assert.match(markup, /id="hunterSelectMenu"/);
  assert.match(markup, /追猎控制：<span id="hunterControlMenuMode">自动<\/span>/);
  assert.match(markup, /id="mapLeftRail"[\s\S]*?id="hunterControlMode"[\s\S]*?value="full-manual">完全手动/);
  assert.match(markup, /id="redoButton"/);
  assert.match(markup, /class="map-toolbar"[\s\S]*?<nav class="app-menubar"/);
  assert.match(markup, /id="mapRightRail"[\s\S]*?id="sPursuitControls"/);
  assert.match(markup, /class="map-canvas-layout"[\s\S]*?id="mapLeftRail"[\s\S]*?id="mapStage"[\s\S]*?id="mapRightRail"/);
  assert.match(markup, /id="artifactChoiceCard"[\s\S]*?id="artifactOptionGrid"[\s\S]*?id="artifactChoiceConfirmButton"/);
  assert.doesNotMatch(markup, /id="hunterArtifactControls"|id="c4ItemDemandControls"|id="fangItemDemandControls"/);
  assert.match(markup, /id="controlDialog"/);
  assert.doesNotMatch(markup, /playerControlDialog|玩家控制…/);
  assert.match(markup, /id="artifactChoiceCard"[\s\S]*?<fieldset[^>]*id="artifactOptionField"/);
  assert.doesNotMatch(markup, /id="(?:playerItemInput|usePlayerItemButton)"/);
  assert.match(markup, /id="mapDebugToolsDialog"/);
  assert.match(markup, /id="mapStage"[\s\S]*id="debugSidebar"[\s\S]*id="nodeDebugPalette"/);
  assert.match(markup, /id="recognitionDialog" class="recognition-dialog/);
  assert.match(source, /for \(const optionDefinition of NODE_PICKER_OPTIONS\)/);
  assert.match(source, /BOSS_NODE_OPTIONS = Object\.freeze\(\[/);
  assert.match(source, /battleMidBossShdbjg/);
  assert.match(source, /battleBossShorbb/);
  assert.match(source, /setNodeType\(mapNodeForTarget\(\{ node, treeholeNode, sideNode \}\), type\)/);
  assert.match(source, /node-context-preview/);
  assert.match(source, /function openActorContextMenu/);
  assert.match(source, /function setHunterControlMode/);
  assert.match(source, /if \(!force && state\.hunterControlMode === "manual"/);
  assert.match(source, /function redoLastMove\(\)/);
  assert.match(source, /function openMapContextMenu\(event\)/);
  assert.match(source, /清除当前构造的调试修改/);
  assert.match(styles, /\.actor-context-hit \{[^}]*fill-opacity: 0/);
  assert.match(styles, /\.actor-context-hit, \.actor-context-hit:focus, \.actor-context-hit:focus-visible \{ outline: none !important; \}/);
  assert.match(source, /if \(node\) openNodeContextMenu\(event, node\)/);
  assert.match(source, /function setNodeDebugMode\(enabled\)/);
  assert.match(source, /option\.dataset\.nodeType = type/);
  assert.match(source, /event\.dataTransfer\.setData\("application\/x-lcb-node-type", optionDefinition\.id\)/);
  assert.match(source, /function nearestMapNode\(event\)/);
  assert.match(source, /if \(node\) setNodeType\(node, nodeType\)/);
  assert.match(markup, /id="placeDebugMarkerButton"/);
  assert.doesNotMatch(markup, /data-marker-type=/);
  assert.match(styles, /\.workspace \{[^}]*grid-template-columns: minmax\(0, 1fr\)/s);
});

test("operator appearance picker separates characters from skins and supports batch replacement", () => {
  const markup = readFileSync(resolve("index.html"), "utf8");
  const source = readFileSync(resolve("app.js"), "utf8");
  const desktop = readFileSync(resolve("desktop/main.cjs"), "utf8");
  assert.match(markup, /id="operatorCharacterSelectMenu"/);
  assert.match(markup, /id="operatorSelectMenu"/);
  assert.match(markup, /id="importOperatorAssetsButton"/);
  assert.match(markup, /批量选择素材文件/);
  assert.match(markup, /id="assetBatchClassification"/);
  assert.match(source, /function operatorIdentity\(id, definition\)/);
  assert.match(source, /classificationPreview\.innerHTML/);
  assert.match(desktop, /classifyOperatorAnimation\(source, manifest\)/);
  assert.match(desktop, /characterName/);
  assert.match(desktop, /skinName/);
  assert.match(desktop, /replaced: planned\.filter/);
  assert.match(desktop, /files\.length > 1000/);
});

test("batch operator importer parses mixed character, skin and animation filenames", () => {
  const manifest = JSON.parse(readFileSync(resolve("config/assets.json"), "utf8"));
  const examples = [
    ["羽毛笔-默认-基建-Sleep-x1.webm", "羽毛笔", "默认-基建", "sleep"],
    ["羽毛笔-默认-基建-Sit-x1.webm", "羽毛笔", "默认-基建", "sit"],
    ["羽毛笔-默认-基建-Move-x1.webm", "羽毛笔", "默认-基建", "move"],
    ["羽毛笔-默认-基建-Interact-x1.webm", "羽毛笔", "默认-基建", "interact"],
    ["羽毛笔-默认-基建-Relax-x1.webm", "羽毛笔", "默认-基建", "relax"]
  ];
  for (const [file, characterName, skinName, key] of examples) {
    const result = classifyOperatorAnimation(file, manifest);
    assert.deepEqual([result.characterName, result.skinName, result.key], [characterName, skinName, key]);
  }
  const existing = classifyOperatorAnimation("华法琳-悠然假日 HD31-Relax-x1.webm", manifest);
  assert.equal(existing.id, "华法琳_悠然假日_hd31");
});

test("import strips copy suffixes, replaces duplicate slots and rejects start and die", () => {
  const manifest = JSON.parse(readFileSync(resolve("config/assets.json"), "utf8"));
  const prefix = "狼群-叙拉古的彼面-正面-";
  const files = ["Idle_1-x1.webm", "Idle_1-x1 （2）.webm", "Stun-x1.webm", "Start-x1 (1).webm", "Die-x1.webm"];
  const { planned, rejected } = planAnimationImports(files.map(name => prefix + name), name => classifyOperatorAnimation(name, manifest));
  assert.deepEqual(planned.map(({ id, key }) => [id, key]), [["wolfpack-siracusa", "idle_1"], ["wolfpack-siracusa", "stun"]]);
  assert.equal(planned[0].source, prefix + files[1]);
  assert.equal(rejected.length, 2);
});

test("solid backdrop removal keeps existing alpha and enclosed matching colors", () => {
  for (const color of [[255, 255, 255, 255], [0, 169, 62, 255]]) {
    const pixels = new Uint8Array(9 * 9 * 4);
    for (let index = 0; index < 81; index += 1) pixels.set(color, index * 4);
    for (let y = 2; y <= 6; y += 1) for (let x = 2; x <= 6; x += 1) {
      if (x === 2 || x === 6 || y === 2 || y === 6) pixels.set([15, 40, 60, 255], (y * 9 + x) * 4);
    }
    const alpha = (x, y) => pixels[(y * 9 + x) * 4 + 3];
    pixels[3] = 0;
    const original = pixels.slice();
    removeFlatSpriteBackground(pixels, 9, 9);
    assert.deepEqual(pixels, original);
    pixels[3] = 255;
    removeFlatSpriteBackground(pixels, 9, 9);
    assert.equal(alpha(1, 1), 0);
    assert.equal(alpha(2, 3), 255);
    assert.equal(alpha(4, 4), 255);
  }
});

test("hunter gacha has valid per-floor rarity weights and a pool for each grade", () => {
  const config = JSON.parse(readFileSync(resolve("config", "gacha.json"), "utf8"));
  for (let floor = 1; floor <= 6; floor += 1) {
    const rates = config.floorRates[String(floor)];
    assert.deepEqual(Object.keys(rates).sort(), ["A", "B", "C"]);
    assert.ok(Math.abs(Object.values(rates).reduce((sum, value) => sum + value, 0) - 1) < 1e-9);
  }
  for (const grade of ["A", "B", "C"]) assert.ok(HUNTER_DEFINITIONS.some((hunter) => hunter.code.startsWith(`${grade}-`)));
  assert.ok(!config.disabledHunterIds.includes("s"));
  assert.ok(Math.abs(Object.values(config.animationRarityRates).reduce((sum, value) => sum + value, 0) - 1) < 1e-9);
  assert.equal(existsSync(resolve("assets", "gacha", "blackflow-card-back.png")), true);
});

test("hunter gacha decides a configured result before showing its hunter reel", () => {
  const source = readFileSync(resolve("app.js"), "utf8");
  const flow = source.slice(source.indexOf("function finishHunterGacha"), source.indexOf("function confirmHunterGacha"));
  assert.match(flow, /const result = chooseUniformHunterForFloor\(\)/);
  assert.match(flow, /if \(result\.definition\.id !== "s"\) reelHunters\[selectedIndex\] = result\.definition/);
  assert.match(flow, /gachaHunterMarkup\(definition, index, index === selectedIndex\)/);
  assert.match(flow, /target\.classList\.add\("is-selected"\)/);
  assert.match(source, /function openHunterGacha\([\s\S]*?const pool = gachaFloorPool\(\)[\s\S]*?drawHunterGacha\(\)/);
  assert.doesNotMatch(flow, /<video|gacha-hunter-aura|spotlight|gachaSmoothStep/);
  assert.match(source, /setHunterType\(result\.definition\.id, \{ forceAutoSpawn: !keepPreparation \}\)/);
  assert.match(source, /fetch\("config\/gacha\.json"/);
  assert.match(source, /function gachaFloorPool\(floor = state\.floor\)/);
  assert.match(source, /data-hunter-id="\$\{definition\?\.id \|\| ""\}"/);
  assert.match(source, /gacha-hunter-avatar/);
  assert.match(source, /function bindGachaAvatarFallbacks\(/);
  assert.match(source, /image\.addEventListener\("error"/);
});

test("hidden gamemode command locks the preparation gacha to the confirmed floor hunter", () => {
  const source = readFileSync(resolve("app.js"), "utf8");
  const markup = readFileSync(resolve("index.html"), "utf8");
  assert.match(source, /if \(\/\^gamemode\\b\/i\.test\(command\)\)/);
  assert.match(source, /const lock = state\.gacha\.preselectedHunter/);
  assert.match(source, /lock\?\.floor === Number\(floor\)[\s\S]*pool\.find\(\(hunter\) => hunter\.id === lock\.id\)/);
  assert.match(source, /function confirmGameModeHunter\(\)[\s\S]*state\.gacha\.preselectedHunter = \{ floor: state\.floor, id \}/);
  assert.match(markup, /id="gameModeHunterCard"[\s\S]*id="gameModeHunterSelect"[\s\S]*id="confirmGameModeHunter"/);
  assert.doesNotMatch(source.slice(source.indexOf("const COMMAND_DEFINITIONS"), source.indexOf("function appendCommandOutput")), /name: "gamemode"/);
});

test("hunter gacha excludes unfinished hunters and stops monotonically without bounce-back", () => {
  const source = readFileSync(resolve("app.js"), "utf8");
  const chooseStart = source.indexOf("function chooseHunterForFloor");
  const chooseEnd = source.indexOf("function gachaFloorPool", chooseStart);
  const chooseFlow = source.slice(chooseStart, chooseEnd);
  assert.match(chooseFlow, /HUNTER_DEFINITIONS\.filter\(isGachaHunterAvailable\)/);
  assert.match(source, /function isGachaHunterAvailable\(definition\)/);
  assert.match(source, /gachaDisabledHunterIds\(\)/);
  assert.match(source, /disabledHunterIds/);
  assert.match(source, /if \(!definition \|\| definition\.pendingName\) return false/);
  const drawFlow = source.slice(source.indexOf("function drawHunterAvatarReel"), source.indexOf("function confirmHunterGacha"));
  assert.match(drawFlow, /const reelSize = 64; const selectedIndex = 48/);
  assert.match(drawFlow, /chooseUniformHunterForFloor\(\)/);
  assert.doesNotMatch(drawFlow, /rarity|CLASS/);
  assert.match(drawFlow, /duration: 4600, easing: "cubic-bezier\(\.08,\.72,\.12,1\)"/);
  assert.doesNotMatch(drawFlow, /getBoundingClientRect|<video|gacha-hunter-model|gacha-hunter-aura/);
});

test("hunter gacha rolls after one click and auto-applies after the result hold", () => {
  const source = readFileSync(resolve("app.js"), "utf8");
  const markup = readFileSync(resolve("index.html"), "utf8");
  assert.match(source, /const portraitAsset = enemy\?\.avatar \|\| enemy\?\.avatars\?\.\[0\]/);
  assert.match(source, /draggable="false"/);
  assert.doesNotMatch(source, /gacha-preview-video/);
  assert.doesNotMatch(source, /function rerollHunterGacha\(\)/);
  assert.match(source, /function openHunterGacha\([\s\S]*?dialog\.showModal\(\)[\s\S]*?drawHunterGacha\(\)/);
  assert.match(source, /window\.setTimeout\(\(\) => \{\s*if \(sequence === state\.gacha\.sequence && \$\("#hunterGachaDialog"\)\.open\) confirmHunterGacha\(\);\s*\}, 1000\)/);
  assert.match(source, /function confirmHunterGacha\(\)[\s\S]*?\$\("#hunterGachaDialog"\)\.close\(\)/);
  assert.doesNotMatch(markup, /gacha-header|gachaResult|gachaStatus|drawHunterButton|confirmHunterButton|rerollHunterButton/);
  assert.match(markup, /<dialog id="hunterGachaDialog"[^>]*>[\s\S]*?<div class="gacha-stage"[^>]*>[\s\S]*?<div class="gacha-hunter-reel"[^>]*><\/div>[\s\S]*?<\/dialog>/);
  assert.match(source, /function drawHunterAvatarReel\(\)/);
});

test("hunter gacha displays only portraits without the previous spotlight treatments", () => {
  const styles = readFileSync(resolve("styles.css"), "utf8");
  const markup = readFileSync(resolve("index.html"), "utf8");
  assert.match(markup, /class="gacha-hunter-reel"/);
  assert.doesNotMatch(markup, /gacha-spotlight-vignette/);
  assert.match(styles, /\.gacha-hunter \{[^}]*width: 76px[^}]*height: 88px/s);
  assert.match(styles, /\.gacha-hunter-avatar \{[^}]*object-fit: contain/s);
  assert.match(styles, /\.gacha-stage::before \{[^}]*left: 50%[^}]*width: 5px[^}]*background: #fff/);
  assert.doesNotMatch(styles, /gacha-stage::after|gacha-spotlight-vignette|gacha-hunter-aura|gacha-preview-video/);
  assert.match(styles, /\.map-left-rail \{[^}]*grid-template-rows:[^}]*overflow: clip/);
  assert.match(styles, /\.hunter-staging-tray:empty \{ display: none; \}/);
});

test("gacha avatar reel rolls one continuous strip and selects the prechosen portrait", () => {
  const source = readFileSync(resolve("app.js"), "utf8");
  const flow = source.slice(source.indexOf("function finishHunterGacha"), source.indexOf("function confirmHunterGacha"));
  assert.match(flow, /const result = chooseUniformHunterForFloor\(\)/);
  assert.match(flow, /if \(result\.definition\.id !== "s"\) reelHunters\[selectedIndex\] = result\.definition/);
  assert.match(flow, /deck\.animate\(\[/);
  assert.match(flow, /target\.classList\.add\("is-selected"\)/);
  assert.doesNotMatch(flow, /video|aura|spotlight/);
});

test("gacha reel entries contain portrait images only", () => {
  const source = readFileSync(resolve("app.js"), "utf8");
  const start = source.indexOf("function gachaHunterMarkup");
  const end = source.indexOf("function bindGachaAvatarFallbacks", start);
  const markup = source.slice(start, end);
  assert.match(markup, /<img class="gacha-hunter-avatar"/);
  assert.doesNotMatch(markup, /<video|gacha-hunter-model|gacha-hunter-aura/);
});

test("gacha sequences invalidate stale reel and recenter callbacks", () => {
  const source = readFileSync(resolve("app.js"), "utf8");
  assert.match(source, /sequence: 0/);
  assert.match(source, /const sequence = \+\+state\.gacha\.sequence/);
  assert.match(source, /if \(sequence !== state\.gacha\.sequence \|\| !state\.gacha\.pendingResult\) return;/);
  assert.match(source, /state\.gacha\.animations\.forEach\(\(animation\) => animation\.cancel\(\)\)/);
  assert.match(source, /visibilityTimer: null/);
  assert.match(source, /window\.clearTimeout\(state\.gacha\.visibilityTimer\)/);
});

test("gacha avatar reel uses compact portrait tiles without legacy lighting effects", () => {
  const source = readFileSync(resolve("styles.css"), "utf8");
  assert.match(source, /\.gacha-hunter \{[^}]*width: 76px[^}]*height: 88px/s);
  assert.match(source, /\.gacha-hunter-avatar \{[^}]*object-fit: contain/s);
  assert.match(source, /\.gacha-stage::before \{[^}]*left: 50%[^}]*width: 5px[^}]*background: #fff/);
  assert.doesNotMatch(source, /gacha-hunter-aura|gacha-spotlight-vignette|gacha-stage::after/);
});

test("blind evaluator parses annotation rows without exposing filenames to recognizer", { skip: !existsSync(externalSamplePath) ? "external sample fixture is not available" : false }, async () => {
  const annotation = parseAnnotation(readFileSync(externalSamplePath, "utf8"));
  assert.equal(annotation.nodeCount, 31);
  let received;
  const report = await evaluateBlindSet([{ image: new Uint8Array([1, 2, 3]), truth: { constructionId: "3j", rows: annotation.rows } }], async (input) => {
    received = input;
    return { map: { constructionId: "3j" }, nodes: annotation.rows.flat().map((displayName) => ({ displayName })) };
  });
  assert.equal(received.id, "blind-1");
  assert.equal(received.filename, undefined);
  assert.equal(report.metrics.nodeSemanticAccuracy, 1);
});

test("runtime recognizer source contains no sample database import or lookup", () => {
  const source = readFileSync(resolve("recognition", "blackflow-recognizer.mjs"), "utf8");
  assert.equal(source.includes("recognition-samples.json"), false);
  assert.equal(source.includes("sampleHint"), false);
  assert.equal(source.includes("sampleCalibration"), false);
});

test("unified native evaluator accepts current and legacy fixed-grid ids", async () => {
  const source = readFileSync(resolve("tools", "evaluate-unified-native-recognition.py"), "utf8");
  assert.equal(source.includes("(?:-c|c)"), true);
});

test("desktop recognition skips redundant template sidecar after unified OCR coverage", () => {
  const source = readFileSync(resolve("app.js"), "utf8");
  assert.equal(source.includes("!playerOnly && skipPlayer && !request.candidates.length"), true);
  assert.equal(source.includes("统一 OCR/玩家扫描已覆盖本帧，无需 ORB/NCC 复核"), true);
});

test("web recognition defaults to result-first mode with optional diagnostics and auto apply", () => {
  const appSource = readFileSync(resolve("app.js"), "utf8");
  const html = readFileSync(resolve("index.html"), "utf8");
  assert.match(html, /id="recognitionDebugMode" type="checkbox"/);
  assert.match(html, /id="autoApplyRecognition" type="checkbox"/);
  assert.doesNotMatch(html, /id="showRecognition(?:Diagnostics|NodeBoxes|TextBoxes|Player)" type="checkbox" checked/);
  assert.match(appSource, /renderRecognitionObservation\(\{ detailed: false \}\)/);
  assert.match(appSource, /scheduleRecognitionPreview\(\)/);
  assert.match(appSource, /if \(!recognitionDebugEnabled\(\)\)[\s\S]*clearRecognitionPreviewSurface\(\)/);
  assert.match(appSource, /if \(debug\) scheduleRecognitionPreview\(\)/);
  assert.match(appSource, /if \(canApplyFrame\) return applyRecognitionObservation\(\{ windowSnapshot \}\)/);
  assert.match(appSource, /canAutomaticallyApplyRecognition\(observation\)/);
  assert.match(appSource, /toDataURL\("image\/webp", \.95\)/);
});

test("player template snapping trusts the owning grid ROI and restores media on visibility", () => {
  const appSource = readFileSync(resolve("app.js"), "utf8");
  const start = appSource.indexOf("function mergeCvPlayerFocus");
  const end = appSource.indexOf("function mergeCvTemplateMatches", start);
  const playerMerge = appSource.slice(start, end);
  assert.match(playerMerge, /const slotNode = observation\.nodes\.find\(\(node\) => node\.id === match\.candidateId\)/);
  assert.match(playerMerge, /slotNode \? \{ node: slotNode, distance: 0 \}/);
  assert.ok((appSource.match(/document\.addEventListener\("visibilitychange", resumeVisibleAnimations\)/g) || []).length >= 1);
  assert.match(appSource, /window\.addEventListener\("pageshow", resumeVisibleAnimations\)/);
});

test("recognition supports partial/manual map regions and historical node memory", () => {
  const recognizer = readFileSync(resolve("recognition", "blackflow-recognizer.mjs"), "utf8");
  const tracker = readFileSync(resolve("recognition", "video-observation-tracker.mjs"), "utf8");
  assert.match(recognizer, /cropMode === "manual" \|\| partialMap === true \|\| source\?\.partialMap === true/);
  assert.match(recognizer, /observation\.diagnostics\.partialMap = true/);
  assert.match(tracker, /highestConfidence/);
  assert.match(tracker, /historicalBestConfidence/);
});

test("combined screenshots require a registered, adjacent Ember grid and never scan the main map's right half as Ember", () => {
  const recognizer = readFileSync(resolve("recognition", "blackflow-recognizer.mjs"), "utf8");
  const appSource = readFileSync(resolve("app.js"), "utf8");
  assert.match(recognizer, /registeredSide \|\| \(focusedSideMap \? fullFrameSideRegion \|\| content : null\)/);
  const process = appSource.slice(appSource.indexOf("async function processRecognitionImage"), appSource.indexOf("function previewMonitorSourceForCrop"));
  assert.match(process, /if \(hasMain\) await recognizeEmberDetails\(observation, image, normalizedDataUrl, api\)/);
  assert.match(process, /if \(!hasMain\) \{[\s\S]*?mapLayer: "ember", mapFloor: sideFloor[\s\S]*?if \(synchronizedEmberId\(ember\.sideMap, sideFloor\)\) observation = ember/);
  assert.match(process, /const pairedOffset = emberVerticalOffset\(registeredMain, sideCandidate, sideConstruction\?\.rows\)/);
  assert.match(process, /if \(pairedOffset === null\) \{[\s\S]*?observation\.sideMap\.constructionId = null;[\s\S]*?sideId = null/);
  assert.match(process, /if \(sideId && hasMain\)/);
});

test("manual floor changes restore hunter snapshots while recognition updates only map nodes", () => {
  const appSource = readFileSync(resolve("app.js"), "utf8");
  assert.match(appSource, /function prepareHunterFloor\(map\) \{[\s\S]*?const draw = chooseHunterForFloor\(nextFloor\)/);
  assert.match(appSource, /restoreLiveHunterSnapshot\(floorHunter\.remembered, map\)/);
  const sync = appSource.slice(appSource.indexOf("function applyRecognitionObservation("), appSource.indexOf("async function recognizeEmberDetails("));
  assert.match(sync, /syncRecognizedMainNodes\(construction, observation, candidate, windowSnapshot\)/);
  assert.match(sync, /showRecognizedConstruction\(snapshot\)/);
  assert.doesNotMatch(sync, /move(?:Side|Treehole)?Player\(|state\.(?:player|ap)\s*=/);
});

test("desktop window sync captures a single screenshot only when requested", () => {
  const appSource = readFileSync(resolve("app.js"), "utf8");
  const mainSource = readFileSync(resolve("desktop", "main.cjs"), "utf8");
  const preloadSource = readFileSync(resolve("desktop", "preload.cjs"), "utf8");
  assert.equal(preloadSource.includes("captureAndRecognizeWindow"), true);
  assert.equal(mainSource.includes('ipcMain.handle("lcb:capture-recognize-window"'), true);
  assert.match(mainSource, /types: \["window", "screen"\]/);
  assert.match(mainSource, /\/\^\(window\|screen\):\/\.test\(sourceId\)/);
  const selectSource = mainSource.slice(mainSource.indexOf('ipcMain.handle("lcb:set-display-source"'), mainSource.indexOf('ipcMain.handle("lcb:windows"'));
  assert.match(selectSource, /return \{ available: true, sourceId \}/);
  assert.doesNotMatch(selectSource, /desktopCapturer\.getSources/);
  assert.match(appSource, /previewMonitorSourceForCrop/);
  assert.match(appSource, /contentRoi: normalized\.contentRoi/);
  assert.match(appSource, /const x = Math\.min\(point\.x, start\.x\)/);
  assert.equal(mainSource.includes("size.width === 1280 && size.height === 720"), true);
  assert.match(appSource, /desktopSourceSelector: desktopApi\?\.selectDisplaySource/);
  assert.match(appSource, /desktopSourceCapture: desktopApi\?\.captureWindow/);
  assert.match(preloadSource, /selectDisplaySource/);
  assert.match(appSource, /\$\("#quickPasteSyncButton"\)\?\.addEventListener\("click",[\s\S]*captureSelectedWindow\(\)/);
  assert.match(appSource, /if \(windowSnapshot \|\| \(state\.recognition\.mode === "screenshot"/);
  const sync = appSource.slice(appSource.indexOf("async function captureSelectedWindow"), appSource.indexOf("async function toggleMonitoring"));
  assert.equal((sync.match(/recognitionApi\(\)\.captureWindow\(/g) || []).length, 1);
  assert.match(sync, /windowSnapshot: true/);
  const connect = appSource.slice(appSource.indexOf("async function toggleMonitoring"), appSource.indexOf("function recognitionImagePreviewBounds"));
  assert.match(connect, /await recognitionApi\(\)\.startCapture\(source\.value,/);
  assert.doesNotMatch(connect, /\.selectDisplaySource\(/);
  assert.doesNotMatch(connect, /captureSelectedWindow\(|\.captureWindow\(|setTimeout\(/);
  assert.doesNotMatch(appSource, /scheduleMonitorCapture|videoTracker\.push/);
  assert.match(mainSource, /ipcMain\.handle\("lcb:set-window-monitoring"[\s\S]*?sender\.setBackgroundThrottling\(true\)/);
  assert.doesNotMatch(mainSource, /sender\.setBackgroundThrottling\(monitoring !== true\)/);
  assert.match(mainSource, /globalShortcut\.register\(WINDOW_SYNC_SHORTCUT/);
  assert.match(preloadSource, /onWindowSyncShortcut/);
});

test("desktop window capture retries empty thumbnails at smaller sizes and keeps actionable failure messages", () => {
  const mainSource = readFileSync(resolve("desktop", "main.cjs"), "utf8");
  const capture = mainSource.slice(mainSource.indexOf('ipcMain.handle("lcb:capture-window"'), mainSource.indexOf('ipcMain.handle("lcb:capture-recognize-window"'));
  assert.match(capture, /for \(const size of \[1280, 960, 640\]\)/);
  assert.match(capture, /thumbnailSize: \{ width: size, height: Math\.round\(size \* 9 \/ 16\) \}/);
  assert.match(capture, /if \(source\.thumbnail\.isEmpty\(\)\) continue/);
  assert.match(capture, /所选窗口已关闭或已更换，请刷新窗口列表后重试/);
  assert.match(capture, /窗口暂时没有可用画面，请确认窗口未关闭或最小化后重试/);
});

test("stopping window monitoring invalidates pending results and releases the source and workers", () => {
  const appSource = readFileSync(resolve("app.js"), "utf8");
  const mainSource = readFileSync(resolve("desktop", "main.cjs"), "utf8");
  assert.match(appSource, /function stopMonitoring\([\s\S]*?recognition\.requestId \+= 1/);
  assert.match(appSource, /recognition\.monitorToken \+= 1/);
  assert.match(appSource, /recognitionApi\(\)\?\.releaseRecognitionWorkers\?\.\(\)/);
  assert.match(appSource, /releaseRecognitionImage\(image\)/);
  assert.match(mainSource, /stopOrbMatcher\("OpenCV matcher timed out"\)/);
  assert.doesNotMatch(mainSource, /cvMatcherPending\.delete\(requestId\); stopOrbMatcher\("OpenCV matcher timed out"\)/);
});

test("A-4 pawn markup uses the visible summon layer", () => {
  const source = readFileSync(resolve("app.js"), "utf8");
  const styles = readFileSync(resolve("styles.css"), "utf8");
  const hunterSource = readFileSync(resolve("hunters/AdvancedHunters.mjs"), "utf8");
  assert.match(source, /a4PawnMarkup/);
  assert.match(source, /const stoneNode = nodes\.get\(unit\.position\)/);
  assert.doesNotMatch(source.slice(source.indexOf("function a4PawnMarkup"), source.indexOf("function sideDogMarkup")), /\bnode\.node\b/);
  assert.match(source, /a4-pawn-summon/);
  assert.match(source, /a4-go-stone/);
  assert.match(source, /const A4_PAWN_VISUAL_SCALE = 2\.5 \* NODE_ICON_SIZE \* 41 \/ \(260 \* 54\)/);
  assert.match(source, /<g class=\"map-effects\">\$\{summonMarkup\}\$\{mainStones\}<\/g>/);
  assert.match(source, /class="side-map-layer"[^>]*>\$\{edges\}\$\{nodeMarkup\}\$\{fireballs\}\$\{stones\}/);
  assert.match(source, /if \(state\.activeHunterId === "a4"\) return \[\];/);
  assert.match(source, /data-a4-pawn-node="\$\{unit\.position\}"/);
  assert.match(source, /const pawn = event\.target\.closest\?\.\("\[data-a4-pawn-node\]"\)/);
  assert.match(source, /dispatchNodeInteraction\(pawn\.dataset\.a4PawnNode\)/);
  assert.match(source, /pawn\.dataset\.a4PawnLayer === "ember"\) movePlayer\(pawn\.dataset\.a4PawnNode\)/);
  assert.match(source, /class="actor-context-hit a4-pawn-hit"/);
  assert.match(styles, /\.a4-pawn-hit \{[^}]*pointer-events: all !important; cursor: pointer/);
  assert.match(hunterSource, /A-4 棋子失去所有气，被提/);
});

test("C-2 keeps multi-node player actions and settles frozen landings as pursuit", () => {
  const source = readFileSync(resolve("app.js"), "utf8");
  assert.doesNotMatch(source, /state\.activeHunterId === "c2" && route\.length > 2/);
  assert.match(source, /reason: "c2-frozen-trail"/);
  assert.match(source, /if \(resolveSealPursuit\(landings, map\)\)/);
  assert.match(source, /if \(state\.activeHunterId === "c2"\) \{\s*state\.c2PlayerSteps = 0/);
  assert.match(source, /C-2：玩家完成移动，追猎者现在行动/);
});

test("player action points cost one per completed move, not one per route edge", () => {
  const source = readFileSync(resolve("app.js"), "utf8");
  assert.match(source, /let portalDestination = twistedDestination\(target\)/);
  assert.match(source, /const previous = state\.player; const usesPortal = Boolean\(portalDestination\)/);
  assert.match(source, /const playerActionCompleted = target !== previous \|\| usesPortal \|\| Boolean\(crossLayerStart\) \|\| stationaryB9Action/);
  assert.match(source, /const actionPointCost = playerActionCompleted && \(!artifactDefinition \|\| artifactDefinition\.requiresActionPoints\) \? 1 : 0/);
  assert.match(source, /state\.ap = Math\.max\(0, state\.ap - actionPointCost\)/);
  assert.doesNotMatch(source, /state\.ap = Math\.max\(0, state\.ap - movedSteps\)/);
});

test("a player-selected portal action works from the current endpoint and is animated", () => {
  const source = readFileSync(resolve("app.js"), "utf8");
  assert.doesNotMatch(source, /if \(target === previous\) \{ window\.setTimeout\(finish, 80\); return; \}/);
  assert.match(source, /if \(target === previous && !usesPortal && !crossLayerStart\) \{ window\.setTimeout\(finish, 80\); return true; \}/);
  assert.match(source, /if \(portalDestination\) \{\s*const destinationPoint = nodePoint\(nodes\.get\(portalDestination\), map\)/);
  assert.match(source, /teleportSegments\.push\(animationDurations\.length - 1\)/);
});

test("portal movement execution preserves the paired landing for players and hunters", () => {
  const source = readFileSync(resolve("app.js"), "utf8");
  assert.match(source, /const enterTarget = \(\) =>/);
  assert.match(source, /let portalDestination = twistedDestination\(target\)/);
  assert.match(source, /const map = currentConstruction\(\); const nodes = nodeMap\(map\); const previous = state\.player/);
  assert.match(source, /state\.player = portalDestination \|\| target/);
  assert.doesNotMatch(source, /state\.player = routeTarget/);
  assert.match(source, /function alignHunterToCommandStart\(unitId, commandFrom\)/);
  assert.match(source, /twistedDestination\(actual\) !== commandFrom/);
  assert.match(source, /const destination = twistedDestination\(command\.to\)/);
  assert.match(source, /const teleports = \[\]/);
  assert.match(source, /const pathToPlayer = \(from, includeTwisted = true\) => hunterPathTowardTarget\(from, player, map, includeTwisted\)/);
  assert.match(source, /path: pathToPlayer\(position\)/);
  assert.match(source, /hunterTargetContext\(map, hunter\.position, player\)/);
});

test("explicit hunter portal actions spend movement while portal entry lands automatically", () => {
  const source = readFileSync(resolve("app.js"), "utf8");
  assert.match(source, /function animatePlayerTrajectory\(token, points, durations, teleportSegments/);
  assert.match(source, /createMapTrajectory\(points, durations, teleportSegments\)/);
  assert.match(source, /token\.classList\.toggle\("is-teleporting", teleporting\)/);
  assert.match(source, /return \{ moved: true, consumedMove: command\.consumeMove !== false, passage: passage \|\| aligned\.teleported/);
  assert.doesNotMatch(source, /resolveRestingHunterPortals\(/);
  assert.match(source, /This is an explicit hunter-selected portal action and consumes its own move\./);
  assert.match(source, /if \(result\.consumedMove !== false\) moved \+= 1/);
  assert.doesNotMatch(source, /drawMap\(\);\s*window\.setTimeout\(finish, HUNTER_PORTAL_MS\)/);
  assert.doesNotMatch(source, /A portal segment is a hold-and-jump/);
});

test("C-2 trail nodes receive a visible frozen effect annotation", () => {
  const appSource = readFileSync(resolve("app.js"), "utf8");
  const styleSource = readFileSync(resolve("styles.css"), "utf8");
  const freezeSource = readFileSync(resolve("effects", "node-freeze.mjs"), "utf8");
  assert.match(appSource, /isC2Frozen = state\.activeHunterId === "c2"/);
  assert.match(appSource, /frozenNodeMarkup\(/);
  assert.match(freezeSource, /class="c2-frozen-mark"/);
  assert.match(freezeSource, /C-2 已冻结/);
  assert.match(styleSource, /\.c2-frozen-halo/);
  assert.match(styleSource, /\.c2-frozen-ice/);
});

test("C-3 plays each disappearing unit's Die animation before despawn", () => {
  const hunterSource = readFileSync(resolve("hunters", "AdvancedHunters.mjs"), "utf8");
  const appSource = readFileSync(resolve("app.js"), "utf8");
  assert.match(hunterSource, /type: "despawn"[\s\S]{0,240}animation: "die"/);
  assert.match(appSource, /state\.activeHunterId === "c3" \? \["die"\]/);
  assert.match(appSource, /const despawnPrelude = commands/);
  assert.match(appSource, /const commandPrelude = \[\.\.\.beforeTransition, \.\.\.transformPrelude, \.\.\.despawnPrelude\]/);
  assert.match(appSource, /playHunterSequence\(commandPrelude, \(\) =>/);
  assert.match(appSource, /delete state\.hunterUnitAnimations\[unitId\]/);
  assert.match(appSource, /querySelectorAll\("\.hunter-video"\)/);
  assert.match(appSource, /token\?\.remove\(\)/);
});

test("C-3 accelerates the surviving knight's regular animations", () => {
  const appSource = readFileSync(resolve("app.js"), "utf8");
  assert.match(appSource, /function hunterPlaybackRateForUnit\(unitId = "primary"\)/);
  assert.match(appSource, /state\.hunterMemory\?\.enragedUnit === unitId/);
  assert.match(appSource, /\? 1\.5\n\s*: 1;/);
  assert.match(appSource, /activeVideo\.playbackRate = hunterPlaybackRateForUnit\(unitId\)/);
  assert.match(appSource, /const attackPlaybackRate =/);
  assert.match(appSource, /unitId: attackUnitId/);
});

test("C-7 follows the season schedule and doubles movement from round five", () => {
  const hunterSource = readFileSync(resolve("hunters", "AdvancedHunters.mjs"), "utf8");
  const appSource = readFileSync(resolve("app.js"), "utf8");
  assert.match(hunterSource, /movesThisTurn\(\) \{ return Number\(this\.steps\) >= 5 \? 2 : 1; \}/);
  assert.match(hunterSource, /movesThisTurn\(\) \{ return Number\(this\.steps\) >= 5 \? 2 : 1; \}/);
  assert.match(hunterSource, /turn >= 5 \? 2 : 1/);
  assert.doesNotMatch(appSource, /c7RevivePending|c7Revived/);
});

test("C-6 plays 2_die_begin before transforming into the selected hunter", () => {
  const hunterSource = readFileSync(resolve("hunters", "AdvancedHunters.mjs"), "utf8");
  const appSource = readFileSync(resolve("app.js"), "utf8");
  const assets = JSON.parse(readFileSync(resolve("config", "assets.json"), "utf8"));
  assert.match(hunterSource, /type: "transform"[\s\S]{0,180}animation: "2_die_begin"/);
  assert.equal(assets.enemies.c6.animations["2_die_begin"].path.replace(/_outlined_(?:stable|\d+[a-z]?)(?=\.webm$)/i, ""), "enemies/c6/begin.webm");
  assert.match(appSource, /state\.activeHunterId === "c6" \? \["2_die_begin"\]/);
  assert.match(appSource, /const transformPrelude = commands/);
  assert.match(appSource, /const commandPrelude = \[\.\.\.beforeTransition, \.\.\.transformPrelude, \.\.\.despawnPrelude\]/);
  assert.match(appSource, /playHunterSequence\(commandPrelude, \(\) =>/);
});

test("B-1 and B-3 draw one smoke field including empty cells in the kingdom footprint", () => {
  const appSource = readFileSync(resolve("app.js"), "utf8");
  const styleSource = readFileSync(resolve("styles.css"), "utf8");
  assert.match(appSource, /function kingdomNodeIds\(map\)[\s\S]*?gridRangeNodes\(map\?\.nodes, state\.hunter, 8\)[\s\S]*?state\.activeHunterId === "b3" \? state\.hunterMemory\.kingdomNodes/);
  assert.match(appSource, /kingdomPlayerMovement\(\{ hunterId, player: state\.player, kingdomNodes: kingdomNodeIds\(map\)/);
  assert.match(appSource, /const cells = mapGridCells\(map\)\.filter\(/);
  assert.match(appSource, /return nodeIds\.has\(node\?\.id\) \|\| \(range === 8 \? Math\.max\(dx, dy\) <= 1 : dx \+ dy <= 2\)/);
  assert.match(appSource, /<path d="\$\{outline\}" filter="url\(#kingdom-smoke-edge\)"\/>/);
  assert.match(appSource, /class="kingdom-smoke" mask="url\(#kingdom-smoke-region\)"/);
  assert.doesNotMatch(appSource, /class="kingdom-tile/);
  assert.match(appSource, /<g class="actor-layer">[^\n]*\n[\s\S]*?svg\.insertAdjacentHTML\("beforeend", kingdomMarkup\(map, kingdomNodes\)\)/);
  assert.match(appSource, /!\["summon", "flowerbed", "kingdom"\]\.includes\(effect\.effect\)/);
  assert.match(appSource, /国度内禁止使用加工品/);
  assert.match(styleSource, /\.kingdom-layer \{ pointer-events: none; \}/);
  assert.match(styleSource, /@keyframes kingdom-condense/);
  assert.match(styleSource, /@keyframes kingdom-drift/);
  assert.doesNotMatch(styleSource, /\.map-effect-kingdom \.map-effect-(?:surface|edge)/);
});

test("B-3 starts with no kingdom before its first third-turn roll", () => {
  const appSource = readFileSync(resolve("app.js"), "utf8");
  assert.match(appSource, /state\.activeHunterId === "b3"\) return \{ kingdomNodes: \[\] \}/);
});

test("B-4 contact challenge controls are wired in the map view", () => {
  const appSource = readFileSync(resolve("app.js"), "utf8");
  const markup = readFileSync(resolve("index.html"), "utf8");
  assert.match(appSource, /function resolveB4Challenge\(success\)/);
  assert.match(markup, /id="b4ChallengeControls"/);
});

test("right rail shows the current hunter round and restarts when hunter selection resets", () => {
  const source = readFileSync(resolve("app.js"), "utf8");
  assert.match(source, /\$\("#hunterRound"\)\.textContent = noHunter \? "—" : String\(state\.hunterSteps\)/);
  assert.match(source, /function setHunterType\(id, \{[^}]*forceAutoSpawn = false[^}]*\} = \{\}\)[\s\S]*?state\.hunterSteps = 0[\s\S]*?initializeHunterUnits\(map\)/);
  assert.doesNotMatch(readFileSync(resolve("index.html"), "utf8"), /SPECIAL/);
});

test("lightweight redraw clears the completed player animation offset", () => {
  const source = readFileSync(resolve("app.js"), "utf8");
  assert.match(source, /if \(playerToken && !state\.moving\) playerToken\.setAttribute\("transform", "translate\(0 0\)"\);/);
});

test("hunter movement animation duration is configurable per hunter and persisted", () => {
  const appSource = readFileSync(resolve("app.js"), "utf8");
  const html = readFileSync(resolve("index.html"), "utf8");
  assert.match(appSource, /HUNTER_SPEED_STORAGE_KEY/);
  assert.match(appSource, /state\.hunterMoveDurations = loadHunterMoveDurations\(\)/);
  assert.match(appSource, /const segmentMs = hunterMoveDuration\(\)/);
  assert.match(appSource, /localStorage\.setItem\(HUNTER_SPEED_STORAGE_KEY/);
  assert.match(html, /id="hunterMoveSpeed" type="range"/);
  assert.match(html, /id="hunterMoveSpeedNumber"/);
  assert.match(html, /id="resetHunterSpeedButton"/);
});

test("B-2 announces a stored roll and uses it for the preview and the actual turn", () => {
  const appSource = readFileSync(resolve("app.js"), "utf8");
  assert.match(appSource, /const HOVER_PREVIEW_RANDOM_MS = 1800;/);
  assert.match(appSource, /state\.hoverPreviewBlinkTimer/);
  assert.match(appSource, /state\.hunterMemory\.diceNextSteps = rollDiceMoveDistance\(\)/);
  assert.match(appSource, /animateDiceRollBadge\(state\.hunterMemory\.diceNextSteps\)/);
  assert.match(appSource, /const animationDuration = 1000/);
  assert.match(appSource, /elapsed >= animationDuration \? String\(finalValue\)/);
  assert.match(appSource, /data-dice-steps="\$\{diceRoll\}"/);
  assert.match(appSource, /hunter\.beginTurn\(state\.activeHunterId === "dice" \? memory\.diceNextSteps \?\? 0 : undefined\)/);
  assert.match(appSource, /hunter\.beginTurn\(diceTurn \? state\.hunterMemory\.diceNextSteps : undefined\)/);
  assert.match(appSource, /if \(state\.hoverPreviewAssumedPlayer === assumedPlayer && randomPreview\) \{\s*state\.hoverPreviewBlinkTimer = window\.setInterval\(refresh, HOVER_PREVIEW_RANDOM_MS\)/);
  assert.ok(appSource.includes('if (!cached?.units?.some((unit) => unit.random)'));
  assert.ok(appSource.includes("cached?.key === key"));
});

test("animation media has a unified stale-switch and pagehide cleanup path", () => {
  const appSource = readFileSync(resolve("app.js"), "utf8");
  assert.match(appSource, /function disposeAnimationResources\(\{ removeVisible = false \} = \{\}\)/);
  assert.match(appSource, /state\.hunterAnimationSequenceToken \+= 1/);
  assert.match(appSource, /state\.hunterVideoSwitchTokens = \{\}/);
  assert.match(appSource, /if \(switchToken !== state\.hunterVideoSwitchTokens\[unitId\]\) \{ releaseVideoElement\(next\); return; \}/);
  assert.match(appSource, /releaseSpriteVideo\(video\)/);
  assert.match(appSource, /disposeAnimationResources\(\{ removeVisible: true \}\)/);
});

test("A-2 preview markers are centered on their predicted nodes", () => {
  const appSource = readFileSync(resolve("app.js"), "utf8");
  assert.match(appSource, /const alignPreviewToNode = state\.activeHunterId === "a2"/);
  assert.match(appSource, /const offsetY = 0/);
});

test("A-2 opening movement uses the pre-move anchor and opposing-king range without player pursuit", () => {
  const appSource = readFileSync(resolve("app.js"), "utf8");
  const openingAt = appSource.indexOf("function advanceA2Hunter");
  const nextFunctionAt = appSource.indexOf("function undoLastMove", openingAt);
  const a2Renderer = appSource.slice(openingAt, nextFunctionAt);
  assert.match(a2Renderer, /const from = unitPosition\(unitId\);\s+const result = applyHunterCommand\(command, map\)/);
  assert.match(a2Renderer, /state\.hunterRenderPoint = \{ \.\.\.openingTrajectory\[0\]\.points\[0\] \}/);
  assert.match(a2Renderer, /a2RangeCenter = activeWarning\?\.rangeCenter/);
  const opening = a2Renderer.slice(a2Renderer.indexOf("if (!endStep)"), a2Renderer.indexOf("const hit ="));
  assert.match(opening, /finishAim/);
  assert.match(a2Renderer, /duration: 1000 \}\], showWarning\)/);
  assert.doesNotMatch(opening, /applyHunterCommand\(hit/);
});

test("A-2 end clips wait for the media ended event instead of a one-second cut-off", () => {
  const appSource = readFileSync(resolve("app.js"), "utf8");
  assert.match(appSource, /video\.addEventListener\("ended", handleEnded\)/);
  assert.match(appSource, /const mediaDuration = Number\(video\.duration\)/);
  assert.match(appSource, /watchdog = window\.setTimeout\(finish, Math\.max\(expectedMediaMs, duration \* repeat, minimumDuration \+ 1500\)\)/);
});

test("A-2 king movement timelines are independent from skill_end", () => {
  const appSource = readFileSync(resolve("app.js"), "utf8");
  const a2Start = appSource.indexOf("function advanceA2Hunter");
  const a2End = appSource.indexOf("function undoLastMove", a2Start);
  const a2Renderer = appSource.slice(a2Start, a2End);
  assert.match(a2Renderer, /let movementStarted = false/);
  assert.doesNotMatch(a2Renderer, /if \(movementStarted \|\| !skillFinished\) return/);
  assert.match(a2Renderer, /animateHunterTrajectories\(\[trajectory\].*independent: true/);
  assert.match(a2Renderer, /skillFinished = true;\s+settleWhenReady\(\)/);
});

test("repeated hunter moves restart each participating unit's clip", () => {
  const appSource = readFileSync(resolve("app.js"), "utf8");
  const start = appSource.indexOf("function animateHunterTrajectories");
  const end = appSource.indexOf("function animateHunterTrajectory", start);
  const source = appSource.slice(start, end);
  assert.match(source, /active\.forEach\(\(\{ unitId, points, token \}\) => \{[\s\S]*?setHunterUnitAnimation\(unitId, clip \|\| "move", \{ restart: true \}\)/);
  assert.doesNotMatch(source, /setHunterAnimation\(/);
});

test("independent hunter completion only clears its own interpolated position", () => {
  const appSource = readFileSync(resolve("app.js"), "utf8");
  const start = appSource.indexOf("function animateHunterTrajectories");
  const end = appSource.indexOf("function animateHunterTrajectory", start);
  const source = appSource.slice(start, end);
  assert.doesNotMatch(source, /state\.hunterUnitRenderPoints = \{\}/);
  assert.match(source, /else delete state\.hunterUnitRenderPoints\[unitId\]/);
});

test("companion movement keeps other hunters on their own resting animation", () => {
  const appSource = readFileSync(resolve("app.js"), "utf8");
  const animationStart = appSource.indexOf("function hunterAnimationForUnit");
  const animationEnd = appSource.indexOf("function hunterRestAnimationForUnit", animationStart);
  assert.match(appSource.slice(animationStart, animationEnd), /unitId === "primary" \? state\.hunterAnimation : hunterRestAnimationForUnit\(unitId\)/);
  const movementStart = appSource.indexOf("function animateHunterTrajectories");
  const movementEnd = appSource.indexOf("function animateHunterTrajectory", movementStart);
  const movement = appSource.slice(movementStart, movementEnd);
  assert.match(movement, /trajectory\.finished = true;[\s\S]*?movingHunterUnits\.delete\(unitId\);[\s\S]*?setHunterUnitAnimation\(unitId, restingClip\);[\s\S]*?if \(!complete\)/);
  assert.match(appSource, /movingHunterUnits\.has\(unit\.unitId\)/);
});

test("A-2 transient range state updates in place without rebuilding video layers", () => {
  const appSource = readFileSync(resolve("app.js"), "utf8");
  const keyStart = appSource.indexOf("function mapStaticRenderKey");
  const keyEnd = appSource.indexOf("function updateA2RangeLayer", keyStart);
  assert.match(appSource.slice(keyStart, keyEnd), /a2RangeVisible/);
  assert.match(appSource.slice(keyStart, keyEnd), /a2RangeNodeIds/);
  assert.match(appSource, /function updateA2RangeLayer\(/);
  assert.match(appSource, /<g class="a2-range-layer" aria-label="双王攻击范围">/);
  assert.match(appSource, /updateA2RangeLayer\(map\)/);
});

test("hunter source switching waits for a validated frame with a fallback for unavailable video-frame callbacks", () => {
  const appSource = readFileSync(resolve("app.js"), "utf8");
  const sourceStart = appSource.indexOf("function setHunterVideoSource");
  const sourceEnd = appSource.indexOf("function setHunterAnimation", sourceStart);
  const source = appSource.slice(sourceStart, sourceEnd);
  const spriteFrames = readFileSync(resolve("ui/sprite-frames.mjs"), "utf8");
  assert.match(source, /onSpriteFrame\(next,/);
  assert.match(spriteFrames, /requestVideoFrameCallback/);
  assert.match(spriteFrames, /retry = window\.setTimeout\(/);
  assert.match(spriteFrames, /pixels = analysis\.getImageData\([^;\n]+\)\.data;\s*if \(isWhiteFrame\(pixels\)\) return false;/);
  assert.match(spriteFrames, /output\.drawImage\(buffer, 0, 0\);[\s\S]*?listener\?\.\(\)/);
  assert.match(source, /if \(!reusedCached \|\| next\.readyState < 2\) next\.load\(\)/);
  assert.match(source, /next\.style\.visibility = "visible"/);
  assert.match(source, /next\.play\?\.\(\)\.catch\(\(\) => \{\}\)/);
});

test("hunter source switching reuses an existing pending decoder during redraw", () => {
  const appSource = readFileSync(resolve("app.js"), "utf8");
  const sourceStart = appSource.indexOf("function setHunterVideoSource");
  const sourceEnd = appSource.indexOf("function setHunterAnimation", sourceStart);
  const source = appSource.slice(sourceStart, sourceEnd);
  assert.match(source, /const pending = \[\.\.\.parent\.querySelectorAll\("\.hunter-video-next"\)\]/);
  assert.match(source, /if \(pending\) return pending/);
});

test("Terminal off-map model uses a high-resolution clip in the upper-left underlay", () => {
  const manifest = JSON.parse(readFileSync(resolve("config/assets.json"), "utf8"));
  for (const animation of ["idle", "skill_1"]) {
    assert.match(manifest.enemies.terminal.animations[animation].path, /terminal\/[^/]+_outlined_1024\.webm$/);
  }
  const styles = readFileSync(resolve("styles.css"), "utf8");
  assert.match(styles, /\.off-board-hunter-display:has\(\[data-offmap-hunter="terminal"\]\)[\s\S]*?z-index: 0;[\s\S]*?width: min\(clamp\(100px, 25cqw, 225px\), clamp\(100px, 32\.5cqh, 225px\)\)/);
  assert.match(styles, /\.map-viewport \{[^}]*z-index: 1;/);
});
