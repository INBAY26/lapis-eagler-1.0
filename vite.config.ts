import { createReadStream, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The generated Eaglercraft clients are 22-75 MiB each. They live in clients/
// instead of public/ because Vite copies public/ into every build, and Freebuff
// Sites rejects any single static file over 25 MiB. `npm run build:full` adds
// them to dist/ for hosts that accept large files (GitHub Pages, Vercel Drop).
// The production Sites worker streams them from R2.
function localClients(root: string) {
  return (
    request: { method?: string; url?: string },
    response: {
      statusCode: number;
      setHeader(name: string, value: string | number): void;
      end(): void;
    },
    next: () => void,
  ) => {
    if (request.method !== 'GET' && request.method !== 'HEAD') return next();

    const pathname = new URL(request.url ?? '/', 'http://localhost').pathname;
    if (!pathname.startsWith('/clients/') || !pathname.endsWith('.html')) return next();

    const file = path.join(root, 'clients', path.basename(pathname));
    if (!existsSync(file)) return next();

    const { size } = statSync(file);
    response.statusCode = 200;
    response.setHeader('Content-Type', 'text/html; charset=utf-8');
    response.setHeader('Content-Length', size);
    response.setHeader('Cache-Control', 'no-store');
    if (request.method === 'HEAD') {
      response.end();
      return;
    }

    createReadStream(file).pipe(response as unknown as NodeJS.WritableStream);
  };
}

function serveLocalClients() {
  return {
    name: 'lapis-serve-local-clients',
    configureServer(server: { config: { root: string }; middlewares: { use(handler: unknown): void } }) {
      server.middlewares.use(localClients(server.config.root));
    },
    configurePreviewServer(server: { config: { root: string }; middlewares: { use(handler: unknown): void } }) {
      server.middlewares.use(localClients(server.config.root));
    },
  };
}

export default defineConfig({
  base: process.env.BASE_PATH || '/',
  plugins: [react(), serveLocalClients()],
});
