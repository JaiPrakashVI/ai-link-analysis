# Citeline Release Checklist

## Pre-Release Verification (Completed on `feat/launch-ready`)
- [x] `pytest -v`: **61 passed, 1 skipped** (`test_postgres_repository_contract_and_rls` skipped unless `DATABASE_URL_TEST` is configured).
- [x] `pip-audit -r requirements.txt`: **No known vulnerabilities found**.
- [x] `cd frontend && npm run build`: TypeScript + Vite build succeeded; initial `/` JS+CSS gzipped payload cut to **~138.4 KB** (`index`: 24.54 KB, `vendor_react`: 86.31 KB, `vendor_ui`: 19.46 KB, CSS: 8.13 KB).
- [x] `cd frontend && npm audit --audit-level=high`: **found 0 vulnerabilities**.
- [x] `cd frontend && npx playwright test`: **7 passed** (including WCAG 2.2 AA `@axe-core/playwright` zero violations and `320px` 400%-reflow zero overflow).
- [x] Full git history secret & UPI scan (`git log -p --all`): **0 real secrets / 0 UPI IDs found**.
- [x] Citeline dogfood static audit (`frontend/dist`): **85/100** (`docs/launch/dogfood.md`).

## Manual Steps Before Going Public (User Must Execute)
1. Apply Supabase SQL migrations `0001` through `0006` (`supabase/migrations/`).
2. Configure production environment variables in Render, Vercel, and GitHub Actions Secrets (`docs/launch/env-matrix.md`).
3. Configure Supabase Auth URL allowlist and optional Google OAuth client (`0` cost).
4. Merge `feat/launch-ready` into `main` when ready to deploy.
5. Verify `/health`, `/api/status`, `/demo`, `/privacy`, `/robots.txt`, `/llms.txt`, and run one manual `/audit` smoke test in production.
