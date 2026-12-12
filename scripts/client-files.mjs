// The bundled client filenames, read from the version catalog so the build, the
// seed uploader and the worker always agree on them.

import { readFile } from 'node:fs/promises';
import path from 'node:path';

const EXTRA_CLIENTS = [
  'clients/eaglercraft-26.3-java.html',
  'clients/assets.epk',
  'clients/sounds.epk',
];

export async function clientKeys(root) {
  const source = await readFile(path.join(root, 'src', 'data', 'versions.ts'), 'utf8');
  const keys = [...source.matchAll(/clientFile:\s*'([^']+)'/g)].map((match) => match[1]);
  if (keys.length === 0) throw new Error('No clientFile entries found in src/data/versions.ts');
  return [...new Set([...keys, ...EXTRA_CLIENTS])];
}
