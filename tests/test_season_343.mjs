import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { buildHunterCatalog } from "../hunters/index.mjs";
import { rollHunterForFloor } from "../hunters/floor-selection.mjs";

const root = new URL("..", import.meta.url).pathname.replace(/^\/(?:[A-Za-z]:)/, (value) => value.slice(1));
const readJson = (name) => JSON.parse(readFileSync(join(root, name), "utf8"));
const hunterConfig = readJson("config/hunter.json");
const rates = readJson("config/hunter-rates.json");
const assets = readJson("config/assets.json");
const catalog = buildHunterCatalog(hunterConfig);

test("season 343 keeps documented legacy hunters selectable and keeps the first floor safe", () => {
  const ids = new Set(catalog.map((item) => item.id));
  assert.equal(ids.has("a9"), true);
  assert.equal(ids.has("c8"), true);
  assert.equal(rollHunterForFloor(catalog, rates, 1, () => { throw new Error("floor 1 must not roll"); }), null);
});

test("season 343 floor pools only draw from their numbered source floor", () => {
  const floorByHunter = new Map();
  const sourceFolderFor = (id) => {
    const sourceAssets = [];
    const visit = (value) => {
      if (!value || typeof value !== "object") return;
      if (typeof value.sourceAsset === "string") sourceAssets.push(value.sourceAsset);
      Object.values(value).forEach(visit);
    };
    visit(assets.enemies[id]);
    return sourceAssets.map((source) => source.match(/^(2|3|4|5)[\\/]([^\\/]+)/)?.[1]).find(Boolean);
  };
  for (const [id] of Object.entries(hunterConfig.hunters)) {
    if (hunterConfig.excludedHunterIds.includes(id)) continue;
    const sourceFloor = sourceFolderFor(id);
    if (sourceFloor) floorByHunter.set(id, sourceFloor);
  }
  for (const floor of [2, 3, 4, 5]) {
    const pool = new Set(rates.floorPools[String(floor)]);
    assert.ok(pool.size > 0, `floor ${floor} pool is empty`);
    assert.equal(pool.size, rates.floorPools[String(floor)].length, `floor ${floor} contains duplicate hunters`);
    for (const id of pool) {
      if (id === "b5") {
        assert.ok(["2", "3", "4", "5"].includes(String(floor)), "Kreison may appear on floors 2-5");
        continue;
      }
      if (id === "ama10") {
        assert.ok(["3", "4", "5"].includes(String(floor)), "AMa-10 may appear on floors 3-5");
        continue;
      }
      assert.equal(floorByHunter.get(id), String(floor), `${id} must only appear in source folder ${floor}`);
    }
    const expected = [...floorByHunter].filter(([, sourceFloor]) => sourceFloor === String(floor)).map(([id]) => id);
    expected.push("b5");
    if (floor >= 3 && floor <= 5) expected.push("ama10");
    expected.sort();
    assert.deepEqual([...pool].sort(), expected, `floor ${floor} pool must include every and only its numbered-folder hunters`);
    for (let i = 0; i < 20; i += 1) {
      const result = rollHunterForFloor(catalog, { ...rates, floorRates: { [floor]: { C: 1, B: 1, A: 1 } } }, floor, () => i / 20);
      assert.ok(result, `floor ${floor} should draw a hunter`);
      assert.ok(pool.has(result.definition.id), `${result.definition.id} is not in floor ${floor} pool`);
    }
  }
  assert.equal(rates.floorPools["6"], undefined, "floor 6 is the fixed proto trio");
});

test("season 343 imported hunters expose outlined animation and avatar resources", () => {
  for (const [id, profile] of Object.entries(hunterConfig.hunters)) {
    const enemy = assets.enemies?.[id];
    assert.ok(enemy, `${id} is missing from the asset manifest`);
    const avatarPaths = [enemy.avatar?.path, ...(enemy.avatars || []).map((item) => item.path)].filter(Boolean);
    for (const avatar of avatarPaths) assert.ok(existsSync(join(root, "assets", avatar)), `${id} avatar is missing: ${avatar}`);
    const animationEntries = Object.values(enemy.animations || {});
    assert.ok(animationEntries.length, `${id} has no animations`);
    const seasonEntries = animationEntries.filter((item) => String(item.path).includes("_outlined_343"));
    const numberedSource = animationEntries.some((item) => /^(?:2|3|4|5)[\\/]/.test(String(item.sourceAsset || "")));
    if (numberedSource) assert.ok(seasonEntries.length, `${id} has no season 343 outlined animation`);
    for (const animation of numberedSource ? seasonEntries : animationEntries) assert.ok(existsSync(join(root, "assets", animation.path)), `${id} animation is missing: ${animation.path}`);
  }
});

test("the imported season source has one numbered folder for each random floor", () => {
  const sourceRoot = join(root, "..", "敌人动作");
  for (const folder of ["2", "3", "4", "5"]) assert.ok(readdirSync(join(sourceRoot, folder)).length > 0, `source folder ${folder} is empty`);
});

test("visible hunter labels use their source folder names without rarity prefixes", () => {
  assert.equal(hunterConfig.schemaVersion, 5);
  for (const [id, expected] of [["c5", "杰斯顿·威廉姆斯"], ["b10", "三侠客"], ["c3", "双子骑士"], ["a2", "双王"]]) {
    assert.equal(hunterConfig.hunters[id].displayName, expected);
    assert.doesNotMatch(hunterConfig.hunters[id].displayName, /^[SABC]-\d+/);
  }
});

test("season hunter descriptions follow the roster and delegate Zuba's secret externally", () => {
  assert.match(hunterConfig.hunters.jet.description, /每第3回合使用一次喷气背包移动到场上随机一格/);
  assert.match(hunterConfig.hunters.c7.description, /每回合可使用加工品“报废轮子”进行移动/);
  assert.match(hunterConfig.hunters.a8.description, /玩家使用加工品移动时，拟态机械可以使用相同的加工品移动/);
  assert.match(hunterConfig.hunters.fang.description, /每第3回合可以夺取玩家一件加工品/);
  assert.match(hunterConfig.hunters.zuba.description, /玩家每回合可提交是否答对/);
});

test("every imported hunter label matches its numbered source folder", () => {
  for (const [id, profile] of Object.entries(hunterConfig.hunters)) {
    if (hunterConfig.excludedHunterIds.includes(id)) continue;
    const folders = new Set();
    const visit = (value) => {
      if (!value || typeof value !== "object") return;
      if (typeof value.sourceAsset === "string") {
        const parts = value.sourceAsset.replaceAll("\\\\", "/").split("/");
        if (/^(?:[2-5]|论外)$/.test(parts[0] || "") && parts[1]) folders.add(parts[1]);
      }
      Object.values(value).forEach(visit);
    };
    visit(assets.enemies?.[id]);
    if (id === "s") {
      assert.equal(profile.displayName, "侵入式调用");
    } else if (folders.size) {
      assert.ok(folders.has(profile.displayName || profile.name), `${id} label must match source folder ${[...folders].join(" / ")}`);
      assert.doesNotMatch(profile.displayName || profile.name, /^[SABC](?:-\d+)?(?:\s*[·:：-]\s*|\s+)/i, `${id} name must not include its grade/code`);
    }
  }
});

test("Jeston can only roll on floor 2 and Mechanist outside numbered folders is not in a random pool", () => {
  for (const floor of [3, 4, 5]) assert.equal(rates.floorPools[String(floor)].includes("c5"), false);
  assert.equal(rates.floorPools["2"].includes("c5"), true);
  for (const floor of ["2", "3", "4", "5"]) assert.equal(rates.floorPools[floor].includes("mechanist"), false);
});
