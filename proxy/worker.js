/* Flight-planner CORS/fare proxy for Cloudflare Workers.
 *
 * The browser app cannot call the airline endpoints directly: Ryanair/Wizz
 * block cross-origin calls, Wizz needs POST, and Transavia/Travelpayouts need
 * secret keys that must never ship in client JS. This worker forwards the
 * request and injects the keys from its environment.
 *
 * Routes:
 *   GET|POST /?url=<encoded-target>&provider=transavia|travelpayouts|easyjet
 *
 * Secrets (wrangler secret put / [vars] in wrangler.toml):
 *   TRANSAVIA_KEY
 *   TRAVELPAYOUTS_TOKEN
 *   EASYJET_COOKIES   Cookie header copied from a browser session that
 *                     passed easyJet's Akamai challenge. Optional: without it
 *                     easyJet returns 403 and is disabled for the session.
 *
 * This is deliberately a tiny allow-listed forwarder: it is not an open proxy.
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
const ALLOWED_METHODS = new Set(['GET', 'POST', 'HEAD']);

function json(body, status) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'content-type': 'application/json' }
  });
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });

    const reqUrl = new URL(request.url);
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
      }, 200);
    }

    if (!ALLOWED_METHODS.has(request.method)) {
      return json({ error: 'method_not_allowed' }, 405);
    }

    const target = reqUrl.searchParams.get('url');
    if (!target) return json({ error: 'missing_url' }, 400);

    let t;
    try {
      t = new URL(target);
    } catch {
      return json({ error: 'bad_url' }, 400);
    }
    if (t.protocol !== 'https:' || !ALLOWED_HOSTS.has(t.hostname)) {
      return json({ error: 'host_not_allowed', host: t.hostname }, 403);
    }

    const provider = reqUrl.searchParams.get('provider');
    if (provider && PROVIDER_HOSTS[provider] && PROVIDER_HOSTS[provider] !== t.hostname) {
      return json({ error: 'provider_host_mismatch', provider, host: t.hostname }, 403);
    }
    const headers = new Headers();
    const accept = request.headers.get('accept');
    if (accept) headers.set('accept', accept);
    const ct = request.headers.get('content-type');
    if (ct) headers.set('content-type', ct);
    headers.set('user-agent', BROWSER_UA);

    if (provider === 'transavia') {
      if (!env.TRANSAVIA_KEY) return json({ error: 'missing_key', provider }, 500);
      headers.set('apikey', env.TRANSAVIA_KEY);
    } else if (provider === 'travelpayouts') {
      if (!env.TRAVELPAYOUTS_TOKEN) return json({ error: 'missing_key', provider }, 500);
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
      resp = await fetch(t.toString(), { method: request.method, headers, body, redirect: 'follow', signal: ctrl.signal });
    } catch (e) {
      const timedOut = ctrl.signal.aborted;
      return json({ error: timedOut ? 'upstream_timeout' : 'upstream_failed', message: String(e && e.message || e) }, timedOut ? 504 : 502);
    }
    try {
      const declared = Number(resp.headers.get('content-length') || 0);
      if (declared > MAX_RESPONSE_BYTES) {
        try { await resp.body?.cancel(); } catch {}
        return json({ error: 'upstream_too_large' }, 502);
      }
      const buf = await resp.arrayBuffer();
      if (buf.byteLength > MAX_RESPONSE_BYTES) return json({ error: 'upstream_too_large' }, 502);
      return new Response(buf, {
        status: resp.status,
        headers: {
          ...CORS,
          'content-type': resp.headers.get('content-type') || 'application/json'
        }
      });
    } catch (e) {
      const timedOut = ctrl.signal.aborted;
      return json({ error: timedOut ? 'upstream_timeout' : 'upstream_failed', message: String(e && e.message || e) }, timedOut ? 504 : 502);
    } finally {
      clearTimeout(timer);
    }
  }
};
