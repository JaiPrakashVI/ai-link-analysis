# Changelog

## [0.5.0] - 2026-12-06 — Insight & Action (`feat/insight-action`)
### Added
- **Ethics Rule & Skills:** Added `.agents/rules/ethics-no-astroturf.md` (`always_on`) and `source-classification`, `privacy-first-analytics`, and `experiment-honesty` skills.
- **Paste a Real Answer & Source Stack (`app/sources/`, `SourcesPage.tsx`):** Added `user-pasted` provenance analysis (0 quota), `app/sources/domains.json` taxonomy, user overrides, explicit earnable/non-spam rules, and domain drilldown drawer.
- **Structural Comparison & Wrong-Facts (`app/compare/`, `app/facts/`):** Added deterministic SSRF-safe page structural diffing (`What they have that you don't`, hypothesis-labeled) and `rapidfuzz` Fact Sheet contradiction detector with confirm/dismiss and official-site correction guidance.
- **Fix Queue, Markers & Honest Experiments (`app/insight/`, `FixPage.tsx`, `OverviewPage.tsx`):** Added transparent priority formula (`(severity_weight * breadth) / effort_divisor`), shipped chart markers (`<ReferenceLine>` + text alternative), and Wilson non-overlap Experiment evaluation.
- **Privacy-First AI Referrals (`snippet/`, `app/collect/`):** Built cookieless `< 2 KB gzipped` snippet (`654` raw / `421` bytes gzipped), honoring GPC/DNT, sending `text/plain` `sendBeacon` to daily-aggregate-only `/collect`, with platform install instructions and verify/delete controls.
- **Gated Prompt Drift Test (`app/insight/drift.py`):** L1–L5 graded paraphrases with cost preview, explicit confirmation, and small-`n` warnings.
- **Migration & QA:** Added `supabase/migrations/0005_insight_and_action.sql` (12 tables with RLS & zero `anon` access; unapplied), `tests/test_insight_action.py`, updated Playwright + axe suite, 5-pair comparison benchmark (`docs/insight/benchmark.md`), and `docs/insight/*`.

## [0.4.1] - 2026-12-06 — Persistence Layer & Prompt 3B Gap Closure (`feat/measurement-engine`)
### Added
- **Repository Persistence Layer (`app/measure/repository.py`):** Added `MeasurementRepository` interface with `PostgresMeasurementRepository` (`psycopg` v3 `AsyncConnectionPool` with `prepare_threshold=None` for Supabase Supavisor Transaction Mode `:6543`) and `InMemoryMeasurementRepository` (unit tests only).
- **Database Migration (`0004_measurement_jobs_and_cache.sql`):** Added `measurement_jobs`, `prompt_cache`, and `user_quota_usage` tables with RLS enabled and zero `anon` privileges (`docs/measurement/persistence.md`).
- **Contract, RLS & Security Tests:** Added `tests/test_persistence_contract.py` (contract suite across `InMemory` and optional `DATABASE_URL_TEST` Postgres, plus BYOK `caplog` check on Postgres path) and `tests/sql/rls_isolation_test.sql`.
- **Honest "Not Measured" & UI Gap Closure:** `Cited` returns `"Not measured on hosted free runs"` instead of `0%` on ungrounded runs; `OverviewPage` adds Top 3 Actions Card + trend noise indicator; `PromptsPage` shows `"Reused from a recent run"` + quota-exhausted/deferred/model-unavailable states; `OnboardingPage` wires `/api/measure/onboarding/suggest` and saves selected prompts before routing to `/overview`; added dedicated `/settings` (`SettingsPage.tsx`) for BYOK & quota management.
- **Opt-In Reality Check:** Added `scripts/e2e_reality_check.py` (unexecuted until owner confirmation).

## [0.4.0] - 2026-12-06 — Measurement Engine, Quota Scheduler, Confidence Bands & BYOK (`feat/measurement-engine`)
### Added
- **Provider Adapters (`app/providers/`):** `GeminiAdapter` (`httpx`, `x-goog-api-key` header, dynamic `v1beta/models` discovery, `tenacity` RPM/transient retries, `MODEL_NOT_FOUND` fallback) and `OpenAICompatibleAdapter` (BYOK).
- **Quota & Idempotent Tick (`app/quota/`, `app/jobs/`):** Per-`(provider, model_id)` RPM token buckets, daily RPD counters resetting at `00:00 America/Los_Angeles` (DST-safe), per-user daily/weekly allowances, `sha256` ISO-week cache with private prompt isolation, `GET /quota`, and `POST /internal/tick`.
- **Extraction, Stats & BYOK (`app/measure/`):** Deterministic Mentioned/Recommended(heuristic)/Cited(grounded-only)/Sentiment-quote extraction, stdlib Wilson 95% intervals + minimum-$n$ & noise-gating, and AES-256-GCM BYOK encryption (`/api/byok`).
- **Frontend Measurement UI:** Upgraded `OverviewPage.tsx` (Recharts 95% Wilson confidence band + competitor panel), `PromptsPage.tsx` (CRUD, Run now, deferred states), `AnswerDrawer.tsx` (verbatim highlights + ChatGPT/Perplexity/Gemini link-outs), and live `/quota` + BYOK modal in `App.tsx`.
- **Migration, Probe & Docs:** Added `supabase/migrations/0003_measurement.sql`, `scripts/probe_measurement_key.py` (unexecuted until owner confirms), 3 new skills, and `docs/measurement/`.

## [0.3.0] - 2026-12-06 — Free Static Audit Engine, Landing Scan & Deterministic Fixes (`feat/audit-engine`)
### Added
- **Zero-LLM Static Audit Engine (`app/audit/`):** SSRF-safe fetcher (`fetcher.py` with DNS/IP validation, 5-redirect hop re-validation, 2 MB cap, 10s timeout, `Protego` `robots.txt` check, and paste-HTML fallback), 8 deterministic checks (`checks.py` + `crawlers.json`), 24h URL cache, `slowapi` rate limiting, honeypot trap, SSE progress stream, and `1200x630` Pillow PNG share card (`card.py`).
- **Deterministic Fix Generator (`app/fixes/generator.py`):** Generates copy-ready `robots.txt`, `llms.txt`, `Organization`/`WebSite`/`FAQPage` JSON-LD, meta/canonical tags, and SSR scaffolds with unified diffs, effort tags (`S/M/L`), `"Your facts"` substitution, and `TODO:` placeholders.
- **Public Landing Scan (`/`) & Result Page (`/r/:id`):** Added `LandingPage.tsx`, `ResultPage.tsx` (`noindex`), `FixCard.tsx` (with `diff` unified diff viewer), and upgraded `AuditPage.tsx` (`/audit`) with history, re-run, score delta comparison, and mark-shipped tracking.
- **Database Migration:** Added `supabase/migrations/0002_audit_engine.sql` (`public_audits` with RLS and zero `anon` access).
- **Skills, Tests & Docs:** Added `safe-url-fetching` and `audit-rubric-writing` skills, `tests/test_audit_engine.py`, `tests/test_fixes.py`, updated Playwright e2e + axe suite, and `docs/audit/` (`rubric.md`, `checks.md`, `fixes.md`, `benchmark.md`, `security-threat-model.md`, `sources.md`, `references-p2.md`).

## [0.2.0] - 2026-12-06 — Citeline Foundation Reboot (`feat/citeline-ui-scaffold`)
### Added
- **Self-hosted Typography:** Bundled `@fontsource/instrument-serif` and `geist` (`Geist-Variable.woff2`, `GeistMono-Variable.woff2`) locally; removed all Google Fonts third-party requests.
- **5-Item Navigation:** Renamed `Reports` to `Audit` (`/audit`); moved Share/Export to a header/page action button.
- **Supabase Auth & FastAPI `/me`:** Added Supabase Auth (`LoginPage`, `AuthContext`, `ProtectedRoute`, sign-out) plus backend `app/auth.py` JWT verification (`get_current_user`) and `GET /me` endpoint.
- **3-Step Onboarding (`/onboarding`):** Plain-language wizard for brand/competitors, ~10 suggested prompts, and region/engines with `localStorage` persistence.
- **Support Card:** Added `SupportCard` linking to `https://buymeatea.in/jaiprakash` with daily quota transparency; removed all Buy Me a Coffee links.
- **Styleguide & WCAG Contrast Audit:** Added `/styleguide` showcasing all primitives and states; computed WCAG 2.1 contrast ratios in `docs/design/01-tokens.md` and added AA-compliant small-text tokens (`#B3310E`, `#7D510D`, `#CF3C14`).
- **Brand Assets:** Added `BRAND` config constant, 16px-legible `[1]` `LogoMark`, `favicon.svg`, `og-template.svg`, and `docs/design/04-brand.md`.
- **Database RLS:** Enabled Row Level Security and owner-only policies across all 8 Supabase Postgres tables in `supabase/migrations/0001_initial_schema.sql` with `anon` access revoked.
- **QA & Docs:** Added `docs/design/02-screens-p1.md`, `docs/design/03-components.md`, Playwright e2e + axe accessibility suite, Lighthouse audit, and light/dark/desktop/mobile screenshots in `docs/design/screens/`.
