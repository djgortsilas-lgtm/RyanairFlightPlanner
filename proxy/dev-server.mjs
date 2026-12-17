/* Local development server: serves the static app and the same fare proxy the
 * Cloudflare Worker exposes, so the whole thing can be tested before deploying.
 *
 *   $env:TRANSAVIA_KEY="..."; $env:TRAVELPAYOUTS_TOKEN="..."; node proxy/dev-server.mjs
 *
 * easyJet is Akamai-gated and needs a browser session cookie to answer. Put
 * the `Cookie:` header from a browser that loaded easyjet.com in
 * EASYJET_COOKIES (or a file path in EASYJET_COOKIES_FILE). Without it the
 * provider returns 403 and disables itself for the session.
 *
 * Then open http://localhost:8787/ — index.html is served with
 * window.RFP_PROXY_BASE pointed at this server's /proxy route, so no key ever
 * reaches the browser. Ryanair still uses its public CORS proxies as before.
 *
 * Everything is optional: leave the secrets out to test Ryanair/Wizz only.
 */
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(fileURLToPath(import.meta.url), '..', '..');
const PORT = Number(process.env.PORT || 8787);
const PROXY_BASE = `http://localhost:${PORT}/proxy/`;

const ALLOWED_HOSTS = new Set([
  'www.ryanair.com',
  'be.wizzair.com',
  'www.wizzair.com',
  'www.easyjet.com',
  'api.transavia.com',
  'api.travelpayouts.com',
  'api.frankfurter.app',
  'api.frankfurter.dev'
]);
const PROVIDER_HOSTS = {
  transavia: 'api.transavia.com',
  travelpayouts: 'api.travelpayouts.com',
  easyjet: 'www.easyjet.com'
};

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.png': 'image/png'
};

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
  'access-control-allow-headers': 'Content-Type, Accept'
};

/* Some airline pages (e.g. the Wizz booking page we scrape the API version
   from) answer 405 to non-browser user agents, so always look like a browser. */
const BROWSER_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const UPSTREAM_TIMEOUT_MS = 25000;
const MAX_RESPONSE_BYTES = 5 * 1024 * 1024;
const MAX_REQUEST_BYTES = 1024 * 1024;
const ALLOWED_METHODS = new Set(['GET', 'POST', 'HEAD']);

function sendJson(res, status, body) {
  res.writeHead(status, { ...CORS, 'content-type': 'application/json' });
  res.end(JSON.stringify(body));
}

function healthPayload() {
  return {
    ok: true,
    providers: {
      ryanair: true,
      wizz: true,
      easyjet: !!(process.env.EASYJET_COOKIES || process.env.EASYJET_COOKIES_FILE),
      transavia: !!process.env.TRANSAVIA_KEY,
      travelpayouts: !!process.env.TRAVELPAYOUTS_TOKEN
    }
  };
}

async function easyjetCookies() {
  if (process.env.EASYJET_COOKIES) return process.env.EASYJET_COOKIES;
  if (!process.env.EASYJET_COOKIES_FILE) return '';
  try {
    return (await readFile(process.env.EASYJET_COOKIES_FILE, 'utf8')).trim();
  } catch {
    return '';
  }
}

async function proxy(req, res, reqUrl) {
  if (reqUrl.searchParams.get('health')) return sendJson(res, 200, healthPayload());
  if (!ALLOWED_METHODS.has(req.method)) return sendJson(res, 405, { error: 'method_not_allowed' });

  const target = reqUrl.searchParams.get('url');
  if (!target) return sendJson(res, 400, { error: 'missing_url' });

  let t;
  try {
    t = new URL(target);
  } catch {
    return sendJson(res, 400, { error: 'bad_url' });
  }
  if (t.protocol !== 'https:' || !ALLOWED_HOSTS.has(t.hostname)) {
    return sendJson(res, 403, { error: 'host_not_allowed', host: t.hostname });
  }

  const provider = reqUrl.searchParams.get('provider');
  if (provider && PROVIDER_HOSTS[provider] && PROVIDER_HOSTS[provider] !== t.hostname) {
    return sendJson(res, 403, { error: 'provider_host_mismatch', provider, host: t.hostname });
  }
  const headers = {};
  if (req.headers['content-type']) headers['content-type'] = req.headers['content-type'];
  headers['accept'] = req.headers['accept'] || 'application/json';
  headers['user-agent'] = BROWSER_UA;

  if (provider === 'transavia') {
    if (!process.env.TRANSAVIA_KEY) return sendJson(res, 500, { error: 'missing_key', provider });
    headers['apikey'] = process.env.TRANSAVIA_KEY;
  } else if (provider === 'travelpayouts') {
    if (!process.env.TRAVELPAYOUTS_TOKEN) return sendJson(res, 500, { error: 'missing_key', provider });
    headers['x-access-token'] = process.env.TRAVELPAYOUTS_TOKEN;
  } else if (provider === 'easyjet') {
    const cookies = await easyjetCookies();
    if (cookies) headers.cookie = cookies;
    headers.referer = 'https://www.easyjet.com/en/';
    headers.origin = 'https://www.easyjet.com';
    headers['accept-language'] = 'en-GB,en;q=0.9';
  }

  const chunks = [];
  let bodyBytes = 0;
  for await (const c of req) {
    bodyBytes += c.length;
    if (bodyBytes > MAX_REQUEST_BYTES) return sendJson(res, 413, { error: 'request_too_large' });
    chunks.push(c);
  }
  const body = chunks.length ? Buffer.concat(chunks) : undefined;

  let upstream;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), UPSTREAM_TIMEOUT_MS);
  try {
    upstream = await fetch(t.toString(), { method: req.method, headers, body, redirect: 'follow', signal: ctrl.signal });
    const declared = Number(upstream.headers.get('content-length') || 0);
    if (declared > MAX_RESPONSE_BYTES) {
      try { await upstream.body?.cancel(); } catch {}
      return sendJson(res, 502, { error: 'upstream_too_large' });
    }
    const buf = Buffer.from(await upstream.arrayBuffer());
    if (buf.byteLength > MAX_RESPONSE_BYTES) return sendJson(res, 502, { error: 'upstream_too_large' });
    res.writeHead(upstream.status, {
      ...CORS,
      'content-type': upstream.headers.get('content-type') || 'application/json'
    });
    res.end(buf);
  } catch (e) {
    const timedOut = ctrl.signal.aborted;
    if (!res.headersSent) {
      sendJson(res, timedOut ? 504 : 502, { error: timedOut ? 'upstream_timeout' : 'upstream_failed', message: String(e && e.message || e) });
    } else {
      res.end();
    }
  } finally {
    clearTimeout(timer);
  }
}

async function serveStatic(req, res, pathname) {
  let rel;
  try {
    rel = normalize(decodeURIComponent(pathname)).replace(/^([/\\])+/, '');
  } catch {
    res.writeHead(400);
    return res.end('Bad request');
  }
  const file = join(ROOT, rel || 'index.html');
  if (file !== ROOT && !file.startsWith(ROOT + sep)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }
  try {
    let data = await readFile(file);
    const ext = extname(file);
    if (ext === '.html') {
      const inject = `<script>window.RFP_PROXY_BASE=${JSON.stringify(PROXY_BASE)};</script>`;
      data = Buffer.from(data.toString('utf8').replace('</head>', `${inject}\n</head>`));
    }
    const cacheControl = ext === '.html' ? 'no-cache' : ext === '.json' ? 'public, max-age=60' : 'public, max-age=300';
    res.writeHead(200, { 'content-type': MIME[ext] || 'application/octet-stream', 'cache-control': cacheControl });
    res.end(data);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Not found');
  }
}

http.createServer((req, res) => {
  const reqUrl = new URL(req.url, `http://localhost:${PORT}`);
  if (req.method === 'OPTIONS') {
    res.writeHead(204, CORS);
    return res.end();
  }
  const route = reqUrl.pathname.replace(/\/+$/, '');
  if (route === '/health') return sendJson(res, 200, healthPayload());
  if (route === '/proxy') return void proxy(req, res, reqUrl);
  return void serveStatic(req, res, reqUrl.pathname);
}).listen(PORT, () => {
  console.log(`dev server:  http://localhost:${PORT}/`);
  console.log(`proxy base:  ${PROXY_BASE}`);
  console.log(`transavia key:      ${process.env.TRANSAVIA_KEY ? 'set' : 'not set'}`);
  console.log(`travelpayouts token: ${process.env.TRAVELPAYOUTS_TOKEN ? 'set' : 'not set'}`);
  console.log(`easyjet cookies:     ${process.env.EASYJET_COOKIES || process.env.EASYJET_COOKIES_FILE ? 'set' : 'not set'}`);
});
