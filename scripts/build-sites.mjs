// Builds the Freebuff Sites deployment bundle.
//
// The four generated Eaglercraft clients are 22-74 MiB each, above the 25 MiB
// per-file limit for Workers static assets, so they are not part of the static
// bundle. They live in clients/ (outside public/, so a normal build never
// copies them), are uploaded once into the site's R2 bucket and are served by
// sites/worker.js. Everything else (the launcher, its JS/CSS and the Lapis
// overlay) is a normal static asset.
//
//   node scripts/build-sites.mjs           # production bundle, no upload route
//   node scripts/build-sites.mjs --seed    # same bundle plus a one-off upload route
//
// With --seed the upload URL is written to lapis-seed.json in the OS temp
// directory for scripts/seed-clients.mjs. Deploy the production bundle again
// afterwards, which removes the upload route.

import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { cp, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { clientKeys } from './client-files.mjs';

const root = path.resolve(import.meta.dirname, '..');
const outDir = path.join(root, 'sites-dist');
const staticDir = path.join(outDir, 'static');
const overlayFiles = ['lapis-client.js', 'lapis-client.css'];
const STATIC_ASSET_LIMIT = 25 * 1024 * 1024;
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const seedFile = path.join(os.tmpdir(), 'lapis-seed.json');

const seed = process.argv.includes('--seed');

const keys = await clientKeys(root);
for (const key of keys) {
  const info = await stat(path.join(root, key)).catch(() => null);
  if (!info || info.size < 1_000_000) {
    throw new Error(`${key} is missing or truncated - run npm run prepare-clients`);
  }
}

await rm(outDir, { recursive: true, force: true });

console.log('Typechecking…');
execFileSync(npx, ['tsc', '--noEmit'], { cwd: root, stdio: 'inherit' });

console.log('Building the launcher…');
execFileSync(npx, ['vite', 'build', '--outDir', 'sites-dist/static', '--emptyOutDir'], {
  cwd: root,
  stdio: 'inherit',
});

await mkdir(path.join(staticDir, 'clients'), { recursive: true });
for (const file of overlayFiles) {
  await cp(path.join(root, 'public', 'clients', file), path.join(staticDir, 'clients', file));
}

// The production bundle contains no upload code; the seed bundle swaps in a
// throwaway entrypoint with a random, unlisted upload path. Vite copies the
// small overlay from public/; the explicit copy below keeps it guaranteed.
const modules = seed ? ['seed.js', 'seed-path.js', 'client-keys.js', 'serve.js'] : ['worker.js', 'serve.js'];
let seedPath = '';
for (const file of modules) {
  if (file === 'seed-path.js' || file === 'client-keys.js') continue;
  await cp(path.join(root, 'sites', file), path.join(outDir, file));
}
if (seed) {
  seedPath = `/__lapis-seed/${randomBytes(24).toString('hex')}`;
  await writeFile(path.join(outDir, 'seed-path.js'), `export const SEED_PATH = '${seedPath}';\n`);
  await writeFile(
    path.join(outDir, 'client-keys.js'),
    `export const CLIENT_KEYS = ${JSON.stringify(keys, null, 2)};\n`,
  );
  await writeFile(seedFile, JSON.stringify({ seedPath }, null, 2), { mode: 0o600 });
}

for (const file of modules) {
  execFileSync(process.execPath, ['--check', path.join(outDir, file)], { stdio: 'inherit' });
}

const manifest = {
  entrypoint: seed ? 'seed.js' : 'worker.js',
  compatibilityDate: '2026-10-01',
  modules: modules.map((name) => ({ name, type: 'esm', path: `./${name}` })),
  assetsDirectory: './static',
  // No client-side router: unmatched paths must reach the worker so it can
  // serve /clients/* from R2 instead of falling back to index.html.
  spa: false,
};
await writeFile(path.join(outDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);

// Guard the platform limit that failed the automatic Publish build.
const staticFiles = (await readdir(staticDir, { recursive: true, withFileTypes: true }))
  .filter((entry) => entry.isFile())
  .map((entry) => path.join(entry.parentPath ?? entry.path, entry.name));
for (const file of staticFiles) {
  const { size } = await stat(file);
  if (size > STATIC_ASSET_LIMIT) {
    throw new Error(
      `${path.relative(outDir, file)} is ${(size / 1048576).toFixed(1)} MiB, over the 25 MiB static asset limit`,
    );
  }
}

if (seed) console.log(`One-off upload route: ${seedPath} (recorded in ${seedFile})`);

console.log(`\nSites bundle: ${path.relative(root, outDir)}`);
console.log(`  entrypoint: ${manifest.entrypoint}`);
console.log(`  static files: ${staticFiles.length}`);
console.log(`  clients served from R2: ${keys.length} (${keys.join(', ')})`);
