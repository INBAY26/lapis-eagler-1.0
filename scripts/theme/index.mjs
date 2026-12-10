import zlib from 'node:zlib';

import { bubbleButton } from './button.mjs';
import { findEntry, patchEntry } from './epk.mjs';
import { tintPNG } from './png.mjs';
import { SPLASHES_TXT } from './splashes.mjs';

/* GUI textures that keep their shape but take the lapis palette. */
const WIDGETS = [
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
].map((path) => `assets/minecraft/textures/gui/sprites/${path}`);

const TITLE = 'assets/minecraft/textures/gui/title/minecraft.png';
const BACKGROUNDS = [
  'assets/minecraft/textures/gui/menu_background.png',
  'assets/minecraft/textures/gui/menu_list_background.png',
  'assets/minecraft/textures/gui/inworld_menu_background.png',
  'assets/minecraft/textures/gui/inworld_menu_list_background.png',
];
const PANORAMA = Array.from(
  { length: 6 },
  (_, i) => `assets/minecraft/textures/gui/title/background/panorama_${i}.png`,
);

const BUTTONS = {
  'assets/minecraft/textures/gui/sprites/widget/button.png': 'normal',
  'assets/minecraft/textures/gui/sprites/widget/button_highlighted.png': 'hot',
  'assets/minecraft/textures/gui/sprites/widget/button_disabled.png': 'disabled',
};

const META = Buffer.from(
  JSON.stringify({ gui: { scaling: { type: 'nine_slice', width: 200, height: 20, border: 9 } } }),
);

function apply(epk, name, run) {
  try {
    return { epk: run(epk), done: true };
  } catch (err) {
    if (/EPK entry missing/.test(String(err))) return { epk, done: false };
    throw err;
  }
}

function recolour(name, mode) {
  return (next) => {
    const entry = findEntry(next, name);
    if (!entry) throw new Error(`EPK entry missing: ${name}`);
    const data = next.subarray(entry.dataStart, entry.dataStart + entry.size - 5);
    return patchEntry(next, name, tintPNG(data, mode));
  };
}

/**
 * Recolour the GUI packed into a client's inline assets.epk. Returns the HTML
 * unchanged for clients that bundle their assets some other way.
 */
export function applyLapisTheme(html) {
  const tag = /(<script type="application\/octet-stream" id="eag-inline-assets-br" data-size=")\d+(" data-raw-size=")\d+(">)([\s\S]*?)(<\/script>)/;
  const match = html.match(tag);
  if (!match) return { html, applied: 0, splash: false };

  let epk = zlib.brotliDecompressSync(Buffer.from(match[4].trim(), 'base64'));
  let applied = 0;
  for (const [name, kind] of Object.entries(BUTTONS)) {
    const png = bubbleButton(kind);
    let result = apply(epk, name, (next) => patchEntry(next, name, png));
    epk = result.epk;
    if (result.done) applied += 1;
    result = apply(epk, `${name}.mcmeta`, (next) => patchEntry(next, `${name}.mcmeta`, META));
    epk = result.epk;
    if (result.done) applied += 1;
  }
  for (const name of WIDGETS) {
    const result = apply(epk, name, recolour(name, 'ui'));
    epk = result.epk;
    if (result.done) applied += 1;
  }
  const rest = [
    [TITLE, 'ui'],
    ...BACKGROUNDS.map((name) => [name, 'soft']),
    ...PANORAMA.map((name) => [name, 'soft']),
  ];
  for (const [name, mode] of rest) {
    const result = apply(epk, name, recolour(name, mode));
    epk = result.epk;
    if (result.done) applied += 1;
  }

  const splashPath = 'assets/minecraft/texts/splashes.txt';
  const splash = apply(epk, splashPath, (next) => patchEntry(next, splashPath, SPLASHES_TXT));
  epk = splash.epk;

  const packed = zlib.brotliCompressSync(epk, {
    params: {
      [zlib.constants.BROTLI_PARAM_QUALITY]: 9,
      [zlib.constants.BROTLI_PARAM_SIZE_HINT]: epk.length,
    },
  });
  const next = html.replace(
    tag,
    (_all, head, mid, tail, _body, end) =>
      `${head}${packed.length}${mid}${epk.length}${tail}${packed.toString('base64')}${end}`,
  );
  return { html: next, applied, splash: splash.done };
}
