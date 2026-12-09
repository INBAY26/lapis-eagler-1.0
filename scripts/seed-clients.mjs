// Uploads the generated Eaglercraft clients into the site's R2 bucket through
// the one-off upload route of `node scripts/build-sites.mjs --seed`.
//
//   node scripts/seed-clients.mjs https://mc2web-lapis.freebuff.site /tmp/lapis-seed.json
//
// The route is removed by the next normal Sites build/deploy.

import { createHash } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';

import { clientKeys } from './client-files.mjs';

const root = path.resolve(import.meta.dirname, '..');
const [base, seedFile] = process.argv.slice(2);

if (!base || !seedFile) {
  console.error('usage: node scripts/seed-clients.mjs <base-url> <seed-json>');
  process.exit(1);
}

const { seedPath } = JSON.parse(await readFile(seedFile, 'utf8'));
const seedUrl = new URL(seedPath, base).toString();

const keys = await clientKeys(root);

for (const key of keys) {
  const file = path.join(root, key);
  const info = await stat(file).catch(() => null);
  if (!info || info.size < 1_000_000) throw new Error(`${key} is missing or truncated`);

  const body = await readFile(file);
  const digest = createHash('sha256').update(body).digest('hex');
  const url = new URL(seedUrl);
  url.searchParams.set('key', key);

  const started = Date.now();
  const response = await fetch(url, {
    method: 'PUT',
    headers: { 'content-type': 'text/html; charset=utf-8' },
    body,
  });
  const result = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(`${key}: upload failed with ${response.status} ${JSON.stringify(result)}`);
  }
  if (!result || result.size !== body.length || result.key !== key) {
    throw new Error(`${key}: upload mismatch ${JSON.stringify(result)}`);
  }

  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  console.log(
    `${key}: ${(body.length / 1048576).toFixed(1)} MiB uploaded in ${seconds}s, sha256 ${digest.slice(0, 16)}…`,
  );
}

const status = await fetch(seedUrl).then((response) => response.json());
if (status.missing.length > 0) {
  throw new Error(`Clients still missing from R2: ${status.missing.join(', ')}`);
}
console.log(`All ${keys.length} clients are in R2.`);
