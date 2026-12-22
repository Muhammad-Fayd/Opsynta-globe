/**
 * SSRF guard for the /api/fetch-url proxy.
 *
 * Shared by the deployed server (.zcode-site/stage/static-server.mjs) and the
 * Vite dev/preview server (vite.config.ts) so both enforce exactly the same
 * rules:
 *
 *  1. Only http/https URLs without embedded credentials.
 *  2. Hostnames that are loopback / local / single-label are rejected by name.
 *  3. Every hostname is resolved with DNS and ALL returned addresses must be
 *     public (private, loopback, link-local, CGNAT, multicast, reserved,
 *     documentation and IPv4-mapped / NAT64 / 6to4 / Teredo IPv6 forms are
 *     blocked).
 *  4. The validated IP is pinned for the actual connection (custom `lookup`),
 *     so a DNS-rebinding answer cannot swap in a private IP afterwards.
 *  5. Redirects are followed manually (max 5). Every hop goes through the same
 *     validation — a public URL that 302s to 169.254.169.254 or 127.0.0.1 is
 *     blocked before any connection is made.
 *  6. Optional hostname allowlist via OPSYNTA_FETCH_ALLOWLIST (comma-separated
 *     domains, e.g. "reuters.com,lloydslist.com"). It can only narrow access,
 *     never widen it past the IP rules.
 *
 * Zero dependencies — Node built-ins only.
 */

import dns from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';

export const MAX_REDIRECTS = 5;

/** Standard web ports only, overridable via OPSYNTA_FETCH_PORTS. */
export const DEFAULT_FETCH_PORTS = [80, 443];

/** Response content types the proxy will download/convert for text extraction. */
export const ALLOWED_RESPONSE_CONTENT_TYPES = new Set([
  'text/html',
  'application/xhtml+xml',
  'text/plain',
  'application/pdf',
]);

export class FetchBlockedError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'FetchBlockedError';
    this.code = code;
  }
}

/* ----------------------------- IPv4 ranges ------------------------------- */

/** [base address, prefix length] — everything that must never be fetched. */
const V4_BLOCKS = [
  ['0.0.0.0', 8], // "this" network / unspecified
  ['10.0.0.0', 8], // RFC 1918 private
  ['100.64.0.0', 10], // CGNAT shared address space
  ['127.0.0.0', 8], // loopback
  ['169.254.0.0', 16], // link-local (cloud metadata 169.254.169.254)
  ['172.16.0.0', 12], // RFC 1918 private
  ['192.0.0.0', 24], // IETF protocol assignments
  ['192.0.2.0', 24], // TEST-NET-1
  ['192.88.99.0', 24], // 6to4 relay anycast (deprecated)
  ['192.168.0.0', 16], // RFC 1918 private
  ['198.18.0.0', 15], // benchmarking (RFC 2544)
  ['198.51.100.0', 24], // TEST-NET-2
  ['203.0.113.0', 24], // TEST-NET-3
  ['224.0.0.0', 4], // multicast
  ['240.0.0.0', 4], // reserved + broadcast 255.255.255.255
];

const V4_BLOCK_INTS = V4_BLOCKS.map(([base, bits]) => {
  const int = base.split('.').reduce((acc, part) => ((acc << 8) | Number(part)) >>> 0, 0);
  const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
  return { net: (int & mask) >>> 0, mask };
});

function isBlockedIPv4(ip) {
  const parts = ip.split('.');
  if (parts.length !== 4) return true;
  let int = 0;
  for (const part of parts) {
    const n = Number(part);
    if (!Number.isInteger(n) || n < 0 || n > 255) return true;
    int = (int << 8) | n;
  }
  int >>>= 0;
  return V4_BLOCK_INTS.some(({ net, mask }) => ((int & mask) >>> 0) === net);
}

/* ----------------------------- IPv6 ranges ------------------------------- */

/** Parse an IPv6 literal (optionally with an embedded dotted-quad) into 16 bytes. */
function ipv6ToBytes(ip) {
  let s = ip.toLowerCase();
  if (s.includes('%')) return null; // zone id (fe80::1%eth0 etc.) — reject
  const lastColon = s.lastIndexOf(':');
  if (lastColon < 0) return null;
  const tail = s.slice(lastColon + 1);
  if (tail.includes('.')) {
    if (!net.isIPv4(tail)) return null;
    const p = tail.split('.').map(Number);
    s = s.slice(0, lastColon + 1) + ((p[0] << 8) | p[1]).toString(16) + ':' + ((p[2] << 8) | p[3]).toString(16);
  }
  const halves = s.split('::');
  if (halves.length > 2) return null;
  const parseGroups = (part) => (part ? part.split(':').filter((x) => x !== '').map((x) => parseInt(x, 16)) : []);
  const head = parseGroups(halves[0]);
  const rest = halves.length === 2 ? parseGroups(halves[1]) : [];
  let groups;
  if (halves.length === 2) {
    const missing = 8 - head.length - rest.length;
    if (missing < 0) return null;
    groups = [...head, ...Array(missing).fill(0), ...rest];
  } else {
    groups = head;
  }
  if (groups.length !== 8) return null;
  if (groups.some((n) => !Number.isInteger(n) || n < 0 || n > 0xffff)) return null;
  const bytes = [];
  for (const g of groups) bytes.push(g >> 8, g & 0xff);
  return bytes;
}

function bytesToIPv4(bytes, offset) {
  return `${bytes[offset]}.${bytes[offset + 1]}.${bytes[offset + 2]}.${bytes[offset + 3]}`;
}

function isBlockedIPv6(ip) {
  const b = ipv6ToBytes(ip);
  if (!b) return true;
  const zeros = (from, to) => b.slice(from, to).every((x) => x === 0);

  // :: (unspecified) and ::1 (loopback)
  if (zeros(0, 15) && (b[15] === 0 || b[15] === 1)) return true;

  // ::ffff:0:0/96 — IPv4-mapped: judge the embedded IPv4 address
  if (zeros(0, 10) && b[10] === 0xff && b[11] === 0xff) return isBlockedIPv4(bytesToIPv4(b, 12));

  // ::/96 — deprecated IPv4-compatible (covers :: and ::1 again)
  if (zeros(0, 12)) return true;

  // 64:ff9b::/96 — NAT64 well-known prefix: judge the embedded IPv4 address
  if (b[0] === 0x00 && b[1] === 0x64 && b[2] === 0xff && b[3] === 0x9b && zeros(4, 12)) {
    return isBlockedIPv4(bytesToIPv4(b, 12));
  }
  // 64:ff9b:1::/48 — local-use NAT64: always blocked
  if (b[0] === 0x00 && b[1] === 0x64 && b[2] === 0xff && b[3] === 0x9b && b[4] === 0x00 && b[5] === 0x01) return true;

  // 2002::/16 — 6to4: judge the embedded IPv4 address
  if (b[0] === 0x20 && b[1] === 0x02) return isBlockedIPv4(bytesToIPv4(b, 2));

  // 2001::/32 — Teredo tunnelling
  if (b[0] === 0x20 && b[1] === 0x01 && b[2] === 0x00 && b[3] === 0x00) return true;
  // 2001:10::/28 and 2001:20::/28 — ORCHID
  if (b[0] === 0x20 && b[1] === 0x01 && b[2] === 0x00 && (b[3] & 0xf0) === 0x10) return true;
  if (b[0] === 0x20 && b[1] === 0x01 && b[2] === 0x00 && (b[3] & 0xf0) === 0x20) return true;

  // 100::/64 — discard-only
  if (b[0] === 0x01 && b[1] === 0x00 && zeros(2, 8)) return true;

  // Documentation / reserved ranges
  if (b[0] === 0x20 && b[1] === 0x01 && b[2] === 0x0d && b[3] === 0xb8) return true; // 2001:db8::/32
  if (b[0] === 0x3f && b[1] === 0xff && (b[2] & 0xf0) === 0x00) return true; // 3fff::/20 (docs)

  // fc00::/7 — unique local
  if ((b[0] & 0xfe) === 0xfc) return true;
  // fe80::/10 — link-local
  if (b[0] === 0xfe && (b[1] & 0xc0) === 0x80) return true;
  // fec0::/10 — deprecated site-local
  if (b[0] === 0xfe && (b[1] & 0xc0) === 0xc0) return true;
  // ff00::/8 — multicast
  if (b[0] === 0xff) return true;

  return false;
}

/** True when the address must NOT be contacted by the proxy. */
export function isBlockedAddress(ip) {
  const kind = net.isIP(String(ip || ''));
  if (kind === 4) return isBlockedIPv4(ip);
  if (kind === 6) return isBlockedIPv6(ip);
  return true; // anything unparseable is treated as unsafe
}

/* ----------------------------- host / URL checks ------------------------- */

/** Parse a comma-separated port list (e.g. "80, 443") into integers. */
export function parseAllowedPorts(value, fallback = DEFAULT_FETCH_PORTS) {
  const list = Array.isArray(value) ? value : String(value || '')
    .split(',')
    .map((s) => Number(String(s).trim()))
    .filter((n) => Number.isInteger(n) && n > 0 && n < 65536);
  if (list.length > 0) return [...new Set(list)];
  if (Array.isArray(fallback) && fallback.length) return [...new Set(fallback)];
  return [...DEFAULT_FETCH_PORTS];
}

/** The effective destination port for a parsed URL (no explicit port). */
export function urlPort(url) {
  if (url.port) return Number(url.port);
  return url.protocol === 'https:' ? 443 : 80;
}

/** Response content-type is allowed only for these media types (params stripped). */
export function isAllowedResponseContentType(contentTypeHeader) {
  const ct = String(contentTypeHeader || '').split(';')[0].trim().toLowerCase();
  return ALLOWED_RESPONSE_CONTENT_TYPES.has(ct);
}

/** Throw for a 2xx (non-redirect) response with a non-downloadable content type. */
export function validateResponseContentType(statusCode, contentTypeHeader) {
  if (statusCode >= 200 && statusCode < 300 && !/^application\/pdf/i.test(contentTypeHeader)) {
    if (!isAllowedResponseContentType(contentTypeHeader)) {
      throw new FetchBlockedError(
        'unsupported-type',
        `Response content-type "${contentTypeHeader || '(none)'}" is not allowed (HTML, XHTML, text or PDF only).`
      );
    }
  }
}

const BLOCKED_HOSTNAMES = new Set(['localhost', 'localhost.localdomain', 'ip6-localhost', 'ip6-loopback', 'metadata', 'metadata.google.internal', 'instance-data']);
const BLOCKED_SUFFIXES = ['.localhost', '.local', '.localdomain', '.internal', '.intranet', '.lan', '.home.arpa', '.corp', '.private'];

function hostnameBlockedByRules(hostname) {
  const host = String(hostname || '').toLowerCase().replace(/\.$/, '');
  if (!host) return true;
  if (host.includes('%')) return true;
  if (BLOCKED_HOSTNAMES.has(host)) return true;
  if (BLOCKED_SUFFIXES.some((suffix) => host.endsWith(suffix))) return true;
  if (net.isIP(host)) return false; // literal IPs are validated as addresses
  // Single-label names ("intranet", "router") resolve through local search domains.
  if (!host.includes('.')) return true;
  return false;
}

/** Parse OPSYNTA_FETCH_ALLOWLIST ("a.com, *.b.org") into lowercase suffixes. */
export function parseAllowlist(value) {
  return String(value || '')
    .split(',')
    .map((entry) =>
      entry
        .trim()
        .toLowerCase()
        .replace(/^https?:\/\//, '')
        .replace(/\/.*$/, '')
        .replace(/^\*\./, '')
        .replace(/\.$/, '')
    )
    .filter(Boolean);
}

function hostMatchesAllowlist(hostname, allowlist) {
  const host = hostname.toLowerCase().replace(/\.$/, '');
  return allowlist.some((entry) => host === entry || host.endsWith('.' + entry));
}

function normalizeTarget(rawUrl, allowlist, allowedPorts) {
  let url;
  try {
    url = new URL(String(rawUrl || '').trim());
  } catch {
    throw new FetchBlockedError('invalid-url', 'Invalid URL');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new FetchBlockedError('protocol', 'Only http/https URLs are supported');
  }
  if (url.username || url.password) {
    throw new FetchBlockedError('credentials', 'URLs with embedded credentials are not allowed');
  }
  const host = url.hostname.replace(/^\[|\]$/g, '');
  if (hostnameBlockedByRules(host)) {
    throw new FetchBlockedError('blocked-host', 'Blocked host');
  }
  if (net.isIP(host) && isBlockedAddress(host)) {
    throw new FetchBlockedError('blocked-address', 'Blocked private or reserved IP address');
  }
  if (!allowedPorts || !allowedPorts.includes(urlPort(url))) {
    throw new FetchBlockedError('blocked-port', 'Only standard web ports (80, 443) are allowed for this link.');
  }
  if (allowlist.length > 0 && !hostMatchesAllowlist(host, allowlist)) {
    throw new FetchBlockedError('blocked-host', 'Host is not on the allowlist');
  }
  return { url, host };
}

/* ----------------------------- network layer ----------------------------- */

/** Resolve a hostname and reject it unless every returned address is public. */
async function resolveTarget(host) {
  const literal = net.isIP(host);
  if (literal) {
    if (isBlockedAddress(host)) throw new FetchBlockedError('blocked-address', 'Blocked private or reserved IP address');
    return { address: host, family: literal };
  }
  let results;
  try {
    results = await dns.promises.lookup(host, { all: true, verbatim: true });
  } catch {
    throw new FetchBlockedError('resolve', 'DNS lookup failed');
  }
  if (!results || results.length === 0) throw new FetchBlockedError('resolve', 'DNS lookup returned no addresses');
  for (const r of results) {
    if (isBlockedAddress(r.address)) throw new FetchBlockedError('blocked-address', 'Blocked private or reserved IP address');
  }
  const preferred = results.find((r) => r.family === 4) ?? results[0];
  return { address: preferred.address, family: preferred.family };
}

/** `lookup` implementation that pins the connection to the validated address. */
function pinnedLookup(pinned) {
  return (_hostname, options, callback) => {
    if (typeof options === 'function') {
      callback = options;
      options = {};
    }
    if (options && options.all) callback(null, [{ address: pinned.address, family: pinned.family }]);
    else callback(null, pinned.address, pinned.family);
  };
}

function headerGetter(rawHeaders) {
  return {
    get(name) {
      const v = rawHeaders[String(name).toLowerCase()];
      return Array.isArray(v) ? v.join(', ') : v ?? null;
    },
  };
}

function requestOnce(target, pinned, { headers, deadline, maxBytes }) {
  return new Promise((resolve, reject) => {
    const remaining = deadline - Date.now();
    if (remaining <= 0) return reject(new FetchBlockedError('timeout', 'Request timed out'));

    let settled = false;
    let timer = null;
    const finish = (fn, value) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      fn(value);
    };

    const mod = target.protocol === 'https:' ? https : http;
    let req;
    try {
      req = mod.request(
        target,
        {
          method: 'GET',
          headers: { ...headers, 'Accept-Encoding': 'identity' },
          lookup: pinnedLookup(pinned),
          agent: false,
        },
        (res) => {
          const status = res.statusCode ?? 0;
          const isRedirect = status >= 300 && status < 400 && Boolean(res.headers.location);
          const contentType = String(res.headers['content-type'] || '');

          // Only a limited set of media types may be downloaded / converted.
          if (status >= 200 && status < 300 && !isRedirect) {
            try {
              validateResponseContentType(status, contentType);
            } catch (e) {
              res.destroy();
              finish(reject, e);
              return;
            }
          }

          if (isRedirect || status < 200 || status >= 300 || /^application\/pdf/i.test(contentType)) {
            // No need to download redirect / error / PDF bodies.
            res.destroy();
            finish(resolve, { statusCode: status, headers: res.headers, body: Buffer.alloc(0) });
            return;
          }

          const declared = Number(res.headers['content-length'] || 0);
          if (declared > maxBytes) {
            res.destroy();
            req.destroy();
            finish(reject, new FetchBlockedError('too-large', 'Response is too large'));
            return;
          }

          const chunks = [];
          let total = 0;
          res.on('data', (chunk) => {
            total += chunk.length;
            if (total > maxBytes) {
              res.destroy();
              req.destroy();
              finish(reject, new FetchBlockedError('too-large', 'Response is too large'));
              return;
            }
            chunks.push(chunk);
          });
          res.on('end', () => finish(resolve, { statusCode: status, headers: res.headers, body: Buffer.concat(chunks) }));
          res.on('error', () => finish(reject, new FetchBlockedError('network', 'network error')));
        }
      );
    } catch {
      return reject(new FetchBlockedError('network', 'network error'));
    }

    timer = setTimeout(() => {
      req.destroy();
      finish(reject, new FetchBlockedError('timeout', 'Request timed out'));
    }, remaining);
    req.on('error', () => finish(reject, new FetchBlockedError('network', 'network error')));
    req.end();
  });
}

/**
 * Fetch a public http/https URL with full SSRF protection.
 * Resolves to { ok, status, url (final), headers (with .get), body: Buffer }.
 * Throws FetchBlockedError with code:
 *   invalid-url | protocol | credentials | blocked-host | blocked-address |
 *   blocked-port | resolve | timeout | network | too-large |
 *   too-many-redirects | unsupported-type
 *
 * Advanced test hooks (never used by the server routes): `_resolveHost`
 * replaces DNS resolution (receives the hostname), `_requestOnce`
 * replaces the single HTTP hop. Used by the unit tests to exercise the
 * redirect / content-type / port rules deterministically.
 */
export async function safeFetch(rawUrl, opts = {}) {
  const timeoutMs = opts.timeoutMs ?? 15000;
  const maxBytes = opts.maxBytes ?? 3_000_000;
  const allowlist = Array.isArray(opts.allowlist) ? opts.allowlist : parseAllowlist(opts.allowlist);
  const allowedPorts = Array.isArray(opts.allowedPorts) ? opts.allowedPorts : parseAllowedPorts(process.env.OPSYNTA_FETCH_PORTS);
  const headers = opts.headers ?? {};
  const deadline = Date.now() + timeoutMs;
  const resolveHost = opts._resolveHost || resolveTarget;
  const requestOnceFn = opts._requestOnce || requestOnce;
  let current = String(rawUrl || '').trim();

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const { url, host } = normalizeTarget(current, allowlist, allowedPorts);
    const pinned = await resolveHost(host);
    const res = await requestOnceFn(url, pinned, { headers, deadline, maxBytes });

    const location = res.headers.location;
    if (res.statusCode >= 300 && res.statusCode < 400 && location) {
      if (hop === MAX_REDIRECTS) throw new FetchBlockedError('too-many-redirects', 'Too many redirects');
      try {
        // Validate relative / protocol-relative redirect targets against the current URL.
        current = new URL(String(location), url).toString();
      } catch {
        throw new FetchBlockedError('invalid-url', 'Invalid redirect target');
      }
      continue; // next hop re-runs every host / DNS / IP check
    }

    return {
      ok: res.statusCode >= 200 && res.statusCode < 300,
      status: res.statusCode,
      url: url.toString(),
      headers: headerGetter(res.headers),
      body: res.body,
    };
  }

  throw new FetchBlockedError('too-many-redirects', 'Too many redirects');
}
