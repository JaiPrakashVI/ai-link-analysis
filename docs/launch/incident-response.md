# Incident Response Runbook

## 1. Hosted Gemini Quota Exhausted or Abused
- **Signal:** `/api/admin/watchdog` shows `used_today >= 80%` or unexpected traffic spike.
- **Immediate action:** In Render Env set `KILL_SWITCH_HOSTED_LLM=true` (restarts app in ~30s). Static audits (`/api/audit`), cached views, pasted answers, and BYOK prompt runs continue working normally.

## 2. Static Audit SSRF / Fetch Flood
- **Immediate action:**
  1. Add offending target domains to `BLOCKLIST_DOMAINS` in Render Env, OR
  2. Set `KILL_SWITCH_AUDIT=true` to return HTTP 503 (`Try paste-HTML fallback` or wait).

## 3. Suspected Secret Leak
1. Rotate the exposed key immediately (`BYOK_ENCRYPTION_KEY`, `DIGEST_SIGNING_SECRET`, `GEMINI_API_KEY`, `RESEND_API_KEY`, or Supabase JWT secret).
2. Review `git log -p` and CI `gitleaks` run.
3. Re-encrypt or clear affected BYOK keys cleanly.

## 4. Bad Deploy or Breaking Migration
- Follow `docs/launch/rollback.md` for immediate Vercel promotion or Render deploy rollback, and `docs/launch/backups-and-restore.md` if Postgres recovery is required.
