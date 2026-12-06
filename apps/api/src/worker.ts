// ============================================================================
// TABBY — Native Cloudflare Workers Entrypoint
// Single-Worker Unified Architecture:
//   - /api/* -> ElysiaJS (CloudflareAdapter) + Cloudflare D1 (batched FTS5) + Isolate LRU + Edge Cache
//   - /*     -> Cloudflare Workers Static Assets (apps/web/dist React 19 SPA)
// Zero bun:sqlite or node:fs imports -> ultra-small V8 isolate bundle & <5ms global edge speed!
// ============================================================================

import { CloudflareAdapter } from "elysia/adapter/cloudflare-worker";
import { createTabbyApp } from "./app";
import { createD1Driver, type D1DatabaseLike, type TabbyRuntimeEnv } from "./db/driver";

export interface CloudflareWorkerEnv extends TabbyRuntimeEnv {
  DB: D1DatabaseLike;
  ASSETS?: {
    fetch(request: Request): Promise<Response>;
  };
}

let cachedWorkerApp: ReturnType<typeof createTabbyApp> | null = null;
let cachedDbRef: D1DatabaseLike | null = null;

function getWorkerApp(env: CloudflareWorkerEnv) {
  if (!cachedWorkerApp || cachedDbRef !== env.DB) {
    cachedDbRef = env.DB;
    cachedWorkerApp = createTabbyApp({
      driver: createD1Driver(env.DB),
      env,
      adapter: CloudflareAdapter,
    }).compile();
  }
  return cachedWorkerApp;
}

export default {
  async fetch(request: Request, env: CloudflareWorkerEnv): Promise<Response> {
    const url = new URL(request.url);

    // Route all API traffic through compiled ElysiaJS Worker + D1
    if (url.pathname.startsWith("/api/")) {
      const app = getWorkerApp(env);
      return app.fetch(request);
    }

    // Serve Vite + React 19 SPA static assets directly from the same Worker domain (zero CORS!)
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response("Tabby API Worker Running. Visit /api/health or deploy with Static Assets.", {
      status: 200,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  },
};
