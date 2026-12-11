/**
 * Electron 原生统一干员 Spine 抓取、渲染、描边与 ZIP 打包引擎。
 * 同时供游戏内「在线抓取并导入」IPC 与离线便携 CLI（--fetch-operators）共用，
 * 零外部 Node/Edge 依赖，开箱即用。
 */
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createZip } from "../tools/operator-packager/zip-util.mjs";

function sanitizeFilenameSegment(value) {
  return String(value || "").replace(/[\\/:*?"<>|]+/g, "_").trim();
}

function formatActionFileLabel(animName) {
  const lower = String(animName).trim().toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

/**
 * 解析干员输入列表（支持空格/逗号/换行与 干员名:皮肤名 语法，支持名单文件）。
 * @param {string|string[]} rawInput
 * @param {string|null} listFilePath
 */
export function parseOperatorQueryList(rawInput = "", listFilePath = null) {
  const rawTokens = [];
  const pushText = (text) => {
    for (const line of String(text || "").replace(/^\uFEFF/, "").split(/\r?\n/)) {
      const cleaned = line.replace(/#.*$/, "").trim();
      if (!cleaned) continue;
      for (const token of cleaned.split(/[\s,，]+/)) {
        const trimmed = token.trim();
        if (trimmed) rawTokens.push(trimmed);
      }
    }
  };
  if (Array.isArray(rawInput)) {
    for (const item of rawInput) pushText(item);
  } else {
    pushText(rawInput);
  }
  if (listFilePath) {
    const resolved = path.resolve(listFilePath);
    if (!fs.existsSync(resolved)) {
      throw new Error(`名单文件不存在：${resolved}`);
    }
    pushText(fs.readFileSync(resolved, "utf8"));
  }

  const entries = [];
  const seen = new Set();
  for (const token of rawTokens) {
    const [namePart, skinPart] = token.split(/[:：]/, 2).map((s) => (s || "").trim());
    if (!namePart) continue;
    const skinName = skinPart || "默认";
    const key = `${namePart}::${skinName}`;
    if (seen.has(key)) continue;
    seen.add(key);
    entries.push({ characterName: namePart, skinName });
  }
  return entries;
}

function loadCharIdCache(cacheFile) {
  try {
    if (fs.existsSync(cacheFile)) {
      return JSON.parse(fs.readFileSync(cacheFile, "utf8")) || {};
    }
  } catch {
    // Ignore corrupt cache and rebuild
  }
  return {};
}

function saveCharIdCache(cacheFile, cache) {
  fs.mkdirSync(path.dirname(cacheFile), { recursive: true });
  const temp = `${cacheFile}.${randomUUID()}.tmp`;
  try {
    fs.writeFileSync(temp, JSON.stringify(cache, null, 2) + "\n", "utf8");
    fs.renameSync(temp, cacheFile);
  } finally {
    fs.rmSync(temp, { force: true });
  }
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
      if (i < attempts - 1) await new Promise((r) => setTimeout(r, 700 * (i + 1)));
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
      if (i < attempts - 1) await new Promise((r) => setTimeout(r, 700 * (i + 1)));
    }
  }
  throw lastErr;
}

async function lookupCharIdViaElectron(BrowserWindow, characterName, cacheFile, cache) {
  if (cache[characterName]) return cache[characterName];
  const targetUrl = `https://prts.wiki/w/${encodeURIComponent(characterName)}`;
  const win = new BrowserWindow({
    show: false,
    width: 1024,
    height: 768,
    webPreferences: {
      partition: "lcb-prts-lookup",
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false,
    },
  });
  try {
    let mainStatus = null;
    const contents = win.webContents;
    const onDetails = (details) => {
      if (details.resourceType === "mainFrame" && details.url.startsWith("https://prts.wiki/")) {
        mainStatus = details.statusCode;
      }
    };
    contents.session.webRequest.onCompleted({ urls: ["https://prts.wiki/*"] }, onDetails);
    try {
      await win.loadURL(targetUrl);
      if (mainStatus && mainStatus >= 400) {
        throw new Error(`PRTS 页面访问失败 (HTTP ${mainStatus})，请确认干员名称是否正确：${characterName}`);
      }
      const charId = await contents.executeJavaScript(`(() => {
        const el = document.querySelector("#spine-root[data-id]");
        if (el && el.getAttribute("data-id")) return el.getAttribute("data-id");
        const m = document.body && document.body.innerHTML.match(/char_\\d+_[a-z0-9_]+/i);
        return m ? m[0] : null;
      })()`, true);
      if (!charId) {
        throw new Error(`在 PRTS 页面未找到干员 Spine 模型标识，请检查名称是否为正式干员代号：${characterName}`);
      }
      cache[characterName] = charId;
      saveCharIdCache(cacheFile, cache);
      return charId;
    } finally {
      contents.session.webRequest.onCompleted(null);
    }
  } finally {
    if (!win.isDestroyed()) win.destroy();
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

async function encodePngStreamToWebm(ffmpegPath, fps, outputPath, writeFrames) {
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
  const child = spawn(ffmpegPath, args, {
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

function startLocalAssetServer(staticRoot, vendorSpineSource) {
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
        res.end(vendorSpineSource);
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

async function renderOperatorViaElectron({
  BrowserWindow,
  port,
  modelSubPath,
  subSkin,
  fps,
  size,
  isPma,
  ffmpegPath,
  processor,
  radius,
  workDir,
  characterName,
  skinName,
  onProgress,
}) {
  const win = new BrowserWindow({
    show: false,
    width: size,
    height: size,
    useContentSize: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });

  try {
    await win.loadURL(`http://127.0.0.1:${port}/render.html`);
    const contents = win.webContents;

    const animPlan = await contents.executeJavaScript(`(async () => {
      await new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = "/vendor/spine-webgl.js";
        s.onload = resolve;
        s.onerror = () => reject(new Error("加载本地 spine-webgl.js 失败"));
        document.head.appendChild(s);
      });
      const basePath = ${JSON.stringify(`/${modelSubPath}/`)};
      const canvasSize = ${JSON.stringify(size)};
      const targetSkin = ${JSON.stringify(subSkin)};
      const fpsVal = ${JSON.stringify(fps)};
      const pmaFlag = ${JSON.stringify(isPma)};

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
        return { plans, pma };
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
    })()`, true);

    const targetNames = selectTargetAnimations(animPlan);
    if (!targetNames.length) {
      throw new Error(`未找到可导出的动作（全部动作：${animPlan.join(", ")}）`);
    }

    const { plans } = await contents.executeJavaScript(
      `window.__lcbMeasureAndSetCamera(${JSON.stringify(targetNames)})`,
      true,
    );

    const zipEntries = [];
    const exportedActions = [];
    const safeChar = sanitizeFilenameSegment(characterName);
    const safeSkin = sanitizeFilenameSegment(skinName);

    for (const [actIdx, plan] of plans.entries()) {
      const actionLabel = formatActionFileLabel(plan.name);
      const rawPath = path.join(workDir, `raw_${actionLabel}.webm`);
      const outlinedPath = path.join(workDir, `outlined_${actionLabel}.webm`);
      onProgress?.({
        stage: "render",
        characterName,
        skinName,
        message: `正在渲染描边「${characterName}」动作 ${actIdx + 1}/${plans.length}：${actionLabel} (${plan.frames}帧 @ ${fps}fps)...`,
      });

      await encodePngStreamToWebm(ffmpegPath, fps, rawPath, async (pushPng) => {
        for (let i = 0; i < plan.frames; i += 8) {
          const end = Math.min(i + 8, plan.frames);
          const batch = await contents.executeJavaScript(
            `window.__lcbRenderFrames(${JSON.stringify(plan.name)}, ${i}, ${end})`,
            true,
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
    if (!win.isDestroyed()) win.destroy();
  }
}

/**
 * 批量从 PRTS 抓取干员基建模型、离线透明渲染、10px 白边描边并保存 <昵称>.zip。
 */
export async function fetchAndPackOperators({
  BrowserWindow,
  projectRoot,
  ffmpegPath,
  cacheDir,
  outDir,
  entries,
  force = false,
  fps = 30,
  size = 384,
  radius = 10,
  onProgress,
}) {
  if (!entries?.length) throw new Error("请提供至少一个干员名称。");
  process.env.FFMPEG_PATH ||= ffmpegPath;

  const vendorPath = path.join(projectRoot, "tools", "operator-packager", "vendor", "spine-webgl.js");
  if (!fs.existsSync(vendorPath)) {
    throw new Error(`缺少 Spine WebGL 运行时文件：${vendorPath}`);
  }
  const vendorSpineSource = fs.readFileSync(vendorPath, "utf8");
  const processor = await import(pathToFileURL(path.join(projectRoot, "tools", "process-asset-outline.mjs")).href);

  const resolvedOutDir = path.resolve(outDir);
  fs.mkdirSync(resolvedOutDir, { recursive: true });
  const cacheFile = path.join(cacheDir, "char-id-cache.json");
  const cache = loadCharIdCache(cacheFile);

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "lcb-electron-op-pack-"));
  let server = null;
  const results = [];

  try {
    const srvInfo = await startLocalAssetServer(tmpRoot, vendorSpineSource);
    server = srvInfo.server;
    const port = srvInfo.port;

    for (const [idx, item] of entries.entries()) {
      const { characterName, skinName } = item;
      const safeChar = sanitizeFilenameSegment(characterName);
      const safeSkin = sanitizeFilenameSegment(skinName);
      const expectedZipName = skinName === "默认" ? `${safeChar}.zip` : `${safeChar}_${safeSkin}.zip`;
      const expectedZipPath = path.join(resolvedOutDir, expectedZipName);

      onProgress?.({
        stage: "start",
        index: idx + 1,
        total: entries.length,
        characterName,
        skinName,
        message: `[${idx + 1}/${entries.length}] 开始处理：${characterName}（皮肤：${skinName}）`,
      });

      if (!force && fs.existsSync(expectedZipPath)) {
        onProgress?.({
          stage: "reused",
          index: idx + 1,
          total: entries.length,
          characterName,
          skinName,
          zipPath: expectedZipPath,
          message: `[${idx + 1}/${entries.length}] 已存在本地素材包，直接复用：${expectedZipName}`,
        });
        results.push({
          characterName,
          skinName,
          status: "reused",
          zipName: expectedZipName,
          zipPath: expectedZipPath,
        });
        continue;
      }

      const workDir = path.join(tmpRoot, `op_${idx}`);
      const modelSubPath = `op_${idx}/model`;
      const bundleDir = path.join(tmpRoot, `op_${idx}`, "model");

      try {
        onProgress?.({
          stage: "lookup",
          characterName,
          skinName,
          message: `正在查询 PRTS 干员数据：${characterName}...`,
        });
        const charId = await lookupCharIdViaElectron(BrowserWindow, characterName, cacheFile, cache);
        const meta = await fetchJsonWithRetry(`https://torappu.prts.wiki/assets/char_spine/${charId}/meta.json`);
        const { resolvedSkin, viewKey, fileRel, subSkin } = selectSkinModel(meta, skinName);

        onProgress?.({
          stage: "download",
          characterName,
          skinName: resolvedSkin,
          message: `正在下载「${characterName} · ${resolvedSkin}」(${viewKey}) Spine 模型...`,
        });
        const { isPma } = await downloadSpineBundle(meta, fileRel, bundleDir);

        const { zipEntries, exportedActions } = await renderOperatorViaElectron({
          BrowserWindow,
          port,
          modelSubPath,
          subSkin,
          fps,
          size,
          isPma,
          ffmpegPath,
          processor,
          radius,
          workDir,
          characterName,
          skinName: resolvedSkin,
          onProgress,
        });

        const finalZipName = resolvedSkin === "默认"
          ? `${safeChar}.zip`
          : `${safeChar}_${sanitizeFilenameSegment(resolvedSkin)}.zip`;
        const finalZipPath = path.join(resolvedOutDir, finalZipName);
        createZip(zipEntries, finalZipPath);

        const sizeKb = (fs.statSync(finalZipPath).size / 1024).toFixed(1);
        onProgress?.({
          stage: "created",
          index: idx + 1,
          total: entries.length,
          characterName,
          skinName: resolvedSkin,
          zipPath: finalZipPath,
          message: `[${idx + 1}/${entries.length}] 已生成 ${finalZipName} (${sizeKb} KB，动作：${exportedActions.join("/")})`,
        });
        results.push({
          characterName,
          skinName: resolvedSkin,
          status: "created",
          zipName: finalZipName,
          zipPath: finalZipPath,
          actions: exportedActions,
        });
      } catch (err) {
        onProgress?.({
          stage: "failed",
          index: idx + 1,
          total: entries.length,
          characterName,
          skinName,
          error: err.message,
          message: `[${idx + 1}/${entries.length}] 失败 ${characterName}：${err.message}`,
        });
        results.push({
          characterName,
          skinName,
          status: "failed",
          error: err.message,
        });
      } finally {
        fs.rmSync(workDir, { recursive: true, force: true });
      }
    }
  } finally {
    if (server) server.close();
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }

  return { outDir: resolvedOutDir, results };
}
