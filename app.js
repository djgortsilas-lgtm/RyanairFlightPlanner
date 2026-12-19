/* --- i18n (Ελληνικά / English) --- */
let currentLang = 'el';
try { currentLang = localStorage.getItem('rfpLang') || 'el'; } catch (e) {}

let currentTheme = 'dark';
try { currentTheme = localStorage.getItem('rfpTheme') || 'dark'; } catch (e) {}
if (currentTheme !== 'light' && currentTheme !== 'dark') currentTheme = 'dark';

/* Single source of truth for the displayed app version. Bump on every change. */
const APP_VERSION = 'v.1.10';

const I18N = {
  origin: { el: 'Αφετηρία:', en: 'Origin:' },
  badge: { el: 'Πραγματικές τιμές • Τιμές σε EUR • Auto-refresh', en: 'Real prices • Prices in EUR • Auto-refresh' },
  init: { el: 'Αρχικοποίηση...', en: 'Initializing...' },
  ready: { el: 'Έτοιμο — επιλέξτε προορισμούς', en: 'Ready — pick destinations' },
  themeToLight: { el: 'Φωτεινό θέμα', en: 'Light theme' },
  themeToDark: { el: 'Σκοτεινό θέμα', en: 'Dark theme' },
  type: { el: 'Τύπος:', en: 'Trip type:' },
  roundtrip: { el: 'Με επιστροφή', en: 'Round trip' },
  oneway: { el: 'Μονή διαδρομή', en: 'One way' },
  dateFrom: { el: 'Από ημερομηνία', en: 'From date' },
  dateTo: { el: 'Έως ημερομηνία', en: 'To date' },
  nights: { el: 'Διανυκτερεύσεις', en: 'Nights' },
  to: { el: 'έως', en: 'to' },
  weekend: { el: 'Να περιλαμβάνει Σαββατοκύριακο', en: 'Include weekend' },
  multiDest: { el: 'Με ανταπόκριση', en: 'With connection' },
  destCountTotal: { el: '{n} προορισμοί', en: '{n} destinations' },
  selectAll: { el: 'Επιλογή όλων', en: 'Select all' },
  clear: { el: 'Αποεπιλογή', en: 'Clear' },
  helpBtn: { el: 'Βοήθεια / Οδηγίες', en: 'Help / Guide' },
  helpTitle: { el: 'Βοήθεια / Οδηγίες', en: 'Help / Guide' },
  helpBody: {
    el: '<p>Η εφαρμογή ψάχνει σε όλες τις αεροπορικές εταιρείες για πτήσεις που ανταποκρίνονται στα φίλτρα που ορίζει ο χρήστης, με ΑΦΕΤΗΡΙΑ το αεροδρόμιο που επιθυμεί. Για παράδειγμα: Από ημερομηνία 1/10/2026 έως 15/11/2026 και για διανυκτερεύσεις 3 έως 7 η εφαρμογή αναζητά ταξίδια μέσα στο εύρος των ημερομηνιών για 3 ή 4 ή 5 ή 6 ή 7 διανυκτερεύσεις, στον ή στους προορισμούς που έχουν επιλεχθεί. Μπορεί να οριστεί επιπλέον φίλτρο ώστε τα ταξίδια να περιλαμβάνουν Σαββατοκύριακο (βλ. αντίστοιχο checkbox).</p><p><strong>Με ανταπόκριση:</strong> Έχοντας τσεκαρισμένη αυτή την λειτουργία, μπορούμε να επιλέξουμε κάποιον προορισμό που δεν ταξιδεύει με απευθείας πτήσεις από την ΑΦΕΤΗΡΙΑ, οπότε και βρίσκει πτήσεις μέσω ανταπόκρισης. </p><p>Στα αποτελέσματα αναζήτησης εμφανίζεται αρχικά ένας πίνακας/ημερολόγιο τιμών πτήσεων (με πράσινο φόντο οι φθηνότερες πτήσεις και με κόκκινο οι ακριβότερες) και μετά αναλυτικά όλες οι διαθέσιμες πτήσεις. Υπάρχουν διαθέσιμα φίλτρα ταξινόμησης, διανυκτερεύσεων και ωρών αναμονής στο αεροδρόμιο (στην περίπτωση ανταποκρίσεων).</p><p class="note"><u>Σημείωση:</u> Δεν υπάρχει δυνατότητα πραγματοποίησης κράτησης μέσω της εφαρμογής!</p>',
    en: '<p>The app searches every airline to find flights matching the user-defined filters, with ORIGIN set to the desired airport. For example: From date 1/10/2026 to 15/11/2026 and for 3 to 7 nights, the app searches for trips within the date range with 3 or 4 or 5 or 6 or 7 nights, for the selected destination(s). An extra filter can be set so that trips include a weekend (see the corresponding checkbox).</p><p><strong>With connection:</strong> With this option checked, you can select a destination not served directly by any airline from the ORIGIN, and the app finds flights via a connection.</p><p>In the search results, a flight price table/calendar is shown first (cheapest flights with green background and most expensive with red), followed by a detailed list of all available flights. Sorting, nights and airport waiting-time filters are available (in the case of connections).</p><p class="note"><u>Note:</u> Booking cannot be made through the app!</p>'
  },
  search: { el: 'Αναζήτηση', en: 'Search' },
  searching: { el: 'Αναζήτηση...', en: 'Searching...' },
  results: { el: 'Αποτελέσματα', en: 'Results' },
  cheapest: { el: 'Φθηνότερα', en: 'Cheapest' },
  depDate: { el: 'Ημερομηνία αναχώρησης', en: 'Departure date' },
  emptyInit: { el: 'Επιλέξτε προορισμούς και πατήστε "Αναζήτηση"', en: 'Select destinations and press "Search"' },
  pickDates: { el: 'Επιλέξτε ημερομηνίες.', en: 'Select dates.' },
  pickDestPlural: { el: 'Επιλέξτε τουλάχιστον έναν προορισμό.', en: 'Select at least one destination.' },
  dateOrder: { el: 'Η "Από" πρέπει να είναι πριν την "Έως".', en: '"From" must be before "To".' },
  selectedCount: { el: '{n} / {m} επιλεγμένοι', en: '{n} / {m} selected' },
  pickOne: { el: 'Επιλέξτε έναν προορισμό', en: 'Select a destination' },
  selectedOne: { el: 'Επιλέχθηκε {code}', en: 'Selected {code}' },
  fetching: { el: 'Λήψη τιμών...', en: 'Fetching prices...' },
  fetchingReal: { el: 'Λήψη πραγματικών τιμών...', en: 'Fetching real prices...' },
  noProxyHint: { el: 'Χωρίς proxy: αναζήτηση μόνο με Ryanair. Δείτε το proxy/ για οδηγίες.', en: 'No proxy configured: Ryanair only. See the proxy/ folder for setup.' },
  providersActive: { el: 'Ενεργές αεροπορικές: {list}', en: 'Active airlines: {list}' },
  error: { el: 'Σφάλμα', en: 'Error' },
  completed: { el: 'Ολοκληρώθηκε — {n} διαδρομές', en: 'Completed — {n} routes' },
  mcHeader: { el: 'Επιλέξτε τελικό προορισμό (οποιοδήποτε αεροδρόμιο) — με πράσινο: απευθείας πτήση από την αφετηρία', en: 'Select a final destination (any airport) — green: direct flight from the origin' },
  nightsShort: { el: '{n} διαν.', en: '{n} nts' },
  showing500: { el: 'Εμφανίζονται οι 500 πρώτες από {n} διαδρομές', en: 'Showing the first 500 of {n} routes' },
  noResults: { el: 'Δεν βρέθηκαν αποτελέσματα.', en: 'No results found.' },
  tryOtherDates: { el: 'Δοκιμάστε άλλες ημερομηνίες.', en: 'Try different dates.' },
  noApiData: { el: 'Δεν ελήφθησαν τιμές από τις αεροπορικές. Δοκιμάστε ξανά ή ελέγξτε τη σύνδεσή σας.', en: 'No prices received from the airlines. Try again or check your connection.' },
  calTitle: { el: 'Ημερολόγιο τιμών μετ\' επιστροφής', en: 'Round-trip price calendar' },
  cities: { el: 'ΠΟΛΕΙΣ', en: 'CITIES' },
  dayNames: { el: ['ΚΥ','ΔΕ','ΤΡ','ΤΕ','ΠΕ','ΠΑ','ΣΑ'], en: ['SU','MO','TU','WE','TH','FR','SA'] },
  destCol: { el: 'Προορισμός', en: 'Destination' },
  routeCol: { el: 'Διαδρομή', en: 'Route' },
  directLabel: { el: 'απευθείας', en: 'direct' },
  legTotal: { el: 'Σύνολο', en: 'Total' },
  calCheaper: { el: 'Φθηνότερο', en: 'Cheapest' },
  calCostlier: { el: 'Ακριβότερο', en: 'Most expensive' },
  waitAll: { el: 'Όλες οι αναμονές', en: 'All waiting times' },
  wait1to3: { el: '1-3 ώρες', en: '1-3 hours' },
  wait3to6: { el: '3-6 ώρες', en: '3-6 hours' },
  wait6to9: { el: '6-9 ώρες', en: '6-9 hours' },
  wait9to24: { el: '9-24 ώρες', en: '9-24 hours' },
  wait24to48: { el: '24-48 ώρες', en: '24-48 hours' },
  waitAt: { el: 'αναμονή', en: 'wait' },
  depCol: { el: 'Αναχώρηση', en: 'Departure' },
  retCol: { el: 'Επιστροφή', en: 'Return' },
  nightsCol: { el: 'Διαν.', en: 'Nts' },
  outCol: { el: 'Out €', en: 'Out €' },
  inCol: { el: 'In €', en: 'In €' },
  totalCol: { el: 'Σύνολο €', en: 'Total €' },
  other: { el: 'Άλλο', en: 'Other' },
  cityAll: { el: 'Όλες οι πόλεις', en: 'All cities' },
  airlineAll: { el: 'Όλες οι αεροπορικές', en: 'All airlines' },
  wheelAllNights: { el: 'Όλες οι διανυκτερεύσεις', en: 'All nights' },
  cancel: { el: 'Ακύρωση', en: 'Cancel' },
  cancelled: { el: 'Η αναζήτηση ακυρώθηκε', en: 'Search cancelled' },
  hideFilters: { el: 'Απόκρυψη φίλτρων ▲', en: 'Hide filters ▲' },
  showFilters: { el: 'Εμφάνιση φίλτρων ▼', en: 'Show filters ▼' },
  clearFilters: { el: 'Καθαρισμός Φίλτρων', en: 'Clear Filters' },
  progressFetchingDest: { el: 'Λήψη τιμών: {city}...', en: 'Fetching prices: {city}...' },
  progressScanningIntermediaries: { el: 'Σάρωση ενδιάμεσων σταθμών: {done}/{total}', en: 'Scanning intermediaries: {done}/{total}' },
  progressConnectingVia: { el: 'Σύνδεση μέσω {city}...', en: 'Connecting via {city}...' },
  noFilterMatches: { el: 'Δεν υπάρχουν αποτελέσματα με τα επιλεγμένα φίλτρα.', en: 'No results match the selected filters.' },
  clearResultFilters: { el: 'Καθαρισμός φίλτρων', en: 'Clear filters' },
  searchDest: { el: 'Αναζήτηση προορισμού...', en: 'Search destination...' },
  noDestMatch: { el: 'Δεν βρέθηκαν προορισμοί για αυτή την αναζήτηση.', en: 'No destinations match this search.' },
  sortByLabel: { el: 'Ταξινόμηση', en: 'Sort by' },
  minNightsLabel: { el: 'Ελάχιστες διανυκτερεύσεις', en: 'Minimum nights' },
  maxNightsLabel: { el: 'Μέγιστες διανυκτερεύσεις', en: 'Maximum nights' },
  simpleNightsLabel: { el: 'Φίλτρο διανυκτερεύσεων', en: 'Nights filter' },
  cityFilterLabel: { el: 'Φίλτρο πόλης', en: 'City filter' },
  airlineFilterLabel: { el: 'Φίλτρο αεροπορικής', en: 'Airline filter' },
  waitFilterLabel: { el: 'Φίλτρο αναμονής', en: 'Layover filter' },
  closeModal: { el: 'Κλείσιμο', en: 'Close' }
};

function t(key, vars) {
  let s = (I18N[key] && I18N[key][currentLang]) || key;
  if (vars) for (const k of Object.keys(vars)) s = s.split('{'+k+'}').join(String(vars[k]));
  return s;
}

function escHtml(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, c => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

function normalizeText(v) {
  return String(v == null ? '' : v).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

async function fetchWithTimeout(url, opts = {}, ms = 10000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try { return await fetch(url, { ...opts, signal: ctrl.signal }); }
  finally { clearTimeout(timer); }
}

/* --- State --- */
let data = null;
let currentOrigin = 'SKG';
let selectedDestinations = new Set();
let isSearching = false;
let searchWorker = null;
let lastResults = [];
let lastFaresData = {};
let simpleFilterNights = 'ALL';
let simpleFilterCity = 'ALL';
let simpleFilterAirline = 'ALL';
let simpleFilterWait = 'ALL';
let pendingSearch = null;
let lastSearchOrigin = '';
let currentDestList = [];
let airportIndex = null;
let helpLastFocus = null;

/* --- Catalog & proxy ---
   The app searches every airline at once, so there is a single merged catalog:
   origins are all known airports, destinations are the union of the airlines'
   direct routes ("*" means no known routes, i.e. any airport). The worker fans
   out to each provider adapter; requests that need secret keys go through a
   self-hosted proxy, whose base URL comes from the dev server, a global or
   localStorage. */
const PROXY_BASE = (() => {
  try {
    if (typeof window !== 'undefined' && window.RFP_PROXY_BASE) return window.RFP_PROXY_BASE;
    return localStorage.getItem('rfpProxyBase') || '';
  } catch (e) { return ''; }
})();
let keyedProvidersAvailable = false;
let activeProviderNames = ['Ryanair', 'Wizz Air'];

/* One health call tells us whether the keyed providers are configured, so the
   airport list can hide origins that no enabled airline serves. */
async function probeProviders() {
  if (!PROXY_BASE) return;
  try {
    const sep = PROXY_BASE.includes('?') ? '&' : '?';
    const resp = await fetchWithTimeout(`${PROXY_BASE}${sep}health=1`, {}, 6000);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const d = await resp.json();
    const p = (d && d.providers) || {};
    keyedProvidersAvailable = !!(p.transavia || p.travelpayouts);
    activeProviderNames = ['Ryanair', 'Wizz Air'];
    if (p.easyjet) activeProviderNames.push('easyJet');
    if (p.transavia) activeProviderNames.push('Transavia');
    if (p.travelpayouts) activeProviderNames.push('Travelpayouts');
  } catch (e) {
    keyedProvidersAvailable = false;
  }
}

function updateProvidersNotice() {
  const notice = document.getElementById('providerNotice');
  if (!notice) return;
  notice.textContent = !PROXY_BASE
    ? t('noProxyHint')
    : t('providersActive').replace('{list}', activeProviderNames.join(', '));
  notice.classList.remove('is-hidden');
}

/* --- Data Handling --- */
/* The merged multi-airline catalog is the normal path. If it is missing (old
   deployment, server started before the file existed), fall back to the
   Ryanair catalog so the app still opens instead of dying on a blank alert. */
async function fetchCatalog() {
  const files = ['destinations-all.json', 'destinations.json'];
  let lastErr;
  for (const file of files) {
    try {
      const resp = await fetchWithTimeout(file, { cache: 'default' }, 10000);
      if (!resp.ok) throw new Error(`${file}: HTTP ${resp.status}`);
      return await resp.json();
    } catch (e) {
      lastErr = e;
      console.warn(`Catalog ${file} failed:`, e);
    }
  }
  throw lastErr || new Error('catalog');
}

async function loadAppData() {
  try {
    const [catalog] = await Promise.all([fetchCatalog(), probeProviders()]);
    data = catalog;
    data.greekCityNames = data.greekCityNames || {};
    data.greekCodeNames = data.greekCodeNames || {};
    airportIndex = new Map(catalogAllAirports().map(a => [a.code, a]));
    updateProvidersNotice();
    initOriginSelect();
    onOriginChange();
    applyI18n();
    setCacheDot('fresh', t('ready'));
  } catch (e) {
    console.error("Failed to load data:", e);
    setCacheDot('empty', t('error'));
    const detail = e && e.message ? `: ${e.message}` : '';
    alert(`Σφάλμα φόρτωσης δεδομένων${detail}\n\nΑνοίξτε την εφαρμογή μέσω http://localhost:8787 (node proxy/dev-server.mjs), όχι με διπλό κλικ στο index.html.`);
  }
}

function catalogAllAirports() {
  if (!data) return [];
  if (Array.isArray(data.airports)) return data.airports;
  const seen = new Set();
  const out = [];
  for (const list of Object.values(data.destinations || {})) {
    if (!Array.isArray(list)) continue;
    for (const d of list) if (!seen.has(d.code)) { seen.add(d.code); out.push(d); }
  }
  for (const code of Object.keys(data.destinations || {})) {
    if (!seen.has(code)) { seen.add(code); out.push({ code, city: code, country: '' }); }
  }
  return out;
}

function catalogOrigins() {
  if (!data) return [];
  let all;
  if (Array.isArray(data.airports)) {
    all = data.airports;
  } else {
    const every = catalogAllAirports();
    all = Object.keys(data.destinations || {}).map(code => every.find(a => a.code === code) || { code, city: code, country: '' });
  }
  /* Without Transavia/Travelpayouts keys, origins that only the keyed providers
     could serve would always return nothing, so leave them out. */
  if (data.destinations && !keyedProvidersAvailable) {
    return all.filter(a => hasKnownRoutes(a.code));
  }
  return all;
}

/* Known direct routes for an origin, or every airport when the catalog only
   stores "*" (no route data for that origin). */
function destsForOrigin(origin) {
  if (!data) return [];
  if (data.flat) return (data.airports || []).filter(a => a.code !== origin);
  const entry = data.destinations && data.destinations[origin];
  if (entry === '*') return (data.airports || []).filter(a => a.code !== origin);
  return Array.isArray(entry) ? entry : [];
}

/* Covers both a real route list and the "*" wildcard. */
function hasKnownRoutes(origin) {
  return !!data && !data.flat && !!data.destinations && Array.isArray(data.destinations[origin]);
}

function airportByCode(code) {
  if (airportIndex) return airportIndex.get(code);
  return catalogAllAirports().find(a => a.code === code);
}

/* The merged catalogs contain some Greek city names in destination entries.
   English mode falls back to a reverse lookup so it never displays Greek. */
let greekCityReverse = null;
let greekCityReverseSource = null;
function englishCityName(name) {
  if (!name || !data || !data.greekCityNames) return name;
  if (greekCityReverseSource !== data) {
    greekCityReverse = {};
    for (const [en, el] of Object.entries(data.greekCityNames)) {
      if (el && !greekCityReverse[el]) greekCityReverse[el] = en;
    }
    greekCityReverseSource = data;
  }
  return greekCityReverse[name] || name;
}

function cityName(code, fallback) {
  const airport = airportByCode(code);
  const raw = fallback || (airport && airport.city) || code;
  if (!data) return raw;
  if (currentLang === 'en') return englishCityName(raw);
  return getGreekName(code, raw);
}

/* Airport code plus city name, used wherever the connection route is shown
   so the result is readable without knowing IATA codes. */
function placeLabel(code, fallback) {
  if (!code) return '';
  const label = cityName(code, fallback);
  return label && label !== code
    ? `${escHtml(code)} <span class="place-city">(${escHtml(label)})</span>`
    : escHtml(code);
}

function getGreekName(code, fallback) {
  if (data && data.greekCodeNames[code]) return data.greekCodeNames[code];
  if (data && data.greekCityNames[fallback]) return data.greekCityNames[fallback];
  return fallback;
}

function getOriginDisplayName(code) {
  return cityName(code, airportByCode(code)?.city || code);
}

/* --- UI Logic --- */
function applyI18n() {
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    const vars = el.getAttribute('data-i18n-vars');
    let val = t(key, vars ? JSON.parse(vars) : null);
    if (el.hasAttribute('data-i18n-html')) el.innerHTML = val; else el.textContent = val;
  });
  document.querySelectorAll('[data-i18n-aria-label]').forEach(el => {
    el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria-label')));
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    el.setAttribute('placeholder', t(el.getAttribute('data-i18n-placeholder')));
  });
  const sel = document.getElementById('sortBy');
  if (sel && sel.options.length >= 2) {
    sel.options[0].text = t('cheapest');
    sel.options[1].text = t('depDate');
  }
  updateProvidersNotice();
  document.title = `LowCostFlightPlanner ${APP_VERSION} - ${currentLang === 'en' ? 'With connection' : 'Με ανταπόκριση'}`;
}

function updateAppVersion() {
  const el = document.getElementById('appVersion');
  if (el) el.textContent = APP_VERSION;
}

function updateFlagStates() {
  document.getElementById('flagEl')?.classList.toggle('is-active', currentLang === 'el');
  document.getElementById('flagEn')?.classList.toggle('is-active', currentLang === 'en');
  document.getElementById('flagEl')?.setAttribute('aria-pressed', String(currentLang === 'el'));
  document.getElementById('flagEn')?.setAttribute('aria-pressed', String(currentLang === 'en'));
}

function updateThemeButton() {
  const btn = document.getElementById('themeToggle');
  const label = t(currentTheme === 'dark' ? 'themeToLight' : 'themeToDark');
  if (btn) {
    btn.setAttribute('aria-label', label);
    btn.setAttribute('title', label);
    btn.setAttribute('aria-pressed', String(currentTheme === 'light'));
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', currentTheme === 'light' ? '#eaf6fd' : '#040a12');
}

function applyTheme(theme) {
  currentTheme = theme === 'light' ? 'light' : 'dark';
  try { localStorage.setItem('rfpTheme', currentTheme); } catch (e) {}
  try { document.documentElement.dataset.theme = currentTheme; } catch (e) {}
  updateThemeButton();
}

function toggleTheme() {
  applyTheme(currentTheme === 'dark' ? 'light' : 'dark');
}

function setLang(lang) {
  currentLang = lang;
  try { localStorage.setItem('rfpLang', lang); } catch (e) {}
  document.documentElement.lang = lang;
  updateFlagStates();
  applyI18n();
  updateThemeButton();
  initOriginSelect();
  loadDestinations();
  updateDestCount();
  if (lastResults.length > 0) renderResults();
}

function initOriginSelect() {
  const sel = document.getElementById('originSelect');
  if (!sel || !data) return;
  const byCountry = {};
  const masterAirports = catalogOrigins();

  for (const d of masterAirports) {
    const c = d.country || t('other');
    if (!byCountry[c]) byCountry[c] = [];
    byCountry[c].push(d);
  }
  
  const countries = Object.keys(byCountry).sort((a, b) => a.localeCompare(b));
  let html = '';
  for (const c of countries) {
    html += `<optgroup label="${escHtml(c)}">`;
    byCountry[c].sort((a, b) => (a.city || '').localeCompare(b.city || ''));
    for (const d of byCountry[c]) {
      const label = `${cityName(d.code, d.city || d.code)} (${d.code})`;
      html += `<option value="${escHtml(d.code)}"${d.code === currentOrigin ? ' selected' : ''}>${escHtml(label)}</option>`;
    }
    html += '</optgroup>';
  }
  sel.innerHTML = html;
}

function onOriginChange() {
  const sel = document.getElementById('originSelect');
  currentOrigin = sel ? sel.value : currentOrigin;
  selectedDestinations.clear();
  loadDestinations();
  updateDestCount();
}

/* --- Destination loading and rendering --- */
function loadDestinations() {
  if (!data) return;
  const isMc = document.getElementById('multiDestMode').checked;
  let allDests = isMc ? catalogOrigins() : destsForOrigin(currentOrigin);
  
  if (!isMc) allDests = [...allDests].sort((a, b) => (a.country || '').localeCompare(b.country || '') || (a.city || '').localeCompare(b.city || ''));
  
  currentDestList = allDests;
  document.getElementById('destCount').textContent = t('destCountTotal', { n: allDests.length });
  renderDestinations();
}

function renderDestinations(allDests) {
  const grid = document.getElementById('destGrid');
  const isMc = document.getElementById('multiDestMode').checked;
  const list = Array.isArray(allDests) ? allDests : currentDestList;
  const query = normalizeText(document.getElementById('destSearch')?.value || '');
  const filtered = query
    ? list.filter(d => {
        const names = [d.code, d.city, d.country, cityName(d.code, d.city || d.code), data?.greekCityNames?.[d.city] || ''];
        return names.some(n => normalizeText(n).includes(query));
      })
    : list;
  if (query && filtered.length === 0) {
    grid.innerHTML = `<div class="dest-note is-info">${escHtml(t('noDestMatch'))}</div>`;
    return;
  }
  if (isMc) {
    const directCodes = hasKnownRoutes(currentOrigin)
      ? new Set(destsForOrigin(currentOrigin).map(d => d.code))
      : new Set();
    const sorted = [...filtered].sort((a, b) => (a.country || '').localeCompare(b.country || '') || (a.city || '').localeCompare(b.city || ''));
    let html = `<div class="dest-note is-info">${t('mcHeader')}</div>`;
    let currentCountry = '';
    for (const d of sorted) {
      const label = cityName(d.code, d.city || d.code);
      if (d.country !== currentCountry) {
        currentCountry = d.country;
        html += `<div class="dest-group">${escHtml(currentCountry || '')}</div>`;
      }
      const direct = directCodes.has(d.code);
      html += `<label class="dest-item${direct ? ' is-direct' : ''}"><input type="radio" name="mcDest" value="${escHtml(d.code)}" ${selectedDestinations.has(d.code) ? 'checked' : ''} onchange="selectSingleDest('${escHtml(d.code)}')"><span class="dest-code">${escHtml(d.code)}</span><span class="dest-name">${escHtml(label)}</span></label>`;
    }
    grid.innerHTML = html;
  } else {
    let html = '';
    let currentCountry = '';
    for (const d of filtered) {
      const label = cityName(d.code, d.city || d.code);
      if (d.country !== currentCountry) {
        currentCountry = d.country;
        html += `<div class="dest-group">${escHtml(currentCountry || '')}</div>`;
      }
      html += `<label class="dest-item"><input type="checkbox" value="${escHtml(d.code)}" ${selectedDestinations.has(d.code) ? 'checked' : ''} onchange="toggleDest('${escHtml(d.code)}',this.checked)"><span class="dest-code">${escHtml(d.code)}</span><span class="dest-name">${escHtml(label)}</span></label>`;
    }
    grid.innerHTML = html;
  }
}

function toggleDest(code, chk) { chk ? selectedDestinations.add(code) : selectedDestinations.delete(code); updateDestCount(); }
function selectSingleDest(code) { selectedDestinations.clear(); selectedDestinations.add(code); updateDestCount(); }
function selectAllDestinations(sel) {
  const allDests = document.getElementById('multiDestMode').checked
    ? catalogOrigins()
    : destsForOrigin(currentOrigin);
  if (sel) allDests.forEach(d => selectedDestinations.add(d.code));
  else selectedDestinations.clear();
  loadDestinations();
  updateDestCount();
}
function onMultiDestToggle() {
  const isMc = document.getElementById('multiDestMode').checked;
  if (isMc) {
    if (selectedDestinations.size > 1) {
      const first = [...selectedDestinations][0];
      selectedDestinations.clear();
      selectedDestinations.add(first);
    }
  } else {
    const directCodes = new Set(destsForOrigin(currentOrigin).map(d => d.code));
    const valid = [...selectedDestinations].filter(c => directCodes.has(c));
    selectedDestinations.clear();
    for (const c of valid) selectedDestinations.add(c);
  }
  loadDestinations();
  updateDestCount();
}
function updateDestCount() {
  const hudOrigin = document.getElementById('hudOrigin');
  if (hudOrigin) hudOrigin.textContent = currentOrigin || '---';
  const hudSelected = document.getElementById('hudSelected');
  if (hudSelected) hudSelected.textContent = String(selectedDestinations.size).padStart(2, '0');
  if (!data) return;
  const isMc = document.getElementById('multiDestMode').checked;
  const countEl = document.getElementById('destCount');
  const actionsEl = document.getElementById('destActions');
  if (isMc) {
    const sel = [...selectedDestinations][0];
    countEl.textContent = selectedDestinations.size > 0
      ? t('selectedOne', { code: `${sel} (${cityName(sel)})` })
      : t('pickOne');
    if (actionsEl) actionsEl.classList.add('is-hidden');
  } else {
    const allDestsCount = destsForOrigin(currentOrigin).length;
    countEl.textContent = t('selectedCount', { n: selectedDestinations.size, m: allDestsCount });
    if (actionsEl) actionsEl.classList.remove('is-hidden');
  }
}

function clearAllFilters() {
    document.getElementById('dateFrom').value = '';
    document.getElementById('dateTo').value = '';
document.getElementById('minNights').value = '';
  document.getElementById('maxNights').value = '';
    document.getElementById('weekendOnly').checked = false;
    const destSearch = document.getElementById('destSearch');
    if (destSearch) destSearch.value = '';
    selectedDestinations.clear();
    enforceDateOrder();
    clampNightsInputs();
    loadDestinations();
    updateDestCount();
}

/* --- Dates & nights ---
   TO must always be strictly after FROM, and the nights range follows the
   chosen window. Without this the inputs stay at their 2-5 defaults, so a
   20-day window silently only ever returns 2-5 night trips. */
function formatDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
function daysBetween(a, b) { return Math.round((b - a) / 86400000); }
function addDays(d, n) { const r = new Date(d); r.setDate(r.getDate() + n); return r; }

function getDateRangeNights() {
  const df = document.getElementById('dateFrom')?.value;
  const dt = document.getElementById('dateTo')?.value;
  if (!df || !dt) return null;
  const dFrom = new Date(df + 'T00:00:00');
  const dTo = new Date(dt + 'T00:00:00');
  if (isNaN(dFrom) || isNaN(dTo)) return null;
  const diff = daysBetween(dFrom, dTo);
  return diff < 1 ? null : diff;
}

/* Nights are chosen from dropdowns rather than typed, which is what mobile
   needs. The options are rebuilt whenever the allowed range changes, so a
   45-day date window offers 45 nights without the markup hard-coding them. */
const DEFAULT_MIN_NIGHTS = 2;
const DEFAULT_MAX_NIGHTS = 5;
const MAX_NIGHTS_OPTIONS = 365;

function buildNightOptions(el, cap, value) {
  if (!el) return;
  const limit = Math.max(1, Math.min(MAX_NIGHTS_OPTIONS, cap));
  let html = '';
  for (let n = 1; n <= limit; n++) html += `<option value="${n}">${n}</option>`;
  el.innerHTML = html;
  el.value = String(Math.max(1, Math.min(limit, value)));
}

function clampNightsInputs() {
  const diff = getDateRangeNights();
  const cap = diff === null ? 30 : diff;
  const minEl = document.getElementById('minNights');
  const maxEl = document.getElementById('maxNights');
  if (!minEl || !maxEl) return;
  let minN = parseInt(minEl.value, 10);
  let maxN = parseInt(maxEl.value, 10);
  if (isNaN(minN)) minN = DEFAULT_MIN_NIGHTS;
  if (isNaN(maxN)) maxN = DEFAULT_MAX_NIGHTS;
  minN = Math.max(1, Math.min(cap, minN));
  maxN = Math.max(minN, Math.min(cap, maxN));
  buildNightOptions(minEl, cap, minN);
  buildNightOptions(maxEl, cap, maxN);
}

function readNightsRange() {
  const diff = getDateRangeNights();
  const cap = diff === null ? 30 : diff;
  let minN = parseInt(document.getElementById('minNights')?.value, 10);
  let maxN = parseInt(document.getElementById('maxNights')?.value, 10);
  if (isNaN(minN)) minN = DEFAULT_MIN_NIGHTS;
  if (isNaN(maxN)) maxN = DEFAULT_MAX_NIGHTS;
  minN = Math.max(1, Math.min(cap, minN));
  maxN = Math.max(minN, Math.min(cap, maxN));
  return { minN, maxN };
}

function enforceDateOrder(changed) {
  const df = document.getElementById('dateFrom');
  const dt = document.getElementById('dateTo');
  if (!df || !dt) return;
  if (df.value) {
    const dFrom = new Date(df.value + 'T00:00:00');
    if (!isNaN(dFrom)) dt.min = formatDate(addDays(dFrom, 1));
  } else {
    dt.removeAttribute('min');
  }
  if (dt.value) {
    const dTo = new Date(dt.value + 'T00:00:00');
    if (!isNaN(dTo)) df.max = formatDate(addDays(dTo, -1));
  } else {
    df.max = '';
    df.removeAttribute('max');
  }
  if (!df.value || !dt.value) return;
  const dFrom = new Date(df.value + 'T00:00:00');
  const dTo = new Date(dt.value + 'T00:00:00');
  if (isNaN(dFrom) || isNaN(dTo)) return;
  if (dTo <= dFrom) {
    if (changed === 'to') {
      df.value = formatDate(addDays(dTo, -1));
      const nf = new Date(df.value + 'T00:00:00');
      if (!isNaN(nf)) dt.min = formatDate(addDays(nf, 1));
    } else {
      dt.value = formatDate(addDays(dFrom, 1));
      const nt = new Date(dt.value + 'T00:00:00');
      if (!isNaN(nt)) df.max = formatDate(addDays(nt, -1));
    }
  }
}

function onDateChange(changed) {
  enforceDateOrder(changed);
  /* Rebuild both dropdowns for the new window, keeping the current choice
     (defaults 2 and 5) and clamping it down when the window is shorter. */
  clampNightsInputs();
}

/* --- Search Execution (Worker) --- */
async function search() {
  if (isSearching) return;
  const dateFrom = document.getElementById('dateFrom').value;
  const dateTo = document.getElementById('dateTo').value;
  if (!dateFrom || !dateTo) return alert(t('pickDates'));
  
  const dFrom = new Date(dateFrom + 'T00:00:00');
  const dTo = new Date(dateTo + 'T00:00:00');
  if (dFrom >= dTo) return alert(t('dateOrder'));

  const { minN, maxN } = readNightsRange();
  const wk = document.getElementById('weekendOnly').checked;
  const isOneWay = document.querySelector('input[name="tripType"]:checked')?.value === 'oneway';
  const isMc = document.getElementById('multiDestMode').checked;
  if (selectedDestinations.size === 0) {
    return alert(t('pickDestPlural'));
  }

  isSearching = true;
  pendingSearch = { origin: currentOrigin, isMc, isOneWay };
  setFormBusy(true);
  setSearchingHud(true);
  const btn = document.getElementById('searchBtn');
  btn.disabled = true;
  btn.textContent = t('searching');

  setCacheDot('loading', t('fetching'));
  const content = document.getElementById('resultsContent');
  content.innerHTML = `<div class="loading"><div class="plane-loader" aria-hidden="true"><span class="plane-ping"></span><span class="plane-ping plane-ping-late"></span><svg class="plane-icon" viewBox="0 0 24 24"><path fill="url(#planeGrad)" d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/></svg></div><div class="progress-text" id="progText" role="status" aria-live="polite">${t('fetchingReal')}</div><div class="progress-bar"><div class="progress-bar-fill" id="progBar" style="width:0%"></div></div><div class="cancel-row"><button class="btn btn-secondary btn-mini" id="cancelBtn" onclick="cancelSearch()">${t('cancel')}</button></div></div>`;

  if (!searchWorker) {
    try {
      searchWorker = new Worker(`worker.js?v=${APP_VERSION}`);
    } catch (err) {
      handleSearchError(t('error'));
      return;
    }
    /* A worker that fails to load or throws outside its own handler would
       otherwise leave the form disabled forever. */
    searchWorker.onerror = function () {
      if (searchWorker) {
        searchWorker.terminate();
        searchWorker = null;
      }
      handleSearchError(t('error'));
    };
    searchWorker.onmessageerror = function () {
      if (searchWorker) {
        searchWorker.terminate();
        searchWorker = null;
      }
      handleSearchError(t('error'));
    };
  }
  
  searchWorker.onmessage = function(e) {
    const { type, payload } = e.data;
    if (type === 'PROGRESS') {
      const pt = document.getElementById('progText');
      const pb = document.getElementById('progBar');
      const text = payload && payload.key ? t(payload.key, payload.vars) : (payload && payload.msg);
      if (pt) pt.textContent = text || `${t('fetching')} ${Math.round((payload && payload.pct) || 0)}%`;
      if (pb) pb.style.width = Math.min(100, (payload && payload.pct) || 0) + '%';
    } else if (type === 'RESULTS') {
      handleSearchSuccess(payload, e.data.faresData || {});
    } else if (type === 'ERROR') {
      handleSearchError(payload);
    }
  };

  const masterAirports = catalogOrigins();

  searchWorker.postMessage({
    type: 'SEARCH',
    payload: {
      origin: currentOrigin,
      destList: isMc ? [...selectedDestinations] : destsForOrigin(currentOrigin).filter(d => selectedDestinations.has(d.code)),
      dateFrom, dateTo, minN, maxN, wk, isOneWay, isMc,
      routeMap: buildRouteMap(),
      masterAirports,
      proxyBase: PROXY_BASE
    }
  });
}

/* Direct-route knowledge from the merged catalog, used by the worker to skip
   airport pairs that cannot have any flight. Array destination lists turn into
   code arrays; '*' or a flat catalog means "unknown" (null). */
function buildRouteMap() {
  const rm = {};
  if (!data || data.flat || !data.destinations) return rm;
  for (const [code, entry] of Object.entries(data.destinations)) {
    rm[code] = Array.isArray(entry) ? entry.map(d => d.code) : null;
  }
  return rm;
}

function setFormBusy(busy) {
  const sec = document.getElementById('filtersSection');
  if (!sec) return;
  sec.toggleAttribute('inert', busy);
  if (busy) sec.setAttribute('aria-busy', 'true');
  else sec.removeAttribute('aria-busy');
}

function setSearchingHud(active) {
  if (document.body && document.body.classList) {
    document.body.classList.toggle('is-searching', active);
  }
}

function handleSearchSuccess(results, faresData) {
  isSearching = false;
  setFormBusy(false);
  setSearchingHud(false);
  lastSearchOrigin = pendingSearch ? pendingSearch.origin : currentOrigin;
  pendingSearch = null;
  simpleFilterNights = 'ALL';
  simpleFilterCity = 'ALL';
  simpleFilterAirline = 'ALL';
  simpleFilterWait = 'ALL';
  const btn = document.getElementById('searchBtn');
  btn.disabled = false;
  btn.textContent = t('search');
  const list = Array.isArray(results) ? results : [];
  setCacheDot('fresh', t('completed', { n: list.length }));
  
  lastResults = list;
  lastFaresData = faresData || {};
  renderResults();
}

function handleSearchError(msg) {
  isSearching = false;
  setFormBusy(false);
  setSearchingHud(false);
  pendingSearch = null;
  const btn = document.getElementById('searchBtn');
  btn.disabled = false;
  btn.textContent = t('search');
  const display = msg === 'no_proxy' ? t('noProxyHint') : (msg || t('error'));
  document.getElementById('resultsContent').innerHTML = `<div class="error-msg">${t('error')}: ${escHtml(display)}</div>`;
  setCacheDot('empty', t('error'));
}

function cancelSearch() {
  if (searchWorker) searchWorker.terminate();
  searchWorker = null;
  handleSearchError(t('cancelled'));
}

/* --- Results Rendering --- */

/* Flight times, e.g. 05:40-06:50. Returns '' when the API gave no times. */
function timeSpan(dep, arr) {
  if (!dep && !arr) return '';
  const span = `${escHtml(dep || '—')}${arr ? '-' + escHtml(arr) : ''}`;
  return `<span class="time-span">${span}</span>`;
}

const AIRLINES = {
  ryanair:       { code: 'FR', name: 'Ryanair' },
  wizz:          { code: 'W6', name: 'Wizz Air' },
  easyjet:       { code: 'U2', name: 'easyJet' },
  transavia:     { code: 'HV', name: 'Transavia' },
  travelpayouts: { code: 'TP', name: 'Travelpayouts' }
};

function airlineName(p) {
  return (AIRLINES[p] && AIRLINES[p].name) || p;
}

/* Every airline involved in a row: one per direction, plus the two carriers
   of a connecting leg. */
function rowAirlines(r) {
  const set = new Set();
  for (const route of [r.outRoute, r.retRoute]) {
    if (!route) continue;
    if (route.provider) set.add(route.provider);
    if (route.provider1) set.add(route.provider1);
    if (route.provider2) set.add(route.provider2);
  }
  if (r.outProvider) set.add(r.outProvider);
  if (r.inProvider) set.add(r.inProvider);
  return [...set];
}

/* The fare shown for a day is the cheapest one across every provider, so a
   small badge tells the user which airline that price belongs to. */
function airlineBadge(p) {
  if (!p) return '';
  const a = AIRLINES[p] || { code: String(p).toUpperCase(), name: p };
  return `<span class="airline-badge airline-${escHtml(p)}" title="${escHtml(a.code)}">${escHtml(a.name)}</span>`;
}

/* One leg line inside a detailed multi-destination itinerary. */
function legLine(from, to, date, dep, arr, price, wait, provider) {
  const p = price == null ? '' : `<span class="leg-price">${fmtEuro(price)}</span>`;
  const w = wait == null ? '' : `<span class="leg-wait">${t('waitAt')} ${fmtWait(wait)}</span>`;
  const d = date ? `<span class="leg-date">${fmtDate(date)}</span>` : '';
  return `<div class="leg-line"><span class="leg-route">${placeLabel(from)} <span class="route-arrow">&rarr;</span> ${placeLabel(to)}</span>${airlineBadge(provider)}${d}<span class="leg-time">${timeSpan(dep, arr)}</span>${w}${p}</div>`;
}

/* Detailed itinerary for a multi-destination row: every leg with its date,
   times and price, for the outbound and the return direction. A connection
   can land on the next day, so leg dates come from the route itself rather
   than from the row's single outDate / inDate. */
function resultOrigin() {
  return lastSearchOrigin || currentOrigin;
}

function itineraryHtml(r) {
  const origin = resultOrigin();
  const dir = (route, from, to, leg1Date, leg2Date, wait) => {
    if (!route) return '';
    if (route.intCode) {
      return legLine(from, route.intCode, leg1Date, route.dep1, route.arr1, route.leg1Price, wait, route.provider1)
        + legLine(route.intCode, to, leg2Date, route.dep2, route.arr2, route.leg2Price, null, route.provider2);
    }
    return legLine(from, to, leg1Date, route.dep, route.arr, route.price, null, route.provider);
  };
  const out = dir(r.outRoute, origin, r.destCode, r.outDate, (r.outRoute && r.outRoute.arrDate) || r.outDate, r.outWait);
  const ret = dir(r.retRoute, r.destCode, origin, (r.retRoute && r.retRoute.depDate) || r.inDate, r.inDate, r.retWait);
  if (!out) return '';
  const outTotal = r.outPrice;
  const inTotal = r.inPrice;
  return `<div class="itin">${out}<div class="leg-sum">${t('legTotal')}: <strong>${fmtEuro(outTotal)}</strong></div>`
    + (ret ? `<div class="itin-sep"></div>${ret}<div class="leg-sum">${t('legTotal')}: <strong>${fmtEuro(inTotal)}</strong></div>` : '')
    + `</div>`;
}

/* Round-trip price calendar: one row per destination, one column per
   outbound date. Only the cheapest cell of each destination is green and
   only the most expensive is red; everything in between stays neutral, so
   the two extremes stand out instead of drowning in a gradient. */
function renderPriceCalendar() {
  const rtMap = {};
  const destNames = new Map();
  const destsWithRt = new Set();
  for (const r of lastResults) {
    if (!destNames.has(r.destCode)) destNames.set(r.destCode, r.destName);
    if (!r.inDate) continue;
    if ((r.maxWait == null ? 0 : Number(r.maxWait)) > MAX_WAIT_HOURS) continue;
    if (simpleFilterCity !== 'ALL' && r.destCode !== simpleFilterCity) continue;
    if (simpleFilterAirline !== 'ALL' && !rowAirlines(r).includes(simpleFilterAirline)) continue;
    if (simpleFilterNights !== 'ALL' && String(r.nights) !== simpleFilterNights) continue;
    if (simpleFilterWait !== 'ALL' && !waitInBand(r.maxWait, simpleFilterWait)) continue;
    const key = r.destCode + '|' + r.outDate;
    if (!rtMap[key] || r.total < rtMap[key].total) rtMap[key] = { total: r.total, nights: r.nights };
    destsWithRt.add(r.destCode);
  }

  const destCodes = [];
  const dateSet = new Set();
  for (const [code, fd] of Object.entries(lastFaresData || {})) {
    if (!fd || !destsWithRt.has(code)) continue;
    let hasDate = false;
    for (const d of Object.keys(fd.outbound || {})) { dateSet.add(d); hasDate = true; }
    if (hasDate) destCodes.push(code);
  }
  if (destCodes.length === 0 || dateSet.size === 0) return '';

  const calDates = [...dateSet].sort();
  const dayNames = I18N.dayNames[currentLang];
  let html = `<div class="cal-section"><h3>${t('calTitle')}</h3>`
    + `<div class="cal-legend"><span class="cal-legend-chip cal-legend-cheap"></span>${t('calCheaper')}<span class="cal-legend-chip cal-legend-expensive"></span>${t('calCostlier')}</div>`
    + `<div class="cal-scroll"><table class="cal-table"><thead><tr><th class="cal-dest">${t('cities')}</th>`
    + calDates.map(d => {
        const day = new Date(d + 'T00:00:00').getDay();
        const cls = day === 0 || day === 6 ? ' cal-date-wknd' : '';
        return `<th class="cal-date${cls}"><span class="day-name">${dayNames[day]}</span>${fmtDate(d)}</th>`;
      }).join('')
    + `</tr></thead><tbody>`;

  for (const code of destCodes) {
    const known = destNames.get(code);
    const label = cityName(code, known || code);
    let min = Infinity, max = -Infinity;
    for (const d of calDates) {
      const rt = rtMap[code + '|' + d];
      if (rt) { if (rt.total < min) min = rt.total; if (rt.total > max) max = rt.total; }
    }
    html += `<tr><td class="cal-dest">${escHtml(label)} <span class="code-badge">${escHtml(code)}</span></td>`;
    for (const d of calDates) {
      const rt = rtMap[code + '|' + d];
      if (!rt) { html += `<td class="cal-cell cal-empty">-</td>`; continue; }
      let cls = 'cal-cell';
      if (min < Infinity && rt.total === min) cls += ' cal-min';
      else if (max > -Infinity && min !== max && rt.total === max) cls += ' cal-max';
      html += `<td class="${cls}">${Number(rt.total).toFixed(0).replace('.', ',')}&euro;<span class="cal-nights">${t('nightsShort', { n: rt.nights })}</span></td>`;
    }
    html += `</tr>`;
  }
  return html + `</tbody></table></div></div>`;
}

function renderResults() {
  const sortBy = document.getElementById('sortBy').value;
  const content = document.getElementById('resultsContent');
  const ow = lastResults.length > 0 && lastResults[0].inDate === null;

  applyResultFilters(ow);

  let displayResults = [...lastResults];
  /* A connection beyond MAX_WAIT_HOURS is not an itinerary anybody can use. */
  displayResults = displayResults.filter(r => (r.maxWait == null ? 0 : Number(r.maxWait)) <= MAX_WAIT_HOURS);
  if (simpleFilterNights !== 'ALL' && !ow) displayResults = displayResults.filter(r => String(r.nights) === simpleFilterNights);
  if (simpleFilterCity !== 'ALL') displayResults = displayResults.filter(r => r.destCode === simpleFilterCity);
  if (simpleFilterAirline !== 'ALL') displayResults = displayResults.filter(r => rowAirlines(r).includes(simpleFilterAirline));
  if (simpleFilterWait !== 'ALL') displayResults = displayResults.filter(r => waitInBand(r.maxWait, simpleFilterWait));

  const activeFilters = simpleFilterNights !== 'ALL' || simpleFilterCity !== 'ALL'
    || simpleFilterAirline !== 'ALL' || simpleFilterWait !== 'ALL';
  const clearBtn = document.getElementById('clearResultFiltersBtn');
  if (clearBtn) clearBtn.classList.toggle('is-hidden', !activeFilters || lastResults.length === 0);

  if (sortBy === 'date') {
    displayResults.sort((a, b) => a.outDate.localeCompare(b.outDate) || a.total - b.total);
  } else {
    displayResults.sort((a, b) => a.total - b.total);
  }

  const totalMatches = displayResults.length;
  const renderList = totalMatches > MAX_RENDER_ROWS ? displayResults.slice(0, MAX_RENDER_ROWS) : displayResults;

  const info = document.getElementById('resultsInfo');
  if (info) {
    const filtered = totalMatches !== lastResults.length;
    if (totalMatches > MAX_RENDER_ROWS) {
      info.textContent = t('showing500', { n: totalMatches });
    } else {
      info.textContent = filtered ? `${totalMatches} / ${lastResults.length}` : `${lastResults.length}`;
    }
  }

  if (displayResults.length === 0) {
    if (lastResults.length > 0) {
      content.innerHTML = `<div class="empty-msg"><div class="big-icon">&#128533;</div><p>${t('noResults')}</p><p style="color:var(--text2);font-size:0.9rem;margin-top:8px">${t('noFilterMatches')}</p><button class="btn btn-secondary btn-mini" style="margin-top:12px" onclick="clearResultFilters()">${escHtml(t('clearResultFilters'))}</button></div>`;
    } else {
      const hasAnyFares = Object.values(lastFaresData || {}).some(fd => fd
        && (Object.keys(fd.outbound || {}).length > 0 || Object.keys(fd.inbound || {}).length > 0));
      content.innerHTML = `<div class="empty-msg"><div class="big-icon">&#128533;</div><p>${t('noResults')}</p><p style="color:var(--text2);font-size:0.9rem;margin-top:8px">${hasAnyFares ? t('tryOtherDates') : t('noApiData')}</p></div>`;
    }
    return;
  }

  const origin = resultOrigin();
  const isMulti = renderList.some(r => r.outRoute);

  const colHeaders = ow
    ? `<th>#</th><th>${t('destCol')}</th>${isMulti ? `<th>${t('routeCol')}</th>` : ''}<th>${t('depCol')}</th><th class="num">${t('totalCol')}</th>`
    : `<th>#</th><th>${t('destCol')}</th>${isMulti ? `<th>${t('routeCol')}</th>` : ''}<th>${t('depCol')}</th><th>${t('retCol')}</th><th class="num">${t('nightsCol')}</th><th class="num">${t('outCol')}</th><th class="num">${t('inCol')}</th><th class="num">${t('totalCol')}</th>`;

  const legHtml = (route, from, to, toFallback) => {
    if (!route) return '';
    const toLabel = placeLabel(to, toFallback);
    if (route.intCode) {
      return `${placeLabel(from)} <span class="route-arrow">&rarr;</span> <span class="via-badge">${placeLabel(route.intCode)}</span> <span class="route-arrow">&rarr;</span> ${toLabel}`;
    }
    return `${placeLabel(from)} <span class="route-arrow">&rarr;</span> ${toLabel} <span class="route-dim">(${t('directLabel')})</span>`;
  };

  /* calendar first (round-trip only), then the detailed list */
  let html = ow ? '' : renderPriceCalendar();

  html += `<div class="table-wrap"><table><thead><tr>${colHeaders}</tr></thead><tbody>`;
  renderList.forEach((r, i) => {
    const rc = i < 3 ? `rank-${i+1}` : 'rank-other';
    let cell = `<td><span class="rank-badge ${rc}">${i+1}</span></td>`;
    cell += `<td><div class="dest-cell"><span class="code-badge">${escHtml(r.destCode)}</span><span>${escHtml(cityName(r.destCode, r.destName))}</span></div></td>`;
    if (isMulti) {
      const out = legHtml(r.outRoute, origin, r.destCode, r.destName);
      const ret = r.retRoute ? legHtml(r.retRoute, r.destCode, origin) : '';
      cell += `<td class="route-cell"><span class="route-leg">${out}</span>${ret ? `<span class="route-leg route-leg-ret">${ret}</span>` : ''}${itineraryHtml(r)}</td>`;
    }
    cell += `<td>${fmtDate(r.outDate)}${timeSpan(r.outDep, r.outArr)}${airlineBadge(r.outProvider)}</td>`;
    if (ow) {
      html += `<tr>${cell}<td class="price-total num">${fmtEuro(r.total)}</td></tr>`;
    } else {
      html += `<tr>${cell}<td>${fmtDate(r.inDate)}${timeSpan(r.inDep, r.inArr)}${airlineBadge(r.inProvider)}</td><td class="num"><span class="nights-badge">${r.nights}</span></td><td class="price num">${fmtEuro(r.outPrice)}</td><td class="price num">${fmtEuro(r.inPrice)}</td><td class="price-total num">${fmtEuro(r.total)}</td></tr>`;
    }
  });
  html += `</tbody></table></div>`;
  content.innerHTML = html;
}

function clearResultFilters() {
  simpleFilterNights = 'ALL';
  simpleFilterCity = 'ALL';
  simpleFilterAirline = 'ALL';
  simpleFilterWait = 'ALL';
  renderResults();
}

const _dateFmtCache = {};
const _numFmtCache = {};
function localeTag() { return currentLang === 'en' ? 'en-GB' : 'el-GR'; }

function fmtDate(iso) {
  if (!iso) return '—';
  const m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return String(iso);
  const dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (isNaN(dt)) return String(iso);
  const tag = localeTag();
  if (!(tag in _dateFmtCache)) {
    try { _dateFmtCache[tag] = new Intl.DateTimeFormat(tag, { day: '2-digit', month: '2-digit', year: 'numeric' }); }
    catch { _dateFmtCache[tag] = null; }
  }
  if (_dateFmtCache[tag]) {
    try { return _dateFmtCache[tag].format(dt); } catch {}
  }
  return `${m[3]}/${m[2]}/${m[1]}`;
}

function fmtEuro(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return '—';
  const tag = localeTag();
  if (!(tag in _numFmtCache)) {
    try { _numFmtCache[tag] = new Intl.NumberFormat(tag, { style: 'currency', currency: 'EUR' }); }
    catch { _numFmtCache[tag] = null; }
  }
  if (_numFmtCache[tag]) {
    try { return _numFmtCache[tag].format(v); } catch {}
  }
  return `${v.toFixed(2).replace('.', currentLang === 'el' ? ',' : '.')} €`;
}

function reSortResults() { renderResults(); }

function filterSimpleNights() {
  const sel = document.getElementById('simpleNightsFilter');
  if (sel) simpleFilterNights = sel.value;
  renderResults();
}
function filterSimpleCity() {
  const sel = document.getElementById('simpleCityFilter');
  if (sel) simpleFilterCity = sel.value;
  renderResults();
}
function filterSimpleAirline() {
  const sel = document.getElementById('simpleAirlineFilter');
  if (sel) simpleFilterAirline = sel.value;
  renderResults();
}
function filterSimpleWait() {
  const sel = document.getElementById('simpleWaitFilter');
  if (sel) simpleFilterWait = sel.value;
  renderResults();
}

/* A connection longer than this is not a usable itinerary, so those rows
   are dropped whatever the filter says. */
const MAX_WAIT_HOURS = 48;
const MAX_RENDER_ROWS = 500;

/* Does a layover fall inside the selected 1-3 / 3-6 / 6-9 / 9-24 / 24-48 band? */
function waitInBand(hours, band) {
  if (band === 'ALL') return true;
  if (hours == null) return false;
  const h = Number(hours);
  if (band === '1-3') return h >= 1 && h < 3;
  if (band === '3-6') return h >= 3 && h < 6;
  if (band === '6-9') return h >= 6 && h < 9;
  if (band === '9-24') return h >= 9 && h < 24;
  if (band === '24-48') return h >= 24 && h <= MAX_WAIT_HOURS;
  return true;
}

function fmtWait(h) {
  if (h == null) return '';
  const totalMins = Math.round(Number(h) * 60);
  if (!Number.isFinite(totalMins)) return '';
  const mins = totalMins % 60;
  const hrs = Math.floor(totalMins / 60);
  return hrs > 0 ? `${hrs}h${mins ? ' ' + mins + 'm' : ''}` : `${mins}m`;
}

/* Populate the results dropdowns and apply them. Nights and city apply to
   every search; the layover band only makes sense when the results
   actually contain connections, so it stays hidden otherwise. */
function applyResultFilters(ow) {
  const nightsSel = document.getElementById('simpleNightsFilter');
  const citySel = document.getElementById('simpleCityFilter');
  const airlineSel = document.getElementById('simpleAirlineFilter');
  const waitSel = document.getElementById('simpleWaitFilter');

  /* One pass over the results builds every option list. Building the DOM
     options only when their signature changes keeps focus and scroll
     position intact while filtering. */
  const nightsSet = new Set();
  const cityNames = new Map();
  const providerSet = new Set();
  let hasLayovers = false;
  for (const r of lastResults) {
    if (r.nights > 0) nightsSet.add(Number(r.nights));
    if (!cityNames.has(r.destCode)) cityNames.set(r.destCode, r.destName);
    for (const p of rowAirlines(r)) providerSet.add(p);
    if (r.maxWait != null && r.maxWait > 0) hasLayovers = true;
  }
  const nightsList = [...nightsSet].sort((a, b) => a - b);

  if (nightsSel) {
    if (!ow && nightsList.length > 0) {
      if (simpleFilterNights !== 'ALL' && !nightsList.includes(Number(simpleFilterNights))) simpleFilterNights = 'ALL';
      const sig = `n|${currentLang}|${nightsList.join(',')}`;
      if (nightsSel.dataset.sig !== sig) {
        nightsSel.innerHTML = `<option value="ALL">${escHtml(t('wheelAllNights'))}</option>`
          + nightsList.map(n => `<option value="${n}">${escHtml(t('nightsShort', { n }))}</option>`).join('');
        nightsSel.dataset.sig = sig;
      }
      nightsSel.value = simpleFilterNights;
      nightsSel.classList.remove('is-hidden');
    } else {
      nightsSel.classList.add('is-hidden');
      simpleFilterNights = 'ALL';
    }
  }

  if (citySel) {
    if (cityNames.size > 1) {
      if (simpleFilterCity !== 'ALL' && !cityNames.has(simpleFilterCity)) simpleFilterCity = 'ALL';
      const sorted = [...cityNames.keys()].sort((a, b) => {
        const na = cityName(a, cityNames.get(a) || a).toLowerCase();
        const nb = cityName(b, cityNames.get(b) || b).toLowerCase();
        return na.localeCompare(nb);
      });
      const sig = `c|${currentLang}|${sorted.join(',')}`;
      if (citySel.dataset.sig !== sig) {
        citySel.innerHTML = `<option value="ALL">${escHtml(t('cityAll'))} (${cityNames.size})</option>`
          + sorted.map(c => `<option value="${escHtml(c)}">${escHtml(cityName(c, cityNames.get(c) || c))} (${escHtml(c)})</option>`).join('');
        citySel.dataset.sig = sig;
      }
      citySel.value = simpleFilterCity;
      citySel.classList.remove('is-hidden');
    } else {
      citySel.classList.add('is-hidden');
      simpleFilterCity = 'ALL';
    }
  }

  if (airlineSel) {
    if (providerSet.size > 1) {
      if (simpleFilterAirline !== 'ALL' && !providerSet.has(simpleFilterAirline)) simpleFilterAirline = 'ALL';
      const providers = [...providerSet].sort((a, b) => airlineName(a).localeCompare(airlineName(b)));
      const sig = `a|${currentLang}|${providers.join(',')}`;
      if (airlineSel.dataset.sig !== sig) {
        airlineSel.innerHTML = `<option value="ALL">${escHtml(t('airlineAll'))} (${providers.length})</option>`
          + providers.map(p => `<option value="${escHtml(p)}">${escHtml(airlineName(p))}</option>`).join('');
        airlineSel.dataset.sig = sig;
      }
      airlineSel.value = simpleFilterAirline;
      airlineSel.classList.remove('is-hidden');
    } else {
      airlineSel.classList.add('is-hidden');
      simpleFilterAirline = 'ALL';
    }
  }

  if (waitSel) {
    if (hasLayovers) {
      if (simpleFilterWait !== 'ALL' && !['1-3', '3-6', '6-9', '9-24', '24-48'].includes(simpleFilterWait)) simpleFilterWait = 'ALL';
      const sig = `w|${currentLang}`;
      if (waitSel.dataset.sig !== sig) {
        waitSel.innerHTML = `<option value="ALL">${escHtml(t('waitAll'))}</option>`
          + [['1-3', 'wait1to3'], ['3-6', 'wait3to6'], ['6-9', 'wait6to9'], ['9-24', 'wait9to24'], ['24-48', 'wait24to48']]
            .map(([v, k]) => `<option value="${v}">${escHtml(t(k))}</option>`).join('');
        waitSel.dataset.sig = sig;
      }
      waitSel.value = simpleFilterWait;
      waitSel.classList.remove('is-hidden');
    } else {
      waitSel.classList.add('is-hidden');
      simpleFilterWait = 'ALL';
    }
  }
}

/* --- UI Helpers --- */
function onTripTypeChange() {
  const ow = document.querySelector('input[name="tripType"]:checked')?.value === 'oneway';
  document.getElementById('nightsFilter').classList.toggle('filter-disabled', ow);
  document.getElementById('weekendFilter').classList.toggle('filter-disabled', ow);
}

function setCacheDot(cls, text) {
  const dot = document.getElementById('statusDot');
  const tx = document.getElementById('statusText');
  if (dot) dot.className = `dot is-${cls}`;
  if (tx) tx.textContent = text;
}

function toggleFilters() {
  const sec = document.getElementById('filtersSection');
  if (!sec) return;
  const collapsed = !sec.classList.contains('collapsed');
  sec.classList.toggle('collapsed', collapsed);
  const btn = document.getElementById('filterToggleBtn');
  if (btn) {
    btn.textContent = collapsed ? t('showFilters') : t('hideFilters');
    btn.setAttribute('aria-expanded', String(!collapsed));
  }
}

function openHelpModal() {
  const modal = document.getElementById('helpModal');
  if (!modal) return;
  helpLastFocus = document.activeElement;
  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
  const focusables = modal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
  const first = focusables[0] || modal.querySelector('.help-modal-box');
  if (first && typeof first.focus === 'function') first.focus();
}
function closeHelpModal() {
  const modal = document.getElementById('helpModal');
  if (!modal) return;
  modal.classList.remove('open');
  document.body.style.overflow = '';
  if (helpLastFocus && typeof helpLastFocus.focus === 'function') {
    try { helpLastFocus.focus(); } catch {}
  }
  helpLastFocus = null;
}

function onGlobalKeydown(e) {
  const modal = document.getElementById('helpModal');
  if (!modal || !modal.classList.contains('open')) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    closeHelpModal();
    return;
  }
  if (e.key !== 'Tab') return;
  const focusables = [...modal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')]
    .filter(el => !el.disabled && el.getClientRects().length > 0);
  if (focusables.length === 0) {
    e.preventDefault();
    modal.querySelector('.help-modal-box')?.focus();
    return;
  }
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (e.shiftKey && (document.activeElement === first || !modal.contains(document.activeElement))) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && (document.activeElement === last || !modal.contains(document.activeElement))) {
    e.preventDefault();
    first.focus();
  }
}

function startHudClock() {
  const el = document.getElementById('hudUtc');
  if (!el) return;
  const pad = n => String(n).padStart(2, '0');
  const tick = () => {
    const d = new Date();
    el.textContent = `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}Z`;
  };
  tick();
  setInterval(tick, 1000);
}

function initApp() {
  startHudClock();
  document.documentElement.lang = currentLang;
  updateAppVersion();
  applyTheme(currentTheme);
  updateFlagStates();
  applyI18n();
  const df = document.getElementById('dateFrom');
  const dt = document.getElementById('dateTo');
  const minEl = document.getElementById('minNights');
  const maxEl = document.getElementById('maxNights');
  if (df) df.addEventListener('change', () => onDateChange('from'));
  if (dt) dt.addEventListener('change', () => onDateChange('to'));
  if (minEl) minEl.addEventListener('change', clampNightsInputs);
  if (maxEl) maxEl.addEventListener('change', clampNightsInputs);
  document.addEventListener('keydown', onGlobalKeydown);
  enforceDateOrder();
  clampNightsInputs();
  setCacheDot('loading', t('init'));
  loadAppData();
  onTripTypeChange();
}

window.onload = initApp;
