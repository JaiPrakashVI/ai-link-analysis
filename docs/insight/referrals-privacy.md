# Privacy-First AI Referral Attribution (`docs/insight/referrals-privacy.md`)

## Client Snippet (`snippet/citeline-referrals.js` -> `snippet/dist/citeline-referrals.min.js`)
- **Size:** `654` raw bytes / **`421` bytes gzipped** (strictly under the `2048`-byte budget).
- **Zero Tracking Artifacts:** Zero cookies, zero `localStorage`, zero fingerprinting, zero IP storage, zero third-party SDKs.
- **Privacy Compliance:** Exits immediately when `navigator.globalPrivacyControl`, `navigator.doNotTrack === "1"`, or obvious crawler User-Agents are detected.
- **Zero-Preflight Beacon:** Sends a single `navigator.sendBeacon` payload using `Blob(..., { type: "text/plain" })` (CORS simple request, skipping `OPTIONS` preflight).

## Backend Hosting Tradeoff (Render vs Vercel)
- Hosted on **FastAPI / Render** (`POST /collect`) to stay within our zero-paid-service Render+Vercel+Supabase stack.
- **Honest Caveat:** Render free web services spin down after 15 minutes of inactivity; an isolated first beacon arriving during a 30–60s cold start can fail or time out silently (`sendBeacon` is fire-and-forget). UI labels all counts: *"At least this many visits: ad-blockers, GPC/DNT, and Render cold starts can hide or drop some visits."*

## Dogfooding on Our Own Landing Page
Add one `<script>` tag inside `frontend/index.html` after creating a site key in `/settings`:
```html
<script defer src="/snippet/citeline-referrals.min.js" data-site-key="cit_YOUR_KEY" data-endpoint="/collect"></script>
```
