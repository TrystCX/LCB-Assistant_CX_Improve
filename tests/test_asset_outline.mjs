import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PNG } from "pngjs";
import { normalizeAssetId, normalizeAnimationKey, defaultOutlinedPath, estimateFrameRateFromTiming, processAsset } from "../tools/process-asset-outline.mjs";
import { alphaHysteresisMaskFromRgba, applyCentroidScaledOutline, applyInteriorRegionOutline, applyMotionGatedAlphaMedian, applyPureDistanceOutline, applyUniformDistanceOutline, applyWhiteOutline, buildOpacityMotionSupport, clearAlphaAtOrBelow, clearAlphaOutsideBlackContour, clearAlphaOutsideDarkContour, connectedAlphaSupportMaskFromRgba, DEFAULT_ALPHA_HYSTERESIS_HIGH, DEFAULT_ALPHA_HYSTERESIS_LOW, DEFAULT_OUTLINE_FEATHER, DEFAULT_OUTLINE_SCAN_BLEND, DEFAULT_OUTLINE_SCAN_RADIUS, DEFAULT_TEMPORAL_RADIUS, distanceTransformSquared, endpointConsensusMask, endpointConsensusWindowMask, majorityFilterMask3x3, majorityMask, motionGatedMaskMedian, normalizeAlphaBand, opaqueMaskFromRgba, outerContourBoundaryMaskFromRgba, persistentTransparentMaskFromAlpha, removeSmallMaskComponents, resolveOutlineOptions, stabilizeAlphaSeedState, stabilizeSmallHoleComponents, stabilizeSmallMaskComponents, TASK_227_LOCAL_MOTION_GUARD_OPTIONS, temporalMask } from "../tools/outline-distance.mjs";

test("connected alpha support follows 4/8-neighbor connectivity and stays within its distance cap", () => {
  const width = 7; const height = 7;
  const rgba = new Uint8Array(width * height * 4);
  const alphaAt = (x, y, alpha) => { rgba[(y * width + x) * 4 + 3] = alpha; };
  const seed = new Uint8Array(width * height);
  seed[3 * width + 3] = 1;
  alphaAt(3, 3, 255);
  alphaAt(3, 2, 120);
  alphaAt(2, 3, 120);
  alphaAt(2, 2, 120);
  alphaAt(3, 1, 120);
  alphaAt(0, 0, 120);
  const four = connectedAlphaSupportMaskFromRgba(rgba, width, height, {
    seedMask: seed, lowThreshold: 32, maxWeakDistance: 1, connectivity: 4,
  });
  assert.equal(four[2 * width + 3], 1, "vertical neighbors are included in four-connectivity");
  assert.equal(four[3 * width + 2], 1, "horizontal neighbors are included in four-connectivity");
  assert.equal(four[2 * width + 2], 0, "diagonal neighbors are excluded from four-connectivity");
  assert.equal(four[1 * width + 3], 0, "support does not exceed the configured geodesic distance");
  assert.equal(four[0], 0, "detached light/noise pixels are not promoted");
  const eight = connectedAlphaSupportMaskFromRgba(rgba, width, height, {
    seedMask: seed, lowThreshold: 32, maxWeakDistance: 1, connectivity: 8,
  });
  assert.equal(eight[2 * width + 2], 1, "eight-connectivity retains diagonal antialiased edges");
});

test("outlined semitransparent support pixels receive a white underlay without altering the opaque core", () => {
  const width = 20; const height = 20;
  const rgba = new Uint8Array(width * height * 4);
  const seed = new Uint8Array(width * height);
  for (let y = 8; y <= 11; y += 1) for (let x = 8; x <= 11; x += 1) {
    const pixel = y * width + x;
    rgba.set([60, 90, 120, 255], pixel * 4);
    seed[pixel] = 1;
  }
  const weakPixel = (9 * width + 7) * 4;
  rgba.set([180, 205, 235, 128], weakPixel);
  const support = connectedAlphaSupportMaskFromRgba(rgba, width, height, {
    seedMask: seed, lowThreshold: 24, maxWeakDistance: 2, connectivity: 8,
  });
  applyUniformDistanceOutline(rgba, width, height, support, 3, {
    supportBaseMask: seed,
    supportUnderlayAlphaMaximum: 254,
    preserveAlphaAbove: 0,
  });
  assert.equal(rgba[weakPixel + 3], 255, "the connected partial-alpha edge is backed by the outline");
  assert.ok(rgba[weakPixel] > 180, "the underlay blends white behind the original edge color");
  assert.deepEqual([...rgba.slice((9 * width + 8) * 4, (9 * width + 8) * 4 + 4)], [60, 90, 120, 255], "opaque subject pixels remain untouched");
});

test("minimum-area component filter removes detached mask crumbs but preserves the connected subject", () => {
  const mask = new Uint8Array(8 * 8);
  for (let y = 2; y <= 3; y += 1) for (let x = 2; x <= 3; x += 1) mask[y * 8 + x] = 1;
  mask[0] = 1;
  mask[7] = 1;
  removeSmallMaskComponents(mask, 8, 8, 4);
  assert.equal(mask.reduce((sum, value) => sum + value, 0), 4);
  assert.equal(mask[0], 0);
  assert.equal(mask[7], 0);
  assert.equal(mask[2 * 8 + 2], 1);
});

test("uniform distance outline gives consistent 8px coverage and preserves source-colored edge pixels", () => {
  const width = 48; const height = 48;
  const rgba = new Uint8Array(width * height * 4);
  const set = (x, y, color, alpha = 255) => rgba.set([...color, alpha], (y * width + x) * 4);
  for (let y = 16; y <= 31; y += 1) for (let x = 16; x <= 31; x += 1) set(x, y, [70, 110, 150]);
  set(15, 23, [190, 125, 90], 180);
  const sourcePixel = [...rgba.slice((23 * width + 15) * 4, (23 * width + 15) * 4 + 4)];
  const opaque = opaqueMaskFromRgba(rgba, width, height, 225);
  applyUniformDistanceOutline(rgba, width, height, opaque, 8, { preserveAlphaAbove: 0 });
  const pixel = (x, y) => [...rgba.slice((y * width + x) * 4, (y * width + x) * 4 + 4)];
  const cardinalAlpha = [[8, 23], [39, 23], [23, 8], [23, 39]].map(([x, y]) => pixel(x, y)[3]);
  assert.ok(cardinalAlpha.every((alpha) => alpha > 0 && alpha < 255), "the same subpixel antialias coverage appears at all four cardinal sides");
  assert.equal(new Set(cardinalAlpha).size, 1, "the four cardinal edges have identical outline thickness");
  assert.equal(pixel(7, 23)[3], 0, "the rim does not exceed its configured outer distance");
  assert.deepEqual(pixel(15, 23), sourcePixel, "partially transparent source color is never cleared or covered");
  assert.deepEqual(pixel(15, 22), [255, 255, 255, 255], "transparent pixels adjacent to the contour receive the white backing");
});

test("uniform distance outline can cover semi-transparent edge pixels without touching opaque subject pixels", () => {
  const width = 24; const height = 24;
  const rgba = new Uint8Array(width * height * 4);
  for (let y = 8; y <= 15; y += 1) for (let x = 8; x <= 15; x += 1) rgba.set([50, 80, 120, 255], (y * width + x) * 4);
  rgba.set([245, 245, 255, 120], (11 * width + 7) * 4);
  rgba.set([245, 245, 255, 251], (11 * width + 16) * 4);
  const opaque = opaqueMaskFromRgba(rgba, width, height, 250);
  applyUniformDistanceOutline(rgba, width, height, opaque, 8, { partialAlphaOutlineMaximum: 250 });
  const pixel = (x, y) => [...rgba.slice((y * width + x) * 4, (y * width + x) * 4 + 4)];
  assert.deepEqual(pixel(7, 11), [250, 250, 255, 255], "the white rim fills translucent white light while retaining its source color contribution");
  assert.deepEqual(pixel(9, 9), [50, 80, 120, 255], "fully opaque source pixels stay unchanged");
  assert.deepEqual(pixel(16, 11), [245, 245, 255, 251], "high-alpha pixels remain part of the original subject");
});

test("uniform distance outline draws a smooth inner rim around transparent cavities", () => {
  const width = 48; const height = 48;
  const rgba = new Uint8Array(width * height * 4);
  for (let y = 8; y <= 39; y += 1) for (let x = 8; x <= 39; x += 1) {
    if (x < 13 || x > 34 || y < 13 || y > 34) rgba.set([50, 75, 95, 255], (y * width + x) * 4);
  }
  const opaque = opaqueMaskFromRgba(rgba, width, height, 225);
  applyUniformDistanceOutline(rgba, width, height, opaque, 8, { preserveAlphaAbove: 0 });
  const alphaAt = (x, y) => rgba[(y * width + x) * 4 + 3];
  assert.equal(alphaAt(13, 23), 255, "transparent cavity pixels within the target distance receive a solid rim");
  assert.equal(alphaAt(21, 23), 0, "the cavity center remains transparent when it is beyond the rim thickness");
  assert.ok(alphaAt(20, 23) > alphaAt(21, 23), "the one-pixel inner transition is antialiased smoothly");
});

test("uniform-distance ROI optimization is pixel-identical to a full-canvas distance field", () => {
  const width = 112; const height = 80; const size = width * height; const radius = 8;
  const source = new Uint8Array(size * 4);
  for (let pixel = 0; pixel < size; pixel += 1) {
    source.set([(pixel * 17) % 256, (pixel * 31) % 256, (pixel * 47) % 256, pixel % 13 === 0 ? 8 : 0], pixel * 4);
  }
  const mask = new Uint8Array(size);
  for (let y = 17; y <= 55; y += 1) for (let x = 21; x <= 72; x += 1) {
    if (x < 30 || x > 36 || y < 28 || y > 35) mask[y * width + x] = 1;
  }
  for (let y = 4; y <= 9; y += 1) for (let x = 3; x <= 8; x += 1) mask[y * width + x] = 1;
  for (let y = height - 5; y < height; y += 1) for (let x = width - 4; x < width; x += 1) mask[y * width + x] = 1;
  for (let pixel = 0; pixel < size; pixel += 1) if (mask[pixel]) source[pixel * 4 + 3] = 255;
  const options = { preserveAlphaAbove: 0, cleanupDarkFringeAlpha: 24, cleanupDarkFringeLuma: 96, transparentRgbPadding: 4 };
  const expected = source.slice();
  const actual = source.slice();
  const distances = distanceTransformSquared(mask, width, height);
  const thickness = Math.max(1, Math.min(32, Number(radius) || 8));
  const fullThickness = Math.max(0, thickness - 0.75);
  const outerThickness = thickness + 0.75;
  const fullSquared = fullThickness * fullThickness;
  const outerSquared = outerThickness * outerThickness;
  for (let pixel = 0; pixel < size; pixel += 1) {
    if (mask[pixel] || distances[pixel] > outerSquared) continue;
    const offset = pixel * 4;
    const sourceAlpha = expected[offset + 3];
    if (sourceAlpha > options.preserveAlphaAbove) {
      const luma = expected[offset] * 0.2126 + expected[offset + 1] * 0.7152 + expected[offset + 2] * 0.0722;
      if (sourceAlpha > options.cleanupDarkFringeAlpha || luma > options.cleanupDarkFringeLuma) continue;
    }
    let alpha = 255;
    if (distances[pixel] > fullSquared) {
      const distance = Math.sqrt(distances[pixel]);
      const t = Math.max(0, Math.min(1, (outerThickness - distance) / (outerThickness - fullThickness)));
      alpha = Math.round(255 * t * t * (3 - 2 * t));
    }
    expected[offset] = 255; expected[offset + 1] = 255; expected[offset + 2] = 255;
    expected[offset + 3] = Math.max(expected[offset + 3], alpha);
  }
  const paddedSquared = (outerThickness + options.transparentRgbPadding) ** 2;
  for (let pixel = 0; pixel < size; pixel += 1) {
    const offset = pixel * 4;
    if (mask[pixel] || expected[offset + 3] !== 0 || distances[pixel] > paddedSquared) continue;
    expected[offset] = 255; expected[offset + 1] = 255; expected[offset + 2] = 255;
  }
  applyUniformDistanceOutline(actual, width, height, mask, radius, options);
  assert.deepEqual(actual, expected, "cropping must preserve edge, cavity, residue, and hidden-RGB pixels exactly");
});

test("uniform outline whitens hidden transparent RGB near the rim to prevent VP9 black speckles", () => {
  const width = 32; const height = 24;
  const rgba = new Uint8Array(width * height * 4);
  for (let y = 8; y <= 15; y += 1) for (let x = 10; x <= 21; x += 1) {
    rgba.set([80, 100, 120, 255], (y * width + x) * 4);
  }
  const mask = opaqueMaskFromRgba(rgba, width, height, 16);
  applyUniformDistanceOutline(rgba, width, height, mask, 4, { transparentRgbPadding: 4 });
  const paddedOffset = (11 * width + 8) * 4;
  assert.deepEqual([...rgba.slice(paddedOffset, paddedOffset + 4)], [255, 255, 255, 255], "near-rim transparent pixels become solid white coverage");
  const farOffset = (0 * width + 0) * 4;
  assert.deepEqual([...rgba.slice(farOffset, farOffset + 4)], [0, 0, 0, 0], "far transparent pixels are not modified");
});

test("uniform outline clears only near-black low-alpha residue within its rim", () => {
  const width = 32; const height = 24;
  const rgba = new Uint8Array(width * height * 4);
  for (let y = 8; y <= 15; y += 1) for (let x = 10; x <= 21; x += 1) {
    rgba.set([80, 100, 120, 255], (y * width + x) * 4);
  }
  rgba.set([12, 14, 16, 8], (11 * width + 9) * 4);
  rgba.set([160, 100, 80, 8], (12 * width + 9) * 4);
  const mask = opaqueMaskFromRgba(rgba, width, height, 16);
  const coloredOffset = (12 * width + 9) * 4;
  const coloredSource = [...rgba.slice(coloredOffset, coloredOffset + 4)];
  applyUniformDistanceOutline(rgba, width, height, mask, 4, { cleanupDarkFringeAlpha: 24, cleanupDarkFringeLuma: 96 });
  assert.deepEqual([...rgba.slice((11 * width + 9) * 4, (11 * width + 9) * 4 + 4)], [255, 255, 255, 255], "near-black alpha residue is covered by the rim");
  assert.deepEqual([...rgba.slice(coloredOffset, coloredOffset + 4)], coloredSource, "colored source edge pixels remain unchanged");
});

test("centroid-scaled outline expands each opaque component behind its original pixels", () => {
  const width = 32; const height = 24; const rgba = new Uint8Array(width * height * 4);
  const set = (x, y, alpha = 255) => { const offset = (y * width + x) * 4; rgba[offset] = 40; rgba[offset + 1] = 80; rgba[offset + 2] = 120; rgba[offset + 3] = alpha; };
  for (let y = 8; y <= 13; y += 1) for (let x = 8; x <= 13; x += 1) set(x, y);
  for (let y = 4; y <= 6; y += 1) for (let x = 22; x <= 24; x += 1) set(x, y);
  const opaque = opaqueMaskFromRgba(rgba, width, height);
  applyCentroidScaledOutline(rgba, width, height, opaque, 1.5);
  assert.equal(rgba[(10 * width + 8) * 4 + 3], 255, "original component remains opaque");
  assert.deepEqual(Array.from(rgba.slice((7 * width + 7) * 4, (7 * width + 7) * 4 + 4)), [255, 255, 255, 255], "expanded background is white");
  assert.equal(rgba[(1 * width + 1) * 4 + 3], 0, "unrelated transparent pixels remain transparent");
});

test("asset ids are stable and filesystem-safe", () => {
  assert.equal(normalizeAssetId(" 华法琳 · 悠然假日 "), "asset");
  assert.equal(normalizeAssetId("Warfarin Holiday!"), "warfarin_holiday");
  assert.equal(normalizeAssetId("", "default"), "default");
});

test("outlined output keeps source extension and separate name", () => {
  assert.match(defaultOutlinedPath("C:/assets/idle.webm"), /idle_outlined_stable\.webm$/);
  assert.equal(normalizeAnimationKey("角色-Skill_2_Loop-x1.webm"), "skill_2_loop");
});

test("default outline thickness is 10 pixels and shared by the app and processor", () => {
  const processor = readFileSync(new URL("../tools/process-asset-outline.mjs", import.meta.url), "utf8");
  const distance = readFileSync(new URL("../tools/outline-distance.mjs", import.meta.url), "utf8");
  const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.match(distance, /Math\.min\(16, Number\(options\.radius\) \|\| 10\)/);
  assert.ok(app.includes('outlineRasterFile(file, Number($("#assetProcessRadius")?.value) || 10)'));
  assert.match(app, /_outlined_stable\.png/);
  assert.match(html, /id="assetProcessRadius"[^>]*max="16" value="10"/);
  assert.match(processor, /: 20;/);
  assert.match(processor, /options.lossless === true/);
  assert.equal(DEFAULT_OUTLINE_FEATHER, 2.5);
  assert.equal(DEFAULT_OUTLINE_SCAN_RADIUS, 0);
  assert.equal(DEFAULT_OUTLINE_SCAN_BLEND, 0.5);
  assert.equal(DEFAULT_TEMPORAL_RADIUS, 16);
  assert.deepEqual(resolveOutlineOptions({ profile: "task215", radius: 10 }), {
    feather: 1.5, edgeScanRadius: 1, edgeScanBlend: 0.5, temporalRadius: 8, profile: "task215", radius: 10,
  });
  assert.deepEqual(resolveOutlineOptions({ profile: "task216-supersample" }), { supersampleScale: 2, profile: "task216-supersample" });
  assert.deepEqual(resolveOutlineOptions({ profile: "task216-median" }), { maskMedian3x3: true, profile: "task216-median" });
  assert.deepEqual(resolveOutlineOptions({ profile: "task216-combined" }), { supersampleScale: 2, maskMedian3x3: true, profile: "task216-combined" });
  assert.deepEqual(resolveOutlineOptions({ profile: "task227-local-motion-guard" }), { temporalRadius: 3, temporalMode: "local-motion-guard", profile: "task227-local-motion-guard" });
  assert.deepEqual(TASK_227_LOCAL_MOTION_GUARD_OPTIONS, { temporalRadius: 3, temporalMode: "local-motion-guard" });
});

test("active actor outline regeneration composites 12px rims beneath partial-alpha edges", () => {
  const pipeline = readFileSync(new URL("../tools/process-actor-outlines-281.mjs", import.meta.url), "utf8");
  const processor = readFileSync(new URL("../tools/process-asset-outline.mjs", import.meta.url), "utf8");
  const styles = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(pipeline, /uniformDistanceAlphaThreshold: 250/);
  assert.match(pipeline, /uniformDistanceRadius: 12/);
  assert.match(pipeline, /foregroundThreshold: 250/);
  assert.match(pipeline, /crf: 18/);
  assert.match(pipeline, /lossless: false/);
  assert.match(pipeline, /outputWidth: 640/);
  assert.match(pipeline, /partialAlphaOutlineMaximum: 250/);
  assert.match(pipeline, /manifest\.assetRevision = "20261102-281-partial-alpha-underlay-640"/);
  assert.match(pipeline, /_outlined_281\.webm/);
  assert.match(pipeline, /_outlined_282\.webm/);
  assert.match(pipeline, /connectedAlphaSupport: version === "282"/);
  assert.match(pipeline, /20261102-282-connected-alpha-support-underlay-640/);
  assert.match(pipeline, /cropToMaskBounds: true/);
  assert.match(processor, /probeFrameTiming/);
  assert.match(processor, /estimateFrameRateFromTiming/);
  assert.match(styles, /\.hunter-foreign \{[^}]*overflow: visible/);
  assert.match(styles, /\.hunter-foreign-padded > \.hunter-video \{[^}]*width: 160px; height: 160px/);
  assert.match(styles, /\.map-svg \{[^}]*overflow: visible/);
  assert.match(styles, /\.hunter-video-outlined \{[^}]*scale\(var\(--hunter-scale, \.84\)\)/);
  assert.match(styles, /\.hunter-video\.hunter-video-outlined\.hunter-facing-left \{[^}]*scaleX\(-1\) scale\(var\(--hunter-scale, \.84\)\)/);
});

test("frame-rate fallback derives a real playback rate from decoded frame count and duration", () => {
  assert.equal(estimateFrameRateFromTiming(149, 2.621), 56.848531);
  assert.equal(estimateFrameRateFromTiming(149, 0), 60);
  assert.equal(estimateFrameRateFromTiming(1000, 1), 60, "unreasonable timestamp rates must not stretch a sprite animation");
});

test("outline seeds only fully opaque alpha and shares distance-field processing", () => {
  const processor = readFileSync(new URL("../tools/process-asset-outline.mjs", import.meta.url), "utf8");
  const distance = readFileSync(new URL("../tools/outline-distance.mjs", import.meta.url), "utf8");
  const styles = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(processor, /opaqueMaskFromRgba/);
  assert.match(processor, /temporalMask/);
  assert.match(processor, /mode: options.temporalMode/);
  assert.match(distance, /distanceTransformSquared/);
  assert.match(distance, /rgba\[alpha\] > threshold/);
  assert.match(distance, /Math\.sqrt\(squaredDistance\)/);
  assert.match(distance, /t \* t \* \(3 - 2 \* t\)/);
  assert.match(processor, /temporalMask/);
  assert.match(styles, /\.operator-video \{[^}]*mix-blend-mode: normal/);
  assert.match(styles, /\.hunter-video \{[^}]*mix-blend-mode: normal/);
  assert.doesNotMatch(styles, /operator-video[^\n]*actor-white-rim/);
  assert.doesNotMatch(styles, /hunter-video[^\n]*actor-white-rim/);
  assert.match(processor, /-framerate", String\(outputFps\)/);
  assert.match(processor, /Number\(options\.outputFps\)/);
  assert.match(processor, /-frames:v", "1"/);
});

test("alpha hysteresis keeps connected near-threshold edges and rejects detached alpha noise", () => {
  const width = 12; const height = 5;
  const frames = [249, 251, 247].map((edgeAlpha) => {
    const rgba = new Uint8Array(width * height * 4);
    const setAlpha = (x, value) => { rgba[(2 * width + x) * 4 + 3] = value; };
    setAlpha(7, 255);
    setAlpha(6, edgeAlpha);
    setAlpha(5, 236);
    setAlpha(1, 248);
    return rgba;
  });
  const hardMasks = frames.map((frame) => opaqueMaskFromRgba(frame, width, height));
  const stableMasks = frames.map((frame) => alphaHysteresisMaskFromRgba(frame, width, height));
  assert.deepEqual(stableMasks.map((mask) => mask[2 * width + 6]), [1, 1, 1], "a connected edge remains present as alpha crosses 250");
  assert.deepEqual(stableMasks.map((mask) => mask[2 * width + 5]), [1, 1, 1], "the attached weak-alpha fringe is retained");
  assert.deepEqual(stableMasks.map((mask) => mask[2 * width + 1]), [0, 0, 0], "a detached weak-alpha speck is not promoted to a contour");
  assert.deepEqual(stableMasks[0], stableMasks[1]);
  assert.deepEqual(stableMasks[1], stableMasks[2]);
  assert.equal(hardMasks[0][2 * width + 6], 0);
  assert.equal(hardMasks[1][2 * width + 6], 1);
  assert.equal(DEFAULT_ALPHA_HYSTERESIS_LOW, 225);
  assert.equal(DEFAULT_ALPHA_HYSTERESIS_HIGH, 250);
});

test("alpha hysteresis can grow through dark contour pixels without admitting bright fringe noise", () => {
  const width = 6; const height = 1;
  const rgba = new Uint8Array(width * height * 4);
  const set = (x, color, alpha) => rgba.set([...color, alpha], x * 4);
  set(3, [70, 70, 70], 255);
  set(2, [30, 30, 30], 240);
  set(1, [225, 225, 225], 240);
  set(5, [220, 220, 220], 240);
  const mask = alphaHysteresisMaskFromRgba(rgba, width, height, { lowThreshold: 225, highThreshold: 250, weakLumaMax: 92 });
  assert.equal(mask[3], 1, "strong contour seed is retained");
  assert.equal(mask[2], 1, "a connected dark weak-alpha contour pixel is joined");
  assert.equal(mask[1], 0, "bright fringe pixels do not extend the contour");
  assert.equal(mask[5], 0, "detached bright fringe noise is rejected");
});

test("alpha hysteresis follows a moving silhouette instead of carrying its old position", () => {
  const width = 16; const height = 8;
  const makeFrame = (x0) => {
    const rgba = new Uint8Array(width * height * 4);
    for (let y = 2; y <= 4; y += 1) for (let x = x0; x < x0 + 4; x += 1) {
      rgba[(y * width + x) * 4 + 3] = 255;
    }
    rgba[(3 * width + x0 - 1) * 4 + 3] = 238;
    return alphaHysteresisMaskFromRgba(rgba, width, height);
  };
  const previous = makeFrame(2);
  const current = makeFrame(5);
  const next = makeFrame(8);
  const stable = temporalMask(previous, current, next, width, height, { mode: "endpoint-consensus" });
  assert.equal(stable[3 * width + 5], 1, "the current moving silhouette remains in the mask");
  assert.equal(stable[3 * width + 2], 0, "the prior position is not retained as a trail");
  assert.equal(stable[3 * width + 11], 0, "the future position is not pulled backward into the current frame");
});

test("alpha cutoff clears RGB and alpha through the inclusive threshold only", () => {
  const pixels = Uint8Array.of(
    12, 34, 56, 0,
    78, 90, 123, 225,
    145, 167, 189, 226,
    210, 220, 230, 255,
  );
  assert.equal(clearAlphaAtOrBelow(pixels, 225), 2);
  assert.deepEqual([...pixels.slice(0, 8)], [0, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual([...pixels.slice(8, 12)], [145, 167, 189, 226]);
  assert.deepEqual([...pixels.slice(12, 16)], [210, 220, 230, 255]);
  assert.throws(() => clearAlphaAtOrBelow(pixels, 225.5), /整数/);
});

test("dark outer contour preserves enclosed semi-transparent pixels while clearing exterior leakage", () => {
  const width = 11; const height = 11;
  const rgba = new Uint8Array(width * height * 4);
  const set = (x, y, color) => rgba.set(color, (y * width + x) * 4);
  for (let y = 2; y <= 8; y += 1) for (let x = 2; x <= 8; x += 1) set(x, y, [80, 120, 150, 255]);
  for (let x = 2; x <= 8; x += 1) { set(x, 2, [15, 15, 15, 255]); set(x, 8, [15, 15, 15, 255]); }
  for (let y = 2; y <= 8; y += 1) { set(2, y, [15, 15, 15, 255]); set(8, y, [15, 15, 15, 255]); }
  set(5, 5, [80, 120, 150, 180]);
  set(9, 5, [120, 150, 180, 90]);
  const result = clearAlphaOutsideDarkContour(rgba, width, height, 225, { darkAlpha: 160, darkLuma: 84 });
  const pixel = (x, y) => [...rgba.slice((y * width + x) * 4, (y * width + x) * 4 + 4)];
  assert.deepEqual(pixel(5, 5), [80, 120, 150, 180], "enclosed cuff/source pixels retain all original channels");
  assert.deepEqual(pixel(9, 5), [0, 0, 0, 0], "low-alpha leakage connected to the exterior is removed");
  assert.deepEqual(pixel(2, 5), [15, 15, 15, 255], "dark contour pixels are retained as a barrier");
  assert.equal(result.cleared, 1);
});

test("black contour cleanup removes strong exterior specks but preserves enclosed pixels", () => {
  const width = 13; const height = 13;
  const rgba = new Uint8Array(width * height * 4);
  const set = (x, y, color) => rgba.set(color, (y * width + x) * 4);
  for (let y = 3; y <= 9; y += 1) for (let x = 3; x <= 9; x += 1) set(x, y, [80, 120, 150, 255]);
  for (let x = 3; x <= 9; x += 1) { set(x, 3, [12, 12, 12, 255]); set(x, 9, [12, 12, 12, 255]); }
  for (let y = 3; y <= 9; y += 1) { set(3, y, [12, 12, 12, 255]); set(9, y, [12, 12, 12, 255]); }
  set(6, 6, [80, 120, 150, 180]);
  set(1, 1, [220, 180, 120, 255]);
  const result = clearAlphaOutsideBlackContour(rgba, width, height, 225, { darkAlpha: 128, darkLuma: 92 });
  const pixel = (x, y) => [...rgba.slice((y * width + x) * 4, (y * width + x) * 4 + 4)];
  assert.equal(result.method, "black-contour");
  assert.deepEqual(pixel(1, 1), [0, 0, 0, 0], "closed outer black contour lets cleanup remove even opaque exterior noise");
  assert.deepEqual(pixel(6, 6), [80, 120, 150, 180], "enclosed translucent source pixels remain unchanged");
  assert.deepEqual(pixel(3, 6), [12, 12, 12, 255], "the black contour itself remains intact");
});

test("black contour cleanup falls back safely when the exterior flood leaks into the subject", () => {
  const width = 15; const height = 13;
  const rgba = new Uint8Array(width * height * 4);
  const set = (x, y, color) => rgba.set(color, (y * width + x) * 4);
  for (let y = 3; y <= 9; y += 1) for (let x = 3; x <= 10; x += 1) set(x, y, [80, 120, 150, 255]);
  for (let x = 3; x <= 10; x += 1) { set(x, 3, [12, 12, 12, 255]); set(x, 9, [12, 12, 12, 255]); }
  for (let y = 3; y <= 9; y += 1) { set(3, y, [12, 12, 12, 255]); set(10, y, [12, 12, 12, 255]); }
  for (let x = 5; x <= 7; x += 1) set(x, 3, [0, 0, 0, 0]);
  set(1, 1, [220, 180, 120, 180]);
  const result = clearAlphaOutsideBlackContour(rgba, width, height, 225, { darkAlpha: 128, darkLuma: 92 });
  const pixel = (x, y) => [...rgba.slice((y * width + x) * 4, (y * width + x) * 4 + 4)];
  assert.equal(result.method, "fallback-alpha-barrier", "a broken contour must not be trusted to clear the full exterior");
  assert.equal(pixel(6, 6)[3], 255, "interior foreground remains protected by the fallback barrier");
  assert.equal(pixel(1, 1)[3], 0, "the conservative fallback still clears weak exterior leakage");
});

test("Euclidean distance keeps diagonal corners round instead of square", () => {
  const width = 32; const height = 32; const seeds = new Uint8Array(width * height);
  seeds[16 * width + 16] = 1;
  const distances = distanceTransformSquared(seeds, width, height);
  assert.equal(distances[16 * width + 21], 25);
  assert.equal(distances[21 * width + 21], 50);
  assert.equal(distances[23 * width + 23], 98);
});

test("pure distance outline fills the whole Euclidean band, including low-alpha leakage", () => {
  const width = 25; const height = 25;
  const rgba = new Uint8Array(width * height * 4);
  const mask = new Uint8Array(width * height);
  const seed = 12 * width + 12;
  mask[seed] = 1;
  rgba.set([40, 90, 140, 255], seed * 4);
  // Lossy WebM alpha commonly leaves nonzero values in transparent pixels.
  rgba.set([100, 110, 120, 100], (12 * width + 10) * 4);
  rgba.set([100, 110, 120, 100], (12 * width + 6) * 4);
  applyPureDistanceOutline(rgba, width, height, mask, 3);
  const pixel = (x, y) => [...rgba.slice((y * width + x) * 4, (y * width + x) * 4 + 4)];
  assert.deepEqual(pixel(12, 12), [40, 90, 140, 255], "opaque seed pixels remain untouched");
  assert.deepEqual(pixel(9, 12), [255, 255, 255, 255], "transparent pixels exactly at radius become hard white");
  assert.deepEqual(pixel(9, 9), [0, 0, 0, 0], "diagonal Euclidean distance above radius stays transparent");
  assert.deepEqual(pixel(10, 12), [255, 255, 255, 255], "nonopaque alpha leakage inside the outline band becomes solid white");
  assert.deepEqual(pixel(8, 12), [0, 0, 0, 0], "pixels outside radius stay transparent");
  assert.deepEqual(pixel(6, 12), [100, 110, 120, 100], "partial alpha outside the distance band stays untouched");
});

test("219 expands from the outer boundary rather than treating interior seeds as contour", () => {
  const width = 31; const height = 31;
  const rgba = new Uint8Array(width * height * 4);
  const mask = new Uint8Array(width * height);
  for (let y = 8; y <= 22; y += 1) for (let x = 8; x <= 22; x += 1) {
    if (x >= 14 && x <= 16 && y >= 14 && y <= 16) continue;
    mask[y * width + x] = 1;
    rgba[(y * width + x) * 4 + 3] = 255;
  }
  applyPureDistanceOutline(rgba, width, height, mask, 2);
  const pixel = (x, y) => [...rgba.slice((y * width + x) * 4, (y * width + x) * 4 + 4)];
  assert.equal(pixel(14, 14)[3], 255, "a transparent hole within two pixels of its contour is filled");
  assert.equal(pixel(4, 15)[3], 0, "a distant transparent pixel remains untouched");
});

test("three-frame majority keeps stationary outline seeds stable", () => {
  const stable = majorityMask(Uint8Array.of(1, 1, 0, 1), Uint8Array.of(1, 0, 0, 1), Uint8Array.of(0, 1, 0, 0));
  assert.deepEqual([...stable], [1, 1, 0, 1]);
});

test("endpoint consensus stabilizes a static pixel without a large moving neighborhood veto", () => {
  const previous = new Uint8Array(48 * 24);
  const current = new Uint8Array(48 * 24);
  const next = new Uint8Array(48 * 24);
  const staticPixel = 10 * 48 + 8;
  previous[staticPixel] = 1;
  next[staticPixel] = 1;
  current[staticPixel] = 0;
  for (let x = 28; x <= 29; x += 1) {
    previous[10 * 48 + x] = 1;
    current[10 * 48 + x + 4] = 1;
    next[10 * 48 + x + 8] = 1;
  }
  const stable = endpointConsensusMask(previous, current, next);
  assert.equal(stable[staticPixel], 1, "a distant moving component must not disable temporal filtering on a static contour pixel");
  assert.equal(stable[10 * 48 + 28], 0, "the trailing silhouette is not retained");
  assert.deepEqual([...temporalMask(previous, current, next, 48, 24, { mode: "endpoint-consensus" })], [...stable]);
});

test("local motion guard uses sparse mask disagreement instead of foreground IoU", () => {
  const width = 48; const height = 24;
  const previous = new Uint8Array(width * height); const current = new Uint8Array(width * height); const next = new Uint8Array(width * height);
  const staticPixel = 10 * width + 8;
  previous[staticPixel] = 1; next[staticPixel] = 1;
  current[staticPixel] = 0;
  for (let x = 14; x <= 17; x += 1) {
    previous[10 * width + x] = 1;
    current[10 * width + x + 1] = 1;
    next[10 * width + x + 2] = 1;
  }
  const result = temporalMask(previous, current, next, width, height, { mode: "local-motion-guard", radius: 3 });
  assert.equal(result[staticPixel], 1, "one isolated seed flicker on a sparse edge is stabilized");
  assert.equal(result[10 * width + 15], 1, "a moving contour retains its current-frame pixels");
  assert.equal(result[10 * width + 14], 0, "the moving contour does not leave a previous-frame trail");
});

test("3x3 silhouette majority removes isolated teeth without mutating its source", () => {
  const width = 7; const height = 7; const mask = new Uint8Array(width * height);
  for (let y = 2; y <= 4; y += 1) for (let x = 2; x <= 4; x += 1) mask[y * width + x] = 1;
  mask[1 * width + 1] = 1;
  const filtered = majorityFilterMask3x3(mask, width, height);
  assert.equal(filtered[1 * width + 1], 0, "an isolated contour tooth should be removed");
  assert.equal(filtered[3 * width + 3], 1, "the solid body remains opaque");
  assert.equal(mask[1 * width + 1], 1, "the source mask must remain unchanged");
});

test("temporal stabilization is bypassed when the silhouette is moving", () => {
  const previous = new Uint8Array(12); const current = new Uint8Array(12); const next = new Uint8Array(12);
  previous.fill(0, 0, 4); current.fill(0, 0, 4); next.fill(0, 0, 4);
  previous.set([1, 1, 1, 1], 0);
  current.set([1, 1, 1, 1], 4);
  next.set([1, 1, 1, 1], 8);
  assert.deepEqual([...temporalMask(previous, current, next, 4, 3)], [...current], "a moving part must retain the current frame instead of being temporally erased");
  const stable = Uint8Array.of(1, 1, 0, 1);
  assert.deepEqual([...temporalMask(stable, Uint8Array.of(1, 0, 0, 1), stable, 2, 2)], [1, 1, 0, 1]);
});

test("local temporal stabilization smooths a stationary component beside a moving one", () => {
  const width = 48; const height = 24; const previous = new Uint8Array(width * height);
  const current = new Uint8Array(width * height); const next = new Uint8Array(width * height);
  const fillRect = (mask, x0, x1, y0, y1) => {
    for (let y = y0; y <= y1; y += 1) for (let x = x0; x <= x1; x += 1) mask[y * width + x] = 1;
  };
  for (const mask of [previous, current, next]) fillRect(mask, 4, 13, 6, 15);
  current[10 * width + 8] = 0;
  fillRect(previous, 28, 29, 10, 11);
  fillRect(current, 32, 33, 10, 11);
  fillRect(next, 36, 37, 10, 11);
  const result = temporalMask(previous, current, next, width, height, { radius: 3 });
  assert.equal(result[10 * width + 8], 1, "stationary contour speckle should be removed");
  assert.equal(result[10 * width + 32], 1, "moving local contour should retain its current-frame position");
  assert.equal(result[10 * width + 28], 0, "a trailing outline from the prior frame should not remain");
});

test("motion-gated alpha median stabilizes near-cutoff noise without pinning a location", () => {
  const width = 32; const height = 12; const size = width * height;
  const makeAlpha = (edgeAlpha, movingX) => {
    const alpha = new Uint8Array(size);
    for (let y = 3; y <= 8; y += 1) for (let x = 3; x <= 11; x += 1) alpha[y * width + x] = 255;
    alpha[5 * width + 12] = edgeAlpha;
    for (let y = 5; y <= 6; y += 1) for (let x = movingX; x < movingX + 3; x += 1) alpha[y * width + x] = 255;
    return alpha;
  };
  const previous = makeAlpha(224, 22);
  const current = makeAlpha(228, 23);
  const next = makeAlpha(223, 24);
  const rgba = new Uint8Array(size * 4);
  for (let pixel = 0; pixel < size; pixel += 1) rgba[pixel * 4 + 3] = current[pixel];
  const stats = applyMotionGatedAlphaMedian([previous, current, next], rgba, width, height);
  assert.equal(rgba[(5 * width + 12) * 4 + 3], 224, "a static edge uses the temporal median across the cutoff");
  assert.equal(rgba[(5 * width + 23) * 4 + 3], 255, "the current moving silhouette is retained");
  assert.equal(rgba[(5 * width + 22) * 4 + 3], 0, "the prior moving silhouette is not carried forward");
  assert.ok(stats.stabilizedPixels > 0);
  assert.ok(stats.motionGuardedPixels > 0);
});

test("motion-gated alpha median is applied across the frame, not to configured coordinates", () => {
  const width = 40; const height = 12; const size = width * height;
  const previous = new Uint8Array(size); const current = new Uint8Array(size); const next = new Uint8Array(size);
  const edgeA = 4 * width + 5; const edgeB = 4 * width + 32;
  for (const alpha of [previous, current, next]) {
    for (let y = 3; y <= 7; y += 1) {
      for (let x = 3; x <= 8; x += 1) alpha[y * width + x] = 255;
      for (let x = 30; x <= 35; x += 1) alpha[y * width + x] = 255;
    }
  }
  previous[edgeA] = 222; current[edgeA] = 229; next[edgeA] = 221;
  previous[edgeB] = 229; current[edgeB] = 222; next[edgeB] = 230;
  const rgba = new Uint8Array(size * 4);
  for (let pixel = 0; pixel < size; pixel += 1) rgba[pixel * 4 + 3] = current[pixel];
  applyMotionGatedAlphaMedian([previous, current, next], rgba, width, height);
  assert.equal(rgba[edgeA * 4 + 3], 222);
  assert.equal(rgba[edgeB * 4 + 3], 229);
});

test("near-threshold alpha stabilization is full-frame and leaves broad motion excursions untouched", () => {
  const width = 20; const height = 8; const size = width * height;
  const edge = 3 * width + 8;
  const alphaFrames = [222, 238, 224, 231, 223].map((edgeAlpha, index) => {
    const alpha = new Uint8Array(size);
    for (let y = 2; y <= 5; y += 1) for (let x = 3; x <= 6; x += 1) alpha[y * width + x] = 255;
    alpha[edge] = edgeAlpha;
    for (let x = 12 + index; x < 14 + index; x += 1) alpha[3 * width + x] = 255;
    return alpha;
  });
  const rgba = new Uint8Array(size * 4);
  for (let pixel = 0; pixel < size; pixel += 1) rgba[pixel * 4 + 3] = alphaFrames[2][pixel];
  applyMotionGatedAlphaMedian(alphaFrames, rgba, width, height, {
    alphaBand: [209, 241],
    maxTemporalRange: 48,
    motionSupportRadius: 0,
    maxMotionPixels: 0,
  });
  assert.equal(rgba[edge * 4 + 3], 224, "near-cutoff alpha follows the temporal median");
  assert.equal(rgba[(3 * width + 14) * 4 + 3], 255, "a moving opaque pixel keeps the current frame");
  assert.equal(rgba[(3 * width + 12) * 4 + 3], 0, "the prior moving silhouette is not retained");
});

test("alpha normalization changes only the configured lossy fringe band", () => {
  const rgba = new Uint8Array([0, 0, 0, 224, 0, 0, 0, 226, 0, 0, 0, 239, 0, 0, 0, 250, 0, 0, 0, 251]);
  assert.equal(normalizeAlphaBand(rgba, 226, 250, 238), 3);
  assert.deepEqual([...rgba.filter((_, index) => index % 4 === 3)], [224, 238, 238, 238, 251]);
});

test("five-frame endpoint consensus rejects transient center changes but keeps motion", () => {
  const frames = [0, 0, 1, 0, 0].map((value) => Uint8Array.from([value]));
  assert.equal(endpointConsensusWindowMask(frames)[0], 0);
  const moving = [0, 0, 1, 1, 1].map((value) => Uint8Array.from([value]));
  assert.equal(endpointConsensusWindowMask(moving)[0], 1);
});

test("motion-gated mask supports conservative two-of-five presence", () => {
  const width = 8; const height = 4; const size = width * height;
  const masks = Array.from({ length: 5 }, () => new Uint8Array(size));
  const alpha = Array.from({ length: 5 }, () => new Uint8Array(size));
  for (const frame of alpha) frame.fill(255);
  masks[0][2 * width + 3] = 1;
  masks[2][2 * width + 3] = 1;
  const result = motionGatedMaskMedian(masks, alpha, width, height, {
    motionRadius: 0,
    maxMotionPixels: 0,
    minimumPresence: 2,
  });
  assert.equal(result.mask[2 * width + 3], 1);
});

test("cropped motion median matches full-canvas results including motion at the crop edge", () => {
  const width = 48; const height = 32; const size = width * height;
  const masks = Array.from({ length: 5 }, () => new Uint8Array(size));
  const alpha = Array.from({ length: 5 }, () => new Uint8Array(size));
  for (let frameIndex = 0; frameIndex < masks.length; frameIndex += 1) {
    const left = 3 + frameIndex;
    const top = 9 + (frameIndex % 2);
    for (let y = top; y < top + 5; y += 1) {
      for (let x = left; x < left + 6; x += 1) {
        const pixel = y * width + x;
        masks[frameIndex][pixel] = 1;
        alpha[frameIndex][pixel] = 255;
      }
    }
  }
  const options = { motionRadius: 3, maxMotionPixels: 2, minimumPresence: 3 };
  const full = motionGatedMaskMedian(masks, alpha, width, height, options);
  const cropped = motionGatedMaskMedian(masks, alpha, width, height, { ...options, cropToMaskBounds: true });
  assert.deepEqual(cropped.mask, full.mask);
});

test("small enclosed holes retain two-frame evidence without motion bypass or one-frame flashes", () => {
  const width = 12; const height = 8; const size = width * height;
  const masks = Array.from({ length: 5 }, () => new Uint8Array(size));
  const alpha = Array.from({ length: 5 }, () => new Uint8Array(size).fill(255));
  const holePixels = [4 * width + 5, 4 * width + 6, 5 * width + 5, 5 * width + 6];
  for (const frameIndex of [0, 1]) {
    for (const pixel of holePixels) {
      masks[frameIndex][pixel] = 1;
      alpha[frameIndex][pixel] = 0;
    }
  }
  const flash = 1 * width + 10;
  masks[2][flash] = 1;
  alpha[2][flash] = 0;
  const result = motionGatedMaskMedian(masks, alpha, width, height, {
    backgroundThreshold: 225,
    foregroundThreshold: 250,
    motionRadius: 1,
    maxMotionPixels: 4,
    minimumPresence: 2,
    coherentMotionOnly: true,
  });
  assert.ok(holePixels.every((pixel) => result.mask[pixel]), "a tiny cavity present in two adjacent frames survives even when absent in the center frame");
  assert.equal(result.mask[flash], 0, "a single-frame alpha dropout does not become a hole");
});

test("spatial continuity bridges drifting small holes but leaves large moving cavities unexpanded", () => {
  const width = 16; const height = 12; const size = width * height;
  const masks = Array.from({ length: 5 }, () => new Uint8Array(size));
  const alpha = Array.from({ length: 5 }, () => new Uint8Array(size).fill(255));
  for (let frame = 0; frame < masks.length; frame += 1) {
    const left = 4 + frame;
    for (let y = 4; y <= 5; y += 1) {
      for (let x = left; x <= left + 1; x += 1) {
        const pixel = y * width + x;
        masks[frame][pixel] = 1;
        alpha[frame][pixel] = 0;
      }
    }
  }
  const flash = 2 * width + 13;
  masks[2][flash] = 1;
  alpha[2][flash] = 0;
  const drifting = motionGatedMaskMedian(masks, alpha, width, height, {
    backgroundThreshold: 225,
    foregroundThreshold: 250,
    motionRadius: 1,
    maxMotionPixels: 2,
    minimumPresence: 2,
    coherentMotionOnly: true,
    spatialContinuityRadius: 1,
    spatialContinuityMaximumArea: 8,
  });
  assert.equal(masks[2][5 * width + 5], 0, "the selected continuity pixel is outside the center-frame cavity");
  assert.equal(drifting.mask[5 * width + 5], 1, "nearby hole evidence follows a one-pixel drift across adjacent frames");
  assert.equal(drifting.mask[flash], 0, "spatial expansion does not retain a one-frame isolated hole");

  const largeMasks = Array.from({ length: 5 }, () => new Uint8Array(size));
  const largeAlpha = Array.from({ length: 5 }, () => new Uint8Array(size).fill(255));
  for (let frame = 0; frame < largeMasks.length; frame += 1) {
    for (let y = 4; y <= 7; y += 1) {
      for (let x = 2 + frame; x <= 6 + frame; x += 1) {
        const pixel = y * width + x;
        largeMasks[frame][pixel] = 1;
        largeAlpha[frame][pixel] = 0;
      }
    }
  }
  const largeMoving = motionGatedMaskMedian(largeMasks, largeAlpha, width, height, {
    backgroundThreshold: 225,
    foregroundThreshold: 250,
    motionRadius: 1,
    maxMotionPixels: 0,
    minimumPresence: 2,
    coherentMotionOnly: true,
    spatialContinuityRadius: 1,
    spatialContinuityMaximumArea: 8,
  });
  assert.equal(largeMoving.mask[4 * width + 2], 0, "large components do not acquire a temporal spatial trail");
  assert.equal(largeMoving.mask[4 * width + 4], 1, "the current position of a large moving cavity remains visible");
});

test("small enclosed holes use two-frame on/off hysteresis without expanding their position", () => {
  const width = 12; const height = 8; const size = width * height;
  const holePixels = [3 * width + 4, 3 * width + 5, 4 * width + 4, 4 * width + 5];
  const largePixels = [];
  for (let y = 1; y <= 4; y += 1) for (let x = 8; x <= 11; x += 1) largePixels.push(y * width + x);
  const empty = () => new Uint8Array(size);
  const withHole = () => { const mask = empty(); for (const pixel of holePixels) mask[pixel] = 1; return mask; };
  const options = { maximumArea: 8, stableFrames: 2 };
  let state = null;
  const step = (mask) => {
    const result = stabilizeSmallMaskComponents(mask, width, height, state, options);
    state = result.state;
    return result.mask;
  };

  step(empty());
  const transientOn = step(withHole());
  assert.ok(holePixels.every((pixel) => !transientOn[pixel]), "one-frame hole evidence is held back");
  const transientOff = step(empty());
  assert.ok(holePixels.every((pixel) => !transientOff[pixel]), "a transient hole never flashes on");
  const firstConfirmedOn = step(withHole());
  assert.ok(holePixels.every((pixel) => !firstConfirmedOn[pixel]), "the first frame of a real hole is confirmed, not drawn yet");
  const stableOn = step(withHole());
  assert.ok(holePixels.every((pixel) => stableOn[pixel]), "the same hole appears after two consecutive confirmations");
  const firstMissing = step(empty());
  assert.ok(holePixels.every((pixel) => firstMissing[pixel]), "one missing frame does not make the hole outline blink off");
  const restored = step(withHole());
  assert.ok(holePixels.every((pixel) => restored[pixel]), "returning evidence cancels the pending removal");
  const firstAbsent = step(empty());
  assert.ok(holePixels.every((pixel) => firstAbsent[pixel]), "the first absent frame retains the prior state");
  const cleared = step(empty());
  assert.ok(holePixels.every((pixel) => !cleared[pixel]), "the hole clears after two consecutive absent frames");

  const large = empty();
  for (const pixel of largePixels) large[pixel] = 1;
  const largePassThrough = step(large);
  assert.ok(largePixels.every((pixel) => largePassThrough[pixel]), "large cavities bypass the small-hole debounce");
});

test("small source-frame holes are matched by centroid before sliding-window consensus", () => {
  const width = 12; const height = 8; const size = width * height;
  const options = { maximumArea: 8, stableFrames: 2, maximumDisplacement: 2, maximumMissingFrames: 1 };
  let state = null;
  const step = (mask) => {
    const result = stabilizeSmallHoleComponents(mask, width, height, state, options);
    state = result.state;
    return result.mask;
  };
  const empty = () => new Uint8Array(size);
  const point = (x, y) => { const mask = empty(); mask[y * width + x] = 1; return mask; };

  step(empty());
  assert.equal(step(point(3, 3)).some(Boolean), false, "a one-frame pinhole is not emitted");
  assert.equal(step(empty()).some(Boolean), false, "a transient pinhole is discarded");
  assert.equal(step(point(3, 3)).some(Boolean), false, "the first frame of a real pinhole is pending");
  assert.equal(step(point(4, 3))[3 * width + 4], 1, "a one-pixel drift confirms the same hole and follows its current position");
  assert.equal(step(empty())[3 * width + 4], 1, "one missing frame holds the confirmed hole through a brief alpha dropout");
  assert.equal(step(point(5, 3))[3 * width + 5], 1, "the confirmed track resumes at the moved position");
  assert.equal(step(empty())[3 * width + 5], 1);
  assert.equal(step(empty()).some(Boolean), false, "two missing source frames release the hole without a long after-image");

  const large = empty();
  for (let y = 1; y <= 4; y += 1) for (let x = 7; x <= 10; x += 1) large[y * width + x] = 1;
  assert.deepEqual(step(large), large, "large holes are not delayed or altered by the small-component tracker");
});

test("alpha-range motion support releases changing semi-transparent edges", () => {
  const width = 6; const height = 2; const size = width * height;
  const frames = [224, 232, 248].map((edge) => {
    const alpha = new Uint8Array(size); alpha[3] = edge; return alpha;
  });
  const support = buildOpacityMotionSupport(frames, width, height, {
    motionAlphaDelta: 16,
    motionSupportRadius: 0,
  });
  assert.equal(support[3], 1);
});

test("five-frame alpha median rejects two isolated edge excursions", () => {
  const width = 12; const height = 5; const size = width * height;
  const edge = 2 * width + 6;
  const alphaFrames = [223, 238, 224, 231, 222].map((value) => {
    const alpha = new Uint8Array(size);
    for (let x = 3; x <= 7; x += 1) alpha[2 * width + x] = 255;
    alpha[edge] = value;
    return alpha;
  });
  const rgba = new Uint8Array(size * 4);
  for (let pixel = 0; pixel < size; pixel += 1) rgba[pixel * 4 + 3] = alphaFrames[2][pixel];
  applyMotionGatedAlphaMedian(alphaFrames, rgba, width, height);
  assert.equal(rgba[edge * 4 + 3], 224, "the local edge follows the five-frame median rather than short alpha spikes");
});

test("five-frame seed median stabilizes stationary edges while preserving moving contours", () => {
  const width = 40; const height = 14; const size = width * height;
  const edgePixel = 5 * width + 9;
  const alphaFrames = [21, 22, 23, 24, 25].map((movingX) => {
    const alpha = new Uint8Array(size);
    for (let y = 3; y <= 9; y += 1) for (let x = 4; x <= 13; x += 1) alpha[y * width + x] = 255;
    alpha[edgePixel] = 228;
    for (let y = 6; y <= 7; y += 1) for (let x = movingX; x < movingX + 3; x += 1) alpha[y * width + x] = 255;
    return alpha;
  });
  const maskFrames = alphaFrames.map((alpha, frame) => {
    const mask = new Uint8Array(size);
    for (let pixel = 0; pixel < size; pixel += 1) mask[pixel] = alpha[pixel] >= 250 ? 1 : 0;
    if ([1, 3].includes(frame)) mask[edgePixel] = 0;
    else mask[edgePixel] = 1;
    return mask;
  });
  const result = motionGatedMaskMedian(maskFrames, alphaFrames, width, height);
  assert.equal(result.mask[edgePixel], 1, "the stationary edge uses the five-frame majority despite two seed dropouts");
  assert.equal(result.mask[6 * width + 23], 1, "the current moving contour stays at its current position");
  assert.equal(result.mask[6 * width + 21], 0, "a prior moving contour is not retained");
  assert.ok(result.motionGuardedPixels > 0);
});

test("coherent-motion median rejects isolated opacity flashes but follows multi-pixel movement", () => {
  const width = 16; const height = 10; const size = width * height;
  const masks = Array.from({ length: 5 }, () => new Uint8Array(size));
  const alpha = Array.from({ length: 5 }, () => new Uint8Array(size));
  const flash = 1 * width + 1;
  for (let frame = 0; frame < 5; frame += 1) {
    for (let y = 4; y <= 5; y += 1) {
      for (let x = 5 + frame; x <= 6 + frame; x += 1) {
        masks[frame][y * width + x] = 1;
        alpha[frame][y * width + x] = 255;
      }
    }
  }
  masks[2][flash] = 1;
  alpha[2][flash] = 255;
  const result = motionGatedMaskMedian(masks, alpha, width, height, {
    motionRadius: 1,
    maxMotionPixels: 1,
    minimumPresence: 3,
    coherentMotionOnly: true,
  });
  assert.equal(result.mask[flash], 0, "an isolated threshold-crossing pixel follows temporal consensus");
  assert.equal(result.mask[4 * width + 7], 1, "a coherent moving shape keeps its current-frame contour");
  assert.equal(result.mask[4 * width + 5], 0, "the coherent motion gate does not leave a previous-position trail");
});

test("opacity motion support is global and ignores near-cutoff-only flicker", () => {
  const width = 24; const height = 10; const size = width * height;
  const make = (movingX, noisy) => {
    const alpha = new Uint8Array(size);
    for (let y = 3; y <= 6; y += 1) for (let x = 3; x <= 7; x += 1) alpha[y * width + x] = 255;
    for (let y = 2; y <= 3; y += 1) for (let x = movingX; x < movingX + 2; x += 1) alpha[y * width + x] = 255;
    alpha[5 * width + 12] = noisy;
    return alpha;
  };
  const support = buildOpacityMotionSupport([make(16, 224), make(17, 231), make(18, 223)], width, height, { motionSupportRadius: 1 });
  assert.equal(support[5 * width + 12], 0, "near-cutoff-only changes are not motion");
  assert.equal(support[2 * width + 17], 1, "real opaque silhouette motion is supported");
  assert.equal(support[2 * width + 16], 1, "the old silhouette is released too");
});

test("motion support ignores a one-pixel opacity flash but retains a coherent moving contour", () => {
  const width = 12; const height = 8; const size = width * height;
  const flash = [0, 0, 255, 0, 0].map((value) => {
    const frame = new Uint8Array(size); frame[4 * width + 5] = value; return frame;
  });
  const flashSupport = buildOpacityMotionSupport(flash, width, height, { motionSupportRadius: 0, minimumMotionNeighbors: 3 });
  assert.equal(flashSupport[4 * width + 5], 0, "an isolated one-pixel flash is not treated as real movement");
  const moving = [2, 3, 4, 5, 6].map((x0) => {
    const frame = new Uint8Array(size);
    for (let y = 2; y <= 4; y += 1) for (let x = x0; x < x0 + 3; x += 1) frame[y * width + x] = 255;
    return frame;
  });
  const movingSupport = buildOpacityMotionSupport(moving, width, height, { motionSupportRadius: 0, minimumMotionNeighbors: 3 });
  assert.ok(movingSupport.some(Boolean), "a multi-pixel moving contour still releases immediately");
});

test("stateful alpha stabilization debounces every ambiguous edge without locking coordinates", () => {
  const width = 16; const height = 8; const size = width * height;
  let state = null;
  const frames = [224, 231, 223, 232, 224].map((edgeAlpha, index) => {
    const alpha = new Uint8Array(size); const seed = new Uint8Array(size);
    for (let y = 2; y <= 5; y += 1) for (let x = 2; x <= 5; x += 1) { alpha[y * width + x] = 255; seed[y * width + x] = 1; }
    alpha[3 * width + 6] = edgeAlpha; seed[3 * width + 6] = edgeAlpha >= 228 ? 1 : 0;
    const movingX = 9 + index;
    alpha[1 * width + movingX] = 255; seed[1 * width + movingX] = 1;
    const support = buildOpacityMotionSupport([alpha], width, height, { motionSupportRadius: 0 });
    const result = stabilizeAlphaSeedState(seed, alpha, support, state, { stableFrames: 2 });
    state = result.state;
    return result.mask;
  });
  assert.equal(frames[0][3 * width + 6], 0);
  assert.equal(frames[1][3 * width + 6], 0, "one-frame contour excursion is held");
  assert.equal(frames[2][3 * width + 6], 0, "alternating contour noise cannot toggle the state");
  assert.equal(frames[4][3 * width + 6], 0);
  assert.equal(frames[4][1 * width + 13], 1, "different moving coordinates are handled normally");
});

test("stateful alpha stabilization can debounce isolated opaque flashes unless coherent motion confirms them", () => {
  const seed = Uint8Array.of(1);
  const alpha = Uint8Array.of(255);
  const still = Uint8Array.of(0);
  const state = { mask: Uint8Array.of(0), pendingTarget: Uint8Array.of(0), pendingCount: Uint8Array.of(0) };
  const held = stabilizeAlphaSeedState(seed, alpha, still, state, { stableFrames: 2, confirmAllChanges: true });
  assert.equal(held.mask[0], 0, "a single fully-opaque excursion is held in a static area");
  const released = stabilizeAlphaSeedState(seed, alpha, Uint8Array.of(1), held.state, { stableFrames: 2, confirmAllChanges: true });
  assert.equal(released.mask[0], 1, "coherent movement bypasses temporal confirmation");
});

test("PNG outline stays outside only fully opaque pixels and leaves transparency alone", async (t) => {
  const tempDir = mkdtempSync(join(tmpdir(), "lcb-outline-test-"));
  t.after(() => rmSync(tempDir, { recursive: true, force: true }));
  const inputPath = join(tempDir, "source.png");
  const outputPath = join(tempDir, "outlined.png");
  const source = new PNG({ width: 20, height: 20 });
  const set = (x, y, color) => source.data.set(color, (y * source.width + x) * 4);
  for (let y = 7; y <= 12; y += 1) for (let x = 7; x <= 12; x += 1) set(x, y, [20, 80, 160, 255]);
  // A translucent component is preserved, but it must not seed the white rim.
  for (let y = 2; y <= 4; y += 1) for (let x = 2; x <= 4; x += 1) set(x, y, [180, 30, 90, 120]);
  writeFileSync(inputPath, PNG.sync.write(source));
  try {
    await processAsset(inputPath, outputPath, { radius: 1 });
  } catch (error) {
    if (/ffmpeg|spawn/i.test(error.message)) return t.skip("ffmpeg is unavailable in this environment");
    throw error;
  }
  const result = PNG.sync.read(readFileSync(outputPath));
  const pixel = (x, y) => [...result.data.slice((y * result.width + x) * 4, (y * result.width + x) * 4 + 4)];
  assert.deepEqual(pixel(6, 9).slice(0, 3), [255, 255, 255], "one-pixel exterior ring should be white");
  assert.equal(pixel(6, 9)[3], 255, "the interior of the rim should stay fully opaque white");
  assert.ok(pixel(5, 9)[3] > 0 && pixel(5, 9)[3] < 255, "only the outer edge should be antialiased");
  assert.deepEqual(pixel(7, 9), [20, 80, 160, 255], "the original opaque subject should remain unchanged");
  assert.equal(pixel(1, 3)[3], 0, "transparent background must remain transparent");
  assert.equal(pixel(5, 3)[3], 0, "translucent components must not create an opaque white outline");
  assert.equal(pixel(3, 3)[3], 120, "translucent source pixels must retain their original alpha");
});

test("asset processing clears alpha at or below the optional cutoff before outlining", async (t) => {
  const tempDir = mkdtempSync(join(tmpdir(), "lcb-outline-alpha-cutoff-"));
  t.after(() => rmSync(tempDir, { recursive: true, force: true }));
  const inputPath = join(tempDir, "source.png");
  const outputPath = join(tempDir, "cutoff.png");
  const source = new PNG({ width: 32, height: 20 });
  const set = (x, alpha) => source.data.set([35, 95, 150, alpha], (8 * source.width + x) * 4);
  set(4, 225);
  set(10, 226);
  set(16, 250);
  set(22, 255);
  writeFileSync(inputPath, PNG.sync.write(source));
  try {
    await processAsset(inputPath, outputPath, { alphaCutoff: 225, radius: 1, supersampleScale: 2 });
  } catch (error) {
    if (/ffmpeg|spawn/i.test(error.message)) return t.skip("ffmpeg is unavailable in this environment");
    throw error;
  }
  const result = PNG.sync.read(readFileSync(outputPath));
  const pixel = (x) => [...result.data.slice((8 * result.width + x) * 4, (8 * result.width + x) * 4 + 4)];
  assert.deepEqual(pixel(4), [0, 0, 0, 0], "alpha equal to the cutoff must be fully transparent");
  assert.deepEqual(pixel(10), [35, 95, 150, 226], "alpha immediately above the cutoff must remain unchanged");
  assert.deepEqual(pixel(16), [35, 95, 150, 250], "other partially-transparent source alpha must remain unchanged");
  assert.deepEqual(pixel(22), [35, 95, 150, 255], "fully opaque source pixels must retain their original color and alpha");
});

test("preserveSourcePixels keeps translucent cuff pixels untouched under the white rim", async (t) => {
  const tempDir = mkdtempSync(join(tmpdir(), "lcb-outline-preserve-source-"));
  t.after(() => rmSync(tempDir, { recursive: true, force: true }));
  const inputPath = join(tempDir, "source.png");
  const outputPath = join(tempDir, "outlined.png");
  const source = new PNG({ width: 32, height: 20 });
  const set = (x, rgba) => source.data.set(rgba, (8 * source.width + x) * 4);
  set(4, [70, 105, 140, 225]);
  set(5, [90, 120, 150, 160]);
  set(7, [30, 80, 130, 255]);
  writeFileSync(inputPath, PNG.sync.write(source));
  try {
    await processAsset(inputPath, outputPath, {
      alphaCutoff: 225,
      preserveSourcePixels: true,
      radius: 1,
      supersampleScale: 2,
    });
  } catch (error) {
    if (/ffmpeg|spawn/i.test(error.message)) return t.skip("ffmpeg is unavailable in this environment");
    throw error;
  }
  const result = PNG.sync.read(readFileSync(outputPath));
  const pixel = (x) => [...result.data.slice((8 * result.width + x) * 4, (8 * result.width + x) * 4 + 4)];
  assert.deepEqual(pixel(4), [70, 105, 140, 225], "pixels at the cutoff remain source data instead of being erased");
  assert.deepEqual(pixel(5), [90, 120, 150, 160], "the white rim must not be composited over translucent source pixels");
  assert.deepEqual(pixel(6), [255, 255, 255, 255], "the rim is still drawn into fully transparent pixels");
  assert.deepEqual(pixel(7), [30, 80, 130, 255], "the opaque source subject remains unchanged");
});

test("dark-contour cutoff cleans exterior leakage without whitening enclosed source pixels", async (t) => {
  const tempDir = mkdtempSync(join(tmpdir(), "lcb-outline-dark-contour-"));
  t.after(() => rmSync(tempDir, { recursive: true, force: true }));
  const inputPath = join(tempDir, "source.png");
  const outputPath = join(tempDir, "outlined.png");
  const source = new PNG({ width: 24, height: 20 });
  const set = (x, y, rgba) => source.data.set(rgba, (y * source.width + x) * 4);
  for (let y = 5; y <= 14; y += 1) for (let x = 7; x <= 16; x += 1) set(x, y, [80, 120, 150, 255]);
  for (let x = 7; x <= 16; x += 1) { set(x, 5, [15, 15, 15, 255]); set(x, 14, [15, 15, 15, 255]); }
  for (let y = 5; y <= 14; y += 1) { set(7, y, [15, 15, 15, 255]); set(16, y, [15, 15, 15, 255]); }
  set(10, 8, [90, 130, 170, 190]);
  set(5, 9, [90, 130, 170, 180]);
  writeFileSync(inputPath, PNG.sync.write(source));
  try {
    await processAsset(inputPath, outputPath, {
      alphaCutoff: 225,
      alphaCutoffMode: "outside-dark-contour",
      preserveSourcePixels: true,
      radius: 1,
      supersampleScale: 2,
    });
  } catch (error) {
    if (/ffmpeg|spawn/i.test(error.message)) return t.skip("ffmpeg is unavailable in this environment");
    throw error;
  }
  const result = PNG.sync.read(readFileSync(outputPath));
  const pixel = (x, y) => [...result.data.slice((y * result.width + x) * 4, (y * result.width + x) * 4 + 4)];
  assert.deepEqual(pixel(10, 8), [90, 130, 170, 190], "an enclosed partially-transparent detail is preserved exactly");
  assert.deepEqual(pixel(5, 9).slice(0, 3), [255, 255, 255], "external leakage is cleared before drawing a neutral white edge");
  assert.ok(pixel(5, 9)[3] > 0 && pixel(5, 9)[3] < 255, "the outermost outline retains a narrow antialiased feather");
  assert.deepEqual(pixel(6, 9), [255, 255, 255, 255], "the adjacent rim pixel remains continuous");
});

test("outer-contour seed follows the exterior black border and excludes enclosed details", () => {
  const width = 12; const height = 12;
  const rgba = new Uint8Array(width * height * 4);
  const set = (x, y, color, alpha) => rgba.set([...color, alpha], (y * width + x) * 4);
  for (let y = 3; y <= 8; y += 1) for (let x = 3; x <= 8; x += 1) set(x, y, [190, 170, 145], 255);
  for (let x = 3; x <= 8; x += 1) { set(x, 3, [12, 12, 12], 180); set(x, 8, [12, 12, 12], 180); }
  for (let y = 3; y <= 8; y += 1) { set(3, y, [12, 12, 12], 180); set(8, y, [12, 12, 12], 180); }
  set(5, 5, [12, 12, 12], 255);
  const boundary = outerContourBoundaryMaskFromRgba(rgba, width, height, { alphaThreshold: 250, darkAlpha: 128, darkLuma: 92 });
  assert.equal(boundary[6 * width + 3], 1, "dark low-alpha outer border pixels remain part of the silhouette");
  assert.equal(boundary[3 * width + 6], 1, "the complete exterior boundary is traced");
  assert.equal(boundary[5 * width + 5], 0, "an enclosed dark detail is not treated as an outer edge");
  assert.equal(boundary[5 * width + 4], 0, "interior alpha does not create a second white rim");
  assert.equal(boundary[2 * width + 3], 0, "transparent exterior pixels are not boundary seeds");
});

test("dark-only outer seed uses black pixels while opaque subject pixels seal small contour gaps", () => {
  const width = 12; const height = 12;
  const rgba = new Uint8Array(width * height * 4);
  const set = (x, y, color, alpha) => rgba.set([...color, alpha], (y * width + x) * 4);
  for (let y = 3; y <= 8; y += 1) for (let x = 3; x <= 8; x += 1) set(x, y, [190, 170, 145], 255);
  for (let x = 3; x <= 8; x += 1) { set(x, 3, [12, 12, 12], 180); set(x, 8, [12, 12, 12], 180); }
  for (let y = 3; y <= 8; y += 1) { set(3, y, [12, 12, 12], 180); set(8, y, [12, 12, 12], 180); }
  set(5, 5, [12, 12, 12], 255);
  const boundary = outerContourBoundaryMaskFromRgba(rgba, width, height, {
    alphaThreshold: 250, darkAlpha: 128, darkLuma: 92, darkBoundaryOnly: true,
  });
  assert.equal(boundary[6 * width + 3], 1, "the outside white rim starts from the dark outer stroke");
  assert.equal(boundary[5 * width + 5], 0, "an enclosed dark detail is not a white-rim seed");
  assert.equal(boundary[5 * width + 4], 0, "bright opaque body pixels seal the region but do not seed white");
});

test("hollow dark contour requires a wide low-alpha ring connected to exterior or an enclosed hole", () => {
  const width = 22; const height = 22; const size = width * height;
  const rgba = new Uint8Array(size * 4);
  const set = (x, y, color, alpha) => rgba.set([...color, alpha], (y * width + x) * 4);
  for (let y = 6; y <= 15; y += 1) for (let x = 6; x <= 15; x += 1) set(x, y, [190, 170, 145], 255);
  for (let x = 6; x <= 15; x += 1) { set(x, 6, [12, 12, 12], 180); set(x, 15, [12, 12, 12], 180); }
  for (let y = 6; y <= 15; y += 1) { set(6, y, [12, 12, 12], 180); set(15, y, [12, 12, 12], 180); }
  set(10, 10, [12, 12, 12], 255);
  const exteriorBoundary = new Uint8Array(size);
  outerContourBoundaryMaskFromRgba(rgba, width, height, {
    alphaThreshold: 250,
    darkAlpha: 96,
    darkLuma: 112,
    darkBoundaryOnly: true,
    hollowDarkContour: true,
    hollowDarkContourRadius: 5,
    hollowDarkContourMinimumTransparent: 8,
    hollowDarkContourAlphaMaximum: 225,
    exteriorBoundaryOutput: exteriorBoundary,
  });
  assert.equal(exteriorBoundary[6 * width + 10], 1, "an outer black stroke backed by a broad low-alpha exterior ring is accepted");
  assert.equal(exteriorBoundary[10 * width + 10], 0, "a black detail embedded in the opaque body has no transparent ring and is rejected");

  const limited = new Uint8Array(size);
  outerContourBoundaryMaskFromRgba(rgba, width, height, {
    alphaThreshold: 250,
    darkAlpha: 96,
    darkLuma: 112,
    darkBoundaryOnly: true,
    hollowDarkContour: true,
    hollowDarkContourRadius: 5,
    hollowDarkContourMinimumTransparent: 1000,
    exteriorBoundaryOutput: limited,
  });
  assert.equal(limited[6 * width + 10], 0, "a contour without enough transparent-ring support is not accepted");

  const translucentBackground = rgba.slice();
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4;
      if (translucentBackground[offset + 3] !== 0) continue;
      translucentBackground.set([120, 120, 120, 230], offset);
    }
  }
  const translucentSupport = new Uint8Array(size);
  outerContourBoundaryMaskFromRgba(translucentBackground, width, height, {
    alphaThreshold: 250,
    darkAlpha: 96,
    darkLuma: 112,
    darkBoundaryOnly: true,
    hollowDarkContour: true,
    hollowDarkContourRadius: 5,
    hollowDarkContourMinimumTransparent: 8,
    hollowDarkContourAlphaMaximum: 225,
    exteriorBoundaryOutput: translucentSupport,
  });
  assert.equal(translucentSupport[6 * width + 10], 0, "alpha above the configured transparency ceiling is not counted as a transparent ring");

  const holeRgba = new Uint8Array(size * 4);
  for (let y = 2; y <= 19; y += 1) for (let x = 2; x <= 19; x += 1) setHole(x, y, [190, 170, 145], 255);
  function setHole(x, y, color, alpha) { holeRgba.set([...color, alpha], (y * width + x) * 4); }
  for (let x = 7; x <= 14; x += 1) { setHole(x, 7, [12, 12, 12], 180); setHole(x, 14, [12, 12, 12], 180); }
  for (let y = 7; y <= 14; y += 1) { setHole(7, y, [12, 12, 12], 180); setHole(14, y, [12, 12, 12], 180); }
  for (let y = 8; y <= 13; y += 1) for (let x = 8; x <= 13; x += 1) setHole(x, y, [0, 0, 0], 0);
  setHole(10, 10, [120, 120, 120], 225);
  const exteriorBoundaryAtHole = new Uint8Array(size);
  const holeInteriorBoundary = new Uint8Array(size);
  const holeMask = new Uint8Array(size);
  const holeBoundary = outerContourBoundaryMaskFromRgba(holeRgba, width, height, {
    alphaThreshold: 250,
    darkAlpha: 96,
    darkLuma: 112,
    darkBoundaryOnly: true,
    hollowDarkContour: true,
    hollowDarkContourRadius: 5,
    hollowDarkContourMinimumTransparent: 8,
    includeTransparentHoles: true,
    interiorHoleAlphaMaximum: 225,
    interiorHoleUsePersistentMask: false,
    interiorHoleCloseGaps: false,
    exteriorBoundaryOutput: exteriorBoundaryAtHole,
    interiorBoundaryOutput: holeInteriorBoundary,
    interiorHoleOutput: holeMask,
  });
  assert.equal(holeInteriorBoundary[9 * width + 7], 1, "the dark edge facing a fully enclosed transparent cavity keeps its inward white rim");
  assert.equal(exteriorBoundaryAtHole[9 * width + 7], 0, "the enclosed edge is not misclassified as canvas exterior");
  assert.equal(holeBoundary[9 * width + 7], 1, "the combined boundary still includes the inward-facing cavity rim");
  assert.equal(holeMask[10 * width + 10], 1, "near-transparent alpha under the project's cutoff remains part of an enclosed hollow");
});

test("persistent transparent mask preserves a real narrow gap but ignores a one-frame alpha dropout", () => {
  const width = 10; const height = 10; const size = width * height;
  const alphaFrames = Array.from({ length: 5 }, () => new Uint8Array(size).fill(255));
  for (const frame of alphaFrames) {
    for (let y = 0; y < height; y += 1) frame[y * width + 5] = 0;
  }
  alphaFrames[2][4 * width + 3] = 0;
  const mask = persistentTransparentMaskFromAlpha(alphaFrames, width, height, {
    maximumAlpha: 16,
    minimumPresence: 3,
  });
  assert.equal(mask[4 * width + 5], 1, "a gap that remains transparent across the local frame window is retained");
  assert.equal(mask[4 * width + 3], 0, "a single-frame transparent dropout is treated as compression noise");
});

test("persistent narrow gap exposes both facing contours after the contour close", () => {
  const width = 10; const height = 10; const size = width * height;
  const rgba = new Uint8Array(size * 4);
  const set = (x, y, color, alpha) => rgba.set([...color, alpha], (y * width + x) * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x <= 4; x += 1) set(x, y, [180, 170, 150], 255);
    for (let x = 6; x < width; x += 1) set(x, y, [180, 170, 150], 255);
    set(4, y, [10, 10, 10], 180);
    set(6, y, [10, 10, 10], 180);
  }
  const alphaFrames = Array.from({ length: 5 }, () => new Uint8Array(size).fill(255));
  for (const frame of alphaFrames) {
    for (let y = 0; y < height; y += 1) {
      frame[y * width + 5] = 0;
      set(5, y, [0, 0, 0], 0);
    }
  }
  const persistentGapMask = persistentTransparentMaskFromAlpha(alphaFrames, width, height, {
    maximumAlpha: 16,
    minimumPresence: 3,
  });
  const options = { alphaThreshold: 250, darkAlpha: 96, darkLuma: 112, darkBoundaryOnly: true };
  const closed = outerContourBoundaryMaskFromRgba(rgba, width, height, options);
  const reopened = outerContourBoundaryMaskFromRgba(rgba, width, height, {
    ...options,
    persistentGapMask,
    gapAlphaMaximum: 16,
  });
  assert.equal(closed[5 * width + 4], 0, "the 3x3 contour close incorrectly hides the interior-facing edge of a narrow gap");
  assert.equal(reopened[5 * width + 4], 1, "the persistent transparent gap makes its left-facing edge exterior again");
  assert.equal(reopened[5 * width + 6], 1, "the matching right-facing edge is also restored");
});

test("persistent enclosed transparent holes receive an inward-facing outline without outlining the exterior", () => {
  const width = 13; const height = 13; const size = width * height;
  const rgba = new Uint8Array(size * 4);
  const set = (x, y, color, alpha) => rgba.set([...color, alpha], (y * width + x) * 4);
  for (let y = 2; y <= 10; y += 1) {
    for (let x = 2; x <= 10; x += 1) set(x, y, [190, 170, 145], 255);
  }
  for (let x = 2; x <= 10; x += 1) {
    set(x, 2, [12, 12, 12], 180); set(x, 10, [12, 12, 12], 180);
  }
  for (let y = 2; y <= 10; y += 1) {
    set(2, y, [12, 12, 12], 180); set(10, y, [12, 12, 12], 180);
  }
  for (let x = 4; x <= 8; x += 1) {
    set(x, 4, [190, 170, 145], 255); set(x, 8, [190, 170, 145], 255);
  }
  for (let y = 4; y <= 8; y += 1) {
    set(4, y, [190, 170, 145], 255); set(8, y, [190, 170, 145], 255);
  }
  const alphaFrames = Array.from({ length: 5 }, () => new Uint8Array(size).fill(255));
  for (let y = 5; y <= 7; y += 1) {
    for (let x = 5; x <= 7; x += 1) {
      for (const alpha of alphaFrames) alpha[y * width + x] = 0;
      set(x, y, [0, 0, 0], 0);
    }
  }
  const persistentGapMask = persistentTransparentMaskFromAlpha(alphaFrames, width, height, {
    maximumAlpha: 16,
    minimumPresence: 3,
  });
  const options = {
    alphaThreshold: 250,
    darkAlpha: 96,
    darkLuma: 112,
    darkBoundaryOnly: true,
  };
  const exteriorOnly = outerContourBoundaryMaskFromRgba(rgba, width, height, options);
  const exteriorBoundary = new Uint8Array(size);
  const exteriorRegion = new Uint8Array(size);
  const interiorBoundary = new Uint8Array(size);
  const interiorHole = new Uint8Array(size);
  const withHole = outerContourBoundaryMaskFromRgba(rgba, width, height, {
    ...options,
    persistentGapMask,
    includeTransparentHoles: true,
    interiorHoleAlphaMaximum: 16,
    minimumInteriorHoleArea: 9,
    exteriorBoundaryOutput: exteriorBoundary,
    exteriorRegionOutput: exteriorRegion,
    interiorBoundaryOutput: interiorBoundary,
    interiorHoleOutput: interiorHole,
  });
  assert.equal(exteriorOnly[4 * width + 6], 0, "the baseline intentionally ignores the enclosed inward edge");
  assert.equal(withHole[4 * width + 6], 1, "even a bright opaque inner edge adjacent to a persistent transparent hole becomes a seed");
  assert.equal(interiorBoundary[4 * width + 6], 1, "inner and outer edge seeds are returned separately for independent thickness control");
  assert.equal(exteriorBoundary[2 * width + 6], 1, "the exterior boundary is separately returned");
  assert.equal(exteriorRegion[6 * width + 6], 0, "the enclosed cavity is excluded from the exterior drawing region");
  assert.equal(exteriorRegion[1 * width + 6], 1, "the exterior drawing region reaches the canvas background");
  assert.equal(interiorHole[6 * width + 6], 1, "the persistent cavity interior is returned as its own drawing mask");
  assert.equal(withHole[2 * width + 6], 1, "the original exterior outline is preserved");
  assert.equal(withHole[1 * width + 6], 0, "transparent pixels outside the subject are not marked as boundary seeds");
  const filteredInterior = new Uint8Array(size);
  outerContourBoundaryMaskFromRgba(rgba, width, height, {
    ...options,
    persistentGapMask,
    includeTransparentHoles: true,
    minimumInteriorHoleArea: 10,
    interiorHoleOutput: filteredInterior,
  });
  assert.equal(filteredInterior[6 * width + 6], 0, "hole fragments below the area threshold are rejected");
  const movedHoleMask = new Uint8Array(size);
  const movedHoleBoundary = new Uint8Array(size);
  outerContourBoundaryMaskFromRgba(rgba, width, height, {
    ...options,
    persistentGapMask: new Uint8Array(size),
    interiorHoleUsePersistentMask: false,
    includeTransparentHoles: true,
    minimumInteriorHoleArea: 9,
    interiorHoleOutput: movedHoleMask,
    interiorBoundaryOutput: movedHoleBoundary,
  });
  assert.equal(movedHoleMask[6 * width + 6], 1, "the current enclosed hole is not clipped by a fixed-position temporal mask");
  assert.equal(movedHoleBoundary[4 * width + 6], 1, "the current complete hole boundary remains available after motion");
});

test("distance outline draw mask keeps exterior and interior white bands on their own sides", () => {
  const width = 18; const height = 18; const size = width * height;
  const rgba = new Uint8Array(size * 4);
  const seed = new Uint8Array(size);
  const drawMask = new Uint8Array(size);
  for (let y = 5; y <= 12; y += 1) {
    for (let x = 5; x <= 12; x += 1) rgba.set([60, 90, 130, 255], (y * width + x) * 4);
  }
  seed[8 * width + 5] = 1;
  for (let y = 6; y <= 10; y += 1) for (let x = 6; x <= 10; x += 1) drawMask[y * width + x] = 1;
  applyPureDistanceOutline(rgba, width, height, seed, 5, { drawMask });
  assert.equal(rgba[(8 * width + 8) * 4 + 3], 255, "transparent pixels inside the configured region can be outlined");
  assert.equal(rgba[(8 * width + 13) * 4 + 3], 0, "nearby transparent pixels outside the region remain untouched");
});

test("interior hole detection does not close a real one-pixel opening into a phantom loop", () => {
  const width = 64; const height = 64; const size = width * height;
  const rgba = new Uint8Array(size * 4);
  const setOpaque = (x, y) => rgba.set([200, 200, 200, 255], (y * width + x) * 4);
  for (let coordinate = 20; coordinate <= 43; coordinate += 1) {
    setOpaque(coordinate, 20); setOpaque(coordinate, 43);
    setOpaque(20, coordinate); setOpaque(43, coordinate);
  }
  rgba.fill(0, (31 * width + 20) * 4, (31 * width + 20) * 4 + 4);
  const closedLoopHole = new Uint8Array(size);
  outerContourBoundaryMaskFromRgba(rgba, width, height, {
    includeTransparentHoles: true,
    interiorHoleAlphaMaximum: 16,
    interiorHoleUsePersistentMask: false,
    interiorHoleOutput: closedLoopHole,
  });
  assert.equal(closedLoopHole[32 * width + 32], 1, "a genuinely closed transparent loop remains an interior hole");

  const openLoop = rgba.slice();
  openLoop.fill(0, (31 * width + 20) * 4, (31 * width + 20) * 4 + 4);
  const phantomClosedHole = new Uint8Array(size);
  outerContourBoundaryMaskFromRgba(openLoop, width, height, {
    includeTransparentHoles: true,
    interiorHoleAlphaMaximum: 16,
    interiorHoleUsePersistentMask: false,
    interiorHoleCloseGaps: false,
    interiorHoleOutput: phantomClosedHole,
  });
  assert.equal(phantomClosedHole[32 * width + 32], 0, "an opening to the exterior is not filled by the separate outer-contour gap repair");
});

test("interior region outline creates a continuous white band from the cavity itself", () => {
  const width = 22; const height = 22; const size = width * height;
  const rgba = new Uint8Array(size * 4);
  const region = new Uint8Array(size);
  for (let y = 3; y <= 18; y += 1) {
    for (let x = 3; x <= 18; x += 1) rgba.set([50, 70, 90, 255], (y * width + x) * 4);
  }
  for (let y = 6; y <= 15; y += 1) {
    for (let x = 6; x <= 15; x += 1) {
      const pixel = y * width + x;
      rgba[pixel * 4 + 3] = 0;
      region[pixel] = 1;
    }
  }
  rgba.set([50, 70, 90, 255], (10 * width + 6) * 4);
  applyInteriorRegionOutline(rgba, width, height, region, 3, { closeRegionGaps: true });
  const pixel = (x, y) => [...rgba.slice((y * width + x) * 4, (y * width + x) * 4 + 4)];
  assert.deepEqual(pixel(6, 10), [50, 70, 90, 255], "fully opaque source pixels are never overwritten by the interior rim");
  assert.deepEqual(pixel(7, 10), [255, 255, 255, 255], "the hole's edge receives solid white even without a dark contour seed");
  assert.deepEqual(pixel(9, 10), [255, 255, 255, 255], "the configured three-pixel band remains continuous inward from the edge");
  assert.equal(pixel(10, 10)[3], 0, "pixels beyond the rim remain transparent");
  assert.deepEqual(pixel(5, 10), [50, 70, 90, 255], "pixels outside the detected cavity retain their original opaque color");
});

test("enclosed transparent holes keep diagonally connected areas and a complete inner white rim", () => {
  const width = 18; const height = 18; const size = width * height;
  const diagonalRgba = new Uint8Array(size * 4);
  for (let y = 2; y <= 15; y += 1) {
    for (let x = 2; x <= 15; x += 1) diagonalRgba.set([70, 90, 110, 255], (y * width + x) * 4);
  }
  // A diagonal-only enclosed cavity must remain one component when applying
  // a small-area filter complementary to the exterior's 4-connected fill.
  const diagonalArea = [5 * width + 5, 6 * width + 6, 7 * width + 7, 8 * width + 8];
  for (const pixel of diagonalArea) diagonalRgba[pixel * 4 + 3] = 0;
  const innerBoundary = new Uint8Array(size);
  const interiorHole = new Uint8Array(size);
  outerContourBoundaryMaskFromRgba(diagonalRgba, width, height, {
    alphaThreshold: 250,
    darkAlpha: 96,
    darkLuma: 112,
    darkBoundaryOnly: true,
    closeGaps: false,
    includeTransparentHoles: true,
    minimumInteriorHoleArea: 4,
    interiorBoundaryOutput: innerBoundary,
    interiorHoleOutput: interiorHole,
  });
  assert.ok(diagonalArea.every((pixel) => interiorHole[pixel]), "diagonal parts of the same enclosed region are retained together");

  const rgbaForRim = new Uint8Array(size * 4);
  for (let y = 2; y <= 15; y += 1) {
    for (let x = 2; x <= 15; x += 1) rgbaForRim.set([70, 90, 110, 255], (y * width + x) * 4);
  }
  const rimHole = new Uint8Array(size);
  const holePixels = [];
  for (let y = 6; y <= 9; y += 1) {
    for (let x = 6; x <= 9; x += 1) {
      const pixel = y * width + x;
      rgbaForRim[pixel * 4 + 3] = 0;
      rimHole[pixel] = 1;
      holePixels.push(pixel);
    }
  }
  const rimSeed = new Uint8Array(size);
  outerContourBoundaryMaskFromRgba(rgbaForRim, width, height, {
    alphaThreshold: 250,
    darkAlpha: 96,
    darkLuma: 112,
    darkBoundaryOnly: true,
    closeGaps: false,
    includeTransparentHoles: true,
    interiorHoleOutput: rimHole,
    interiorBoundaryOutput: rimSeed,
  });
  applyPureDistanceOutline(rgbaForRim, width, height, rimSeed, 2, { drawMask: rimHole });
  assert.ok(holePixels.every((pixel) => rgbaForRim[pixel * 4 + 3] === 255), "a fully transparent enclosed cavity receives continuous white coverage around its complete inner area");
});

test("outer-contour seed closes a one-pixel cuff seam before exterior flood fill", () => {
  const width = 16; const height = 16;
  const rgba = new Uint8Array(width * height * 4);
  const set = (x, y, color, alpha) => rgba.set([...color, alpha], (y * width + x) * 4);
  for (let y = 3; y <= 12; y += 1) for (let x = 3; x <= 12; x += 1) set(x, y, [185, 155, 130], 240);
  for (let x = 3; x <= 12; x += 1) { set(x, 3, [12, 12, 12], 180); set(x, 12, [12, 12, 12], 180); }
  for (let y = 3; y <= 12; y += 1) { set(3, y, [12, 12, 12], 180); set(12, y, [12, 12, 12], 180); }
  set(7, 3, [0, 0, 0], 0);
  set(7, 7, [12, 12, 12], 240);
  const boundary = outerContourBoundaryMaskFromRgba(rgba, width, height);
  assert.equal(boundary[3 * width + 7], 1, "the missing outer contour pixel is inferred from its closed neighbors");
  assert.equal(boundary[7 * width + 7], 0, "the repaired contour prevents flood fill from outlining enclosed details");
  assert.equal(boundary[6 * width + 7], 0, "pixels just inside the contour are not reclassified as exterior edges");

  const unclosed = outerContourBoundaryMaskFromRgba(rgba, width, height, { closeGaps: false });
  assert.equal(unclosed[7 * width + 7], 1, "the test reproduces the interior false boundary when the seam is left open");
});

test("radius 10 keeps a bright ten-pixel rim with only a narrow antialiased edge", async (t) => {
  const tempDir = mkdtempSync(join(tmpdir(), "lcb-outline-radius10-"));
  t.after(() => rmSync(tempDir, { recursive: true, force: true }));
  const inputPath = join(tempDir, "source.png");
  const outputPath = join(tempDir, "outlined.png");
  const source = new PNG({ width: 50, height: 50 });
  for (let y = 15; y <= 34; y += 1) for (let x = 15; x <= 34; x += 1) {
    source.data.set([35, 95, 150, 255], (y * source.width + x) * 4);
  }
  writeFileSync(inputPath, PNG.sync.write(source));
  try {
    await processAsset(inputPath, outputPath, { radius: 10, temporalMode: "endpoint-consensus" });
  } catch (error) {
    if (/ffmpeg|spawn/i.test(error.message)) return t.skip("ffmpeg is unavailable in this environment");
    throw error;
  }
  const result = PNG.sync.read(readFileSync(outputPath));
  const pixel = (x, y) => [...result.data.slice((y * result.width + x) * 4, (y * result.width + x) * 4 + 4)];
  assert.deepEqual(pixel(5, 24).slice(0, 3), [255, 255, 255], "the tenth exterior pixel should be part of the rim");
  assert.ok(pixel(5, 24)[3] > 230, "the tenth exterior pixel should be bright and nearly opaque");
  assert.ok(pixel(4, 24)[3] > 0 && pixel(4, 24)[3] < 255, "the local scan should retain a narrow antialiased outer edge");
  assert.equal(pixel(2, 24)[3], 0, "pixels beyond the soft antialias stay transparent");
  assert.deepEqual(pixel(15, 24), [35, 95, 150, 255], "the original subject color stays unchanged");
});

test("outer-edge window scan changes only the local antialias shell", () => {
  const width = 40; const height = 40;
  const source = new Uint8Array(width * height * 4);
  const mask = new Uint8Array(width * height);
  for (let y = 12; y <= 27; y += 1) for (let x = 12; x <= 27; x += 1) {
    const pixel = y * width + x;
    mask[pixel] = 1;
    source.set([35, 95, 150, 255], pixel * 4);
  }
  const noScan = source.slice();
  const scanned = source.slice();
  applyWhiteOutline(noScan, width, height, mask, { radius: 2, feather: 1.5, edgeScanRadius: 0 });
  applyWhiteOutline(scanned, width, height, mask, { radius: 2, feather: 1.5, edgeScanRadius: 1 });
  const alpha = (data, x, y) => data[(y * width + x) * 4 + 3];
  assert.notEqual(alpha(scanned, 9, 19), alpha(noScan, 9, 19), "a boundary pixel should be adjusted by the 3x3 scan");
  assert.equal(alpha(scanned, 18, 19), 255, "the solid white rim remains fully covered");
  assert.equal(alpha(scanned, 4, 19), alpha(noScan, 4, 19), "pixels outside the local edge band must not be globally blurred");
  assert.deepEqual([...scanned.slice((12 * width + 12) * 4, (12 * width + 12) * 4 + 4)], [35, 95, 150, 255], "source pixels must remain unchanged");
});

test("supersampled distance outline adds subpixel edge coverage and preserves source alpha", () => {
  const width = 20; const height = 20;
  const source = new Uint8Array(width * height * 4);
  const mask = new Uint8Array(width * height);
  for (let y = 8; y <= 11; y += 1) for (let x = 8; x <= 11; x += 1) {
    const pixel = y * width + x;
    mask[pixel] = 1;
    source.set([40, 90, 140, 255], pixel * 4);
  }
  const result = source.slice();
  applyWhiteOutline(result, width, height, mask, { radius: 1, feather: 1, supersampleScale: 4 });
  const alpha = (x, y) => result[(y * width + x) * 4 + 3];
  assert.deepEqual([...result.slice((8 * width + 8) * 4, (8 * width + 8) * 4 + 4)], [40, 90, 140, 255], "opaque subject pixels remain unchanged");
  assert.ok(alpha(6, 9) > 0 && alpha(6, 9) < 255, "subpixel sampling should produce partial edge coverage");
  assert.equal(alpha(0, 0), 0, "distant transparent pixels remain transparent");
});

test("animated outline removes one-frame teeth and keeps a stable antialiased contour", async (t) => {
  const tempDir = mkdtempSync(join(tmpdir(), "lcb-outline-temporal-"));
  t.after(() => rmSync(tempDir, { recursive: true, force: true }));
  const frameDir = join(tempDir, "frames");
  mkdirSync(frameDir);
  const inputPath = join(tempDir, "source.webm");
  const outputPath = join(tempDir, "outlined.webm");
  const width = 64;
  const height = 64;
  for (let frameIndex = 0; frameIndex < 7; frameIndex += 1) {
    const frame = new PNG({ width, height });
    const set = (x, y) => frame.data.set([45, 70, 90, 255], (y * width + x) * 4);
    for (let y = 16; y <= 47; y += 1) for (let x = 20; x <= 43; x += 1) set(x, y);
    // A short-lived attached tooth survives a spatial median by itself. The
    // adjacent-frame median must remove it instead of animating the white rim.
    if (frameIndex === 3) {
      for (let y = 24; y <= 26; y += 1) for (let x = 17; x <= 19; x += 1) set(x, y);
    }
    writeFileSync(join(frameDir, `frame-${String(frameIndex + 1).padStart(2, "0")}.png`), PNG.sync.write(frame));
  }
  try {
    execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-framerate", "8", "-i", join(frameDir, "frame-%02d.png"), "-frames:v", "7", "-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p", "-auto-alt-ref", "0", "-lossless", "1", "-metadata:s:v:0", "alpha_mode=1", inputPath]);
    const sourceDecoded = execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-c:v", "libvpx-vp9", "-i", inputPath, "-f", "rawvideo", "-pix_fmt", "rgba", "pipe:1"], { maxBuffer: 2 * 1024 * 1024 });
    await processAsset(inputPath, outputPath, { radius: 10 });
    const decoded = execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-c:v", "libvpx-vp9", "-i", outputPath, "-f", "rawvideo", "-pix_fmt", "rgba", "pipe:1"], { maxBuffer: 2 * 1024 * 1024 });
    const frameBytes = width * height * 4;
    assert.equal(decoded.length / frameBytes, 7, "stabilization must retain the original frame count");
    const alphaAt = (frameIndex, x, y) => decoded[frameIndex * frameBytes + (y * width + x) * 4 + 3];
    const sourceAlphaAt = (frameIndex, x, y) => sourceDecoded[frameIndex * frameBytes + (y * width + x) * 4 + 3];
    const edgeSamples = Array.from({ length: 11 }, (_, offset) => Array.from({ length: 7 }, (_, frameIndex) => alphaAt(frameIndex, 5 + offset, 25)));
    assert.ok(edgeSamples.some((track) => track[0] > 0 && track[0] < 255), `the narrow outer contour should remain antialiased (got ${edgeSamples.map((track) => track[0])}; source ${Array.from({ length: 17 }, (_, offset) => sourceAlphaAt(0, offset, 25))})`);
    assert.ok(edgeSamples.every((track) => track.every((value) => value === track[0])), `the static edge must not shimmer between neighboring frames (got ${edgeSamples.map((track) => track.join("/"))})`);
    const spikeTrack = Array.from({ length: 7 }, (_, frameIndex) => alphaAt(frameIndex, 7, 25));
    assert.ok(spikeTrack.every((value) => value === 0), `the single-frame tooth must not create a moving outline spike (got ${spikeTrack})`);
  } catch (error) {
    if (/spawn|ffmpeg|ENOENT|not found/i.test(error.message)) return t.skip("ffmpeg VP9 alpha support is unavailable in this environment");
    throw error;
  }
});

test("motion-gated seed median keeps frame count and follows the current moving object", async (t) => {
  const tempDir = mkdtempSync(join(tmpdir(), "lcb-outline-motion-median-"));
  t.after(() => rmSync(tempDir, { recursive: true, force: true }));
  const frameDir = join(tempDir, "frames");
  mkdirSync(frameDir);
  const inputPath = join(tempDir, "source.webm");
  const outputPath = join(tempDir, "outlined.webm");
  const width = 64; const height = 64;
  const noisyEdge = [248, 252, 249, 251, 248];
  for (let frameIndex = 0; frameIndex < noisyEdge.length; frameIndex += 1) {
    const frame = new PNG({ width, height });
    for (let y = 20; y <= 43; y += 1) for (let x = 20; x <= 43; x += 1) {
      frame.data.set([45, 70, 90, 255], (y * width + x) * 4);
    }
    frame.data.set([45, 70, 90, noisyEdge[frameIndex]], (30 * width + 19) * 4);
    const movingX = 45 + frameIndex * 2;
    for (let y = 8; y <= 11; y += 1) for (let x = movingX; x <= movingX + 2; x += 1) {
      frame.data.set([45, 70, 90, 255], (y * width + x) * 4);
    }
    writeFileSync(join(frameDir, `frame-${String(frameIndex + 1).padStart(2, "0")}.png`), PNG.sync.write(frame));
  }
  try {
    execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-framerate", "8", "-i", join(frameDir, "frame-%02d.png"), "-frames:v", "5", "-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p", "-auto-alt-ref", "0", "-lossless", "1", "-metadata:s:v:0", "alpha_mode=1", inputPath]);
    await processAsset(inputPath, outputPath, {
      radius: 1,
      preserveSourcePixels: true,
      alphaCutoff: 225,
      temporalMaskMode: "motion-gated-median",
      distanceOnly: true,
      lossless: true,
    });
    const decoded = execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-c:v", "libvpx-vp9", "-i", outputPath, "-f", "rawvideo", "-pix_fmt", "rgba", "pipe:1"], { maxBuffer: 2 * 1024 * 1024 });
    const frameBytes = width * height * 4;
    assert.equal(decoded.length / frameBytes, 5, "the five-frame window must preserve the source frame count");
    const alphaAt = (frameIndex, x, y) => decoded[frameIndex * frameBytes + (y * width + x) * 4 + 3];
    assert.deepEqual(Array.from({ length: 5 }, (_, frame) => alphaAt(frame, 18, 30)), [0, 0, 0, 0, 0], "two near-threshold seed spikes do not shimmer outside the static edge");
    assert.ok(alphaAt(2, 49, 9) > 0, "the moving object is present at its current-frame position");
    assert.equal(alphaAt(2, 45, 9), 0, "the moving object leaves no previous-position trail");
    assert.ok(alphaAt(2, 52, 9) > 0, "the motion-gated pure-distance path writes an outline outside the current silhouette");
  } catch (error) {
    if (/spawn|ffmpeg|ENOENT|not found/i.test(error.message)) return t.skip("ffmpeg VP9 alpha support is unavailable in this environment");
    throw error;
  }
});

test("motion-gated hole consensus removes alpha-cutoff flicker without fixing the cavity to a location", async (t) => {
  const tempDir = mkdtempSync(join(tmpdir(), "lcb-outline-hole-consensus-"));
  t.after(() => rmSync(tempDir, { recursive: true, force: true }));
  const frameDir = join(tempDir, "frames");
  mkdirSync(frameDir);
  const inputPath = join(tempDir, "source.webm");
  const outputPath = join(tempDir, "outlined.webm");
  const width = 64; const height = 64;
  for (let frameIndex = 0; frameIndex < 5; frameIndex += 1) {
    const frame = new PNG({ width, height });
    for (let y = 10; y <= 53; y += 1) for (let x = 10; x <= 53; x += 1) {
      frame.data.set([50, 70, 90, 255], (y * width + x) * 4);
    }
    for (let y = 30; y <= 43; y += 1) for (let x = 25; x <= 38; x += 1) {
      frame.data[(y * width + x) * 4 + 3] = 0;
    }
    if ([1, 3].includes(frameIndex)) frame.data[(36 * width + 25) * 4 + 3] = 24;
    writeFileSync(join(frameDir, `frame-${String(frameIndex + 1).padStart(2, "0")}.png`), PNG.sync.write(frame));
  }
  try {
    execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-framerate", "8", "-i", join(frameDir, "frame-%02d.png"), "-frames:v", "5", "-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p", "-auto-alt-ref", "0", "-lossless", "1", "-metadata:s:v:0", "alpha_mode=1", inputPath]);
    await processAsset(inputPath, outputPath, {
      radius: 1,
      distanceOnly: true,
      lossless: true,
      seedMode: "outer-contour-boundary",
      darkContourOptions: { darkAlpha: 96, darkLuma: 112, closeGaps: true, includeOpaqueBarrier: true, darkBoundaryOnly: true },
      temporalMaskMode: "motion-gated-state",
      preservePersistentGaps: true,
      persistentGapOptions: { maximumAlpha: 16, minimumPresence: 3 },
      includeTransparentHoles: true,
      interiorHoleAlphaMaximum: 16,
      interiorHoleUsePersistentMask: false,
      interiorHoleTemporalMode: "motion-gated-median",
      interiorHoleRadius: 2,
      interiorHoleDrawOptions: { closeRegionGaps: true },
    });
    const decoded = execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-c:v", "libvpx-vp9", "-i", outputPath, "-f", "rawvideo", "-pix_fmt", "rgba", "pipe:1"], { maxBuffer: 2 * 1024 * 1024 });
    const frameBytes = width * height * 4;
    assert.equal(decoded.length / frameBytes, 5, "hole consensus preserves the source frame count");
    const pixelOffset = (36 * width + 25) * 4;
    for (let frameIndex = 0; frameIndex < 5; frameIndex += 1) {
      const rimPixel = decoded.slice(frameIndex * frameBytes + pixelOffset, frameIndex * frameBytes + pixelOffset + 4);
      assert.equal(rimPixel[3], 255, "transient alpha values do not break the stable inner rim");
      assert.ok(rimPixel[0] >= 240 && rimPixel[1] >= 240 && rimPixel[2] >= 240, "the codec preserves the white interior band within its lossy color tolerance");
    }
    assert.equal(decoded[2 * frameBytes + (36 * width + 24) * 4 + 3], 255, "the surrounding opaque subject stays untouched");
  } catch (error) {
    if (/spawn|ffmpeg|ENOENT|not found/i.test(error.message)) return t.skip("ffmpeg VP9 alpha support is unavailable in this environment");
    throw error;
  }
});

test("region-boundary inner outline follows loop topology without carrying a closed-loop after-image", async (t) => {
  const tempDir = mkdtempSync(join(tmpdir(), "lcb-outline-loop-topology-"));
  t.after(() => rmSync(tempDir, { recursive: true, force: true }));
  const frameDir = join(tempDir, "frames");
  mkdirSync(frameDir);
  const inputPath = join(tempDir, "source.webm");
  const outputPath = join(tempDir, "outlined.webm");
  const width = 64; const height = 64;
  for (let frameIndex = 0; frameIndex < 5; frameIndex += 1) {
    const frame = new PNG({ width, height });
    const setOpaque = (x, y) => frame.data.set([50, 70, 90, 255], (y * width + x) * 4);
    for (let coordinate = 20; coordinate <= 43; coordinate += 1) {
      setOpaque(coordinate, 20); setOpaque(coordinate, 43);
      setOpaque(20, coordinate); setOpaque(43, coordinate);
    }
    if ([2, 3].includes(frameIndex)) {
      for (let y = 21; y <= 42; y += 1) for (let x = 21; x <= 42; x += 1) setOpaque(x, y);
    }
    if (frameIndex === 4) frame.data[(31 * width + 20) * 4 + 3] = 0;
    writeFileSync(join(frameDir, `frame-${String(frameIndex + 1).padStart(2, "0")}.png`), PNG.sync.write(frame));
  }
  try {
    execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-framerate", "8", "-i", join(frameDir, "frame-%02d.png"), "-frames:v", "5", "-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p", "-auto-alt-ref", "0", "-lossless", "1", "-metadata:s:v:0", "alpha_mode=1", inputPath]);
    await processAsset(inputPath, outputPath, {
      radius: 1,
      lossless: true,
      distanceOnly: true,
      seedMode: "outer-contour-boundary",
      temporalMaskMode: "motion-gated-state",
      preservePersistentGaps: true,
      persistentGapOptions: { maximumAlpha: 16, minimumPresence: 3 },
      includeTransparentHoles: true,
      interiorHoleAlphaMaximum: 16,
      interiorHoleCloseGaps: false,
      interiorHoleUsePersistentMask: false,
      interiorHoleRadius: 1,
      interiorHoleOutlineMode: "region-boundary",
      interiorHoleDrawOptions: { closeRegionGaps: false, opaqueAlphaGuard: 250 },
    });
    const decoded = execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-c:v", "libvpx-vp9", "-i", outputPath, "-f", "rawvideo", "-pix_fmt", "rgba", "pipe:1"], { maxBuffer: 2 * 1024 * 1024 });
    const frameBytes = width * height * 4;
    const pixelAt = (frameIndex, x, y) => [...decoded.slice(frameIndex * frameBytes + (y * width + x) * 4, frameIndex * frameBytes + (y * width + x) * 4 + 4)];
    assert.ok(pixelAt(0, 21, 32).every((value, index) => index === 3 ? value === 255 : value >= 245), "a truly closed loop gets a complete inward rim");
    const filledLoopPixel = pixelAt(2, 21, 32);
    assert.equal(filledLoopPixel[3], 255, "when the loop fills, the source pixel remains fully opaque");
    assert.ok(filledLoopPixel.slice(0, 3).every((value, index) => Math.abs(value - [50, 70, 90][index]) <= 4), "lossy VP9 may shift source RGB slightly, but the inner rim must not whiten the filled pixel");
    assert.equal(pixelAt(4, 32, 32)[3], 0, "an open loop connected to the exterior does not retain an interior-hole rim deep inside the opening");
  } catch (error) {
    if (/spawn|ffmpeg|ENOENT|not found/i.test(error.message)) return t.skip("ffmpeg VP9 alpha support is unavailable in this environment");
    throw error;
  }
});

test("motion-gated inner rim follows a closing loop and clears after the cavity fills or opens", async (t) => {
  const tempDir = mkdtempSync(join(tmpdir(), "lcb-outline-loop-motion-consensus-"));
  t.after(() => rmSync(tempDir, { recursive: true, force: true }));
  const frameDir = join(tempDir, "frames");
  mkdirSync(frameDir);
  const inputPath = join(tempDir, "source.webm");
  const outputPath = join(tempDir, "outlined.webm");
  const width = 64; const height = 64;
  for (let frameIndex = 0; frameIndex < 5; frameIndex += 1) {
    const frame = new PNG({ width, height });
    const setOpaque = (x, y) => frame.data.set([50, 70, 90, 255], (y * width + x) * 4);
    for (let coordinate = 20; coordinate <= 43; coordinate += 1) {
      setOpaque(coordinate, 20); setOpaque(coordinate, 43);
      setOpaque(20, coordinate); setOpaque(43, coordinate);
    }
    if ([2, 3].includes(frameIndex)) {
      for (let y = 21; y <= 42; y += 1) for (let x = 21; x <= 42; x += 1) setOpaque(x, y);
    }
    if (frameIndex === 4) frame.data[(31 * width + 20) * 4 + 3] = 0;
    writeFileSync(join(frameDir, `frame-${String(frameIndex + 1).padStart(2, "0")}.png`), PNG.sync.write(frame));
  }
  try {
    execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-framerate", "8", "-i", join(frameDir, "frame-%02d.png"), "-frames:v", "5", "-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p", "-auto-alt-ref", "0", "-lossless", "1", "-metadata:s:v:0", "alpha_mode=1", inputPath]);
    await processAsset(inputPath, outputPath, {
      radius: 1,
      lossless: true,
      alphaCutoff: 225,
      alphaCutoffMode: "outside-black-contour",
      seedMode: "outer-contour-boundary",
      darkContourOptions: { darkAlpha: 96, darkLuma: 112, closeGaps: true, includeOpaqueBarrier: true, darkBoundaryOnly: true },
      temporalMaskMode: "motion-gated-state",
      preservePersistentGaps: true,
      persistentGapOptions: { maximumAlpha: 16, minimumPresence: 3 },
      includeTransparentHoles: true,
      interiorHoleAlphaMaximum: 16,
      interiorHoleUsePersistentMask: false,
      interiorHoleCloseGaps: false,
      interiorHoleTemporalMode: "motion-gated-median",
      interiorHoleTemporalOptions: { backgroundThreshold: 16, foregroundThreshold: 250, motionRadius: 3, maxMotionPixels: 8, minimumPresence: 3 },
      interiorHoleRadius: 1,
      interiorHoleDrawOptions: { closeRegionGaps: false, opaqueAlphaGuard: 250 },
      distanceOnly: true,
    });
    const decoded = execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-c:v", "libvpx-vp9", "-i", outputPath, "-f", "rawvideo", "-pix_fmt", "rgba", "pipe:1"], { maxBuffer: 2 * 1024 * 1024 });
    const frameBytes = width * height * 4;
    const alphaAt = (frameIndex, x, y) => decoded[frameIndex * frameBytes + (y * width + x) * 4 + 3];
    assert.ok(alphaAt(0, 21, 32) >= 250, "a stable closed cavity receives its inner rim");
    assert.equal(alphaAt(2, 21, 32), 255, "when the cavity fills, the source silhouette remains opaque");
    assert.equal(alphaAt(4, 32, 32), 0, "after an opening reaches the exterior, no old inner rim is left deep in the cavity");
  } catch (error) {
    if (/spawn|ffmpeg|ENOENT|not found/i.test(error.message)) return t.skip("ffmpeg VP9 alpha support is unavailable in this environment");
    throw error;
  }
});

test("optional static seed region locks only a persistent contour inside its ROI", async (t) => {
  const tempDir = mkdtempSync(join(tmpdir(), "lcb-outline-static-region-"));
  t.after(() => rmSync(tempDir, { recursive: true, force: true }));
  const frameDir = join(tempDir, "frames");
  mkdirSync(frameDir);
  const inputPath = join(tempDir, "source.webm");
  const outputPath = join(tempDir, "outlined.webm");
  const width = 64;
  const height = 64;
  for (let frameIndex = 0; frameIndex < 5; frameIndex += 1) {
    const frame = new PNG({ width, height });
    const set = (x, y) => frame.data.set([45, 70, 90, 255], (y * width + x) * 4);
    for (let y = 20; y <= 43; y += 1) for (let x = 28; x <= 39; x += 1) set(x, y);
    if (frameIndex !== 2) for (let x = 24; x <= 27; x += 1) set(x, 40);
    writeFileSync(join(frameDir, `frame-${String(frameIndex + 1).padStart(2, "0")}.png`), PNG.sync.write(frame));
  }
  try {
    execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-framerate", "8", "-i", join(frameDir, "frame-%02d.png"), "-frames:v", "5", "-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p", "-auto-alt-ref", "0", "-lossless", "1", "-metadata:s:v:0", "alpha_mode=1", inputPath]);
    await processAsset(inputPath, outputPath, {
      radius: 2,
      feather: 1,
      temporalMode: "endpoint-consensus",
      lossless: true,
      staticSeedRegion: { x: 22, y: 36, width: 10, height: 10, minimumPresence: 0.8 },
    });
    const decoded = execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-c:v", "libvpx-vp9", "-i", outputPath, "-f", "rawvideo", "-pix_fmt", "rgba", "pipe:1"], { maxBuffer: 2 * 1024 * 1024 });
    const frameBytes = width * height * 4;
    assert.equal(decoded.length / frameBytes, 5, "the lock must keep all input frames");
    const alphaAt = (frameIndex, x, y) => decoded[frameIndex * frameBytes + (y * width + x) * 4 + 3];
    assert.deepEqual(Array.from({ length: 5 }, (_, index) => alphaAt(index, 22, 40)), [255, 255, 255, 255, 255], "the 4/5-present stationary contour should lock consistently inside the ROI");
    assert.equal(alphaAt(2, 22, 18), 0, "the ROI lock must not affect an unrelated moving area");
  } catch (error) {
    if (/spawn|ffmpeg|ENOENT|not found/i.test(error.message)) return t.skip("ffmpeg VP9 alpha support is unavailable in this environment");
    throw error;
  }
});

test("multiple narrow static seed regions lock disconnected stationary contour segments", async (t) => {
  const tempDir = mkdtempSync(join(tmpdir(), "lcb-outline-static-regions-"));
  t.after(() => rmSync(tempDir, { recursive: true, force: true }));
  const frameDir = join(tempDir, "frames");
  mkdirSync(frameDir);
  const inputPath = join(tempDir, "source.webm");
  const outputPath = join(tempDir, "outlined.webm");
  const width = 64;
  const height = 64;
  for (let frameIndex = 0; frameIndex < 5; frameIndex += 1) {
    const frame = new PNG({ width, height });
    const set = (x, y) => frame.data.set([45, 70, 90, 255], (y * width + x) * 4);
    for (let y = 20; y <= 43; y += 1) for (let x = 10; x <= 31; x += 1) set(x, y);
    if (frameIndex !== 2) {
      set(8, 31);
      set(9, 31);
      set(33, 31);
      set(34, 31);
    }
    writeFileSync(join(frameDir, `frame-${String(frameIndex + 1).padStart(2, "0")}.png`), PNG.sync.write(frame));
  }
  try {
    execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-framerate", "8", "-i", join(frameDir, "frame-%02d.png"), "-frames:v", "5", "-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p", "-auto-alt-ref", "0", "-lossless", "1", "-metadata:s:v:0", "alpha_mode=1", inputPath]);
    await processAsset(inputPath, outputPath, {
      radius: 2,
      feather: 1,
      temporalMode: "endpoint-consensus",
      lossless: true,
      staticSeedRegions: [
        { x: 8, y: 31, width: 2, height: 1, minimumPresence: 0.8 },
        { x: 33, y: 31, width: 2, height: 1, minimumPresence: 0.8 },
      ],
    });
    const decoded = execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-c:v", "libvpx-vp9", "-i", outputPath, "-f", "rawvideo", "-pix_fmt", "rgba", "pipe:1"], { maxBuffer: 2 * 1024 * 1024 });
    const frameBytes = width * height * 4;
    const alphaAt = (frameIndex, x, y) => decoded[frameIndex * frameBytes + (y * width + x) * 4 + 3];
    assert.ok(alphaAt(2, 7, 31) > 0, "the first 4/5-present line segment should preserve its exterior outline on the dropout frame");
    assert.ok(alphaAt(2, 32, 31) > 0, "the second disjoint ROI should be locked independently");
    assert.equal(alphaAt(2, 37, 31), 0, "the lock must not spread beyond its configured line ROIs");
  } catch (error) {
    if (/spawn|ffmpeg|ENOENT|not found/i.test(error.message)) return t.skip("ffmpeg VP9 alpha support is unavailable in this environment");
    throw error;
  }
});

test("the default hound animations are preprocessed and operator loops restart", () => {
  const manifest = JSON.parse(readFileSync(new URL("../config/assets.json", import.meta.url), "utf8"));
  assert.match(manifest.assetRevision, /^\d{8}-.+$/, "processed assets must carry a dated cache revision");
  for (const animation of Object.values(manifest.enemies.proto.animations)) {
    if (!animation.path.endsWith(".webm") || animation.path.endsWith("/default.webm")) continue;
    assert.equal(animation.outlineProcessed, true, `${animation.path} should be marked as preprocessed`);
    assert.match(animation.path, /_outlined_\d+[a-z]?\.webm$/);
    assert.ok(existsSync(new URL(`../assets/${animation.path}`, import.meta.url)), `${animation.path} must exist for the refreshed app to load`);
  }
  const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
  assert.match(app, /Boolean\(targetAsset\?\.loop \|\| state\.operatorAnimation === "relax"\)/, "the operator video element must honor animation loop metadata");
  assert.match(app, /video\.loop = true;[\s\S]*video\.currentTime = 0;[\s\S]*video\.play\?\.\(\)/, "sit and sleep clips must restart if an embedded WebM reaches ended");
});

test("the default operator library contains the slimmed 4 built-in operators and all outlined actions", () => {
  const manifest = JSON.parse(readFileSync(new URL("../config/assets.json", import.meta.url), "utf8"));
  assert.equal(Object.keys(manifest.operators).length, 4);
  const skins = ["丰川祥子_旋律的主人", "华法琳_悠然假日_hd31"];
  for (const id of skins) {
    const operator = manifest.operators[id];
    assert.ok(operator, `${id} is available`);
    assert.equal(operator.characterName, id.split("_")[0]);
    assert.ok(operator.skinName);
    assert.deepEqual(Object.keys(operator.animations).sort(), ["interact", "move", "relax", "sit", "sleep", "special"]);
    for (const [slot, animation] of Object.entries(operator.animations)) {
      assert.equal(animation.outlineProcessed, true, `${id}/${slot} should be outlined`);
      assert.match(animation.path, /_outlined_20261129\.webm$/);
      assert.ok(existsSync(new URL(`../assets/${animation.path}`, import.meta.url)));
      if (["relax", "sit", "sleep"].includes(slot)) assert.equal(animation.loop, true);
    }
  }
  const clemenca = manifest.operators["克莱门莎_默认"];
  assert.ok(clemenca, "克莱门莎_默认 is available");
  assert.deepEqual(Object.keys(clemenca.animations).sort(), ["interact", "move", "relax", "sit", "sleep"]);
  for (const [slot, animation] of Object.entries(clemenca.animations)) {
    assert.equal(animation.outlineProcessed, true, `克莱门莎_默认/${slot} should be outlined`);
    assert.ok(existsSync(new URL(`../assets/${animation.path}`, import.meta.url)));
  }
  const wolfpack = manifest.operators["wolfpack-siracusa"];
  assert.deepEqual(Object.keys(wolfpack.animations).sort(), ["attack", "idle_1", "stun"]);
  for (const [slot, animation] of Object.entries(wolfpack.animations)) {
    assert.ok(existsSync(new URL(`../assets/${animation.path}`, import.meta.url)));
    assert.equal(Boolean(animation.loop), slot === "idle_1");
    assert.equal(Boolean(animation.randomIdle), slot !== "idle_1");
  }
});

test("opaque-core batch supports safe, resumable full-library and selected processing", () => {
  const batch = readFileSync(new URL("../tools/process-actor-outlines-259.mjs", import.meta.url), "utf8");
  assert.match(batch, /\["operators", "enemies"\]/);
  assert.match(batch, /\["animations", "unitAnimations", "partnerAnimations"\]/);
  assert.match(batch, /uniformDistanceAlphaThreshold: 250/);
  assert.match(batch, /uniformDistanceMinimumComponentArea: 32/);
  assert.match(batch, /--apply-selected/);
  assert.match(batch, /--reuse-existing/);
});

test("actor outline batches partition work and update the manifest only after all child processes succeed", () => {
  const batch = readFileSync(new URL("../tools/process-actor-outlines-281.mjs", import.meta.url), "utf8");
  assert.match(batch, /--process-workers=/);
  assert.match(batch, /jobs\.forEach\(\(job, index\) => partitions\[index % partitions\.length\]\.push\(job\)\)/);
  assert.match(batch, /"--reuse-existing"/);
  assert.match(batch, /const failures = results\.filter\(\(result\) => result\.code !== 0\)/);
  assert.match(batch, /if \(failures\.length\)[\s\S]*素材清单未更新/);
  assert.match(batch, /connectedAlphaSupport: version === "282"/);
  assert.match(batch, /writeFileSync\(manifestPath/);
});
