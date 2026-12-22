/**
 * Shared API router - the single implementation of the /api/fetch-url and
 * /api/extract routes used by BOTH the deployed static server
 * (.zcode-site/stage/static-server.mjs) and the Vite dev/preview server
 * (vite.config.ts). Parity is by construction: one code path.
 *
 * Guards applied on every route (shared .zcode-site/stage/api-guard.mjs):
 *  - JSON body limit (64 KB) with HTTP 413 on overflow,
 *  - JSON content-type requirement (HTTP 415 otherwise),
 *  - per-IP rate limit per route (env-configurable),
 *  - concurrency cap while an upstream fetch / LLM call is in flight.
 *
 * Zero dependencies - Node built-ins only.
 */

import { FetchBlockedError, parseAllowlist, safeFetch, parseAllowedPorts } from './ssrf-guard.mjs';
import { handleLlmExtract } from './llm-extract.mjs';
import { createApiEndpointConfig, readJsonBody, sendJson } from './api-guard.mjs';

export const FETCH_TIMEOUT_MS = 15000;
export const MAX_CONTENT_BYTES = 3000000; // 3MB of remote content is plenty for text extraction

/* ------------------------------- html -> text ------------------------------ */

/** Strip scripts/styles/tags -> readable plain text; keep <a> hrefs as [url]. */
function htmlToText(html) {
  let title = null;
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (titleMatch) title = titleMatch[1].replace(/\s+/g, ' ').trim().slice(0, 300);

  // Login/paywall signals are only meaningful when the page has little real
  // content - a nav "Log in" link on a long article is NOT a wall.
  const hasPasswordField = /<input[^>]+type=["']?password["']?/i.test(html);
  const hasArticleBody = /<(article|main)\b/i.test(html);
  const loginWords = /(log[ -]?in to your account|403 forbidden|access denied|subscription required to read)/i.test(
    html.slice(0, 20000)
  );
  const loginWallSignals = hasPasswordField || (loginWords && !hasArticleBody);

  let body = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');
  // Keep link hrefs of <a> tags so source URLs inside articles survive
  body = body.replace(/<a\s[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, ' $2 [href: $1] ');
  body = body
    .replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/tr)\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&rsquo;/g, "'")
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/[ \t\u00a0]+/g, ' ')
    .replace(/\n\s*\n\s*\n+/g, '\n\n')
    .trim();
  return { title, text: body, loginWallSignals };
}

/* ----------------------------- response shaper ----------------------------- */

const BODY_ERROR_STATUS = {
  400: 'bad-request',
  405: 'method-not-allowed',
  413: 'payload-too-large',
  415: 'unsupported-type',
};

function bodyErrorResponse(res, body) {
  const status = body.status ?? 400;
  return sendJson(res, status, {
    ok: false,
    status: BODY_ERROR_STATUS[status] ?? 'bad-request',
    error: body.message || 'Bad request',
  });
}

/** Create the shared API router (fetch-url + extract handlers). */
export function createApiRouter() {
  const guards = createApiEndpointConfig();
  const fetchGuard = guards.fetch;
  const extractGuard = guards.extract;

  async function handleFetchUrl(req, res) {
    try {
      if (req.method !== 'POST') return sendJson(res, 405, { error: 'POST only' });

      // Rate limit first (cheap, no body read).
      if (fetchGuard.tryRejectRate(req, res)) return;

      // Read + cap the JSON body (64 KB).
      const body = await readJsonBody(req);
      if (!body.ok) return bodyErrorResponse(res, body);

      // Concurrency cap while the upstream fetch is in flight.
      const release = fetchGuard.tryAcquireSlot();
      if (!release) {
        return sendJson(res, 503, {
          ok: false,
          status: 'busy',
          message: 'The URL proxy is busy right now. Try again in a few seconds.',
        });
      }
      try {
        const rawUrl = String(body.value?.url || '').trim();
        if (!rawUrl) return sendJson(res, 400, { ok: false, status: 'bad-request', error: 'Missing url' });

        let parsed;
        try {
          parsed = new URL(rawUrl);
        } catch {
          return sendJson(res, 400, { ok: false, status: 'invalid-url', error: 'Invalid URL' });
        }
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          return sendJson(res, 400, { ok: false, status: 'protocol', error: 'Only http/https URLs are supported' });
        }

        // SSRF protection (ssrf-guard.mjs): only public IPs, DNS-checked and
        // pinned at connect time, standard web ports only, restricted
        // response content types, and every redirect hop re-validated.
        let upstream;
        try {
          upstream = await safeFetch(parsed.toString(), {
            timeoutMs: FETCH_TIMEOUT_MS,
            maxBytes: MAX_CONTENT_BYTES,
            allowlist: parseAllowlist(process.env.OPSYNTA_FETCH_ALLOWLIST),
            allowedPorts: parseAllowedPorts(process.env.OPSYNTA_FETCH_PORTS),
            headers: {
              'User-Agent':
                'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
              Accept: 'text/html,application/xhtml+xml,application/pdf;q=0.9,*/*;q=0.8',
              'Accept-Language': 'en-US,en;q=0.9',
            },
          });
        } catch (err) {
          const code = err instanceof FetchBlockedError ? err.code : 'network';
          const fail = (status, message) => sendJson(res, 200, { ok: false, status, message, url: rawUrl });
          if (code === 'invalid-url' || code === 'protocol' || code === 'credentials' || code === 'blocked-port') {
            return sendJson(res, 400, { ok: false, status: code, error: err.message });
          }
          if (code === 'blocked-host' || code === 'blocked-address') {
            return fail(
              'blocked',
              'This link points to a private, loopback or internal network address and was blocked for security. Please use a public web page instead.'
            );
          }
          if (code === 'unsupported-type') {
            return fail('unsupported-type', 'This link content type is not a readable web page or text document (HTML, XHTML, text or PDF). Paste the relevant text manually instead.');
          }
          if (code === 'too-large') {
            return fail('too-large', 'The page is too large to process. Please paste the relevant text manually instead.');
          }
          const reason =
            code === 'timeout' ? 'timed out' : code === 'too-many-redirects' ? 'too many redirects' : 'network error or blocked';
          return fail('unreachable', `The page could not be retrieved (${reason}). You can paste the relevant text manually instead.`);
        }

        const finalUrl = upstream.url || rawUrl;
        const contentType = upstream.headers.get('content-type') || '';

        // PDF link - tell the client so it routes through the PDF reader pipeline
        if (/application\/pdf/i.test(contentType) || /\.pdf(\?|$)/i.test(finalUrl)) {
          return sendJson(res, 200, {
            ok: true,
            kind: 'pdf',
            url: finalUrl,
            message:
              'This link points to a PDF document. It will be processed through the PDF reader. If it requires authentication, download the file and upload it manually.',
          });
        }

        if (!upstream.ok) {
          const auth = upstream.status === 401 || upstream.status === 403;
          return sendJson(res, 200, {
            ok: false,
            status: auth ? 'auth-required' : 'http-' + upstream.status,
            message: auth
              ? 'The page requires authentication or blocks automated access. Please paste the relevant text manually instead.'
              : `The server responded with HTTP ${upstream.status}. Please paste the relevant text manually instead.`,
            url: finalUrl,
          });
        }

        const buf = upstream.body;
        const html = buf.toString('utf8');
        const { title, text, loginWallSignals } = htmlToText(html);
        const textLen = text.replace(/\s/g, '').length;
        const effectivelyEmpty = textLen < 250 || (loginWallSignals && textLen < 600);
        if (effectivelyEmpty) {
          return sendJson(res, 200, {
            ok: false,
            status: loginWallSignals && textLen < 600 ? 'auth-required' : 'empty-content',
            message:
              loginWallSignals && textLen < 600
                ? 'The page appears to be a login/payment wall or access-denied page. Its content was NOT processed. Please paste the relevant text manually.'
                : 'Very little readable text was found on this page (it may be built fully in JavaScript). Please paste the relevant text manually instead.',
            url: finalUrl,
          });
        }

        sendJson(res, 200, {
          ok: true,
          status: 'fetched',
          url: finalUrl,
          title: title || null,
          contentType,
          text: text.slice(0, 60000),
        });
      } finally {
        release();
      }
    } catch (err) {
      sendJson(res, 500, { ok: false, status: 'error', message: err?.message || 'Unexpected error' });
    }
  }

  async function handleExtract(req, res) {
    try {
      if (req.method !== 'POST') return sendJson(res, 405, { error: 'POST only' });

      if (extractGuard.tryRejectRate(req, res)) return;

      const body = await readJsonBody(req);
      if (!body.ok) return bodyErrorResponse(res, body);

      const release = extractGuard.tryAcquireSlot();
      if (!release) {
        return sendJson(res, 503, {
          ok: false,
          status: 'busy',
          message: 'The extraction service is busy right now. Try again in a few seconds.',
        });
      }
      try {
        const result = await handleLlmExtract(body.value);
        sendJson(res, result.status, result.json);
      } finally {
        release();
      }
    } catch (err) {
      sendJson(res, 500, { ok: false, status: 'error', message: err?.message || 'Unexpected error' });
    }
  }

  return { handleFetchUrl, handleExtract };
}
