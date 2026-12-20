# Project conventions

- Display the app version next to the header title as `v.X.Y` (currently `v.1.13`), matching `APP_VERSION` in `app.js` and the fallback in `index.html`.
- Every change must bump the app version number (increment the last segment, e.g. `v.1.3` -> `v.1.4`) and update the `?v=` cache-busting query strings in `index.html`.
