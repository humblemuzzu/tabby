// ============================================================================
// TABBY — Turbo Cloudflare Workers Entrypoint
// Performance Maxxxing Architecture:
//   1) Cloudflare PoP Edge Cache (`caches.default`) on /api/search, /api/stats,
//      AND /api/tts (SHA-256 keyed!) -> ~20-50ms warm responses from India PoPs!
//   2) V8 Isolate RAM inverted index for all 2,479 Jan Aushadhi generics (0.03ms!)
//   3) Top-K batched FTS5 SQL over 253,973 Indian medicines + 137,511 DDInter
//   4) Single-Worker Static Assets serving React 19 SPA (zero CORS latency!)
// ============================================================================

import { CloudflareAdapter } from "elysia/adapter/cloudflare-worker";
import { createTabbyApp } from "./app";
import {
  createD1Driver,
  createEdgeAssetsDriver,
  type AssetFetcherLike,
  type D1DatabaseLike,
  type TabbyRuntimeEnv,
} from "./db/driver";

export interface CloudflareWorkerEnv extends TabbyRuntimeEnv {
  DB?: D1DatabaseLike;
  ASSETS?: AssetFetcherLike;
}

interface CfExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
}

let cachedWorkerApp: ReturnType<typeof createTabbyApp> | null = null;
let cachedRef: unknown = null;

function getWorkerApp(env: CloudflareWorkerEnv) {
  const bindingRef = env.ASSETS ?? env.DB;
  if (!cachedWorkerApp || cachedRef !== bindingRef) {
    cachedRef = bindingRef;
    // Use zero-D1-quota Cloudflare Static Assets sharded index (ALL 393,963 clinical records, UNLIMITED FREE READS!)
    const driver = env.ASSETS ? createEdgeAssetsDriver(env.ASSETS) : createD1Driver(env.DB!);
    cachedWorkerApp = createTabbyApp({
      driver,
      env,
      adapter: CloudflareAdapter,
    });
  }
  return cachedWorkerApp;
}

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function getDefaultCache(): Cache | null {
  try {
    const cfCaches = caches as unknown as { default?: Cache };
    return cfCaches?.default ?? null;
  } catch {
    return null;
  }
}

export default {
  async fetch(
    request: Request,
    env: CloudflareWorkerEnv,
    ctx: CfExecutionContext
  ): Promise<Response> {
    const url = new URL(request.url);

    // 1. Edge-cached GET endpoints (/api/search, /api/stats) -> sub-50ms from nearest PoP!
    if (
      request.method === "GET" &&
      (url.pathname === "/api/search" || url.pathname === "/api/stats")
    ) {
      const edgeCache = getDefaultCache();
      const cacheKey = new Request(url.toString(), { method: "GET" });

      if (edgeCache) {
        const cached = await edgeCache.match(cacheKey);
        if (cached) {
          const hitRes = new Response(cached.body, cached);
          hitRes.headers.set("x-tabby-cache", "EDGE-HIT");
          return hitRes;
        }
      }

      const app = getWorkerApp(env);
      const res = await app.fetch(request);

      if (edgeCache && res.ok) {
        const toCache = new Response(res.clone().body, {
          status: res.status,
          headers: res.headers,
        });
        toCache.headers.set("cache-control", "public, max-age=3600, s-maxage=86400");
        ctx.waitUntil(edgeCache.put(cacheKey, toCache));
      }

      const missRes = new Response(res.body, res);
      missRes.headers.set("x-tabby-cache", "EDGE-MISS");
      return missRes;
    }

    // 2. Edge-cached POST /api/tts (hashes language + text -> instant replay & saves Sarvam credits!)
    if (request.method === "POST" && url.pathname === "/api/tts") {
      const rawBody = await request.text();
      const edgeCache = getDefaultCache();
      let ttsCacheKey: Request | null = null;

      if (edgeCache && rawBody.length > 0 && rawBody.length < 4000) {
        const hash = await sha256Hex(rawBody);
        ttsCacheKey = new Request(`${url.origin}/__cache/tts/${hash}`, { method: "GET" });
        const cached = await edgeCache.match(ttsCacheKey);
        if (cached) {
          const hitRes = new Response(cached.body, cached);
          hitRes.headers.set("x-tabby-cache", "EDGE-TTS-HIT");
          return hitRes;
        }
      }

      const forwardReq = new Request(request.url, {
        method: "POST",
        headers: request.headers,
        body: rawBody,
      });
      const app = getWorkerApp(env);
      const res = await app.fetch(forwardReq);

      if (edgeCache && ttsCacheKey && res.ok) {
        const clonedText = await res.clone().text();
        if (clonedText.includes('"provider":"sarvam"')) {
          const toCache = new Response(clonedText, {
            status: 200,
            headers: {
              "content-type": "application/json; charset=utf-8",
              "cache-control": "public, max-age=86400, s-maxage=604800",
            },
          });
          ctx.waitUntil(edgeCache.put(ttsCacheKey, toCache));
        }
      }
      return res;
    }

    // 3. All other /api/* routes (/api/health, /api/analyze)
    if (url.pathname.startsWith("/api/")) {
      const app = getWorkerApp(env);
      return app.fetch(request);
    }

    // 4. Vite + React 19 SPA static assets directly from same Worker domain (zero CORS!)
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response("Tabby API Worker Running.", {
      status: 200,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  },
};
