const fs = require("node:fs");
const path = require("node:path");
const packageConfig = require("./package.json");
const { collectAssetPaths } = require("./tools/packaging/asset-paths.cjs");
const root = __dirname;
const assetManifest = JSON.parse(fs.readFileSync(path.join(root, "config/assets.json"), "utf8"));
const packagedAssets = new Set();

function addAsset(value) {
  const relativePath = value.replaceAll("\\", "/").replace(/^\/+/, "");
  const absolutePath = path.join(root, "assets", relativePath);
  if (!absolutePath.startsWith(`${path.join(root, "assets")}${path.sep}`) || !fs.existsSync(absolutePath)) {
    throw new Error(`Configured asset is missing or outside assets: ${value}`);
  }
  packagedAssets.add(`assets/${relativePath}`);
}

for (const asset of collectAssetPaths(assetManifest)) addAsset(asset);
for (const asset of collectAssetPaths(require("./config/artifact-recognition.json"))) addAsset(asset);
// This JSON module is imported when the renderer starts.
addAsset("effects/node-freeze/animation.json");
// The artifact picker constructs these icon paths from the artifact number.
for (const entry of fs.readdirSync(path.join(root, "assets/recognition/parts"))) {
  if (/^rogue_6_scrap_M_\d{2}\.png$/.test(entry)) addAsset(`recognition/parts/${entry}`);
}
for (const name of ["app.js", "index.html", "styles.css", "ui/field-guide.css", "ui/rhine-theme.css"]) {
  const source = fs.readFileSync(path.join(root, name), "utf8");
  for (const match of source.matchAll(/assets\/([A-Za-z0-9_./%-]+\.(?:png|webp|svg|ico|wav|ogg|mp3|onnx|txt))/g)) {
    addAsset(match[1]);
  }
}
// Countermeasure artwork is selected dynamically from player-tool IDs.
for (const entry of fs.readdirSync(path.join(root, "assets/player-tools"), { withFileTypes: true })) {
  if (entry.isFile()) addAsset(`player-tools/${entry.name}`);
}

const files = packageConfig.build.files.flatMap((entry) => {
  if (entry === "assets/**/*") return [...packagedAssets].sort();
  if (entry.startsWith("!assets/")) return [];
  return [entry];
});
files.push(
  "map-layer-layout.mjs",
  "map-layer-runtime.mjs",
  "player-countermeasures.mjs",
  "desktop/operator-fetcher.mjs",
  "tools/operator-packager/zip-util.mjs",
  "tools/operator-packager/vendor/spine-webgl.js",
  "!node_modules/**/*.map"
);
module.exports = {
  ...packageConfig.build,
  directories: { ...packageConfig.build.directories, output: "release-v1.0.0" },
  files,
  async afterPack(context) {
    const localesDir = path.join(context.appOutDir, "locales");
    if (!fs.existsSync(localesDir)) return;
    const keep = new Set(["zh-CN.pak", "en-US.pak"]);
    for (const entry of fs.readdirSync(localesDir)) {
      if (!keep.has(entry)) {
        fs.rmSync(path.join(localesDir, entry), { force: true });
      }
    }
  },
};
