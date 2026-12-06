# Changelog

## v0.5.0 — Launch Kit (`feat/launch-ready`)
- Frozen, revocable, optionally expiring public share snapshots (`/s/:token` with `noindex` and view-count tracking).
- Full data exports (JSON + per-entity CSV + print/Save-as-PDF CSS).
- Weekly visibility digest engine (`jinja2` plain-text + accessible pixel-free HTML, `itsdangerous` signed unsubscribe, idempotent weekly gating behind `EMAIL_ENABLED=false`).
- Complete account & data deletion (`DELETE /api/account`) in Settings Danger Zone.
- Read-only Demo Workspace (`/demo` — `Northwind Notes (Sample Data)`), public pages (`/about`, `/limits`, `/privacy`, `/terms`, `/data-inventory`, `/accessibility`, `/status`, `/changelog`, `/feedback`), `/admin` watchdog, and ErrorBoundary/404.
- Security hardening: JWT algorithm allowlist & `aud`/`iss` checks, strict CORS allowlist, security headers middleware & Vercel CSP, audit/LLM kill switches, and `BLOCKLIST_DOMAINS`.
- Code-split Vite routes (`React.lazy`), SEO & dogfood assets (`robots.txt`, `llms.txt`, `sitemap.xml`, `Organization`/`SoftwareApplication`/`FAQPage` JSON-LD), and GitHub Actions CI + daily encrypted backup workflow.

## v0.4.0 — Insight & Action (`feat/insight-action`)
- Source Stack taxonomy, earnable/non-earnable split, user overrides, and genuine-participation briefs.
- Prioritized Fix Queue (`severity x breadth / effort`), Fix Event markers, before/after Wilson experiment evaluator, wrong-facts detector, prompt drift tester, and cookieless AI referral beacon snippet.

## v0.3.0 — Measurement Engine (`feat/measurement-engine`)
- Multi-run prompt measurement separating Mentioned, Recommended, and Cited with 95% Wilson intervals, weekly caching, AES-256-GCM BYOK encryption, Pacific midnight quota reset, and Supabase Postgres persistence (`0001`–`0003`).

## v0.2.0 — Free AI Readiness Audit (`feat/audit-engine`)
- Zero-LLM static 8-check rubric with SSRF protection, Protego `robots.txt` analysis, paste-HTML fallback, and snippet/diff fix generator.
