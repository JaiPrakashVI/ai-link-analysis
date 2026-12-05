# Changelog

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
