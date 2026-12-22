import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { IncomingMessage, ServerResponse } from 'node:http';
// @ts-expect-error — plain ESM module shared with the deployed static server (no .d.ts needed)
import { createApiRouter } from './.zcode-site/stage/proxy-route.mjs';

/**
 * OPSYNTA Global Globe — Vite config
 *
 * Single process, single port (3000). The server-side capabilities are:
 *  - /api/fetch-url  lightweight URL proxy (SSRF-guarded: public IPs only,
 *                    DNS-checked + pinned, every redirect re-validated,
 *                    standard web ports only, restricted response
 *                    content types, rate/concurrency limits)
 *  - /api/extract    optional LLM extraction (OpenAI-compatible, configured
 *                    via OPSYNTA_LLM_* env vars; client falls back to the
 *                    rule-based pipeline when unset)
 * No database, no auth.
 */

/** Attach the shared /api/fetch-url + /api/extract routes (same code as static-server.mjs). */
function attachApi(middlewares: any) {
  // @ts-expect-error — createApiRouter returns untyped handlers from a plain .mjs
  const api = createApiRouter();
  middlewares.use('/api/fetch-url', async (req: IncomingMessage, res: ServerResponse) => {
    await api.handleFetchUrl(req, res);
  });
  middlewares.use('/api/extract', async (req: IncomingMessage, res: ServerResponse) => {
    await api.handleExtract(req, res);
  });
}

function apiPlugin(): Plugin {
  return {
    name: 'opsynta-url-proxy',
    configureServer(server) {
      attachApi(server.middlewares);
    },
    // Same API when served via `vite preview` (production build)
    configurePreviewServer(server) {
      attachApi(server.middlewares);
    },
  };
}

export default defineConfig({
  root: __dirname,
  plugins: [react(), apiPlugin()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    allowedHosts: true as any,
    watch: { ignored: ['**/public/textures/**'] },
  },
  preview: { host: '0.0.0.0', port: 3000, strictPort: true },
  build: {
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      output: {
        manualChunks: {
          pdfjs: ['pdfjs-dist'],
          globe: ['globe.gl', 'three'],
        },
      },
    },
  },
});
