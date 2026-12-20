/* Flight-planner CORS/fare proxy for Cloudflare Workers.
 *
 * The browser app cannot call the airline endpoints directly: Ryanair/Wizz
 * block cross-origin calls, Wizz needs POST, and Transavia/Travelpayouts need
 * secret keys that must never ship in client JS. This worker forwards the
 * request and injects the keys from its environment.
 *
 * Routes:
 *   GET|POST /?url=<encoded-target>&provider=transavia|travelpayouts|easyjet
 *   GET /health
 *
 * Secrets (wrangler secret put / [vars] in wrangler.toml):
 *   TRANSAVIA_KEY
 *   TRAVELPAYOUTS_TOKEN
 *   EASYJET_COOKIES   Cookie header copied from a browser session that
 *                     passed easyJet's Akamai challenge. Optional: without it
 *                     easyJet returns 403 and is disabled for the session.
 *
 * Optional hardening (recommended for a public deployment):
 *   PROXY_TOKEN        Require `X-RFP-Token: <value>` (or `?token=`) on every
 *                      request, including /health.
 *   ALLOWED_ORIGINS    Comma-separated list of browser origins allowed to call
 *                      the proxy (e.g. "https://app.example.com"). When unset
 *                      the proxy keeps the permissive `*` CORS behaviour.
 *
 * This is deliberately a tiny allow-listed forwarder: it is not an open proxy.
 * Redirects are followed manually and each hop must stay inside ALLOWED_HOSTS
 * over https, so an upstream cannot bounce the proxy to an arbitrary host.
 */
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
/* Secrets and session cookies are bound to the exact host that needs them. */
const PROVIDER_HOSTS = {
  transavia: 'api.transavia.com',
  travelpayouts: 'api.travelpayouts.com',
  easyjet: 'www.easyjet.com'
};

const BASE_CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
  'access-control-allow-headers': 'Content-Type, Accept, X-RFP-Token'
};

/* Some airline pages (e.g. the Wizz booking page we scrape the API version
   from) answer 405 to non-browser user agents, so always look like a browser. */
const BROWSER_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const UPSTREAM_TIMEOUT_MS = 25000;
const MAX_RESPONSE_BYTES = 5 * 1024 * 1024;
const MAX_REDIRECTS = 3;
const ALLOWED_METHODS = new Set(['GET', 'POST', 'HEAD']);
const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);
const SENSITIVE_HEADERS = ['apikey', 'x-access-token', 'cookie', 'authorization'];

function json(body, status, cors = BASE_CORS) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'content-type': 'application/json' }
  });
}

/* When ALLOWED_ORIGINS is configured, only those origins get CORS headers and
   any other origin is rejected outright. Without it, behaviour is unchanged. */
function corsHeaders(request, env) {
  const allowed = String(env.ALLOWED_ORIGINS || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
  if (allowed.length === 0) return BASE_CORS;
  const origin = request.headers.get('origin') || '';
  /* Non-browser callers (curl, uptime checks) have no Origin header; CORS
     only matters to browsers, so let those through without CORS headers. */
  if (!origin) return {};
  if (!allowed.includes(origin)) return null;
  return {
    'access-control-allow-origin': origin,
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    'access-control-allow-headers': 'Content-Type, Accept, X-RFP-Token',
    'vary': 'Origin'
  };
}

function hasValidToken(request, reqUrl, env) {
  const expected = env.PROXY_TOKEN;
  if (!expected) return true;
  const supplied = request.headers.get('x-rfp-token') || reqUrl.searchParams.get('token') || '';
  return supplied === expected;
}

/* Follow redirects ourselves so every hop is checked against ALLOWED_HOSTS.
   Sensitive headers are stripped when a hop changes host, and 303 (or a
   POST answered with 301/302) becomes a GET without a body. */
async function fetchUpstream(startUrl, { method, headers, body, signal }) {
  let url = new URL(startUrl);
  let currentMethod = method;
  let currentBody = body;
  let currentHeaders = headers;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const resp = await fetch(url.toString(), {
      method: currentMethod,
      headers: currentHeaders,
      body: currentBody,
      redirect: 'manual',
      signal
    });
    if (!REDIRECT_STATUSES.has(resp.status)) return resp;
    const location = resp.headers.get('location');
    if (!location) return resp;
    if (hop === MAX_REDIRECTS) {
      try { await resp.body?.cancel(); } catch {}
      throw new Error('too_many_redirects');
    }
    let next;
    try {
      next = new URL(location, url);
    } catch {
      try { await resp.body?.cancel(); } catch {}
      throw new Error('bad_redirect');
    }
    if (next.protocol !== 'https:' || !ALLOWED_HOSTS.has(next.hostname)) {
      try { await resp.body?.cancel(); } catch {}
      throw new Error('redirect_host_not_allowed');
    }
    if (next.hostname !== url.hostname) {
      currentHeaders = new Headers(currentHeaders);
      for (const name of SENSITIVE_HEADERS) currentHeaders.delete(name);
      currentHeaders.delete('origin');
      currentHeaders.delete('referer');
    }
    if (resp.status === 303 || ((resp.status === 301 || resp.status === 302) && currentMethod === 'POST')) {
      currentMethod = 'GET';
      currentBody = undefined;
    }
    try { await resp.body?.cancel(); } catch {}
    url = next;
  }
  throw new Error('too_many_redirects');
}

export default {
  async fetch(request, env) {
    const cors = corsHeaders(request, env);
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: cors ? 204 : 403, headers: cors || {} });
    }
    if (!cors) return json({ error: 'origin_not_allowed' }, 403, {});

    const reqUrl = new URL(request.url);
    if (!hasValidToken(request, reqUrl, env)) {
      return json({ error: 'unauthorized' }, 401, cors);
    }

    if (reqUrl.pathname === '/health' || reqUrl.searchParams.get('health')) {
      return json({
        ok: true,
        providers: {
          ryanair: true,
          wizz: true,
          easyjet: !!env.EASYJET_COOKIES,
          transavia: !!env.TRANSAVIA_KEY,
          travelpayouts: !!env.TRAVELPAYOUTS_TOKEN
        }
      }, 200, cors);
    }

    if (!ALLOWED_METHODS.has(request.method)) {
      return json({ error: 'method_not_allowed' }, 405, cors);
    }

    const target = reqUrl.searchParams.get('url');
    if (!target) return json({ error: 'missing_url' }, 400, cors);

    let t;
    try {
      t = new URL(target);
    } catch {
      return json({ error: 'bad_url' }, 400, cors);
    }
    if (t.protocol !== 'https:' || !ALLOWED_HOSTS.has(t.hostname)) {
      return json({ error: 'host_not_allowed', host: t.hostname }, 403, cors);
    }

    const provider = reqUrl.searchParams.get('provider');
    if (provider && PROVIDER_HOSTS[provider] && PROVIDER_HOSTS[provider] !== t.hostname) {
      return json({ error: 'provider_host_mismatch', provider, host: t.hostname }, 403, cors);
    }
    const headers = new Headers();
    const accept = request.headers.get('accept');
    if (accept) headers.set('accept', accept);
    const ct = request.headers.get('content-type');
    if (ct) headers.set('content-type', ct);
    headers.set('user-agent', BROWSER_UA);

    if (provider === 'transavia') {
      if (!env.TRANSAVIA_KEY) return json({ error: 'missing_key', provider }, 500, cors);
      headers.set('apikey', env.TRANSAVIA_KEY);
    } else if (provider === 'travelpayouts') {
      if (!env.TRAVELPAYOUTS_TOKEN) return json({ error: 'missing_key', provider }, 500, cors);
      headers.set('x-access-token', env.TRAVELPAYOUTS_TOKEN);
    } else if (provider === 'easyjet') {
      if (env.EASYJET_COOKIES) headers.set('cookie', env.EASYJET_COOKIES);
      headers.set('referer', 'https://www.easyjet.com/en/');
      headers.set('origin', 'https://www.easyjet.com');
      headers.set('accept-language', 'en-GB,en;q=0.9');
    }

    const body = request.method === 'GET' || request.method === 'HEAD'
      ? undefined
      : await request.arrayBuffer();

    let resp;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), UPSTREAM_TIMEOUT_MS);
    try {
      resp = await fetchUpstream(t.toString(), { method: request.method, headers, body, signal: ctrl.signal });
    } catch (e) {
      const timedOut = ctrl.signal.aborted;
      const message = String(e && e.message || e);
      return json({ error: timedOut ? 'upstream_timeout' : 'upstream_failed', message }, timedOut ? 504 : 502, cors);
    }
    try {
      const declared = Number(resp.headers.get('content-length') || 0);
      if (declared > MAX_RESPONSE_BYTES) {
        try { await resp.body?.cancel(); } catch {}
        return json({ error: 'upstream_too_large' }, 502, cors);
      }
      const buf = await resp.arrayBuffer();
      if (buf.byteLength > MAX_RESPONSE_BYTES) return json({ error: 'upstream_too_large' }, 502, cors);
      return new Response(buf, {
        status: resp.status,
        headers: {
          ...cors,
          'content-type': resp.headers.get('content-type') || 'application/json'
        }
      });
    } catch (e) {
      const timedOut = ctrl.signal.aborted;
      return json({ error: timedOut ? 'upstream_timeout' : 'upstream_failed', message: String(e && e.message || e) }, timedOut ? 504 : 502, cors);
    } finally {
      clearTimeout(timer);
    }
  }
};
