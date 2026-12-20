/* Unit tests for the pure helper functions in worker.js.
 * Run with: node --test tests/worker-helpers.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const source = readFileSync(join(ROOT, 'worker.js'), 'utf8');

const sandbox = {
  self: { onmessage: null, postMessage() {} },
  fetch: async () => { throw new Error('network disabled in tests'); },
  AbortController,
  setTimeout,
  clearTimeout,
  console,
  URL
};
vm.createContext(sandbox);
vm.runInContext(source, sandbox, { filename: 'worker.js' });

const w = sandbox;
const wEval = code => vm.runInContext(code, sandbox);

test('getWaitHours wraps within a single day', () => {
  assert.equal(w.getWaitHours('08:00', '09:00'), 1);
  assert.equal(w.getWaitHours('08:30', '09:00'), 0.5);
  assert.equal(w.getWaitHours('10:00', '09:00'), 23);
  assert.equal(w.getWaitHours('22:00', '07:00'), 9);
  assert.equal(w.getWaitHours(null, '09:00'), null);
});

test('getOvernightWait always adds a full day', () => {
  assert.equal(w.getOvernightWait('22:00', '07:00'), 9);
  assert.equal(w.getOvernightWait('08:00', '09:00'), 25);
  assert.equal(w.getOvernightWait('10:00', '09:00'), 23);
  assert.equal(w.getOvernightWait('23:00', '00:00'), 1);
  assert.equal(w.getOvernightWait('22:00', null), null);
});

test('getLegWait does not double-count overnight waits', () => {
  assert.equal(w.getLegWait({ type: 'via1n', arr1: '22:00', dep2: '07:00' }), 9);
  assert.equal(w.getLegWait({ type: 'via1n', arr1: '08:00', dep2: '09:00' }), 25);
  assert.equal(w.getLegWait({ type: 'via2n', arr1: '22:00', dep2: '07:00' }), 33);
  assert.equal(w.getLegWait({ type: 'via2n', arr1: '14:00', dep2: '10:00' }), 44);
  assert.equal(w.getLegWait({ type: 'via2n', arr1: '08:00', dep2: '09:00' }), 49);
  assert.equal(w.getLegWait({ type: 'via', arr1: '22:00', dep2: '07:00' }), 9);
  assert.equal(w.getLegWait({ type: 'direct', arr1: '10:00', dep2: null }), null);
  assert.equal(w.getLegWait(null), null);
});

test('getRouteMaxWait uses corrected leg waits', () => {
  const route = {
    arr1: '22:00', dep2: '07:00', type: 'via1n',
    outRoute: { arr1: '22:00', dep2: '07:00', type: 'via1n' }
  };
  assert.equal(w.getRouteMaxWait(route, { outRoute: route, retRoute: null }), 9);
});

test('connects enforces the minimum connection time', () => {
  assert.equal(w.connects('10:00', '11:00'), true);
  assert.equal(w.connects('10:00', '10:59'), false);
  assert.equal(w.connects('10:00', '10:55', 30), true);
  assert.equal(w.connects(null, '11:00'), true);
  assert.equal(w.connects('10:00', undefined), true);
});

test('coversWeekend counts weekend days inclusively', () => {
  // 2026-01-02 is a Friday, 2026-01-04 a Sunday.
  assert.equal(w.coversWeekend(new Date('2026-01-02T00:00:00'), new Date('2026-01-04T00:00:00')), true);
  // Monday to Friday has no weekend days.
  assert.equal(w.coversWeekend(new Date('2026-01-05T00:00:00'), new Date('2026-01-09T00:00:00')), false);
  // Saturday only is one weekend day, not enough (needs >= 2).
  assert.equal(w.coversWeekend(new Date('2026-01-03T00:00:00'), new Date('2026-01-03T00:00:00')), false);
});

test('date helpers', () => {
  assert.equal(w.daysBetween(new Date('2026-01-01T00:00:00'), new Date('2026-01-08T00:00:00')), 7);
  assert.equal(w.daysBetween(new Date('2028-02-28T00:00:00'), new Date('2028-03-01T00:00:00')), 2);
  assert.equal(w.formatDate(new Date(2026, 11, 5)), '2026-12-05');
  assert.equal(w.formatDate(w.addDays(new Date(2026, 11, 31), 1)), '2027-01-01');
});

test('getMonthsInRange includes every month touched', () => {
  const months = w.getMonthsInRange(new Date('2026-01-15T00:00:00'), new Date('2026-03-02T00:00:00'));
  assert.equal(months.length, 3);
  assert.equal(w.formatDate(months[0]), '2026-01-01');
  assert.equal(w.formatDate(months[2]), '2026-03-01');
});

test('easyjetRows unwraps documented envelopes', () => {
  const rows = [{ date: '2026-01-01', price: 10 }];
  assert.deepEqual(JSON.parse(JSON.stringify(w.easyjetRows(rows))), rows);
  assert.deepEqual(JSON.parse(JSON.stringify(w.easyjetRows({ data: { availability: rows } }))), rows);
  assert.deepEqual(JSON.parse(JSON.stringify(w.easyjetRows({ '2026-01-01': { price: 10 } }))), [{ date: '2026-01-01', price: 10 }]);
});

test('buildRouteSets handles star and array entries', () => {
  const sets = w.buildRouteSets({ SKG: ['STN', 'BGY'], ATH: null });
  assert.equal(sets.SKG.has('STN'), true);
  assert.equal(sets.ATH, undefined);
});

test('fare cache evicts expired and oldest entries at its size cap', () => {
  const origNow = wEval('Date.now');
  sandbox.__origNow = origNow;
  sandbox.__now = 5000000;
  wEval('Date.now = () => __now');
  try {
    wEval('for (const k of Object.keys(fareCache)) delete fareCache[k]');
    const cap = wEval('FARE_CACHE_MAX_ENTRIES');
    for (let i = 0; i < cap; i++) {
      sandbox.__now += 1;
      wEval(`cacheSet('k' + ${i}, { n: ${i} })`);
    }
    assert.equal(wEval('Object.keys(fareCache).length'), cap);
    sandbox.__now += 1;
    wEval(`cacheSet('newest', { n: 1 })`);
    assert.equal(wEval('Object.keys(fareCache).length'), cap);
    assert.equal(wEval(`cacheGet('k0')`), null);
    assert.deepEqual(JSON.parse(wEval(`JSON.stringify(cacheGet('newest'))`)), { n: 1 });

    sandbox.__now += wEval('FARE_TTL_MS') + 1;
    assert.equal(wEval(`cacheGet('newest')`), null);
    assert.equal(wEval('Object.keys(fareCache).length'), cap - 1);
    assert.equal(wEval(`cacheGet('k1')`), null);
    assert.equal(wEval('Object.keys(fareCache).length'), cap - 2);
  } finally {
    sandbox.__origNow = origNow;
    wEval('Date.now = __origNow');
    delete sandbox.__origNow;
    delete sandbox.__now;
  }
});

test('providerStatus follows disableProvider and heals after the cooldown', () => {
  const origNow = wEval('Date.now');
  sandbox.__now = 1000000;
  wEval('Date.now = () => __now');
  try {
    assert.equal(w.providerStatus().wizz, true);
    w.disableProvider('wizz');
    assert.equal(w.isProviderDisabled('wizz'), true);
    assert.equal(w.providerStatus().wizz, false);
    assert.equal(w.providerStatus().ryanair, true);
    sandbox.__now += wEval('PROVIDER_RETRY_MS') + 1;
    assert.equal(w.isProviderDisabled('wizz'), false);
    assert.equal(w.providerStatus().wizz, true);
  } finally {
    sandbox.__origNow = origNow;
    wEval('Date.now = __origNow');
    delete sandbox.__origNow;
    delete sandbox.__now;
  }
});

test('fetchWithRetry retries directly and never falls back to public CORS proxies', async () => {
  const origFetch = w.fetch;
  const origSetTimeout = w.setTimeout;
  const calls = [];
  w.setTimeout = (fn) => { fn(); return 1; };
  w.fetch = async (url) => { calls.push(String(url)); throw new Error('net'); };
  try {
    await assert.rejects(() => w.fetchWithRetry('https://www.ryanair.com/test', 0), /net/);
    assert.equal(calls.length, 1);
    await assert.rejects(() => w.fetchWithRetry('https://www.ryanair.com/test', 2), /net/);
    assert.equal(calls.length, 4);
    assert.ok(calls.every(u => u === 'https://www.ryanair.com/test'));
  } finally {
    w.fetch = origFetch;
    w.setTimeout = origSetTimeout;
  }
});
