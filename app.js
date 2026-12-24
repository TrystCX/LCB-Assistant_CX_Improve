import { encodeOutlinedWebm } from "./ui/operator-encoder.mjs";
import { animationImportName, classifyOperatorAnimation, isRandomOperatorAnimation, planAnimationImports } from "./ui/animation-import.mjs";
import { bindShortcuts } from "./ui/shortcuts.mjs";
import { createHunterMusic } from "./ui/hunter-music.mjs?v=20261203-streaming-music";
import { bindOnboarding } from "./ui/onboarding.mjs?v=20261203-action-guidance";
import { a4BoardCells, a4FootBlockers, chooseTongueMovePlan } from "./hunters/AdvancedHunters.mjs?v=20261207-a4-square-surround";
import { createHunter, hunterDefinition, HUNTER_DEFINITIONS, configureHunterCatalog, cleanHunterDisplayName } from "./hunters/index.mjs?v=20261207-a4-square-surround";
import { rollDiceMoveDistance } from "./hunters/DiceHunter.mjs";
import { createSaveSlots, SAVE_SLOT_COUNT } from "./ui/save-slots.mjs?v=20261203-save-slots";
import { hunterAllowedForFloor, rollHunterForFloor, rollIntrusiveCall } from "./hunters/floor-selection.mjs?v=20261129-intrusive-draw";
import { artifactMoveCandidates, artifactMoveTarget, MOVEMENT_ARTIFACTS, resolveMovementArtifact } from "./hunters/artifact-movement.mjs";
import { BEAST_ARTIFACT_IDS, BEAST_FOOT, DEFAULT_BEAST_ARTIFACT_WEIGHTS, beastArtifactProbabilities, rollBeastArtifact } from "./hunters/artifact-random.mjs?v=20261201-beast-draw";
import { floorLockColumn, floorLockCovers, gridRangeNodes } from "./hunters/grid-ranges.mjs";
import { hunterGroundOffset, hunterSpriteScale, hunterViewport } from "./hunters/ground-anchor.mjs";
import { onSpriteFrame, releaseSpriteVideo, spriteSurface, watchSpriteVideos } from "./ui/sprite-frames.mjs?v=20261203-operator-blank-frames";
import { operatorGroundAnchor } from "./ui/operator-ground.mjs";
import { kingdomPlayerMovement } from "./hunters/kingdom-movement.mjs";
import { fitBolivarRangeEllipse } from "./hunters/bolivar-range.mjs?v=20261205-grid-proportions";
import { findFirewallTestScenario, firewallBlocksPlayerMovement } from "./hunters/firewall.mjs";
import { S_PURSUIT_CATCH_DISTANCE, S_PURSUIT_COUNTDOWN_MS, S_PURSUIT_SLOW_MULTIPLIER, S_PURSUIT_SPEED, beginContactGrab, completePursuitAnimation, pursuitAnimation, pursuitFingertip, countdownSeconds, farthestMapNode, movePointToward, pointDistance, resetContactCountdown, restorePursuitClock } from "./hunters/s-pursuit.mjs?v=20261206-s-offscreen-tether";
import { analyzeBlackFlowImage, emberNodesFromMatch } from "./recognition/blackflow-recognizer.mjs";
import { mergeNativeNodeAttributes, recognitionSlotKey } from "./recognition/node-attribute-adapter.mjs";
import { createWebRecognitionApi } from "./recognition/web-recognition-api.mjs";
import { buildFullRecognitionRequest, selectActionPointOcr } from "./recognition/full-recognition-profile.mjs";
import { matchFloorTitle } from "./recognition/floor-matcher.mjs";
import { matchNodeName } from "./recognition/node-matcher.mjs";
import { createArtifactMatcher } from "./recognition/artifact-matcher.mjs";
import { normalizeFrame } from "./recognition/frame-normalizer.mjs";
import { emptyCvMatchResult, nodeTemplateRequests } from "./recognition/cv-node-matcher-contract.mjs";
import { createBrowserOrbMatcher } from "./recognition/browser-orb-matcher.mjs";
import { createBrowserNccMatcher } from "./recognition/browser-ncc-matcher.mjs";
import { createBrowserMaaTemplateMatcher } from "./recognition/browser-maa-template-matcher.mjs";
import { resolveNodeAssetKey } from "./recognition/node-asset-policy.mjs";
import { DEMO_HUNTER_IDS } from "./hunters/demo-roster.mjs";
import { confirmEmberWithFateLabel, confirmedSideConstructionId, emberVerticalOffset, normalizeSideCatalog } from "./recognition/side-construction-state.mjs";
import { resolveObservationFloor } from "./recognition/map-layer-observation.mjs";
import { applyNodeSemantics, fixedConstructionNodeObservation } from "./recognition/node-semantics.mjs?v=20261130-sixth-floor-boss";
import { advanceLayerHunter, closestReachableNode, createMapTrajectory, ensureMapLayerRuntime, facingTowardHorizontalTarget, joinPursuitMaps, mapLayerKey, mapLayerMotionTranslation, mapLayerPlayerMotionDuration, mapLayerPlayerMotionPoints, mapLayerPlayerRoute, mapMotionProgress, resolveLayerPursuit } from "./map-layer-runtime.mjs?v=20261205-ember-movement";
import { COUNTER_AIR, COUNTER_ITEMS, blockCounterPursuit, counterHunterStun, counterProtectionActive, counterWaterRoad, createCountermeasures, drawCounterItem, firstCounterMine, firstCounterMineAlongSegment, removeCounterMine, skipStunnedHunterTurn, stunCounterHunter } from "./player-countermeasures.mjs?v=20261203-player-mine-stun";
import { createMapGridLayout, createSharedBackgroundLayout, fitMapViewport, mapGridBounds, mapGridCells, requiresConstructionTransition, requiresTreeholeTransition } from "./map-layer-layout.mjs?v=20261204-compact-map-fit";
import { createCommandRegistry, MAP_NODE_TYPES, normalizeSlot } from "./commands/map-command-system.mjs";
import { createFrozenNodePlayer, frozenNodeMarkup } from "./effects/node-freeze.mjs";
import { cressonFlowerbedCommand, flowerbedCoverageCells, landsInCressonFlowerbed, mergeFlowerbedEffect, triggerFlowerbedFlash } from "./effects/flowerbed.mjs?v=20261203-flowerbed-landing";
import { createCounterFlash } from "./effects/counter-flash.mjs";
import { createCounterMineEffects } from "./effects/counter-mine.mjs?v=20261206-summoner-mine-anchor";
import { COUNTER_YU_RADIUS, createCounterYuEffects } from "./effects/counter-yu.mjs?v=20261204-quick-flash";
import { FIREBALL_FRAME_CLIP, fireballImpactMarkup, fireballMarkup } from "./effects/black-snake-fireball.mjs?v=20261205-fireball-scale";
import { mechanistStarMarkup } from "./effects/mechanist-star.mjs?v=20261203-mechanist-coil";
import { counterPlacementSpriteBox, createCounterPlacementEffects } from "./effects/counter-placement.mjs?v=20261205-water-fire-visibility";
import { terminalWaveMarkup, terminalWaveRow, TERMINAL_WAVE_MOVE_MS } from "./effects/terminal-wave.mjs?v=20261206-terminal-gap";
import { createWoodsplitAfterimages } from "./effects/woodsplit-afterimages.mjs?v=20261129-woodsplit-frames";
import { movementHasDirectionComponent, requiredThreadDirection } from "./hunters/thread-control.mjs?v=20261205-tongue-route";
import { interpolateLorentzSweepAngle, lorentzLaserLength, lorentzLaserSweep, translatedLorentzBeamHits } from "./hunters/lorentz-laser.mjs?v=20261206-lorentz-displacement";
import { resolveHunterAnimationName, resolveHunterRestAnimation } from "./hunters/animation-assets.mjs";
import { deathWillVirtualNode } from "./hunters/center-symmetry.mjs";
import { applyWhiteOutline, opaqueMaskFromRgba } from "./tools/outline-distance.mjs";
import { listOperatorAnimations, saveOperatorAnimations } from "./operator-asset-store.mjs";
import floorConfig from "./config/floor-recognition.json" with { type: "json" };
import nodeRecognitionConfig from "./config/node-recognition.json" with { type: "json" };

const CONFIG_URL = "config/map-constructions.json";
const woodsplitAfterimages = createWoodsplitAfterimages(spriteSurface);
const SPECIAL_MAPS_URL = "config/special-maps.json";
const SIDE_CONSTRUCTIONS_URL = "config/side-constructions.json";
const HUNTER_CONFIG_URL = "config/hunter.json";
const DEFAULT_GAME_MODE = 1;
const DEMO_EDITION = document.body.dataset.edition === "demo"
  || new URLSearchParams(location.search).get("edition") === "demo";
const SIDE_MEMORY_KEY = "lcb-assistant.side-construction-memory.v1";
const TREEHOLE_MEMORY_KEY = "lcb-assistant.treehole-construction-memory.v1";
const FLOOR_SESSION_MEMORY_KEY = DEMO_EDITION
  ? "lcb-assistant.demo-floor-session-memory.v1"
  : "lcb-assistant.floor-session-memory.v1";
const ASSET_MANIFEST_URL = "config/assets.json";
const DEFAULT_OPERATOR_ID = "华法琳_悠然假日_hd31";
const DEFAULT_OPERATOR_STORAGE_KEY = "lcb-assistant.default-operator.v1";
const HOVER_PREVIEW_DELAY_MS = 500;
const HOVER_PREVIEW_MIN_RECALC_MS = 1000;
const HOVER_PREVIEW_RANDOM_MS = 1800;
const HUNTER_SEGMENT_MS = 600;
const HUNTER_PORTAL_MS = 360;
const HUNTER_SPEED_STORAGE_KEY = "lcb-assistant.hunter-move-durations.v1";
const HUNTER_CONTROL_LABELS = Object.freeze({ auto: "自动", manual: "手动", "full-manual": "完全手动" });
const MANUAL_HUNTER_PLACEMENT_KEY = "lcb-assistant.manual-hunter-placement.v1";
const HUNTER_SPEED_MIN_MS = 100;
const HUNTER_SPEED_MAX_MS = 3000;
const SCREENSHOT_AUTO_SYNC_KEY = "lcb-assistant.screenshot-auto-sync.v1";
const HUNTER_PATH_VIEW_STORAGE_KEY = "lcb-assistant.hunter-path-view.v1";
const A3_MODEL_SCALE = 5;
// These slots keep the 260px source icons legible at the rendered map size.
const MAP_NODE_SIZE_SCALE = .8;
const NODE_ICON_SIZE = 98 * MAP_NODE_SIZE_SCALE;
const FINAL_ICON_SIZE = 114 * MAP_NODE_SIZE_SCALE;
const MAP_HUNTER_SCALE = .68;
const MAP_HUNTER_HIT_Y = -23;
const MARKER_ICON_SIZE = 98;
const PREVIEW_ICON_SIZE = 84;
const MAP_VIEWBOX_WIDTH = 900;
const MAP_VIEWBOX_HEIGHT = 510;
const S_PURSUIT_NODE_RADIUS = 66;
const S_PURSUIT_NODE_CONTACT_MARGIN = 18;
// Keep decoded media bounded.  A 1000x1000 WebM can consume hundreds of MB
// once Chromium has decoded its frames, so an unbounded hidden <video> cache
// quickly turns normal hunter switching into a renderer memory leak.
const HUNTER_PRELOAD_LIMIT = 6;
const MAP_EFFECT_LIMIT = 96;
const UNDO_HISTORY_LIMIT = 64;
const FLOOR_TRANSITION_DURATION_MS = 3250;
const FLOOR_TRANSITION_FADE_MS = 480;
const FLOOR_TRANSITION_HOLD_MS = FLOOR_TRANSITION_DURATION_MS - FLOOR_TRANSITION_FADE_MS;
const FLOOR_TRANSITION_TIPS_FALLBACK = [
  "同一层的地图构造不会改变；离开视野的节点会沿用已确认的记忆。",
  "主动选择曲折密道传送会消耗一次行动，踏入密道也会被送到另一端。",
  "追猎者可以利用曲折密道缩短路线，路径判断会考虑传送端点。",
  "低置信度识别优先沿用可靠记录；高置信度结果可以修正节点历史。",
  "行动力减少通常意味着玩家移动；行动力没变，也不代表玩家一定没动。",
  "希望的沃土以空节点为中心，影响半径会随难度在曼哈顿距离 2 与 3 之间变化。",
];
let floorTransitionTips = FLOOR_TRANSITION_TIPS_FALLBACK;
const ROMAN = ["I", "II", "III", "IV", "V", "VI"];
const NODE_OCR_LEXICON = [...new Set(nodeRecognitionConfig.templates
  .filter((item) => item.semanticType !== "empty")
  .map((item) => item.displayName))];
const svg = document.querySelector("#mapSvg");
const mapViewport = document.querySelector("#mapViewport");
let frozenNodePlayer = null;
let animationRecoveryTimer = null;
let mapCommandRegistry = null;
const commandHistory = [];
let commandHistoryIndex = 0;
let floorTransitionTimer = null;
let lastFloorTransitionTipIndex = -1;
const nodeMapCache = new WeakMap();
const adjacencyCache = new WeakMap();
const weightedAdjacencyCache = new WeakMap();
const hunterDistanceCache = new WeakMap();
let lorentzLaserTransition = null;
let lorentzLaserAnimationFrame = null;
const movingHunterUnits = new Set();
const state = { catalog: null, specialMaps: null, assets: null, floor: 3, constructionId: "3a", player: null, hunter: null, hunterUnits: [], hunterMemory: {}, hunterPortalSettled: {}, playerItems: [], artifactUsesRemaining: {}, lastPlayerPath: [], playerMoved: false, playerItemUse: null, mimicArtifact: "", artifactTurnReady: "", pendingArtifactChoice: null, gameMode: 0, hunterSleepUntil: 0, hunterSteps: 0, hunterPhase: 1, hunterMode: "01", hunterAnimation: "idle", hunterUnitAnimations: {}, hunterFacing: 1, hunterAnimating: false, hunterRenderPoint: null, hunterUnitRenderPoints: {}, hunterMotionFrame: null, hunterAnimationTimer: null, hunterPreload: new Map(), hunterPreloadContainer: null, hunterPreloadKey: "", hunterVideoSwitchToken: 0, hunterVideoSwitchTokens: {}, activeHunterId: "proto", operatorId: DEFAULT_OPERATOR_ID, operatorAnimation: "relax", operatorFacing: 1, operatorTimer: null, operatorIdleTimer: null, operatorHoldTimer: null, playerMotionFrame: null, ap: 8, apMax: 8, log: [], moving: false, undoStack: [], redoStack: [], markers: [], twistedLinks: [], mapEffects: [], areaEffect: { type: "weather-eye", level: 0, centerNodeId: null }, areaSelectMode: false, showHunterPath: false, showHoverHunterPath: false, hoverTimer: null, hoverPreviewNode: null, hoverPreviewPath: [], hoverPreviewUnits: [], hoverPreviewCache: null, hunterMoveReachable: [], dragType: null, twistMode: false, twistStart: null, hunterPreparation: true, hunterStarted: false, hunterPlacementMode: false, hunterPlacementHunterId: null, hunterPlacementPrevious: null, preparationByFloor: new Map(), recognition: { mode: "manual", monitoring: false, busy: false, selectedWindow: null, sourceImage: null, observation: null, cropMode: "auto", manualCrop: null, selectingCrop: false, cropStart: null, cropDraft: null, previewToken: 0, artifactMatcher: null, browserOrbMatcher: null, browserMaaMatcher: null, webApi: null, requestId: 0, cvRuntime: null } };
state.hunterPreparationDragUnitId = null;
state.sessionInitialized = false;
const S_COUNTDOWN_MUSIC_KEY = "lcb.intrusive-call.music.countdown";
const S_PURSUIT_SPEED_KEY = "lcb.intrusive-call.speed";
let sPursuitSpeed = S_PURSUIT_SPEED;
let sCountdownAudio = null;
let sCountdownMusicEnabled = true;
let hunterMusic;
const ARTIFACT_RANGE_LABELS = Object.freeze({
  "axis-2": "直线2格", "axis-3": "直线3格", "adjacent-8": "相邻8格", "nearby-12": "周围12格",
  "random-noncombat": "随机传送 · 优先未知的诡秘，其次非作战节点，最后林间空地", noncombat: "任意非作战节点", merchant: "任意行商节点", any: "任意节点",
  terminal: "险路终点/小径/恶敌", "row-or-column": "同行或同列", "nearby-12-combat": "周围12格作战节点", "incident-to-merchant": "不期而遇并转行商"
});
state.hunterCopy = null;
state.operatorLocalUrls = new Map();
const mapGridLayoutCache = new WeakMap();
const QUICK_SYNC_MODE_KEY = "lcb-assistant.quick-sync-mode.v1";
let savedQuickSyncMode = "clipboard";
try {
  if (localStorage.getItem(QUICK_SYNC_MODE_KEY) === "window") savedQuickSyncMode = "window";
} catch { /* Keep clipboard mode when storage is unavailable. */ }
Object.assign(state.recognition, {
  windowNodeEditRevision: 0,
  sourceImageKind: null,
  previewRaf: null,
  previewTimer: null,
  monitorToken: 0,
  monitorConnecting: false,
  monitorCropPreview: false,
  monitorGlobalShortcut: false,
  previewSurfaceActive: false,
  quickSyncMode: savedQuickSyncMode
});
state.gacha = { config: null, pendingResult: null, preselectedHunter: null, busy: false, timers: [], sequence: 0, animations: new Set(), visibilityTimer: null, revealedFloors: new Set() };
const VALID_UI_STYLES = ["rhine", "rhine-archival", "original", "dark", "blue"];
let uiStylePreference = "rhine";
let lastRenderedHunterKey = null;
let hunterRevealTimer = null;
try {
  const savedUiStyle = localStorage.getItem("lcb.ui-style");
  if (VALID_UI_STYLES.includes(savedUiStyle)) uiStylePreference = savedUiStyle;
} catch { /* Keep the default style when storage is unavailable. */ }
const FOLLOW_BOUNCE_KEY = "lcb.follow-bounce";
const followBounce = { actors: false, nodes: false, mapUi: false };
try {
  const saved = JSON.parse(localStorage.getItem(FOLLOW_BOUNCE_KEY));
  followBounce.actors = saved?.actors === true;
  followBounce.nodes = saved?.nodes === true;
  followBounce.mapUi = saved?.mapUi === true;
} catch { /* Keep bounce effects off when preferences are unavailable. */ }
let diceRollAnimationTimer = null;
state.hunterFloorMemory = new Map();
state.floorSessionMemory = new Map();
const saveSlots = createSaveSlots(DEMO_EDITION ? "demo" : "full");
let activeSave;
let saveTimer;
let showOnFirstVisit;
state.hunterLayerFloor = null;
state.hunterRates = null;
const $ = (selector) => document.querySelector(selector);
if (DEMO_EDITION) {
  $("#demoEditionLabel").hidden = false;
  document.title = $(".brand-lockup h1").textContent;
}
state.hunterMoveDurations = loadHunterMoveDurations();
try { state.manualHunterPlacement = localStorage.getItem(MANUAL_HUNTER_PLACEMENT_KEY) === "true"; } catch { state.manualHunterPlacement = false; }

function clampHunterSpeed(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return HUNTER_SEGMENT_MS;
  return Math.min(HUNTER_SPEED_MAX_MS, Math.max(HUNTER_SPEED_MIN_MS, Math.round(numeric / 50) * 50));
}
function loadHunterMoveDurations() {
  if (typeof localStorage === "undefined") return {};
  try {
    const parsed = JSON.parse(localStorage.getItem(HUNTER_SPEED_STORAGE_KEY) || "{}");
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return Object.fromEntries(Object.entries(parsed).map(([id, value]) => [id, clampHunterSpeed(value)]));
  }
  catch { return {}; }
}
function saveHunterMoveDurations() {
  if (typeof localStorage === "undefined") return;
  try { localStorage.setItem(HUNTER_SPEED_STORAGE_KEY, JSON.stringify(state.hunterMoveDurations)); }
  catch { /* local storage can be disabled in hardened/offline environments */ }
}
function loadHunterPathVisibility() {
  if (typeof localStorage === "undefined") return {};
  try {
    const parsed = JSON.parse(localStorage.getItem(HUNTER_PATH_VIEW_STORAGE_KEY) || "{}");
    return {
      showHunterPath: parsed.showHunterPath === true,
      showHoverHunterPath: parsed.showHoverHunterPath !== false,
    };
  } catch { return {}; }
}
function saveHunterPathVisibility() {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(HUNTER_PATH_VIEW_STORAGE_KEY, JSON.stringify({
      showHunterPath: state.showHunterPath,
      showHoverHunterPath: state.showHoverHunterPath,
    }));
  } catch { /* view preferences are optional */ }
}
function updateHunterPathMenuLabels() {
  const disabled = state.activeHunterId === "corpse";
  const hover = $("#hunterHoverPathMenu");
  if (hover) {
    hover.disabled = disabled || fullyManualControl();
    hover.textContent = `预示位置：${fullyManualControl() ? "完全手动已停用" : disabled ? "死士禁用" : state.showHoverHunterPath ? "显示" : "隐藏"}`;
  }
  const control = $("#showHoverHunterPath");
  if (control) {
    control.disabled = disabled || fullyManualControl();
    control.checked = !control.disabled && state.showHoverHunterPath;
  }
}
function updateHunterPreparationUi() {
  updateGameModeHunterCard();
  const actions = $("#hunterPrepActions");
  const safeFloor = state.floor === 1;
  const preparing = !safeFloor && state.hunterPreparation;
  $("#mapPhaseTitle").textContent = safeFloor ? "安全层" : preparing ? "准备阶段" : "作战阶段";
  const revealed = state.floor !== 1 && (!preparing || hunterPreparationRevealed());
  const inTreehole = state.activeMapLayer === "treehole";
  $("#hunterInfoDock").hidden = inTreehole || (preparing && !revealed);
  $("#hunterName").closest(".hunter-card").hidden = inTreehole || (preparing && !revealed);
  const tray = $("#hunterStagingTray");
  tray.hidden = !revealed;
  actions.hidden = !preparing;
  $("#mapBattleStatus").hidden = preparing;
  $("#hunterRound").parentElement.hidden = preparing || safeFloor;
  updateHunterStagingTray();
  const draw = $("#preparationHunterDrawButton");
  const start = $("#startHunterSession");
  const auto = $("#autoDistributeHunter");
  if (preparing) {
    draw.hidden = !gachaFloorPool().length;
    draw.disabled = state.gacha.busy;
    const hasPrimary = Boolean(state.hunter || state.hunterMemory.sPlacementPoint) || hunterCanStartWithoutPrimary(state.activeHunterId);
    const hasAllUnits = state.hunterUnits.filter((unit) => unit?.alive !== false).every((unit) => Boolean(unit.position));
    start.disabled = !revealed || !hasPrimary || !hasAllUnits;
    auto.disabled = !revealed || (state.activeHunterId !== "s" && hunterCanStartWithoutPrimary(state.activeHunterId));
  }
  const canPrompt = preparing && !inTreehole && !state.gacha.busy && !$("#hunterGachaDialog").open;
  const needsPlacement = canPrompt && revealed && start.disabled;
  draw.toggleAttribute("data-hunter-input", canPrompt && !revealed && !draw.hidden);
  start.toggleAttribute("data-hunter-input", canPrompt && !start.disabled);
  auto.toggleAttribute("data-hunter-input", needsPlacement && !auto.disabled);
  tray.toggleAttribute("data-hunter-input", needsPlacement && tray.childElementCount > 0);
}
function updateGameModeHunterCard() {
  const card = $("#gameModeHunterCard");
  const select = $("#gameModeHunterSelect");
  if (!card || !select) return;
  const pool = gachaRecruitmentPool();
  const visible = state.gameMode === 1 && state.hunterPreparation && state.floor !== 1 && pool.length > 0;
  card.hidden = !visible;
  if (!visible) return;

  const optionsKey = `${state.floor}:${pool.map((hunter) => hunter.id).join(",")}`;
  if (select.dataset.optionsKey !== optionsKey) {
    const previous = select.value;
    select.replaceChildren(...pool.map((hunter) => new Option(hunterDisplayName(hunter), hunter.id)));
    select.dataset.optionsKey = optionsKey;
    select.value = pool.some((hunter) => hunter.id === previous) ? previous : pool[0].id;
  }

  const lock = state.gacha.preselectedHunter;
  const status = $("#gameModeHunterStatus");
  if (status) status.textContent = lock?.floor === state.floor
    ? `已确认：${hunterDisplayName(hunterDefinition(lock.id))}。左侧抽取将固定为该追猎者。`
    : "确认后，左侧抽取将锁定该追猎者。";
  $("#confirmGameModeHunter").disabled = !pool.some((hunter) => hunter.id === select.value);
}
function confirmGameModeHunter() {
  if (state.gameMode !== 1 || !state.hunterPreparation) return false;
  const id = $("#gameModeHunterSelect")?.value;
  if (!gachaRecruitmentPool().some((hunter) => hunter.id === id)) return false;
  state.gacha.preselectedHunter = { floor: state.floor, id };
  updateGameModeHunterCard();
  setDebugStatus(`${hunterDisplayName(hunterDefinition(id))} 已锁定为本层抽取结果。`);
  return true;
}
function setGameMode(mode) {
  if (mode !== 0 && mode !== 1) return false;
  const leavingDebug = state.gameMode === 1 && mode === 0;
  state.gameMode = mode;
  document.querySelectorAll("[data-gamemode-debug]").forEach(button => { button.hidden = mode !== 1; });
  if (leavingDebug) {
    if (state.debugMode) setNodeDebugMode(false);
    else closeNodeContextMenu();
    $("#mapDebugToolsDialog").close();
    state.dragType = null;
    state.twistMode = false;
    state.twistStart = null;
    $("#twistModeButton").classList.remove("active");
    updateMapSelectionPrompt();
  }
  positionOpenAppMenu();
  updateRecognitionDebugUi();
  if (state.recognition.observation) renderRecognitionObservation();
  if (state.recognition.sourceImage) drawRecognitionPreview();
  if (mode === 0) {
    state.gacha.preselectedHunter = null;
    $("#counterDrawChoice").value = "";
  }
  updateHunterPreparationUi();
  updateCounterControls();
  return true;
}
function hunterCanStartWithoutPrimary(hunterId = state.activeHunterId) {
  return ["s", "lorentz", "a3", "a4", "summoner", "black-snake", "terminal", "b6", "death-will"].includes(hunterId);
}
function canStageHunterPieces() {
  return state.hunterPreparation && state.floor !== 1 && state.activeMapLayer === "main"
    && hunterPreparationRevealed()
    && (state.activeHunterId === "s" || !hunterCanStartWithoutPrimary())
    && !createHunter(state.activeHunterId).offMapExample;
}
let stagingDragImage = null;
function clearStagingDragImage() {
  stagingDragImage?.remove();
  stagingDragImage = null;
}
function hunterStagingViewBox(video) {
  if (!video) return [-32, -32, 64, 64];
  const definition = hunterUnitDefinition(video.dataset.unitId);
  const asset = definition?.animations?.[video.dataset.animation];
  return hunterSpriteViewBox(definition, asset, video.classList.contains("hunter-facing-left"));
}
function hunterSpriteViewBox(definition, asset, facingLeft) {
  // The union of the alpha bounds across the idle loop is stored in source pixels.
  // Fit that rectangle inside the same bottom-aligned 160-unit video used on the map.
  const [width, height, left, top, right, bottom] = asset?.stagingBounds || [160, 160, 0, 0, 160, 160];
  const pixelScale = 160 * (asset?.outlineProcessed ? hunterSpriteScale(asset) : 1) / Math.max(width, height);
  const ground = hunterGroundOffset(definition, asset);
  const x = facingLeft ? width / 2 - right : left - width / 2;
  const padding = 5;
  return [
    (x * pixelScale + (facingLeft ? ground.x : -ground.x)) * MAP_HUNTER_SCALE - padding,
    (36 + ground.y + (top - height) * pixelScale) * MAP_HUNTER_SCALE - padding,
    (right - left) * pixelScale * MAP_HUNTER_SCALE + 2 * padding,
    (bottom - top) * pixelScale * MAP_HUNTER_SCALE + 2 * padding,
  ];
}
function setStagingDragImage(event, button) {
  clearStagingDragImage();
  // Copy the checked RGBA frame. Chromium's default drag snapshot can include
  // the opaque compositor backing of an embedded video.
  const video = button.querySelector("video");
  const painted = spriteSurface(video);
  const buttonBox = button.getBoundingClientRect();
  const tokenBox = button.querySelector("svg").getBoundingClientRect();
  const videoBox = video?.getBoundingClientRect();
  const ready = Boolean(painted && video?.readyState >= 2);
  const bounds = ready ? [buttonBox, tokenBox, videoBox] : [buttonBox, tokenBox];
  const left = Math.min(...bounds.map((box) => box.left));
  const top = Math.min(...bounds.map((box) => box.top));
  const right = Math.max(...bounds.map((box) => box.right));
  const bottom = Math.max(...bounds.map((box) => box.bottom));
  const canvas = document.createElement("canvas");
  canvas.className = "staging-drag-image";
  canvas.width = Math.max(1, Math.ceil(right - left));
  canvas.height = Math.max(1, Math.ceil(bottom - top));
  const context = canvas.getContext("2d");
  if (ready) {
    context.translate(videoBox.left - left + videoBox.width / 2, videoBox.bottom - top);
    if (video.classList.contains("hunter-facing-left")) context.scale(-1, 1);
    context.drawImage(painted, -videoBox.width / 2, -videoBox.height, videoBox.width, videoBox.height);
  } else {
    // A drag before the first decoded frame still needs a transparent preview.
    context.fillStyle = "#fff3ce";
    context.font = "36px sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText("✦", canvas.width / 2, canvas.height / 2);
  }
  document.body.append(canvas);
  stagingDragImage = canvas;
  event.dataTransfer.setDragImage(canvas,
    Math.max(0, Math.min(canvas.width, Math.round(event.clientX - left))),
    Math.max(0, Math.min(canvas.height, Math.round(event.clientY - top))));
}
function updateHunterStagingTray() {
  const tray = $("#hunterStagingTray");
  if (!tray) return;
  const hidden = state.hunterPreparation && !hunterPreparationRevealed();
  tray.hidden = hidden;
  const units = hidden || !canStageHunterPieces() ? [] : [
    ...(!state.hunter && !state.hunterMemory.sPlacementPoint ? [{ unitId: "primary", hunterId: state.activeHunterId }] : []),
    ...state.hunterUnits.filter((unit) => unit.alive !== false && !unit.position),
  ];
  const key = `${state.floor}:${state.constructionId}:${state.activeHunterId}:${units.map((unit) => unit.unitId).join(",")}`;
  if (tray.dataset.renderKey === key) return;
  tray.querySelectorAll("video").forEach(disposeVideoElement);
  tray.replaceChildren(); tray.dataset.renderKey = key;
  let widest = 0;
  for (const [index, unit] of units.entries()) {
    const button = document.createElement("button");
    button.type = "button"; button.draggable = true; button.className = "staging-token";
    button.dataset.stagingUnit = unit.unitId;
    button.setAttribute("aria-label", `部署${hunterDisplayName()}${units.length > 1 ? ` · 棋子 ${index + 1}` : ""}`);
    button.innerHTML = `<svg aria-hidden="true">${hunterAnimationMarkup({ x: 0, y: 0 }, unit.unitId)}</svg>`;
    const frame = button.querySelector("svg");
    const bounds = hunterStagingViewBox(frame.querySelector("video"));
    frame.setAttribute("viewBox", bounds.join(" "));
    widest = Math.max(widest, bounds[2]);
    if (units.length > 1) {
      const indexLabel = document.createElement("span");
      indexLabel.className = "staging-unit-index";
      indexLabel.setAttribute("aria-hidden", "true");
      indexLabel.textContent = String(index + 1);
      button.append(indexLabel);
    }
    button.addEventListener("click", () => {
      state.preparationSelectedUnitId = unit.unitId;
      for (const token of tray.children) token.classList.toggle("is-selected", token === button);
      updateMapSelectionPrompt();
      setDebugStatus("点击地图节点部署所选棋子，也可拖动棋子到节点。");
    });
    button.addEventListener("dragstart", (event) => {
      state.preparationSelectedUnitId = unit.unitId;
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("application/x-lcb-hunter", unit.unitId);
      setStagingDragImage(event, button);
    });
    button.addEventListener("dragend", clearStagingDragImage);
    tray.append(button);
    button.querySelectorAll("video").forEach((video) => { video.loop = true; video.playbackRate = hunterPlaybackRateForUnit(video.dataset.unitId || "primary"); video.play?.().catch(() => {}); });
  }
  tray.dataset.modelWidth = widest;
  syncHunterStagingScale();
}
function hunterPreparationRevealed() {
  return state.floor === 6 || state.gacha.revealedFloors.has(Number(state.floor));
}
function syncHunterStagingScale() {
  const tray = $("#hunterStagingTray");
  if (!tray || !svg) return;
  const stack = tray.parentElement;
  const rail = stack.parentElement;
  const layout = rail.parentElement;
  const width = Number(tray.dataset.modelWidth || 0);
  const inset = tray.childElementCount > 1
    ? "calc(2 * (var(--staging-side-padding) + var(--staging-index-width)) + 2px)"
    : "calc(2 * var(--staging-side-padding) + 2px)";
  const matrix = svg.getScreenCTM();
  if (!matrix) return;
  // Use the map's actual SVG scale, including its letterboxing, for both trays
  // and deployed units. The viewBox alone does not describe the screen size.
  const scale = Math.hypot(matrix.a, matrix.b);
  if (!scale) return;
  const share = width / (svg.viewBox.baseVal.width + width);
  layout.style.setProperty("--staging-width-share", share);
  layout.style.setProperty("--staging-width-inset", width ? `calc(${1 - share} * ${inset})` : "0px");
  layoutMapNodeLabels(scale);
  const heights = [];
  for (const token of tray.children) {
    const box = token.querySelector("svg").viewBox.baseVal;
    const height = box.height * scale;
    token.style.setProperty("--staging-width", `${box.width * scale}px`);
    token.style.setProperty("--staging-height", `${height}px`);
    heights.push(`max(var(--staging-min-row), ${height}px)`);
  }
  const naturalHeight = heights.length
    ? `calc(${heights.join(" + ")} + 2 * var(--staging-padding) + ${heights.length - 1} * var(--staging-gap))`
    : "0px";
  stack.style.setProperty("--staging-natural-height", naturalHeight);
}
function layoutMapNodeLabels(scale) {
  const legend = $("#mapNodeLegend");
  const list = $("#mapNodeLegendList");
  const labels = [...svg.querySelectorAll(".node-label[data-label-node]")];
  const numbered = scale < .5;
  legend.hidden = !numbered || !labels.length;
  if (!labels.length) { list.replaceChildren(); return; }
  if (labels[0].dataset.numbered === String(numbered)) return;
  labels[0].dataset.numbered = String(numbered);
  labels.forEach((label, index) => {
    label.textContent = numbered ? String(index + 1) : label.dataset.labelName;
  });
  list.replaceChildren(...(numbered ? labels.map((label, index) => {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.legendNode = label.dataset.labelNode;
    button.textContent = `${index + 1} · ${label.dataset.labelName}`;
    item.append(button);
    return item;
  }) : []));
}
function hunterPreparationOriginPoint(unitId = "primary") {
  const units = (state.hunterUnits || []).filter((unit) => unit?.alive !== false);
  const unitIds = ["primary", ...units.map((unit) => unit.unitId)];
  const index = Math.max(0, unitIds.indexOf(unitId));
  // Off-canvas fallback; unplaced pieces are rendered by the side-rail tray.
  return { x: -200, y: 220 + index * 80 };
}
function sPursuitOffscreenSpawn(playerPoint) {
  prepareMapViewport();
  const viewport = mapViewport.getBoundingClientRect();
  if (!viewport.width || !viewport.height) return null;
  const toMap = (x, y) => mapPointFromPointer({ clientX: x, clientY: y });
  const topLeft = toMap(viewport.left - 2, viewport.top);
  const bottomRight = toMap(viewport.right + 2, viewport.bottom);
  if (!topLeft || !bottomRight) return null;
  const halfHand = S_HAND_SIZE / 2;
  const left = topLeft.x - halfHand;
  const right = bottomRight.x + halfHand;
  return farthestMapNode([
    { point: { x: left, y: topLeft.y } },
    { point: { x: left, y: bottomRight.y } },
    { point: { x: right, y: topLeft.y } },
    { point: { x: right, y: bottomRight.y } },
  ], playerPoint)?.point || null;
}
function autoDistributeHunter() {
  if (!state.hunterPreparation || state.floor === 1 || !hunterPreparationRevealed()) return false;
  if (state.activeHunterId === "b6") return false;
  const map = currentConstruction();
  if (state.activeHunterId === "s") {
    return placeFreeHunterAtPoint(sPursuitOffscreenSpawn(currentSPursuitPlayerFoot(map)), { automatic: true });
  }
  const distances = hunterDistances(state.player, map);
  const candidate = hunterSpawnPosition(state.activeHunterId, map)
    || (state.activeHunterId === "c5" ? state.player : null)
    || [...map.nodes].filter((node) => node.id !== state.player)
      .sort((first, second) => Number(distances.get(second.id) || 0) - Number(distances.get(first.id) || 0))[0]?.id;
  if (!candidate || !placeHunterAtNode(candidate, { keepPreparation: true, automatic: true })) return false;
  if (state.activeHunterId === "c5") {
    setDebugStatus("杰斯顿已部署到玩家所在节点。");
    return true;
  }
  if (state.activeHunterId === "ama10") {
    setDebugStatus(`已将${hunterDisplayName()}自动部署到距玩家最近的节点。`);
    return true;
  }
  setDebugStatus(state.activeHunterId === "proto" && map.protoSpawnNodes
    ? "已按当前构造部署三只猎犬。"
    : `已将${hunterDisplayName()}自动分布到最优远端区域。`);
  return true;
}
function beginHunterSession() {
  if (!state.hunterPreparation || !hunterPreparationRevealed()
    || (!state.hunter && !state.hunterMemory.sPlacementPoint && !hunterCanStartWithoutPrimary())
    || state.hunterUnits.some((unit) => unit?.alive !== false && !unit.position)) return false;
  state.hunterPreparation = false;
  state.hunterStarted = true;
  if (state.activeHunterId === "c5") state.hunter = state.player;
  if (state.activeHunterId === "death-will") state.hunter = hunterSpawnPosition("death-will");
  if (state.activeHunterId === "lorentz") {
    state.hunter = lorentzNodeIdForMap(hunterTurnMap());
    state.hunterMemory = freshHunterMemory();
  }
  state.preparationByFloor.set(Number(state.floor), { hunter: state.hunter, activeHunterId: state.activeHunterId });
  updateHunterPreparationUi();
  addLog(`追猎正式开始：${hunterDisplayName()} 已进入地图。`, "good");
  drawMap();
  startA2OpeningAnimation();
  if (state.activeHunterId === "ama10" && !fullyManualControl()) {
    if (state.hunterControlMode === "manual") {
      state.manualHunterTurn = "hunter";
      setDebugStatus("轮到 AMa-10 先手移动：点击地图选择目标，或按追猎规则自动行动。");
      updateTurnIndicator();
    } else {
      advanceHunter();
    }
  }
  return true;
}
Object.assign(state, { showHoverHunterPath: true }, loadHunterPathVisibility());
function hunterMoveDuration(hunterId = state.activeHunterId) {
  const configuredDuration = clampHunterSpeed(state.hunterMoveDurations?.[hunterId] ?? HUNTER_SEGMENT_MS);
  return hunterId === "knight" ? Math.round(configuredDuration * 1.12) : configuredDuration;
}
function updateHunterSpeedControl() {
  const duration = hunterMoveDuration();
  const range = $("#hunterMoveSpeed"); const number = $("#hunterMoveSpeedNumber"); const readout = $("#hunterSpeedReadout");
  if (range) range.value = String(duration);
  if (number) number.value = String(duration);
  if (readout) readout.textContent = `${duration} ms/格 · 平均 ${Math.round(1000 / duration * 10) / 10} 格/秒`;
}
function setHunterMoveDuration(value, { announce = false } = {}) {
  const duration = clampHunterSpeed(value);
  state.hunterMoveDurations[state.activeHunterId] = duration;
  saveHunterMoveDurations();
  updateHunterSpeedControl();
  if (announce) setDebugStatus(`${hunterDisplayName()} 的移动动画速度已设置为 ${duration} ms/格。`);
}

// C-2 advances once for every two successful player movement actions. These
// counters are kept at the application layer because the hunter rule module
// only plans a single hunter action at a time.
state.hoverPreviewBlinkTimer = null;
state.sidePursuitTimer = null;
state.hoverPreviewAssumedPlayer = null;
state.auxiliaryPlayerMoveKey = null;
state.c2PlayerSteps = 0;
state.pendingHunterAdvances = 0;
state.hunterUnitFacings = {};
state.hunterAnimationSequenceToken = 0;
state.layerMotionFrames = new Map();
state.layerMotionTokens = new Map();
state.sideConstructionIdByFloor ||= {};
state.treeholeConstructionIdByFloor ||= {};
state.sideRuntimeByMap = Object.create(null);
state.treeholeRuntimeByMap = Object.create(null);
state.countermeasures = createCountermeasures();
state.counterVisit = null;
state.counterSlot = null;
state.counterPlacement = false;
state.counterWaterAim = null;
state.counterMessage = "";
state.counterDrawAnimation = true;
state.counterFlashEnabled = true;
const COUNTER_DRAW_ANIMATION_KEY = "lcb.counter-draw-animation";
const COUNTER_FLASH_KEY = "lcb.counter-flash";
const counterFlashOverlay = $("#counterFlashOverlay");
const counterFlash = createCounterFlash(counterFlashOverlay, svg);
const counterMineLayer = $("#counterMineLayer");
const counterAimLayer = $("#counterAimLayer");
const counterWaterAim = $("#counterWaterAim");
const COUNTER_AIM_DIRECTIONS = {
  up: { angle: 0, label: "上" },
  right: { angle: 90, label: "右" },
  down: { angle: 180, label: "下" },
  left: { angle: 270, label: "左" },
};
const counterMineEffects = createCounterMineEffects(counterMineLayer);
const counterYuEffects = createCounterYuEffects(counterMineLayer);
const counterPlacementEffects = createCounterPlacementEffects(counterMineLayer);
let counterDrawMotion = null;
let counterDrawHideTimer = null;
const pendingCounterMineEffects = [];
const operatorGroundAnchors = new WeakMap();
const OPERATOR_SIZE = 122;
const OPERATOR_HIT_Y = 23;
const TOTEM_ANIMATION_MS = 1800;
let totemActivation = null;
let totemActivationTimer = null;
let pendingTotemImpact = null;

function counterMaps() {
  if (!state.catalog) return [];
  const main = currentConstruction();
  const side = currentSideConstruction();
  const tree = currentTreeholeConstruction();
  return [
    { layer: "main", map: main, pointAt: (node) => nodePoint(node, main), visible: state.activeMapLayer !== "treehole" },
    { layer: "ember", map: side, pointAt: (node) => sideNodePoint(node, side), visible: state.activeMapLayer !== "treehole" && state.sideVisible },
    { layer: "treehole", map: tree, pointAt: (node) => treeholeNodePoint(node, tree), visible: state.activeMapLayer === "treehole" },
  ].filter(({ map }) => map).map((entry) => ({ ...entry, key: `${entry.layer}:${mapLayerKey(entry.map)}` }));
}

function counterMapForNode(nodeId, maps = counterMaps()) {
  for (const entry of maps) {
    const node = entry.map.nodes.find((candidate) => candidate.id === nodeId);
    if (node) return { ...entry, node };
  }
  return null;
}

function counterNodeLabel({ layer, map, node }, target = node) {
  if (layer === "main") return nodeLabel(target);
  return `${layer === "ember" ? "余烬" : "树洞"} · ${map.id} · r${target.row} · c${target.column}`;
}

function counterUnitKey(unitId) {
  if (unitId === "player") return "player";
  return unitId === "ember-dog"
    ? `ember:${mapLayerKey(currentSideConstruction())}:dog`
    : `${mapLayerKey(currentConstruction())}:${state.activeHunterId}:${unitId}`;
}

function clearMainHunterCounterStuns(hunterId = state.activeHunterId) {
  const prefix = `${mapLayerKey(currentConstruction())}:${hunterId}:`;
  for (const key of Object.keys(state.countermeasures.stuns)) {
    if (key.startsWith(prefix)) delete state.countermeasures.stuns[key];
  }
}

function hunterCounterStun(unitId) {
  if (intrusiveCallRevealed()) return 0;
  return counterHunterStun(state.countermeasures, counterUnitKey(unitId));
}

function hunterTurnOwner() {
  return state.activeHunterId === "c3" ? state.hunterMemory.enragedUnit || "primary" : "primary";
}

function stunnedHunterUnits(units = hunterUnitsSnapshot()) {
  return new Set([hunterTurnOwner(), ...units.map(({ unitId }) => unitId)].filter((id) => hunterCounterStun(id)));
}

function settleHunterStuns(stunnedUnits) {
  for (const id of stunnedUnits) skipStunnedHunterTurn(state.countermeasures, counterUnitKey(id));
}

function syncStunHalo(token, turns, point) {
  if (!token) return;
  let halo = token.querySelector(":scope > .counter-stun-halo");
  if (!turns) { halo?.remove(); return; }
  if (!halo) {
    token.insertAdjacentHTML("beforeend", `<foreignObject class="counter-stun-halo" width="48" height="23" aria-hidden="true">
      <div xmlns="http://www.w3.org/1999/xhtml" class="counter-stun-orbit"><i></i><i></i><i></i></div>
    </foreignObject>`);
    halo = token.lastElementChild;
    // Keep the orbit's phase when a full map redraw replaces the token.
    halo.querySelector(".counter-stun-orbit").style.setProperty("--stun-phase", `-${performance.now() % 1250}ms`);
  }
  halo.setAttribute("x", point.x - 24);
  halo.setAttribute("y", point.y - 11.5);
}

function clearTotemActivation() {
  window.clearTimeout(totemActivationTimer);
  totemActivation?.remove();
  totemActivation = null;
}

function playTotemActivation() {
  clearTotemActivation();
  totemActivation = document.createElementNS(svg.namespaceURI, "image");
  totemActivation.classList.add("counter-totem-fx");
  totemActivation.setAttribute("width", "92");
  totemActivation.setAttribute("height", "92");
  totemActivation.setAttribute("aria-hidden", "true");
  const image = totemActivation;
  image.addEventListener("load", () => {
    if (totemActivation !== image) return;
    window.clearTimeout(totemActivationTimer);
    totemActivationTimer = window.setTimeout(clearTotemActivation, TOTEM_ANIMATION_MS);
  }, { once: true });
  image.addEventListener("error", () => { if (totemActivation === image) clearTotemActivation(); }, { once: true });
  image.setAttribute("href", "assets/player-tools/totem-activate.webp");
  totemActivationTimer = window.setTimeout(clearTotemActivation, 2 * TOTEM_ANIMATION_MS);
}

function syncPlayerCounterEffects() {
  const token = svg.querySelector("[data-player-token], .side-player-token, .treehole-player-token");
  if (!token) return;
  const hit = token.querySelector("[data-actor-context='player']");
  if (!hit) return;
  const foot = { x: Number(hit.getAttribute("cx")), y: Number(hit.dataset.operatorGroundY) };
  const video = token.querySelector(".operator-video-active, .operator-video");
  const head = foot.y + Number(video?.dataset.operatorHead ?? -63);
  syncStunHalo(token, hunterCounterStun("player"), { x: foot.x, y: head - 8 });
  const protectedNow = !pendingTotemImpact && !intrusiveCallRevealed() && counterProtectionActive(state.countermeasures);
  token.classList.toggle("counter-protected", protectedNow);
  let aura = token.querySelector(":scope > .counter-totem-aura");
  if (protectedNow) {
    if (!aura) {
      aura = document.createElementNS(svg.namespaceURI, "ellipse");
      aura.setAttribute("class", "counter-totem-aura");
      aura.setAttribute("aria-hidden", "true");
      aura.setAttribute("rx", "21");
      aura.setAttribute("ry", "7");
      token.prepend(aura);
    }
    aura.setAttribute("cx", foot.x);
    aura.setAttribute("cy", foot.y);
    if (totemActivation) {
      totemActivation.setAttribute("x", foot.x - 42);
      totemActivation.setAttribute("y", head - 88);
      if (totemActivation.parentNode !== token) token.append(totemActivation);
    }
  } else {
    aura?.remove();
    if (totemActivation) clearTotemActivation();
  }
}

function syncHunterCounterMarkers() {
  syncPlayerCounterEffects();
  const markedUnits = new Set(intrusiveCallRevealed() ? [] : Object.values(state.countermeasures.milletFields || {})
    .flatMap((fields) => fields.map(({ armedBy }) => armedBy)).filter(Boolean));
  for (const token of svg.querySelectorAll(".hunter-token[data-hunter-unit]")) {
    const unitId = token.dataset.hunterUnit;
    const turns = hunterCounterStun(unitId);
    const marked = markedUnits.has(unitId);
    let point = { x: 0, y: -30 };
    if (turns && token.classList.contains("hunter-s-pursuit")) {
      point = { x: 0, y: -89 };
    } else if (turns || marked) {
      const definition = hunterUnitDefinition(unitId);
      const video = token.querySelector(".hunter-video");
      const clip = definition?.animations?.[video?.dataset.animation];
      const asset = clip?.stagingBounds ? clip : definition?.animations?.idle;
      if (asset?.stagingBounds) {
        const [, top] = hunterSpriteViewBox(definition, asset, hunterFacingForUnit(unitId) < 0);
        point.y = top - 7;
      }
    }
    syncStunHalo(token, turns, point);
    let sprout = token.querySelector(":scope > .counter-millet-sprout");
    if (!marked) { sprout?.remove(); continue; }
    if (!sprout) {
      token.insertAdjacentHTML("beforeend", `<g class="counter-millet-sprout" role="img" aria-label="黍泡泡标记">
        <path d="M0 5V-1" class="counter-millet-stem"/>
        <path d="M0 0C-5 1-9-2-9-7C-4-8 0-5 0 0Z" class="counter-millet-leaf-left"/>
        <path d="M0 0C0-6 4-9 9-10C10-5 6-1 0 0Z" class="counter-millet-leaf-right"/>
      </g>`);
      sprout = token.lastElementChild;
    }
    sprout.setAttribute("transform", `translate(${point.x + (turns ? 23 : 0)} ${point.y - 4})`);
  }
}

function counterTargets(entry) {
  const targets = hunterUnitsSnapshot();
  if (state.hunterStarted && state.floor !== 1 && !state.hunter
    && !(state.activeHunterId === "c3" && state.hunterMemory.enragedUnit === "c3-second")) {
    targets.push({ unitId: "primary" });
  }
  const dog = state.sideVisible || entry.layer === "ember" ? sideRuntime()?.hunter : null;
  if (dog) targets.push({ unitId: "ember-dog", position: dog });
  return targets;
}

function playerActionBlocked() {
  return !state.sessionInitialized || mapActionInProgress() || state.pendingArtifactChoice
    || state.hunterMemory.b4ChallengePending || state.hunterMemory.itemDemandPending || state.hunterMemory.fangItemDemandPending
    || hunterCounterStun("player") > 0;
}

function canTakePlayerAction() {
  return !playerActionBlocked() && !state.hunterPreparation && (state.floor === 1 || state.hunterStarted)
    && !state.hunterPlacementMode && !(state.hunterControlMode === "manual" && state.manualHunterTurn === "hunter")
    && (fullyManualControl() || !mimicMovePending());
}

function counterPlayerCanAct() {
  return !intrusiveCallRevealed() && canTakePlayerAction();
}

function setCounterMessage(message) {
  state.counterMessage = message;
  updateCounterControls();
}

function updateCounterControls() {
  const slots = $("#counterSlots");
  if (!slots) return;
  const counter = state.countermeasures;
  const intrusion = intrusiveCallRevealed();
  const intrusionHint = "侵入式调用期间，道具与加工品停用。";
  const locked = intrusion || playerActionBlocked();
  const canUse = counterPlayerCanAct();
  slots.toggleAttribute("data-counter-drag-enabled", canUse && !state.counterWaterAim);
  const selected = state.counterSlot;
  const activeItem = counter.slots[selected];
  const full = !counter.slots.includes(null);
  const forced = COUNTER_ITEMS[counterDrawChoice()];
  const draw = $("#drawCounterItem");
  draw.disabled = locked || full;
  draw.title = intrusion ? intrusionHint : full ? "栏位已满，请先丢弃或使用一件道具。"
    : forced ? `直接获得${forced.name}，不消耗道具池库存。` : "空气 30%，其余 70% 从有限道具池抽取";
  const intrusivePortrait = intrusivePortraitUrl();
  const key = JSON.stringify([counter.slots, selected, intrusion, intrusivePortrait]);
  if (slots.dataset.contents !== key) {
    const focused = slots.contains(document.activeElement) ? document.activeElement.dataset.counterSlot : null;
    slots.dataset.contents = key;
    slots.innerHTML = counter.slots.map((id, index) => {
      const item = COUNTER_ITEMS[id];
      const content = intrusivePortrait
        ? `<img class="counter-slot-portrait" src="${escapeHtml(intrusivePortrait)}" alt="" draggable="false">`
        : `<span class="counter-icon counter-icon-${id || "empty"}" aria-hidden="true">${id ? "" : "·"}</span>`;
      const itemAttributes = intrusion || !item ? " disabled" : ` title="${item.hint}"${id !== "totem" ? " data-counter-draggable" : ""}`;
      return `<button class="counter-slot${intrusivePortrait ? " has-intrusive-portrait" : ""}" type="button" data-counter-slot="${index}" aria-pressed="${index === selected}" aria-label="第 ${index + 1} 格${item ? ` · ${item.name}` : ""}"${itemAttributes}>${content}</button>`;
    }).join("");
    if (focused !== null) slots.querySelector(`[data-counter-slot="${focused}"]`)?.focus({ preventScroll: true });
  }
  const actions = $("#counterActions");
  actions.hidden = intrusion || !activeItem || Boolean(state.counterWaterAim);
  const use = $("#useCounterItem");
  use.hidden = activeItem === "totem";
  use.disabled = !canUse;
  use.textContent = activeItem && COUNTER_ITEMS[activeItem]?.placement
    ? (state.counterPlacement ? "取消选点" : "选择放置点")
    : activeItem === "flash" ? "投掷闪光弹" : "使用道具";
  $("#discardCounterItem").disabled = locked;
  const protection = !intrusion && counterProtectionActive(counter) ? `图腾守护 · 余 ${Math.max(0, counter.protectedThrough - counter.playerRound)} 回合` : "";
  const entry = counterMaps().find(({ layer }) => layer === state.activeMapLayer);
  const stunnedTargets = entry ? counterTargets(entry).filter(({ unitId }) => hunterCounterStun(unitId)) : [];
  const remaining = stunnedTargets.map(({ unitId }) => hunterCounterStun(unitId));
  const hunterStatus = remaining.length ? `${remaining.length} 个追猎者眩晕 · 最长 ${Math.max(...remaining)} 回合` : "";
  const playerStunned = hunterCounterStun("player") ? "玩家被地雷眩晕 · 1 回合" : "";
  const conditions = [protection, hunterStatus, playerStunned].filter(Boolean);
  const poolLeft = Object.values(counter.pool || {}).reduce((sum, count) => sum + count, 0);
  const hint = intrusion ? intrusionHint : state.counterPlacement ? (state.counterMessage || "选择本地图上的放置节点，按 Esc 取消。")
    : state.counterMessage || (full ? "栏位已满，先丢弃或使用一件。" : activeItem ? COUNTER_ITEMS[activeItem].hint : `抽取概率：空气 30% · 有限道具池剩余 ${poolLeft} 件`);
  const message = [...conditions, hint].join("。");
  const status = $("#counterStatus");
  if (status && status.textContent !== message) status.textContent = message;
  svg.classList.toggle("counter-placing", state.counterPlacement);
  syncHunterCounterMarkers();
}

function milletPlotMarkup(entry, node, armed) {
  const { x, y } = entry.pointAt(node);
  const standingY = y - 2;
  return `<g class="counter-field-marker counter-field-millet${armed ? " is-millet-armed" : ""}" data-counter-millet="${escapeHtml(node.id)}" transform="translate(${x} ${y})">
    <image class="counter-millet-bubble" href="assets/player-tools/millet.png" x="-23" y="${standingY - y - 46}" width="46" height="46" preserveAspectRatio="xMidYMid meet"/>
  </g>`;
}

function counterMineMarkup({ x, y }, nodeId) {
  const nodeAttribute = nodeId ? ` data-counter-mine="${escapeHtml(nodeId)}"` : "";
  return `<image${nodeAttribute} href="assets/player-tools/mine.png" x="${x - 14}" y="${y - 15}" width="28" height="30"/>`;
}

function counterDropPreviewMarkup(item, { entry, occupant }) {
  if (item === "millet") return milletPlotMarkup(entry, entry.node, Boolean(occupant));
  const point = entry.pointAt(entry.node);
  if (item === "mine") return counterMineMarkup(point);
  if (item === "instinct" || item === "water") {
    const anchorY = point.y - (item === "water" ? 16 : 0);
    return `<image href="assets/player-tools/${item}.png" ${counterPlacementSpriteBox(item)} transform="translate(${point.x} ${anchorY})"/>`;
  }
  return `<image href="assets/player-tools/${item}.png" x="${point.x - 13}" y="${point.y - 20}" width="26" height="26"/>`;
}

let threeTwoFiveSequence = 0;
let threeTwoFiveRainTimer = 0;
function advanceThreeTwoFiveEasterEgg(floor) {
  if (floor === 3) {
    threeTwoFiveSequence = 1;
    return;
  }
  if (floor === 2 && threeTwoFiveSequence === 1) {
    threeTwoFiveSequence = 2;
    return;
  }
  if (floor === 5 && threeTwoFiveSequence === 2) {
    threeTwoFiveSequence = 0;
    showThreeTwoFiveRain();
    return;
  }
  threeTwoFiveSequence = 0;
}
function showThreeTwoFiveRain() {
  const rain = $("#threeTwoFiveRain");
  if (!rain) return;
  window.clearTimeout(threeTwoFiveRainTimer);
  rain.innerHTML = Array.from({ length: 90 }, () => {
    const left = Math.random() * 100;
    const delay = Math.random() * 1.8;
    const duration = 2.4 + Math.random() * 1.4;
    const size = 16 + Math.random() * 24;
    const drift = (Math.random() - .5) * 180;
    return `<span style="--rain-left:${left}%;--rain-delay:${delay}s;--rain-duration:${duration}s;--rain-size:${size}px;--rain-drift:${drift}px">325</span>`;
  }).join("");
  rain.hidden = false;
  rain.classList.remove("is-falling");
  void rain.offsetWidth;
  rain.classList.add("is-falling");
  threeTwoFiveRainTimer = window.setTimeout(() => {
    rain.classList.remove("is-falling");
    rain.replaceChildren();
    rain.hidden = true;
  }, 5600);
}

function syncCounterMap({ startInstinct = false } = {}) {
  let layer = svg.querySelector(".counter-map-mines");
  if (!layer) {
    svg.insertAdjacentHTML("beforeend", '<g class="counter-map-mines" aria-hidden="true" pointer-events="none"></g>');
    layer = svg.querySelector(".counter-map-mines");
  }
  const intrusion = intrusiveCallRevealed();
  const visibleMaps = intrusion ? [] : counterMaps().filter((entry) => entry.visible);
  let plots = counterMineLayer.querySelector(".counter-millet-plots");
  if (!plots) {
    counterMineLayer.insertAdjacentHTML("beforeend", '<g class="counter-millet-plots" aria-hidden="true" pointer-events="none"></g>');
    plots = counterMineLayer.querySelector(".counter-millet-plots");
  }
  const markup = visibleMaps.flatMap((entry) => {
    return (state.countermeasures.mines[entry.key] || []).map((id) => {
      const node = entry.map.nodes.find((candidate) => candidate.id === id);
      if (!node) return "";
      const point = entry.pointAt(node);
      return counterMineMarkup(point, id);
    });
  }).join("");
  const fields = visibleMaps.flatMap((entry) => {
    return (state.countermeasures.milletFields[entry.key] || []).map(({ nodeId, armedBy }, index) => {
      const node = entry.map.nodes.find((candidate) => candidate.id === nodeId);
      if (!node) return "";
      return milletPlotMarkup(entry, node, Boolean(armedBy));
    });
  }).join("");
  if (layer.dataset.markup !== markup) { layer.dataset.markup = markup; layer.innerHTML = markup; }
  if (plots.dataset.markup !== fields) { plots.dataset.markup = fields; plots.innerHTML = fields; }
  const locate = ({ mapKey, nodeId }) => {
    const entry = visibleMaps.find(({ key }) => key === mapKey);
    const node = entry?.map.nodes.find(({ id }) => id === nodeId);
    return node ? entry.pointAt(node) : null;
  };
  let aim = state.counterWaterAim;
  const point = aim && locate(aim);
  if (aim && !point) {
    aim = state.counterWaterAim = null;
    delete counterWaterAim.dataset.direction;
    state.counterMessage = "";
    updateCounterControls();
  }
  counterWaterAim.toggleAttribute("data-open", Boolean(point));
  if (point) {
    counterWaterAim.setAttribute("transform", `translate(${point.x} ${point.y})`);
  }
  if (intrusion) counterPlacementEffects.clear();
  else counterPlacementEffects.sync(locate, state.countermeasures.instinctTarget, aim, startInstinct);
  if (!state.hunterAnimating) pendingCounterMineEffects.splice(0).forEach(({ entry }) => playCounterMine(entry));
}

function playCounterMine(entry) {
  if (counterMaps().some(({ key, visible }) => key === entry.key && visible)) counterMineEffects.play(entry.pointAt(entry.node));
}

function detonateSummonerMine(nodeId, map) {
  const memory = state.hunterMemory;
  const mines = memory.hiddenMineNodeIds;
  if (!mines?.includes(nodeId)) return false;
  memory.hiddenMineNodeIds = mines.filter((id) => id !== nodeId);
  const nodes = nodeMap(map);
  const mine = nodes.get(nodeId);
  const counts = memory.summonerRevealedCounts || {};
  if (mine) {
    for (const id of Object.keys(counts)) {
      const node = nodes.get(id);
      if (node && Math.max(Math.abs(node.row - mine.row), Math.abs(node.column - mine.column)) <= 1) {
        counts[id] = Math.max(0, counts[id] - 1);
      }
    }
  }
  const reveal = state.mapEffects.find((effect) => effect.effect === "summoner-reveal");
  if (reveal) appendMapEffect({ ...reveal, counts: { ...counts } });
  const entry = counterMapForNode(nodeId);
  if (entry?.visible) {
    const key = "summoner.unitAnimations.summon.idle";
    const anchor = assetDefinition("enemies", key)?.groundAnchor;
    const size = 160;
    const box = { x: -size * (anchor ? anchor.x / anchor.width : .5),
      y: -size * (anchor ? anchor.y / anchor.height : 1), width: size, height: size };
    counterMineEffects.play(entry.pointAt(entry.node), { url: assetUrl("enemies", key), box, burstScale: 1.4 });
  }
  return true;
}

function counterPursuitBlocked(deferTotemImpact) {
  if (intrusiveCallRevealed()) return false;
  const result = blockCounterPursuit(state.countermeasures);
  if (result === "totem") {
    const impact = () => {
      if (pendingTotemImpact !== impact) return;
      pendingTotemImpact = null;
      playTotemActivation();
      syncPlayerCounterEffects();
    };
    pendingTotemImpact = impact;
    if (deferTotemImpact) deferTotemImpact(impact);
    else impact();
    setCounterMessage("不死图腾已消耗，本次追猎被抵消。");
    addLog("不死图腾抵消本次追猎，玩家获得两回合守护。", "good");
  }
  return Boolean(result);
}

function triggerPursuit(reason, deferTotemImpact) {
  if (state.activeMapLayer === "treehole") return false;
  if (counterPursuitBlocked(deferTotemImpact)) return false;
  state.hunterMemory.pursuitTriggered = true;
  state.hunterMemory.pursuitTrigger = reason;
  state.hunterMemory.pursuitTriggeredTurn = state.hunterSteps;
  return true;
}

function firstMineOnRoute(ids) {
  if (intrusiveCallRevealed() || !Object.keys(state.countermeasures.mines).length) return null;
  const maps = counterMaps();
  for (const id of ids) {
    const entry = counterMapForNode(id, maps);
    if (entry && firstCounterMine(state.countermeasures, entry.key, [id])) return entry;
  }
  return null;
}

function mineOnHunterSegment(from, to, map) {
  if (intrusiveCallRevealed() || !Object.keys(state.countermeasures.mines).length) return null;
  const nodes = nodeMap(map);
  const start = hunterNode(from, map);
  const end = hunterNode(to, map);
  if (!start || !end) return firstMineOnRoute([to]);

  const candidates = counterMaps().flatMap((entry) =>
    entry.map.nodes.filter(({ id }) => nodes.has(id) && state.countermeasures.mines[entry.key]?.includes(id))
      .map((node) => ({ ...entry, node })),
  );
  return firstCounterMineAlongSegment(
    nodePoint(start, map), nodePoint(end, map), candidates, ({ node }) => nodePoint(nodes.get(node.id), map),
  );
}

function triggerPlayerLandingMine(nodeId) {
  const entry = firstMineOnRoute([nodeId]);
  if (!entry || !removeCounterMine(state.countermeasures, entry.key, nodeId)) return;
  stunCounterHunter(state.countermeasures, counterUnitKey("player"), 1);
  state.counterMessage = `玩家落在地雷节点 ${nodeLabel(entry.node)}，受到一回合眩晕。`;
  addLog(state.counterMessage, "good");
  syncCounterMap();
  updateCounterControls();
}

function skipPlayerMineStun() {
  if (!hunterCounterStun("player")) return false;
  skipStunnedHunterTurn(state.countermeasures, counterUnitKey("player"));
  state.playerMoved = false;
  state.playerItemUse = null;
  state.counterMessage = "玩家被地雷眩晕，本回合跳过。";
  addLog(state.counterMessage, "warning");
  if (state.floor === 1 || !state.hunterStarted) {
    updateCounterControls();
    drawMap();
    return true;
  }
  if (state.hunterControlMode === "manual") state.manualHunterTurn = "hunter";
  if (fullyManualControl()) {
    updateCounterControls();
    drawMap();
  } else {
    if (resolveAma10AfterPlayerTurn(hunterTurnMap())) return true;
    advanceHunter({ force: true, manualAuto: true, skipPlayerTurn: true });
  }
  return true;
}

function detonateCounterMine(entry, unitId) {
  if (!entry || !removeCounterMine(state.countermeasures, entry.key, entry.node.id)) return false;
  stunCounterHunter(state.countermeasures, counterUnitKey(unitId));
  const message = `${unitId === "ember-dog" ? "余径猎犬" : "追猎者"}踩中地雷，停在 ${nodeLabel(entry.node)} 并眩晕两回合。`;
  state.counterMessage = message;
  addLog(message, "good");
  if (state.hunterAnimating) pendingCounterMineEffects.push({ entry, unitId });
  else { syncCounterMap(); playCounterMine(entry); }
  return true;
}

function beginCounterPlayerRound() {
  cancelCounterWaterAim();
  state.countermeasures.playerRound += 1;
}

function recordUndo(snapshot = movementSnapshot()) {
  state.undoStack.push(snapshot);
  if (state.undoStack.length > UNDO_HISTORY_LIMIT) state.undoStack.shift();
  state.redoStack = [];
  updateUndoControl();
}

function selectCounterSlot(index) {
  if (intrusiveCallRevealed() || !state.countermeasures.slots[index]) return;
  cancelCounterWaterAim();
  state.counterSlot = index === state.counterSlot ? null : index;
  state.counterPlacement = false;
  state.counterMessage = "";
  updateCounterControls();
}

function hideCounterDraw() {
  window.clearTimeout(counterDrawHideTimer);
  counterDrawMotion?.cancel();
  counterDrawMotion = null;
  $("#counterDrawOverlay").hidden = true;
}

function setCounterDrawAnimation(enabled, { save = false } = {}) {
  state.counterDrawAnimation = enabled;
  const toggle = $("#counterDrawAnimation");
  toggle.setAttribute("aria-pressed", String(enabled));
  toggle.querySelector("span").textContent = enabled ? "开" : "关";
  if (!enabled) hideCounterDraw();
  if (save) {
    try { localStorage.setItem(COUNTER_DRAW_ANIMATION_KEY, enabled ? "on" : "off"); }
    catch { /* the setting remains available for the current page */ }
  }
}

function setCounterFlashEnabled(enabled, { save = false } = {}) {
  state.counterFlashEnabled = enabled;
  const toggle = $("#counterFlashToggle");
  toggle.setAttribute("aria-pressed", String(enabled));
  toggle.querySelector("span").textContent = enabled ? "开" : "关";
  if (!enabled) counterFlash.clear();
  if (save) {
    try { localStorage.setItem(COUNTER_FLASH_KEY, enabled ? "on" : "off"); }
    catch { /* the setting remains available for the current page */ }
  }
}

function showCounterDraw(item) {
  if (!state.counterDrawAnimation) return;
  hideCounterDraw();
  const overlay = $("#counterDrawOverlay");
  const reel = $("#counterDrawReel");
  // Each passing icon is cosmetic and uses the full catalog, including depleted items.
  const candidates = Object.keys(COUNTER_ITEMS);
  const targetIndex = 10;
  reel.innerHTML = Array.from({ length: targetIndex + 3 }, (_, index) => {
    const id = index === targetIndex ? item : candidates[Math.floor(Math.random() * candidates.length)];
    const icon = id === COUNTER_AIR ? "" : `<span class="counter-icon counter-icon-${id}"></span>`;
    return `<span class="counter-draw-tile">${icon}</span>`;
  }).join("");
  overlay.hidden = false;
  const target = reel.children[targetIndex];
  const translate = (tile) => `translateX(${reel.parentElement.clientWidth / 2 - tile.offsetLeft - tile.offsetWidth / 2}px)`;
  const destination = translate(target);
  const reveal = () => {
    reel.style.transform = destination;
    target.classList.add("is-result");
    counterDrawHideTimer = window.setTimeout(hideCounterDraw, 1050);
  };
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    reveal();
    return;
  }
  const origin = translate(reel.children[2]);
  reel.style.transform = origin;
  const motion = reel.animate([{ transform: origin }, { transform: destination }],
    { duration: 650, easing: "cubic-bezier(.18,.72,.22,1)", fill: "forwards" });
  counterDrawMotion = motion;
  motion.onfinish = () => {
    if (counterDrawMotion !== motion) return;
    reveal();
    motion.cancel();
    counterDrawMotion = null;
  };
}

function counterDrawChoice() {
  return state.gameMode === 1 ? $("#counterDrawChoice").value : "";
}

function drawPlayerCounterItem() {
  if (intrusiveCallRevealed() || playerActionBlocked() || !state.countermeasures.slots.includes(null)) return;
  const before = movementSnapshot();
  const item = drawCounterItem(state.countermeasures, Math.random, counterDrawChoice());
  if (!item) return;
  recordUndo(before);
  showCounterDraw(item);
  if (item === COUNTER_AIR) {
    setCounterMessage("这次抽取是空气，道具池没有变化。");
    return;
  }
  const full = !state.countermeasures.slots.includes(null);
  setCounterMessage(`抽到${COUNTER_ITEMS[item].name}。${full ? "栏位已满。" : ""}`);
}

function discardPlayerCounterItem() {
  const counter = state.countermeasures;
  const id = counter.slots[state.counterSlot];
  if (intrusiveCallRevealed() || playerActionBlocked() || !id) return;
  recordUndo();
  counter.slots[state.counterSlot] = null;
  state.counterSlot = null;
  state.counterPlacement = false;
  setCounterMessage(`已丢弃${COUNTER_ITEMS[id].name}。`);
}

function usePlayerCounterItem() {
  if (!counterPlayerCanAct()) return;
  const id = state.countermeasures.slots[state.counterSlot];
  if (id === "mine" || COUNTER_ITEMS[id]?.placement) {
    state.counterPlacement = !state.counterPlacement;
    state.counterMessage = "";
    updateCounterControls();
    return;
  }
  if (id === "flash") throwCounterFlash(state.counterSlot);
}

function throwCounterFlash(slot, entry = counterMaps().find(({ layer }) => layer === state.activeMapLayer)) {
  if (!entry) return;
  const origin = entry.node || entry.map.nodes.find((node) => node.id === pursuitPlayer());
  const targets = counterTargets(entry);
  recordUndo();
  state.countermeasures.slots[slot] = null;
  state.counterSlot = null;
  state.counterPlacement = false;
  targets.forEach(({ unitId }) => stunCounterHunter(state.countermeasures, counterUnitKey(unitId)));
  if (origin && state.counterFlashEnabled) counterFlash.show(entry.pointAt(origin));
  setCounterMessage(targets.length ? `闪光弹使全屏 ${targets.length} 个追猎者眩晕两回合。` : "闪光弹已投掷，当前没有追猎者。");
}

function cancelCounterWaterAim({ restoreFocus = false } = {}) {
  if (!state.counterWaterAim) return false;
  state.counterWaterAim = null;
  delete counterWaterAim.dataset.direction;
  $("#confirmCounterAim").disabled = true;
  state.counterMessage = "";
  syncCounterMap();
  updateCounterControls();
  if (restoreFocus) $("#useCounterItem").focus({ preventScroll: true });
  return true;
}

function bindCounterWaterAim() {
  const ring = $("#counterAimRing");
  const confirmButton = $("#confirmCounterAim");
  const cancelButton = $("#cancelCounterAim");
  let aimingPointer = null;
  const aimAtPointer = (event) => {
    if (!state.counterWaterAim || !event.isPrimary) return false;
    const matrix = ring.getScreenCTM();
    if (!matrix) return false;
    const { x, y: pointerY } = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    const y = pointerY + 16;
    if (Math.hypot(x, y) < 6) return false;
    const direction = Math.abs(x) > Math.abs(y) ? (x > 0 ? "right" : "left") : (y > 0 ? "down" : "up");
    selectCounterWaterDirection(direction);
    return true;
  };
  ring.addEventListener("pointermove", aimAtPointer);
  ring.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || !aimAtPointer(event)) return;
    event.preventDefault();
    aimingPointer = event.pointerId;
    ring.setPointerCapture(event.pointerId);
  });
  ring.addEventListener("pointerup", (event) => {
    if (event.pointerId !== aimingPointer) return;
    aimingPointer = null;
    event.preventDefault();
    aimAtPointer(event);
  });
  ring.addEventListener("lostpointercapture", (event) => {
    if (event.pointerId === aimingPointer) aimingPointer = null;
  });
  confirmButton.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    fireCounterWater();
  });
  cancelButton.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    cancelCounterWaterAim({ restoreFocus: true });
  });
  counterWaterAim.addEventListener("keydown", (event) => {
    const direction = event.key.startsWith("Arrow") && event.key.slice(5).toLowerCase();
    if (Object.hasOwn(COUNTER_AIM_DIRECTIONS, direction)) {
      event.preventDefault();
      selectCounterWaterDirection(direction);
    }
    if (event.target === counterWaterAim && event.key === "Enter") {
      event.preventDefault();
      fireCounterWater();
    }
  });
  $("#confirmCounterAim").disabled = true;
}

function selectCounterWaterDirection(direction) {
  const aim = state.counterWaterAim;
  if (!aim || direction === aim.direction) return;
  const { angle, label } = COUNTER_AIM_DIRECTIONS[direction];
  aim.direction = direction;
  counterWaterAim.dataset.direction = direction;
  counterWaterAim.style.setProperty("--counter-aim-angle", `${angle}deg`);
  counterPlacementEffects.aimWater(direction);
  $("#confirmCounterAim").disabled = false;
  setCounterMessage(`已瞄准向${label}。点下方勾号发射，或点叉号取消。`);
}
function pointerOffsetFromNode(event, origin, point = mapPointFromPointer(event)) {
  return point ? { dx: point.x - origin.x, dy: point.y - origin.y } : { dx: 0, dy: 0 };
}

function fireCounterWater() {
  const counter = state.countermeasures;
  const pending = state.counterWaterAim;
  if (!pending) return false;
  if (!counterPlayerCanAct()) {
    setCounterMessage("当前行动状态无法发射工程蓄水炮，请等待行动结算后重试。");
    return false;
  }
  const direction = pending.direction || counterWaterAim.dataset.direction || "up";
  const { slot } = pending;
  if (!Object.hasOwn(COUNTER_AIM_DIRECTIONS, direction)) {
    setCounterMessage("瞄准方向无效，请重新选择方向。");
    return false;
  }
  if (counter.slots[slot] !== "water") {
    setCounterMessage("工程蓄水炮已不在道具栏，请重新选择道具。");
    return false;
  }
  const map = counterMaps().find(({ key, visible }) => key === pending.mapKey && visible);
  const entry = map && counterMapForNode(pending.nodeId, [map]);
  if (!entry) {
    setCounterMessage("发射位置所在地图已隐藏，请重新放置工程蓄水炮。");
    return false;
  }
  const nodes = nodeMap(entry.map);
  const lorentz = state.activeHunterId === "lorentz" && nodes.has(state.hunter);
  if (lorentz && !state.hunterMemory.lorentzLaserActive) {
    setCounterMessage("洛伦兹需要先部署到地图并启动激光，才能使用工程蓄水炮。");
    return false;
  }
  const road = counterWaterRoad(entry.map, entry.node, direction);
  const lastRoadNodeId = road.at(-1);
  const destination = nodes.get(lastRoadNodeId);
  const pointAt = (id) => entry.pointAt(nodes.get(id));
  const cannonOrigin = pointAt(pending.nodeId);
  const roadEnd = pointAt(lastRoadNodeId);
  const roadLength = pointDistance(cannonOrigin, roadEnd);
  const laserMap = lorentz ? hunterTurnMap() : null;
  const laserCenter = laserMap && lorentzLaserCenter(laserMap);
  const onRoad = (point) => roadLength > 0
    && (point.x - cannonOrigin.x) * (point.x - roadEnd.x) + (point.y - cannonOrigin.y) * (point.y - roadEnd.y) <= 0
    && Math.abs((roadEnd.x - cannonOrigin.x) * (point.y - cannonOrigin.y)
      - (roadEnd.y - cannonOrigin.y) * (point.x - cannonOrigin.x)) < roadLength * .01;
  const first = counterTargets(entry).flatMap(({ unitId, position }) => {
    const onLaser = unitId === "primary" && laserCenter;
    const contact = onLaser && onRoad(laserCenter) ? laserCenter : road.includes(position) ? pointAt(position) : null;
    return contact ? [{ unitId, contact, distance: pointDistance(contact, cannonOrigin) }] : [];
  }).sort((a, b) => a.distance - b.distance)[0];
  const canPush = Boolean(first && first.distance < roadLength - .01);
  const unitId = first?.unitId;
  const laserStart = unitId === "primary" && canPush ? laserCenter : null;
  const laserLength = laserStart && lorentzLaserLength(laserStart, laserMap.nodes.map((node) => nodePoint(node, laserMap)));
  let previousLaserPoint = laserStart;
  let laserHit = false;
  recordUndo();
  state.counterWaterAim = null;
  delete counterWaterAim.dataset.direction;
  $("#confirmCounterAim").disabled = true;
  counterWaterAim.removeAttribute("transform");
  counter.slots[slot] = null;
  if (state.counterSlot === slot) state.counterSlot = null;
  state.counterPlacement = false;
  state.hunterAnimating = true;
  const directionVector = { up: { x: 0, y: -1 }, right: { x: 1, y: 0 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 } }[direction];
  const endPoint = lastRoadNodeId === pending.nodeId
    ? { x: cannonOrigin.x + directionVector.x * 90, y: cannonOrigin.y + directionVector.y * 90 }
    : roadEnd;
  const impactPoint = first?.contact || endPoint;
  counterPlacementEffects.fireWater(direction, cannonOrigin, impactPoint, endPoint, (point) => {
    if (!canPush || !unitId) return;
    if (unitId === "primary" && laserStart) {
      const remaining = Math.min(1, pointDistance(point, endPoint) / pointDistance(impactPoint, endPoint));
      point = { x: point.x + (laserStart.x - impactPoint.x) * remaining, y: point.y + (laserStart.y - impactPoint.y) * remaining };
      updateLorentzLaserPosition(point);
      const player = pursuitPlayer();
      const playerNode = nodeMap(laserMap).get(player);
      if (!laserHit && !state.hunterMemory.pursuitTriggered && playerNode
        && translatedLorentzBeamHits(nodePoint(playerNode, laserMap), previousLaserPoint, point, lorentzLaserAngleAt(), laserLength)) {
        laserHit = true;
        applyHunterCommand({ type: "attack", target: player, trigger: "lorentz-laser-sweep" }, laserMap);
      }
      previousLaserPoint = point;
    }
    if (unitId === "primary") state.hunterRenderPoint = point;
    else state.hunterUnitRenderPoints[unitId] = point;
    svg.querySelector(`[data-hunter-unit="${CSS.escape(unitId)}"]`)?.setAttribute("transform", `translate(${point.x} ${point.y})`);
  }, () => {
    if (canPush && unitId) setUnitPosition(unitId, lastRoadNodeId);
    if (canPush && unitId === "primary") {
      state.hunterRenderPoint = null;
      if (laserStart) updateLorentzAfterExternalMove(lastRoadNodeId);
    }
    else if (canPush && unitId) delete state.hunterUnitRenderPoints[unitId];
    state.hunterAnimating = false;
    setCounterMessage(canPush
      ? `工程蓄水炮将追猎者推至 ${counterNodeLabel(entry, destination)}。`
      : "工程蓄水炮已喷水，当前方向无法推动追猎者。");
    drawMap();
  });
  setCounterMessage("工程蓄水炮已发射。");
  drawMap();
  return true;
}

function counterTeleportNearby(entry, nodeId) {
  const target = entry.node;
  const targetPoint = entry.pointAt(target);
  const { columnStep, rowStep } = sharedBackgroundLayout() || mapGridLayout(entry.map);
  counterTargets(entry).forEach(({ unitId, position }) => {
    const virtual = deathWillVirtualNode(position);
    const source = entry.map.nodes.find((node) => node.id === position)
      || (virtual?.mapLayer === entry.layer ? virtual : null);
    if (!source) return;
    const lorentz = unitId === "primary" && state.activeHunterId === "lorentz";
    const center = lorentz && lorentzLaserCenter(hunterTurnMap());
    const distance = center
      ? Math.abs(center.x - targetPoint.x) / columnStep + Math.abs(center.y - targetPoint.y) / rowStep
      : Math.abs(Number(source.row) - Number(target.row)) + Math.abs(Number(source.column) - Number(target.column));
    if (distance <= 1e-6 || distance > COUNTER_YU_RADIUS + 1e-6) return;
    setUnitPosition(unitId, nodeId);
    if (lorentz) updateLorentzAfterExternalMove(nodeId, { checkLanding: true });
  });
  counterYuEffects.play(target, entry.pointAt);
}

function updateLorentzAfterExternalMove(nodeId, { checkLanding = false } = {}) {
  state.hunterMemory.lorentzAtStartingPosition = false;
  state.hunterMemory.lorentzNodeId = nodeId;
  state.hunterMemory.lorentzLaserNodeId = nodeId;
  const map = hunterTurnMap();
  const points = Object.fromEntries(map.nodes.map((node) => [node.id, nodePoint(node, map)]));
  const angle = lorentzLaserAngleAt();
  state.hunterMemory.lorentzAngle = angle;
  lorentzLaserTransition = null;
  const sweep = lorentzLaserSweep(map.nodes, points, angle, angle, nodeId);
  if (!sweep) return;
  state.hunterMemory.lorentzSweepNodeIds = [];
  state.hunterMemory.lorentzBeamNodeIds = sweep.beamNodeIds;
  const player = pursuitPlayer();
  if (checkLanding && !state.hunterMemory.pursuitTriggered && sweep.beamNodeIds.includes(player)) {
    applyHunterCommand({ type: "attack", target: player, trigger: "lorentz-laser-beam" }, map);
  }
}

function resolveMilletField(unitId, { from, map } = {}) {
  if (intrusiveCallRevealed()) return;
  const position = unitId === "ember-dog" ? sideRuntime()?.hunter : unitPosition(unitId);
  if (!position) return;
  const start = from && hunterNode(from, map);
  const end = start && hunterNode(position, map);
  for (const [mapKey, fields] of Object.entries(state.countermeasures.milletFields || {})) {
    const entry = counterMaps().find((candidate) => candidate.key === mapKey);
    if (!entry) continue;
    const field = fields.find((candidate) => candidate.armedBy === unitId);
    if (!field) {
      const open = fields.filter(({ armedBy }) => armedBy === null);
      const nodes = start && end && nodeMap(map);
      const crossed = nodes && firstCounterMineAlongSegment(nodePoint(start, map), nodePoint(end, map),
        open.filter(({ nodeId }) => nodes.has(nodeId)), ({ nodeId }) => nodePoint(nodes.get(nodeId), map));
      const entered = crossed || open.find(({ nodeId }) => nodeId === position);
      if (!entered) continue;
      entered.armedBy = unitId;
      if (entered.nodeId === position) continue;
    }
    const activeField = field || fields.find((candidate) => candidate.armedBy === unitId);
    const origin = entry.map.nodes.find((node) => node.id === activeField.nodeId);
    const virtual = deathWillVirtualNode(position);
    const current = entry.map.nodes.find((node) => node.id === position)
      || (virtual?.mapLayer === entry.layer ? virtual : null);
    if (!origin || !current) continue;
    if (Math.abs(Number(origin.row) - Number(current.row)) + Math.abs(Number(origin.column) - Number(current.column)) < 3) continue;
    setUnitPosition(unitId, activeField.nodeId);
    state.countermeasures.milletFields[mapKey] = fields.filter((candidate) => candidate !== activeField);
    if (!state.countermeasures.milletFields[mapKey].length) delete state.countermeasures.milletFields[mapKey];
    addLog("黍泡泡触发，追猎者被传送回田地。", "good");
    return activeField.nodeId;
  }
}

function counterPlacementClick(nodeId) {
  if (state.counterWaterAim) return true;
  if (!state.counterPlacement) return false;
  if (!counterPlayerCanAct()) return true;
  const itemId = state.countermeasures.slots[state.counterSlot];
  const target = counterPlacementTarget(nodeId, itemId);
  if (!target) {
    setCounterMessage(itemId === "mine" ? "请选择本地图上未被占用、未布雷的节点。" : "请选择本地图上可放置道具的节点。");
    return true;
  }
  placePlayerCounterItem(state.counterSlot, target);
  return true;
}

function counterPlacementTarget(nodeId, itemId, maps = counterMaps().filter(({ visible }) => visible)) {
  const entry = counterMapForNode(nodeId, maps);
  if (!entry || !itemId || entry.node.disabled || entry.node.blocked) return null;
  const occupant = counterTargets(entry).find(({ position }) => position === nodeId);
  if (itemId === "mine" && (nodeId === pursuitPlayer() || occupant
    || firstCounterMine(state.countermeasures, entry.key, [nodeId]))) return null;
  return { entry, occupant };
}

function counterPlacementActorNode(hit) {
  if (hit?.closest?.('[data-player-skip], [data-actor-context="player"]')) return pursuitPlayer();
  const pawn = hit?.closest?.("[data-a4-pawn-node]");
  if (pawn) return pawn.dataset.a4PawnNode;
  const unitId = hit?.closest?.("[data-hunter-unit]")?.dataset.hunterUnit;
  return unitId === "ember-dog" ? sideRuntime()?.hunter : unitId ? unitPosition(unitId) : null;
}

function placePlayerCounterItem(slot, { entry, occupant }) {
  const itemId = state.countermeasures.slots[slot];
  const nodeId = entry.node.id;
  if (itemId === "flash") return throwCounterFlash(slot, entry);
  if (itemId === "water") {
    if (entry.layer === "main" && state.activeHunterId === "lorentz" && !state.hunter) {
      setCounterMessage("洛伦兹尚未部署到场上，无法发射工程蓄水炮。");
      return;
    }
    state.counterSlot = slot;
    state.counterWaterAim = { mapKey: entry.key, nodeId, slot };
    state.counterPlacement = false;
    setCounterMessage("在小环上按住并拖动选择方向，再点下方勾号发射，叉号取消。");
    syncCounterMap();
    selectCounterWaterDirection("up");
    counterWaterAim.focus({ preventScroll: true });
    return;
  }
  recordUndo();
  if (itemId === "mine") (state.countermeasures.mines[entry.key] ||= []).push(nodeId);
  if (itemId === "instinct") state.countermeasures.instinctTarget = { mapKey: entry.key, nodeId, rounds: 1 };
  if (itemId === "millet") (state.countermeasures.milletFields[entry.key] ||= []).push({ nodeId, armedBy: occupant?.unitId ?? null });
  state.countermeasures.slots[slot] = null;
  state.counterSlot = null;
  state.counterPlacement = false;
  if (itemId === "yu") {
    counterTeleportNearby(entry, nodeId);
    setCounterMessage(`已在 ${counterNodeLabel(entry)} 释放余泡泡。`);
    drawMap();
    return;
  }
  setCounterMessage(`已在 ${counterNodeLabel(entry)} 放置${COUNTER_ITEMS[itemId]?.name || "道具"}。`);
  syncCounterMap({ startInstinct: itemId === "instinct" });
  if (itemId === "instinct" && ["b9", "b6"].includes(state.activeHunterId)) {
    state.hoverPreviewCache = null;
    clearHunterPreview();
    drawMap();
  }
}

function bindCounterSlotDrag() {
  const slots = $("#counterSlots");
  const nodeSelector = "[data-node], [data-side-node], [data-treehole-node]";
  let drag = null;
  let suppressClick = false;

  function targetAt(event) {
    const hit = document.elementFromPoint(event.clientX, event.clientY);
    if (!hit || !svg.contains(hit)) return null;
    const occupiedNode = counterPlacementActorNode(hit);
    if (occupiedNode) return counterPlacementTarget(occupiedNode, drag.itemId);
    const node = hit.closest(nodeSelector);
    if (node) return counterPlacementTarget(node.dataset.node || node.dataset.sideNode || node.dataset.treeholeNode, drag.itemId);
    const point = mapPointFromPointer(event);
    if (!point) return null;
    let target = null;
    let closestDistance = 18;
    for (const board of counterMaps().filter(({ visible }) => visible)) {
      const nodeId = nearestMapNodeAtPoint(point, board.map, board.pointAt);
      const candidate = counterPlacementTarget(nodeId, drag.itemId, [board]);
      if (!candidate) continue;
      const nearest = board.pointAt(candidate.entry.node);
      const distance = Math.hypot(nearest.x - point.x, nearest.y - point.y);
      if (distance > closestDistance) continue;
      target = candidate;
      closestDistance = distance;
    }
    return target;
  }

  function clearDrag() {
    if (!drag) return;
    const { pointerId, source, marker } = drag;
    drag = null;
    source.classList.remove("is-counter-drag-source");
    marker?.remove();
    if (slots.hasPointerCapture(pointerId)) slots.releasePointerCapture(pointerId);
  }

  function canDrop() {
    return counterPlayerCanAct() && !state.counterWaterAim && state.activeMapLayer === drag.layer
      && counterMaps().some(({ key, visible }) => key === drag.mapKey && visible)
      && state.countermeasures.slots[drag.slot] === drag.itemId;
  }

  slots.addEventListener("pointerdown", (event) => {
    if (drag || !event.isPrimary || event.button !== 0) return;
    suppressClick = false;
    const source = event.target.closest("[data-counter-draggable]");
    if (!source || !counterPlayerCanAct() || state.counterWaterAim) return;
    const board = counterMaps().find(({ layer, visible }) => visible && layer === state.activeMapLayer);
    if (!board) return;
    const slot = Number(source.dataset.counterSlot);
    drag = { source, slot, itemId: state.countermeasures.slots[slot], pointerId: event.pointerId,
      x: event.clientX, y: event.clientY, layer: board.layer, mapKey: board.key };
  });
  window.addEventListener("pointermove", (event) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    if (!canDrop()) return clearDrag();
    if (!drag.marker) {
      if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 6) return;
      suppressClick = true;
      slots.setPointerCapture(drag.pointerId);
      drag.source.classList.add("is-counter-drag-source");
      drag.marker = document.createElementNS(svg.namespaceURI, "g");
      drag.marker.setAttribute("class", "counter-drop-marker");
      drag.marker.setAttribute("aria-hidden", "true");
    }
    if (!drag.marker.isConnected) {
      if (drag.itemId === "millet") svg.prepend(drag.marker);
      else counterMineLayer.append(drag.marker);
    }
    const target = targetAt(event);
    drag.marker.style.display = target ? "" : "none";
    if (target) {
      const markup = counterDropPreviewMarkup(drag.itemId, target);
      if (drag.previewMarkup !== markup) {
        drag.marker.innerHTML = markup;
        drag.previewMarkup = markup;
      }
    }
  });
  window.addEventListener("pointerup", (event) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const target = drag.marker && canDrop() && targetAt(event);
    const { slot } = drag;
    clearDrag();
    if (target) placePlayerCounterItem(slot, target);
  });
  const cancelPointer = (event) => { if (event.pointerId === drag?.pointerId) clearDrag(); };
  window.addEventListener("pointercancel", cancelPointer);
  slots.addEventListener("lostpointercapture", (event) => { if (event.target === slots) cancelPointer(event); });
  window.addEventListener("blur", clearDrag);
  window.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !drag?.marker) return;
    clearDrag();
    event.preventDefault();
    event.stopPropagation();
  }, true);
  slots.addEventListener("click", (event) => {
    if (suppressClick && event.detail) return;
    const slot = event.target.closest("[data-counter-slot]");
    if (slot) selectCounterSlot(Number(slot.dataset.counterSlot));
  });
}

function allMapConstructions() {
  return [state.catalog, state.sideCatalog, state.treeholeCatalog].flatMap((catalog) => catalog?.constructions || []);
}
function currentConstruction() { return state.catalog.constructions.find((item) => item.id === state.constructionId); }
function currentSideConstruction() {
  const list = state.sideCatalog?.constructions || [];
  const candidates = list.filter((item) => Number(item.floor) === Number(state.floor));
  if (!candidates.length) return null;
  const selected = state.sideConstructionIdByFloor[state.floor];
  return candidates.find((item) => item.id === selected) || candidates[0];
}
function currentTreeholeConstruction() {
  const list = state.treeholeCatalog?.constructions || [];
  const candidates = list.filter((item) => Number(item.floor) === Number(state.floor));
  if (!candidates.length) return null;
  const selected = state.treeholeConstructionIdByFloor[state.floor];
  return candidates.find((item) => item.id === selected) || candidates[0];
}
function sideRuntime(map = currentSideConstruction()) {
  return ensureMapLayerRuntime(state.sideRuntimeByMap, map, { hunter: Number(map?.floor) !== 1 });
}
function pursuitPlayer() {
  if (state.activeMapLayer === "ember") return sideRuntime()?.player || state.player;
  if (state.activeMapLayer === "treehole") return treeholeRuntime()?.player || state.player;
  return state.player;
}
function hunterTargetPlayer() {
  if (!intrusiveCallRevealed() && state.countermeasures.instinctTarget?.nodeId) return state.countermeasures.instinctTarget.nodeId;
  if (state.activeMapLayer === "treehole") return treeholeRuntime()?.entryBridge?.mainNodeId || state.player;
  return pursuitPlayer();
}
function hunterTurnMap(main = currentConstruction()) {
  if (main?.mainMap) return main;
  if (state.activeMapLayer === "treehole") return main;
  const sideMap = currentSideConstruction();
  if (!sideMap?.nodes?.length) return main;
  const positions = [state.hunter, ...state.hunterUnits.filter((unit) => unit.alive !== false).map((unit) => unit.position)];
  const hasSideActor = sideMap.nodes.some((node) => positions.includes(node.id))
    || deathWillVirtualNode(state.hunter)?.mapLayer === "ember";
  if (state.sideVisible || state.activeMapLayer === "ember" || ["a6", "black-snake"].includes(state.activeHunterId) || hasSideActor) {
    return joinPursuitMaps(main, sideMap, { sideVerticalOffset: sideRuntime(sideMap)?.verticalOffset });
  }
  return main;
}
function hunterNode(id, map = currentConstruction()) {
  return nodeMap(map).get(id) || (state.sideVisible ? currentSideConstruction()?.nodes.find((node) => node.id === id) : null)
    || deathWillVirtualNode(id);
}
function hunterPointAt(id, map = currentConstruction()) {
  const node = hunterNode(id, map);
  return nodePoint(node, map);
}
function treeholeRuntime(map = currentTreeholeConstruction()) {
  return ensureMapLayerRuntime(state.treeholeRuntimeByMap, map);
}
function selectAuxiliaryConstruction(layer, id, { resetPlayer = false } = {}) {
  const isTreehole = layer === "treehole";
  const current = isTreehole ? currentTreeholeConstruction : currentSideConstruction;
  const previous = current();
  const selections = isTreehole ? state.treeholeConstructionIdByFloor : state.sideConstructionIdByFloor;
  selections[state.floor] = id;
  const map = current();
  if (!map || (!resetPlayer && map === previous)) return;
  const runtime = isTreehole ? treeholeRuntime(map) : sideRuntime(map);
  runtime.player = map.start || map.nodes[0].id;
  delete runtime.entryBridge;
}
function sharedBackgroundLayout(mainMap = currentConstruction(), sideMap = currentSideConstruction()) {
  if (!state.sideVisible || state.activeMapLayer === "treehole" || !mainMap || !sideMap?.nodes?.length) return null;
  const runtime = state.sideRuntimeByMap[mapLayerKey(sideMap)];
  return createSharedBackgroundLayout(mainMap, sideMap, { sideVerticalOffset: runtime?.verticalOffset });
}
function emberAlignmentOffset(sideMap, alignment) {
  return alignment * (currentConstruction().rows - sideMap.rows) / 2;
}
function updateEmberAlignmentControls() {
  const controls = $("#emberAlignment");
  const sideMap = state.sideVisible && state.activeMapLayer !== "treehole" ? currentSideConstruction() : null;
  controls.hidden = !sideMap?.nodes.length;
  if (controls.hidden) return;
  const offset = sideRuntime(sideMap).verticalOffset ?? 0;
  const busy = mapActionInProgress();
  for (const button of controls.querySelectorAll("[data-ember-alignment]")) {
    const alignment = Number(button.dataset.emberAlignment);
    button.disabled = busy;
    const pressed = alignment === 0 ? offset === 0 : offset !== 0 && offset === emberAlignmentOffset(sideMap, alignment);
    button.setAttribute("aria-pressed", String(pressed));
  }
}
function mapGridLayout(map) {
  if (!map || typeof map !== "object") return createMapGridLayout(map);
  const spreadColumns = map.id === state.constructionId && !state.sideVisible && !intrusiveCallRevealed();
  const cached = mapGridLayoutCache.get(map);
  if (cached?.columns === Number(map.columns) && cached?.rows === Number(map.rows) && cached.spreadColumns === spreadColumns) return cached.layout;
  const layout = createMapGridLayout(map, { spreadColumns });
  mapGridLayoutCache.set(map, { columns: Number(map.columns), rows: Number(map.rows), spreadColumns, layout });
  return layout;
}
function prepareMapViewport() {
  const { width, height } = mapViewport.getBoundingClientRect();
  if (!width || !height) return;
  const inTreehole = state.activeMapLayer === "treehole";
  const map = inTreehole ? currentTreeholeConstruction() : state.catalog && currentConstruction();
  if (!map) return;
  const side = currentSideConstruction();
  const combined = sharedBackgroundLayout(map, side);
  const mainGrid = mapGridLayout(map);
  const boards = combined
    ? [mapGridBounds(map, combined.mainPoint, combined), mapGridBounds(side, (node) => combined.sidePoint(node), combined)]
    : [mapGridBounds(map, mainGrid.point, mainGrid)];
  const compact = !combined && !inTreehole && [1, 2].includes(Number(map.floor));
  const { scale, centerX, centerY } = fitMapViewport(width, height, boards, { compact });
  const viewWidth = width / scale;
  const viewHeight = height / scale;
  const viewBox = `${centerX - viewWidth / 2} ${centerY - viewHeight / 2} ${viewWidth} ${viewHeight}`;
  for (const layer of [svg, counterMineLayer, counterAimLayer]) {
    if (layer.getAttribute("viewBox") !== viewBox) layer.setAttribute("viewBox", viewBox);
  }
}
function mapNodeDisplayName(node) {
  return node.displayName || (Number(node.typeCode) === 3 ? "险路恶敌" : typeLabel(node.type));
}
function mapNodeSymbol(node, point, size, assetKey = nodeAssetKey(node)) {
  if ((node.semanticType || node.type) === "unknown") {
    return `<g class="unknown-node-icon"><circle cx="${point.x}" cy="${point.y}" r="${Math.min(22 * MAP_NODE_SIZE_SCALE, size * .34)}"/><text x="${point.x}" y="${point.y + 7 * MAP_NODE_SIZE_SCALE}">?</text></g>`;
  }
  return svgAsset("nodes", assetKey, point.x - size / 2, point.y - size / 2, size, size, "node-asset")
    || `<circle class="node-core" cx="${point.x}" cy="${point.y}" r="${(node.type === "final" ? 24 : 18) * MAP_NODE_SIZE_SCALE}"/>`;
}
function nodeRecognitionMarkerMarkup(node, point, iconSize) {
  const detectedMarker = node.nodeMarker;
  const markerId = detectedMarker?.markerId;
  const markerStatus = detectedMarker?.status;
  if (!detectedMarker || markerStatus === "unknown") return "";
  const markerSize = 30;
  const markerX = point.x + iconSize * 0.24;
  const markerY = point.y - iconSize * 0.24;
  const markerAsset = markerId ? svgAsset("recognition", `nodeMarkers.${markerId}`, -markerSize / 2, -markerSize / 2, markerSize, markerSize, "node-recognition-marker") : "";
  return (markerAsset || markerStatus === "ambiguous")
    ? `<g class="node-recognition-marker-wrap ${markerStatus || "candidate"}" transform="translate(${markerX} ${markerY})">${markerAsset || "<text class=\"node-recognition-marker-unknown\" y=\"6\">?</text>"}</g>`
    : "";
}
function mapNodeCaptionMarkup(nodeId, name, point, size) {
  const label = escapeHtml(name);
  const intrusive = intrusiveCallRevealed();
  const className = intrusive ? "node-label intrusive-node-label" : "node-label";
  const labelOffset = size * (intrusive ? .25 : .37);
  return `<text class="${className}" data-label-node="${nodeId}" data-label-name="${label}" x="${point.x}" y="${point.y + labelOffset}" aria-hidden="true">${label}</text>`;
}
function counterPlacementRingMarkup(node, point) {
  const radius = node.type === "empty" ? 10 : 23;
  return `<circle class="counter-placement-ring" cx="${point.x}" cy="${point.y}" r="${radius}" aria-hidden="true"/>`;
}

function auxiliaryNodeMarkup(node, { point, size, layer, isPlayer = false, sealed = false, artifactTarget = false, hunterTarget = false }) {
  const dataAttribute = layer === "side" ? `data-side-node="${node.id}"` : `data-treehole-node="${node.id}"`;
  const layerClass = layer === "side" ? "side-map-node" : "treehole-map-node";
  const mapLabel = layer === "side" ? "余径" : "树洞";
  const markerMarkup = nodeRecognitionMarkerMarkup(node, point, size);
  const converted = state.hunterMemory.artifactShopNodeIds?.includes(node.id);
  const name = converted ? "诡意行商" : mapNodeDisplayName(node);
  const assetKey = converted ? resolveNodeAssetKey({ type: "shop" }, state.floor) : nodeAssetKey(node);
  const label = converted || node.type !== "empty" ? mapNodeCaptionMarkup(node.id, name, point, size) : "";
  const targetClass = artifactTarget ? " player-artifact-reachable" : hunterTarget ? " hunter-move-reachable" : "";
  return `<g class="map-node ${layerClass} ${node.type}${isPlayer ? " is-player" : ""}${sealed ? " is-sealed" : ""}${targetClass}" ${dataAttribute} style="pointer-events:all" tabindex="0" role="button" aria-label="${mapLabel} ${name}${sealed ? " 已封印" : ""}"><circle class="node-hit" cx="${point.x}" cy="${point.y}" r="${size / 2}" style="pointer-events:all"/>${mapNodeSymbol(node, point, size, assetKey)}${counterPlacementRingMarkup(node, point)}${markerMarkup}${label}</g>`;
}
function treeholeNodePoint(node, map) {
  return mapGridLayout(map).point(node);
}
function treeholeMapMarkup() {
  const map = currentTreeholeConstruction();
  if (!state.treeholeVisible || !map?.nodes?.length) return "";
  const nodes = new Map(map.nodes.map((node) => [node.id, node]));
  const edges = map.edges.map(([a, b]) => { const pa = treeholeNodePoint(nodes.get(a), map); const pb = treeholeNodePoint(nodes.get(b), map); return `<line class="map-edge" x1="${pa.x}" y1="${pa.y}" x2="${pb.x}" y2="${pb.y}"/>`; }).join("");
  const nodeMarkup = map.nodes.map((node) => { const point = treeholeNodePoint(node, map); const size = node.type === "final" ? FINAL_ICON_SIZE : NODE_ICON_SIZE; return auxiliaryNodeMarkup(node, { point, size, layer: "treehole" }); }).join("");
  return `<g class="treehole-map-layer" aria-label="树洞 ${map.id}">${flowerbedMarkup(map, treeholeNodePoint, mapGridLayout(map), "treehole")}${edges}${nodeMarkup}</g>`;
}
function sideNodePoint(node, map) {
  const layout = sharedBackgroundLayout();
  if (layout) return layout.sidePoint(node);
  const width = 260; const offsetX = 965; const padX = 28; const padY = 112;
  if (!node) return { x: offsetX + width / 2, y: 255 };
  return { x: offsetX + (map.columns === 1 ? width / 2 : padX + ((node.column - 1) * (width - padX * 2)) / (map.columns - 1)), y: map.rows === 1 ? 255 : padY + ((node.row - 1) * (510 - padY * 2)) / (map.rows - 1) };
}
function sideMapMarkup(floorLock, bolivarSeal) {
  const map = currentSideConstruction();
  if (!state.sideVisible || !map?.nodes?.length) return { board: "", actors: "" };
  const runtime = sideRuntime(map);
  const nodes = new Map(map.nodes.map((node) => [node.id, node]));
  const columnOffset = Number(currentConstruction().columns);
  const displayNodes = map.nodes;
  const artifactTargets = playerArtifactTargetIds(map, pursuitPlayer());
  const edges = map.edges.map(([a, b]) => { const pa = sideNodePoint(nodes.get(a), map); const pb = sideNodePoint(nodes.get(b), map); return `<line class="map-edge" x1="${pa.x}" y1="${pa.y}" x2="${pb.x}" y2="${pb.y}"/>`; }).join("");
  const nodeMarkup = displayNodes.map((display) => {
    const point = sideNodePoint(display, map);
    const size = display.type === "final" ? FINAL_ICON_SIZE : NODE_ICON_SIZE;
    return auxiliaryNodeMarkup(display, { point, size, layer: "side",
      isPlayer: runtime.player === display.id && state.activeMapLayer === "ember",
      sealed: floorLockCovers(floorLock, display, columnOffset) || floorLockCovers(bolivarSeal, display),
      artifactTarget: artifactTargets.has(display.id),
      hunterTarget: state.hunterMoveMode && state.hunterMoveReachable.includes(display.id),
    });
  }).join("");
  const playerPoint = sideNodePoint(nodes.get(runtime.player), map);
  const player = state.activeMapLayer === "ember" ? `<g class="side-player-token" data-side-player="true">${operatorAnimationMarkup(playerPoint)}</g>` : "";
  const hunterPoint = state.hunterUnitRenderPoints["ember-dog"] || sideNodePoint(nodes.get(runtime.hunter), map);
  const dog = runtime.hunter && (!state.hunterPreparation || hunterPreparationRevealed())
    ? sideDogMarkup(hunterPoint, runtime) : "";
  const fireballs = blackSnakeFireballMarkup(map, "ember");
  const stoneCells = new Map(a4BoardCells(map, { layer: "ember" }).map((cell) => [cell.id, cell]));
  const stones = a4PawnMarkup(stoneCells, (node) => sideNodePoint(node, map), "ember");
  const summons = hunterSummonMarkup(nodes, (node) => sideNodePoint(node, map));
  const artilleryWarning = a3WarningRangeMarkup(map, (node) => sideNodePoint(node, map))
    + ama10ArtilleryRangeMarkup(map, (node) => sideNodePoint(node, map));
  const sealOptions = {
    layer: "ember",
    columnOffset,
    pointAt: (node) => sideNodePoint(node, map),
    layout: sharedBackgroundLayout() || mapGridLayout(map),
  };
  const sealOverlay = (floorLock ? amiyaSealMarkup(floorLock, map, sealOptions) : "")
    + (bolivarSeal ? amiyaSealMarkup(bolivarSeal, map, { ...sealOptions, variant: "bolivar" }) : "");
  return {
    board: `${artilleryWarning}<g class="side-map-layer" aria-label="余径 ${map.id}">${edges}${nodeMarkup}${fireballs}${stones}${sealOverlay}${summons}${summonerRevealMarkup(map)}</g>`,
    actors: player + dog,
  };
}

const A4_PAWN_ARRIVAL_MS = 720;
// Match the visible footprint of the normal empty-node icon, whose source
// artwork occupies 41 pixels of its 260-pixel square canvas.
const A4_PAWN_VISUAL_SCALE = 2.5 * NODE_ICON_SIZE * 41 / (260 * 54);
const a4PawnArrivals = new WeakMap();

function a4PawnMarkup(nodes, pointForNode, layer) {
  const now = performance.now();
  return state.hunterUnits.filter((unit) => unit?.alive !== false && unit.hunterId === "a4-pawn" && nodes.has(unit.position))
    .map((unit) => {
      const stoneNode = nodes.get(unit.position);
      const point = pointForNode(stoneNode);
      if (a4PawnArrivals.get(unit) === null) a4PawnArrivals.set(unit, now);
      const elapsed = now - (a4PawnArrivals.get(unit) ?? -Infinity);
      const arriving = elapsed < A4_PAWN_ARRIVAL_MS;
      const id = `a4-stone-${layer}-${escapeHtml(unit.unitId)}`;
      const timing = arriving ? `style="--a4-arrival-duration:${A4_PAWN_ARRIVAL_MS}ms;--a4-arrival-delay:${-elapsed}ms"` : "";
      const pointerEvents = stoneNode.node ? "auto" : "none";
      return `<g class="hunter-token hunter-unit a4-pawn-summon" data-hunter-unit="${unit.unitId}" data-a4-pawn-node="${unit.position}" data-a4-pawn-layer="${layer}" pointer-events="${pointerEvents}" transform="translate(${point.x} ${point.y})">
        <g class="a4-stone-visual${arriving ? " is-arriving" : ""}" transform="scale(${A4_PAWN_VISUAL_SCALE})" ${timing} aria-hidden="true">
          <defs>
            <radialGradient id="${id}-face" cx="38%" cy="30%" r="70%">
              <stop stop-color="#474b4f"/><stop offset=".32" stop-color="#303539"/><stop offset=".72" stop-color="#16191c"/><stop offset="1" stop-color="#090b0e"/>
            </radialGradient>
            <linearGradient id="${id}-rim" x2="0%" y2="100%">
              <stop stop-color="#9d9c93"/><stop offset=".46" stop-color="#545659"/><stop offset="1" stop-color="#292c30"/>
            </linearGradient>
            <radialGradient id="${id}-reflection">
              <stop stop-color="#f9f5e8" stop-opacity=".47"/><stop offset=".38" stop-color="#e9e4d4" stop-opacity=".22"/><stop offset="1" stop-color="#e9e4d4" stop-opacity="0"/>
            </radialGradient>
            <radialGradient id="${id}-light">
              <stop stop-color="#e5b45d" stop-opacity=".46"/><stop offset="1" stop-color="#e5b45d" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <circle class="a4-stone-groundlight" r="37" fill="url(#${id}-light)"/>
          ${arriving ? `<g class="a4-stone-impact">
            <circle class="a4-stone-impact-flare" r="40" fill="url(#${id}-light)"/>
            <g class="a4-stone-impact-ring">
              <circle r="34"/>
              <path d="M-32 11l-7 2 M32-11l7-2 M17-29l4-6 M-17 29l-4 6"/>
            </g>
            <path class="a4-stone-impact-flecks" d="M-38-7l2-3 2 3-2 3Z M29-23l2-3 2 3-2 3Z M23 28l2-3 2 3-2 2Z M-27 25l1-2 2 2-2 2Z"/>
          </g>` : ""}
          <g class="a4-stone-body">
            <circle class="a4-stone-shadow" cy="1.5" r="27.5"/>
            <circle class="a4-go-stone" r="27" fill="url(#${id}-face)" style="--a4-stone-edge: url(#${id}-rim)"/>
            <ellipse cx="-8" cy="-11" rx="14.5" ry="7" transform="rotate(-28 -8 -11)" fill="url(#${id}-reflection)"/>
          </g>
          <g class="a4-stone-gold">
            <path class="a4-stone-arc" d="M-30 7A31 31 0 0 0-6 30 M11 29A31 31 0 0 0 27 15"/>
            <path class="a4-stone-spark" d="M27 15l1.5-3 1.5 3-1.5 3Z"/>
          </g>
        </g>
        ${stoneNode.node ? '<circle class="actor-context-hit a4-pawn-hit" data-actor-context="hunter" r="15" tabindex="0" role="button" aria-label="望的棋子，点击移动到此节点"/>' : ""}
      </g>`;
    }).join("");
}

function sideDogMarkup(point, runtime) {
  if (!point) return "";
  const animation = runtime.animation || "idle";
  const asset = state.assets?.enemies?.proto?.animations?.[animation] || state.assets?.enemies?.proto?.animations?.idle;
  const map = currentSideConstruction();
  const facing = sideDogFacing(runtime, map);
  const facingClass = facing < 0 ? " hunter-facing-left" : "";
  if (!asset?.path) return `<g class="hunter-token side-ember-dog${facingClass}" data-hunter-unit="ember-dog" transform="translate(${point.x} ${point.y})"><circle cy="-17" r="10"/><text y="-12">✦</text>${hunterContextTarget(-17)}</g>`;
  const basePath = String(state.assets?.basePath || "assets").replace(/^\/+|\/+$/g, "");
  const revision = String(state.assets?.assetRevision || "").trim();
  const url = `${basePath}/${String(asset.path).replaceAll("\\", "/").replace(/^\/+/, "")}${revision ? `?v=${encodeURIComponent(revision)}` : ""}`;
  const ground = hunterGroundOffset(state.assets?.enemies?.proto, asset);
  return `<g class="hunter-token side-ember-dog${facingClass}" data-hunter-unit="ember-dog" transform="translate(${point.x} ${point.y})"><foreignObject class="hunter-foreign hunter-foreign-padded" ${hunterViewport(state.assets?.enemies?.proto)} transform="scale(${MAP_HUNTER_SCALE})"><video class="hunter-video${facingClass}${asset.outlineProcessed ? " hunter-video-outlined" : ""}" style="--hunter-scale:${hunterSpriteScale(asset)};--hunter-ground-x:${ground.x}px;--hunter-ground-y:${ground.y}px" data-animation="${animation}" data-unit-id="ember-dog" src="${url}" autoplay muted playsinline${asset.loop ? " loop" : ""}></video></foreignObject>${hunterContextTarget(-23)}</g>`;
}

function sideDogFacing(runtime, map = currentSideConstruction()) {
  if (!runtime || !map) return 1;
  const hunter = map.nodes?.find((node) => node.id === runtime.hunter);
  const player = map.nodes?.find((node) => node.id === runtime.player);
  if (!hunter || !player) return Number(runtime.hunterFacing) < 0 ? -1 : 1;
  const hunterX = sideNodePoint(hunter, map).x;
  const playerX = sideNodePoint(player, map).x;
  runtime.hunterFacing = facingTowardHorizontalTarget(hunterX, playerX, runtime.hunterFacing);
  return runtime.hunterFacing;
}

function drawTreeholeScene() {
  const tree = currentTreeholeConstruction();
  if (!tree?.nodes?.length) return;
  syncOffBoardHunterDisplay();
  const runtime = treeholeRuntime(tree);
  const byId = new Map(tree.nodes.map((node) => [node.id, node]));
  const edges = tree.edges.map(([from, to]) => { const a = treeholeNodePoint(byId.get(from), tree); const b = treeholeNodePoint(byId.get(to), tree); return `<line class="map-edge" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`; }).join("");
  const artifactTargets = playerArtifactTargetIds(tree, runtime.player);
  const nodes = tree.nodes.map((node) => {
    const point = treeholeNodePoint(node, tree); const size = node.type === "final" ? FINAL_ICON_SIZE : NODE_ICON_SIZE;
    return auxiliaryNodeMarkup(node, { point, size, layer: "treehole", isPlayer: runtime.player === node.id, artifactTarget: artifactTargets.has(node.id) });
  }).join("");
  const playerPoint = treeholeNodePoint(byId.get(runtime.player), tree);
  const flowerbeds = flowerbedMarkup(tree, treeholeNodePoint, mapGridLayout(tree), "treehole");
  const markup = `<g class="treehole-map-layer" aria-label="树洞 ${tree.id}">${flowerbeds}${edges}${nodes}<g class="treehole-player-token">${operatorAnimationMarkup(playerPoint)}</g></g>`;
  const oldOperatorLayer = svg.querySelector(".operator-foreign");
  svg.querySelectorAll("video").forEach((video) => {
    if (!oldOperatorLayer?.contains(video)) disposeVideoElement(video);
  });
  svg.innerHTML = `<defs>${effectMapClips(tree, null, null, "treehole")}<filter id="glow"><feGaussianBlur stdDeviation="4" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>${markup}`;
  restoreOperatorLayer(oldOperatorLayer);
  prepareMapViewport();
  syncHunterStagingScale();
  svg.dataset.lcbStaticRenderKey = `treehole:${tree.id}:${tree.nodes.map((node) => `${node.id}:${node.type}`).join("|")}:${runtime.player}:${state.operatorAnimation}`;
  updateTurnIndicator();
  updateReadout();
  updateC4ItemDemandControls();
  updateFangItemDemandControls();
  updateCorpseRevealControls();
  updateB4ChallengeControls();
  updateBeastArtifactControls();
  syncOperatorVideo();
}
function nodeMap(map = currentConstruction()) {
  if (!map) return new Map();
  let cached = nodeMapCache.get(map);
  if (!cached || cached.nodes !== map.nodes || cached.nodeCount !== map.nodes.length) {
    cached = { nodes: map.nodes, nodeCount: map.nodes.length, map: new Map(map.nodes.map((node) => [node.id, node])) };
    nodeMapCache.set(map, cached);
  }
  return cached.map;
}
function twistedLinksCacheKey() {
  return state.twistedLinks.map(([from, to]) => `${from}>${to}`).join("|");
}
function adjacencyMap(map = currentConstruction(), includeTwisted = false) {
  if (!map) return new Map();
  let cached = adjacencyCache.get(map);
  if (!cached || cached.edgeCount !== map.edges.length) {
    const base = new Map(map.nodes.map((node) => [node.id, []]));
    map.edges.forEach(([a, b]) => { if (base.has(a) && base.has(b)) { base.get(a).push(b); base.get(b).push(a); } });
    cached = { edgeCount: map.edges.length, base, twistedKey: "", twisted: null };
    adjacencyCache.set(map, cached);
  }
  if (!includeTwisted) return cached.base;
  const key = twistedLinksCacheKey();
  if (cached.twistedKey === key && cached.twisted) return cached.twisted;
  const twisted = new Map([...cached.base.entries()].map(([id, neighbors]) => [id, [...neighbors]]));
  state.twistedLinks.filter(([a, b]) => twisted.has(a) && twisted.has(b)).forEach(([a, b]) => { twisted.get(a).push(b); twisted.get(b).push(a); });
  cached.twistedKey = key; cached.twisted = twisted;
  return twisted;
}
function weightedAdjacencyMap(map = currentConstruction()) {
  if (!map) return new Map();
  const key = twistedLinksCacheKey();
  let cached = weightedAdjacencyCache.get(map);
  if (cached?.key === key && cached.edgeCount === map.edges.length) return cached.map;
  const adjacency = adjacencyMap(map, false);
  const weighted = new Map([...adjacency.entries()].map(([id, neighbors]) => [id, neighbors.map((next) => ({ id: next, weight: 1 }))]));
  state.twistedLinks.forEach(([from, to]) => {
    if (weighted.has(from) && weighted.has(to)) { weighted.get(from).push({ id: to, weight: 0 }); weighted.get(to).push({ id: from, weight: 0 }); }
  });
  weightedAdjacencyCache.set(map, { key, edgeCount: map.edges.length, map: weighted });
  return weighted;
}
function shortestPath(start, target, map = currentConstruction(), includeTwisted = false, blocked = new Set()) {
  if (!start || !target) return [];
  if (start === target) return [start];
  const adjacency = adjacencyMap(map, false); if (!adjacency.has(start) || !adjacency.has(target)) return [];
  if (!includeTwisted) {
    const queue = [start]; const previous = new Map([[start, null]]);
    for (let index = 0; index < queue.length; index += 1) {
      const current = queue[index];
      for (const next of adjacency.get(current)) {
        if (previous.has(next) || blocked.has(next)) continue;
        previous.set(next, current); queue.push(next);
        if (next === target) { const path = [target]; let cursor = target; while (previous.get(cursor)) { cursor = previous.get(cursor); path.unshift(cursor); } return path; }
      }
    }
    return [];
  }
  const weighted = weightedAdjacencyMap(map);
  const distances = new Map([...weighted.keys()].map((id) => [id, Number.MAX_SAFE_INTEGER]));
  const previous = new Map(); const deque = [start]; distances.set(start, 0);
  while (deque.length) {
    const current = deque.shift();
    for (const next of weighted.get(current) || []) {
      const distance = distances.get(current) + next.weight;
      if (distance >= distances.get(next.id)) continue;
      distances.set(next.id, distance); previous.set(next.id, current);
      if (next.weight === 0) deque.unshift(next.id); else deque.push(next.id);
    }
  }
  if (distances.get(target) === Number.MAX_SAFE_INTEGER) return [];
  const path = [target]; let cursor = target;
  while (previous.has(cursor)) { cursor = previous.get(cursor); path.unshift(cursor); }
  return path;
}
function hunterPath(start, target, map = currentConstruction()) { return shortestPath(start, target, map, true); }
function hunterPathTowardTarget(from, target, map, includeTwisted = true) {
  const path = shortestPath(from, target, map, includeTwisted);
  if (path.length) return path;
  const targetNode = nodeMap(map).get(target);
  if (!targetNode || !nodeMap(map).has(from)) return [];
  const distances = includeTwisted ? hunterDistances(from, map)
    : new Map(map.nodes.map(({ id }) => [id, shortestPath(from, id, map)])
      .filter(([, route]) => route.length).map(([id, route]) => [id, route.length - 1]));
  const closest = closestReachableNode(map.nodes, targetNode, distances);
  return shortestPath(from, closest, map, includeTwisted);
}
function playerPath(start, target, map = currentConstruction(), includeTwisted = false, blocked = new Set()) {
  const routeMap = map?.playerPassages?.length ? { ...map, edges: [...map.edges, ...map.playerPassages] } : map;
  return shortestPath(start, target, routeMap, includeTwisted, blocked);
}
function a4PlayerMove(start, target, map, { crossingEmber = false } = {}) {
  const reportedArtifact = Boolean($("#a4PlayerArtifactUsed")?.checked);
  if (crossingEmber) return { usedArtifact: reportedArtifact, route: [start, target] };
  const blocked = a4FootBlockers({ ...map, mapEffects: state.mapEffects }, []);
  const walkingRoute = playerPath(start, target, map, false, blocked);
  const usedArtifact = reportedArtifact || walkingRoute.length === 0;
  return { usedArtifact, route: usedArtifact ? [start, target] : walkingRoute };
}
function hunterDistances(target, map = currentConstruction()) {
  const distances = new Map(); if (!nodeMap(map).has(target)) return distances;
  const key = twistedLinksCacheKey();
  let cached = hunterDistanceCache.get(map);
  if (!cached || cached.key !== key || cached.edgeCount !== map.edges.length) {
    cached = { key, edgeCount: map.edges.length, entries: new Map() };
    hunterDistanceCache.set(map, cached);
  }
  const remembered = cached.entries.get(target);
  if (remembered) return remembered;
  const weighted = weightedAdjacencyMap(map);
  const deque = [target]; distances.set(target, 0);
  while (deque.length) {
    const current = deque.shift();
    for (const next of weighted.get(current) || []) {
      const distance = distances.get(current) + next.weight;
      if (distance >= (distances.get(next.id) ?? Number.MAX_SAFE_INTEGER)) continue;
      distances.set(next.id, distance);
      if (next.weight === 0) deque.unshift(next.id); else deque.push(next.id);
    }
  }
  cached.entries.delete(target);
  cached.entries.set(target, distances);
  // Keep only a handful of recent player/spawn targets per construction; the
  // catalog may contain many maps and a large per-map cache would itself turn
  // into a long-session memory sink.
  while (cached.entries.size > 8) cached.entries.delete(cached.entries.keys().next().value);
  return distances;
}
function farthestNode(from) {
  const map = currentConstruction(); let best = from; let bestDistance = -1;
  const distances = hunterDistances(from, map);
  map.nodes.forEach((node) => { const distance = Number(distances.get(node.id) ?? -1); if (distance > bestDistance) { best = node.id; bestDistance = distance; } });
  return best;
}
function availableProtoSpawnNodes(map) {
  return (map.protoSpawnNodes || []).filter((id) => id !== state.player && nodeMap(map).has(id));
}
function hunterSpawnPosition(id, map = currentConstruction()) {
  if (Number(map?.floor) === 1) return null;
  if (id === "proto" && Number(map.floor) === 6) {
    const [first] = availableProtoSpawnNodes(map);
    if (first) return first;
  }
  const hunter = createHunter(id, null);
  const position = hunter.spawnPosition?.({
    nodes: map.nodes.map((node) => ({ ...node })),
    edges: map.edges.map(([from, to]) => [from, to]),
    player: state.player,
    farthestNode: state.player ? farthestNode(state.player) : map.start,
    twistedLinks: state.twistedLinks.map(([from, to]) => [from, to])
  });
  return position === null || typeof position === "string" ? position : (state.player ? farthestNode(state.player) : map.start);
}
function initializeB6Encounter(map = currentConstruction()) {
  if (state.activeHunterId !== "b6" || (state.hunterPreparation && !hunterPreparationRevealed())) return;
  if (!state.hunterMemory.enraged) state.hunter = null;
  if (state.hunterMemory.enraged) {
    if (!state.hunterAnimating) {
      state.hunterAnimation = "idle_02"; delete state.hunterUnitAnimations.primary;
      state.hunterMemory.b6TransformPending = false;
    }
    return;
  }
  const hunter = createHunter("b6", null);
  if (!state.hunterMemory.b6Initialized) {
    // Migrate an old active encounter without rerolling an existing target.
    if (state.hunterMemory.summonNode || state.hunterMemory.peaceUntil != null) state.hunterMemory.b6Initialized = true;
    else {
      state.mapEffects = state.mapEffects.filter((effect) => effect.summonId !== "b6-summon");
      hunter.initialCommands(buildHunterContext(map, hunter, pursuitPlayer()), state.hunterSteps)
        .forEach((command) => applyHunterCommand(command, map));
    }
  }
  if (state.hunterMemory.summonNode && !state.mapEffects.some((effect) => effect.summonId === "b6-summon" && effect.nodeId === state.hunterMemory.summonNode)) {
    applyHunterCommand({ type: "effect", effect: "summon", summonId: "b6-summon", nodeId: state.hunterMemory.summonNode, expiresTurn: state.hunterMemory.summonUntil }, map, { restoringSummon: true });
  }
}
function b6EntryPoint() {
  const body = $("#offMapHunterDisplay [data-b6-body]")?.getScreenCTM();
  const map = svg.getScreenCTM();
  if (body && map) return new DOMPoint(body.e, body.f).matrixTransform(map.inverse());
  const { x, y } = svg.viewBox.baseVal;
  return { x: x + 58, y: y + 94 };
}
function offMapHunterExampleMarkup() {
  if (state.activeMapLayer === "treehole") return "";
  const hunter = createHunter(state.activeHunterId);
  const isB6Body = hunter.id === "b6" && !state.hunterMemory.enraged;
  const blackSnakeCasting = hunter.id === "black-snake" && state.hunterAnimation === "skill_1";
  if (state.floor === 1 || (!hunter.offMapExample && !isB6Body)
    || (state.hunterPreparation && !hunterPreparationRevealed())) return "";
  const definition = enemyDefinition();
  const animation = isB6Body ? "idle" : blackSnakeCasting ? "skill_1" : resolveHunterRestAnimation(hunter, definition?.animations);
  const asset = definition?.animations?.[animation];
  if (!asset?.path) return "";
  const exampleScale = hunter.id === "black-snake" ? 1.9 : hunter.id === "terminal" ? 1.5 : 1.2;
  const displayScale = hunterSpriteScale(asset) * exampleScale;
  const ground = hunterGroundOffset(definition, asset, { displayScale });
  const url = hunterAnimationUrl(animation);
  const bodyAttributes = isB6Body ? ' data-b6-body="true" data-b6-off-node="true"' : "";
  return `<g class="offmap-hunter-example" data-offmap-hunter="${hunter.id}"${bodyAttributes} aria-label="${escapeHtml(hunterDisplayName())} · 场外示例"><foreignObject class="hunter-foreign hunter-foreign-padded" ${hunterViewport(definition)}><video class="offmap-example-video hunter-video-outlined${isB6Body ? " b6-body-video" : ""}" data-example-hunter="${hunter.id}" data-animation="${animation}" style="--hunter-scale:${displayScale};--hunter-ground-x:${ground.x}px;--hunter-ground-y:${ground.y}px" src="${url}" autoplay muted playsinline${asset.loop ? " loop" : ""}></video></foreignObject></g>`;
}
let offMapExampleMarkup = "";
function syncOffBoardHunterDisplay() {
  syncWangHunterDisplay();
  const example = $("#offMapHunterDisplay");
  const markup = offMapHunterExampleMarkup();
  const previous = example.querySelector(".offmap-example-video");
  if (offMapExampleMarkup !== markup || (markup && !previous?.getAttribute("src"))) {
    const held = example.querySelector(".offmap-previous");
    const decoded = previous?.readyState >= 2 ? previous : held;
    const keep = markup && decoded?.dataset.exampleHunter === state.activeHunterId ? decoded : null;
    for (const layer of [previous, held]) if (layer && layer !== keep) disposeVideoElement(layer);
    example.innerHTML = markup;
    example.setAttribute("viewBox", state.activeHunterId === "terminal" ? "-132 -188 264 220" : "-105 -150 210 175");
    offMapExampleMarkup = markup;
    if (keep) {
      const next = example.querySelector(".offmap-example-video");
      keep.pause();
      keep.classList.replace("offmap-example-video", "offmap-previous");
      next.after(keep);
      onSpriteFrame(next, () => {
        if (keep.parentElement === next.parentElement && keep.isConnected) disposeVideoElement(keep);
      });
    }
  }
  example.toggleAttribute("hidden", !markup);
  $("#offBoardHunterDisplay").hidden = !markup && $("#wangHunterDisplay").hidden;
  ensureOffMapExamplePlayback();
}
function ensureOffMapExamplePlayback() {
  const videos = $("#offBoardHunterDisplay")?.querySelectorAll(".offmap-example-video, .offmap-previous") || [];
  videos.forEach((video) => {
    video.muted = true;
    video.playsInline = true;
    video.autoplay = true;
    video.addEventListener("canplay", () => video.play?.().catch(() => {}), { once: true });
    if (video.paused || video.readyState < 2) video.play?.().catch(() => {});
  });
}
function b6LureTarget(map) {
  const lure = state.countermeasures.instinctTarget?.nodeId;
  return state.activeHunterId === "b6" && state.hunterMemory.enraged && nodeMap(map).has(lure) ? lure : null;
}
function advanceB6Hunter(map, { skipMovement = false, onSettled } = {}) {
  initializeB6Encounter(map);
  const hunter = createHunter("b6", state.hunter); hunter.steps = state.hunterSteps;
  const context = buildHunterContext(map, hunter, pursuitPlayer());
  context.moveBudget = hunter.beginTurn(skipMovement ? 0 : undefined); context.turn = hunter.steps;
  context.skipMovement = skipMovement;
  const beforePosition = state.hunter;
  const wasTransformed = Boolean(state.hunterMemory.enraged);
  const preAttacks = hunter.attack(context);
  const lure = b6LureTarget(map);
  const movementContext = lure ? { ...context, ...hunterTargetContext(map, hunter.position, lure) } : context;
  const commands = hunter.move(movementContext);
  const transforming = commands.some((command) => command.effect === "b6-transform");
  const entry = transforming ? b6EntryPoint() : null;
  state.hunterSteps = hunter.steps; state.hunterAnimating = true;
  const points = beforePosition && nodeMap(map).has(beforePosition) ? [nodePoint(nodeMap(map).get(beforePosition), map)] : [];
  const teleports = [];
  commands.forEach((command) => {
    const result = applyHunterCommand(command, map);
    if (result.moved) {
      const next = nodeMap(map).get(state.hunter);
      if (next) { if (result.portal) teleports.push(points.length - 1); points.push(nodePoint(next, map)); }
    }
  });
  if (beforePosition && points.length > 1) state.hunterRenderPoint = points[0];
  if (transforming) {
    const destination = hunterPointAt(state.hunter, map);
    points.push(entry, destination);
    state.hunterRenderPoint = entry;
    state.hunterFacing = destination.x < entry.x ? -1 : 1;
    state.hunterAnimation = "move";
  }
  else state.hunterAnimation = wasTransformed ? "idle_02" : "idle";
  state.hoverPreviewCache = null; clearHunterPreview(); drawMap();
  const settle = () => {
    state.hunterAnimating = false; state.hunterRenderPoint = null;
    state.hunterMemory.b6TransformPending = false;
    state.playerItemUse = null; state.playerMoved = false;
    state.countermeasures.instinctTarget = null;
    completeManualHunterTurn();
    delete state.hunterUnitAnimations.primary;
    setHunterAnimation(state.hunterMemory.enraged ? "idle_02" : "idle");
    drawMap();
    onSettled?.();
  };
  const resolveAttack = () => {
    state.hunterRenderPoint = null; state.hunterMemory.b6TransformPending = false;
    const attacks = preAttacks.length ? preAttacks : hunter.attack({ ...context, hunter: state.hunter });
    let totemImpact;
    attacks.forEach((command) => applyHunterCommand(command, map, { deferTotemImpact: (impact) => { totemImpact = impact; } }));
    if (attacks.length) playHunterUnitSequenceIndependent([{
      unitId: "primary", animation: "attack_02", duration: 1000,
      ...attackImpactStep("primary", "attack_02", totemImpact),
    }], settle);
    else settle();
  };
  if (transforming) {
    animateHunterTrajectories([{ unitId: "primary", points }], "move", () => {
      playHunterUnitSequenceIndependent([{ unitId: "primary", animation: "start", duration: 3000 }], resolveAttack);
    });
  } else if (points.length > 1) {
    animateHunterTrajectories([{ unitId: "primary", points, teleports }], "move_02", resolveAttack);
  } else resolveAttack();
}
function freshHunterMemory(position = state.hunter) {
  if (state.activeHunterId === "lorentz") return { lorentzAngle: -Math.PI / 2, lorentzAtStartingPosition: true, lorentzSweepNodeIds: [], lorentzBeamNodeIds: [] };
  if (state.activeHunterId === "zuba") return { zubaGuessesLeft: 3, zubaLastAnswerTurn: -1, zubaSolved: false };
  if (state.activeHunterId === "b6") return { b6Initialized: false };
  if (!position) return {};
  if (state.activeHunterId === "c2") return { visitedNodes: [position] };
  if (state.activeHunterId === "b3") return { kingdomNodes: [] };
  return state.activeHunterId === "a2" ? { activeUnit: "primary", a2Started: false, a2RangeVisible: false, a2RangeCenter: null, lastAttackTarget: null, lastAttackOrigin: null } : {};
}
// Keep labels total: advanced hunters such as A-4 intentionally have no
// primary token on the map.
function hunterUnitsSnapshot() {
  const units = [];
  if (state.hunter) units.push({ unitId: "primary", hunterId: state.activeHunterId, position: state.hunter, alive: true });
  for (const unit of state.hunterUnits || []) if (unit?.alive !== false && unit.position) units.push({ ...unit });
  return units;
}
function corpseHuntersRevealed() {
  return state.hunterMemory?.corpseRevealed === true && !state.moving && !state.hunterAnimating;
}
function clearCorpsePreview() {
  window.clearTimeout(state.hoverTimer);
  stopHunterPreviewBlink();
  state.hoverPreviewCache = null;
  state.hoverPreviewNode = null; state.hoverPreviewPath = []; state.hoverPreviewUnits = [];
  for (const layer of svg.querySelectorAll(".hunter-preview-layer, .hunter-route-layer")) {
    layer.querySelectorAll("video").forEach(disposeVideoElement);
    layer.replaceChildren();
    delete layer.dataset.markup; delete layer.dataset.path;
  }
}
function concealCorpseHunters() {
  if (state.activeHunterId !== "corpse" || state.hunterPreparation) return;
  state.hunterMemory.corpseRevealed = false;
  delete state.hunterMemory.corpseRevealUntil;
  clearCorpsePreview();
  // Hide immediately, before player interpolation starts; do not rebuild the
  // player's DOM token while that same token is about to be animated.
  svg.querySelectorAll(".actor-layer [data-hunter-unit]").forEach((token) => {
    token.setAttribute("display", "none");
    token.querySelectorAll("video").forEach((video) => video.pause());
  });
  svg.querySelectorAll(".map-node.is-hunter").forEach((node) => node.classList.remove("is-hunter"));
}
function updateCorpseRevealControls() {
  const panel = $("#corpseRevealControls");
  const button = $("#corpseRevealButton");
  if (!panel || !button) return;
  const visible = state.activeHunterId === "corpse" && !state.hunterPreparation && state.hunterStarted;
  panel.hidden = !visible;
  button.disabled = state.moving || state.hunterAnimating;
}
let summonerMinesVisible = false;
function updateSummonerMineControls() {
  const visible = state.activeHunterId === "summoner" && state.hunterStarted
    && !state.hunterPreparation && state.activeMapLayer !== "treehole";
  $("#summonerMineControls").hidden = !visible;
  const button = $("#summonerMineToggle");
  button.setAttribute("aria-pressed", String(summonerMinesVisible));
  button.querySelector("span").textContent = summonerMinesVisible ? "开" : "关";
  const status = $("#summonerMineStatus");
  const mines = state.hunterMemory.hiddenMineNodeIds;
  status.hidden = !visible || !summonerMinesVisible;
  const message = Array.isArray(mines) ? `剩余 ${mines.length} 枚地雷` : "玩家首次落定后布雷。";
  if (status.textContent !== message) status.textContent = message;
}
function revealCorpseHunters() {
  if (state.activeHunterId !== "corpse" || state.hunterPreparation || !state.hunterStarted || state.moving || state.hunterAnimating) return false;
  state.hunterMemory.corpseRevealed = true;
  delete state.hunterMemory.corpseRevealUntil;
  clearCorpsePreview();
  addLog("玩家确认已丢弃加工品，仅揭示裹骸死士当前位置；玩家下次移动后恢复隐形。", "warning");
  drawMap();
  return true;
}
function updateZubaControls() {
  const panel = $("#zubaControls");
  if (!panel) return;
  panel.hidden = state.activeHunterId !== "zuba" || !state.hunterStarted
    || state.hunterMemory.zubaSolved;
  if (panel.hidden) return;
  const remaining = Number(state.hunterMemory.zubaGuessesLeft ?? 3);
  $("#zubaGuessStatus").textContent = `剩余猜测：${remaining}`;
  const disabled = remaining <= 0 || state.ap <= 0 || state.hunterMemory.pursuitTriggered || state.moving || state.hunterAnimating
    || Number(state.hunterMemory.zubaLastAnswerTurn) === Number(state.hunterSteps);
  $("#zubaCorrectButton").disabled = disabled;
  $("#zubaIncorrectButton").disabled = disabled;
  panel.querySelector(".artifact-choice-actions").toggleAttribute("data-hunter-input", !disabled && !fullyManualControl());
}
function recordZubaAnswer(correct) {
  const memory = state.hunterMemory;
  if (state.activeHunterId !== "zuba" || !state.hunterStarted || memory.zubaSolved || memory.pursuitTriggered
    || state.moving || state.hunterAnimating || state.ap <= 0 || Number(memory.zubaGuessesLeft ?? 3) <= 0
    || Number(memory.zubaLastAnswerTurn) === Number(state.hunterSteps)) return;
  memory.zubaLastAnswerTurn = Number(state.hunterSteps || 0);
  if (correct) {
    memory.zubaSolved = true;
    state.hunter = null;
    completeManualHunterTurn();
    addLog("玩家答对，祖巴伊达姆消失。", "good");
  } else {
    memory.zubaGuessesLeft = Number(memory.zubaGuessesLeft ?? 3) - 1;
    addLog(`玩家答错，剩余 ${memory.zubaGuessesLeft} 次猜测机会。`, "warning");
    if (memory.zubaGuessesLeft === 0) {
      completeManualHunterTurn();
      applyHunterCommand({ type: "attack", target: pursuitPlayer(), trigger: "zuba-failed-guess" }, currentConstruction());
    }
  }
  drawMap();
}
function startZubaSkill() {
  const memory = state.hunterMemory;
  if (state.activeHunterId !== "zuba" || !state.hunterStarted || !state.hunter
    || memory.zubaSkillPlayed || state.hunterAnimating || state.moving) return;
  memory.zubaSkillPlayed = true;
  state.hunterAnimating = true;
  updateTurnIndicator();
  updateZubaControls();
  playHunterSequence([{ animation: "skill_1_begin", waitForEnd: true }], () => {
    state.hunterAnimating = false;
    setHunterAnimation("idle");
    drawMap();
  });
}
function updateB4ChallengeControls() {
  const panel = $("#b4ChallengeControls");
  if (!panel) return;
  const wasHidden = panel.hidden;
  panel.hidden = state.activeHunterId !== "b4" || !state.hunterMemory?.b4ChallengePending;
  if (wasHidden && !panel.hidden) panel.scrollIntoView({ block: "nearest" });
}
function resolveB4Challenge(success) {
  if (state.activeHunterId !== "b4" || !state.hunterMemory?.b4ChallengePending) return false;
  recordUndo();
  state.hunterMemory.b4ChallengePending = false;
  if (success) {
    state.hunterMemory.b4ChallengeWon = true;
    state.hunterMemory.pursuitTriggered = false;
    state.hunter = null;
    addLog("玩家以当前编队通过 16-12 深埋地底常规模式，狂躁异质裂兽消失。", "good");
  } else if (triggerPursuit("b4-challenge-failed")) {
    addLog("玩家未能通过 16-12 挑战，狂躁异质裂兽发起追猎。", "danger");
  }
  updateB4ChallengeControls();
  drawMap();
  return true;
}
function unitPosition(unitId = "primary") {
  if (unitId === "primary") return state.hunter;
  return state.hunterUnits.find((unit) => unit.unitId === unitId && unit.alive !== false)?.position || null;
}
function deathWillProtoAttack() {
  const unitId = "death-will-proto";
  if (state.activeHunterId !== "death-will" || !state.hunter || unitPosition(unitId) !== state.hunter) return null;
  return { type: "attack", unitId, target: pursuitPlayer(), trigger: "death-will-proto-contact" };
}
function setUnitPosition(unitId, position) {
  if (!position) return;
  if (unitId === "primary") state.hunter = position;
  else if (unitId === "ember-dog") sideRuntime().hunter = position;
  else {
    const unit = state.hunterUnits.find((candidate) => candidate.unitId === unitId);
    if (unit) unit.position = position;
  }
}
function alignHunterToCommandStart(unitId, commandFrom) {
  const actual = unitPosition(unitId);
  if (!actual || !commandFrom || actual === commandFrom) return { position: actual, teleported: false, from: actual };
  if (twistedDestination(actual) !== commandFrom) return { position: actual, teleported: false, from: actual };
  // Hunter rules omit zero-cost portal edges from their movement budget. The
  // next command therefore starts at the paired endpoint while the logical
  // state still contains the entrance. Resolve that implicit teleport before
  // validating the road command.
  setUnitPosition(unitId, commandFrom);
  addLog(`追猎者通过曲折密道：${nodeLabel(nodeMap().get(actual))} → ${nodeLabel(nodeMap().get(commandFrom))}`, "good");
  return { position: commandFrom, teleported: true, from: actual };
}
function mapEffectIdentity(effect) {
  const type = String(effect?.effect || "");
  if (!type) return null;
  // These effects describe the current rule state, not an event history. A
  // fresh command supersedes the previous snapshot; retaining every turn's
  // copy made long sessions spend more time cloning, filtering and rendering
  // stale overlays than resolving hunter actions.
  if (["flowerbed", "thread-control", "kingdom", "flame-mark", "floor-lock", "contact-countdown", "b6-peace", "hunter-sleep", "b6-transform", "black-snake-fire", "terminal-wave", "mechanist-star"].includes(type)) return type;
  if (type === "summoner-reveal") return type;
  if (["artillery-lock", "artillery-impact", "lorentz-laser"].includes(type)) return type;
  if (["bolivar-lock", "bolivar-warning", "bolivar-seal", "summon", "c3-enrage"].includes(type)) {
    return `${type}:${effect.nodeId || effect.summonId || effect.unitId || "primary"}`;
  }
  return null;
}
function appendMapEffect(command) {
  const effect = { ...command, turn: state.hunterSteps };
  const identity = mapEffectIdentity(effect);
  if (identity) state.mapEffects = state.mapEffects.filter((item) => mapEffectIdentity(item) !== identity);
  state.mapEffects.push(effect);
  // Unknown/custom effects are still supported, but never allowed to grow an
  // unbounded event log in renderer state. Keep the newest effects because
  // they are the only ones relevant to the current turn/readout.
  if (state.mapEffects.length > MAP_EFFECT_LIMIT) state.mapEffects.splice(0, state.mapEffects.length - MAP_EFFECT_LIMIT);
  return effect;
}
function floorMeta(floor = state.floor) { return state.catalog?.floors?.find((item) => item.id === floor) || null; }
function mapDisplayName(map) { return map?.name || floorMeta(map?.floor)?.name || ""; }
function nodeLabel(node) { if (!node) return "off-map"; return `${mapDisplayName(currentConstruction()) || `${ROMAN[state.floor - 1]}层`} · ${state.constructionId} · r${node.row} · c${node.column}`; }
function typeLabel(type) { return ({ battle: "作战", battle_normal: "作战", battle_elite: "紧急作战", battle_boss: "险路恶敌", final: "险路尽头", door: "曲折密道", portal: "曲折密道", event: "不期而遇", shop: "诡意行商", secret_shop: "秘境行商", rest: "安全的角落", light: "羽瞰点", wish: "得偿所愿", loss_gain: "失与得", wonderland: "误入奇境", emergency_aid: "应急助力", resident: "“居民”据点", scout: "先行一步", fate: "命运所指", empty: "林间空地", unknown_fierce: "未知的凶戾", unknown_occult: "未知的诡秘", unknown: "未知节点", duel: "狭路相逢", exit_path: "险路小径" })[type] || "节点"; }
const NODE_PICKER_TYPES = Object.freeze(["empty", "battle_normal", "battle_elite", "final", "door", "event", "shop", "secret_shop", "rest", "light", "wish", "loss_gain", "wonderland", "emergency_aid", "resident", "scout", "fate", "unknown_fierce", "unknown_occult", "unknown", "duel", "exit_path", "battle_boss"]);
// The six entries below are verified asset variants, not verified enemy identities.
// Keep their user-facing semantic name generic instead of inferring names from asset keys.
const BOSS_NODE_OPTIONS = Object.freeze([
  { id: "battle_boss:battleMidBossShdbjg", type: "battle_boss", assetKey: "battleMidBossShdbjg", label: "险路恶敌" },
  { id: "battle_boss:battleMidBossShsgzd", type: "battle_boss", assetKey: "battleMidBossShsgzd", label: "险路恶敌" },
  { id: "battle_boss:battleMidBossShwksc", type: "battle_boss", assetKey: "battleMidBossShwksc", label: "险路恶敌" },
  { id: "battle_boss:battleBossCadejo", type: "battle_boss", assetKey: "battleBossCadejo", label: "险路恶敌" },
  { id: "battle_boss:battleBossShchmr", type: "battle_boss", assetKey: "battleBossShchmr", label: "险路恶敌" },
  { id: "battle_boss:battleBossShorbb", type: "battle_boss", assetKey: "battleBossShorbb", label: "险路恶敌" }
]);
const NODE_PICKER_OPTIONS = Object.freeze([
  ...NODE_PICKER_TYPES.filter((type) => type !== "battle_boss").map((type) => ({ id: type, type, label: typeLabel(type) })),
  ...BOSS_NODE_OPTIONS
]);
const MARKER_LABELS = { event: "不期而遇", battle: "作战", emergency: "紧急作战", shop: "诡意行商", secretShop: "秘境行商", light: "羽瞰点", portal: "曲折密道", resident: "“居民”据点", scout: "先行一步", fate: "命运所指", unknownFierce: "未知的凶戾", unknownOccult: "未知的诡秘" };
const MARKER_ICONS = { event: "✧", battle: "⚔", emergency: "‼", shop: "¤", secretShop: "⌂", light: "⌖", portal: "↔", resident: "♟", scout: "➤", fate: "◇", unknownFierce: "?", unknownOccult: "?" };
function markerLabel(type) { return MARKER_LABELS[type] || "调试节点"; }
function markerIcon(type) { return MARKER_ICONS[type] || "•"; }
function assetDefinition(section, key) {
  return key.split(".").reduce((value, part) => value?.[part], state.assets?.[section]) || null;
}
function assetUrl(section, key) {
  const asset = assetDefinition(section, key);
  if (!asset?.path) return "";
  const basePath = String(state.assets?.basePath || "assets").replace(/^\/+|\/+$/g, "");
  const relativePath = String(asset.path).replaceAll("\\", "/").replace(/^\/+/, "");
  const revision = String(asset.revision || state.assets?.assetRevision || "").trim();
  return `${basePath}/${relativePath}${revision ? `?v=${encodeURIComponent(revision)}` : ""}`;
}
function hunterMusicTrack(id) {
  const intro = assetUrl("sounds", `hunterMusic.${id}.intro`);
  const loop = assetUrl("sounds", `hunterMusic.${id}.loop`);
  return loop ? { key: `${state.floor}:${id}`, title: id === "s" ? "追击音乐" : "背景音乐", intro, loop } : null;
}
function syncHunterMusic(options) {
  const revealed = state.gacha.pendingResult?.musicRevealed && $("#hunterGachaDialog").open;
  const id = revealed ? state.gacha.pendingResult.definition.id
    : state.hunterPreparation && !hunterPreparationRevealed() ? "" : state.activeHunterId;
  hunterMusic?.select(hunterMusicTrack(id), options);
}
function svgAsset(section, key, x, y, width, height, className = "asset-image") {
  const href = assetUrl(section, key); if (!href) return "";
  const fit = assetDefinition(section, key)?.fit === "cover" ? "xMidYMid slice" : "xMidYMid meet";
  return `<image class="${className}" href="${href}" x="${x}" y="${y}" width="${width}" height="${height}" preserveAspectRatio="${fit}" aria-hidden="true"/>`;
}
function intrusiveCallRevealed() {
  return state.activeHunterId === "s" && (!state.hunterPreparation || hunterPreparationRevealed());
}
function intrusivePortraitUrl() {
  return intrusiveCallRevealed() ? assetUrl("enemies", "s.avatar") : "";
}
function syncMapBackground() {
  const stage = $("#mapStage");
  const intrusive = intrusivePortraitUrl() && assetUrl("backgrounds", "intrusiveCall");
  const treehole = state.activeMapLayer === "treehole";
  const source = intrusive || assetUrl("backgrounds", treehole ? "treehole" : `floor.${state.floor}`)
    || assetUrl("backgrounds", "map");
  if (source) stage.style.setProperty("--map-art", `url("${source.replaceAll('"', "%22")}")`);
  else stage.style.removeProperty("--map-art");
  stage.style.setProperty("--map-art-opacity", intrusive ? "1" : treehole ? ".96" : ".78");
}
function createNodeTypeIcon(type, assetKey = "") {
  const key = assetKey || resolveNodeAssetKey({ type }, state.floor);
  const href = assetUrl("nodes", key);
  if (href) {
    const image = document.createElement("img");
    image.className = "node-context-preview"; image.alt = ""; image.loading = "lazy"; image.src = href;
    return image;
  }
  const fallback = document.createElement("span");
  fallback.className = `node-context-preview unknown-node-preview${type === "unknown" ? "" : " is-fallback"}`;
  fallback.textContent = "?";
  return fallback;
}
function appendNodeTypeChoiceContent(button, option) {
  const type = typeof option === "string" ? option : option.type;
  const icon = createNodeTypeIcon(type, typeof option === "string" ? "" : option.assetKey);
  const label = document.createElement("span"); label.className = "node-context-label"; label.textContent = typeof option === "string" ? typeLabel(type) : option.label;
  button.append(icon, label);
}
function updateNodeDebugPalette() {
  const palette = $("#nodeDebugPalette");
  const constructionLabel = $("#debugConstructionLabel");
  if (constructionLabel) constructionLabel.textContent = `${state.constructionId} · 第 ${state.floor} 层`;
  if (!palette) return;
  if (!state.debugMode) { palette.replaceChildren(); return; }
  palette.replaceChildren();
  for (const optionDefinition of NODE_PICKER_OPTIONS) {
    const type = optionDefinition.type;
    const option = document.createElement("button");
    option.type = "button"; option.className = "debug-node-option"; option.draggable = true;
    option.dataset.nodeType = type; option.dataset.nodeAsset = optionDefinition.assetKey || ""; option.setAttribute("aria-pressed", String(state.nodeTypeSelection === optionDefinition.id));
    option.classList.toggle("is-selected", state.nodeTypeSelection === optionDefinition.id);
    option.classList.toggle("is-boss-option", type === "battle_boss");
    appendNodeTypeChoiceContent(option, optionDefinition);
    option.title = optionDefinition.assetKey
      ? `${optionDefinition.label} · 图标素材 ${optionDefinition.assetKey}`
      : `替换为${optionDefinition.label}`;
    option.setAttribute("aria-label", option.title);
    option.addEventListener("click", () => setNodeDebugSelection(optionDefinition.id));
    option.addEventListener("dragstart", (event) => {
      if (!state.debugMode) { event.preventDefault(); return; }
      state.nodeTypeDragType = optionDefinition.id;
      event.dataTransfer.effectAllowed = "copy";
      event.dataTransfer.setData("application/x-lcb-node-type", optionDefinition.id);
      event.dataTransfer.setData("text/plain", optionDefinition.id);
    });
    option.addEventListener("dragend", () => { state.nodeTypeDragType = null; });
    palette.append(option);
  }
}
function setNodeDebugSelection(type) {
  const selected = NODE_PICKER_OPTIONS.find((option) => option.id === type);
  if (!state.debugMode || !selected) return false;
  state.nodeTypeSelection = state.nodeTypeSelection === type ? null : type;
  updateNodeDebugPalette();
  setDebugStatus(state.nodeTypeSelection
    ? `已选中${selected.label}：点击或拖到地图节点上替换。`
    : "已取消节点类型选择。");
  return true;
}
function setNodeDebugMode(enabled) {
  if (enabled && state.gameMode !== 1) return false;
  state.debugMode = Boolean(enabled);
  closeNodeContextMenu();
  const sidebar = $("#debugSidebar");
  const stage = $("#mapStage");
  if (sidebar) sidebar.hidden = !state.debugMode;
  stage?.classList.toggle("debug-mode", state.debugMode);
  document.querySelectorAll('[data-debug-mode="toggle"]').forEach((button) => {
    if (button.closest(".app-menu-popover")) {
      button.textContent = state.debugMode ? "退出节点调试模式" : "进入节点调试模式";
      button.setAttribute("aria-pressed", String(state.debugMode));
    }
  });
  if (!state.debugMode) {
    state.nodeTypeSelection = null;
    state.nodeTypeDragType = null;
    updateNodeDebugPalette();
    setDebugStatus("已退出节点调试模式。");
  } else {
    updateNodeDebugPalette();
    setDebugStatus("节点调试模式已开启：拖动图标替换，或点选类型后点击地图节点。");
    sidebar?.querySelector("[data-debug-mode='toggle']")?.focus({ preventScroll: true });
  }
  return state.debugMode;
}
function operatorDefinition() { return state.assets?.operators?.[state.operatorId] || null; }
function operatorClip(definition, animation) {
  const clips = definition?.animations;
  if (clips?.[animation]) return clips[animation];
  const idle = clips?.idle || Object.entries(clips || {}).find(([key]) => /^idle_\d+$/.test(key))?.[1];
  if (animation === "move") {
    const move = Object.entries(clips || {}).find(([key]) => /^move_\d+$/.test(key))?.[1];
    if (move || idle) return move || idle;
  }
  return clips?.relax || idle || clips?.default || Object.values(clips || {})[0];
}
function operatorAssetUrl(animation = state.operatorAnimation) {
  const definition = operatorDefinition(); const asset = operatorClip(definition, animation);
  if (!asset?.path) return "";
  if (asset.localStorageKey && state.operatorLocalUrls.has(asset.localStorageKey)) return state.operatorLocalUrls.get(asset.localStorageKey);
  const basePath = String(state.assets?.basePath || "assets").replace(/^\/+|\/+$/g, "");
  const revision = String(state.assets?.assetRevision || "").trim();
  const relativePath = String(asset.path).replaceAll("\\", "/").replace(/^\/+/, "");
  return `${basePath}/${relativePath}${revision ? `?v=${encodeURIComponent(revision)}` : ""}`;
}
function registerStoredOperatorAnimation(record) {
    const operatorId = record.operatorId || record.id;
    if (!operatorId || !record.animation || !record.blob) return;
    record.key ||= `${operatorId}:${record.animation}`;
    const previous = state.operatorLocalUrls.get(record.key);
    if (previous) URL.revokeObjectURL(previous);
    const url = URL.createObjectURL(record.blob);
    state.operatorLocalUrls.set(record.key, url);
    const definition = state.assets.operators[operatorId] ||= { displayName: `${record.characterName} · ${record.skinName}`, characterName: record.characterName, skinName: record.skinName, animations: {} };
    definition.characterName = record.characterName; definition.skinName = record.skinName;
    definition.displayName = `${record.characterName} · ${record.skinName}`;
    const randomIdle = isRandomOperatorAnimation(record.animation);
    definition.animations[record.animation] = { path: `local/${record.key}`, mime: "video/webm", loop: !randomIdle && !/^move/.test(record.animation), randomIdle, outlineProcessed: true, localStorageKey: record.key };
}
async function restoreStoredOperatorAssets() {
  for (const record of await listOperatorAnimations()) registerStoredOperatorAnimation(record);
}
function releaseVideoElement(video, { remove = true } = {}) {
  if (!video) return;
  releaseSpriteVideo(video);
  video.onended = null;
  video.onerror = null;
  video.pause?.();
  video.removeAttribute("src");
  video.load?.();
  if (remove) video.remove();
}
function setOperatorAnimation(animation, { resetIdle = true } = {}) {
  const definition = operatorDefinition();
  const next = animation === "move" || definition?.animations?.[animation] ? animation : "relax";
  window.clearTimeout(state.operatorHoldTimer); state.operatorHoldTimer = null;
  state.operatorAnimation = next;
  if ((next === "sit" || next === "sleep") && !definition.animations[next].randomIdle) {
    // The clips themselves may be shorter than the intended idle pose. Hold it
    // for the gameplay duration before allowing the normal relax loop again.
    state.operatorHoldTimer = window.setTimeout(() => { if (!state.moving && state.operatorAnimation === next) { setOperatorAnimation("relax"); drawMap(); } }, 8000 + Math.random() * 2000);
  }
  if (resetIdle) { window.clearTimeout(state.operatorIdleTimer); state.operatorIdleTimer = null; if (next === "relax") scheduleOperatorIdle(); }
  const status = $("#operatorStatus"); if (status) status.textContent = `${next === "relax" ? "休息" : next === "move" ? "移动" : next === "interact" ? "互动" : "特殊状态"} · ${next}`;
  // A move/interact request can happen between two map redraws. Transition the
  // live media layer immediately so the animation starts instead of waiting
  // for the next hunter update.
  if ((state.moving || next === "interact") && svg?.querySelector(".operator-video-active, .operator-video")) syncOperatorVideo({ restart: true });
}
function applyOperatorGroundAnchor(video, asset, { measure = false } = {}) {
  let anchor = operatorGroundAnchors.get(asset);
  const surface = measure && spriteSurface(video);
  if (!anchor && asset && surface) {
    try {
      anchor = operatorGroundAnchor(surface, OPERATOR_SIZE, OPERATOR_SIZE);
      if (anchor) operatorGroundAnchors.set(asset, anchor);
    } catch { /* keep the default alignment if the frame is unreadable */ }
  }
  // Keep the standing pose's horizontal origin across clips. The differing
  // poses and any authored horizontal movement then stay in the animation.
  const standing = operatorGroundAnchors.get(operatorClip(operatorDefinition(), "relax"));
  video.style.setProperty("--operator-ground-x", `${standing?.x ?? anchor?.x ?? 0}px`);
  video.style.setProperty("--operator-ground-y", `${anchor?.y ?? 16}px`);
  video.dataset.operatorHead = anchor?.head ?? -63;
}

function bindOperatorVideo(video, asset = operatorClip(operatorDefinition(), video?.dataset.animation)) {
  if (!video || video.__lcbEndedBound) return;
  video.addEventListener("ended", handleOperatorVideoEnded);
  video.__lcbEndedBound = true;
  applyOperatorGroundAnchor(video, asset, { measure: true });
  if (!operatorGroundAnchors.has(asset)) onSpriteFrame(video, () => {
    applyOperatorGroundAnchor(video, asset, { measure: true });
    syncPlayerCounterEffects();
  });
}
function restoreOperatorLayer(previous) {
  if (!previous) return;
  const replacement = svg.querySelector(".operator-foreign");
  if (!replacement) {
    previous.querySelectorAll("video").forEach(disposeVideoElement);
    return;
  }
  for (const attribute of ["x", "y"]) previous.setAttribute(attribute, replacement.getAttribute(attribute));
  replacement.replaceWith(previous);
}
function resumeVisibleAnimations() {
  // Chromium may throttle media inside SVG foreignObject while the tab/window
  // is occluded. Re-assert the active layer and playback when it becomes
  // visible again; this is idempotent and does not reset animation time.
  // Visibility/focus events can fire during the asynchronous boot fetch. Do
  // not call drawMap before the catalog exists: that used to abort boot and
  // leave an entirely empty map after switching back to the web view.
  if (document.visibilityState !== "visible" || !state.catalog?.constructions?.length || !svg) return;
  svg?.querySelectorAll(".operator-video, .hunter-video").forEach((video) => {
    if (video.classList.contains("operator-video-active") || video.classList.contains("hunter-video-active")) {
      video.style.visibility = "visible";
      video.style.opacity = "1";
      video.play?.().catch(() => {});
    }
  });
  ensureOffMapExamplePlayback();
  syncOperatorVideo();
  drawMap();
  ensureAnimatedActors();
}
function ensureAnimatedActors() {
  if (!svg || !state.catalog?.constructions?.length || !state.assets) return;
  const actorLayer = svg.querySelector(".actor-layer");
  if (!actorLayer) return;
  const playerVideo = actorLayer.querySelector(".operator-video");
  const hunterVideo = actorLayer.querySelector(".hunter-video");
  // A stale redraw can briefly leave the actor layer without its media nodes.
  // Recover the complete layer once, then let the normal synchronizers resume
  // playback. Do not repeatedly rebuild on every animation frame.
  if (!playerVideo || (state.activeHunterId !== "s" && state.hunter && !hunterVideo)) {
    svg.dataset.lcbStaticRenderKey = "";
    drawMap();
  }
  $("#mapStage").querySelectorAll(".operator-video, .hunter-video, .b6-body-video, .offmap-example-video").forEach((video) => {
    if (video.matches(".hunter-video-next,.operator-video-next")) return;
    video.style.visibility = "visible";
    video.style.opacity = "1";
    video.muted = true;
    video.playsInline = true;
    video.play?.().catch(() => {});
  });
  if (animationRecoveryTimer) window.clearTimeout(animationRecoveryTimer);
  animationRecoveryTimer = window.setTimeout(() => {
    animationRecoveryTimer = null;
    if (document.visibilityState === "visible") ensureAnimatedActorsOnce();
  }, 700);
}
function ensureAnimatedActorsOnce() {
  if (!svg || !state.catalog?.constructions?.length) return;
  const actorLayer = svg.querySelector(".actor-layer");
  if (!actorLayer) return;
  const playerVideo = actorLayer.querySelector(".operator-video");
  const hunterVideo = actorLayer.querySelector(".hunter-video");
  if (!playerVideo || (state.activeHunterId !== "s" && state.hunter && !hunterVideo)) {
    svg.dataset.lcbStaticRenderKey = "";
    drawMap();
  }
  syncOperatorVideo();
  setHunterAnimation(state.hunterAnimation);
}
function disposeVideoElement(video) {
  releaseVideoElement(video);
}
function disposeAnimationResources({ removeVisible = false } = {}) {
  pendingTotemImpact = null;
  cancelPlayerMotion();
  counterPlacementEffects.cancelWaterShot();
  movingHunterUnits.clear();
  woodsplitAfterimages.clear();
  if (state.hunterMotionFrame !== null) window.cancelAnimationFrame(state.hunterMotionFrame);
  state.hunterMotionFrame = null;
  window.clearTimeout(state.hunterAnimationTimer); state.hunterAnimationTimer = null;
  window.clearTimeout(state.operatorTimer); state.operatorTimer = null;
  window.clearTimeout(state.operatorIdleTimer); state.operatorIdleTimer = null;
  window.clearTimeout(state.operatorHoldTimer); state.operatorHoldTimer = null;
  window.clearTimeout(state.hoverTimer); state.hoverTimer = null;
  stopHunterPreviewBlink();
  state.hunterAnimationSequenceToken += 1;
  state.hunterVideoSwitchToken += 1;
  state.hunterVideoSwitchTokens = {};
  clearHunterPreloadCache();
  svg?.querySelectorAll(".operator-video-next, .hunter-video-next").forEach((video) => releaseVideoElement(video));
  if (removeVisible) {
    $("#mapStage")?.querySelectorAll("video").forEach((video) => releaseVideoElement(video, { remove: video.id !== "wangHunterVideo" }));
  }
}
function syncOperatorVideo({ restart = false } = {}) {
  const video = svg.querySelector(".operator-video-active") || svg.querySelector(".operator-video");
  if (!video) return;
  const url = operatorAssetUrl();
  const targetAsset = operatorClip(operatorDefinition(), state.operatorAnimation);
  const parent = video.parentElement;
  if (url && (video.getAttribute("src") !== url || video.dataset.animation !== state.operatorAnimation)) {
    if (parent) {
      const pending = parent.querySelector(".operator-video-next");
      if (pending?.getAttribute("src") === url && pending.dataset.animation === state.operatorAnimation) {
        pending.classList.toggle("operator-facing-left", state.operatorFacing < 0);
        return;
      }
      parent.querySelectorAll(".operator-video-next").forEach((stale) => releaseVideoElement(stale));
      const next = video.cloneNode(false);
      next.classList.toggle("operator-video-outlined", Boolean(targetAsset?.outlineProcessed));
      next.classList.remove("operator-video-active");
      next.classList.add("operator-video-next");
      next.style.opacity = "0";
      next.style.visibility = "visible";
      next.loop = Boolean(targetAsset?.loop || state.operatorAnimation === "relax");
      next.muted = true; next.playsInline = true; next.setAttribute("src", url);
      next.dataset.animation = state.operatorAnimation;
      next.classList.toggle("operator-facing-left", state.operatorFacing < 0);
      applyOperatorGroundAnchor(next, targetAsset);
      parent.appendChild(next);
      onSpriteFrame(next, () => {
        if (next.dataset.animation !== state.operatorAnimation || url !== operatorAssetUrl()) {
          releaseVideoElement(next);
          return;
        }
        bindOperatorVideo(next, targetAsset);
        next.style.opacity = "1";
        next.classList.add("operator-video-active");
        next.classList.remove("operator-video-next");
        video.classList.remove("operator-video-active"); video.style.opacity = "0";
        releaseVideoElement(video);
        syncPlayerCounterEffects();
      });
      next.onerror = () => releaseVideoElement(next);
      next.autoplay = true; next.load();
      next.play?.().catch(() => {});
      return;
    }
  }
  video.classList.add("operator-video-active");
  video.classList.remove("operator-video-next");
  video.classList.toggle("operator-video-outlined", Boolean(targetAsset?.outlineProcessed));
  video.loop = Boolean(targetAsset?.loop || state.operatorAnimation === "relax");
  video.dataset.animation = state.operatorAnimation;
  bindOperatorVideo(video);
  video.classList.toggle("operator-facing-left", state.operatorFacing < 0);
  parent?.querySelectorAll(".operator-video-next").forEach(stale => releaseVideoElement(stale));
  if (video.ended || restart) video.currentTime = 0;
  video.play?.().catch(() => {});
}
function scheduleOperatorIdle() {
  window.clearTimeout(state.operatorIdleTimer);
  if (state.operatorAnimation !== "relax") return;
  state.operatorIdleTimer = window.setTimeout(() => {
    if (state.moving || state.operatorAnimation !== "relax") return;
    const choices = Object.entries(operatorDefinition()?.animations || {})
      .filter(([key, asset]) => asset.randomIdle || ["sit", "sleep", "special"].includes(key))
      .map(([key]) => key);
    if (!choices.length) return;
    setOperatorAnimation(choices[Math.floor(Math.random() * choices.length)], { resetIdle: false }); drawMap();
  }, 6000);
}
function handleOperatorVideoEnded(event) {
  const video = event.currentTarget;
  const animation = video?.dataset?.animation;
  if (animation !== state.operatorAnimation || video.getAttribute("src") !== operatorAssetUrl()) return;
  if (operatorDefinition()?.animations?.[animation]?.randomIdle || (animation === "move" && !state.moving)) {
    setOperatorAnimation("relax"); drawMap();
    return;
  }
  if (animation === "sit" || animation === "sleep") {
    // Embedded WebM loops can occasionally dispatch ended without Chromium
    // wrapping the timeline. Explicitly seek and resume instead of keeping the
    // final decoded frame visible indefinitely.
    video.loop = true;
    try { video.currentTime = 0; } catch { /* the media element may be detached */ }
    video.play?.().catch(() => {});
    return;
  }
  if (animation === "move" && state.moving) return;
  if (animation === "special" || animation === "interact") {
    setOperatorAnimation("relax"); drawMap();
  }
}
function cancelOperatorSpecialAction() {
  window.clearTimeout(state.operatorHoldTimer); state.operatorHoldTimer = null;
  window.clearTimeout(state.operatorIdleTimer); state.operatorIdleTimer = null;
}
function operatorAnimationMarkup(point) {
  const definition = operatorDefinition();
  const asset = operatorClip(definition, state.operatorAnimation);
  const url = operatorAssetUrl();
  // Character sprites are bottom-aligned to their map anchor. Put the compact
  // hit target over the torso, not the head/top half of the animation.
  const hitY = url ? point.y - OPERATOR_HIT_Y : point.y;
  const hitTarget = `<circle class="actor-context-hit" data-actor-context="player" data-prep-player="${state.hunterPreparation}" data-operator-ground-y="${point.y}" cx="${point.x}" cy="${hitY}" r="16" tabindex="0" role="button" aria-label="玩家操作菜单"/><circle class="player-foot-hit" data-player-skip="" cx="${point.x}" cy="${point.y}" r="15" aria-hidden="true"/>`;
  if (!url) return `<text class="player-glyph" x="${point.x}" y="${point.y}">♟</text>${hitTarget}`;
  const loop = asset?.loop || state.operatorAnimation === "relax" ? " loop" : "";
  const facing = state.operatorFacing < 0 ? " operator-facing-left" : "";
  const outlined = asset?.outlineProcessed ? " operator-video-outlined" : "";
  return `<foreignObject class="operator-foreign" x="${point.x - OPERATOR_SIZE / 2}" y="${point.y + 12 - OPERATOR_SIZE}" width="${OPERATOR_SIZE}" height="${OPERATOR_SIZE}"><video class="operator-video${facing}${outlined}" data-animation="${state.operatorAnimation}" src="${url}" autoplay muted playsinline${loop}></video></foreignObject>${hitTarget}`;
}
function enemyDefinition() { return state.assets?.enemies?.[state.activeHunterId] || null; }
function hunterUnitDefinition(unitId = "primary") {
  if (unitId === "ember-dog") return state.assets?.enemies?.proto || null;
  const unit = unitId === "primary"
    ? { hunterId: state.activeHunterId }
    : state.hunterUnits.find((candidate) => candidate.unitId === unitId && candidate.alive !== false);
  const hunterId = unit?.hunterId || state.activeHunterId;
  const definition = state.assets?.enemies?.[hunterId] || null;
  // Multi-unit encounters can assign a complete animation set to each token.
  // B-10 uses this for the Wenheng Lord and Huan Lord companions while the
  // primary token continues to use the normal Zhaolie Lord animations.
  if (definition?.unitAnimations?.[unitId]) {
    return { ...definition, animations: definition.unitAnimations[unitId] };
  }
  // C-3's imported primary is the crossbow-wielding Withered Knight;
  // c3-second is the hammer-wielding Corrupted Knight. Other hunters keep
  // sharing their normal definition unless they declare a variant explicitly.
  if (hunterId === "c3" && unitId === "c3-second" && definition?.partnerAnimations) {
    return { ...definition, animations: definition.partnerAnimations };
  }
  return definition;
}
function hunterAnimationUrl(animation = state.hunterAnimation, unitId = "primary") {
  const definition = hunterUnitDefinition(unitId);
  const asset = definition?.animations?.[animation] || definition?.animations?.idle;
  if (!asset?.path) return "";
  const basePath = String(state.assets?.basePath || "assets").replace(/^\/+|\/+$/g, "");
  const revision = String(state.assets?.assetRevision || "").trim();
  const relativePath = String(asset.path).replaceAll("\\", "/").replace(/^\/+/, "");
  return `${basePath}/${relativePath}${revision ? `?v=${encodeURIComponent(revision)}` : ""}`;
}
function wangAnimationUrl(animation) {
  const asset = state.assets?.enemies?.a4?.animations?.[animation];
  if (!asset?.path) return "";
  const basePath = String(state.assets?.basePath || "assets").replace(/^\/+|\/+$/g, "");
  const revision = String(state.assets?.assetRevision || "").trim();
  const path = String(asset.path).replaceAll("\\", "/").replace(/^\/+/, "");
  return `${basePath}/${path}${revision ? `?v=${encodeURIComponent(revision)}` : ""}`;
}
function playWangAnimation(animation, loop = false) {
  const video = $("#wangHunterVideo");
  const url = wangAnimationUrl(animation);
  if (!video || !url) return;
  const display = video.parentElement;
  const pending = display.querySelector(".wang-pending");
  if (pending?.getAttribute("src") === url) return;
  if (pending) releaseVideoElement(pending);
  const replacing = Boolean(video.getAttribute("src")) && video.getAttribute("src") !== url;
  const next = replacing ? video.cloneNode(false) : video;
  video.onended = null;
  if (replacing) {
    video.pause();
    next.removeAttribute("id");
    next.classList.add("wang-pending");
    next.style.opacity = "0";
    display.appendChild(next);
    onSpriteFrame(next, () => {
      if (!next.isConnected || display.hidden) return;
      video.removeAttribute("id");
      next.id = "wangHunterVideo";
      next.classList.remove("wang-pending");
      next.style.opacity = "1";
      releaseVideoElement(video);
    });
  }
  const asset = state.assets.enemies.a4.animations[animation];
  const anchor = asset.groundAnchor;
  next.style.setProperty("--wang-x", (anchor ? anchor.x / anchor.width * -100 : -50) + "%");
  next.style.setProperty("--wang-y", (anchor ? anchor.y / anchor.height * -100 : -90) + "%");
  next.style.setProperty("--wang-scale", hunterSpriteScale(asset) * 1.7);
  next.loop = loop;
  next.dataset.animation = animation;
  next.onended = null;
  next.onerror = () => {
    if (replacing) releaseVideoElement(next);
    if (animation !== "idle") playWangAnimation("idle", true);
  };
  if (next.getAttribute("src") !== url) {
    next.setAttribute("src", url);
    next.load();
  } else if (!loop) {
    next.currentTime = 0;
  }
  next.play?.().catch(() => {});
  if (animation !== "idle") next.onended = () => playWangAnimation("idle", true);
}
function syncWangHunterDisplay() {
  const display = $("#wangHunterDisplay");
  if (!display) return;
  const active = state.activeMapLayer !== "treehole" && state.floor !== 1 && state.activeHunterId === "a4"
    && (!state.hunterPreparation || hunterPreparationRevealed());
  display.hidden = !active;
  const video = $("#wangHunterVideo");
  if (!active) {
    const pending = display.querySelector(".wang-pending");
    if (pending) releaseVideoElement(pending);
    video.pause();
  } else if (!video.getAttribute("src")) playWangAnimation("idle", true);
  else if (video.paused && !display.querySelector(".wang-pending")) video.play().catch(() => {});
}
function hunterAnimationForUnit(unitId = "primary") {
  if (unitId === "ember-dog") return sideRuntime()?.animation || "idle";
  if (state.hunterPreparation && state.activeHunterId === "a3" && unitId === "primary") return "skill_idle_a";
  const animation = state.hunterUnitAnimations?.[unitId]
    || (unitId === "primary" ? state.hunterAnimation : hunterRestAnimationForUnit(unitId));
  const mapped = unitId === "primary" && state.activeHunterId === "knight"
    ? createHunter("knight").animationFor(animation)
    : animation;
  return resolveHunterAnimationName(hunterUnitDefinition(unitId)?.animations, mapped);
}
function hunterRestAnimationForUnit(unitId = "primary") {
  const definition = hunterUnitDefinition(unitId);
  const unit = state.hunterUnits.find((candidate) => candidate.unitId === unitId && candidate.alive !== false);
  const hunterId = unitId === "ember-dog" ? "proto" : unit?.hunterId || state.activeHunterId;
  const hunter = createHunter(hunterId, unitPosition(unitId));
  hunter.steps = state.hunterSteps;
  return resolveHunterRestAnimation(hunter, definition?.animations, {
    phase: state.hunterPhase, mode: state.hunterMode,
    transformed: Boolean(state.hunterMemory.enraged && !state.hunterMemory.b6TransformPending),
  });
}
function touchHunterPreload(url) {
  const video = state.hunterPreload.get(url);
  if (!video) return null;
  // Map preserves insertion order; deleting/reinserting makes it an LRU.
  state.hunterPreload.delete(url);
  state.hunterPreload.set(url, video);
  return video;
}
function trimHunterPreloadCache(keepUrls = new Set()) {
  const evict = (allowKept) => {
    for (const [url, video] of state.hunterPreload) {
      if (state.hunterPreload.size <= HUNTER_PRELOAD_LIMIT) break;
      if (!allowKept && keepUrls.has(url)) continue;
      state.hunterPreload.delete(url);
      releaseVideoElement(video);
    }
  };
  evict(false);
  // A multi-unit hunter can legitimately request more preferred clips than
  // the cap; enforce the hard bound even in that case.
  evict(true);
}
function clearHunterPreloadCache() {
  for (const video of state.hunterPreload.values()) releaseVideoElement(video);
  state.hunterPreload.clear();
  state.hunterPreloadKey = "";
}
function hunterPreloadAnimations(definition, unitId = "primary") {
  const available = Object.keys(definition?.animations || {});
  const current = hunterAnimationForUnit(unitId);
  const numberedMove = available.find((name) => /^move(?:_|$)/.test(name));
  const special = state.activeHunterId === "c3" ? ["die"] : state.activeHunterId === "c6" ? ["2_die_begin"] : [];
  return [...new Set([current, "idle", "move", "attack", numberedMove, ...special])]
    .filter((name) => available.includes(name))
    .slice(0, 3);
}
function preloadHunterAnimations() {
  const unitIds = ["primary", ...state.hunterUnits
    .filter((unit) => unit?.alive !== false && unit.position && unit.hunterId !== "a4-pawn")
    .map((unit) => unit.unitId)];
  const definitions = unitIds.map((unitId) => ({ unitId, definition: hunterUnitDefinition(unitId) }))
    .filter(({ definition }) => definition?.animations);
  if (!definitions.length) return;
  const desiredUrls = [];
  const urlAnimations = new Map();
  definitions.forEach(({ unitId, definition }) => hunterPreloadAnimations(definition, unitId).forEach((animation) => {
    const asset = definition.animations[animation];
    if (asset?.path) {
      const url = hunterAnimationUrl(animation, unitId);
      if (url) { desiredUrls.push(url); urlAnimations.set(url, { animation, unitId }); }
    }
  }));
  const limitedDesiredUrls = [...new Set(desiredUrls)].slice(0, HUNTER_PRELOAD_LIMIT);
  const desiredKey = limitedDesiredUrls.slice().sort().join("|");
  const liveUrls = new Set([...svg.querySelectorAll(".hunter-video")]
    .map((video) => video.getAttribute("src"))
    .filter(Boolean));
  const available = (url) => state.hunterPreload.has(url) || liveUrls.has(url);
  if (desiredKey === state.hunterPreloadKey && limitedDesiredUrls.every(available)) return;
  state.hunterPreloadKey = desiredKey;
  if (!state.hunterPreloadContainer) {
    const container = document.createElement("div");
    container.className = "hunter-preload-cache";
    document.body.appendChild(container);
    state.hunterPreloadContainer = container;
  }
  const keepUrls = new Set(limitedDesiredUrls);
  limitedDesiredUrls.forEach((url) => {
    const { animation, unitId } = urlAnimations.get(url) || {};
    if (!animation || !unitId) return;
    // The visible (or cross-fade pending) video already satisfies this URL;
    // creating another hidden decoder for it on every lightweight redraw would
    // reintroduce the long-run memory churn this cache is meant to prevent.
    if (available(url)) { if (state.hunterPreload.has(url)) touchHunterPreload(url); return; }
    const video = document.createElement("video");
    video.preload = "metadata";
    video.muted = true;
    video.playsInline = true;
    video.dataset.animation = animation;
    video.dataset.unitId = unitId;
    video.src = url;
    video.load();
    state.hunterPreload.set(url, video);
    state.hunterPreloadContainer.appendChild(video);
  });
  trimHunterPreloadCache(keepUrls);
}
function hunterFacingForUnit(unitId = "primary") {
  if (unitId === "ember-dog") return sideDogFacing(sideRuntime(), currentSideConstruction());
  if (unitId === "primary") return state.hunterFacing;
  return Number(state.hunterUnitFacings?.[unitId]) < 0 ? -1 : 1;
}
function hunterPlaybackRateForUnit(unitId = "primary") {
  if (state.activeHunterId === "c7" && unitId === "primary"
    && ["skill_begin", "skill_loop"].includes(hunterAnimationForUnit(unitId))) return 1.5;
  // Once C-3 enrages one knight, that same surviving knight uses accelerated
  // playback for its regular clips. The other unit is playing Die and keeps
  // normal speed until it is removed.
  if (state.activeHunterId === "knight") return 0.9;
  return state.activeHunterId === "c3"
    && state.hunterMemory?.enraged
    && state.hunterMemory?.enragedUnit === unitId
    ? 1.5
    : 1;
}
function setHunterVideoSource(video, url, targetAsset) {
  if (!video || !url) return video;
  const parent = video.parentElement;
  const unitId = video.dataset.unitId || video.closest("[data-hunter-unit]")?.dataset.hunterUnit || "primary";
  const targetDefinition = hunterUnitDefinition(unitId);

  const ground = hunterGroundOffset(targetDefinition, targetAsset);
  if (video.getAttribute("src") === url) {
    video.style.setProperty("--hunter-scale", hunterSpriteScale(targetAsset));
    video.style.setProperty("--hunter-ground-x", `${ground.x}px`);
    video.style.setProperty("--hunter-ground-y", `${ground.y}px`);
    // A rapid move → idle → move can request the still-visible source while
    // an older cross-fade is pending. Cancel that obsolete target or it may
    // reveal over the newly restarted move clip a few frames later.
    parent?.querySelectorAll(".hunter-video-next").forEach((candidate) => {
      if ((candidate.dataset.unitId || unitId) === unitId) releaseVideoElement(candidate);
    });
    video.style.opacity = "1";
    video.style.visibility = "visible";
    video.classList.add("hunter-video-active");
    video.classList.toggle("hunter-video-outlined", Boolean(targetAsset?.outlineProcessed));
    return video;
  }
  // Keep the old frame visible while a second video decodes the next clip.
  // Changing src on the visible element clears its decoded frame and caused
  // the one-frame flash seen during stage/idle transitions.
  if (!parent) return video;
  const pending = [...parent.querySelectorAll(".hunter-video-next")]
    .find((candidate) => candidate.getAttribute("src") === url && (candidate.dataset.unitId || unitId) === unitId);
  // Lightweight redraws call the animation synchronizer while a replacement
  // clip is still decoding. Reuse the same pending decoder instead of
  // destroying/recreating it on every redraw; otherwise skill_end can lose
  // its ended listener and both old/new layers can briefly be absent.
  if (pending) return pending;
  video.dataset.unitId = unitId;
  const switchToken = (state.hunterVideoSwitchTokens[unitId] || 0) + 1;
  state.hunterVideoSwitchTokens[unitId] = switchToken;
  parent.querySelectorAll(".hunter-video-next").forEach((stale) => {
    if ((stale.dataset.unitId || unitId) === unitId) releaseVideoElement(stale);
  });
  video.classList.add("hunter-video-active");
  // Adopt an already decoded preload element when possible.  Cloning a video
  // creates a second decoder and defeats the purpose of preloading.
  const cached = touchHunterPreload(url);
  const reusedCached = Boolean(cached);
  const next = cached || video.cloneNode(false);
  next.style.setProperty("--hunter-scale", hunterSpriteScale(targetAsset));
  next.style.setProperty("--hunter-ground-x", `${ground.x}px`);
  next.style.setProperty("--hunter-ground-y", `${ground.y}px`);
  if (cached) state.hunterPreload.delete(url);
  next.classList.add("hunter-video-next");
  next.classList.add("hunter-video");
  next.classList.toggle("hunter-video-outlined", Boolean(targetAsset?.outlineProcessed));
  next.style.opacity = "0";
  // Keep the pending element in the visible rendering tree (but transparent)
  // so Chromium decodes its first frame instead of throttling it as hidden.
  next.style.visibility = "visible";
  next.preload = "auto";
  next.muted = true;
  next.playsInline = true;
  next.loop = video.loop;
  if (next.getAttribute("src") !== url) next.setAttribute("src", url);
  next.dataset.unitId = unitId;
  parent.appendChild(next);
  onSpriteFrame(next, () => {
    if (switchToken !== state.hunterVideoSwitchTokens[unitId]) { releaseVideoElement(next); return; }
    next.style.opacity = "1";
    next.style.visibility = "visible";
    next.style.pointerEvents = "none";
    next.classList.add("hunter-video-active");
    next.classList.remove("hunter-video-next");
    releaseVideoElement(video);
  });
  next.onerror = () => {
    if (switchToken === state.hunterVideoSwitchTokens[unitId] && video.parentElement) {
      video.style.opacity = "1";
      video.style.visibility = "visible";
      video.classList.add("hunter-video-active");
    }
    releaseVideoElement(next);
  };
  // Metadata-only preload entries still need an explicit load after adoption;
  // otherwise some Chromium builds leave them at HAVE_METADATA until timeout.
  if (!reusedCached || next.readyState < 2) next.load();
  next.play?.().catch(() => {});
  return next;
}
function setHunterAnimation(animation, { restart = false } = {}) {
  const definition = hunterUnitDefinition("primary");
  state.hunterAnimation = resolveHunterAnimationName(definition?.animations, animation);
  preloadHunterAnimations();
  // Only update the currently visible element for each unit. A cross-fade
  // replacement is appended by setHunterVideoSource and will be handled on
  // the next animation change once it becomes active.
  const videos = [...svg.querySelectorAll(".hunter-video")]
    .filter((video) => !video.classList.contains("hunter-video-next"));
  videos.forEach((video) => {
    const unitId = video.dataset.unitId || video.closest("[data-hunter-unit]")?.dataset.hunterUnit || "primary";
    const unitDefinition = hunterUnitDefinition(unitId);
    const preferredAnimation = hunterAnimationForUnit(unitId);
    const selectedAnimation = unitDefinition?.animations?.[preferredAnimation] ? preferredAnimation : "idle";
    const url = hunterAnimationUrl(selectedAnimation, unitId);
    const sameSource = Boolean(url && video.getAttribute("src") === url && video.dataset.animation === selectedAnimation);
    const activeVideo = sameSource ? video : (url ? setHunterVideoSource(video, url, unitDefinition?.animations?.[selectedAnimation]) : video);
    activeVideo.loop = Boolean(unitDefinition?.animations?.[selectedAnimation]?.loop);
    activeVideo.playbackRate = hunterPlaybackRateForUnit(unitId);
    activeVideo.dataset.animation = selectedAnimation;
    activeVideo.dataset.unitId = unitId;
    activeVideo.classList.toggle("hunter-facing-left", hunterFacingForUnit(unitId) < 0);
    if (restart) {
      try { activeVideo.currentTime = 0; } catch { /* source metadata may still be loading */ }
    }
    activeVideo.play?.().catch(() => {});
  });
}
function setHunterUnitAnimation(unitId = "primary", animation = "idle", { restart = false } = {}) {
  const definition = hunterUnitDefinition(unitId);
  const requested = unitId === "primary" && state.activeHunterId === "knight"
    ? createHunter("knight").animationFor(animation)
    : animation;
  const selected = resolveHunterAnimationName(definition?.animations, requested);
  state.hunterUnitAnimations[unitId] = selected;
  preloadHunterAnimations();
  let selectedVideo = null;
  [...svg.querySelectorAll(".hunter-video")]
    .filter((video) => !video.classList.contains("hunter-video-next"))
    .filter((video) => (video.dataset.unitId || video.closest("[data-hunter-unit]")?.dataset.hunterUnit || "primary") === unitId)
    .forEach((video) => {
      const url = hunterAnimationUrl(selected, unitId);
      if (!url) return;
      const sameSource = video.getAttribute("src") === url && video.dataset.animation === selected;
      const activeVideo = setHunterVideoSource(video, url, definition?.animations?.[selected]);
      selectedVideo = activeVideo;
      if ((!sameSource || restart) && activeVideo.getAttribute("src") === url) {
        try { activeVideo.currentTime = 0; } catch { /* media metadata may still be loading */ }
      }
      activeVideo.loop = Boolean(definition?.animations?.[selected]?.loop);
      activeVideo.playbackRate = hunterPlaybackRateForUnit(unitId);
      activeVideo.dataset.animation = selected;
      activeVideo.dataset.unitId = unitId;
      activeVideo.classList.toggle("hunter-facing-left", hunterFacingForUnit(unitId) < 0);
      activeVideo.play?.().catch(() => {});
    });
  return selectedVideo;
}
function resetHunterVisualState() {
  summonerMinesVisible = false;
  // Resetting or switching hunters must also invalidate any in-flight player
  // movement callback; otherwise a stale move can be applied after a reset.
  if (state.sPursuitFrame !== null) window.cancelAnimationFrame(state.sPursuitFrame);
  state.sPursuitFrame = null; state.sPursuit = null;
  stopSPursuitCountdown();
  lorentzLaserTransition = null;
  a2SlamVisual = null;
  blackSnakeFireballMotion = null;
  theresisSlash = null;
  clearPreparationDrag();
  disposeAnimationResources();
  state.moving = false;
  state.hunterMotionFrame = null; state.hunterVideoSwitchToken += 1; state.hunterVideoSwitchTokens = {}; state.hunterAnimationSequenceToken += 1; state.hunterPhase = 1; state.hunterMode = "01"; state.hunterFacing = 1; state.hunterUnitFacings = {};
  state.hunterAnimation = "idle"; state.hunterUnitAnimations = {}; state.hunterAnimating = false; state.hunterRenderPoint = null; state.hunterUnitRenderPoints = {};
}
function a3ColossalBox(point, map = currentConstruction()) {
  const nodes = map?.nodes || [];
  const rowGaps = nodes.filter((node) => nodes.some((other) => Number(other.row) === Number(node.row) + 1 && Number(other.column) === Number(node.column)))
    .map((node) => Math.abs(nodePoint(node, map).y - nodePoint({ row: Number(node.row) + 1, column: Number(node.column) }, map).y))
    .filter((gap) => gap > 0);
  const colGaps = nodes.filter((node) => nodes.some((other) => Number(other.column) === Number(node.column) + 1 && Number(other.row) === Number(node.row)))
    .map((node) => Math.abs(nodePoint(node, map).x - nodePoint({ row: Number(node.row), column: Number(node.column) + 1 }, map).x))
    .filter((gap) => gap > 0);
  const median = (values, fallback) => values.length ? values.sort((a, b) => a - b)[Math.floor(values.length / 2)] : fallback;
  const stepX = median(colGaps, 72);
  const stepY = median(rowGaps, 72);
  // A-3 occupies the full nine-cell impact area and is intentionally much
  // larger than an ordinary hunter. Keep the bottom anchor fixed while
  // scaling the rendered model itself.
  const width = stepX * 2.8 * A3_MODEL_SCALE;
  const height = stepY * 2.8 * A3_MODEL_SCALE;
  const bottom = stepY * 1.5;
  const size = Math.min(width, height);
  const reference = state.assets.enemies.a3.animations.skill_idle_a;
  const anchor = reference.groundAnchor;
  const referenceSize = size * hunterSpriteScale(reference);
  const x = stepX * 1.5 + (anchor.x / anchor.width - .5) * referenceSize;
  const y = bottom - (1 - anchor.y / anchor.height) * referenceSize;
  return hunterViewport(state.assets.enemies.a3) + ' transform="translate(' + x + ' ' + y + ') scale(' + size / 160 + ')"';
}
function cressonEyeMarkup(definition) {
  return definition && definition === state.assets?.enemies?.b5
    ? '<div class="cresson-eye" aria-hidden="true"><span></span></div>'
    : "";
}
function syncCressonEyeFrame(video, pixels, sampleSize) {
  if (video.classList.contains("hunter-video-next")) return;
  const eye = video.parentElement?.querySelector(".cresson-eye");
  if (!eye) return;
  let area = 0;
  let sumX = 0;
  let sumY = 0;
  for (let pixel = 0; pixel < sampleSize * sampleSize; pixel += 1) {
    if (pixels[pixel * 4 + 3] < 160) continue;
    area += 1;
    sumX += pixel % sampleSize + .5;
    sumY += Math.floor(pixel / sampleSize) + .5;
  }
  // A full-size body covers about a third of the sprite sample.
  const covered = area / (sampleSize * sampleSize);
  const size = Math.sqrt(covered * 3);
  if (size < .55) {
    eye.style.setProperty("--cresson-eye-opacity", "0");
    return;
  }
  const style = video.style;
  const preview = video.classList.contains("hunter-preview-video");
  const staging = video.closest(".staging-token");
  const modelScale = Number(style.getPropertyValue(preview ? "--hunter-preview-scale" : "--hunter-scale"));
  const pixelsToSprite = 160 * modelScale / sampleSize;
  const groundX = parseFloat(style.getPropertyValue("--hunter-ground-x")) || 0;
  const groundY = parseFloat(style.getPropertyValue("--hunter-ground-y")) || 0;
  const x = (sumX / area - sampleSize * (.5 + .015 * size)) * pixelsToSprite - groundX;
  const y = (sumY / area - sampleSize * (1 - .031 * size)) * pixelsToSprite + groundY + (staging ? 31 : preview ? 23 : 36);
  eye.style.setProperty("--cresson-eye-x", x.toFixed(2) + "px");
  eye.style.setProperty("--cresson-eye-y", y.toFixed(2) + "px");
  eye.style.setProperty("--cresson-eye-scale", size.toFixed(2));
  eye.style.setProperty("--cresson-eye-opacity", "1");
}
function hunterAnimationMarkup(point, unitId = "primary", definitionOverride = null) {
  const definition = definitionOverride || hunterUnitDefinition(unitId);
  const preferredAnimation = hunterAnimationForUnit(unitId);
  const selectedAnimation = definition?.animations?.[preferredAnimation] ? preferredAnimation : "idle";
  const asset = definition?.animations?.[selectedAnimation] || definition?.animations?.idle;
  if (!asset?.path) return "";
  const basePath = String(state.assets?.basePath || "assets").replace(/^\/+|\/+$/g, "");
  const revision = String(state.assets?.assetRevision || "").trim();
  const url = `${basePath}/${String(asset.path).replaceAll("\\", "/").replace(/^\/+/, "")}${revision ? `?v=${encodeURIComponent(revision)}` : ""}`;
  const colossalA3 = state.activeHunterId === "a3" && unitId === "primary" && Number(state.hunterMemory?.artilleryFiredTurn) === Number(state.hunterSteps);
  const loop = definition?.animations?.[selectedAnimation]?.loop ? " loop" : "";
  const facing = hunterFacingForUnit(unitId) < 0 ? " hunter-facing-left" : "";
  const outlined = asset?.outlineProcessed ? " hunter-video-outlined" : "";
  const box = colossalA3 ? a3ColossalBox(point) : `${hunterViewport(definition)} transform="scale(${MAP_HUNTER_SCALE})"`;
  const ground = hunterGroundOffset(definition, asset);
  const eye = cressonEyeMarkup(definition);
  return `<foreignObject class="hunter-foreign hunter-foreign-padded${colossalA3 ? " hunter-foreign-colossal" : ""}" ${box}><video class="hunter-video${facing}${outlined}" style="--hunter-scale:${hunterSpriteScale(asset)};--hunter-ground-x:${ground.x}px;--hunter-ground-y:${ground.y}px" data-animation="${selectedAnimation}" data-unit-id="${unitId}" src="${url}" autoplay muted playsinline${loop}></video>${eye}</foreignObject>`;
}
function nodeAssetKey(node) {
  return resolveNodeAssetKey(node, state.floor);
}
function areaRadius() { return Number(state.areaEffect.level) >= 12 ? 3 : 2; }
function areaCells(map = currentConstruction()) {
  const center = nodeMap(map).get(state.areaEffect.centerNodeId); if (!center) return [];
  const nodes = nodeMap(map); const radius = areaRadius(); const cells = [];
  // A weather-eye tile belongs to the square framed by four nodes.  The selected
  // node is its top-left anchor, so artwork never covers a node or actor token.
  for (let row = 1; row < map.rows; row += 1) for (let column = 1; column < map.columns; column += 1) {
    const corners = [[row, column], [row, column + 1], [row + 1, column], [row + 1, column + 1]];
    if (!corners.every(([r, c]) => nodes.has(`f${map.floor}-r${r}-c${c}`))) continue;
    if (Math.abs(row - center.row) + Math.abs(column - center.column) > radius) continue;
    const topLeft = nodePoint({ row, column }, map); const bottomRight = nodePoint({ row: row + 1, column: column + 1 }, map);
    cells.push({ id: `${row}:${column}`, row, column, x: topLeft.x, y: topLeft.y, width: bottomRight.x - topLeft.x, height: bottomRight.y - topLeft.y });
  }
  return cells;
}
function areaAffected(node, map = currentConstruction()) { return areaCells(map).some((cell) => node.row >= cell.row && node.row <= cell.row + 1 && node.column >= cell.column && node.column <= cell.column + 1); }
function areaTileMask(cell, affectedIds) {
  const has = (row, column) => affectedIds.has(`${row}:${column}`);
  return (has(cell.row - 1, cell.column) ? 1 : 0) | (has(cell.row, cell.column + 1) ? 2 : 0) | (has(cell.row + 1, cell.column) ? 4 : 0) | (has(cell.row, cell.column - 1) ? 8 : 0);
}
function weatherEyeMarkup(map) {
  const center = nodeMap(map).get(state.areaEffect.centerNodeId); if (!center) return "";
  const affected = areaCells(map); if (!affected.length) return ""; const affectedIds = new Set(affected.map((cell) => cell.id));
  const cells = affected.map((cell) => { const mask = areaTileMask(cell, affectedIds); return svgAsset("effects", `weatherEyeTiles.${mask}`, cell.x, cell.y, cell.width, cell.height, "weather-eye-tile"); }).join("");
  const centerCell = affected.find((cell) => cell.row === center.row && cell.column === center.column) || affected[0];
  const centerPoint = { x: centerCell.x + centerCell.width / 2, y: centerCell.y + centerCell.height / 2 };
  const main = svgAsset("effects", "weatherEyeMain", centerCell.x, centerCell.y, centerCell.width, centerCell.height, "weather-eye-main");
  const fallback = affected.map((cell) => `<rect class="weather-eye-cell" x="${cell.x}" y="${cell.y}" width="${cell.width}" height="${cell.height}"/>`).join("");
  return `<g class="weather-eye-layer" data-radius="${areaRadius()}">${fallback}${cells}${main}<text class="weather-eye-label" x="${centerPoint.x}" y="${centerCell.y - 8}">实托邦 N${state.areaEffect.level} · 半径 ${areaRadius()}</text></g>`;
}
// Central visual layer for map-bound effects. Rule state remains in
// state.mapEffects; this adapter only resolves geometry and draw order.
function mapEffectAnchor(effect, map = currentConstruction()) {
  const nodes = nodeMap(map);
  const anchorType = effect.anchor || (effect.nodeIds?.length > 1 || effect.columns?.length ? "node-set" : "node");
  if (anchorType === "world" && Number.isFinite(Number(effect.x)) && Number.isFinite(Number(effect.y))) {
    return { shape: "rect", x: Number(effect.x), y: Number(effect.y), width: Number(effect.width || 58), height: Number(effect.height || 58) };
  }
  if (anchorType === "edge" && effect.from && effect.to) {
    const from = nodes.get(effect.from); const to = nodes.get(effect.to);
    if (from && to) {
      const a = nodePoint(from, map); const b = nodePoint(to, map);
      return { shape: "line", x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(b.x - a.x), height: Math.abs(b.y - a.y), a, b };
    }
  }
  if (anchorType === "cell") {
    const raw = effect.cell || effect.cellId;
    const match = String(raw || "").match(/(\d+)\D+(\d+)/);
    const row = Number(effect.row ?? match?.[1]); const column = Number(effect.column ?? match?.[2]);
    if (Number.isFinite(row) && Number.isFinite(column)) {
      const topLeft = nodePoint({ row, column }, map); const bottomRight = nodePoint({ row: row + 1, column: column + 1 }, map);
      return { shape: "rect", x: topLeft.x, y: topLeft.y, width: bottomRight.x - topLeft.x, height: bottomRight.y - topLeft.y };
    }
  }
  const ids = effect.nodeIds || (effect.nodeId ? [effect.nodeId] : (Array.isArray(effect.columns)
    ? map.nodes.filter((node) => effect.columns.includes(Number(node.column))).map((node) => node.id)
    : []));
  const points = ids.map((id) => nodes.get(id)).filter(Boolean).map((node) => nodePoint(node, map));
  if (!points.length) return null;
  const minX = Math.min(...points.map((point) => point.x));
  const maxX = Math.max(...points.map((point) => point.x));
  const minY = Math.min(...points.map((point) => point.y));
  const maxY = Math.max(...points.map((point) => point.y));
  if (anchorType === "node" && Number(effect.radius) > 0 && points.length === 1) {
    const node = ids.map((id) => nodes.get(id)).find(Boolean);
    const nextRow = node ? nodePoint({ row: Number(node.row) + 1, column: node.column }, map) : points[0];
    const nextColumn = node ? nodePoint({ row: node.row, column: Number(node.column) + 1 }, map) : points[0];
    const step = Math.min(Math.abs(nextRow.y - points[0].y) || 58, Math.abs(nextColumn.x - points[0].x) || 58);
    const extent = Math.max(25, Number(effect.radius) * step * .55);
    return { shape: "circle", points, x: points[0].x - extent, y: points[0].y - extent, width: extent * 2, height: extent * 2 };
  }
  return { shape: anchorType === "node-set" ? "rect" : "circle", points, x: minX, y: minY, width: Math.max(58, maxX - minX), height: Math.max(58, maxY - minY) };
}
const BLACK_SNAKE_FIREBALL_MOVE_MS = 380;
let blackSnakeFireballMotion = null;
const blackSnakeFireballImpacts = new WeakMap();
const mechanistStarBursts = new WeakMap();

function effectMapClips(main, side, sharedLayout, mainLayer = "main") {
  const pointAt = mainLayer === "treehole" ? treeholeNodePoint : nodePoint;
  const boards = [[mainLayer, main, (cell) => pointAt(cell, main), sharedLayout || mapGridLayout(main)]];
  if (sharedLayout) boards.push(["ember", side, (cell) => sideNodePoint(cell, side), sharedLayout]);
  const rectangles = boards.map(([layer, map, pointAt, layout]) => {
    const { x, y, width, height } = mapGridBounds(map, pointAt, layout);
    return [layer, `<rect x="${x}" y="${y}" width="${width}" height="${height}"/>`];
  });
  const clips = rectangles.map(([layer, rect]) => `<clipPath id="effect-map-${layer}">${rect}</clipPath>`).join("");
  return clips + `<clipPath id="effect-map-visible">${rectangles.map(([, rect]) => rect).join("")}</clipPath>` + FIREBALL_FRAME_CLIP;
}

function blackSnakeFireCells(effect, map, layer, main = currentConstruction()) {
  const activeColumns = new Set(effect.lanes?.map(({ position }) => Number(position)));
  const occupied = new Set(effect.nodeIds);
  const columnOffset = layer === "ember" ? main.columns : 0;
  return mapGridCells(map).filter(({ column, node }) =>
    activeColumns.has(column + columnOffset) || occupied.has(node?.id));
}

function startBlackSnakeFireballMotion(previous, effect) {
  blackSnakeFireballMotion = null;
  if (!effect.lanes?.length) return;
  const previousColumns = new Map((previous?.lanes || []).map((lane) => [lane.id, lane.position]));
  const origins = new Map(effect.lanes.flatMap(({ id, position }) => {
    const origin = previousColumns.get(id) ?? (effect.spawned ? position - 1 : null);
    return origin != null && origin !== position ? [[position, origin]] : [];
  }));
  if (origins.size) blackSnakeFireballMotion = { effect, origins, startedAt: performance.now() };
}

function markBlackSnakeFireballImpact(nodeId) {
  const effect = state.mapEffects.find((item) => item?.effect === "black-snake-fire");
  if (!effect) return;
  const motion = blackSnakeFireballMotion?.effect === effect ? blackSnakeFireballMotion : null;
  const startedAt = Math.max(performance.now(), (motion?.startedAt ?? -Infinity) + BLACK_SNAKE_FIREBALL_MOVE_MS);
  blackSnakeFireballImpacts.set(effect, { nodeId, startedAt });
  svg.dataset.lcbStaticRenderKey = "";
}

function blackSnakeFireballMarkup(map, layer = "main") {
  const effect = state.mapEffects.find((item) => item?.effect === "black-snake-fire");
  if (!effect) return "";
  const main = currentConstruction();
  const side = currentSideConstruction();
  const layout = sharedBackgroundLayout(main, side);
  const pointAt = (cell) => layer === "ember" ? sideNodePoint(cell, map) : nodePoint(cell, map);
  const columnOffset = layer === "ember" ? main.columns : 0;
  const motion = blackSnakeFireballMotion?.effect === effect ? blackSnakeFireballMotion : null;
  const elapsed = motion ? performance.now() - motion.startedAt : BLACK_SNAKE_FIREBALL_MOVE_MS;
  const textureUrl = assetUrl("effects", "blackSnakeFireball");
  if (!textureUrl) return "";
  const fireballs = [];
  for (const cell of blackSnakeFireCells(effect, map, layer, main)) {
    const { x, y } = pointAt(cell);
    const from = elapsed < BLACK_SNAKE_FIREBALL_MOVE_MS ? motion.origins.get(cell.column + columnOffset) : null;
    let image = fireballMarkup(escapeHtml(textureUrl), cell);
    if (from != null) {
      const fromSide = from > main.columns;
      const originMap = fromSide ? side : main;
      const row = cell.row + (originMap.rows - map.rows) / 2;
      const originCell = { row, column: fromSide ? from - main.columns : from };
      const origin = fromSide && layout ? layout.sidePoint(originCell) : nodePoint(originCell, main);
      const style = `--fireball-dx:${origin.x - x}px;--fireball-dy:${origin.y - y}px;animation-duration:${BLACK_SNAKE_FIREBALL_MOVE_MS}ms;animation-delay:${-elapsed}ms`;
      image = `<g class="black-snake-fireball-glide" style="${style}">${image}</g>`;
    }
    fireballs.push(`<g data-black-snake-fireball-node="${escapeHtml(cell.node?.id || cell.key)}" data-effect-cell="${layer}:${cell.key}" transform="translate(${x} ${y})">${image}</g>`);
  }
  const impact = blackSnakeFireballImpacts.get(effect);
  const target = impact && nodeMap(map).get(impact.nodeId);
  const burst = target ? fireballImpactMarkup(pointAt(target), performance.now() - impact.startedAt) : "";
  if (burst) fireballs.push(`<g clip-path="url(#effect-map-visible)">${burst}</g>`);
  // Allow trailing fire to spill into the stage margins without clipping it at a cell boundary.
  return fireballs.length ? `<g class="map-effect black-snake-fireball-layer" aria-hidden="true">${fireballs.join("")}</g>` : "";
}
function summonerRevealMarkup(map) {
  const nodes = nodeMap(map);
  const mines = state.activeHunterId === "summoner" && summonerMinesVisible
    ? (state.hunterMemory.hiddenMineNodeIds || []).map((id) => {
      const node = nodes.get(id);
      if (!node) return "";
      const { x, y } = nodePoint(node, map);
      return `<g data-summoner-mine="${escapeHtml(id)}" aria-label="高能源石虫地雷">
        <circle cx="${x}" cy="${y}" r="13" fill="#432914a6" stroke="#ffd277" stroke-width="2"/>
        ${counterMineMarkup({ x, y: y - 19 })}
      </g>`;
    }).join("") : "";
  const counts = state.mapEffects.filter((effect) => effect.effect === "summoner-reveal").flatMap((effect) =>
    (effect.nodeIds || []).map((nodeId) => {
      const node = nodes.get(nodeId);
      if (!node) return "";
      const { x, y } = nodePoint(node, map);
      const count = Number(effect.counts?.[nodeId] ?? 0);
      return `<text class="summoner-reveal-count" data-summoner-node="${escapeHtml(nodeId)}" x="${x}" y="${y}">${count}</text>`;
    }),
  ).join("");
  return mines || counts ? `<g class="summoner-reveal" data-effect="summoner-reveal" aria-label="召毁者扫雷">${mines}${counts}</g>` : "";
}
function a3WarningRangeMarkup(map, pointAt = (node) => nodePoint(node, map)) {
  if (state.activeHunterId !== "a3") return "";
  const effect = state.mapEffects.find((item) => item.effect === "artillery-lock");
  const center = nodeMap(map).get(effect?.nodeId);
  if (!center) return "";
  const row = Number(center.row);
  const column = Number(center.column);
  const origin = pointAt(center);
  const columnStep = pointAt({ row, column: column + 1 }).x - origin.x;
  const rowStep = pointAt({ row: row + 1, column }).y - origin.y;
  const cellWidth = columnStep || rowStep || 58;
  const cellHeight = rowStep || columnStep || 58;
  // Trace the 5×5 warning footprint, excluding the four corner cells.
  const perimeter = [
    [-1.5, -2.5], [1.5, -2.5], [1.5, -1.5], [2.5, -1.5],
    [2.5, 1.5], [1.5, 1.5], [1.5, 2.5], [-1.5, 2.5],
    [-1.5, 1.5], [-2.5, 1.5], [-2.5, -1.5], [-1.5, -1.5],
  ];
  const points = perimeter.map(([dx, dy]) => {
    const x = origin.x + Math.max(.5 - column, Math.min(map.columns + .5 - column, dx)) * cellWidth;
    const y = origin.y + Math.max(.5 - row, Math.min(map.rows + .5 - row, dy)) * cellHeight;
    return `${x},${y}`;
  }).join(" ");
  const imminent = Number(effect.dueTurn) - state.hunterSteps <= 1;
  return `<g class="map-effect map-effect-artillery-lock${imminent ? " is-imminent" : ""}" data-effect="artillery-lock" aria-label="砸落预警范围" aria-hidden="true"><polygon class="a3-warning-range" points="${points}"/></g>`;
}
function ama10ArtilleryRangeMarkup(map, pointAt = (node) => nodePoint(node, map)) {
  if (state.activeHunterId !== "ama10" || !state.hunterStarted || state.hunterPreparation || !state.hunter) return "";
  const center = nodeMap(map).get(state.hunter);
  if (!center) return "";
  const row = Number(center.row);
  const column = Number(center.column);
  const origin = pointAt(center);
  const columnStep = pointAt({ row, column: column + 1 }).x - origin.x;
  const rowStep = pointAt({ row: row + 1, column }).y - origin.y;
  const cellWidth = columnStep || rowStep || 58;
  const cellHeight = rowStep || columnStep || 58;
  // 沿 9+4=13 格（曼哈顿距离 ≤ 2）外轮廓描出信号维系边界
  const perimeter = [
    [-0.5, -2.5], [0.5, -2.5], [0.5, -1.5], [1.5, -1.5],
    [1.5, -0.5], [2.5, -0.5], [2.5, 0.5], [1.5, 0.5],
    [1.5, 1.5], [0.5, 1.5], [0.5, 2.5], [-0.5, 2.5],
    [-0.5, 1.5], [-1.5, 1.5], [-1.5, 0.5], [-2.5, 0.5],
    [-2.5, -0.5], [-1.5, -0.5], [-1.5, -1.5], [-0.5, -1.5],
  ];
  const points = perimeter.map(([dx, dy]) => {
    const x = origin.x + Math.max(.5 - column, Math.min(map.columns + .5 - column, dx)) * cellWidth;
    const y = origin.y + Math.max(.5 - row, Math.min(map.rows + .5 - row, dy)) * cellHeight;
    return `${x},${y}`;
  }).join(" ");
  const streak = Number(state.hunterMemory?.ama10OutOfRangeStreak || 0);
  const stateClass = streak >= 2 ? " is-danger" : streak === 1 ? " is-warning" : "";
  return `<g class="map-effect ama10-artillery-range-layer${stateClass}" data-effect="ama10-artillery-range" data-streak="${streak}" aria-label="AMa-10 城防炮信号维系边界" aria-hidden="true"><polygon class="ama10-range-glow" points="${points}"/><polygon class="ama10-range-frame" points="${points}"/><polygon class="ama10-range-scan" points="${points}"/></g>`;
}
const AMIYA_SEAL_INTRO_MS = 1000;
const AMIYA_SEAL_LOOP_MS = 2400;
const AMIYA_SEAL_FRAME_SIZE = 240;
const amiyaSealArrivals = new WeakMap();
const terminalWaveMotions = new WeakMap();
const b6TearArrivals = new WeakMap();
const B6_TEAR_ARRIVAL_MS = 820;
const B6_TEAR_IDLE_MS = 3000;

function b6TearMarkup(effect) {
  const now = performance.now();
  if (b6TearArrivals.get(effect) === null) b6TearArrivals.set(effect, now);
  const startedAt = b6TearArrivals.get(effect);
  const elapsed = startedAt === undefined ? B6_TEAR_ARRIVAL_MS : now - startedAt;
  const arriving = elapsed < B6_TEAR_ARRIVAL_MS;
  const arrivalStyle = arriving ? `;--tear-arrival-duration:${B6_TEAR_ARRIVAL_MS}ms;--tear-arrival-delay:${-elapsed}ms` : "";
  const roots = svgAsset("effects", "b6TearGrowth", -49, -43, 90, 90, "b6-tear-roots");
  const rootPulse = arriving && roots ? `<g class="b6-tear-root-pulse">${roots}</g>` : "";
  const nodeId = escapeHtml(effect.nodeId);
  const edgeId = `b6-tear-edge-${nodeId}`;
  const footprintId = `b6-tear-footprint-${nodeId}`;
  const glowId = `b6-tear-core-glow-${nodeId}`;
  const revealId = `b6-tear-reveal-${nodeId}`;
  const coreRevealId = `b6-tear-reveal-core-${nodeId}`;
  const rootsRevealId = `b6-tear-reveal-roots-${nodeId}`;
  const star = '<path fill="#fffbea" d="M-5-28 Q1-5 4-4 Q15-7 27-20 Q10-3 6 1 Q12 9 22 25 Q6 9 1 5 Q-4 11-8 25 Q-6 10-5 3 Q-17 5-28 11 Q-11 0-5-2 Q-10-6-19-12 Q-7-8-3-6Z"/>';
  const artwork = svgAsset("effects", "b6Tear", -32, -32, 64, 64, "b6-tear-art") || `<g transform="scale(.8)">${star}</g>`;
  const remaining = Math.max(0, Number(state.hunterMemory.summonUntil || 0) - state.hunterSteps);
  const idleStyle = `--tear-idle-duration:${B6_TEAR_IDLE_MS}ms;--tear-idle-delay:${-(now % B6_TEAR_IDLE_MS)}ms`;
  // The mask has a 55-unit diameter at board scale, matching a standard node icon.
  return `<g class="b6-tear-visual" transform="scale(.76)" style="${idleStyle}${arrivalStyle}" aria-hidden="true">
    <defs>
      <radialGradient id="${edgeId}">
        <stop offset=".82" stop-color="white"/>
        <stop offset="1" stop-color="white" stop-opacity="0"/>
      </radialGradient>
      <mask id="${footprintId}" maskUnits="userSpaceOnUse" mask-type="alpha" x="-36" y="-36" width="72" height="72">
        <path d="M-36 0a36 36 0 1 0 72 0a36 36 0 1 0-72 0Z" fill="url(#${edgeId})"/>
      </mask>
      <radialGradient id="${glowId}">
        <stop stop-color="#8cb6ff" stop-opacity=".58"/>
        <stop offset=".48" stop-color="#648ed8" stop-opacity=".26"/>
        <stop offset="1" stop-color="#3963ad" stop-opacity="0"/>
      </radialGradient>
      ${arriving ? `
        <radialGradient id="${revealId}">
          <stop offset=".76" stop-color="white"/>
          <stop offset="1" stop-color="white" stop-opacity="0"/>
        </radialGradient>
        <mask id="${coreRevealId}" maskUnits="userSpaceOnUse" mask-type="alpha" x="-36" y="-36" width="72" height="72">
          <rect class="b6-tear-reveal-core" x="-48" y="-48" width="96" height="96" fill="url(#${revealId})"/>
        </mask>
        <mask id="${rootsRevealId}" maskUnits="userSpaceOnUse" mask-type="alpha" x="-36" y="-36" width="72" height="72">
          <rect class="b6-tear-reveal-roots" x="-48" y="-48" width="96" height="96" fill="url(#${revealId})"/>
        </mask>` : ""}
    </defs>
    <g class="b6-tear-footprint" mask="url(#${footprintId})">
      <g${arriving ? ` mask="url(#${rootsRevealId})"` : ""}>
        ${roots}
        ${roots ? `<ellipse class="b6-tear-core-glow" cx="0" cy="0" rx="25" ry="22" fill="url(#${glowId})"/>` : ""}
        ${rootPulse}
      </g>
      <g${arriving ? ` mask="url(#${coreRevealId})"` : ""}>
        <g class="b6-tear-idle">${artwork}</g>
      </g>
    </g>
    </g><text class="b6-tear-label" y="36">还剩${remaining}回合</text>`;
}

function hunterSummonMarkup(nodes, pointAt) {
  return state.mapEffects.filter((effect) => effect.effect === "summon" && nodes.has(effect.nodeId)).map((effect) => {
    const point = pointAt(nodes.get(effect.nodeId));
    const isTear = effect.summonId === "b6-summon";
    const artwork = isTear ? b6TearMarkup(effect) : '<circle r="19"/><text y="6">☼</text>';
    return `<g class="hunter-summon${isTear ? " b6-tear-marker" : ""}" data-summon-id="${effect.summonId || ""}" data-summon-node="${effect.nodeId}" transform="translate(${point.x} ${point.y})">${artwork}</g>`;
  }).join("");
}

function enteredSeal(nodeIds, map, columnOffset = 0) {
  const nodes = nodeMap(map);
  for (const nodeId of nodeIds) {
    const node = nodes.get(nodeId);
    if (!node) continue;
    if (state.activeHunterId === "c2" && state.hunterMemory.visitedNodes?.includes(nodeId)) {
      return { node, reason: "c2-frozen-trail" };
    }
    for (const effect of state.mapEffects) {
      if (effect.effect === "floor-lock") {
        if (floorLockCovers(effect, node, columnOffset)) return { node, reason: "floor-lock" };
      } else if (["seal", "flame-mark", "bolivar-lock", "bolivar-seal"].includes(effect.effect)
        && (effect.nodeId === nodeId || effect.nodeIds?.includes(nodeId))) {
        return { node, reason: effect.effect === "bolivar-seal" ? "bolivar-seal-ring" : effect.effect };
      }
    }
  }
  return null;
}

function resolveSealPursuit(nodeIds, map, columnOffset = 0) {
  const seal = enteredSeal(nodeIds, map, columnOffset);
  if (!seal || !triggerPursuit(seal.reason)) return false;
  addLog(`玩家进入已封印节点 ${nodeLabel(seal.node)}，触发追猎。`, "danger");
  return true;
}

function amiyaSealMarkup(effect, map, {
  layer = "main", columnOffset = 0, pointAt = (node) => nodePoint(node, map),
  layout = sharedBackgroundLayout(map) || mapGridLayout(map),
  variant = "",
} = {}) {
  const isBolivar = variant === "bolivar";
  const assetKey = isBolivar ? "bolivarSeal" : "amiyaSeal";
  const source = assetUrl("effects", `${assetKey}.idle`);
  if (!source) return "";
  const { columnStep, rowStep } = layout;
  const regularSize = Math.min(columnStep || rowStep || 72, rowStep || columnStep || 72) * .95;
  const arrival = amiyaSealArrivals.get(effect);
  const intro = assetUrl("effects", `${assetKey}.intro`);
  const emptyIdle = assetUrl("effects", `${assetKey}.emptyIdle`);
  const emptyIntro = assetUrl("effects", `${assetKey}.emptyIntro`);
  const now = performance.now();
  const tiles = map.nodes
    .filter((node) => floorLockCovers(effect, node, columnOffset)).map((node) => {
    const point = pointAt(node);
    const compact = node.type === "empty";
    const size = (compact ? Math.min(regularSize * .58, 36) : regularSize) * (isBolivar ? 1.3 : 1);
    const idleSource = compact && emptyIdle ? emptyIdle : source;
    const introSource = compact && emptyIntro ? emptyIntro : intro;
    const x = point.x - size / 2;
    const y = point.y - size / 2;
    const rotation = ((Number(node.row) * 3 + Number(node.column)) % 4) * 90;
    const startedAt = arrival?.get(isBolivar ? node.id : floorLockColumn(node, columnOffset));
    const elapsed = startedAt === undefined ? null : now - startedAt;
    const forming = (isBolivar || introSource) && elapsed !== null && elapsed < AMIYA_SEAL_INTRO_MS;
    const idleElapsed = elapsed === null ? now : Math.max(0, elapsed - AMIYA_SEAL_INTRO_MS);
    const idleDelay = forming ? AMIYA_SEAL_INTRO_MS - elapsed : -(idleElapsed % AMIYA_SEAL_LOOP_MS);
    const introStyle = forming ? `--seal-intro-duration:${AMIYA_SEAL_INTRO_MS}ms;--seal-intro-delay:${-elapsed}ms;` : "";
    const shard = isBolivar
      ? `<image class="bolivar-seal-shard" href="${escapeHtml(idleSource)}" width="${AMIYA_SEAL_FRAME_SIZE}" height="${AMIYA_SEAL_FRAME_SIZE}"/>`
      : `<image class="amiya-seal-idle" href="${escapeHtml(idleSource)}" width="${30 * AMIYA_SEAL_FRAME_SIZE}" height="${AMIYA_SEAL_FRAME_SIZE}"/>`;
    const track = !isBolivar && forming
      ? `<image class="amiya-seal-intro" href="${escapeHtml(introSource)}" width="${25 * AMIYA_SEAL_FRAME_SIZE}" height="${AMIYA_SEAL_FRAME_SIZE}"/>` : "";
    return `<g class="amiya-seal-tile${forming ? " is-forming" : ""}" data-amiya-seal-node="${escapeHtml(node.id)}" transform="translate(${x} ${y}) rotate(${rotation} ${size / 2} ${size / 2})" style="${introStyle}--seal-idle-duration:${AMIYA_SEAL_LOOP_MS}ms;--seal-idle-delay:${idleDelay}ms"><svg width="${size}" height="${size}" viewBox="0 0 ${AMIYA_SEAL_FRAME_SIZE} ${AMIYA_SEAL_FRAME_SIZE}" overflow="hidden">${shard}${track}</svg></g>`;
  }).join("");
  return tiles ? `<g class="map-effect amiya-seal-layer${variant ? ` amiya-seal-layer--${variant}` : ""}" data-effect="floor-lock" clip-path="url(#effect-map-${layer})" aria-hidden="true">${tiles}</g>` : "";
}

let theresisSlash = null;
const THERESIS_WARNING_MS = 320;
// The arm reaches the end of its sweep on frame 41 of the 30 fps attack clip.
const THERESIS_SWING_COMPLETE_SECONDS = 41 / 30;
function theresisSlashMarkup() {
  const wave = theresisSlash;
  if (!wave) return "";
  const flying = wave.releasedAt !== null;
  const elapsed = performance.now() - (wave.releasedAt ?? wave.startedAt);
  if (flying && elapsed >= wave.duration) return "";
  const edge = wave.warningWidth / 2;
  const start = -12;
  const end = wave.distance;
  const sweepWidth = (end - start) * .32;
  const warning = flying ? "" : `<g class="theresis-slash-warning">
    <defs>
      <linearGradient id="theresis-lane-tint" x2="0%" y2="100%">
        <stop stop-color="#9d213c" stop-opacity="0"/>
        <stop offset=".31" stop-color="#9d213c" stop-opacity=".13"/>
        <stop offset=".69" stop-color="#9d213c" stop-opacity=".13"/>
        <stop offset="1" stop-color="#9d213c" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="theresis-lane-edge" gradientUnits="userSpaceOnUse" x1="${start}" x2="${end}">
        <stop stop-color="#d96f80" stop-opacity=".34"/>
        <stop offset=".09" stop-color="#d96f80" stop-opacity=".52"/>
        <stop offset=".89" stop-color="#d96f80" stop-opacity=".58"/>
        <stop offset="1" stop-color="#d96f80" stop-opacity=".34"/>
      </linearGradient>
      <linearGradient id="theresis-lane-sweep">
        <stop stop-color="#ff6673" stop-opacity="0"/>
        <stop offset=".72" stop-color="#ff6673" stop-opacity=".38"/>
        <stop offset="1" stop-color="#ff6673" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <rect class="theresis-warning-box" x="${start}" y="${-edge}" width="${end - start}" height="${wave.warningWidth}"
      rx="${Math.min(edge, 6)}" fill="url(#theresis-lane-tint)" stroke="url(#theresis-lane-edge)"/>
    <path class="theresis-warning-sweep" d="M${start} ${-edge}h${sweepWidth} M${start} ${edge}h${sweepWidth}"
      stroke="url(#theresis-lane-sweep)" style="--slash-sweep-travel:${end - start - sweepWidth}px"/>
  </g>`;
  const face = wave.angle === 180 || wave.angle === -180 ? ' transform="scale(1 -1)"' : "";
  const projectile = flying
    ? `<g class="theresis-slash-projectile"><g${face}>${svgAsset("effects", "theresisSlash", -124, -54, 136, 55, "theresis-slash-art")}</g></g>`
    : "";
  return `<g class="map-effect theresis-slash" data-angle="${wave.angle}" transform="translate(${wave.from.x} ${wave.from.y}) rotate(${wave.angle})" aria-hidden="true"
    style="--slash-distance:${wave.distance}px;--slash-duration:${wave.duration}ms;--slash-delay:${-elapsed}ms;--slash-warning-duration:${THERESIS_WARNING_MS}ms;--slash-warning-delay:${-elapsed}ms">
      ${warning}${projectile}
    </g>`;
}
function drawTheresisSlash() {
  svg.querySelector(".theresis-slash")?.remove();
  svg.insertAdjacentHTML("beforeend", theresisSlashMarkup());
}
function startTheresisWarning(command, map) {
  if (command?.trigger !== "same-row-or-column" || !assetUrl("effects", "theresisSlash")) return;
  const from = hunterNode(twistedDestination(state.hunter) || state.hunter, map);
  const target = hunterNode(twistedDestination(command.target) || command.target, map);
  if (!from || !target || (from.row !== target.row && from.column !== target.column)) return;
  const origin = nodePoint(from, map);
  const destination = nodePoint(target, map);
  const dx = destination.x - origin.x;
  const dy = destination.y - origin.y;
  const length = Math.hypot(dx, dy);
  const angle = length ? Math.round(Math.atan2(dy, dx) * 180 / Math.PI) : state.hunterFacing < 0 ? 180 : 0;
  const distance = length + 25;
  const duration = Math.max(280, Math.min(620, distance * 1.05 + 170));
  const baseMap = map.mainMap || map;
  const { rowStep, columnStep } = sharedBackgroundLayout(baseMap) || mapGridLayout(baseMap);
  const laneStep = Math.abs(dx) >= Math.abs(dy) ? rowStep : columnStep;
  const warningWidth = Math.max(32, Math.min(78, (laneStep || 56) * .82));
  const wave = { from: origin, angle, distance, duration, warningWidth, startedAt: performance.now(), releasedAt: null };
  theresisSlash = wave;
  drawTheresisSlash();
  return wave;
}
function releaseTheresisSlash(wave) {
  if (theresisSlash !== wave || wave.releasedAt !== null) return;
  wave.releasedAt = performance.now();
  drawTheresisSlash();
  window.setTimeout(() => {
    if (theresisSlash !== wave) return;
    theresisSlash = null;
    svg.querySelector(".theresis-slash")?.remove();
  }, wave.duration + 30);
}

function kingdomNodeIds(map) {
  if (state.activeHunterId === "b1") {
    return gridRangeNodes(map?.nodes, state.hunter, 8).map((node) => node.id);
  }
  return state.activeHunterId === "b3" ? state.hunterMemory.kingdomNodes || [] : [];
}

function kingdomMarkup(map, nodeIds) {
  if (!["b1", "b3"].includes(state.activeHunterId) || !state.hunterStarted || state.hunterPreparation) return "";
  const centerId = state.activeHunterId === "b1" ? state.hunter : state.hunterMemory.kingdomCenter;
  const side = currentSideConstruction();
  const shared = sharedBackgroundLayout(map, side);
  const combined = shared ? hunterTurnMap(map) : map;
  const center = nodeMap(combined).get(centerId);
  if (!center) return "";
  const range = state.activeHunterId === "b1" ? 8 : 12;
  const { columnStep, rowStep } = shared || mapGridLayout(map);
  const cellWidth = columnStep || rowStep || 76;
  const cellHeight = rowStep || columnStep || 76;
  const edgeScale = Math.min(1, Math.min(cellWidth, cellHeight) / 60);
  // One joined mask keeps internal cell boundaries out of the blur and warp.
  const halfWidth = cellWidth / 2 + .5;
  const halfHeight = cellHeight / 2 + .5;
  const boards = [{ layer: "main", map, pointAt: (cell) => nodePoint(cell, map), columnOffset: 0 }];
  if (shared) boards.push({ layer: "ember", map: side, pointAt: (cell) => sideNodePoint(cell, side), columnOffset: map.columns + 1 });
  const outlines = boards.map(({ layer, map, pointAt, columnOffset }) => {
    const rowOffset = (combined.rows - map.rows) / 2;
    const cells = mapGridCells(map).filter(({ row, column, node }) => {
      const dy = Math.abs(row + rowOffset - center.row);
      const dx = Math.abs(column + columnOffset - center.column);
      return nodeIds.has(node?.id) || (range === 8 ? Math.max(dx, dy) <= 1 : dx + dy <= 2);
    });
    return { layer, points: cells.map(pointAt) };
  });
  const points = outlines.flatMap((outline) => outline.points);
  if (!points.length) return "";
  const paths = outlines.map(({ layer, points }) => {
    if (!points.length) return "";
    const outline = points.map(({ x, y }) =>
      `M${x - halfWidth},${y - halfHeight}H${x + halfWidth}V${y + halfHeight}H${x - halfWidth}Z`).join("");
    return `<g clip-path="url(#effect-map-${layer})"><path d="${outline}" filter="url(#kingdom-smoke-edge)"/></g>`;
  }).join("");
  const padding = 52;
  const left = Math.min(...points.map(({ x }) => x)) - halfWidth - padding;
  const right = Math.max(...points.map(({ x }) => x)) + halfWidth + padding;
  const top = Math.min(...points.map(({ y }) => y)) - halfHeight - padding;
  const bottom = Math.max(...points.map(({ y }) => y)) + halfHeight + padding;
  const bounds = `x="${left}" y="${top}" width="${right - left}" height="${bottom - top}"`;
  const coveredIds = combined.nodes.filter(({ id }) => nodeIds.has(id)).map(({ id }) => id).join(" ");
  return `<g class="kingdom-layer" data-kingdom="${state.activeHunterId}" data-kingdom-center="${escapeHtml(centerId)}"
    data-kingdom-nodes="${escapeHtml(coveredIds)}" aria-hidden="true">
    <defs>
      <filter id="kingdom-smoke-edge" filterUnits="userSpaceOnUse" ${bounds} color-interpolation-filters="sRGB">
        <feMorphology in="SourceAlpha" operator="erode" radius="${4 * edgeScale}" result="inset"/>
        <feGaussianBlur in="inset" stdDeviation="${6 * edgeScale}" result="feather"/>
        <feTurbulence type="fractalNoise" baseFrequency=".026 .039" numOctaves="2" seed="13" result="roughness"/>
        <feDisplacementMap in="feather" in2="roughness" scale="${32 * edgeScale}" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
      <mask id="kingdom-smoke-region" maskUnits="userSpaceOnUse" mask-type="alpha" ${bounds}>
        ${paths}
      </mask>
      <filter id="kingdom-smoke-density" filterUnits="userSpaceOnUse" ${bounds} color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency=".013 .021" numOctaves="4" seed="29" result="clouds"/>
        <feTurbulence type="fractalNoise" baseFrequency=".009 .014" numOctaves="3" seed="8" result="flow"/>
        <feDisplacementMap in="clouds" in2="flow" scale="76" xChannelSelector="R" yChannelSelector="G"/>
        <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1 0 0 0 0"/>
        <feComponentTransfer>
          <feFuncA type="table" tableValues="0 .06 .20 .46 .75 .94 .99 1 1"/>
        </feComponentTransfer>
      </filter>
    </defs>
    <g class="kingdom-smoke" mask="url(#kingdom-smoke-region)">
      <g class="kingdom-smoke-current">
        <rect ${bounds} filter="url(#kingdom-smoke-density)"/>
      </g>
    </g>
  </g>`;
}

function terminalWaveOverlayMarkup(map) {
  const effect = state.mapEffects.find((effect) => effect?.effect === "terminal-wave");
  if (!effect) return "";
  const side = currentSideConstruction();
  const shared = sharedBackgroundLayout(map, side);
  const { columnStep, rowStep } = shared || mapGridLayout(map);
  const motion = terminalWaveMotions.get(effect);
  const rows = effect.lanes && new Set(effect.lanes.map(({ position }) => Number(position)));
  const occupied = new Set(effect.nodeIds);
  const firstRowY = nodePoint({ row: 1, column: 1 }, map).y;
  const boards = [[map, "main", (cell) => nodePoint(cell, map)]];
  if (shared) boards.push([side, "ember", (cell) => sideNodePoint(cell, side)]);
  const cells = boards.flatMap(([board, layer, pointAt]) => {
    const legacyRows = !rows && new Set(board.nodes.filter(({ id }) => occupied.has(id)).map(({ row }) => row));
    return mapGridCells(board).flatMap((cell) => {
      const point = pointAt(cell);
      const row = terminalWaveRow(1 + (point.y - firstRowY) / rowStep);
      if (!(rows?.has(row) ?? legacyRows.has(cell.row))) return [];
      const y = firstRowY + (row - 1) * rowStep;
      return [{ id: cell.node?.id || `${layer}:${cell.key}`, row, column: cell.column, layer,
        x: point.x, y, nodeOffsetY: point.y - y }];
    });
  });
  if (shared) {
    const mainRows = new Set(cells.filter(({ layer }) => layer === "main").map(({ row }) => row));
    const gapCells = cells.filter(({ layer, column, row }) => layer === "ember" && column === 1 && mainRows.has(row))
      .map(({ row, y }) => ({ id: `gap:${row}`, row, column: shared.mainColumns + 1, x: shared.gapCenterX, y }));
    cells.push(...gapCells);
  }
  if (motion && cells.length) motion.startedAt ??= performance.now();
  const elapsed = motion?.startedAt === undefined ? TERMINAL_WAVE_MOVE_MS : performance.now() - motion.startedAt;
  if (elapsed < TERMINAL_WAVE_MOVE_MS) {
    for (const cell of cells) cell.offsetY = (motion.rowOffsets.get(cell.row) || 0) * rowStep;
  }
  return terminalWaveMarkup(cells, columnStep || rowStep || 80,
    assetUrl("effects", "terminalWaveWake"), elapsed, rowStep || columnStep || 80);
}

function mapEffectMarkup(map = currentConstruction()) {
  const effects = state.mapEffects.filter((effect) => effect && !["summon", "flowerbed", "kingdom"].includes(effect.effect));
  const markup = effects.map((effect) => {
    if (["floor-lock", "terminal-wave", "bolivar-warning", "bolivar-seal", "bolivar-lock", "artillery-impact"].includes(effect.effect)) return "";
    if (effect.effect === "artillery-lock") return a3WarningRangeMarkup(map);
    if (effect.effect === "lorentz-laser") return "";
    if (effect.effect === "summoner-reveal") return "";
    if (effect.effect === "black-snake-fire") return "";
    if (effect.effect === "mechanist-star") {
      const startedAt = mechanistStarBursts.get(effect);
      if (effect.active && startedAt === undefined) return "";
      const side = currentSideConstruction();
      const shared = sharedBackgroundLayout(map, side);
      const mainTarget = nodeMap(map).get(effect.nodeId);
      const target = mainTarget || (shared && nodeMap(side).get(effect.nodeId));
      if (!target) return "";
      const mainBounds = mapGridBounds(map, (cell) => nodePoint(cell, map), shared || mapGridLayout(map));
      const sideBounds = shared && mapGridBounds(side, (cell) => sideNodePoint(cell, side), shared);
      const rowEnd = sideBounds || mainBounds;
      const columnBounds = mainTarget ? mainBounds : sideBounds;
      return mechanistStarMarkup({
        point: mainTarget ? nodePoint(target, map) : sideNodePoint(target, side),
        bounds: { left: mainBounds.x, right: rowEnd.x + rowEnd.width,
          top: columnBounds.y, bottom: columnBounds.y + columnBounds.height },
        nodeId: escapeHtml(target.id),
        label: escapeHtml(nodeLabel(target)),
        elapsed: startedAt == null ? null : performance.now() - startedAt,
      });
    }
    if (effect.effect === "flame-mark") {
      const wall = (effect.wallEdges || state.hunterMemory?.firewallEdges || []).map(([from, to]) => {
        const first = nodeMap(map).get(from); const second = nodeMap(map).get(to);
        if (!first || !second) return "";
        const a = nodePoint(first, map); const b = nodePoint(second, map);
        return `<g class="firewall-edge"><line class="firewall-glow" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/><line class="firewall-core" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/></g>`;
      }).join("");
      const seals = (effect.nodeIds || []).map((id) => {
        const node = nodeMap(map).get(id); if (!node) return "";
        const point = nodePoint(node, map);
        return `<circle class="firewall-seal" cx="${point.x}" cy="${point.y}" r="31"/>`;
      }).join("");
      return `<g class="map-effect map-effect-flame-mark" data-effect="flame-mark" aria-hidden="true">${wall}${seals}</g>`;
    }
    if (effect.effect === "thread-control") return "";
    const anchor = mapEffectAnchor(effect, map); if (!anchor) return "";
    const type = String(effect.effect || "custom");
    const geometry = effect.anchor || (effect.nodeIds?.length > 1 || effect.columns?.length ? "node-set" : "node");
    const cx = anchor.x + anchor.width / 2; const cy = anchor.y + anchor.height / 2;
    const radius = Math.max(25, Math.min(47, Math.min(anchor.width, anchor.height) * .38));
    const label = effect.label ? `<text class="map-effect-label" x="${cx}" y="${anchor.y - 8}">${effect.label}</text>` : "";
    const body = anchor.shape === "line"
      ? `<line class="map-effect-surface map-effect-${type}" x1="${anchor.a.x}" y1="${anchor.a.y}" x2="${anchor.b.x}" y2="${anchor.b.y}"/>`
      : anchor.shape === "rect"
        ? `<rect class="map-effect-surface map-effect-${type}" x="${anchor.x - (geometry === "node-set" ? 28 : 0)}" y="${anchor.y - (geometry === "node-set" ? 28 : 0)}" width="${anchor.width + (geometry === "node-set" ? 56 : 0)}" height="${anchor.height + (geometry === "node-set" ? 56 : 0)}" rx="${geometry === "cell" ? 7 : 18}"/>`
        : `<circle class="map-effect-surface map-effect-${type}" cx="${cx}" cy="${cy}" r="${radius}"/>`;
    const edge = anchor.shape === "line"
      ? `<line x1="${anchor.a.x}" y1="${anchor.a.y}" x2="${anchor.b.x}" y2="${anchor.b.y}"/>`
      : anchor.shape === "rect"
        ? `<rect x="${anchor.x - (geometry === "node-set" ? 28 : 0)}" y="${anchor.y - (geometry === "node-set" ? 28 : 0)}" width="${anchor.width + (geometry === "node-set" ? 56 : 0)}" height="${anchor.height + (geometry === "node-set" ? 56 : 0)}" rx="${geometry === "cell" ? 7 : 18}"/>`
        : `<circle cx="${cx}" cy="${cy}" r="${radius + 3}"/>`;
    const phase = effect.phase || (effect.persistent ? "sustain" : "spawn");
    const assets = (effect.layers || []).map((layer) => {
      const key = layer?.asset || layer?.key; if (!key) return "";
      const width = Number(layer.width || (geometry === "cell" ? anchor.width : Math.max(anchor.width, anchor.height, 58)));
      const height = Number(layer.height || width);
      const x = Number(layer.x ?? (cx - width / 2)); const y = Number(layer.y ?? (cy - height / 2));
      const blend = String(layer.blend || "normal").replace(/[^a-z-]/g, "");
      return svgAsset("effects", key, x, y, width, height, `map-effect-asset blend-${blend}`);
    }).join("");
    return `<g class="map-effect map-effect-${type} geometry-${geometry} phase-${phase}" data-effect="${type}" data-anchor="${geometry}" aria-hidden="true"><g class="map-effect-underlay">${body}</g><g class="map-effect-surface-assets">${assets}</g><g class="map-effect-edge">${edge}</g>${label}</g>`;
  }).join("");
  return `<g class="map-effect-layer" aria-label="场地特效">${markup}${ama10ArtilleryRangeMarkup(map)}</g>`;
}

function lorentzLaserLayerMarkup(map) {
  if (!state.hunterMemory.lorentzLaserActive || !state.hunter) return "";
  const center = state.hunterRenderPoint || lorentzLaserCenter(map);
  if (!center) return "";
  const renderPoints = map.nodes.map((node) => nodePoint(node, map));
  return `<g class="lorentz-laser-world" data-origin-node="${escapeHtml(state.hunter)}">${lorentzLaserMarkup(center, renderPoints, lorentzLaserAngleAt())}</g>`;
}

function bolivarStrikeMarkup(effect, map, layout) {
  const nodeLookup = nodeMap(map);
  const centerNode = nodeLookup.get(effect.nodeId);
  if (!centerNode) return "";
  const center = nodePoint(centerNode, map);
  const transform = `translate(${center.x} ${center.y})`;
  const target = '<g class="bolivar-strike-target"><circle r="11"/><circle r="5"/><path d="M-15 0H-5M5 0H15M0-15V-5M0 5V15"/></g>';
  if (effect.effect === "bolivar-warning") {
    return `<g class="bolivar-strike" transform="${transform}" aria-hidden="true">${target}</g>`;
  }
  const points = (effect.nodeIds || [effect.nodeId]).filter((nodeId) => nodeLookup.has(nodeId))
    .map((id) => nodePoint(nodeLookup.get(id), map));
  const { columnStep, rowStep } = layout;
  const { rx, ry } = fitBolivarRangeEllipse(points, columnStep, rowStep, effect.radius, center) || {};
  if (!rx || !ry) return "";
  const period = Math.max(2.2, Math.max(rx, ry) / 76);
  const beamTop = Math.max(-420, -center.y - 40);
  return `<g class="bolivar-strike" transform="${transform}" aria-hidden="true" style="--bolivar-wave-period:${period}s">
    <path class="bolivar-strike-beam" d="M0 ${beamTop}V-11"/>
    <path class="bolivar-strike-core" d="M0 ${beamTop}V-5"/>
    <ellipse class="bolivar-strike-wave" rx="${rx}" ry="${ry}" vector-effect="non-scaling-stroke"/>
    <ellipse class="bolivar-strike-wave bolivar-strike-wave--delay" rx="${rx}" ry="${ry}" vector-effect="non-scaling-stroke"/>
    ${target}
  </g>`;
}
function lorentzNodeIdForMap(map = currentConstruction()) {
  if (state.activeHunterId !== "lorentz" || !map?.nodes?.length) return null;
  const rows = map.nodes.map((node) => Number(node.row));
  const columns = map.nodes.map((node) => Number(node.column));
  const centerRow = (Math.min(...rows) + Math.max(...rows)) / 2;
  const centerColumn = (Math.min(...columns) + Math.max(...columns)) / 2;
  // Keep a real main-map node for road-based effects such as the water cannon.
  const candidates = map.mainMap ? map.nodes.filter(({ mapLayer }) => mapLayer === "main") : map.nodes;
  return candidates.reduce((best, node) => {
    const distance = Math.hypot(Number(node.row) - centerRow, Number(node.column) - centerColumn);
    return !best || distance < best.distance ? { id: node.id, distance } : best;
  }, null)?.id || null;
}
function lorentzLaserCenter(map, originId = state.hunter, memory = state.hunterMemory) {
  const atStart = memory.lorentzAtStartingPosition ?? (originId === lorentzNodeIdForMap(map.mainMap || map));
  if (atStart && map.mainMap) {
    const main = map.mainMap;
    const side = currentSideConstruction();
    const shared = sharedBackgroundLayout(main, side);
    if (shared) return pointsCenter([
      shared.mainPoint({ row: 1, column: 1 }),
      shared.mainPoint({ row: main.rows, column: main.columns }),
      shared.sidePoint({ row: 1, column: 1 }),
      shared.sidePoint({ row: side.rows, column: side.columns }),
    ]);
  }
  const origin = nodeMap(map).get(originId);
  return origin ? nodePoint(origin, map) : null;
}
function initializeLorentzStartingLaser(map) {
  if (state.activeHunterId !== "lorentz" || !state.hunterStarted || state.hunterPreparation
    || state.hunterMemory.lorentzLaserActive || !state.hunter) return;
  const points = Object.fromEntries(map.nodes.map((node) => [node.id, nodePoint(node, map)]));
  if (!points[state.hunter]) return;
  const angle = -Math.PI / 2;
  const beam = lorentzLaserSweep(map.nodes, points, angle, angle, state.hunter, lorentzLaserCenter(map));
  if (!beam) return;
  state.hunterMemory.lorentzAngle = angle;
  state.hunterMemory.lorentzNodeId = state.hunter;
  state.hunterMemory.lorentzLaserNodeId = state.hunter;
  state.hunterMemory.lorentzLaserActive = true;
  state.hunterMemory.lorentzSweepNodeIds = [];
  state.hunterMemory.lorentzBeamNodeIds = beam.beamNodeIds;
}
function pointsCenter(points) {
  return points.length ? {
    x: (Math.min(...points.map((point) => point.x)) + Math.max(...points.map((point) => point.x))) / 2,
    y: (Math.min(...points.map((point) => point.y)) + Math.max(...points.map((point) => point.y))) / 2,
  } : null;
}
function updateLorentzLaserPosition(point) {
  const laser = svg.querySelector(".lorentz-laser-world");
  const rotor = laser?.querySelector(".lorentz-laser-rotor");
  if (!rotor || !point) return;
  laser.setAttribute("transform", `translate(${point.x - Number(rotor.dataset.cx)} ${point.y - Number(rotor.dataset.cy)})`);
}
const LORENTZ_LASER_FRAMES = 36; // Unity export at 30 fps.
function lorentzLaserSprite(key, x, y, width, height) {
  const source = assetUrl("effects", `lorentzLaser.${key}`);
  if (!source) return "";
  const atlasHeight = height * LORENTZ_LASER_FRAMES;
  return `<svg class="lorentz-laser-sprite" x="${x}" y="${y}" width="${width}" height="${height}" overflow="hidden">
    <image class="lorentz-laser-atlas" href="${escapeHtml(source)}" width="${width}" height="${atlasHeight}" preserveAspectRatio="none"
      style="--lorentz-frames:${LORENTZ_LASER_FRAMES};--lorentz-atlas-shift:-${atlasHeight}px"/>
  </svg>`;
}
function lorentzLaserMarkup(center, points, angle = -Math.PI / 2) {
  if (!center || !points.length) return "";
  const beamLength = lorentzLaserLength(center, points);
  const x2 = center.x + beamLength;
  const y2 = center.y;
  const degrees = Number(angle) * 180 / Math.PI;
  const beam = lorentzLaserSprite("beam", center.x, center.y - 46, beamLength, 92);
  const tip = lorentzLaserSprite("flare", x2 - 20, y2 - 20, 40, 40);
  const emitter = lorentzLaserSprite("flare", center.x - 38, center.y - 38, 76, 76);
  return `<g class="map-effect map-effect-lorentz-laser" data-effect="lorentz-laser" aria-label="洛伦茨激光">
    <g class="lorentz-laser-rotor" data-cx="${center.x}" data-cy="${center.y}" transform="rotate(${degrees} ${center.x} ${center.y})">
      <line class="lorentz-laser-beam" x1="${center.x}" y1="${center.y}" x2="${x2}" y2="${y2}"/>
      <line class="lorentz-laser-core" x1="${center.x}" y1="${center.y}" x2="${x2}" y2="${y2}"/>
      ${beam}${tip}
    </g>
    <circle class="lorentz-laser-emitter" cx="${center.x}" cy="${center.y}" r="5"/>
    ${emitter}
  </g>`;
}
function lorentzLaserAngleAt(now = performance.now()) {
  if (!lorentzLaserTransition) {
    const angle = Number(state.hunterMemory?.lorentzAngle);
    return Number.isFinite(angle) ? angle : -Math.PI / 2;
  }
  const progress = (now - lorentzLaserTransition.startedAt) / lorentzLaserTransition.duration;
  return interpolateLorentzSweepAngle(lorentzLaserTransition.fromAngle, lorentzLaserTransition.toAngle, progress);
}
function syncLorentzLaserAnimation() {
  if (!lorentzLaserTransition || state.activeHunterId !== "lorentz") {
    if (lorentzLaserAnimationFrame !== null) window.cancelAnimationFrame(lorentzLaserAnimationFrame);
    lorentzLaserAnimationFrame = null;
    return;
  }
  if (lorentzLaserAnimationFrame !== null) return;
  const frame = (now) => {
    lorentzLaserAnimationFrame = null;
    if (!svg || state.activeHunterId !== "lorentz" || !lorentzLaserTransition) return;
    const rotor = svg.querySelector(".lorentz-laser-rotor");
    if (!rotor) return;
    const angle = lorentzLaserAngleAt(now);
    const degrees = angle * 180 / Math.PI;
    rotor.setAttribute("transform", `rotate(${degrees} ${rotor.dataset.cx} ${rotor.dataset.cy})`);
    if (now - lorentzLaserTransition.startedAt < lorentzLaserTransition.duration) {
      lorentzLaserAnimationFrame = window.requestAnimationFrame(frame);
    } else {
      lorentzLaserTransition = null;
    }
  };
  lorentzLaserAnimationFrame = window.requestAnimationFrame(frame);
}
const FLOWERBED_BLOOM_MS = 760;
const FLOWERBED_NEIGHBOUR_DELAY_MS = 125;
// Node lists keep their identity through flash updates. Arrival times are
// presentation state and are intentionally omitted from saved sessions.
const flowerbedArrivals = new WeakMap();

function currentFlowerbedEffect() {
  const boardKey = mapLayerKey(currentConstruction());
  return state.mapEffects.find((effect) => effect?.effect === "flowerbed" && effect.constructionId === boardKey);
}

function plantCressonFlowerbed(map, landingId) {
  const command = cressonFlowerbedCommand(map.nodes, landingId, map.floor);
  if (!command) return;
  const previous = currentFlowerbedEffect();
  if (previous?.centerIds?.includes(landingId)) return;
  const landing = nodeMap(map).get(landingId);
  const layer = landing.mapLayer || "main";
  const board = layer === "ember" ? currentSideConstruction() : currentConstruction();
  const covered = new Set(flowerbedCoverageCells(board, previous).map(({ key }) => key));
  const now = performance.now();
  const arrivals = new Map([...(flowerbedArrivals.get(previous?.nodeIds) || [])]
    .filter(([, start]) => now - start < FLOWERBED_BLOOM_MS));
  for (const cell of flowerbedCoverageCells(board, { centerIds: [landingId] })) {
    if (!covered.has(cell.key)) {
      arrivals.set(`${layer}:${cell.key}`, now + (cell.node?.id === landingId ? 0 : FLOWERBED_NEIGHBOUR_DELAY_MS));
    }
  }
  state.mapEffects = mergeFlowerbedEffect(state.mapEffects, {
    ...command, centerIds: [...new Set([...(previous?.centerIds || []), landingId])],
  }, mapLayerKey(currentConstruction()));
  flowerbedArrivals.set(currentFlowerbedEffect().nodeIds, arrivals);
  addLog("地图效果：flowerbed", "danger");
  drawMap();
}

function queueCressonFlowerbedMoves(landingId) {
  if (state.activeHunterId !== "b5" || state.hunterPreparation || !state.hunterStarted || hunterCounterStun("primary")) return false;
  if (!landsInCressonFlowerbed(currentFlowerbedEffect(), landingId)) return false;
  state.pendingHunterAdvances = Math.max(Number(state.pendingHunterAdvances || 0), 2);
  addLog("玩家落在克雷松的花圃上，克雷松将连续随机移动三次，每次分别结算追猎。", "danger");
  return true;
}

function flowerbedMarkup(map, pointAt = nodePoint, layout = sharedBackgroundLayout(map) || mapGridLayout(map), layer = "main") {
  const effect = currentFlowerbedEffect();
  if (!effect?.nodeIds?.length) return "";
  const { columnStep, rowStep } = layout;
  // Overlap the texture's transparent falloff to keep the mist continuous across cells.
  const overlapScale = 1.16;
  const width = (columnStep || rowStep || 80) * overlapScale;
  const height = (rowStep || columnStep || 80) * overlapScale;
  const now = performance.now();
  const arrivals = flowerbedArrivals.get(effect.nodeIds);
  const cells = flowerbedCoverageCells(map, effect);
  const markings = cells.map((cell) => {
    const nodeId = cell.node?.id || cell.key;
    const point = pointAt(cell, map);
    const flashing = (effect.flashNodeIds || []).includes(nodeId) ? " is-flashing" : "";
    const rotation = ((cell.row * 3 + cell.column) % 4) * 90;
    const mist = svgAsset("effects", "cressonFlowerbed", -width / 2, -width / 2, width, width, "flowerbed-mist");
    const visual = mist ? `<g transform="scale(1 ${height / width}) rotate(${rotation})">${mist}</g>`
      : `<rect class="flowerbed-square" x="${-width / 2}" y="${-height / 2}" width="${width}" height="${height}" rx="${Math.min(width, height) * .06}"/>`;
    const cellKey = `${layer}:${cell.key}`;
    const delay = (arrivals?.get(cellKey) ?? -Infinity) - now;
    const content = delay > -FLOWERBED_BLOOM_MS
      ? `<g class="flowerbed-bloom" style="--flowerbed-duration:${FLOWERBED_BLOOM_MS}ms;--flowerbed-delay:${delay}ms">${visual}</g>`
      : visual;
    return `<g class="flowerbed-mark${flashing}" data-flowerbed-node="${escapeHtml(nodeId)}" data-effect-cell="${cellKey}" data-flash-token="${Number(effect.flashToken || 0)}" transform="translate(${point.x} ${point.y})" aria-hidden="true">${content}</g>`;
  }).join("");
  return markings ? `<g class="map-flowerbeds" clip-path="url(#effect-map-${layer})" aria-label="克雷松花圃">${markings}</g>` : "";
}
window.LCBAssets = Object.freeze({
  manifest: () => state.assets,
  definition: (section, key) => assetDefinition(section, key),
  url: (section, key) => assetUrl(section, key)
});
window.LCBArea = Object.freeze({
  get: () => ({ ...state.areaEffect, radius: areaRadius() }),
  radius: areaRadius,
  isAffected: (node) => areaAffected(node)
});
window.LCBRecognition = Object.freeze({
  analyze: analyzeBlackFlowImage, matchFloorTitle, matchNodeName,
  getLastObservation: () => state.recognition.observation,
  // Stable framework-facing subscription for live map consumers.
  onUpdated: (listener) => {
    if (typeof listener !== "function") return () => {};
    const wrapped = (event) => listener(event.detail);
    window.addEventListener("lcb:recognition-updated", wrapped);
    return () => window.removeEventListener("lcb:recognition-updated", wrapped);
  }
});
window.LCBHunter = Object.freeze({
  getState: () => ({ floor: state.floor, constructionId: state.constructionId, pursuit: state.sPursuit ? structuredClone(state.sPursuit) : null, activeHunterId: state.activeHunterId, hunterControlMode: state.hunterControlMode, player: state.player, hunter: state.hunter, units: hunterUnitsSnapshot(), memory: state.hunterMemory, animations: { ...state.hunterUnitAnimations }, effects: state.mapEffects, c2PlayerSteps: state.c2PlayerSteps, pendingHunterAdvances: state.pendingHunterAdvances, hunterSteps: state.hunterSteps, hunterAnimating: state.hunterAnimating, playerMoving: state.moving, hunterPreparation: state.hunterPreparation, hunterStarted: state.hunterStarted, manualHunterTurn: state.manualHunterTurn }),
  advance: (options = {}) => advanceHunter(options),
  setPlayerItems: (items) => { state.playerItems = Array.isArray(items) ? [...items] : []; drawMap(); },
  guessFlowerbed: () => {
    const result = triggerFlowerbedFlash(state.mapEffects, [pursuitPlayer()], mapLayerKey(currentConstruction()), { includeStartingNode: true });
    state.mapEffects = result.effects;
    if (result.nodeIds.length) addLog("花圃命中提示：相关花圃连续闪烁三次。", "good");
    drawMap();
  },
  usePlayerItem: (itemId, path = []) => {
    const artifact = resolveMovementArtifact(itemId);
    if (intrusiveCallRevealed()) return false;
    if (playerKingdomMovement().artifactsBlocked && itemId !== "foot") { addLog(`${hunterDisplayName()}国度内不能用加工品移动。`, "danger"); return false; }
    const burned = state.hunterMemory.burnedNodes || [];
    if (burned.includes(state.player) || path.some((nodeId) => burned.includes(nodeId))) { addLog(`${hunterDisplayName(hunterDefinition("a9"))}标记阻止道具移动。`, "danger"); return false; }
    if (!state.playerItems.includes(itemId)) return false;
    if (artifact) {
      if (!playerCanUseMovementArtifact(artifact)) return false;
      state.playerItemUse = artifact.id;
      drawMap();
      return true;
    }
    state.playerItems.splice(state.playerItems.indexOf(itemId), 1); state.playerItemUse = itemId; addLog(`玩家使用道具：${itemId}`, "good"); drawMap(); return true;
  }
});
function activeHunter() { return hunterDefinition(state.activeHunterId); }
function hunterCopy(profile = activeHunter()) { return state.hunterCopy?.hunters?.[profile?.id] || {}; }
function hunterDescription(profile = activeHunter()) { return (hunterCopy(profile).description || profile?.description || "").replace(/<br\s*\/?\s*>/gi, "\n"); }
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>\"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[character]));
}
function hunterAvatarMarkup(profile = activeHunter()) {
  const enemy = state.assets?.enemies?.[profile?.id];
  const seen = new Set();
  const avatars = [enemy?.avatar, ...(enemy?.avatars || [])].filter((item) => {
    const path = String(item?.path || "").replaceAll("\\\\", "/");
    if (!path || seen.has(path)) return false;
    seen.add(path);
    return true;
  });
  const basePath = String(state.assets?.basePath || "assets").replace(/^\/+|\/+$/g, "");
  const revision = String(state.assets?.assetRevision || "").trim();
  return avatars.map((asset, index) => {
    const url = `${basePath}/${String(asset.path).replaceAll("\\", "/").replace(/^\/+/, "")}${revision ? `?v=${encodeURIComponent(revision)}` : ""}`;
    return `<img src="${url}" alt="${escapeHtml(profile?.name || profile?.id || "追猎者")}头像 ${index + 1}" loading="lazy">`;
  }).join("");
}
function hunterDisplayName(profile = activeHunter()) {
  const copy = hunterCopy(profile);
  const name = String(copy.displayName || copy.name || profile?.displayName || profile?.name || "").trim();
  const clean = cleanHunterDisplayName(name);
  if (profile?.id === "b9") return clean.replace(/\s*[（(]未实现[）)]\s*$/, "");
  if (profile?.id === "s" && /^(?:[“"]?某种存在[”"]?|[？?]+)$/.test(clean)) return "侵入式调用";
  return clean;
}
function addLog(message, tone = "") {
  const time = new Date().toTimeString().slice(0, 5); state.log.unshift({ time, message, tone }); state.log = state.log.slice(0, 16);
  renderEventLog();
}
function renderEventLog() {
  const entries = state.log.map(({ time, message, tone }) => {
    const row = document.createElement("li");
    if (tone) row.className = "event-" + tone;
    const timestamp = document.createElement("time");
    timestamp.textContent = time;
    const label = document.createElement("span");
    label.textContent = message;
    row.append(timestamp, label);
    return row;
  });
  $("#eventLog")?.replaceChildren(...entries);
}
function nodePoint(node, map = currentConstruction()) {
  if (map.mainMap) {
    if (!node) return nodePoint(node, map.mainMap);
    const local = { row: node.localRow ?? node.row, column: node.localColumn ?? node.column };
    if (node.mapLayer === "ember") return sideNodePoint(local, currentSideConstruction());
    if (node.mapLayer === "treehole") return treeholeNodePoint(local, currentTreeholeConstruction());
    return nodePoint(local, map.mainMap);
  }
  const side = state.sideVisible ? currentSideConstruction() : null;
  if (node && side && (side.nodes.includes(node) || node.mapLayer === "ember")) return sideNodePoint(node, side);
  const layout = sharedBackgroundLayout(map);
  if (layout) return layout.mainPoint(node);
  return mapGridLayout(map).point(node);
}
function currentSPursuitPlayerFoot(map = currentConstruction()) {
  const onEmber = state.activeMapLayer === "ember";
  const point = onEmber ? hunterPointAt(pursuitPlayer(), map) : nodePoint(nodeMap(map).get(state.player), map);
  const playerToken = svg?.querySelector(onEmber ? ".side-player-token" : "[data-player-token]");
  const liveMapKey = `${state.floor}:${state.constructionId}`;
  const tokenMatchesCurrentPlayer = onEmber ? Boolean(playerToken) : playerToken?.dataset.playerMapKey === liveMapKey
    && playerToken?.dataset.playerNode === state.player;
  const hit = tokenMatchesCurrentPlayer && playerToken.querySelector("[data-operator-ground-y]");
  if (!hit) return point;
  const foot = new DOMPoint(hit.cx.baseVal.value, Number(hit.dataset.operatorGroundY));
  const matrix = playerToken.transform.baseVal.consolidate()?.matrix;
  const { x, y } = matrix ? foot.matrixTransform(matrix) : foot;
  return { x, y };
}
function updateSPursuitLabel() {
  const badge = $("#sPursuitCountdown");
  const pursuit = state.activeHunterId === "s" && state.activeMapLayer !== "treehole" && !fullyManualControl() ? state.sPursuit : null;
  const label = pursuit?.status === "countdown"
    ? String(countdownSeconds(pursuit.countdownEndsAt, performance.now()))
    : "";
  if (badge.hidden !== !label) badge.hidden = !label;
  if (badge.dataset.seconds === label) return;
  badge.dataset.seconds = label;
  badge.setAttribute("aria-label", label ? `侵入式调用倒计时 ${label} 秒` : "侵入式调用倒计时");
  badge.replaceChildren();
  if (!label) return;

  const map = $("#mapViewport");
  const bounds = map.getBoundingClientRect();
  const columns = Math.max(1, Math.ceil(bounds.width / 34));
  const rows = Math.max(1, Math.ceil(bounds.height / 58));
  const fontSize = Math.max(20, Math.floor(Math.min(bounds.height / rows * .94, bounds.width / columns * 1.7)));
  badge.style.setProperty("--countdown-columns", columns);
  badge.style.setProperty("--countdown-rows", rows);
  badge.style.setProperty("--countdown-font-size", `${fontSize}px`);
  const digits = document.createDocumentFragment();
  for (let index = 0; index < columns * rows; index += 1) {
    const digit = document.createElement("span");
    digit.textContent = label;
    digit.setAttribute("aria-hidden", "true");
    digits.append(digit);
  }
  badge.append(digits);
}
function stopSPursuitCountdown() {
  if (!sCountdownAudio) return;
  sCountdownAudio.pause();
  sCountdownAudio.currentTime = 0;
}

function playSPursuitCountdown(pursuit) {
  const remaining = pursuit.countdownEndsAt - performance.now();
  if (!sCountdownMusicEnabled || remaining <= 0) return;
  const url = assetUrl("sounds", "intrusiveCall.countdown");
  if (!url) return;
  stopSPursuitCountdown();
  const audio = sCountdownAudio ||= new Audio(url);
  audio.currentTime = Math.max(0, S_PURSUIT_COUNTDOWN_MS - remaining) / 1000;
  audio.play().catch(() => {});
}

function bindSPursuitCountdownMusic() {
  const checkbox = $("#sPursuitCountdownMusic");
  try { sCountdownMusicEnabled = localStorage.getItem(S_COUNTDOWN_MUSIC_KEY) !== "off"; } catch { /* optional browser storage */ }
  checkbox.checked = sCountdownMusicEnabled;
  window.addEventListener("resize", () => {
    const badge = $("#sPursuitCountdown");
    if (badge.hidden) return;
    badge.dataset.seconds = "";
    updateSPursuitLabel();
  });
  checkbox.addEventListener("change", () => {
    sCountdownMusicEnabled = checkbox.checked;
    try { localStorage.setItem(S_COUNTDOWN_MUSIC_KEY, sCountdownMusicEnabled ? "on" : "off"); } catch { /* optional browser storage */ }
    if (!sCountdownMusicEnabled) stopSPursuitCountdown();
    else if (state.sPursuit?.status === "countdown" && !fullyManualControl()) playSPursuitCountdown(state.sPursuit);
  });
  const speed = $("#sPursuitSpeed");
  const readout = $("#sPursuitSpeedValue");
  try {
    const saved = Number(localStorage.getItem(S_PURSUIT_SPEED_KEY));
    if (Number.isFinite(saved) && saved >= Number(speed.min) && saved <= Number(speed.max)) sPursuitSpeed = saved;
  } catch { /* optional browser storage */ }
  speed.value = String(sPursuitSpeed);
  readout.value = String(sPursuitSpeed);
  readout.textContent = String(sPursuitSpeed);
  speed.addEventListener("input", () => {
    sPursuitSpeed = Number(speed.value);
    readout.value = String(sPursuitSpeed);
    readout.textContent = String(sPursuitSpeed);
    try { localStorage.setItem(S_PURSUIT_SPEED_KEY, String(sPursuitSpeed)); } catch { /* optional browser storage */ }
  });
}

function updateSPursuitControls() {
  const controls = $("#sPursuitControls");
  const button = $("#sPursuitSlowButton");
  const pauseButton = $("#sPursuitPauseButton");
  const statusText = $("#sPursuitStatus");
  if (!controls || !button) return;
  const enabled = state.activeHunterId === "s" && !fullyManualControl();
  const pursuit = enabled ? state.sPursuit : null;
  controls.hidden = !enabled;
  const labels = { chasing: pursuit?.paused ? "移动已暂停" : pursuit?.slowed ? "减速追逐中" : "追逐中", grabbing: "抓取开始", countdown: "接触倒计时", releasing: "抓取结束", angry: "愤怒中", caught: "已追猎" };
  if (statusText) statusText.textContent = labels[pursuit?.status] || "追逐待命";
  button.disabled = !pursuit || pursuit.status === "caught";
  button.textContent = pursuit?.slowed ? "恢复正常速度" : "追逐减速（−98%）";
  button.setAttribute("aria-pressed", String(Boolean(pursuit?.slowed)));
  if (pauseButton) {
    pauseButton.disabled = !pursuit || pursuit.status !== "chasing" && !pursuit.paused;
    pauseButton.textContent = pursuit?.paused ? "继续移动" : "暂停移动";
    pauseButton.setAttribute("aria-pressed", String(Boolean(pursuit?.paused)));
  }
}
function updateHunterArtifactControls(message = "") {
  if (message && $("#artifactChoiceStatus")) $("#artifactChoiceStatus").textContent = message;
}
let beastDraw = null;
const BEAST_DRAW_STEP_MS = 48;

function beastArtifactName(id) {
  return id === BEAST_FOOT ? "徒步" : resolveMovementArtifact(id)?.name || "";
}

function beastDrawInProgress() {
  return beastDraw?.memory === state.hunterMemory && state.activeHunterId === "beast";
}

function prepareBeastDraw() {
  const memory = state.hunterMemory;
  if (state.activeHunterId !== "beast" || fullyManualControl() || state.hunterPreparation || !state.hunterStarted
    || !state.hunter || memory.pursuitTriggered || memory.beastNextArtifact || mapActionInProgress()) return;
  const result = rollBeastArtifact(Math.random);
  memory.beastNextArtifact = result;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    addLog(`熔火蜗已抽取：${beastArtifactName(result)}。`, "good");
    return;
  }
  const order = [...BEAST_ARTIFACT_IDS, BEAST_FOOT];
  const stop = order.length + order.indexOf(result);
  const draw = beastDraw = { memory, index: 0, id: order[0] };
  clearHunterPreview();
  state.hoverPreviewCache = null;
  const sweep = () => {
    if (beastDraw !== draw || !beastDrawInProgress()) return;
    draw.index += 1;
    if (draw.index > stop) {
      beastDraw = null;
      addLog(`熔火蜗已抽取：${beastArtifactName(result)}。`, "good");
      drawMap();
      return;
    }
    draw.id = order[draw.index % order.length];
    updateBeastArtifactControls();
    window.setTimeout(sweep, BEAST_DRAW_STEP_MS + Math.max(0, 3 - (stop - draw.index)) * 30);
  };
  window.setTimeout(sweep, BEAST_DRAW_STEP_MS);
}

function updateBeastArtifactControls() {
  const panel = $("#beastArtifactControls");
  panel.hidden = state.activeHunterId !== "beast" || fullyManualControl();
  if (panel.hidden) return;
  const grid = $("#beastArtifactGrid");
  if (!grid.childElementCount) {
    const rates = new Map(beastArtifactProbabilities().map(({ id, probability }) => [id, probability]));
    grid.innerHTML = [...BEAST_ARTIFACT_IDS, BEAST_FOOT].map((id) => {
      const label = `${beastArtifactName(id)} · ${(rates.get(id) * 100).toFixed(2)}%`;
      const icon = id === BEAST_FOOT ? '<span class="beast-foot-glyph" aria-hidden="true">徒步</span>'
        : `<img src="${escapeHtml(artifactIconUrl(id))}" alt="">`;
      return `<div class="artifact-option-button beast-artifact-tile" data-artifact-id="${id}" aria-label="${escapeHtml(label)}" title="${escapeHtml(label)}">${icon}</div>`;
    }).join("");
  }
  const drawing = beastDrawInProgress();
  const result = state.hunterMemory.beastNextArtifact;
  const name = beastArtifactName(result);
  for (const tile of grid.children) {
    tile.classList.toggle("is-sweeping", drawing && tile.dataset.artifactId === beastDraw.id);
    tile.classList.toggle("is-result", !drawing && tile.dataset.artifactId === result);
  }
  const hunterTurn = state.hunterControlMode === "manual" && state.manualHunterTurn === "hunter";
  const busy = mapActionInProgress();
  const canChooseMove = hunterTurn && Boolean(result) && !drawing && !state.hunterMemory.pursuitTriggered;
  const moveActions = $("#beastArtifactMoveActions");
  moveActions.hidden = !canChooseMove;
  moveActions.toggleAttribute("data-hunter-input", canChooseMove && !busy && !state.hunterMoveMode);
  $("#beastArtifactManualMove").hidden = result === "m07";
  $("#beastArtifactManualMove").disabled = busy;
  $("#beastArtifactManualMove").textContent = state.hunterMoveMode ? "取消选点" : "手动移动";
  $("#beastArtifactAutoMove").disabled = busy;
  $("#beastArtifactAutoMove").textContent = result === "m07" ? "随机传送" : "自动移动";
  const status = $("#beastArtifactStatus");
  const message = drawing ? "正在抽取本回合行动…" : name ? `本回合：${name}${result === BEAST_FOOT ? " · 沿道路移动一格" : ""}` : "正式开始后抽取本回合行动。";
  if (status.textContent !== message) status.textContent = message;
}

function beginBeastManualMove() {
  if (state.activeHunterId !== "beast" || state.hunterControlMode !== "manual" || !state.hunterMemory.beastNextArtifact) return;
  if (state.hunterMoveMode) { cancelManualHunterMoveSelection(); return; }
  beginManualHunterMoveSelection("primary");
}
function automateBeastManualMove() {
  if (state.activeHunterId !== "beast" || state.hunterControlMode !== "manual" || !state.hunterMemory.beastNextArtifact) return;
  if (state.manualHunterTurn !== "hunter" || mapActionInProgress()) return;
  recordUndo();
  state.hunterMoveMode = false;
  state.hunterMoveReachable = [];
  advanceHunter({ force: true, manualAuto: true });
}
function openArtifactChoice({ kind, title, description, artifactIds = [], declineLabel = "拒绝", confirmLabel = "确认", onConfirm, onDecline }) {
  const card = $("#artifactChoiceCard");
  if (state.pendingArtifactChoice) return false;
  const items = artifactIds.map(resolveMovementArtifact).filter(Boolean);
  const fangChoice = kind === "hunter-steal";
  $("#artifactChoiceTitle").textContent = title || "选择加工品";
  $("#artifactChoiceDescription").textContent = description || "";
  $("#artifactOptionField").hidden = !items.length;
  $("#artifactOptionLegend").textContent = fangChoice ? "已交付的加工品" : "刚刚使用的加工品";
  $("#artifactChoiceUsesField").hidden = !fangChoice;
  $("#artifactChoiceCard .artifact-choice-preview").hidden = items.length === 0;
  $("#artifactChoiceDeclineButton").textContent = declineLabel;
  $("#artifactChoiceConfirmButton").textContent = confirmLabel;
  $("#artifactChoiceConfirmButton").disabled = Boolean(items.length);
  $("#artifactChoiceStatus").textContent = "";
  state.pendingArtifactChoice = { kind, items, onConfirm, onDecline,
    contextKey: `${state.floor}:${state.constructionId}:${state.activeHunterId}:${state.hunterSteps}` };
  if (items.length) renderArtifactOptionButtons(items);
  for (const modal of document.querySelectorAll("dialog[open]")) modal.close();
  updateArtifactChoicePreview();
  card.hidden = false;
  card.scrollIntoView({ block: "nearest" });
  (card.querySelector("#artifactOptionField:not([hidden]) button, #artifactChoiceConfirmButton:not(:disabled)") || card).focus({ preventScroll: true });
  updateTurnIndicator();
  return true;
}
function updateArtifactChoicePreview() {
  const pending = state.pendingArtifactChoice;
  const icon = $("#artifactChoiceIcon");
  const rule = $("#artifactChoiceRule");
  const fangChoice = pending?.kind === "hunter-steal";
  const id = pending?.selectedArtifactId || "";
  const item = pending?.items.find((candidate) => candidate.id === id);
  const uses = $("#artifactChoiceUses");
  const confirm = $("#artifactChoiceConfirmButton");
  if (pending?.items.length) confirm.disabled = !item;
  $("#artifactOptionField").toggleAttribute("data-hunter-input", Boolean(pending?.items.length && !item));
  $("#artifactChoiceUsesField").toggleAttribute("data-hunter-input", Boolean(fangChoice && item));
  confirm.toggleAttribute("data-hunter-input", Boolean(pending && (item || !pending.items.length)));
  $("#artifactChoiceDeclineButton").toggleAttribute("data-hunter-input", pending?.kind === "mimic" && !item);
  if (fangChoice) {
    uses.disabled = !item;
    if (uses.dataset.artifactId !== id || !id) {
      uses.dataset.artifactId = id;
      uses.max = item ? String(item.uses) : "";
      uses.value = uses.max;
    }
  }
  if (icon) { icon.hidden = !item; icon.alt = item?.name || ""; icon.src = item ? artifactIconUrl(id) : ""; }
  if (rule) rule.textContent = item ? `${item.name} · ${ARTIFACT_RANGE_LABELS[item.range]}` : "选择加工品查看移动规则";
  if (fangChoice && item && rule) rule.textContent = `${item.name} · ${rule.textContent}`;
}
function renderArtifactOptionButtons(items) {
  $("#artifactOptionGrid").replaceChildren(...items.map((item) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "artifact-option-button";
    button.dataset.artifactId = item.id;
    button.setAttribute("aria-label", item.name);
    button.setAttribute("aria-pressed", "false");
    button.title = item.name;
    const image = document.createElement("img");
    image.src = artifactIconUrl(item.id);
    image.alt = "";
    button.append(image);
    return button;
  }));
}
function selectArtifactOption(itemId) {
  const pending = state.pendingArtifactChoice;
  if (!pending?.items.some((item) => item.id === itemId)) return;
  pending.selectedArtifactId = itemId;
  $("#artifactOptionGrid").querySelectorAll("[data-artifact-id]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.artifactId === itemId));
  });
  $("#artifactChoiceStatus").textContent = "";
  updateArtifactChoicePreview();
}
function confirmArtifactChoice() {
  const pending = state.pendingArtifactChoice;
  if (!pending) return;
  if (pending.contextKey !== `${state.floor}:${state.constructionId}:${state.activeHunterId}:${state.hunterSteps}`) { cancelArtifactChoice(); return; }
  const selected = pending.selectedArtifactId;
  const artifact = pending.items.find((item) => item.id === selected);
  if (pending.items.length && !artifact) return;
  let remainingUses;
  if (pending.kind === "hunter-steal") {
    remainingUses = $("#artifactChoiceUses").valueAsNumber;
    if (!Number.isInteger(remainingUses) || remainingUses < 0 || remainingUses > artifact.uses) {
      $("#artifactChoiceStatus").textContent = `请输入 0 到 ${artifact.uses} 之间的整数。`;
      return;
    }
  }
  state.pendingArtifactChoice = null;
  if ($("#artifactChoiceCard")) $("#artifactChoiceCard").hidden = true;
  if (pending.kind === "hunter-steal") pending.onConfirm?.(selected, remainingUses);
  else pending.onConfirm?.(selected);
}
function cancelArtifactChoice() {
  state.pendingArtifactChoice = null;
  state.hunterMemory.artifactTurnReady = "";
  state.selectedHunterArtifact = "";
  if ($("#artifactChoiceCard")) $("#artifactChoiceCard").hidden = true;
  updateBeastArtifactControls();
  updateTurnIndicator();
}
function mimicMovePending() {
  return state.activeHunterId === "a8" && state.manualHunterTurn === "hunter";
}
function mimicArtifactReportPending() {
  return state.activeHunterId === "a8" && !state.hunterMemory.artifactTurnReady
    && Boolean(state.hunterMemory.mimicReportPending || state.hunterMemory.mimicPlayerArtifact);
}
function finishMimicArtifactReport(itemId = "") {
  delete state.hunterMemory.mimicReportPending;
  delete state.hunterMemory.mimicPlayerArtifact;
  if (itemId) {
    state.hunterMemory.artifactTurnReady = true;
    state.selectedHunterArtifact = itemId;
    state.mimicArtifact = itemId;
    addLog(`玩家报告使用了${resolveMovementArtifact(itemId).name}，拟态机械可复制该加工品。`, "good");
  }
  if (state.hunterControlMode === "manual") drawMap();
  else advanceHunter({ manualAuto: true });
}
function beginMimicHunterTurn() {
  if (state.activeHunterId !== "a8" || !state.hunterStarted || state.hunterPreparation) return false;
  state.manualHunterTurn = "hunter";
  if (hunterCounterStun("primary") || Number(state.hunterMemory.sleepUntil || 0) >= state.hunterSteps + 1) advanceHunter({ manualAuto: true });
  else {
    state.hunterMemory.mimicReportPending = true;
    drawMap();
  }
  return true;
}
function requestHunterArtifactForAction({ selectingTarget = false } = {}) {
  if (hunterCounterStun("primary") || state.hunterMemory.artifactTurnReady) return false;
  const nextHunterTurn = state.hunterSteps + 1;
  if (selectingTarget && state.activeHunterId === "fang"
    && createHunter("fang", state.hunter).shouldSteal(nextHunterTurn, state.hunterMemory)) {
    advanceHunter({ manualAuto: true });
    return true;
  }
  const fixedArtifactId = state.activeHunterId === "a7" ? "m06"
    : state.activeHunterId === "b7" ? "m05"
      : state.activeHunterId === "c7" ? "m01"
        : state.activeHunterId === "jet" && nextHunterTurn % 3 === 0 ? "m08" : "";
  if (mimicArtifactReportPending()) {
    state.manualHunterTurn = "hunter";
    if (!state.pendingArtifactChoice) openArtifactChoice({ kind: "mimic", title: "拟态机械 · 报告加工品",
      description: "请选择玩家刚才实际使用的加工品。未使用时，拟态机械沿道路走一格。",
      artifactIds: MOVEMENT_ARTIFACTS.map((item) => item.id), declineLabel: "未使用加工品",
      confirmLabel: "确认使用", onConfirm: finishMimicArtifactReport, onDecline: finishMimicArtifactReport });
    return true;
  }
  if (fixedArtifactId) {
    state.selectedHunterArtifact = fixedArtifactId;
    state.hunterMemory.artifactTurnReady = true;
  }
  return false;
}
function declineArtifactChoice() {
  const pending = state.pendingArtifactChoice;
  if (!pending) return;
  state.pendingArtifactChoice = null;
  if ($("#artifactChoiceCard")) $("#artifactChoiceCard").hidden = true;
  pending.onDecline?.();
}
function playerArtifactTargetIds(map, position) {
  if (intrusiveCallRevealed() || !state.playerItemUse) return new Set();
  return new Set(playerArtifactCandidates(playerArtifactMap(map), position, state.playerItemUse).map((node) => node.id));
}
function playerArtifactMap(map = currentConstruction()) {
  const side = currentSideConstruction();
  return state.activeMapLayer !== "treehole" && state.sideVisible && side?.nodes.length
    ? joinPursuitMaps(currentConstruction(), side, { sideVerticalOffset: sideRuntime(side)?.verticalOffset })
    : map;
}
function playerArtifactCandidates(map, position, artifact) {
  return artifactMoveCandidates({ nodes: map.nodes, position, artifact, memory: state.hunterMemory });
}
function playerCanUseMovementArtifact(artifact) {
  return (state.artifactUsesRemaining[artifact.id] ?? artifact.uses) > 0
    && (!artifact.requiresActionPoints || state.ap > 0);
}
function consumePlayerMovementArtifact(artifact, destination) {
  state.artifactUsesRemaining[artifact.id] = Math.max(0, (state.artifactUsesRemaining[artifact.id] ?? artifact.uses) - 1);
  const { hope = 0, ingots = 0, actionPoints = 0 } = artifact.bonus || {};
  if (hope || ingots) {
    const bonuses = state.hunterMemory.artifactBonuses ||= { hope: 0, ingots: 0 };
    bonuses.hope += hope;
    bonuses.ingots += ingots;
  }
  if (actionPoints) {
    state.ap += actionPoints;
    state.apMax = Math.max(state.apMax, state.ap);
  }
  if (artifact.id === "m16") {
    const shopNodes = state.hunterMemory.artifactShopNodeIds ||= [];
    if (!shopNodes.includes(destination)) shopNodes.push(destination);
  }
  if (!state.artifactUsesRemaining[artifact.id]) {
    state.playerItems = state.playerItems.filter((item) => resolveMovementArtifact(item)?.id !== artifact.id);
  }
  state.playerItemUse = null;
}

function playerKingdomMovement(map = currentConstruction()) {
  const hunterId = state.activeHunterId;
  return kingdomPlayerMovement({ hunterId, player: state.player, kingdomNodes: kingdomNodeIds(map),
    nodes: map?.nodes || [], edges: map?.edges || [], twistedLinks: state.twistedLinks,
    activeLayer: state.activeMapLayer,
    started: state.hunterStarted && !state.hunterPreparation && !fullyManualControl() });
}
function updateKingdomPlayerNodeControls(map = currentConstruction()) {
  const movement = playerKingdomMovement(map);
  const selectingPlayer = movement.footOnly && !state.debugMode && !state.areaSelectMode && !state.twistMode
    && !state.hunterMoveMode && !(state.hunterControlMode === "manual" && state.manualHunterTurn === "hunter");
  const layer = svg.querySelector(".map-nodes") || svg;
  const key = JSON.stringify([selectingPlayer, movement.allowedNodeIds]);
  if (layer.dataset.kingdomMovementKey === key) return;
  layer.dataset.kingdomMovementKey = key;
  const allowed = new Set(movement.allowedNodeIds);
  svg.querySelectorAll(".map-node[data-node]").forEach((node) => {
    const blocked = selectingPlayer && !allowed.has(node.dataset.node);
    node.classList.toggle("kingdom-foot-unreachable", blocked);
    node.classList.toggle("kingdom-foot-reachable", selectingPlayer && allowed.has(node.dataset.node));
    if (blocked) {
      node.dataset.kingdomBlocked = "true";
      node.setAttribute("aria-disabled", "true"); node.setAttribute("tabindex", "-1");
    } else if (node.dataset.kingdomBlocked) {
      delete node.dataset.kingdomBlocked;
      node.removeAttribute("aria-disabled"); node.setAttribute("tabindex", "0");
    }
  });
}
function artifactIconUrl(itemId) {
  const number = String(itemId || "").match(/^m(\d{2})$/)?.[1];
  if (!number) return "";
  const basePath = String(state.assets?.basePath || "assets").replace(/^\/+|\/+$/g, "");
  const revision = String(state.assets?.assetRevision || "").trim();
  return `${basePath}/recognition/parts/rogue_6_scrap_M_${number}.png${revision ? `?v=${encodeURIComponent(revision)}` : ""}`;
}
function showHunterArtifactIcon(unitId, itemId) {
  const token = [...(svg?.querySelectorAll?.("[data-hunter-unit]") || [])]
    .find((candidate) => candidate.dataset.hunterUnit === unitId);
  const href = artifactIconUrl(itemId);
  if (!token || !href) return;
  token.querySelector(".hunter-artifact-use")?.remove();
  const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
  group.setAttribute("class", "hunter-artifact-use");
  group.setAttribute("aria-label", MOVEMENT_ARTIFACTS.find((item) => item.id === itemId)?.name || "追猎者加工品");
  const backing = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  backing.setAttribute("cx", "30"); backing.setAttribute("cy", "-42"); backing.setAttribute("r", "18");
  const image = document.createElementNS("http://www.w3.org/2000/svg", "image");
  image.setAttribute("href", href); image.setAttribute("x", "15"); image.setAttribute("y", "-57");
  image.setAttribute("width", "30"); image.setAttribute("height", "30"); image.setAttribute("preserveAspectRatio", "xMidYMid meet");
  group.append(backing, image); token.append(group);
}
function visibleBeastResult() {
  return state.activeHunterId === "beast" && !fullyManualControl() && !beastDrawInProgress()
    ? state.hunterMemory.beastNextArtifact : null;
}
function visibleDiceRoll() {
  return state.activeHunterId === "dice" && !fullyManualControl() && !state.hunterPreparation
    && !state.hunterMemory.pursuitTriggered ? state.hunterMemory.diceNextSteps : null;
}
function hunterTurnBadgeMarkup(unitId) {
  if (state.activeHunterId === "ama10" && unitId === "primary" && state.hunterStarted && !state.hunterPreparation) {
    const streak = Number(state.hunterMemory?.ama10OutOfRangeStreak || 0);
    if (streak >= 1) {
      return `<g class="ama10-streak-badge${streak >= 2 ? " is-danger" : " is-warning"}" data-ama10-streak="${streak}" aria-label="已连续脱离城防炮范围 ${streak}/2 回合"><rect x="-26" y="-45" width="52" height="20" rx="10"/><text y="-31">⚠ ${Math.min(streak, 2)}/2</text></g>`;
    }
  }
  const diceRoll = visibleDiceRoll();
  if (unitId === "primary" && diceRoll != null) {
    return `<g class="dice-steps-badge" data-dice-steps="${diceRoll}" aria-label="本回合移动 ${diceRoll} 格"><text y="-31">${diceRoll}</text></g>`;
  }
  if (state.activeHunterId === "beast" && unitId === "primary") {
    const result = visibleBeastResult();
    const name = beastArtifactName(result);
    if (name) {
      const icon = result === BEAST_FOOT ? '<text x="44" y="-58">徒步</text>'
        : `<image href="${escapeHtml(artifactIconUrl(result))}" x="30" y="-79" width="28" height="28"/>`;
      return `<g class="beast-artifact-bubble" data-beast-draw-result="${result}" aria-label="本回合：${escapeHtml(name)}"><title>${escapeHtml(name)}</title><path d="M26 -82 H62 Q66 -82 66 -78 V-51 Q66 -47 62 -47 H40 L29 -39 L31 -47 H26 Q22 -47 22 -51 V-78 Q22 -82 26 -82 Z"/>${icon}</g>`;
    }
    return "";
  }
  const itemId = state.hunterMemory?.activeArtifactByUnit?.[unitId];
  const href = artifactIconUrl(itemId);
  if (!href) return "";
  const name = MOVEMENT_ARTIFACTS.find((item) => item.id === itemId)?.name || "追猎者加工品";
  return `<g class="hunter-artifact-use" aria-label="${name}"><circle cx="30" cy="-42" r="18"/><image href="${href}" x="15" y="-57" width="30" height="30" preserveAspectRatio="xMidYMid meet"/></g>`;
}
function animateDiceRollBadge(finalValue) {
  const animationDuration = 1000;
  window.clearTimeout(diceRollAnimationTimer);
  const startedAt = performance.now();
  const animate = () => {
    const badge = svg.querySelector(".dice-steps-badge text");
    if (!badge || state.activeHunterId !== "dice") return;
    const elapsed = performance.now() - startedAt;
    badge.textContent = elapsed >= animationDuration ? String(finalValue) : String(Math.floor(Math.random() * 5));
    if (elapsed < animationDuration) diceRollAnimationTimer = window.setTimeout(animate, 48);
  };
  diceRollAnimationTimer = window.setTimeout(animate, 0);
}
function updateC4ItemDemandControls(message = "") {
  if (state.activeHunterId !== "c4" || !state.hunterMemory?.itemDemandPending) return;
  if (!state.pendingArtifactChoice) openArtifactChoice({ kind: "hunter-demand", title: "三头犬 · 索要加工品", description: "接受后原地休眠三回合；拒绝将触发追猎。无需选择具体物品。", confirmLabel: "确认接受", onConfirm: giveItemToC4, onDecline: declineC4ItemDemand });
  if (message && $("#artifactChoiceStatus")) $("#artifactChoiceStatus").textContent = message;
}
function updateFangItemDemandControls(message = "") {
  const pending = state.activeHunterId === "fang" && Boolean(state.hunterMemory?.fangItemDemandPending);
  if (!pending) return;
  if (pending && !state.pendingArtifactChoice) {
    openArtifactChoice({ kind: "hunter-steal", title: "“老尖牙” · 夺取加工品", description: "选择已交付的加工品，填写剩余次数。老尖牙会用它规划最接近玩家的落点。", artifactIds: MOVEMENT_ARTIFACTS.map((item) => item.id), confirmLabel: "确认已交付并移动", onConfirm: giveSelectedItemToFang, onDecline: declineFangItemDemand });
  }
}
function giveSelectedItemToFang(itemId, remainingUses) {
  if (state.activeHunterId !== "fang" || !state.hunterMemory?.fangItemDemandPending) return;
  const item = resolveMovementArtifact(itemId);
  if (!item || !Number.isInteger(remainingUses) || remainingUses < 0 || remainingUses > item.uses) return;
  state.hunterMemory.fangItemDemandPending = false;
  state.hunterMemory.fangLastStolenItem = item.id;
  state.hunterMemory.fangArtifact = { id: item.id, remainingUses };
  delete state.hunterMemory.fangHornReadyTurn;
  state.hunterMemory.pursuitTriggered = false;
  addLog(`玩家确认已交付${item.name}，老尖牙继承 ${remainingUses} 次使用机会。`, "warning");
  useFangStolenArtifact();
}
function useFangStolenArtifact() {
  if (state.activeHunterId !== "fang" || state.hunterAnimating || state.moving) return;
  if (!state.hunterMemory.fangArtifact?.remainingUses) {
    completeManualHunterTurn();
    drawMap();
    return;
  }
  const map = hunterTurnMap();
  const hunter = createHunter("fang", state.hunter); hunter.steps = state.hunterSteps;
  const context = buildHunterContext(map, hunter, pursuitPlayer()); context.turn = state.hunterSteps;
  const before = movementSnapshot();
  const commands = hunter.move(context);
  const movement = commands.find((command) => command.type === "move");
  if (!movement) {
    if (commands.length) commands.forEach((command) => applyHunterCommand(command, map));
    else addLog("老尖牙当前没有符合该加工品规则的落点，保留使用次数。", "warning");
    completeManualHunterTurn();
    drawMap();
    return;
  }
  const from = nodePoint(nodeMap(map).get(state.hunter), map);
  state.hunterAnimating = true;
  state.hunterRenderPoint = from;
  drawMap();
  commands.forEach((command) => applyHunterCommand(command, map));
  const to = nodePoint(nodeMap(map).get(state.hunter), map);
  recordUndo(before);
  animateHunterTrajectories([{ unitId: "primary", points: [from, to] }], "move", () => {
    const attacks = hunter.attack({ ...context, hunter: state.hunter });
    let totemImpact;
    const attacked = attacks.map((command) => applyHunterCommand(command, map, {
      deferTotemImpact: (impact) => { totemImpact = impact; },
    })).some((result) => result.attack);
    const finish = () => {
      state.hunterAnimating = false; state.hunterRenderPoint = null;
      completeManualHunterTurn();
      delete state.hunterMemory.activeArtifactByUnit?.primary;
      setHunterAnimation("idle"); drawMap();
    };
    if (attacked) playHunterUnitSequenceIndependent([{
      unitId: "primary", animation: "attack", duration: 1000,
      ...attackImpactStep("primary", "attack", totemImpact),
    }], finish);
    else finish();
  });
}
function declineFangItemDemand() {
  if (state.activeHunterId !== "fang" || !state.hunterMemory?.fangItemDemandPending) return;
  recordUndo();
  state.hunterMemory.fangItemDemandPending = false;
  completeManualHunterTurn();
  if (triggerPursuit("fang-item-refused")) addLog("玩家拒绝交付加工品，“老尖牙”发起追猎。", "danger");
  updateFangItemDemandControls("已拒绝交付加工品");
  drawMap();
}
function giveItemToC4() {
  if (state.activeHunterId !== "c4" || !state.hunterMemory?.itemDemandPending) return;
  state.hunterMemory.itemDemandPending = false;
  state.hunterMemory.sleepUntil = Math.max(Number(state.hunterMemory.sleepUntil || 0), Number(state.hunterSteps || 0) + 3);
  state.hunterMemory.pursuitTriggered = false;
  applyHunterCommand({ type: "effect", effect: "hunter-sleep", turns: 3, until: state.hunterMemory.sleepUntil }, currentConstruction());
  addLog("玩家接受三头犬的索要；三头犬留在原地休眠三回合。", "good");
  updateC4ItemDemandControls();
  updateFangItemDemandControls();
  drawMap();
}
function declineC4ItemDemand() {
  if (state.activeHunterId !== "c4" || !state.hunterMemory?.itemDemandPending) return;
  recordUndo();
  state.hunterMemory.itemDemandPending = false;
  if (triggerPursuit("c4-item-refused")) addLog("玩家拒绝交付加工品，三头犬发起追猎。", "danger");
  updateC4ItemDemandControls("已拒绝交付加工品");
  drawMap();
}
const sFingertipPoints = new WeakMap();
const S_HAND_SIZE = 180;

function sPursuitAnimationMarkup() {
  // This actor owns its media lifecycle; normal hunter facing and action
  // sequences must never rotate, mirror or override its grab animations.
  const halfSize = S_HAND_SIZE / 2;
  return `<line class="s-pursuit-line" aria-hidden="true" visibility="hidden"/><foreignObject class="s-pursuit-foreign" x="${-halfSize}" y="${-halfSize}" width="${S_HAND_SIZE}" height="${S_HAND_SIZE}"><div xmlns="http://www.w3.org/1999/xhtml" class="s-pursuit-media"><video class="s-pursuit-video" muted playsinline preload="auto"></video></div></foreignObject>`;
}

function updateSPursuitLine(playerPoint) {
  const line = svg.querySelector(".s-pursuit-line");
  if (!line) return;
  const token = line.parentElement;
  const video = token.querySelector(".s-pursuit-video");
  const tip = sFingertipPoints.get(video) || sPursuitFingertipOffset(video, pursuitFingertip("idle"));
  const matrix = token.transform.baseVal.consolidate()?.matrix;
  if (!tip || !matrix) { line.setAttribute("visibility", "hidden"); return; }
  const player = playerPoint || currentSPursuitPlayerFoot();
  line.setAttribute("x1", tip.x.toFixed(2));
  line.setAttribute("y1", tip.y.toFixed(2));
  line.setAttribute("x2", (player.x - matrix.e).toFixed(2));
  line.setAttribute("y2", (player.y - matrix.f).toFixed(2));
  line.removeAttribute("visibility");
}

function syncMapSpriteFrame(video, pixels, size) {
  if (!video.classList.contains("s-pursuit-video")) {
    syncCressonEyeFrame(video, pixels, size);
    return;
  }
  const tip = pursuitFingertip(video.dataset.animation, video.currentTime, pixels, size);
  storeSPursuitFingertip(video, tip);
}

function sPursuitFingertipOffset(video, tip) {
  if (!tip) return null;
  const scale = Number(video?.style.scale) || 1;
  return {
    x: (tip.x - .5) * S_HAND_SIZE * scale,
    y: (tip.y - .5) * S_HAND_SIZE * scale,
  };
}

function storeSPursuitFingertip(video, tip) {
  const offset = sPursuitFingertipOffset(video, tip);
  if (offset) sFingertipPoints.set(video, offset);
  updateSPursuitLine();
}
function holdSPursuitFrame(video) {
  const media = video.parentElement;
  media.querySelector(".s-pursuit-held-frame")?.remove();
  const surface = video.nextElementSibling?.matches(".sprite-frame") ? video.nextElementSibling : null;
  const frame = document.createElement("canvas");
  frame.className = "s-pursuit-held-frame";
  const image = new Image();
  const draw = (source) => {
    if (!video.isConnected || media.querySelector(".s-pursuit-held-frame") !== frame) return;
    frame.width = source.width;
    frame.height = source.height;
    frame.getContext("2d").drawImage(source, 0, 0);
  };
  frame.dataset.animation = video.dataset.animation || "";
  frame.style.scale = video.style.scale;
  media.appendChild(frame);
  const painted = spriteSurface(video);
  if (painted) {
    draw(painted);
    state.sPursuit.lastGrabFrame = painted.toDataURL("image/png");
  } else if (state.sPursuit.lastGrabFrame) {
    image.onload = () => {
      draw(image);
      storeSPursuitFingertip(video, pursuitFingertip("grab_begin", Infinity));
    };
    image.src = state.sPursuit.lastGrabFrame;
  } else frame.remove();
  if (frame.isConnected) {
    video.hidden = true;
    video.style.display = "none";
    if (surface) surface.style.display = "none";
  }
}
function syncSPursuitAnimation() {
  const pursuit = state.sPursuit;
  const video = svg?.querySelector(".s-pursuit-video");
  if (state.activeHunterId !== "s" || !pursuit || !video) return;
  const manual = fullyManualControl();
  const animation = manual ? "idle" : pursuitAnimation(pursuit);
  const hold = !manual && (pursuit.status === "countdown" || pursuit.status === "caught");
  const previousAnimation = video.dataset.animation;
  const url = hunterAnimationUrl(animation);
  const changed = previousAnimation !== animation;
  const media = video.parentElement;
  const surface = video.nextElementSibling?.matches(".sprite-frame") ? video.nextElementSibling : null;
  media.querySelector(".s-pursuit-held-frame")?.remove();
  video.hidden = false;
  video.style.removeProperty("display");
  if (surface) surface.style.removeProperty("display");
  if (changed || video.getAttribute("src") !== url) {
    const painted = spriteSurface(video);
    if (painted && !media.querySelector(".s-pursuit-held-frame")) {
      const frame = document.createElement("canvas");
      frame.className = "s-pursuit-held-frame";
      frame.width = painted.width;
      frame.height = painted.height;
      frame.dataset.animation = previousAnimation || "";
      frame.getContext("2d").drawImage(painted, 0, 0);
      frame.style.scale = video.style.scale;
      media.appendChild(frame);
    }
    video.style.scale = hunterSpriteScale(state.assets.enemies.s.animations[animation]) / hunterSpriteScale(state.assets.enemies.s.animations.idle);
    video.onended = null;
    video.onloadedmetadata = null;
    video.hidden = false;
    video.src = url;
    video.dataset.animation = animation;
    video.loop = animation === "idle";
    video.load();
    onSpriteFrame(video, () => {
      if (video.dataset.animation === animation) media.querySelector(".s-pursuit-held-frame")?.remove();
    });
  }
  if (hold) {
    video.pause();
    video.onended = null;
    holdSPursuitFrame(video);
    return;
  }
  video.onloadedmetadata = null;
  video.onended = () => {
    if (fullyManualControl() || state.activeHunterId !== "s" || state.sPursuit !== pursuit || video.dataset.animation !== animation) return;
    if (["grabbing", "countdown"].includes(pursuit.status)
      && (state.moving || pointDistance(pursuit.position, currentSPursuitPlayerFoot()) > S_PURSUIT_CATCH_DISTANCE)) {
      releaseSPursuitGrab();
      return;
    }
    if (!completePursuitAnimation(pursuit, animation, performance.now())) return;
    if (pursuit.status === "countdown") playSPursuitCountdown(pursuit);
    updateSPursuitStatus();
    syncSPursuitAnimation();
    scheduleSPursuitFrame();
  };
  if (video.paused) video.play().catch(() => {});
}
function releaseSPursuitGrab() {
  if (!resetContactCountdown(state.sPursuit)) return false;
  stopSPursuitCountdown();
  addLog("玩家离开接触点，倒计时已清零；侵入式调用依次播放抓取结束与愤怒后恢复追逐。", "warning");
  syncSPursuitAnimation();
  updateSPursuitStatus();
  scheduleSPursuitFrame();
  return true;
}
function updateSHandVisual(playerPoint) {
  const token = svg?.querySelector('.s-pursuit-layer [data-hunter-unit="primary"]');
  const point = state.sPursuit?.position;
  if (!token || state.activeHunterId !== "s" || !point) return;
  const { x, y } = point;
  token.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
  token.classList.toggle("is-moving", state.sPursuit?.status === "chasing");
  syncSPursuitAnimation();
  updateSPursuitLine(playerPoint);
  updateSPursuitLabel();
}
function updateSPursuitStatus() {
  scheduleSessionSave();
  syncHunterMusic();
  updateSPursuitControls();
  updateSPursuitLabel();
  updateReadout();
  updateTurnIndicator();
}
function scheduleSPursuitFrame() {
  if (fullyManualControl() || state.sPursuitFrame !== null || state.activeHunterId !== "s") return;
  if (state.sPursuit?.status === "chasing" && state.sPursuit.paused) return;
  if (!["chasing", "grabbing", "countdown"].includes(state.sPursuit?.status)) return;
  state.sPursuitFrame = window.requestAnimationFrame(stepSPursuitFrame);
}
function toggleSPursuitPause() {
  if (fullyManualControl() || state.activeHunterId !== "s") return false;
  const pursuit = state.sPursuit;
  if (!pursuit || pursuit.status !== "chasing" && !pursuit.paused) return false;
  pursuit.paused = !pursuit.paused;
  pursuit.lastFrameAt = 0;
  if (state.sPursuitFrame !== null) window.cancelAnimationFrame(state.sPursuitFrame);
  state.sPursuitFrame = null;
  updateSPursuitControls();
  updateReadout();
  if (!pursuit.paused) scheduleSPursuitFrame();
  return true;
}
function startSPursuit() {
  if (state.hunterPreparation || !state.hunterStarted) return;
  if (state.activeHunterId !== "s" || !state.player) return;
  if (!state.sPursuit) {
    const map = currentConstruction();
    const playerPoint = currentSPursuitPlayerFoot(map);
    const automatic = state.hunterMemory.sAutoPlacement || !state.hunterMemory.sPlacementPoint;
    const offscreen = automatic ? sPursuitOffscreenSpawn(playerPoint) : null;
    const spawnPoint = offscreen || state.hunterMemory.sPlacementPoint || playerPoint;
    const initialDirection = movePointToward(spawnPoint, playerPoint, 1);
    const initialDistance = pointDistance(spawnPoint, initialDirection) || 1;
    state.sPursuit = {
      status: "chasing", position: { x: spawnPoint.x, y: spawnPoint.y }, lastFrameAt: 0,
      lastDirection: { x: (initialDirection.x - spawnPoint.x) / initialDistance, y: (initialDirection.y - spawnPoint.y) / initialDistance },
      countdownEndsAt: 0, shownSeconds: 0
    };
    updateSHandVisual();
    updateSPursuitStatus();
  }
  scheduleSPursuitFrame();
}
function beginSPursuitGrab() {
  const pursuit = state.sPursuit;
  if (!pursuit || state.moving
    || pointDistance(pursuit.position, currentSPursuitPlayerFoot()) > S_PURSUIT_CATCH_DISTANCE) return;
  if (!beginContactGrab(pursuit)) return;
  addLog(`抓取开始动画播放结束后，侵入式调用将倒计时 ${S_PURSUIT_COUNTDOWN_MS / 1000} 秒。`, "danger");
  syncSPursuitAnimation();
  updateSPursuitStatus();
}
function catchBySPursuit() {
  const pursuit = state.sPursuit;
  if (!pursuit || pursuit.status !== "countdown") return;
  if (state.moving || pointDistance(pursuit.position, currentSPursuitPlayerFoot()) > S_PURSUIT_CATCH_DISTANCE) { releaseSPursuitGrab(); return; }
  const before = movementSnapshot();
  if (!triggerPursuit("contact-countdown")) { releaseSPursuitGrab(); return; }
  recordUndo(before);
  pursuit.status = "caught";
  stopSPursuitCountdown();
  addLog("倒计时结束：玩家被侵入式调用追猎。", "danger");
  updateSPursuitStatus();
  drawMap();
}
function stepSPursuitFrame(now) {
  state.sPursuitFrame = null;
  const pursuit = state.sPursuit;
  if (fullyManualControl() || state.activeHunterId !== "s" || !pursuit || !["chasing", "grabbing", "countdown"].includes(pursuit.status)) return;
  const map = currentConstruction();
  if (!map || !pursuit.position) return;
  const elapsed = pursuit.lastFrameAt ? Math.min(64, Math.max(0, now - pursuit.lastFrameAt)) : 16;
  pursuit.lastFrameAt = now;
  const target = currentSPursuitPlayerFoot(map);
  if (pursuit.status === "chasing") {
    const distance = pointDistance(pursuit.position, target);
    if (distance <= S_PURSUIT_CATCH_DISTANCE && !state.moving) {
      pursuit.position = { ...target };
      beginSPursuitGrab();
    }
    else {
      const previous = pursuit.position;
      const speed = sPursuitSpeed * (pursuit.slowed ? S_PURSUIT_SLOW_MULTIPLIER : 1);
      const next = movePointToward(previous, target, speed * elapsed / 1000);
      const moved = pointDistance(previous, next);
      if (moved > 0) pursuit.lastDirection = { x: (next.x - previous.x) / moved, y: (next.y - previous.y) / moved };
      pursuit.position = next;
      if (pointDistance(next, target) <= S_PURSUIT_CATCH_DISTANCE && !state.moving) {
        pursuit.position = { ...target };
        beginSPursuitGrab();
      }
    }
  } else if (["grabbing", "countdown"].includes(pursuit.status)) {
    const distance = pointDistance(pursuit.position, target);
    if (state.moving || distance > S_PURSUIT_CATCH_DISTANCE) {
      releaseSPursuitGrab();
    } else if (pursuit.status === "countdown") {
      pursuit.position = { ...target };
      const seconds = countdownSeconds(pursuit.countdownEndsAt, now);
      if (seconds !== pursuit.shownSeconds) {
        pursuit.shownSeconds = seconds;
        updateSPursuitLabel();
        updateReadout();
      }
      if (seconds === 0 && pointDistance(pursuit.position, currentSPursuitPlayerFoot(map)) <= S_PURSUIT_CATCH_DISTANCE) {
        pursuit.position = { ...target };
        catchBySPursuit();
      }
    }
  }
  updateSHandVisual(target);
  scheduleSPursuitFrame();
}
function toggleSPursuitSlow() {
  if (fullyManualControl() || state.activeHunterId !== "s" || state.hunterMemory.pursuitTriggered) return false;
  startSPursuit();
  const pursuit = state.sPursuit;
  if (!pursuit || pursuit.status === "caught") return false;
  pursuit.slowed = !pursuit.slowed;
  updateSPursuitStatus();
  updateSHandVisual();
  return true;
}
function handleSPursuitSpace(event) {
  if (event.code !== "Space" || event.repeat || event.ctrlKey || event.altKey || event.metaKey) return false;
  const target = event.target;
  if (target?.isContentEditable || target?.closest?.("input, textarea, select, [role='menuitem'], #hunterMusicControls button")) return false;
  if (state.activeHunterId !== "s" || document.querySelector("dialog[open]")) return false;
  event.preventDefault();
  event.stopPropagation();
  toggleSPursuitSlow();
  return true;
}
const THREAD_DIRECTION_LABELS = { up: "上", right: "右", down: "下", left: "左" };
function tongueTurnRoute(player, map) {
  const lure = state.countermeasures.instinctTarget?.nodeId;
  if (nodeMap(map).has(lure)) return hunterPathTowardTarget(state.hunter, lure, map);
  return chooseTongueMovePlan({
    nodes: map.nodes,
    edges: map.edges,
    twistedLinks: state.twistedLinks,
    floor: map.floor,
    ap: state.ap,
    apMax: state.apMax || 8,
    memory: state.hunterMemory,
  }, state.hunter, player);
}
function tonguePlayerDirection(player = pursuitPlayer()) {
  if (state.activeHunterId !== "b9" || fullyManualControl() || !state.hunterStarted || state.hunterPreparation
    || state.countermeasures.instinctTarget || hunterCounterStun("primary")) return null;
  const map = hunterTurnMap();
  return requiredThreadDirection(map.nodes, tongueTurnRoute(player, map));
}
function resolveTongueDirection(from, to, direction) {
  if (!direction || from === to || movementHasDirectionComponent(hunterTurnMap().nodes, from, to, direction)) return false;
  if (!triggerPursuit("thread-direction-violation")) return false;
  clearHunterPreview();
  addLog(`玩家位移缺少向${THREAD_DIRECTION_LABELS[direction]}的分量，触发喉舌追猎。`, "danger");
  return true;
}
function threadControlMarkup() {
  return state.activeHunterId === "b9"
    ? '<g class="thread-control-layer" aria-label="喉舌与玩家之间的丝线" display="none"><line class="thread-control-line" x1="0" y1="0" x2="0" y2="0"/></g>'
    : "";
}
function updateThreadControlLine() {
  if (state.activeHunterId !== "b9") return;
  const layer = svg?.querySelector(".thread-control-layer");
  if (!layer) return;
  if (state.activeMapLayer === "treehole" || fullyManualControl() || state.hunterPreparation || !state.hunterStarted || !state.hunter) {
    layer.setAttribute("display", "none"); return;
  }
  // Context hits already sit inside each model. Apply the token's live SVG
  // transform so the endpoints follow motion without extra layout reads/RAF.
  const center = (selector) => {
    const token = svg.querySelector(selector);
    const hit = token?.querySelector(".actor-context-hit");
    if (!hit) return null;
    const x = hit.cx.baseVal.value; const y = hit.cy.baseVal.value;
    const matrix = token.transform?.baseVal?.consolidate()?.matrix;
    return matrix ? { x: matrix.a * x + matrix.c * y + matrix.e, y: matrix.b * x + matrix.d * y + matrix.f } : { x, y };
  };
  const hunter = center('.actor-layer [data-hunter-unit="primary"]');
  const lureId = state.countermeasures.instinctTarget?.nodeId;
  const lureNode = lureId && hunterNode(lureId);
  const target = lureNode ? nodePoint(lureNode)
    : center(state.activeMapLayer === "ember" ? ".side-player-token" : '.actor-layer [data-player-token]');
  if (!hunter || !target) { layer.setAttribute("display", "none"); return; }
  const line = layer.querySelector("line");
  for (const [name, value] of Object.entries({ x1: hunter.x, y1: hunter.y, x2: target.x, y2: target.y })) {
    line.setAttribute(name, value.toFixed(3));
  }
  if (!state.moving && !state.hunterAnimating) {
    const required = tonguePlayerDirection();
    layer.dataset.direction = required || "";
    layer.setAttribute("aria-label", required
      ? `喉舌丝线要求玩家位移包含向${THREAD_DIRECTION_LABELS[required]}的分量`
      : lureNode ? "喉舌正被本能的召唤吸引" : "喉舌与玩家之间的丝线");
  }
  layer.removeAttribute("display");
}
function hunterPreviewMarkup(map = currentConstruction()) {
  if (state.activeHunterId === "corpse") return "";
  if (!state.showHoverHunterPath) return "";
  const nodes = nodeMap(map); const previewUnits = state.hoverPreviewUnits?.length
    ? state.hoverPreviewUnits
    : (state.hoverPreviewNode ? [{ unitId: "primary", nodeId: state.hoverPreviewNode }] : []);
  return previewUnits.map((unit, index) => {
    const previewNode = nodes.get(unit.nodeId) || deathWillVirtualNode(unit.nodeId); if (!previewNode) return "";
    // The marker is a forecast of a destination, not an actor duplicated on
    // its current square. Use that unit's actual idle clip as a light ghost.
    const stationary = unitPosition(unit.unitId) === unit.nodeId;
    if (stationary && !unit.random) return "";
    const point = nodePoint(previewNode, map);
    // A-2's two kings can usually preview different landing nodes. The old
    // shared-unit spacing shifted each marker sideways, so neither marker sat
    // on the node it represented. Keep those forecast centers exact.
    const alignPreviewToNode = ["a2", "death-will", "b9"].includes(state.activeHunterId);
    const offsetX = alignPreviewToNode ? 0 : (index % 3) * 9 - (Math.min(previewUnits.length, 3) - 1) * 4.5;
    // Keep the forecast token on the same baseline and in the same canvas as
    // the real hunter.  Previously the preview used a smaller 96px canvas and
    // an extra vertical lift, which made it look both smaller and misaligned.
    const offsetY = 0;
    const idleAnimation = hunterRestAnimationForUnit(unit.unitId);
    const idleUrl = hunterAnimationUrl(idleAnimation, unit.unitId);
    const facing = hunterFacingForUnit(unit.unitId) < 0 ? " hunter-facing-left" : "";
    const previewDefinition = hunterUnitDefinition(unit.unitId);
    const previewAsset = previewDefinition?.animations?.[idleAnimation];
    const outlined = previewAsset?.outlineProcessed ? " hunter-video-outlined" : "";
    const displayScale = hunterSpriteScale(previewAsset);
    const ground = hunterGroundOffset(previewDefinition, previewAsset, { bottom: 23, displayScale });
    const ghost = idleUrl
      ? `<foreignObject class="hunter-preview-foreign" ${hunterViewport(previewDefinition)} transform="scale(${MAP_HUNTER_SCALE})"><video class="hunter-preview-video${facing}${outlined}" data-animation="${idleAnimation}" data-preview-unit="${unit.unitId}" src="${idleUrl}" style="--hunter-ground-x:${ground.x}px;--hunter-ground-y:${ground.y}px;--hunter-preview-scale:${displayScale}" autoplay muted playsinline loop preload="metadata"></video>${cressonEyeMarkup(previewDefinition)}</foreignObject>`
      : `<text class="hunter-preview-glyph" y="-17">✦</text>`;
    return `<g class="hunter-preview hunter-preview-unit${unit.random ? " hunter-preview-random" : ""}" data-preview-unit="${unit.unitId}" data-preview-node="${unit.nodeId}" data-preview-random="${unit.random ? "true" : "false"}" visibility="${stationary ? "hidden" : "visible"}" transform="translate(${point.x + offsetX} ${point.y + offsetY})">${ghost}</g>`;
  }).join("");
}
// Hover prediction must not reconstruct the SVG: doing so restarts the operator video.
function renderHunterPreviewLayers() {
  const map = currentConstruction();
  const nodes = nodeMap(map);
  const previewLayer = svg.querySelector(".hunter-preview-layer");
  if (previewLayer) {
    const markup = hunterPreviewMarkup(map);
    if (previewLayer.dataset.markup !== markup) {
      const randomUnits = (state.hoverPreviewUnits || []).filter((unit) => unit.random && nodes.has(unit.nodeId));
      const currentRandomMarkers = [...previewLayer.querySelectorAll(".hunter-preview-random")];
      if (randomUnits.length && currentRandomMarkers.length === randomUnits.length
        && randomUnits.every((unit) => currentRandomMarkers.some((marker) => marker.dataset.previewUnit === unit.unitId
          && marker.querySelector("video")?.getAttribute("src") === hunterAnimationUrl(hunterRestAnimationForUnit(unit.unitId), unit.unitId)))) {
        const alignPreviewToNode = state.activeHunterId === "a2" || state.activeHunterId === "b9";
        randomUnits.forEach((unit) => {
          const index = (state.hoverPreviewUnits || []).findIndex((candidate) => candidate.unitId === unit.unitId);
          const offsetX = alignPreviewToNode ? 0 : (index % 3) * 9 - (Math.min(state.hoverPreviewUnits.length, 3) - 1) * 4.5;
          const point = nodePoint(nodes.get(unit.nodeId), map);
          const marker = currentRandomMarkers.find((candidate) => candidate.dataset.previewUnit === unit.unitId);
          marker?.setAttribute("transform", `translate(${point.x + offsetX} ${point.y})`);
          if (marker) {
            marker.dataset.previewNode = unit.nodeId;
            marker.setAttribute("visibility", unitPosition(unit.unitId) === unit.nodeId ? "hidden" : "visible");
            marker.querySelector("video")?.classList.toggle("hunter-facing-left", hunterFacingForUnit(unit.unitId) < 0);
          }
        });
        previewLayer.dataset.markup = markup;
        return;
      }
      previewLayer.querySelectorAll(".hunter-preview-video").forEach((video) => disposeVideoElement(video));
      previewLayer.dataset.markup = markup;
      previewLayer.innerHTML = markup;
      previewLayer.querySelectorAll(".hunter-preview-video").forEach((video) => {
        video.playbackRate = hunterPlaybackRateForUnit(video.dataset.previewUnit || "primary");
        video.play?.().catch(() => {});
      });
    }
  }
}
function mapStaticRenderKey(map) {
  return JSON.stringify({
    summonerMines: state.activeHunterId === "summoner" && summonerMinesVisible ? state.hunterMemory.hiddenMineNodeIds : null,
    constructionId: state.constructionId,
    floor: state.floor,
    activeHunterId: state.activeHunterId,
    hunter: state.hunter,
    hunterPreparation: state.hunterPreparation,
    sPlaced: state.hunterPreparation && Boolean(state.hunterMemory?.sPlacementPoint),
    hunterStarted: state.hunterStarted,
    hunterPlacementMode: state.hunterPlacementMode,
    hunterMoveMode: state.hunterMoveMode,
    playerItemUse: state.playerItemUse,
    mapNodes: map.nodes.map((node) => [node.id, node.type, node.displayName, node.assetKey, node.bossId, node.roi, node.nodeMarker, node.markerId, node.markerStatus]),
    artifactShopNodeIds: state.hunterMemory?.artifactShopNodeIds || [],
    edges: map.edges,
    markers: state.markers.filter((marker) => marker.constructionId === state.constructionId),
    twistedLinks: state.twistedLinks,
    mapEffects: state.mapEffects,
    areaEffect: state.areaEffect,
    hunterUnits: state.hunterUnits.map((unit) => [unit.unitId, unit.hunterId, unit.alive !== false, unit.position || null, Boolean(unit.hidden), Boolean(unit.stationary)]),
    // Keep only memory fields that change actual node markup. Transient A-2
    // animation/range state is updated in place below; including the complete
    // memory object would rebuild foreignObject videos during skill_end.
    hunterMemory: {
      visitedNodes: state.hunterMemory?.visitedNodes || [],
      kingdomNodes: state.hunterMemory?.kingdomNodes || [],
      kingdomCenter: state.hunterMemory?.kingdomCenter || null,
      corpseRevealed: state.hunterMemory?.corpseRevealed === true,
      lorentzLaserActive: state.activeHunterId === "lorentz" && state.hunterMemory.lorentzLaserActive === true,
      lorentzAtStartingPosition: state.hunterMemory.lorentzAtStartingPosition,
      b6State: state.activeHunterId === "b6" ? [state.hunterMemory.enraged, state.hunterMemory.b6TransformPending, state.hunterMemory.summonNode, state.hunterMemory.summonUntil] : null,
      a2RangeVisible: state.hunterMemory?.a2RangeVisible || false,
      a2RangeNodeIds: state.hunterMemory?.a2RangeNodeIds || [],
      a2RangeCenter: state.hunterMemory?.a2RangeCenter || null,
      artifactShopNodeIds: state.hunterMemory?.artifactShopNodeIds || [],
      activeArtifactByUnit: state.hunterMemory?.activeArtifactByUnit || {},
      beastDrawResult: visibleBeastResult(),
      diceRoll: visibleDiceRoll(),
    },
  });
}
const A2_SLAM_LEAD_SECONDS = 8 / 30;
const A2_SLAM_DURATION_MS = 1400;
let a2SlamVisual = null;
function a2WarningMarkup(map) {
  if (state.activeHunterId !== "a2") return "";
  const memory = state.hunterMemory;
  const transient = a2SlamVisual?.token === state.hunterAnimationSequenceToken
    && a2SlamVisual.map === map.id ? a2SlamVisual : null;
  if (!transient && !memory.a2RangeVisible) return "";
  const centerId = transient?.center || memory.a2RangeCenter;
  const unitId = transient?.unitId || memory.a2RangeUnitId || memory.activeUnit;
  const phase = transient?.phase || "idle";
  const pursuitMap = hunterTurnMap(map);
  const displayedMap = state.sideVisible ? pursuitMap : map;
  const target = nodeMap(displayedMap).get(centerId);
  if (!target) return "";
  const layout = sharedBackgroundLayout(map) || mapGridLayout(map);
  const point = nodePoint(target, displayedMap);
  const width = 7.1 * (layout.columnStep || layout.rowStep || 72);
  const height = 7.1 * (layout.rowStep || layout.columnStep || 72);
  const color = unitId === "a2-second" ? "yellow" : "red";
  const source = assetUrl("effects", `twinKingSlam.${color}.${phase}`);
  const x = point.x - width / 2;
  // The export is 7.1 cells tall with the target 4.27 cells below its top.
  const y = point.y - height * 4.27 / 7.1;
  const key = `${centerId}:${color}:${phase}:${transient?.startedAt || 0}`;
  if (!source) return "";
  return `<svg width="${MAP_VIEWBOX_WIDTH}" height="${MAP_VIEWBOX_HEIGHT}" overflow="hidden"><foreignObject data-a2-slam="${escapeHtml(key)}" data-phase="${phase}" data-color="${color}" x="${x}" y="${y}" width="${width}" height="${height}"><video xmlns="http://www.w3.org/1999/xhtml" class="a2-slam-video" src="${escapeHtml(source)}" muted playsinline autoplay${phase === "idle" ? " loop" : ""} aria-hidden="true"></video></foreignObject></svg>`;
}
function updateA2RangeLayer(map = currentConstruction(), previousLayer = null) {
  syncMapVideoLayer(".a2-range-layer", a2WarningMarkup(map), previousLayer);
}
function a3ArtilleryCenterMarkup(map) {
  if (state.activeHunterId !== "a3") return "";
  const impact = state.mapEffects.find((effect) => effect.effect === "artillery-impact");
  const effect = impact || state.mapEffects.find((effect) => effect.effect === "artillery-lock");
  if (!effect?.nodeId) return "";
  const phase = impact ? "impact" : "idle";
  const source = assetUrl("effects", `suiArtillery.${phase}`);
  const inTreehole = state.activeMapLayer === "treehole";
  const displayedMap = inTreehole ? currentTreeholeConstruction() : state.sideVisible ? hunterTurnMap(map) : map;
  const target = nodeMap(displayedMap).get(effect.nodeId);
  if (!source || !target) return "";
  const layout = sharedBackgroundLayout(map) || mapGridLayout(displayedMap);
  const point = inTreehole ? treeholeNodePoint(target, displayedMap) : nodePoint(target, displayedMap);
  const columnStep = layout.columnStep || layout.rowStep || 72;
  const rowStep = layout.rowStep || columnStep;
  const size = Math.min(columnStep, rowStep) * .8;
  const x = point.x - size / 2;
  const y = point.y - size / 2;
  return `<image data-a3-artillery="${phase}" data-target-node="${escapeHtml(target.id)}" href="${escapeHtml(source)}" x="${x}" y="${y}" width="${size}" height="${size}" />`;
}
function syncMapVideoLayer(selector, markup, previousLayer = null) {
  const layer = svg.querySelector(selector);
  if (!layer) return;
  const previous = previousLayer || layer;
  if (previous.dataset.markup === markup) {
    if (previous !== layer) layer.replaceWith(previous);
    return;
  }
  const video = previous.querySelector("video");
  if (video) disposeVideoElement(video);
  layer.dataset.markup = markup;
  layer.innerHTML = markup;
  const next = layer.querySelector("video");
  if (next) {
    next.muted = true;
    next.play().catch(() => {});
  }
}
function playA2Impact(visual) {
  if (!visual || a2SlamVisual !== visual || visual.phase === "impact") return;
  visual.phase = "impact";
  visual.startedAt = performance.now();
  updateA2RangeLayer();
  window.setTimeout(() => {
    if (a2SlamVisual !== visual) return;
    a2SlamVisual = null;
    updateA2RangeLayer();
  }, A2_SLAM_DURATION_MS);
}
function updateNodeVisuals(map, path) {
  const nodesById = nodeMap(map);
  const hunterPositions = new Set([state.hunter, ...state.hunterUnits
    .filter((unit) => unit.alive !== false && unit.hunterId !== "a4-pawn")
    .map((unit) => unit.position)].filter(Boolean));
  svg.querySelectorAll("[data-node]").forEach((element) => {
    const node = nodesById.get(element.dataset.node); if (!node) return;
    const isPlayer = state.player === node.id;
    const isHunter = hunterPositions.has(node.id) && (state.activeHunterId !== "corpse" || state.hunterPreparation || corpseHuntersRevealed());
    const isRoute = path.includes(node.id);
    element.classList.toggle("on-route", isRoute);
    element.classList.toggle("is-player", isPlayer);
    element.classList.toggle("is-hunter", isHunter);
    const ring = element.querySelector(".route-ring");
    if (isRoute && !isPlayer && !isHunter && node.type !== "empty") {
      if (!ring) {
        const point = nodePoint(node, map); const iconSize = node.type === "final" ? FINAL_ICON_SIZE : NODE_ICON_SIZE;
        const next = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        next.setAttribute("class", "route-ring"); next.setAttribute("cx", point.x); next.setAttribute("cy", point.y); next.setAttribute("r", iconSize / 2 + 5); element.appendChild(next);
      }
    } else ring?.remove();
  });
}
function updateRouteLayer(map, path) {
  const layer = svg.querySelector(".hunter-route-layer"); if (!layer) return;
  const key = path.join(","); if (layer.dataset.path === key) return;
  layer.dataset.path = key;
  const pursuitMap = hunterTurnMap(map);
  const nodes = nodeMap(pursuitMap);
  layer.innerHTML = path.length > 1
    ? `<polyline class="route-line" points="${path.map((id) => { const p = nodePoint(nodes.get(id), pursuitMap); return `${p.x},${p.y}`; }).join(" ")}"/>`
    : "";
}
function updateActorLayerLightweight(map) {
  const nodesById = nodeMap(map);
  const playerToken = svg.querySelector("[data-player-token]");
  const playerPoint = nodePoint(nodesById.get(state.player), map);
  // Player movement temporarily translates the outer token during the
  // animation. Lightweight redraws keep that same DOM node, so clear the
  // transient offset once the logical move has completed; otherwise the next
  // node's coordinates are combined with the previous dx/dy and the operator
  // appears displaced from the clicked node.
  if (playerToken && !state.moving) playerToken.setAttribute("transform", "translate(0 0)");
  if (playerToken) {
    playerToken.dataset.playerNode = state.player || "";
    playerToken.dataset.playerMapKey = `${state.floor}:${state.constructionId}`;
  }
  const operatorForeign = playerToken?.querySelector(".operator-foreign");
  const actorHit = playerToken?.querySelector("[data-actor-context='player']");
  if (operatorForeign) {
    operatorForeign.setAttribute("x", playerPoint.x - OPERATOR_SIZE / 2);
    operatorForeign.setAttribute("y", playerPoint.y + 12 - OPERATOR_SIZE);
  }
  if (actorHit) {
    actorHit.setAttribute("cx", playerPoint.x);
    actorHit.setAttribute("cy", operatorForeign ? playerPoint.y - OPERATOR_HIT_Y : playerPoint.y);
    actorHit.dataset.operatorGroundY = playerPoint.y;
    actorHit.dataset.prepPlayer = state.hunterPreparation;
  }
  const footHit = playerToken?.querySelector("[data-player-skip]");
  footHit?.setAttribute("cx", playerPoint.x);
  footHit?.setAttribute("cy", playerPoint.y);
  const playerGlyph = playerToken?.querySelector(".player-glyph");
  if (playerGlyph) {
    playerGlyph.setAttribute("x", playerPoint.x);
    playerGlyph.setAttribute("y", playerPoint.y);
  }
  const isSPursuit = state.activeHunterId === "s";
  const primary = isSPursuit && !state.hunterPreparation
    ? svg.querySelector('.s-pursuit-layer [data-hunter-unit="primary"]')
    : svg.querySelector('.actor-layer [data-hunter-unit="primary"]');
  if (primary && isSPursuit && state.hunterPreparation && state.hunterMemory.sPlacementPoint) {
    const { x, y } = state.hunterMemory.sPlacementPoint;
    primary.setAttribute("transform", `translate(${x} ${y})`);
  } else if (primary && isSPursuit && state.sPursuit?.position) {
    const { x, y } = state.sPursuit.position;
    primary.setAttribute("transform", `translate(${x} ${y})`);
    primary.classList.toggle("is-moving", state.sPursuit.status === "chasing");
  } else if (primary && (state.hunter || (state.hunterPreparation && state.activeHunterId === "death-will"))) {
    const position = state.hunter || hunterSpawnPosition("death-will", map);
    const pursuitMap = hunterTurnMap(map);
    const point = state.hunterRenderPoint || (state.activeHunterId === "lorentz" && lorentzLaserCenter(pursuitMap, position))
      || hunterPointAt(position, pursuitMap);
    primary.setAttribute("transform", `translate(${point.x} ${point.y})`);
    if (state.activeHunterId === "lorentz") updateLorentzLaserPosition(point);
    primary.classList.toggle("is-moving", movingHunterUnits.has("primary"));
  }
  state.hunterUnits.filter((unit) => unit.alive !== false && unit.position).forEach((unit) => {
    const token = svg.querySelector(`[data-hunter-unit="${CSS.escape(unit.unitId)}"]`); if (!token) return;
    const point = state.hunterUnitRenderPoints[unit.unitId] || hunterPointAt(unit.position, hunterTurnMap(map));
    token.setAttribute("transform", `translate(${point.x} ${point.y})`);
    token.classList.toggle("is-moving", movingHunterUnits.has(unit.unitId));
  });
}
function woodsplitAfterimageMapKey() {
  return `${state.floor}:${state.constructionId}:${state.activeMapLayer}:${state.sideVisible ? currentSideConstruction()?.id : ""}:${state.activeMapLayer === "treehole" ? currentTreeholeConstruction()?.id : ""}`;
}

function updateLightweightMap(map, hunterRoute, path) {
  frozenNodePlayer?.sync();
  updateRouteLayer(map, path);
  updateNodeVisuals(map, path);
  renderHunterPreviewLayers();
  updateActorLayerLightweight(map);
  updateA2RangeLayer(map);
  syncMapVideoLayer(".a3-artillery-center-layer", a3ArtilleryCenterMarkup(map));
  syncOperatorVideo();
  setHunterAnimation(state.hunterAnimation);
  updateThreadControlLine(); updateSPursuitLine(); updateReadout();
  updateUndoControl();
  updateC4ItemDemandControls();
  updateFangItemDemandControls();
  updateSPursuitControls();
  updateSPursuitLabel();
  startSPursuit();
  syncSPursuitAnimation();
}
let lastPursuitAlertActive = false;
let pursuitBannerDismissed = false;

function isPursuitActive() {
  if (state.floor === 1) return false;
  if (state.hunterMemory?.pursuitTriggered) return true;
  return state.activeMapLayer === "ember" && Boolean(sideRuntime()?.pursuitTriggered);
}
function pursuitAlertProfile() {
  if (state.activeMapLayer === "ember" && sideRuntime()?.pursuitTriggered) return hunterDefinition("proto");
  return activeHunter();
}
function pursuitAlertSource() {
  if (!isPursuitActive()) return "";
  if (state.activeMapLayer === "ember" && sideRuntime()?.pursuitTriggered) return "余径猎犬";
  return hunterDisplayName();
}
function pursuitTriggerReasonLabel(reason) {
  if (state.activeMapLayer === "ember" && sideRuntime()?.pursuitTriggered) return "余径猎犬追及";
  const labels = {
    "firewall-crossing": "穿过熔戈者火墙",
    "manual-contact": "接触追猎者",
    "same-node": "与追猎者处于同一节点",
    "ama10-out-of-range": "连续 2 回合脱离城防炮范围",
    "floor-lock": "所在节点被封印",
    seal: "进入已封印节点",
    "sealed-node": "进入已封印节点",
    "b4-challenge-failed": "16-12 挑战失败",
    "fang-item-refused": "拒绝交付加工品",
    "c4-item-refused": "拒绝交付加工品",
    "contact-countdown": "侵入式调用倒计时结束",
    "thread-direction-violation": "未满足喉舌丝线方向",
    "treehole-exit": "离开树洞落入追猎格",
  };
  return labels[reason] || "追猎者发起攻击";
}
function clearPursuitShockwaves() {
  svg?.querySelectorAll(".pursuit-shockwave-ring").forEach((ring) => ring.remove());
}
function spawnPursuitShockwave() {
  if (!svg) return;
  clearPursuitShockwaves();
  let point = null;
  if (state.activeMapLayer === "ember") {
    const side = currentSideConstruction();
    const runtime = sideRuntime(side);
    const node = nodeMap(side).get(runtime?.player);
    if (node) point = sideNodePoint(node, side);
  } else {
    const map = currentConstruction();
    const node = nodeMap(map).get(state.player);
    if (node) point = nodePoint(node, map);
  }
  if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) return;
  const ns = "http://www.w3.org/2000/svg";
  const group = document.createElementNS(ns, "g");
  group.setAttribute("class", "pursuit-shockwave-ring");
  group.setAttribute("aria-hidden", "true");
  group.setAttribute("transform", `translate(${point.x.toFixed(2)} ${point.y.toFixed(2)})`);
  const inner = document.createElementNS(ns, "circle");
  inner.setAttribute("class", "pursuit-shockwave-circle");
  inner.setAttribute("r", "74");
  const outer = document.createElementNS(ns, "circle");
  outer.setAttribute("class", "pursuit-shockwave-circle pursuit-shockwave-circle-outer");
  outer.setAttribute("r", "98");
  const third = document.createElementNS(ns, "circle");
  third.setAttribute("class", "pursuit-shockwave-circle pursuit-shockwave-circle-third");
  third.setAttribute("r", "124");
  const reticle = document.createElementNS(ns, "g");
  reticle.setAttribute("class", "pursuit-lock-reticle");
  const reticlePath = document.createElementNS(ns, "path");
  reticlePath.setAttribute(
    "d",
    "M-28 -14 V-28 H-14 M14 -28 H28 V-14 M28 14 V28 H14 M-14 28 H-28 V14 M-36 0 H-24 M24 0 H36 M0 -36 V-24 M0 24 V36",
  );
  reticle.appendChild(reticlePath);
  group.append(inner, outer, third, reticle);
  svg.appendChild(group);
}
function dismissPursuitAlertEffects() {
  pursuitBannerDismissed = true;
  const mapStage = $("#mapStage");
  const banner = $("#pursuitAlertBanner");
  const impactOverlay = $("#pursuitImpactOverlay");
  if (mapStage) delete mapStage.dataset.pursuitFlash;
  if (banner) banner.hidden = true;
  if (impactOverlay) impactOverlay.hidden = true;
  clearPursuitShockwaves();
}
function syncPursuitAlertUi({ allowFlash = true } = {}) {
  const mapStage = $("#mapStage");
  const vignette = $("#pursuitVignette");
  const banner = $("#pursuitAlertBanner");
  const titleEl = $("#pursuitAlertTitle");
  const detailEl = $("#pursuitAlertDetail");
  const alertAvatars = $("#pursuitAlertAvatars");
  const impactOverlay = $("#pursuitImpactOverlay");
  const impactMeta = $("#pursuitImpactMeta");
  const impactAvatars = $("#pursuitImpactAvatars");
  const active = isPursuitActive();

  if (!active) {
    lastPursuitAlertActive = false;
    pursuitBannerDismissed = false;
    delete document.body.dataset.pursuitAlert;
    if (mapStage) {
      delete mapStage.dataset.pursuitAlert;
      delete mapStage.dataset.pursuitFlash;
    }
    if (vignette) vignette.hidden = true;
    if (banner) banner.hidden = true;
    if (impactOverlay) impactOverlay.hidden = true;
    clearPursuitShockwaves();
    return;
  }

  document.body.dataset.pursuitAlert = "true";
  if (mapStage) mapStage.dataset.pursuitAlert = "true";
  if (vignette) vignette.hidden = false;
  if (banner) banner.hidden = true;

  const source = pursuitAlertSource();
  const reasonLabel = pursuitTriggerReasonLabel(state.hunterMemory?.pursuitTrigger);
  const avatarMarkup = hunterAvatarMarkup(pursuitAlertProfile());
  if (alertAvatars && alertAvatars.innerHTML !== avatarMarkup) alertAvatars.innerHTML = avatarMarkup;
  if (impactAvatars && impactAvatars.innerHTML !== avatarMarkup) impactAvatars.innerHTML = avatarMarkup;
  if (titleEl) titleEl.textContent = `追猎触发 · ${source}`;
  if (detailEl) detailEl.textContent = `${reasonLabel} · 本层结束`;
  if (impactMeta) impactMeta.textContent = `${source} · ${reasonLabel} · 本层结束`;

  const risingEdge = !lastPursuitAlertActive && allowFlash;
  if (risingEdge) {
    pursuitBannerDismissed = false;
    if (mapStage) delete mapStage.dataset.pursuitFlash;
    if (impactOverlay) {
      impactOverlay.hidden = true;
      void impactOverlay.offsetWidth;
      impactOverlay.hidden = false;
    }
    if (mapStage) void mapStage.offsetWidth;
    if (mapStage) mapStage.dataset.pursuitFlash = "true";
    spawnPursuitShockwave();
  } else if (pursuitBannerDismissed) {
    if (mapStage) delete mapStage.dataset.pursuitFlash;
    if (impactOverlay) impactOverlay.hidden = true;
    clearPursuitShockwaves();
  } else {
    if (mapStage?.dataset.pursuitFlash === "true" && !svg?.querySelector(".pursuit-shockwave-ring")) {
      spawnPursuitShockwave();
    }
    if (impactOverlay) impactOverlay.hidden = false;
  }
  lastPursuitAlertActive = true;
}
function updateTerminalStatusPill() {
  const pill = $("#rlSystemStatus");
  const label = $("#rlSystemStatusText");
  if (!pill || !label) return;
  let stateCode = "nominal";
  let text = "SYS: NOMINAL";
  if (isPursuitActive()) {
    stateCode = "fault";
    text = "SYS: FAULT · PURSUIT";
  } else if (state.recognition?.busy || state.recognition?.monitorConnecting) {
    stateCode = "caution";
    text = "SYS: CAUTION";
  } else if (state.hunterPreparation) {
    stateCode = "standby";
    text = "SYS: STANDBY";
  }
  if (pill.dataset.state !== stateCode) pill.dataset.state = stateCode;
  if (label.textContent !== text) label.textContent = text;
}
function isRhineUiStyle(style) {
  return style === "rhine" || style === "rhine-archival";
}
function triggerHunterRedactionReveal() {
  const targets = [$("#mapHunterName"), $("#mapHunterDescription")].filter(Boolean);
  if (!targets.length) return;
  if (hunterRevealTimer) {
    clearTimeout(hunterRevealTimer);
    hunterRevealTimer = null;
  }
  for (const el of targets) {
    el.classList.remove("is-revealing");
    void el.offsetWidth;
    el.classList.add("is-revealing");
  }
  hunterRevealTimer = setTimeout(() => {
    hunterRevealTimer = null;
    for (const el of targets) el.classList.remove("is-revealing");
  }, 320);
}
function applyUiStyle() {
  const intrusion = intrusiveCallRevealed();
  const style = intrusion ? "light" : uiStylePreference;
  const root = document.documentElement;
  if (style === "original") delete root.dataset.uiStyle;
  else if (root.dataset.uiStyle !== style) root.dataset.uiStyle = style;
  const select = $("#uiStyle");
  select.disabled = intrusion;
  $("#intrusiveUiStyle").hidden = !intrusion;
  if (select.value !== style) select.value = style;
  const modeSwitch = $("#rlThemeModeSwitch");
  const modeLabel = $("#rlThemeModeLabel");
  if (modeSwitch) {
    const archival = style === "rhine-archival";
    modeSwitch.disabled = intrusion;
    modeSwitch.setAttribute("aria-pressed", String(archival));
    if (modeLabel) modeLabel.textContent = archival ? "DAY // 亮色" : "DARK // 暗色";
  }
  updateTerminalStatusPill();
}
function drawMap() {
  // Focus/visibility callbacks can run while the asynchronous boot fetch is
  // still resolving.  Never let that transient state replace the SVG with an
  // empty map or throw before the catalog/current construction exist.
  if (!svg || !state.catalog?.constructions?.length || !state.constructionId || $("#saveMenu").open) return;
  scheduleSessionSave();
  syncHunterMusic();
  applyUiStyle();
  svg.classList.toggle("is-full-manual", fullyManualControl() && !state.hunterPreparation);
  syncMapBackground();
  updateHunterPathMenuLabels();
  const map = currentConstruction();
  if (!map?.nodes?.length) return;
  prepareBeastDraw();
  initializeB6Encounter(state.activeHunterId === "b6" ? hunterTurnMap(map) : map);
  let diceRollStarted = false;
  if (state.activeHunterId === "dice" && state.hunterStarted && state.hunter && !fullyManualControl()
    && !state.hunterPreparation && !state.hunterAnimating && !state.moving && !state.hunterMemory.pursuitTriggered) {
    if (state.hunterMemory.diceNextSteps == null) {
      state.hunterMemory.diceNextSteps = rollDiceMoveDistance();
      diceRollStarted = true;
    }
  }
  if (intrusiveCallRevealed() || playerKingdomMovement(map).artifactsBlocked) state.playerItemUse = null;
  updateSummonerMineControls();
  if (!fullyManualControl() && mimicArtifactReportPending()) requestHunterArtifactForAction();
  if (state.activeMapLayer === "treehole") { updateSPursuitLabel(); updateZubaControls(); drawTreeholeScene(); return; }
  syncOffBoardHunterDisplay();
  if (state.activeHunterId === "s" && !state.hunterPreparation && state.hunterStarted) startSPursuit();
  const sideMap = currentSideConstruction();
  updateTurnIndicator();
  const pursuitMap = hunterTurnMap(map);
  initializeLorentzStartingLaser(pursuitMap);
  const pursuitNodesById = nodeMap(pursuitMap);
  const nodesById = nodeMap(map);
  const hunterRoute = ["s", "corpse"].includes(state.activeHunterId) ? []
    : state.activeHunterId === "b9" ? tongueTurnRoute(pursuitPlayer(), pursuitMap)
      : hunterPathTowardTarget(state.hunter, b6LureTarget(pursuitMap) || pursuitPlayer(), pursuitMap);
  const routeForRender = fullyManualControl() ? [] : hunterRoute; const path = state.showHunterPath ? routeForRender : [];
  const sideRuntimeState = sideRuntime();
  const intrusivePortrait = intrusivePortraitUrl();
  const renderKey = `${mapStaticRenderKey(map)}|active:${state.activeMapLayer}|hunter:${state.activeHunterId}|portrait:${intrusivePortrait}|side:${sideMap?.id || "none"}|sidePlayer:${sideRuntimeState?.player || "none"}|sideHunter:${sideRuntimeState?.hunter || "none"}|sideAnim:${sideRuntimeState?.animation || "idle"}|sideVisible:${state.sideVisible}|sideOffset:${sideRuntimeState?.verticalOffset ?? 0}`;
  updateCorpseRevealControls();
  updateZubaControls();
  updateB4ChallengeControls();
  if (svg.dataset.lcbStaticRenderKey === renderKey) {
    updateLightweightMap(map, hunterRoute, path);
    startZubaSkill();
    return;
  }
  const oldOperatorLayer = svg.querySelector(".operator-foreign");
  const oldSPursuitVideo = svg.querySelector(".s-pursuit-video");
  const oldA2RangeLayer = svg.querySelector(".a2-range-layer");
  const oldA3CenterLayer = svg.querySelector(".a3-artillery-center-layer");
  const oldKingdomLayer = svg.querySelector(".kingdom-layer");
  const oldHunterVideos = [...svg.querySelectorAll(".hunter-video")]
    .filter((video) => !video.classList.contains("hunter-video-next"));
  // Release hunter decoders that won't be reused across the SVG rebuild.
  [...svg.querySelectorAll("video")].filter((video) =>
    !oldOperatorLayer?.contains(video) && video !== oldSPursuitVideo
    && !oldA2RangeLayer?.contains(video) && !oldA3CenterLayer?.contains(video) && !oldHunterVideos.includes(video)).forEach(disposeVideoElement);
  const edges = map.edges.map(([a, b]) => {
    const from = nodesById.get(a); const to = nodesById.get(b);
    if (!from || !to) return "";
    const pa = nodePoint(from, map); const pb = nodePoint(to, map);
    return `<line class="map-edge" x1="${pa.x}" y1="${pa.y}" x2="${pb.x}" y2="${pb.y}"/>`;
  }).join("");
  const route = path.length > 1 ? `<polyline class="route-line" points="${path.map((id) => { const p = nodePoint(pursuitNodesById.get(id), pursuitMap); return `${p.x},${p.y}`; }).join(" ")}"/>` : "";
  const twistedMarkup = state.twistedLinks.map(([a, b]) => {
    const pa = nodePoint(nodesById.get(a), map); const pb = nodePoint(nodesById.get(b), map);
    return `<line class="twisted-edge" x1="${pa.x}" y1="${pa.y}" x2="${pb.x}" y2="${pb.y}"/><text class="twisted-label" x="${(pa.x + pb.x) / 2}" y="${(pa.y + pb.y) / 2 - 8}">曲折密道</text>`;
  }).join("");
  const artifactTargets = playerArtifactTargetIds(map, pursuitPlayer());
  const kingdomNodes = new Set(state.hunterStarted && !state.hunterPreparation ? kingdomNodeIds(map) : []);
  const nodeMarkup = map.nodes.map((node) => {
    const iconSize = node.type === "final" ? FINAL_ICON_SIZE : NODE_ICON_SIZE;
    const point = nodePoint(node, map); const isPlayer = state.activeMapLayer === "main" && state.player === node.id; const isHunter = state.activeHunterId !== "s" && (state.activeHunterId !== "corpse" || state.hunterPreparation || corpseHuntersRevealed()) && (state.hunter === node.id || state.hunterUnits.some((unit) => unit.alive !== false && unit.hunterId !== "a4-pawn" && unit.position === node.id)); const isStart = map.start === node.id; const isRoute = path.includes(node.id); const effectsAtNode = state.mapEffects.filter((effect) => effect.nodeId === node.id || effect.nodeIds?.includes(node.id) || (effect.effect === "floor-lock" && effect.columns?.includes(Number(node.column)))); const isSealed = effectsAtNode.some((effect) => ["seal", "floor-lock", "flame-mark", "bolivar-lock", "bolivar-seal"].includes(effect.effect));
    const isC2Frozen = state.activeHunterId === "c2" && state.hunterMemory?.visitedNodes?.includes(node.id);
    const isB6WideRange = state.activeHunterId === "b6" && state.hunterMemory?.enraged && !state.hunterMemory?.b6TransformPending
      && Number(state.hunterMemory?.peaceUntil || 0) < Number(state.hunterSteps || 0)
      && gridRangeNodes(map.nodes, state.hunter, 20).some((rangeNode) => rangeNode.id === node.id);
    const isManualHunterTarget = state.hunterMoveMode && node.id !== unitPosition(state.hunterMoveUnitId);
    const isPlayerArtifactTarget = artifactTargets.has(node.id);
    const isHunterReachable = isManualHunterTarget && state.hunterMoveReachable.includes(node.id);
    const inKingdom = kingdomNodes.has(node.id);
    const classes = `map-node ${node.type} ${isRoute ? "on-route" : ""} ${isPlayer ? "is-player" : ""} ${isHunter ? "is-hunter" : ""} ${isSealed ? "is-sealed" : ""} ${isC2Frozen ? "c2-frozen" : ""} ${isB6WideRange ? "b6-wide-range" : ""} ${isPlayerArtifactTarget ? "player-artifact-reachable" : ""} ${state.hunterPlacementMode && !isPlayer ? "hunter-spawn-candidate" : ""} ${isManualHunterTarget ? "hunter-move-candidate" : ""} ${isHunterReachable ? "hunter-move-reachable" : ""}`;
    const convertedToShop = (state.hunterMemory?.artifactShopNodeIds || []).includes(node.id);
    const inner = mapNodeSymbol(node, point, iconSize, convertedToShop ? resolveNodeAssetKey({ type: "shop" }, state.floor) : nodeAssetKey(node));
    const displayName = convertedToShop ? "诡意行商" : (node.displayName || (Number(node.typeCode) === 3 ? "险路恶敌" : typeLabel(node.type)));
    // Recognition markers live in a separate upper-right layer so they never
    // compete with the node semantic icon.  An ambiguous result is rendered
    // as a visible question mark instead of being silently promoted to a
    // possibly wrong marker identity.
    const markerMarkup = nodeRecognitionMarkerMarkup(node, point, iconSize);
    const hasShardSeal = effectsAtNode.some((effect) =>
      (effect.effect === "floor-lock" && assetUrl("effects", "amiyaSeal.idle"))
      || (effect.effect === "bolivar-seal" && assetUrl("effects", "bolivarSeal.idle")));
    const sealedMarkup = isSealed && !hasShardSeal ? `<text class="sealed-node-label" x="${point.x}" y="${point.y}" dominant-baseline="middle">封印</text>` : "";
    return `<g class="${classes}" data-node="${node.id}" tabindex="0" role="button" aria-label="${nodeLabel(node)} ${displayName}${isSealed ? " 已封印" : ""}${isC2Frozen ? " C-2 已冻结" : ""}${inKingdom ? " 国度内禁止使用加工品" : ""}${state.hunterPlacementMode && !isPlayer ? " 点击设置追猎者落点" : ""}${state.hunterMoveMode && node.id !== unitPosition(state.hunterMoveUnitId) ? " 点击移动追猎者至此处" : ""}"><circle class="node-hit" cx="${point.x}" cy="${point.y}" r="${iconSize / 2}"/>${isRoute && !isPlayer && !isHunter && node.type !== "empty" ? `<circle class="route-ring" cx="${point.x}" cy="${point.y}" r="${iconSize / 2 + 5}"/>` : ""}${inner}${counterPlacementRingMarkup(node, point)}${sealedMarkup}${markerMarkup}</g>`;
  }).join("");
  // Keep frozen art in a dedicated layer after all node graphics. This makes
  // it reliably topmost after drag/drop and full map rebuilds, while labels
  // remain readable in their own final layer.
  const frozenOverlayMarkup = map.nodes.filter((node) => state.activeHunterId === "c2" && state.hunterMemory?.visitedNodes?.includes(node.id)).map((node) => {
    const iconSize = node.type === "final" ? FINAL_ICON_SIZE : NODE_ICON_SIZE;
    const point = nodePoint(node, map);
    return frozenNodeMarkup({ point, iconSize: node.type === "empty" ? 48 : iconSize, nodeId: node.id, stillUrl: assetUrl("effects", "enemyC2.nodeFreeze.still") });
  }).join("");
  const nodeLabelMarkup = map.nodes.filter((node) => node.type !== "empty").map((node) => {
    const iconSize = node.type === "final" ? FINAL_ICON_SIZE : NODE_ICON_SIZE;
    const point = nodePoint(node, map);
    const displayName = (state.hunterMemory?.artifactShopNodeIds || []).includes(node.id)
      ? "诡意行商"
      : (node.displayName || (Number(node.typeCode) === 3 ? "险路恶敌" : typeLabel(node.type)));
    return mapNodeCaptionMarkup(node.id, displayName, point, iconSize);
  }).join("");
  const markerMarkup = state.markers.filter((marker) => marker.constructionId === state.constructionId
    && !marker.previous).map((marker) => {
    const point = nodePoint(nodesById.get(marker.nodeId), map); const markerOffset = MARKER_ICON_SIZE / 2; const markerAsset = svgAsset("markers", marker.type, -markerOffset, -markerOffset, MARKER_ICON_SIZE, MARKER_ICON_SIZE, "marker-asset"); return `<g class="debug-marker marker-${marker.type}" data-marker="${marker.id}" transform="translate(${point.x} ${point.y})">${markerAsset || `<text class="marker-icon" y="5">${markerIcon(marker.type)}</text>`}<text class="marker-label" y="${markerOffset + 17}">${markerLabel(marker.type)}</text></g>`;
  }).join("");
  const playerPoint = nodePoint(nodesById.get(state.player), map); const playerMarkup = state.activeMapLayer === "main" ? `<g class="player-token" data-player-token="true" data-player-node="${state.player || ""}" data-player-map-key="${state.floor}:${state.constructionId}" transform="translate(0 0)">${operatorAnimationMarkup(playerPoint)}</g>` : "";
  const lorentzCenterId = state.hunter || lorentzNodeIdForMap(pursuitMap);
  const lorentzCenter = state.activeHunterId === "lorentz" && lorentzCenterId
    ? state.hunterRenderPoint || lorentzLaserCenter(pursuitMap, lorentzCenterId, state.hunterPreparation ? { lorentzAtStartingPosition: true } : state.hunterMemory) : null;
  const preparationOrigin = state.hunterPreparation && !state.hunter && !["lorentz", "b6", "death-will"].includes(state.activeHunterId) && state.activeMapLayer === "main"
    ? hunterPreparationOriginPoint()
    : null;
  const preparationMirror = state.hunterPreparation && state.activeHunterId === "death-will"
    ? hunterSpawnPosition("death-will", map)
    : null;
  const hunter = activeHunter(); const isSPursuit = state.activeHunterId === "s"; const hunterPoint = lorentzCenter
    || (preparationMirror ? hunterPointAt(preparationMirror, map) : null)
    || (isSPursuit && !state.hunterPreparation
    ? (state.sPursuit?.position || currentSPursuitPlayerFoot(map))
    : (state.hunterPreparation && !state.hunter ? (state.hunterMemory.sPlacementPoint || preparationOrigin || { x: 0, y: 0 }) : (state.hunterRenderPoint || (state.hunter ? hunterPointAt(state.hunter, pursuitMap) : preparationOrigin || { x: 0, y: 0 })))); const hunterAsset = svgAsset("actors", `hunter.${hunter.id}`, -14, -14, 28, 28, "hunter-asset") || svgAsset("actors", "hunter.default", -14, -14, 28, 28, "hunter-asset"); const a3Visible = state.activeHunterId !== "a3" || state.hunterPreparation || Boolean(preparationOrigin || state.hunterMemory?.artilleryEnding || (state.hunterMemory?.artilleryFired && Number(state.hunterMemory?.artilleryFiredTurn) === Number(state.hunterSteps))); const animatedHunter = (isSPursuit && !state.hunterPreparation && !preparationOrigin) || !a3Visible ? "" : hunterAnimationMarkup(hunterPoint, "primary"); const hunterHitY = animatedHunter ? MAP_HUNTER_HIT_Y : -17; const isPrimaryPrep = Boolean(state.hunterPreparation && preparationOrigin); const handMarkup = sPursuitAnimationMarkup(); const hunterVisualMarkup = (isPrimaryPrep || state.hunterPreparation) ? (animatedHunter || `<text class="hunter-prep-glyph" y="-12">✦</text>`) : isSPursuit ? handMarkup : (animatedHunter || `<text class="hunter-prep-glyph" y="-12">✦</text>`); const hunterMarkup = `<g class="hunter-token hunter-${hunter.color}${isSPursuit ? " hunter-s-pursuit" : ""}${movingHunterUnits.has("primary") || (isSPursuit && ["chasing", "retreating"].includes(state.sPursuit?.status)) ? " is-moving" : ""}" data-hunter-unit="primary" transform="translate(${hunterPoint.x} ${hunterPoint.y})"${a3Visible ? "" : " display=\"none\""}>${hunterVisualMarkup}${hunterTurnBadgeMarkup("primary")}<circle class="actor-context-hit hunter-context-hit" data-actor-context="hunter" cy="${isPrimaryPrep ? 0 : (isSPursuit && !preparationOrigin ? 0 : hunterHitY)}" r="${isPrimaryPrep ? 60 : 16}" tabindex="0" role="button" aria-label="追猎者操作菜单"/></g>`;
  const extraHunterMarkup = state.hunterUnits.filter((unit) => unit?.alive !== false && (!unit.hidden || state.hunterPreparation || corpseHuntersRevealed()) && ((state.hunterPreparation && !unit.position) || (unit.position && pursuitNodesById.has(unit.position))) && unit.hunterId !== "a4-pawn").map((unit, index) => {
    const point = state.hunterPreparation && !unit.position && state.activeMapLayer === "main"
      ? hunterPreparationOriginPoint(unit.unitId)
      : state.hunterUnitRenderPoints[unit.unitId] || nodePoint(pursuitNodesById.get(unit.position), pursuitMap);
    const color = unit.hunterId === "b10" ? "purple" : hunter.color;
    const glyph = unit.role === "partner" ? "Ⅱ" : unit.role === "second-king" ? "♔" : "✦";
    // B-10 companions use the same animation anchor as the primary hunter.
    // Unit order must not shift a piece away from its node's ground anchor.
    const offsetX = 0;
    const offsetY = 0;
    const animatedUnit = hunterAnimationMarkup({ x: 0, y: 0 }, unit.unitId);
    const fallback = `<text class="hunter-prep-glyph" y="4">${glyph}</text>`;
    const hunterHitY = state.hunterPreparation ? 0 : (animatedUnit ? MAP_HUNTER_HIT_Y : offsetY);
    const hunterHitRadius = state.hunterPreparation ? 60 : 16;
    return `<g class="hunter-token hunter-unit hunter-${color}${movingHunterUnits.has(unit.unitId) ? " is-moving" : ""}" data-hunter-unit="${unit.unitId}" transform="translate(${point.x} ${point.y})"><g transform="translate(${offsetX} ${offsetY})">${animatedUnit || fallback}</g>${hunterTurnBadgeMarkup(unit.unitId)}<circle class="actor-context-hit hunter-context-hit" data-actor-context="hunter" cy="${hunterHitY}" r="${hunterHitRadius}" tabindex="0" role="button" aria-label="追猎者操作菜单"/></g>`;
  }).join("");
  const summonMarkup = hunterSummonMarkup(nodesById, (node) => nodePoint(node, map));
  const mainStoneCells = new Map(a4CellsForMap(map).map((cell) => [cell.id, cell]));
  const mainStones = a4PawnMarkup(mainStoneCells, (node) => nodePoint(node, map), "main");
  const areaMarkup = weatherEyeMarkup(map);
  const mapEffectLayerMarkup = mapEffectMarkup(map);
  const floorLock = state.mapEffects.find((effect) => effect?.effect === "floor-lock");
  const bolivarSeal = state.mapEffects.find((effect) => effect?.effect === "bolivar-seal");
  const sealOverlayMarkup = (floorLock ? amiyaSealMarkup(floorLock, map) : "")
    + (bolivarSeal ? amiyaSealMarkup(bolivarSeal, map, { variant: "bolivar" }) : "");
  const blackSnakeFireballs = blackSnakeFireballMarkup(map);
  const showPreparationToken = Boolean(preparationOrigin);
  const showOffNodeHunter = Boolean(preparationMirror);
  const showPreparationHunter = !state.hunterPreparation || hunterPreparationRevealed();
  const hideCorpseTokens = state.activeHunterId === "corpse" && !state.hunterPreparation && !corpseHuntersRevealed();
  const sideLayout = sharedBackgroundLayout(map, sideMap);
  const flowerbeds = flowerbedMarkup(map) + (sideLayout ? flowerbedMarkup(sideMap, sideNodePoint, sideLayout, "ember") : "");
  const sideMarkup = sideMapMarkup(floorLock, bolivarSeal);
  svg.innerHTML = `<defs>${effectMapClips(map, sideMap, sideLayout)}<filter id="glow"><feGaussianBlur stdDeviation="4" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>${areaMarkup}${flowerbeds}<g class="a2-range-layer" aria-label="双王攻击范围"></g><g class="map-edges">${edges}</g>${twistedMarkup}${mapEffectLayerMarkup}<g class="hunter-route-layer" data-path="${path.join(",")}">${route}</g><g class="map-nodes">${nodeMarkup}</g>${sealOverlayMarkup}<g class="map-frozen-overlay">${frozenOverlayMarkup}</g>${blackSnakeFireballs}<g class="map-node-labels">${nodeLabelMarkup}</g><g class="map-effects">${summonMarkup}${mainStones}</g>${summonerRevealMarkup(map)}<g class="debug-markers">${markerMarkup}</g><g class="hunter-preview-layer">${hunterPreviewMarkup(map)}</g>${threadControlMarkup()}${sideMarkup.board}${terminalWaveOverlayMarkup(map)}<g class="actor-layer">${playerMarkup}${(!isSPursuit || state.hunterPreparation) && showPreparationHunter ? ((state.hunter || showPreparationToken || showOffNodeHunter) ? hunterMarkup : "") : ""}${showPreparationHunter ? extraHunterMarkup : ""}</g>${sideMarkup.actors}<g class="s-pursuit-layer" aria-label="侵入式调用追逐图层">${isSPursuit && state.sPursuit ? hunterMarkup : ""}</g>`;
  if (state.activeHunterId === "lorentz") {
    svg.querySelector(".actor-layer")?.insertAdjacentHTML("beforebegin", lorentzLaserLayerMarkup(pursuitMap));
  }
  const bolivarStrike = bolivarSeal || state.mapEffects.find((effect) => effect?.effect === "bolivar-warning");
  if (bolivarStrike) {
    const strike = bolivarStrikeMarkup(bolivarStrike, sideLayout ? pursuitMap : map, sideLayout || mapGridLayout(map));
    svg.querySelector(".actor-layer")?.insertAdjacentHTML("beforebegin", strike);
  }
  if (diceRollStarted) animateDiceRollBadge(state.hunterMemory.diceNextSteps);
  woodsplitAfterimages.mount(svg, woodsplitAfterimageMapKey());
  svg.insertAdjacentHTML("beforeend", '<g class="a3-artillery-center-layer" aria-hidden="true"></g>');
  const primaryHunterToken = svg.querySelector('.actor-layer [data-hunter-unit="primary"]');
  svg.insertAdjacentHTML("beforeend", theresisSlashMarkup());
  if (hideCorpseTokens) primaryHunterToken?.setAttribute("display", "none");
  else primaryHunterToken?.removeAttribute("display");
  syncLorentzLaserAnimation();
  svg.querySelectorAll(".actor-layer [data-hunter-unit], .s-pursuit-layer [data-hunter-unit]").forEach((token) => {
    token.dataset.prepHunter = String(state.hunterPreparation && state.activeHunterId !== "lorentz");
    token.setAttribute("draggable", "false");
    token.classList.toggle("is-preparation-origin", showPreparationToken && token.dataset.hunterUnit === "primary");
    if (state.hunterPreparation && !unitPosition(token.dataset.hunterUnit) && !(state.activeHunterId === "s" && state.hunterMemory.sPlacementPoint)) token.setAttribute("display", "none");
  });
  svg.dataset.lcbStaticRenderKey = renderKey;
  prepareMapViewport();
  updateA2RangeLayer(map, oldA2RangeLayer);
  syncMapVideoLayer(".a3-artillery-center-layer", a3ArtilleryCenterMarkup(map), oldA3CenterLayer);
  syncHunterStagingScale();
  const nextSPursuitVideo = svg.querySelector(".s-pursuit-video");
  if (oldSPursuitVideo && nextSPursuitVideo) nextSPursuitVideo.parentElement.replaceWith(oldSPursuitVideo.parentElement);
  else if (oldSPursuitVideo) disposeVideoElement(oldSPursuitVideo);
  syncSPursuitAnimation();
  restoreOperatorLayer(oldOperatorLayer);
  const nextHunterVideos = [...svg.querySelectorAll(".hunter-video")]
    .filter((video) => !video.classList.contains("hunter-video-next"));
  oldHunterVideos.forEach((oldVideo) => {
    const unitId = oldVideo.dataset.unitId || "primary";
    const replacement = nextHunterVideos.find((video) => (video.dataset.unitId || "primary") === unitId);
    if (replacement) replacement.replaceWith(oldVideo);
    else disposeVideoElement(oldVideo);
  });
  syncOperatorVideo();
  setHunterAnimation(state.hunterAnimation);
  svg.querySelectorAll("[data-node]").forEach((element) => {
    const syncFrozenScale = (active) => {
      const overlay = svg.querySelector(`[data-frozen-node="${CSS.escape(element.dataset.node)}"]`);
      if (!overlay) return;
      const base = overlay.dataset.baseTransform || overlay.getAttribute("transform") || "";
      const scale = Number(overlay.dataset.overlayScale || 1);
      // The overlay transform is centered on the node itself, so hover/focus
      // scaling cannot drift toward the SVG origin.
      overlay.setAttribute("transform", active ? base.replace(`scale(${scale})`, `scale(${(scale * 1.1).toFixed(5)})`) : base);
    };
    element.addEventListener("mouseenter", () => { syncFrozenScale(true); scheduleHunterPreview(element.dataset.node); });
    element.addEventListener("mouseleave", () => { syncFrozenScale(false); clearHunterPreview(); });
    element.addEventListener("focus", () => syncFrozenScale(true));
    element.addEventListener("blur", () => syncFrozenScale(false));
  });
  const operatorVideo = svg.querySelector(".operator-video-active") || svg.querySelector(".operator-video");
  bindOperatorVideo(operatorVideo);
  if (!frozenNodePlayer) frozenNodePlayer = createFrozenNodePlayer(svg, {
    generation: assetUrl("effects", "enemyC2.nodeFreeze.generation"),
    idle: assetUrl("effects", "enemyC2.nodeFreeze.idle")
  });
  frozenNodePlayer.sync();
  svg.querySelectorAll(".hunter-preview-video").forEach((video) => { video.playbackRate = hunterPlaybackRateForUnit(video.dataset.previewUnit || "primary"); });
  updateThreadControlLine(); updateSPursuitLine(); updateReadout(); updateUndoControl(); updateSPursuitControls(); updateHunterArtifactControls(); updateC4ItemDemandControls(); updateFangItemDemandControls(); updateSPursuitLabel(); startSPursuit();
  startZubaSkill();
  // Paint the smoke after the actors and map overlays.
  svg.insertAdjacentHTML("beforeend", kingdomMarkup(map, kingdomNodes));
  const kingdomLayer = svg.lastElementChild;
  if (oldKingdomLayer?.isEqualNode(kingdomLayer)) kingdomLayer.replaceWith(oldKingdomLayer);
}
function c2PreviewTurns(assumedPlayer, map = currentConstruction()) {
  if (state.activeHunterId !== "c2" || state.pendingHunterAdvances > 0) return 0;
  const playerRoute = playerPath(state.player, assumedPlayer, map);
  // A click is one player action even when the normal movement route spans
  // several nodes. C-2's two-for-one cadence counts actions, not every
  // intermediate node crossed by that route.
  const hypotheticalPlayerSteps = playerRoute.length > 1 ? 1 : 0;
  return Math.floor((state.c2PlayerSteps + hypotheticalPlayerSteps) / 2);
}
function previewHunterDestination(assumedPlayer) {
  if (state.activeHunterId === "corpse") return null;
  const map = hunterTurnMap();
  const c2Turns = c2PreviewTurns(assumedPlayer, map);
  if (state.activeHunterId === "c2") {
    if (c2Turns < 1) return state.hunter;
    let position = state.hunter;
    const memory = JSON.parse(JSON.stringify(state.hunterMemory || {}));
    for (let turnIndex = 0; turnIndex < c2Turns; turnIndex += 1) {
      const hunter = createHunter(state.activeHunterId, position);
      hunter.steps = state.hunterSteps + turnIndex;
      const context = buildHunterContext(map, hunter, assumedPlayer, { memory, units: hunterUnitsSnapshot().map((unit) => ({ ...unit })), playerMoved: false, playerPath: [] });
      context.moveBudget = hunter.beginTurn(); context.turn = hunter.steps; context.hunter = position;
      const commands = [...hunter.attack(context), ...hunter.move(context)];
      for (const command of commands) {
        if (command.type !== "move" || !command.to || (command.from && command.from !== position)) continue;
        const from = position;
        const portalTransition = twistedLinkBetween(position, command.to);
        position = command.to;
        if (!portalTransition && twistedDestination(position)) position = twistedDestination(position);
        memory.visitedNodes = [...new Set([...(memory.visitedNodes || []), from, command.to, position])];
      }
    }
    return position;
  }
  const hunter = createHunter(state.activeHunterId, state.hunter); hunter.steps = state.hunterSteps;
  const context = buildHunterContext(map, hunter, assumedPlayer, { memory: JSON.parse(JSON.stringify(state.hunterMemory)), units: hunterUnitsSnapshot().map((unit) => ({ ...unit })), playerMoved: false, playerPath: [] }); context.moveBudget = hunter.beginTurn(); context.hunter = hunter.position;
  const commands = [...hunter.attack(context), ...hunter.move(context)]; let position = hunter.position;
  commands.forEach((command) => {
    if (command.type !== "move" || !command.to || (command.from && command.from !== position)) return;
    const portalTransition = twistedLinkBetween(position, command.to); position = command.to;
    if (!command.artifactId && !portalTransition) position = twistedDestination(position) || position;
  });
  return position;
}
function previewHunterPlan(assumedPlayer) {
  if (state.activeHunterId === "corpse") return [];
  const mirror = state.activeHunterId === "death-will";
  const tongue = state.activeHunterId === "b9";
  const map = hunterTurnMap();
  // A-4 stones are placed only after an actual player move. Never show a
  // hypothetical drop while the player is hovering a destination.
  if (state.activeHunterId === "a4") return [];
  if (state.activeHunterId === "c2") {
    const nodeId = previewHunterDestination(assumedPlayer);
    return [{ unitId: "primary", nodeId, path: nodeId === state.hunter ? [state.hunter] : [state.hunter, nodeId] }];
  }
  const units = hunterUnitsSnapshot().filter((unit) => !unit.hidden || corpseHuntersRevealed()).map((unit) => ({ ...unit }));
  const positions = new Map(units.map((unit) => [unit.unitId, unit.position]));
  const paths = new Map(units.map((unit) => [unit.unitId, [unit.position]]));
  const hunter = createHunter(state.activeHunterId, state.hunter); hunter.steps = state.hunterSteps;
  const memory = JSON.parse(JSON.stringify(state.hunterMemory || {}));
  const playerStart = pursuitPlayer();
  const playerLanding = state.playerItemUse ? assumedPlayer : twistedDestination(assumedPlayer) || assumedPlayer;
  const context = buildHunterContext(map, hunter, assumedPlayer, {
    memory,
    units,
    playerMoved: mirror || (tongue && (playerLanding !== playerStart || Boolean(twistedDestination(assumedPlayer)))),
    playerPath: mirror ? [playerStart, playerLanding] : [],
  });
  context.moveBudget = hunter.beginTurn(state.activeHunterId === "dice" ? memory.diceNextSteps ?? 0 : undefined);
  context.turn = hunter.steps;
  context.hunter = state.hunter;
  if (mirror) context.primaryStunned = Boolean(hunterCounterStun("primary"));
  if (tongue) {
    context.threadPath = tongueTurnRoute(playerStart, map);
    context.skipMovement = Boolean(hunterCounterStun("primary"));
  }
  const lure = state.activeHunterId === "b3" ? state.countermeasures.instinctTarget?.nodeId : b6LureTarget(map);
  const movementContext = lure ? { ...context, ...hunterTargetContext(map, hunter.position, lure) } : context;
  const commands = state.activeHunterId === "lorentz"
    ? [...hunter.move(context), ...hunter.attack(context)]
    : [...hunter.attack(context), ...hunter.move(movementContext, context)];
  const randomMoveUnits = new Set(commands
    .filter((command) => command.type === "move" && (/random/i.test(String(command.mode || "")) || command.random === true))
    .map((command) => command.unitId || command.actor || "primary"));
  if (state.activeHunterId === "beast" && (!memory.beastNextArtifact || beastDrawInProgress())) randomMoveUnits.add("primary");
  commands.forEach((command) => {
    const unitId = command.unitId || command.actor || "primary";
    if (command.type === "spawn") {
      positions.set(unitId, command.position || positions.get("primary"));
      paths.set(unitId, [positions.get(unitId)]);
      return;
    }
    if (command.type !== "move" || !command.to) return;
    const from = positions.get(unitId); if (!from || (command.from && command.from !== from)) return;
    let next = command.to;
    const portalTransition = twistedLinkBetween(from, command.to);
    if (command.mode !== "center-symmetry" && !command.artifactId && !portalTransition && twistedDestination(next)) next = twistedDestination(next);
    positions.set(unitId, next);
    if (!paths.has(unitId)) paths.set(unitId, [from]);
    paths.get(unitId).push(next);
  });
  return [...positions.entries()].map(([unitId, nodeId]) => ({ unitId, nodeId, path: paths.get(unitId) || [nodeId], random: randomMoveUnits.has(unitId) }));
}
function hoverPreviewKey(assumedPlayer) { return JSON.stringify({ constructionId: state.constructionId, assumedPlayer, player: pursuitPlayer(), lure: state.countermeasures.instinctTarget?.nodeId, hunter: state.hunter, hunterUnits: state.hunterUnits, hunterSteps: state.hunterSteps, diceRoll: visibleDiceRoll(), c2PlayerSteps: state.c2PlayerSteps, pendingHunterAdvances: state.pendingHunterAdvances, hunterId: state.activeHunterId, mimicArtifact: state.mimicArtifact, twistedLinks: state.twistedLinks, mapEffects: state.mapEffects }); }
function stopHunterPreviewBlink() {
  window.clearInterval(state.hoverPreviewBlinkTimer);
  state.hoverPreviewBlinkTimer = null;
  state.hoverPreviewAssumedPlayer = null;
}
function scheduleHunterPreview(assumedPlayer) {
  if (fullyManualControl() || beastDrawInProgress()) return;
  if (state.activeHunterId === "corpse") { clearCorpsePreview(); return; }
  if (!state.showHoverHunterPath || state.hunterPreparation || state.moving || state.hunterAnimating) { clearHunterPreview(); return; }
  const playerMovement = playerKingdomMovement();
  if (playerMovement.footOnly && !playerMovement.allowedNodeIds.includes(assumedPlayer)) { clearHunterPreview(); return; }
  window.clearTimeout(state.hoverTimer);
  stopHunterPreviewBlink();
  state.hoverPreviewAssumedPlayer = assumedPlayer;
  const key = hoverPreviewKey(assumedPlayer);
  const cached = state.hoverPreviewCache;
  // Cache only deterministic forecasts; random destinations must keep rolling.
  if (!cached?.units?.some((unit) => unit.random)
    && cached?.key === key && Date.now() - cached.computedAt < HOVER_PREVIEW_MIN_RECALC_MS) {
    state.hoverPreviewPath = cached.path;
    state.hoverPreviewNode = cached.node;
    state.hoverPreviewUnits = cached.units || (cached.node ? [{ unitId: "primary", nodeId: cached.node, path: cached.path }] : []);
    renderHunterPreviewLayers();
    return;
  }
  state.hoverPreviewNode = null;
  state.hoverPreviewPath = [];
  state.hoverPreviewUnits = [];
  state.hoverTimer = window.setTimeout(() => {
    const refresh = () => {
      if (state.hoverPreviewAssumedPlayer !== assumedPlayer) return;
      if (!state.showHoverHunterPath || state.moving || state.hunterAnimating || hoverPreviewKey(assumedPlayer) !== key) { clearHunterPreview(); return false; }
      const map = currentConstruction();
      const waitingForC2Step = state.activeHunterId === "c2" && c2PreviewTurns(assumedPlayer, map) < 1;
      const previewUnits = waitingForC2Step ? [] : previewHunterPlan(assumedPlayer);
      const primaryPreview = previewUnits.find((unit) => unit.unitId === "primary");
      const path = primaryPreview?.path || [];
      const node = primaryPreview?.nodeId || state.hunter;
      const hasRandomMove = previewUnits.some((unit) => unit.random);
      if (!hasRandomMove) state.hoverPreviewCache = { key, path, node, units: previewUnits, computedAt: Date.now() };
      else state.hoverPreviewCache = null;
      state.hoverPreviewPath = path;
      state.hoverPreviewNode = node;
      state.hoverPreviewUnits = previewUnits;
      renderHunterPreviewLayers();
      return hasRandomMove;
    };
    const randomPreview = refresh();
    if (state.hoverPreviewAssumedPlayer === assumedPlayer && randomPreview) {
      state.hoverPreviewBlinkTimer = window.setInterval(refresh, HOVER_PREVIEW_RANDOM_MS);
    }
  }, HOVER_PREVIEW_DELAY_MS);
}
function clearHunterPreview() { window.clearTimeout(state.hoverTimer); stopHunterPreviewBlink(); state.hoverPreviewNode = null; state.hoverPreviewPath = []; state.hoverPreviewUnits = []; renderHunterPreviewLayers(); }
function placePreparationPlayer(nodeId, layer = "main") {
  if (!state.hunterPreparation || mapActionInProgress() || state.pendingArtifactChoice) return false;
  const map = layer === "treehole" ? currentTreeholeConstruction() : layer === "ember" ? currentSideConstruction() : currentConstruction();
  if (!nodeMap(map).has(nodeId)) return false;
  const runtime = layer === "treehole" ? treeholeRuntime(map) : layer === "ember" ? sideRuntime(map) : state;
  const followsPlayer = layer === "main" && state.activeHunterId === "c5" && Boolean(state.hunter);
  if ((!followsPlayer && state.hunter === nodeId) || (layer === "ember" && runtime.hunter === nodeId)
    || state.hunterUnits.some((unit) => unit.alive !== false && unit.position === nodeId)) {
    setDebugStatus("这里已有追猎者，请选择其他节点放置玩家。");
    return false;
  }
  runtime.player = nodeId;
  if (followsPlayer) state.hunter = nodeId;
  state.preparationSelectedUnitId = null;
  state.hoverPreviewCache = null;
  svg.dataset.lcbStaticRenderKey = "";
  if (state.activeMapLayer === layer) drawMap();
  else setMapLayer(layer, { transition: false });
  return true;
}
function dispatchNodeInteraction(nodeId) {
  if (state.pendingArtifactChoice) return false;
  if (counterPlacementClick(nodeId)) return true;
  if (state.hunterPreparation && state.preparationSelectedUnitId) {
    return placeHunterAtNode(nodeId, { keepPreparation: true, unitId: state.preparationSelectedUnitId });
  }
  if (fullyManualControl() && !state.hunterPreparation && !state.hunterPlacementMode
    && !state.areaSelectMode && !state.dragType && !state.twistMode) return false;
  if (state.activeMapLayer === "ember" && mimicMovePending()) return moveManualHunterToNode(nodeId);
  if (!state.hunterPreparation && state.activeMapLayer === "treehole") setMapLayer("main", { transition: false });
  if (state.hunterPlacementMode) return placeHunterAtNode(nodeId);
  if (state.hunterMoveMode) return moveHunterDirect(nodeId, state.hunterMoveUnitId, { consumeManualTurn: true });
  if (state.areaSelectMode) return executeMapCommand(`area set ${nodeId}`, { echo: false });
  if (state.dragType) {
    const type = state.dragType;
    state.dragType = null;
    if (nodeMap().get(nodeId)?.type === "empty") return executeMapCommand(`marker set ${nodeId} ${type}`, { echo: false });
    setDebugStatus("请将标记放到地图空地。");
    return false;
  }
  if (state.twistMode) return executeMapCommand(`marker endpoint ${nodeId}`, { echo: false });
  if (state.hunterPreparation) return placePreparationPlayer(nodeId);
  if (mimicMovePending() || (state.hunterControlMode === "manual" && state.manualHunterTurn === "hunter")) {
    return moveManualHunterToNode(nodeId);
  }
  return executeMapCommand(`player move ${nodeId}`, { echo: false });
}
function dispatchMapNodeInteraction({ node, treeholeNode, sideNode }) {
  if (state.pendingArtifactChoice) return false;
  if (state.debugMode && state.nodeTypeSelection) {
    const type = state.nodeTypeSelection;
    state.nodeTypeSelection = null;
    updateNodeDebugPalette();
    return setNodeType(mapNodeForTarget({ node, treeholeNode, sideNode }), type);
  }
  if (node) return dispatchNodeInteraction(node);
  if (counterPlacementClick(treeholeNode || sideNode)) return true;
  if (state.hunterPreparation) return placePreparationPlayer(treeholeNode || sideNode, treeholeNode ? "treehole" : "ember");
  if (fullyManualControl()) return false;
  if (sideNode) {
    if (mimicMovePending()) return moveManualHunterToNode(sideNode);
    if (state.activeHunterId === "b5" && state.hunterControlMode === "manual" && state.manualHunterTurn === "hunter") {
      return moveManualHunterToNode(sideNode);
    }
    if (state.hunterControlMode === "manual" && state.manualHunterTurn === "hunter") return moveManualHunterToNode(sideNode);
    return movePlayer(sideNode);
  }
  return moveTreeholePlayer(treeholeNode);
}
function mapNodeForTarget({ node, treeholeNode, sideNode }) {
  const map = sideNode ? currentSideConstruction() : treeholeNode ? currentTreeholeConstruction() : currentConstruction();
  return nodeMap(map).get(node || sideNode || treeholeNode);
}
function moveManualHunterToNode(nodeId) {
  const unitId = state.hunterMoveMode ? state.hunterMoveUnitId
    : hunterUnitsSnapshot().find((unit) => unit.hunterId !== "a4-pawn")?.unitId;
  return moveHunterDirect(nodeId, unitId, { consumeManualTurn: true });
}
function requestHunterPlacement(hunterId = state.activeHunterId, reason = "spawn") {
  if (state.floor === 1) return false;
  if (state.moving || state.hunterAnimating) {
    setDebugStatus("追猎动画结算完成后才能选择新的落点。");
    return false;
  }
  state.hunterPlacementMode = true;
  state.hunterPlacementHunterId = hunterId;
  state.hoverPreviewNode = null; state.hoverPreviewPath = []; state.hoverPreviewUnits = [];
  setDebugStatus(reason === "type" ? "追猎者类型已选择，请在地图上点击新的生成节点。" : "手动落点模式：请在地图上选择追猎者生成节点。按 Esc 取消。 ");
  drawMap();
  return true;
}
function manualHunterReachableNodes(unit, map = hunterTurnMap()) {
  const start = unit?.position;
  const current = nodeMap(map).get(start);
  if (!current) return [];
  const profileId = unit.hunterId || state.activeHunterId;
  if (profileId === "corpse") return [];
  const artifactId = selectedHunterMovementArtifact();
  if (artifactId === "m07") return [];
  if (artifactId && artifactId !== BEAST_FOOT) return artifactMoveCandidates({ nodes: map.nodes, position: start, artifact: artifactId, memory: state.hunterMemory }).map((node) => node.id);
  const profile = createHunter(profileId, start);
  profile.steps = state.hunterSteps;
  const budget = profileId === "b3" && state.hunterMemory.kingdomNodes?.includes(pursuitPlayer())
    ? 6 : profile.beginTurn(profileId === "dice" ? state.hunterMemory.diceNextSteps ?? 0 : undefined);
  if (profileId === "b5") {
    return map.nodes.filter((node) => node.mapLayer === current.mapLayer
      && node.id !== start && node.disabled !== true && node.blocked !== true).map((node) => node.id);
  }
  if (profileId === "knight") {
    return map.nodes.filter((node) => {
      if (node.id === start || node.mapLayer !== current.mapLayer || node.disabled === true || node.blocked === true) return false;
      const rowDelta = Math.abs(Number(node.row ?? 0) - Number(current.row ?? 0));
      const columnDelta = Math.abs(Number(node.column ?? 0) - Number(current.column ?? 0));
      return (rowDelta === 1 && columnDelta === 2) || (rowDelta === 2 && columnDelta === 1);
    }).map((node) => node.id);
  }
  const roads = adjacencyMap(profileId === "proto" ? hunterTurnMap(map) : map, false);
  const distances = new Map([[start, 0]]);
  const queue = [start];
  for (let index = 0; index < queue.length; index += 1) {
    const current = queue[index];
    const distance = distances.get(current);
    if (distance >= budget) continue;
    const candidates = new Set(roads.get(current) || []);
    const pair = twistedDestination(current);
    if (pair) candidates.add(pair);
    for (const next of candidates) {
      const node = nodeMap(map).get(next);
      if (!node || node.disabled === true || node.blocked === true) continue;
      const nextDistance = distance + 1;
      const landing = !twistedLinkBetween(current, next) ? (twistedDestination(next) || next) : next;
      if ((distances.get(landing) ?? Number.MAX_SAFE_INTEGER) <= nextDistance) continue;
      distances.set(landing, nextDistance);
      queue.push(landing);
    }
  }
  return [...distances.keys()].filter((id) => id !== start);
}
function selectedHunterMovementArtifact() {
  const stolen = state.hunterMemory.fangArtifact;
  if (state.activeHunterId === "fang" && stolen?.id === "m07" && stolen.remainingUses > 0) return stolen.id;
  if (state.activeHunterId === "jet" && (state.hunterSteps + 1) % 3 === 0) return "m08";
  return state.activeHunterId === "beast" ? state.hunterMemory.beastNextArtifact : state.selectedHunterArtifact;
}
function beginManualHunterMoveSelection(unitId = "") {
  if (state.hunterControlMode !== "manual" && !mimicMovePending()) { setDebugStatus("请先切换为手动控制，再选择追猎者移动目标。 "); return false; }
  if (state.manualHunterTurn !== "hunter") { setDebugStatus("当前轮到玩家移动；完成一次玩家行动后才能手动移动追猎者。 "); return false; }
  if (state.moving || state.hunterAnimating || state.pendingHunterAdvances > 0) { setDebugStatus("当前动画仍在结算，完成后再选择追猎者目标。 "); return false; }
  if (state.pendingArtifactChoice) return false;
  if (requestHunterArtifactForAction({ selectingTarget: true })) return false;
  if (selectedHunterMovementArtifact() === "m07") return automateManualHunterMove();
  const movableUnits = hunterUnitsSnapshot().filter((unit) => unit.hunterId !== "a4-pawn");
  const selected = movableUnits.find((unit) => unit.unitId === unitId)
    || movableUnits.find((unit) => unit.unitId === "primary")
    || movableUnits[0];
  if (!selected) { setDebugStatus("当前没有可手动移动的追猎者单位。 "); return false; }
  state.hunterMoveUnitId = selected.unitId;
  state.hunterMoveReachable = manualHunterReachableNodes(selected);
  state.hunterMoveMode = true;
  state.hoverPreviewCache = null;
  setDebugStatus(`轮到追猎者移动：高亮节点是本回合可到达范围（${state.hunterMoveReachable.length} 个）；点击目标沿路移动，按 Esc 取消。`);
  drawMap();
  return true;
}
function automateManualHunterMove({ skipUndo = false } = {}) {
  if ((state.hunterControlMode !== "manual" && !mimicMovePending()) || state.manualHunterTurn !== "hunter") {
    setDebugStatus("当前不是追猎者行动回合。 ");
    return false;
  }
  if (state.moving || state.hunterAnimating || state.pendingHunterAdvances > 0) return false;
  if (!skipUndo) recordUndo();
  state.hunterMoveMode = false;
  state.hunterMoveReachable = [];
  advanceHunter({ force: false, manualAuto: true });
  return true;
}
function cancelManualHunterMoveSelection() {
  if (!state.hunterMoveMode) return false;
  state.hunterMoveMode = false;
  state.hunterMoveUnitId = "primary";
  state.hunterMoveReachable = [];
  setDebugStatus("已取消追猎者目标选择。 ");
  drawMap();
  return true;
}
function cancelHunterPlacement() {
  if (!state.hunterPlacementMode) return false;
  state.hunterPlacementMode = false; state.hunterPlacementHunterId = null;
  if (state.hunterPlacementPrevious) {
    const previous = state.hunterPlacementPrevious;
    state.activeHunterId = previous.activeHunterId; state.hunter = previous.hunter;
    state.hunterUnits = previous.hunterUnits; state.hunterMemory = previous.hunterMemory;
    state.hunterSteps = previous.hunterSteps; state.hunterPlacementPrevious = null;
    resetHunterVisualState(); populateHunterPicker();
  }
  if (!state.hunter) {
    state.hunter = hunterSpawnPosition(state.activeHunterId, currentConstruction());
    state.hunterMemory = freshHunterMemory(state.hunter);
    initializeHunterUnits(currentConstruction());
  }
  setDebugStatus("已取消手动选择追猎者落点。 ");
  drawMap();
  return true;
}
function placeHunterAtNode(nodeId, { keepPreparation = false, automatic = false, unitId = "primary" } = {}) {
  if (state.floor === 1) return false;
  if (state.activeHunterId === "s") return placeFreeHunterAtPoint(nodePoint(nodeMap().get(nodeId)));
  if (hunterCanStartWithoutPrimary()) return false;
  if (state.activeHunterId === "b6" && !state.hunterMemory.enraged) { setDebugStatus("伊莎玛拉本体从地图左上角入场，无需部署节点。 "); return false; }
  const map = currentConstruction();
  if ((!state.hunterPlacementMode && !state.hunterPreparation) || !nodeMap(map).has(nodeId)) return false;
  const hunterId = state.hunterPlacementHunterId || state.activeHunterId;
  if (hunterId === "c5") nodeId = state.player;
  if (nodeId === state.player && hunterId !== "c5") {
    setDebugStatus("追猎者不能生成在玩家当前位置，请选择其它节点。 ");
    return false;
  }
  const occupiedByOtherHunter = unitId === "primary"
    ? state.hunterUnits.some((unit) => unit.alive !== false && unit.position === nodeId)
    : state.hunter === nodeId || state.hunterUnits.some((unit) => unit.unitId !== unitId && unit.alive !== false && unit.position === nodeId);
  if (state.hunterPreparation && occupiedByOtherHunter && !(automatic && unitId === "primary")) {
    setDebugStatus("准备阶段不能让多枚追猎者棋子重叠，请选择其它节点。 ");
    return false;
  }
  state.activeHunterId = hunterId;
  state.hunterPlacementMode = false; state.hunterPlacementHunterId = null;
  state.hunterPlacementPrevious = null;
  state.hunterPreparation = keepPreparation || state.hunterPreparation;
  state.hunterStarted = !state.hunterPreparation;
  if (state.hunterPreparation && unitId !== "primary") {
    const unit = state.hunterUnits.find((candidate) => candidate.unitId === unitId && candidate.alive !== false);
    if (!unit) return false;
    unit.position = nodeId;
    delete state.hunterUnitRenderPoints[unitId];
  } else {
    state.hunter = nodeId;
    state.hunterRenderPoint = null;
    state.hunterSteps = 0;
    if (automatic || !state.hunterUnits.length) {
      state.hunterUnits = [];
      state.hunterMemory = freshHunterMemory(nodeId);
      state.hunterAnimation = "idle";
      state.hunterUnitAnimations = {};
      initializeHunterUnits(map);
    } else if (!state.hunterPreparation) {
      state.hunterMemory = freshHunterMemory(nodeId);
      initializeHunterUnits(map);
    }
  }
  state.preparationByFloor.set(Number(state.floor), { hunter: unitId === "primary" ? nodeId : state.hunter, activeHunterId: state.activeHunterId });
  state.preparationSelectedUnitId = null;
  addLog(`${automatic ? "自动" : "手动"}设置追猎者落点：${nodeLabel(nodeMap(map).get(nodeId))}`, "good");
  updateHunterPreparationUi();
  drawMap();
  return true;
}
function placeFreeHunterAtPoint(point, { automatic = false } = {}) {
  if (state.activeHunterId !== "s" || !state.hunterPreparation || !point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) return false;
  state.hunterMemory.sAutoPlacement = automatic;
  state.hunterMemory.sPlacementPoint = automatic ? point
    : { x: Math.max(0, Math.min(MAP_VIEWBOX_WIDTH, point.x)), y: Math.max(0, Math.min(MAP_VIEWBOX_HEIGHT, point.y)) };
  state.hunter = null;
  state.preparationSelectedUnitId = null;
  state.hunterRenderPoint = null;
  updateHunterPreparationUi(); drawMap();
  return true;
}
function returnHunterToStagingTray(unitId) {
  if (!canStageHunterPieces()) return false;
  if (unitId === "primary") {
    if (!state.hunter && !state.hunterMemory.sPlacementPoint) return false;
    state.hunter = null;
    state.hunterRenderPoint = null;
    delete state.hunterMemory.sPlacementPoint;
    delete state.hunterMemory.sAutoPlacement;
  } else {
    const unit = state.hunterUnits.find((candidate) => candidate.unitId === unitId && candidate.alive !== false);
    if (!unit?.position) return false;
    unit.position = null;
    delete state.hunterUnitRenderPoints[unitId];
  }
  state.preparationByFloor.set(Number(state.floor), { hunter: state.hunter, activeHunterId: state.activeHunterId });
  state.preparationSelectedUnitId = null;
  updateHunterPreparationUi();
  drawMap();
  setDebugStatus("棋子已放回左侧，可重新拖到地图上部署。");
  return true;
}
function clearPreparationDrag() {
  state.hunterPreparationDragUnitId = null;
  state.hunterPreparationDragOffset = null;
  state.hunterPreparationPointerId = null;
  $("#mapStage")?.classList.remove("is-dragging-preparation-piece");
  $("#mapLeftRail")?.classList.remove("is-staging-drop-target");
}
function pointerInRect(event, { left, right, top, bottom }) {
  return event.clientX >= left && event.clientX <= right && event.clientY >= top && event.clientY <= bottom;
}
function setManualHunterPlacement(enabled) {
  state.manualHunterPlacement = Boolean(enabled);
  try { localStorage.setItem(MANUAL_HUNTER_PLACEMENT_KEY, String(state.manualHunterPlacement)); } catch { /* preference is optional */ }
  const toggle = $("#manualHunterPlacement");
  if (toggle) toggle.checked = state.manualHunterPlacement;
  if (!state.manualHunterPlacement && state.hunterPlacementMode) cancelHunterPlacement();
  return state.manualHunterPlacement;
}
function nearestEmptyNode(event) {
  const map = currentConstruction();
  const node = nodeMap(map).get(nearestMapNode(event));
  return node?.type === "empty" && node.id !== map.start ? node.id : null;
}
function nearestMapNode(event) {
  return nearestMapNodeAtPoint(mapPointFromPointer(event));
}
function mapPointFromPointer(event) {
  let point = null;
  try {
    const matrix = svg.getScreenCTM();
    if (matrix && typeof DOMPoint === "function") point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
  } catch { /* detached or transitioning SVG: use viewBox geometry below */ }
  if (point) return point;
  const rect = svg.getBoundingClientRect();
  const viewBox = svg.viewBox?.baseVal;
  if (!rect.width || !rect.height || !viewBox?.width || !viewBox?.height) return null;
  const scale = Math.min(rect.width / viewBox.width, rect.height / viewBox.height);
  const letterboxX = (rect.width - viewBox.width * scale) / 2;
  const letterboxY = (rect.height - viewBox.height * scale) / 2;
  return {
    x: viewBox.x + (event.clientX - rect.left - letterboxX) / scale,
    y: viewBox.y + (event.clientY - rect.top - letterboxY) / scale,
  };
}
function nearestMapNodeAtPoint(point, map = currentConstruction(), pointForNode = nodePoint) {
  if (!point) return null;
  return map.nodes.map((node) => ({ node, point: pointForNode(node, map) }))
    .sort((a, b) => ((a.point.x - point.x) ** 2 + (a.point.y - point.y) ** 2) - ((b.point.x - point.x) ** 2 + (b.point.y - point.y) ** 2))[0]?.node.id || null;
}
function bindPreparationPlayerDrag() {
  let drag = null;
  let suppressClick = false;
  const tokenSelector = "[data-player-token], .side-player-token, .treehole-player-token";
  const currentMap = () => state.activeMapLayer === "treehole" ? currentTreeholeConstruction()
    : state.activeMapLayer === "ember" ? currentSideConstruction() : currentConstruction();
  const canFinish = () => state.hunterPreparation && drag.layer === state.activeMapLayer && drag.map === currentMap();
  const clear = () => {
    if (drag.moved) drag.token.setAttribute("transform", "translate(0 0)");
    svg.classList.remove("is-dragging-preparation-player");
    drag = null;
  };
  svg.addEventListener("pointerdown", (event) => {
    if (drag) return;
    suppressClick = false;
    const hit = event.target.closest?.('[data-prep-player="true"]');
    if (!hit || event.button !== 0 || !event.isPrimary || !state.hunterPreparation || mapActionInProgress()) return;
    const origin = mapPointFromPointer(event);
    const token = hit.closest(tokenSelector);
    if (!origin || !token) return;
    drag = {
      pointerId: event.pointerId, layer: state.activeMapLayer, map: currentMap(), token,
      origin, ground: { x: Number(hit.getAttribute("cx")), y: Number(hit.dataset.operatorGroundY) },
      clientX: event.clientX, clientY: event.clientY, moved: false,
    };
    svg.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  svg.addEventListener("pointermove", (event) => {
    if (!drag || event.pointerId !== drag.pointerId || !canFinish()) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.clientX, event.clientY - drag.clientY) < 5) return;
    const point = mapPointFromPointer(event);
    if (!point) return;
    drag.moved = true;
    svg.classList.add("is-dragging-preparation-player");
    drag.token = svg.querySelector(tokenSelector) || drag.token;
    drag.token.setAttribute("transform", `translate(${point.x - drag.origin.x} ${point.y - drag.origin.y})`);
  });
  svg.addEventListener("pointerup", (event) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const { moved, layer, map, ground, origin } = drag;
    const valid = canFinish();
    clear();
    suppressClick = true;
    if (!valid || !pointerInRect(event, mapViewport.getBoundingClientRect())) return;
    if (!moved) {
      executeMapCommand("operator interact", { echo: false });
      return;
    }
    const point = mapPointFromPointer(event);
    if (!point) return;
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest?.("[data-node], [data-side-node], [data-treehole-node]");
    const directNode = svg.contains(target) && (layer === "treehole" ? target.dataset.treeholeNode
      : layer === "ember" ? target.dataset.sideNode : target.dataset.node);
    const groundPoint = { x: ground.x + point.x - origin.x, y: ground.y + point.y - origin.y };
    const pointForNode = layer === "treehole" ? treeholeNodePoint : layer === "ember" ? sideNodePoint : nodePoint;
    const nodeId = directNode || nearestMapNodeAtPoint(groundPoint, map, pointForNode);
    placePreparationPlayer(nodeId, layer);
  });
  const cancel = (event) => { if (event.pointerId === drag?.pointerId) clear(); };
  svg.addEventListener("pointercancel", cancel);
  svg.addEventListener("lostpointercapture", cancel);
  svg.addEventListener("click", (event) => {
    if (!suppressClick || !event.detail) return;
    suppressClick = false;
    event.stopImmediatePropagation();
  }, { capture: true });
}
function placeManualActor(unitId, target) {
  const layer = target.dataset.sideNode ? "ember" : target.dataset.treeholeNode ? "treehole" : "main";
  const nodeId = target.dataset.sideNode || target.dataset.treeholeNode || target.dataset.node;
  const map = layer === "ember" ? currentSideConstruction() : layer === "treehole" ? currentTreeholeConstruction() : currentConstruction();
  const node = nodeMap(map).get(nodeId);
  if (!node || (layer === "ember" && !state.sideVisible)) return;
  if (!unitId && skipPlayerMineStun()) return;

  const runtime = layer === "ember" ? sideRuntime(map) : layer === "treehole" ? treeholeRuntime(map) : state;
  const dog = unitId === "ember-dog";
  const freeHunter = unitId === "primary" && state.activeHunterId === "s";
  const point = layer === "ember" ? sideNodePoint(node, map)
    : layer === "treehole" ? treeholeNodePoint(node, map) : nodePoint(node, map);
  if (dog && layer !== "ember") return;
  if (unitId) {
    if (!freeHunter && hunterCounterStun(unitId)) {
      setDebugStatus("该追猎者处于眩晕中，无法拖动。");
      return;
    }
    const current = dog ? runtime.hunter : unitPosition(unitId);
    if (freeHunter ? !state.sPursuit || pointDistance(state.sPursuit.position, point) < .01
      : (!current && !(unitId === "primary" && state.activeHunterId === "lorentz")) || current === nodeId) return;
  } else if (state.activeMapLayer === layer && runtime.player === nodeId) return;

  const from = unitId ? (dog ? runtime.hunter : unitPosition(unitId)) : runtime.player;
  const mine = unitId && !freeHunter && from && from !== nodeId
    ? mineOnHunterSegment(from, nodeId, map)
    : null;
  const destination = mine?.node.id || nodeId;
  recordUndo();
  if (freeHunter) {
    state.sPursuit.position = point;
    state.sPursuit.lastFrameAt = 0;
  } else if (dog) {
    runtime.hunter = destination;
  } else if (unitId) {
    setUnitPosition(unitId, destination);
  } else {
    if (layer === "treehole" && state.activeMapLayer === "main") {
      runtime.entryBridge = { mainNodeId: state.player, sideNodeId: nodeId };
    }
    runtime.player = nodeId;
    state.lastPlayerPath = [nodeId];
    state.playerMoved = true;
    beginCounterPlayerRound();
    state.ap = Math.max(0, state.ap - 1);
    triggerPlayerLandingMine(destination);
  }
  if (unitId && mine) detonateCounterMine(mine, unitId);
  if (unitId && unitId !== "ember-dog" && unitId === "primary") state.hunterSteps += 1;
  if (unitId && !dog && !freeHunter && !mine) {
    const contact = deathWillProtoAttack();
    if (contact) applyHunterCommand(contact, map);
    else {
      const hunterId = state.hunterUnits.find((unit) => unit.unitId === unitId)?.hunterId || state.activeHunterId;
      const hunter = createHunter(hunterId, destination);
      hunter.attack(buildHunterContext(map, hunter, pursuitPlayer())).forEach((command) => applyHunterCommand(command, map));
    }
  }
  if (!unitId && hunterUnitsSnapshot().some((unit) => unit.position === destination)
    && triggerPursuit("manual-contact")) addLog("完全手动模式：玩家拖动到追猎者所在节点，触发追猎。", "danger");
  svg.dataset.lcbStaticRenderKey = "";
  if (!unitId && state.activeMapLayer !== layer) setMapLayer(layer, { transition: false });
  else drawMap();
}

function bindManualActorDrag() {
  let drag = null;
  const canDrag = () => fullyManualControl() && !state.hunterPreparation && !mapActionInProgress();
  const nodeUnderPointer = (event) => {
    const node = document.elementsFromPoint(event.clientX, event.clientY)
      .map((element) => element.closest("[data-node], [data-side-node], [data-treehole-node]"))
      .find((element) => element && svg.contains(element));
    return drag.unitId === "ember-dog" && !node?.dataset.sideNode ? null : node;
  };
  const clear = () => {
    const { token, transform, pointerId } = drag;
    drag = null;
    if (transform !== null) token.setAttribute("transform", transform);
    else token.removeAttribute("transform");
    svg.classList.remove("is-dragging-manual-actor");
    if (svg.hasPointerCapture(pointerId)) svg.releasePointerCapture(pointerId);
  };
  svg.addEventListener("pointerdown", (event) => {
    if (drag || event.button !== 0 || !event.isPrimary || !canDrag()) return;
    const hit = event.target.closest?.("[data-actor-context]");
    const token = hit?.closest("[data-player-token], [data-side-player], [data-hunter-unit]");
    const start = token && mapPointFromPointer(event);
    if (!start) return;
    drag = {
      token, unitId: token.dataset.hunterUnit, pointerId: event.pointerId, start,
      transform: token.getAttribute("transform"), moved: false,
      baseTransform: token.transform?.baseVal?.consolidate?.()?.matrix || { e: 0, f: 0 },
      clientX: event.clientX, clientY: event.clientY,
    };
    svg.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  svg.addEventListener("pointermove", (event) => {
    if (event.pointerId !== drag?.pointerId) return;
    if (!canDrag() || !svg.contains(drag.token)) { clear(); return; }
    if (!drag.moved && Math.hypot(event.clientX - drag.clientX, event.clientY - drag.clientY) < 5) return;
    const point = mapPointFromPointer(event);
    if (!point) return;
    drag.moved = true;
    svg.classList.add("is-dragging-manual-actor");
    drag.token.setAttribute("transform", `translate(${drag.baseTransform.e + point.x - drag.start.x} ${drag.baseTransform.f + point.y - drag.start.y})`);
  });
  svg.addEventListener("pointerup", (event) => {
    if (event.pointerId !== drag?.pointerId) return;
    const { unitId, token, moved } = drag;
    const target = moved && canDrag() && svg.contains(token) ? nodeUnderPointer(event) : null;
    clear();
    if (target) placeManualActor(unitId, target);
  });
  const cancel = (event) => { if (event.pointerId === drag?.pointerId) clear(); };
  svg.addEventListener("pointercancel", cancel);
  svg.addEventListener("lostpointercapture", cancel);
  window.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !drag) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    clear();
  }, { capture: true });
}
function addMarker(nodeId, type, generated = false) {
  const map = currentConstruction();
  const node = nodeMap(map).get(nodeId);
  if (!node || mapActionInProgress()) return false;
  if (nodeId === map.start) { setDebugStatus("出生节点仅用于玩家起点，不能生成调试节点。"); return false; }
  const exists = state.markers.some((marker) => marker.constructionId === state.constructionId && marker.nodeId === nodeId);
  if (exists) { setDebugStatus("该空地已有调试标记，请选择其它位置。"); return false; }
  const id = `marker-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const previousPair = nodePortalPair(map);
  const previous = { ...node };
  writeManualNodeType(node, NODE_TYPE_ALIASES[markerLabel(type)] || type);
  node.manualMarkerId = id;
  state.markers.push({ id, constructionId: map.id, nodeId, type, generated, previous });
  refreshNodePortals(map, previousPair);
  addLog(`调试节点：${markerLabel(type)} · ${nodeLabel(node)}`, "good");
  drawMap();
  return true;
}
function removeDebugMarkers(matches) {
  const map = currentConstruction();
  const nodes = nodeMap(map);
  const previousPair = nodePortalPair(map);
  state.markers = state.markers.filter((marker) => {
    if (marker.constructionId !== map.id || !matches(marker)) return true;
    const node = nodes.get(marker.nodeId);
    if (marker.previous && node?.manualMarkerId === marker.id) {
      for (const key of ["type", "semanticType", "typeCode", "displayName", "assetKey", "assetKeySource", "recognitionConfidence", "recognitionEvidence", "semanticRejected", "recognitionConflict"]) {
        if (Object.hasOwn(marker.previous, key)) node[key] = marker.previous[key];
        else delete node[key];
      }
      delete node.manualMarkerId;
      state.recognition.windowNodeEditRevision += 1;
      state.hoverPreviewCache = null;
    }
    return false;
  });
  refreshNodePortals(map, previousPair);
}
function setAreaCenter(nodeId) {
  const node = nodeMap().get(nodeId); if (!node || node.id === currentConstruction().start) { setDebugStatus("实托邦中心不能选择出生节点。"); return false; }
  state.areaEffect.centerNodeId = nodeId; state.areaSelectMode = false; $("#areaCenterButton")?.classList.remove("active");
  setDebugStatus(`已设置实托邦中心：${nodeLabel(node)}，N${state.areaEffect.level} 影响半径 ${areaRadius()}。`); addLog(`实托邦中心：${nodeLabel(node)} · N${state.areaEffect.level} · 半径 ${areaRadius()}`, "good"); drawMap(); return true;
}
function clearAreaEffect() {
  state.areaEffect.centerNodeId = null; state.areaSelectMode = false; $("#areaCenterButton")?.classList.remove("active"); setDebugStatus("已清除实托邦范围效果。"); drawMap();
}
function setAreaLevel(value) {
  state.areaEffect.level = Math.max(0, Math.min(20, Number(value) || 0)); $("#areaLevel").value = state.areaEffect.level;
  $("#areaRadiusStatus").textContent = `影响半径：${areaRadius()}（曼哈顿距离）`; if (state.areaEffect.centerNodeId) drawMap();
}
function randomMarkers() {
  // 每次点击替换上一次随机结果，保留用户手动投放的标记和手动密道。
  const manualLinks = state.twistedLinks.filter(([a, b]) => {
    const first = state.markers.find((marker) => marker.constructionId === state.constructionId && marker.nodeId === a);
    const second = state.markers.find((marker) => marker.constructionId === state.constructionId && marker.nodeId === b);
    return first && second && !first.generated && !second.generated;
  });
  removeDebugMarkers((marker) => marker.generated);
  state.twistedLinks = manualLinks;
  const map = currentConstruction(); const occupied = new Set(state.markers.filter((marker) => marker.constructionId === state.constructionId).map((marker) => marker.nodeId));
  const candidates = map.nodes.filter((node) => node.type === "empty" && node.id !== map.start && !occupied.has(node.id)).sort(() => Math.random() - 0.5);
  const emptyCount = map.nodes.filter((node) => node.type === "empty").length;
  const targetTotal = Math.max(2, Math.floor(emptyCount * 0.8));
  const manualMeaningful = state.markers.filter((marker) => marker.constructionId === state.constructionId && marker.type !== "portal").length;
  const targetMeaningful = Math.max(0, targetTotal - 2 - manualMeaningful);
  let count = 0;
  if (candidates.length >= 2) { createTwistedLink(candidates[0].id, candidates[1].id, true); count = 2; }
  const types = Object.keys(MARKER_LABELS).filter((type) => type !== "portal");
  for (let index = 2; index < Math.min(candidates.length, targetMeaningful + 2); index += 1) { if (addMarker(candidates[index].id, types[Math.floor(Math.random() * types.length)], true)) count += 1; }
  setDebugStatus(`已替换随机测试节点：约 ${Math.round((count / Math.max(1, emptyCount)) * 100)}% 空地为正式语义节点，并保留一对曲折密道。`);
}
function markerAt(nodeId) { return state.markers.find((marker) => marker.constructionId === state.constructionId && marker.nodeId === nodeId); }
function createTwistedLink(first, second, generated = false) {
  if (!first || !second || first === second) return false;
  if (first === currentConstruction().start || second === currentConstruction().start) { setDebugStatus("出生节点仅用于玩家起点，不能作为曲折密道端点。"); return false; }
  const firstMarker = markerAt(first); const secondMarker = markerAt(second);
  if ((firstMarker && firstMarker.type !== "portal") || (secondMarker && secondMarker.type !== "portal")) { setDebugStatus("曲折密道端点不能与其它调试节点共用同一格。"); return false; }
  const pair = [first, second].sort();
  if (state.twistedLinks.some((link) => link[0] === pair[0] && link[1] === pair[1])) return false;
  if (state.twistedLinks.some((link) => link.includes(first) || link.includes(second))) { setDebugStatus("曲折密道端点已被其它密道占用，请选择未占用的两格。"); return false; }
  const pairId = `tunnel-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  if (!firstMarker) state.markers.push({ id: `${pairId}-a`, constructionId: state.constructionId, nodeId: pair[0], type: "portal", generated });
  if (!secondMarker) state.markers.push({ id: `${pairId}-b`, constructionId: state.constructionId, nodeId: pair[1], type: "portal", generated });
  state.twistedLinks.push(pair);
  return true;
}
function clearMarkers() { removeDebugMarkers(() => true); state.twistedLinks = []; refreshNodePortals(currentConstruction()); state.twistMode = false; state.twistStart = null; $("#twistModeButton").classList.remove("active"); drawMap(); setDebugStatus("已清除当前构造的调试标记和曲折密道。"); }
function setDebugStatus(message) {
  document.querySelectorAll("#debugStatus, #nodeDebugStatus").forEach((element) => { element.textContent = message; });
  updateMapSelectionPrompt();
}
function toggleTwistMode() { state.twistMode = !state.twistMode; state.twistStart = null; $("#twistModeButton").classList.toggle("active", state.twistMode); setDebugStatus(state.twistMode ? "曲折密道模式：选择第一个端点。" : "已退出曲折密道模式。"); }
function addTwistedLink(nodeId) {
  if (!state.twistMode) return false;
  if (!state.twistStart) { state.twistStart = nodeId; setDebugStatus(`已选择起点 ${nodeLabel(nodeMap().get(nodeId))}，请选择第二个端点。`); drawMap(); return true; }
  if (state.twistStart === nodeId) return false;
  const pair = [state.twistStart, nodeId].sort(); if (!createTwistedLink(pair[0], pair[1])) return false;
  addLog(`曲折密道建立：${nodeLabel(nodeMap().get(pair[0]))} ↔ ${nodeLabel(nodeMap().get(pair[1]))}`, "good"); state.twistStart = null; state.twistMode = false; $("#twistModeButton").classList.remove("active"); setDebugStatus("曲折密道已建立，两个端点互相传送。"); drawMap(); return true;
}
function resolveTwistedPassage(nodeId = state.player) {
  const destination = twistedDestination(nodeId);
  if (!destination) return false;
  const from = nodeId;
  state.player = destination;
  addLog(`曲折密道传送：${nodeLabel(nodeMap().get(from))} → ${nodeLabel(nodeMap().get(destination))}`, "good");
  return destination;
}
function twistedLinkBetween(first, second) { return state.twistedLinks.some(([a, b]) => (a === first && b === second) || (a === second && b === first)); }
function twistedDestination(nodeId) {
  const link = state.twistedLinks.find(([a, b]) => a === nodeId || b === nodeId);
  return link ? (link[0] === nodeId ? link[1] : link[0]) : null;
}
function hunterTargetContext(map, position, player) {
  const pathToPlayer = (from, includeTwisted = true) => hunterPathTowardTarget(from, player, map, includeTwisted);
  return {
    player,
    approachPlayer: pathToPlayer,
    path: pathToPlayer(position),
    pathToPlayer,
    lineDistances: Object.fromEntries(hunterDistances(player, map)),
  };
}
function a4CellsForMap(map) {
  if (!map?.mainMap) return a4BoardCells(map);
  const sideNode = map.nodes.find((node) => node.mapLayer === "ember");
  const sideMap = currentSideConstruction();
  const rowOffset = sideNode ? Number(sideNode.row) - Number(sideNode.localRow) : 0;
  const columnOffset = sideNode ? Number(sideNode.column) - Number(sideNode.localColumn) : Number(map.mainMap.columns) + 1;
  return [
    ...a4BoardCells(map.mainMap),
    ...(sideMap ? a4BoardCells(sideMap, { layer: "ember", rowOffset, columnOffset }) : []),
  ];
}
function buildHunterContext(map, hunter, player = state.player, overrides = {}) {
  const nodes = map.nodes.map((node) => ({ ...node }));
  const edges = map.edges.map(([from, to]) => [from, to]);
  const renderPoints = Object.fromEntries(nodes.map((node) => [node.id, nodePoint(node, map)]));
  const memory = overrides.memory || state.hunterMemory;
  const hazardRows = Number(map.mainMap?.rows ?? map.rows);
  return {
    turn: state.hunterSteps + 1,
    floor: map.floor,
    hazardColumns: Number(map.columns) - Number(Boolean(map.mainMap)),
    hazardRows,
    hazardRowOffset: (Number(map.rows) - hazardRows) / 2,
    ...hunterTargetContext(map, hunter.position, player),
    hunter: hunter.position,
    ap: state.ap,
    apMax: state.apMax || 8,
    memory,
    units: overrides.units || hunterUnitsSnapshot(),
    playerMoved: overrides.playerMoved ?? state.playerMoved,
    playerPath: [...(overrides.playerPath || state.lastPlayerPath)],
    playerMovementNodes: state.activeHunterId === "death-will" && state.activeMapLayer === "treehole"
      ? currentTreeholeConstruction()?.nodes
      : undefined,
    playerItemUse: overrides.playerItemUse ?? state.playerItemUse,
    mimicArtifact: overrides.mimicArtifact ?? state.mimicArtifact,
    artifactWeights: DEFAULT_BEAST_ARTIFACT_WEIGHTS,
    guessFlowerbed: Boolean(state.hunterMemory?.guessFlowerbed),
    farthestNode: state.player ? farthestNode(state.player) : map.start,
    bossPool: HUNTER_DEFINITIONS.map((definition) => definition.id).filter((id) => {
      if (id === "c6") return false;
      const animations = state.assets?.enemies?.[id]?.animations || {};
      return Object.values(animations).some((asset) => /^(?:4|5)[\\/]/.test(String(asset.sourceAsset || "")));
    }),
    nodes,
    ...(hunter.id === "a4" ? { a4Cells: a4CellsForMap(map) } : {}),
    renderPoints,
    lorentzCenter: hunter.id === "lorentz" ? lorentzLaserCenter(map, hunter.position, memory) : null,
    edges,
    twistedLinks: state.twistedLinks.map(([from, to]) => [from, to]),
    mapEffects: [...state.mapEffects],
    playerItems: [...state.playerItems],
    // Most rules derive their budget from beginTurn(). A preview can provide
    // an explicit budget (B-2 uses this for each blink) so that constructing
    // the context does not consume a second random roll.
    moveBudget: Object.prototype.hasOwnProperty.call(overrides, "moveBudget")
      ? overrides.moveBudget
      : undefined
  };
}
function applyHunterCommand(command, map, { restoringSummon = false, existingHazard = false, deferTotemImpact } = {}) {
  if (!command || !command.type) return { moved: false, passage: false };
  const unitId = command.unitId || command.actor || "primary";
  if (!restoringSummon && !existingHazard && ["move", "attack", "effect", "use-item", "transform"].includes(command.type)
    && hunterCounterStun(unitId)) return { moved: false, skipped: true };
  if (command.type === "spawn") {
    const existing = state.hunterUnits.find((unit) => unit.unitId === command.unitId);
    const entering = !existing || existing.alive === false;
    const unit = existing || { unitId: command.unitId, hunterId: command.hunterId || state.activeHunterId, position: command.position || state.hunter, alive: true, role: command.role || "summon", stationary: Boolean(command.stationary), hidden: Boolean(command.hidden), createdTurn: state.hunterSteps };
    if (existing) Object.assign(existing, { position: command.position || existing.position, alive: true, hunterId: command.hunterId || existing.hunterId, role: command.role || existing.role, hidden: Boolean(command.hidden ?? existing.hidden) });
    else state.hunterUnits.push(unit);
    if (unit.hunterId === "a4-pawn") {
      if (entering) a4PawnArrivals.set(unit, null);
      playWangAnimation("a_skill_1", false);
    }
    addLog(command.hidden
      ? "裹骸死士已潜入地图，位置隐藏。"
      : `追猎者单位生成：${command.unitId} · ${nodeLabel(nodeMap(map).get(command.position || state.hunter))}`, "good");
    return { spawned: true };
  }
  if (command.type === "despawn") {
    if (unitId === "primary") state.hunter = null;
    const unit = state.hunterUnits.find((candidate) => candidate.unitId === unitId); if (unit) unit.alive = false;
    // C-3 keeps the disappearing knight visible while its Die clip plays;
    // once this command is applied, the clip has finished and the token can
    // be released immediately instead of lingering until a full redraw.
    delete state.hunterUnitAnimations[unitId];
    delete state.hunterUnitRenderPoints[unitId];
    delete state.hunterUnitFacings[unitId];
    const token = [...(svg?.querySelectorAll?.("[data-hunter-unit]") || [])]
      .find((candidate) => candidate.dataset.hunterUnit === unitId);
    token?.querySelectorAll(".hunter-video").forEach((video) => releaseVideoElement(video));
    token?.remove();
    addLog(`追猎者单位消失：${unitId}`, "warning");
    return { despawned: true };
  }
  if (command.type === "transform") {
    const previousHunterId = state.activeHunterId; state.activeHunterId = command.hunterId || state.activeHunterId;
    state.hunterMemory = { ...state.hunterMemory, transformedFrom: previousHunterId, transformedAt: state.hunterSteps };
    resetHunterVisualState(); populateHunterPicker(); addLog(`追猎者变身：${hunterDisplayName(hunterDefinition(state.activeHunterId))}`, "danger"); drawMap();
    return { transformed: true };
  }
  if (command.type === "pause") {
    state.hunterMemory.pauseUntil = Math.max(Number(state.hunterMemory.pauseUntil || 0), state.hunterSteps + Number(command.turns || 1));
    return { paused: true };
  }
  if (command.type === "use-item") {
    if (command.consume !== false && !command.automatic && !command.mimic) {
      if (command.itemId === "any") state.playerItems.splice(0, 1);
      else if (command.itemId && state.playerItems.includes(command.itemId)) state.playerItems.splice(state.playerItems.indexOf(command.itemId), 1);
      if (command.mirror && command.itemId && command.itemId !== "any") state.playerItems.push(command.itemId);
    }
    // C-7's old tire is a recurring rule effect once AP is at or below half;
    // do not persist a one-time consumed flag between hunter turns.
    if (command.bonus) {
      const bonuses = state.hunterMemory.artifactBonuses || (state.hunterMemory.artifactBonuses = { hope: 0, ingots: 0 });
      if (Number(command.bonus.hope)) {
        bonuses.hope = Number(bonuses.hope || 0) + Number(command.bonus.hope);
        addLog(`追猎者移动效果：希望 +${command.bonus.hope}（模拟累计 ${bonuses.hope}）`, "good");
      }
      if (Number(command.bonus.ingots)) {
        bonuses.ingots = Number(bonuses.ingots || 0) + Number(command.bonus.ingots);
        addLog(`追猎者移动效果：源石锭 +${command.bonus.ingots}（模拟累计 ${bonuses.ingots}）`, "good");
      }
      if (Number(command.bonus.actionPoints)) {
        state.ap = Number(state.ap || 0) + Number(command.bonus.actionPoints);
        state.apMax = Math.max(Number(state.apMax || 0), state.ap);
        addLog(`追猎者移动效果：行动力 +${command.bonus.actionPoints}`, "good");
      }
    }
    const hunterId = unitId === "primary" ? state.activeHunterId : state.hunterUnits.find((unit) => unit.unitId === unitId)?.hunterId;
    const inherentMovement = ["a7", "b7", "c7", "jet"].includes(hunterId);
    if (!inherentMovement && hunterId !== "beast" && !command.gifted && command.itemId && (command.automatic || command.mimic)) {
      state.hunterMemory.activeArtifactByUnit ||= {};
      state.hunterMemory.activeArtifactByUnit[unitId] = command.itemId;
      showHunterArtifactIcon(unitId, command.itemId);
    }
    const bonusText = command.bonus?.hope ? `；希望 +${command.bonus.hope}`
      : command.bonus?.ingots ? `；源石锭 +${command.bonus.ingots}`
        : command.bonus?.actionPoints ? `；行动力 +${command.bonus.actionPoints}` : "";
    addLog(command.gifted ? `玩家交付加工品：${command.itemId || "any"}` : `追猎者使用加工品：${MOVEMENT_ARTIFACTS.find((item) => item.id === command.itemId)?.name || command.itemId || "未知"}${bonusText}`, command.gifted ? "good" : "warning");
    return { item: true };
  }
  if (command.type === "effect" && command.effect === "mechanist-partner-mobile") {
    const unit = state.hunterUnits.find((candidate) => candidate.unitId === "mechanist-partner");
    if (unit) unit.stationary = false;
    return { effect: true };
  }
  if (command.type === "move" && unitId !== "primary" && command.to) {
    const aligned = alignHunterToCommandStart(unitId, command.from);
    const from = aligned.position; if (!from || (command.from && command.from !== from)) return { moved: false, passage: false, skipped: true };
    const unit = state.hunterUnits.find((candidate) => candidate.unitId === unitId); if (!unit || unit.alive === false || unit.stationary) return { moved: false, passage: false, skipped: true };
    if (aligned.teleported && detonateCounterMine(firstMineOnRoute([from]), unitId)) {
      return { moved: true, consumedMove: false, passage: true, stoppedBeforeCommand: true, implicitPortal: { from: aligned.from, to: from } };
    }
    const portalTransition = !command.artifactId && twistedLinkBetween(from, command.to);
    // This is an explicit hunter-selected portal action and consumes its own move.
    // Automatic landing is only performed when a normal road step enters an endpoint.
    const mine = portalTransition ? firstMineOnRoute([command.to]) : mineOnHunterSegment(from, command.to, map);
    const moveTo = mine?.node.id || command.to;
    setUnitPosition(unitId, moveTo); let passage = false; let portal = null;
    resolveMilletField(unitId, { from: portalTransition ? null : from, map });
    const destination = twistedDestination(command.to);
    const stopped = detonateCounterMine(mine, unitId);
    if (!stopped && !portalTransition && destination) {
      setUnitPosition(unitId, destination); passage = true; portal = { from: command.to, to: destination };
      detonateCounterMine(firstMineOnRoute([destination]), unitId);
    }
    else if (portalTransition) { passage = true; portal = { from, to: command.to }; }
    return { moved: true, consumedMove: command.consumeMove !== false, passage: passage || aligned.teleported, portal, unitId, moveTo, implicitPortal: aligned.teleported ? { from: aligned.from, to: command.from } : null };
  }
  if (command.type === "move" && command.to) {
    if (command.mode === "center-symmetry" && state.activeHunterId === "death-will") {
      if (command.from && state.hunter !== command.from) return { moved: false, skipped: true };
      if (!hunterNode(command.to, map)) return { moved: false, skipped: true };
      const mine = mineOnHunterSegment(state.hunter, command.to, map);
      const moveTo = mine?.node.id || command.to;
      const from = state.hunter;
      state.hunter = moveTo;
      if (!detonateCounterMine(mine, unitId)) resolveMilletField(unitId, { from, map });
      const portal = state.hunter !== moveTo ? { from: moveTo, to: state.hunter } : null;
      return { moved: true, consumedMove: true, passage: false, portal, unitId, moveTo };
    }
    // 传送会让后续预生成指令失效，避免按旧路径再次把棋子弹回端点。
    const aligned = alignHunterToCommandStart(unitId, command.from);
    if (!state.hunter || (command.from && command.from !== state.hunter)) return { moved: false, passage: false, skipped: true };
    const from = state.hunter;
    if (aligned.teleported && detonateCounterMine(firstMineOnRoute([from]), unitId)) {
      return { moved: true, consumedMove: false, passage: true, stoppedBeforeCommand: true, implicitPortal: { from: aligned.from, to: from } };
    }
    const portalTransition = !command.artifactId && twistedLinkBetween(from, command.to);
    const mine = portalTransition ? firstMineOnRoute([command.to]) : mineOnHunterSegment(from, command.to, map);
    const moveTo = mine?.node.id || command.to;
    state.hunter = moveTo;
    resolveMilletField(unitId, { from: portalTransition ? null : from, map });
    if (moveTo === command.to && command.convertTo === "shop") {
      const converted = state.hunterMemory.artifactShopNodeIds || (state.hunterMemory.artifactShopNodeIds = []);
      if (!converted.includes(command.to)) converted.push(command.to);
    }
    let passage = portalTransition;
    // A road step onto an endpoint triggers an immediate free landing as part
    // of that paid step. An explicit endpoint-to-pair command is a deliberate
    // transfer action and consumes its own move.
    let portal = null;
    const stopped = detonateCounterMine(mine, unitId);
    if (!stopped && !command.artifactId && !portalTransition && twistedDestination(command.to)) {
      const destination = twistedDestination(command.to); state.hunter = destination; passage = true; portal = { from: command.to, to: destination };
      detonateCounterMine(firstMineOnRoute([destination]), unitId);
      addLog(`追猎者通过曲折密道：${nodeLabel(nodeMap(map).get(command.to))} → ${nodeLabel(nodeMap(map).get(destination))}`, state.hunter === state.player ? "danger" : "good");
    }
    else if (portalTransition) { portal = { from, to: command.to }; }
    if (state.activeHunterId === "c2") state.hunterMemory.visitedNodes = [...new Set([...(state.hunterMemory.visitedNodes || []), from, moveTo, state.hunter])];
    if (state.activeHunterId === "ama10") state.hunterMemory.ama10LastNodeId = from;
    if (Array.isArray(command.effects)) command.effects.forEach((effect) => applyHunterCommand({ type: "effect", ...effect }, map));
    return { moved: true, consumedMove: command.consumeMove !== false, passage: passage || aligned.teleported, portal, unitId, moveTo, implicitPortal: aligned.teleported ? { from: aligned.from, to: command.from } : null };
  }
  if (command.type === "attack") {
    if (state.activeMapLayer === "treehole") return { attack: false };
    if (!command.target || command.target !== pursuitPlayer()) return { attack: false };
    if (command.trigger === "hidden-summon" && !detonateSummonerMine(command.target, map)) return { attack: false };
    if (command.trigger === "black-snake-fire") markBlackSnakeFireballImpact(command.target);
    if (command.facing === -1 || command.facing === 1) {
      if (unitId === "primary") state.hunterFacing = command.facing;
      else state.hunterUnitFacings[unitId] = command.facing;
    }
    if (command.trigger === "a3-artillery-warning") {
      addLog(`“岁”完成${command.side}向城防炮攻击，玩家已离开锁定范围。`, "warning");
      return { attack: true, attackCommand: command, warningOnly: true };
    }
    if (!triggerPursuit(command.trigger || "attack", deferTotemImpact)) {
      if (command.trigger === "ama10-out-of-range") state.hunterMemory.ama10OutOfRangeStreak = 0;
      return { attack: true, attackCommand: command, protected: true };
    }
    if (command.pauseBattle) state.hunterMemory.battlePausedUntil = state.hunterSteps + Number(command.pauseTurns || 1);
    if (command.trigger === "a4-surrounded") {
      state.hunterMemory.a4Triggered = true;
      state.hunterMemory.a4TriggeredTurn = state.hunterSteps;
    }
    updatePlayerPursuitNotice();
    const message = command.trigger === "death-will-proto-contact"
      ? "猎犬proto追上了死志的凝结，视为玩家被追猎。"
      : command.trigger === "ama10-out-of-range"
        ? "追猎触发：玩家连续 2 回合脱离 AMa-10 城防炮范围！"
        : `追猎触发：${hunterDisplayName()} 对玩家发起攻击`;
    addLog(message, "danger");
    return { attack: true, attackCommand: command };
  }
  if (command.type === "effect") {
    if (command.effect === "summoner-reveal") {
      const counts = state.hunterMemory.summonerRevealedCounts || command.counts;
      appendMapEffect({ ...command, counts: { ...counts } });
      return { effect: true };
    }
    if (command.effect === "lorentz-laser") {
      lorentzLaserTransition = {
        fromAngle: Number(command.fromAngle),
        toAngle: Number(command.angle),
        startedAt: performance.now(),
        duration: 900,
      };
      state.hunterMemory.lorentzAngle = Number(command.angle);
      state.hunterMemory.lorentzNodeId = state.hunter;
      state.hunterMemory.lorentzLaserNodeId = command.centerNodeId || state.hunter;
      state.hunterMemory.lorentzLaserActive = Boolean(command.centerNodeId || state.hunter);
      state.hunterMemory.lorentzSweepNodeIds = [...(command.nodeIds || [])];
      state.hunterMemory.lorentzBeamNodeIds = [...(command.beamNodeIds || [])];
    }
    if (command.effect === "a3-lift") {
      state.mapEffects = state.mapEffects.filter((effect) => effect.effect !== "artillery-impact");
      state.hunterMemory.artilleryFired = false;
      state.hunterMemory.artilleryFiredTurn = 0;
      state.hunterMemory.artilleryEnding = false;
      state.hunter = null;
      if (command.resetLock) {
        state.hunterMemory.artilleryTarget = null;
        state.hunterMemory.artilleryDue = 0;
      }
      addLog("“岁”抬起并消失，开始锁定新的落点。", "good");
      return { effect: true };
    }
    if (command.effect === "c4-item-demand") {
      if (state.activeMapLayer === "treehole") return { effect: false };
      state.hunterMemory.itemDemandPending = true;
      addLog("三头犬追上玩家，正在索要一个加工品。", "warning");
      updateC4ItemDemandControls();
      return { effect: true };
    }
    if (command.effect === "b4-challenge-demand") {
      state.hunterMemory.b4ChallengePending = true;
      updateB4ChallengeControls();
      addLog("狂躁异质裂兽追上玩家，等待 16-12 深埋地底常规挑战结果。", "warning");
      return { effect: true };
    }
    if (command.effect === "fang-steal-demand") {
      state.hunterMemory.fangItemDemandPending = true;
      updateFangItemDemandControls();
      addLog("“老尖牙”发动夺取技能，等待玩家确认或拒绝。", "warning");
      return { effect: true };
    }
    if (command.effect === "bolivar-takeoff") {
      state.hunterMemory.bolivarAirborne = true;
      state.hunterMemory.bolivarTakeoffPending = false;
      state.hunter = null;
      addLog("玻利瓦尔完成起飞并离场，首回合范围仅作预警。", "danger");
      return { effect: true, despawned: true };
    }
    if (command.effect === "summon-clear") {
      state.mapEffects = state.mapEffects.filter((effect) => !(effect.effect === "summon"
        && (!command.summonId || effect.summonId === command.summonId)
        && (!command.nodeId || effect.nodeId === command.nodeId)));
      if (command.nodeId && state.hunterMemory.summonNode === command.nodeId) state.hunterMemory.summonNode = null;
      addLog(`召唤物消失：${command.nodeId || command.summonId || "未知位置"}`, "good");
      return { effect: true, cleared: true };
    }
    if (command.effect === "hunter-sleep") state.hunterMemory.sleepUntil = Math.max(Number(state.hunterMemory.sleepUntil || 0), Number(command.until || state.hunterSteps + Number(command.turns || 0)));
    if (command.effect === "c3-enrage") {
      state.hunterMemory.enraged = true;
      state.hunterMemory.enragedUnit = command.unitId;
    }
    if (command.effect === "summon") state.hunterMemory.summonNode = command.nodeId;
    if (command.effect === "b6-peace") state.hunterMemory.peaceUntil = Number(command.until || state.hunterSteps + Number(command.turns || 2));
    if (command.effect === "b6-transform") {
      if (command.nodeId && nodeMap(map).has(command.nodeId)) state.hunter = command.nodeId;
      state.hunterMemory.enraged = true;
      // The transformation itself is not a pursuit trigger.  Keep a small
      // pending flag until the Start clip has finished and the post-transform
      // attack (if any) has been resolved.  The readout uses this to avoid
      // showing a caught state while the unit is still transforming.
      state.hunterMemory.b6TransformPending = true;
      return { effect: true, spawned: true };
    }
    if (command.effect === "floor-lock") state.hunterMemory.floorLock = command;
    if (command.effect === "flame-mark") state.hunterMemory.burnedNodes = [...new Set(command.nodeIds || [])];
    if (command.effect === "kingdom") {
      state.hunterMemory.kingdomNodes = [...new Set(command.nodeIds || [])];
      state.hunterMemory.kingdomCenter = command.centerNodeId;
    }
    if (command.effect === "fang-horn-stalled") addLog("老尖牙的鸣笛范围内没有作战节点，暂时停留原地。", "warning");
    if (command.effect === "a4-placement-unavailable") {
      const message = "「望」本回合没有可放置“瑕”的相邻空地。";
      setDebugStatus(message);
      addLog(message, "warning");
      return { effect: true };
    }
    if (command.effect === "contact-countdown") state.hunterMemory.contactUntil = state.hunterSteps + Number(command.turns || 3);
    if (command.effect === "artillery-impact") {
      state.mapEffects = state.mapEffects.filter((effect) => effect.effect !== "artillery-lock");
    }
    if (command.effect === "artillery-lock" || command.effect === "artillery-impact" || command.effect === "bolivar-lock") state.hunterMemory[command.effect] = command;
    if (command.effect === "bolivar-warning") {
      state.hunterMemory.ultimateWarningRadius = Number(command.radius || 0);
      state.hunterMemory.ultimateWarningNodeIds = [...(command.nodeIds || [])];
    }
    if (command.effect === "bolivar-seal") {
      state.hunterMemory.ultimateSealedRadius = Number(command.radius ?? -1);
      state.hunterMemory.ultimateSealedNodeIds = [...(command.nodeIds || [])];
      const previous = state.mapEffects.find((effect) => effect.effect === "bolivar-seal" && effect.nodeId === command.nodeId);
      const arrivals = new Map(amiyaSealArrivals.get(previous));
      const earlierNodes = new Set(previous?.nodeIds || []);
      const now = performance.now();
      for (const nodeId of command.nodeIds || []) if (!earlierNodes.has(nodeId)) arrivals.set(nodeId, now);
      amiyaSealArrivals.set(appendMapEffect(command), arrivals);
      return { effect: true };
    }
    if (command.effect === "floor-lock") {
      const previous = state.mapEffects.find((effect) => effect.effect === "floor-lock");
      const earlierColumns = new Set(previous?.columns);
      const arrivals = new Map(amiyaSealArrivals.get(previous));
      const now = performance.now();
      for (const column of command.columns || []) {
        if (!earlierColumns.has(column)) arrivals.set(Number(column), now);
      }
      const effect = appendMapEffect(command);
      amiyaSealArrivals.set(effect, arrivals);
      const playerNode = nodeMap(map).get(pursuitPlayer());
      if (floorLockCovers(effect, playerNode) && !floorLockCovers(previous, playerNode)
        && !state.hunterMemory.pursuitTriggered && triggerPursuit("floor-lock")) {
        updatePlayerPursuitNotice();
        addLog(`玩家脚下的节点 ${nodeLabel(playerNode)} 被封印，触发追猎。`, "danger");
      }
    } else if (command.effect === "black-snake-fire") {
      const previous = state.mapEffects.find((effect) => effect?.effect === command.effect);
      startBlackSnakeFireballMotion(previous, appendMapEffect(command));
    } else if (command.effect === "terminal-wave") {
      const previous = state.mapEffects.find((effect) => effect?.effect === command.effect);
      const effect = appendMapEffect(command);
      const positions = new Map((previous?.lanes || []).map(({ id, position }) => [id, Number(position)]));
      const rowOffsets = new Map();
      for (const { id, position } of effect.lanes || []) {
        const row = Number(position);
        const offset = positions.has(id) ? positions.get(id) - row : -.28;
        // A lane already resting on this row takes priority if another merges into it.
        rowOffsets.set(row, Math.max(rowOffsets.get(row) ?? -Infinity, offset));
      }
      if (rowOffsets.size) terminalWaveMotions.set(effect, { rowOffsets });
    } else {
      const effect = appendMapEffect(command);
      if (effect.effect === "mechanist-star" && effect.active) mechanistStarBursts.set(effect, null);
      if (command.effect === "summon" && command.summonId === "b6-summon" && !restoringSummon) {
        b6TearArrivals.set(effect, null);
      }
    }
    addLog(`地图效果：${command.effect || "特殊效果"}`, "danger");
    return { effect: true };
  }
  return {};
}
function initializeHunterUnits(map = currentConstruction()) {
  state.hunterUnits = [];
  if (!state.hunter) return;
  const hunter = createHunter(state.activeHunterId, state.hunter);
  hunter.steps = state.hunterSteps;
  const context = buildHunterContext(map, hunter, state.player, { playerMoved: false, playerPath: [] });
  const commands = typeof hunter.spawnUnits === "function" ? hunter.spawnUnits(context) : [];
  commands.filter((command) => command?.type === "spawn").forEach((command) => applyHunterCommand(command, map));
  if (commands.some((command) => command?.type === "spawn")) {
    state.hunterMemory.spawned = true;
  }
  if (Number(map?.floor) === 6 && state.activeHunterId === "proto") {
    const fixedPositions = availableProtoSpawnNodes(map);
    const distances = hunterDistances(state.player, map);
    const fallbackPositions = [...(map.nodes || [])]
      .filter((node) => node.id !== state.hunter && node.id !== state.player)
      .sort((a, b) => Number(distances.get(b.id) || 0) - Number(distances.get(a.id) || 0))
      .map((node) => node.id);
    const preferredPositions = fixedPositions[0] === state.hunter ? fixedPositions.slice(1) : [];
    const positions = [...new Set([...preferredPositions, ...fallbackPositions])].slice(0, 2);
    positions.forEach((position, index) => state.hunterUnits.push({
      unitId: `proto-${index + 2}`, hunterId: "proto", position, alive: true, role: "fixed-floor-six",
    }));
    state.hunterMemory.fixedFloorSix = true;
  }
}
function initializeHunterPreparationUnits(map = currentConstruction()) {
  state.hunterUnits = [];
  if (state.floor === 1 || !map?.nodes?.length) return;
  const samplePosition = map.nodes.find((node) => node.id !== state.player)?.id || map.start;
  const hunter = createHunter(state.activeHunterId, samplePosition);
  const memory = freshHunterMemory(samplePosition);
  const context = buildHunterContext(map, hunter, state.player, { memory, units: [], playerMoved: false, playerPath: [] });
  context.hunter = samplePosition;
  const commands = typeof hunter.spawnUnits === "function" ? hunter.spawnUnits(context) : [];
  state.hunterMemory = memory;
  state.hunterUnits = commands.filter((command) => command?.type === "spawn").map((command) => ({
    unitId: command.unitId,
    hunterId: command.hunterId || state.activeHunterId,
    position: null,
    alive: true,
    role: command.role || "summon",
    hidden: Boolean(command.hidden),
    stationary: Boolean(command.stationary),
  }));
  if (commands.some((command) => command?.type === "spawn")) state.hunterMemory.spawned = true;
  if (Number(map.floor) === 6 && state.activeHunterId === "proto") {
    state.hunterUnits = [2, 3].map((number) => ({ unitId: `proto-${number}`, hunterId: "proto", position: null, alive: true, role: "fixed-floor-six" }));
    state.hunterMemory.fixedFloorSix = true;
  }
}
function updatePlayerPursuitNotice() {
  const notice = $("#playerPursuitNotice");
  let source = "";
  if (state.floor !== 1) {
    if (state.activeMapLayer === "ember" && sideRuntime()?.pursuitTriggered) source = "余径猎犬";
    else if (state.hunterMemory.pursuitTriggered) source = hunterDisplayName();
  }
  const message = source ? `已被追猎 · ${source}` : "";
  if (notice.textContent !== message) notice.textContent = message;
}
function updateMapSelectionPrompt() {
  const placement = $("#hunterPlacementPrompt");
  const choosingDeployment = state.hunterPlacementMode
    || Boolean(state.hunterPreparation && state.preparationSelectedUnitId);
  const choosingMove = !state.hunterPreparation && state.hunterMoveMode;
  let prompt = "";
  if (fullyManualControl() && !state.hunterPreparation) prompt = "拖动角色或追猎者到指定节点";
  else if (state.hunterPlacementMode) prompt = "请选择追猎者落点（Esc 取消）";
  else if (choosingDeployment) prompt = state.activeHunterId === "s"
    ? "点击地图放置侵入式调用"
    : "点击地图节点部署所选棋子";
  else if (state.hunterPreparation && state.activeHunterId === "s" && state.hunterMemory.sAutoPlacement) {
    prompt = "侵入式调用已部署在地图外侧";
  }
  else if (choosingMove) prompt = "请选择追猎者的移动目标（Esc 取消）";
  else if (state.areaSelectMode) prompt = "请选择实托邦中心（出生节点除外）";
  else if (state.dragType) prompt = `请选择空节点放置「${markerLabel(state.dragType)}」`;
  else if (state.twistMode) prompt = state.twistStart ? "请选择曲折密道的第二个端点" : "请选择曲折密道的第一个端点";
  if (placement.textContent !== prompt) placement.textContent = prompt;
  placement.toggleAttribute("data-hunter-input", Boolean(prompt) && (state.hunterPreparation || !fullyManualControl())
    && (choosingDeployment || choosingMove));
}
function updateReadout() {
  svg.classList.toggle("follow-bounce-actors", followBounce.actors);
  svg.classList.toggle("follow-bounce-nodes", followBounce.nodes);
  mapViewport.classList.toggle("follow-bounce-map-ui", followBounce.mapUi);
  $("#mapStage").classList.toggle("follow-bounce-map-ui", followBounce.mapUi);
  const phase = `${-(performance.now() % 525)}ms`;
  svg.style.setProperty("--follow-bounce-delay", phase);
  mapViewport.style.setProperty("--follow-bounce-delay", phase);
  $("#mapStage").style.setProperty("--follow-bounce-delay", phase);
  syncCounterMap();
  syncHunterCounterMarkers();
  updatePlayerPursuitNotice();
  updateMapSelectionPrompt();
  const artilleryWarning = state.mapEffects.find((effect) => effect.effect === "artillery-lock");
  svg.querySelectorAll('[data-effect="artillery-lock"]').forEach((layer) => {
    layer.classList.toggle("is-imminent", Boolean(artilleryWarning && Number(artilleryWarning.dueTurn) - state.hunterSteps <= 1));
  });
  updateKingdomPlayerNodeControls();
  const map = currentConstruction(); const nodes = nodeMap(map); const player = nodes.get(state.player); if (!player) return;
  const profile = activeHunter();
  const noHunter = state.floor === 1;
  const name = noHunter ? "本层没有追猎者" : hunterDisplayName(profile);
  const description = noHunter ? (state.hunterCopy?.ui?.safeDescription || "第一层为安全层") : hunterDescription(profile);
  const round = $("#hunterRound");
  const intrusiveRound = !noHunter && state.activeHunterId === "s";
  $("#hunterRoundLabel").hidden = intrusiveRound;
  round.setAttribute("aria-label", intrusiveRound ? "侵入式调用" : "回合数");
  round.textContent = noHunter ? "—" : intrusiveRound ? "♢" : String(state.hunterSteps);
  $("#hunterName").textContent = name;
  $("#hunterRule").textContent = description;
  const hunterSelect = $("#hunterSelect");
  if (hunterSelect) hunterSelect.value = profile.id;
  $("#mapHunterName").textContent = name;
  $("#mapHunterAvatars").innerHTML = noHunter ? "" : hunterAvatarMarkup(profile);
  $("#mapHunterDescription").textContent = description;
  const hunterKey = `${state.floor}:${noHunter ? "safe" : profile.id}:${name}`;
  if (lastRenderedHunterKey !== null && lastRenderedHunterKey !== hunterKey && !intrusiveCallRevealed() && isRhineUiStyle(uiStylePreference)) {
    triggerHunterRedactionReveal();
  }
  lastRenderedHunterKey = hunterKey;

  updateHunterPreparationUi();
  updateBeastArtifactControls();
  updateTerminalStatusPill();
  syncPursuitAlertUi();
  if (state.activeHunterId === "b6" && !state.hunterMemory.enraged) {
    const remaining = Math.max(0, Number(state.hunterMemory.summonUntil || 0) - state.hunterSteps);
    svg.querySelectorAll(".b6-tear-label").forEach((label) => {
      label.textContent = `还剩${remaining}回合`;
    });
  }
}
function updateUndoControl() {
  const button = $("#undoButton");
  const busy = mapActionInProgress();
  if (button) { button.disabled = busy || state.undoStack.length === 0; button.title = busy ? "动画结算中，完成后可撤销" : state.undoStack.length ? "撤销最近一次已完成的玩家移动或追猎者行动" : "尚无可撤销的移动"; }
  const redoButton = $("#redoButton"); if (redoButton) { redoButton.disabled = busy || state.redoStack.length === 0; redoButton.title = busy ? "动画结算中，完成后可重做" : state.redoStack.length ? "重做刚刚撤销的移动" : "没有可重做的移动"; }
}
function movementSnapshot() {
  const captureLayer = (map, runtime) => runtime && {
    mapKey: mapLayerKey(map),
    player: runtime.player, hunter: runtime.hunter, steps: runtime.steps, counterTurns: runtime.counterTurns,
    entryBridge: runtime.entryBridge, pursuitTriggered: runtime.pursuitTriggered, animation: runtime.animation,
  };
  return { player: state.player, hunter: state.hunter, selectedHunterArtifact: state.selectedHunterArtifact, playerItemUse: state.playerItemUse,
    counterVisit: state.counterVisit, countermeasures: structuredClone(state.countermeasures),
    counterSPursuit: state.sPursuit && {
      ...structuredClone(state.sPursuit), lastFrameAt: 0,
      countdownEndsAt: Math.max(0, state.sPursuit.countdownEndsAt - performance.now()),
    },
    activeMapLayer: state.activeMapLayer, sideVisible: state.sideVisible, treeholeVisible: state.treeholeVisible,
    sideRuntime: captureLayer(currentSideConstruction(), sideRuntime()), treeholeRuntime: captureLayer(currentTreeholeConstruction(), treeholeRuntime()),
    playerMoved: state.playerMoved, lastPlayerPath: [...state.lastPlayerPath], hunterUnits: JSON.parse(JSON.stringify(state.hunterUnits)), hunterMemory: JSON.parse(JSON.stringify(state.hunterMemory)), hunterFacing: state.hunterFacing, hunterUnitFacings: { ...state.hunterUnitFacings }, hunterUnitAnimations: { ...state.hunterUnitAnimations }, hunterSteps: state.hunterSteps, c2PlayerSteps: state.c2PlayerSteps, pendingHunterAdvances: state.pendingHunterAdvances, hunterPhase: state.hunterPhase, hunterMode: state.hunterMode, manualHunterTurn: state.manualHunterTurn, mimicArtifact: state.mimicArtifact, ap: state.ap, mapEffects: JSON.parse(JSON.stringify(state.mapEffects)), playerItems: [...state.playerItems], artifactUsesRemaining: { ...state.artifactUsesRemaining } };
}
function restoreCounterSnapshot(snapshot) {
  pendingTotemImpact = null;
  cancelCounterWaterAim();
  counterMineEffects.clear();
  counterYuEffects.clear();
  counterPlacementEffects.clear();
  clearTotemActivation();
  if (snapshot.counterVisit !== state.counterVisit || !snapshot.countermeasures) return;
  state.countermeasures = snapshot.countermeasures;
  state.counterSlot = null;
  state.counterPlacement = false;
  state.counterMessage = "";
  if (state.activeHunterId === "s") {
    stopSPursuitCountdown();
    state.sPursuit = snapshot.counterSPursuit || null;
    restorePursuitClock(state.sPursuit, performance.now());
    if (state.sPursuit?.status === "countdown" && !fullyManualControl()) playSPursuitCountdown(state.sPursuit);
  }
  const side = currentSideConstruction();
  const tree = currentTreeholeConstruction();
  if (side && snapshot.sideRuntime?.mapKey === mapLayerKey(side)) Object.assign(sideRuntime(side), snapshot.sideRuntime);
  if (tree && snapshot.treeholeRuntime?.mapKey === mapLayerKey(tree)) Object.assign(treeholeRuntime(tree), snapshot.treeholeRuntime);
  state.activeMapLayer = snapshot.activeMapLayer === "ember" ? "ember" : "main";
  state.sideVisible = state.sideDisplayOverride ?? snapshot.sideVisible;
  if (!state.sideVisible && state.activeMapLayer === "ember") state.activeMapLayer = "main";
  state.treeholeVisible = snapshot.treeholeVisible;
  populateConstructionPicker();
}
function completeManualHunterTurn() {
  if (state.hunterControlMode !== "manual" && !mimicMovePending()) return;
  state.manualHunterTurn = "player";
  state.hunterMoveMode = false;
  state.hunterMoveUnitId = "primary";
  state.hunterMoveReachable = [];
}
function updateTurnIndicator() {
  updateCounterControls();
  updateEmberAlignmentControls();
  const indicator = $("#turnIndicator");
  const manual = state.hunterControlMode === "manual";
  const fullManual = fullyManualControl();
  const safeFloor = state.floor === 1;
  const mode = state.hunterControlMode || "auto";
  const select = $("#hunterControlMode");
  if (select.value !== mode) select.value = mode;
  const menuMode = $("#hunterControlMenuMode");
  const modeLabel = HUNTER_CONTROL_LABELS[mode];
  if (menuMode.textContent !== modeLabel) menuMode.textContent = modeLabel;
  if ($("#manualHunterActions")) $("#manualHunterActions").hidden = safeFloor || !manual || state.hunterPreparation || !state.hunterStarted
    || state.activeHunterId === "beast" || (state.activeHunterId === "a8" && (state.pendingArtifactChoice || state.hunterMemory.artifactTurnReady));
  const busy = mapActionInProgress() || Boolean(state.pendingArtifactChoice);
  const hunterTurn = (manual || mimicMovePending()) && state.manualHunterTurn === "hunter";
  const a4ArtifactCard = $("#a4PlayerArtifactCard");
  const a4ArtifactCheck = $("#a4PlayerArtifactUsed");
  a4ArtifactCard.hidden = fullManual || state.activeHunterId !== "a4" || !state.hunterStarted || state.hunterPreparation;
  a4ArtifactCheck.disabled = busy || hunterTurn || a4ArtifactCard.hidden
    || (state.activeMapLayer === "ember" && Boolean(sideRuntime()?.hunterAnimating));
  if (a4ArtifactCard.hidden) a4ArtifactCheck.checked = false;
  const skip = $("#skipPlayerTurn");
  skip.hidden = fullManual || state.hunterPreparation || (!safeFloor && !state.hunterStarted);
  skip.disabled = !canSkipPlayerTurn() || (state.ap < 1 && state.activeHunterId !== "b9" && !hunterCounterStun("player"));
  svg.classList.toggle("can-skip-player-turn", !skip.hidden && !skip.disabled);
  const skipHunter = $("#skipHunterTurn");
  skipHunter.hidden = skip.hidden || safeFloor || state.activeHunterId === "s";
  skipHunter.disabled = !canSkipHunterTurn();
  const mimicActions = $("#mimicArtifactMoveActions");
  const mimicArtifact = MOVEMENT_ARTIFACTS.find((item) => item.id === state.selectedHunterArtifact);
  mimicActions.hidden = fullManual || !mimicMovePending() || !state.hunterMemory.artifactTurnReady || !mimicArtifact;
  if (!mimicActions.hidden) {
    $("#mimicArtifactStatus").textContent = "拟态机械 · " + mimicArtifact.name;
    $("#mimicArtifactManualMove").hidden = mimicArtifact.id === "m07";
    $("#mimicArtifactManualMove").disabled = busy;
    $("#mimicArtifactManualMove").textContent = state.hunterMoveMode ? "取消选点" : "手动移动";
    $("#mimicArtifactAutoMove").disabled = busy;
    $("#mimicArtifactAutoMove").textContent = mimicArtifact.id === "m07" ? "随机传送" : "自动移动";
  }
  mimicActions.querySelector(".artifact-choice-actions").toggleAttribute("data-hunter-input",
    !mimicActions.hidden && !busy && !state.hunterMoveMode);
  let message;
  if (fullManual && !state.hunterPreparation) message = safeFloor ? "完全手动 · 拖动角色到节点" : "完全手动 · 拖动角色或追猎者到节点";
  else if (isPursuitActive()) message = "追猎已触发 · 本层结束";
  else if (beastDrawInProgress()) message = "熔火蜗正在抽取本回合行动";
  else if (state.moving) message = "玩家移动中…";
  else if (state.hunterAnimating || state.pendingHunterAdvances > 0) message = "追猎者行动中…";
  else if (state.pendingArtifactChoice?.kind === "mimic") message = "等待报告玩家使用的加工品";
  else if (state.hunterMemory.b4ChallengePending) message = "等待确认挑战结果";
  else if (state.pendingArtifactChoice) message = "等待确认加工品";
  else if (hunterTurn) message = "轮到追猎者行动";
  else {
    const direction = tonguePlayerDirection();
    message = direction ? `喉舌丝线要求位移包含向${THREAD_DIRECTION_LABELS[direction]}的分量`
      : state.activeHunterId === "b9" && state.countermeasures.instinctTarget ? "喉舌正被本能的召唤吸引"
        : "轮到玩家行动";
  }
  if (indicator.textContent !== message) indicator.textContent = message;
  indicator.dataset.turn = isPursuitActive() ? "pursuit" : (hunterTurn ? "hunter" : "player");

  const advanceButton = $("#advanceButton");
  if (advanceButton) {
    const label = advanceButton.querySelector("span");
    if (label) label.textContent = manual && !hunterTurn ? "等待追猎者回合" : manual ? "按追猎规则行动一次" : "按追猎规则推进";
    advanceButton.hidden = fullManual;
    advanceButton.disabled = fullManual || safeFloor || busy || (manual && !hunterTurn);
  }
  const advanceMenu = $("#advanceButtonMenu");
  if (advanceMenu) {
    advanceMenu.hidden = fullManual;
    advanceMenu.disabled = fullManual || safeFloor || busy || (manual && !hunterTurn);
    advanceMenu.textContent = manual && !hunterTurn ? "等待追猎者回合" : "手动推进追猎者";
  }
  const autoMoveButton = $("#manualHunterAutoButton");
  if (autoMoveButton) {
    autoMoveButton.hidden = !manual;
    autoMoveButton.disabled = busy || !hunterTurn || state.hunterPreparation || !state.hunterStarted || Boolean(state.pendingArtifactChoice);
    autoMoveButton.textContent = hunterTurn ? "按规则自动选点" : "等待追猎者回合";
    autoMoveButton.toggleAttribute("data-hunter-input", !autoMoveButton.disabled && !state.hunterMoveMode && state.activeHunterId !== "beast");
  }
  const actionStatus = $("#manualHunterActionStatus");
  if (actionStatus) {
    const movable = hunterUnitsSnapshot().some((unit) => unit.hunterId !== "a4-pawn");
    actionStatus.textContent = !hunterTurn ? "等待玩家完成行动"
      : movable ? "直接点击地图选择目标，或按规则行动" : "本回合可按规则行动";
  }
}
function skipCurrentPlayerTurn() {
  if (!canSkipPlayerTurn()) return false;
  if (skipPlayerMineStun()) return true;
  return waitAtCurrentNode(undefined, { explicitSkip: true });
}
function skipCurrentHunterTurn() {
  if (!canSkipHunterTurn()) return;
  recordUndo();
  state.hunterMoveMode = false;
  state.hunterMoveReachable = [];
  advanceHunter({ force: true, skipMovement: true });
}
function cancelPlayerMotion() {
  if (state.playerMotionFrame !== null) window.cancelAnimationFrame(state.playerMotionFrame);
  state.playerMotionFrame = null;
  svg?.querySelector("[data-player-token]")?.classList.remove("is-teleporting");
}
function animatePlayerTrajectory(token, points, durations, teleportSegments = [], onfinish = () => {}) {
  cancelPlayerMotion();
  if (!token || !Array.isArray(points) || points.length < 2) { onfinish(); return; }
  const { sample, totalDuration } = createMapTrajectory(points, durations, teleportSegments);
  const startedAt = performance.now();
  const frame = (now) => {
    if (!state.moving) { state.playerMotionFrame = null; return; }
    if (!token.isConnected) token = svg.querySelector("[data-player-token]") || token;
    const { point: { x, y }, teleporting, dx } = sample(now - startedAt);
    token.setAttribute("transform", `translate(${x.toFixed(3)} ${y.toFixed(3)})`);
    token.classList.toggle("is-teleporting", teleporting);
    updateThreadControlLine();
    updateSPursuitLine();
    if (Math.abs(dx) > .01) {
      state.operatorFacing = dx < 0 ? -1 : 1;
      token.querySelectorAll(".operator-video").forEach((video) => video.classList.toggle("operator-facing-left", state.operatorFacing < 0));
    }
    if (now - startedAt < totalDuration) state.playerMotionFrame = window.requestAnimationFrame(frame);
    else { state.playerMotionFrame = null; token.setAttribute("transform", `translate(${points.at(-1).x.toFixed(3)} ${points.at(-1).y.toFixed(3)})`); token.classList.remove("is-teleporting"); onfinish(); }
  };
  state.playerMotionFrame = window.requestAnimationFrame(frame);
}
function animatePlayerToken(token, dx, dy, duration, onfinish) {
  animatePlayerTrajectory(token, [{ x: 0, y: 0 }, { x: dx, y: dy }], [duration], [], onfinish);
}
function playHunterSequence(sequence, onfinish) {
  window.clearTimeout(state.hunterAnimationTimer); state.hunterAnimationTimer = null;
  const queue = [...sequence];
  const next = () => {
    const step = queue.shift();
    if (!step) { onfinish(); return; }
    const unitId = step.unitId || "primary";
    if (!hunterUnitDefinition(unitId)?.animations?.[step.animation]) {
      // Hunters without dedicated media still keep the CSS fallback effect on
      // screen for the declared duration, so companion units do not appear to
      // teleport or attack without feedback.
      const fallbackCycle = Math.max(80, Number(step.duration) || 320);
      const fallbackRepeat = Math.max(1, Math.floor(Number(step.repeat) || 1));
      state.hunterAnimationTimer = window.setTimeout(next, fallbackCycle * fallbackRepeat);
      return;
    }
    if (step.waitForEnd || hunterUnitDefinition(unitId)?.animations?.[step.animation]?.playToEnd) {
      // Retiring units must remain visible through their complete clip,
      // including decode time; their declared duration is only a fallback.
      playHunterUnitSequenceIndependent([step], next);
      return;
    }
    if (step.unitId) setHunterUnitAnimation(step.unitId, step.animation);
    else setHunterAnimation(step.animation);
    const playbackRate = Number.isFinite(Number(step.playbackRate)) && Number(step.playbackRate) > 0
      ? Number(step.playbackRate)
      : hunterPlaybackRateForUnit(unitId);
    const repeat = Math.max(1, Math.floor(Number(step.repeat) || 1));
    const cycleDuration = Math.max(80, Math.round((Number(step.duration) || 1000) / playbackRate));
    let remaining = repeat;
    const playCycle = () => {
      const videos = [...svg.querySelectorAll(".hunter-video")].filter((video) =>
        (video.dataset.unitId || video.closest("[data-hunter-unit]")?.dataset.hunterUnit || "primary") === unitId);
      // Prefer the pending cross-fade video, then the requested animation, and
      // finally the active video. The latter fallback matters on the second
      // repeat because a revealed cross-fade element may retain the cloned
      // source's old data-animation attribute.
      const video = videos.find((candidate) => candidate.classList.contains("hunter-video-next"))
        || videos.find((candidate) => candidate.dataset.animation === step.animation)
        || videos.find((candidate) => candidate.classList.contains("hunter-video-active"))
        || videos[0];
      if (video) {
        video.loop = false;
        video.playbackRate = playbackRate;
        try { video.currentTime = 0; } catch { /* metadata may still be loading */ }
        video.play?.().catch(() => {});
      }
      state.hunterAnimationTimer = window.setTimeout(() => {
        remaining -= 1;
        if (remaining > 0) playCycle();
        else next();
      }, cycleDuration);
    };
    playCycle();
  };
  next();
}
function playHunterUnitSequence(sequence, onfinish) {
  window.clearTimeout(state.hunterAnimationTimer); state.hunterAnimationTimer = null;
  const sequenceToken = state.hunterAnimationSequenceToken + 1;
  state.hunterAnimationSequenceToken = sequenceToken;
  const queue = [...sequence];
  const next = () => {
    if (sequenceToken !== state.hunterAnimationSequenceToken) return;
    const step = queue.shift();
    if (!step) { onfinish(); return; }
    const unitId = step.unitId || "primary";
    if (!hunterUnitDefinition(unitId)?.animations?.[step.animation]) {
      state.hunterAnimationTimer = window.setTimeout(next, Math.max(80, Number(step.duration) || 320));
      return;
    }
    setHunterUnitAnimation(unitId, step.animation);
    window.requestAnimationFrame(() => {
      if (sequenceToken !== state.hunterAnimationSequenceToken) return;
      const videos = [...svg.querySelectorAll(".hunter-video")].filter((video) =>
        (video.dataset.unitId || video.closest("[data-hunter-unit]")?.dataset.hunterUnit || "primary") === unitId
        && video.dataset.animation === step.animation);
      const video = videos.find((candidate) => candidate.classList.contains("hunter-video-next"))
        || videos.find((candidate) => candidate.classList.contains("hunter-video-active"))
        || videos[0];
      let finished = false;
      const finishStep = () => {
        if (finished || sequenceToken !== state.hunterAnimationSequenceToken) return;
        finished = true;
        window.clearTimeout(state.hunterAnimationTimer); state.hunterAnimationTimer = null;
        video?.removeEventListener("ended", finishStep);
        next();
      };
      if (video) {
        video.loop = false;
        video.addEventListener("ended", finishStep, { once: true });
        try { video.currentTime = 0; } catch { /* metadata may still be loading */ }
        video.play?.().catch(() => {});
      }
      // WEBM exports do not always publish container duration metadata. The
      // ended event is authoritative; this timeout is only a safety net for a
      // decoder that never emits it.
      state.hunterAnimationTimer = window.setTimeout(finishStep, Math.max(5000, Number(step.duration) || 0));
    });
  };
  next();
}
// Per-unit runner: it does not use the shared hunter animation timer/token.
// Multi-hunter clips can therefore progress independently.
function attackImpactStep(unitId, animation, onEndCue) {
  if (!onEndCue) return {};
  return {
    onEndCue,
    cueAtSeconds: hunterUnitDefinition(unitId)?.animations?.[animation]?.hitAtSeconds,
    cueAtProgress: .5,
  };
}

function playHunterUnitSequenceIndependent(sequence, onfinish = () => {}) {
  const queue = [...sequence];
  const sequenceToken = state.hunterAnimationSequenceToken;
  const next = () => {
    // A hunter switch/reset may happen while a media callback is pending.
    // Stale A-2 callbacks must not change the newly rendered unit or hide its
    // video after the reset.
    if (sequenceToken !== state.hunterAnimationSequenceToken) return;
    const step = queue.shift();
    if (!step) { onfinish(); return; }
    const unitId = step.unitId || "primary";
    const playbackRate = Number.isFinite(Number(step.playbackRate)) && Number(step.playbackRate) > 0 ? Number(step.playbackRate) : 1;
    const repeat = Math.max(1, Math.floor(Number(step.repeat) || 1));
    const duration = Math.max(80, Math.round((Number(step.duration) || 1000) / playbackRate));
    const minimumDuration = Math.max(0, Math.round(Number(step.minDuration) || 0));
    const requestedVideo = step.unitId ? setHunterUnitAnimation(unitId, step.animation) : null;
    if (!step.unitId) setHunterAnimation(step.animation);
    if (step.offMap) drawMap();
    const videos = [...svg.querySelectorAll(".hunter-video")].filter((video) =>
      (video.dataset.unitId || video.closest("[data-hunter-unit]")?.dataset.hunterUnit || "primary") === unitId);
    // Include the hidden cross-fade target: setHunterUnitAnimation may have
    // just installed the requested clip there while the previous clip remains
    // visible. Listening on the old element would make an ended callback fire
    // for the wrong animation (or never fire at all).
    const matchingVideo = videos.find((candidate) => candidate.dataset.animation === step.animation);
    const video = (step.offMap ? $("#offMapHunterDisplay .offmap-example-video") : null) || requestedVideo || matchingVideo
      || (step.cueAtProgress ? null : videos.find((candidate) => candidate.classList.contains("hunter-video-active")) || videos[0]);
    if (!video) {
      window.setTimeout(() => {
        if (sequenceToken !== state.hunterAnimationSequenceToken) return;
        if (step.cueAtProgress) step.onEndCue();
        next();
      }, Math.max(duration * repeat, minimumDuration));
      return;
    }

    // A fixed 1000ms estimate can cut A-2's non-looping skill_end clips in
    // half (the yellow king's export is about 2.46s). Let the media's actual
    // ended event advance the sequence; the watchdog only handles broken or
    // stalled decoders and is deliberately longer than normal clip durations.
    let completedPlays = 0;
    let finished = false;
    let ended = false;
    let watchdog = null;
    let minimumTimer = null;
    let cueFrame = 0;
    let cuePlayed = false;
    const playEndCue = () => {
      if (cuePlayed || sequenceToken !== state.hunterAnimationSequenceToken) return;
      cuePlayed = true;
      step.onEndCue?.();
    };
    const watchEndCue = () => {
      if (sequenceToken !== state.hunterAnimationSequenceToken) return;
      const cue = step.cueAtSeconds ?? (Number.isFinite(step.endCueLeadSeconds)
        ? video.duration - step.endCueLeadSeconds : video.duration * step.cueAtProgress);
      const reachedCue = Number.isFinite(cue)
        && !video.seeking && !video.classList.contains("hunter-video-next") && video.currentTime >= cue;
      if (reachedCue) playEndCue();
      else cueFrame = window.requestAnimationFrame(watchEndCue);
    };
    const cleanup = () => {
      if (watchdog !== null) window.clearTimeout(watchdog);
      if (minimumTimer !== null) window.clearTimeout(minimumTimer);
      if (cueFrame) window.cancelAnimationFrame(cueFrame);
      video.removeEventListener("ended", handleEnded);
      video.removeEventListener("error", handleError);
    };
    const finish = () => {
      if (finished) return;
      finished = true;
      cleanup();
      if (step.onEndCue) playEndCue();
      next();
    };
    const finishWhenAllowed = () => {
      if (!ended || completedPlays < repeat) return;
      const elapsed = performance.now() - startedAt;
      const remaining = Math.max(0, minimumDuration - elapsed);
      if (remaining > 0) {
        if (minimumTimer === null) minimumTimer = window.setTimeout(() => {
          minimumTimer = null;
          finishWhenAllowed();
        }, remaining);
        return;
      }
      finish();
    };
    const handleEnded = () => {
      completedPlays += 1;
      ended = completedPlays >= repeat;
      if (ended) { finishWhenAllowed(); return; }
      try { video.currentTime = 0; } catch { /* media may be between source switches */ }
      video.play?.().catch(() => finish());
    };
    const handleError = () => {
      // Decode errors still honor the phase floor; never let an error event
      // turn into an immediate movement transition that masks skill_end.
      if (watchdog !== null) window.clearTimeout(watchdog);
      watchdog = window.setTimeout(finish, Math.max(duration, minimumDuration));
    };
    video.addEventListener("ended", handleEnded);
    video.addEventListener("error", handleError, { once: true });
    video.playbackRate = playbackRate;
    video.loop = false;
    try { video.currentTime = 0; } catch { /* metadata may still be loading */ }
    if (step.onEndCue) cueFrame = window.requestAnimationFrame(watchEndCue);
    const mediaDuration = Number(video.duration);
    const startedAt = performance.now();
    const expectedMediaMs = Number.isFinite(mediaDuration) && mediaDuration > 0
      ? Math.ceil((mediaDuration * 1000 * repeat) / playbackRate) + 2000
      : 8000;
    watchdog = window.setTimeout(finish, Math.max(expectedMediaMs, duration * repeat, minimumDuration + 1500));
    video.play?.().catch(() => {
      if (watchdog !== null) window.clearTimeout(watchdog);
      watchdog = window.setTimeout(finish, Math.max(duration, minimumDuration));
    });
  };
  next();
}
function playHunterUnitSequencesParallel(sequences, onfinish = () => {}) {
  const active = sequences.filter((sequence) => sequence?.length);
  if (!active.length) { onfinish(); return; }
  let remaining = active.length;
  active.forEach((sequence) => playHunterUnitSequenceIndependent(sequence, () => {
    remaining -= 1;
    if (!remaining) onfinish();
  }));
}
function playHunterLandingMine(unitId, point) {
  const mine = pendingCounterMineEffects.findIndex((effect) =>
    effect.unitId === unitId && pointDistance(effect.entry.pointAt(effect.entry.node), point) < .5);
  if (mine !== -1) playCounterMine(pendingCounterMineEffects.splice(mine, 1)[0].entry);
}
function animateCressonTeleport({ points, onLanding }, onfinish) {
  const setPoint = (point) => {
    state.hunterRenderPoint = point;
    const token = svg.querySelector('[data-hunter-unit="primary"]');
    token?.setAttribute("transform", "translate(" + point.x + " " + point.y + ")");
  };
  setPoint(points[0]);
  playHunterUnitSequenceIndependent([{ unitId: "primary", animation: "begin", duration: 700 }], () => {
    const destination = points.at(-1);
    setPoint(destination);
    playHunterLandingMine("primary", destination);
    onLanding?.();
    playHunterUnitSequenceIndependent([{ unitId: "primary", animation: "end", duration: 700 }], () => {
      delete state.hunterUnitAnimations.primary;
      state.hunterRenderPoint = null;
      onfinish();
    });
  });
}
function animateHunterTrajectories(trajectories, animation, onfinish, options = {}) {
  const independent = Boolean(options.independent);
  const leaveAfterimages = state.activeHunterId === "a1" && !state.hunterPreparation
    && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!independent && state.hunterMotionFrame !== null) window.cancelAnimationFrame(state.hunterMotionFrame);
  const segmentMs = hunterMoveDuration();
  const active = trajectories.filter((trajectory) => trajectory?.points?.length > 1).map((trajectory) => {
    const teleports = new Set(trajectory.teleports || []);
    const durations = trajectory.points.slice(1).map((_, index) => teleports.has(index) ? HUNTER_PORTAL_MS : segmentMs);
    const motion = createMapTrajectory(trajectory.points, durations, teleports);
    const selector = trajectory.unitId === "primary"
      ? '[data-hunter-unit="primary"]'
      : `[data-hunter-unit="${CSS.escape(trajectory.unitId)}"]`;
    return { ...trajectory, ...motion, selector, token: svg.querySelector(selector) };
  });
  if (!active.length) { onfinish(); return; }
  if (state.activeHunterId === "b5" && active.length === 1 && active[0].unitId === "primary") {
    animateCressonTeleport(active[0], onfinish);
    return;
  }
  active.forEach(({ unitId, points, token }) => {
    movingHunterUnits.add(unitId);
    token?.classList.add("is-moving");
    if (unitId === "primary") state.hunterRenderPoint = { ...points[0] };
    else state.hunterUnitRenderPoints[unitId] = { ...points[0] };
    const clip = typeof animation === "string" ? animation : animation?.[unitId];
    setHunterUnitAnimation(unitId, clip || "move", { restart: true });
  });
  const sequenceToken = state.hunterAnimationSequenceToken;
  const startedAt = performance.now();
  const frame = (now) => {
    if (sequenceToken !== state.hunterAnimationSequenceToken) return;
    const elapsed = Math.max(0, now - startedAt); let complete = true;
    active.forEach((trajectory) => {
      if (trajectory.finished) return;
      const { unitId, totalDuration } = trajectory;
      const trail = leaveAfterimages && unitId === "primary";
      const token = trajectory.token?.isConnected ? trajectory.token : svg.querySelector(trajectory.selector);
      trajectory.token = token;
      token?.classList.add("is-moving");
      const sampled = trajectory.sample(elapsed);
      const point = sampled.point;
      if (unitId === "primary") {
        const previousPoint = state.hunterRenderPoint;
        if (previousPoint && point.x !== previousPoint.x) state.hunterFacing = point.x < previousPoint.x ? -1 : 1;
        state.hunterRenderPoint = point;
        token?.setAttribute("transform", `translate(${point.x.toFixed(3)} ${point.y.toFixed(3)})`);
        if (state.activeHunterId === "lorentz") updateLorentzLaserPosition(point);
        token?.classList.toggle("is-teleporting", sampled.teleporting);
        token?.querySelectorAll(".hunter-video").forEach((video) => video.classList.toggle("hunter-facing-left", hunterFacingForUnit("primary") < 0));
        const last = trajectory.lastAfterimage;
        if (trail && elapsed < totalDuration && !sampled.teleporting
          && (!last || (now - last.at >= 55 && pointDistance(point, last.point) >= 12))
          && woodsplitAfterimages.capture(svg, woodsplitAfterimageMapKey(), token)) {
          trajectory.lastAfterimage = { at: now, point };
        }
      } else {
        const previousPoint = state.hunterUnitRenderPoints[unitId];
        if (previousPoint && point.x !== previousPoint.x) state.hunterUnitFacings[unitId] = point.x < previousPoint.x ? -1 : 1;
        state.hunterUnitRenderPoints[unitId] = point;
        token?.setAttribute("transform", `translate(${point.x.toFixed(3)} ${point.y.toFixed(3)})`);
        token?.classList.toggle("is-teleporting", sampled.teleporting);
        token?.querySelectorAll(".hunter-video").forEach((video) => video.classList.toggle("hunter-facing-left", hunterFacingForUnit(unitId) < 0));
      }
      if (elapsed < totalDuration) {
        complete = false;
        return;
      }
      trajectory.finished = true;
      movingHunterUnits.delete(unitId);
      token?.classList.remove("is-moving", "is-teleporting");
      if (unitId === "primary") state.hunterRenderPoint = null;
      else delete state.hunterUnitRenderPoints[unitId];
      const restingClip = hunterRestAnimationForUnit(unitId);
      if (state.hunterUnitAnimations[unitId] !== restingClip) {
        token?.querySelectorAll(".hunter-video").forEach((video) => video.pause());
      }
      setHunterUnitAnimation(unitId, restingClip);
      if (unitId === "primary") state.hunterAnimation = restingClip;
      delete state.hunterUnitAnimations[unitId];
      if (pendingCounterMineEffects.length) playHunterLandingMine(unitId, point);
    });
    updateThreadControlLine();
    if (!complete) {
      const nextFrame = window.requestAnimationFrame(frame);
      if (!independent) state.hunterMotionFrame = nextFrame;
    }
    else {
      if (!independent) state.hunterMotionFrame = null;
      onfinish();
    }
  };
  const firstFrame = window.requestAnimationFrame(frame);
  if (!independent) state.hunterMotionFrame = firstFrame;
}
function animateHunterTrajectory(points, animation, onfinish) {
  animateHunterTrajectories([{ unitId: "primary", points }], animation, onfinish);
}
function sliceHunterTrajectory(trajectory, start = 0, end = undefined) {
  const points = trajectory.points.slice(start, end);
  const limit = end === undefined ? trajectory.points.length - 1 : end - 1;
  const teleports = (trajectory.teleports || [])
    .filter((index) => index >= start && index < limit)
    .map((index) => index - start);
  return { ...trajectory, points, teleports };
}
function splitHunterTrajectoryAfterMoves(trajectory, moveCount) {
  const teleports = new Set(trajectory.teleports || []); let moves = 0;
  for (let index = 0; index < trajectory.points.length - 1; index += 1) {
    if (teleports.has(index)) continue;
    moves += 1;
    if (moves !== moveCount) continue;
    let splitIndex = index + 1;
    while (teleports.has(splitIndex)) splitIndex += 1;
    return {
      before: sliceHunterTrajectory(trajectory, 0, splitIndex + 1),
      after: sliceHunterTrajectory(trajectory, splitIndex)
    };
  }
  return null;
}
function a2SkillAnimation(unitId, phase) {
  if (unitId === "a2-second") return `skill_2_${phase}`;
  return phase === "begin" ? "skill_begin" : phase === "end" ? "skill_end" : "skill_loop";
}
function a2SkillEndMinimumDuration(unitId) {
  // `ended` is emitted at the actual media end. Adding a floor longer than
  // the clip leaves the last decoded frame frozen and makes the kings look
  // stuck. Keep this hook for callers/API compatibility, but do not add an
  // artificial tail delay.
  void unitId;
  return 0;
}
function startA2OpeningAnimation() {
  if (state.activeHunterId !== "a2") return;
  const memory = state.hunterMemory || {};
  if (!memory.a2OpeningPending || memory.a2OpeningStarted || !memory.activeUnit) return;
  memory.a2OpeningPending = false;
  memory.a2OpeningStarted = true;
  const unitId = memory.activeUnit;
  const begin = a2SkillAnimation(unitId, "begin");
  const loop = a2SkillAnimation(unitId, "loop");
  state.hunterAnimating = true;
  setHunterUnitAnimation(unitId, begin);
  drawMap();
  playHunterUnitSequence([{ unitId, animation: begin, duration: 1000 }], () => {
    setHunterUnitAnimation(unitId, loop);
    state.hunterAnimating = false;
    drawMap();
  });
}
function advanceA2Hunter({ map, nodes, hunter, context, movementContext = context, onSettled }) {
  const plan = hunter.planTurn(context, movementContext);
  const finishTurn = () => {
    state.hunterAnimating = false;
    state.countermeasures.instinctTarget = null;
    completeManualHunterTurn();
    onSettled?.();
    drawMap();
  };
  const endStep = plan.find((command) => command.type === "animation" && command.phase === "end");
  const idleStep = plan.find((command) => command.type === "animation" && command.phase === "idle");
  const holdStep = plan.find((command) => command.type === "animation" && command.phase === "hold");
  const beginStep = plan.find((command) => command.type === "animation" && command.phase === "begin");
  const loopStep = plan.find((command) => command.type === "animation" && command.phase === "loop");
  if (!holdStep && (!beginStep || !loopStep)) {
    finishTurn();
    return;
  }
  const canAim = () => !hunterCounterStun(beginStep.unitId);
  const warning = plan.find((command) => command.type === "warning");
  const showWarning = () => {
    const activeWarning = canAim() ? warning : null;
    state.hunterMemory.a2RangeCenter = activeWarning?.rangeCenter || null;
    state.hunterMemory.a2RangeNodeIds = activeWarning?.rangeNodeIds || [];
    state.hunterMemory.a2RangeVisible = Boolean(activeWarning);
    state.hunterMemory.a2RangeUnitId = activeWarning?.unitId || null;
    if (activeWarning) {
      const attacker = warning.unitId === "a2-second" ? "黄王" : "红王";
      const center = warning.unitId === "a2-second" ? "红王" : "黄王";
      addLog(`双王炮击预警：${attacker}锁定${center}附近${warning.rangeNodeIds.length}格`, "warning");
    }
    setHunterUnitAnimation(loopStep.unitId, canAim() ? loopStep.animation : "idle");
    finishTurn();
  };
  const finishAim = () => {
    if (holdStep) {
      setHunterUnitAnimation(holdStep.unitId, "idle");
      finishTurn();
      return;
    }
    if (!canAim()) { showWarning(); return; }
    setHunterUnitAnimation(beginStep.unitId, beginStep.animation);
    playHunterUnitSequenceIndependent([{ unitId: beginStep.unitId, animation: beginStep.animation, duration: 1000 }], showWarning);
  };
  if (!endStep) {
    state.hunterAnimating = true;
    const openingMoves = plan.filter((command) => command.type === "move");
    const openingTrajectory = [];
    openingMoves.forEach((command) => {
      const unitId = command.unitId || command.actor || "primary";
      const from = unitPosition(unitId);
      const result = applyHunterCommand(command, map);
      const after = unitPosition(unitId) || command.to;
      if (!result.moved || !from || !after || from === after) return;
      const fromNode = nodes.get(from);
      if (!fromNode) return;
      const trajectory = { unitId, points: [nodePoint(fromNode, map)], teleports: [] };
      if (result.implicitPortal) {
        const landing = nodes.get(result.implicitPortal.to);
        if (landing) {
          trajectory.teleports.push(trajectory.points.length - 1);
          trajectory.points.push(nodePoint(landing, map));
        }
      }
      const commandNode = !result.stoppedBeforeCommand && nodes.get(result.moveTo ?? command.to);
      if (commandNode) {
        const segmentIndex = trajectory.points.length - 1;
        trajectory.points.push(nodePoint(commandNode, map));
        if (result.portal?.from === from && result.portal?.to === command.to) trajectory.teleports.push(segmentIndex);
      }
      if (result.portal && after !== command.to) {
        const landing = nodes.get(after);
        if (landing) {
          trajectory.teleports.push(trajectory.points.length - 1);
          trajectory.points.push(nodePoint(landing, map));
        }
      }
      if (trajectory.points.length > 1) openingTrajectory.push(trajectory);
    });
    if (openingTrajectory[0]?.unitId === "primary") state.hunterRenderPoint = { ...openingTrajectory[0].points[0] };
    else if (openingTrajectory[0]) state.hunterUnitRenderPoints[openingTrajectory[0].unitId] = { ...openingTrajectory[0].points[0] };
    drawMap();
    if (openingTrajectory.length) animateHunterTrajectories(openingTrajectory, { [(holdStep || beginStep).unitId]: "move" }, finishAim);
    else finishAim();
    return;
  }
  const hit = plan.find((command) => command.type === "attack");
  const moveCommands = plan.filter((command) => command.type === "move");
  state.hunterAnimating = true;
  const canStrike = !hunterCounterStun(endStep.unitId);
  const visual = canStrike && state.hunterMemory.a2RangeVisible && state.hunterMemory.a2RangeCenter ? {
    token: state.hunterAnimationSequenceToken,
    map: currentConstruction().id,
    center: state.hunterMemory.a2RangeCenter,
    unitId: endStep.unitId,
    phase: "idle"
  } : null;
  a2SlamVisual = visual;
  state.hunterMemory.a2RangeVisible = false;
  setHunterUnitAnimation(endStep.unitId, canStrike ? endStep.animation : "idle");
  drawMap();
  // A-2 has two actors. Their media timelines are independent: skill_end on
  // one king must not block the other king's move/attack animation. Logical
  // positions are settled up front, while each visual trajectory owns its
  // own RAF and completion callback.
  let skillFinished = !canStrike;
  let movementFinished = false;
  let settled = false;
  let movementStarted = false;
  let startMovement = () => {};
  const settleWhenReady = () => {
    if (settled || !skillFinished || !movementFinished) return;
    settled = true;
    if (idleStep) {
      setHunterUnitAnimation(idleStep.unitId, idleStep.animation);
      drawMap();
    }
    moveCommands.forEach((command) => setHunterUnitAnimation(command.unitId || command.actor || "primary", "idle"));
    finishAim();
  };
  const resolveImpact = () => {
    playA2Impact(visual);
    if (hit) {
      state.hunterMemory.lastAttackOrigin = unitPosition(endStep.unitId);
      state.hunterMemory.lastAttackTarget = hit.target;
      applyHunterCommand(hit, map);
      drawMap();
    }
  };
  if (canStrike) playHunterUnitSequenceIndependent([{
    unitId: endStep.unitId,
    animation: endStep.animation,
    duration: 1000,
    minDuration: a2SkillEndMinimumDuration(endStep.unitId),
    endCueLeadSeconds: A2_SLAM_LEAD_SECONDS,
    onEndCue: resolveImpact,
    cueAtProgress: .5,
  }], () => {
    state.hunterMemory.lastAttackOrigin = unitPosition(endStep.unitId);
    state.hunterMemory.lastAttackTarget = hit?.target || null;
    skillFinished = true;
    settleWhenReady();
  });

  // Resolve the rule commands immediately after the skill clip is scheduled,
  // while its media is still playing.  This keeps state deterministic while
  // allowing the companion movement animation to run concurrently.
  {
    const trajectories = new Map();
    const ensureTrajectory = (unitId, position) => {
      if (!position) return null;
      if (!trajectories.has(unitId)) trajectories.set(unitId, { unitId, points: [hunterPointAt(position, map)] });
      return trajectories.get(unitId);
    };
    state.hunterUnits.filter((unit) => unit?.alive !== false && unit.position).forEach((unit) => {
      if (!trajectories.has(unit.unitId)) ensureTrajectory(unit.unitId, unit.position);
    });
    if (state.hunter) ensureTrajectory("primary", state.hunter);
    moveCommands.forEach((command) => {
      const unitId = command.unitId || command.actor || "primary";
      const from = unitPosition(unitId);
      const result = applyHunterCommand(command, map);
      if (!result.moved) return;
      const trajectory = ensureTrajectory(unitId, from || unitPosition(unitId));
      if (!trajectory) return;
      const commandPoint = !result.stoppedBeforeCommand && nodes.get(result.moveTo ?? command.to);
      if (result.implicitPortal) {
        const landingPoint = nodes.get(result.implicitPortal.to);
        if (landingPoint) {
          const segmentIndex = trajectory.points.length - 1;
          trajectory.points.push(nodePoint(landingPoint, map));
          trajectory.teleports = [...(trajectory.teleports || []), segmentIndex];
        }
      }
      if (commandPoint) {
        const segmentIndex = trajectory.points.length - 1;
        trajectory.points.push(nodePoint(commandPoint, map));
        if (result.portal?.from === from && result.portal?.to === command.to) {
          trajectory.teleports = [...(trajectory.teleports || []), segmentIndex];
        }
      }
      const after = unitPosition(unitId);
      if (result.portal && after && after !== command.to) {
        const segmentIndex = trajectory.points.length - 1;
        trajectory.points.push(nodePoint(nodes.get(after), map));
        trajectory.teleports = [...(trajectory.teleports || []), segmentIndex];
      }
    });
    state.playerItemUse = null;
    state.playerMoved = false;
    state.hunterMemory.guessFlowerbed = false;
    const animationMap = Object.fromEntries([...trajectories.values()]
      .filter((trajectory) => trajectory.points.length > 1)
      .map((trajectory) => [trajectory.unitId, "move"]));
    for (const trajectory of trajectories.values()) {
      if (trajectory.points.length < 2) continue;
      if (trajectory.unitId === "primary") state.hunterRenderPoint = { ...trajectory.points[0] };
      else state.hunterUnitRenderPoints[trajectory.unitId] = { ...trajectory.points[0] };
    }
    drawMap();
    startMovement = () => {
      if (movementStarted) return;
      movementStarted = true;
      const movingTrajectories = [...trajectories.values()].filter((trajectory) => trajectory.points.length > 1);
      if (!movingTrajectories.length) {
        movementFinished = true;
        settleWhenReady();
        return;
      }
      let remaining = movingTrajectories.length;
      const finishUnit = () => {
        remaining -= 1;
        if (remaining <= 0) {
          movementFinished = true;
          settleWhenReady();
        }
      };
      movingTrajectories.forEach((trajectory) => {
        const unitId = trajectory.unitId;
        animateHunterTrajectories([trajectory], { [unitId]: animationMap[unitId] || "move" }, finishUnit, { independent: true });
      });
    };
    // Start movement immediately. Completion is joined only at the phase
    // boundary, so one king never waits for the other's clip to begin.
    startMovement();
  }
}
function undoLastMove() {
  if (mapActionInProgress()) { addLog("本回合动画仍在结算，完成后才能撤销。", "danger"); return; }
  closeNodeContextMenu();
  const snapshot = state.undoStack.pop();
  if (!snapshot) { updateUndoControl(); return; }
  const clearMimicChoice = state.pendingArtifactChoice?.kind === "mimic";
  hideCounterDraw();
  state.redoStack.push(movementSnapshot());
  if (clearMimicChoice) cancelArtifactChoice();
  restoreCounterSnapshot(snapshot);
  state.player = snapshot.player; state.hunter = snapshot.hunter; state.hunterUnits = structuredClone(snapshot.hunterUnits || []); state.hunterMemory = structuredClone(snapshot.hunterMemory || {}); state.hunterFacing = snapshot.hunterFacing ?? 1; state.hunterUnitFacings = { ...(snapshot.hunterUnitFacings || {}) }; state.hunterUnitAnimations = { ...(snapshot.hunterUnitAnimations || {}) }; state.hunterSteps = snapshot.hunterSteps; state.c2PlayerSteps = snapshot.c2PlayerSteps || 0; state.pendingHunterAdvances = snapshot.pendingHunterAdvances || 0; state.hunterPhase = snapshot.hunterPhase || 1; state.hunterMode = snapshot.hunterMode || "01"; state.manualHunterTurn = snapshot.manualHunterTurn || "player"; state.mimicArtifact = snapshot.mimicArtifact || ""; state.selectedHunterArtifact = snapshot.selectedHunterArtifact || ""; state.playerItemUse = snapshot.playerItemUse || null; state.playerMoved = Boolean(snapshot.playerMoved); state.lastPlayerPath = [...(snapshot.lastPlayerPath || [])]; state.hunterMoveMode = false; state.hunterMoveUnitId = "primary"; state.ap = snapshot.ap; state.mapEffects = structuredClone(snapshot.mapEffects || []); state.playerItems = [...(snapshot.playerItems || [])]; state.artifactUsesRemaining = { ...(snapshot.artifactUsesRemaining || {}) };
  stopHunterPreviewBlink(); state.hoverPreviewCache = null; state.hoverPreviewNode = null; state.hoverPreviewPath = []; state.hoverPreviewUnits = []; state.hunterUnitRenderPoints = {};
  cancelOperatorSpecialAction(); setOperatorAnimation("relax");
  updateB4ChallengeControls(); updateC4ItemDemandControls(); updateFangItemDemandControls();
  syncPursuitAlertUi({ allowFlash: false });
   addLog("已撤销上一步玩家移动或追猎者行动。", "good"); drawMap();
}
function redoLastMove() {
  if (mapActionInProgress()) { addLog("本回合动画仍在结算，完成后才能重做。", "danger"); return; }
  closeNodeContextMenu();
  const snapshot = state.redoStack.pop(); if (!snapshot) { updateUndoControl(); return; }
  const clearMimicChoice = state.pendingArtifactChoice?.kind === "mimic";
  state.undoStack.push(movementSnapshot());
  if (clearMimicChoice) cancelArtifactChoice();
  restoreCounterSnapshot(snapshot);
  state.player = snapshot.player; state.hunter = snapshot.hunter; state.hunterUnits = structuredClone(snapshot.hunterUnits || []); state.hunterMemory = structuredClone(snapshot.hunterMemory || {}); state.hunterFacing = snapshot.hunterFacing ?? 1; state.hunterUnitFacings = { ...(snapshot.hunterUnitFacings || {}) }; state.hunterUnitAnimations = { ...(snapshot.hunterUnitAnimations || {}) }; state.hunterSteps = snapshot.hunterSteps; state.c2PlayerSteps = snapshot.c2PlayerSteps || 0; state.pendingHunterAdvances = snapshot.pendingHunterAdvances || 0; state.hunterPhase = snapshot.hunterPhase || 1; state.hunterMode = snapshot.hunterMode || "01"; state.manualHunterTurn = snapshot.manualHunterTurn || "player"; state.mimicArtifact = snapshot.mimicArtifact || ""; state.selectedHunterArtifact = snapshot.selectedHunterArtifact || ""; state.playerItemUse = snapshot.playerItemUse || null; state.playerMoved = Boolean(snapshot.playerMoved); state.lastPlayerPath = [...(snapshot.lastPlayerPath || [])]; state.hunterMoveMode = false; state.hunterMoveUnitId = "primary"; state.ap = snapshot.ap; state.mapEffects = structuredClone(snapshot.mapEffects || []); state.playerItems = [...(snapshot.playerItems || [])]; state.artifactUsesRemaining = { ...(snapshot.artifactUsesRemaining || {}) };
  stopHunterPreviewBlink(); state.hoverPreviewCache = null; state.hoverPreviewNode = null; state.hoverPreviewPath = []; state.hoverPreviewUnits = []; state.hunterUnitRenderPoints = {};
  updateB4ChallengeControls(); updateC4ItemDemandControls(); updateFangItemDemandControls();
  syncPursuitAlertUi({ allowFlash: false });
   cancelOperatorSpecialAction(); setOperatorAnimation("relax"); addLog("已重做上一步移动或追猎者行动。", "good"); drawMap();
}
function populateHunterPicker() {
  const select = $("#hunterSelect");
  if (select) {
    select.replaceChildren(...hunterRosterGroups().map(({ title, hunters }) => {
      const group = document.createElement("optgroup");
      group.label = title;
      group.append(...hunters.map((profile) => new Option(hunterDisplayName(profile), profile.id)));
      return group;
    }));
    select.value = state.activeHunterId;
  }
  if ($("#hunterPickerDialog").open) renderHunterRoster();
  updateHunterSpeedControl();
}
function hunterRosterGroups(profiles = HUNTER_DEFINITIONS) {
  const listed = new Set();
  const groups = [2, 3, 4, 5, 6].flatMap((floor) => {
    const hunters = profiles.filter(({ id }) => hunterAllowedForFloor(id, state.hunterRates, floor));
    if (!hunters.length) return [];
    hunters.forEach(({ id }) => listed.add(id));
    return [{ floor, title: `第 ${ROMAN[floor - 1]} 层${floor === 6 ? " · 固定猎犬" : ""}`, hunters }];
  });
  const others = profiles.filter(({ id }) => !listed.has(id));
  if (others.length) groups.push({ floor: null, title: "其他追猎者", hunters: others });
  return groups;
}
function renderHunterRoster() {
  const query = $("#hunterRosterSearch").value.trim().toLowerCase();
  const matches = HUNTER_DEFINITIONS.filter((profile) =>
    hunterDisplayName(profile).toLowerCase().includes(query) || profile.id.toLowerCase().includes(query));
  $("#hunterRosterCount").textContent = matches.length ? `${matches.length} 名追猎者` : "没有符合搜索条件的追猎者。";
  $("#hunterSelectMenu").replaceChildren(...hunterRosterGroups(matches).map(({ floor, title, hunters }) => {
    const section = document.createElement("section");
    section.className = "hunter-roster-group";
    section.dataset.rosterFloor = floor ?? "other";
    const heading = document.createElement("h3");
    heading.textContent = title;
    const list = document.createElement("ul");
    list.className = "hunter-roster-list";
    list.append(...hunters.map((profile) => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.hunterChoice = profile.id;
      button.textContent = hunterDisplayName(profile);
      button.setAttribute("aria-pressed", String(profile.id === state.activeHunterId));
      item.append(button);
      return item;
    }));
    section.append(heading, list);
    return section;
  }));
}
function openHunterPicker() {
  const dialog = $("#hunterPickerDialog");
  if (dialog.open) return;
  $("#hunterRosterSearch").value = "";
  renderHunterRoster();
  dialog.showModal();
  dialog.scrollTop = 0;
}
function hunterRarity(definition) {
  const group = String(definition?.code || "").split("-")[0].toUpperCase();
  return definition?.grade || ({ S: "S", A: "A", B: "B", C: "C" })[group] || "C";
}
function gachaDisabledHunterIds() {
  const ids = [
    ...(Array.isArray(state.gacha.config?.disabledHunterIds) ? state.gacha.config.disabledHunterIds : []),
    ...(Array.isArray(state.hunterRates?.disabledHunterIds) ? state.hunterRates.disabledHunterIds : [])
  ];
  return new Set(ids.map((id) => String(id || "").trim().toLowerCase()).filter(Boolean));
}
function isGachaHunterAvailable(definition) {
  if (!definition || definition.pendingName) return false;
  return !gachaDisabledHunterIds().has(String(definition.id || "").trim().toLowerCase());
}
function chooseHunterForFloor(floor = state.floor) {
  const pool = HUNTER_DEFINITIONS.filter(isGachaHunterAvailable);
  const special = rollIntrusiveCall(gachaFloorPool(floor));
  return special ? { definition: special, rarity: hunterRarity(special) }
    : rollHunterForFloor(pool.filter((hunter) => hunter.id !== "s"), state.hunterRates, floor);
}
function preselectedGachaHunter(pool, floor = state.floor) {
  const lock = state.gacha.preselectedHunter;
  return lock?.floor === Number(floor)
    ? pool.find((hunter) => hunter.id === lock.id)
    : null;
}
function chooseUniformHunterForFloor(floor = state.floor) {
  const pool = gachaFloorPool(floor);
  const regular = pool.filter((hunter) => hunter.id !== "s");
  if (!regular.length) return null;
  const definition = preselectedGachaHunter(gachaRecruitmentPool(floor), floor) || rollIntrusiveCall(pool)
    || regular[Math.floor(Math.random() * regular.length)];
  return { definition, rarity: hunterRarity(definition) };
}
function cloneLiveHunterSnapshot() {
  return {
    hunterPreparation: state.hunterPreparation,
    hunterStarted: state.hunterStarted,
    hunterRevealed: hunterPreparationRevealed(),
    activeHunterId: state.activeHunterId,
    hunter: state.hunter,
    hunterUnits: structuredClone(state.hunterUnits || []),
    hunterMemory: structuredClone(state.hunterMemory || {}),
    hunterSteps: state.hunterSteps,
    hunterPhase: state.hunterPhase,
    hunterMode: state.hunterMode,
    hunterFacing: state.hunterFacing,
    hunterUnitFacings: { ...(state.hunterUnitFacings || {}) },
    hunterUnitAnimations: { ...(state.hunterUnitAnimations || {}) },
    c2PlayerSteps: state.c2PlayerSteps,
    pendingHunterAdvances: state.pendingHunterAdvances
  };
}
function restoreLiveHunterSnapshot(snapshot, map, { sameConstruction = false } = {}) {
  if (!snapshot || !map) return false;
  const floor = Number(map.floor);
  const hasPreparationState = typeof snapshot.hunterPreparation === "boolean" && typeof snapshot.hunterStarted === "boolean";
  state.hunterPreparation = floor !== 1 && (!hasPreparationState || snapshot.hunterPreparation);
  state.hunterStarted = floor === 1 || (hasPreparationState && snapshot.hunterStarted);
  const knownHunter = HUNTER_DEFINITIONS.some((hunter) => hunter.id === snapshot.activeHunterId);
  const validHunter = (knownHunter || !DEMO_EDITION)
    && (hunterAllowedForFloor(snapshot.activeHunterId, state.hunterRates, floor)
      || (sameConstruction && floor !== 1 && knownHunter));
  if (validHunter && (snapshot.hunterRevealed ?? Boolean(snapshot.hunterStarted || snapshot.hunter))) {
    state.gacha.revealedFloors.add(floor);
  }
  state.activeHunterId = validHunter ? snapshot.activeHunterId : "proto";
  if (!validHunter && floor !== 1 && floor !== 6) {
    const draw = chooseHunterForFloor(floor);
    state.activeHunterId = draw?.definition?.id || "proto";
  }
  const savedPosition = nodeMap(map).has(snapshot.hunter)
    || (state.activeHunterId === "death-will" && deathWillVirtualNode(snapshot.hunter))
    || (sameConstruction && currentSideConstruction()?.nodes.some((node) => node.id === snapshot.hunter));
  state.hunter = sameConstruction && validHunter
    ? (savedPosition ? snapshot.hunter : null)
    : state.hunterPreparation
    ? (snapshot.hunter && nodeMap(map).has(snapshot.hunter) ? snapshot.hunter : null)
    : validHunter && snapshot.hunter && nodeMap(map).has(snapshot.hunter)
      ? snapshot.hunter : (floor === 1 ? null : hunterSpawnPosition(state.activeHunterId, map));
  state.hunterUnits = validHunter ? structuredClone(snapshot.hunterUnits || []) : [];
  state.hunterMemory = validHunter ? structuredClone(snapshot.hunterMemory || freshHunterMemory(state.hunter)) : freshHunterMemory(state.hunter);
  if (state.hunterPreparation && !(sameConstruction && validHunter && hasPreparationState)) {
    state.hunter = null;
    state.hunterUnits = [];
    state.hunterMemory = {};
  }
  resetHunterVisualState();
  state.hunterSteps = validHunter && (hasPreparationState || !state.hunterPreparation) ? Number(snapshot.hunterSteps || 0) : 0;
  state.hunterPhase = validHunter ? Number(snapshot.hunterPhase || 1) : 1;
  state.hunterMode = validHunter ? snapshot.hunterMode || "01" : "01";
  state.hunterFacing = validHunter && Number(snapshot.hunterFacing) < 0 ? -1 : 1;
  state.hunterUnitFacings = validHunter ? { ...(snapshot.hunterUnitFacings || {}) } : {};
  state.hunterUnitAnimations = validHunter ? { ...(snapshot.hunterUnitAnimations || {}) } : {};
  state.c2PlayerSteps = validHunter ? Number(snapshot.c2PlayerSteps || 0) : 0;
  state.pendingHunterAdvances = validHunter ? Number(snapshot.pendingHunterAdvances || 0) : 0;
  populateHunterPicker();
  return true;
}
function cloneFloorSession(map = currentConstruction()) {
  if (!map) return null;
  return structuredClone({
    constructionId: map.id,
    player: state.player,
    activeMapLayer: state.activeMapLayer,
    hunterPreparation: state.hunterPreparation,
    hunterStarted: state.hunterStarted,
    liveHunter: cloneLiveHunterSnapshot(),
    ap: state.ap,
    apMax: state.apMax,
    selectedHunterArtifact: state.selectedHunterArtifact,
    playerItemUse: state.playerItemUse,
    playerMoved: state.playerMoved,
    lastPlayerPath: state.lastPlayerPath,
    preparationSelectedUnitId: state.preparationSelectedUnitId,
    fangDraft: state.pendingArtifactChoice?.kind === "hunter-steal"
      ? { id: state.pendingArtifactChoice.selectedArtifactId, uses: $("#artifactChoiceUses").value } : null,
    sPursuit: state.sPursuit && {
      ...state.sPursuit,
      lastFrameAt: 0,
      countdownEndsAt: Math.max(0, state.sPursuit.countdownEndsAt - performance.now()),
    },
    playerItems: state.playerItems || [],
    artifactUsesRemaining: { ...state.artifactUsesRemaining },
    mimicArtifact: state.mimicArtifact || "",
    markers: (state.markers || []).filter((marker) => marker.constructionId === map.id),
    twistedLinks: state.twistedLinks || [],
    mapEffects: state.mapEffects || [],
    areaEffect: state.areaEffect || {},
    sideVisible: Boolean(state.sideVisible),
    treeholeVisible: Boolean(state.treeholeVisible),
    hunterPortalSettled: state.hunterPortalSettled || {},
    manualHunterTurn: state.manualHunterTurn || "player",
  });
}
function restoreFloorSession(snapshot, map) {
  if (!snapshot || !map) return false;
  restoreLiveHunterSnapshot(snapshot.liveHunter, map, { sameConstruction: true });
  const hasPreparationState = typeof snapshot.hunterPreparation === "boolean" && typeof snapshot.hunterStarted === "boolean";
  const safeFloor = Number(map.floor) === 1;
  state.hunterPreparation = !safeFloor && (!hasPreparationState || snapshot.hunterPreparation);
  state.hunterStarted = safeFloor || (hasPreparationState && snapshot.hunterStarted);
  if (nodeMap(map).has(snapshot.player)) state.player = snapshot.player;
  state.playerItemUse = snapshot.playerItemUse || null;
  state.playerMoved = Boolean(snapshot.playerMoved);
  state.lastPlayerPath = Array.isArray(snapshot.lastPlayerPath) ? snapshot.lastPlayerPath : [];
  if (!hasPreparationState && state.hunterPreparation) {
    state.hunter = null;
    state.hunterUnits = [];
    state.hunterMemory = {};
    state.hunterSteps = 0;
    state.hunterUnitAnimations = {};
  }
  state.ap = Number.isFinite(Number(snapshot.ap)) ? Number(snapshot.ap) : (state.apMax || 8);
  state.apMax = Number(snapshot.apMax) || 8;
  state.playerItems = structuredClone(snapshot.playerItems || []);
  state.artifactUsesRemaining = { ...(snapshot.artifactUsesRemaining || {}) };
  state.mimicArtifact = snapshot.mimicArtifact || "";
  state.markers = [...(state.markers || []).filter((marker) => marker.constructionId !== map.id), ...structuredClone(snapshot.markers || [])];
  state.twistedLinks = structuredClone(snapshot.twistedLinks || []);
  state.mapEffects = safeFloor ? [] : structuredClone(snapshot.mapEffects || []);
  state.areaEffect = structuredClone(snapshot.areaEffect || { type: "weather-eye", level: 0, centerNodeId: null });
  state.hunterPortalSettled = structuredClone(snapshot.hunterPortalSettled || {});
  state.manualHunterTurn = safeFloor ? "player" : (snapshot.manualHunterTurn || "player");
  state.sideVisible = Boolean(currentSideConstruction()) && (state.sideDisplayOverride ?? Boolean(snapshot.sideVisible));
  state.treeholeVisible = Boolean(snapshot.treeholeVisible);
  if (snapshot.activeMapLayer === "ember" && state.sideVisible) state.activeMapLayer = "ember";
  if (snapshot.activeMapLayer === "treehole" && state.treeholeVisible && currentTreeholeConstruction()) state.activeMapLayer = "treehole";
  state.selectedHunterArtifact = snapshot.selectedHunterArtifact || "";
  state.preparationSelectedUnitId = snapshot.preparationSelectedUnitId || null;
  if (state.activeHunterId === "s" && snapshot.sPursuit) {
    state.sPursuit = structuredClone(snapshot.sPursuit);
    restorePursuitClock(state.sPursuit, performance.now());
    if (state.sPursuit.status === "countdown" && !fullyManualControl()) playSPursuitCountdown(state.sPursuit);
  }
  state.hunterMoveMode = false;
  state.hunterMoveUnitId = "primary";
  if (state.hunterPreparation && !hasPreparationState) initializeHunterPreparationUnits(map);
  return true;
}

function captureSaveSession() {
  return {
    constructionId: state.constructionId,
    floors: [...state.floorSessionMemory].filter(([floor]) => floor !== Number(state.floor)).concat([[Number(state.floor), cloneFloorSession()]]),
    maps: allMapConstructions().filter((map) => JSON.stringify(map) !== JSON.stringify(state.commandDefaults.get(map.id))),
    sideConstructions: state.sideConstructionIdByFloor,
    treeholeConstructions: state.treeholeConstructionIdByFloor,
    sideRuntimes: state.sideRuntimeByMap,
    treeholeRuntimes: state.treeholeRuntimeByMap,
    sideDisplayOverride: state.sideDisplayOverride,
    countermeasures: state.countermeasures,
    hunterControlMode: state.hunterControlMode,
    gameMode: state.gameMode,
    operatorId: state.operatorId,
  };
}

function freshSaveSession() {
  const firstFloor = state.catalog.floors.find(({ id }) => id === 1);
  const constructionId = firstFloor?.constructions[0];
  const map = state.catalog.constructions.find(({ id }) => id === constructionId);
  if (!map) throw new Error("找不到第一层构造，无法创建新存档。");
  return {
    constructionId,
    floors: [[1, {
      constructionId,
      player: map.start,
      hunterPreparation: false,
      hunterStarted: true,
      liveHunter: {
        hunterPreparation: false,
        hunterStarted: true,
        hunterRevealed: false,
        activeHunterId: "proto",
        hunter: null,
        hunterUnits: [],
        hunterMemory: {},
        hunterSteps: 0,
        hunterPhase: 1,
        hunterMode: "01",
        hunterFacing: 1,
        hunterUnitFacings: {},
        hunterUnitAnimations: {},
        c2PlayerSteps: 0,
        pendingHunterAdvances: 0,
      },
      ap: 8,
      apMax: 8,
      playerItems: [],
      artifactUsesRemaining: {},
      markers: [],
      twistedLinks: [],
      mapEffects: [],
      areaEffect: { type: "weather-eye", level: 0, centerNodeId: null },
    }]],
    maps: [],
    sideConstructions: {},
    treeholeConstructions: {},
    sideRuntimes: {},
    treeholeRuntimes: {},
    sideDisplayOverride: null,
    countermeasures: createCountermeasures(),
    hunterControlMode: "auto",
    gameMode: DEFAULT_GAME_MODE,
  };
}

function saveCurrentSession() {
  window.clearTimeout(saveTimer);
  saveTimer = undefined;
  if (!activeSave || mapActionInProgress() || state.gacha.busy) return false;
  try {
    const session = captureSaveSession();
    const content = JSON.stringify(session);
    if (activeSave.content !== content) {
      const record = saveSlots.save(activeSave.slot, session, activeSave.revision);
      activeSave = { slot: activeSave.slot, revision: record.revision, content };
      localStorage.setItem(`${FLOOR_SESSION_MEMORY_KEY}.migrated`, "true");
    }
    $("#saveSessionStatus").hidden = true;
    return true;
  } catch (error) {
    const status = $("#saveSessionStatus");
    status.textContent = `保存失败：${error.message}`;
    status.hidden = false;
    return false;
  }
}

function persistFloorSessionMemory() {
  if (!activeSave) return;
  try {
    localStorage.setItem(`${FLOOR_SESSION_MEMORY_KEY}.${activeSave.slot}`, JSON.stringify([...state.floorSessionMemory]));
  } catch { /* the current session still owns its in-memory floor snapshots */ }
  scheduleSessionSave();
}

function scheduleSessionSave() {
  if (!activeSave || saveTimer !== undefined) return;
  saveTimer = window.setTimeout(saveCurrentSession, 300);
}

function openSavedSession(slot, record) {
  const session = record.session;
  const map = state.catalog.constructions.find(({ id }) => id === session.constructionId);
  if (!map) throw new Error("当前版本缺少此存档使用的地图构造。");
  const savedMaps = new Map((session.maps || []).map((board) => [board.id, board]));
  for (const board of allMapConstructions()) {
    const saved = savedMaps.get(board.id) || state.commandDefaults.get(board.id);
    if (!saved) continue;
    for (const key of Object.keys(board)) if (!Object.hasOwn(saved, key)) delete board[key];
    Object.assign(board, structuredClone(saved));
  }
  state.sessionInitialized = true;
  state.floorSessionMemory = new Map(session.floors || []);
  state.hunterFloorMemory.clear();
  state.hunterLayerFloor = null;
  state.gacha.revealedFloors.clear();
  state.gacha.preselectedHunter = null;
  state.floor = map.floor;
  state.constructionId = map.id;
  state.activeMapLayer = "main";
  state.sideConstructionIdByFloor = session.sideConstructions || {};
  state.treeholeConstructionIdByFloor = session.treeholeConstructions || {};
  state.sideRuntimeByMap = Object.assign(Object.create(null), session.sideRuntimes);
  state.treeholeRuntimeByMap = Object.assign(Object.create(null), session.treeholeRuntimes);
  state.sideDisplayOverride = session.sideDisplayOverride;
  state.countermeasures = session.countermeasures || createCountermeasures();
  state.counterSlot = null;
  state.log = [];
  state.areaEffect = { type: "weather-eye", level: 0, centerNodeId: null };
  state.hunterControlMode = Object.hasOwn(HUNTER_CONTROL_LABELS, session.hunterControlMode) ? session.hunterControlMode : "auto";
  state.operatorId = Object.hasOwn(state.assets?.operators || {}, session.operatorId) ? session.operatorId : state.defaultOperatorId;
  setGameMode(DEFAULT_GAME_MODE);
  $("#counterDrawChoice").value = "";
  $("#saveMenu").close();
  activeSave = { slot, revision: record.revision, content: JSON.stringify(session) };
  selectConstruction(map.id, false, { savedFloor: state.floorSessionMemory.get(Number(map.floor)) });
  ensureAnimatedActors();
  drainPendingHunterAdvances();
  window.setTimeout(showOnFirstVisit, 250);
}

function migrateLegacySave() {
  const migrationKey = `${FLOOR_SESSION_MEMORY_KEY}.migrated`;
  try {
    if (localStorage.getItem(migrationKey) || saveSlots.load(1)) return;
    const floors = JSON.parse(localStorage.getItem(FLOOR_SESSION_MEMORY_KEY) || "[]")
      .filter(([, snapshot]) => state.catalog.constructions.some(({ id }) => id === snapshot?.constructionId));
    const mostRecent = floors.at(-1)?.[1];
    if (!mostRecent) return;
    saveSlots.save(1, {
      constructionId: mostRecent.constructionId,
      floors,
      sideConstructions: JSON.parse(localStorage.getItem(SIDE_MEMORY_KEY) || "{}"),
      treeholeConstructions: JSON.parse(localStorage.getItem(TREEHOLE_MEMORY_KEY) || "{}"),
    });
    localStorage.setItem(migrationKey, "true");
  } catch (error) {
    $("#saveMenuStatus").textContent = `旧版进度导入失败：${error.message}`;
  }
}

function renderSaveMenu() {
  const slots = $("#saveSlots");
  slots.replaceChildren();
  for (let slot = 1; slot <= SAVE_SLOT_COUNT; slot += 1) {
    let record;
    let unreadable = false;
    try { record = saveSlots.load(slot); }
    catch { unreadable = true; }
    const row = document.createElement("article");
    row.className = "save-slot";
    row.dataset.saveSlot = slot;
    const details = document.createElement("div");
    const title = document.createElement("h3");
    title.textContent = `存档 ${slot}`;
    const summary = document.createElement("p");
    const map = state.catalog.constructions.find(({ id }) => id === record?.session.constructionId);
    summary.textContent = unreadable ? "无法读取" : map
      ? `第 ${map.floor} 层 · ${mapDisplayName(map)}` : record ? "地图构造不可用" : "空存档";
    if (map && Number.isFinite(record.savedAt)) {
      const savedAt = document.createElement("p");
      savedAt.textContent = new Date(record.savedAt).toLocaleString("zh-CN", { hour12: false });
      details.append(title, summary, savedAt);
    } else details.append(title, summary);
    const actions = document.createElement("div");
    actions.className = "save-slot-actions";
    const play = document.createElement("button");
    play.type = "button";
    play.className = "primary-button";
    play.dataset.saveAction = record ? "load" : "new";
    play.textContent = record ? "载入" : "开始新档";
    play.disabled = unreadable || Boolean(record && !map);
    play.addEventListener("click", () => {
      const status = $("#saveMenuStatus");
      status.textContent = "";
      try {
        const createNew = play.dataset.saveAction === "new";
        if (createNew && record && !window.confirm(`存档 ${slot} 已有进度，确定从第一层重新开始并覆盖它吗？`)) return;
        const selected = record && !createNew ? saveSlots.load(slot)
          : saveSlots.save(slot, freshSaveSession(), record?.revision ?? null);
        if (!selected || (record && selected.revision !== record.revision)) throw new Error("此存档已更新，请重新选择。");
        openSavedSession(slot, selected);
      } catch (error) {
        status.textContent = error.message;
        renderSaveMenu();
      }
    });
    actions.append(play);
    if (record && map) {
      const fresh = document.createElement("button");
      fresh.type = "button";
      fresh.className = "secondary-button";
      fresh.dataset.saveAction = "new";
      fresh.textContent = "新档";
      fresh.title = "从第一层开始并覆盖当前存档";
      fresh.addEventListener("click", () => {
        play.dataset.saveAction = "new";
        play.click();
        play.dataset.saveAction = "load";
      });
      actions.append(fresh);
    }
    if (record || unreadable) {
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "quiet-button save-slot-delete";
      remove.dataset.saveAction = "delete";
      remove.textContent = "删除";
      remove.addEventListener("click", () => {
        if (!window.confirm(`删除存档 ${slot}？删除后无法恢复。`)) return;
        try {
          saveSlots.remove(slot, record?.revision ?? null);
          $("#saveMenuStatus").textContent = "";
        } catch (error) {
          $("#saveMenuStatus").textContent = error.message;
        }
        renderSaveMenu();
        slots.querySelector(`[data-save-slot="${slot}"] [data-save-action]`)?.focus();
      });
      actions.append(remove);
    }
    row.append(details, actions);
    slots.append(row);
  }
}

function returnToSaveMenu() {
  if (mapActionInProgress() || state.gacha.busy) {
    const status = $("#saveSessionStatus");
    status.textContent = "行动正在结算，请稍后返回主界面。";
    status.hidden = false;
    return;
  }
  if (!saveCurrentSession()) return;
  activeSave = undefined;
  state.sessionInitialized = false;
  clearHunterPreview();
  hunterMusic?.stop();
  resetHunterVisualState();
  setRecognitionMode("manual");
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  $("#saveMenuStatus").textContent = "";
  renderSaveMenu();
  $("#saveMenu").showModal();
}

function prepareHunterFloor(map) {
  const nextFloor = Number(map?.floor || 0);
  if (!nextFloor || state.hunterLayerFloor === nextFloor) return null;
  if (state.hunterLayerFloor !== null) {
    state.hunterFloorMemory.set(state.hunterLayerFloor, cloneLiveHunterSnapshot());
  }
  state.hunterLayerFloor = nextFloor;
  if (nextFloor === 1) {
    state.activeHunterId = "proto";
    return { noHunter: true };
  }
  // The season rules replace random generation on floor VI with three fixed
  // proto hounds. The primary token plus two unit records are rendered by the
  // normal multi-unit pipeline, so movement and hit testing stay consistent.
  if (nextFloor === 6) {
    state.activeHunterId = "proto";
    return { fixedUnits: 3 };
  }
  let remembered = state.hunterFloorMemory.get(nextFloor);
  if (remembered && !hunterAllowedForFloor(remembered.activeHunterId, state.hunterRates, nextFloor)) {
    state.hunterFloorMemory.delete(nextFloor);
    remembered = null;
  }
  if (remembered) {
    state.activeHunterId = remembered.activeHunterId;
    return { remembered };
  }
  const draw = chooseHunterForFloor(nextFloor);
  state.activeHunterId = draw?.definition?.id || "proto";
  return { draw };
}
function gachaFloorPool(floor = state.floor) {
  if (Number(floor) < 2 || Number(floor) > 5) return [];
  const ids = state.hunterRates?.floorPools?.[String(floor)] || [];
  return HUNTER_DEFINITIONS.filter((definition) => ids.includes(definition.id) && isGachaHunterAvailable(definition));
}
function gachaRecruitmentPool(floor = state.floor) {
  const pool = gachaFloorPool(floor);
  if (state.gameMode !== 1 || Number(floor) !== 5) return pool;
  const mechanist = HUNTER_DEFINITIONS.find((hunter) => hunter.id === "mechanist");
  return isGachaHunterAvailable(mechanist) && !pool.includes(mechanist) ? [...pool, mechanist] : pool;
}
function gachaHunterMarkup(definition, index, includeDetails = false) {
  const enemy = state.assets?.enemies?.[definition?.id];
  const portraitAsset = enemy?.avatar || enemy?.avatars?.[0];
  const base = String(state.assets?.basePath || "assets").replaceAll(String.fromCharCode(92), "/").replace(/\/+$/g, "");
  const revisionTag = String(state.assets?.assetRevision || "").trim();
  const portraitUrl = portraitAsset?.path
    ? `${base}/${String(portraitAsset.path).replaceAll("\\", "/").replace(/^\/+/, "")}${revisionTag ? `?v=${encodeURIComponent(revisionTag)}` : ""}`
    : "";
  const label = hunterDisplayName(definition);
  const fallback = String(definition?.displayName || definition?.name || "?").replace(/[“”"，, ]/g, "").slice(0, 1) || "?";
  return `<div class="gacha-hunter${includeDetails ? " is-result" : ""}" data-reel-index="${index}" data-hunter-id="${definition?.id || ""}" aria-label="${escapeHtml(label)}">${portraitUrl ? `<img class="gacha-hunter-avatar" src="${portraitUrl}" alt="${escapeHtml(label)}" draggable="false"><span class="gacha-hunter-fallback" aria-hidden="true" hidden>${escapeHtml(fallback)}</span>` : `<span class="gacha-hunter-fallback" aria-hidden="true">${escapeHtml(fallback)}</span>`}</div>`;
}
function bindGachaAvatarFallbacks(root = $("#gachaHunterReel")) {
  root?.querySelectorAll(".gacha-hunter-avatar").forEach((image) => {
    image.addEventListener("error", () => {
      image.hidden = true;
      const fallback = image.parentElement?.querySelector(".gacha-hunter-fallback");
      if (fallback) fallback.hidden = false;
    }, { once: true });
  });
}
function openHunterGacha() {
  const dialog = $("#hunterGachaDialog");
  if (state.gacha.busy || mapActionInProgress()) return;
  const pool = gachaFloorPool();
  if (!pool.some((hunter) => hunter.id !== "s")) { setDebugStatus("本层没有可抽取的随机追猎者。"); return; }
  const reel = $("#gachaHunterReel");
  reel.classList.remove("is-rolling");
  reel.style.removeProperty("transform");
  if (!dialog.open) dialog.showModal();
  drawHunterGacha();
}
function clearHunterGachaTimers() {
  state.gacha.sequence += 1;
  window.clearTimeout(state.gacha.visibilityTimer);
  state.gacha.visibilityTimer = null;
  state.gacha.timers.forEach((timer) => window.clearTimeout(timer));
  state.gacha.timers = [];
  state.gacha.busy = false;
  $("#preparationHunterDrawButton").disabled = false;
  $("#gachaHunterReel")?.getAnimations().forEach((animation) => animation.cancel());
  state.gacha.animations.forEach((animation) => animation.cancel());
  state.gacha.animations.clear();
  $("#gachaHunterReel")?.replaceChildren();
  const stage = $("#gachaStage");
  stage.classList.remove("is-intrusion-primed", "is-intruding", "is-intrusion-sealed");
  stage.style.removeProperty("--gacha-pointer-duration");
  state.gacha.pendingResult = null;
  updateHunterPreparationUi();
  syncHunterMusic();
}
function drawHunterGacha() {
  if (state.gacha.busy) return;
  drawHunterAvatarReel();
}
function centerHunterGachaResult() {
  const dialog = $("#hunterGachaDialog");
  const selected = dialog.querySelector(".gacha-hunter.is-selected");
  if (!dialog.open || !selected) return;
  const center = $("#gachaStage").clientWidth / 2 - (selected.offsetLeft + selected.offsetWidth / 2);
  $("#gachaHunterReel").style.transform = `translateX(${center}px)`;
}
function holdHunterGachaResult(sequence) {
  state.gacha.timers.push(window.setTimeout(() => {
    if (sequence === state.gacha.sequence && $("#hunterGachaDialog").open) confirmHunterGacha();
  }, 1000));
}
function revealIntrusiveCall(sequence, target, definition) {
  const reel = target.parentElement;
  const stage = $("#gachaStage");
  const pointer = stage.querySelector(".gacha-intrusive-pointer");
  const center = Number(target.dataset.reelIndex);
  const cards = [...reel.children];
  const template = document.createElement("template");
  template.innerHTML = gachaHunterMarkup(definition, center);
  const portrait = template.content.firstElementChild;
  const src = portrait.querySelector("img")?.getAttribute("src");
  if (src) {
    const preload = new Image();
    preload.src = src;
  }
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const { left, right } = stage.getBoundingClientRect();
  const visibleDistances = cards.flatMap((card, index) => {
    const bounds = card.getBoundingClientRect();
    return bounds.right > left && bounds.left < right ? [Math.abs(index - center)] : [];
  });
  const lastDistance = Math.max(0, ...visibleDistances);
  const openingDelay = 1050;
  const ringInterval = reducedMotion ? 0 : 520;
  stage.style.setProperty("--gacha-pointer-duration", `${lastDistance * ringInterval}ms`);
  stage.classList.add("is-intrusion-primed");
  for (let distance = 0; distance <= lastDistance; distance += 1) {
    const delay = openingDelay + distance * ringInterval;
    state.gacha.timers.push(window.setTimeout(() => {
      if (sequence !== state.gacha.sequence || !$("#hunterGachaDialog").open) return;
      if (distance === 0) stage.classList.add("is-intruding");
      const complete = distance === lastDistance;
      const ring = distance === 0 ? [target] : [cards[center - distance], cards[center + distance]].filter(Boolean);
      const remaining = complete ? cards.filter((card) => card.dataset.hunterId !== definition.id) : ring;
      for (const card of remaining) {
        card.dataset.hunterId = definition.id;
        card.setAttribute("aria-label", portrait.getAttribute("aria-label"));
        card.replaceChildren(...portrait.cloneNode(true).children);
        bindGachaAvatarFallbacks(card);
        card.classList.add("is-intruded");
        if (card !== target) card.append(pointer.cloneNode(true));
      }
      if (complete) {
        const animation = ring[0]?.querySelector(".gacha-intrusive-pointer path")?.getAnimations()[0];
        const showResult = () => {
          if (sequence !== state.gacha.sequence || !$("#hunterGachaDialog").open) return;
          stage.classList.add("is-intrusion-sealed");
          holdHunterGachaResult(sequence);
        };
        if (animation) animation.finished.then(showResult, showResult);
        else showResult();
      }
    }, delay));
  }
}
function finishHunterGacha(sequence, target) {
  if (sequence !== state.gacha.sequence || !state.gacha.pendingResult || !$("#hunterGachaDialog").open) return;
  target.classList.add("is-selected");
  centerHunterGachaResult();
  const { definition } = state.gacha.pendingResult;
  state.gacha.pendingResult.musicRevealed = true;
  syncHunterMusic({ restart: true });
  if (definition.id === "s") revealIntrusiveCall(sequence, target, definition);
  else holdHunterGachaResult(sequence);
}
function drawHunterAvatarReel() {
  const result = chooseUniformHunterForFloor();
  if (!result) return;
  state.gacha.pendingResult = result;
  state.gacha.busy = true;
  updateHunterPreparationUi();
  const sequence = ++state.gacha.sequence;
  const deck = $("#gachaHunterReel"); const stage = $("#gachaStage");
  const reelSize = 64; const selectedIndex = 48;
  const portraits = gachaFloorPool().filter((hunter) => hunter.id !== "s");
  const reelHunters = Array.from({ length: reelSize }, () => portraits[Math.floor(Math.random() * portraits.length)]);
  if (result.definition.id !== "s") reelHunters[selectedIndex] = result.definition;
  deck.getAnimations().forEach((animation) => animation.cancel());
  state.gacha.animations.forEach((animation) => animation.cancel());
  state.gacha.animations.clear();
  deck.classList.add("is-rolling");
  deck.style.transform = "translateX(0px)";
  deck.innerHTML = reelHunters.map((definition, index) => gachaHunterMarkup(definition, index, index === selectedIndex)).join("");
  bindGachaAvatarFallbacks(deck);
  const items = [...deck.querySelectorAll(".gacha-hunter")]; const target = items[selectedIndex];
  const stride = items[1].offsetLeft - items[0].offsetLeft;
  const centerX = stage.clientWidth / 2 - (target.offsetLeft + target.offsetWidth / 2);
  const startX = centerX + stride * selectedIndex;
  deck.style.transform = `translateX(${startX}px)`;
  $("#preparationHunterDrawButton").disabled = true;
  const animation = deck.animate([
    { transform: `translateX(${startX}px)` },
    { transform: `translateX(${centerX}px)` },
  ], { duration: 4600, easing: "cubic-bezier(.08,.72,.12,1)", fill: "forwards" });
  state.gacha.animations.add(animation);
  animation.finished.then(() => {
    state.gacha.animations.delete(animation);
    if (sequence !== state.gacha.sequence || !state.gacha.pendingResult) return;
    animation.cancel();
    deck.classList.remove("is-rolling");
    finishHunterGacha(sequence, target);
  }).catch(() => {
    state.gacha.animations.delete(animation);
    if (sequence !== state.gacha.sequence || !state.gacha.pendingResult) return;
    deck.classList.remove("is-rolling");
    finishHunterGacha(sequence, target);
  });
}
function openHunterRevealDialog(definition) {
  const dialog = $("#hunterRevealDialog");
  if (!dialog || !definition) return;
  const profile = hunterDefinition(definition.id) || definition;
  const avatars = $("#hunterRevealAvatars");
  const meta = $("#hunterRevealMeta");
  const name = $("#hunterRevealName");
  const grade = $("#hunterRevealGrade");
  const desc = $("#hunterRevealDescription");
  if (avatars) avatars.innerHTML = hunterAvatarMarkup(profile);
  if (meta) meta.textContent = `第 ${state.floor} 层 · 本轮追猎者`;
  if (name) name.textContent = hunterDisplayName(profile);
  if (grade) {
    const g = String(profile.grade || definition.grade || "A").toUpperCase();
    grade.dataset.grade = g;
    grade.textContent = `${g} 级追猎者`;
  }
  if (desc) desc.textContent = hunterDescription(profile);
  if (dialog.open) dialog.close();
  dialog.showModal();
}
function confirmHunterGacha() {
  const result = state.gacha.pendingResult;
  if (!result) return;
  $("#hunterGachaDialog").close();
  const keepPreparation = Boolean(state.hunterPreparation);
  if (setHunterType(result.definition.id, { forceAutoSpawn: !keepPreparation })) {
    addLog(`本层抽取：${hunterDisplayName(result.definition)}`, "good");
    openHunterRevealDialog(result.definition);
  }
}
function operatorIdentity(id, definition) {
  const display = String(definition?.displayName || id);
  const split = display.split(" · ");
  return { character: definition?.characterName || split[0], skin: definition?.skinName || split.slice(1).join(" · ") || "默认" };
}
function escapeOptionText(value) { return String(value).replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[character]); }
function operatorSkinOptionsMarkup(entries) {
  const options = entries.map(([id, definition]) => {
    const skin = operatorIdentity(id, definition).skin;
    const label = id === state.defaultOperatorId ? `${skin}（默认贴图）` : skin;
    return `<option value="${escapeOptionText(id)}">${escapeOptionText(label)}</option>`;
  }).join("");
  return `${options}<option value="__import__">导入动画…</option>`;
}
const operatorAvatarCache = new Map();
const operatorAvatarQueue = [];
let operatorAvatarActive = 0;
function enqueueAvatarDecode(task) {
  return new Promise((resolve) => {
    operatorAvatarQueue.push({ task, resolve });
    const pump = () => {
      while (operatorAvatarActive < 3 && operatorAvatarQueue.length) {
        const next = operatorAvatarQueue.shift();
        operatorAvatarActive += 1;
        Promise.resolve().then(next.task).then(next.resolve, () => next.resolve("")).finally(() => {
          operatorAvatarActive -= 1;
          pump();
        });
      }
    };
    pump();
  });
}
function operatorPreviewUrl(definition) {
  const asset = operatorClip(definition, "relax");
  if (!asset?.path) return "";
  if (asset.localStorageKey && state.operatorLocalUrls.has(asset.localStorageKey)) {
    return state.operatorLocalUrls.get(asset.localStorageKey);
  }
  const basePath = String(state.assets?.basePath || "assets").replace(/^\/+|\/+$/g, "");
  const revision = String(state.assets?.assetRevision || "").trim();
  const relativePath = String(asset.path).replaceAll("\\", "/").replace(/^\/+/, "");
  return `${basePath}/${relativePath}${revision ? `?v=${encodeURIComponent(revision)}` : ""}`;
}
function requestOperatorAvatarThumb(url) {
  if (!url) return Promise.resolve("");
  if (operatorAvatarCache.has(url)) return operatorAvatarCache.get(url);
  const promise = enqueueAvatarDecode(() => new Promise((resolve) => {
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    let settled = false;
    const cleanup = () => {
      window.clearTimeout(timer);
      video.onloadeddata = null;
      video.onseeked = null;
      video.onerror = null;
      try { video.pause(); video.removeAttribute("src"); video.load(); } catch {}
    };
    const finish = (dataUrl = "") => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(dataUrl);
    };
    const captureFrame = (allowSeek) => {
      const vw = video.videoWidth || 0;
      const vh = video.videoHeight || 0;
      if (!vw || !vh) { finish(""); return; }
      const sampleSize = 256;
      const scale = Math.min(1, sampleSize / Math.max(vw, vh));
      const sw = Math.max(1, Math.round(vw * scale));
      const sh = Math.max(1, Math.round(vh * scale));
      const sampleCanvas = document.createElement("canvas");
      sampleCanvas.width = sw; sampleCanvas.height = sh;
      const sampleCtx = sampleCanvas.getContext("2d", { willReadFrequently: true });
      sampleCtx.drawImage(video, 0, 0, sw, sh);
      const pixels = sampleCtx.getImageData(0, 0, sw, sh).data;
      let minX = sw, minY = sh, maxX = -1, maxY = -1, opaqueCount = 0;
      for (let y = 0; y < sh; y += 1) {
        const rowOffset = y * sw * 4;
        for (let x = 0; x < sw; x += 1) {
          if (pixels[rowOffset + x * 4 + 3] > 18) {
            opaqueCount += 1;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      if (opaqueCount < 12) {
        if (allowSeek && Number.isFinite(video.duration) && video.duration > 0.05) {
          video.onseeked = () => captureFrame(false);
          try { video.currentTime = Math.min(0.18, video.duration * 0.25); return; } catch {}
        }
        finish("");
        return;
      }
      const boxW = maxX - minX + 1;
      const boxH = maxY - minY + 1;
      const boxSide = Math.max(boxW, boxH) * 1.16;
      const cx = (minX + maxX + 1) / 2;
      const cy = (minY + maxY + 1) / 2;
      const srcSide = boxSide / scale;
      const srcCx = cx / scale;
      const srcCy = cy / scale;
      const outSize = 160;
      const outCanvas = document.createElement("canvas");
      outCanvas.width = outSize; outCanvas.height = outSize;
      const outCtx = outCanvas.getContext("2d");
      const drawScale = outSize / srcSide;
      const dx = outSize / 2 - srcCx * drawScale;
      const dy = outSize / 2 - srcCy * drawScale;
      outCtx.drawImage(video, dx, dy, vw * drawScale, vh * drawScale);
      try { finish(outCanvas.toDataURL("image/png")); }
      catch { finish(""); }
    };
    const timer = window.setTimeout(() => finish(""), 3000);
    video.onloadeddata = () => captureFrame(true);
    video.onerror = () => finish("");
    video.src = url;
  }));
  operatorAvatarCache.set(url, promise);
  return promise;
}
function operatorGroups() {
  const operators = Object.entries(state.assets?.operators || {});
  const groups = new Map();
  for (const [id, definition] of operators) {
    const identity = operatorIdentity(id, definition);
    if (!groups.has(identity.character)) groups.set(identity.character, []);
    groups.get(identity.character).push({ id, definition, skin: identity.skin });
  }
  return groups;
}
let selectedPickerCharacter = "";
let selectedPickerOperatorId = "";
function renderOperatorSkinList(groups = operatorGroups()) {
  const entries = groups.get(selectedPickerCharacter) || [];
  if (!entries.some(({ id }) => id === selectedPickerOperatorId)) {
    selectedPickerOperatorId = entries.find(({ id }) => id === state.operatorId)?.id
      || entries.find(({ id }) => id === state.defaultOperatorId)?.id
      || entries[0]?.id || "";
  }
  const skinSelect = $("#operatorSelectMenu");
  if (skinSelect) {
    skinSelect.innerHTML = operatorSkinOptionsMarkup(entries.map(({ id, definition }) => [id, definition]));
    if (selectedPickerOperatorId) skinSelect.value = selectedPickerOperatorId;
  }
  const charSelect = $("#operatorCharacterSelectMenu");
  if (charSelect && selectedPickerCharacter) charSelect.value = selectedPickerCharacter;
  const nameLabel = $("#operatorSelectedName");
  const countLabel = $("#operatorSkinCount");
  if (nameLabel) nameLabel.textContent = selectedPickerCharacter || "未选择角色";
  if (countLabel) countLabel.textContent = entries.length ? `共 ${entries.length} 套皮肤` : "";
  const list = $("#operatorSkinList");
  if (!list) return;
  list.replaceChildren(...entries.map(({ id, skin }) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "operator-skin-chip";
    chip.setAttribute("role", "radio");
    chip.setAttribute("aria-checked", String(id === selectedPickerOperatorId));
    chip.dataset.skinId = id;
    chip.textContent = id === state.defaultOperatorId ? `${skin} · 默认` : skin;
    return chip;
  }));
}
function renderOperatorCharacterGrid() {
  const grid = $("#operatorCharacterGrid");
  if (!grid) return;
  const groups = operatorGroups();
  const query = ($("#operatorRosterSearch")?.value || "").trim().toLowerCase();
  const entries = [...groups.entries()].filter(([character, skins]) => {
    if (!query) return true;
    return character.toLowerCase().includes(query)
      || skins.some(({ id, skin }) => id.toLowerCase().includes(query) || skin.toLowerCase().includes(query));
  });
  if (!groups.has(selectedPickerCharacter)) {
    const current = Object.entries(state.assets?.operators || {}).find(([id]) => id === state.operatorId);
    selectedPickerCharacter = current ? operatorIdentity(current[0], current[1]).character : groups.keys().next().value || "";
  }
  const countEl = $("#operatorRosterCount");
  if (countEl) {
    countEl.textContent = query ? `匹配 ${entries.length} / ${groups.size} 名角色` : `共 ${groups.size} 名角色`;
  }
  if (!entries.length) {
    const empty = document.createElement("p");
    empty.className = "operator-picker-empty";
    empty.textContent = "没有匹配的角色，可尝试调整关键词或点击左下角导入新角色。";
    grid.replaceChildren(empty);
    renderOperatorSkinList(groups);
    return;
  }
  const cards = entries.map(([character, skins]) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "operator-card";
    card.setAttribute("role", "option");
    card.dataset.operatorCharacter = character;
    const isSelected = character === selectedPickerCharacter;
    card.setAttribute("aria-selected", String(isSelected));

    const avatar = document.createElement("div");
    avatar.className = "operator-card-avatar";
    const fallback = document.createElement("span");
    fallback.className = "operator-card-fallback";
    fallback.textContent = character.slice(0, 1) || "?";
    avatar.append(fallback);

    const isActive = skins.some(({ id }) => id === state.operatorId);
    const isDefault = skins.some(({ id }) => id === state.defaultOperatorId);
    if (isActive || isDefault) {
      const badge = document.createElement("span");
      badge.className = "operator-card-badge";
      badge.textContent = isActive ? "当前" : "默认";
      avatar.append(badge);
    }

    const previewDef = skins.find(({ id }) => id === state.operatorId)?.definition
      || skins.find(({ id }) => id === selectedPickerOperatorId)?.definition
      || skins[0]?.definition;
    const previewUrl = operatorPreviewUrl(previewDef);
    if (previewUrl) {
      requestOperatorAvatarThumb(previewUrl).then((dataUrl) => {
        if (!dataUrl || !card.isConnected) return;
        const img = document.createElement("img");
        img.src = dataUrl;
        img.alt = character;
        fallback.replaceWith(img);
      });
    }

    const name = document.createElement("span");
    name.className = "operator-card-name";
    name.textContent = character;
    name.title = character;
    card.append(avatar, name);
    return card;
  });
  grid.replaceChildren(...cards);
  renderOperatorSkinList(groups);
}
function openOperatorPicker() {
  const operators = Object.entries(state.assets?.operators || {});
  const current = operators.find(([id]) => id === state.operatorId) || operators[0];
  if (current) {
    selectedPickerCharacter = operatorIdentity(current[0], current[1]).character;
    selectedPickerOperatorId = current[0];
  }
  const search = $("#operatorRosterSearch");
  if (search) search.value = "";
  populateOperatorPicker();
  renderOperatorCharacterGrid();
  const dialog = $("#operatorPickerDialog");
  if (dialog && !dialog.open) dialog.showModal();
  requestAnimationFrame(() => {
    dialog?.querySelector('.operator-card[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  });
}
function populateOperatorPicker() {
  const operators = Object.entries(state.assets?.operators || {});
  if (!operators.some(([id]) => id === state.operatorId)) state.operatorId = operators[0]?.[0] || "";
  const groups = operatorGroups();
  const characterMarkup = [...groups.keys()].map((name) => `<option value="${escapeOptionText(name)}">${escapeOptionText(name)}</option>`).join("");
  const current = operators.find(([id]) => id === state.operatorId);
  const currentIdentity = current ? operatorIdentity(current[0], current[1]) : null;
  for (const [characterSelector, skinSelector] of [["#operatorCharacterSelect", "#operatorSelect"], ["#operatorCharacterSelectMenu", "#operatorSelectMenu"]]) {
    const character = $(characterSelector); const skin = $(skinSelector);
    if (!character || !skin) continue;
    character.innerHTML = characterMarkup;
    character.value = currentIdentity?.character || groups.keys().next().value || "";
    skin.innerHTML = operatorSkinOptionsMarkup((groups.get(character.value) || []).map(({ id, definition }) => [id, definition]));
    skin.value = groups.get(character.value)?.some(({ id }) => id === state.operatorId) ? state.operatorId : groups.get(character.value)?.[0]?.id || "";
  }
  if ($("#operatorPickerDialog")?.open) renderOperatorCharacterGrid();
}
function populateConstructionPicker() {
  const floor = floorMeta();
  if (!floor) return;
  $("#constructionSelect").innerHTML = floor.constructions.map((id) => {
    const item = state.catalog.constructions.find((construction) => construction.id === id);
    return `<option value="${id}">${id}${item?.name ? ` · ${item.name}` : ""}</option>`;
  }).join("");
  $("#constructionSelect").value = state.constructionId;
  const sideSelect = $("#sideConstructionSelect");
  const sideItems = state.sideCatalog?.constructions?.filter((item) => Number(item.floor) === Number(state.floor)) || [];
  if (sideSelect) {
    sideSelect.innerHTML = sideItems.map((item) => `<option value="${item.id}">${item.label || item.id}</option>`).join("");
    sideSelect.disabled = !sideItems.length;
    sideSelect.value = currentSideConstruction()?.id || "";
    sideSelect.title = sideItems.length ? `第${state.floor}层余径构造，共 ${sideItems.length} 种` : "当前楼层没有余径构造";
    sideSelect.parentElement.hidden = state.activeMapLayer === "treehole" || !state.sideVisible || !sideItems.length;
  }
  $("#mapStage").dataset.layer = state.activeMapLayer;
  const toggle = $("#sideMapVisible");
  if (toggle) {
    toggle.checked = state.sideVisible;
    toggle.disabled = !sideItems.length;
  }
  const name = mapDisplayName(currentConstruction());
  $("#currentFloorName").textContent = name;
  document.querySelectorAll(".floor-tab").forEach((tab) => {
    const item = state.catalog.floors.find((entry) => entry.roman === tab.dataset.floor);
    if (item) {
      const active = Number(item.id) === state.floor;
      tab.title = `${item.roman} · ${active ? name : item.name}`;
      tab.setAttribute("aria-label", tab.title);
      tab.setAttribute("aria-pressed", String(active));
    }
  });
}
function normalizeFloorTransitionTips(value) {
  const source = Array.isArray(value) ? value : value?.tips;
  if (!Array.isArray(source)) return [];
  return [...new Set(source.filter((tip) => typeof tip === "string").map((tip) => tip.trim()).filter(Boolean))];
}
function showFloorTransition(map) {
  const overlay = $("#mapTransition");
  if (!overlay) return;
  window.clearTimeout(floorTransitionTimer);
  const tips = floorTransitionTips.length ? floorTransitionTips : FLOOR_TRANSITION_TIPS_FALLBACK;
  let tipIndex = Math.floor(Math.random() * tips.length);
  if (tips.length > 1 && tipIndex === lastFloorTransitionTipIndex) {
    tipIndex = (tipIndex + 1 + Math.floor(Math.random() * (tips.length - 1))) % tips.length;
  }
  lastFloorTransitionTipIndex = tipIndex;
  const floor = state.catalog?.floors?.find((item) => item.id === map.floor);
  const floorNumber = $("#mapTransitionFloorNumber");
  const floorName = $("#mapTransitionFloor");
  const construction = $("#mapTransitionConstruction");
  const tip = $("#mapTransitionTip");
  if (floorNumber) floorNumber.textContent = `${floor?.roman || ROMAN[map.floor - 1] || map.floor} 层`;
  if (floorName) floorName.textContent = mapDisplayName(map) || "新层域";
  if (construction) construction.textContent = `构造 ${map.id}`;
  if (tip) tip.textContent = tips[tipIndex];
  overlay.style.setProperty("--floor-transition-duration", `${FLOOR_TRANSITION_DURATION_MS}ms`);
  overlay.hidden = false;
  overlay.setAttribute("aria-hidden", "false");
  overlay.classList.remove("is-active", "is-leaving");
  void overlay.offsetWidth;
  overlay.classList.add("is-active");
  floorTransitionTimer = window.setTimeout(() => {
    overlay.classList.add("is-leaving");
    floorTransitionTimer = window.setTimeout(() => {
      overlay.classList.remove("is-active", "is-leaving");
      overlay.setAttribute("aria-hidden", "true");
      overlay.hidden = true;
      floorTransitionTimer = null;
    }, FLOOR_TRANSITION_FADE_MS);
  }, FLOOR_TRANSITION_HOLD_MS);
}
function selectConstruction(id, announce = true, { forceAutoSpawn = false, savedFloor } = {}) {
  const map = state.catalog.constructions.find((item) => item.id === id); if (!map) return;
  if ($("#hunterGachaDialog")?.open) $("#hunterGachaDialog").close();
  const firstSessionLoad = !state.sessionInitialized;
  const changingFloor = Number(state.floor) !== Number(map.floor);
  const playerSlot = map.start;
  if (!firstSessionLoad && changingFloor && !savedFloor) {
    const leaving = currentConstruction();
    const snapshot = Number(leaving?.floor) === Number(state.floor) ? cloneFloorSession(leaving) : null;
    if (snapshot) {
      state.floorSessionMemory.set(Number(leaving.floor), snapshot);
    }
  }
  cancelArtifactChoice();
  cancelCounterWaterAim();
  state.counterPlacement = false;
  state.counterMessage = "";
  hideCounterDraw();
  counterFlash.clear();
  counterMineEffects.clear();
  counterYuEffects.clear();
  counterPlacementEffects.clear();
  clearTotemActivation();
  pendingCounterMineEffects.length = 0;
  state.counterVisit = crypto.randomUUID();
  frozenNodePlayer?.reset();
  // A reset may happen while the player token is still animating. Cancel that
  // callback before replacing the map state, otherwise the old move can land
  // in the new session and create duplicate A-4 stones.
  cancelPlayerMotion();
  state.moving = false;
  const floorHunter = prepareHunterFloor(map);
  if (requiresConstructionTransition(state.floor, map.floor, state.activeMapLayer)) showFloorTransition(map);
  const manualSpawn = state.manualHunterPlacement && !forceAutoSpawn;
  state.hunterPlacementMode = false; state.hunterPlacementHunterId = null; state.hunterPlacementPrevious = null;
  state.constructionId = id; state.floor = map.floor; state.activeMapLayer = "main";
  if (changingFloor) {
    for (const layer of [svg, counterMineLayer, counterAimLayer]) {
      if (layer) layer.dataset.lcbStaticRenderKey = "";
    }
  }
  state.hunterPreparation = Number(map.floor) !== 1;
  state.hunterStarted = Number(map.floor) === 1;
  state.preparationSelectedUnitId = null;
  state.selectedHunterArtifact = "";
  state.mimicArtifact = "";
  state.playerItems = [];
  state.artifactUsesRemaining = {};
  state.hunterPortalSettled = {};
  state.apMax = 8;
  // Auxiliary maps are evidence-driven. A manual/floor construction change
  // starts from the main map and waits for the recognizer to confirm that the
  // capture actually contains an Ember side map or a treehole.
  state.sideVisible = state.sideDisplayOverride === true && Boolean(currentSideConstruction());
  state.treeholeVisible = false;
  document.querySelectorAll(".floor-tab").forEach((tab) => tab.classList.toggle("active", tab.dataset.floor === ROMAN[state.floor - 1]));
  state.player = playerSlot;
  const noHunter = Number(map.floor) === 1 || Boolean(floorHunter?.noHunter);
  state.hunter = noHunter ? null : (state.hunterPreparation ? (state.activeHunterId === "c5" ? playerSlot : null) : (manualSpawn ? null : hunterSpawnPosition(state.activeHunterId, map)));
  state.hunterUnits = []; state.hunterMemory = freshHunterMemory(state.hunter); state.playerMoved = false; state.lastPlayerPath = []; state.playerItemUse = null; state.hunterSleepUntil = 0; state.c2PlayerSteps = 0; state.pendingHunterAdvances = 0; state.manualHunterTurn = "player"; state.hunterMoveMode = false; state.hunterMoveUnitId = "primary"; state.hunterSteps = 0; state.hoverPreviewNode = null; state.hoverPreviewPath = []; state.hoverPreviewUnits = []; state.hoverPreviewCache = null; resetHunterVisualState(); state.mapEffects = []; state.areaEffect.centerNodeId = null; state.areaSelectMode = false; state.ap = state.apMax || 8; populateConstructionPicker(); populateHunterPicker(); populateOperatorPicker(); setOperatorAnimation("relax");
  // Twisted links are session-only. Resetting the map removes both the
  // relationship and its endpoint icons; ordinary debug markers may remain.
  state.markers = state.markers.filter((marker) => marker.constructionId !== id || marker.type !== "portal");
  state.twistedLinks = []; state.twistMode = false; state.twistStart = null; state.hoverPreviewCache = null; state.undoStack = []; state.redoStack = []; updateNodeDebugPalette();
  $("#areaCenterButton")?.classList.remove("active");
  setDebugStatus(`已载入构造 ${map.id}，可通过命令或地图控件继续调试。`);
  const rememberedFloor = savedFloor || ((!firstSessionLoad && changingFloor) && state.floorSessionMemory.get(Number(map.floor)));
  if (!firstSessionLoad && rememberedFloor?.constructionId === map.id) restoreFloorSession(rememberedFloor, map);
  else if (savedFloor?.constructionId === map.id) restoreFloorSession(savedFloor, map);
  else if (floorHunter?.remembered) restoreLiveHunterSnapshot(floorHunter.remembered, map);
  else if (state.hunterPreparation && !noHunter) initializeHunterPreparationUnits(map);
  else if (!manualSpawn && !noHunter) initializeHunterUnits(map);
  if (state.hunterPreparation && state.activeHunterId === "c5" && state.hunter) state.hunter = state.player;
  refreshNodePortals(map);
  populateConstructionPicker();
  if (rememberedFloor?.fangDraft && state.activeMapLayer !== "treehole") {
    updateFangItemDemandControls();
    if (state.pendingArtifactChoice?.kind === "hunter-steal") {
      const { id, name } = rememberedFloor.fangDraft;
      selectArtifactOption(id || resolveMovementArtifact(name)?.id);
      $("#artifactChoiceUses").value = rememberedFloor.fangDraft.uses;
    }
  }
  if (announce) addLog(`载入固定构造 ${map.id}，玩家起点 ${nodeLabel(nodeMap(map).get(state.player))}`, "good");
  if (floorHunter?.noHunter) addLog("进入第 I 层：本层没有追猎者。", "good");
  else if (floorHunter?.draw && rememberedFloor?.constructionId !== map.id) addLog(`进入第 ${map.floor} 层：随机追猎者 ${hunterDisplayName()}`, "good");
  state.sessionInitialized = true;
  syncPursuitAlertUi({ allowFlash: false });
  drawMap();
  updateHunterPreparationUi();
}
function mapActionInProgress() {
  return beastDrawInProgress() || state.moving || state.hunterAnimating || state.auxiliaryPlayerMoveKey || state.pendingHunterAdvances > 0
    || (state.sideVisible && sideRuntime()?.hunterAnimating);
}
function selectFloor(floor) {
  if (Number(state.floor) === floor) return true;
  if (mapActionInProgress()) return false;
  const item = state.catalog.floors.find((entry) => entry.id === floor);
  if (!item?.constructions.length) return false;
  const remembered = state.floorSessionMemory.get(floor);
  const construction = item.constructions.includes(remembered?.constructionId) ? remembered.constructionId : item.constructions[0];
  selectConstruction(construction);
  return true;
}

function setMapLayer(layer, { transition = true } = {}) {
  const next = layer === "ember" ? "ember" : "main";
  const previous = state.activeMapLayer;
  if (next === previous) {
    populateConstructionPicker();
    svg.dataset.lcbStaticRenderKey = "";
    drawMap();
    return;
  }
  if (next === "ember" && !currentSideConstruction()) return;
  if (next === "treehole" && !currentTreeholeConstruction()) return;
  cancelCounterWaterAim();
  state.counterPlacement = false;
  counterFlash.clear();
  counterMineEffects.clear();
  counterYuEffects.clear();
  counterPlacementEffects.clear();
  if (transition && requiresTreeholeTransition(previous, next)) {
    const transitionMap = next === "treehole" ? currentTreeholeConstruction() : currentConstruction();
    showFloorTransition(transitionMap || currentConstruction());
  }
  state.activeMapLayer = next;
  if (next === "treehole") state.treeholeVisible = true;
  if (next === "ember") state.sideVisible = true;
  if (next === "ember") sideRuntime();
  if (next === "treehole") {
    const runtime = treeholeRuntime();
    runtime.entryBridge = { mainNodeId: state.player, sideNodeId: runtime.player };
    state.hunterMoveMode = false;
    state.hunterMoveReachable = [];
  }
  if (previous === "treehole" && next === "main" && state.hunterStarted) {
    const beforeExit = movementSnapshot();
    if (!resolveSealPursuit([state.player], currentConstruction())
      && hunterUnitsSnapshot().some((unit) => unit.position === state.player && unit.hunterId !== "a4-pawn")
      && triggerPursuit("treehole-exit")) {
      recordUndo(beforeExit);
    }
  }
  populateConstructionPicker();
  svg.dataset.lcbStaticRenderKey = "";
  drawMap();
}

function animateLayerToken(element, from, to, duration, onComplete, motionKey) {
  const frames = state.layerMotionFrames;
  const tokens = state.layerMotionTokens;
  const previousFrame = frames.get(motionKey);
  if (previousFrame !== undefined) window.cancelAnimationFrame(previousFrame);
  const token = (tokens.get(motionKey) || 0) + 1;
  tokens.set(motionKey, token);
  const selectors = {
    "ember-player": ".side-player-token",
    "ember-dog": '[data-hunter-unit="ember-dog"]',
    "treehole-player": ".treehole-player-token",
  };
  const resolveElement = () => {
    const selector = selectors[motionKey];
    return (selector && svg?.querySelector(selector)) || (element?.isConnected ? element : null);
  };
  if (!resolveElement()) { frames.delete(motionKey); onComplete?.(); return; }
  const absolutePosition = motionKey === "ember-dog";
  const applyTranslation = (translation) => resolveElement()?.setAttribute("transform", `translate(${translation.x.toFixed(3)} ${translation.y.toFixed(3)})`);
  const startAt = performance.now();
  const tick = (now) => {
    if (tokens.get(motionKey) !== token) return;
    const elapsed = now - startAt;
    // drawMap may replace the token's parent while a media clip is switching.
    // Resolve the live token every frame so the motion survives that redraw.
    const translation = mapLayerMotionTranslation(from, to, mapMotionProgress(elapsed, duration), { absolute: absolutePosition });
    applyTranslation(translation);
    if (motionKey === "ember-player") updateSPursuitLine();
    if (motionKey === "ember-dog") {
      const dog = resolveElement();
      const sideMap = currentSideConstruction();
      const runtime = sideRuntime(sideMap);
      const player = sideMap?.nodes?.find((node) => node.id === runtime?.player);
      const playerPoint = player ? sideNodePoint(player, sideMap) : null;
      const facing = playerPoint
        ? facingTowardHorizontalTarget(translation.x, playerPoint.x, hunterFacingForUnit("ember-dog"))
        : hunterFacingForUnit("ember-dog");
      runtime.hunterFacing = facing;
      dog?.classList.toggle("hunter-facing-left", facing < 0);
      dog?.querySelectorAll(".hunter-video").forEach((video) => video.classList.toggle("hunter-facing-left", facing < 0));
    }
    if (elapsed < duration) frames.set(motionKey, window.requestAnimationFrame(tick));
    else { frames.delete(motionKey); applyTranslation(mapLayerMotionTranslation(from, to, 1, { absolute: absolutePosition })); onComplete?.(); }
  };
  frames.set(motionKey, window.requestAnimationFrame(tick));
}

function moveSidePlayer(targetId, { recognizedActionPoints, artifact }) {
  const enteringFromMain = state.activeMapLayer === "main";
  const map = currentSideConstruction(); const runtime = sideRuntime(map); if (!map || !runtime) return false;
  const playerOrigin = enteringFromMain ? state.player : runtime.player;
  const tongueDirection = tonguePlayerDirection(playerOrigin);
  const isA4 = state.activeHunterId === "a4" && state.hunterStarted;
  const a4Move = isA4 && !artifact ? a4PlayerMove(playerOrigin, targetId, map, { crossingEmber: enteringFromMain }) : null;
  const directPath = [playerOrigin, targetId];
  const roadRoute = !enteringFromMain && !artifact && !a4Move && state.activeHunterId !== "a8"
    ? mapLayerPlayerRoute(runtime, map, targetId) : [];
  const route = a4Move?.route || (roadRoute.length ? roadRoute : directPath);
  const from = enteringFromMain ? nodePoint(nodeMap().get(playerOrigin))
    : sideNodePoint(nodeMap(map).get(playerOrigin), map);
  const beforeMove = movementSnapshot();
  beginCounterPlayerRound();
  if (enteringFromMain) delete runtime.entryBridge;
  concealCorpseHunters();
  if (enteringFromMain) setMapLayer("ember", { transition: false });
  const to = sideNodePoint(nodeMap(map).get(targetId), map);
  state.lastPlayerPath = state.activeHunterId === "b9" ? directPath : route;
  if (isA4) $("#a4PlayerArtifactUsed").checked = false;
  runtime.player = targetId; runtime.animation = "idle"; runtime.moving = true; state.auxiliaryPlayerMoveKey = mapLayerKey(map);
  state.moving = true; state.operatorFacing = to.x < from.x ? -1 : 1; setOperatorAnimation("move", { resetIdle: false });
  const actionPointCost = !artifact || artifact.requiresActionPoints ? 1 : 0;
  state.ap = Math.max(0, state.ap - actionPointCost);
  if (artifact) consumePlayerMovementArtifact(artifact, targetId);
  if (Number.isInteger(recognizedActionPoints)) state.ap = recognizedActionPoints;
  svg.dataset.lcbStaticRenderKey = ""; drawMap();
  const token = svg.querySelector(".side-player-token");
  animateLayerToken(token, from, to, mapLayerPlayerMotionDuration(pointDistance(from, to)), () => {
    runtime.moving = false; state.auxiliaryPlayerMoveKey = null; state.moving = false; setOperatorAnimation("relax");
    triggerPlayerLandingMine(targetId);
    recordUndo(beforeMove);
    state.playerMoved = true;
    addLog(artifact ? `玩家使用${artifact.name}移动至余烬：${targetId}` : `玩家在余烬移动：${targetId}`, "good");
    if (state.floor === 1 || resolveSealPursuit([targetId], map, Number(currentConstruction().columns))
      || resolveTongueDirection(playerOrigin, targetId, tongueDirection)
      || resolveHunterContact(hunterTurnMap(), targetId)
      || resolveAma10AfterPlayerTurn(hunterTurnMap())) { drawMap(); return; }
    advanceSideDog();
    if (runtime.pursuitTriggered) return;
    if (beginMimicHunterTurn()) return;
    if (queueCressonFlowerbedMoves(runtime.player)) advanceHunter({ manualAuto: true });
    else if (isA4) advanceHunter({ manualAuto: true, playerArtifact: Boolean(artifact) || a4Move?.usedArtifact });
    else if (["death-will", "lorentz", "summoner"].includes(state.activeHunterId)) advanceHunter({ manualAuto: true });
    else if (state.hunterControlMode === "manual" && state.activeHunterId !== "s") {
      state.manualHunterTurn = "hunter";
      drawMap();
    } else advanceHunter({ bypassC2: true });
  }, "ember-player");
  return true;
}

function advanceSideDog() {
  if (fullyManualControl() || state.floor === 1) return false;
  const map = currentSideConstruction(); const runtime = sideRuntime(map);
  if (!map || !runtime || runtime.hunterAnimating) return false;
  const intrusion = intrusiveCallRevealed();
  if (!intrusion && skipStunnedHunterTurn(state.countermeasures, counterUnitKey("ember-dog"))) { drawMap(); return false; }
  runtime.counterTurns = (runtime.counterTurns || 0) + 1;
  const attackOnContact = () => {
    if (state.activeMapLayer !== "ember" || runtime.player !== runtime.hunter || runtime.pursuitTriggered) return false;
    let totemImpact;
    if (!counterPursuitBlocked((impact) => { totemImpact = impact; })) {
      resolveLayerPursuit(runtime);
      addLog(`余径猎犬追至玩家位置 ${runtime.player}，追猎触发`, "danger");
    } else if (!totemImpact) return false;
    playSideDogAttack(runtime, totemImpact);
    return true;
  };
  const lure = !intrusion && state.countermeasures.instinctTarget;
  const target = lure?.mapKey === `ember:${mapLayerKey(map)}` ? lure.nodeId : runtime.player;
  const moved = advanceLayerHunter(runtime, map, target);
  if (!moved) {
    if (!attackOnContact()) { svg.dataset.lcbStaticRenderKey = ""; drawMap(); }
    return false;
  }
  const mine = mineOnHunterSegment(moved.from, moved.to, map);
  const destination = mine?.node.id || moved.to;
  runtime.hunter = destination;
  const from = sideNodePoint(map.nodes.find((node) => node.id === moved.from), map);
  const to = sideNodePoint(map.nodes.find((node) => node.id === destination), map);
  runtime.animation = "move"; runtime.hunterAnimating = true; svg.dataset.lcbStaticRenderKey = ""; drawMap();
  const token = svg.querySelector('[data-hunter-unit="ember-dog"]');
  animateLayerToken(token, from, to, 680, () => {
    const hitMine = detonateCounterMine(mine, "ember-dog");
    if (!hitMine) resolveMilletField("ember-dog", { from: moved.from, map });
    if (!hitMine && attackOnContact()) return;
    runtime.animation = "idle"; runtime.hunterAnimating = false; svg.dataset.lcbStaticRenderKey = ""; drawMap();
    addLog(`余径猎犬追至 ${runtime.hunter}`, "danger");
  }, "ember-dog");
  return true;
}

function playSideDogAttack(runtime, totemImpact) {
  runtime.animation = "attack"; runtime.hunterAnimating = true; svg.dataset.lcbStaticRenderKey = ""; drawMap();
  const video = svg.querySelector('[data-hunter-unit="ember-dog"] .hunter-video');
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    window.clearTimeout(state.sidePursuitTimer); state.sidePursuitTimer = null;
    video?.removeEventListener("ended", finish);
    video?.removeEventListener("timeupdate", onAttackFrame);
    totemImpact?.();
    runtime.animation = "idle"; runtime.hunterAnimating = false; svg.dataset.lcbStaticRenderKey = ""; drawMap();
    updateReadout();
  };
  const onAttackFrame = () => {
    const hitAt = hunterUnitDefinition("ember-dog")?.animations?.attack?.hitAtSeconds ?? video.duration / 2;
    if (video.currentTime < hitAt || video.seeking) return;
    video.removeEventListener("timeupdate", onAttackFrame);
    totemImpact?.();
  };
  if (video) {
    video.loop = false;
    video.addEventListener("ended", finish, { once: true });
    if (totemImpact) video.addEventListener("timeupdate", onAttackFrame);
    try { video.currentTime = 0; } catch { /* metadata may still be loading */ }
    video.play?.().catch(() => {});
  }
  state.sidePursuitTimer = window.setTimeout(finish, 5000);
}

function moveTreeholePlayer(targetId, { consumeActionPoint = true } = {}) {
  if (fullyManualControl()) return false;
  if (state.pendingArtifactChoice) { setDebugStatus("请先完成右侧的追猎者交互。 "); return false; }
  if (skipPlayerMineStun()) return true;
  if (state.activeMapLayer !== "treehole" || mapActionInProgress() || mimicMovePending()) return false;
  const map = currentTreeholeConstruction(); const runtime = treeholeRuntime(map); if (!map || !runtime) return false;
  if (state.activeHunterId === "a8" && !map.nodes.some((node) => node.id === targetId && !node.disabled && !node.blocked)) return false;
  let destination = targetId;
  const artifactId = state.playerItemUse;
  const artifact = MOVEMENT_ARTIFACTS.find((item) => item.id === artifactId);
  let route = state.activeHunterId === "a8" ? [runtime.player, destination] : mapLayerPlayerRoute(runtime, map, destination);
  if (artifact) {
    if (!playerCanUseMovementArtifact(artifact)) return false;
    const candidates = artifactMoveCandidates({ nodes: map.nodes, position: runtime.player, artifact: artifact.id, memory: state.hunterMemory });
    if (artifact.id === "m07") {
      destination = artifactMoveTarget({ nodes: map.nodes }, runtime.player, artifact.id, candidates)?.id;
      if (!destination) { setDebugStatus("小八界没有合法落点。"); return false; }
    } else if (!candidates.some((node) => node.id === destination)) {
      setDebugStatus(`${artifact.name}不能移动到该树洞节点，请选择合法落点。`);
      return false;
    }
    route = [runtime.player, destination];
  }
  if (!route.length) { setDebugStatus("该树洞节点与当前位置不连通，无法移动。"); return false; }
  const beforeMove = movementSnapshot();
  beginCounterPlayerRound();
  concealCorpseHunters();
  const from = treeholeNodePoint(map.nodes.find((node) => node.id === runtime.player), map);
  const to = treeholeNodePoint(map.nodes.find((node) => node.id === destination), map);
  const previous = runtime.player;
  runtime.player = destination; runtime.moving = true; state.auxiliaryPlayerMoveKey = mapLayerKey(map); state.moving = true; state.operatorFacing = to.x < from.x ? -1 : 1;
  state.lastPlayerPath = route;
  state.playerMoved = true;
  if (consumeActionPoint && (!artifact || artifact.requiresActionPoints)) state.ap = Math.max(0, state.ap - 1);
  if (artifact) consumePlayerMovementArtifact(artifact, destination);
  const landedNode = map.nodes.find((node) => node.id === destination);
  setOperatorAnimation("move", { resetIdle: false });
  drawTreeholeScene();
  const token = svg.querySelector(".treehole-player-token");
  animateLayerToken(token, from, to, Math.max(560, Math.min(1450, pointDistance(from, to) * 1.65)), () => {
    runtime.moving = false; state.auxiliaryPlayerMoveKey = null; state.moving = false; setOperatorAnimation("relax");
    if (destination !== previous) triggerPlayerLandingMine(destination);
    recordUndo(beforeMove);
    addLog(`玩家在树洞移动：${previous} → ${destination}${artifact ? `，使用${artifact.name}` : ""}`, "good");
    if (beginMimicHunterTurn()) return;
    advanceHunter({ manualAuto: true, bypassC2: true, playerArtifact: artifactId || null });
  }, "treehole-player");
  return true;
}
function waitAtCurrentNode(recognizedActionPoints, { explicitSkip = false } = {}) {
  const freeSkip = explicitSkip && state.activeHunterId === "b9";
  if (!freeSkip && state.ap < 1 && !Number.isInteger(recognizedActionPoints)) {
    setDebugStatus("行动力不足，无法原地行动。");
    return false;
  }
  recordUndo();
  beginCounterPlayerRound();
  concealCorpseHunters();
  state.ap = Number.isInteger(recognizedActionPoints) ? recognizedActionPoints : Math.max(0, state.ap - Number(!freeSkip));
  state.playerMoved = false;
  state.playerItemUse = null;
  state.lastPlayerPath = [pursuitPlayer()];
  if ($("#a4PlayerArtifactUsed")) $("#a4PlayerArtifactUsed").checked = false;
  addLog(freeSkip ? "玩家跳过当前回合，剧团喉舌移动一步。" : "玩家原地行动，消耗 1 点行动力。", "good");
  if (state.floor === 1) drawMap();
  else {
    if (state.activeMapLayer === "ember") {
      advanceSideDog();
      if (sideRuntime()?.pursuitTriggered) return true;
    }
    if (resolveAma10AfterPlayerTurn(hunterTurnMap())) return true;
    if (beginMimicHunterTurn()) return true;
    if (state.activeHunterId === "s") releaseSPursuitGrab();
    if (freeSkip) {
      if (state.hunterControlMode === "manual") state.manualHunterTurn = "hunter";
      advanceHunter({ manualAuto: true, skipPlayerTurn: true });
    } else advanceHunter({ manualAuto: true, bypassC2: true, playerArtifact: null, skipPlayerTurn: explicitSkip });
  }
  return true;
}

function canSkipPlayerTurn() {
  return state.sessionInitialized && !fullyManualControl() && !state.hunterPreparation
    && (state.floor === 1 || state.hunterStarted) && Boolean(pursuitPlayer())
    && !mapActionInProgress() && !state.pendingArtifactChoice && !state.counterWaterAim
    && !state.hunterMemory.pursuitTriggered && !state.hunterMemory.b4ChallengePending
    && !state.hunterMemory.itemDemandPending && !state.hunterMemory.fangItemDemandPending
    && !(state.activeMapLayer === "ember" && sideRuntime()?.pursuitTriggered)
    && !state.playerItemUse && !state.counterPlacement && !state.areaSelectMode && !state.dragType && !state.twistMode
    && !state.hunterPlacementMode && !state.hunterMoveMode && !mimicMovePending()
    && !(state.hunterControlMode === "manual" && state.manualHunterTurn === "hunter");
}

function canSkipHunterTurn() {
  return state.sessionInitialized && state.floor !== 1 && Boolean(state.activeHunterId)
    && !fullyManualControl() && !state.hunterPreparation && state.hunterStarted
    && state.activeHunterId !== "s" && !(state.activeHunterId === "zuba" && state.hunterMemory.zubaSolved)
    && (state.activeHunterId !== "beast" || Boolean(state.hunterMemory.beastNextArtifact))
    && !mapActionInProgress() && !state.pendingArtifactChoice && !mimicArtifactReportPending()
    && !state.hunterMemory.pursuitTriggered && !state.hunterMemory.b4ChallengePending
    && !state.hunterMemory.itemDemandPending && !state.hunterMemory.fangItemDemandPending
    && !(state.activeMapLayer === "ember" && sideRuntime()?.pursuitTriggered)
    && !state.counterWaterAim && !state.counterPlacement && !state.hunterPlacementMode
    && !state.areaSelectMode && !state.dragType && !state.twistMode
    && (state.hunterControlMode !== "manual" || state.manualHunterTurn === "hunter");
}

function canWaitAtCurrentNode(target) {
  return target === pursuitPlayer()
    && !state.playerItemUse && !twistedDestination(target);
}

function resolveAma10AfterPlayerTurn(map = hunterTurnMap()) {
  if (state.activeHunterId !== "ama10" || !state.hunterStarted || state.hunterPreparation
    || state.hunterMemory.pursuitTriggered || state.activeMapLayer === "treehole" || !state.hunter) return false;
  if (hunterCounterStun("primary") > 0 || Number(state.hunterMemory.sleepUntil || 0) >= state.hunterSteps + 1) return false;
  const hunter = createHunter("ama10", state.hunter);
  hunter.steps = state.hunterSteps;
  const context = buildHunterContext(map, hunter, pursuitPlayer());
  const prevStreak = Number(state.hunterMemory.ama10OutOfRangeStreak || 0);
  const attacks = hunter.settlePlayerTurn({ ...context, hunter: state.hunter, turn: Math.max(1, state.hunterSteps) });
  const nextStreak = Number(state.hunterMemory.ama10OutOfRangeStreak || 0);
  if (attacks.length) {
    let triggered = false;
    for (const command of attacks) {
      const result = applyHunterCommand(command, map);
      if (result.attack && !result.protected) triggered = true;
    }
    if (triggered) {
      drawMap();
      if (!state.hunterAnimating) {
        state.hunterAnimating = true;
        playHunterSequence([{ animation: "skill_begin", duration: 1000, waitForEnd: true }], () => {
          state.hunterAnimating = false;
          setHunterAnimation("idle");
          drawMap();
        });
      }
      return true;
    }
    return false;
  }
  if (nextStreak === 1) {
    addLog("警告：玩家脱离 AMa-10 城防炮范围（1/2），下回合行动结束仍处于范围外将触发追猎！", "warning");
  } else if (prevStreak > 0 && nextStreak === 0) {
    addLog("玩家已回到 AMa-10 城防炮范围内，脱离计数已重置。", "good");
  }
  return false;
}

function resolveHunterContact(map, player, { units = hunterUnitsSnapshot(), turn = state.hunterSteps + 1 } = {}) {
  if (state.floor === 1 || state.activeMapLayer === "treehole" || state.hunterMemory.pursuitTriggered
    || (state.activeHunterId !== "b6" && Number(state.hunterMemory.sleepUntil || 0) >= turn)) return false;
  for (const { unitId, hunterId, position } of units) {
    if (position !== player || hunterId === "a4-pawn" || hunterCounterStun(unitId)) continue;
    const hunter = createHunter(hunterId, position);
    const context = buildHunterContext(map, hunter, player, { moveBudget: 0 });
    const commands = hunter.attack({ ...context, unitId, turn });
    for (const command of commands) {
      applyHunterCommand({ ...command, unitId: command.unitId || unitId }, map);
    }
    if (state.hunterMemory.pursuitTriggered || state.hunterMemory.itemDemandPending || state.hunterMemory.b4ChallengePending) return true;
  }
  return false;
}

function movePlayer(target, { recognizedActionPoints = null } = {}) {
  if (fullyManualControl() || beastDrawInProgress()) return false;
  if (state.activeHunterId === "b4" && state.hunterMemory.b4ChallengePending) { updateB4ChallengeControls(); return; }
  if (state.pendingArtifactChoice) { setDebugStatus("请先完成右侧的追猎者交互。 "); return false; }
  if (state.hunterPreparation || (state.floor !== 1 && !state.hunterStarted)) {
    setDebugStatus("准备阶段请点击节点或拖动角色设置起点。点击正式开始后可按路线移动。");
    return false;
  }
  if (skipPlayerMineStun()) return true;
  if (state.dragType) {
    const node = nodeMap().get(target);
    if (node?.type === "empty") { addMarker(target, state.dragType, false); state.dragType = null; setDebugStatus("标记已放置，可继续选择其它节点。"); }
    else setDebugStatus("调试标记只能放在地图空地。");
    return;
  }
  if (state.twistMode) { addTwistedLink(target); return; }
  if (state.activeMapLayer === "treehole" || mapActionInProgress() || state.hunterMoveMode || mimicMovePending()
    || (state.hunterControlMode === "manual" && state.manualHunterTurn === "hunter")) return false;
  const onEmber = state.activeMapLayer === "ember";
  const sideMap = state.sideVisible ? currentSideConstruction() : null;
  const targetIsEmber = nodeMap(sideMap).has(target);
  let targetNode = nodeMap(targetIsEmber ? sideMap : currentConstruction()).get(target);
  if (!targetNode || (state.activeHunterId === "a8" && (targetNode.disabled || targetNode.blocked))) return false;
  if (canWaitAtCurrentNode(target)) return waitAtCurrentNode(recognizedActionPoints);
  const movement = playerKingdomMovement();
  if (intrusiveCallRevealed() || movement.artifactsBlocked) state.playerItemUse = null;
  // The player's click destination is authoritative.  A tunnel is entered
  // only when the clicked node itself is an endpoint; portal shortcuts used
  // by hunter path planning must never silently change a player's landing.
  const artifactMoveId = state.playerItemUse || "";
  const artifactDefinition = MOVEMENT_ARTIFACTS.find((item) => item.id === artifactMoveId);
  const isA4 = state.activeHunterId === "a4" && state.hunterStarted;
  const playerOrigin = pursuitPlayer();
  let a4UsedArtifact = Boolean(artifactDefinition);
  let route;
  if (artifactDefinition) {
    if (!playerCanUseMovementArtifact(artifactDefinition)) {
      setDebugStatus("加工品次数或行动力不足。");
      return false;
    }
    const artifactMap = playerArtifactMap();
    const legalTargets = playerArtifactCandidates(artifactMap, playerOrigin, artifactMoveId);
    if (artifactMoveId === "m07") {
      targetNode = artifactMoveTarget(artifactMap, playerOrigin, artifactMoveId, legalTargets);
      if (!targetNode) { setDebugStatus("小八界没有合法落点。"); return false; }
      target = targetNode.id;
    } else if (!legalTargets.some((node) => node.id === target)) {
      setDebugStatus(`${artifactDefinition.name}不能移动到该节点，请选择高亮范围内的目的地。`);
      return false;
    }
    route = [playerOrigin, target];
  } else if (movement.footOnly && !movement.allowedNodeIds.includes(target)) {
    setDebugStatus("光环内请沿道路徒步移动，中途只可经过空地。");
    return false;
  } else if (targetIsEmber) {
    // Players may enter Ember directly without adding a road to the hunter graph.
    return moveSidePlayer(target, { recognizedActionPoints });
  } else if (isA4) {
    const move = a4PlayerMove(playerOrigin, target, currentConstruction(), { crossingEmber: onEmber });
    route = move.route;
    a4UsedArtifact = move.usedArtifact;
  } else if (onEmber || state.activeHunterId === "a8") route = [playerOrigin, target];
  else {
    const roadRoute = movement.footOnly ? movement.routes.get(target) : playerPath(playerOrigin, target, currentConstruction(), true);
    route = roadRoute?.length ? roadRoute : [playerOrigin, target];
  }
  if (nodeMap(sideMap).has(target)) return moveSidePlayer(target, { artifact: artifactDefinition, recognizedActionPoints });
  const crossLayerStart = onEmber ? sideNodePoint(nodeMap(sideMap).get(playerOrigin), sideMap) : null;
  let portalDestination = twistedDestination(target);
  if (artifactDefinition || (isA4 && a4UsedArtifact)) portalDestination = null;
  const firewallEffect = [...state.mapEffects].reverse().find((effect) => effect.effect === "flame-mark");
  const firewallEdges = firewallEffect?.wallEdges?.length
    ? firewallEffect.wallEdges
    : state.hunterMemory?.firewallEdges;
  const firewallMap = onEmber ? hunterTurnMap() : currentConstruction();
  const firewallBlocked = state.activeHunterId === "a9"
    && firewallBlocksPlayerMovement(
      nodeMap(firewallMap), firewallEdges, playerOrigin, target, route, portalDestination,
      (node) => nodePoint(node, firewallMap),
    );
  const map = currentConstruction(); const nodes = nodeMap(map); const previous = state.player; const usesPortal = Boolean(portalDestination); const beforeMove = movementSnapshot();
  const tongueDirection = tonguePlayerDirection(playerOrigin);
  const startPoint = nodePoint(nodes.get(previous), map); const targetPoint = nodePoint(nodes.get(target), map);
  if (crossLayerStart) setMapLayer("main", { transition: false });
  const stationaryB9Action = state.activeHunterId === "b9" && target === previous && !usesPortal && !crossLayerStart;
  const playerActionStarted = target !== previous || usesPortal || Boolean(crossLayerStart) || stationaryB9Action;
  if (isA4 && playerActionStarted) $("#a4PlayerArtifactUsed").checked = false;
  if (playerActionStarted) beginCounterPlayerRound();
  if (playerActionStarted) concealCorpseHunters();
  state.moving = true; updateTurnIndicator(); updateCounterControls(); state.operatorFacing = targetPoint.x < (crossLayerStart || startPoint).x ? -1 : 1; cancelOperatorSpecialAction(); setOperatorAnimation("move", { resetIdle: false });
  if (state.activeHunterId === "s" && playerActionStarted) releaseSPursuitGrab();
  scheduleSPursuitFrame();
  addLog(`玩家：${nodeLabel(nodeMap(onEmber ? sideMap : map).get(playerOrigin))} → ${nodeLabel(nodes.get(target))}`, "good");
  syncOperatorVideo();
  const finish = () => {
    if (!state.moving) return;
    state.lastPlayerPath = ["death-will", "b9"].includes(state.activeHunterId)
      ? [playerOrigin, state.player]
      : [...route];
    if (target !== previous || usesPortal || crossLayerStart) triggerPlayerLandingMine(portalDestination || target);
    // A player-selected passage is an explicit action even when the player
    // is already standing on its entrance. Do not infer the cost only from
    // the final coordinate: the same-node portal case otherwise looks like a
    // free re-click and skips the teleport entirely.
    const playerActionCompleted = target !== previous || usesPortal || Boolean(crossLayerStart) || stationaryB9Action;
    state.playerMoved = playerActionCompleted && !stationaryB9Action;
    // Action points are charged per completed player action, not per edge in
    // the shortest route. A single click may travel across several connected
    // nodes, but it still consumes exactly one AP; selecting a portal while
    // already on its endpoint is also an explicit action.
    const actionPointCost = playerActionCompleted && (!artifactDefinition || artifactDefinition.requiresActionPoints) ? 1 : 0;
    state.ap = Math.max(0, state.ap - actionPointCost);
    if (artifactDefinition) {
      consumePlayerMovementArtifact(artifactDefinition, target);
      const bonusLabel = artifactDefinition.bonus?.hope ? `；希望 +${artifactDefinition.bonus.hope}`
        : artifactDefinition.bonus?.ingots ? `；源石锭 +${artifactDefinition.bonus.ingots}`
          : artifactDefinition.bonus?.actionPoints ? `；行动力 +${artifactDefinition.bonus.actionPoints}` : "";
      addLog(`玩家使用${artifactDefinition.name}：${nodeLabel(nodeMap(onEmber ? sideMap : map).get(playerOrigin))} → ${nodeLabel(nodes.get(target))}${bonusLabel}`, "good");
    }
    if (Number.isInteger(recognizedActionPoints)) state.ap = recognizedActionPoints;
    recordUndo(beforeMove);
    state.moving = false; setOperatorAnimation("relax");
    if (state.activeHunterId === "b6" && !state.hunterMemory.enraged) {
      const b6 = createHunter("b6", null);
      b6.resolveArrival(buildHunterContext(map, b6)).forEach((command) => applyHunterCommand(command, map));
    }
    if (firewallBlocked && playerActionCompleted) {
      const result = applyHunterCommand({ type: "attack", target: pursuitPlayer(), trigger: "firewall-crossing" }, currentConstruction());
      if (result.attack && !result.protected) {
        addLog("玩家移动线穿过熔戈者火墙，触发追猎。", "danger");
        drawMap();
        return;
      }
    }
    const landings = target !== previous || crossLayerStart ? [target] : [];
    if (portalDestination) landings.push(portalDestination);
    if (resolveSealPursuit(landings, map)) {
      drawMap();
      return;
    }
    if (playerActionCompleted && resolveTongueDirection(playerOrigin, state.player, tongueDirection)) {
      drawMap();
      return;
    }
    if (playerActionCompleted && resolveHunterContact(map, state.player)) {
      drawMap();
      return;
    }
    if (playerActionCompleted && resolveAma10AfterPlayerTurn(hunterTurnMap())) return;
    const flowerbedTriggered = playerActionCompleted && queueCressonFlowerbedMoves(state.player);
    if (isA4 && playerActionCompleted) {
      advanceHunter({ manualAuto: true, playerArtifact: a4UsedArtifact });
      return;
    }
    if (["lorentz", "summoner"].includes(state.activeHunterId) && playerActionCompleted) {
      advanceHunter({ manualAuto: true });
      return;
    }
    if (state.floor === 1) { drawMap(); return; }
    if (state.activeHunterId === "c2") {
      state.c2PlayerSteps = 0;
      if (state.hunterControlMode === "manual") {
        state.manualHunterTurn = "hunter";
        setDebugStatus("C-2：玩家完成移动，追猎者现在行动。可直接点选目标，或按规则自动行动。 ");
        drawMap();
        return;
      }
      advanceHunter({ bypassC2: true });
      return;
    }
    if (playerActionCompleted && beginMimicHunterTurn()) return;
    if (flowerbedTriggered) {
      if (state.hunterControlMode === "manual") state.manualHunterTurn = "hunter";
      advanceHunter();
      return;
    }
    if (state.activeHunterId === "death-will" && playerActionCompleted) {
      advanceHunter({ manualAuto: true });
      return;
    }
    if (state.hunterControlMode === "manual") {
      if (playerActionCompleted) {
        state.manualHunterTurn = "hunter";
        setDebugStatus("轮到追猎者移动：直接点击地图选择目标，或按追猎规则自动行动。 ");
      }
      drawMap();
      return;
    }
    advanceHunter();
  };
  // The selected destination controls the operator animation: move in a
  // straight line to the clicked node, independent of the graph route used
  // for reachability/rule checks. Entering a tunnel continues as a second
  // animated segment from the entrance to its paired landing; do not redraw
  // the map between those segments or the token briefly flashes at the door.
  const enterTarget = () => {
    state.player = portalDestination || target;
    if (portalDestination) addLog(`玩家通过曲折密道：${nodeLabel(nodes.get(target))} → ${nodeLabel(nodes.get(portalDestination))}`, "good");
    finish();
  };
  if (target === previous && !usesPortal && !crossLayerStart) { window.setTimeout(finish, 80); return true; }
  const motionStartPoint = crossLayerStart || startPoint;
  const distance = Math.hypot(targetPoint.x - motionStartPoint.x, targetPoint.y - motionStartPoint.y);
  const duration = mapLayerPlayerMotionDuration(distance);
  const token = svg.querySelector("[data-player-token]");
  const animationPoints = [{ x: 0, y: 0 }];
  const animationDurations = []; const teleportSegments = [];
  if (crossLayerStart) {
    const points = mapLayerPlayerMotionPoints(startPoint, crossLayerStart, targetPoint);
    animationPoints[0] = points[0];
    animationPoints.push(points[1]);
    animationDurations.push(duration);
  } else if (target !== previous) {
    animationPoints.push({ x: targetPoint.x - startPoint.x, y: targetPoint.y - startPoint.y });
    animationDurations.push(duration);
  }
  if (portalDestination) {
    const destinationPoint = nodePoint(nodes.get(portalDestination), map);
    animationPoints.push({ x: destinationPoint.x - startPoint.x, y: destinationPoint.y - startPoint.y });
    animationDurations.push(HUNTER_PORTAL_MS);
    teleportSegments.push(animationDurations.length - 1);
  }
  const totalDuration = animationDurations.reduce((sum, value) => sum + value, 0);
  if (!token) { window.setTimeout(enterTarget, totalDuration); return true; }
  if (crossLayerStart) token.setAttribute("transform", `translate(${animationPoints[0].x.toFixed(3)} ${animationPoints[0].y.toFixed(3)})`);
  animatePlayerTrajectory(token, animationPoints, animationDurations, teleportSegments, enterTarget);
  return true;
}
function drainPendingHunterAdvances() {
  if (state.pendingHunterAdvances <= 0) return;
  if (state.activeHunterId === "b5" && state.hunterMemory.pursuitTriggered) { state.pendingHunterAdvances = 0; return; }
  if (state.activeHunterId !== "c2" && state.activeHunterId !== "b5") {
    state.pendingHunterAdvances = 0;
    return;
  }
  state.pendingHunterAdvances -= 1;
  const manualAuto = state.activeHunterId === "b5";
  window.setTimeout(() => advanceHunter({ bypassC2: true, manualAuto }), 0);
}
function advanceHunter({ force = false, bypassC2 = false, manualAuto = false, playerArtifact = state.playerItemUse, skipPlayerTurn = false, skipMovement = false, onSettled } = {}) {
  if (fullyManualControl() || state.floor === 1) return;
  if (state.hunterPreparation || !state.hunterStarted) { setDebugStatus("当前处于追猎准备阶段，请先点击正式开始。 "); return; }
  if (state.hunterAnimating || state.pendingArtifactChoice || beastDrawInProgress()) return;
  if (state.activeHunterId === "beast" && (state.hunterMemory.pursuitTriggered || !state.hunterMemory.beastNextArtifact)) {
    drawMap();
    return;
  }
  if (state.hunterMemory.b4ChallengePending) { updateB4ChallengeControls(); return; }
  if (state.hunterMemory.itemDemandPending) { updateC4ItemDemandControls(); return; }
  if (state.hunterMemory.fangItemDemandPending) { updateFangItemDemandControls(); return; }
  if (state.activeHunterId === "zuba" && state.hunterMemory.zubaSolved) return;
  if (state.activeHunterId === "s") {
    state.playerItemUse = null; state.playerMoved = false;
    drawMap();
    return;
  }
  if (!force && state.hunterControlMode === "manual" && !manualAuto && !state.hunterMemory.artifactTurnReady && !(state.activeHunterId === "b5" && state.pendingHunterAdvances > 0)) { setDebugStatus("追猎者处于手动控制；本次自动推进已跳过。"); return; }
  if (force && state.hunterControlMode === "manual" && state.manualHunterTurn !== "hunter") {
    setDebugStatus("当前轮到玩家移动，追猎者尚未进入行动回合。 ");
    updateTurnIndicator();
    return;
  }
  if (force) {
    // The button is an explicit debugging override: advance immediately and
    // clear any half-turn debt so the next player move starts a fresh pair.
    state.c2PlayerSteps = 0;
    state.pendingHunterAdvances = 0;
  } else if (state.activeHunterId === "c2" && !bypassC2 && !manualAuto) {
    addLog(`C-2：还需玩家行动 ${Math.max(0, 2 - state.c2PlayerSteps)} 步，追猎者暂不推进。`, "warning");
    setDebugStatus(`C-2：玩家已行动 ${state.c2PlayerSteps}/2 步，追猎者等待中。`);
    drawMap();
    return;
  }
  const map = hunterTurnMap();
  const nodes = nodeMap(map);
  const hunter = createHunter(state.activeHunterId, state.hunter); hunter.steps = state.hunterSteps;
  const units = hunterUnitsSnapshot();
  const stunnedUnits = stunnedHunterUnits(units);
  const ownerStunned = stunnedUnits.has(hunterTurnOwner());
  const skipStunnedTurn = ownerStunned && units.every(({ unitId, hunterId }) => hunterId === "a4-pawn" || stunnedUnits.has(unitId));
  // Only units stunned before the action spend a stun turn. A mine hit while
  // moving stops the current action and leaves both upcoming skips intact.
  const settleStuns = () => settleHunterStuns(stunnedUnits);
  if (skipStunnedTurn || (state.activeHunterId !== "b6" && Number(state.hunterMemory.sleepUntil || 0) >= state.hunterSteps + 1)) {
    if (skipStunnedTurn) {
      if (["black-snake", "terminal"].includes(state.activeHunterId)) {
        const context = buildHunterContext(map, hunter, pursuitPlayer());
        context.turn = state.hunterSteps;
        context.advanceExistingHazardsOnly = true;
        const options = { existingHazard: true };
        const previousHits = hunter.attack(context);
        hunter.move(context).forEach((command) => applyHunterCommand(command, map, options));
        const hits = previousHits.length ? previousHits : hunter.attack(context);
        hits.forEach((command) => applyHunterCommand(command, map, options));
      }
    } else if (!ownerStunned) {
      state.hunterSteps += 1;
    }
    settleStuns();
    state.countermeasures.instinctTarget = null;
    state.playerItemUse = null; state.playerMoved = false; state.hunterMemory.guessFlowerbed = false;
    completeManualHunterTurn();
    if (state.activeHunterId === "beast") delete state.hunterMemory.beastNextArtifact;
    if (state.activeHunterId === "dice") delete state.hunterMemory.diceNextSteps;
    addLog(`${hunterDisplayName()} ${skipStunnedTurn ? "眩晕" : "休眠"}中，本回合跳过行动。`, "warning");
    drawMap(); drainPendingHunterAdvances(); onSettled?.(); return;
  }
  if (state.activeHunterId === "b6") { advanceB6Hunter(map, { skipMovement, onSettled }); return; }
  if (!skipMovement && !ownerStunned && requestHunterArtifactForAction()) return;
  concealCorpseHunters();
  const profile = hunterDefinition(state.activeHunterId);
  const context = buildHunterContext(map, hunter, pursuitPlayer(), { units });
  const movementTarget = hunterTargetPlayer();
  if (state.activeHunterId === "b9") {
    // Follow the route shown before the player moved, or redirect it to the active lure.
    const origin = state.lastPlayerPath[0];
    const playerOrigin = state.playerMoved && nodes.has(origin) ? origin : context.player;
    context.threadPath = tongueTurnRoute(playerOrigin, map);
    clearHunterPreview();
  }
  // A-2 can still move the other king when the primary king is stunned.
  const diceTurn = state.activeHunterId === "dice";
  const normalBudget = ownerStunned ? (state.activeHunterId === "a2" ? 1 : 0)
    : hunter.beginTurn(skipMovement ? 0 : diceTurn ? state.hunterMemory.diceNextSteps : undefined);
  context.moveBudget = skipMovement ? 0 : normalBudget;
  context.skipMovement = skipMovement;
  if (diceTurn) delete state.hunterMemory.diceNextSteps;
  context.turn = hunter.steps;
  context.hunter = hunter.position;
  context.primaryStunned = stunnedUnits.has("primary");
  context.stunnedUnits = stunnedUnits;
  context.skipPlayerTurn = skipPlayerTurn;
  context.playerItemUse = state.activeHunterId === "a8" ? null : playerArtifact;
  const movementContext = movementTarget === context.player || ["a3", "a4"].includes(state.activeHunterId)
    ? context : { ...context, ...hunterTargetContext(map, hunter.position, movementTarget) };
  // Keep the warning visible during A-3's windup. Impact replaces it on contact.
  state.mapEffects = state.mapEffects.filter((effect) =>
    !Number.isFinite(Number(effect.expiresTurn)) || Number(effect.expiresTurn) >= hunter.steps
    || (state.activeHunterId === "a3" && effect.effect === "artillery-lock" && Number(effect.dueTurn) === hunter.steps));
  state.hunterSteps = hunter.steps;
  if (state.activeHunterId === "a2") {
    advanceA2Hunter({ map, nodes, hunter, context, movementContext, onSettled: () => { settleStuns(); onSettled?.(); } });
    return;
  }
  if (state.activeHunterId === "fang" && hunter.shouldSteal(hunter.steps, state.hunterMemory)) {
    const [demand] = hunter.move(context);
    state.hunterMoveMode = false;
    state.hunterMoveReachable = [];
    state.playerItemUse = null;
    state.playerMoved = false;
    state.hunterAnimating = true;
    drawMap();
    playHunterSequence([{ animation: "skill", duration: 1880, waitForEnd: true }], () => {
      state.hunterAnimating = false;
      setHunterAnimation("idle");
      applyHunterCommand(demand, map);
      drawMap();
    });
    return;
  }
  const previousPhase = state.hunterPhase;
  const previousMode = state.hunterMode;
  const transformedBeforeTurn = Boolean(state.hunterMemory.enraged);
  const mimicArtifactUsed = state.activeHunterId === "a8" && !skipMovement ? state.mimicArtifact : "";
  const plan = ["lorentz", "summoner"].includes(state.activeHunterId)
    ? [...hunter.move(context), ...hunter.attack(context)]
    : state.activeHunterId === "b3"
      ? [...hunter.attack(context), ...hunter.move({ ...movementContext, memory: { ...context.memory } }, context)]
      : [...hunter.attack(context), ...hunter.move(movementContext, context)];
  // Some movement rules issue fixed jumps or companion moves regardless of the budget.
  const commands = skipMovement
    ? plan.filter((command) => command.type !== "move" && command.type !== "use-item")
    : plan;
  state.hunterMemory.artifactTurnReady = "";
  if (state.activeHunterId === "a8") state.mimicArtifact = "";
  state.selectedHunterArtifact = "";
  const a3Impact = state.activeHunterId === "a3"
    ? commands.find((command) => command.type === "effect" && command.effect === "artillery-impact")
    : null;
  if (a3Impact?.nodeId && nodes.has(a3Impact.nodeId)) {
    state.hunter = a3Impact.nodeId;
    hunter.position = a3Impact.nodeId;
  }
  const plannedMoveCount = commands.filter((command) => command.type === "move").length;
  const transformThisTurn = state.activeHunterId === "b6"
    && commands.some((command) => command.type === "effect" && command.effect === "b6-transform");
  if (transformThisTurn) state.hunterMemory.b6TransformPending = true;
  const visual = hunter.visualStateForTurn({
    phase: state.hunterPhase,
    turn: context.turn,
    mode: state.hunterMode,
    memory: state.hunterMemory,
    moveBudget: context.moveBudget,
    plannedMoveCount,
    transformed: transformedBeforeTurn,
  });
  const initialHunter = state.hunter;
  // Movement uses the phase that is currently visible. A phase transition is
  // committed only once the token has reached its destination and is standing.
  // Jet mode is selected before movement because the move itself is the jump.
  const movementMode = visual.transitionTiming === "after-move" ? previousMode : (visual.mode || previousMode);
  // B-6 appends its transform effect after the ordinary one-step movement.
  // Keep that movement on the pre-transform clip; Start is played once the
  // move has settled, after which the transformed idle/attack/move set is used.
  const movementVisual = {
    ...visual,
    phase: previousPhase,
    mode: movementMode,
    transformed: Boolean(visual.transformed && !transformThisTurn),
  };
  const beforeTransition = visual.preludeBefore || (visual.transitionTiming === "before-move" ? visual.prelude || [] : []);
  const afterTransition = visual.preludeAfter || (visual.transitionTiming === "after-move" ? visual.prelude || [] : []);
  // Despawn commands are logical state changes, but C-3's disappearing
  // knight must remain on screen while its Die clip plays. Resolve those
  // clips before applying the command list; applyHunterCommand() then removes
  // the token once the prelude has finished.
  const despawnPrelude = commands
    .filter((command) => command.type === "despawn" && command.animation)
    .map((command) => ({
      unitId: command.unitId || command.actor || "primary",
      animation: command.animation,
      waitForEnd: true,
      duration: Number(command.animationDuration) || 1000,
      playbackRate: Number(command.playbackRate) || 1,
      repeat: Number(command.repeat) || 1
    }));
  const transformPrelude = commands
    .filter((command) => command.type === "transform" && command.animation)
    .map((command) => ({
      animation: command.animation,
      duration: Number(command.animationDuration) || 1000,
      playbackRate: Number(command.playbackRate) || 1,
      repeat: Number(command.repeat) || 1
    }));
  const kingdomPrelude = state.activeHunterId === "b3" && commands.some((command) => command.castKingdom)
    ? [{ animation: "skill_01", waitForEnd: true, duration: 1500 }]
    : [];
  const commandPrelude = [...beforeTransition, ...transformPrelude, ...despawnPrelude];
  commandPrelude.push(...kingdomPrelude);
  state.hunterSteps = hunter.steps; state.hunterPhase = previousPhase; state.hunterMode = movementVisual.mode; state.hunterAnimating = true;
  drawMap();
  playHunterSequence(commandPrelude, () => {
    const kingdomCast = commands.find((command) => command.effect === "kingdom" && command.castKingdom);
    if (kingdomCast) {
      applyHunterCommand(kingdomCast, map);
      drawMap();
    }
    let moved = 0; let usedPassage = false; let attacked = false; const attackingUnits = new Set(); let attackCommand = null;
    let totemHit;
    const applyTurnCommand = (command) => applyHunterCommand(command, map, {
      deferTotemImpact: (impact) => { totemHit = { command, unitId: command.unitId || command.actor || "primary", impact }; },
    });
    const deferredB6Summons = [];
    const flowerbed = commands.find((command) => command.effect === "flowerbed");
    let bolivarTakeoff = null;
    const trajectories = new Map();
    const ensureTrajectory = (unitId, position) => {
      if (!trajectories.has(unitId)) trajectories.set(unitId, { unitId, points: [hunterPointAt(position, map)] });
      return trajectories.get(unitId);
    };
    ensureTrajectory("primary", initialHunter);
    state.hunterUnits.filter((unit) => unit?.alive !== false && unit.position).forEach((unit) => {
      ensureTrajectory(unit.unitId, unit.position);
    });
    commands.forEach((command) => {
      if (command === kingdomCast || command === flowerbed) return;
      const unitId = command.unitId || command.actor || "primary";
      // B-6's pre-transform attack (for example when it reaches the player)
      // must not resolve before the Start clip.  The post-transform range is
      // evaluated after that clip instead.
      if (transformThisTurn && state.activeHunterId === "b6" && command.type === "attack") return;
      if (state.activeHunterId === "b6"
        && command.type === "effect"
        && command.effect === "summon"
        && command.summonId === "b6-summon") {
        // The summon becomes visible only after B-6 has completed its Skill
        // animation. Keep the command pending while movement is animated.
        deferredB6Summons.push(command);
        return;
      }
      if (state.activeHunterId === "a10" && command.type === "effect" && command.effect === "bolivar-takeoff") {
        bolivarTakeoff = command;
        return;
      }
      if (command.type === "spawn") ensureTrajectory(unitId, command.position || state.hunter);
      const from = unitPosition(unitId);
      const result = applyTurnCommand(command); hunter.position = state.hunter;
      if (result.moved) {
        // Crossing an already-paired endpoint is a zero-cost portal transfer;
        // stepping onto an endpoint from an ordinary road still consumes one
        // movement as usual.
        if (result.consumedMove !== false) moved += 1;
        const after = unitPosition(unitId);
        const trajectory = ensureTrajectory(unitId, from || after);
        if (flowerbed && unitId === "primary" && !result.stoppedBeforeCommand) {
          trajectory.onLanding = () => plantCressonFlowerbed(map, after);
        }
        const commandPoint = !result.stoppedBeforeCommand && hunterNode(result.moveTo ?? command.to, map);
        if (result.implicitPortal) {
          const landingPoint = nodes.get(result.implicitPortal.to);
          if (landingPoint) {
            const segmentIndex = trajectory.points.length - 1;
            trajectory.points.push(nodePoint(landingPoint, map));
            trajectory.teleports = [...(trajectory.teleports || []), segmentIndex];
          }
        }
        if (commandPoint) {
          const segmentIndex = trajectory.points.length - 1;
          trajectory.points.push(nodePoint(commandPoint, map));
          // A direct endpoint-to-pair command is the zero-cost transfer. If
          // the command merely lands on an endpoint, the portal segment is
          // appended below after the road segment.
          if (result.portal?.from === from && result.portal?.to === command.to) {
            trajectory.teleports = [...(trajectory.teleports || []), segmentIndex];
          }
        }
        const point = nodes.get(after);
        if (point && result.portal && after !== command.to) {
          const segmentIndex = trajectory.points.length - 1;
          trajectory.points.push(nodePoint(point, map));
          trajectory.teleports = [...(trajectory.teleports || []), segmentIndex];
        }
      }
      if (result.passage) usedPassage = true;
      if (result.attack) { attacked = true; attackingUnits.add(unitId); attackCommand ||= result.attackCommand || command; }
    });
    if (state.activeHunterId === "lorentz" || (state.activeHunterId === "summoner" && attacked)) drawMap();
    if (!attacked && !transformThisTurn) {
      const followUpAttacks = hunter.attack({ ...context, hunter: state.hunter, turn: hunter.steps });
      followUpAttacks.forEach((command) => { const unitId = command.unitId || command.actor || "primary"; const result = applyTurnCommand(command); if (result.attack) { attacked = true; attackingUnits.add(unitId); attackCommand ||= result.attackCommand || command; } });
    }
    if (!attacked && !transformThisTurn) for (const unit of state.hunterUnits.filter((candidate) => candidate.alive !== false && candidate.position && candidate.hunterId !== "a4-pawn")) {
      const unitHunter = createHunter(unit.hunterId || state.activeHunterId, unit.position);
      const contact = unit.unitId === "death-will-proto" ? deathWillProtoAttack() : null;
      const unitAttacks = contact ? [contact] : unitHunter.attack({ ...context, hunter: unit.position, turn: hunter.steps, unitId: unit.unitId });
      unitAttacks.forEach((command) => { const appliedCommand = { ...command, unitId: unit.unitId }; const result = applyTurnCommand(appliedCommand); if (result.attack) { attacked = true; attackingUnits.add(unit.unitId); attackCommand ||= result.attackCommand || appliedCommand; } });
      if (attacked) break;
    }
    state.playerItemUse = null; state.playerMoved = false; state.hunterMemory.guessFlowerbed = false;
    if (mimicArtifactUsed) state.mimicArtifact = "";
    if (!attacked) addLog(state.activeHunterId === "corpse"
      ? `${hunterDisplayName(profile)} 已完成行动，位置隐匿。`
      : `${hunterDisplayName(profile)} 执行 ${moved} 个移动指令${usedPassage ? "并通过曲折密道" : ""}，当前位置 ${nodeLabel(hunterNode(state.hunter, map))}`, state.hunter === state.player ? "danger" : "");
    const postVisual = { ...visual, transformed: Boolean(state.hunterMemory.enraged) };
    const finish = () => {
      // The token is now stationary. Commit the new phase/mode and play any
      // transition clip at the destination, then settle into idle/attack.
      state.hunterPhase = visual.phase ?? previousPhase;
      state.hunterMode = visual.mode || previousMode;
      const idle = hunter.animationFor("idle", postVisual);
      const settle = () => {
        state.hunterAnimating = false;
        if (state.activeHunterId === "beast") delete state.hunterMemory.beastNextArtifact;
        completeManualHunterTurn();
        settleStuns();
        state.countermeasures.instinctTarget = null;
        attackingUnits.forEach((unitId) => { delete state.hunterUnitAnimations[unitId]; });
        setHunterAnimation(idle);
        for (const command of commands.filter((item) => item.type === "use-item" && (item.automatic || item.mimic))) {
          const unitId = command.unitId || command.actor || "primary";
          delete state.hunterMemory.activeArtifactByUnit?.[unitId];
        }
        drawMap();
        if (mimicArtifactUsed) updateHunterArtifactControls("本次加工品已消耗，请为下一次移动重新选择");
        if (state.activeHunterId === "c2" || state.activeHunterId === "b5") drainPendingHunterAdvances();
        onSettled?.();
      };
      const playDeferredB6Summon = (onfinish) => {
        if (!deferredB6Summons.length) { onfinish(); return; }
        playHunterSequence([{ animation: "skill", duration: 2600 }], () => {
          deferredB6Summons.forEach((command) => applyHunterCommand(command, map));
          drawMap();
          onfinish();
        });
      };
      const playResolvedAttack = () => {
        if (state.activeHunterId === "a3") { totemHit?.impact(); settle(); return; }
        const wave = state.activeHunterId === "a5" ? startTheresisWarning(attackCommand, map) : null;
        const releaseWave = () => {
          if (wave.releasedAt !== null) return;
          releaseTheresisSlash(wave);
          if (totemHit?.unitId === "primary") window.setTimeout(totemHit.impact, wave.duration * .8);
        };
        const sequences = [...attackingUnits].map((unitId) => {
          const attackUnitId = unitId;
          const unitCommand = (totemHit?.unitId === unitId ? totemHit.command : null)
            || commands.find((command) => command.type === "attack" && (command.unitId || command.actor || "primary") === unitId) || attackCommand || {};
          const animation = unitCommand.animation || hunter.animationFor("attack", postVisual);
          const requestedPlaybackRate = Number(unitCommand.playbackRate);
          const attackPlaybackRate = Number.isFinite(requestedPlaybackRate) && requestedPlaybackRate > 0
            ? requestedPlaybackRate
            : hunterPlaybackRateForUnit(unitId);
          return [{
            unitId: attackUnitId,
            animation,
            duration: Number(unitCommand.duration) || (wave ? 2500 : 1000),
            playbackRate: attackPlaybackRate,
            repeat: Number(unitCommand.repeat) || 1,
            ...(wave && unitId === "primary" ? {
              cueAtSeconds: THERESIS_SWING_COMPLETE_SECONDS,
              onEndCue: releaseWave,
            } : attackImpactStep(unitId, animation, totemHit?.unitId === unitId ? totemHit.impact : null)),
          }];
        });
        const playAttackClips = () => {
          attackingUnits.forEach((unitId) => [...svg.querySelectorAll("[data-hunter-unit]")].find((element) => element.dataset.hunterUnit === unitId)?.classList.add("is-attacking"));
          playHunterUnitSequencesParallel(sequences, () => {
            if (wave) releaseWave();
            playDeferredB6Summon(settle);
          });
        };
        if (!wave) { playAttackClips(); return; }
        const sequenceToken = state.hunterAnimationSequenceToken;
        window.setTimeout(() => {
          if (theresisSlash === wave && sequenceToken === state.hunterAnimationSequenceToken) playAttackClips();
        }, THERESIS_WARNING_MS);
      };
      const resolveTransformAttack = () => {
        // Start is a transformation sequence, not an attack.  Only after it
        // has completed do we evaluate the enlarged range and resolve the
        // attack, which is what writes pursuitTriggered.
        if (!attacked && state.activeHunterId === "b6") {
          const transformAttacks = hunter.attack({ ...context, hunter: state.hunter, turn: hunter.steps });
          transformAttacks.forEach((command) => {
            const unitId = command.unitId || command.actor || "primary";
            const result = applyTurnCommand(command);
            if (result.attack) { attacked = true; attackingUnits.add(unitId); attackCommand ||= result.attackCommand || command; }
          });
        }
        state.hunterMemory.b6TransformPending = false;
        if (attacked) playResolvedAttack();
        else playDeferredB6Summon(settle);
      };
      const finalize = () => {
        const bombing = state.mapEffects.find((effect) => mechanistStarBursts.get(effect) === null);
        if (bombing) {
          mechanistStarBursts.set(bombing, performance.now());
          svg.dataset.lcbStaticRenderKey = "";
          drawMap();
        }
        const fire = commands.find((command) => command.effect === "black-snake-fire");
        if (fire) {
          if (totemHit?.command.trigger === "black-snake-fire") {
            const effect = state.mapEffects.find((item) => item.effect === "black-snake-fire");
            const impact = blackSnakeFireballImpacts.get(effect);
            window.setTimeout(totemHit.impact, Math.max(0, (impact?.startedAt ?? performance.now()) - performance.now()));
            totemHit = null;
          }
          const finishFire = attacked ? playResolvedAttack : settle;
          if (fire.spawned || blackSnakeFireballMotion) {
            playHunterUnitSequenceIndependent([{ animation: "skill_1", offMap: true, duration: 1923 }],
              fire.spawned ? settle : finishFire);
          } else {
            drawMap();
            finishFire();
          }
          return;
        }
        if (a3Impact) {
          // Resolve the complete landing/idle/end cycle within this action.
          // Never wait for another player turn to retire the impact model.
          drawMap();
          totemHit?.impact();
          playHunterSequence([{ animation: "skill_idle_a", duration: 350 }], () => {
            state.hunterMemory.artilleryEnding = true;
            playHunterUnitSequenceIndependent([{ unitId: "primary", animation: "skill_end_a", duration: 1020, waitForEnd: true }], () => {
              applyHunterCommand({ type: "effect", effect: "a3-lift", resetLock: true }, map);
              settle();
            });
          });
          return;
        }
        if (bolivarTakeoff) {
          drawMap();
          playHunterSequence([{
            animation: bolivarTakeoff.animation,
            duration: Number(bolivarTakeoff.animationDuration) || 2400,
          }], () => {
            applyHunterCommand(bolivarTakeoff, map);
            drawMap();
            totemHit?.impact();
            if (attacked) settle();
            else playDeferredB6Summon(settle);
          });
          return;
        }
        if (transformThisTurn) {
          playHunterSequence([{ animation: "start", duration: 3000 }], resolveTransformAttack);
          return;
        }
        if (attacked) playResolvedAttack();
        else playDeferredB6Summon(settle);
      };
      finalize();
    };
    const primaryTrajectory = trajectories.get("primary") || { unitId: "primary", points: [nodePoint(nodes.get(initialHunter), map)], teleports: [] };
    const allTrajectories = [...trajectories.values()];
    const transitionMoves = Number.isInteger(visual.transitionAfterMoves) ? visual.transitionAfterMoves : 0;
    const primaryTransitionSplit = transitionMoves > 0 ? splitHunterTrajectoryAfterMoves(primaryTrajectory, transitionMoves) : null;
    const shouldSplitTransition = visual.transitionTiming === "after-move"
      && transitionMoves > 0
      && Boolean(primaryTransitionSplit?.after?.points?.length > 1);
    const playRemainingMovement = () => {
      if (!shouldSplitTransition || primaryTransitionSplit.after.points.length <= 1) return finish();
      // The phase-2 clip starts only after the configured movement count has
      // settled. Reuse the transition endpoint so the token never jumps.
      state.hunterPhase = visual.phase ?? previousPhase;
      state.hunterMode = visual.mode || previousMode;
      animateHunterTrajectories([primaryTransitionSplit.after], hunter.animationFor("move", postVisual), finish);
    };
    const settle = () => playHunterSequence(afterTransition, playRemainingMovement);
    if (shouldSplitTransition) {
      // Split by completed physical moves, keeping any immediate portal jump
      // attached to the move that reached its endpoint.
      const beforeTransitionTrajectories = allTrajectories.map((trajectory) => trajectory.unitId === "primary"
        ? primaryTransitionSplit.before
        : trajectory);
      animateHunterTrajectories(beforeTransitionTrajectories, hunter.animationFor("move", movementVisual), settle);
    } else {
      animateHunterTrajectories(allTrajectories, hunter.animationFor("move", movementVisual), settle);
    }
  });
}
function spawnFarthest(position = null, { forceAuto = false } = {}) {
  if (state.floor === 1) return false;
  if (!position && state.manualHunterPlacement && !forceAuto) {
    requestHunterPlacement(state.activeHunterId, "spawn");
    return false;
  }
  cancelPlayerMotion();
  stopHunterPreviewBlink();
  state.moving = false;
  const map = currentConstruction();
  state.hunter = position || hunterSpawnPosition(state.activeHunterId, map);
  state.hunterPlacementMode = false; state.hunterPlacementHunterId = null; state.hunterPlacementPrevious = null;
  state.hunterUnits = [];
  state.hunterMemory = freshHunterMemory(state.hunter);
  state.hunterSteps = 0;
  state.c2PlayerSteps = 0;
  state.pendingHunterAdvances = 0;
  state.manualHunterTurn = "player";
  state.hunterMoveMode = false;
  state.hunterMoveUnitId = "primary";
  state.playerMoved = false;
  state.mimicArtifact = "";
  state.lastPlayerPath = [];
  state.hoverPreviewNode = null;
  state.hoverPreviewPath = [];
  state.hoverPreviewUnits = [];
  state.hoverPreviewCache = null;
  resetHunterVisualState();
  state.ap = state.apMax || 8;
  initializeHunterUnits(map);
  addLog(`hunter spawned at ${nodeLabel(nodeMap(map).get(state.hunter))}`, "good");
  drawMap();
  startA2OpeningAnimation();
  return true;
}
function recognitionStatus(message, tone = "") { const element = $("#recognitionStatus"); if (!element) return; element.textContent = message; element.dataset.tone = tone; }
function recognitionApi() {
  if (!state.recognition.webApi) {
    const desktopApi = window.LCBDesktop;
    state.recognition.webApi = createWebRecognitionApi({
      desktopSourceSelector: desktopApi?.selectDisplaySource,
      desktopSourceCapture: desktopApi?.captureWindow,
      desktopApi,
    });
  }
  return state.recognition.webApi;
}
function disposeRecognitionResources() {
  const recognition = state.recognition;
  try { recognition.webApi?.stopCapture?.(); } catch {}
  for (const key of ["browserOrbMatcher", "browserNccMatcher", "browserMaaMatcher"]) {
    try { recognition[key]?.dispose?.(); } catch {}
    recognition[key] = null;
  }
  try {
    if (recognition.artifactMatcher?.dispose) {
      recognition.artifactMatcher.dispose();
      recognition.artifactMatcher = null;
    }
  } catch {}
  if (recognition.previewRaf !== null && recognition.previewRaf !== undefined) window.cancelAnimationFrame(recognition.previewRaf);
  if (recognition.previewTimer !== null && recognition.previewTimer !== undefined) window.clearTimeout(recognition.previewTimer);
  recognition.previewRaf = null; recognition.previewTimer = null; recognition.previewToken += 1;
  clearRecognitionSourceImage();
  recognitionImageCache?.clear?.();
  floorBackgroundCache = { basePath: "", promise: null };
}
async function refreshCvRuntimeStatus() {
  const api = recognitionApi();
  if (!api?.cvRuntimeStatus) {
    if (!state.recognition.browserOrbMatcher) state.recognition.browserOrbMatcher = createBrowserOrbMatcher({ basePath: state.assets?.basePath || "assets" });
    state.recognition.cvRuntime = await state.recognition.browserOrbMatcher.status();
    return state.recognition.cvRuntime;
  }
  try { state.recognition.cvRuntime = await api.cvRuntimeStatus(); }
  catch (error) { state.recognition.cvRuntime = { available: false, runtime: "unavailable", algorithm: "ORB + BFMatcher(Hamming) + Lowe ratio + RANSAC findHomography", reason: error.message }; }
  return state.recognition.cvRuntime;
}
const RECOGNITION_MODE_COPY = Object.freeze({
  manual: { label: "手动控制", hint: "在地图上点击节点移动玩家。要识别画面，请选择本地截图或窗口画面。" },
  screenshot: { label: "本地截图", hint: "支持点击「剪贴板导入」、直接按 Ctrl+V 或选择本地截图；默认自动同步高置信度节点。" },
  auto: { label: "窗口画面", hint: "连接来源后，点「立即同步」或按 Ctrl+Shift+F8，每次截取一张当前画面。" }
});
function setRecognitionMode(mode) {
  const next = RECOGNITION_MODE_COPY[mode] ? mode : "manual";
  if ((state.recognition.monitoring || state.recognition.monitorConnecting) && next !== "auto") stopMonitoring("已断开窗口来源。");
  if (next !== "screenshot" && state.recognition.mode !== next) disposeRecognitionResources();
  state.recognition.mode = next;
  $("#recognitionMode").value = next;
  const modeCopy = RECOGNITION_MODE_COPY[next]; const badge = $("#recognitionModeState");
  badge.textContent = modeCopy.label; badge.dataset.mode = next; $("#recognitionModeHint").textContent = modeCopy.hint;
  const imageMode = next === "screenshot"; const monitorMode = next === "auto";
  if (imageMode || monitorMode) recognitionApi().prepareRecognition?.().catch(() => {});
  $("#clipboardScreenshotButton").hidden = $("#screenshotPicker").hidden = !imageMode;
  $("#applyRecognitionButton").hidden = monitorMode;
  document.querySelectorAll(".frame-control").forEach((element) => { element.hidden = !imageMode && !monitorMode; });
  $(".monitor-control").hidden = !monitorMode;
  $(".recognition-auto-apply").hidden = !imageMode;
  updateWindowCaptureControls();
  if (next === "manual") recognitionStatus("手动控制已启用，请在地图上确认移动。", "good");
  else if (next === "screenshot") recognitionStatus("可直接按 Ctrl+V 粘贴截图，或点击「剪贴板导入 / 选择截图」。", "good");
  else refreshWindowSources();
}
function loadRecognitionImageUncached(url) {
  return new Promise((resolve, reject) => { const image = new Image(); image.onload = () => resolve(image); image.onerror = () => reject(new Error("图像无法读取。")); image.src = url; });
}
const recognitionImageUseCounts = new WeakMap();
function retainRecognitionImage(image) {
  if (image && typeof image === "object") recognitionImageUseCounts.set(image, (recognitionImageUseCounts.get(image) || 0) + 1);
}
function releaseRecognitionImage(image) {
  if (!image || typeof image !== "object") return;
  const uses = recognitionImageUseCounts.get(image) || 0;
  if (uses > 1) { recognitionImageUseCounts.set(image, uses - 1); return; }
  if (uses === 1) recognitionImageUseCounts.delete(image);
  try { image.onload = null; image.onerror = null; image.src = ""; } catch {}
}
function clearRecognitionPreviewSurface() {
  const canvas = $("#recognitionCanvas");
  if (!canvas) return;
  if (!state.recognition.previewSurfaceActive && canvas.width === 1 && canvas.height === 1) return;
  // Shrinking a canvas drops its GPU/CPU backing store; drawRecognitionPreview
  // restores the normal display dimensions on the next real frame.
  canvas.width = 1; canvas.height = 1;
  canvas.dataset.empty = "";
  state.recognition.previewSurfaceActive = false;
}
function clearRecognitionSourceImage({ monitorOnly = false } = {}) {
  const recognition = state.recognition;
  if (!recognition.sourceImage || (monitorOnly && recognition.sourceImageKind !== "monitor")) return;
  const previous = recognition.sourceImage;
  recognition.sourceImage = null;
  recognition.sourceImageKind = null;
  // The source image owns one explicit reference. An in-flight recognition
  // request owns a second reference, so releasing the source here cannot
  // clear pixels from underneath that request; the request's finally block
  // releases its own reference later.
  releaseRecognitionImage(previous);
  clearRecognitionPreviewSurface();
}
function replaceRecognitionSourceImage(image, { kind = "screenshot" } = {}) {
  const previous = state.recognition.sourceImage;
  if (previous === image) { state.recognition.sourceImageKind = kind; return; }
  // Keep the UI/source ownership separate from the request ownership. The
  // previous implementation used the request's reference as an implicit UI
  // reference and therefore leaked every debug-mode skipped frame.
  retainRecognitionImage(image);
  state.recognition.sourceImage = image;
  state.recognition.sourceImageKind = kind;
  if (previous) releaseRecognitionImage(previous);
}

let floorBackgroundCache = { basePath: "", promise: null };
function recognitionDebugEnabled() { return state.gameMode === 1 && Boolean($("#recognitionDebugMode")?.checked); }
function recognitionDebugLog(label, detail) {
  if (recognitionDebugEnabled()) console.debug(`[recognition] ${label}`, detail);
}
function updateRecognitionDebugUi() {
  const permitted = state.gameMode === 1;
  $("#recognitionDialog")?.classList.toggle("debug-permitted", permitted);
  for (const input of document.querySelectorAll(".recognition-diagnostic-tools input")) {
    input.disabled = !permitted;
    if (!permitted) input.checked = false;
  }
  const enabled = recognitionDebugEnabled();
  $("#recognitionDialog")?.classList.toggle("diagnostics-enabled", enabled);
  if (enabled) {
    const details = $("#recognitionAnalysisDetails");
    if (details) details.open = true;
  }
  if (enabled && !["#showRecognitionDiagnostics", "#showRecognitionNodeBoxes", "#showRecognitionTextBoxes", "#showRecognitionPlayer"].some((selector) => $(selector)?.checked)) {
    ["#showRecognitionNodeBoxes", "#showRecognitionTextBoxes", "#showRecognitionPlayer"].forEach((selector) => { if ($(selector)) $(selector).checked = true; });
  }
}

function floorBackgroundVectors(base, width, height, vector) {
  if (floorBackgroundCache.basePath === base && floorBackgroundCache.promise) return floorBackgroundCache.promise;
  floorBackgroundCache = {
    basePath: base,
    promise: Promise.all(Array.from({ length: 6 }, async (_, index) => {
      const floor = index + 1; const definition = state.assets?.backgrounds?.floor?.[String(floor)];
      if (!definition?.path) return null;
      try {
        const candidate = await loadRecognitionImage(`${base}/${definition.path}`);
        const canvas = document.createElement("canvas"); canvas.width = width; canvas.height = height;
        const context = canvas.getContext("2d", { willReadFrequently: true }); context.drawImage(candidate, 0, 0, width, height);
        return { floor, values: vector(context.getImageData(0, 0, width, height).data) };
      } catch { return null; }
    })).then((items) => items.filter(Boolean))
  };
  return floorBackgroundCache.promise;
}

// Floor titles are often stylised and too small for a browser OCR fallback.
// The map background itself is a stable visual fingerprint, so compare a
// downsampled, zero-mean luminance patch against the six shipped floor
// backgrounds. This uses only pixels and configured assets; it never consults
// a sample name or annotation.
async function inferFloorFromBackground(image) {
  const started = performance.now();
  const width = 48; const height = 28;
  const sourceCanvas = document.createElement("canvas"); sourceCanvas.width = width; sourceCanvas.height = height;
  const sourceContext = sourceCanvas.getContext("2d", { willReadFrequently: true });
  const sx = image.width * .16; const sy = image.height * .16; const sw = image.width * .68; const sh = image.height * .68;
  sourceContext.drawImage(image, sx, sy, sw, sh, 0, 0, width, height);
  const sourceData = sourceContext.getImageData(0, 0, width, height).data;
  const vector = (data) => {
    const values = new Float32Array(width * height); let mean = 0;
    for (let i = 0; i < values.length; i += 1) { const p = i * 4; values[i] = (data[p] * .2126 + data[p + 1] * .7152 + data[p + 2] * .0722) / 255; mean += values[i]; }
    mean /= values.length; let variance = 0; for (const value of values) variance += (value - mean) ** 2; const deviation = Math.sqrt(variance / values.length) || 1;
    for (let i = 0; i < values.length; i += 1) values[i] = (values[i] - mean) / deviation;
    return values;
  };
  const sourceVector = vector(sourceData); const base = String(state.assets?.basePath || "assets").replace(/\/+$/, "");
  const scores = [];
  for (const candidate of await floorBackgroundVectors(base, width, height, vector)) {
    let score = 0;
    for (let i = 0; i < candidate.values.length; i += 1) score += sourceVector[i] * candidate.values[i];
    scores.push({ floor: candidate.floor, score: score / candidate.values.length });
  }
  scores.sort((a, b) => b.score - a.score); const best = scores[0]; const second = scores[1];
  const config = floorConfig.templates?.find((item) => item.id === best?.floor);
  return best && best.score > .12 ? { ...best, margin: best.score - (second?.score || 0), text: config?.name || "" , scores, elapsedMs: performance.now() - started } : null;
}
function drawRecognitionPreview() {
  const canvas = $("#recognitionCanvas"); const image = state.recognition.sourceImage; const observation = state.recognition.observation; if (!canvas || !image) return;
  delete canvas.dataset.empty;
  if (canvas.width !== 960 || canvas.height !== 540) { canvas.width = 960; canvas.height = 540; }
  const context = canvas.getContext("2d"); context.clearRect(0, 0, canvas.width, canvas.height);
  const crop = observation?.frame?.crop;
  if (state.recognition.selectingCrop) {
    const bounds = recognitionImagePreviewBounds(image, canvas);
    context.fillStyle = "#000"; context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, bounds.x, bounds.y, bounds.width, bounds.height);
  }
  else if (crop) {
    const content = observation.frame.contentRoi || { x: 0, y: 0, width: 1280, height: 720 };
    const sx = canvas.width / observation.frame.analysisWidth; const sy = canvas.height / observation.frame.analysisHeight;
    context.fillStyle = "#000"; context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, crop.x, crop.y, crop.width, crop.height, content.x * sx, content.y * sy, content.width * sx, content.height * sy);
  }
  else context.drawImage(image, 0, 0, canvas.width, canvas.height);
  if (state.recognition.selectingCrop) {
    const bounds = recognitionImagePreviewBounds(image, canvas);
    const draft = state.recognition.cropDraft;
    context.save(); context.fillStyle = "rgba(4, 9, 14, .5)";
    context.fillRect(bounds.x, bounds.y, bounds.width, bounds.height);
    if (draft) { const x = bounds.x + draft.x * bounds.width; const y = bounds.y + draft.y * bounds.height; const width = draft.width * bounds.width; const height = draft.height * bounds.height; context.clearRect(x, y, width, height); context.strokeStyle = "#7de2d9"; context.lineWidth = 2; context.strokeRect(x, y, width, height); }
    context.fillStyle = "#e8fbff"; context.font = "14px sans-serif"; context.fillText("拖动框选要监听的画面区域，松开鼠标确认", 18, 26); context.restore(); return;
  }
  if (!observation) return;
  const detailed = recognitionDebugEnabled();
  const showRegions = detailed && $("#showRecognitionDiagnostics")?.checked;
  const showNodes = detailed && $("#showRecognitionNodeBoxes")?.checked;
  const showText = detailed && $("#showRecognitionTextBoxes")?.checked;
  const showPlayer = detailed && $("#showRecognitionPlayer")?.checked;
  if (!showRegions && !showNodes && !showText && !showPlayer) return;
  const sx = canvas.width / observation.frame.analysisWidth; const sy = canvas.height / observation.frame.analysisHeight;
  context.save(); context.lineWidth = 1.5; context.font = "12px sans-serif";
  if (showRegions) Object.entries(observation.regions).forEach(([name, region]) => {
    if (!region) return;
    context.strokeStyle = name === "map" ? "#7de2d9" : "#f4d47c";
    context.strokeRect(region.x * sx, region.y * sy, region.width * sx, region.height * sy);
    context.fillStyle = context.strokeStyle;
    context.fillText(name, region.x * sx + 4, region.y * sy + 13);
  });
  if (showRegions) (observation.diagnostics?.coloredRois || []).forEach((roi) => {
    context.strokeStyle = "#ef85d7"; context.setLineDash([4, 3]);
    context.strokeRect(roi.x * sx, roi.y * sy, roi.width * sx, roi.height * sy);
    context.setLineDash([]); context.fillStyle = "#ef85d7"; context.fillText("彩色 ROI", roi.x * sx + 3, Math.max(12, roi.y * sy - 3));
  });
  if (showNodes) (observation.diagnostics?.gridRois || []).forEach((roi) => {
    context.strokeStyle = "#88c7ff"; context.setLineDash([2, 3]);
    context.strokeRect(roi.x * sx, roi.y * sy, roi.width * sx, roi.height * sy);
    context.setLineDash([]);
  });
  const previewNodes = observation.mapLayer === "main" && observation.sideMap?.constructionId
    ? [...observation.nodes, ...observation.sideMap.nodes] : observation.nodes;
  if (showNodes) previewNodes.forEach((node) => {
    const point = node.point || node; const status = recognitionNodeState(node);
    const color = status === "confirmed" ? "#7de2d9" : ["ambiguous", "conflict"].includes(status) ? "#f4d47c" : "#88c7ff";
    context.strokeStyle = color; context.beginPath(); context.arc(point.x * sx, point.y * sy, 7, 0, Math.PI * 2); context.stroke();
    const label = (node.displayName || typeLabel(node.semanticType || node.type) || "未知").replace(/^林间空地$/, "空节点");
    const x = point.x * sx + 9; const y = point.y * sy - 7;
    context.font = "11px sans-serif"; const width = context.measureText(label).width + 8;
    context.fillStyle = "rgba(3,8,11,.82)"; context.fillRect(x - 3, y - 10, width, 15);
    context.fillStyle = color; context.fillText(label, x, y + 1);
  });
  if (showText) observation.nodes.forEach((node) => {
    const bounds = node.nativeSemantic?.sourceTextBounds;
    if (!bounds || !Number.isFinite(Number(bounds.x)) || !Number.isFinite(Number(bounds.y))) return;
    context.strokeStyle = "#ff9f68"; context.setLineDash([5, 2]);
    context.strokeRect(Number(bounds.x) * sx, Number(bounds.y) * sy, Number(bounds.width || 0) * sx, Number(bounds.height || 0) * sy);
    context.setLineDash([]);
  });
  if (showPlayer && observation.player.point) { context.strokeStyle = "#fff"; context.lineWidth = 2.5; context.beginPath(); context.arc(observation.player.point.x * sx, observation.player.point.y * sy, 10, 0, Math.PI * 2); context.stroke(); }
  context.restore();
}
function scheduleRecognitionPreview({ renderDetails = recognitionDebugEnabled() } = {}) {
  // The live hot path is result-first. A closed debug switch means no canvas
  // allocation, no animation-frame queue, and no diagnostic table work.
  if (!recognitionDebugEnabled()) {
    if (state.recognition.previewRaf !== null && state.recognition.previewRaf !== undefined) window.cancelAnimationFrame(state.recognition.previewRaf);
    if (state.recognition.previewTimer !== null && state.recognition.previewTimer !== undefined) window.clearTimeout(state.recognition.previewTimer);
    state.recognition.previewRaf = null; state.recognition.previewTimer = null;
    if (state.recognition.previewSurfaceActive) clearRecognitionPreviewSurface();
    return;
  }
  const token = ++state.recognition.previewToken;
  if (state.recognition.previewRaf !== null && state.recognition.previewRaf !== undefined) window.cancelAnimationFrame(state.recognition.previewRaf);
  if (state.recognition.previewTimer !== null && state.recognition.previewTimer !== undefined) window.clearTimeout(state.recognition.previewTimer);
  state.recognition.previewRaf = null; state.recognition.previewTimer = null;
  // Let the compact result DOM paint first. Canvas overlays and diagnostic
  // tables are useful, but they must never extend perceived recognition time.
  state.recognition.previewRaf = window.requestAnimationFrame(() => {
    state.recognition.previewRaf = null;
    state.recognition.previewTimer = window.setTimeout(() => {
    state.recognition.previewTimer = null;
    if (token !== state.recognition.previewToken || !state.recognition.observation) return;
    const started = performance.now();
    if (renderDetails && recognitionDebugEnabled()) {
      const observation = state.recognition.observation;
      const candidate = observation.constructionCandidates?.find((item) => observation.floor?.value !== null && item.floor === observation.floor.value)
        || observation.constructionCandidates?.[0];
      renderRecognitionDiagnostics(observation, candidate);
    }
    drawRecognitionPreview();
    state.recognition.previewSurfaceActive = true;
    const timing = state.recognition.observation.diagnostics?.timing;
    if (timing) timing.previewMs = Math.round((performance.now() - started) * 100) / 100;
    recognitionDebugLog("diagnostic preview", { token, previewMs: timing?.previewMs || 0 });
    }, 0);
  });
}
function normalizedRecognitionFrame(image) {
  const started = performance.now();
  const normalized = normalizeFrame(image, { crop: state.recognition.manualCrop, mode: state.recognition.cropMode });
  const imageDataUrl = normalized.canvas.toDataURL("image/webp", .95);
  return { imageDataUrl, encodeMs: performance.now() - started,
    transport: imageDataUrl.startsWith("data:image/webp") ? "WebP Q95" : "PNG",
    transportBytes: Math.round(imageDataUrl.length * .75),
    crop: normalized.crop,
    contentRoi: normalized.contentRoi,
    sourceScale: Math.min(normalized.crop.width / normalized.contentRoi.width,
      normalized.crop.height / normalized.contentRoi.height) };
}
function normalizedRecognitionDataUrl(image) {
  return normalizedRecognitionFrame(image).imageDataUrl;
}
function nativeRecognitionRequest(imageDataUrl, sourceScale) {
  const playerRequest = nodeTemplateRequests(state.assets, []).playerTemplates || [];
  return buildFullRecognitionRequest({
    imageDataUrl, sourceScale,
    constructions: state.catalog.constructions,
    nodeLexicon: NODE_OCR_LEXICON,
    playerTemplates: playerRequest,
    originalFrame: state.recognition.cropMode === "original"
  });
}
function toPixelRegion(region, width, height) {
  return { x: Math.round(region.x * width), y: Math.round(region.y * height), width: Math.round(region.width * width), height: Math.round(region.height * height) };
}
async function enrichWithNativeNodeTemplates(image, observation, { playerOnly = false, skipPlayer = false, onlyUncertain = true, nativeOcr = null, imageDataUrl: preparedImageDataUrl = null } = {}) {
  const api = recognitionApi();
  // Run first on real colored-icon bounds and then fill any remaining slots
  // with stable fixed-grid squares. This gives ORB a clean target for semantic
  // matching without sacrificing position/player verification on empty cells.
  const rankedNodes = observation.nodes.map((node) => ({ ...node, sourcePoint: node.point || node }))
    .filter((node) => Number.isFinite(node.sourcePoint.x) && Number.isFinite(node.sourcePoint.y))
    .sort((first, second) => Number(Boolean(second.roi)) - Number(Boolean(first.roi)) || Number(Boolean(second.observed)) - Number(Boolean(first.observed)));
  // ORB/NCC is expensive on empty cells and those cells have no icon to
  // classify. Run template matching on painted/observed ROIs first; the fixed
  // grid still supplies every empty node for the final map, while this keeps
  // browser recognition close to the 500 ms target on ordinary frames.
  const mappedSemanticNodes = observation.constructionCandidates?.[0]?.mapping
    ?.filter((mapping) => mapping.observedNode?.roi)
    .map((mapping) => ({ ...mapping.observedNode, id: mapping.nodeId, observed: true })) || [];
  let semanticNodes = mappedSemanticNodes.length
    ? mappedSemanticNodes
    : rankedNodes.filter((node) => node.observed || node.roi?.source === "colored-node");
  const allSemanticNodes = semanticNodes;
  if (!playerOnly && onlyUncertain && nativeOcr?.available) {
    const uncertainIds = new Set((nativeOcr.results || [])
      .filter((item) => String(item.id || "").startsWith("node:"))
      .filter((item) => {
        const semantic = item.semantic || {};
        const prediction = String(item.text || semantic.prediction || "");
        const confidence = Number(item.confidence ?? semantic.confidence ?? 0);
        const margin = Number(semantic.margin ?? item.margin ?? 0);
        return prediction === "未知节点" || semantic.accepted === false || confidence < .80 || margin < .10;
      })
      .map((item) => recognitionSlotKey(item.id))
      .filter(Boolean));
    semanticNodes = semanticNodes.filter((node) => uncertainIds.has(recognitionSlotKey(node)));
    observation.diagnostics.templateReview = {
      mode: "uncertain-only",
      totalSemanticNodes: allSemanticNodes.length,
      uncertainNodes: semanticNodes.length,
      skippedHighConfidenceNodes: Math.max(0, allSemanticNodes.length - semanticNodes.length),
      criteria: "未知/未接受/OCR confidence < 0.80/Top-2 margin < 0.10"
    };
  } else if (!playerOnly) {
    observation.diagnostics.templateReview = {
      mode: onlyUncertain ? "uncertain-only-unavailable" : "all-semantic",
      totalSemanticNodes: allSemanticNodes.length,
      uncertainNodes: semanticNodes.length,
      skippedHighConfidenceNodes: 0
    };
  }
  const candidates = (semanticNodes.length ? semanticNodes : (onlyUncertain && !playerOnly && nativeOcr?.available ? [] : rankedNodes)).slice(0, 48).map((node) => node.roi
    ? { id: node.id, x: node.roi.x + node.roi.width / 2, y: node.roi.y + node.roi.height / 2, width: node.roi.width, height: node.roi.height, source: node.roi.source }
    : { id: node.id, x: node.sourcePoint.x, y: node.sourcePoint.y, width: 116, height: 116, source: "fixed-grid" });
  const request = nodeTemplateRequests(state.assets, candidates);
  if ((!request.templates.length || !request.candidates.length) && (skipPlayer || !request.playerTemplates?.length)) {
    return { ...emptyCvMatchResult("OCR 已覆盖全部节点，且没有待复核的玩家模板。"), playerTemplates: request.playerTemplates || [], playerScan: null };
  }
  const imageDataUrl = preparedImageDataUrl || normalizedRecognitionDataUrl(image);
  const payload = {
    imageDataUrl,
    templates: request.templates,
    candidates: request.candidates.map((candidate) => ({ id: candidate.id, roi: { x: candidate.x - candidate.width / 2, y: candidate.y - candidate.height / 2, width: candidate.width, height: candidate.height } }))
  };
  observation.diagnostics.templateRois = candidates.map((candidate) => ({ id: candidate.id, x: Math.round(candidate.x - candidate.width / 2), y: Math.round(candidate.y - candidate.height / 2), width: candidate.width, height: candidate.height, source: candidate.source }));
  const runNcc = async () => {
    if (!state.recognition.browserNccMatcher) state.recognition.browserNccMatcher = createBrowserNccMatcher({ basePath: state.assets?.basePath || "assets" });
    return state.recognition.browserNccMatcher.match(payload);
  };
  if (playerOnly && skipPlayer) {
    return { ...emptyCvMatchResult("玩家模板已由共享 OCR 帧扫描提供。"), playerTemplates: request.playerTemplates || [], playerScan: null };
  }
  // The unified OCR request already classified every high-confidence node
  // and scanned the dedicated player marker.  With no uncertain semantic ROI
  // left, a second ORB/NCC request can contribute no evidence and used to add
  // hundreds of milliseconds to every desktop frame.
  if (!playerOnly && skipPlayer && !request.candidates.length) {
    return { ...emptyCvMatchResult("统一 OCR/玩家扫描已覆盖本帧，无需 ORB/NCC 复核。"),
      available: true, engine: "unified-native-ocr", runtime: "bundled-sidecar",
      algorithm: "MAA PaddleOCR + fixed-grid confidence gate", playerTemplates: request.playerTemplates || [], playerScan: null };
  }
  if (playerOnly && api?.matchNodeTemplates) {
    const currentMarkerTemplates = request.playerTemplates.filter((template) => template.assetKey === "playerCurrentMarker");
    const playerCandidates = observation.nodes.map((node) => {
      const point = node.point || node;
      return { id: node.id, roi: { x: Number(point.x) - 58, y: Number(point.y) - 70, width: 116, height: 140 } };
    }).filter((candidate) => Number.isFinite(candidate.roi.x) && Number.isFinite(candidate.roi.y));
    const playerScan = currentMarkerTemplates.length && playerCandidates.length ? await api.matchNodeTemplates({
      imageDataUrl,
      templates: currentMarkerTemplates,
      candidates: playerCandidates,
      playerOnly: true,
      fastPlayerGrid: true,
      threshold: .48
    }) : null;
    return { ...emptyCvMatchResult("静态地图缓存命中，本帧仅更新玩家位置。"),
      available: Boolean(playerScan?.available), engine: playerScan?.engine || "opencv-hybrid",
      runtime: playerScan?.runtime || "bundled-sidecar", algorithm: playerScan?.algorithm || "Player alpha-aware multi-scale template scan",
      elapsedMs: Number(playerScan?.elapsedMs || 0), templateMatchMs: Number(playerScan?.templateMatchMs || playerScan?.elapsedMs || 0),
      workers: Number(playerScan?.workers || 0), playerTemplates: request.playerTemplates || [], playerScan };
  }
  if (!api?.matchNodeTemplates) {
    if (!state.recognition.browserOrbMatcher) state.recognition.browserOrbMatcher = createBrowserOrbMatcher({ basePath: state.assets?.basePath || "assets" });
    if (!state.recognition.browserMaaMatcher) state.recognition.browserMaaMatcher = createBrowserMaaTemplateMatcher({ basePath: state.assets?.basePath || "assets" });
    const [maa, orb, ncc] = await Promise.all([state.recognition.browserMaaMatcher.match(payload), state.recognition.browserOrbMatcher.match(payload), runNcc()]);
    return { ...mergeTemplateEvidence(maa, orb, ncc), playerTemplates: request.playerTemplates || [], playerScan: null };
  }
  try {
    const playerScan = !skipPlayer && request.playerTemplates?.length ? api.matchNodeTemplates({
      imageDataUrl,
      templates: request.playerTemplates,
      candidates: [{ id: "player-scan", roi: { x: observation.regions.map.x, y: observation.regions.map.y, width: observation.regions.map.width, height: observation.regions.map.height } }],
      playerOnly: true,
      threshold: .48
    }) : Promise.resolve(null);
    // The native sidecar already runs the MAA masked matcher and its ORB
    // fallback.  Running a second browser NCC pass for the same ROIs doubles
    // transport and CPU cost on the web path without adding evidence.  Keep
    // NCC as a browser-only fallback above, or enable it explicitly for a
    // diagnostic experiment with #runBrowserNcc.
    const ncc = recognitionDebugEnabled() && $("#runBrowserNcc")?.checked ? runNcc() : Promise.resolve(null);
    const [native, nccResult, player] = await Promise.all([api.matchNodeTemplates(payload), ncc, playerScan]);
    return { ...mergeTemplateEvidence(native, null, nccResult), playerTemplates: request.playerTemplates || [], playerScan: player };
  }
  catch (error) { return emptyCvMatchResult(`OpenCV ORB 调用失败：${error.message}`); }
}
function mergeTemplateEvidence(primary, orb, ncc) {
  const matches = [...(primary?.matches || [])];
  const byCandidate = new Map(matches.map((item) => [item.candidateId, item]));
  for (const item of orb?.matches || []) {
    const existing = byCandidate.get(item.candidateId);
    // MAA fixed templates are the semantic primary. ORB replaces them only
    // when it has strong homography evidence and the template score is weak.
    if (!existing || (Number(existing.score || 0) < .56 && Number(item.inliers || 0) >= 8 && Number(item.score || 0) >= .45)) {
      if (existing) matches.splice(matches.indexOf(existing), 1);
      matches.push(item); byCandidate.set(item.candidateId, item);
    }
  }
  for (const item of ncc?.matches || []) {
    const existing = byCandidate.get(item.candidateId);
    if (!existing || (existing.method === "ncc" ? item.score > existing.score : Number(existing.score || 0) < .54 && item.score >= .82)) {
      if (existing) matches.splice(matches.indexOf(existing), 1);
      matches.push(item); byCandidate.set(item.candidateId, item);
    }
  }
  return { ...(primary || orb || {}), matches, auxiliary: { orb: orb || null, ncc: ncc || null }, algorithm: `${primary?.algorithm || "MAA fixed template"} + ORB/NCC auxiliary evidence` };
}
const CV_ASSET_SEMANTICS = Object.freeze({
  incident: "不期而遇", battleNormal: "作战", battleElite: "紧急作战",
  battleBossCadejo: "险路恶敌", battleBossShchmr: "险路恶敌", battleBossShorbb: "险路恶敌",
  battleMidBossShdbjg: "险路恶敌", battleMidBossShsgzd: "险路恶敌", battleMidBossShwksc: "险路恶敌",
  duel: "狭路相逢", evacuate: "险路小径", shop: "诡意行商", rest: "安全的角落", light: "羽瞰点",
  wish: "得偿所愿", sacrifice: "失与得", portal: "误入奇境", employ: "应急助力", battleSavage: "居民据点",
  expedition: "先行一步", story: "命运所指", scrapShop: "秘境行商", door: "曲折密道",
  hideBattle: "未知的凶戾", hideInvisible: "未知的诡秘", final: "险路尽头", empty: "林间空地", unknown: "未知节点"
});
function mergeCvPlayerFocus(observation, templateResult, { preferTemplate = false } = {}) {
  if (!preferTemplate && observation.player?.confidence?.level === "confirmed" && observation.player?.nearestNode?.id) {
    observation.diagnostics.playerTemplateValidation = {
      preservedNodeId: observation.player.nearestNode.id,
      reason: "已确认的样例/OCR/连续帧当前位置优先于单帧 ORB 候选"
    };
    return false;
  }
  const playerScanMatches = templateResult.playerScan?.matches || [];
  if (playerScanMatches.length) {
    const match = playerScanMatches.find((item) => item.accepted !== false && Number(item.score) >= .58 && Number(item.margin || 0) >= .02);
    if (match) {
      const center = { x: Number(match.x) + Number(match.width || 0) / 2, y: Number(match.y) + Number(match.height || 0) / 2 };
      // The native scanner searches fixed grid ROIs and returns the owning
      // candidateId. Prefer that slot over the sprite's pixel centre: the
      // current-marker animation intentionally moves within/around its cell,
      // so nearest-neighbour on the rendered box can jump to an adjacent node.
      const slotNode = observation.nodes.find((node) => node.id === match.candidateId);
      const nearest = slotNode ? { node: slotNode, distance: 0 } : observation.nodes.map((node) => {
        const point = node.point || node;
        return { node, distance: Math.hypot(point.x - center.x, point.y - center.y) };
      }).sort((first, second) => first.distance - second.distance)[0];
      const maxDistance = Math.max(72, Math.min(118, Math.max(observation.regions.map.width, observation.regions.map.height) * .085));
      if (nearest && nearest.distance <= maxDistance) {
        const point = nearest.node.point || nearest.node;
        observation.player = {
          point: { x: Math.round(point.x), y: Math.round(point.y) },
          nearestNode: { id: nearest.node.id, distance: Math.round(nearest.distance) },
          confidence: { level: "confirmed", value: Math.min(.99, .72 + Number(match.score || 0) * .22 + Math.min(.05, Number(match.margin || 0))), reason: `当前位置专用模板独立扫描：${match.assetKey || "player marker"}` }
        };
        observation.currentNode = nearest.node.id;
        observation.diagnostics.playerTemplate = { ...match, center, snappedNode: nearest.node.id, snapDistance: Math.round(nearest.distance), maxDistance };
        return true;
      }
    }
    observation.diagnostics.playerTemplate = { ...playerScanMatches[0], accepted: false, reason: "独立玩家模板命中但未通过固定网格吸附距离门槛" };
  }
  const visualPoint = observation.player?.point;
  const playerMatches = (templateResult.matches || []).filter((match) => {
    if (!["playerFocus", "playerCursorTip"].includes(match.assetKey) || Number(match.inliers) < 4 || Number(match.score) < .35) return false;
    const node = observation.nodes.find((candidate) => candidate.id === match.candidateId);
    const point = node?.point || node;
    if (!Number.isFinite(point?.x) || !Number.isFinite(point?.y)) return false;
    if (match.assetKey === "playerCursorTip") return Number(match.inliers) >= 5 && Number(match.score) >= .42;
    return Boolean(visualPoint) && Math.hypot(point.x - visualPoint.x, point.y - visualPoint.y) <= 90;
  });
  const grouped = new Map();
  playerMatches.forEach((match) => {
    const group = grouped.get(match.candidateId) || [];
    group.push(match); grouped.set(match.candidateId, group);
  });
  const focus = [...grouped.entries()].map(([candidateId, matches]) => {
    const tip = matches.find((match) => match.assetKey === "playerCursorTip");
    const ring = matches.find((match) => match.assetKey === "playerFocus");
    const evidence = (tip ? 3 : 0) + (ring ? 1 : 0) + matches.reduce((sum, match) => sum + Number(match.inliers || 0) / 20 + Number(match.score || 0), 0);
    return { candidateId, matches, tip, ring, evidence };
  }).sort((first, second) => second.evidence - first.evidence)[0];
  if (!focus) return false;
  const node = observation.nodes.find((candidate) => candidate.id === focus.candidateId);
  if (!node?.point && (!Number.isFinite(node?.x) || !Number.isFinite(node?.y))) return false;
  const point = node.point || { x: node.x, y: node.y };
  const inliers = focus.matches.reduce((sum, match) => sum + Number(match.inliers || 0), 0);
  const score = Math.max(...focus.matches.map((match) => Number(match.score || 0)));
  const reason = focus.tip && focus.ring
    ? `YOU ARE HERE 指针与当前位置环联合命中：${inliers} 个 RANSAC 内点`
    : focus.tip
      ? `YOU ARE HERE 指针专用模板命中：${inliers} 个 RANSAC 内点`
      : `当前位置环与白色人物轮廓联合命中：${inliers} 个 RANSAC 内点`;
  observation.player = {
    point: { x: Math.round(point.x), y: Math.round(point.y) },
    nearestNode: { id: node.id, distance: 0 },
    confidence: { level: "confirmed", value: Math.min(.99, .76 + score * .22 + (focus.tip && focus.ring ? .04 : 0)), reason }
  };
  observation.currentNode = node.id;
  observation.diagnostics.playerTemplateMatch = focus;
  return true;
}
function mergeCvTemplateMatches(observation, templateResult) {
  const accepted = (templateResult.matches || []).filter((match) => {
    if (!CV_ASSET_SEMANTICS[match.assetKey]) return false;
    const hiddenBattle = match.assetKey === "hideBattle" || match.assetKey === "hideInvisible";
    if (match.method === "maa-node_color-ncc") return Number(match.score) >= (hiddenBattle ? .58 : .42);
    if (match.method === "maa-matchTemplate") return Number(match.score) >= (hiddenBattle ? .68 : .62);
    return Number(match.inliers) >= (hiddenBattle ? 8 : 6) && Number(match.score) >= (hiddenBattle ? .45 : .25);
  });
  const byCandidate = new Map();
  accepted.forEach((match) => {
    const previous = byCandidate.get(match.candidateId);
    if (!previous || Number(match.inliers) > Number(previous.inliers) || (Number(match.inliers) === Number(previous.inliers) && Number(match.score) > Number(previous.score))) byCandidate.set(match.candidateId, match);
  });
  const conflicts = [];
  const apply = (node) => {
    const match = byCandidate.get(node.id); const label = match ? CV_ASSET_SEMANTICS[match.assetKey] : null;
    if (!match || !label) return node;
    const semantic = matchNodeName(label);
    const existingType = node.semanticType || node.type;
    const existingConfirmed = node.confidence?.level === "confirmed" || Number(node.confidence?.value) >= .86;
    const iconScore = match.method === "maa-matchTemplate"
      ? Math.min(.96, .50 + Number(match.score || 0) * .48)
      : Math.min(.94, .58 + Number(match.score || 0) * .3 + Math.min(.12, Number(match.inliers || 0) / 80));
    if (existingConfirmed && existingType && existingType !== "unknown" && existingType !== semantic.semanticType) {
      const existingScore = Number(node.confidence?.value || 0);
      conflicts.push({ nodeId: node.id, ocr: node.displayName || existingType, icon: label,
        retained: iconScore > existingScore ? label : (node.displayName || existingType),
        match: { inliers: match.inliers, score: match.score }, scores: { existing: existingScore, icon: iconScore } });
      // Keep whichever independent evidence is stronger. This restores the
      // previous highest-confidence behavior while retaining conflict details
      // for optional diagnostics, without changing the node to “待人工确认”.
      if (iconScore <= existingScore) return { ...node, diagnosticsConflict: conflicts.at(-1) };
    }
    const confidenceValue = existingType && existingType !== "unknown" && existingType === semantic.semanticType
      ? Math.min(.98, Math.max(Number(node.confidence?.value || 0), iconScore) + .08)
      : iconScore;
    const evidenceLabel = match.method === "maa-matchTemplate" ? `MAA 固定模板相关分数 ${Number(match.score).toFixed(2)}` : `${match.inliers} 个 RANSAC 内点`;
    return { ...node, type: semantic.semanticType, semanticType: semantic.semanticType, templateId: semantic.value, displayName: semantic.displayName, assetKey: match.assetKey, assetKeySource: "cv-template", confidence: { level: existingType === semantic.semanticType ? "confirmed" : "candidate", value: confidenceValue, reason: existingType === semantic.semanticType ? `图标与文字语义一致：${evidenceLabel}` : `节点模板复核：${evidenceLabel}` } };
  };
  observation.nodes = observation.nodes.map(apply);
  observation.diagnostics.nodeCandidates = observation.nodes;
  observation.diagnostics.semanticConflicts = conflicts;
  if (conflicts.length) observation.diagnostics.warnings.unshift(`图标与文字语义冲突 ${conflicts.length} 处，已保留各节点当前置信度更高的结果。`);
  observation.constructionCandidates = observation.constructionCandidates.map((candidate) => ({ ...candidate, grid: Array.isArray(candidate.grid) ? candidate.grid.map(apply) : candidate.grid }));
  if (observation.map?.nodes) observation.map.nodes = observation.nodes;
  return accepted.length;
}
function renderRecognitionObservation({ detailed = recognitionDebugEnabled() } = {}) {
  const observation = state.recognition.observation; if (!observation) return;
  const floorResult = observation.floor;
  $("#recognitionFloor").textContent = floorResult?.value === 0 ? `0 · ${floorResult.name || "未萌生的摇篮"}` : floorResult?.name ? `${floorResult.roman || floorResult.value} · ${floorResult.name}` : "未识别（等待标题 OCR）";
  const candidate = selectedLayerRecognitionCandidate(observation);
  const nativeOcr = observation.diagnostics?.nativeOcr;
  $("#recognitionPipeline").textContent = observation.mapLayer === "main"
    ? (nativeOcr?.available ? `MAA OCR 主链路 · ${nativeOcr.pipelineVersion || "原生识别"}` : "原生识别失败")
    : "独立图层识别";
  const confidenceValue = Number(candidate?.confidence?.value ?? candidate?.score ?? 0);
  $("#recognitionConstruction").textContent = candidate ? `${candidate.id} · ${Math.round(confidenceValue * 100)}%${detailed && candidate.observed?.coverage ? ` · 覆盖 ${Math.round(candidate.observed.coverage * 100)}%` : ""}` : "未确定";
  const layerCandidates = recognitionCandidatesForLayer(observation);
  if (detailed && layerCandidates.length) {
    const ranking = layerCandidates.slice(0, 3).map((item) => `${item.id} ${Math.round(Number(item.score || 0) * 100)}%`).join(" / ");
    const floorScores = observation.diagnostics.floorBackground?.scores?.map((item) => `${item.floor}:${item.score.toFixed(2)}`).join(" / ") || "";
    $("#recognitionConstruction").title = `几何候选：${ranking}${floorScores ? `；背景楼层：${floorScores}` : ""}`;
  } else $("#recognitionConstruction").removeAttribute("title");
  const layerConfirmed = observation.mapLayer === "ember"
    ? Boolean(synchronizedEmberId(observation.sideMap, observation.sideMap?.floor))
    : observation.mapLayer === "main" && Boolean(candidate) && !mainRecognitionUnavailable(observation);
  const applyButton = $("#applyRecognitionButton"); if (applyButton) { applyButton.disabled = !layerConfirmed; applyButton.title = layerConfirmed ? "更新已确认构造的节点" : "构造证据不足或存在歧义"; }
  const apLevel = observation.actionPoints?.confidence?.level === "confirmed" ? "已确认" : "候选";
  $("#recognitionAp").textContent = observation.actionPoints.value === null ? "未确定" : `${observation.actionPoints.value} · ${apLevel}`;
  const recognizedPlayerNode = observation.currentNode || observation.player?.nearestNode?.id;
  $("#recognitionPlayer").textContent = observation.player.point ? `${recognizedPlayerNode ? `${recognizedPlayerNode} · ` : ""}画面 ${observation.player.point.x}, ${observation.player.point.y} · ${Math.round((observation.player.confidence?.value || 0) * 100)}%` : "未确定";
  const coloredNodes = observation.diagnostics?.coloredNodeCount ?? observation.nodes.filter((node) => node.id.startsWith("color-")).length;
  const anchorNodes = observation.diagnostics?.anchorNodeCount ?? observation.nodes.filter((node) => node.id.startsWith("anchor-")).length;
  const inferredNodes = observation.nodes.filter((node) => node.observed === false).length;
  const layerNodeCount = observation.mapLayer === "ember" ? Number(observation.sideMap?.nodeCount || 0) : observation.nodes.length;
  const layerLabel = observation.mapLayer === "ember" ? "余径" : "主图";
  const pairedEmber = observation.mapLayer === "main" && synchronizedEmberId(observation.sideMap, candidate?.floor);
  $("#recognitionNodes").textContent = `${layerNodeCount} 个${layerLabel}节点候选`
    + (pairedEmber ? ` · ${observation.sideMap.nodeCount} 个余烬节点候选`
      : observation.mapLayer === "main" ? `（${coloredNodes} 个彩色证据）` : "");
  $("#recognitionAnchors").textContent = observation.mapLayer === "main" ? `${anchorNodes} 个锚点，${inferredNodes} 个由构造补全` : "独立候选集";
  const semanticCounts = observation.nodes.reduce((counts, node) => {
    const status = recognitionNodeState(node); counts.total += 1;
    if (status === "confirmed") counts.confirmed += 1;
    if (["ambiguous", "conflict"].includes(status)) counts.review += 1;
    return counts;
  }, { total: 0, confirmed: 0, review: 0 });
  $("#recognitionSemantics").textContent = `${semanticCounts.total} 个槽位 · ${semanticCounts.confirmed} 个已确认${semanticCounts.review ? ` · ${semanticCounts.review} 个待确认` : ""}`;
  if (detailed) renderRecognitionDiagnostics(observation, candidate);
  const activeArtifact = observation.artifacts?.active;
  $("#recognitionArtifacts").textContent = activeArtifact?.templateId ? `${activeArtifact.number} · ${activeArtifact.displayName} · ${Math.round(activeArtifact.confidence.value * 100)}%` : "徒步跋涉（未确认加工品）";
  const timing = observation.diagnostics?.timing;
  const matcher = observation.diagnostics?.templateMatcher || state.recognition.cvRuntime;
  const engineName = timing?.engine === "unified-native-ocr" ? "MAA OCR 主链路"
    : timing?.engine === "independent-layer" ? "独立图层识别" : "原生识别失败";
  $("#recognitionTiming").textContent = timing ? `${engineName} · 结果就绪 ${Math.round(timing.resultReadyMs || timing.totalMs)} ms · 原生计算 ${Math.round(timing.nativeComputeMs || 0)} ms${timing.templateWallMs >= .5 ? ` · 低置信度复核 ${Math.round(timing.templateWallMs)} ms` : ""}${timing.transport ? ` · ${timing.transport}` : ""}${timing.roiCount ? ` · ${timing.roiCount} 个 ROI` : ""}` : "等待图像";
  const ocrLabel = observation.diagnostics?.nativeOcr?.available ? ` · MAA PaddleOCR ${Math.round(observation.diagnostics.nativeOcr.elapsedMs || 0)} ms` : "";
  $("#recognitionMatcher").textContent = matcher?.available
    ? `${matcher.algorithm || "ORB + BFMatcher(Hamming) + Lowe ratio + RANSAC"} · ${matcher.runtime || "desktop"}${ocrLabel}`
    : `${matcher?.algorithm || "Canvas fixed-grid fallback"} · ${matcher?.reason || "OpenCV 侧车不可用"}`;
  $("#recognitionCrop").textContent = observation.frame.crop?.mode === "manual" ? "手动游戏区域" : observation.frame.crop?.mode === "original" ? "原始画面" : "自动 16:9";
  $("#recognitionWarnings").textContent = detailed ? (observation.diagnostics.warnings.join(" ") || "识别完成。")
    : observation.diagnostics.warnings.length ? "部分内容需要核对，请确认构造、当前位置和节点后再应用。" : "请核对结果后应用到地图。";
}

function recognitionNodeState(node) {
  if (node.recognitionConflict) return "conflict";
  if (node.semanticRejected || node.confidence?.level === "unknown") return "ambiguous";
  if (node.nativeSemantic?.accepted || node.assetKeySource || node.evidence) return node.confidence?.level === "confirmed" ? "confirmed" : "candidate";
  return "inferred";
}

function recognitionEvidenceLabel(node) {
  if (node.nativeSemantic) {
    const detail = node.nativeSemantic;
    return `${detail.method || "OCR"}${detail.decision ? ` / ${detail.decision}` : ""}${Number.isFinite(detail.margin) ? ` / margin ${detail.margin.toFixed(2)}` : ""}`;
  }
  if (node.recognitionConflict) return `冲突：${node.recognitionConflict.candidate || "未知"}`;
  if (node.assetKeySource === "cv-template") return "图标模板复核";
  return node.confidence?.reason || node.evidence || "构造网格补全";
}

function appendCell(row, label, value, className = "") {
  const cell = document.createElement("td");
  cell.dataset.label = label;
  const content = document.createElement("span");
  content.textContent = value;
  cell.append(content);
  if (className) cell.className = className;
  row.append(cell);
}

function renderRecognitionDiagnostics(observation, candidate) {
  const nodes = [...(observation.nodes || [])].sort((a, b) => (a.row || 0) - (b.row || 0) || (a.column || 0) - (b.column || 0));
  const counts = { confirmed: 0, candidate: 0, inferred: 0, ambiguous: 0, conflict: 0, empty: 0, nonempty: 0 };
  nodes.forEach((node) => {
    const status = recognitionNodeState(node);
    counts[status] += 1;
    if ((node.semanticType || node.type) === "empty") counts.empty += 1;
    else counts.nonempty += 1;
  });
  const summary = $("#recognitionSummary");
  if (summary) {
    const values = [
      ["固定槽位", nodes.length], ["已确认", counts.confirmed], ["候选", counts.candidate],
      ["空节点", counts.empty], ["待确认", counts.ambiguous + counts.conflict], ["网格补全", counts.inferred]
    ];
    summary.replaceChildren(...values.map(([label, value]) => {
      const item = document.createElement("div"); const strong = document.createElement("strong"); const span = document.createElement("span");
      strong.textContent = String(value); span.textContent = label; item.append(strong, span); return item;
    }));
  }
  const filter = $("#recognitionNodeFilter")?.value || "all";
  const filtered = nodes.filter((node) => {
    const status = recognitionNodeState(node);
    if (filter === "nonempty") return (node.semanticType || node.type) !== "empty";
    if (filter === "review") return ["ambiguous", "conflict"].includes(status);
    if (filter === "confirmed") return status === "confirmed";
    return true;
  });
  const tbody = $("#recognitionNodeTableBody");
  if (tbody) {
    tbody.replaceChildren(...filtered.map((node) => {
      const row = document.createElement("tr"); const status = recognitionNodeState(node);
      row.dataset.state = status;
      const label = (node.displayName || typeLabel(node.semanticType || node.type) || "未知节点").replace(/^林间空地$/, "空节点");
      appendCell(row, "槽位", `r${node.row || "?"}c${node.column || "?"}`, "node-slot");
      appendCell(row, "语义", label, "node-semantic");
      appendCell(row, "类型", typeLabel(node.semanticType || node.type));
      appendCell(row, "置信度", Number.isFinite(Number(node.confidence?.value)) ? `${Math.round(Number(node.confidence.value) * 100)}%` : "-");
      appendCell(row, "状态", ({ confirmed: "已确认", candidate: "候选", inferred: "补全", ambiguous: "待确认", conflict: "冲突" })[status], `node-state state-${status}`);
      appendCell(row, "证据", recognitionEvidenceLabel(node), "node-evidence");
      appendCell(row, "标记 / BOSS", node.markerId || node.bossId || "-");
      return row;
    }));
    if (!filtered.length) {
      const row = tbody.insertRow();
      const cell = row.insertCell();
      cell.colSpan = 7;
      cell.textContent = "当前筛选没有节点。";
    }
  }
  const semantic = $("#recognitionSemantics");
  if (semantic) semantic.textContent = filtered.length ? `显示 ${filtered.length}/${nodes.length} 个槽位；按固定网格从左到右、从上到下排列。` : "当前筛选没有节点";

  const rankingBody = $("#recognitionConstructionTableBody");
  if (rankingBody) {
    const candidates = recognitionCandidatesForLayer(observation);
    rankingBody.replaceChildren(...candidates.map((item, index) => {
      const row = document.createElement("tr");
      appendCell(row, "排名", `${index + 1}`);
      appendCell(row, "构造", item.id || "-");
      appendCell(row, "总分", `${Math.round(Number(item.score || 0) * 100)}%`);
      appendCell(row, "分差", Number.isFinite(Number(item.margin)) ? `${(Number(item.margin) * 100).toFixed(1)}%` : "-");
      appendCell(row, "状态", item.ambiguous ? "歧义" : (candidate?.id === item.id ? "采用" : "候选"), item.ambiguous ? "node-state state-ambiguous" : "");
      const sub = item.subScores || {};
      appendCell(row, "联合证据", Object.entries(sub).map(([key, value]) => `${key} ${Math.round(Number(value || 0) * 100)}%`).join(" / ") || "-");
      return row;
    }));
    if (!candidates.length) {
      const row = rankingBody.insertRow();
      const cell = row.insertCell();
      cell.colSpan = 6;
      cell.textContent = "当前区域没有构造候选。";
    }
  }

  const native = observation.diagnostics?.nativeOcr || {};
  const timing = observation.diagnostics?.timing || {};
  const phases = $("#recognitionPhaseTiming");
  if (phases) {
    const values = [
      ["归一化/编码", timing.normalizeMs], ["原生往返", timing.nativeRoundTripMs],
      ["构造", native.constructionElapsedMs], ["节点 OCR", native.nodeElapsedMs],
      ["网页几何", timing.analysisMs], ["模板复核", timing.templateWallMs],
      ["结果渲染", timing.resultRenderMs], ["标注绘制", timing.previewMs],
      ["捕获/原生", timing.capturePipelineMs], ["结果就绪", timing.resultReadyMs || timing.totalMs]
    ].filter(([, value]) => Number(value) > 0);
    phases.replaceChildren(...values.map(([label, value]) => {
      const item = document.createElement("span"); item.textContent = `${label} ${Math.round(Number(value))} ms`; return item;
    }));
  }
}

function mergeRecognitionNodes(observation, candidate) {
  const bySlot = new Map((observation.nodes || []).map((node) => [recognitionSlotKey(node), node]).filter(([key]) => key));
  const grid = Array.isArray(candidate?.grid) && candidate.grid.length ? candidate.grid : observation.nodes || [];
  return grid.map((node) => {
    const recognized = bySlot.get(recognitionSlotKey(node));
    return recognized ? { ...node, ...recognized, id: node.id || recognized.id } : node;
  });
}

function hasRecognizedSemantic(node) {
  const semantic = node.semanticType || node.type;
  return Boolean(semantic && semantic !== "unknown" && !node.semanticRejected && !node.recognitionConflict
    && (node.nativeSemantic || node.assetKeySource || node.evidence || ["confirmed", "candidate"].includes(node.confidence?.level)));
}

function selectedRecognitionCandidate(observation) {
  return observation?.constructionCandidates?.find((item) => observation.floor?.value !== null && item.floor === observation.floor.value)
    || observation?.constructionCandidates?.[0] || null;
}

function recognitionCandidatesForLayer(observation) {
  if (observation?.mapLayer === "ember") return observation.sideMap?.candidates || [];
  return observation?.constructionCandidates || [];
}

function selectedLayerRecognitionCandidate(observation) {
  const candidates = recognitionCandidatesForLayer(observation);
  const floor = observation?.mapLayer === "ember" ? observation.sideMap?.floor : observation?.floor?.value;
  return candidates?.find((item) => floor != null && Number(item.floor) === Number(floor)) || candidates?.[0] || null;
}


function mainRecognitionUnavailable(observation) {
  return observation?.mapLayer === "main" && observation.diagnostics?.nativeOcr?.available !== true;
}

function synchronizedEmberId(side, floor) {
  const top = side?.candidates?.[0];
  if (!side?.nodes?.length || !(top?.observed?.nodes >= 3 && top.roadHits >= 2)) return null;
  return state.sideCatalog?.constructions.find((map) => map.id === top.id && Number(map.floor) === Number(floor))?.id || null;
}

function canAutomaticallyApplyRecognition(observation) {
  if (observation?.mapLayer === "ember") {
    return Boolean(synchronizedEmberId(observation.sideMap, observation.sideMap?.floor));
  }
  return observation?.mapLayer === "main" && !mainRecognitionUnavailable(observation)
    && Boolean(selectedRecognitionCandidate(observation));
}


function syncObservedNode(target, observed, { applySemantic }) {
  if (applySemantic) {
    applyNodeSemantics(target, observed);
    delete target.manualMarkerId;
    target.semanticRejected = false;
    target.recognitionConflict = null;
    target.recognitionEvidence = observed.nativeSemantic || observed.evidence || null;
    target.recognitionConfidence = observed.confidence || null;
  }
  if (observed.nodeMarker) {
    target.nodeMarker = observed.nodeMarker;
    target.markerId = observed.markerId || observed.nodeMarker.markerId || null;
    target.markerCandidates = observed.markerCandidates || [];
    target.markerStatus = observed.markerStatus || observed.nodeMarker.status || "unknown";
  }
  target.screenPoint = observed.point || target.screenPoint || null;
}

function storeRecognizedEmberObservation(side, map) {
  const byId = nodeMap(map);
  let count = 0;
  for (const observed of side.nodes || []) {
    const target = byId.get(observed.id);
    if (!target || observed.confidence?.level !== "confirmed" || !hasRecognizedSemantic(observed)) continue;
    syncObservedNode(target, observed, { applySemantic: true });
    count += 1;
  }
  if (Number.isFinite(side.verticalOffset)) sideRuntime(map).verticalOffset = side.verticalOffset;
  return count;
}

function syncRecognizedMainNodes(construction, observation, candidate, windowSnapshot) {
  const previousPair = nodePortalPair(construction);
  const byId = nodeMap(construction);
  const bySlot = new Map(construction.nodes.map((node) => [recognitionSlotKey(node), node]));
  const mappingBySlot = new Map((candidate.mapping || []).map((mapping) => [recognitionSlotKey(mapping.nodeId), mapping.nodeId]));
  const rightEdge = observation.diagnostics.mainRightEdge;
  const syncNodes = mergeRecognitionNodes(observation, candidate).flatMap((observed) => {
    if (Number.isFinite(rightEdge) && !(observed.point?.x < rightEdge)) return [];
    const slot = recognitionSlotKey(observed);
    const target = byId.get(mappingBySlot.get(slot) || observed.id) || bySlot.get(slot);
    if (!target) return [];
    const resolved = fixedConstructionNodeObservation(observed, target);
    return [{ observed: resolved, target, applySemantic: hasRecognizedSemantic(resolved) }];
  });
  const synchronizedTargets = new Set(syncNodes.map(({ target }) => target));
  for (const target of construction.nodes) {
    if (!target.fixedSemantic || synchronizedTargets.has(target)) continue;
    syncNodes.push({ observed: fixedConstructionNodeObservation({}, target), target, applySemantic: true });
  }
  const observedMarkerOwners = new Map();
  for (const { observed, target } of syncNodes) {
    if (!observed.nodeMarker || !observed.markerId) continue;
    const owners = observedMarkerOwners.get(observed.markerId) || new Set();
    owners.add(target.id);
    observedMarkerOwners.set(observed.markerId, owners);
  }
  for (const target of construction.nodes) {
    if (!target.markerId || target.markerStatus === "manual") continue;
    const owners = observedMarkerOwners.get(target.markerId);
    if (owners?.has(target.id) || ((windowSnapshot || Number.isFinite(rightEdge)) && !owners)) continue;
    delete target.nodeMarker;
    target.markerId = null;
    target.markerCandidates = [];
    target.markerStatus = null;
  }
  for (const { observed, target, applySemantic } of syncNodes) {
    syncObservedNode(target, observed, { applySemantic });
  }
  refreshNodePortals(construction, previousPair);
  return syncNodes.filter(({ applySemantic }) => applySemantic).length;
}

function showRecognizedConstruction(snapshot) {
  const { floor, mapLayer, constructionId, sideConstructionId } = snapshot;
  const changingFloor = state.floor !== floor;
  if (mapLayer === "main" && state.constructionId !== constructionId) {
    selectConstruction(constructionId, false);
  } else if (mapLayer !== "main" && changingFloor) selectFloor(floor);

  if (mapLayer === "ember" || sideConstructionId) {
    selectAuxiliaryConstruction("ember", mapLayer === "ember" ? constructionId : sideConstructionId, { resetPlayer: changingFloor });
    if (state.sideDisplayOverride === false) state.sideDisplayOverride = null;
    state.sideVisible = true;
  }
  const view = state.activeMapLayer === "ember" ? "ember" : "main";
  if (state.activeMapLayer !== view) setMapLayer(view, { transition: false });
  else {
    populateConstructionPicker();
    svg.dataset.lcbStaticRenderKey = "";
    drawMap();
  }
}

function applyRecognitionObservation({ windowSnapshot = false } = {}) {
  const observation = state.recognition.observation;
  if (!observation) return false;
  if (mapActionInProgress()) {
    recognitionStatus("地图正在结算，请在行动完成后同步。", "warning");
    return false;
  }
  let mapLayer = observation.mapLayer || "main";
  let construction;
  let sideConstructionId = null;
  let sideCount = null;
  let count;
  let recognizedPlayer = observation.currentNode || observation.player?.nearestNode?.id || null;

  if (mapLayer === "treehole") return false;
  if (mapLayer === "ember") {
    const side = observation.sideMap;
    const floor = Number(side?.floor ?? observation.floor?.value ?? state.floor);
    sideConstructionId = synchronizedEmberId(side, floor);
    construction = state.sideCatalog?.constructions?.find((item) => item.id === sideConstructionId && Number(item.floor) === floor);
    if (!construction) {
      recognitionStatus("余径构造证据不足，节点未同步。", "warning");
      return false;
    }
    count = storeRecognizedEmberObservation(side, construction);
    recognizedPlayer = side.player?.nearestNode?.id || recognizedPlayer;
  } else {
    if (mainRecognitionUnavailable(observation)) {
      recognitionStatus(observation.diagnostics.nativeOcr?.reason || "原生识别未返回结果，请重试。", "warning");
      return false;
    }
    const candidate = selectedRecognitionCandidate(observation);
    construction = state.catalog.constructions.find((item) => item.id === candidate?.id);
    if (!construction) {
      recognitionStatus("当前没有可同步的构造候选。", "warning");
      return false;
    }
    count = syncRecognizedMainNodes(construction, observation, candidate, windowSnapshot);
    sideConstructionId = synchronizedEmberId(observation.sideMap, construction.floor);
    const side = state.sideCatalog?.constructions?.find((item) => item.id === sideConstructionId);
    if (side) sideCount = storeRecognizedEmberObservation(observation.sideMap, side);
  }

  const nodes = construction.nodes.map((node) => ({
    id: node.id, row: node.row, column: node.column, type: node.type,
    displayName: mapNodeDisplayName(node), point: node.screenPoint || null,
    confidence: node.recognitionConfidence || null,
    markerId: node.markerId || null, markerCandidates: node.markerCandidates || [], markerStatus: node.markerStatus || null,
  }));
  const snapshot = state.recognitionSnapshot = {
    capturedAt: observation.createdAt, floor: construction.floor, constructionId: construction.id,
    mapLayer, sideConstructionId, actionPoints: observation.actionPoints, player: recognizedPlayer,
    artifact: observation.artifacts?.active || null, nodes,
  };
  state.hoverPreviewCache = null;
  showRecognizedConstruction(snapshot);
  window.dispatchEvent(new CustomEvent("lcb:recognition-updated", {
    detail: { snapshot, observation, mapLayer, sideConstructionId },
  }));
  const message = `已同步构造 ${construction.id} 的 ${count} 个节点`
    + (sideCount === null ? "。" : `，余烬 ${sideConstructionId} 的 ${sideCount} 个节点。`)
    + (mapLayer === "ember" ? "主图构造证据不足，主图节点未更新。" : "");
  addLog(message, "good");
  recognitionStatus(message, "good");
  return true;
}

async function recognizeEmberDetails(observation, image, imageDataUrl, api) {
  const side = observation.sideMap;
  const candidate = side?.candidates?.[0];
  if (!side?.nodes?.length || !candidate?.observed?.pitch) return;
  const confirmed = confirmedSideConstructionId(side, state.sideCatalog, side.floor);
  if (!confirmed && (candidate.score < .70 || !api?.recognizeText)) return;
  const pitch = candidate.observed.pitch;
  const regions = side.nodes.flatMap((node) => {
    const textWidth = Math.min(pitch * .84, 118);
    const roi = { x: Math.round(node.point.x - textWidth / 2), y: Math.round(node.point.y + pitch * .15),
      width: Math.round(textWidth), height: Math.round(pitch * .30) };
    const standard = { id: node.id, withoutDet: true, roi };
    if (pitch < 110) return [standard];
    return [standard, { ...standard, id: node.id + ":label", roi: { ...roi, y: Math.round(node.point.y + pitch * .20), height: Math.round(pitch * .22) } }];
  });
  const focused = observation.mapLayer === "ember";
  const sideObservation = () => ({ ...observation, nodes: side.nodes, regions: { map: side.region }, player: null, currentNode: null });
  const matchPlayer = (probe) => focused && api?.matchNodeTemplates
    ? enrichWithNativeNodeTemplates(image, probe, { playerOnly: true, imageDataUrl }) : null;
  const probe = confirmed ? sideObservation() : null;
  const [text, marker] = await Promise.all([
    api?.recognizeText?.({ imageDataUrl, regions }), probe && matchPlayer(probe),
  ]);
  const byId = new Map((text?.results || []).map((result) => [result.id, result]));
  const labels = side.nodes.flatMap((node) => {
    const readings = [byId.get(node.id), byId.get(node.id + ":label")]
      .filter((result) => Number(result?.confidence || 0) >= .80)
      .sort((a, b) => b.confidence - a.confidence);
    const semantic = readings.map(({ text }) => ({ text, match: matchNodeName(text) }))
      .find(({ match }) => match.confidence?.level === "confirmed");
    return semantic ? [{ point: node.point, ...semantic }] : [];
  });
  const exits = labels.filter(({ text, match }) => match.semanticType === "fate" && text.trim() === "命运所指");
  const resolved = exits.length === 1 && confirmEmberWithFateLabel(side, state.sideCatalog, exits[0].point);
  if (!resolved && !confirmed) return;
  if (resolved) {
    const { match, candidates } = resolved;
    const construction = state.sideCatalog.constructions.find((entry) => entry.id === match.id);
    const { canvas } = normalizeFrame(image, { crop: state.recognition.manualCrop, mode: state.recognition.cropMode });
    const pixels = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height);
    side.nodes = emberNodesFromMatch(pixels, match, construction);
    side.nodeCount = side.nodes.length;
    side.constructionId = match.id;
    side.candidates = candidates;
    side.confidence = { level: "confirmed", value: match.score, reason: "余径道路与命运所指位置共同确认" };
    if (focused) observation.nodes = side.nodes;
  }
  for (const node of side.nodes) {
    const semantic = labels.find(({ point }) => Math.hypot(node.point.x - point.x, node.point.y - point.y) < pitch * .25)?.match;
    if (!semantic) continue;
    if ((node.type === "final") !== (semantic.semanticType === "fate")) continue;
    const type = semantic.semanticType === "fate" ? "final" : semantic.semanticType;
    Object.assign(node, { type, semanticType: semantic.semanticType,
      displayName: semantic.displayName, assetKey: semantic.assetKey, confidence: semantic.confidence });
  }
  const playerProbe = resolved || !probe ? sideObservation() : probe;
  const playerMarker = playerProbe === probe ? marker : await matchPlayer(playerProbe);
  if (focused && playerMarker?.available && mergeCvPlayerFocus(playerProbe, playerMarker)) {
    const evidence = playerProbe.diagnostics.playerTemplate;
    if (Number(evidence.score || 0) >= .76 && Number(evidence.margin || 0) >= .045) {
      side.player = observation.player = playerProbe.player;
      observation.currentNode = playerProbe.currentNode;
    }
  }
}
async function measureEmberVerticalOffset(observation, imageDataUrl, api, mainRegistration) {
  const side = observation.sideMap;
  const construction = state.sideCatalog?.constructions.find((map) => map.id === side?.constructionId);
  if (!construction) return null;
  const candidate = side.candidates[0];
  const { x, width } = observation.frame.contentRoi;
  // In the focused side workflow, use the main grid only as a coordinate
  // reference when the screenshot looks like a combined view.
  if (observation.mapLayer === "ember" && candidate?.observed?.origin?.x > x + width * .5) {
    try {
      const reference = await api.recognizeText({
        imageDataUrl, recognizeConstruction: true, floorTitleMode: "off",
        constructionCatalog: state.catalog.constructions.filter((map) => map.floor === side.floor),
      });
      mainRegistration = reference?.available ? reference.constructionRanking?.candidates?.[0] : null;
    } catch {
      return null;
    }
  }
  return emberVerticalOffset(mainRegistration, candidate, construction.rows);
}
function windowSyncMapContext() {
  // Do not apply a pending window capture after the user changes map or edits a node.
  return JSON.stringify([state.floor, state.constructionId, state.activeMapLayer,
    currentSideConstruction()?.id,
    state.recognition.windowNodeEditRevision]);
}

function emberLeftEdge(side) {
  const { origin, pitch } = side.candidates?.[0]?.observed || {};
  return Math.round(origin?.x - pitch / 2);
}

async function processRecognitionImage(image, sourceLabel, { windowSnapshot = false, captureTimings = null, mapContext = null } = {}) {
  recognitionStatus("正在分析画面…");
  retainRecognitionImage(image);
  const requestId = ++state.recognition.requestId; const startedAt = performance.now();
  const debug = recognitionDebugEnabled();
  replaceRecognitionSourceImage(image, { kind: windowSnapshot ? "monitor" : "screenshot" });
  try {
  const api = recognitionApi();
  const normalizeStarted = performance.now();
  const normalizedFrame = normalizedRecognitionFrame(image);
  const normalizedDataUrl = normalizedFrame.imageDataUrl;
  const normalizeMs = performance.now() - normalizeStarted;
  // Window captures may contain black borders or only a visible slice
  // of the map.  Keep the normal full-screen ROI for complete screenshots,
  // but explicitly switch the recognizer to its fitted partial-map frame when
  // the normalized content does not occupy nearly the whole canvas.
  const normalizedContentRoi = normalizedFrame.contentRoi;
  const partialMap = state.recognition.cropMode === "manual"
    || normalizedContentRoi.x > 18 || normalizedContentRoi.width < 1152;
  state.recognition.observation = null;
  // Reuse the browser's already-normalized 1280x720 frame. This avoids
  // encoding and decoding a 2K/4K capture again in the native OCR sidecar.
  let nativeRoundTripMs = 0; let floorFingerprintMs = 0;
  const nativeTask = (async () => {
    const phaseStarted = performance.now();
    try {
      return await api.recognizeText(nativeRecognitionRequest(normalizedDataUrl, normalizedFrame.sourceScale));
    } catch (error) {
      return { available: false, reason: error.message };
    } finally {
      nativeRoundTripMs = performance.now() - phaseStarted;
    }
  })();
  const nativeOcr = await nativeTask;
  if (requestId !== state.recognition.requestId) return;
  const floorEvidence = nativeOcr?.constructionRanking?.floorEvidence;
  const nativeFloorText = floorEvidence?.status === "confirmed"
    ? floorConfig.templates.find((floor) => floor.id === floorEvidence.floor)?.name : null;
  let visualFloor = null;
  if (!nativeFloorText) {
    const phaseStarted = performance.now();
    visualFloor = await inferFloorFromBackground(image);
    floorFingerprintMs = performance.now() - phaseStarted;
  }
  if (requestId !== state.recognition.requestId) return;
  const analysisStarted = performance.now();
  const ocrMap = Object.fromEntries((nativeOcr?.results || []).filter((item) => Number(item.confidence || 0) >= .82).map((item) => [item.id, item.text]));
  const constructionRanking = nativeOcr?.constructionRanking?.candidates?.length ? nativeOcr.constructionRanking : null;
  const nodeTexts = Object.fromEntries((nativeOcr?.results || [])
    .filter((item) => String(item.id || "").startsWith("node:") && item.semantic?.accepted && item.text !== "未知节点")
    .map((item) => [String(item.id).replace(/^node:/, ""), item.text === "空节点" ? "林间空地" : String(item.text).trim()]));
  const recognitionOptions = {
    catalog: state.catalog, sideCatalog: state.sideCatalog,
    cropMode: state.recognition.cropMode, crop: state.recognition.manualCrop, partialMap,
    floorText: nativeFloorText || ocrMap.floor || (visualFloor?.margin > .20 ? visualFloor.text : ""),
    nodeTexts, artifactMatcher: state.recognition.artifactMatcher, constructionRanking,
  };
  let observation = analyzeBlackFlowImage(image, { ...recognitionOptions, mapLayer: "main" });
  const main = selectedRecognitionCandidate(observation);
  const hasMain = Boolean(nativeOcr?.available && main);
  const sideFloor = Number((hasMain && main.floor) || observation.floor?.value || state.floor);
  if (hasMain) await recognizeEmberDetails(observation, image, normalizedDataUrl, api);
  if (!hasMain) {
    const ember = analyzeBlackFlowImage(image, { ...recognitionOptions, mapLayer: "ember", mapFloor: sideFloor });
    await recognizeEmberDetails(ember, image, normalizedDataUrl, api);
    if (synchronizedEmberId(ember.sideMap, sideFloor)) observation = ember;
  }
  let sideId = synchronizedEmberId(observation.sideMap, sideFloor);
  if (sideId && hasMain) {
    const registeredMain = constructionRanking?.candidates?.[0];
    const sideConstruction = state.sideCatalog?.constructions?.find((item) => item.id === sideId);
    const sideCandidate = observation.sideMap.candidates?.find((item) => item.id === sideId);
    const pairedOffset = emberVerticalOffset(registeredMain, sideCandidate, sideConstruction?.rows);
    if (pairedOffset === null) {
      observation.sideMap.constructionId = null;
      observation.sideMap.confidence = { level: "unknown", value: 0, reason: "右侧候选未与主图构成相邻的余烬网格" };
      sideId = null;
    } else {
      observation.sideMap.constructionId = sideId;
      observation.sideMap.verticalOffset = pairedOffset;
      if (observation.mapLayer === "main") observation.diagnostics.mainRightEdge = emberLeftEdge(observation.sideMap);
    }
  }
  const analysisMs = performance.now() - analysisStarted;
  if (requestId !== state.recognition.requestId) return;
  observation.sideMap.verticalOffset = await measureEmberVerticalOffset(
    observation, normalizedDataUrl, api, constructionRanking?.candidates?.[0],
  );
  if (requestId !== state.recognition.requestId) return;
  const actionPointsOcr = selectActionPointOcr(nativeOcr?.results);
  if (actionPointsOcr) {
    const rawText = actionPointsOcr.text.trim();
    observation.actionPoints = { value: Number(rawText), rawText, candidates: [Number(rawText)],
      confidence: { level: "candidate", value: Math.min(1, Number(actionPointsOcr.confidence)), reason: "MAA PaddleOCR 文字识别" } };
  }
  observation.diagnostics.nativeOcr = nativeOcr ? { available: Boolean(nativeOcr.available), engine: nativeOcr.engine, pipelineVersion: nativeOcr.pipelineVersion || null, detector: Boolean(nativeOcr.detector), provider: nativeOcr.provider, elapsedMs: nativeOcr.elapsedMs || 0, initialElapsedMs: nativeOcr.elapsedMs || 0, nodeElapsedMs: nativeOcr.batchElapsedMs || 0, nodeBatchElapsedMs: nativeOcr.batchElapsedMs || 0, nodeRegions: nativeOcr.nodeBatchSize || 0, fallbackCount: nativeOcr.fallbackCount || 0, prefilteredEmptyCount: nativeOcr.prefilteredEmptyCount || 0, constructionElapsedMs: nativeOcr.constructionRanking?.elapsedMs || 0, constructionAlgorithm: nativeOcr.constructionRanking?.algorithm || null, workers: nativeOcr.workers || 0, staticCache: nativeOcr.staticCache || null, mapPresence: nativeOcr.mapPresence || null, timings: nativeOcr.timings || null } : { available: false, reason: "浏览器模式未提供 OCR sidecar" };
  if (captureTimings) observation.diagnostics.captureTimings = captureTimings;
  if (visualFloor) observation.diagnostics.floorBackground = visualFloor;
  if (mainRecognitionUnavailable(observation)) {
    observation.diagnostics.nativeOcr.reason = nativeOcr?.reason || "OCR 侧车没有返回结果";
    observation.diagnostics.warnings.unshift("原生识别失败，构造候选仅供预览。 " + observation.diagnostics.nativeOcr.reason);
  }
  // Node labels and construction may be safely cached, but player movement is
  // a first-class event. Never infer that a stationary-looking map means the
  // marker also stayed put: the fixed-grid marker scan is cheap enough to run
  // for each requested screenshot and yields fresh move evidence.
  const sharedPlayerScan = observation.mapLayer === "main" ? nativeOcr?.playerScan || null : null;
  const templateStarted = performance.now();
  // Unified MAA OCR is authoritative for the normal screenshot path. The
  // native icon matcher is an expensive ambiguity resolver, so do not pay
  // its sidecar round-trip unless the user explicitly enables diagnostics or
  // the user is syncing the map from a window screenshot.
  const runTemplateReview = !mainRecognitionUnavailable(observation)
    && (windowSnapshot || (recognitionDebugEnabled() && Boolean($("#runRecognitionCvReview")?.checked)));
  const templateResult = !runTemplateReview || observation.mapLayer !== "main"
    ? { ...emptyCvMatchResult("普通截图路径已跳过低置信度模板复核；可在详细诊断中启用。"), available: Boolean(nativeOcr?.available), engine: "unified-native-ocr", runtime: "local-web-sidecar", algorithm: "MAA PaddleOCR + fixed-grid confidence gate", playerScan: sharedPlayerScan }
    : await enrichWithNativeNodeTemplates(image, observation, { skipPlayer: Boolean(sharedPlayerScan), nativeOcr, imageDataUrl: normalizedDataUrl });
  const templateWallMs = performance.now() - templateStarted;
  if (sharedPlayerScan) templateResult.playerScan = sharedPlayerScan;
  if (requestId !== state.recognition.requestId) return;
  const postProcessStarted = performance.now();
  observation.diagnostics.templateMatches = templateResult.matches || [];
  const playerFocused = templateResult.available ? mergeCvPlayerFocus(observation, templateResult) : false;
  const mergedCount = templateResult.available ? mergeCvTemplateMatches(observation, templateResult) : 0;
  if (observation.mapLayer === "main") mergeNativeNodeAttributes(observation, nativeOcr);
  // The player overlay often covers the node caption and turns "秘境行商"
  // into unrelated glyphs.  Keep a separate, local icon cue for the node on
  // which the independently-confirmed player marker is snapped.  A strong
  // scrap-shop candidate (or readable "秘境" text) is sufficient to repair
  // that single node, but never changes other nodes and never treats the
  // player template as ordinary node evidence.
  const playerNodeId = observation.currentNode || observation.player?.nearestNode?.id;
  if (observation.mapLayer === "main" && playerNodeId) {
    const playerNode = observation.nodes.find((node) => node.id === playerNodeId);
    const iconCandidates = playerNode?.iconEvidence?.candidates || [];
    const scrap = iconCandidates.find((item) => (item.labels || []).includes("秘境行商"));
    const portal = iconCandidates.find((item) => (item.labels || []).includes("误入奇境"));
    const rawPlayerText = String(playerNode?.nativeSemantic?.rawText || playerNode?.nativeSemantic?.text || "");
    const scrapStrong = Boolean(scrap && Number(scrap.score) >= .68
      && (!portal || Number(scrap.score) >= Number(portal.score) - .035));
    if (playerNode && (scrapStrong || rawPlayerText.includes("秘境"))) {
      const repaired = {
        ...playerNode,
        type: "secret_shop", semanticType: "secret_shop",
        templateId: "secret-shop", displayName: "秘境行商",
        assetKey: "scrapShop", assetKeySource: "player-node-icon",
        semanticRejected: false,
        recognitionConflict: null,
        confidence: { level: "confirmed", value: Math.min(.96, Math.max(.82, Number(scrap?.score || 0.82))),
          reason: "玩家当前位置独立模板与秘境行商图标证据一致" }
      };
      observation.nodes = observation.nodes.map((node) => node.id === playerNodeId ? repaired : node);
      if (observation.map?.nodes) observation.map.nodes = observation.nodes;
      observation.diagnostics.playerNodeSemanticRepair = {
        nodeId: playerNodeId, semantic: "secret_shop",
        iconScore: scrap ? Number(scrap.score) : null,
        portalScore: portal ? Number(portal.score) : null,
        reason: rawPlayerText.includes("秘境") ? "player-node OCR contains 秘境" : "player-node icon evidence"
      };
    }
  }
  if (observation.mapLayer === "main") {
    const construction = state.catalog.constructions.find(({ id }) => id === selectedRecognitionCandidate(observation)?.id);
    const fixedNodes = new Map((construction?.nodes || []).filter((node) => node.fixedSemantic).map((node) => [node.id, node]));
    if (fixedNodes.size) {
      observation.nodes = observation.nodes.map((node) => fixedConstructionNodeObservation(node, fixedNodes.get(node.id)));
      if (observation.map?.nodes) observation.map.nodes = observation.nodes;
    }
  }
  observation.diagnostics.templateMatcher = {
    available: Boolean(templateResult.available), engine: templateResult.engine || "canvas-fallback",
    runtime: templateResult.runtime || state.recognition.cvRuntime?.runtime || "unavailable",
    algorithm: templateResult.algorithm || state.recognition.cvRuntime?.algorithm || "Canvas fixed-grid fallback",
    reason: templateResult.reason || ""
  };
  observation.diagnostics.timing = {
    ...(observation.diagnostics.timing || {}),
    engine: nativeOcr?.available ? "unified-native-ocr"
      : observation.mapLayer === "main" ? "native-unavailable" : "independent-layer",
    normalizeMs: Math.round(normalizeMs * 100) / 100,
    encodeMs: Math.round(Number(normalizedFrame.encodeMs || 0) * 100) / 100,
    transport: normalizedFrame.transport || "prepared frame",
    transportBytes: Number(normalizedFrame.transportBytes || 0),
    nativeRoundTripMs: Math.round(nativeRoundTripMs * 100) / 100,
    nativeComputeMs: Number(nativeOcr?.elapsedMs || 0),
    floorFingerprintMs: Math.round(floorFingerprintMs * 100) / 100,
    analysisMs: Math.round(analysisMs * 100) / 100,
    templateWallMs: Math.round(templateWallMs * 100) / 100,
    postProcessMs: Math.round((performance.now() - postProcessStarted) * 100) / 100,
    templateMatchMs: Number(templateResult.templateMatchMs || 0),
    roiCount: observation.diagnostics.templateRois?.length || 0,
    workers: Number(templateResult.workers || 0),
    resultReadyMs: Math.round((performance.now() - startedAt) * 100) / 100,
    rendererMs: Math.round((performance.now() - startedAt) * 100) / 100,
    capturePipelineMs: Number(captureTimings?.totalMs || 0),
    totalMs: Math.round(((performance.now() - startedAt) + Number(captureTimings?.totalMs || 0)) * 100) / 100
  };
  if (!templateResult.available && templateResult.reason) observation.diagnostics.templateMatcherReason = templateResult.reason;
  const canApplyFrame = canAutomaticallyApplyRecognition(observation);
  if (windowSnapshot && canApplyFrame && observation.mapLayer === "main") {
    // A strong, location-locked icon observation can repair player-node OCR
    // when the animated marker obscures the label. This is still restricted
    // to the independently located current slot and a meaningful colour/icon
    // score margin, so unrelated red battle nodes cannot become shops.
    const playerNodeId = observation.currentNode || observation.player?.nearestNode?.id;
    const playerNode = observation.nodes.find((node) => node.id === playerNodeId);
    const iconCandidates = playerNode?.iconEvidence?.candidates || [];
    const scrap = iconCandidates.find((item) => item.template === "scrap_shop");
    const portal = iconCandidates.find((item) => item.template === "portal");
    if (playerNode && scrap && Number(scrap.score) >= .68
      && (!portal || Number(scrap.score) >= Number(portal.score) - .035)) {
      Object.assign(playerNode, {
        type: "secret_shop", semanticType: "secret_shop", templateId: "secret-shop",
        displayName: "秘境行商", assetKey: "scrapShop", assetKeySource: "player-node-icon",
        semanticRejected: false, recognitionConflict: null,
        confidence: { level: "confirmed", value: Math.min(.96, Math.max(.82, Number(scrap.score))),
          reason: "玩家位置独立扫描锁定节点；颜色/图标证据支持秘境行商" }
      });
      observation.diagnostics.playerNodeSemanticRepair = {
        nodeId: playerNodeId, semantic: "secret_shop", iconScore: Number(scrap.score),
        portalScore: portal ? Number(portal.score) : null, reason: "player-slot colour-aware icon evidence"
      };
    }
  }
  state.recognition.observation = observation;
  const resultRenderStarted = performance.now();
  renderRecognitionObservation({ detailed: false });
  observation.diagnostics.timing.resultRenderMs = Math.round((performance.now() - resultRenderStarted) * 100) / 100;
  if (!debug && !windowSnapshot) window.requestAnimationFrame(() => {
    if (requestId === state.recognition.requestId) drawRecognitionPreview();
  });
  const ap = observation.actionPoints.value === null ? "行动力未确定" : `行动力候选 ${observation.actionPoints.value}`;
  const matcherLabel = nativeOcr?.available
    ? `MAA OCR 主链路 ${Math.round(nativeOcr.elapsedMs || 0)} ms · 语义复核 ${mergedCount}${playerFocused ? " · 当前位置已确认" : ""}`
    : "独立图层识别";
  if (mainRecognitionUnavailable(observation)) {
    recognitionStatus(`${sourceLabel} · 原生识别失败 · ${observation.diagnostics.nativeOcr.reason}`, "danger");
    if (debug) scheduleRecognitionPreview();
    return false;
  }
  recognitionStatus(debug ? `${sourceLabel} · ${observation.nodes.length} 个节点候选 · ${ap} · ${matcherLabel}` : sourceLabel + " · " + ap + " · 请核对构造和玩家位置", observation.diagnostics.warnings.length ? "warning" : "good");
  recognitionDebugLog("recognition complete", observation.diagnostics.timing);
  if (debug) scheduleRecognitionPreview();
  if (windowSnapshot || (state.recognition.mode === "screenshot" && (sideId || $("#autoApplyRecognition")?.checked))) {
    if (windowSnapshot && mapActionInProgress()) {
      recognitionStatus("地图正在结算，请在行动完成后同步。", "warning");
      return false;
    }
    if (windowSnapshot && mapContext !== windowSyncMapContext()) {
      recognitionStatus("识别期间地图或节点已更改，请重新同步。", "warning");
      return false;
    }
    if (canApplyFrame) return applyRecognitionObservation({ windowSnapshot });
    recognitionStatus(`${sourceLabel}识别完成，但构造候选置信度不足或存在歧义，未自动更新地图。`, "warning");
  }
  return false;
  } finally {
    releaseRecognitionImage(image);
  }
}
async function importRecognitionFile(file) {
  const recognition = state.recognition;
  if (!file || recognition.busy || recognition.monitorConnecting) return;
  if (recognition.mode !== "screenshot") setRecognitionMode("screenshot");
  const dialog = $("#recognitionDialog");
  if (!dialog.open) dialog.showModal();
  const url = URL.createObjectURL(file);
  recognition.busy = true;
  updateWindowCaptureControls();
  $("#applyRecognitionButton").disabled = true;
  recognitionStatus("正在读取截图…");
  try {
    const image = await loadRecognitionImage(url);
    await processRecognitionImage(image, `已导入 ${file.name}`);
  }
  catch (error) { recognitionStatus(error.message, "danger"); }
  finally {
    URL.revokeObjectURL(url);
    $("#screenshotInput").value = "";
    recognition.busy = false;
    updateWindowCaptureControls();
  }
}
async function readClipboardRecognitionImage() {
  if (typeof window.LCBDesktop?.readClipboardImage === "function") {
    const result = await window.LCBDesktop.readClipboardImage();
    if (!result?.hasImage || !result.dataUrl) return null;
    return { url: result.dataUrl, revoke: false };
  }
  if (typeof navigator.clipboard?.read !== "function") {
    throw new Error("当前环境不支持直接读取剪贴板图片，请点击「选择截图」从文件导入。");
  }
  const items = await navigator.clipboard.read();
  for (const item of items) {
    const imageType = item.types.find((type) => type.startsWith("image/"));
    if (!imageType) continue;
    const blob = await item.getType(imageType);
    if (blob && blob.size > 0) return { url: URL.createObjectURL(blob), revoke: true };
  }
  return null;
}
async function importRecognitionFromClipboard({ autoSync = false, keepQuietOnSuccess = false } = {}) {
  const recognition = state.recognition;
  if (recognition.busy || recognition.monitorConnecting) return;
  if (recognition.mode !== "screenshot") setRecognitionMode("screenshot");
  const dialog = $("#recognitionDialog");
  if (!keepQuietOnSuccess && !dialog.open) dialog.showModal();
  recognition.busy = true;
  updateWindowCaptureControls();
  $("#applyRecognitionButton").disabled = true;
  recognitionStatus("正在从剪贴板读取截图…");
  let clipboardImage = null;
  let applied = false;
  try {
    clipboardImage = await readClipboardRecognitionImage();
    if (!clipboardImage?.url) {
      recognitionStatus("剪贴板中没有图片，请先截图复制到剪贴板，或点击「选择截图」从文件导入。", "warning");
      return;
    }
    const image = await loadRecognitionImage(clipboardImage.url);
    applied = Boolean(await processRecognitionImage(image, "已从剪贴板导入"));
    if (autoSync && !applied && !mainRecognitionUnavailable(state.recognition.observation) && !$("#applyRecognitionButton").disabled) {
      const commandResult = await executeMapCommand("recognition apply", { echo: false });
      applied = Boolean(commandResult?.ok);
    }
  }
  catch (error) { recognitionStatus(error.message || "无法读取剪贴板图片。", "danger"); }
  finally {
    if (clipboardImage?.revoke && clipboardImage.url) URL.revokeObjectURL(clipboardImage.url);
    recognition.busy = false;
    updateWindowCaptureControls();
    if (keepQuietOnSuccess) {
      if (applied) {
        if (dialog?.open) dialog.close();
      } else if (dialog && !dialog.open) {
        dialog.showModal();
      }
    }
  }
}
async function refreshWindowSources() {
  if (state.recognition.mode !== "auto") return;
  const api = recognitionApi();
  const select = $("#windowSourceSelect");
  recognitionStatus("正在读取可选的窗口和屏幕…");
  try {
    const [sources, runtime] = await Promise.all([api.listWindows(), api.cvRuntimeStatus?.() || null]);
    if (state.recognition.mode !== "auto") return;
    const previous = select.value;
    select.replaceChildren(new Option("选择窗口或屏幕", ""), ...sources.map((source) => {
      const prefix = source.kind === "screen" ? "[屏幕] " : source.kind === "window" ? "[窗口] " : "";
      return new Option(prefix + source.title, source.id);
    }));
    if (state.recognition.selectedWindow && !sources.some((source) => source.id === previous)) {
      select.add(new Option(state.recognition.selectedWindow.title, previous));
    }
    select.value = sources.some((source) => source.id === previous) || state.recognition.selectedWindow ? previous : "";
    updateWindowCaptureControls();
    if (state.recognition.monitoring || state.recognition.monitorConnecting) return;
    recognitionStatus(!sources.length ? "没有可捕捉的窗口。" : runtime?.available
      ? `找到 ${sources.length} 个窗口/屏幕来源，完整本地识别已就绪。`
      : `画面捕获可用，但完整本地识别不可用：${runtime?.reason || "请检查本地识别服务"}`,
    sources.length && runtime?.available ? "good" : "warning");
  }
  catch (error) { recognitionStatus(`无法读取窗口：${error.message}`, "danger"); }
}
function windowCaptureStatus(message, tone = "") {
  recognitionStatus(message, tone);
  const quickPaste = $("#quickPasteSyncButton");
  if (quickPaste && state.recognition.quickSyncMode === "window" && message) {
    quickPaste.title = message;
  }
}

function updateWindowCaptureControls() {
  const recognition = state.recognition;
  const toggle = $("#toggleMonitorButton");
  const active = recognition.monitoring || recognition.monitorConnecting;
  const source = $("#windowSourceSelect");
  source.disabled = recognition.mode !== "auto" || active;
  $("#recognitionMode").disabled = recognition.busy;
  $("#recognitionCropMode").disabled = $("#manualCropButton").disabled = recognition.busy || recognition.monitorCropPreview;
  $("#clipboardScreenshotButton").disabled = $("#screenshotPicker").disabled = recognition.busy || recognition.monitorConnecting;
  const quickSwitch = $("#quickSyncModeSwitch");
  const isWindowQuick = recognition.quickSyncMode === "window";
  if (quickSwitch) {
    quickSwitch.checked = isWindowQuick;
    const switchWrap = quickSwitch.closest(".quick-sync-switch");
    if (switchWrap) switchWrap.dataset.activeMode = isWindowQuick ? "window" : "clipboard";
  }
  const topStop = $("#topStopLiveCaptureButton");
  if (topStop) topStop.hidden = !active;
  const quickPaste = $("#quickPasteSyncButton");
  if (quickPaste) {
    if (isWindowQuick) {
      quickPaste.disabled = recognition.monitorConnecting || recognition.busy || recognition.monitorCropPreview || recognition.selectingCrop;
      quickPaste.textContent = recognition.monitorConnecting ? "正在连接…"
        : recognition.busy ? "正在识别…" : recognition.monitoring ? "立即同步" : "连接窗口";
      quickPaste.title = recognition.monitoring
        ? `立即同步 · Ctrl+Shift+F8${recognition.monitorGlobalShortcut ? "（全局）" : "（辅助工具内）"}`
        : "点击连接要同步的游戏窗口";
      if (recognition.monitoring) quickPaste.setAttribute("aria-keyshortcuts", "Control+Shift+F8");
      else quickPaste.removeAttribute("aria-keyshortcuts");
    } else {
      quickPaste.disabled = recognition.busy || recognition.monitorConnecting;
      quickPaste.textContent = recognition.busy ? "识别中…" : "快捷粘贴";
      quickPaste.title = "直接读取剪贴板图片并识别同步到地图";
      quickPaste.removeAttribute("aria-keyshortcuts");
    }
  }
  toggle.disabled = !active && (recognition.busy || !source.value);
  $("#previewMonitorSourceButton").disabled = recognition.monitorConnecting || recognition.busy || recognition.monitorCropPreview || !source.value;
  toggle.querySelector("span").textContent = active ? "断开窗口" : "连接来源";
  toggle.querySelector("b").textContent = active ? "■" : "›";
  updateTerminalStatusPill();
}

function stopMonitoring(message = "已断开窗口来源。") {
  const recognition = state.recognition;
  recognition.monitoring = false;
  recognition.monitorConnecting = false;
  recognition.selectedWindow = null;
  recognition.monitorToken += 1;
  recognition.requestId += 1;
  recognition.monitorCropPreview = false;
  recognition.monitorGlobalShortcut = false;
  recognition.selectingCrop = false;
  recognition.cropStart = null;
  recognition.cropDraft = null;
  recognition.webApi?.stopCapture?.();
  window.LCBDesktop?.setWindowMonitoring?.(false).catch(() => {});
  recognitionApi()?.releaseRecognitionWorkers?.().catch(() => {});
  updateWindowCaptureControls();
  windowCaptureStatus(message, "warning");
}

const RECOGNITION_IMAGE_CACHE_LIMIT = 3;
const recognitionImageCache = new Map();
function loadRecognitionImage(url) {
  const key = String(url || "");
  if (!key) return Promise.reject(new Error("Invalid image URL"));
  // Captured frames are unique data URLs and must not enter the static asset
  // cache; retaining even a few full-size frames defeats the GC improvements.
  const cacheable = !/^(?:data:|blob:)/i.test(key);
  if (!cacheable) return loadRecognitionImageUncached(key);
  const cached = recognitionImageCache.get(key);
  if (cached) {
    recognitionImageCache.delete(key);
    recognitionImageCache.set(key, cached);
    return cached;
  }
  const promise = loadRecognitionImageUncached(key).catch((error) => {
    recognitionImageCache.delete(key);
    throw error;
  });
  recognitionImageCache.set(key, promise);
  while (recognitionImageCache.size > RECOGNITION_IMAGE_CACHE_LIMIT) {
    recognitionImageCache.delete(recognitionImageCache.keys().next().value);
  }
  return promise;
}
async function captureSelectedWindow() {
  const recognition = state.recognition;
  if (recognition.busy || recognition.monitorConnecting) return;
  if (!recognition.monitoring) {
    if (recognition.mode !== "auto") setRecognitionMode("auto");
    const dialog = $("#recognitionDialog");
    if (!dialog.open) dialog.showModal();
    return;
  }
  if (recognition.monitorCropPreview || recognition.selectingCrop) return;
  if (mapActionInProgress()) {
    windowCaptureStatus("地图正在结算，请在行动完成后同步。", "warning");
    return;
  }
  const token = recognition.monitorToken;
  const { id: sourceId, title } = recognition.selectedWindow;
  const mapContext = windowSyncMapContext();
  const captureStarted = performance.now();
  recognition.busy = true;
  updateWindowCaptureControls();
  windowCaptureStatus("正在截取当前窗口画面…");
  let image;
  let processing = false;
  try {
    const capture = await recognitionApi().captureWindow(sourceId, { requireConnected: true });
    if (token !== recognition.monitorToken) return;
    image = await loadRecognitionImage(capture.image);
    if (token !== recognition.monitorToken) return;
    processing = true;
    const applied = await processRecognitionImage(image, "窗口截图 " + title, {
      windowSnapshot: true,
      mapContext,
      captureTimings: { totalMs: performance.now() - captureStarted, directRecognition: false }
    });
    if (token !== recognition.monitorToken) return;
    if (applied) {
      windowCaptureStatus($("#recognitionStatus").textContent, "good");
    }
    else {
      windowCaptureStatus("本次画面未同步 · " + $("#recognitionStatus").textContent, "warning");
    }
  } catch (error) {
    if (token === recognition.monitorToken) windowCaptureStatus("本次同步失败 · " + error.message, "warning");
  } finally {
    if (image && !processing) releaseRecognitionImage(image);
    recognition.busy = false;
    updateWindowCaptureControls();
  }
}

async function toggleMonitoring({ keepDialogOpen = false } = {}) {
  const recognition = state.recognition;
  if (recognition.mode !== "auto") return;
  if (recognition.monitoring || recognition.monitorConnecting) { stopMonitoring(); return; }
  const source = $("#windowSourceSelect").selectedOptions[0];
  if (!source?.value) return;
  const token = ++recognition.monitorToken;
  recognition.monitorConnecting = true;
  updateWindowCaptureControls();
  windowCaptureStatus("正在连接 " + source.textContent);
  try {
    await recognitionApi().startCapture(source.value, {
      onEnded: () => {
        if (token === recognition.monitorToken) stopMonitoring("所选窗口的画面已断开，请重新选择来源。");
      }
    });
    if (token !== recognition.monitorToken) return;
    recognition.selectedWindow = { id: source.value, title: source.textContent };
    recognition.windowNodeEditRevision = 0;
    recognition.monitoring = true;
    windowCaptureStatus("窗口已连接 · 等待同步", "good");
    if (!keepDialogOpen) $("#recognitionDialog").close();
    window.LCBDesktop?.setWindowMonitoring?.(true).then((registered) => {
      if (token !== recognition.monitorToken) return;
      recognition.monitorGlobalShortcut = registered;
      updateWindowCaptureControls();
    }).catch(() => {});
  } catch (error) {
    if (token === recognition.monitorToken) stopMonitoring("无法连接窗口：" + error.message);
  } finally {
    if (token === recognition.monitorToken) {
      recognition.monitorConnecting = false;
      updateWindowCaptureControls();
    }
  }
}

function recognitionImagePreviewBounds(image, canvas = $("#recognitionCanvas")) {
  const width = Number(image?.naturalWidth || image?.videoWidth || image?.width || 1);
  const height = Number(image?.naturalHeight || image?.videoHeight || image?.height || 1);
  const scale = Math.min(canvas.width / width, canvas.height / height);
  const previewWidth = width * scale; const previewHeight = height * scale;
  return { x: (canvas.width - previewWidth) / 2, y: (canvas.height - previewHeight) / 2, width: previewWidth, height: previewHeight };
}
function recognitionPoint(event) {
  const canvas = $("#recognitionCanvas"); const rect = canvas.getBoundingClientRect();
  const bounds = recognitionImagePreviewBounds(state.recognition.sourceImage, canvas);
  const x = (event.clientX - rect.left) * canvas.width / rect.width;
  const y = (event.clientY - rect.top) * canvas.height / rect.height;
  return { x: Math.max(0, Math.min(1, (x - bounds.x) / bounds.width)), y: Math.max(0, Math.min(1, (y - bounds.y) / bounds.height)) };
}
function updateCropDraft(point) {
  const start = state.recognition.cropStart; if (!start) return;
  const x = Math.min(point.x, start.x); const y = Math.min(point.y, start.y);
  const right = Math.max(point.x, start.x); const bottom = Math.max(point.y, start.y);
  state.recognition.cropDraft = { x, y, width: Math.max(.02, right - x), height: Math.max(.02, bottom - y) };
}
function beginManualCrop() {
  if (!state.recognition.sourceImage) { recognitionStatus("请先导入截图或预览窗口画面。", "warning"); return; }
  if (state.recognition.monitoring) {
    state.recognition.requestId += 1;
  }
  state.recognition.cropMode = "manual"; $("#recognitionCropMode").value = "manual"; state.recognition.selectingCrop = true; state.recognition.cropStart = null; state.recognition.cropDraft = null; recognitionStatus("请在预览图中拖动框选游戏区域。", "good"); drawRecognitionPreview();
  updateWindowCaptureControls();
}
async function previewMonitorSourceForCrop() {
  const recognition = state.recognition;
  if (recognition.monitorCropPreview || recognition.busy) return;
  recognition.monitorCropPreview = true;
  recognition.requestId += 1;
  updateWindowCaptureControls();
  const connection = recognition.monitoring ? null : toggleMonitoring({ keepDialogOpen: true });
  const token = recognition.monitorToken;
  try {
    await connection;
    if (token !== recognition.monitorToken || !recognition.monitoring || !recognition.monitorCropPreview) return;
    recognitionStatus("正在获取所选来源的预览画面…");
    const capture = await recognitionApi().captureWindow(recognition.selectedWindow.id, { requireConnected: true });
    const image = await loadRecognitionImage(capture.image);
    if (token !== recognition.monitorToken || !recognition.monitorCropPreview) { releaseRecognitionImage(image); return; }
    replaceRecognitionSourceImage(image, { kind: "monitor" });
    recognition.observation = null;
    beginManualCrop();
  } catch (error) {
    if (token === recognition.monitorToken && recognition.monitorCropPreview) recognitionStatus(`无法预览来源：${error.message}`, "danger");
  } finally {
    if (token === recognition.monitorToken && recognition.monitorCropPreview) {
      recognition.monitorCropPreview = false;
      updateWindowCaptureControls();
    }
  }
}
function handleCropPointerDown(event) {
  if (!state.recognition.selectingCrop) return; const canvas = $("#recognitionCanvas"); state.recognition.cropStart = recognitionPoint(event); state.recognition.cropDraft = null; canvas.setPointerCapture?.(event.pointerId); event.preventDefault();
}
function handleCropPointerMove(event) { if (!state.recognition.selectingCrop || !state.recognition.cropStart) return; updateCropDraft(recognitionPoint(event)); drawRecognitionPreview(); }
async function handleCropPointerUp(event) {
  if (!state.recognition.selectingCrop || !state.recognition.cropStart) return; updateCropDraft(recognitionPoint(event)); const crop = state.recognition.cropDraft; state.recognition.selectingCrop = false; state.recognition.cropStart = null;
  state.recognition.manualCrop = crop;
  if (state.recognition.monitoring) {
    updateWindowCaptureControls();
    windowCaptureStatus("取景区域已保存 · 等待同步", "good");
  } else await processRecognitionImage(state.recognition.sourceImage, "已应用手动游戏区域");
}
async function changeCropMode(event) {
  state.recognition.cropMode = event.target.value; state.recognition.selectingCrop = false;
  if (state.recognition.monitoring) {
    state.recognition.monitorCropPreview = false;
    state.recognition.requestId += 1;
    if (state.recognition.cropMode === "manual" && !state.recognition.manualCrop) {
      await previewMonitorSourceForCrop();
    } else {
      updateWindowCaptureControls();
      windowCaptureStatus("取景区域已更新 · 等待同步", "good");
    }
    return;
  }
  if (state.recognition.cropMode === "manual" && !state.recognition.manualCrop) { beginManualCrop(); return; }
  if (state.recognition.sourceImage) await processRecognitionImage(state.recognition.sourceImage, state.recognition.cropMode === "original" ? "使用原始画面" : "使用自动 16:9 裁切");
}

function updateMapFullscreenButton() {
  const button = $("#mapFullscreenButton"); if (!button) return;
  const active = document.querySelector(".map-panel")?.classList.contains("window-fullscreen");
  const copy = state.hunterCopy?.ui || {};
  button.textContent = active ? (copy.fullscreenExit || "退出全屏") : (copy.fullscreenTitle || "地图全屏");
  button.setAttribute("aria-label", active ? "退出地图全屏" : "全屏查看地图");
  button.title = active ? "退出地图全屏" : "全屏查看地图";
}

async function toggleMapFullscreen() {
  const panel = document.querySelector(".map-panel");
  if (!panel) return;
  panel.classList.toggle("window-fullscreen");
  updateMapFullscreenButton();
  // Let the browser recalculate the embedded map viewport after the layout change.
  requestAnimationFrame(() => {
    window.dispatchEvent(new Event("resize"));
  });
}

function exportRecognitionDiagnostics() {
  const observation = state.recognition.observation;
  if (!observation) { recognitionStatus("当前没有可导出的识别结果。", "warning"); return; }
  const payload = {
    exportedAt: new Date().toISOString(), pipelineVersion: observation.diagnostics?.nativeOcr?.pipelineVersion || null,
    floor: observation.floor, actionPoints: observation.actionPoints, player: observation.player,
    mapLayer: observation.mapLayer,
    constructionCandidates: recognitionCandidatesForLayer(observation).map((candidate) => ({
      id: candidate.id, floor: candidate.floor, score: candidate.score, margin: candidate.margin,
      ambiguous: candidate.ambiguous, subScores: candidate.subScores, confidence: candidate.confidence
    })),
    nodes: (observation.nodes || []).map((node) => ({
      id: node.id, row: node.row, column: node.column, type: node.type, semanticType: node.semanticType,
      displayName: node.displayName, confidence: node.confidence, evidence: node.evidence,
      nativeSemantic: node.nativeSemantic, semanticRejected: Boolean(node.semanticRejected),
      recognitionConflict: node.recognitionConflict || null, markerId: node.markerId || null,
      markerStatus: node.markerStatus || null, bossId: node.bossId || null, roi: node.roi || null, point: node.point || null
    })),
    timing: observation.diagnostics?.timing || null,
    templateReview: observation.diagnostics?.templateReview || null,
    warnings: observation.diagnostics?.warnings || []
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob); const link = document.createElement("a");
  link.href = url; link.download = `blackflow-recognition-${Date.now()}.json`; link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  recognitionStatus("识别诊断 JSON 已导出。", "good");
}

const NODE_TYPE_ALIASES = Object.freeze({
  空节点: "empty", 林间空地: "empty", 作战: "battle_normal", 紧急作战: "battle_elite",
  险路恶敌: "battle_boss", 险路尽头: "final", 曲折密道: "door", 不期而遇: "event",
  诡意行商: "shop", 秘境行商: "secret_shop", 安全的角落: "rest", 羽瞰点: "light",
  得偿所愿: "wish", 失与得: "loss_gain", 误入奇境: "wonderland", 应急助力: "emergency_aid",
  居民据点: "resident", 先行一步: "scout", 命运所指: "fate",
  未知的凶戾: "unknown_fierce", 未知的诡秘: "unknown_occult", 未知节点: "unknown",
  狭路相逢: "duel", 险路小径: "exit_path"
});
const DEBUG_MARKER_ALIASES = Object.freeze({
  不期而遇: "event", 作战: "battle", 紧急作战: "emergency", 诡意行商: "shop",
  秘境行商: "secretShop", 羽瞰点: "light", 曲折密道: "portal", 居民据点: "resident",
  先行一步: "scout", 命运所指: "fate", 未知的凶戾: "unknownFierce", 未知的诡秘: "unknownOccult"
});

function commandNode(value, map = state.activeMapLayer === "treehole" ? hunterTurnMap() : currentConstruction()) {
  const id = normalizeSlot(value, map);
  return id ? nodeMap(map).get(id) : null;
}
function commandError(message) { return { ok: false, message }; }
function commandUsage(usage) { return commandError(`用法：${usage}`); }
function setupFirewallTestScenario() {
  if (DEMO_EDITION) return commandError("demo版未收录熔戈者。");
  if (state.moving || state.hunterAnimating) return commandError("当前动画结算中，稍后再布置火墙测试场景。");
  if (state.activeMapLayer !== "main") setMapLayer("main", { transition: false });
  const map = currentConstruction();
  const scenario = findFirewallTestScenario(map.nodes, map.edges, (node) => nodePoint(node, map));
  if (!scenario) return commandError("当前构造找不到一组可达的玩家起终点与相交火墙，请切换构造后重试。");
  if (!setHunterType("a9", { forceAutoSpawn: true })) return commandError("无法切换到熔戈者，请稍后重试。");
  state.player = scenario.fromId;
  state.hunter = hunterSpawnPosition("a9", map);
  state.hunterMemory = freshHunterMemory(state.hunter);
  state.hunterControlMode = "auto";
  state.manualHunterTurn = "player";
  state.pendingHunterAdvances = 0;
  state.hunterMemory.firewallEdges = scenario.wallEdges.map((edge) => [...edge]);
  state.hunterMemory.burnedNodes = [...new Set(scenario.wallEdges.flat())];
  state.mapEffects = state.mapEffects.filter((effect) => effect.effect !== "flame-mark");
  state.mapEffects.push({
    effect: "flame-mark", nodeIds: [...state.hunterMemory.burnedNodes],
    wallEdges: scenario.wallEdges.map((edge) => [...edge]), persistent: true,
    constructionId: `${state.floor}:${state.constructionId}`, floor: state.floor,
  });
  drawMap();
  addLog(`火墙测试已布置：玩家 ${scenario.fromId} → ${scenario.targetId} 的直线与火墙相交。`, "warning");
  setDebugStatus(`火墙测试：点击节点 ${scenario.targetId}，移动直线与火墙相交后应显示追猎触发。`);
  return `已布置火墙测试：起点 ${scenario.fromId}，目标 ${scenario.targetId}，火墙 ${scenario.wallEdges[0].join(" ↔ ")}。请点击目标；相交后应显示追猎触发。`;
}
function setupSPursuitTestScenario() {
  if (DEMO_EDITION) return commandError("demo版未收录侵入式调用。");
  if (state.moving || state.hunterAnimating) return commandError("当前动画结算中，稍后再布置侵入式调用测试场景。");
  if (state.activeMapLayer !== "main") setMapLayer("main", { transition: false });
  const map = currentConstruction();
  if (!map?.nodes?.length) return commandError("当前构造没有可用于测试的地图节点。");
  const centerX = map.nodes.reduce((sum, node) => sum + node.column, 0) / map.nodes.length;
  const centerY = map.nodes.reduce((sum, node) => sum + node.row, 0) / map.nodes.length;
  const playerNode = [...map.nodes].sort((a, b) =>
    Math.hypot(a.column - centerX, a.row - centerY) - Math.hypot(b.column - centerX, b.row - centerY)
  )[0];
  state.player = playerNode.id;
  state.ap = state.apMax;
  state.hunterControlMode = "auto";
  state.manualHunterTurn = "player";
  state.pendingHunterAdvances = 0;
  state.hunterMemory = {};
  state.sPursuit = null;
  if (!setHunterType("s", { forceAutoSpawn: true })) return commandError("无法启动侵入式调用测试场景。");
  const distance = Math.round(pointDistance(state.sPursuit?.position || currentSPursuitPlayerFoot(map), currentSPursuitPlayerFoot(map)));
  addLog(`侵入式调用测试场景：玩家 ${playerNode.id}，追逐从地图外开始。`, "good");
  setDebugStatus(`测试就绪。手从地图外实时追向玩家 ${playerNode.id}。右侧按钮或空格可切换减速。`);
  return `已布置侵入式调用测试场景。手从地图外追向玩家（初始间距约 ${distance}）。抓取开始动画播完后倒计时 ${S_PURSUIT_COUNTDOWN_MS / 1000} 秒。玩家离开接触点会重置倒计时。`;
}
function setHunterType(id, { forceAutoSpawn = false } = {}) {
  if (state.floor === 1) return false;
  if (!HUNTER_DEFINITIONS.some((profile) => profile.id === id)) return false;
  if (state.moving || state.hunterAnimating) { setDebugStatus("当前动画结算中，完成后再切换追猎者。 "); populateHunterPicker(); return false; }
  clearMainHunterCounterStuns(id);
  cancelCounterWaterAim();
  state.counterPlacement = false;
  cancelArtifactChoice();
  frozenNodePlayer?.reset();
  state.mimicArtifact = "";
  if (state.hunterPreparation && !forceAutoSpawn) {
    state.gacha.revealedFloors.add(Number(state.floor));
    state.preparationSelectedUnitId = null;
    state.activeHunterId = id;
    state.hunter = id === "c5" ? state.player : null; state.hunterUnits = []; state.hunterMemory = {};
    state.sPursuit = null;
    state.c2PlayerSteps = 0; state.pendingHunterAdvances = 0; state.manualHunterTurn = "player";
    state.hunterMoveMode = false; state.hunterSteps = 0; state.hunterStarted = false;
    initializeHunterPreparationUnits(currentConstruction());
    resetHunterVisualState(); populateHunterPicker(); updateHunterPreparationUi(); drawMap();
    return true;
  }
  if (state.manualHunterPlacement && !forceAutoSpawn && !hunterCanStartWithoutPrimary(id)) {
    state.hunterPlacementPrevious = {
      activeHunterId: state.activeHunterId, hunter: state.hunter,
      hunterUnits: structuredClone(state.hunterUnits), hunterMemory: structuredClone(state.hunterMemory),
      hunterSteps: state.hunterSteps
    };
    state.activeHunterId = id; state.hunter = id === "c5" ? state.player : null; state.hunterUnits = []; state.hunterMemory = {};
    state.c2PlayerSteps = 0; state.pendingHunterAdvances = 0; state.manualHunterTurn = "player"; state.hunterMoveMode = false; state.playerMoved = false; state.lastPlayerPath = [];
    state.hoverPreviewNode = null; state.hoverPreviewPath = []; state.hoverPreviewUnits = []; state.hoverPreviewCache = null;
    resetHunterVisualState(); state.hunterSteps = 0; populateHunterPicker();
    requestHunterPlacement(id, "type");
    return true;
  }
  state.hunterPlacementMode = false; state.hunterPlacementHunterId = null; state.hunterPlacementPrevious = null;
  state.activeHunterId = id; const map = currentConstruction();
  state.hunter = id === "lorentz" ? lorentzNodeIdForMap(hunterTurnMap(map))
    : id === "c5" ? state.player : hunterSpawnPosition(id, map);
  state.hunterPreparation = false; state.hunterStarted = true;
  state.hunterUnits = []; state.hunterMemory = freshHunterMemory(state.hunter);
  state.c2PlayerSteps = 0; state.pendingHunterAdvances = 0; state.manualHunterTurn = "player"; state.hunterMoveMode = false; state.playerMoved = false; state.lastPlayerPath = [];
  state.hoverPreviewNode = null; state.hoverPreviewPath = []; state.hoverPreviewUnits = []; state.hoverPreviewCache = null;
  resetHunterVisualState(); state.hunterSteps = 0; initializeHunterUnits(map); populateHunterPicker(); updateHunterPreparationUi(); drawMap(); return true;
}
function setOperatorType(id) {
  if (!state.assets?.operators?.[id]) return false;
  state.operatorId = id; populateOperatorPicker(); setOperatorAnimation("relax"); drawMap(); return true;
}
function loadDefaultOperator() {
  const operators = state.assets?.operators || {};
  let savedId;
  try { savedId = localStorage.getItem(DEFAULT_OPERATOR_STORAGE_KEY); }
  catch { /* Use the built-in default if preferences are unavailable. */ }
  state.defaultOperatorId = Object.hasOwn(operators, savedId) ? savedId : DEFAULT_OPERATOR_ID;
  state.operatorId = state.defaultOperatorId;
}
function saveDefaultOperator(id) {
  const operators = state.assets?.operators || {};
  if (!id || !Object.hasOwn(operators, id)) return false;
  try { localStorage.setItem(DEFAULT_OPERATOR_STORAGE_KEY, id); }
  catch {
    setDebugStatus("无法保存默认贴图，请检查本地存储是否可用。");
    return false;
  }
  state.defaultOperatorId = id;
  addLog(`已设为默认玩家贴图：${operators[id].displayName || id}`, "good");
  return true;
}
function resetMapSession() {
  if (mapActionInProgress()) return false;
  const floorNum = Number(state.floor);
  const layerPrefix = `${mapLayerKey(currentConstruction())}:`;
  state.floorSessionMemory.delete(floorNum);
  state.hunterFloorMemory.delete(floorNum);
  state.countermeasures.instinctTarget = null;
  for (const { key } of counterMaps()) {
    delete state.countermeasures.mines[key];
    delete state.countermeasures.milletFields[key];
  }
  for (const key of Object.keys(state.countermeasures.stuns)) {
    if (key.startsWith(layerPrefix) || key === counterUnitKey("ember-dog")) delete state.countermeasures.stuns[key];
  }
  for (const store of [state.sideRuntimeByMap, state.treeholeRuntimeByMap]) {
    if (!store) continue;
    for (const key of Object.keys(store)) {
      if (key.startsWith(`${floorNum}:`)) delete store[key];
    }
  }
  state.log = [];
  if (floorNum === 6) state.activeHunterId = "proto";
  selectConstruction(state.constructionId, false);
  addLog(floorNum === 1 ? "当前楼层已重置（第 1 层无追猎者）" : "当前楼层已重置，可重新部署或开始追猎", "good");
  return true;
}
function resetAllFloorSessions() {
  if (state.moving || state.hunterAnimating || state.pendingHunterAdvances > 0) {
    addLog("动画结算中，完成后再重置全部楼层。", "danger");
    return false;
  }
  if (!window.confirm("确定要重置全部楼层吗？所有楼层的玩家与追猎者位置、行动进度、临时效果和调试地图修改都会清空。此操作无法撤销。")) return false;
  for (const map of allMapConstructions()) {
    const snapshot = state.commandDefaults?.get(map.id);
    if (snapshot) Object.assign(map, structuredClone(snapshot));
  }
  state.floorSessionMemory.clear();
  state.hunterFloorMemory.clear();
  state.hunterLayerFloor = null;
  state.gacha.revealedFloors.clear();
  state.sideRuntimeByMap = Object.create(null);
  state.treeholeRuntimeByMap = Object.create(null);
  state.sideConstructionIdByFloor = {};
  state.treeholeConstructionIdByFloor = {};
  state.markers = [];
  state.twistedLinks = [];
  state.mapEffects = [];
  state.playerItems = [];
  state.countermeasures = createCountermeasures();
  state.counterSlot = null;
  state.artifactUsesRemaining = {};
  state.areaEffect = { type: "weather-eye", level: 0, centerNodeId: null };
  state.hunterMemory = {};
  state.log = [];
  state.floor = 1;
  state.activeMapLayer = "main";
  state.sideVisible = false;
  state.treeholeVisible = false;
  const firstFloor = state.catalog.floors.find((item) => item.id === 1);
  const firstConstruction = firstFloor?.constructions[0];
  if (!firstConstruction) return false;
  selectConstruction(firstConstruction, false);
  addLog("全部楼层已恢复初始地图；玩家、追猎者和临时状态均已清空。", "good");
  drawMap();
  return true;
}
function moveHunterDirect(target, unitId = "primary", { consumeManualTurn = false } = {}) {
  if (state.activeHunterId === "b4" && state.hunterMemory.b4ChallengePending) return commandError("请先在右侧确认狂躁异质裂兽的挑战结果。");
  if (state.moving || state.hunterAnimating || state.pendingArtifactChoice || beastDrawInProgress()) return commandError("动画或加工品选择正在结算，请稍后再试。");
  if (consumeManualTurn && ((state.hunterControlMode !== "manual" && !mimicMovePending()) || state.manualHunterTurn !== "hunter")) return commandError("当前不是追猎者的手动行动回合。");
  if (consumeManualTurn && state.activeHunterId === "c3" && state.hunterMemory.enragedUnit) {
    unitId = state.hunterMemory.enragedUnit;
  }
  const directJump = state.activeHunterId === "b5" && unitId === "primary";
  const map = state.activeMapLayer === "treehole" || directJump || consumeManualTurn
    ? hunterTurnMap() : currentConstruction();
  const node = commandNode(target, map); const from = unitPosition(unitId);
  if (!node) return commandError(`当前构造中不存在节点：${target}`);
  if (!from) return commandError(`不存在追猎者单位：${unitId}`);
  if (consumeManualTurn && hunterCounterStun(unitId)) {
    recordUndo();
    automateManualHunterMove({ skipUndo: true });
    return "此追猎者眩晕中，已按规则结算本回合。";
  }
  if (consumeManualTurn && state.activeHunterId === "b9" && state.countermeasures.instinctTarget) {
    recordUndo();
    automateManualHunterMove({ skipUndo: true });
    return "喉舌正在追逐本能的召唤。";
  }
  if (consumeManualTurn && b6LureTarget(map)) {
    recordUndo();
    automateManualHunterMove({ skipUndo: true });
    return "腐化之心正在追逐本能的召唤。";
  }
  if (consumeManualTurn && from === node.id) {
    recordUndo();
    state.hunterSteps += 1;
    resolveHunterContact(hunterTurnMap(), pursuitPlayer(), {
      units: hunterUnitsSnapshot().filter((unit) => unit.unitId === unitId),
      turn: state.hunterSteps,
    });
    state.playerMoved = false;
    state.playerItemUse = null;
    state.selectedHunterArtifact = "";
    state.hunterMemory.artifactTurnReady = "";
    state.hunterMemory.mimicReportPending = false;
    state.mimicArtifact = "";
    if (state.activeHunterId === "dice") delete state.hunterMemory.diceNextSteps;
    if (state.activeHunterId === "beast") delete state.hunterMemory.beastNextArtifact;
    state.countermeasures.instinctTarget = null;
    settleHunterStuns(stunnedHunterUnits());
    completeManualHunterTurn();
    drawMap();
    return "追猎者原地行动（移动 0 格）。";
  }
  if (consumeManualTurn && requestHunterArtifactForAction({ selectingTarget: true })) return "请先确认本次加工品。";
  if (consumeManualTurn && state.activeHunterId === "b3" && (state.hunterSteps + 1) % 3 === 0) {
    automateManualHunterMove();
    return "本回合已按技能规则推进。";
  }
  const artifact = consumeManualTurn ? resolveMovementArtifact(selectedHunterMovementArtifact()) : null;
  if (artifact?.id === "m07") {
    automateManualHunterMove();
    return "小八界将按规则随机传送。";
  }
  if (artifact && !artifactMoveCandidates({ nodes: map.nodes, position: from, artifact: artifact.id, memory: state.hunterMemory }).some((candidate) => candidate.id === node.id)) return commandError("该节点不在本次加工品的合法范围内。");
  if (consumeManualTurn && !artifact && ["c3", "b3", "beast", "dice"].includes(state.activeHunterId)
    && node.id !== from && !manualHunterReachableNodes({ unitId, position: from, hunterId: state.activeHunterId }, map).includes(node.id)) {
    return commandError("该节点超出本回合的移动范围。");
  }
  if (from === node.id) { if (consumeManualTurn) cancelManualHunterMoveSelection(); return `追猎者 ${unitId} 已位于 ${node.id}。`; }
  // A direct debug move follows the same portal graph as rule-driven hunters.
  // Reaching the requested endpoint is an entry event, so append its paired
  // landing even when that endpoint is the final route node.
  const pursuitMap = !map.mainMap && state.activeHunterId === "proto" && !consumeManualTurn ? hunterTurnMap(map) : map;
  const nodes = nodeMap(map); const route = artifact || directJump ? [from, node.id] : hunterPath(from, node.id, pursuitMap);
  if (consumeManualTurn && !artifact && nodes.get(from)?.mapLayer !== node.mapLayer) {
    return commandError("主地图与余烬没有道路连接，追猎者需要用合适的移动加工品才能跨越。");
  }
  const ids = route.length > 1 ? route : [from, node.id];
  const enteredDestination = artifact ? null : twistedDestination(ids.at(-1));
  // If the route already ends with the zero-cost endpoint-to-endpoint edge,
  // the requested target is the landing side and must not bounce back. Only
  // append a paired landing when the route physically entered an endpoint.
  if (enteredDestination && !twistedLinkBetween(ids.at(-2), ids.at(-1))) ids.push(enteredDestination);
  let mine;
  const teleports = [];
  for (let index = 1; index < ids.length; index += 1) {
    const isPortal = !artifact && twistedLinkBetween(ids[index - 1], ids[index]);
    if (isPortal) teleports.push(index - 1);
    if (state.hunterPreparation) continue;
    mine = isPortal ? firstMineOnRoute([ids[index]]) : mineOnHunterSegment(ids[index - 1], ids[index], map);
    if (mine) {
      ids.splice(index, ids.length - index, mine.node.id);
      break;
    }
  }
  const destination = ids.at(-1);
  const points = ids.map((id) => nodePoint(nodes.get(id), map)).filter(Boolean);
  const beforeManualMove = consumeManualTurn ? movementSnapshot() : null;
  const stunnedUnits = consumeManualTurn ? stunnedHunterUnits() : null;
  concealCorpseHunters();
  state.hunterMoveMode = false;
  const first = points[0]; const last = points.at(-1);
  if (unitId === "primary") { state.hunterRenderPoint = first; state.hunterFacing = last.x < first.x ? -1 : 1; }
  else { state.hunterUnitRenderPoints[unitId] = first; state.hunterUnitFacings[unitId] = last.x < first.x ? -1 : 1; }
  state.hunterAnimating = true; drawMap();
  if (artifact) applyHunterCommand({ type: "use-item", itemId: artifact.id, bonus: artifact.bonus, automatic: true, consume: false, unitId }, map);
  const movementAnimation = state.activeHunterId === "a1" && unitId === "primary"
    ? createHunter("a1").animationFor("move", { plannedMoveCount: ids.length - 1 - teleports.length }) : "move";
  const onLanding = directJump && state.hunterStarted && !state.hunterPreparation
    ? () => plantCressonFlowerbed(map, destination)
    : null;
  const moveHunter = (clip) => animateHunterTrajectories([{ unitId, points, teleports, onLanding }], clip, () => {
    setUnitPosition(unitId, destination);
    let milletDestination;
    if (!state.hunterPreparation && Object.keys(state.countermeasures.milletFields).length) {
      for (let index = 1; index < ids.length; index += 1) {
        setUnitPosition(unitId, ids[index]);
        milletDestination = resolveMilletField(unitId, { from: teleports.includes(index - 1) ? null : ids[index - 1], map });
        if (milletDestination) break;
      }
    }
    if (consumeManualTurn && state.manualHunterTurn === "hunter" && !stunnedUnits.has(hunterTurnOwner())) state.hunterSteps += 1;
    const hitMine = !milletDestination && detonateCounterMine(mine, unitId);
    const contact = !hitMine && !state.hunterPreparation ? deathWillProtoAttack() : null;
    if (contact) applyHunterCommand(contact, map);
    state.hunterAnimating = false; state.hunterRenderPoint = null; delete state.hunterUnitRenderPoints[unitId];
    if (consumeManualTurn && state.manualHunterTurn === "hunter") {
      state.playerMoved = false;
      state.playerItemUse = null;
      if (state.activeHunterId === "c2") state.hunterMemory.visitedNodes = [...new Set([...(state.hunterMemory.visitedNodes || []), ...ids])];
      if (beforeManualMove) recordUndo(beforeManualMove);
      if (state.activeHunterId === "a2") {
        const pursuitMap = hunterTurnMap();
        const hunter = createHunter("a2", state.hunter);
        const context = buildHunterContext(pursuitMap, hunter, pursuitPlayer(), { moveBudget: 0 });
        context.turn = state.hunterSteps;
        context.stunnedUnits = stunnedUnits;
        advanceA2Hunter({ map: pursuitMap, nodes: nodeMap(pursuitMap), hunter, context, onSettled: () => settleHunterStuns(stunnedUnits) });
        return;
      }
      settleHunterStuns(stunnedUnits);
      if (state.activeHunterId === "b9") state.countermeasures.instinctTarget = null;
      if (state.activeHunterId === "dice") delete state.hunterMemory.diceNextSteps;
      if (state.activeHunterId === "beast") {
        state.hunterMemory.lastRandomArtifact = state.hunterMemory.beastNextArtifact;
        delete state.hunterMemory.beastNextArtifact;
      }
      completeManualHunterTurn();
    }
    if (artifact) {
      if (artifact.id === "m16" && destination === node.id) state.hunterMemory.artifactShopNodeIds = [...new Set([...(state.hunterMemory.artifactShopNodeIds || []), node.id])];
      delete state.hunterMemory.activeArtifactByUnit?.[unitId];
      state.hunterMemory.artifactTurnReady = ""; state.selectedHunterArtifact = ""; state.mimicArtifact = "";
    }
    if (!hitMine && ["a8", "b4", "b5", "b7", "c3", "beast"].includes(state.activeHunterId) && !state.hunterPreparation) {
      const hunter = createHunter(state.activeHunterId, milletDestination || destination);
      hunter.attack(buildHunterContext(map, hunter, pursuitPlayer())).forEach((command) => applyHunterCommand(command, map));
    }
    setHunterAnimation(state.activeHunterId === "b6" && state.hunterMemory.enraged ? "idle_02" : "idle"); addLog(state.activeHunterId === "corpse" && !state.hunterPreparation
      ? "裹骸死士已完成移动，位置隐匿。"
      : `${consumeManualTurn ? "手动移动" : "调试移动"}追猎者 ${unitId}：${from} → ${destination}${hitMine ? "（地雷截停）" : destination !== node.id ? "（通过曲折密道）" : ""}`, "good"); drawMap();
  });
  if (state.activeHunterId === "c7" && unitId === "primary" && consumeManualTurn) {
    const hunter = createHunter("c7", from);
    const visual = hunter.visualStateForTurn({ turn: state.hunterSteps + 1, plannedMoveCount: 1 });
    playHunterSequence(visual.preludeBefore, () => moveHunter(hunter.animationFor("move", visual)));
  } else moveHunter(movementAnimation);
  if (state.activeHunterId === "corpse" && !state.hunterPreparation) return "裹骸死士正在移动，位置隐匿。";
  return `正在移动追猎者 ${unitId}：${from} → ${destination}${mine ? "（地雷截停）" : destination !== node.id ? "（通过曲折密道）" : ""}。`;
}
function closeNodeContextMenu() {
  const menu = $("#nodeContextMenu");
  if (menu) { menu.hidden = true; menu.replaceChildren(); }
}
function contextMenuAnchor(target) {
  const rect = target.getBoundingClientRect();
  return { clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 };
}
function hunterContextTarget(cy) {
  return '<circle class="actor-context-hit hunter-context-hit" data-actor-context="hunter" cy="' + cy + '" r="16" tabindex="0" role="button" aria-label="追猎者操作菜单"/>';
}
function openNodeContextMenu(event, target) {
  event.preventDefault?.();
  const node = mapNodeForTarget(target.dataset); const menu = $("#nodeContextMenu");
  if (!node || !menu) return;
  const heading = document.createElement("div"); heading.className = "node-context-title";
  heading.textContent = `${nodeLabel(node)} · ${node.displayName || typeLabel(node.type)}`;
  menu.classList.remove("actor-context-menu"); menu.replaceChildren(heading);
  const options = document.createElement("div"); options.className = "node-context-grid";
  for (const optionDefinition of NODE_PICKER_OPTIONS) {
    const type = optionDefinition.type;
    const option = document.createElement("button"); option.type = "button"; option.className = "node-context-option";
    const current = (node.semanticType || node.type) === type && (!optionDefinition.assetKey || nodeAssetKey(node) === optionDefinition.assetKey);
    option.setAttribute("role", "menuitemradio");
    option.setAttribute("aria-checked", String(current));
    option.classList.toggle("is-current", current);
    option.classList.toggle("is-boss-option", type === "battle_boss");
    appendNodeTypeChoiceContent(option, optionDefinition);
    option.title = optionDefinition.assetKey
      ? `${optionDefinition.label} · 图标素材 ${optionDefinition.assetKey}`
      : optionDefinition.label;
    option.setAttribute("aria-label", option.title);
    option.addEventListener("click", () => {
      closeNodeContextMenu();
      const currentNode = mapNodeForTarget(target.dataset);
      if (currentNode === node) setNodeType(node, optionDefinition.id);
    });
    options.append(option);
  }
  menu.append(options);
  const pad = 8; const width = Math.min(620, Math.max(300, window.innerWidth - pad * 2));
  menu.style.width = `${width}px`;
  menu.hidden = false;
  const menuHeight = menu.offsetHeight || 360;
  menu.style.left = `${Math.max(pad, Math.min(window.innerWidth - width - pad, event.clientX))}px`;
  menu.style.top = `${Math.max(pad, Math.min(window.innerHeight - menuHeight - pad, event.clientY))}px`;
  menu.querySelector("button")?.focus({ preventScroll: true });
}
function refreshNodePortals(map, previousPair = []) {
  if (map !== currentConstruction()) return;
  const samePair = (link, pair) => link[0] === pair[0] && link[1] === pair[1];
  const pair = nodePortalPair(map);
  state.twistedLinks = state.twistedLinks.filter((link) => !samePair(link, previousPair) || samePair(link, pair)
    || link.every((id) => markerAt(id)?.type === "portal"));
  if (pair.length && !state.twistedLinks.some((link) => link.some((id) => pair.includes(id)))) state.twistedLinks.push(pair);
}
function nodePortalPair(map) {
  const ids = map.nodes.filter((node) => node.id !== map.start && ["door", "portal"].includes(node.type)).map(({ id }) => id);
  return ids.length === 2 ? ids.sort() : [];
}
function writeManualNodeType(node, type, bossOption) {
  applyNodeSemantics(node, { type, displayName: bossOption?.label || typeLabel(type),
    assetKey: bossOption?.assetKey, assetKeySource: "manual-boss-option" });
  delete node.manualMarkerId;
  state.recognition.windowNodeEditRevision += 1;
  node.recognitionConfidence = { level: "confirmed", value: .95, reason: "手动修正" };
  node.recognitionEvidence = null;
  node.semanticRejected = false;
  node.recognitionConflict = null;
  state.hoverPreviewCache = null;
}
function setNodeType(node, requestedType) {
  if (!node || mapActionInProgress()) return commandError("请在行动结算完成后选择地图节点。");
  const requested = String(requestedType || "");
  const bossOption = BOSS_NODE_OPTIONS.find((option) => option.id === requested);
  const type = bossOption?.type || NODE_TYPE_ALIASES[requested] || requested.toLowerCase();
  if (!MAP_NODE_TYPES.includes(type)) return commandError(`未知节点类型：${requestedType}。使用 node types 查看。`);
  const map = currentConstruction();
  const previousPair = nodePortalPair(map);
  const previous = node.type;
  writeManualNodeType(node, type, bossOption);
  if (nodeMap(map).get(node.id) === node) {
    state.markers = state.markers.filter((marker) => marker.constructionId !== map.id || marker.nodeId !== node.id || marker.type === "portal");
  }
  refreshNodePortals(map, previousPair);
  svg.dataset.lcbStaticRenderKey = "";
  drawMap();
  setDebugStatus(`节点 ${node.id} 已替换为${typeLabel(type)}。`);
  addLog(`节点修改：${node.id} · ${typeLabel(previous)} → ${typeLabel(type)}`, "good");
  return `已将 ${node.id} 修改为 ${typeLabel(type)} (${type})。`;
}
function setNodeFlag(node, markerId) {
  const definitions = state.assets?.recognition?.nodeMarkers || {};
  const resolved = Object.keys(definitions).find((id) => id.toLowerCase() === String(markerId).toLowerCase())
    || Object.keys(definitions).find((id) => definitions[id].displayName === markerId);
  if (!resolved) return commandError(`未知节点标识：${markerId}。使用 flag types 查看。`);
  node.markerId = resolved; node.markerStatus = "manual"; node.markerCandidates = [resolved];
  node.nodeMarker = { markerId: resolved, displayName: definitions[resolved].displayName, status: "manual" };
  drawMap(); return `已在 ${node.id} 设置标识 ${definitions[resolved].displayName} (${resolved})。`;
}
function fullyManualControl() {
  return state.hunterControlMode === "full-manual";
}
function setHunterControlMode(mode) {
  const normalized = String(mode || "").toLowerCase();
  const nextMode = Object.hasOwn(HUNTER_CONTROL_LABELS, normalized) ? normalized
    : Object.keys(HUNTER_CONTROL_LABELS).find((id) => HUNTER_CONTROL_LABELS[id] === normalized);
  if (!nextMode) return false;
  if (state.pendingArtifactChoice?.kind === "mimic") {
    setDebugStatus("请先报告玩家刚才使用的加工品。");
    updateTurnIndicator();
    return false;
  }
  if (mapActionInProgress()) {
    setDebugStatus("行动动画结算中，暂时不能切换追猎控制方式。 ");
    updateTurnIndicator();
    return false;
  }
  const wasFullyManual = fullyManualControl();
  const changed = (state.hunterControlMode || "auto") !== nextMode;
  state.hunterControlMode = nextMode;
  if (changed) {
    if (fullyManualControl() || !mimicMovePending()) state.manualHunterTurn = "player";
    state.hunterMoveMode = false;
    state.hunterMoveUnitId = "primary";
    state.hunterMoveReachable = [];
  }
  if (fullyManualControl()) {
    clearHunterPreview();
    stopSPursuitCountdown();
    state.hoverPreviewCache = null;
    if (state.sPursuitFrame !== null) window.cancelAnimationFrame(state.sPursuitFrame);
    state.sPursuitFrame = null;
  }
  if (wasFullyManual && !fullyManualControl() && state.sPursuit) {
    const pursuit = state.sPursuit;
    if (["grabbing", "countdown", "releasing", "angry"].includes(pursuit.status)) pursuit.status = "chasing";
    pursuit.countdownEndsAt = 0;
    pursuit.shownSeconds = 0;
    pursuit.lastFrameAt = 0;
  }
  if (changed) {
    addLog(`追猎控制已切换为${HUNTER_CONTROL_LABELS[nextMode]}`, "good");
    setDebugStatus({
      auto: "追猎者将在玩家行动后自动推进。",
      manual: "轮到追猎者时可点击地图选点，也可按追猎规则行动。",
      "full-manual": "按住角色或追猎者，拖动到地图节点后松开。",
    }[nextMode]);
  }
  drawMap();
  return true;
}
function openActorContextMenu(event, actor, unitId = "primary") {
  event.preventDefault?.(); event.stopPropagation?.();
  const menu = $("#nodeContextMenu"); if (!menu) return;
  menu.replaceChildren();
  const title = document.createElement("div"); title.className = "node-context-title";
  const sideDog = unitId === "ember-dog";
  const hunterId = state.hunterUnits.find((unit) => unit.unitId === unitId)?.hunterId || state.activeHunterId;
  title.textContent = actor === "player" ? `玩家 · ${operatorDefinition()?.displayName || state.operatorId}`
    : sideDog ? "余径猎犬" : `${hunterDisplayName(hunterDefinition(hunterId))} · ${unitId}`;
  menu.append(title);
  const addAction = (text, action, disabled = false) => { const button = document.createElement("button"); button.type = "button"; button.className = "node-context-action"; button.textContent = text; button.disabled = disabled; button.addEventListener("click", () => { closeNodeContextMenu(); action(); }); menu.append(button); };
  if (actor === "player") {
    addAction("切换角色…", openOperatorPicker);
    addAction("将当前角色设为默认", () => {
      if (saveDefaultOperator(state.operatorId)) populateOperatorPicker();
    });
  } else if (sideDog) {
    if (fullyManualControl()) addAction("拖动余径猎犬到余径节点", () => {}, true);
    else addAction("推进余径猎犬一次", advanceSideDog, state.hunterPreparation || mapActionInProgress());
  } else {
    addAction(state.activeHunterId === "corpse" ? "预示位置：死士禁用" : `预示位置：${state.showHoverHunterPath ? "关闭" : "开启"}`, () => executeMapCommand(`view hover-path ${state.showHoverHunterPath ? "off" : "on"}`, { echo: false }), fullyManualControl() || state.activeHunterId === "corpse");
    if (state.hunterControlMode === "manual") addAction(state.manualHunterTurn === "hunter" ? "手动选择该单位的移动目标" : "手动移动（等待追猎者回合）", () => beginManualHunterMoveSelection(unitId));
    if (!fullyManualControl()) addAction("手动推进一次", () => executeMapCommand("hunter advance", { echo: false }));
    addAction("切换追猎者…", openHunterPicker);
  }
  const pad = 8; const width = 300; menu.classList.add("actor-context-menu"); menu.style.width = `${width}px`; menu.hidden = false;
  menu.style.left = `${Math.max(pad, Math.min(window.innerWidth - width - pad, event.clientX))}px`;
  menu.style.top = `${Math.max(pad, Math.min(window.innerHeight - 360, event.clientY))}px`;
  menu.querySelector("button")?.focus({ preventScroll: true });
}
function openMapContextMenu(event) {
  event.preventDefault?.();
  const menu = $("#nodeContextMenu"); if (!menu) return;
  menu.replaceChildren(); menu.classList.remove("actor-context-menu");
  const heading = document.createElement("div"); heading.className = "node-context-title"; heading.textContent = `${state.constructionId} · 地图操作`; menu.append(heading);
  const addAction = (label, action, disabled = false, danger = false) => {
    const button = document.createElement("button"); button.type = "button"; button.className = `node-context-action${danger ? " is-danger" : ""}`; button.textContent = label; button.disabled = disabled;
    button.addEventListener("click", () => { closeNodeContextMenu(); action(); }); menu.append(button);
  };
  const busy = state.moving || state.hunterAnimating || state.pendingHunterAdvances > 0;
  addAction("撤销上一步 (Ctrl+Z)", undoLastMove, busy || !state.undoStack.length);
  addAction("重做下一步 (Ctrl+Shift+Z)", redoLastMove, busy || !state.redoStack.length);
  if (state.gameMode === 1) addAction("清除当前构造的调试修改…", () => executeMapCommand("map restore", { echo: false }), busy, true);
  addAction("重置当前楼层", () => executeMapCommand("reset", { echo: false }), busy, true);
  addAction("重置全部楼层…", () => executeMapCommand("reset all", { echo: false }), busy, true);
  addAction("完整地图视图", () => executeMapCommand("view fit", { echo: false }));
  const pad = 8; const width = 248; menu.style.width = `${width}px`; menu.hidden = false;
  menu.style.left = `${Math.max(pad, Math.min(window.innerWidth - width - pad, event.clientX))}px`;
  menu.style.top = `${Math.max(pad, Math.min(window.innerHeight - 300, event.clientY))}px`;
  menu.querySelector("button:not(:disabled)")?.focus({ preventScroll: true });
}

let shortcutCommand;
const COMMAND_DEFINITIONS = [
  { name: "bind", aliases: ["快捷键"], usage: "bind list | set <操作> <按键> | clear <操作> | reset", summary: "查看、修改或恢复界面快捷键。", run: args => shortcutCommand(args) },
  { name: "freeze", aliases: ["冻结"], usage: "freeze preview | replay", summary: "预览寒灾的黑冰节点动画，或重播当前冻结节点的生成。", run: ([action = "preview"]) => {
    if (action === "preview") {
      setHunterType("c2", { forceAutoSpawn: true });
      const available = currentConstruction().nodes.filter((node) => node.id !== state.player && node.id !== state.hunter);
      const previewNodes = [available[2], available[8], available[13]].filter(Boolean);
      previewNodes.forEach((node, index) => {
        setNodeType(node, ["battle_normal", "shop", "event"][index]);
      });
      state.hunterMemory.visitedNodes = [...new Set([state.hunter, ...previewNodes.map((node) => node.id)].filter(Boolean))];
    } else if (action === "replay") frozenNodePlayer?.reset();
    else return commandUsage("freeze preview | replay");
    drawMap();
    return action === "preview" ? "已载入寒灾冻结节点预览。" : "已重播冻结生成动画。";
  }},
  { name: "help", aliases: ["?", "帮助"], usage: "help [指令]", summary: "列出指令，或解释一个指令。", run: ([name]) => {
    if (name) { const item = mapCommandRegistry.resolve(name); return item ? `${item.usage}\n${item.summary}${item.examples?.length ? `\n示例：${item.examples.join("；")}` : ""}` : commandError(`没有名为 ${name} 的指令。`); }
    return ["可用地图指令：", ...mapCommandRegistry.definitions.map((item) => `${item.usage.padEnd(34)} ${item.summary}`), "", "节点坐标可写 r2c3、r2-c3 或完整节点 id。"].join("\n");
  }},
  { name: "status", aliases: ["状态"], usage: "status", summary: "显示当前构造、玩家、追猎者、行动力和地图对象数量。", run: () => `构造 ${state.constructionId}（第 ${state.floor} 层）\n玩家 ${state.player} · AP ${state.ap}/${state.apMax}\n追猎者 ${state.activeHunterId} · ${state.hunter || "不在场"} · ${HUNTER_CONTROL_LABELS[state.hunterControlMode] || "自动"} · 回合 ${state.hunterSteps}\n节点 ${currentConstruction().nodes.length} · 道路 ${currentConstruction().edges.length} · 调试节点 ${state.markers.filter((item) => item.constructionId === state.constructionId).length}` },
  { name: "map", aliases: ["地图", "construction"], usage: "map list [楼层] | map set <构造> | map restore", summary: "列出、切换或恢复固定地图构型。", examples: ["map set 3j", "map list 5"], run: ([action = "list", value]) => {
    if (action === "list") { const floor = value ? Number(value) : null; const items = state.catalog.constructions.filter((item) => !floor || item.floor === floor); return items.map((item) => `${item.id} (${item.rows}x${item.columns}, ${item.nodes.length} 节点)`).join("\n"); }
    if (action === "restore") { const snapshot = state.commandDefaults?.get(state.constructionId); const map = currentConstruction(); if (!snapshot) return commandError("当前构造没有可恢复的初始快照。"); Object.assign(map, structuredClone(snapshot)); state.markers = state.markers.filter((item) => item.constructionId !== state.constructionId); state.twistedLinks = []; selectConstruction(map.id, false); return `已恢复构造 ${map.id} 的节点、道路和会话状态。`; }
    if (action !== "set" || !value) return commandUsage("map set <构造>");
    const id = value.toLowerCase(); if (!state.catalog.constructions.some((item) => item.id === id)) return commandError(`不存在构造：${value}`);
    if (id === state.constructionId) return `当前构造为 ${id}。`;
    if (mapActionInProgress()) { populateConstructionPicker(); return commandError("当前行动正在结算，请稍后切换构造。"); }
    selectConstruction(id); return `已切换到构造 ${id}。`;
  }},
  { name: "floor", aliases: ["楼层"], usage: "floor <1-6>", summary: "切换楼层并恢复该层进度。", run: ([value]) => { const floor = Number(value); if (!Number.isInteger(floor) || floor < 1 || floor > 6) return commandUsage("floor <1-6>"); return selectFloor(floor) ? `当前为第 ${floor} 层。` : commandError("当前行动正在结算，请稍后切换楼层。"); } },
  {
    name: "player", aliases: ["玩家"], usage: "player move <节点>",
    summary: "按正常规则移动玩家，播放动画、扣行动力并触发追猎者。", examples: ["player move r3c5"],
    run: ([action, target]) => {
      if (action !== "move" || !target) return commandUsage("player move <节点>");
      const node = commandNode(target) || (state.sideVisible && commandNode(target, currentSideConstruction()));
      if (!node) return commandError(`当前构造中不存在节点：${target}`);
      const movement = playerKingdomMovement();
      if (!canWaitAtCurrentNode(node.id) && movement.footOnly && !movement.allowedNodeIds.includes(node.id)) {
        return commandError("光环内请沿道路徒步移动，中途只可经过空地。");
      }
      state.dragType = null; state.twistMode = false; state.areaSelectMode = false;
      if (movePlayer(node.id) === false) return commandError("当前无法完成玩家行动。");
      return `已提交玩家移动指令：${node.id}。`;
    },
  },
  { name: "hunter", aliases: ["怪物", "追猎者"], usage: "hunter list | select <类型> [random] | control auto|manual|full-manual | move <节点> [单位] | advance | spawn | test-firewall [clear] | test-s-pursuit", summary: "选择、调试移动或推进追猎者。完全手动模式下拖动角色和追猎者到指定节点。", examples: ["hunter select c8", "hunter control full-manual", "hunter move r2c4", "hunter test-firewall", "hunter test-s-pursuit"], run: ([action = "list", value, unitId]) => {
    if (state.floor === 1 && !["list", "control"].includes(action)) return commandError("第一层为安全区，没有追猎者。");
    if (action === "test-firewall") {
      if (value === "clear") {
        state.mapEffects = state.mapEffects.filter((effect) => effect.effect !== "flame-mark");
        delete state.hunterMemory.firewallEdges; delete state.hunterMemory.burnedNodes; delete state.hunterMemory.burnedTrail;
        drawMap();
        return "已清除火墙测试场景中的火墙。";
      }
      return setupFirewallTestScenario();
    }
    if (action === "test-s-pursuit") return setupSPursuitTestScenario();
    if (action === "list") return HUNTER_DEFINITIONS.map((item) => `${item.id} · ${hunterDisplayName(item)} · ${hunterDescription(item)}`).join("\n");
    if (action === "select") return value && setHunterType(value, { forceAutoSpawn: unitId === "random" }) ? (state.hunterPlacementMode ? `已选择追猎者 ${value}，请在地图上点击落点。` : `已选择追猎者 ${value}。`) : commandError(`不存在追猎者：${value || "(空)"}`);
    if (action === "control") return setHunterControlMode(value) ? `追猎控制模式：${HUNTER_CONTROL_LABELS[state.hunterControlMode]}。` : commandUsage("hunter control auto|manual|full-manual");
    if (action === "move") return value ? moveHunterDirect(value, unitId || "primary") : commandUsage("hunter move <节点> [单位]");
    if (action === "advance") {
      if (state.moving || state.hunterAnimating) return commandError("行动动画结算中，请稍后再推进追猎者。");
      if (state.hunterControlMode === "manual" && state.manualHunterTurn !== "hunter") return commandError("当前轮到玩家移动，追猎者尚未进入行动回合。");
      recordUndo();
      advanceHunter({ force: true }); return "已提交追猎推进指令。";
    }
    if (action === "spawn") { const spawned = spawnFarthest(); return spawned ? "已将追猎者重新生成到规则指定位置。" : state.hunterPlacementMode ? "已开启手动落点，请在地图上点击生成节点。" : commandError("追猎动画仍在结算，暂时无法重新生成。"); }
    return commandUsage("hunter list | select <类型> [random] | move <节点> [单位] | advance | spawn | test-firewall [clear] | test-s-pursuit");
  }},
  { name: "node", aliases: ["节点"], usage: "node show <节点> | node set <节点> <类型> | node types", summary: "查看或修改固定网格节点语义。", examples: ["node set r2c3 秘境行商"], run: ([action, slot, type]) => {
    if (action === "types") return MAP_NODE_TYPES.map((id) => `${id} · ${typeLabel(id)}`).join("\n");
    const map = state.activeMapLayer === "ember" ? currentSideConstruction()
      : state.activeMapLayer === "treehole" ? currentTreeholeConstruction() : currentConstruction();
    const node = commandNode(slot, map); if (!node) return commandError(`当前构造中不存在节点：${slot || "(空)"}`);
    if (action === "show") return JSON.stringify({ id: node.id, row: node.row, column: node.column, type: node.type, displayName: node.displayName || typeLabel(node.type), markerId: node.markerId || null }, null, 2);
    if (action === "set" && type) return setNodeType(node, type);
    return commandUsage("node show <节点> | node set <节点> <类型> | node types");
  }},
  { name: "marker", aliases: ["标记"], usage: "marker set <节点> <类型> | clear <节点|all> | link <节点1> <节点2> | random | types", summary: "管理调试语义节点和曲折密道。", examples: ["marker set r2c3 shop", "marker link r1c2 r4c5"], run: ([action, slot, value]) => {
    if (action === "types") return Object.keys(MARKER_LABELS).map((id) => `${id} · ${markerLabel(id)}`).join("\n");
    if (action === "random") { randomMarkers(); return "已重新生成随机调试节点。"; }
    if (action === "mode") { toggleTwistMode(); return state.twistMode ? "曲折密道选点模式已开启。" : "曲折密道选点模式已关闭。"; }
    if (action === "endpoint") { const node = commandNode(slot); if (!node) return commandError(`当前构造中不存在节点：${slot || "(空)"}`); addTwistedLink(node.id); return state.twistMode ? `已选择曲折密道端点 ${node.id}。` : `曲折密道端点已确认：${node.id}。`; }
    if (action === "link") { const first = commandNode(slot); const second = commandNode(value); if (!first || !second) return commandError("曲折密道端点不存在。"); if (!createTwistedLink(first.id, second.id)) return commandError("无法建立曲折密道，请检查端点占用。 "); addLog(`曲折密道建立：${nodeLabel(first)} ↔ ${nodeLabel(second)}`, "good"); drawMap(); return `已连接 ${first.id} ↔ ${second.id}。`; }
    if (action === "clear" && slot === "all") { clearMarkers(); return "已清除当前构造的全部调试节点。"; }
    const node = commandNode(slot); if (!node) return commandError(`当前构造中不存在节点：${slot || "(空)"}`);
    if (action === "clear") { removeDebugMarkers((item) => item.nodeId === node.id); state.twistedLinks = state.twistedLinks.filter((link) => !link.includes(node.id)); refreshNodePortals(currentConstruction()); drawMap(); return `已清除 ${node.id} 的调试标记。`; }
    if (action === "set" && value) { const type = DEBUG_MARKER_ALIASES[value] || value; return MARKER_LABELS[type] ? (addMarker(node.id, type) ? `已在 ${node.id} 放置 ${markerLabel(type)}。` : commandError("该节点不能放置调试标记。")) : commandError(`未知调试标记：${value}`); }
    return commandUsage("marker set <节点> <类型> | clear <节点|all> | link <节点1> <节点2> | random | types");
  }},
  { name: "flag", aliases: ["标识"], usage: "flag types | set <节点> <标识> | clear <节点|all>", summary: "管理节点右上角的紫色节点标识。", examples: ["flag set r2c3 rogue_6_bubble_03"], run: ([action, slot, markerId]) => {
    const definitions = state.assets?.recognition?.nodeMarkers || {};
    if (action === "types") return Object.entries(definitions).map(([id, item]) => `${id} · ${item.displayName}`).join("\n");
    if (action === "clear" && slot === "all") { currentConstruction().nodes.forEach((node) => { delete node.nodeMarker; node.markerId = null; node.markerCandidates = []; node.markerStatus = null; }); drawMap(); return "已清除当前构造的全部节点标识。"; }
    const node = commandNode(slot); if (!node) return commandError(`当前构造中不存在节点：${slot || "(空)"}`);
    if (action === "set" && markerId) return setNodeFlag(node, markerId);
    if (action === "clear") { delete node.nodeMarker; node.markerId = null; node.markerCandidates = []; node.markerStatus = null; drawMap(); return `已清除 ${node.id} 的节点标识。`; }
    return commandUsage("flag types | set <节点> <标识> | clear <节点|all>");
  }},
  { name: "edge", aliases: ["道路", "连线"], usage: "edge add <节点1> <节点2> | edge remove <节点1> <节点2>", summary: "添加或删除固定地图道路。", run: ([action, firstValue, secondValue]) => { const first = commandNode(firstValue); const second = commandNode(secondValue); if (!first || !second || first.id === second.id) return commandError("请提供两个不同的有效节点。"); const map = currentConstruction(); const same = ([a, b]) => (a === first.id && b === second.id) || (a === second.id && b === first.id); if (action === "add") { if (!map.edges.some(same)) map.edges.push([first.id, second.id]); } else if (action === "remove") map.edges = map.edges.filter((edge) => !same(edge)); else return commandUsage("edge add <节点1> <节点2> | edge remove <节点1> <节点2>"); state.hoverPreviewCache = null; drawMap(); return `已${action === "add" ? "添加" : "删除"}道路 ${first.id} ↔ ${second.id}。`; } },
  { name: "ap", aliases: ["行动力"], usage: "ap set <数值> | ap add <增量>", summary: "修改当前及最大行动力。", run: ([action, raw]) => { const value = Number(raw); if (!Number.isFinite(value)) return commandUsage("ap set <数值> | ap add <增量>"); if (action === "set") state.ap = Math.max(0, Math.round(value)); else if (action === "add") state.ap = Math.max(0, state.ap + Math.round(value)); else return commandUsage("ap set <数值> | ap add <增量>"); state.apMax = Math.max(state.apMax, state.ap); drawMap(); return `行动力已更新为 ${state.ap}/${state.apMax}。`; } },
  { name: "area", aliases: ["实托邦"], usage: "area set <节点> [难度] | area level <难度> | area select | area clear", summary: "设置实托邦中心、难度或清除范围。", run: ([action, value, level]) => { if (action === "clear") { clearAreaEffect(); return "已清除实托邦范围。"; } if (action === "select") { state.areaSelectMode = !state.areaSelectMode; $("#areaCenterButton")?.classList.toggle("active", state.areaSelectMode); setDebugStatus(state.areaSelectMode ? "请选择地图节点作为实托邦中心。" : "已取消中心选择。"); return state.areaSelectMode ? "实托邦中心选点模式已开启。" : "实托邦中心选点模式已关闭。"; } if (action === "level") { setAreaLevel(value); return `实托邦难度已设为 N${state.areaEffect.level}。`; } if (action === "set") { const node = commandNode(value); if (!node) return commandError(`当前构造中不存在节点：${value || "(空)"}`); if (level !== undefined) setAreaLevel(level); return setAreaCenter(node.id) ? `实托邦中心已设为 ${node.id}，难度 N${state.areaEffect.level}。` : commandError("该节点不能作为实托邦中心。"); } return commandUsage("area set <节点> [难度] | area level <难度> | area select | area clear"); } },
  { name: "operator", aliases: ["干员"], usage: "operator list | set <ID> | interact", summary: "选择干员或播放互动动画。", run: ([action = "list", value]) => { if (action === "list") return Object.entries(state.assets?.operators || {}).map(([id, item]) => `${id} · ${item.displayName || id}`).join("\n"); if (action === "set") return value && setOperatorType(value) ? `已选择干员 ${value}。` : commandError(`不存在干员：${value || "(空)"}`); if (action === "interact") { setOperatorAnimation("interact"); drawMap(); return "已触发干员互动动画。"; } return commandUsage("operator list | set <ID> | interact"); } },
  { name: "item", aliases: ["道具"], usage: "item list | give <ID> | use <ID> | clear", summary: "查看、给予、使用或清除玩家调试道具。", run: ([action = "list", itemId]) => { if (action === "list") return state.playerItems.length ? state.playerItems.join("\n") : "玩家当前没有道具。"; if (action === "clear") { state.playerItems = []; drawMap(); return "已清除玩家道具。"; } if (!itemId) return commandUsage("item list | give <ID> | use <ID> | clear"); if (action === "give") { if (!state.playerItems.includes(itemId)) state.playerItems.push(itemId); drawMap(); return `已给予玩家道具 ${itemId}。`; } if (action === "use") { if (!window.LCBHunter.usePlayerItem(itemId)) return commandError(`无法使用道具 ${itemId}。`); if (resolveMovementArtifact(itemId)) return `已选择加工品 ${itemId}，请点击地图落点。`; advanceHunter(); return `玩家已使用道具 ${itemId}，追猎者开始结算。`; } return commandUsage("item list | give <ID> | use <ID> | clear"); } },
  { name: "view", aliases: ["视图"], usage: "view path <on|off> | hover-path <on|off> | fit", summary: "切换追猎路径、悬停预测或恢复完整视图。", run: ([layer, value]) => {
    if (layer === "fit") { $("#mapStage").animate([{ transform: "scale(.985)" }, { transform: "scale(1)" }], { duration: 220 }); return "地图已恢复完整视图。"; }
    const enabled = ["on", "1", "true", "开"].includes(String(value).toLowerCase());
    if (layer === "path") { state.showHunterPath = enabled; $("#showHunterPath").checked = enabled; }
    else if (layer === "hover-path") {
      if (state.activeHunterId === "corpse") return commandError("裹骸死士的预示位置已禁用。");
      state.showHoverHunterPath = enabled;
      if (!enabled) clearHunterPreview();
    }
    else return commandUsage("view path <on|off> | hover-path <on|off> | fit");
    saveHunterPathVisibility(); updateHunterPathMenuLabels(); drawMap();
    return `已${enabled ? "显示" : "隐藏"}${layer === "path" ? "追猎路径" : "悬停预测路径"}。`;
  } },
  { name: "log", aliases: ["日志"], usage: "log clear", summary: "清空地图事件记录。", run: ([action]) => { if (action !== "clear") return commandUsage("log clear"); state.log = []; $("#eventLog").replaceChildren(); return "地图事件记录已清空。"; } },
  { name: "undo", aliases: ["撤销"], usage: "undo", summary: "撤销上一次玩家移动和对应追猎回合。", run: () => { undoLastMove(); return "已请求撤销。"; } },
  { name: "redo", aliases: ["重做"], usage: "redo", summary: "重做刚刚撤销的玩家移动和对应追猎回合。", run: () => { redoLastMove(); return "已请求重做。"; } },
  { name: "reset", aliases: ["重置"], usage: "reset [all]", summary: "重置当前地图会话，或用 all 重置全部楼层。", run: ([scope]) => { if (scope === "all") return resetAllFloorSessions() ? "全部楼层已重置。" : "已取消全部楼层重置。"; return resetMapSession() ? "当前地图会话已重置。" : commandError("当前动作正在结算。"); } },
  { name: "recognition", aliases: ["识别"], usage: "recognition apply", summary: "将当前识别候选同步到地图。", run: ([action]) => action === "apply" ? (applyRecognitionObservation() ? "已同步当前识别候选。" : commandError("当前识别结果无法同步。")) : commandUsage("recognition apply") },
  { name: "fullscreen", aliases: ["全屏"], usage: "fullscreen", summary: "进入或退出地图全屏。", run: async () => { await toggleMapFullscreen(); return "已切换地图全屏状态。"; } },
  { name: "clear", aliases: ["清屏"], usage: "clear", summary: "清空命令控制台输出。", run: () => ({ ok: true, message: "", clear: true }) }
];

function appendCommandOutput(message, tone = "success") {
  const output = $("#commandConsoleOutput"); if (!output || !message) return;
  const line = document.createElement("div"); line.className = `command-line command-${tone}`;
  const stamp = document.createElement("time"); stamp.textContent = new Date().toLocaleTimeString("zh-CN", { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const text = document.createElement("span"); text.textContent = message; line.append(stamp, text); output.append(line);
  while (output.childElementCount > 300) output.firstElementChild?.remove();
  output.scrollTop = output.scrollHeight;
}
async function executeMapCommand(source, { echo = true } = {}) {
  const command = String(source || "").trim(); if (!command || !mapCommandRegistry) return { ok: false, message: "命令系统尚未就绪。" };
  if ($("#saveMenu").open) return { ok: false, message: "请先选择存档。" };
  if (echo) appendCommandOutput(`› ${command}`, "input");
  if (/^gamemode\b/i.test(command)) {
    const match = /^gamemode\s+([01])$/i.exec(command);
    const result = match
      ? { ok: setGameMode(Number(match[1])), message: `gamemode ${match[1]} 已启用。`, command: "gamemode" }
      : { ok: false, message: "用法：gamemode 0 或 gamemode 1。", command: "gamemode" };
    if (echo) appendCommandOutput(result.message, result.ok ? "success" : "error");
    window.dispatchEvent(new CustomEvent("lcb:command-executed", { detail: { source: command, ...result } }));
    return result;
  }
  const result = await mapCommandRegistry.execute(command, { state });
  if (result.clear) $("#commandConsoleOutput").replaceChildren();
  else if (echo) appendCommandOutput(result.message, result.ok ? (result.command === "help" ? "info" : "success") : "error");
  window.dispatchEvent(new CustomEvent("lcb:command-executed", { detail: { source: command, ...result } }));
  if (result.ok) scheduleSessionSave();
  return result;
}
function openCommandConsole() {
  if ($("#saveMenu").open) return;
  const dialog = $("#commandConsole"); if (!dialog) return;
  if (!dialog.open) dialog.showModal();
  $("#commandConsoleInput")?.focus({ preventScroll: true });
}
function toggleCommandConsole() {
  const dialog = $("#commandConsole"); if (!dialog) return;
  if (dialog.open) dialog.close(); else openCommandConsole();
}
function bindCommandConsole() {
  mapCommandRegistry = createCommandRegistry(COMMAND_DEFINITIONS);
  window.LCBCommand = Object.freeze({ execute: (source) => executeMapCommand(source), help: () => executeMapCommand("help"), commands: () => mapCommandRegistry.definitions.map(({ name, usage, summary }) => ({ name, usage, summary })) });
  $("#closeCommandConsole")?.addEventListener("click", () => $("#commandConsole").close());
  const input = $("#commandConsoleInput");
  $("#commandConsoleForm")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    input.focus({ preventScroll: true });
    const value = input.value.trim();
    if (!value) return;
    if (commandHistory.at(-1) !== value) commandHistory.push(value);
    if (commandHistory.length > 100) commandHistory.shift();
    commandHistoryIndex = commandHistory.length;
    input.value = "";
    await executeMapCommand(value);
  });
  input.addEventListener("keydown", (event) => {
    if (event.isComposing || event.keyCode === 229 || !["ArrowUp", "ArrowDown"].includes(event.key)) return;
    event.preventDefault();
    commandHistoryIndex = Math.max(0, Math.min(commandHistory.length, commandHistoryIndex + (event.key === "ArrowUp" ? -1 : 1)));
    input.value = commandHistory[commandHistoryIndex] || "";
    input.setSelectionRange(input.value.length, input.value.length);
  });
  document.addEventListener("keydown", (event) => {
    if (event.defaultPrevented || event.isComposing || event.keyCode === 229) return;
    if (event.key === "Escape" && document.querySelector("dialog[open]")) return;
    if (event.key === "Escape" && cancelCounterWaterAim({ restoreFocus: true })) {
      event.preventDefault();
      return;
    }
    if (event.key === "Escape" && state.counterPlacement) {
      event.preventDefault(); state.counterPlacement = false; state.counterMessage = ""; updateCounterControls(); return;
    }
    if (event.key === "Escape" && state.pendingArtifactChoice && !$("#artifactChoiceCard")?.hidden) {
      event.preventDefault();
      return;
    }
    if (handleSPursuitSpace(event)) return;
    if (event.key === "Escape" && state.hunterPlacementMode) {
      event.preventDefault(); cancelHunterPlacement(); return;
    }
    if (event.key === "Escape" && state.hunterMoveMode) {
      event.preventDefault(); cancelManualHunterMoveSelection(); return;
    }
    if (event.key === "Escape" && !$("#nodeContextMenu")?.hidden) {
      event.preventDefault(); closeNodeContextMenu(); return;
    }
    if (event.key === "Escape" && document.querySelector(".map-panel.window-fullscreen")) {
      event.preventDefault(); toggleMapFullscreen(); return;
    }
    if (event.code !== "Backquote" || event.repeat || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.target?.getClientRects?.().length
      && (event.target.isContentEditable || event.target.closest?.("input, textarea, select"))) return;
    event.preventDefault(); toggleCommandConsole();
  }, true);
  appendCommandOutput("命令系统已就绪。输入 help 查看地图操作。", "info");
}

function positionOpenAppMenu() {
  const menu = $(".app-menubar > .app-menu[open]");
  if (!menu) return;
  const popover = menu.querySelector(".app-menu-popover");
  const trigger = menu.querySelector("summary").getBoundingClientRect();
  const bar = menu.parentElement.getBoundingClientRect();
  const viewport = document.documentElement;
  if (trigger.bottom <= 0 || trigger.top >= viewport.clientHeight) {
    menu.open = false;
    return;
  }
  const inset = 8;
  const gap = 4;
  const width = popover.offsetWidth;
  const height = popover.scrollHeight + popover.offsetHeight - popover.clientHeight;
  const below = Math.max(0, viewport.clientHeight - inset - bar.bottom - gap);
  const above = Math.max(0, bar.top - gap - inset);
  const opensUpward = height > below && above > below;
  const left = trigger.left + width <= viewport.clientWidth - inset ? trigger.left : trigger.right - width;

  popover.style.left = `${Math.max(inset, Math.min(left, viewport.clientWidth - width - inset))}px`;
  popover.style.top = opensUpward ? "auto" : `${Math.max(inset, bar.bottom + gap)}px`;
  popover.style.bottom = opensUpward ? `${Math.max(inset, viewport.clientHeight - bar.top + gap)}px` : "auto";
  popover.style.maxHeight = `${opensUpward ? above : below}px`;
}

let stopMapSpriteFrames = watchSpriteVideos($("#mapStage"), syncMapSpriteFrame);
let stopStagingSpriteFrames = watchSpriteVideos($("#hunterStagingTray"), syncCressonEyeFrame);

function bindControls() {
  hunterMusic = createHunterMusic({
    panel: $("#hunterMusicControls"),
    title: $("#hunterMusicTitle"),
    filterControl: $("#hunterMusicFilter"),
    cutoffReadout: $("#hunterMusicCutoff"),
    volumeControl: $("#hunterMusicVolume"),
    muteButton: $("#hunterMusicMute"),
    playButton: $("#hunterMusicPlay"),
    progressControl: $("#hunterMusicProgress"),
    timeReadout: $("#hunterMusicTime"),
    status: $("#hunterMusicStatus"),
  });
  const uiStyleSelect = $("#uiStyle");
  uiStyleSelect.addEventListener("change", () => {
    if (VALID_UI_STYLES.includes(uiStyleSelect.value)) uiStylePreference = uiStyleSelect.value;
    try { localStorage.setItem("lcb.ui-style", uiStylePreference); }
    catch { /* The current page still keeps the selected style. */ }
    applyUiStyle();
  });
  const rlThemeModeSwitch = $("#rlThemeModeSwitch");
  if (rlThemeModeSwitch) {
    rlThemeModeSwitch.addEventListener("click", () => {
      if (intrusiveCallRevealed()) return;
      uiStylePreference = uiStylePreference === "rhine-archival" ? "rhine" : "rhine-archival";
      try { localStorage.setItem("lcb.ui-style", uiStylePreference); }
      catch { /* The current page still keeps the selected style. */ }
      applyUiStyle();
    });
  }
  applyUiStyle();
  new ResizeObserver(() => {
    prepareMapViewport();
    syncHunterStagingScale();
    if (state.counterWaterAim) syncCounterMap();
  }).observe(mapViewport);
  const ruleArea = $("#mapHunterRuleArea");
  const ruleText = $("#mapHunterDescription");
  const ruleObserver = new ResizeObserver(() => {
    $("#mapHunterRuleMore").hidden = ruleText.offsetHeight <= ruleArea.clientHeight;
  });
  ruleObserver.observe(ruleArea);
  ruleObserver.observe(ruleText);
  const guideButtons = [...document.querySelectorAll("[data-guide]")];
  guideButtons.forEach(button => button.addEventListener("click", () => {
    for (const item of guideButtons) {
      const selected = item === button;
      item.setAttribute("aria-pressed", String(selected));
      document.getElementById(item.getAttribute("aria-controls")).hidden = !selected;
    }
    document.querySelector("#guideHeading" + button.dataset.guide).focus({ preventScroll: true });
  }));
  document.querySelectorAll(".app-menubar > .app-menu").forEach((menu) => {
    const summary = menu.querySelector("summary");
    menu.addEventListener("toggle", () => {
      if (menu.open) positionOpenAppMenu();
      else menu.querySelector(".app-menu-popover").removeAttribute("style");
    });
    menu.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && menu.open) {
        event.preventDefault();
        summary.focus();
        menu.open = false;
        return;
      }
      const direction = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
      if (!direction) return;
      event.preventDefault();
      menu.open = true;
      positionOpenAppMenu();
      const items = [...menu.querySelectorAll('button[role="menuitem"]:not(:disabled, [hidden])')];
      if (!items.length) return;
      const index = items.indexOf(document.activeElement);
      const nextIndex = index < 0 ? (direction > 0 ? 0 : items.length - 1)
        : (index + direction + items.length) % items.length;
      items[nextIndex].focus();
    });
    menu.addEventListener("focusout", (event) => {
      if (event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open = false;
    });
  });
  window.addEventListener("resize", positionOpenAppMenu);
  window.addEventListener("scroll", positionOpenAppMenu, { passive: true });
  $("#showHunterPath").checked = state.showHunterPath;
  $("#showHoverHunterPath").checked = state.showHoverHunterPath;
  updateHunterPathMenuLabels();
  document.querySelectorAll("[data-open-dialog]").forEach((button) => button.addEventListener("click", () => {
    if (button.hasAttribute("data-gamemode-debug") && state.gameMode !== 1) return;
    const dialog = document.getElementById(button.dataset.openDialog);
    if (dialog?.id === "recognitionDialog" && state.recognition.mode === "manual" && !state.recognition.busy) {
      setRecognitionMode("screenshot");
    }
    if (dialog?.id === "assetToolsDialog") dialog.classList.remove("operator-import-simple");
    if (dialog?.id === "commandConsole") openCommandConsole();
    else if (dialog?.id === "hunterPickerDialog") openHunterPicker();
    else if (dialog?.id === "operatorPickerDialog") openOperatorPicker();
    else if (dialog instanceof HTMLDialogElement && !dialog.open) dialog.showModal();
    document.querySelectorAll(".app-menu[open]").forEach((menu) => { menu.open = false; });
  }));
  document.querySelectorAll('[data-debug-mode="toggle"]').forEach((button) => button.addEventListener("click", () => {
    setNodeDebugMode(!state.debugMode);
    document.querySelectorAll(".app-menu[open]").forEach((menu) => { menu.open = false; });
  }));
  document.querySelectorAll("[data-close-dialog]").forEach((button) => button.addEventListener("click", () => button.closest("dialog")?.close()));
  document.querySelectorAll("[data-command]").forEach((button) => button.addEventListener("click", () => {
    executeMapCommand(button.dataset.command, { echo: false });
    document.querySelectorAll(".app-menu[open]").forEach((menu) => { menu.open = false; });
  }));
  $("#hunterControlMode").addEventListener("change", (event) => setHunterControlMode(event.target.value));
  for (const [id, key] of [["followBounceActors", "actors"], ["followBounceNodes", "nodes"], ["followBounceMapUi", "mapUi"]]) {
    const control = $("#" + id);
    control.checked = followBounce[key];
    control.addEventListener("change", () => {
      followBounce[key] = control.checked;
      try { localStorage.setItem(FOLLOW_BOUNCE_KEY, JSON.stringify(followBounce)); }
      catch { /* Apply the selection for this session if storage is unavailable. */ }
      updateReadout();
    });
  }
  document.addEventListener("pointerdown", (event) => {
    const menu = $("#nodeContextMenu");
    if (menu && !menu.hidden && !menu.contains(event.target)) closeNodeContextMenu();
    if (!event.target.closest?.(".app-menu")) document.querySelectorAll(".app-menu[open]").forEach((item) => { item.open = false; });
  });
  document.addEventListener("click", (event) => {
    if (event.target.closest?.(".app-menu-popover")) document.querySelectorAll(".app-menu[open]").forEach((item) => { item.open = false; });
  });
  const placementToggle = $("#manualHunterPlacement");
  if (placementToggle) placementToggle.checked = state.manualHunterPlacement;
  placementToggle?.addEventListener("change", (event) => setManualHunterPlacement(event.target.checked));
  $("#advanceButton").addEventListener("click", () => executeMapCommand("hunter advance", { echo: false }));
  $("#pursuitAlertDismiss")?.addEventListener("click", dismissPursuitAlertEffects);
  $("#pursuitImpactDismiss")?.addEventListener("click", dismissPursuitAlertEffects);
  $("#autoDistributeHunter")?.addEventListener("click", autoDistributeHunter);
  $("#startHunterSession")?.addEventListener("click", beginHunterSession);
  $("#skipPlayerTurn").addEventListener("click", skipCurrentPlayerTurn);
  $("#skipHunterTurn").addEventListener("click", skipCurrentHunterTurn);
  $("#drawCounterItem").addEventListener("click", drawPlayerCounterItem);
  const counterChoice = $("#counterDrawChoice");
  counterChoice.append(new Option("空气", COUNTER_AIR), ...Object.entries(COUNTER_ITEMS).map(([id, item]) => new Option(item.name, id)));
  counterChoice.addEventListener("change", updateCounterControls);
  try { setCounterDrawAnimation(localStorage.getItem(COUNTER_DRAW_ANIMATION_KEY) !== "off"); }
  catch { setCounterDrawAnimation(true); }
  $("#counterDrawAnimation").addEventListener("click", () => setCounterDrawAnimation(!state.counterDrawAnimation, { save: true }));
  try { setCounterFlashEnabled(localStorage.getItem(COUNTER_FLASH_KEY) !== "off"); }
  catch { setCounterFlashEnabled(true); }
  $("#counterFlashToggle").addEventListener("click", () => setCounterFlashEnabled(!state.counterFlashEnabled, { save: true }));
  $("#summonerMineToggle").addEventListener("click", () => {
    summonerMinesVisible = !summonerMinesVisible;
    drawMap();
  });
  $("#discardCounterItem").addEventListener("click", discardPlayerCounterItem);
  $("#useCounterItem").addEventListener("click", usePlayerCounterItem);
  bindCounterWaterAim();
  bindCounterSlotDrag();
  $("#mimicArtifactManualMove").addEventListener("click", () => state.hunterMoveMode ? cancelManualHunterMoveSelection() : beginManualHunterMoveSelection("primary"));
  $("#mimicArtifactAutoMove").addEventListener("click", automateManualHunterMove);
  $("#manualHunterAutoButton")?.addEventListener("click", automateManualHunterMove);
  $("#beastArtifactManualMove")?.addEventListener("click", beginBeastManualMove);
  $("#beastArtifactAutoMove")?.addEventListener("click", automateBeastManualMove);
  $("#artifactOptionGrid")?.addEventListener("click", (event) => {
    selectArtifactOption(event.target.closest("button[data-artifact-id]")?.dataset.artifactId);
  });
  window.addEventListener("resize", syncHunterStagingScale);
  $("#artifactChoiceCard form")?.addEventListener("submit", (event) => { event.preventDefault(); confirmArtifactChoice(); });
  $("#artifactChoiceConfirmButton")?.addEventListener("click", confirmArtifactChoice);
  $("#artifactChoiceDeclineButton")?.addEventListener("click", declineArtifactChoice);
  $("#sPursuitSlowButton")?.addEventListener("click", toggleSPursuitSlow);
  $("#sPursuitPauseButton")?.addEventListener("click", toggleSPursuitPause);
  bindSPursuitCountdownMusic();
  $("#corpseRevealButton")?.addEventListener("click", revealCorpseHunters);
  $("#zubaCorrectButton")?.addEventListener("click", () => recordZubaAnswer(true));
  $("#zubaIncorrectButton")?.addEventListener("click", () => recordZubaAnswer(false));
  $("#b4ChallengeWonButton")?.addEventListener("click", () => resolveB4Challenge(true));
  $("#b4ChallengeLostButton")?.addEventListener("click", () => resolveB4Challenge(false));
  $("#spawnButton").addEventListener("click", () => executeMapCommand("hunter spawn", { echo: false }));
  $("#undoButton")?.addEventListener("click", () => executeMapCommand("undo", { echo: false }));
  $("#redoButton")?.addEventListener("click", () => executeMapCommand("redo", { echo: false }));
  $("#resetButton").addEventListener("click", () => executeMapCommand("reset", { echo: false }));
  $("#resetAllFloorsButton")?.addEventListener("click", () => executeMapCommand("reset all", { echo: false }));
  $("#clearLogButton")?.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    executeMapCommand("log clear", { echo: false });
  });
  $("#fitButton")?.addEventListener("click", () => executeMapCommand("view fit", { echo: false }));
  $("#constructionSelect").addEventListener("change", (event) => executeMapCommand(`map set ${event.target.value}`, { echo: false }));
  $("#sideConstructionSelect")?.addEventListener("change", (event) => {
    if (mapActionInProgress()) { populateConstructionPicker(); return; }
    selectAuxiliaryConstruction("ember", event.target.value);
    setMapLayer(state.activeMapLayer, { transition: false });
  });
  $("#emberAlignment").addEventListener("click", (event) => {
    const button = event.target.closest("[data-ember-alignment]");
    if (!button || !state.sideVisible || state.activeMapLayer === "treehole" || mapActionInProgress()) return;
    const sideMap = currentSideConstruction();
    if (!sideMap?.nodes.length) return;
    const runtime = sideRuntime(sideMap);
    const offset = emberAlignmentOffset(sideMap, Number(button.dataset.emberAlignment));
    if ((runtime.verticalOffset ?? 0) === offset) return;
    runtime.verticalOffset = offset;
    state.hoverPreviewCache = null;
    clearHunterPreview();
    drawMap();
  });
  $("#mapNodeLegendList").addEventListener("click", (event) => {
    const button = event.target.closest("[data-legend-node]");
    if (!button) return;
    const id = CSS.escape(button.dataset.legendNode);
    svg.querySelector(`[data-node="${id}"], [data-side-node="${id}"], [data-treehole-node="${id}"]`)?.focus();
  });
  $("#sideMapVisible")?.addEventListener("change", (event) => {
    if (mapActionInProgress()) { event.target.checked = state.sideVisible; return; }
    if (!event.target.checked && state.activeMapLayer === "ember") {
      event.target.checked = true;
      setDebugStatus("玩家仍在余烬，请先点击主地图节点返回。");
      return;
    }
    state.sideVisible = event.target.checked;
    state.sideDisplayOverride = event.target.checked;
    populateConstructionPicker();
    drawMap();
  });
  bindAssetTools();
  document.querySelectorAll(".floor-tab").forEach((tab) => tab.addEventListener("click", () => {
    const floor = ROMAN.indexOf(tab.dataset.floor) + 1;
    advanceThreeTwoFiveEasterEgg(floor);
    executeMapCommand(`floor ${floor}`, { echo: false }).then((result) => {
      if (!result.ok && mapActionInProgress()) setDebugStatus("当前追猎动画仍在结算，结算完成后再切换楼层。");
    });
  }));
  $("#randomMarkersButton").addEventListener("click", () => executeMapCommand("marker random", { echo: false }));
  $("#clearMarkersButton").addEventListener("click", () => executeMapCommand("marker clear all", { echo: false }));
  $("#twistModeButton").addEventListener("click", async () => {
    await executeMapCommand("marker mode", { echo: false });
    if (state.twistMode) $("#mapDebugToolsDialog").close();
  });
  $("#placeDebugMarkerButton")?.addEventListener("click", () => {
    state.dragType = $("#debugMarkerType")?.value || "event";
    state.nodeTypeSelection = null; updateNodeDebugPalette();
    $("#mapDebugToolsDialog")?.close();
    setDebugStatus(`已选择${markerLabel(state.dragType)}标记，请点击地图上的空节点放置。`);
  });
  $("#hunterSelect")?.addEventListener("change", (event) => executeMapCommand(`hunter select ${event.target.value}`, { echo: false }));
  $("#hunterRosterSearch").addEventListener("input", renderHunterRoster);
  $("#hunterSelectMenu").addEventListener("click", async (event) => {
    const choice = event.target.closest("[data-hunter-choice]");
    if (choice && (await executeMapCommand(`hunter select ${choice.dataset.hunterChoice}`, { echo: false })).ok) {
      $("#hunterPickerDialog").close();
    }
  });
  $("#hunterHoverPathMenu")?.addEventListener("click", () => {
    executeMapCommand(`view hover-path ${state.showHoverHunterPath ? "off" : "on"}`, { echo: false });
    document.querySelectorAll(".app-menu[open]").forEach((menu) => { menu.open = false; });
  });
  $("#advanceButtonMenu")?.addEventListener("click", () => { executeMapCommand("hunter advance", { echo: false }); document.querySelectorAll(".app-menu[open]").forEach((menu) => { menu.open = false; }); });
  $("#hunterGachaButton")?.addEventListener("click", openHunterGacha);
  $("#preparationHunterDrawButton")?.addEventListener("click", openHunterGacha);
  $("#confirmGameModeHunter")?.addEventListener("click", confirmGameModeHunter);
  $("#hunterGachaDialog")?.addEventListener("close", clearHunterGachaTimers);
  const revealDialog = $("#hunterRevealDialog");
  if (revealDialog) {
    revealDialog.addEventListener("click", (event) => {
      if (event.target !== revealDialog) return;
      const rect = revealDialog.getBoundingClientRect();
      const inside = event.clientX >= rect.left && event.clientX <= rect.right
        && event.clientY >= rect.top && event.clientY <= rect.bottom;
      if (!inside) revealDialog.close();
    });
    $("#hunterRevealClose")?.addEventListener("click", () => revealDialog.close());
    $("#hunterRevealConfirm")?.addEventListener("click", () => revealDialog.close());
  }
  window.addEventListener("resize", centerHunterGachaResult);
  for (const [characterSelector, skinSelector] of [["#operatorCharacterSelect", "#operatorSelect"], ["#operatorCharacterSelectMenu", "#operatorSelectMenu"]]) {
    $(characterSelector)?.addEventListener("change", (event) => {
      const entries = Object.entries(state.assets?.operators || {}).filter(([id, definition]) => operatorIdentity(id, definition).character === event.target.value);
      const skin = $(skinSelector);
      if (skin) { skin.innerHTML = operatorSkinOptionsMarkup(entries); }
      if (skin && entries[0]) skin.value = entries[0][0];
    });
  }
  const confirmOperatorSelection = (skinSelector, closePicker = false) => {
    const id = $(skinSelector)?.value;
    if (!id || id === "__import__" || !state.assets?.operators?.[id]) return;
    executeMapCommand(`operator set ${id}`, { echo: false });
    if (closePicker) $("#operatorPickerDialog")?.close();
  };
  $("#confirmOperatorSelection")?.addEventListener("click", () => confirmOperatorSelection("#operatorSelect"));
  $("#confirmOperatorSelectionMenu")?.addEventListener("click", () => confirmOperatorSelection("#operatorSelectMenu", true));
  $("#operatorRosterSearch")?.addEventListener("input", renderOperatorCharacterGrid);
  $("#operatorCharacterGrid")?.addEventListener("click", (event) => {
    const card = event.target.closest("[data-operator-character]");
    if (!card) return;
    selectedPickerCharacter = card.dataset.operatorCharacter;
    const entries = operatorGroups().get(selectedPickerCharacter) || [];
    selectedPickerOperatorId = entries.find(({ id }) => id === state.operatorId)?.id
      || entries.find(({ id }) => id === state.defaultOperatorId)?.id
      || entries[0]?.id || "";
    for (const item of $("#operatorCharacterGrid").querySelectorAll(".operator-card")) {
      item.setAttribute("aria-selected", String(item === card));
    }
    renderOperatorSkinList();
  });
  $("#operatorCharacterGrid")?.addEventListener("dblclick", (event) => {
    const card = event.target.closest("[data-operator-character]");
    if (!card) return;
    selectedPickerCharacter = card.dataset.operatorCharacter;
    const entries = operatorGroups().get(selectedPickerCharacter) || [];
    selectedPickerOperatorId = entries.find(({ id }) => id === state.operatorId)?.id
      || entries.find(({ id }) => id === state.defaultOperatorId)?.id
      || entries[0]?.id || "";
    renderOperatorSkinList();
    confirmOperatorSelection("#operatorSelectMenu", true);
  });
  $("#operatorSkinList")?.addEventListener("click", (event) => {
    const chip = event.target.closest("[data-skin-id]");
    if (!chip) return;
    selectedPickerOperatorId = chip.dataset.skinId;
    renderOperatorSkinList();
  });
  let operatorContextTarget = null;
  const operatorContextMenu = $("#operatorContextMenu");
  const hideOperatorContextMenu = () => {
    operatorContextTarget = null;
    if (operatorContextMenu) operatorContextMenu.hidden = true;
  };
  const openOperatorContextMenu = (event, character, operatorId) => {
    if (!operatorContextMenu || !operatorId) return;
    event.preventDefault();
    event.stopPropagation();
    const def = state.assets?.operators?.[operatorId];
    if (!def) return;
    operatorContextTarget = { character, id: operatorId };
    const titleEl = $("#operatorContextTitle");
    if (titleEl) {
      const skinText = def.skinName && def.skinName !== "默认" ? ` · ${def.skinName}` : "";
      titleEl.textContent = `${character}${skinText}`;
    }
    const setDefaultBtn = $("#operatorCtxSetDefault");
    if (setDefaultBtn) {
      const alreadyDefault = operatorId === state.defaultOperatorId;
      setDefaultBtn.disabled = alreadyDefault;
      setDefaultBtn.textContent = alreadyDefault ? "当前已是默认角色" : "设为默认角色";
    }
    const deleteBtn = $("#operatorCtxDelete");
    if (deleteBtn) {
      const canDelete = Boolean(window.LCBDesktop?.deleteImportedAsset && def.userImported);
      deleteBtn.disabled = !canDelete;
      if (!window.LCBDesktop?.deleteImportedAsset) deleteBtn.textContent = "删除角色（仅桌面端）";
      else if (def.userImported) deleteBtn.textContent = def.builtIn ? "移除自定义覆盖…" : "删除该角色…";
      else deleteBtn.textContent = "删除角色（内置不可删）";
    }
    operatorContextMenu.hidden = false;
    const rect = operatorContextMenu.getBoundingClientRect();
    const left = Math.min(event.clientX, Math.max(8, window.innerWidth - rect.width - 10));
    const top = Math.min(event.clientY, Math.max(8, window.innerHeight - rect.height - 10));
    operatorContextMenu.style.left = `${left}px`;
    operatorContextMenu.style.top = `${top}px`;
  };
  $("#operatorCharacterGrid")?.addEventListener("contextmenu", (event) => {
    const card = event.target.closest("[data-operator-character]");
    if (!card) return;
    selectedPickerCharacter = card.dataset.operatorCharacter;
    const entries = operatorGroups().get(selectedPickerCharacter) || [];
    selectedPickerOperatorId = entries.find(({ id }) => id === state.operatorId)?.id
      || entries.find(({ id }) => id === state.defaultOperatorId)?.id
      || entries[0]?.id || "";
    for (const item of $("#operatorCharacterGrid").querySelectorAll(".operator-card")) {
      item.setAttribute("aria-selected", String(item === card));
    }
    renderOperatorSkinList();
    openOperatorContextMenu(event, selectedPickerCharacter, selectedPickerOperatorId);
  });
  $("#operatorSkinList")?.addEventListener("contextmenu", (event) => {
    const chip = event.target.closest("[data-skin-id]");
    if (!chip) return;
    selectedPickerOperatorId = chip.dataset.skinId;
    renderOperatorSkinList();
    openOperatorContextMenu(event, selectedPickerCharacter, selectedPickerOperatorId);
  });
  $("#operatorCtxSelect")?.addEventListener("click", () => {
    const target = operatorContextTarget;
    hideOperatorContextMenu();
    if (!target?.id) return;
    setOperatorType(target.id);
    $("#operatorPickerDialog")?.close();
  });
  $("#operatorCtxSetDefault")?.addEventListener("click", () => {
    const target = operatorContextTarget;
    hideOperatorContextMenu();
    if (!target?.id || !saveDefaultOperator(target.id)) return;
    setOperatorType(target.id);
    renderOperatorCharacterGrid();
  });
  $("#operatorCtxDelete")?.addEventListener("click", async () => {
    const target = operatorContextTarget;
    hideOperatorContextMenu();
    if (!target?.id || !window.LCBDesktop?.deleteImportedAsset) return;
    const def = state.assets?.operators?.[target.id];
    const displayLabel = def?.displayName || target.character || target.id;
    const msg = def?.builtIn
      ? `确定移除「${displayLabel}」的自定义导入覆盖并恢复内置版本吗？`
      : `确定永久删除用户导入角色「${displayLabel}」吗？此操作将清理对应的本地导入动画文件。`;
    if (!window.confirm(msg)) return;
    try {
      await window.LCBDesktop.deleteImportedAsset({ collection: "operators", id: target.id });
      const response = await fetch(ASSET_MANIFEST_URL, { cache: "no-store" });
      if (response.ok) {
        state.assets = await response.json();
        window.LCB_ASSET_MANIFEST = state.assets;
      }
      const operators = state.assets?.operators || {};
      const fallbackId = Object.keys(operators)[0] || "";
      if (!operators[state.defaultOperatorId]) {
        const nextDefault = Object.hasOwn(operators, DEFAULT_OPERATOR_ID) ? DEFAULT_OPERATOR_ID : fallbackId;
        state.defaultOperatorId = nextDefault;
        try {
          if (nextDefault) localStorage.setItem(DEFAULT_OPERATOR_STORAGE_KEY, nextDefault);
          else localStorage.removeItem(DEFAULT_OPERATOR_STORAGE_KEY);
        } catch { /* Ignore storage errors. */ }
      }
      if (!operators[state.operatorId]) {
        state.operatorId = Object.hasOwn(operators, state.defaultOperatorId) ? state.defaultOperatorId : fallbackId;
      }
      populateOperatorPicker();
      renderOperatorCharacterGrid();
      setOperatorAnimation("relax");
      drawMap();
      addLog(`已删除角色素材：${displayLabel}`, "good");
    } catch (error) {
      addLog(`删除角色失败：${error.message}`, "danger");
    }
  });
  $("#operatorPickerDialog")?.addEventListener("click", (event) => {
    if (operatorContextMenu && !operatorContextMenu.hidden && !event.target.closest("#operatorContextMenu")) {
      hideOperatorContextMenu();
    }
  });
  $("#operatorCharacterGrid")?.addEventListener("scroll", hideOperatorContextMenu, { passive: true });
  $("#operatorPickerDialog")?.addEventListener("close", hideOperatorContextMenu);
  $("#operatorPickerDialog")?.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && operatorContextMenu && !operatorContextMenu.hidden) {
      event.preventDefault();
      event.stopPropagation();
      hideOperatorContextMenu();
    }
  });
  const openOperatorAssetImport = (characterName = "") => {
    const characterField = $("#assetProcessCharacter");
    if (characterField) characterField.value = characterName;
    $("#assetProcessMode").value = "import";
    $("#assetProcessCollection").value = "operators";
    $("#operatorPickerDialog")?.close();
    document.querySelectorAll(".app-menu[open]").forEach((menu) => { menu.open = false; });
    const dialog = $("#assetToolsDialog");
    dialog?.classList.add("operator-import-simple");
    dialog?.showModal();
  };
  $("#importOperatorAssetsMenu")?.addEventListener("click", () => openOperatorAssetImport());
  for (const [characterSelector, selector] of [["#operatorCharacterSelect", "#operatorSelect"], ["#operatorCharacterSelectMenu", "#operatorSelectMenu"]]) $(selector)?.addEventListener("change", (event) => {
    if (event.target.value !== "__import__") return;
    const characterName = $(characterSelector)?.value || operatorIdentity(state.operatorId, operatorDefinition()).character;
    const availableSkin = [...event.target.options].find((option) => option.value === state.operatorId)
      || [...event.target.options].find((option) => option.value && option.value !== "__import__");
    if (availableSkin) event.target.value = availableSkin.value;
    openOperatorAssetImport(characterName);
  });
  $("#showHunterPath").addEventListener("change", (event) => executeMapCommand(`view path ${event.target.checked ? "on" : "off"}`, { echo: false }));
  $("#showHoverHunterPath").addEventListener("change", (event) => executeMapCommand(`view hover-path ${event.target.checked ? "on" : "off"}`, { echo: false }));
  $("#areaLevel")?.addEventListener("input", (event) => executeMapCommand(`area level ${event.target.value}`, { echo: false }));
  $("#areaCenterButton")?.addEventListener("click", async () => {
    await executeMapCommand("area select", { echo: false });
    if (state.areaSelectMode) $("#mapOptionsDialog").close();
  });
  $("#clearAreaButton")?.addEventListener("click", () => executeMapCommand("area clear", { echo: false }));
  bindPreparationPlayerDrag();
  bindManualActorDrag();
  svg.addEventListener("pointerdown", (event) => {
    const token = event.target.closest?.('[data-hunter-unit][data-prep-hunter="true"]');
    if (!token || event.button !== 0 || state.hunterPreparationDragUnitId || !canStageHunterPieces()) return;
    const unitId = token.dataset.hunterUnit || "primary";
    if (!unitPosition(unitId) && !(unitId === "primary" && state.hunterMemory.sPlacementPoint)) return;
    const pointerPoint = mapPointFromPointer(event);
    const transform = token.transform?.baseVal?.consolidate?.()?.matrix;
    state.hunterPreparationDragOffset = pointerPoint && transform
      ? { x: pointerPoint.x - transform.e, y: pointerPoint.y - transform.f }
      : { x: 0, y: 0 };
    state.hunterPreparationDragUnitId = unitId;
    state.hunterPreparationPointerId = event.pointerId;
    $("#mapStage").classList.add("is-dragging-preparation-piece");
    svg.setPointerCapture?.(event.pointerId);
    event.preventDefault();
    event.stopPropagation();
  });
  svg.addEventListener("pointermove", (event) => {
    const unitId = state.hunterPreparationDragUnitId;
    if (!unitId || event.pointerId !== state.hunterPreparationPointerId || !state.hunterPreparation) return;
    const pointerPoint = mapPointFromPointer(event);
    const offset = state.hunterPreparationDragOffset || { x: 0, y: 0 };
    const point = pointerPoint && { x: pointerPoint.x - offset.x, y: pointerPoint.y - offset.y };
    if (!point) return;
    const token = [...svg.querySelectorAll("[data-hunter-unit]")].find((item) => item.dataset.hunterUnit === unitId);
    token?.setAttribute("transform", `translate(${point.x.toFixed(2)} ${point.y.toFixed(2)})`);
    const rail = $("#mapLeftRail");
    rail.classList.toggle("is-staging-drop-target", pointerInRect(event, rail.getBoundingClientRect()));
    event.preventDefault();
  });
  const finishPreparationDrag = (event) => {
    const unitId = state.hunterPreparationDragUnitId;
    if (!unitId || event.pointerId !== state.hunterPreparationPointerId) return;
    const pointerPoint = mapPointFromPointer(event);
    const offset = state.hunterPreparationDragOffset;
    const finalPoint = pointerPoint && { x: pointerPoint.x - offset.x, y: pointerPoint.y - offset.y };
    clearPreparationDrag();
    event.preventDefault();
    event.stopPropagation();
    if (pointerInRect(event, $("#mapLeftRail").getBoundingClientRect()) && returnHunterToStagingTray(unitId)) return;
    const insideMap = pointerInRect(event, mapViewport.getBoundingClientRect());
    if (insideMap && state.activeHunterId === "s" && placeFreeHunterAtPoint(finalPoint)) return;
    const nodeId = insideMap ? nearestMapNodeAtPoint(finalPoint) : null;
    if (!nodeId || !placeHunterAtNode(nodeId, { keepPreparation: true, unitId })) drawMap();
  };
  svg.addEventListener("pointerup", finishPreparationDrag);
  const cancelPreparationDrag = (event) => {
    if (!state.hunterPreparationDragUnitId || event.pointerId !== state.hunterPreparationPointerId) return;
    clearPreparationDrag();
    drawMap();
  };
  svg.addEventListener("pointercancel", cancelPreparationDrag);
  svg.addEventListener("lostpointercapture", cancelPreparationDrag);
  svg.addEventListener("click", (event) => {
    if (state.counterPlacement) {
      const occupiedNode = counterPlacementActorNode(event.target);
      if (occupiedNode && counterPlacementClick(occupiedNode)) return;
    }
    if (event.target.closest?.("[data-player-skip]")) {
      skipCurrentPlayerTurn();
      return;
    }
    if (event.target.closest?.('[data-actor-context="player"]')) {
      if (canSkipPlayerTurn()) skipCurrentPlayerTurn();
      else executeMapCommand("operator interact", { echo: false });
      return;
    }
    const hunter = event.target.closest?.('[data-actor-context="hunter"]')?.closest("[data-hunter-unit]");
    if (hunter && state.manualHunterTurn === "hunter" && (state.hunterControlMode === "manual" || mimicMovePending())) {
      const unitId = hunter.dataset.hunterUnit;
      const position = unitPosition(unitId);
      if (position) {
        moveHunterDirect(position, unitId, { consumeManualTurn: true });
        return;
      }
    }
    if (state.hunterPreparation && state.activeHunterId === "s" && state.preparationSelectedUnitId) { placeFreeHunterAtPoint(mapPointFromPointer(event)); return; }
    const pawn = event.target.closest?.("[data-a4-pawn-node]");
    if (pawn && svg.contains(pawn)) {
      event.preventDefault();
      if (pawn.dataset.a4PawnLayer === "ember") movePlayer(pawn.dataset.a4PawnNode);
      else dispatchNodeInteraction(pawn.dataset.a4PawnNode);
      return;
    }
    const target = event.target.closest?.("[data-node], [data-side-node], [data-treehole-node]");
    if (!target || !svg.contains(target)) return;
    dispatchMapNodeInteraction(target.dataset);
  });
  svg.addEventListener("keydown", (event) => {
    const actor = event.target.closest?.("[data-actor-context]");
    const contextKey = event.key === "ContextMenu" || (event.shiftKey && event.key === "F10");
    if (actor && state.counterPlacement && ["Enter", " "].includes(event.key)) {
      const occupiedNode = counterPlacementActorNode(actor);
      if (occupiedNode && counterPlacementClick(occupiedNode)) {
        event.preventDefault();
        return;
      }
    }
    if (actor?.dataset.actorContext === "player" && event.key === "Enter" && canSkipPlayerTurn()) {
      event.preventDefault();
      skipCurrentPlayerTurn();
      return;
    }
    if (actor && (contextKey || (!actor.closest("[data-a4-pawn-node]") && ["Enter", " "].includes(event.key)))) {
      event.preventDefault();
      openActorContextMenu(contextMenuAnchor(actor), actor.dataset.actorContext, actor.closest("[data-hunter-unit]")?.dataset.hunterUnit);
      return;
    }
    const pawn = event.target.closest?.("[data-a4-pawn-node]");
    if (pawn && svg.contains(pawn) && ["Enter", " "].includes(event.key)) {
      event.preventDefault();
      if (pawn.dataset.a4PawnLayer === "ember") movePlayer(pawn.dataset.a4PawnNode);
      else dispatchNodeInteraction(pawn.dataset.a4PawnNode);
      return;
    }
    const target = event.target.closest?.("[data-node], [data-side-node], [data-treehole-node]");
    if (!target || !svg.contains(target)) return;
    if (["Enter", " "].includes(event.key)) {
      event.preventDefault();
      dispatchMapNodeInteraction(target.dataset);
    } else if (contextKey) {
      event.preventDefault();
      openNodeContextMenu(contextMenuAnchor(target), target);
    }
  });
  svg.addEventListener("contextmenu", (event) => {
    const actor = event.target.closest?.("[data-actor-context], [data-player-token], [data-side-player], .treehole-player-token, [data-hunter-unit]");
    if (actor) {
      const unitId = actor.closest("[data-hunter-unit]")?.dataset.hunterUnit;
      openActorContextMenu(event, actor.dataset.actorContext || (unitId ? "hunter" : "player"), unitId);
      return;
    }
    const node = event.target.closest?.("[data-node], [data-side-node], [data-treehole-node]");
    if (node) openNodeContextMenu(event, node);
    else openMapContextMenu(event);
  });
  svg.addEventListener("dragover", (event) => {
    if (state.hunterPreparation && event.dataTransfer.types.includes("application/x-lcb-hunter")) {
      event.preventDefault(); event.dataTransfer.dropEffect = "move"; return;
    }
    if (!state.debugMode && !state.dragType) return;
    event.preventDefault(); event.dataTransfer.dropEffect = "copy";
  });
  svg.addEventListener("drop", (event) => {
    const unitId = event.dataTransfer.getData("application/x-lcb-hunter");
    if (state.hunterPreparation && unitId) {
      event.preventDefault();
      if (state.activeHunterId === "s") { placeFreeHunterAtPoint(mapPointFromPointer(event)); return; }
      const target = nearestMapNode(event);
      if (target) placeHunterAtNode(target, { keepPreparation: true, unitId });
      return;
    }
    if (!state.debugMode && !state.dragType) return;
    event.preventDefault();
    let transferredType = "";
    try { transferredType = event.dataTransfer.getData("application/x-lcb-node-type") || event.dataTransfer.getData("text/plain"); } catch { /* browser may suppress drag payloads */ }
    const nodeType = state.nodeTypeDragType || (NODE_PICKER_OPTIONS.some((option) => option.id === transferredType) ? transferredType : "");
    if (state.debugMode && nodeType) {
      const target = event.target.closest?.("[data-node], [data-side-node], [data-treehole-node]");
      const node = target && mapNodeForTarget(target.dataset);
      state.nodeTypeDragType = null; state.nodeTypeSelection = null; updateNodeDebugPalette();
      if (node) setNodeType(node, nodeType);
      else setDebugStatus("请将节点图标拖到地图中的某个节点上。");
      return;
    }
    if (!state.dragType) return;
    const nodeId = nearestEmptyNode(event); const type = state.dragType; state.dragType = null;
    if (nodeId) executeMapCommand(`marker set ${nodeId} ${type}`, { echo: false });
    else setDebugStatus("请将标记放到地图空地。 ");
  });
  $("#recognitionMode").addEventListener("change", (event) => setRecognitionMode(event.target.value));
  const autoSyncScreenshot = $("#autoApplyRecognition");
  try { autoSyncScreenshot.checked = localStorage.getItem(SCREENSHOT_AUTO_SYNC_KEY) !== "off"; }
  catch { /* use the HTML default if preferences are unavailable */ }
  autoSyncScreenshot.addEventListener("change", () => {
    try { localStorage.setItem(SCREENSHOT_AUTO_SYNC_KEY, autoSyncScreenshot.checked ? "on" : "off"); }
    catch { /* the current choice still applies until reload */ }
  });
  const screenshotInput = $("#screenshotInput");
  $("#quickPasteSyncButton")?.addEventListener("click", () => {
    if (state.recognition.quickSyncMode === "window") {
      captureSelectedWindow();
      return;
    }
    recognitionApi().prepareRecognition?.().catch(() => {});
    importRecognitionFromClipboard({ autoSync: true, keepQuietOnSuccess: true });
  });
  $("#topStopLiveCaptureButton")?.addEventListener("click", () => stopMonitoring());
  $("#quickSyncModeSwitch")?.addEventListener("change", (event) => {
    const nextMode = event.target.checked ? "window" : "clipboard";
    state.recognition.quickSyncMode = nextMode;
    try { localStorage.setItem(QUICK_SYNC_MODE_KEY, nextMode); }
    catch { /* Keep current quick sync mode in memory when storage is unavailable. */ }
    updateWindowCaptureControls();
  });
  $("#clipboardScreenshotButton").addEventListener("click", () => {
    recognitionApi().prepareRecognition?.().catch(() => {});
    importRecognitionFromClipboard();
  });
  $("#screenshotPicker").addEventListener("click", () => {
    recognitionApi().prepareRecognition?.().catch(() => {});
    screenshotInput.click();
  });
  screenshotInput.addEventListener("change", () => importRecognitionFile(screenshotInput.files?.[0]));
  const isEditableTarget = (target) => (
    (target instanceof HTMLInputElement && !["button", "checkbox", "radio", "file"].includes(target.type))
    || target instanceof HTMLTextAreaElement
    || Boolean(target?.isContentEditable)
  );
  document.addEventListener("keydown", (event) => {
    if (!$("#recognitionDialog")?.open || isEditableTarget(event.target)) return;
    if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || event.code !== "KeyV") return;
    if (typeof window.LCBDesktop?.readClipboardImage !== "function") return;
    event.preventDefault();
    if (!event.repeat) {
      recognitionApi().prepareRecognition?.().catch(() => {});
      importRecognitionFromClipboard();
    }
  });
  document.addEventListener("paste", (event) => {
    if (!$("#recognitionDialog")?.open || isEditableTarget(event.target)) return;
    if (typeof window.LCBDesktop?.readClipboardImage === "function") return;
    const items = [...(event.clipboardData?.items || [])];
    const imageItem = items.find((item) => item.type?.startsWith("image/"));
    const file = imageItem?.getAsFile?.();
    event.preventDefault();
    recognitionApi().prepareRecognition?.().catch(() => {});
    if (file) importRecognitionFile(file);
    else importRecognitionFromClipboard();
  });
  $("#refreshWindowsButton").addEventListener("click", refreshWindowSources);
  $("#previewMonitorSourceButton").addEventListener("click", previewMonitorSourceForCrop);
  $("#toggleMonitorButton").addEventListener("click", () => toggleMonitoring());
  $("#windowSourceSelect").addEventListener("change", updateWindowCaptureControls);
  $("#recognitionDialog").addEventListener("close", (event) => {
    const recognition = state.recognition;
    if (event.currentTarget.open || (!recognition.monitorCropPreview && !recognition.selectingCrop)) return;
    recognition.monitorCropPreview = false;
    recognition.selectingCrop = false;
    recognition.cropStart = null;
    recognition.cropDraft = null;
    if (recognition.cropMode === "manual" && !recognition.manualCrop) {
      recognition.cropMode = "auto";
      $("#recognitionCropMode").value = "auto";
    }
    updateWindowCaptureControls();
  });
  window.LCBDesktop?.onWindowSyncShortcut?.(() => {
    if (state.recognition.monitoring) captureSelectedWindow();
  });
  document.addEventListener("keydown", (event) => {
    if (!state.recognition.monitoring || state.recognition.monitorGlobalShortcut
      || event.code !== "F8" || !event.ctrlKey || !event.shiftKey || event.altKey || event.metaKey) return;
    event.preventDefault();
    if (!event.repeat) captureSelectedWindow();
  });
  $("#recognitionDebugMode")?.addEventListener("change", () => {
        updateRecognitionDebugUi();
        if (state.recognition.observation) renderRecognitionObservation({ detailed: recognitionDebugEnabled() });
        if (recognitionDebugEnabled()) scheduleRecognitionPreview();
      });
  ["#showRecognitionDiagnostics", "#showRecognitionNodeBoxes", "#showRecognitionTextBoxes", "#showRecognitionPlayer"].forEach((selector) => $(selector)?.addEventListener("change", () => scheduleRecognitionPreview({ renderDetails: false })));
  $("#recognitionNodeFilter")?.addEventListener("change", () => { if (state.recognition.observation) renderRecognitionObservation(); });
  $("#exportRecognitionDiagnosticsButton")?.addEventListener("click", exportRecognitionDiagnostics);
  $("#mapFullscreenButton")?.addEventListener("click", () => executeMapCommand("fullscreen", { echo: false }));
  $("#applyRecognitionButton").addEventListener("click", async () => {
    const result = await executeMapCommand("recognition apply", { echo: false });
    if (result?.ok) {
      const dialog = $("#recognitionDialog");
      if (dialog?.open) dialog.close();
    }
  });
  $("#recognitionCropMode").addEventListener("change", changeCropMode); $("#manualCropButton").addEventListener("click", beginManualCrop); $("#recognitionCanvas").addEventListener("pointerdown", handleCropPointerDown); $("#recognitionCanvas").addEventListener("pointermove", handleCropPointerMove); $("#recognitionCanvas").addEventListener("pointerup", handleCropPointerUp);
}

function bindAssetTools() {
  const mode = $("#assetProcessMode"); const directory = $("#chooseAssetDirectoryButton");
  const filesLabel = $("#assetProcessFiles"); const status = $("#assetProcessStatus");
  const classificationPreview = $("#assetBatchClassification");
  let selectedFiles = [];
  const desktop = window.LCBDesktop;
  const collection = $("#assetProcessCollection");
  const input = document.createElement("input"); input.type = "file"; input.multiple = true; input.accept = ".zip,.webm,.png,.webp,.jpg,.jpeg";
  const renderBatchClassification = async () => {
    if (!classificationPreview) return;
    if (!selectedFiles.length) { classificationPreview.textContent = "等待选择角色素材包（.zip）或动画文件。"; return; }
    if (mode.value !== "import") { classificationPreview.textContent = "将生成描边文件。"; return; }
    let previewItems = selectedFiles;
    const hasZips = selectedFiles.some((file) => String(typeof file === "string" ? file : file.name).toLowerCase().endsWith(".zip"));
    if (hasZips) {
      if (!desktop?.inspectAssetFiles) {
        classificationPreview.textContent = "网页端暂不支持直接解包 .zip，请使用桌面端「角色素材包」导入或选择散装 WebM。";
        return;
      }
      classificationPreview.textContent = "正在解析角色素材包…";
      try {
        const inspected = await desktop.inspectAssetFiles(selectedFiles);
        previewItems = inspected.map((item) => item.name);
      } catch (error) {
        classificationPreview.textContent = `解析失败：${error.message}`;
        return;
      }
    }
    const { planned, rejected } = planAnimationImports(previewItems, name => collection.value === "hunters"
      ? { id: "hunter", ...animationImportName(name) }
      : classifyOperatorAnimation(name, state.assets));
    const lines = planned.map(({ characterName, skinName, key }) => [characterName, skinName, key].filter(Boolean).join(" · "));
    classificationPreview.innerHTML = [...lines, ...rejected].map(label => `<div>${escapeOptionText(label)}</div>`).join("");
  };
  input.addEventListener("change", () => { selectedFiles = [...input.files]; filesLabel.textContent = selectedFiles.length ? `已选择 ${selectedFiles.length} 个文件` : "尚未选择文件"; renderBatchClassification(); });
  $("#importOperatorAssetsButton")?.addEventListener("click", () => {
    $("#operatorPickerDialog")?.close();
    if (mode) mode.value = "import";
    const collection = $("#assetProcessCollection"); if (collection) collection.value = "operators";
    const dialog = $("#assetToolsDialog");
    dialog?.classList.add("operator-import-simple");
    dialog?.showModal();
  });
  const manualIdentity = $("#assetManualIdentityFields");
  const onlineBox = $("#onlineOperatorFetchBox");
  const onlineInput = $("#onlineOperatorInput");
  const onlineForce = $("#onlineOperatorForce");
  const onlineFetchBtn = $("#onlineOperatorFetchButton");
  const onlineStatus = $("#onlineOperatorFetchStatus");
  const updateAssetModeUi = () => {
    if (directory) directory.hidden = mode?.value !== "outline" || !desktop?.chooseAssetDirectory;
    if (manualIdentity) manualIdentity.hidden = collection?.value !== "hunters";
    if (onlineBox) onlineBox.hidden = !desktop?.fetchAndImportOperators || (collection?.value === "hunters");
    renderBatchClassification();
  };
  mode?.addEventListener("change", updateAssetModeUi);
  collection?.addEventListener("change", updateAssetModeUi);
  updateAssetModeUi();
  desktop?.onOperatorFetchProgress?.((payload) => {
    if (onlineStatus && payload?.message) onlineStatus.textContent = payload.message;
  });
  const runOnlineOperatorFetch = async () => {
    if (!desktop?.fetchAndImportOperators) return;
    const query = String(onlineInput?.value || "").trim();
    if (!query) {
      if (onlineStatus) onlineStatus.textContent = "请先输入至少一个干员昵称（例如：艾雅法拉 史尔特尔）。";
      onlineInput?.focus();
      return;
    }
    if (onlineFetchBtn) onlineFetchBtn.disabled = true;
    const processBtn = $("#processAssetButton");
    if (processBtn) processBtn.disabled = true;
    if (onlineStatus) onlineStatus.textContent = `正在连接 PRTS 获取「${query}」…`;
    try {
      const radius = Number($("#assetProcessRadius")?.value) || 10;
      const result = await desktop.fetchAndImportOperators({
        query,
        force: Boolean(onlineForce?.checked),
        radius,
      });
      if (result.manifestUpdated) {
        const response = await fetch(ASSET_MANIFEST_URL, { cache: "no-store" });
        if (response.ok) {
          state.assets = await response.json();
          window.LCB_ASSET_MANIFEST = state.assets;
          populateOperatorPicker();
          if (result.importedIds?.length === 1) setOperatorType(result.importedIds[0]);
          drawMap();
        }
      }
      const okNames = (result.fetchResults || [])
        .filter((r) => r.status === "created" || r.status === "reused")
        .map((r) => (r.skinName && r.skinName !== "默认" ? `${r.characterName}·${r.skinName}` : r.characterName));
      const failText = (result.failed || []).map((f) => `${f.characterName}(${f.error})`).join("；");
      const summaryParts = [];
      if (okNames.length) summaryParts.push(`已导入 ${okNames.join("、")}（新增 ${result.added ?? 0} 段、替换 ${result.replaced ?? 0} 段），素材包已存入「${result.packDir}」`);
      if (failText) summaryParts.push(`失败：${failText}`);
      const finalMsg = summaryParts.join("；") || "未生成可导入素材。";
      if (onlineStatus) onlineStatus.textContent = finalMsg;
      if (okNames.length && !failText && onlineInput) onlineInput.value = "";
      addLog(finalMsg, failText && !okNames.length ? "danger" : "good");
    } catch (error) {
      if (onlineStatus) onlineStatus.textContent = `抓取失败：${error.message}`;
    } finally {
      if (onlineFetchBtn) onlineFetchBtn.disabled = false;
      if (processBtn) processBtn.disabled = false;
    }
  };
  onlineFetchBtn?.addEventListener("click", runOnlineOperatorFetch);
  onlineInput?.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      runOnlineOperatorFetch();
    }
  });
  $("#chooseAssetFilesButton")?.addEventListener("click", async () => {
    try {
      if (desktop?.chooseAssetFiles) selectedFiles = await desktop.chooseAssetFiles();
      else {
        input.value = ""; input.click(); return;
      }
      filesLabel.textContent = selectedFiles.length ? `已选择 ${selectedFiles.length} 个文件` : "尚未选择文件";
      renderBatchClassification();
    } catch (error) { status.textContent = `选择素材失败：${error.message}`; }
  });
  $("#chooseAssetDirectoryButton")?.addEventListener("click", async () => {
    const output = await desktop?.chooseAssetDirectory?.();
    if (output) { directory.dataset.path = output; status.textContent = `输出目录：${output}`; }
  });
  $("#processAssetButton")?.addEventListener("click", async () => {
    if (!selectedFiles.length) { status.textContent = "请先选择至少一个素材文件。"; return; }
    const button = $("#processAssetButton"); button.disabled = true; status.textContent = "正在逐帧处理，请稍候…";
    try {
      if (!desktop?.processAssets) {
        if (mode?.value === "import") {
          if (collection?.value !== "operators") throw new Error("网页端批量动画导入当前只支持角色素材。");
          const { ids: importedIds, count, rejected } = await importBrowserOperatorAnimations(selectedFiles, Number($("#assetProcessRadius")?.value) || 10, status);
          populateOperatorPicker(); if (importedIds.length === 1) setOperatorType(importedIds[0]); drawMap();
          status.textContent = `网页端已保存 ${count} 段动画。${rejected.join("；")}`;
          selectedFiles = []; filesLabel.textContent = "已完成导入"; renderBatchClassification(); return;
        }
        const nonImages = selectedFiles.filter((file) => !String(file.name).match(/\.(png|webp|jpe?g)$/i));
        if (nonImages.length) throw new Error("网页端仅支持透明 WebM 角色动画的持久导入，其他格式请使用桌面版。");
        for (const file of selectedFiles) await outlineRasterFile(file, Number($("#assetProcessRadius")?.value) || 10);
        status.textContent = mode?.value === "import" ? `已下载 ${selectedFiles.length} 个描边图片；网页无法写入项目清单，请桌面端执行导入。` : `已下载 ${selectedFiles.length} 个描边图片。`;
      } else {
        const files = selectedFiles.map((file) => typeof file === "string" ? file : file.path).filter(Boolean);
        if (files.length !== selectedFiles.length) throw new Error("无法读取所选文件的本地路径，请重新通过文件选择器选择素材。");
        const request = { files, mode: mode?.value, collection: $("#assetProcessCollection")?.value, assetId: $("#assetProcessId")?.value, displayName: $("#assetProcessDisplayName")?.value, characterName: $("#assetProcessCharacter")?.value, skinName: $("#assetProcessSkin")?.value, slot: $("#assetProcessSlot")?.value, radius: $("#assetProcessRadius")?.value, outputDirectory: directory?.dataset.path };
        const result = await desktop.processAssets(request);
        if (result.manifestUpdated) {
          const fastNote = result.fastImported ? `（其中 ${result.fastImported} 个预描边动画秒级入库）` : "";
          status.textContent = `批量导入完成：新增 ${result.added ?? result.outputs.length} 个，替换 ${result.replaced ?? 0} 个，归入 ${result.importedIds?.length ?? 1} 个角色皮肤${fastNote}。`;
        } else {
          status.textContent = `已生成 ${result.outputs.length} 个描边文件。`;
        }
        if (result.rejected?.length) status.textContent += result.rejected.join("；");
          if (result.manifestUpdated) {
          const response = await fetch(ASSET_MANIFEST_URL, { cache: "no-store" });
              if (response.ok) {
                state.assets = await response.json(); window.LCB_ASSET_MANIFEST = state.assets; populateOperatorPicker();
                if (request.collection === "operators" && result.importedIds?.length === 1) setOperatorType(result.importedIds[0]);
                drawMap();
              }
        }
      }
    }
    catch (error) { status.textContent = `处理失败：${error.message}`; }
    finally { button.disabled = false; }
  });
}

async function outlineRasterFile(file, radius) {
  const bitmap = await createImageBitmap(file);
  const canvas = typeof OffscreenCanvas === "function" ? new OffscreenCanvas(bitmap.width, bitmap.height) : Object.assign(document.createElement("canvas"), { width: bitmap.width, height: bitmap.height });
  const context = canvas.getContext("2d", { willReadFrequently: true }); context.drawImage(bitmap, 0, 0); bitmap.close?.();
  const frame = context.getImageData(0, 0, canvas.width, canvas.height); const { data, width, height } = frame;
  const opaqueMask = opaqueMaskFromRgba(data, width, height);
  applyWhiteOutline(data, width, height, opaqueMask, { radius });
  context.putImageData(frame, 0, 0);
  const blob = canvas.convertToBlob ? await canvas.convertToBlob({ type: "image/png" }) : await new Promise((resolveBlob) => canvas.toBlob(resolveBlob, "image/png"));
  const url = URL.createObjectURL(blob); const anchor = document.createElement("a"); anchor.href = url; anchor.download = `${file.name.replace(/\.[^.]+$/, "")}_outlined_stable.png`; anchor.click(); window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}
async function importBrowserOperatorAnimations(files, radius, status) {
  const { planned, rejected } = planAnimationImports(files, name => classifyOperatorAnimation(name, state.assets));
  if (!planned.length) throw new Error(rejected.join("；"));
  const records = [];
  for (const [index, { source, id, key, characterName, skinName }] of planned.entries()) {
    const message = `正在处理 ${index + 1}/${planned.length}：${source.name}`;
    status.textContent = message;
    const blob = await encodeOutlinedWebm(source, radius, progress => { status.textContent = `${message} · ${Math.round(progress * 100)}%`; });
    records.push({ key: `${id}:${key}`, operatorId: id, characterName, skinName, animation: key, blob });
  }
  await saveOperatorAnimations(records);
  for (const record of records) registerStoredOperatorAnimation(record);
  return { ids: [...new Set(records.map(record => record.operatorId))], count: records.length, rejected };
}
async function boot() {
  try {
    const [response, assetResponse, specialResponse, gachaResponse, hunterRatesResponse, transitionTipsResponse, sideResponse, hunterCopyResponse] = await Promise.all([fetch(CONFIG_URL, { cache: "no-store" }), fetch(ASSET_MANIFEST_URL, { cache: "no-store" }), fetch(SPECIAL_MAPS_URL, { cache: "no-store" }), fetch("config/gacha.json", { cache: "no-store" }), fetch("config/hunter-rates.json", { cache: "no-store" }).catch(() => null), fetch("config/floor-transition-tips.json", { cache: "no-store" }).catch(() => null), fetch(SIDE_CONSTRUCTIONS_URL, { cache: "no-store" }).catch(() => null), fetch(HUNTER_CONFIG_URL, { cache: "no-store" }).catch(() => null)]);
    if (!response.ok) throw new Error(`配置加载失败 (${response.status})`);
    if (transitionTipsResponse?.ok) {
      try { floorTransitionTips = normalizeFloorTransitionTips(await transitionTipsResponse.json()); }
      catch { floorTransitionTips = FLOOR_TRANSITION_TIPS_FALLBACK; }
    }
    state.catalog = await response.json();
    state.sideCatalog = sideResponse?.ok ? normalizeSideCatalog(await sideResponse.json()) : null;
    state.commandDefaults = new Map(allMapConstructions().map((item) => [item.id, structuredClone(item)]));
    state.specialMaps = specialResponse.ok ? await specialResponse.json() : null; state.assets = assetResponse.ok ? await assetResponse.json() : { basePath: "assets" }; state.gacha.config = gachaResponse.ok ? await gachaResponse.json() : null; state.hunterRates = hunterRatesResponse?.ok ? await hunterRatesResponse.json() : null; state.hunterCopy = hunterCopyResponse?.ok ? await hunterCopyResponse.json() : null; await restoreStoredOperatorAssets(); window.LCB_ASSET_MANIFEST = state.assets;
    loadDefaultOperator();
    if (window.LCBDesktop?.getHunterRates) {
      try {
        const editableRates = await window.LCBDesktop.getHunterRates();
        if (editableRates?.config) state.hunterRates = editableRates.config;
        const dock = $("#hunterInfoDock");
        if (dock && editableRates?.path) dock.title = `楼层概率配置文件：${editableRates.path}`;
        if (editableRates?.warning) console.warn(editableRates.warning);
      } catch (error) { console.warn("读取桌面追猎者概率配置失败，使用内置默认值", error); }
    }
    if (window.LCBDesktop?.getHunterConfig) {
      try {
        const editableCopy = await window.LCBDesktop.getHunterConfig();
        if (editableCopy?.config) state.hunterCopy = editableCopy.config;
        const dock = $("#hunterInfoDock");
        if (dock && editableCopy?.path) dock.title = `追猎者等级、名称与文案配置文件：${editableCopy.path}`;
        if (editableCopy?.warning) console.warn(editableCopy.warning);
      } catch (error) { console.warn("读取桌面追猎者名称文案失败，使用内置默认值", error); }
    }
    configureHunterCatalog(state.hunterCopy, { allowedIds: DEMO_EDITION ? DEMO_HUNTER_IDS : null });
    try { state.recognition.artifactMatcher = await createArtifactMatcher({ basePath: state.assets.basePath || "assets" }); }
    catch (artifactError) { console.warn("加工品模板未加载", artifactError); }
    shortcutCommand = await bindShortcuts();
    bindCommandConsole(); bindControls(); updateMapFullscreenButton(); updateRecognitionDebugUi(); await refreshCvRuntimeStatus(); setRecognitionMode("manual"); renderEventLog();
    showOnFirstVisit = bindOnboarding({
      guide: $("#helpDialog"),
      read: () => ({
        floor: state.floor,
        construction: state.constructionId,
        transition: !$("#mapTransition").hidden,
        main: state.activeMapLayer === "main",
        preparing: state.hunterPreparation,
        revealed: hunterPreparationRevealed(),
        player: state.player,
        moving: mapActionInProgress(),
        pursued: !!state.hunterMemory.pursuitTriggered,
        items: state.countermeasures.slots.join(","),
        selectedItem: state.countermeasures.slots[state.counterSlot],
        placingMine: state.counterPlacement,
        recognitionMode: state.recognition.mode,
        recognitionSnapshot: state.recognitionSnapshot,
        monitoring: state.recognition.monitoring,
        assetStatus: $("#assetProcessStatus").textContent,
      }),
      mapNode(action) {
        const entry = counterMaps().find(({ layer }) => layer === state.activeMapLayer);
        if (!entry) return null;
        const { layer, map } = entry;
        const selector = layer === "main" ? "data-node" : layer === "ember" ? "data-side-node" : "data-treehole-node";
        if (action === "move" && (layer !== "main" || !canTakePlayerAction())) return null;
        const player = pursuitPlayer();
        const occupied = new Set([player, ...counterTargets(entry).map((unit) => unit.position)]);
        if (action === "mine") {
          for (const id of state.countermeasures.mines[entry.key] || []) occupied.add(id);
        }
        const available = map.nodes.filter((node) => !occupied.has(node.id) && !node.disabled && !node.blocked);
        const node = action === "edit"
          ? available.find(({ type }) => type === "empty") || available.find(({ type }) => type !== "shop")
          : action === "mine" ? available[0] : available.find((candidate) => !["treehole", "portal", "door", "final"].includes(candidate.type)
            && playerPath(player, candidate.id, map, true).length === 2
            && !enteredSeal([candidate.id, twistedDestination(candidate.id)], map));
        return node ? svg.querySelector(`[${selector}="${CSS.escape(node.id)}"] .node-hit`) : null;
      },
    });
    $("#saveMenu").addEventListener("cancel", (event) => event.preventDefault());
    $("#returnToSaveMenu").addEventListener("click", returnToSaveMenu);
    $("#brandReturnToSaveMenu")?.addEventListener("click", returnToSaveMenu);
    if (new URLSearchParams(location.search).get("preview") === "freeze") {
      setGameMode(DEFAULT_GAME_MODE);
      selectConstruction(state.constructionId, false);
      await executeMapCommand("freeze preview", { echo: false });
    } else {
      migrateLegacySave();
      renderSaveMenu();
      $("#saveMenu").showModal();
    }
  }
  catch (error) {
    const alert = $("#appLoadError");
    alert.textContent = `地图加载失败：${error.message}`;
    alert.hidden = false;
  }
}
window.addEventListener("pageshow", event => {
  if (!event.persisted) return;
  syncHunterMusic();
  stopMapSpriteFrames = watchSpriteVideos($("#mapStage"), syncMapSpriteFrame);
  stopStagingSpriteFrames = watchSpriteVideos($("#hunterStagingTray"), syncCressonEyeFrame);
});
window.addEventListener("pagehide", () => {
  saveCurrentSession();
  hunterMusic?.stop();
  stopSPursuitCountdown();
  stopMapSpriteFrames();
  stopStagingSpriteFrames();
  for (const url of state.operatorLocalUrls.values()) URL.revokeObjectURL(url);
  state.operatorLocalUrls.clear();
  if (animationRecoveryTimer) window.clearTimeout(animationRecoveryTimer);
  animationRecoveryTimer = null;
  frozenNodePlayer?.dispose();
  if (state.recognition.monitoring || state.recognition.monitorConnecting) stopMonitoring("页面已关闭，窗口来源已断开。");
  else disposeRecognitionResources();
  if (state.sPursuitFrame !== null) window.cancelAnimationFrame(state.sPursuitFrame);
  state.sPursuitFrame = null;
  disposeAnimationResources({ removeVisible: true });
});
document.addEventListener("visibilitychange", resumeVisibleAnimations);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden" && activeSave) saveCurrentSession();
  else resumeVisibleAnimations();
});
window.addEventListener("pageshow", resumeVisibleAnimations);
window.addEventListener("focus", resumeVisibleAnimations);
boot();
