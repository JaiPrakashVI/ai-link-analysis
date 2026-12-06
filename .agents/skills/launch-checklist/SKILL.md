---
name: launch-checklist
description: Release verification steps, Vercel/Render/Supabase env matrix, rollback procedure, backups/restore, and post-launch monitoring.
---
# Launch Checklist
- **Pre-Release Gates:** `pytest` pass, TypeScript + Vite build pass, Playwright + axe pass, `pip-audit` + `npm audit` clean, initial JS bundle within CI budget, secret scan clean, landing page dogfoods Citeline's own static audit.
- **Environment Matrix:** Separate Vercel (`VITE_*` public keys only) vs Render (`GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_DB_URL`, `BYOK_ENCRYPTION_KEY`, `CRON_TICK_SECRET`, `DIGEST_SIGNING_SECRET`, `ADMIN_USER_ID`) vs Supabase migrations `0001`–`0006`.
- **Backup & Restore:** GitHub Actions scheduled logical backup / dry-run restore test + documented `pg_dump`/`pg_restore` procedure since Supabase free plan has no automated PITR.
- **Rollback Plan:** Revert Vercel deployment to previous immutable build; rollback Render service to previous commit; additive migrations only.
