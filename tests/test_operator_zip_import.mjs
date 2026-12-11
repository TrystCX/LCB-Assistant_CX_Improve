import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { createZip, extractZip, listZipEntries } from "../tools/operator-packager/zip-util.mjs";
import { classifyOperatorAnimation, isRandomOperatorAnimation, planAnimationImports } from "../ui/animation-import.mjs";

const require = createRequire(import.meta.url);
const { userAssetStore } = require("../desktop/user-assets.cjs");

test("zip-util supports UTF-8 Chinese operator entries and blocks zip-slip paths", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "lcb-zip-test-"));
  try {
    const zipPath = path.join(tmpDir, "测试干员.zip");
    const webmBytes = Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x01, 0x02, 0x03]);
    const metaBytes = Buffer.from(JSON.stringify({ characterName: "测试干员", skinName: "默认", outlined: true }), "utf8");

    createZip([
      { name: "测试干员-默认-Relax-x1.webm", data: webmBytes },
      { name: "pack-meta.json", data: metaBytes },
    ], zipPath);

    const listed = listZipEntries(zipPath);
    assert.deepEqual(listed.map((e) => e.name), ["测试干员-默认-Relax-x1.webm", "pack-meta.json"]);

    const outDir = path.join(tmpDir, "out");
    const extracted = extractZip(zipPath, outDir);
    assert.equal(extracted.length, 2);
    assert.deepEqual(fs.readFileSync(path.join(outDir, "测试干员-默认-Relax-x1.webm")), webmBytes);
    assert.equal(JSON.parse(fs.readFileSync(path.join(outDir, "pack-meta.json"), "utf8")).outlined, true);

    assert.throws(() => {
      createZip([{ name: "../escape.txt", data: Buffer.from("bad") }], path.join(tmpDir, "bad.zip"));
    }, /Unsafe archive entry path/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("pre-outlined ZIP operator packs can be planned and fast-imported into userAssetStore", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "lcb-zip-import-test-"));
  try {
    const zipPath = path.join(tmpDir, "测试干员.zip");
    const fakeWebm = Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x99, 0x88, 0x77, 0x66]);
    createZip([
      { name: "测试干员-默认-Relax-x1.webm", data: fakeWebm },
      { name: "测试干员-默认-Move-x1.webm", data: fakeWebm },
      { name: "pack-meta.json", data: JSON.stringify({ outlined: true }) },
    ], zipPath);

    const extractDir = path.join(tmpDir, "extracted");
    const extracted = extractZip(zipPath, extractDir);
    const meta = JSON.parse(fs.readFileSync(path.join(extractDir, "pack-meta.json"), "utf8"));
    assert.equal(meta.outlined, true);

    const profileDir = path.join(tmpDir, "profile");
    const store = userAssetStore(profileDir, path.resolve("config/assets.json"));
    const manifest = store.manifest();
    const webmPaths = extracted.filter((e) => e.name.endsWith(".webm")).map((e) => e.fullPath);
    const { planned, rejected } = planAnimationImports(webmPaths, (src) => classifyOperatorAnimation(src, manifest));
    assert.equal(rejected.length, 0);
    assert.equal(planned.length, 2);
    for (const item of planned) {
      item.randomIdle = isRandomOperatorAnimation(item.key);
    }

    await store.commit("operators", planned, async (src, target) => {
      await fs.promises.copyFile(src, target);
    });

    const updated = store.manifest();
    const op = updated.operators["测试干员_默认"];
    assert.ok(op);
    assert.equal(op.displayName, "测试干员 · 默认");
    assert.equal(op.userImported, true);
    assert.equal(op.builtIn, false);
    assert.equal(op.animations.relax.outlineProcessed, true);
    assert.equal(op.animations.move.outlineProcessed, true);
    const savedMedia = store.mediaPath(`assets/${op.animations.relax.path}`);
    assert.deepEqual(fs.readFileSync(savedMedia), fakeWebm);

    // Built-in operators cannot be deleted
    assert.throws(() => store.remove("operators", "华法琳_悠然假日_hd31"), /内置素材/);

    // Deleting the user-imported operator removes overlay entry and cleans up media files
    const removed = store.remove("operators", "测试干员_默认");
    assert.equal(removed.deletedId, "测试干员_默认");
    assert.equal(removed.restoredBuiltin, false);
    assert.equal(fs.existsSync(savedMedia), false);
    assert.equal(Boolean(store.manifest().operators["测试干员_默认"]), false);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("exported built-in operator ZIP packs contain valid pack-meta.json and webm entries", () => {
  const packDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "LCBAssistant-EXE", "角色素材包");
  for (const [zipName, expectedChar, expectedSkin] of [
    ["THRM-EX.zip", "THRM-EX", "默认"],
    ["史尔特尔_缤纷奇境_CW03.zip", "史尔特尔", "缤纷奇境 CW03"],
  ]) {
    const zipPath = path.join(packDir, zipName);
    if (!fs.existsSync(zipPath)) continue;
    const entries = listZipEntries(zipPath);
    assert.ok(entries.some((entry) => entry.name === "pack-meta.json"));
    assert.ok(entries.some((entry) => entry.name.endsWith(".webm")));
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "lcb-exported-pack-"));
    try {
      extractZip(zipPath, tmpDir);
      const meta = JSON.parse(fs.readFileSync(path.join(tmpDir, "pack-meta.json"), "utf8"));
      assert.equal(meta.outlined, true);
      assert.equal(meta.characterName, expectedChar);
      assert.equal(meta.skinName, expectedSkin);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  }
});
