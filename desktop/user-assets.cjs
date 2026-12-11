const fs = require("node:fs");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const IMPORTED_CLIP = /^user-imports\/([a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})\/(\d+\.webm)$/;

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); }
  catch (error) { if (error.code === "ENOENT") return fallback; throw error; }
}
function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temp = file + "." + randomUUID() + ".tmp";
  try {
    fs.writeFileSync(temp, JSON.stringify(value), "utf8");
    fs.renameSync(temp, file);
  } finally { fs.rmSync(temp, { force: true }); }
}

function referencedClips(overlay) {
  const referenced = new Set();
  for (const collection of ["operators", "enemies"]) {
    for (const entity of Object.values(overlay[collection] || {})) {
      for (const asset of Object.values(entity.animations || {})) {
        if (IMPORTED_CLIP.test(asset.path || "")) referenced.add(asset.path);
      }
    }
  }
  return referenced;
}

function removeReplacedClips(directory, replaced, overlay) {
  if (!replaced.size) return;
  const referenced = referencedClips(overlay);
  for (const clip of replaced) {
    if (referenced.has(clip)) continue;
    const [, batch, file] = IMPORTED_CLIP.exec(clip);
    const folder = path.join(directory, batch);
    try {
      if (!fs.lstatSync(folder).isDirectory()) continue;
      fs.unlinkSync(path.join(folder, file));
    } catch {
      continue;
    }
    try { fs.rmdirSync(folder); } catch { /* A shared batch can still contain other clips. */ }
  }
}

function userAssetStore(profile, basePath) {
  const directory = path.join(profile, "imported-animations");
  const index = path.join(directory, "index.json");
  const readOverlay = () => readJson(index, {});
  function manifest() {
    const base = JSON.parse(fs.readFileSync(basePath, "utf8"));
    const overlay = readOverlay();
    for (const collection of ["operators", "enemies"]) {
      for (const [id, data] of Object.entries(base[collection] || {})) {
        base[collection][id] = { ...data, builtIn: true, userImported: false };
      }
      for (const [id, data] of Object.entries(overlay[collection] || {})) {
        const original = base[collection][id];
        base[collection][id] = {
          ...original,
          ...data,
          animations: { ...original?.animations, ...data.animations },
          builtIn: Boolean(original),
          userImported: true,
        };
      }
    }
    return base;
  }
  function mediaPath(relative) {
    // Imported media URL components are generated UUIDs and file indices.
    const match = relative.startsWith("assets/") && IMPORTED_CLIP.exec(relative.slice("assets/".length));
    return match ? path.join(directory, match[1], match[2]) : null;
  }
  async function commit(collection, planned, encode) {
    const batch = randomUUID();
    const folder = path.join(directory, batch);
    const outputs = [];
    let replaced;
    let overlay;
    try {
      fs.mkdirSync(folder, { recursive: true });
      for (const [i, item] of planned.entries()) {
        if (!item.id || !item.key || [item.id,item.key].some(key => Object.hasOwn(Object.prototype,key) || key === "prototype")) throw Error("素材名称无效。");
        const target = path.join(folder, i + ".webm");
        await encode(item.source, target);
        outputs.push(target);
      }
      // Encoding can overlap. Read and publish the latest overlay synchronously.
      overlay = readOverlay();
      replaced = new Set();
      const entries = overlay[collection] ||= {};
      for (const [i, item] of planned.entries()) {
        const entity = entries[item.id] ||= { animations: {} };
        const previous = entity.animations[item.key]?.path;
        if (IMPORTED_CLIP.test(previous || "")) replaced.add(previous);
        entity.displayName = collection === "operators" ? item.characterName + " · " + item.skinName : item.characterName;
        if (collection === "operators") Object.assign(entity, { characterName: item.characterName, skinName: item.skinName });
        const idleLoop = /(?:^|_)(?:default|idle|relax|sit|sleep)(?:_\d+)?$/.test(item.key);
        entity.animations[item.key] = { path: `user-imports/${batch}/${i}.webm`, mime: "video/webm",
          loop: idleLoop && !item.randomIdle, ...(item.randomIdle ? { randomIdle: true } : {}), outlineProcessed: true };
      }
      writeJson(index, overlay);
    } catch (error) { fs.rmSync(folder, { recursive: true, force: true }); throw error; }
    removeReplacedClips(directory, replaced, overlay);
    return outputs;
  }
  function remove(collection, id) {
    if (!["operators", "enemies"].includes(collection)) throw new Error("无效的素材类别。");
    if (!id || Object.hasOwn(Object.prototype, id) || id === "prototype") throw new Error("无效的角色编号。");
    const overlay = readOverlay();
    const entries = overlay[collection];
    const target = entries?.[id];
    if (!target) throw new Error("该角色为内置素材，无法删除。");
    const removedClips = new Set();
    for (const asset of Object.values(target.animations || {})) {
      if (IMPORTED_CLIP.test(asset?.path || "")) removedClips.add(asset.path);
    }
    delete entries[id];
    if (!Object.keys(entries).length) delete overlay[collection];
    writeJson(index, overlay);
    removeReplacedClips(directory, removedClips, overlay);
    const base = JSON.parse(fs.readFileSync(basePath, "utf8"));
    return { deletedId: id, restoredBuiltin: Boolean(base[collection]?.[id]) };
  }
  return { manifest, mediaPath, commit, remove };
}
module.exports = { userAssetStore, readJson, writeJson };
