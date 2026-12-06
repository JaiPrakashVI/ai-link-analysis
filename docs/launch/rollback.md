# Rollback Runbook

## 1. Frontend (Vercel Hobby)
1. Open Vercel Dashboard -> **Deployments**.
2. Locate the previous known-good deployment -> **... -> Promote to Production** (~15 seconds).

## 2. Backend (Render Free)
1. Open Render Dashboard -> **citeline-api -> Events / Deploys**.
2. Click **Rollback to this deploy** on the previous green commit (or `git revert <commit>` on `main`).
3. If an emergency abuse spike hits before rollback completes:
   - Set `KILL_SWITCH_AUDIT=true` and/or `KILL_SWITCH_HOSTED_LLM=true` in Render Environment -> Save & Deploy.
   - Add abusive domain(s) to `BLOCKLIST_DOMAINS` to reject them immediately with HTTP 403.

## 3. Database Migrations (Supabase Postgres)
- Never edit or drop applied migration files `0001`–`0006` once applied.
- Always take a manual backup (`workflow_dispatch` on `.github/workflows/backup-and-keepalive.yml`) before applying new SQL migrations.
- Forward-fix via a new numbered migration (`0007_*.sql`) or restore from the latest encrypted `pg_dump` backup (`docs/launch/backups-and-restore.md`).
