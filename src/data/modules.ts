import type { LapisModule, ModuleCategory } from '../types';

export const MODULES: LapisModule[] = [
  {
    id: 'lapis-hud',
    name: 'Lapis HUD',
    category: 'HUD',
    description: 'Frame rate, CPS, keystrokes and session time in one clean overlay.',
    icon: 'monitor',
    defaultOn: true,
    badge: 'CORE',
  },
  {
    id: 'fps-boost',
    name: 'FPS Boost',
    category: 'Performance',
    description: 'Culls hidden chunks, trims particles and tightens entity render distance.',
    icon: 'gauge',
    defaultOn: true,
  },
  {
    id: 'toggle-sprint',
    name: 'Toggle Sprint',
    category: 'Combat',
    description: 'Sprint without holding the key. Tap once and keep moving.',
    icon: 'wind',
    defaultOn: true,
  },
  {
    id: 'lapis-cape',
    name: 'Lapis Cape',
    category: 'Cosmetic',
    description: 'An animated lapis cape rendered on your player model.',
    icon: 'flag',
    defaultOn: true,
    badge: 'LP',
  },
  {
    id: 'smooth-zoom',
    name: 'Smooth Zoom',
    category: 'Utility',
    description: 'OptiFine-style zoom on C with adjustable smoothing and scroll.',
    icon: 'search',
    defaultOn: false,
  },
  {
    id: 'fullbright',
    name: 'Fullbright',
    category: 'Visuals',
    description: 'Lifts gamma to the max with a soft night-vision falloff.',
    icon: 'sun',
    defaultOn: false,
  },
  {
    id: 'waypoints',
    name: 'Waypoints',
    category: 'Utility',
    description: 'Drop world markers with distance and direction in the HUD.',
    icon: 'map-pin',
    defaultOn: false,
  },
  {
    id: 'particle-plus',
    name: 'Particles+',
    category: 'Visuals',
    description: 'Crisp hit and break particles with a lapis tint.',
    icon: 'sparkles',
    defaultOn: false,
    badge: 'BETA',
  },
  {
    id: 'chat-tweaks',
    name: 'Chat Tweaks',
    category: 'Utility',
    description: 'Timestamps, infinite scrollback and copy-on-click messages.',
    icon: 'message',
    defaultOn: false,
  },
  {
    id: 'chat-spammer',
    name: 'Chat Spammer',
    category: 'Utility',
    description: 'Repeats a message in game chat on a timer. Set it up in the Click GUI.',
    icon: 'message',
    defaultOn: false,
    badge: 'LIVE',
  },
  {
    id: 'reach-display',
    name: 'Reach Display',
    category: 'Combat',
    description: 'Shows the reach of your last hit, rounded to the block.',
    icon: 'ruler',
    defaultOn: false,
  },
  {
    id: 'toggle-sneak',
    name: 'Toggle Sneak',
    category: 'Utility',
    description: 'Hold a key once to stay crouched. Ideal for bridges.',
    icon: 'ghost',
    defaultOn: false,
  },
  {
    id: 'no-hurt-cam',
    name: 'No Hurt Cam',
    category: 'Combat',
    description: 'Removes the damage tilt so your aim stays put.',
    icon: 'camera-off',
    defaultOn: false,
  },
  {
    id: 'block-outline',
    name: 'Block Outline',
    category: 'Visuals',
    description: 'A crisp outline on the block you are targeting.',
    icon: 'box',
    defaultOn: false,
  },
  {
    id: 'server-motd',
    name: 'Server MOTD',
    category: 'Utility',
    description: 'Pins MOTDs and player counts in the multiplayer list.',
    icon: 'server',
    defaultOn: false,
  },
];

export const OVERLAY_MODULE_IDS: string[] = [
  'lapis-hud',
  'fullbright',
  'smooth-zoom',
  'chat-spammer',
];

export const MODULE_CATEGORIES: Array<'All' | ModuleCategory> = [
  'All',
  'HUD',
  'Performance',
  'Combat',
  'Visuals',
  'Utility',
  'Cosmetic',
];

export const DEFAULT_MODULE_STATE: Record<string, boolean> = Object.fromEntries(
  MODULES.map((module) => [module.id, module.defaultOn]),
);

export interface ModulePreset {
  id: string;
  name: string;
  description: string;
  ids: string[];
}

export const MODULE_PRESETS: ModulePreset[] = [
  {
    id: 'performance',
    name: 'Performance',
    description: 'Max frames. Minimal chrome.',
    ids: ['fps-boost', 'lapis-hud', 'toggle-sprint', 'no-hurt-cam'],
  },
  {
    id: 'pvp',
    name: 'PvP',
    description: 'Clean aim. Loud hits.',
    ids: ['lapis-hud', 'toggle-sprint', 'reach-display', 'no-hurt-cam', 'block-outline', 'particle-plus'],
  },
  {
    id: 'vanilla',
    name: 'Vanilla+',
    description: 'Just enough quality of life.',
    ids: ['lapis-hud', 'smooth-zoom', 'toggle-sprint', 'lapis-cape', 'fullbright'],
  },
];

export const CATEGORY_COLORS: Record<ModuleCategory, string> = {
  HUD: '#6fe6ff',
  Performance: '#5ef0a8',
  Combat: '#ff7b90',
  Visuals: '#c08bff',
  Utility: '#ffc46b',
  Cosmetic: '#6f93ff',
};
