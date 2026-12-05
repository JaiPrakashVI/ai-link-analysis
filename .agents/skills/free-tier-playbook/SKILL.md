---
name: free-tier-playbook
description: Choosing and combining free-tier services to run the donation-supported project at zero cost, including limits, traps, keep-alives, and migration triggers. Use when picking or reviewing hosting, database, auth, email, cron, LLM provider, or analytics.
---
# Free-tier playbook (Donation-Supported Stage)

## Current stack (keep while donation-only)
| Need | Pick | Why / trap |
|---|---|---|
| Frontend | **Vercel Hobby** | Free for personal/non-commercial donation-only use. **Migration trigger:** move to Vercel Pro or Cloudflare Pages before adding paid plans, ads, or affiliate links. |
| Backend API | **Render Free Web Service** (FastAPI) | 512 MB RAM, 750 free hrs/mo, 5 GB bandwidth. Spins down after 15 min idle (30–60s cold start). |
| Database + Auth | **Supabase Auth + Supabase Postgres** | 50,000 MAUs, 500 MB DB. **Trap:** pauses after 7 days of inactivity—must run a scheduled keep-alive ping. **Documented fallback:** Neon (scales to zero without pausing). |
| Cache | In-memory / Supabase Postgres / Neon | Cache by `(prompt hash, engine, modelId, ISO week)` to avoid burning LLM quota. |
| Scheduled keep-alive & jobs | GitHub Actions cron or Render external ping | Pings Supabase Postgres lightly so it stays active; runs weekly sampling within free quotas. |
| Donations | **Buy Me a Coffee** (link only) | Zero fixed cost; 5% platform fee + Stripe processing (~2.9% + $0.30). India payouts via Stripe only (no UPI checkout for supporters). Never unlocks features or priority. |
| LLM for sampling | **Gemini API free tier** (AI Studio) + optional Groq free tier | Enforce RPM/RPD via quota-aware scheduler; pair with BYOK for heavy runs. |
| Page speed data | Google PageSpeed Insights API (free key) | Verify quota before enabling. |
| UI assets | Open-licensed fonts (Instrument Serif, Geist, Geist Mono), Lucide, Tailwind, shadcn/ui | All free. |

## LLM quota facts (unstable, probe your own key)
- Limits are enforced **per project and per model**, not per API key. Never create multiple projects or accounts to evade quotas.
- Two limit types: per-minute (**RPM**, clears in seconds) and per-day (**RPD**, resets midnight Pacific—retrying is pointless until then).
- Free-tier inputs may be used by Google to improve products. Never send user secrets or private customer data through free-tier keys.

## Capacity math (use it before promising anything)
`calls per user per week = prompts x runs x engines`
`users supported per week = (daily free calls x 7) / calls per user per week`
Example: 250 requests/day, 5 prompts x 5 runs x 1 engine = 25 calls/user/week -> about 70 users/week.

## Making free go further
1. Visible daily counter: show **"free checks left today / resets at midnight Pacific"** so users understand capacity.
2. Shared cache: same prompt, engine, and week is run once and reused.
3. Cheapest capable model first (`gemini-3.1-flash-lite` / `gemini-3.5-flash-lite`); deterministic regex/DOM extraction before LLM calls.
4. BYOK: users who paste their own key run deeper prompt sets on their own quota.
5. Static analysis (`static-geo-audit`) needs zero LLM calls—lead with it.

## Migration triggers (from `free-stack-constraints.md`)
The moment we add paid tiers, ads, or affiliate links—or hit a free-tier cap—move off **Vercel Hobby** (to Vercel Pro or Cloudflare Pages) and re-check **Render's** free-tier terms.
