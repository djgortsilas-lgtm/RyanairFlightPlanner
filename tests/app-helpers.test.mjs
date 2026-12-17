import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const appSource = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');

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

test('buildRouteMap converts catalog arrays and keeps unknown origins out', () => {
  evalIn(`
    data = { destinations: { SKG: [{ code: 'STN' }, { code: 'BGY' }], XXX: '*' } };
  `);
  assert.equal(evalIn(`JSON.stringify(buildRouteMap())`), '{"SKG":["STN","BGY"],"XXX":null}');
  evalIn(`data = null;`);
});
