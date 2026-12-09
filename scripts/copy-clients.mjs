// Adds the generated Eaglercraft clients to a launcher-only build.
//
//   npm run build:full    # dist/ with clients/*.html, for GitHub Pages or Vercel
//
// Freebuff Sites must not use this: its static-asset limit is 25 MiB per file.

import { copyFile, mkdir, stat } from 'node:fs/promises';
import path from 'node:path';

import { clientKeys } from './client-files.mjs';

const root = path.resolve(import.meta.dirname, '..');
const dist = path.join(root, 'dist');

await stat(path.join(dist, 'index.html')).catch(() => {
  throw new Error('dist/index.html is missing - run npm run build first');
});

const keys = await clientKeys(root);
await mkdir(path.join(dist, 'clients'), { recursive: true });

for (const key of keys) {
  const source = path.join(root, key);
  const info = await stat(source).catch(() => null);
  if (!info || info.size < 1_000_000) {
    throw new Error(`${key} is missing or truncated - run npm run prepare-clients`);
  }
  await copyFile(source, path.join(dist, key));
  console.log(`  dist/${key} (${(info.size / 1048576).toFixed(1)} MiB)`);
}

console.log(`Full build: ${keys.length} clients added to dist/.`);
