import type { BuildRecord, EaglerVersion, LapisModule, LibraryMod } from '../types';

export function normalizeServer(raw: string): { url: string | null; error: string | null } {
  const value = raw.trim();
  if (!value) return { url: null, error: null };

  if (/^https?:\/\//i.test(value)) {
    return { url: null, error: 'Eaglercraft servers use wss://, not HTTP.' };
  }

  const candidate = /^wss?:\/\//i.test(value) ? value : `wss://${value}`;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'wss:' && parsed.protocol !== 'ws:') {
      return { url: null, error: 'That server address does not look right.' };
    }
    if (!parsed.hostname || /\s/.test(parsed.hostname)) {
      return { url: null, error: 'That server address does not look right.' };
    }
    const path = parsed.pathname === '/' ? '' : parsed.pathname.replace(/\/+$/, '');
    return { url: `${parsed.protocol}//${parsed.host}${path}`, error: null };
  } catch {
    return { url: null, error: 'That server address does not look right.' };
  }
}

export function validateUsername(name: string): string | null {
  const value = name.trim();
  if (value.length < 3) return 'Use at least 3 characters.';
  if (value.length > 16) return 'Keep it to 16 characters or fewer.';
  if (!/^[A-Za-z0-9_]+$/.test(value)) return 'Letters, numbers and underscores only.';
  return null;
}

export function launchUrlFor(
  version: EaglerVersion,
  {
    buildId,
    moduleIds,
    modCount,
    username,
    server,
  }: {
    buildId: string;
    moduleIds: string[];
    modCount: number;
    username: string;
    server: string | null;
  },
): string {
  const params = new URLSearchParams({
    lapis: '1',
    version: version.id,
    build: buildId,
    modules: moduleIds.join(','),
    mods: String(modCount),
    profile: username,
  });
  if (server) params.set('server', server);
  if (version.lab) params.set('lab', '1');
  return `${version.clientFile}?${params.toString()}`;
}

export function launchUrlForBuild(record: BuildRecord, version: EaglerVersion): string {
  return launchUrlFor(version, {
    buildId: record.id,
    moduleIds: record.modules.map((module) => module.id),
    modCount: record.mods.length,
    username: record.username,
    server: record.server || null,
  });
}

function hashConfig(input: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).toUpperCase().padStart(8, '0').slice(0, 6);
}

export function buildIdFor(
  version: EaglerVersion,
  moduleIds: string[],
  modIds: string[],
  server: string | null,
): string {
  return `LP-${hashConfig(
    [version.id, [...moduleIds].sort().join(','), [...modIds].sort().join(','), server ?? ''].join('|'),
  )}`;
}

export function makeBuildRecord({
  version,
  username,
  server,
  modules,
  mods,
  createdAt,
}: {
  version: EaglerVersion;
  username: string;
  server: string | null;
  modules: LapisModule[];
  mods: LibraryMod[];
  createdAt?: number;
}): BuildRecord {
  const moduleIds = modules.map((module) => module.id);
  const modIds = mods.map((mod) => mod.projectId);
  const id = buildIdFor(version, moduleIds, modIds, server);

  return {
    id,
    versionId: version.id,
    username,
    server: server ?? '',
    createdAt: createdAt ?? Date.now(),
    modules: modules.map((module) => ({ id: module.id, name: module.name })),
    mods: mods.map((mod) => ({
      projectId: mod.projectId,
      slug: mod.slug,
      title: mod.title,
      author: mod.author,
      ...(mod.source === 'jar'
        ? {
            source: 'jar' as const,
            fileName: mod.fileName,
            loader: mod.loader,
          }
        : {}),
    })),
  };
}

export function manifestFor(record: BuildRecord, version: EaglerVersion) {
  return {
    schema: 'lapis-client-build/v1',
    generatedAt: new Date(record.createdAt).toISOString(),
    build: {
      id: record.id,
      profile: record.username,
      server: record.server || null,
    },
    client: {
      version: version.id,
      minecraft: version.minecraft,
      engine: version.engine,
      protocol: version.protocol,
      pvn: version.pvn,
      clientFile: version.clientFile,
      sourceUrl: version.sourceUrl,
      launchUrl: launchUrlForBuild(record, version),
    },
    modules: record.modules,
    mods: record.mods.map((mod) =>
      mod.source === 'jar'
        ? { ...mod, fileUrl: null }
        : { ...mod, projectUrl: `https://modrinth.com/mod/${mod.slug}` },
    ),
    notes: [
      'The game runs in-page from a locally hosted, Lapis-modified copy of this Eaglercraft build. No redirect is used.',
      'Lapis overlay modules (HUD, Fullbright, Zoom, Chat Spammer) are applied by the local client overlay. Other modules stay in the build profile.',
      'Modrinth entries are catalogued in this build; Eaglercraft mod compatibility depends on the individual port.',
      'Imported .jar mods are read from local files and kept in this browser. The browser client cannot execute Java bytecode, so these jars are catalogued, not loaded.',
    ],
  };
}

export function manifestFilename(record: BuildRecord, version: EaglerVersion): string {
  return `lapis-${version.id.replace(/[^a-z0-9.]/gi, '-')}-${record.id.toLowerCase()}.json`;
}
