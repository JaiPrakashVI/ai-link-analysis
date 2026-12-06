# Environment Variable Matrix

All secrets live exclusively in platform secret stores (never committed to git, never prefixed with `VITE_` when private).

| Variable | Where Used | Required at Launch | Notes / Where to Generate |
|---|---|---|---|
| `ENVIRONMENT` | Render (FastAPI) | Yes | `production` |
| `SUPABASE_URL` | Render + Vercel (`VITE_SUPABASE_URL`) | Yes | Supabase Project Settings -> API |
| `SUPABASE_ANON_KEY` | Vercel (`VITE_SUPABASE_ANON_KEY`) | Yes | Safe public anon key (RLS enforced) |
| `SUPABASE_JWT_SECRET` | Render (FastAPI) | Yes | Supabase Project Settings -> API -> JWT Secret |
| `SUPABASE_DB_URL` | Render (FastAPI) + GitHub Secret | Yes | Supavisor Transaction Pooler URI (`:6543`, `prepare_threshold=None`) |
| `BYOK_ENCRYPTION_KEY` | Render (FastAPI) | Yes | 32-byte URL-safe base64 Fernet/AES-GCM key |
| `DIGEST_SIGNING_SECRET` | Render (FastAPI) | Yes | Random 32+ byte secret (`openssl rand -hex 32`) |
| `CORS_ALLOWED_ORIGINS` | Render (FastAPI) | Yes | Comma-separated exact Vercel URL(s), e.g. `https://citeline.vercel.app` |
| `GEMINI_API_KEY` | Render (FastAPI) | Optional | Hosted free-tier Gemini quota (`HOSTED_DAILY_QUOTA`) |
| `EMAIL_ENABLED` | Render (FastAPI) | Optional (`false`) | Keep `false` until verified domain exists for Resend |
| `RESEND_API_KEY` | Render (FastAPI) | Optional | Only when `EMAIL_ENABLED=true` |
| `EMAIL_FROM` | Render (FastAPI) | Optional | Sender on verified domain (`digest@yourdomain.com`) |
| `ADMIN_USER_ID` | Render (FastAPI) | Recommended | Your Supabase user UUID for `/api/admin/watchdog` |
| `KILL_SWITCH_AUDIT` | Render (FastAPI) | Default `false` | Set `true` to return HTTP 503 on `/api/audit` |
| `KILL_SWITCH_HOSTED_LLM` | Render (FastAPI) | Default `false` | Set `true` to force BYOK / pause hosted LLM runs |
| `BLOCKLIST_DOMAINS` | Render (FastAPI) | Default `""` | Comma-separated abuse domains returning HTTP 403 |
| `VITE_API_BASE_URL` | Vercel (Frontend) | Yes | Render backend URL (`https://citeline-api.onrender.com`) |
| `BACKUP_ENCRYPTION_KEY` | GitHub Actions Secret | Recommended | Passphrase for AES-256 `pg_dump` backups |
