import type { LibraryMod } from '../types';

/**
 * Reads Minecraft .jar mods in the browser. Nothing leaves the device: the
 * archive is parsed here, and the file is kept in IndexedDB by jarStore.ts.
 *
 * The browser client cannot execute Java bytecode, so an imported jar is
 * catalogued in the build profile instead of being loaded by Eaglercraft.
 */

export interface JarMetadata {
  modId: string;
  title: string;
  version: string | null;
  author: string;
  description: string;
  loader: string;
  gameVersions: string[];
  iconDataUrl: string | null;
  license: string | null;
  entryCount: number;
}

export interface ImportedJar {
  id: string;
  fileName: string;
  fileSize: number;
  fingerprint: string;
  metadata: JarMetadata;
  mod: LibraryMod;
  blob: Blob;
}

interface ZipEntry {
  name: string;
  method: number;
  compressedSize: number;
  uncompressedSize: number;
  localOffset: number;
}

const MAX_JAR_BYTES = 64 * 1024 * 1024;
const MAX_TEXT_BYTES = 512 * 1024;
const MAX_ICON_BYTES = 1536 * 1024;
const EOCD_SIGNATURE = 0x06054b50;
const CENTRAL_SIGNATURE = 0x02014b50;
const LOCAL_SIGNATURE = 0x04034b50;
const ZIP64_EOCD_SIGNATURE = 0x06064b50;
const ZIP64_LOCATOR_SIGNATURE = 0x07064b50;

function asString(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
}

function flattenText(value: unknown): string {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) {
    return value.map(flattenText).filter(Boolean).join(' ');
  }
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    for (const key of ['text', 'name', 'description', 'value']) {
      const inner = record[key];
      if (typeof inner === 'string') return inner;
    }
  }
  return '';
}

function cleanText(value: unknown, limit = 320): string {
  return flattenText(value)
    .replace(/§[0-9a-fk-or]/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, limit);
}

function cleanVersion(value: string): string | null {
  const version = value.trim();
  if (!version || version.includes('${')) return null;
  return version;
}

function authorList(value: unknown): string {
  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (typeof item === 'string') return item.trim();
        if (item && typeof item === 'object') {
          return asString((item as Record<string, unknown>).name);
        }
        return '';
      })
      .filter(Boolean)
      .join(', ');
  }
  if (value && typeof value === 'object') {
    return Object.keys(value as Record<string, unknown>).join(', ');
  }
  return asString(value);
}

function versionsFromRange(value: string): string[] {
  const matches = value.match(/\d+\.\d+(?:\.\d+)?/g) ?? [];
  return [...new Set(matches)].slice(0, 4);
}

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'local-mod'
  );
}

function readUint64(view: DataView, offset: number): number {
  const low = view.getUint32(offset, true);
  const high = view.getUint32(offset + 4, true);
  return high * 4294967296 + low;
}

function findEndOfCentralDirectory(view: DataView): number {
  const minimum = Math.max(0, view.byteLength - 22 - 0xffff);
  for (let offset = view.byteLength - 22; offset >= minimum; offset -= 1) {
    if (view.getUint32(offset, true) === EOCD_SIGNATURE) return offset;
  }
  return -1;
}

function readCentralDirectory(bytes: Uint8Array): Map<string, ZipEntry> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let eocd = findEndOfCentralDirectory(view);
  if (eocd < 0) throw new Error('This file is not a valid jar archive.');

  let totalEntries = view.getUint16(eocd + 10, true);
  let centralOffset = view.getUint32(eocd + 16, true);

  // ZIP64 is rare for mods but valid; follow the locator when the fields overflow.
  if (centralOffset === 0xffffffff || totalEntries === 0xffff) {
    const locator = eocd - 20;
    if (locator >= 0 && view.getUint32(locator, true) === ZIP64_LOCATOR_SIGNATURE) {
      const zip64Offset = readUint64(view, locator + 8);
      if (zip64Offset + 56 <= view.byteLength && view.getUint32(zip64Offset, true) === ZIP64_EOCD_SIGNATURE) {
        totalEntries = readUint64(view, zip64Offset + 32);
        centralOffset = readUint64(view, zip64Offset + 48);
        eocd = zip64Offset;
      }
    }
  }

  const entries = new Map<string, ZipEntry>();
  const decoder = new TextDecoder();
  let offset = centralOffset;

  for (let index = 0; index < totalEntries; index += 1) {
    if (offset + 46 > view.byteLength) break;
    if (view.getUint32(offset, true) !== CENTRAL_SIGNATURE) break;

    let method = view.getUint16(offset + 10, true);
    let compressedSize = view.getUint32(offset + 20, true);
    let uncompressedSize = view.getUint32(offset + 24, true);
    const nameLength = view.getUint16(offset + 28, true);
    const extraLength = view.getUint16(offset + 30, true);
    const commentLength = view.getUint16(offset + 32, true);
    let localOffset = view.getUint32(offset + 42, true);

    const nameStart = offset + 46;
    const nameEnd = nameStart + nameLength;
    const name = decoder.decode(bytes.subarray(nameStart, nameEnd));

    // Pull oversized values from the ZIP64 extra field.
    if (
      uncompressedSize === 0xffffffff ||
      compressedSize === 0xffffffff ||
      localOffset === 0xffffffff
    ) {
      let extra = nameEnd;
      const extraEnd = extra + extraLength;
      while (extra + 4 <= extraEnd) {
        const id = view.getUint16(extra, true);
        const size = view.getUint16(extra + 2, true);
        if (id === 0x0001) {
          let cursor = extra + 4;
          if (uncompressedSize === 0xffffffff && cursor + 8 <= extraEnd) {
            uncompressedSize = readUint64(view, cursor);
            cursor += 8;
          }
          if (compressedSize === 0xffffffff && cursor + 8 <= extraEnd) {
            compressedSize = readUint64(view, cursor);
            cursor += 8;
          }
          if (localOffset === 0xffffffff && cursor + 8 <= extraEnd) {
            localOffset = readUint64(view, cursor);
          }
          break;
        }
        extra += 4 + size;
      }
    }

    if (name && !name.endsWith('/')) {
      entries.set(name, { name, method, compressedSize, uncompressedSize, localOffset });
    }
    offset = nameEnd + extraLength + commentLength;
  }

  if (entries.size === 0) throw new Error('This jar archive has no files.');
  return entries;
}

function findEntry(entries: Map<string, ZipEntry>, name: string): ZipEntry | null {
  const direct = entries.get(name);
  if (direct) return direct;
  const lower = name.toLowerCase().replace(/^\/+/, '');
  for (const [entryName, entry] of entries) {
    if (entryName.toLowerCase().replace(/^\/+/, '') === lower) return entry;
  }
  return null;
}

async function readEntry(
  bytes: Uint8Array,
  entry: ZipEntry,
  maxBytes = MAX_TEXT_BYTES,
): Promise<Uint8Array> {
  if (entry.method !== 0 && entry.method !== 8) {
    throw new Error('This jar uses an unsupported compression method.');
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const offset = entry.localOffset;
  if (offset + 30 > view.byteLength || view.getUint32(offset, true) !== LOCAL_SIGNATURE) {
    throw new Error('This jar has a damaged file table.');
  }
  const nameLength = view.getUint16(offset + 26, true);
  const extraLength = view.getUint16(offset + 28, true);
  const dataStart = offset + 30 + nameLength + extraLength;
  const dataEnd = dataStart + entry.compressedSize;
  if (dataStart > view.byteLength) throw new Error('This jar has a damaged file table.');
  const data = bytes.subarray(dataStart, Math.min(dataEnd, view.byteLength));

  if (entry.method === 0) {
    if (data.length > maxBytes) throw new Error('This jar entry is too large.');
    return data;
  }
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('This browser cannot unpack compressed jars.');
  }
  const stream = new Blob([data.slice().buffer])
    .stream()
    .pipeThrough(new DecompressionStream('deflate-raw'));
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => undefined);
      throw new Error('This jar entry is too large.');
    }
    chunks.push(value);
  }

  const output = new Uint8Array(total);
  let cursor = 0;
  for (const chunk of chunks) {
    output.set(chunk, cursor);
    cursor += chunk.byteLength;
  }
  return output;
}

async function readTextEntry(
  bytes: Uint8Array,
  entries: Map<string, ZipEntry>,
  name: string,
): Promise<string | null> {
  const entry = findEntry(entries, name);
  if (!entry) return null;
  if (entry.uncompressedSize > MAX_TEXT_BYTES) return null;
  try {
    const data = await readEntry(bytes, entry, MAX_TEXT_BYTES);
    return new TextDecoder().decode(data);
  } catch {
    return null;
  }
}

function parseToml(text: string): Array<{ name: string; values: Record<string, string> }> {
  const sections: Array<{ name: string; values: Record<string, string> }> = [
    { name: '', values: {} },
  ];
  let current = sections[0];

  const lines = text.split(/\r?\n/);

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim();
    if (!line || line.startsWith('#')) continue;

    const header = line.match(/^\[\[?\s*([^\]]+?)\s*\]\]?$/);
    if (header) {
      current = { name: header[1].trim(), values: {} };
      sections.push(current);
      continue;
    }

    const equals = line.indexOf('=');
    if (equals < 0) continue;
    const key = line.slice(0, equals).trim();
    let value = line.slice(equals + 1).trim();
    const triple = value.startsWith("'''") ? "'''" : value.startsWith('"""') ? '"""' : '';

    if (triple) {
      let rest = value.slice(3);
      const close = rest.indexOf(triple);
      if (close >= 0) {
        value = rest.slice(0, close);
      } else {
        const parts = [rest];
        let cursor = index + 1;
        while (cursor < lines.length) {
          const next = lines[cursor];
          const end = next.indexOf(triple);
          if (end >= 0) {
            parts.push(next.slice(0, end));
            index = cursor;
            break;
          }
          parts.push(next);
          cursor += 1;
        }
        value = parts.join(' ');
      }
    } else if (value.startsWith('"') || value.startsWith("'")) {
      const quote = value[0];
      let end = -1;
      for (let cursor = 1; cursor < value.length; cursor += 1) {
        if (value[cursor] === '\\') cursor += 1;
        else if (value[cursor] === quote) {
          end = cursor;
          break;
        }
      }
      if (end > 0) value = value.slice(1, end);
    } else {
      const hash = value.indexOf('#');
      if (hash >= 0) value = value.slice(0, hash).trim();
    }
    current.values[key] = value.trim();
  }

  return sections;
}

function mimeFor(name: string): string {
  const extension = name.slice(name.lastIndexOf('.') + 1).toLowerCase();
  if (extension === 'jpg' || extension === 'jpeg') return 'image/jpeg';
  if (extension === 'gif') return 'image/gif';
  if (extension === 'webp') return 'image/webp';
  if (extension === 'svg') return 'image/svg+xml';
  return 'image/png';
}

function toBase64(data: Uint8Array): string {
  let binary = '';
  for (let index = 0; index < data.length; index += 0x8000) {
    binary += String.fromCharCode(...data.subarray(index, index + 0x8000));
  }
  return btoa(binary);
}

async function readIcon(
  bytes: Uint8Array,
  entries: Map<string, ZipEntry>,
  path: string | null,
  modId: string,
): Promise<string | null> {
  const candidates = [
    path,
    'icon.png',
    'logo.png',
    `assets/${modId}/icon.png`,
    `assets/${modId}/textures/icon.png`,
  ].filter((item): item is string => Boolean(item));

  let entry: ZipEntry | null = null;
  for (const candidate of candidates) {
    entry = findEntry(entries, candidate);
    if (entry) break;
  }
  if (!entry) {
    for (const item of entries.values()) {
      if (/(^|\/)(icon|logo)\.(png|jpe?g|gif|webp)$/i.test(item.name)) {
        entry = item;
        break;
      }
    }
  }
  if (!entry || entry.uncompressedSize > MAX_ICON_BYTES) return null;

  try {
    const data = await readEntry(bytes, entry, MAX_ICON_BYTES);
    if (data.length === 0) return null;
    const mime = mimeFor(entry.name);
    const blob = new Blob([data.slice().buffer], { type: mime });

    if (typeof createImageBitmap === 'function') {
      try {
        const bitmap = await createImageBitmap(blob);
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const context = canvas.getContext('2d');
        if (context) {
          const scale = Math.min(64 / bitmap.width, 64 / bitmap.height);
          const width = Math.max(1, Math.round(bitmap.width * scale));
          const height = Math.max(1, Math.round(bitmap.height * scale));
          context.imageSmoothingQuality = 'high';
          context.drawImage(
            bitmap,
            Math.round((64 - width) / 2),
            Math.round((64 - height) / 2),
            width,
            height,
          );
          bitmap.close();
          return canvas.toDataURL('image/png');
        }
        bitmap.close();
      } catch {
        /* some images cannot be decoded for canvas; try the original icon */
      }
    }

    if (data.length <= 96 * 1024) return `data:${mime};base64,${toBase64(data)}`;
  } catch {
    /* an unreadable icon should not block the import */
  }
  return null;
}

async function fingerprintOf(buffer: ArrayBuffer): Promise<string> {
  try {
    if (globalThis.crypto?.subtle) {
      const digest = await globalThis.crypto.subtle.digest('SHA-256', buffer);
      return Array.from(new Uint8Array(digest))
        .map((byte) => byte.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    /* fall back to a local fingerprint */
  }
  const bytes = new Uint8Array(buffer);
  let hash = 0x811c9dc5;
  for (let index = 0; index < bytes.length; index += 1) {
    hash ^= bytes[index];
    hash = Math.imul(hash, 0x01000193);
  }
  const second = Math.imul(bytes.length ^ 0x9e3779b9, 0x85ebca6b) >>> 0;
  return `${(hash >>> 0).toString(16).padStart(8, '0')}${second.toString(16).padStart(8, '0')}`;
}

function manifestFields(text: string): Record<string, string> {
  const fields: Record<string, string> = {};
  let key = '';
  for (const raw of text.replace(/\r\n/g, '\n').split('\n')) {
    if (/^\s/.test(raw) && key) {
      fields[key] += raw.trim();
      continue;
    }
    const colon = raw.indexOf(':');
    if (colon < 0) continue;
    key = raw.slice(0, colon).trim();
    fields[key] = raw.slice(colon + 1).trim();
  }
  return fields;
}

export async function importJar(file: File): Promise<ImportedJar> {
  if (!/\.jar$/i.test(file.name)) {
    throw new Error('Only .jar files can be imported.');
  }
  if (file.size === 0) throw new Error('That jar is empty.');
  if (file.size > MAX_JAR_BYTES) {
    throw new Error(`That jar is ${(file.size / 1048576).toFixed(1)} MB. Keep imports under 64 MB.`);
  }

  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  if (bytes.length < 22 || bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
    throw new Error('This file is not a valid jar archive.');
  }

  const entries = readCentralDirectory(bytes);
  const fallbackTitle = file.name.replace(/\.jar$/i, '').replace(/[_-]+/g, ' ').trim();

  let modId = '';
  let title = '';
  let version: string | null = null;
  let author = '';
  let description = '';
  let loader = 'Java jar';
  let gameVersions: string[] = [];
  let iconPath: string | null = null;
  let license: string | null = null;

  const fabric = await readTextEntry(bytes, entries, 'fabric.mod.json');
  const quilt = fabric ? null : await readTextEntry(bytes, entries, 'quilt.mod.json');
  const neoforge = await readTextEntry(bytes, entries, 'META-INF/neoforge.mods.toml');
  const forge = neoforge ? null : await readTextEntry(bytes, entries, 'META-INF/mods.toml');
  const legacy = fabric || quilt || neoforge || forge ? null : await readTextEntry(bytes, entries, 'mcmod.info');

  if (fabric) {
    try {
      const json = JSON.parse(fabric) as Record<string, unknown>;
      modId = asString(json.id);
      title = asString(json.name);
      version = cleanVersion(asString(json.version));
      author = authorList(json.authors);
      description = cleanText(json.description);
      iconPath = asString(json.icon) || null;
      license = asString(json.license) || null;
      loader = 'Fabric';
      const depends = json.depends as Record<string, unknown> | undefined;
      gameVersions = versionsFromRange(flattenText(depends?.minecraft));
    } catch {
      /* use the manifest fallback below */
    }
  } else if (quilt) {
    try {
      const json = JSON.parse(quilt) as Record<string, unknown>;
      const quiltLoader = (json.quilt_loader ?? {}) as Record<string, unknown>;
      const metadata = (quiltLoader.metadata ?? {}) as Record<string, unknown>;
      modId = asString(quiltLoader.id);
      title = asString(metadata.name);
      version = cleanVersion(asString(quiltLoader.version));
      author = authorList(metadata.contributors);
      description = cleanText(metadata.description);
      iconPath = asString(metadata.icon) || null;
      loader = 'Quilt';
      const depends = quiltLoader.depends;
      if (Array.isArray(depends)) {
        for (const item of depends) {
          if (item && typeof item === 'object') {
            const record = item as Record<string, unknown>;
            if (asString(record.id) === 'minecraft') {
              gameVersions = versionsFromRange(flattenText(record.versions));
            }
          }
        }
      }
    } catch {
      /* use the manifest fallback below */
    }
  } else if (neoforge || forge) {
    try {
      const text = neoforge ?? forge ?? '';
      const sections = parseToml(text);
      const modSection = sections.find((section) => section.name === 'mods');
      const root = sections[0]?.values ?? {};
      if (modSection) {
        modId = asString(modSection.values.modId);
        title = asString(modSection.values.displayName);
        version = cleanVersion(asString(modSection.values.version));
        author = asString(modSection.values.authors);
        description = cleanText(modSection.values.description);
        iconPath = asString(modSection.values.logoFile) || null;
        license = asString(root.license) || asString(modSection.values.license) || null;
      }
      loader = neoforge ? 'NeoForge' : 'Forge';
      for (const section of sections) {
        if (!section.name.startsWith('dependencies.')) continue;
        if (asString(section.values.modId) !== 'minecraft') continue;
        gameVersions = versionsFromRange(asString(section.values.versionRange));
        if (gameVersions.length > 0) break;
      }
    } catch {
      /* use the manifest fallback below */
    }
  } else if (legacy) {
    try {
      const parsed = JSON.parse(legacy) as unknown;
      const list = Array.isArray(parsed)
        ? parsed
        : parsed && typeof parsed === 'object' && Array.isArray((parsed as { modList?: unknown }).modList)
          ? ((parsed as { modList: unknown[] }).modList)
          : [];
      const first = (list[0] ?? {}) as Record<string, unknown>;
      modId = asString(first.modid);
      title = asString(first.name);
      version = cleanVersion(asString(first.version));
      author = authorList(first.authorList);
      description = cleanText(first.description);
      iconPath = asString(first.logoFile) || null;
      loader = 'Forge';
      gameVersions = versionsFromRange(
        asString(first.mcversion) || asString(first.acceptedMinecraftVersions),
      );
    } catch {
      /* use the manifest fallback below */
    }
  }

  const manifest = await readTextEntry(bytes, entries, 'META-INF/MANIFEST.MF');
  if (manifest) {
    const fields = manifestFields(manifest);
    const manifestTitle =
      fields['Implementation-Title'] || fields['Specification-Title'] || fields['Name'] || '';
    const manifestVersion =
      fields['Implementation-Version'] || fields['Specification-Version'] || '';
    const manifestAuthor =
      fields['Implementation-Vendor'] || fields['Implementation-Vendor-Id'] || '';
    if (!title) title = manifestTitle;
    if (!version && manifestVersion) version = cleanVersion(manifestVersion);
    if (!author) author = manifestAuthor;
    if (!modId) {
      const field = fields['Implementation-Title'] || fields['Name'] || '';
      if (field) modId = slugify(field);
    }
    if (gameVersions.length === 0) {
      gameVersions = versionsFromRange(
        fields['Minecraft-Version'] || fields['Minecraft-Version-Id'] || '',
      );
    }
  }

  modId = modId || slugify(fallbackTitle || file.name);
  title = title || fallbackTitle || 'Local jar mod';
  const slug = slugify(modId || title);
  const iconDataUrl = await readIcon(bytes, entries, iconPath, slug);
  const fingerprint = await fingerprintOf(buffer);
  const projectId = `jar:${slug}`;

  const metadata: JarMetadata = {
    modId,
    title,
    version,
    author,
    description:
      description ||
      'Imported from a local .jar file. Lapis read the metadata on this device.',
    loader,
    gameVersions,
    iconDataUrl,
    license,
    entryCount: entries.size,
  };

  const mod: LibraryMod = {
    projectId,
    slug,
    title,
    author: author || 'Local import',
    description: metadata.description,
    iconUrl: iconDataUrl,
    downloads: 0,
    categories: [loader.toLowerCase(), ...gameVersions.slice(0, 2)],
    enabled: true,
    addedAt: Date.now(),
    source: 'jar',
    fileName: file.name,
    fileSize: file.size,
    loader,
    gameVersions,
    modVersion: version ?? undefined,
    sha256: fingerprint,
  };

  return {
    id: projectId,
    fileName: file.name,
    fileSize: file.size,
    fingerprint,
    metadata,
    mod,
    blob: file,
  };
}
