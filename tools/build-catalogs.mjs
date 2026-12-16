/* Builds the airport catalogs from live sources.
 *
 *   node tools/build-catalogs.mjs
 *
 * Outputs:
 *   destinations-wizz.json       per-origin Wizz Air network (from Wizz asset/map)
 *   destinations-easyjet.json    per-origin easyJet network (OpenFlights snapshot)
 *   destinations-universal.json  flat airport list for aggregator providers
 *                                (union of the Ryanair, Wizz and easyJet networks)
 *   destinations-all.json        merged catalog used by the app: origins are the
 *                                union of all airports, destinations are the
 *                                known direct routes (airports with no known
 *                                routes fall back to the universal list)
 *
 * easyJet has no public route API, so its pairs come from the OpenFlights
 * routes.dat snapshot (airline U2). It is old, but it only widens the catalog:
 * routes that no longer operate simply return no fares.
 *
 * The Wizz endpoint is public but the API version rotates and datacenter IPs
 * are sometimes blocked. Set WIZZ_PROXY to route the map fetch through a proxy,
 * e.g. WIZZ_PROXY=http://localhost:8787/proxy/?url=
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const WIZZ_VERSION = process.env.WIZZ_VERSION || '29.21.0';
const WIZZ_PROXY = process.env.WIZZ_PROXY || '';

const read = (p) => readFile(join(ROOT, p), 'utf8').then(JSON.parse);
const write = (p, o) => writeFile(join(ROOT, p), JSON.stringify(o, null, 2) + '\n', 'utf8');

const OPENFLIGHTS_ROUTES = process.env.OPENFLIGHTS_ROUTES
  || 'https://raw.githubusercontent.com/jpatokal/openflights/master/data/routes.dat';
const OPENFLIGHTS_AIRPORTS = process.env.OPENFLIGHTS_AIRPORTS
  || 'https://raw.githubusercontent.com/jpatokal/openflights/master/data/airports.dat';

/* Airports that are closed or no longer served by easyJet. Their OpenFlights
   pairs would only add dead origins to the catalog. */
const EASYJET_EXCLUDED_AIRPORTS = new Set(['SXF', 'DME']);

/* Minimal CSV reader for the OpenFlights .dat files: quoted fields may contain
   commas, and a doubled quote or a backslash-escaped quote is a literal one. */
function parseDat(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '\\' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') {
      quoted = true;
    } else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (c !== '\r') {
      field += c;
    }
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function proxyTarget(base, url) {
  if (/[?&]url=$/.test(base)) return base + encodeURIComponent(url);
  const q = base.includes('?') ? '&' : '?';
  return `${base}${q}url=${encodeURIComponent(url)}`;
}

async function getJson(url) {
  const target = WIZZ_PROXY ? proxyTarget(WIZZ_PROXY, url) : url;
  const resp = await fetch(target, { headers: { Accept: 'application/json' } });
  if (!resp.ok) throw new Error(`HTTP ${resp.status} for ${url}`);
  return resp.json();
}

function clean(s) {
  return String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
}

async function buildWizz(greekCityNames) {
  const map = await getJson(`https://be.wizzair.com/${WIZZ_VERSION}/Api/asset/map?language=en-gb`);
  const stations = map.cities || [];
  const byCode = new Map();
  for (const s of stations) {
    byCode.set(s.iata, {
      code: s.iata,
      city: clean(s.shortName) || s.iata,
      country: clean(s.countryName)
    });
  }

  const destinations = {};
  for (const s of stations) {
    const list = [];
    const seen = new Set([s.iata]);
    for (const c of (s.connections || [])) {
      if (!c || !c.iata || !c.isDirectFlight || seen.has(c.iata)) continue;
      const st = byCode.get(c.iata);
      if (!st) continue;
      seen.add(c.iata);
      list.push(st);
    }
    list.sort((a, b) => a.country.localeCompare(b.country) || a.city.localeCompare(b.city));
    destinations[s.iata] = list;
  }

  const stationList = [...byCode.values()].sort(
    (a, b) => a.country.localeCompare(b.country) || a.city.localeCompare(b.city)
  );
  return {
    stations: stationList,
    catalog: {
      provider: 'wizz',
      wizzVersion: WIZZ_VERSION,
      generatedAt: new Date().toISOString(),
      greekCodeNames: {},
      greekCityNames,
      airports: stationList,
      destinations
    }
  };
}

/* easyJet pairs from OpenFlights. airline U2 = easyJet (UK); easyJet Europe
   and Switzerland do not appear separately in this snapshot. */
async function buildEasyjet(greekCityNames) {
  const [routesText, airportsText] = await Promise.all([
    fetch(OPENFLIGHTS_ROUTES).then(r => {
      if (!r.ok) throw new Error(`HTTP ${r.status} for ${OPENFLIGHTS_ROUTES}`);
      return r.text();
    }),
    fetch(OPENFLIGHTS_AIRPORTS).then(r => {
      if (!r.ok) throw new Error(`HTTP ${r.status} for ${OPENFLIGHTS_AIRPORTS}`);
      return r.text();
    })
  ]);

  const airportsByCode = new Map();
  for (const rec of parseDat(airportsText)) {
    const code = clean(rec[4]).toUpperCase();
    if (!/^[A-Z]{3}$/.test(code)) continue;
    airportsByCode.set(code, {
      code,
      city: clean(rec[2]) || code,
      country: clean(rec[3]) || ''
    });
  }

  const destinations = {};
  const used = new Set();
  for (const rec of parseDat(routesText)) {
    if (clean(rec[0]).toUpperCase() !== 'U2') continue;
    const from = clean(rec[2]).toUpperCase();
    const to = clean(rec[4]).toUpperCase();
    if (!/^[A-Z]{3}$/.test(from) || !/^[A-Z]{3}$/.test(to) || from === to) continue;
    if (EASYJET_EXCLUDED_AIRPORTS.has(from) || EASYJET_EXCLUDED_AIRPORTS.has(to)) continue;
    used.add(from);
    used.add(to);
    const dest = airportsByCode.get(to) || { code: to, city: to, country: '' };
    (destinations[from] ||= []).push(dest);
  }

  for (const [origin, list] of Object.entries(destinations)) {
    const seen = new Set([origin]);
    destinations[origin] = list
      .filter(d => {
        if (seen.has(d.code)) return false;
        seen.add(d.code);
        return true;
      })
      .sort((a, b) => a.country.localeCompare(b.country) || a.city.localeCompare(b.city));
  }

  const stations = [...used].sort((a, b) => {
    const x = airportsByCode.get(a) || { city: a, country: '' };
    const y = airportsByCode.get(b) || { city: b, country: '' };
    return x.country.localeCompare(y.country) || x.city.localeCompare(y.city);
  }).map(code => airportsByCode.get(code) || { code, city: code, country: '' });

  return {
    stations,
    catalog: {
      provider: 'easyjet',
      source: 'openflights-routes',
      generatedAt: new Date().toISOString(),
      greekCodeNames: {},
      greekCityNames,
      airports: stations,
      destinations
    }
  };
}


/* The universal catalog is a single flat airport list: every origin can query
   every airport and routes that do not exist simply return no fares. */
async function buildUniversal(ryanair, wizzStations, easyjetStations) {
  const byCode = new Map();
  const add = (a) => {
    if (!a || !a.code) return;
    const existing = byCode.get(a.code);
    if (!existing) {
      byCode.set(a.code, { code: a.code, city: clean(a.city) || a.code, country: clean(a.country) || '' });
    } else if (!existing.country && a.country) {
      existing.country = clean(a.country);
    }
  };
  for (const list of Object.values(ryanair.destinations || {})) list.forEach(add);
  wizzStations.forEach(add);
  easyjetStations.forEach(add);
  const airports = [...byCode.values()].sort(
    (a, b) => a.country.localeCompare(b.country) || a.city.localeCompare(b.city)
  );
  return {
    provider: 'universal',
    flat: true,
    generatedAt: new Date().toISOString(),
    greekCodeNames: ryanair.greekCodeNames || {},
    greekCityNames: ryanair.greekCityNames || {},
    airports
  };
}

/* One catalog for the UI: the user picks an airport, not an airline. Origins
   are every airport we know about; destinations are the union of the known
   direct routes. Airports with no known routes (Transavia bases such as AMS)
   fall back to the universal list so the keyed providers can still be
   searched there. */
function buildAll(ryanair, wizz, easyjet, universal) {
  const norm = (a) => ({ code: a.code, city: clean(a.city) || a.code, country: clean(a.country) || '' });
  const byCode = new Map();
  for (const a of universal.airports) byCode.set(a.code, norm(a));
  for (const code of Object.keys(ryanair.destinations || {})) {
    if (!byCode.has(code)) byCode.set(code, { code, city: code, country: '' });
  }

  const origins = new Set([
    ...Object.keys(ryanair.destinations || {}),
    ...Object.keys(wizz.destinations || {}),
    ...Object.keys(easyjet.destinations || {}),
    ...universal.airports.map(a => a.code)
  ]);

  const destinations = {};
  for (const origin of origins) {
    const seen = new Set([origin]);
    const list = [];
    const add = (d) => {
      if (!d || !d.code || seen.has(d.code)) return;
      seen.add(d.code);
      list.push(byCode.get(d.code) || norm(d));
    };
    (ryanair.destinations[origin] || []).forEach(add);
    (wizz.destinations[origin] || []).forEach(add);
    (easyjet.destinations[origin] || []).forEach(add);
    if (list.length === 0) {
      /* No known direct routes: "*" means "any airport". The app expands it,
         which keeps this file small (hundreds of origins x 285 airports). */
      destinations[origin] = '*';
      continue;
    }
    list.sort((a, b) => a.country.localeCompare(b.country) || a.city.localeCompare(b.city));
    destinations[origin] = list;
  }

  return {
    provider: 'all',
    generatedAt: new Date().toISOString(),
    greekCodeNames: ryanair.greekCodeNames || {},
    greekCityNames: ryanair.greekCityNames || {},
    airports: [...byCode.values()].sort(
      (a, b) => a.country.localeCompare(b.country) || a.city.localeCompare(b.city)
    ),
    destinations
  };
}

const ryanair = await read('destinations.json');
let wizz;
try {
  wizz = await buildWizz(ryanair.greekCityNames || {});
  await write('destinations-wizz.json', wizz.catalog);
} catch (e) {
  /* Wizz blocks datacenter IPs with 503 from time to time. Reuse the last
     committed snapshot instead of failing the whole catalog build. */
  console.warn(`wizz fetch failed (${e.message}); reusing destinations-wizz.json`);
  const catalog = await read('destinations-wizz.json');
  wizz = { stations: catalog.airports || [], catalog };
}
const { stations, catalog } = wizz;
const easyjet = await buildEasyjet(ryanair.greekCityNames || {});
await write('destinations-easyjet.json', easyjet.catalog);
const universal = await buildUniversal(ryanair, stations, easyjet.stations);
await write('destinations-universal.json', universal);
const all = buildAll(ryanair, catalog, easyjet.catalog, universal);
await write('destinations-all.json', all);

console.log(`wizz origins: ${Object.keys(catalog.destinations).length}`);
console.log(`easyjet origins: ${Object.keys(easyjet.catalog.destinations).length}`);
console.log(`universal airports: ${universal.airports.length}`);
console.log(`merged origins: ${Object.keys(all.destinations).length}, airports: ${all.airports.length}`);
