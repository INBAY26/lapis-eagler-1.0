import type { BuildRecord, EaglerVersion, LapisModule, LibraryMod } from '../types';

export const JAVA_CLIENT_FILE = 'clients/eaglercraft-26.3-java.html';

function javaAddress(raw: string): string | null {
  const text = raw.trim().replace(/^java:\/\//i, '');
  if (!text || /[\/?#\s]/.test(text)) return null;
  const parts = text.split(':');
  if (parts.length > 2) return null;
  const host = parts[0].toLowerCase();
  const portText = parts[1] ?? '';
  if (!/^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/.test(host) || !host.includes('.')) return null;
  const port = portText ? Number(portText) : 25565;
  if (!Number.isInteger(port) || port < 1 || port > 65535) return null;
  return `java://${host}${port === 25565 ? '' : `:${port}`}`;
}

export function isJavaServer(server: string | null | undefined): boolean {
  return Boolean(server && /^java:\/\//i.test(server));
}

export function normalizeServer(raw: string): { url: string | null; error: string | null } {
  const value = raw.trim();
  if (!value) return { url: null, error: null };

  if (/^https?:\/\//i.test(value)) {
    return { url: null, error: 'Servers use java:// or wss://, not HTTP.' };
  }

  if (/^java:\/\//i.test(value)) {
    const java = javaAddress(value);
    return java
      ? { url: java, error: null }
      : { url: null, error: 'That Java server address does not look right.' };
  }

  if (/^wss?:\/\//i.test(value)) {
    try {
      const parsed = new URL(value);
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

  /* A bare host is a real Java server. Eaglercraft servers must start wss://. */
  const java = javaAddress(value);
  if (java) return { url: java, error: null };
  return { url: null, error: 'Use a host like donutsmp.net, java://host, or wss://host.' };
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
  if (isJavaServer(server)) {
    const params = new URLSearchParams({ server: server!.replace(/^java:\/\//i, '') });
    return `${JAVA_CLIENT_FILE}?${params.toString()}`;
  }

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
      'Every Lapis module runs live in the local client overlay. HUD and visual modules act on the game page; input modules send keys to the game.',
      'Modrinth entries are catalogued in this build; Eaglercraft mod compatibility depends on the individual port.',
      'Imported .jar mods are read from local files and kept in this browser. The browser client cannot execute Java bytecode, so these jars are catalogued, not loaded.',
    ],
  };
}

export function manifestFilename(record: BuildRecord, version: EaglerVersion): string {
  return `lapis-${version.id.replace(/[^a-z0-9.]/gi, '-')}-${record.id.toLowerCase()}.json`;
}
