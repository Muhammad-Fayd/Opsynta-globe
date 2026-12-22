/**
 * Shared request guards for the local /api/* routes.
 *
 * Used by .zcode-site/stage/proxy-route.mjs, which is the single implementation
 * of the /api/fetch-url and /api/extract routes used by BOTH the deployed
 * static server and the Vite dev/preview server (parity by construction).
 *
 * What is enforced here (and only here, so both servers behave identically):
 *  - JSON body limit (64 KB) with HTTP 413 on overflow,
 *  - JSON content-type requirement (HTTP 415 otherwise),
 *  - per-IP rate limit (sliding window) on each route,
 *  - a concurrency cap while an upstream fetch / LLM call is in flight.
 *
 * Zero dependencies — Node built-ins only.
 */

export const MAX_JSON_BODY_BYTES = 64 * 1024;

export class BodyReadError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'BodyReadError';
    this.status = status;
  }
}

/* ------------------------------ response helper ---------------------------- */

export function sendJson(res, status, body, extraHeaders = {}) {
  const payload = JSON.stringify(body);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Length', Buffer.byteLength(payload));
  for (const [k, v] of Object.entries(extraHeaders)) res.setHeader(k, String(v));
  res.end(payload);
}

/* ------------------------------- body reader ------------------------------- */

/**
 * Read a JSON request body with a hard byte cap.
 * Resolves to { ok: true, value } or { ok: false, status: 400 | 413 | 415, message }.
 */
export function readJsonBody(req, maxBytes = MAX_JSON_BODY_BYTES) {
  return new Promise((resolve) => {
    const contentType = String(req.headers['content-type'] || '');
    if (!/application\/json/.test(contentType)) {
      resolve({ ok: false, status: 415, message: 'Content-Type must be application/json' });
      return;
    }
    let total = 0;
    const chunks = [];
    let finished = false;
    const finish = (r) => {
      if (finished) return;
      finished = true;
      resolve(r);
    };
    req.on('data', (c) => {
      if (finished) return;
      total += c.length;
      if (total > maxBytes) {
        // Stop buffering; the route will reject with 413.
        chunks.length = 0;
        finish({ ok: false, status: 413, message: `Request body exceeds ${maxBytes} bytes` });
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      if (finished) return;
      try {
        const value = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
        finish({ ok: true, value });
      } catch {
        finish({ ok: false, status: 400, message: 'Invalid JSON body' });
      }
    });
    req.on('error', () => finish({ ok: false, status: 400, message: 'Could not read request body' }));
  });
}

/* ------------------------------ client identity ---------------------------- */

export function clientKey(req) {
  const raw =
    (req.socket && req.socket.remoteAddress) ||
    (req.connection && req.connection.remoteAddress) ||
    'unknown';
  return String(raw).startsWith('::ffff:') ? String(raw).slice(7) : String(raw);
}

/* ----------------------------- rate limiting ------------------------------ */

export function parseEnvInt(name, fallback, min = 1, max = 1000) {
  const raw = process.env[name];
  if (raw === undefined || raw === null || raw === '') return fallback;
  const n = Number(String(raw).trim());
  if (!Number.isFinite(n) || n < min || n > max) return fallback;
  return Math.floor(n);
}

class SlidingWindowRateLimiter {
  constructor({ windowMs, max }) {
    this.windowMs = windowMs;
    this.max = max;
    this.hits = new Map(); // key -> array of timestamps
    this.lastPrune = Date.now();
  }

  check(key, now = Date.now()) {
    const windowMs = this.windowMs;
    if (now - this.lastPrune >= windowMs) {
      this.lastPrune = now;
      for (const [k, arr] of this.hits) {
        const fresh = arr.filter((t) => now - t < windowMs);
        if (fresh.length) this.hits.set(k, fresh);
        else this.hits.delete(k);
      }
    }
    let arr = (this.hits.get(key) || []).filter((t) => now - t < windowMs);
    if (arr.length >= this.max) {
      this.hits.set(key, arr);
      const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - arr[0])) / 1000));
      return { allowed: false, retryAfterSec };
    }
    arr.push(now);
    this.hits.set(key, arr);
    // Hard cap on distinct keys so spoofed/many IPs cannot grow the map.
    if (this.hits.size > 5000) {
      const oldest = this.hits.keys().next().value;
      this.hits.delete(oldest);
    }
    return { allowed: true, remaining: this.max - arr.length };
  }
}

/**
 * A per-route guard: sliding-window rate limit + concurrency cap.
 * The caller must call releaseSlot() when the guarded operation finished.
 */
export function createEndpointGuard({ max, concurrency, windowMs = 60000 }) {
  const rate = new SlidingWindowRateLimiter({ windowMs, max });
  let active = 0;

  return {
    tryRejectRate(req, res) {
      const r = rate.check(clientKey(req));
      if (!r.allowed) {
        sendJson(
          res,
          429,
          { ok: false, status: 'rate-limited', message: 'Too many requests — wait a moment and try again.' },
          { 'Retry-After': String(r.retryAfterSec) }
        );
        return true;
      }
      return false;
    },
    tryAcquireSlot() {
      if (active >= concurrency) return false;
      active++;
      return true;
    },
    releaseSlot() {
      if (active > 0) active--;
    },
  };
}

/** Route defaults, overridable via env (for tests / operators). */
export function createApiEndpointConfig() {
  return {
    fetch: createEndpointGuard({
      max: parseEnvInt('OPSYNTA_FETCH_RATE_PER_MIN', 30),
      concurrency: parseEnvInt('OPSYNTA_FETCH_CONCURRENCY', 4),
    }),
    extract: createEndpointGuard({
      max: parseEnvInt('OPSYNTA_EXTRACT_RATE_PER_MIN', 12),
      concurrency: parseEnvInt('OPSYNTA_EXTRACT_CONCURRENCY', 2),
    }),
  };
}
