export type TabId = 'play' | 'mods' | 'modules' | 'builds';

export type IconName =
  | 'play'
  | 'puzzle'
  | 'sliders'
  | 'package'
  | 'arrow-right'
  | 'plus'
  | 'check'
  | 'check-circle'
  | 'x'
  | 'search'
  | 'download'
  | 'trash'
  | 'copy'
  | 'external'
  | 'info'
  | 'refresh'
  | 'chevron-down'
  | 'chevron-right'
  | 'terminal'
  | 'sparkles'
  | 'user'
  | 'globe'
  | 'server'
  | 'link'
  | 'clock'
  | 'box'
  | 'monitor'
  | 'gauge'
  | 'wind'
  | 'sun'
  | 'flag'
  | 'map-pin'
  | 'message'
  | 'ruler'
  | 'ghost'
  | 'camera-off'
  | 'alert'
  | 'target'
  | 'layers'
  | 'crosshair'
  | 'scan'
  | 'sword'
  | 'hammer';

export type VersionChannel = 'Latest' | 'Stable' | 'Legacy' | 'Community';

export interface EaglerVersion {
  id: string;
  minecraft: string;
  codename: string;
  channel: VersionChannel;
  lab?: boolean;
  engine: string;
  protocol: string;
  pvn: number | null;
  release: string;
  size: string;
  clientFile: string;
  sourceUrl: string;
  accent: string;
  accentDeep: string;
  accentInk?: string;
  blurb: string;
  highlights: string[];
  defaultLoader: 'fabric' | 'forge';
}

export type ModuleCategory =
  | 'HUD'
  | 'Performance'
  | 'Combat'
  | 'Visuals'
  | 'Utility'
  | 'World'
  | 'Bots'
  | 'Exploits'
  | 'Cosmetic';

export interface ModuleOption {
  key: string;
  label: string;
  kind: 'select' | 'range';
  values?: string[];
  min?: number;
  max?: number;
  step?: number;
  default: string | number;
  unit?: string;
}

export interface LapisModule {
  id: string;
  name: string;
  category: ModuleCategory;
  description: string;
  icon: IconName;
  defaultOn: boolean;
  badge?: string;
  options?: ModuleOption[];
}

export type ModSource = 'modrinth' | 'jar';

export interface LibraryMod {
  projectId: string;
  slug: string;
  title: string;
  author: string;
  description: string;
  iconUrl: string | null;
  downloads: number;
  categories: string[];
  enabled: boolean;
  addedAt: number;
  source?: ModSource;
  fileName?: string;
  fileSize?: number;
  loader?: string;
  gameVersions?: string[];
  modVersion?: string;
  sha256?: string;
}

export interface BuildRecord {
  id: string;
  versionId: string;
  username: string;
  server: string;
  createdAt: number;
  modules: Array<{ id: string; name: string }>;
  mods: Array<{
    projectId: string;
    slug: string;
    title: string;
    author: string;
    source?: ModSource;
    fileName?: string;
    loader?: string;
  }>;
}

export type ToastTone = 'info' | 'success' | 'error';

export interface ToastMessage {
  id: number;
  text: string;
  tone: ToastTone;
}
