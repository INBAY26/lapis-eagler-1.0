// Applies the Lapis GUI theme to every generated client.
//
//   npm run prepare-clients   # downloads the clients, then runs this file
//
// 26.x keeps its Brotli inline EPK. 1.12.2 and 1.21.11 carry a data-URI EPW
// with an XZ-compressed EPK in section 12; that section is rebuilt instead.

import fs from 'node:fs';
import path from 'node:path';

import { applyOldClientTheme } from './theme/old.mjs';
import { applyLapisTheme } from './theme/index.mjs';

const dir = path.resolve(import.meta.dirname, '..', 'clients');
const files = fs.readdirSync(dir).filter((file) => file.endsWith('.html'));
let total = 0;

for (const file of files) {
  if (file.endsWith('-java.html')) {
    console.log(`  ${file}: Java client, theme not applied`);
    continue;
  }

  const full = path.join(dir, file);
  const html = fs.readFileSync(full, 'utf8');
  if (html.length < 1_000_000) continue;

  const version = file.match(/eaglercraft-(\d+\.\d+(?:\.\d+)?)\.html/)?.[1];
  if (version === '1.12.2' || version === '1.21.11') {
    const themed = await applyOldClientTheme(html, version);
    if (themed.applied === 0) throw new Error(`${file}: old inline assets EPK was not themed`);
    if (!themed.splash) throw new Error(`${file}: splash text is missing from the EPK`);
    fs.writeFileSync(full, themed.html);
    total += themed.applied;
    console.log(`  ${file}: ${themed.applied} EPK entries themed`);
    continue;
  }

  const themed = applyLapisTheme(html);
  if (themed.applied === 0) {
    if (/eaglercraft-26\./.test(file)) throw new Error(`${file}: inline GUI pack was not themed`);
    continue;
  }
  if (file.startsWith('eaglercraft-26.') && themed.applied < 37) {
    throw new Error(`${file}: themed ${themed.applied} of 37 GUI textures`);
  }
  if (!themed.splash) throw new Error(`${file}: splash text is missing from the EPK`);
  fs.writeFileSync(full, themed.html);
  total += themed.applied;
  console.log(`  ${file}: ${themed.applied} GUI textures themed`);
}

console.log(`Lapis GUI theme: ${total} textures across ${files.length} clients.`);
