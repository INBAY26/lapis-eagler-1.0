import type { EaglerVersion } from '../types';

export const VERSIONS: EaglerVersion[] = [
  {
    id: '26.3',
    minecraft: '26.3',
    codename: 'ZEUS',
    channel: 'Latest',
    engine: 'WASM-GC',
    protocol: 'Eagler 26.3',
    pvn: null,
    release: 'Oct 2026',
    size: '74.5 MB local',
    clientFile: 'clients/eaglercraft-26.3.html',
    sourceUrl:
      'https://cdn.eaglercraft.net/objects/dl/26.3/eaglercraft-26.3-d1f498e8-660812af.zip',
    accent: '#6f93ff',
    accentDeep: '#2340b8',
    blurb:
      'The newest official Eaglercraft. Rebuilt resource packs, a sturdier multiplayer stack and ViaEagler fallback for older servers. Hosted here with the Lapis overlay.',
    highlights: ['Rebuilt packs', 'ViaEagler', 'Local build'],
    defaultLoader: 'fabric',
  },
  {
    id: '26.2',
    minecraft: '26.2',
    codename: 'ZEUS',
    channel: 'Stable',
    engine: 'WASM-GC',
    protocol: 'Eagler 26.2',
    pvn: null,
    release: '2026',
    size: '73.3 MB local',
    clientFile: 'clients/eaglercraft-26.2.html',
    sourceUrl:
      'https://cdn.eaglercraft.net/objects/dl/26.2/eaglercraft-26.2-2faf0e38-84eef727.zip',
    accent: '#8a7dff',
    accentDeep: '#3b28b5',
    blurb:
      'The zeus line with skins, shared worlds and a full offline build. The safe pick when you want the established 26.x client, running locally in Lapis.',
    highlights: ['Skins', 'Shared worlds', 'Local build'],
    defaultLoader: 'fabric',
  },
  {
    id: '1.21.11',
    minecraft: '1.21.11',
    codename: 'NX BETA',
    channel: 'Community',
    lab: true,
    engine: 'WASM-GC',
    protocol: 'Eagler 1.21.11',
    pvn: null,
    release: 'u1 beta',
    size: '46.6 MB local',
    clientFile: 'clients/eaglercraft-1.21.11.html',
    sourceUrl:
      'https://raw.githubusercontent.com/MilkDromedaStudios/all-of-eaglercraft/a2c27e7ef895e81996304aecdfa92cf2a36362d0/NX%20Eaglercraft%20Mobile%201.21.11%20WASM.html',
    accent: '#6fe3c2',
    accentDeep: '#0e7a63',
    accentInk: '#06140f',
    blurb:
      'Community lab 1.21.11 WASM-GC beta (u1-beta NX mobile build). Lapis hides the mobile launcher and starts it in-page from one button; early port, so expect rough edges. Not an official Eaglercraft release.',
    highlights: ['1.21.11', 'Community lab', 'One-click start'],
    defaultLoader: 'fabric',
  },
  {
    id: '1.12.2',
    minecraft: '1.12.2',
    codename: 'PEYTONPLAYZ',
    channel: 'Legacy',
    engine: 'WASM-GC',
    protocol: 'Eagler 1.12.2',
    pvn: 340,
    release: 'Rolling port',
    size: '22.2 MB local',
    clientFile: 'clients/eaglercraft-1.12.2.html',
    sourceUrl:
      'https://cdn.eaglercraft.net/objects/dl/1.12.2-wasm/eaglercraft1-12-wasm-4680ffd4.zip',
    accent: '#f0a35e',
    accentDeep: '#8f4a15',
    accentInk: '#1b0f05',
    blurb:
      'The 1.12.2 port by PeytonPlayz585, still in development. The WASM-GC build runs well and boots right here, with the Lapis overlay on top.',
    highlights: ['1.12 combat', 'Server support', 'Local build'],
    defaultLoader: 'forge',
  },
];

export const DEFAULT_VERSION_ID = '26.3';

export function getVersion(id: string): EaglerVersion {
  return VERSIONS.find((version) => version.id === id) ?? VERSIONS[0];
}

export const VERSION_RANGE = '1.12.2 · 26.3';
