# Threat Model (STRIDE Summary)

| Threat | Target Surface | Mitigation Implemented | Residual Risk / Operational Action |
|---|---|---|---|
| **Spoofing** | Supabase JWT auth & `/api/digest/unsubscribe` | Reject `alg=none`, verify `aud`/`exp`/`iss`, `itsdangerous` signed tokens | Rotate `SUPABASE_JWT_SECRET` & `DIGEST_SIGNING_SECRET` if compromised |
| **Tampering** | Frozen `/s/:token` snapshots & Postgres RLS | Snapshots deep-copied server-side; `DELETE /api/shares/{token}` owner-checked; RLS enabled | Never grant `anon` role table access in Supabase |
| **Repudiation / Abuse** | `/api/audit`, `/api/feedback`, hosted LLM quota | SlowAPI IP rate limits (`5/min` feedback, `60/min` public share), honeypot field, `BLOCKLIST_DOMAINS`, kill switches | Monitor `/api/admin/watchdog` & Render logs for bot bursts |
| **Information Disclosure** | BYOK keys, private prompts, referrer logs | AES-256-GCM at rest, masked hints only, `hide_private_prompts` default `true`, cookieless aggregate beacons (no IP/UA) | Never enable `DEBUG=true` logging raw payloads in prod |
| **Denial of Service** | Free-tier quotas (Render/Supabase/Gemini) | SSRF size/redirect caps, 24h audit cache, `KILL_SWITCH_AUDIT`, `KILL_SWITCH_HOSTED_LLM` | Flip kill switches in Render Env immediately during sustained flood |
| **Elevation of Privilege** | `/api/admin/watchdog`, cross-user share revoke | Strict `ADMIN_USER_ID` equality check + owner UUID filtering on every endpoint | Keep `SUPABASE_SERVICE_ROLE_KEY` out of frontend (`VITE_*`) |
