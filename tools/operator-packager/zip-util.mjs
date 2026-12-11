/**
 * 零依赖纯 Node 标准 UTF-8 ZIP 读写工具。
 * 供角色素材包抓取脚本与 Electron 客户端导入模块共同使用。
 */
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { deflateRawSync, inflateRawSync } from "node:zlib";

const MAX_ZIP_ENTRIES = 200;
const MAX_ENTRY_BYTES = 100 * 1024 * 1024; // 100 MB per file

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c >>> 0;
  }
  return table;
})();

export function crc32(buffer) {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    crc = CRC_TABLE[(crc ^ buffer[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function dosDateTime(date = new Date()) {
  const year = Math.max(1980, date.getFullYear());
  const dosTime = ((date.getHours() & 0x1f) << 11)
    | ((date.getMinutes() & 0x3f) << 5)
    | ((date.getSeconds() >> 1) & 0x1f);
  const dosDate = (((year - 1980) & 0x7f) << 9)
    | (((date.getMonth() + 1) & 0x0f) << 5)
    | (date.getDate() & 0x1f);
  return { dosTime, dosDate };
}

function sanitizeArchiveEntryName(name) {
  const normalized = String(name || "").replace(/\\/g, "/").replace(/^\/+/, "");
  if (!normalized || normalized.includes("\0")) {
    throw new Error(`Invalid archive entry name: ${name}`);
  }
  const segments = normalized.split("/").filter(Boolean);
  if (!segments.length || segments.some((seg) => seg === "." || seg === "..")) {
    throw new Error(`Unsafe archive entry path: ${name}`);
  }
  return segments.join("/");
}

function decodeZipEntryName(rawBytes, flags) {
  if ((flags & 0x0800) !== 0) {
    return rawBytes.toString("utf8");
  }
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(rawBytes);
  } catch {
    try {
      return new TextDecoder("gbk").decode(rawBytes);
    } catch {
      return rawBytes.toString("utf8");
    }
  }
}

/**
 * 将内存数据条目写为标准 UTF-8 ZIP 文件（原子覆盖写）。
 * @param {Array<{name: string, data: Buffer|Uint8Array|string, mtime?: Date}>} entries
 * @param {string} outputPath
 */
export function createZip(entries, outputPath) {
  if (!Array.isArray(entries) || entries.length === 0) {
    throw new Error("ZIP entries must be a non-empty array.");
  }
  if (entries.length > MAX_ZIP_ENTRIES) {
    throw new Error(`Too many ZIP entries (${entries.length} > ${MAX_ZIP_ENTRIES}).`);
  }

  const localChunks = [];
  const centralChunks = [];
  let offset = 0;

  for (const item of entries) {
    const entryName = sanitizeArchiveEntryName(item.name);
    const nameBuf = Buffer.from(entryName, "utf8");
    const rawData = Buffer.isBuffer(item.data)
      ? item.data
      : typeof item.data === "string"
        ? Buffer.from(item.data, "utf8")
        : Buffer.from(item.data);

    if (rawData.length > MAX_ENTRY_BYTES) {
      throw new Error(`ZIP entry exceeds size limit: ${entryName}`);
    }

    const skipDeflate = /\.(webm|png|webp|jpe?g|zip)$/i.test(entryName);
    let method = 0;
    let payload = rawData;
    if (!skipDeflate && rawData.length > 64) {
      const deflated = deflateRawSync(rawData, { level: 6 });
      if (deflated.length < rawData.length) {
        method = 8;
        payload = deflated;
      }
    }

    const checksum = crc32(rawData);
    const { dosTime, dosDate } = dosDateTime(item.mtime instanceof Date ? item.mtime : new Date());
    const flags = 0x0800; // UTF-8 filename flag

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4); // version needed 2.0
    localHeader.writeUInt16LE(flags, 6);
    localHeader.writeUInt16LE(method, 8);
    localHeader.writeUInt16LE(dosTime, 10);
    localHeader.writeUInt16LE(dosDate, 12);
    localHeader.writeUInt32LE(checksum, 14);
    localHeader.writeUInt32LE(payload.length, 18);
    localHeader.writeUInt32LE(rawData.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4); // version made by
    centralHeader.writeUInt16LE(20, 6); // version needed
    centralHeader.writeUInt16LE(flags, 8);
    centralHeader.writeUInt16LE(method, 10);
    centralHeader.writeUInt16LE(dosTime, 12);
    centralHeader.writeUInt16LE(dosDate, 14);
    centralHeader.writeUInt32LE(checksum, 16);
    centralHeader.writeUInt32LE(payload.length, 20);
    centralHeader.writeUInt32LE(rawData.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    localChunks.push(localHeader, nameBuf, payload);
    centralChunks.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + payload.length;
  }

  const centralSize = centralChunks.reduce((sum, buf) => sum + buf.length, 0);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralSize, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  const fullZip = Buffer.concat([...localChunks, ...centralChunks, eocd]);
  const resolvedOut = path.resolve(outputPath);
  fs.mkdirSync(path.dirname(resolvedOut), { recursive: true });
  const tempPath = `${resolvedOut}.${randomUUID()}.tmp`;
  try {
    fs.writeFileSync(tempPath, fullZip);
    fs.renameSync(tempPath, resolvedOut);
  } finally {
    fs.rmSync(tempPath, { force: true });
  }
  return resolvedOut;
}

function readZipDirectory(zipBuffer) {
  if (zipBuffer.length < 22) {
    throw new Error("无效的 ZIP 文件（文件过小）。");
  }
  const minOffset = Math.max(0, zipBuffer.length - 22 - 65535);
  let eocdOffset = -1;
  for (let pos = zipBuffer.length - 22; pos >= minOffset; pos -= 1) {
    if (zipBuffer.readUInt32LE(pos) === 0x06054b50) {
      const commentLen = zipBuffer.readUInt16LE(pos + 20);
      if (pos + 22 + commentLen === zipBuffer.length) {
        eocdOffset = pos;
        break;
      }
    }
  }
  if (eocdOffset < 0) {
    throw new Error("无效的 ZIP 文件（未找到中央目录结束标记）。");
  }

  const totalEntries = zipBuffer.readUInt16LE(eocdOffset + 10);
  const centralSize = zipBuffer.readUInt32LE(eocdOffset + 12);
  const centralOffset = zipBuffer.readUInt32LE(eocdOffset + 16);

  if (totalEntries > MAX_ZIP_ENTRIES) {
    throw new Error(`ZIP 条目数超过上限（${totalEntries} > ${MAX_ZIP_ENTRIES}）。`);
  }
  if (centralOffset + centralSize > eocdOffset) {
    throw new Error("无效的 ZIP 中央目录偏移。");
  }

  const entries = [];
  let cursor = centralOffset;
  for (let i = 0; i < totalEntries; i += 1) {
    if (cursor + 46 > eocdOffset || zipBuffer.readUInt32LE(cursor) !== 0x02014b50) {
      throw new Error("无效的 ZIP 中央目录头。");
    }
    const flags = zipBuffer.readUInt16LE(cursor + 8);
    const method = zipBuffer.readUInt16LE(cursor + 10);
    const expectedCrc = zipBuffer.readUInt32LE(cursor + 16);
    const compressedSize = zipBuffer.readUInt32LE(cursor + 20);
    const size = zipBuffer.readUInt32LE(cursor + 24);
    const nameLen = zipBuffer.readUInt16LE(cursor + 28);
    const extraLen = zipBuffer.readUInt16LE(cursor + 30);
    const commentLen = zipBuffer.readUInt16LE(cursor + 32);
    const externalAttr = zipBuffer.readUInt32LE(cursor + 38);
    const localHeaderOffset = zipBuffer.readUInt32LE(cursor + 42);

    const nameStart = cursor + 46;
    const rawName = zipBuffer.subarray(nameStart, nameStart + nameLen);
    const name = decodeZipEntryName(rawName, flags);
    const isDirectory = name.endsWith("/") || (externalAttr & 0x10) !== 0;

    if (size > MAX_ENTRY_BYTES || compressedSize > MAX_ENTRY_BYTES) {
      throw new Error(`ZIP 条目体积超过安全上限：${name}`);
    }

    entries.push({
      name,
      isDirectory,
      flags,
      method,
      expectedCrc,
      compressedSize,
      size,
      localHeaderOffset,
    });

    cursor += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

/**
 * 读取 ZIP 文件目录清单（不落盘解压）。
 * @param {string} zipPath
 */
export function listZipEntries(zipPath) {
  const zipBuffer = fs.readFileSync(zipPath);
  return readZipDirectory(zipBuffer);
}

/**
 * 解压 ZIP 文件到目标目录，严格拦截路径穿越（Zip Slip）与体积异常。
 * @param {string} zipPath
 * @param {string} destDir
 */
export function extractZip(zipPath, destDir) {
  const zipBuffer = fs.readFileSync(zipPath);
  const entries = readZipDirectory(zipBuffer);
  const resolvedRoot = path.resolve(destDir);
  fs.mkdirSync(resolvedRoot, { recursive: true });
  const rootPrefix = resolvedRoot.endsWith(path.sep) ? resolvedRoot : `${resolvedRoot}${path.sep}`;

  const extracted = [];
  for (const entry of entries) {
    const cleanName = entry.name.replace(/\\/g, "/");
    if (!cleanName || cleanName.includes("\0")) continue;
    if (cleanName.startsWith("/") || /^[A-Za-z]:/.test(cleanName)) {
      throw new Error(`拦截到不安全的绝对路径条目：${entry.name}`);
    }
    const segments = cleanName.split("/").filter(Boolean);
    if (segments.some((seg) => seg === "..")) {
      throw new Error(`拦截到不安全的路径穿越条目：${entry.name}`);
    }
    if (entry.isDirectory || !segments.length) continue;

    const targetPath = path.resolve(resolvedRoot, ...segments);
    if (!targetPath.startsWith(rootPrefix)) {
      throw new Error(`拦截到越界解压路径：${entry.name}`);
    }

    const lfh = entry.localHeaderOffset;
    if (lfh + 30 > zipBuffer.length || zipBuffer.readUInt32LE(lfh) !== 0x04034b50) {
      throw new Error(`ZIP 本地文件头损坏：${entry.name}`);
    }
    const lfhNameLen = zipBuffer.readUInt16LE(lfh + 26);
    const lfhExtraLen = zipBuffer.readUInt16LE(lfh + 28);
    const dataStart = lfh + 30 + lfhNameLen + lfhExtraLen;
    const dataEnd = dataStart + entry.compressedSize;
    if (dataEnd > zipBuffer.length) {
      throw new Error(`ZIP 条目数据越界：${entry.name}`);
    }

    const compressed = zipBuffer.subarray(dataStart, dataEnd);
    let data;
    if (entry.method === 0) {
      data = compressed;
    } else if (entry.method === 8) {
      data = inflateRawSync(compressed, { maxOutputLength: MAX_ENTRY_BYTES });
    } else {
      throw new Error(`不支持的 ZIP 压缩方式 (${entry.method})：${entry.name}`);
    }

    if (data.length !== entry.size) {
      throw new Error(`ZIP 条目长度校验失败：${entry.name}`);
    }
    if (crc32(data) !== entry.expectedCrc) {
      throw new Error(`ZIP 条目 CRC32 校验失败：${entry.name}`);
    }

    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
    fs.writeFileSync(targetPath, data);
    extracted.push({ name: segments.join("/"), fullPath: targetPath, size: data.length });
  }
  return extracted;
}
