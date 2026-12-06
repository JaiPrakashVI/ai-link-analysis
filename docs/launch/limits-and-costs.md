# Free-Tier Limits & Cost Transparency

Verified sources recorded in `docs/launch/sources.md`. Current running fixed cost: **$0 / month**.

| Service | Tier | Key Limits & Traps | Citeline Mitigation |
|---|---|---|---|
| **Vercel** | Hobby | Non-commercial use only; commercial tiers trigger Pro ($20/mo/seat) | Strict donation-only rule (no paid plans, ads, or affiliate links) |
| **Render** | Free Web Service | Sleeps after 15 min idle (~20–40s wakeup), 750 free instance-hours/mo | UI shows clear wakeup hint after 3.2s; static assets live on Vercel CDN |
| **Supabase** | Free | 500 MB DB cap; pauses after 7 days inactivity; no automated backups; default Auth SMTP capped at 2 emails/hr to org members | `.github/workflows/backup-and-keepalive.yml` pings daily + creates encrypted `pg_dump`; Google OAuth ($0) or custom SMTP for stranger sign-ins |
| **Resend** | Free | 100 emails/day, 3,000/mo; requires custom verified domain for external users | Gated behind `EMAIL_ENABLED=false`; in-app digest preview always free |
| **Gemini API** | Free Tier | Rate-limited RPD/RPM (configured via env, resets midnight Pacific) | Weekly caching (`iso_week`), hosted daily quota cap, + BYOK overflow |
