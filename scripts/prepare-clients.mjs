import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
// Kept outside public/ so a normal Vite build stays under the Sites 25 MiB
// per-file limit; `npm run build:full` copies them into dist/.
const outDir = path.join(root, 'clients');
const wispcraftAsset = path.join(root, 'public', 'clients', 'wispcraft.js');
const wispcraftUrl = 'https://astrobunnystar.github.io/eaglercraft-wispcraft/wispcraft.js';
const expectedWispcraftSha = '45388292d0326c44d6161b91da96e0f4a6c4f5c8b307abb75c84b2a81aa54642';
const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lapis-clients-'));

const builds = [
  {
    version: '26.3',
    url: 'https://cdn.eaglercraft.net/objects/dl/26.3/eaglercraft-26.3-d1f498e8-660812af.zip',
    entry: 'eaglercraft-26.3-d1f498e8.html',
    output: 'eaglercraft-26.3.html',
    bodyMarker: 'position:fixed',
    minBytes: 10_000_000,
    wisp: true,
  },
  {
    version: '26.2',
    url: 'https://cdn.eaglercraft.net/objects/dl/26.2/eaglercraft-26.2-2faf0e38-84eef727.zip',
    entry: 'eaglercraft-26.2-2faf0e38.html',
    output: 'eaglercraft-26.2.html',
    bodyMarker: 'position:fixed',
    minBytes: 10_000_000,
  },
  {
    version: '1.21.11',
    url: 'https://raw.githubusercontent.com/MilkDromedaStudios/all-of-eaglercraft/a2c27e7ef895e81996304aecdfa92cf2a36362d0/NX%20Eaglercraft%20Mobile%201.21.11%20WASM.html',
    output: 'eaglercraft-1.21.11.html',
    direct: true,
    bodyMarker: 'id="game_frame"',
    minBytes: 40_000_000,
    bodyStyle: false,
    community: true,
  },
  {
    version: '1.12.2',
    url: 'https://cdn.eaglercraft.net/objects/dl/1.12.2-wasm/eaglercraft1-12-wasm-4680ffd4.zip',
    entry: 'eaglercraft1-12-wasm.html',
    output: 'eaglercraft-1.12.2.html',
    bodyMarker: 'id="game_frame"',
    minBytes: 10_000_000,
  },
];

function bootMarkup(version, community = false) {
  const eyebrow = community
    ? 'LAPIS CLIENT // COMMUNITY LAB'
    : 'LAPIS CLIENT // LOCAL BUILD';
  const sub = community
    ? 'A community 1.21.11 lab build, running on this page.'
    : 'A modified build, running on this page.';
  return `<div id="lapis-boot" aria-live="polite">
  <div class="lapis-boot-gem" aria-hidden="true"></div>
  <div class="lapis-boot-eyebrow">${eyebrow}</div>
  <h1 class="lapis-boot-title">EAGLERCRAFT <span>${version}</span></h1>
  <p class="lapis-boot-sub">${sub}</p>
  <p class="lapis-boot-build">Loading profile…</p>
  <div class="lapis-boot-bar"><i></i></div>
  <p class="lapis-boot-status">Unpacking the local runtime…</p>
  ${community
    ? `<button type="button" class="lapis-boot-skip" id="lapis-boot-start">Start 1.21.11</button>`
    : `<button type="button" class="lapis-boot-skip" id="lapis-boot-skip" onclick="var b=document.getElementById('lapis-boot');if(b){b.classList.add('is-leaving');setTimeout(function(){if(b.parentNode)b.parentNode.removeChild(b)},420);}">Skip intro</button>`}
</div>`;
}

async function download(url, destination) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Download failed (${response.status}) for ${url}`);
  fs.writeFileSync(destination, Buffer.from(await response.arrayBuffer()));
}

function fileSha(file) {
  return createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

async function ensureWispcraft() {
  if (fs.existsSync(wispcraftAsset) && fileSha(wispcraftAsset) === expectedWispcraftSha) return;
  console.log('Downloading Wispcraft…');
  fs.mkdirSync(path.dirname(wispcraftAsset), { recursive: true });
  await download(wispcraftUrl, wispcraftAsset);
  if (fileSha(wispcraftAsset) !== expectedWispcraftSha) {
    throw new Error('Wispcraft download failed the SHA-256 check');
  }
}

try {
  fs.mkdirSync(outDir, { recursive: true });
  if (builds.some((build) => build.wisp)) await ensureWispcraft();

  for (const build of builds) {
    const zipPath = path.join(tempDir, `${build.version}.zip`);
    const extractDir = path.join(tempDir, build.version);

    console.log(`Downloading Eaglercraft ${build.version}…`);
    await download(build.url, zipPath);

    let sourcePath = zipPath;
    if (!build.direct) {
      fs.mkdirSync(extractDir, { recursive: true });
      execFileSync('unzip', ['-q', zipPath, '-d', extractDir]);
      sourcePath = path.join(extractDir, build.entry);
    }
    let html = fs.readFileSync(sourcePath, 'utf8');

    html = html.replace(
      /<!doctype html>/i,
      `<!doctype html>\n<!-- Lapis Client modified build. Source: ${build.url}. -->`,
    );
    html = html.replace(/<title>[\s\S]*?<\/title>/gi, () => `<title>Lapis Client — Eaglercraft ${build.version}</title>`);
    // Relative paths keep the build working from a sub-path (e.g. a GitHub Pages
    // project site at /<repo>/), not just from the domain root.
    const wispTags = build.wisp
      ? `  <link rel="stylesheet" href="lapis-wispcraft.css" />\n  <script>try{if(!localStorage.getItem('wispcraft_wispurl'))localStorage.setItem('wispcraft_wispurl','wss://anura.pro/')}catch(e){}</script>\n  <script src="wispcraft.js"></script>\n`
      : '';
    const overlayTags = `  <link rel="stylesheet" href="lapis-client.css" />\n  <template id="lapis-boot-template">${bootMarkup(build.version, build.community)}</template>\n${wispTags}  <script src="lapis-client.js" data-lapis-build="${build.version}"></script>\n${build.wisp ? '  <script src="lapis-wispcraft.js"></script>\n' : ''}`;

    if (/<head[^>]*>[\s\S]*?<script\b/i.test(html)) {
      html = html.replace(
        /(<head[^>]*>[\s\S]*?)(<script\b)/i,
        (_match, prefix, firstScript) => `${prefix}${overlayTags}${firstScript}`,
      );
    } else {
      html = html.replace(/<\/head>/i, () => `${overlayTags}</head>`);
    }

    const overlayIndex = html.indexOf('src="lapis-client.js"');
    const nextScriptIndex = html.indexOf('<script', overlayIndex + 1);
    const bootTemplateIndex = html.indexOf('id="lapis-boot-template"');
    const sourceSize = fs.statSync(sourcePath).size;
    const checks = [
      ['real body tag', /<body\b[^>]*>/i.test(html)],
      ['single body tag', (html.match(/<body\b/gi) || []).length === 1],
      ['no malformed body tag', !/<body\$1/i.test(html)],
      ['body attributes preserved', build.bodyStyle === false || /<body\b[^>]*style=/i.test(html)],
      ['body signature', new RegExp(`<body[^>]*${build.bodyMarker}`, 'i').test(html)],
      ['source entry size', sourceSize >= build.minBytes],
      ['boot template once', (html.match(/id="lapis-boot-template"/g) || []).length === 1],
      ['boot marker once', (html.match(/id="lapis-boot"/g) || []).length === 1],
      ['overlay script once', (html.match(/lapis-client\.js/g) || []).length === 1],
      ['overlay stylesheet once', (html.match(/lapis-client\.css/g) || []).length === 1],
      ['overlay before game script', overlayIndex > 0 && nextScriptIndex > overlayIndex],
      ['boot template before script', bootTemplateIndex > 0 && bootTemplateIndex < overlayIndex],
      ['wispcraft relay default', !build.wisp || html.includes("localStorage.setItem('wispcraft_wispurl','wss://anura.pro/')")],
      ['wispcraft script once', !build.wisp || (html.match(/src="wispcraft\.js"/g) || []).length === 1],
      ['wispcraft before overlay', !build.wisp || html.indexOf('src="wispcraft.js"') < overlayIndex],
      ['wispcraft stylesheet once', !build.wisp || (html.match(/lapis-wispcraft\.css/g) || []).length === 1],
      ['wispcraft overlay once', !build.wisp || (html.match(/src="lapis-wispcraft\.js"/g) || []).length === 1],
      ['wispcraft overlay after lapis', !build.wisp || html.indexOf('src="lapis-wispcraft.js"') > overlayIndex],
      [
        'wispcraft only on 26.3',
        build.wisp ||
          (!html.includes('src="wispcraft.js"') && !html.includes('src="lapis-wispcraft.js"')),
      ],
      ['title replaced', html.includes(`<title>Lapis Client — Eaglercraft ${build.version}</title>`)],
      ['community version marker', !build.community || /1\.21\.11/.test(html)],
    ];
    const failed = checks.filter(([, passed]) => !passed).map(([name]) => name);
    if (failed.length > 0) throw new Error(`${build.version} validation failed: ${failed.join(', ')}`);

    const outputPath = path.join(outDir, build.output);
    fs.writeFileSync(outputPath, html);
    console.log(`  wrote ${build.output} (${(html.length / 1048576).toFixed(1)} MB)`);
  }
} finally {
  fs.rmSync(tempDir, { recursive: true, force: true });
}
