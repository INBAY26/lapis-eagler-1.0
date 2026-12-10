import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

import { bubbleButton } from './button.mjs';
import { readEPK, themeEPK } from './epk-old.mjs';
import { readAssets, replaceSection, writeAssets } from './epw.mjs';
import { readPNG, tintPNG, writePNG } from './png.mjs';
import { SPLASHES_TXT } from './splashes.mjs';

const root = path.resolve(import.meta.dirname, '..', '..');
const cache = path.join(root, '.cache');
const BASE_1122 = path.join(cache, 'lapis-1.12.2-base.epk');
const LANG_1122 = path.join(cache, 'lapis-1.12.2-en_us.lang');
const BASE_URL = 'https://huggingface.co/spaces/soiz1/Eaglercraft-1.12.2-forge/resolve/main/assets.epk?download=true';
const LANG_URL = 'https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.12.2/assets/minecraft/lang/en_us.lang';

const LEGACY_TITLE = 'assets/minecraft/textures/gui/title/minecraft.png';
const LEGACY_WIDGETS = 'assets/minecraft/textures/gui/widgets.png';
const LEGACY_OPTIONS = 'assets/minecraft/textures/gui/options_background.png';
const LEGACY_PANORAMA = Array.from(
  { length: 6 },
  (_, i) => `assets/minecraft/textures/gui/title/background/panorama_${i}.png`,
);
const LEGACY_SOFT = [
  LEGACY_OPTIONS,
  'assets/minecraft/textures/gui/menu_background.png',
  'assets/minecraft/textures/gui/menu_list_background.png',
  'assets/minecraft/textures/gui/inworld_menu_background.png',
  'assets/minecraft/textures/gui/inworld_menu_list_background.png',
  'assets/minecraft/textures/gui/book.png',
  'assets/minecraft/textures/gui/window.png',
  'assets/minecraft/textures/gui/tabs.png',
  'assets/minecraft/textures/gui/toasts.png',
  'assets/minecraft/textures/gui/server_selection.png',
  'assets/minecraft/textures/gui/world_selection.png',
  'assets/minecraft/textures/gui/spectator_widgets.png',
  'assets/minecraft/textures/gui/recipe_book.png',
  'assets/minecraft/textures/gui/demo_background.png',
  'assets/minecraft/textures/gui/stream_indicator.png',
  'assets/minecraft/textures/gui/advancements/window.png',
  'assets/minecraft/textures/gui/advancements/tabs.png',
  'assets/minecraft/textures/gui/advancements/widgets.png',
  'assets/minecraft/textures/gui/advancements/backgrounds/adventure.png',
  'assets/minecraft/textures/gui/advancements/backgrounds/end.png',
  'assets/minecraft/textures/gui/advancements/backgrounds/husbandry.png',
  'assets/minecraft/textures/gui/advancements/backgrounds/nether.png',
  'assets/minecraft/textures/gui/advancements/backgrounds/stone.png',
  'assets/minecraft/textures/gui/presets/delight.png',
  'assets/minecraft/textures/gui/presets/drought.png',
  'assets/minecraft/textures/gui/presets/isles.png',
  'assets/minecraft/textures/gui/presets/luck.png',
  'assets/minecraft/textures/gui/presets/madness.png',
  'assets/minecraft/textures/gui/presets/chaos.png',
  'assets/minecraft/textures/gui/presets/water.png',
  'assets/minecraft/textures/gui/container/beacon.png',
  'assets/minecraft/textures/gui/container/crafting_table.png',
  'assets/minecraft/textures/gui/container/enchanting_table.png',
  'assets/minecraft/textures/gui/container/generic_54.png',
  'assets/minecraft/textures/gui/container/horse.png',
  'assets/minecraft/textures/gui/container/recipe_background.png',
  'assets/minecraft/textures/gui/container/creative_inventory/tab_inventory.png',
  'assets/minecraft/textures/gui/container/creative_inventory/tab_item_search.png',
];
const LEGACY_UI = [
  'assets/minecraft/textures/gui/bars.png',
];

const MODERN_WIDGETS = [
  'widget/slider.png',
  'widget/slider_highlighted.png',
  'widget/slider_handle.png',
  'widget/slider_handle_highlighted.png',
  'widget/text_field.png',
  'widget/text_field_highlighted.png',
  'widget/tab.png',
  'widget/tab_highlighted.png',
  'widget/tab_selected.png',
  'widget/tab_selected_highlighted.png',
  'widget/scroller.png',
  'widget/scroller_background.png',
  'widget/checkbox.png',
  'widget/checkbox_highlighted.png',
  'widget/checkbox_selected.png',
  'widget/checkbox_selected_highlighted.png',
  'widget/page_backward.png',
  'widget/page_backward_highlighted.png',
  'widget/page_forward.png',
  'widget/page_forward_highlighted.png',
].map((name) => `assets/minecraft/textures/gui/sprites/${name}`);

const MODERN_BUTTONS = {
  'assets/minecraft/textures/gui/sprites/widget/button.png': 'normal',
  'assets/minecraft/textures/gui/sprites/widget/button_highlighted.png': 'hot',
  'assets/minecraft/textures/gui/sprites/widget/button_disabled.png': 'disabled',
};
const MODERN_TITLE = 'assets/minecraft/textures/gui/title/minecraft.png';
const MODERN_BACKGROUNDS = [
  'assets/minecraft/textures/gui/menu_background.png',
  'assets/minecraft/textures/gui/menu_list_background.png',
  'assets/minecraft/textures/gui/inworld_menu_background.png',
  'assets/minecraft/textures/gui/inworld_menu_list_background.png',
];
const MODERN_PANORAMA = Array.from(
  { length: 6 },
  (_, i) => `assets/minecraft/textures/gui/title/background/panorama_${i}.png`,
);
const MODERN_META = Buffer.from(
  JSON.stringify({ gui: { scaling: { type: 'nine_slice', width: 200, height: 20, border: 9 } } }),
);

async function ensure(url, file, validate) {
  if (fs.existsSync(file)) {
    const data = fs.readFileSync(file);
    if (!validate || validate(data)) return data;
  }
  const response = await fetch(url);
  if (!response.ok) throw new Error(`download failed: ${url} (${response.status})`);
  const data = Buffer.from(await response.arrayBuffer());
  if (validate && !validate(data)) throw new Error(`download is invalid: ${url}`);
  fs.mkdirSync(cache, { recursive: true });
  fs.writeFileSync(file, data);
  return data;
}

async function base1122() {
  const local = path.join(root, 'scratch', 'hf-assets.epk');
  if (!fs.existsSync(BASE_1122) && fs.existsSync(local)) {
    fs.mkdirSync(cache, { recursive: true });
    fs.copyFileSync(local, BASE_1122);
  }
  return ensure(BASE_URL, BASE_1122, (data) => data.length > 10_000_000 && data.toString('latin1', 0, 8) === 'EAGPKG$$');
}

async function lang1122() {
  const local = path.join(root, 'scratch', 'en_us-1.12.2.lang');
  if (!fs.existsSync(LANG_1122) && fs.existsSync(local)) {
    fs.mkdirSync(cache, { recursive: true });
    fs.copyFileSync(local, LANG_1122);
  }
  return ensure(LANG_URL, LANG_1122, (data) => data.length > 100_000 && data.toString('utf8').includes('language.name=English'));
}

function xzDecompress(buf) {
  const run = spawnSync('xz', ['-dc'], { input: buf, maxBuffer: 256 * 1024 * 1024 });
  if (run.status !== 0) throw new Error(`xz failed: ${run.stderr || run.error}`);
  return run.stdout;
}

function replace(map, name, data) {
  if (data) map.set(name, data);
}

function tintEntry(files, name, mode) {
  const entry = files.find((file) => file.path === name);
  return entry ? tintPNG(entry.data, mode) : null;
}

function legacyWidgets(files) {
  const entry = files.find((file) => file.path === LEGACY_WIDGETS);
  if (!entry) throw new Error('1.12.2 widgets.png is missing');
  const image = readPNG(tintPNG(entry.data, 'ui'));
  for (const [kind, y] of [['disabled', 46], ['normal', 66], ['hot', 86]]) {
    const bubble = readPNG(bubbleButton(kind));
    for (let row = 0; row < bubble.height; row += 1) {
      const target = ((y + row) * image.width) * 4;
      bubble.rgba.copy(image.rgba, target, row * bubble.width * 4, (row + 1) * bubble.width * 4);
    }
  }
  return writePNG(image.width, image.height, image.rgba);
}

function themeLegacy(base, lang) {
  const files = readEPK(base).files;
  const hasSplash = files.some((file) => file.path === 'assets/minecraft/texts/splashes.txt');
  const map = new Map();
  const text = lang.toString('utf8');
  map.set(
    'assets/minecraft/lang/en_us.lang',
    Buffer.from(/^menu\.credits=/m.test(text) ? text : `${text}\nmenu.credits=Credits\n`, 'utf8'),
  );
  map.set('assets/minecraft/texts/splashes.txt', SPLASHES_TXT);
  map.set(LEGACY_WIDGETS, legacyWidgets(files));
  replace(map, LEGACY_TITLE, tintEntry(files, LEGACY_TITLE, 'ui'));
  for (const name of LEGACY_PANORAMA) replace(map, name, tintEntry(files, name, 'soft'));
  for (const name of LEGACY_SOFT) replace(map, name, tintEntry(files, name, 'soft'));
  for (const name of LEGACY_UI) replace(map, name, tintEntry(files, name, 'ui'));
  const result = themeEPK(base, map);
  return { ...result, applied: result.replaced - (hasSplash ? 1 : 0), splash: hasSplash };
}

function themeModern(base) {
  const files = readEPK(base).files;
  const hasSplash = files.some((file) => file.path === 'assets/minecraft/texts/splashes.txt');
  const map = new Map();
  map.set('assets/minecraft/texts/splashes.txt', SPLASHES_TXT);
  for (const [name, kind] of Object.entries(MODERN_BUTTONS)) {
    map.set(name, bubbleButton(kind));
    const meta = files.find((file) => file.path === `${name}.mcmeta`);
    if (meta) map.set(`${name}.mcmeta`, MODERN_META);
  }
  for (const name of MODERN_WIDGETS) replace(map, name, tintEntry(files, name, 'ui'));
  replace(map, MODERN_TITLE, tintEntry(files, MODERN_TITLE, 'ui'));
  for (const name of MODERN_BACKGROUNDS) replace(map, name, tintEntry(files, name, 'soft'));
  for (const name of MODERN_PANORAMA) replace(map, name, tintEntry(files, name, 'soft'));
  for (const name of [
    'assets/minecraft/textures/gui/options_background.png',
    'assets/eagler/textures/gui/options_background.png',
  ]) replace(map, name, tintEntry(files, name, 'soft'));
  const result = themeEPK(base, map);
  return { ...result, applied: result.replaced - (hasSplash ? 1 : 0), splash: hasSplash };
}

/**
 * Theme the old inline-assets clients. 1.12.2 needs an unencrypted base EPK
 * (the official one is packed with gzip + encryption); 1.21.11 is plain EPK.
 */
export async function applyOldClientTheme(html, version) {
  if (version !== '1.12.2' && version !== '1.21.11') return { html, applied: 0, splash: false };
  const { match, epw } = readAssets(html);
  const entry = 0x60 + 12 * 16;
  const offset = epw.readUInt32LE(entry + 4);
  const compressed = epw.readUInt32LE(entry + 8);
  const section = epw.subarray(offset, offset + compressed);
  const base = version === '1.12.2' ? await base1122() : xzDecompress(section);
  const themed = version === '1.12.2' ? themeLegacy(base, await lang1122()) : themeModern(base);
  const next = replaceSection(epw, 12, themed.epk);
  const output = writeAssets(html, match, next);
  return { html: output, applied: themed.applied, splash: themed.splash, epk: themed.epk.length, epw: next.length };
}
