# Security Review (Prompt 5)

Conducted per `.agents/skills/security-review/SKILL.md`.

## Verified Controls
1. **Authentication & JWT (`app/auth.py`):**
   - Rejects `alg="none"` and enforces allowlist (`HS256`, `RS256`, `ES256`).
   - Requires non-empty `sub` and `aud="authenticated"`, verifies `exp` and optional `iss` against `SUPABASE_URL/auth/v1`.
2. **Authorization & Multi-Tenant Isolation (`tests/test_launch_kit.py`, `tests/test_persistence_contract.py`):**
   - Every owned resource (`prompts`, `byok`, `shares`, `pasted_answers`, `site_keys`, `digest_prefs`) scopes queries and mutations by `user.id`.
   - Postgres RLS policies enabled across migrations `0001`–`0006`.
   - `/api/admin/watchdog` strictly enforces `user.id == settings.ADMIN_USER_ID` (HTTP 403 otherwise).
3. **SSRF & Input Validation (`app/audit/fetcher.py`, `app/insight/compare.py`, `tests/test_audit_engine.py`):**
   - Blocks non-HTTP(S) schemes, credentials in URLs, private/loopback/link-local/metadata IP ranges, DNS rebinding across hops, and oversized responses.
4. **Cryptography & Secrets (`app/measure/byok.py`, `app/launch/digest.py`):**
   - User BYOK API keys encrypted at rest with AES-256-GCM; never logged or returned in API responses.
   - Unsubscribe links signed via `itsdangerous.URLSafeTimedSerializer` with 30-day expiry.
5. **Security Headers & CORS (`app/main.py`, `frontend/vercel.json`):**
   - API sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and `Strict-Transport-Security`.
   - CORS restricted to explicit allowlist (`CORS_ALLOWED_ORIGINS`); untrusted origins are not echoed (`test_security_headers_jwt_edge_cases_cors_kill_switches_and_watchdog`).
   - Vercel `vercel.json` enforces strict CSP without third-party fonts or inline `<script>`.
6. **Dependency & History Audits:**
   - `pip-audit -r requirements.txt`: 0 known vulnerabilities.
   - `npm audit --audit-level=high`: 0 vulnerabilities.
   - Full `git log -p --all` regex scan: 0 real API keys or UPI VPAs found.
