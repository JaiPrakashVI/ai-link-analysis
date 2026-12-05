---
trigger: always_on
---
# Free-stack constraints (Donation-Supported Stage)
- Stage: This is a free, donation-supported project (Buy Me a Coffee link only). No paid plans, ads, or affiliate links for now. Pricing is considered only if user growth requires it.
- Keep the current stack (**FastAPI on Render**, **frontend on Vercel**, **Supabase Auth + Supabase Postgres** with a scheduled keep-alive; **Neon** is the documented fallback) while donation-only. Do not migrate to Cloudflare now.
- Donations must never unlock features, higher quotas, or priority access.

## Migration triggers
- The moment we add paid tiers, ads, or affiliate links—or hit a free-tier cap—we **must** move off Vercel Hobby (to Vercel Pro or Cloudflare Pages, since Vercel Hobby is non-commercial only) and re-check Render's free-tier terms.

## LLM & Quota rules
- Never create multiple projects or accounts to evade LLM quotas. Use caching, a quota-aware scheduler, and bring-your-own-key (BYOK).
- Never depend on a single LLM provider. Route model calls through a provider adapter with a quota-aware scheduler.
- Treat free-tier limits as unstable. Never hardcode them; read them from config and verify with `/verify-limits` (`docs/free-tier-limits.md`).
- Secrets only in platform secret stores. Never log user API keys. Encrypt BYO keys at rest.
- Before adding any new service, state its free-tier limit and what triggers payment. If a task needs a paid service, stop and ask.
