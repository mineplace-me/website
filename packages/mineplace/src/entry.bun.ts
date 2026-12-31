/*
 * WHAT IS THIS FILE?
 *
 * It's the entry point for the Bun HTTP server when building for production.
 *
 * Learn more about the Bun integration here:
 * - https://qwik.dev/docs/deployments/bun/
 * - https://bun.sh/docs/api/http
 *
 */
import { createQwikRouter } from '@qwik.dev/router/middleware/bun';
import render from './entry.ssr';
import { staticCacheControl } from './static-cache';

// Create the Qwik Router Bun middleware
const { router, notFound, staticFile } = createQwikRouter({
  getClientConn: (request) => ({ ip: server.requestIP(request)?.address }),
  render,
  // Apply cache headers below once we know whether the asset exists.
});

// Allow for dynamic port
const port = Number(Bun.env.PORT ?? 3000);

console.log(`Server started: http://localhost:${port}/`);

const server = Bun.serve({
  async fetch(request: Request) {
    const staticResponse = await staticFile(request);
    if (staticResponse) {
      staticResponse.headers.set(
        'Cache-Control',
        staticResponse.ok
          ? staticCacheControl(new URL(request.url).pathname)
          : 'no-store'
      );
      return staticResponse;
    }

    // Server-side render this request with Qwik Router
    const qwikRouterResponse = await router(request);
    if (qwikRouterResponse) {
      return qwikRouterResponse;
    }

    // Path not found
    return notFound(request);
  },
  port,
});
