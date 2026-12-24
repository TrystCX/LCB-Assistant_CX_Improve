#!/usr/bin/env node
/**
 * 组装并生成 GitHub Releases 分发压缩包与 SHA256SUMS.txt（UTF-8 ZIP 标志位全量校验）。
 *
 * 用法：
 *   node tools/packaging/build-release-zip.mjs
 *   node tools/packaging/build-release-zip.mjs --all
 *   node tools/packaging/build-release-zip.mjs --with-packs --with-fetcher --tag v1.0.1-cx
 */
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "../..");

function readDefaultTag() {
  const pkg = JSON.parse(fs.readFileSync(path.join(PROJECT_ROOT, "package.json"), "utf8"));
  const ver = String(pkg.version || "1.0.0").trim();
  return `v${ver}-cx`;
}

function parseArgs(argv) {
  const opts = {
    exeDir: path.resolve(PROJECT_ROOT, "..", "LCBAssistant-EXE"),
    outDir: path.resolve(PROJECT_ROOT, "..", "release-upload"),
    tag: readDefaultTag(),
    withPacks: false,
    withFetcher: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--exe-dir" && argv[i + 1]) opts.exeDir = path.resolve(argv[++i]);
    else if (arg === "--out" && argv[i + 1]) opts.outDir = path.resolve(argv[++i]);
    else if (arg === "--tag" && argv[i + 1]) opts.tag = String(argv[++i]).trim();
    else if (arg === "--with-packs") opts.withPacks = true;
    else if (arg === "--with-fetcher") opts.withFetcher = true;
    else if (arg === "--all") {
      opts.withPacks = true;
      opts.withFetcher = true;
    }
  }
  return opts;
}

function runRobocopy(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  const res = spawnSync("robocopy", [src, dst, "/E", "/NFL", "/NDL", "/NJH", "/NJS", "/NP"], {
    stdio: "inherit",
    windowsHide: true,
  });
  if (res.error) throw res.error;
  if ((res.status ?? 16) >= 8) {
    throw new Error(`robocopy 失败 (exit=${res.status}): ${src} -> ${dst}`);
  }
}

function runPowerShell(script) {
  const encoded = Buffer.from(script, "utf16le").toString("base64");
  const res = spawnSync("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-EncodedCommand", encoded], {
    encoding: "utf8",
    windowsHide: true,
  });
  if (res.error) throw res.error;
  if (res.status !== 0) {
    const detail = [res.stdout, res.stderr].filter(Boolean).join("\n").trim();
    throw new Error(`PowerShell 执行失败 (exit=${res.status})${detail ? `: ${detail}` : ""}`);
  }
  return (res.stdout || "").trim();
}

function escapePsSingleQuoted(value) {
  return String(value).replace(/'/g, "''");
}

function createUtf8Zip(sourceDir, zipPath) {
  if (fs.existsSync(zipPath)) fs.rmSync(zipPath, { force: true });
  runPowerShell(`
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$utf8 = [System.Text.UTF8Encoding]::new($false)
$opt = [System.IO.Compression.CompressionLevel]::Optimal
[System.IO.Compression.ZipFile]::CreateFromDirectory('${escapePsSingleQuoted(sourceDir)}', '${escapePsSingleQuoted(zipPath)}', $opt, $true, $utf8)
`);
  patchZipUtf8Flags(zipPath);
}

function patchZipUtf8Flags(zipPath) {
  const fd = fs.openSync(zipPath, "r+");
  try {
    const st = fs.fstatSync(fd);
    const tailLen = Math.min(st.size, 65557);
    const tail = Buffer.alloc(tailLen);
    fs.readSync(fd, tail, 0, tailLen, st.size - tailLen);
    let eocdPos = -1;
    for (let i = tailLen - 22; i >= 0; i -= 1) {
      if (tail.readUInt32LE(i) === 0x06054b50) {
        eocdPos = i;
        break;
      }
    }
    if (eocdPos < 0) throw new Error(`未找到 ZIP EOCD: ${path.basename(zipPath)}`);
    const count = tail.readUInt16LE(eocdPos + 10);
    const cdSize = tail.readUInt32LE(eocdPos + 12);
    const cdOff = tail.readUInt32LE(eocdPos + 16);
    const cd = Buffer.alloc(cdSize);
    fs.readSync(fd, cd, 0, cdSize, cdOff);

    let off = 0;
    const flagBuf = Buffer.alloc(2);
    let patched = 0;
    for (let i = 0; i < count; i += 1) {
      if (cd.readUInt32LE(off) !== 0x02014b50) {
        throw new Error(`ZIP Central Directory 签名异常: ${path.basename(zipPath)} @ ${off}`);
      }
      const flags = cd.readUInt16LE(off + 8);
      const nlen = cd.readUInt16LE(off + 28);
      const elen = cd.readUInt16LE(off + 30);
      const clen = cd.readUInt16LE(off + 32);
      const lfhOff = cd.readUInt32LE(off + 42);
      if ((flags & 0x0800) === 0) {
        cd.writeUInt16LE(flags | 0x0800, off + 8);
        fs.readSync(fd, flagBuf, 0, 2, lfhOff + 6);
        flagBuf.writeUInt16LE(flagBuf.readUInt16LE(0) | 0x0800, 0);
        fs.writeSync(fd, flagBuf, 0, 2, lfhOff + 6);
        patched += 1;
      }
      off += 46 + nlen + elen + clen;
    }
    fs.writeSync(fd, cd, 0, cdSize, cdOff);
    return { entries: count, patched };
  } finally {
    fs.closeSync(fd);
  }
}

function verifyZipDefaultDecode(zipPath, { allowMuelsyse = false } = {}) {
  const output = runPowerShell(`
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$arc = [System.IO.Compression.ZipFile]::OpenRead('${escapePsSingleQuoted(zipPath)}')
try {
  $entries = @($arc.Entries | ForEach-Object { $_.FullName })
  if ($entries.Count -eq 0) { throw 'ZIP 条目为空' }
  $bad = @($entries | Where-Object {
    $_ -match '一键重新打包\\.bat|builder-debug\\.yml|builder-effective-config\\.yaml|/\\+$|\\\\\\+$' ${allowMuelsyse ? "" : "-or $_ -match '缪尔赛思'"}
  })
  if ($bad.Count -gt 0) { throw ('包含违禁条目: ' + ($bad -join '; ')) }
  $zh = @($entries | Where-Object { $_ -match '角色素材包' })
  if ($zh.Count -eq 0) { throw '未检测到中文目录条目「角色素材包」（可能存在编码异常）' }
  Write-Output ("entries=$($entries.Count) zh=$($zh.Count)")
} finally {
  $arc.Dispose()
}
`);
  return output;
}

function validateExeDir(exeDir) {
  const unpackedDir = path.join(exeDir, "win-unpacked");
  const exePath = path.join(unpackedDir, "LCB Assistant.exe");
  const asarPath = path.join(unpackedDir, "resources", "app.asar");
  const localesDir = path.join(unpackedDir, "locales");

  if (!fs.existsSync(exePath)) throw new Error(`未找到主程序: ${exePath}`);
  if (!fs.existsSync(asarPath)) throw new Error(`未找到 app.asar: ${asarPath}`);
  if (!fs.existsSync(localesDir)) throw new Error(`未找到 locales 目录: ${localesDir}`);

  const locales = fs.readdirSync(localesDir).sort();
  if (locales.length !== 2 || locales[0] !== "en-US.pak" || locales[1] !== "zh-CN.pak") {
    throw new Error(`locales 目录裁剪异常，期望仅含 [en-US.pak, zh-CN.pak]，实际: [${locales.join(", ")}]`);
  }
}

function sha256File(filePath) {
  const hash = crypto.createHash("sha256");
  const fd = fs.openSync(filePath, "r");
  try {
    const buf = Buffer.allocUnsafe(4 * 1024 * 1024);
    let bytesRead;
    while ((bytesRead = fs.readSync(fd, buf, 0, buf.length, null)) > 0) {
      hash.update(bytesRead === buf.length ? buf : buf.subarray(0, bytesRead));
    }
  } finally {
    fs.closeSync(fd);
  }
  return hash.digest("hex");
}

function writeSha256Sums(outDir) {
  const zips = fs.readdirSync(outDir)
    .filter((name) => name.toLowerCase().endsWith(".zip"))
    .sort((a, b) => {
      const aMain = a.startsWith("LCB-Assistant-") ? 0 : 1;
      const bMain = b.startsWith("LCB-Assistant-") ? 0 : 1;
      if (aMain !== bMain) return aMain - bMain;
      return a.localeCompare(b, "en");
    });

  const rows = [];
  for (const name of zips) {
    const full = path.join(outDir, name);
    const sizeMb = (fs.statSync(full).size / (1024 * 1024)).toFixed(2);
    const hash = sha256File(full);
    rows.push({ name, sizeMb, hash });
  }
  const sumPath = path.join(outDir, "SHA256SUMS.txt");
  fs.writeFileSync(sumPath, rows.map((r) => `${r.hash}  ${r.name}`).join("\n") + "\n", "utf8");
  return { sumPath, rows };
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  validateExeDir(opts.exeDir);
  fs.mkdirSync(opts.outDir, { recursive: true });

  const stageDir = path.join(opts.outDir, `_stage_${process.pid}`);
  fs.rmSync(stageDir, { recursive: true, force: true });

  const builtZips = [];
  try {
    // 1. 主程序分发包
    const mainFolderName = `LCB-Assistant-${opts.tag}`;
    const mainStage = path.join(stageDir, mainFolderName);
    fs.mkdirSync(path.join(mainStage, "角色素材包"), { recursive: true });
    console.log(`[1] 正在组装主程序包 ${mainFolderName}-win-x64.zip ...`);
    runRobocopy(path.join(opts.exeDir, "win-unpacked"), path.join(mainStage, "win-unpacked"));
    for (const fileName of ["一键抓取角色素材包.bat", "待抓取干员名单.txt"]) {
      const src = path.join(opts.exeDir, fileName);
      if (fs.existsSync(src)) fs.copyFileSync(src, path.join(mainStage, fileName));
    }
    const mainZip = path.join(opts.outDir, `${mainFolderName}-win-x64.zip`);
    createUtf8Zip(mainStage, mainZip);
    const mainCheck = verifyZipDefaultDecode(mainZip, { allowMuelsyse: false });
    console.log(`    [OK] ${path.basename(mainZip)} (${mainCheck})`);
    builtZips.push(mainZip);

    // 2. 可选：内置其余 16 位预描边干员包
    if (opts.withPacks) {
      const srcPacksDir = path.join(opts.exeDir, "角色素材包");
      const packZips = fs.existsSync(srcPacksDir)
        ? fs.readdirSync(srcPacksDir).filter((f) => f.toLowerCase().endsWith(".zip"))
        : [];
      if (!packZips.length) throw new Error(`未找到角色素材包 *.zip: ${srcPacksDir}`);
      const packStage = path.join(stageDir, "LCB-Operator-Packs-Builtin16");
      const packTarget = path.join(packStage, "角色素材包");
      fs.mkdirSync(packTarget, { recursive: true });
      console.log(`[2] 正在组装干员扩展包 (${packZips.length} 个 .zip) ...`);
      for (const fileName of packZips) {
        fs.copyFileSync(path.join(srcPacksDir, fileName), path.join(packTarget, fileName));
      }
      const packsZip = path.join(opts.outDir, "LCB-Operator-Packs-Builtin16.zip");
      createUtf8Zip(packStage, packsZip);
      const packsCheck = verifyZipDefaultDecode(packsZip, { allowMuelsyse: true });
      console.log(`    [OK] ${path.basename(packsZip)} (${packsCheck})`);
      builtZips.push(packsZip);
    }

    // 3. 可选：独立零依赖抓取工具
    if (opts.withFetcher) {
      const fetcherSrc = path.resolve(opts.exeDir, "..", "LCB角色抓取工具");
      if (!fs.existsSync(fetcherSrc)) throw new Error(`未找到独立抓取工具目录: ${fetcherSrc}`);
      const fetcherStage = path.join(stageDir, "LCB角色抓取工具");
      fs.mkdirSync(path.join(fetcherStage, "角色素材包"), { recursive: true });
      console.log("[3] 正在组装独立抓取工具包 LCB-Operator-Fetcher-Standalone.zip ...");
      for (const sub of ["bin", "src", "node_modules"]) {
        const subSrc = path.join(fetcherSrc, sub);
        if (fs.existsSync(subSrc)) runRobocopy(subSrc, path.join(fetcherStage, sub));
      }
      for (const fileName of [
        "package.json",
        "package-lock.json",
        "README.txt",
        "一键抓取角色素材包.bat",
        "待抓取干员名单.txt",
        "char-id-cache.json",
      ]) {
        const src = path.join(fetcherSrc, fileName);
        if (fs.existsSync(src)) fs.copyFileSync(src, path.join(fetcherStage, fileName));
      }
      const fetcherZip = path.join(opts.outDir, "LCB-Operator-Fetcher-Standalone.zip");
      createUtf8Zip(fetcherStage, fetcherZip);
      const fetcherCheck = verifyZipDefaultDecode(fetcherZip, { allowMuelsyse: false });
      console.log(`    [OK] ${path.basename(fetcherZip)} (${fetcherCheck})`);
      builtZips.push(fetcherZip);
    }
  } finally {
    fs.rmSync(stageDir, { recursive: true, force: true });
  }

  const { sumPath, rows } = writeSha256Sums(opts.outDir);
  console.log("\n=== 分发目录校验汇总 ===");
  for (const row of rows) {
    console.log(`- ${row.name} (${row.sizeMb} MB)`);
    console.log(`  SHA256: ${row.hash}`);
  }
  console.log(`校验文件: ${sumPath}`);
}

main();
