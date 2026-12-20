/* --- Utility Functions --- */
function fmtDate(iso) { 
    const [y,m,d] = iso.split('-'); 
    return `${d}/${m}/${y}`; 
}

function formatDate(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

function daysBetween(a, b) { 
    return Math.round((b - a) / (1000 * 60 * 60 * 24)); 
}

function addDays(d, n) { 
    const r = new Date(d); 
    r.setDate(r.getDate() + n); 
    return r; 
}

function connects(arr1, dep2, minMins = 60) {
    if (!arr1 || !dep2) return true;
    const [ah, am] = arr1.split(':').map(Number);
    const [bh, bm] = dep2.split(':').map(Number);
    return (bh * 60 + bm) >= (ah * 60 + am) + minMins;
}

function coversWeekend(out, inbound) {
    let w = 0; 
    const d = new Date(out);
    while (d <= inbound) { 
        const dw = d.getDay(); 
        if (dw === 0 || dw === 6) w++; 
        d.setDate(d.getDate() + 1); 
    }
    return w >= 2;
}

function parseClock(t) {
    if (!t) return null;
    const m = String(t).match(/^(\d{1,2}):(\d{2})/);
    if (!m) return null;
    const total = Number(m[1]) * 60 + Number(m[2]);
    return Number.isFinite(total) ? total : null;
}

/* Wait from an arrival clock time to the next day's departure clock time.
   Unlike getWaitHours() this always adds a full day, so it must not guess
   "same day" when the departure clock is earlier than the arrival clock. */
function getMultiDayWait(arr, dep, days) {
    const a = parseClock(arr);
    const d = parseClock(dep);
    if (a == null || d == null) return null;
    return (days * 24 * 60 - a + d) / 60;
}

function getOvernightWait(arr, dep) {
    return getMultiDayWait(arr, dep, 1);
}

function getWaitHours(arr, dep) {
    if (!arr || !dep) return null;
    const [ah, am] = arr.split(':').map(Number);
    const [dh, dm] = dep.split(':').map(Number);
    let mins = (dh * 60 + dm) - (ah * 60 + am);
    if (mins < 0) mins += 24 * 60;
    return mins / 60;
}

const MAX_CONNECTION_WAIT_HOURS = 48;

function getLegWait(route) {
    if (!route || !route.arr1 || !route.dep2) return null;
    const multi = /^via(\d+)n$/.exec(route.type || '');
    if (multi) return getMultiDayWait(route.arr1, route.dep2, Number(multi[1]));
    return getWaitHours(route.arr1, route.dep2);
}

function getRouteMaxWait(outRoute, retRoute) {
    let maxWait = 0;
    let found = false;
    const ow = getLegWait(outRoute);
    if (ow !== null) { found = true; if (ow > maxWait) maxWait = ow; }
    const rw = getLegWait(retRoute);
    if (rw !== null) { found = true; if (rw > maxWait) maxWait = rw; }
    return found ? maxWait : 0;
}

/* --- API Handling ---
   Ryanair needs a CORS-unblocked request. When the self-hosted proxy is
   configured it is used for Ryanair too; otherwise retry a direct request
   (never send search queries through random public CORS proxies). */
async function fetchWithRetry(url, retries = 2) {
    if (proxyBase) return proxyFetch(url, { retries });
    let lastErr;
    for (let attempt = 0; attempt <= retries; attempt++) {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 15000);
        try {
            const resp = await fetch(url, { headers: { 'Accept': 'application/json' }, signal: ctrl.signal });
            if (resp.ok) {
                const data = await resp.json();
                clearTimeout(timer);
                return data;
            }
            lastErr = new Error(`HTTP ${resp.status}`);
        } catch (err) {
            lastErr = err;
        } finally {
            clearTimeout(timer);
        }
        if (attempt < retries) await new Promise(r => setTimeout(r, 800));
    }
    throw lastErr || new Error('Request failed');
}

/* --- Proxy + provider plumbing ---
   Ryanair uses the self-hosted proxy when available, otherwise a direct
   request. Providers that need POST (Wizz), secret keys (Transavia,
   Travelpayouts) or injected session cookies (easyJet) require the proxy;
   the app passes its base URL in the search payload. */
let proxyBase = '';
let proxyToken = '';

function proxyUrl(url, provider) {
    const sep = proxyBase.includes('?') ? '&' : '?';
    return `${proxyBase}${sep}url=${encodeURIComponent(url)}${provider ? `&provider=${provider}` : ''}`;
}

async function proxyFetch(url, { method = 'GET', body = null, provider = null, retries = 2 } = {}) {
    if (!proxyBase) throw new Error('no_proxy');
    let lastErr;
    for (let attempt = 0; attempt <= retries; attempt++) {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 30000);
        try {
            const resp = await fetch(proxyUrl(url, provider), {
                method,
                headers: {
                    'Accept': 'application/json',
                    ...(body ? { 'Content-Type': 'application/json' } : {}),
                    ...(proxyToken ? { 'x-rfp-token': proxyToken } : {})
                },
                body,
                signal: ctrl.signal
            });
            clearTimeout(timer);
            if (resp.ok) return await resp.json();
            let info = null;
            try { info = await resp.json(); } catch {}
            if (info && info.error) throw new Error(`${info.error}${info.provider ? ':' + info.provider : ''}`);
            throw new Error(`HTTP ${resp.status}`);
        } catch (e) {
            clearTimeout(timer);
            lastErr = e;
            if (/missing_key|no_proxy/.test(String(e && e.message || e))) throw e;
            if (attempt < retries) await new Promise(r => setTimeout(r, 800 * (attempt + 1)));
        }
    }
    throw lastErr || new Error('proxy_failed');
}

/* Errors that mean "the whole search cannot work" and must not be swallowed. */
function softCatch(e) {
    if (/missing_key|no_proxy/.test(String(e && e.message || e))) throw e;
    return [];
}

/* Prices are shown in EUR everywhere, so non-EUR providers are converted.
   A failed rate lookup is removed from the cache so later searches retry
   instead of being stuck with unconverted amounts for the whole session. */
const fxCache = {};
async function fetchFxRate(currency) {
    const code = encodeURIComponent(currency);
    const urls = [
        `https://api.frankfurter.dev/v1/latest?base=${code}&symbols=EUR`,
        `https://api.frankfurter.app/latest?from=${code}&to=EUR`
    ];
    for (const url of urls) {
        try {
            let data;
            if (proxyBase) {
                data = await proxyFetch(url, { retries: 1 });
            } else {
                const ctrl = new AbortController();
                const timer = setTimeout(() => ctrl.abort(), 10000);
                try {
                    const resp = await fetch(url, { headers: { 'Accept': 'application/json' }, signal: ctrl.signal });
                    if (resp.ok) data = await resp.json();
                } finally {
                    clearTimeout(timer);
                }
            }
            const rate = (data && data.rates && data.rates.EUR) || (data && data.rates && Object.values(data.rates)[0]);
            if (rate) return rate;
        } catch { /* try next URL */ }
    }
    return null;
}
async function toEur(amount, currency) {
    if (amount == null) return null;
    if (!currency || currency === 'EUR') return amount;
    if (!fxCache[currency]) {
        const p = fetchFxRate(currency);
        fxCache[currency] = p;
        p.then(rate => {
            if ((rate == null || !Number.isFinite(rate)) && fxCache[currency] === p) delete fxCache[currency];
        });
    }
    const rate = await fxCache[currency];
    return rate == null ? amount : amount * rate;
}

const fareCache = {};
const FARE_TTL_MS = 10 * 60 * 1000;
const FARE_CACHE_MAX_ENTRIES = 200;
function cacheGet(key) {
    const c = fareCache[key];
    if (!c) return null;
    if ((Date.now() - c.ts) >= FARE_TTL_MS) {
        delete fareCache[key];
        return null;
    }
    return c.data;
}
function cacheSet(key, data) {
    const now = Date.now();
    for (const k of Object.keys(fareCache)) {
        if ((now - fareCache[k].ts) >= FARE_TTL_MS) delete fareCache[k];
    }
    delete fareCache[key];
    const keys = Object.keys(fareCache);
    if (keys.length >= FARE_CACHE_MAX_ENTRIES) {
        keys.sort((a, b) => fareCache[a].ts - fareCache[b].ts);
        const remove = keys.length - FARE_CACHE_MAX_ENTRIES + 1;
        for (let i = 0; i < remove; i++) delete fareCache[keys[i]];
    }
    fareCache[key] = { ts: now, data };
    return data;
}

/* --- Wizz Air ---
   timetableV2 returns one cheapest fare per day for a whole month, plus the
   departure times of that day. The API version path rotates, so it is read
   from the booking page and cached; a 404 triggers one rediscovery. */
const WIZZ_VERSION_TTL_MS = 6 * 60 * 60 * 1000;
const wizzVersionCache = { version: '29.21.0', ts: 0 };
let wizzVersionInflight = null;

/* Concurrent calls share one probe, and both successful and failed probes
   are cached for the TTL so a blocked booking page does not get hammered on
   every route request. A 404 in wizz.fetchFares resets ts to force a probe. */
async function wizzVersion() {
    if (wizzVersionCache.version && (Date.now() - wizzVersionCache.ts) < WIZZ_VERSION_TTL_MS) {
        return wizzVersionCache.version;
    }
    if (!proxyBase) return wizzVersionCache.version;
    if (wizzVersionInflight) return wizzVersionInflight;
    wizzVersionInflight = (async () => {
        try {
            const probe = formatDate(addDays(new Date(), 30));
            const url = `https://www.wizzair.com/en-gb/booking/select-flight/BUD/LTN/${probe}/null/1/0/0/null`;
            const ctrl = new AbortController();
            const timer = setTimeout(() => ctrl.abort(), 15000);
            try {
                const resp = await fetch(proxyUrl(url), {
                    headers: { 'Accept': 'text/html', ...(proxyToken ? { 'x-rfp-token': proxyToken } : {}) },
                    signal: ctrl.signal
                });
                if (resp.ok) {
                    const html = await resp.text();
                    const m = html.match(/be\.wizzair\.com\/(\d+\.\d+\.\d+)/);
                    if (m) wizzVersionCache.version = m[1];
                }
            } finally {
                clearTimeout(timer);
            }
        } catch { /* keep the cached/fallback version */ }
        finally { wizzVersionCache.ts = Date.now(); }
        return wizzVersionCache.version;
    })();
    try {
        return await wizzVersionInflight;
    } finally {
        wizzVersionInflight = null;
    }
}

/* --- easyJet ---
   The homepage fare calendar is the only live fare surface. It sits behind
   Akamai bot protection: it answers only a real browser session (session
   cookies) from a residential IP. The proxy injects EASYJET_COOKIES when it
   is configured; without them every call is 403 and the provider disables
   itself for the session instead of slowing down the search. */
const EASYJET_MARKET_GROUPS = {
    BFS: { code: '*BE', name: 'Belfast' },
    BHD: { code: '*BE', name: 'Belfast' }
};

/* The calendar response shape is not documented and may change; accept a bare
   array, a known envelope, a { "YYYY-MM-DD": {...} } map, or the first array
   of objects found a few levels deep. */
const EASYJET_ENVELOPE_KEYS = ['availability', 'fares', 'days', 'results', 'data', 'calendar', 'prices'];
function easyjetRows(node, depth = 0) {
    if (Array.isArray(node)) {
        return node.some(x => x && typeof x === 'object') ? node : [];
    }
    if (!node || typeof node !== 'object' || depth > 3) return [];
    for (const key of EASYJET_ENVELOPE_KEYS) {
        if (key in node) {
            const rows = easyjetRows(node[key], depth + 1);
            if (rows.length) return rows;
        }
    }
    const dated = [];
    for (const [key, value] of Object.entries(node)) {
        if (/^\d{4}-\d{2}-\d{2}/.test(key) && value && typeof value === 'object') {
            dated.push({ date: key, ...value });
        }
    }
    if (dated.length) return dated;
    for (const value of Object.values(node)) {
        const rows = easyjetRows(value, depth + 1);
        if (rows.length) return rows;
    }
    return [];
}

function easyjetDay(row) {
    for (const key of ['departureDate', 'date', 'day', 'departureDateTime', 'outboundDate']) {
        const value = row && row[key];
        if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
    }
    return null;
}

function easyjetPrice(row) {
    for (const key of ['price', 'amount', 'fare', 'lowestFare', 'totalPrice', 'priceValue']) {
        let value = row && row[key];
        if (value && typeof value === 'object') {
            value = value.amount ?? value.value ?? value.total ?? value.price ?? value.grossPrice;
        }
        if (typeof value === 'string') value = Number(value.replace(/[^\d.]/g, ''));
        if (typeof value === 'number' && Number.isFinite(value) && value > 0) return value;
    }
    return null;
}

const PROVIDERS = {
    ryanair: {
        async fetchFares(origin, dest, monthDate, currency = 'EUR') {
            const mKey = formatDate(monthDate);
            const cKey = `ryanair|${origin}|${dest}|${mKey}|${currency}`;
            const cached = cacheGet(cKey);
            if (cached) return cached;
            const url = `https://www.ryanair.com/api/farfnd/v4/oneWayFares/${origin}/${dest}/cheapestPerDay?outboundMonthOfDate=${mKey}&currency=${currency}`;
            const data = await fetchWithRetry(url);
            if (!data || !data.outbound) return cacheSet(cKey, []);
            const fares = (data.outbound.fares || []).filter(f => f && f.price && f.price.value != null && !f.soldOut && !f.unavailable);
            return cacheSet(cKey, fares);
        }
    },

    wizz: {
        async fetchFares(origin, dest, monthDate) {
            const y = monthDate.getFullYear();
            const m = monthDate.getMonth();
            const from = formatDate(new Date(y, m, 1));
            const to = formatDate(new Date(y, m + 1, 0));
            const cKey = `wizz|${origin}|${dest}|${from}`;
            const cached = cacheGet(cKey);
            if (cached) return cached;

            const body = JSON.stringify({
                flightList: [{ departureStation: origin, arrivalStation: dest, from, to }],
                adultCount: 1, childCount: 0, infantCount: 0, wdc: false, isRescueFare: false
            });
            const call = (version) => proxyFetch(
                `https://be.wizzair.com/${version}/Api/search/timetableV2`,
                { method: 'POST', body }
            );

            let data;
            let version = await wizzVersion();
            try {
                data = await call(version);
            } catch (e) {
                const msg = String(e && e.message || e);
                if (/HTTP 404/.test(msg)) {
                    wizzVersionCache.ts = 0;
                    version = await wizzVersion();
                    try { data = await call(version); } catch { return cacheSet(cKey, []); }
                } else if (/HTTP 400/.test(msg)) {
                    return cacheSet(cKey, []);
                } else {
                    throw e;
                }
            }

            const raw = [];
            for (const f of ((data && data.outboundFlights) || [])) {
                const dep = String((f && f.departureStation) || '').toUpperCase();
                const arr = String((f && f.arrivalStation) || '').toUpperCase();
                /* Wizz answers at city level: asking BUD->LTN also returns LGW.
                   The catalog is airport-level, so keep only exact matches. */
                if ((dep && dep !== origin) || (arr && arr !== dest)) continue;
                const day = String((f && f.departureDate) || '').slice(0, 10);
                const amount = f && f.price && f.price.amount;
                if (!day || amount == null) continue;
                raw.push({ day, amount, cur: (f.price.currencyCode || 'EUR'), departureDate: f.departureDate });
            }
            const fares = [];
            for (const r of raw) {
                const eur = await toEur(r.amount, r.cur);
                fares.push({ day: r.day, price: { value: eur }, departureDate: r.departureDate, arrivalDate: null });
            }
            return cacheSet(cKey, fares);
        }
    },

    easyjet: {
        async fetchFares(origin, dest, monthDate) {
            const y = monthDate.getFullYear();
            const m = monthDate.getMonth();
            const from = formatDate(new Date(y, m, 1));
            const to = formatDate(new Date(y, m + 1, 0));
            const cKey = `easyjet|${origin}|${dest}|${from}`;
            const cached = cacheGet(cKey);
            if (cached) return cached;

            const group = EASYJET_MARKET_GROUPS[origin];
            const originCode = group ? group.code : origin;
            const originMarketGroup = group ? group.name : origin;
            const url = `https://www.easyjet.com/homepage/api/availability?origin=${encodeURIComponent(originCode)}`
                + `&destination=${dest}&currency=EUR&isReturn=false`
                + `&originMarketGroup=${encodeURIComponent(originMarketGroup)}`
                + `&startDate=${from}&endDate=${to}&isWorldwide=false`;

            let data;
            try {
                data = await proxyFetch(url, { provider: 'easyjet', retries: 0 });
            } catch (e) {
                const msg = String(e && e.message || e);
                if (/missing_key|no_proxy/.test(msg)) throw e;
                if (/HTTP (400|404|422)/.test(msg)) return cacheSet(cKey, []);
                /* 403/429 is Akamai, and an HTML challenge surfaces as a JSON
                   parse error. Neither will fix itself per route, so stop
                   asking easyJet for the rest of the session. Everything else
                   (proxy/network/5xx) is transient and can be retried. */
                if (/HTTP (403|429)/.test(msg) || /JSON|Unexpected token/i.test(msg)) {
                    disableProvider('easyjet');
                    return cacheSet(cKey, []);
                }
                throw e;
            }

            const rows = easyjetRows(data);
            const best = new Map();
            for (const row of rows) {
                if (!row || typeof row !== 'object') continue;
                const day = easyjetDay(row);
                if (!day || day < from || day > to) continue;
                const amount = easyjetPrice(row);
                if (amount == null) continue;
                const cur = row.currency || row.currencyCode || 'EUR';
                const eur = await toEur(amount, cur);
                const prev = best.get(day);
                if (!prev || eur < prev.price) {
                    best.set(day, {
                        day,
                        price: { value: eur },
                        departureDate: day,
                        arrivalDate: null
                    });
                }
            }
            return cacheSet(cKey, [...best.values()]);
        }
    },

    transavia: {
        async fetchFares(origin, dest, monthDate) {
            const ym = `${monthDate.getFullYear()}${String(monthDate.getMonth() + 1).padStart(2, '0')}`;
            const cKey = `transavia|${origin}|${dest}|${ym}`;
            const cached = cacheGet(cKey);
            if (cached) return cached;

            const url = `https://api.transavia.com/v1/flightoffers?origin=${origin}&destination=${dest}`
                + `&origindeparturedate=${ym}&adults=1&limit=100&orderby=Price&directflight=true`;
            let data;
            try {
                data = await proxyFetch(url, { provider: 'transavia' });
            } catch (e) {
                if (/HTTP (400|404|422)/.test(String(e && e.message || e))) return cacheSet(cKey, []);
                throw e;
            }

            const offers = (data && (data.flightOffer || data.flightOffers)) || [];
            const best = {};
            for (const o of offers) {
                const seg = (o && o.outboundFlight)
                    || (o && Array.isArray(o.outboundFlights) ? o.outboundFlights[0] : null);
                const dep = seg && (seg.departureDateTime || seg.departureDate);
                const day = String(dep || '').slice(0, 10);
                const price = (o && o.pricingInfoSum && (o.pricingInfoSum.totalPriceAllPassengers ?? o.pricingInfoSum.totalPrice))
                    ?? (o && o.pricingInfo && o.pricingInfo.totalPrice)
                    ?? (o && o.price);
                if (!day || price == null) continue;
                if (!best[day] || price < best[day].price) best[day] = { price, dep };
            }
            const fares = Object.entries(best).map(([day, b]) => ({
                day, price: { value: b.price }, departureDate: b.dep, arrivalDate: null
            }));
            return cacheSet(cKey, fares);
        }
    },

    travelpayouts: {
        async fetchFares(origin, dest, monthDate) {
            const ym = `${monthDate.getFullYear()}-${String(monthDate.getMonth() + 1).padStart(2, '0')}`;
            const cKey = `travelpayouts|${origin}|${dest}|${ym}`;
            const cached = cacheGet(cKey);
            if (cached) return cached;

            const url = `https://api.travelpayouts.com/aviasales/v3/grouped_prices?origin=${origin}&destination=${dest}`
                + `&departure_at=${ym}&group_by=departure_at&currency=eur&direct=true`;
            let data;
            try {
                data = await proxyFetch(url, { provider: 'travelpayouts' });
            } catch (e) {
                if (/HTTP (400|404|422)/.test(String(e && e.message || e))) return cacheSet(cKey, []);
                throw e;
            }
            if (!data || data.success === false || !data.data) return cacheSet(cKey, []);

            const rows = Array.isArray(data.data)
                ? data.data
                : Object.entries(data.data).map(([day, v]) => ({ ...(v || {}), day }));
            const fares = [];
            for (const r of rows) {
                const day = String(r.day || (r.departure_at || '')).slice(0, 10);
                if (!day || r.price == null) continue;
                fares.push({ day, price: { value: r.price }, departureDate: r.departure_at || null, arrivalDate: null });
            }
            return cacheSet(cKey, fares);
        }
    }
};

/* The app has no airline selector: every search asks all providers and keeps
   the cheapest fare per day. A provider that reports a missing key (or needs a
   proxy that is not set) is disabled for a cooldown instead of failing the
   whole search, so a transient outage heals without reloading the app. */
const ALL_PROVIDERS = ['ryanair', 'wizz', 'easyjet', 'transavia', 'travelpayouts'];
const PROVIDER_RETRY_MS = 10 * 60 * 1000;
const disabledProviders = new Map(); /* provider -> timestamp of next retry */

function isProviderDisabled(p) {
    const until = disabledProviders.get(p);
    if (!until) return false;
    if (Date.now() >= until) {
        disabledProviders.delete(p);
        return false;
    }
    return true;
}

function disableProvider(p) {
    disabledProviders.set(p, Date.now() + PROVIDER_RETRY_MS);
}

function providerStatus() {
    const out = {};
    for (const p of ALL_PROVIDERS) out[p] = !isProviderDisabled(p);
    return out;
}

async function fetchFares(origin, dest, monthDate, currency = 'EUR') {
    const active = ALL_PROVIDERS.filter(p => !isProviderDisabled(p));
    const merged = new Map();

    await Promise.all(active.map(async (p) => {
        try {
            const fares = await PROVIDERS[p].fetchFares(origin, dest, monthDate, currency);
            for (const f of fares) {
                if (!f || !f.day || !f.price || f.price.value == null) continue;
                const prev = merged.get(f.day);
                if (!prev || f.price.value < prev.price.value) merged.set(f.day, { ...f, provider: p });
            }
        } catch (e) {
            /* Unusable provider: no key, no proxy, or rejected credentials.
               Disable it for the session rather than retrying every route. */
            if (/missing_key|no_proxy|HTTP 40[13]/.test(String(e && e.message || e))) disableProvider(p);
        }
    }));

    return [...merged.values()];
}

/* --- Worker Event Handler --- */
self.onmessage = async function(e) {
    const { type, payload } = e.data;
    if (type === 'SEARCH') {
        const { 
            origin, 
            destList, 
            dateFrom, 
            dateTo, 
            minN, 
            maxN, 
            wk, 
            isOneWay, 
            isMc,
            routeMap,
            masterAirports,
            proxyBase: pb,
            proxyToken: pt
        } = payload;

        if (typeof pb === 'string') proxyBase = pb;
        if (typeof pt === 'string') proxyToken = pt;

        try {
            const dFrom = new Date(dateFrom + 'T00:00:00');
            const dTo = new Date(dateTo + 'T00:00:00');
            resetTripStore();
            
            if (isMc) {
                const { results, faresData } = await performMultiDestSearch(origin, destList, dFrom, dTo, minN, maxN, wk, isOneWay, masterAirports, routeMap);
                self.postMessage({ type: 'RESULTS', payload: results, faresData, providers: providerStatus() });
            } else {
                const { results, faresData } = await performStandardSearch(origin, destList, dFrom, dTo, minN, maxN, wk, isOneWay);
                self.postMessage({ type: 'RESULTS', payload: results, faresData, providers: providerStatus() });
            }
        } catch (err) {
            self.postMessage({ type: 'ERROR', payload: err.message });
        }
    }
};

function postProgress(pct, key, vars) {
    self.postMessage({ type: 'PROGRESS', payload: { pct, key, vars } });
}

async function performStandardSearch(origin, destList, dFrom, dTo, minN, maxN, wk, isOneWay) {
    const results = [];
    const seenMonths = new Set();
    const months = getMonthsInRange(dFrom, dTo).filter(m => {
        const key = formatDate(m);
        if (seenMonths.has(key)) return false;
        seenMonths.add(key);
        return true;
    });
    const faresData = {};
    const total = destList.length || 1;
    let completed = 0;

    /* A few destinations are processed at once; months within each
       destination stay sequential so request volume remains bounded. */
    await runPool(destList, Math.min(4, CONCURRENCY), async (dest) => {
        postProgress((completed / total) * 100, 'progressFetchingDest', { city: dest.city });

        const oMap = {}, iMap = {};
        let hasData = false;

        for (const m of months) {
            const [o, n] = await Promise.all([
                fetchFares(origin, dest.code, m).catch(softCatch),
                isOneWay ? Promise.resolve([]) : fetchFares(dest.code, origin, m).catch(softCatch)
            ]);
            
            for (const f of o) { 
                const dt = new Date(f.day + 'T00:00:00'); 
                if (dt >= dFrom && dt <= dTo) { 
                    oMap[f.day] = { price: f.price.value, dep: f.departureDate?.substring(11,16), arr: f.arrivalDate?.substring(11,16), provider: f.provider }; 
                    hasData = true; 
                } 
            }
            if (!isOneWay) {
                for (const f of n) { 
                    const dt = new Date(f.day + 'T00:00:00'); 
                    if (dt >= dFrom && dt <= dTo) { 
                        iMap[f.day] = { price: f.price.value, dep: f.departureDate?.substring(11,16), arr: f.arrivalDate?.substring(11,16), provider: f.provider }; 
                        hasData = true; 
                    } 
                }
            }
        }

        faresData[dest.code] = { outbound: oMap, inbound: iMap };

        if (hasData) {
            if (isOneWay) {
                for (const [od, op] of Object.entries(oMap)) {
                    results.push({ destCode: dest.code, destName: dest.city, outDate: od, inDate: null, nights: 0, outPrice: op.price, inPrice: 0, total: op.price, outDep: op.dep, outArr: op.arr, inDep: null, inArr: null, outProvider: op.provider, inProvider: null });
                }
            } else {
                for (const [od, op] of Object.entries(oMap)) {
                    const odd = new Date(od + 'T00:00:00');
                    for (const [id, ip] of Object.entries(iMap)) {
                        const idd = new Date(id + 'T00:00:00');
                        const nn = daysBetween(odd, idd);
                        if (nn >= minN && nn <= maxN && (!wk || coversWeekend(odd, idd))) {
                            results.push({ destCode: dest.code, destName: dest.city, outDate: od, inDate: id, nights: nn, outPrice: op.price, inPrice: ip.price, total: op.price + ip.price, outDep: op.dep, outArr: op.arr, inDep: ip.dep, inArr: ip.arr, outProvider: op.provider, inProvider: ip.provider });
                        }
                    }
                }
            }
        }
        completed++;
        postProgress((completed / total) * 100, 'progressFetchingDest', { city: dest.city });
    });
    results.sort((a, b) => a.total - b.total);
    return { results, faresData };
}

/* Multi-destination results have to carry the same flat price fields as the
   standard search, otherwise renderResults() renders "—" in both price
   columns. Route shapes: direct keeps dep/arr, via keeps dep1/arr1/dep2/arr2. */
function packMultiDest(destCode, destName, outDate, inDate, nights, outRoute, retRoute) {
    const outP = outRoute ? outRoute.price : 0;
    const retP = retRoute ? retRoute.price : 0;
    return {
        destCode, destName, outDate, inDate, nights,
        outRoute, retRoute,
        outPrice: outP,
        inPrice: retP,
        outDep: outRoute ? (outRoute.dep1 || outRoute.dep || null) : null,
        outArr: outRoute ? (outRoute.arr2 || outRoute.arr || null) : null,
        inDep: retRoute ? (retRoute.dep1 || retRoute.dep || null) : null,
        inArr: retRoute ? (retRoute.arr2 || retRoute.arr || null) : null,
        outProvider: outRoute ? (outRoute.provider || outRoute.provider1 || null) : null,
        inProvider: retRoute ? (retRoute.provider || retRoute.provider1 || null) : null,
        /* waiting time at the connecting airport, per direction plus the
           worst of the two, so the results can be filtered by layover */
        outWait: outRoute ? getLegWait(outRoute) : null,
        retWait: retRoute ? getLegWait(retRoute) : null,
        maxWait: getRouteMaxWait(outRoute, retRoute),
        total: outP + retP
    };
}

/* --- Shared fare store (multi-destination searches) ---
   tripFares[from][to] keeps the per-day cheapest fare {price,dep,arr,provider};
   tripInflight de-dupes concurrent identical fetches. resetTripStore() runs at
   the start of every search, matching the per-call scope this used to have. */
const tripFares = {};
const tripInflight = {};

function resetTripStore() {
    for (const k of Object.keys(tripFares)) delete tripFares[k];
    for (const k of Object.keys(tripInflight)) delete tripInflight[k];
}

/* Concurrent callers must await the same fetch, otherwise the second
   one gets the still-empty map object and moves on too early. */
async function ensureTripFares(from, to, months, dFrom, dTo) {
    if (!tripFares[from]) tripFares[from] = {};
    if (!tripInflight[from]) tripInflight[from] = {};
    if (tripInflight[from][to]) return tripInflight[from][to];
    if (tripFares[from][to]) return tripFares[from][to];
    const map = {};
    tripFares[from][to] = map;
    const p = (async () => {
        for (const m of months) {
            try {
                const fares = await fetchFares(from, to, m);
                for (const f of fares) {
                    const dt = new Date(f.day + 'T00:00:00');
                    if (dt >= dFrom && dt <= dTo) {
                        map[f.day] = { price: f.price.value, dep: f.departureDate?.substring(11,16), arr: f.arrivalDate?.substring(11,16), provider: f.provider };
                    }
                }
            } catch (e) {
                if (/missing_key|no_proxy/.test(String(e && e.message || e))) throw e;
            }
        }
        return map;
    })();
    tripInflight[from][to] = p;
    try {
        return await p;
    } finally {
        delete tripInflight[from][to];
    }
}

const CONCURRENCY = 12;
async function runPool(items, limit, worker) {
    let cursor = 0;
    const runners = [];
    const n = Math.min(limit, items.length);
    for (let k = 0; k < n; k++) {
        runners.push((async () => {
            while (cursor < items.length) {
                const i = cursor++;
                await worker(items[i], i);
            }
        })());
    }
    await Promise.all(runners);
}

async function performMultiDestSearch(origin, destList, dFrom, dTo, minN, maxN, wk, isOneWay, masterAirports, routeMap) {
    const allResults = [];
    /* Overnight connections can place the second leg up to two days after the
       outbound date, so fetch two extra days past the requested window. The
       result loops still stop at dTo. */
    const fetchTo = addDays(dTo, 2);
    const months = getMonthsInRange(dFrom, fetchTo);
    const rm = buildRouteSets(routeMap);
    const hasEdge = (a, b) => { const s = rm[a]; return s === undefined ? true : s.has(b); };

    /* Keep only intermediaries the catalog says can actually connect to or
       from the origin in the required direction; unknown (star) origins keep
       every airport. */
    let pool = masterAirports.filter(a => {
        if (a.code === origin) return false;
        if (destList.includes(a.code)) return false;
        return hasEdge(origin, a.code) || (!isOneWay && hasEdge(a.code, origin));
    });
    const poolSize = pool.length || 1;
    const viableOutbound = new Set();
    const viableReturn = new Set();
    let scanned = 0;

    await runPool(pool, CONCURRENCY, async (airport) => {
        if (hasEdge(origin, airport.code)) {
            const outMap = await ensureTripFares(origin, airport.code, months, dFrom, fetchTo);
            if (Object.keys(outMap).length > 0) viableOutbound.add(airport.code);
        }
        if (!isOneWay && hasEdge(airport.code, origin)) {
            const retMap = await ensureTripFares(airport.code, origin, months, dFrom, fetchTo);
            if (Object.keys(retMap).length > 0) viableReturn.add(airport.code);
        }
        scanned++;
        postProgress((scanned / poolSize) * 40, 'progressScanningIntermediaries', { done: scanned, total: poolSize });
    });

    const targets = destList;
    const canDepartAfter = (depDate, depTime, arrDate, arrTime) => {
        if (!arrDate || !depDate) return true;
        if (depDate > arrDate) return true;
        if (depDate < arrDate) return false;
        return connects(arrTime, depTime);
    };

    for (let di = 0; di < targets.length; di++) {
        const destCode = targets[di];
        const destName = masterAirports.find(a => a.code === destCode)?.city || destCode;

        const outCandidates = [...viableOutbound].filter(c => c !== destCode && hasEdge(c, destCode));
        const retCandidates = isOneWay ? [] : [...viableReturn].filter(c => c !== destCode && hasEdge(destCode, c));

        const phase2Base = 40 + (di / targets.length) * 50;
        
        // Fetch and cache connections
        await Promise.all([
            ...outCandidates.map(c => ensureTripFares(c, destCode, months, dFrom, fetchTo)),
            ...retCandidates.map(c => ensureTripFares(destCode, c, months, dFrom, fetchTo)),
            ensureTripFares(origin, destCode, months, dFrom, fetchTo),
            isOneWay ? Promise.resolve() : ensureTripFares(destCode, origin, months, dFrom, fetchTo)
        ]);

        postProgress(phase2Base + (di / targets.length) * 10, 'progressConnectingVia', { city: destName });

        const directOutFares = tripFares[origin]?.[destCode] || {};
        const directRetFares = tripFares[destCode]?.[origin] || {};

        for (let d = new Date(dFrom); d <= dTo; d.setDate(d.getDate() + 1)) {
            const ods = formatDate(d);
            const odNext = formatDate(addDays(d, 1));
            let bestOutCost = Infinity, bestOutRoute = null;

            const directOut = directOutFares[ods];
            if (directOut) {
                bestOutCost = directOut.price;
                bestOutRoute = { type: 'direct', intCode: null, intCity: null, arrDate: ods, dep: directOut.dep, arr: directOut.arr, price: directOut.price, provider: directOut.provider, legs: 1 };
            }

            for (const ic of outCandidates) {
                const leg1 = tripFares[origin]?.[ic]?.[ods];
                if (!leg1) continue;
                const leg2 = tripFares[ic]?.[destCode]?.[ods];
                if (!leg2 || !connects(leg1.arr, leg2.dep)) continue;
                const total = leg1.price + leg2.price;
                if (total < bestOutCost) {
                    bestOutCost = total;
                    bestOutRoute = { type: 'via', intCode: ic, arrDate: ods, leg1Price: leg1.price, leg2Price: leg2.price, dep1: leg1.dep, arr1: leg1.arr, dep2: leg2.dep, arr2: leg2.arr, provider1: leg1.provider, provider2: leg2.provider, price: total, legs: 2 };
                }
            }

            if (odNext <= formatDate(addDays(dTo, 1))) {
                for (const ic of outCandidates) {
                    const leg1 = tripFares[origin]?.[ic]?.[ods];
                    if (!leg1) continue;
                    const leg2 = tripFares[ic]?.[destCode]?.[odNext];
                    if (!leg2) continue;
                    const wait = getMultiDayWait(leg1.arr, leg2.dep, 1);
                    if (wait == null || wait > MAX_CONNECTION_WAIT_HOURS) continue;
                    const total = leg1.price + leg2.price;
                    if (total < bestOutCost) {
                        bestOutCost = total;
                        bestOutRoute = { type: 'via1n', intCode: ic, arrDate: odNext, leg1Price: leg1.price, leg2Price: leg2.price, dep1: leg1.dep, arr1: leg1.arr, dep2: leg2.dep, arr2: leg2.arr, provider1: leg1.provider, provider2: leg2.provider, price: total, legs: 2 };
                    }
                }
            }

            /* Two nights at the connecting airport, capped at 48 hours. */
            const odNext2 = formatDate(addDays(d, 2));
            if (odNext2 <= formatDate(addDays(dTo, 2))) {
                for (const ic of outCandidates) {
                    const leg1 = tripFares[origin]?.[ic]?.[ods];
                    if (!leg1) continue;
                    const leg2 = tripFares[ic]?.[destCode]?.[odNext2];
                    if (!leg2) continue;
                    const wait = getMultiDayWait(leg1.arr, leg2.dep, 2);
                    if (wait == null || wait > MAX_CONNECTION_WAIT_HOURS) continue;
                    const total = leg1.price + leg2.price;
                    if (total < bestOutCost) {
                        bestOutCost = total;
                        bestOutRoute = { type: 'via2n', intCode: ic, arrDate: odNext2, leg1Price: leg1.price, leg2Price: leg2.price, dep1: leg1.dep, arr1: leg1.arr, dep2: leg2.dep, arr2: leg2.arr, provider1: leg1.provider, provider2: leg2.provider, price: total, legs: 2 };
                    }
                }
            }

            if (!bestOutRoute) continue;

            if (isOneWay) {
                allResults.push(packMultiDest(destCode, destName, ods, null, 0, bestOutRoute, null));
            } else {
                for (let rd = new Date(d); rd <= dTo; rd.setDate(rd.getDate() + 1)) {
                    const rds = formatDate(rd);
                    const rPrev = formatDate(addDays(rd, -1));
                    if (wk && !coversWeekend(d, rd)) continue;

                    const outArrDate = bestOutRoute.arrDate || ods;
                    const outArrTime = bestOutRoute.arr2 || bestOutRoute.arr || null;

                    /* Same-day return departures on rds (direct or via). */
                    const nights = daysBetween(d, rd);
                    if (nights >= minN && nights <= maxN) {
                        let bestRetCost = Infinity, bestRetRoute = null;
                        const directRet = directRetFares[rds];
                        if (directRet
                            && canDepartAfter(rds, directRet.dep || null, outArrDate, outArrTime)) {
                            bestRetCost = directRet.price;
                            bestRetRoute = { type: 'direct', intCode: null, depDate: rds, dep: directRet.dep, arr: directRet.arr, price: directRet.price, provider: directRet.provider, legs: 1 };
                        }

                        for (const ic of retCandidates) {
                            const leg1 = tripFares[destCode]?.[ic]?.[rds];
                            if (!leg1) continue;
                            const leg2 = tripFares[ic]?.[origin]?.[rds];
                            if (!leg2 || !connects(leg1.arr, leg2.dep)) continue;
                            if (!canDepartAfter(rds, leg1.dep || null, outArrDate, outArrTime)) continue;
                            const total = leg1.price + leg2.price;
                            if (total < bestRetCost) {
                                bestRetCost = total;
                                bestRetRoute = { type: 'via', intCode: ic, depDate: rds, leg1Price: leg1.price, leg2Price: leg2.price, dep1: leg1.dep, arr1: leg1.arr, dep2: leg2.dep, arr2: leg2.arr, provider1: leg1.provider, provider2: leg2.provider, price: total, legs: 2 };
                            }
                        }

                        if (bestRetRoute) {
                            allResults.push(packMultiDest(destCode, destName, ods, rds, nights, bestOutRoute, bestRetRoute));
                        }
                    }

                    /* Overnight return: departs the destination on rPrev, arrives
                       on rds. Nights are counted from the day the destination is
                       actually left, and the outbound arrival must precede it. */
                    if (rPrev >= ods) {
                        const prevNights = daysBetween(d, new Date(rPrev + 'T00:00:00'));
                        if (prevNights >= minN && prevNights <= maxN) {
                            let bestRetCost = Infinity, bestRetRoute = null;
                            for (const ic of retCandidates) {
                                const leg1 = tripFares[destCode]?.[ic]?.[rPrev];
                                if (!leg1) continue;
                                const leg2 = tripFares[ic]?.[origin]?.[rds];
                                if (!leg2) continue;
                                const wait = getMultiDayWait(leg1.arr, leg2.dep, 1);
                                if (wait == null || wait > MAX_CONNECTION_WAIT_HOURS) continue;
                                if (!canDepartAfter(rPrev, leg1.dep || null, outArrDate, outArrTime)) continue;
                                const total = leg1.price + leg2.price;
                                if (total < bestRetCost) {
                                    bestRetCost = total;
                                    bestRetRoute = { type: 'via1n', intCode: ic, depDate: rPrev, leg1Price: leg1.price, leg2Price: leg2.price, dep1: leg1.dep, arr1: leg1.arr, dep2: leg2.dep, arr2: leg2.arr, provider1: leg1.provider, provider2: leg2.provider, price: total, legs: 2 };
                                }
                            }
                            if (bestRetRoute) {
                                allResults.push(packMultiDest(destCode, destName, ods, rds, prevNights, bestOutRoute, bestRetRoute));
                            }
                        }
                    }

                    /* Two-night return connection: leave the destination on
                       rPrev2 and arrive back on rds; wait is capped at 48h. */
                    const rPrev2 = formatDate(addDays(rd, -2));
                    if (rPrev2 >= ods) {
                        const prev2Nights = daysBetween(d, new Date(rPrev2 + 'T00:00:00'));
                        if (prev2Nights >= minN && prev2Nights <= maxN) {
                            let bestRetCost = Infinity, bestRetRoute = null;
                            for (const ic of retCandidates) {
                                const leg1 = tripFares[destCode]?.[ic]?.[rPrev2];
                                if (!leg1) continue;
                                const leg2 = tripFares[ic]?.[origin]?.[rds];
                                if (!leg2) continue;
                                const wait = getMultiDayWait(leg1.arr, leg2.dep, 2);
                                if (wait == null || wait > MAX_CONNECTION_WAIT_HOURS) continue;
                                if (!canDepartAfter(rPrev2, leg1.dep || null, outArrDate, outArrTime)) continue;
                                const total = leg1.price + leg2.price;
                                if (total < bestRetCost) {
                                    bestRetCost = total;
                                    bestRetRoute = { type: 'via2n', intCode: ic, depDate: rPrev2, leg1Price: leg1.price, leg2Price: leg2.price, dep1: leg1.dep, arr1: leg1.arr, dep2: leg2.dep, arr2: leg2.arr, provider1: leg1.provider, provider2: leg2.provider, price: total, legs: 2 };
                                }
                            }
                            if (bestRetRoute) {
                                allResults.push(packMultiDest(destCode, destName, ods, rds, prev2Nights, bestOutRoute, bestRetRoute));
                            }
                        }
                    }
                }
            }
        }
    }

    allResults.sort((a, b) => a.total - b.total);

    /* The multi-destination scan has no per-day fare maps of its own, so the
       price calendar is derived from the results. Same shape as the standard
       search produces: { [destCode]: { outbound: {day:{price,dep,arr}}, inbound: {...} } } */
    const faresData = {};
    for (const r of allResults) {
        if (!faresData[r.destCode]) faresData[r.destCode] = { outbound: {}, inbound: {} };
        const fd = faresData[r.destCode];
        const prevOut = fd.outbound[r.outDate];
        if (!prevOut || r.outPrice < prevOut.price) fd.outbound[r.outDate] = { price: r.outPrice, dep: r.outDep, arr: r.outArr };
        if (r.inDate) {
            const prevIn = fd.inbound[r.inDate];
            if (!prevIn || r.inPrice < prevIn.price) fd.inbound[r.inDate] = { price: r.inPrice, dep: r.inDep, arr: r.inArr };
        }
    }
    return { results: allResults, faresData };
}

/* --- Route-map helper ---
   Turns the catalog's direct-route map into Sets so airport-pair lookups are
   O(1). Codes missing from the map (for example origins catalogued as "*")
   are unknown and treated as potentially connected. */
function buildRouteSets(routeMap) {
    const sets = {};
    if (routeMap && typeof routeMap === 'object') {
        for (const [code, list] of Object.entries(routeMap)) {
            if (Array.isArray(list) && list.length) sets[code] = new Set(list);
        }
    }
    return sets;
}

function getMonthsInRange(from, to) {
    const months = []; 
    let m = new Date(from.getFullYear(), from.getMonth(), 1);
    while (m <= to) { 
        months.push(new Date(m)); 
        m.setMonth(m.getMonth() + 1); 
    }
    return months;
}
