# LowCostFlightPlanner

Web εφαρμογή για εύρεση φθηνών πτήσεων με επιστροφή ή με ανταπόκριση από ελληνικούς προορισμούς, συνδυάζοντας Ryanair, Wizz Air, easyJet, Transavia και Travelpayouts. Τρέχει εξ ολοκλήρου στον browser (HTML/CSS/JS χωρίς build step) και χρησιμοποιεί έναν μικρό allow-listed proxy για τα API που χρειάζονται CORS, POST ή κλειδιά.

Τρέχουσα έκδοση: `v.1.12`

## Γρήγορη εκκίνηση

Απαιτείται Node.js 20+.

```powershell
node proxy/dev-server.mjs
# ή
npm run dev
```

Ανοίξτε `http://localhost:8787/`. Ο dev server σερβίρει τα στατικά αρχεία και το `/proxy` endpoint, και εισάγει αυτόματα το `window.RFP_PROXY_BASE` στη σελίδα. Μην ανοίγετε το `index.html` με διπλό κλικ: το `fetch` των καταλόγων αποτυγχάνει από `file://`.

### Προαιρετικά κλειδιά και ρυθμίσεις

| Μεταβλητή | Περιγραφή |
| --- | --- |
| `TRANSAVIA_KEY` | API key για Transavia |
| `TRAVELPAYOUTS_TOKEN` | Token για Travelpayouts |
| `EASYJET_COOKIES` ή `EASYJET_COOKIES_FILE` | Cookie header από browser συνεδρία που πέρασε το Akamai challenge της easyJet |
| `PORT` | Θύρα dev server (default `8787`) |
| `HOST` | Interface bind (default `127.0.0.1` — χρησιμοποιήστε `0.0.0.0` μόνο αν θέλετε πρόσβαση από το LAN) |
| `PROXY_TOKEN` | Ζητά `X-RFP-Token` (ή `?token=`) σε `/proxy` και `/health`. Ο dev server το εισάγει στη σελίδα για τοπική ανάπτυξη |
| `ALLOWED_ORIGINS` | Λίστα origins χωρισμένων με κόμμα (π.χ. `https://app.example.com`). Αν δεν οριστεί, επιτρέπονται όλα (`*`) |

Παράδειγμα σε PowerShell:

```powershell
$env:TRANSAVIA_KEY="..."; $env:TRAVELPAYOUTS_TOKEN="..."; node proxy/dev-server.mjs
```

> Το `PROXY_TOKEN` είναι ένα επιπλέον εμπόδιο κατά της κατάχρησης, όχι πλήρης αυθεντικοποίηση: ό,τι φτάνει στον browser μπορεί να διαβαστεί. Για δημόσιο deployment χρησιμοποιήστε επιπλέον `ALLOWED_ORIGINS` και περιορισμό πρόσβασης στο Cloudflare.

## Cloudflare Worker proxy

Ο φάκελος `proxy/` περιέχει και Worker έκδοση του ίδιου proxy (`proxy/worker.js`, `proxy/wrangler.toml`):

```powershell
cd proxy
wrangler secret put TRANSAVIA_KEY
wrangler secret put TRAVELPAYOUTS_TOKEN
wrangler secret put EASYJET_COOKIES
wrangler deploy
```

Προαιρετικά vars στο `wrangler.toml` ή μέσω dashboard: `PROXY_TOKEN`, `ALLOWED_ORIGINS`.

Και στις δύο υλοποιήσεις:

- Επιτρέπονται μόνο hosts στη λίστα `ALLOWED_HOSTS` και μόνο `https`.
- Τα redirects ακολουθούνται χειροκίνητα (έως 3 hops) και κάθε hop ελέγχεται ξανά ως προς `ALLOWED_HOSTS`. Τα ευαίσθητα headers αφαιρούνται όταν αλλάζει host.
- Τα κλειδιά Transavia/Travelpayouts και τα cookies easyJet μένουν στον proxy και δεν φτάνουν ποτέ στον browser.

## Δοκιμές

```powershell
npm test
# ή
node --test
```

Οι δοκιμές τρέχουν με το ενσωματωμένο test runner του Node (χωρίς εξωτερικές εξαρτήσεις).

## Δομή

| Αρχείο | Ρόλος |
| --- | --- |
| `index.html` | Markup, φίλτρα, modal βοήθειας, cache-busting `?v=` |
| `app.js` | UI, i18n (EL/EN), φόρτωση καταλόγου, αποθήκευση αναζήτησης, κλήση worker, αποτελέσματα/ημερολόγιο |
| `worker.js` | Αναζήτηση πτήσεων σε Web Worker: providers, συνδυασμοί ημερομηνιών, ανταποκρίσεις, cache |
| `style.css` | Στυλ, θέματα (dark/light), responsive, HUD |
| `proxy/worker.js` | Cloudflare Worker proxy |
| `proxy/dev-server.mjs` | Τοπικός server (στατικά + proxy) |
| `destinations-*.json` | Κατάλογοι αεροδρομίων/διαδρομών ανά provider |
| `tools/build-catalogs.mjs` | Δημιουργία/ενημέρωση καταλόγων |
| `tests/` | Unit tests βοηθητικών συναρτήσεων app/worker |

## Σύμβαση έκδοσης

Κάθε αλλαγή ανεβάζει το τελευταίο τμήμα της έκδοσης (`v.1.12` → `v.1.13`) σε `APP_VERSION` (`app.js`) και στο fallback του `index.html`, και ενημερώνει τα `?v=` query strings στο `index.html`.
