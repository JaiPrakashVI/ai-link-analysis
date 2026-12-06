---
name: security-review
description: OWASP-based checklist, security headers, CSP, strict CORS, JWT verification, authorization matrix tests, SSRF, and log redaction.
---
# Security Review Checklist
- **Security Headers (`vercel.json` + FastAPI middleware):** `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `X-Frame-Options: DENY`, tight `Content-Security-Policy` (`default-src 'self'`, `font-src 'self'`, `connect-src 'self' <Supabase/Render APIs>`).
- **Auth & JWT Edge Cases (`app/auth.py`):** Enforce explicit allowed algorithms (`HS256`, `ES256`, `RS256`, never `none`), verify `aud="authenticated"`, check `exp` expiry, and validate `iss` when configured.
- **Authorization Matrix:** Every private endpoint checks `user.id` ownership (`401`/`403`/`404` on cross-user access; zero `anon` DB grants).
- **Public Abuse Controls & Kill Switches:** Rate limits on `/api/audit`, `/collect`, `/s/*`, `/api/feedback`; global kill switches (`KILL_SWITCH_AUDIT`, `KILL_SWITCH_HOSTED_LLM`) and domain blocklist (`BLOCKLIST_DOMAINS`).
- **Secrets & Logs:** Encrypted BYOK keys never logged, never returned in API responses or stack traces; git history clean via secret scan.
