// Applies the Lapis GUI theme to the generated 26.x clients.
//
//   npm run prepare-clients   # downloads the clients, then runs this file
//
// The 1.12.2 and 1.21.11 clients bundle their assets inside the runtime, so
// they have no inline EPK to recolour and are left unchanged.

import fs from 'node:fs';
import path from 'node:path';

import { applyLapisTheme } from './theme/index.mjs';

const dir = path.resolve(import.meta.dirname, '..', 'clients');
const files = fs.readdirSync(dir).filter((file) => file.endsWith('.html'));
let total = 0;

for (const file of files) {
  const full = path.join(dir, file);
  const html = fs.readFileSync(full, 'utf8');
  if (html.length < 1_000_000) continue;

  const themed = applyLapisTheme(html);
  if (themed.applied === 0) {
    if (/eaglercraft-26\./.test(file)) throw new Error(`${file}: inline GUI pack was not themed`);
    continue;
  }
  if (file.startsWith('eaglercraft-26.') && themed.applied < 37) {
    throw new Error(`${file}: themed ${themed.applied} of 37 GUI textures`);
  }
  fs.writeFileSync(full, themed.html);
  total += themed.applied;
  console.log(`  ${file}: ${themed.applied} GUI textures themed`);
}

console.log(`Lapis GUI theme: ${total} textures across ${files.length} clients.`);
