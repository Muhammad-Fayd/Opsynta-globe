import { safeFetch, FetchBlockedError, parseAllowedPorts, validateResponseContentType } from '../.zcode-site/stage/ssrf-guard.mjs';
import { readJsonBody } from '../.zcode-site/stage/api-guard.mjs';
import { EventEmitter } from 'node:events';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean) {
  if (cond) pass++;
  else {
    fail++;
    console.log('FAIL: ' + name);
  }
}

function expectBlocked(name: string, fn: () => Promise<any>, code: string) {
  return fn().then(
    () => check(`${name} (expected ${code}, got success)`, false),
    (e) => check(`${name} -> ${code}`, e instanceof FetchBlockedError && e.code === code)
  );
}

/* ----------------------------- SSRF guard rules ---------------------------- */

await expectBlocked('port 8080 is blocked', () => safeFetch('http://example.com:8080/'), 'blocked-port');
await expectBlocked('loopback literal with odd port is blocked-address', () => safeFetch('http://127.0.0.1:9999/'), 'blocked-address');
await expectBlocked('private literal is blocked-address', () => safeFetch('http://192.168.1.1/'), 'blocked-address');
await expectBlocked('localhost is blocked-host', () => safeFetch('http://localhost/'), 'blocked-host');
await expectBlocked('ftp scheme is blocked', () => safeFetch('ftp://example.com/'), 'protocol');

/* content-type restriction via test hooks */
const pinnedHost = { address: '93.184.216.34', family: 4 };
async function withHookResponse(resp: any) {
  return safeFetch('http://example.com/', {
    _resolveHost: async () => pinnedHost,
    _requestOnce: async () => resp,
  });
}
/* content-type restriction via the exported validator */
let ctBlocked = false;
try {
  validateResponseContentType(200, 'application/json');
} catch {
  ctBlocked = true;
}
check('JSON content-type rejected by validateResponseContentType', ctBlocked);
check('text/html allowed by validateResponseContentType', validateResponseContentType(200, 'text/html') === undefined);
check('application/pdf allowed by validateResponseContentType', validateResponseContentType(200, 'application/pdf') === undefined);
check('redirect status skips content-type check', validateResponseContentType(302, 'application/json') === undefined);

const pdfRes = { statusCode: 200, headers: { 'content-type': 'application/pdf' }, body: Buffer.alloc(0) };
const pdfOut = await withHookResponse(pdfRes);
check('PDF response resolves with empty body', pdfOut.ok === true && pdfOut.status === 200 && pdfOut.body.length === 0);

const htmlRes = { statusCode: 200, headers: { 'content-type': 'text/html; charset=utf-8' }, body: Buffer.from('<html><body>hello</body></html>') };
const htmlOut = await withHookResponse(htmlRes);
check('HTML response resolves with body', htmlOut.ok === true && htmlOut.body.toString().includes('hello'));

/* redirect to a non-allowed port is re-validated */
const redirectRes = { statusCode: 302, headers: { location: 'http://example.com:8080/x' }, body: Buffer.alloc(0) };
await expectBlocked('redirect to port 8080 is blocked', () => withHookResponse(redirectRes), 'blocked-port');

/* too many redirects */
async function loopRedirect() {
  return safeFetch('http://example.com/', {
    _resolveHost: async () => pinnedHost,
    _requestOnce: async () => ({ statusCode: 302, headers: { location: 'http://example.com/loop' }, body: Buffer.alloc(0) }),
  });
}
await expectBlocked('too many redirects', () => loopRedirect(), 'too-many-redirects');

/* parseAllowedPorts */
check('parseAllowedPorts default', JSON.stringify(parseAllowedPorts()) === JSON.stringify([80, 443]));
check('parseAllowedPorts custom', JSON.stringify(parseAllowedPorts('8080, 443')) === JSON.stringify([8080, 443]));

/* ---------------------------- api-guard: body reader ---------------------- */

function fakeReq(contentType?: string, chunks: Buffer[] = [], done = true) {
  const req: any = new EventEmitter();
  req.headers = contentType ? { 'content-type': contentType } : {};
  setTimeout(() => {
    for (const c of chunks) req.emit('data', c);
    if (done) req.emit('end');
  }, 0);
  return req;
}

const bodyRes = await readJsonBody(fakeReq('application/json', [Buffer.from('{"a":1}')]));
check('readJsonBody parses JSON', bodyRes.ok === true && (bodyRes as any).value.a === 1);
const ctRes = await readJsonBody(fakeReq(undefined));
check('readJsonBody rejects missing content-type', (ctRes as any).status === 415);
const badJson = await readJsonBody(fakeReq('application/json', [Buffer.from('nope')]));
check('readJsonBody rejects invalid JSON', (badJson as any).status === 400);
const bigRes = await readJsonBody(fakeReq('application/json', [Buffer.alloc(70 * 1024, 1)]));
check('readJsonBody rejects >64KB body', (bigRes as any).status === 413);

console.log(`${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
