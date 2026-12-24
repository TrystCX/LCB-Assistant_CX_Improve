const fs = require("node:fs");
const path = require("node:path");

function readHunterConfig({ defaultsPath, configDirectory }) {
  const userPath = path.join(configDirectory, "hunter.json");
  const legacyPath = path.join(configDirectory, "hunter-copy.json");
  const defaults = JSON.parse(fs.readFileSync(defaultsPath, "utf8"));
  fs.mkdirSync(configDirectory, { recursive: true });
  let warning;
  if (!fs.existsSync(userPath)) {
    let config = defaults;
    if (fs.existsSync(legacyPath)) {
      try {
        const legacy = JSON.parse(fs.readFileSync(legacyPath, "utf8"));
        config = { ...defaults, ...legacy, schemaVersion: defaults.schemaVersion, description: defaults.description,
          ui: { ...defaults.ui, ...legacy.ui },
          hunters: { ...defaults.hunters } };
        for (const [id, entry] of Object.entries(legacy.hunters || {})) {
          config.hunters[id] = { ...defaults.hunters[id], ...entry };
        }
      } catch {
        warning = "旧版文案配置无法解析，已保留原文件并建立默认 hunter.json。";
      }
    }
    fs.writeFileSync(userPath, JSON.stringify(config, null, 2) + "\n", "utf8");
  }
  try {
    let config = JSON.parse(fs.readFileSync(userPath, "utf8"));
    if (!config || typeof config.hunters !== "object" || Array.isArray(config.hunters) || !config.hunters) {
      throw new Error("缺少 hunters 配置对象");
    }
    const currentSchema = Number(config.schemaVersion || 0);
    const defaultSchema = Number(defaults.schemaVersion || 0);
    const oldTongueDescription = "每回合沿路线移动1格；玩家必须按照喉舌移动的方向移动，若玩家不按规则移动则视为被追猎；玩家选择不移动时，喉舌额外移动1步";
    if (config.hunters.b9?.description === oldTongueDescription && defaults.hunters?.b9?.description !== oldTongueDescription && defaults.hunters?.b9?.description) {
      config.hunters.b9.description = defaults.hunters.b9.description;
      fs.writeFileSync(userPath, JSON.stringify(config, null, 2) + "\n", "utf8");
    }
    if (typeof config.hunters.ama10?.description === "string"
      && config.hunters.ama10.description.includes("自身周围20格")
      && defaults.hunters?.ama10?.description) {
      config.hunters.ama10.description = defaults.hunters.ama10.description;
      fs.writeFileSync(userPath, JSON.stringify(config, null, 2) + "\n", "utf8");
    }
    const refreshDescriptions = currentSchema < defaultSchema;
    const missingHunter = Object.keys(defaults.hunters || {}).some((id) => !config.hunters[id]);
    if (currentSchema < defaultSchema || missingHunter) {
      const previousHunters = config.hunters;
      config = {
        ...defaults,
        ...config,
        schemaVersion: defaultSchema,
        description: defaults.description,
        ui: { ...defaults.ui, ...(config.ui || {}) },
        excludedHunterIds: Array.isArray(config.excludedHunterIds)
          ? config.excludedHunterIds : defaults.excludedHunterIds,
        hunters: { ...defaults.hunters },
      };
      for (const [id, entry] of Object.entries(previousHunters || {})) {
        if (defaults.hunters?.[id]) {
          const oldEntry = entry || {};
          const cleanName = (value) => typeof value === "string"
            ? value.trim().replace(/^(?:S|A|B|C)(?:-\d+)?(?:\s*[·:：-]\s*|\s+)/i, "")
            : value;
          config.hunters[id] = {
            ...defaults.hunters[id],
            ...oldEntry,
            description: refreshDescriptions
              ? defaults.hunters[id].description
              : oldEntry.description || defaults.hunters[id].description,
            ...(oldEntry.name ? { name: cleanName(oldEntry.name) } : {}),
            ...(oldEntry.displayName ? { displayName: cleanName(oldEntry.displayName) } : {}),
          };
        }
      }
      fs.writeFileSync(userPath, JSON.stringify(config, null, 2) + "\n", "utf8");
      warning = "已将旧版追猎者配置更新到当前赛季，保留用户自定义等级与文案。";
    }
    return { config, path: userPath, ...(warning ? { warning } : {}) };
  } catch {
    const backupPath = `${userPath}.invalid-${Date.now()}`;
    fs.copyFileSync(userPath, backupPath);
    fs.writeFileSync(userPath, JSON.stringify(defaults, null, 2) + "\n", "utf8");
    return { config: defaults, path: userPath,
      warning: `追猎者配置无法解析，已恢复默认值。备份：${backupPath}` };
  }
}

module.exports = { readHunterConfig };
