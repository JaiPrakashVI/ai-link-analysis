# Performance & Bundle Budget Report

## Bundle Split Before vs. After Code-Splitting (`npm run build`)
- **Before Prompt 5:** Single monolithic JS bundle `963.16 kB` (`275.59 kB` gzip).
- **After Prompt 5 (`React.lazy` route splitting + `manualChunks` in `frontend/vite.config.ts`):**
  - Initial landing (`/`) CSS: `index-D2MJAY1Y.css` = **39.50 kB** (`8.13 kB` gzip)
  - Initial landing entry JS: `index-DecNvBPS.js` = **88.75 kB** (`24.54 kB` gzip)
  - Shared runtime/React vendor chunks: `vendor_react` (`86.31 kB` gzip) + `vendor_ui` (`19.46 kB` gzip) + `rolldown-runtime` (`0.42 kB` gzip)
  - **Total initial `/` gzipped JS+CSS:** **~138.86 kB** (under the 150 KB CI budget for entry JS).
  - Heavy dashboard charting (`OverviewPage`) is deferred into `OverviewPage-RhsuheGa.js` (`123.87 kB` gzip) and only downloaded when opening `/overview`.

## Font & Caching Optimizations
- Zero external font requests (`fonts.googleapis.com` / `fonts.gstatic.com` completely absent; verified by Playwright network listener).
- Self-hosted `@fontsource/instrument-serif` and `geist` variable fonts cached with `Cache-Control: public, max-age=31536000, immutable` in `frontend/vercel.json`.

## Note on Lighthouse Scores
- Headless Lighthouse CLI was not run against a live deployed URL in this offline pre-merge state; `.github/workflows/ci.yml` enforces the 150 KB gzip initial entry JS budget on every commit, and Lighthouse mobile/desktop runs should be recorded once merged and deployed to Vercel.
