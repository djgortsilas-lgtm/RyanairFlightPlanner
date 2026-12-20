import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const appSource = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
const timezonesSource = fs.readFileSync(path.join(__dirname, '..', 'airport-timezones.js'), 'utf8');

function createAppContext() {
  const sandbox = {
    console,
    Intl,
    AbortController,
    setTimeout,
    clearTimeout,
    localStorage: { getItem: () => null, setItem: () => {} },
    window: {},
    document: {
      documentElement: { lang: '' },
      title: '',
      body: { style: {} },
      activeElement: null,
      getElementById: () => null,
      querySelector: () => null,
      querySelectorAll: () => [],
      addEventListener: () => {}
    }
  };
  const ctx = vm.createContext(sandbox);
  vm.runInContext(timezonesSource, ctx, { filename: 'airport-timezones.js' });
  vm.runInContext(appSource, ctx, { filename: 'app.js' });
  return ctx;
}

const ctx = createAppContext();
const evalIn = code => vm.runInContext(code, ctx);

test('escHtml escapes HTML-significant characters and handles nullish values', () => {
  assert.equal(evalIn(`escHtml('<a href="x" title=\\'y\\'>&</a>')`), '&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;&lt;/a&gt;');
  assert.equal(evalIn(`escHtml(null)`), '');
  assert.equal(evalIn(`escHtml(0)`), '0');
});

test('normalizeText lowercases and strips accents', () => {
  assert.equal(evalIn(`normalizeText('Μύκονος')`), 'μυκονος');
  assert.equal(evalIn(`normalizeText('  ZÜRICH  ')`), '  zurich  ');
  assert.equal(evalIn(`normalizeText(null)`), '');
});

test('t substitutes variables and falls back to the key', () => {
  evalIn(`currentLang = 'el'`);
  assert.equal(evalIn(`t('destCountTotal', { n: 12 })`), '12 προορισμοί');
  evalIn(`currentLang = 'en'`);
  assert.equal(evalIn(`t('destCountTotal', { n: 12 })`), '12 destinations');
  assert.equal(evalIn(`t('missingKey')`), 'missingKey');
  evalIn(`currentLang = 'el'`);
});

test('fmtWait rounds minutes with carry instead of producing 60m', () => {
  assert.equal(evalIn(`fmtWait(1.999)`), '2h');
  assert.equal(evalIn(`fmtWait(1.5)`), '1h 30m');
  assert.equal(evalIn(`fmtWait(0.5)`), '30m');
  assert.equal(evalIn(`fmtWait(1.9833333333333334)`), '1h 59m');
  assert.equal(evalIn(`fmtWait(0)`), '0m');
  assert.equal(evalIn(`fmtWait(null)`), '');
});

test('cityName and placeLabel return English in EN and Greek in EL', () => {
  evalIn(`
    data = { greekCodeNames: { STN: 'Λονδίνο' }, greekCityNames: { London: 'Λονδίνο', Vienna: 'Βιέννη' } };
    airportIndex = new Map([
      ['STN', { code: 'STN', city: 'London' }],
      ['VIE', { code: 'VIE', city: 'Βιέννη' }]
    ]);
  `);
  evalIn(`currentLang = 'en'`);
  assert.equal(evalIn(`cityName('STN')`), 'London');
  assert.equal(evalIn(`cityName('XXX', 'Fallback')`), 'Fallback');
  assert.equal(evalIn(`cityName('VIE')`), 'Vienna');
  assert.equal(evalIn(`cityName('XXX', 'Βιέννη')`), 'Vienna');
  assert.equal(evalIn(`placeLabel('STN')`), 'STN <span class="place-city">(London)</span>');
  assert.equal(evalIn(`placeLabel('VIE')`), 'VIE <span class="place-city">(Vienna)</span>');
  assert.equal(evalIn(`placeLabel('XXX', 'Fallback')`), 'XXX <span class="place-city">(Fallback)</span>');
  assert.equal(evalIn(`placeLabel('')`), '');
  evalIn(`currentLang = 'el'`);
  assert.equal(evalIn(`cityName('STN')`), 'Λονδίνο');
  assert.equal(evalIn(`cityName('VIE')`), 'Βιέννη');
  assert.equal(evalIn(`cityName('XXX', 'Fallback')`), 'Fallback');
  assert.equal(evalIn(`placeLabel('STN')`), 'STN <span class="place-city">(Λονδίνο)</span>');
  evalIn(`data = null; airportIndex = null;`);
});

test('waitInBand uses half-open ranges and caps the last band at MAX_WAIT_HOURS', () => {
  assert.equal(evalIn(`waitInBand(0, 'ALL')`), true);
  assert.equal(evalIn(`waitInBand(2, '1-3')`), true);
  assert.equal(evalIn(`waitInBand(3, '1-3')`), false);
  assert.equal(evalIn(`waitInBand(3, '3-6')`), true);
  assert.equal(evalIn(`waitInBand(8.5, '6-9')`), true);
  assert.equal(evalIn(`waitInBand(9, '6-9')`), false);
  assert.equal(evalIn(`waitInBand(9, '9-24')`), true);
  assert.equal(evalIn(`waitInBand(23.99, '9-24')`), true);
  assert.equal(evalIn(`waitInBand(24, '9-24')`), false);
  assert.equal(evalIn(`waitInBand(24, '24-48')`), true);
  assert.equal(evalIn(`waitInBand(33, '24-48')`), true);
  assert.equal(evalIn(`waitInBand(48, '24-48')`), true);
  assert.equal(evalIn(`waitInBand(48.5, '24-48')`), false);
  assert.equal(evalIn(`waitInBand(48, '9-24')`), false);
  assert.equal(evalIn(`waitInBand(null, '1-3')`), false);
});

test('localized date and currency formatting follow the active language', () => {
  evalIn(`currentLang = 'el'`);
  const elDate = evalIn(`fmtDate('2026-12-25')`);
  const elEuro = evalIn(`fmtEuro(12.5)`);
  assert.match(elDate, /25/);
  assert.match(elDate, /12/);
  assert.match(elDate, /2026/);
  assert.match(elEuro, /12,50/);
  assert.match(elEuro, /€/);

  evalIn(`currentLang = 'en'`);
  const enEuro = evalIn(`fmtEuro(12.5)`);
  assert.match(enEuro, /12\.50/);
  assert.match(enEuro, /€/);
  evalIn(`currentLang = 'el'`);
});

test('date helpers use local calendar dates', () => {
  assert.equal(evalIn(`formatDate(new Date(2026, 11, 25))`), '2026-12-25');
  assert.equal(evalIn(`daysBetween(new Date(2026, 0, 1), new Date(2026, 0, 4))`), 3);
  assert.equal(evalIn(`formatDate(addDays(new Date(2026, 11, 31), 1))`), '2027-01-01');
});

test('sanitizeSearchState validates, clamps and de-duplicates restored searches', () => {
  const out = JSON.parse(evalIn(`JSON.stringify(sanitizeSearchState({
    origin: 'skg', dateFrom: '2026-13-40', dateTo: '2026-12-25',
    minNights: 9, maxNights: 2, weekend: 1, tripType: 'oneway',
    multiDest: 0, destinations: ['STN', 'STN', 'bad', 'BGY', 42]
  }))`));
  assert.equal(out.origin, '');
  assert.equal(out.dateFrom, '');
  assert.equal(out.dateTo, '2026-12-25');
  assert.equal(out.minNights, 9);
  assert.equal(out.maxNights, 9);
  assert.equal(out.weekend, true);
  assert.equal(out.tripType, 'oneway');
  assert.equal(out.multiDest, false);
  assert.deepEqual(out.destinations, ['STN', 'BGY']);

  const clamped = JSON.parse(evalIn(`JSON.stringify(sanitizeSearchState({
    origin: 'SKG', minNights: 999, maxNights: 999, tripType: 'weird'
  }))`));
  assert.equal(clamped.origin, 'SKG');
  assert.equal(clamped.minNights, 365);
  assert.equal(clamped.maxNights, 365);
  assert.equal(clamped.tripType, 'roundtrip');

  assert.equal(evalIn(`sanitizeSearchState(null)`), null);
  assert.equal(evalIn(`sanitizeSearchState('nope')`), null);
});

test('enforceDateOrder clamps past dates and allows same-day one-way trips', () => {
  const mk = (value = '') => ({ value, min: '', max: '', removeAttribute(name) { this[name] = ''; } });
  const df = mk('2020-01-01');
  const dt = mk('2020-01-02');
  let tripType = 'roundtrip';
  const sandbox = {
    console,
    Intl,
    AbortController,
    setTimeout,
    clearTimeout,
    localStorage: { getItem: () => null, setItem: () => {} },
    window: {},
    document: {
      documentElement: { lang: '' },
      title: '',
      body: { style: {} },
      activeElement: null,
      getElementById: id => (id === 'dateFrom' ? df : id === 'dateTo' ? dt : null),
      querySelector: () => ({ value: tripType }),
      querySelectorAll: () => [],
      addEventListener: () => {}
    }
  };
  const c = vm.createContext(sandbox);
  vm.runInContext(appSource, c, { filename: 'app.js' });
  const run = code => vm.runInContext(code, c);
  const today = run(`formatDate(new Date())`);
  const tomorrow = run(`formatDate(addDays(new Date(), 1))`);

  run(`enforceDateOrder()`);
  assert.equal(df.value, today);
  assert.equal(dt.value, tomorrow);
  assert.equal(dt.min, tomorrow);
  assert.equal(df.max, today);

  tripType = 'oneway';
  df.value = today;
  dt.value = today;
  run(`enforceDateOrder()`);
  assert.equal(df.value, today);
  assert.equal(dt.value, today);
  assert.equal(dt.min, today);
  assert.equal(df.max, today);
});

test('flight duration handles next-day arrivals, connections and formatting', () => {
  assert.equal(evalIn(`flightDurationMinutes('10:00', '12:30')`), 150);
  assert.equal(evalIn(`flightDurationMinutes('23:30', '01:00')`), 90);
  assert.equal(evalIn(`flightDurationMinutes('10:00', null)`), null);
  assert.equal(evalIn(`flightDurationMinutes('10:00', '12:00', 1)`), 1560);
  assert.equal(evalIn(`routeDayOffset({ type: 'via1n' })`), 1);
  assert.equal(evalIn(`routeDayOffset({ type: 'via2n' })`), 2);
  assert.equal(evalIn(`routeDayOffset({ type: 'direct' })`), 0);
  assert.equal(evalIn(`fmtDuration(150)`), '2h 30m');
  assert.equal(evalIn(`fmtDuration(120)`), '2h');
  assert.equal(evalIn(`fmtDuration(45)`), '45m');
  assert.equal(evalIn(`fmtDuration(null)`), '');
  const row = JSON.parse(evalIn(`JSON.stringify({
    via: rowDurationMinutes({ outDep: '22:00', outArr: '07:00', outRoute: { type: 'via1n' } }, 'out'),
    direct: rowDurationMinutes({ outDep: '22:00', outArr: '07:00' }, 'out'),
    ret: rowDurationMinutes({ inDep: '10:00', inArr: '11:15' }, 'in')
  })`));
  assert.equal(row.via, 9 * 60);
  assert.equal(row.direct, 9 * 60);
  assert.equal(row.ret, 75);
});

test('flight duration converts airport local times across time zones', () => {
  const res = JSON.parse(evalIn(`JSON.stringify((() => {
    lastSearchOrigin = 'SKG';
    return {
      winterOut: rowDurationMinutes({ destCode: 'STN', outDate: '2027-01-01', outDep: '22:20', outArr: '23:50' }, 'out'),
      winterRet: rowDurationMinutes({ destCode: 'STN', inDate: '2027-01-05', inDep: '06:25', inArr: '11:55' }, 'in'),
      summerOut: rowDurationMinutes({ destCode: 'STN', outDate: '2027-07-01', outDep: '14:00', outArr: '15:35' }, 'out'),
      viaOut: rowDurationMinutes({ destCode: 'STN', outDate: '2027-01-01', outDep: '22:20', outArr: '10:00', outRoute: { type: 'via1n', arrDate: '2027-01-02' } }, 'out'),
      viaRet: rowDurationMinutes({ destCode: 'STN', inDate: '2027-01-05', inDep: '07:00', inArr: '11:55', retRoute: { type: 'via1n', depDate: '2027-01-04' } }, 'in')
    };
  })())`));
  evalIn(`lastSearchOrigin = ''`);
  assert.equal(res.winterOut, 210);
  assert.equal(res.winterRet, 210);
  assert.equal(res.summerOut, 215);
  assert.equal(res.viaOut, 13 * 60 + 40);
  assert.equal(res.viaRet, 26 * 60 + 55);
});

test('buildRouteMap converts catalog arrays and keeps unknown origins out', () => {
  evalIn(`
    data = { destinations: { SKG: [{ code: 'STN' }, { code: 'BGY' }], XXX: '*' } };
  `);
  assert.equal(evalIn(`JSON.stringify(buildRouteMap())`), '{"SKG":["STN","BGY"],"XXX":null}');
  evalIn(`data = null;`);
});
