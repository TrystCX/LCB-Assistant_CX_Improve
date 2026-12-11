#!/usr/bin/env node
/**
 * 零 Token 自动抓取 PRTS 干员基建 Spine 模型、本地离线透明渲染、
 * 生成 10px 稳定白色描边 WebM，并打包为 <昵称>.zip 角色素材包。
 *
 * 用法：
 *   node tools/operator-packager/fetch-and-pack-operators.mjs 银灰 艾雅法拉
 *   node tools/operator-packager/fetch-and-pack-operators.mjs --list "path/to/名单.txt" --out "path/to/角色素材包"
 *   支持 指定皮肤语法：干员名:皮肤名   例如：银灰:约克的寒风
 */
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import puppeteer from "puppeteer-core";
import { createZip } from "./zip-util.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "../..");
const VENDOR_SPINE_JS = path.join(__dirname, "vendor", "spine-webgl.js");
const CACHE_PATH = path.join(__dirname, "char-id-cache.json");
const DEFAULT_OUT_DIR = path.resolve(PROJECT_ROOT, "..", "LCBAssistant-EXE", "角色素材包");

const require = createRequire(import.meta.url);

function resolveFfmpegPath() {
  if (process.env.FFMPEG_PATH && fs.existsSync(process.env.FFMPEG_PATH)) {
    return process.env.FFMPEG_PATH;
  }
  const prodCandidate = path.join(PROJECT_ROOT, "node_modules", "ffmpeg-static", "ffmpeg.exe");
  if (fs.existsSync(prodCandidate)) return prodCandidate;
  try {
    const pkgPath = require("ffmpeg-static");
    if (pkgPath && fs.existsSync(pkgPath)) return pkgPath;
  } catch {
    // Fallback to PATH
  }
  return "ffmpeg";
}

function resolveBrowserPath() {
  const candidates = [
    process.env.LCB_BROWSER_PATH,
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  ].filter(Boolean);
  const found = candidates.find((p) => fs.existsSync(p));
  if (!found) {
    throw new Error("未找到可用的 Edge 或 Chrome 浏览器，请设置 LCB_BROWSER_PATH 环境变量。");
  }
  return found;
}

function parseArgs(argv) {
  const options = {
    targets: [],
    listFile: null,
    outDir: DEFAULT_OUT_DIR,
    fps: 30,
    size: 384,
    radius: 10,
    force: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--list" && argv[i + 1]) {
      options.listFile = argv[++i];
    } else if (arg === "--out" && argv[i + 1]) {
      options.outDir = argv[++i];
    } else if (arg === "--fps" && argv[i + 1]) {
      options.fps = Math.max(15, Math.min(60, Number(argv[++i]) || 30));
    } else if (arg === "--size" && argv[i + 1]) {
      options.size = Math.max(192, Math.min(768, Number(argv[++i]) || 384));
    } else if (arg === "--radius" && argv[i + 1]) {
      options.radius = Math.max(1, Math.min(16, Number(argv[++i]) || 10));
    } else if (arg === "--force" || arg === "-f") {
      options.force = true;
    } else if (!arg.startsWith("-")) {
      options.targets.push(arg);
    }
  }
  if (options.listFile) {
    const resolved = path.resolve(options.listFile);
    if (!fs.existsSync(resolved)) {
      throw new Error(`名单文件不存在：${resolved}`);
    }
    const raw = fs.readFileSync(resolved, "utf8").replace(/^\uFEFF/, "");
    for (const line of raw.split(/\r?\n/)) {
      const cleaned = line.replace(/#.*$/, "").trim();
      if (!cleaned) continue;
      for (const token of cleaned.split(/[\s,，]+/)) {
        const trimmed = token.trim();
        if (trimmed) options.targets.push(trimmed);
      }
    }
  }
  const unique = [];
  const seen = new Set();
  for (const rawTarget of options.targets) {
    const [namePart, skinPart] = rawTarget.split(/[:：]/, 2).map((s) => (s || "").trim());
    if (!namePart) continue;
    const skinName = skinPart || "默认";
    const key = `${namePart}::${skinName}`;
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push({ characterName: namePart, skinName });
  }
  return { ...options, entries: unique };
}

function loadCharIdCache() {
  try {
    if (fs.existsSync(CACHE_PATH)) {
      return JSON.parse(fs.readFileSync(CACHE_PATH, "utf8")) || {};
    }
  } catch {
    // Ignore corrupt cache and rebuild
  }
  return {};
}

function saveCharIdCache(cache) {
  fs.mkdirSync(path.dirname(CACHE_PATH), { recursive: true });
  fs.writeFileSync(CACHE_PATH, JSON.stringify(cache, null, 2) + "\n", "utf8");
}

async function fetchJsonWithRetry(url, attempts = 3) {
  let lastErr;
  for (let i = 0; i < attempts; i += 1) {
    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          "Referer": "https://prts.wiki/",
        },
        signal: AbortSignal.timeout(20000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} (${url})`);
      return await res.json();
    } catch (err) {
      lastErr = err;
      if (i < attempts - 1) await new Promise((r) => setTimeout(r, 800 * (i + 1)));
    }
  }
  throw lastErr;
}

async function fetchBufferWithRetry(url, attempts = 3) {
  let lastErr;
  for (let i = 0; i < attempts; i += 1) {
    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          "Referer": "https://prts.wiki/",
        },
        signal: AbortSignal.timeout(30000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} (${url})`);
      return Buffer.from(await res.arrayBuffer());
    } catch (err) {
      lastErr = err;
      if (i < attempts - 1) await new Promise((r) => setTimeout(r, 800 * (i + 1)));
    }
  }
  throw lastErr;
}

async function lookupCharId(browser, characterName, cache) {
  if (cache[characterName]) return cache[characterName];
  const page = await browser.newPage();
  try {
    const url = `https://prts.wiki/w/${encodeURIComponent(characterName)}`;
    const resp = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
    if (!resp || resp.status() >= 400) {
      throw new Error(`PRTS 页面访问失败 (HTTP ${resp?.status() ?? "?"})，请确认干员名称是否正确：${characterName}`);
    }
    const charId = await page.evaluate(() => {
      const spineRoot = document.querySelector("#spine-root[data-id]");
      if (spineRoot?.getAttribute("data-id")) return spineRoot.getAttribute("data-id");
      const m = document.body?.innerHTML?.match(/char_\d+_[a-z0-9_]+/i);
      return m ? m[0] : null;
    });
    if (!charId) {
      throw new Error(`在 PRTS 页面未找到基建/Spine 模型标识：${characterName}`);
    }
    cache[characterName] = charId;
    saveCharIdCache(cache);
    return charId;
  } finally {
    await page.close();
  }
}

function selectSkinModel(meta, requestedSkin) {
  const skins = meta?.skin || {};
  const skinKeys = Object.keys(skins);
  if (!skinKeys.length) {
    throw new Error("meta.json 中未包含任何皮肤条目");
  }
  let matchedKey = skinKeys.find((k) => k === requestedSkin);
  if (!matchedKey) {
    const normReq = requestedSkin.toLowerCase().replace(/\s+/g, "");
    matchedKey = skinKeys.find((k) => k.toLowerCase().replace(/\s+/g, "").includes(normReq));
  }
  if (!matchedKey) {
    throw new Error(`未找到皮肤「${requestedSkin}」，可用皮肤：${skinKeys.join(" / ")}`);
  }
  const modelMap = skins[matchedKey] || {};
  const viewKey = modelMap["基建"] ? "基建" : modelMap["正面"] ? "正面" : Object.keys(modelMap)[0];
  const entry = modelMap[viewKey];
  if (!entry?.file) {
    throw new Error(`皮肤「${matchedKey}」下缺少模型文件路径`);
  }
  return { resolvedSkin: matchedKey, viewKey, fileRel: entry.file, subSkin: entry.skin || null };
}

function selectTargetAnimations(animationNames) {
  const byLower = new Map();
  for (const name of animationNames) {
    byLower.set(name.toLowerCase(), name);
  }
  const skip = (name) => /^(?:[abclr]_)?(?:start|die|death)(?:_|$)/i.test(name);
  const preferredOrder = ["relax", "idle", "move", "interact", "sit", "sleep", "special"];
  const selected = [];
  for (const key of preferredOrder) {
    if (key === "idle" && byLower.has("relax")) continue;
    const hit = byLower.get(key);
    if (hit && !skip(hit)) selected.push(hit);
  }
  if (!selected.length) {
    for (const name of animationNames) {
      if (!skip(name) && name.toLowerCase() !== "default") {
        selected.push(name);
      }
    }
  }
  return selected;
}

function formatActionFileLabel(animName) {
  const lower = String(animName).trim().toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

function sanitizeFilenameSegment(value) {
  return String(value || "").replace(/[\\/:*?"<>|]+/g, "_").trim();
}

async function encodePngStreamToWebm(ffmpegExe, fps, outputPath, writeFrames) {
  const args = [
    "-hide_banner",
    "-v", "error",
    "-f", "image2pipe",
    "-vcodec", "png",
    "-framerate", String(fps),
    "-i", "pipe:0",
    "-c:v", "libvpx-vp9",
    "-pix_fmt", "yuva420p",
    "-b:v", "0",
    "-crf", "24",
    "-auto-alt-ref", "0",
    "-row-mt", "1",
    "-y",
    outputPath,
  ];
  const child = spawn(ffmpegExe, args, {
    stdio: ["pipe", "ignore", "pipe"],
    windowsHide: true,
  });
  let stderr = "";
  child.stderr.on("data", (chunk) => { stderr += chunk.toString(); });
  const done = once(child, "close");

  await writeFrames(async (pngBuf) => {
    if (!child.stdin.write(pngBuf)) {
      await once(child.stdin, "drain");
    }
  });
  child.stdin.end();
  const [code] = await done;
  if (code !== 0) {
    throw new Error(`ffmpeg 编码失败 (${code}): ${stderr.slice(-500)}`);
  }
}

async function downloadSpineBundle(meta, fileRel, bundleDir) {
  fs.mkdirSync(bundleDir, { recursive: true });
  const prefix = meta.prefix.endsWith("/") ? meta.prefix : `${meta.prefix}/`;
  const baseUrl = new URL(fileRel, prefix).href;
  const skelBuf = await fetchBufferWithRetry(`${baseUrl}.skel`);
  const atlasBuf = await fetchBufferWithRetry(`${baseUrl}.atlas`);
  fs.writeFileSync(path.join(bundleDir, "model.skel"), skelBuf);
  fs.writeFileSync(path.join(bundleDir, "model.atlas"), atlasBuf);

      const atlasText = atlasBuf.toString("utf8");
      // PRTS 明日方舟基建 Spine 默认使用 PMA（除非 .atlas 显式写 pma: false）
      const pmaFalse = /^\s*pma:\s*false\s*$/im.test(atlasText);
      const isPma = !pmaFalse;
  const atlasDirUrl = baseUrl.slice(0, baseUrl.lastIndexOf("/") + 1);
  const pngMatches = [...atlasText.matchAll(/^([^\s:]+\.png)\s*$/gm)].map((m) => m[1]);
  const uniquePngs = [...new Set(pngMatches)];
  if (!uniquePngs.length) {
    throw new Error("Spine .atlas 中未解析到贴图文件");
  }
  for (const pngName of uniquePngs) {
    const pngUrl = new URL(encodeURI(pngName), atlasDirUrl).href;
    const pngBuf = await fetchBufferWithRetry(pngUrl);
    const localPngPath = path.join(bundleDir, pngName);
    fs.mkdirSync(path.dirname(localPngPath), { recursive: true });
    fs.writeFileSync(localPngPath, pngBuf);
  }
  return { isPma };
}

function startLocalAssetServer(staticRoot) {
  return new Promise((resolveServer, rejectServer) => {
    const srv = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || "/").split("?")[0]).replace(/^\/+/, "");
      if (urlPath === "render.html") {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end("<!doctype html><html><body style='margin:0;background:transparent;'></body></html>");
        return;
      }
      if (urlPath === "vendor/spine-webgl.js") {
        res.writeHead(200, { "Content-Type": "text/javascript; charset=utf-8" });
        fs.createReadStream(VENDOR_SPINE_JS).pipe(res);
        return;
      }
      const resolved = path.resolve(staticRoot, urlPath);
      if (!resolved.startsWith(`${path.resolve(staticRoot)}${path.sep}`) || !fs.existsSync(resolved)) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      const ext = path.extname(resolved).toLowerCase();
      const mime = ext === ".png" ? "image/png" : "application/octet-stream";
      res.writeHead(200, { "Content-Type": mime });
      fs.createReadStream(resolved).pipe(res);
    });
    srv.once("error", rejectServer);
    srv.listen(0, "127.0.0.1", () => {
      const addr = srv.address();
      resolveServer({ server: srv, port: addr.port });
    });
  });
}

async function renderOperatorBundle({ browser, port, modelSubPath, subSkin, fps, size, isPma, ffmpegExe, processor, radius, workDir, characterName, skinName }) {
  const page = await browser.newPage();
  try {
    await page.setViewport({ width: size, height: size, deviceScaleFactor: 1 });
    await page.goto(`http://127.0.0.1:${port}/render.html`, { waitUntil: "domcontentloaded" });
    await page.addScriptTag({ url: `http://127.0.0.1:${port}/vendor/spine-webgl.js` });

    const animPlan = await page.evaluate(async ({ basePath, canvasSize, targetSkin, fpsVal, pmaFlag }) => {
      const canvas = document.createElement("canvas");
      canvas.width = canvasSize;
      canvas.height = canvasSize;
      document.body.appendChild(canvas);

      const gl = canvas.getContext("webgl", {
        alpha: true,
        premultipliedAlpha: true,
        preserveDrawingBuffer: true,
        antialias: true,
      });
      if (!gl) throw new Error("无法创建 WebGL 上下文");

      const scene = new spine.webgl.SceneRenderer(canvas, gl);
      const mgr = new spine.webgl.AssetManager(gl, basePath);
      await Promise.all([
        new Promise((ok, fail) => mgr.loadBinary("model.skel", ok, fail)),
        new Promise((ok, fail) => mgr.loadTextureAtlas("model.atlas", ok, fail)),
      ]);
      const bytes = mgr.get("model.skel");
      const atlas = mgr.get("model.atlas");
      const loader = new spine.AtlasAttachmentLoader(atlas);
      const data = bytes[0] === 123
        ? new spine.SkeletonJson(loader).readSkeletonData(JSON.parse(new TextDecoder().decode(bytes)))
        : new spine.SkeletonBinary(loader).readSkeletonData(bytes);

      const skel = new spine.Skeleton(data);
      if (targetSkin && data.findSkin(targetSkin)) {
        skel.setSkinByName(targetSkin);
        skel.setSlotsToSetupPose();
      }
      const pma = Boolean(pmaFlag || (atlas.pages && atlas.pages[0] && atlas.pages[0].pma));

      function pose(anim, frameIdx) {
        skel.setToSetupPose();
        anim.apply(skel, 0, frameIdx / fpsVal, false, [], 1, spine.MixBlend.replace, spine.MixDirection.mixIn);
        skel.updateWorldTransform();
      }

      window.__lcbMeasureAndSetCamera = (selectedNames) => {
        let left = Infinity;
        let right = -Infinity;
        let bottom = Infinity;
        let top = -Infinity;
        const off = new spine.Vector2();
        const sizeVec = new spine.Vector2();
        const plans = [];

        for (const animName of selectedNames) {
          const anim = data.findAnimation(animName);
          if (!anim) continue;
          const frames = Math.max(1, Math.round(anim.duration * fpsVal));
          const step = Math.max(1, Math.floor(frames / 30));
          for (let i = 0; i < frames; i += step) {
            pose(anim, i);
            skel.getBounds(off, sizeVec, []);
            if (!Number.isFinite(off.x + off.y + sizeVec.x + sizeVec.y) || sizeVec.x <= 0 || sizeVec.y <= 0) continue;
            left = Math.min(left, off.x);
            right = Math.max(right, off.x + sizeVec.x);
            bottom = Math.min(bottom, off.y);
            top = Math.max(top, off.y + sizeVec.y);
          }
          plans.push({ name: animName, frames, duration: anim.duration });
        }
        if (left === Infinity) throw new Error("所有选定动作边界均无效");
        const span = Math.max(right - left, top - bottom) * 1.14;
        const camX = (left + right) / 2;
        const camY = (bottom + top) / 2;
        scene.camera.setViewport(span, span);
        scene.camera.position.set(camX, camY, 0);
        return { plans, pma, camera: { camX, camY, span } };
      };

      window.__lcbRenderFrames = (animName, startFrame, endFrame) => {
        const anim = data.findAnimation(animName);
        const pngBase64List = [];
        for (let i = startFrame; i < endFrame; i += 1) {
          pose(anim, i);
          gl.viewport(0, 0, canvas.width, canvas.height);
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
          scene.begin();
          scene.drawSkeleton(skel, pma);
          scene.end();
          pngBase64List.push(canvas.toDataURL("image/png").split(",")[1]);
        }
        return pngBase64List;
      };

      return data.animations.map((a) => a.name);
    }, { basePath: `/${modelSubPath}/`, canvasSize: size, targetSkin: subSkin, fpsVal: fps, pmaFlag: isPma });

    const targetNames = selectTargetAnimations(animPlan);
    if (!targetNames.length) {
      throw new Error(`未找到可导出的动作（全部动作：${animPlan.join(", ")}）`);
    }

    const { plans } = await page.evaluate((names) => window.__lcbMeasureAndSetCamera(names), targetNames);
    const zipEntries = [];
    const exportedActions = [];
    const safeChar = sanitizeFilenameSegment(characterName);
    const safeSkin = sanitizeFilenameSegment(skinName);

    for (const plan of plans) {
      const actionLabel = formatActionFileLabel(plan.name);
      const rawPath = path.join(workDir, `raw_${actionLabel}.webm`);
      const outlinedPath = path.join(workDir, `outlined_${actionLabel}.webm`);

      await encodePngStreamToWebm(ffmpegExe, fps, rawPath, async (pushPng) => {
        for (let i = 0; i < plan.frames; i += 8) {
          const end = Math.min(i + 8, plan.frames);
          const batch = await page.evaluate(
            (n, s, e) => window.__lcbRenderFrames(n, s, e),
            plan.name, i, end,
          );
          for (const b64 of batch) {
            await pushPng(Buffer.from(b64, "base64"));
          }
        }
      });

      await processor.processAsset(rawPath, outlinedPath, {
        profile: "sprite-import",
        radius,
        outputFps: fps,
      });

      const entryName = `${safeChar}-${safeSkin}-${actionLabel}-x1.webm`;
      zipEntries.push({ name: entryName, data: fs.readFileSync(outlinedPath) });
      exportedActions.push(actionLabel.toLowerCase());
      console.log(`    [动作] ${entryName} (${plan.frames}帧 @ ${fps}fps)`);
    }

    const meta = {
      version: 1,
      characterName,
      skinName,
      outlined: true,
      outlineRadius: radius,
      source: "lcb-operator-pack",
      actions: exportedActions,
    };
    zipEntries.push({ name: "pack-meta.json", data: JSON.stringify(meta, null, 2) });
    return { zipEntries, exportedActions };
  } finally {
    await page.close();
  }
}

async function main() {
  if (!fs.existsSync(VENDOR_SPINE_JS)) {
    throw new Error(`缺少本地 Spine 运行时文件：${VENDOR_SPINE_JS}`);
  }
  const options = parseArgs(process.argv.slice(2));
  if (!options.entries.length) {
    console.log("未提供需要抓取的干员名称。用法示例：node fetch-and-pack-operators.mjs 银灰 艾雅法拉");
    process.exit(1);
  }

  const ffmpegExe = resolveFfmpegPath();
  process.env.FFMPEG_PATH = ffmpegExe;
  const processor = await import(pathToFileURL(path.join(PROJECT_ROOT, "tools", "process-asset-outline.mjs")).href);
  const browserPath = resolveBrowserPath();
  const outDir = path.resolve(options.outDir);
  fs.mkdirSync(outDir, { recursive: true });

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "lcb-op-pack-"));
  const cache = loadCharIdCache();
  let browser = null;
  let server = null;

  const summary = { success: [], skipped: [], failed: [] };

  try {
    const srvInfo = await startLocalAssetServer(tmpRoot);
    server = srvInfo.server;
    const port = srvInfo.port;

    browser = await puppeteer.launch({
      executablePath: browserPath,
      headless: "new",
      args: [
        "--enable-unsafe-swiftshader",
        "--disable-background-timer-throttling",
        "--disable-blink-features=AutomationControlled",
      ],
    });

    for (const [idx, item] of options.entries.entries()) {
      const { characterName, skinName } = item;
      const safeChar = sanitizeFilenameSegment(characterName);
      const safeSkin = sanitizeFilenameSegment(skinName);
      const zipName = skinName === "默认" ? `${safeChar}.zip` : `${safeChar}_${safeSkin}.zip`;
      const zipOutPath = path.join(outDir, zipName);

      console.log(`\n[${idx + 1}/${options.entries.length}] 开始处理：${characterName}（皮肤：${skinName}）`);
      if (!options.force && fs.existsSync(zipOutPath)) {
        console.log(`  [跳过] 目标素材包已存在：${zipOutPath}`);
        summary.skipped.push(zipName);
        continue;
      }

      const workDir = path.join(tmpRoot, `op_${idx}`);
      const modelSubPath = `op_${idx}/model`;
      const bundleDir = path.join(tmpRoot, `op_${idx}`, "model");
      try {
        const charId = await lookupCharId(browser, characterName, cache);
        console.log(`  [标识] ${characterName} -> ${charId}`);
        const meta = await fetchJsonWithRetry(`https://torappu.prts.wiki/assets/char_spine/${charId}/meta.json`);
        const { resolvedSkin, viewKey, fileRel, subSkin } = selectSkinModel(meta, skinName);
        console.log(`  [模型] 皮肤=${resolvedSkin} (${viewKey}) 路径=${fileRel}`);

        const { isPma } = await downloadSpineBundle(meta, fileRel, bundleDir);
        const { zipEntries, exportedActions } = await renderOperatorBundle({
          browser,
          port,
          modelSubPath,
          subSkin,
          fps: options.fps,
          size: options.size,
          isPma,
          ffmpegExe,
          processor,
          radius: options.radius,
          workDir,
          characterName,
          skinName: resolvedSkin,
        });

        const finalZipName = resolvedSkin === "默认" ? `${safeChar}.zip` : `${safeChar}_${sanitizeFilenameSegment(resolvedSkin)}.zip`;
        const finalZipPath = path.join(outDir, finalZipName);
        createZip(zipEntries, finalZipPath);
        const zipSizeKb = (fs.statSync(finalZipPath).size / 1024).toFixed(1);
        console.log(`  [完成] 已生成 ${finalZipName} (${zipSizeKb} KB, 动作: ${exportedActions.join("/")})`);
        summary.success.push(finalZipName);
      } catch (err) {
        console.error(`  [失败] ${characterName}：${err.message}`);
        summary.failed.push({ target: `${characterName}:${skinName}`, error: err.message });
      } finally {
        fs.rmSync(workDir, { recursive: true, force: true });
      }
    }
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (server) server.close();
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }

  console.log("\n==================================================");
  console.log(`输出目录: ${outDir}`);
  console.log(`成功: ${summary.success.length} 个 | 跳过: ${summary.skipped.length} 个 | 失败: ${summary.failed.length} 个`);
  if (summary.success.length) console.log(`新增打包: ${summary.success.join(", ")}`);
  if (summary.failed.length) {
    for (const f of summary.failed) console.log(`失败详情: ${f.target} -> ${f.error}`);
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error("[致命错误]", err);
  process.exit(1);
});
