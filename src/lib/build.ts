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
    const params = new URLSearchParams({ server: server!.replace(/^java:\/\//i, '') })