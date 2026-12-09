// Production entrypoint for the Lapis Client Freebuff Sites deployment.
//
// Static assets serve the launcher; /clients/*.html is streamed from the R2
// bucket (binding FILES) because those files exceed the 25 MiB static-asset
// limit. There is deliberately no upload route in this module.

import { clientRequest, storageError } from './serve.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    try {
      const client = await clientRequest(request, env, url);
      if (client) return client;
    } catch (error) {
      return storageError(error);
    }

    return env.ASSETS.fetch(request);
  },
};
