# Citeline — Honest AI Visibility (GEO/AEO) Platform

A free, donation-supported web tool ([Support via Buy Me a Tea](https://buymeatea.in/jaiprakash)) built for indie founders, small-site owners, creators, and students. Citeline checks how AI answer engines read your site without LLM calls, measures **Mentioned**, **Recommended**, and **Cited (with URL)** rates with 95% Wilson confidence intervals, maps cited domains in a Source Stack, prioritizes fixes, and tracks cookieless AI referrals.

---

## Core Architecture (Zero Fixed Cost)
- **Frontend:** React + TypeScript + Vite + Tailwind CSS (`frontend/`) deployed on **Vercel Hobby**. Self-hosted `@fontsource/instrument-serif` and `geist` fonts (no external font CDNs).
- **Backend:** Python FastAPI (`app/`) deployed on **Render Free** with SlowAPI rate limits, strict CORS, security headers, SSRF guards, and AES-256-GCM BYOK encryption.
- **Database & Auth:** **Supabase Auth + Supabase Postgres** (`supabase/migrations/0001`–`0006`) accessed via Supavisor Transaction Pooler, paired with daily keep-alive & encrypted backup CI (`.github/workflows/backup-and-keepalive.yml`).

---

## Quickstart (Local Development)

### Backend
```bash
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 4000
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

### Verification Commands
```bash
pytest -q
pip-audit -r requirements.txt
cd frontend && npm run build && npm audit --audit-level=high && npx playwright test
```

---

## Honesty & Free-Tier Rules
- **Static Audits (`/`):** Zero LLM calls, 24h cached, never deduct from daily AI prompt quota.
- **Measurement (`Overview | Prompts | Sources | Fix | Audit`):** Always reports sample size (`n`), 95% Wilson confidence interval, and exact model IDs—never scrapes consumer ChatGPT, Perplexity, or Google AI Overviews.
- **No Paywalls:** Optional donations (`https://buymeatea.in/jaiprakash`) never gate features or priority.

---

## Documentation
- Launch & Release Checklist: [`docs/launch/release-checklist.md`](docs/launch/release-checklist.md)
- Environment Variables: [`docs/launch/env-matrix.md`](docs/launch/env-matrix.md)
- Free-Tier Limits & Costs: [`docs/launch/limits-and-costs.md`](docs/launch/limits-and-costs.md)
- Security & Threat Model: [`docs/launch/security-review.md`](docs/launch/security-review.md) & [`docs/launch/threat-model.md`](docs/launch/threat-model.md)
- Accessibility & Dogfood Audit: [`docs/launch/accessibility-report.md`](docs/launch/accessibility-report.md) & [`docs/launch/dogfood.md`](docs/launch/dogfood.md)
- Rollback & Backups: [`docs/launch/rollback.md`](docs/launch/rollback.md) & [`docs/launch/backups-and-restore.md`](docs/launch/backups-and-restore.md)
