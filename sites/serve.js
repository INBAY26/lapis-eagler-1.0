// Shared request handling for the Freebuff Sites worker.
//
// The bundled Eaglercraft clients are 22-74 MiB, above the 25 MiB per-file limit
// for Workers static assets, so they live in the site's R2 bucket (binding
// FILES) and are streamed from here. Everything else is a static asset.

const CLIENT_PATH_PREFIX = '/clients/';
const CLIENT_KEY_PATTERN = /^clients\/[A-Za-z0-9._-]+\.html$/;

export function plain(body, status = 200) {
  return new Response(body, {
    status,
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  });
}

function clientHeaders(object) {
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('content-type', 'text/html; charset=utf-8');
  headers.set('content-length', String(object.size));
  headers.set('cache-control', 'public, max-age=300');
  headers.set('etag', object.httpEtag);
  headers.set('x-content-type-options', 'nosniff');
  headers.set('accept-ranges', 'bytes');
  return headers;
}

function notUploaded(key) {
  return plain(`Lapis Client: ${key} has not been uploaded to this deployment yet.`, 404);
}

function isFresh(request, object) {
  const ifNoneMatch = request.headers.get('if-none-match');
  return Boolean(
    ifNoneMatch && ifNoneMatch.split(',').some((tag) => tag.trim() === object.httpEtag),
  );
}

// Single-range bytes requests only; anything else falls back to the whole file.
function parseRange(header, size) {
  if (!header) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match) return null;
  const [, first, second] = match;
  if (!first && !second) return null;

  if (!first) {
    const suffix = Number(second);
    if (!Number.isSafeInteger(suffix) || suffix <= 0) return null;
    const offset = Math.max(size - suffix, 0);
    return { offset, length: size - offset };
  }

  const offset = Number(first);
  const end = second ? Number(second) : size - 1;
  if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(end)) return null;
  if (offset >= size || offset > end) return { unsatisfiable: true };
  return { offset, length: Math.min(end, size - 1) - offset + 1 };
}

// Returns a response for /clients/*.html, or null when the request belongs to
// the static assets instead.
export async function clientRequest(request, env, url) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return null;
  if (!url.pathname.startsWith(CLIENT_PATH_PREFIX)) return null;

  const key = url.pathname.slice(1);
  if (!CLIENT_KEY_PATTERN.test(key)) return null;

  if (!env.FILES) {
    return plain('Lapis Client: client storage is not configured for this deployment.', 503);
  }

  const rangeHeader = request.method === 'GET' ? request.headers.get('range') : null;

  if (request.method === 'HEAD' || rangeHeader) {
    const metadata = await env.FILES.head(key);
    if (!metadata) return notUploaded(key);

    const headers = clientHeaders(metadata);
    if (isFresh(request, metadata)) return new Response(null, { status: 304, headers });
    if (request.method === 'HEAD') return new Response(null, { headers });

    const range = parseRange(rangeHeader, metadata.size);
    if (range?.unsatisfiable) {
      return new Response(null, {
        status: 416,
        headers: { 'content-range': `bytes */${metadata.size}`, 'accept-ranges': 'bytes' },
      });
    }
    if (range) {
      const part = await env.FILES.get(key, {
        range: { offset: range.offset, length: range.length },
      });
      if (!part) return notUploaded(key);
      const partHeaders = clientHeaders(part);
      partHeaders.set(
        'content-range',
        `bytes ${range.offset}-${range.offset + range.length - 1}/${metadata.size}`,
      );
      return new Response(part.body, { status: 206, headers: partHeaders });
    }
  }

  const object = await env.FILES.get(key);
  if (!object) return notUploaded(key);
  const headers = clientHeaders(object);
  if (isFresh(request, object)) return new Response(null, { status: 304, headers });

  return new Response(object.body, { headers });
}

export function storageError(error) {
  const message = error instanceof Error ? error.message : 'unknown error';
  return plain(`Lapis Client: client storage error (${message}).`, 502);
}
