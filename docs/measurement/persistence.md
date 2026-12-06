# Supabase Postgres Persistence Architecture (`docs/measurement/persistence.md`)

**Verified:** 2026-12-06  
**Stack:** FastAPI on Render Free Web Service + Supabase Postgres

## Connection Mode Decision: Supavisor Transaction Mode (Port `6543`)
1. **Why Direct Connections (`:5432`, `db.<ref>.supabase.co`) Fail on Render Free Tier:**
   - Supabase's default direct database endpoint resolves to **IPv6** unless you pay for the IPv4 add-on ($4/mo).
   - Render free web services run on IPv4-only outbound networking and fail with `Network is unreachable` against IPv6-only targets.
2. **Why Supavisor Transaction Mode (`aws-0-<region>.pooler.supabase.com:6543`) Was Chosen Over Session Mode (`:5432`):**
   - Supavisor pooler endpoints provide **free IPv4 reachability**.
   - **Transaction Mode (`:6543`)** returns connections after each transaction, avoiding connection starvation across concurrent FastAPI requests and Render cold-start wakeups, whereas Session Mode holds scarce backend connections idle for the entire pool lifetime.
3. **Transaction-Mode Caveats & Driver Configuration:**
   - Supavisor Transaction Mode does **not** support server-side prepared statements because successive queries may hit different backend Postgres connections.
   - `PostgresMeasurementRepository` (`app/measure/repository.py`) configures `psycopg` v3 `AsyncConnectionPool` with:
     - `prepare_threshold=None` (disables prepared statements completely)
     - `max_size=4`, `min_size=0` (respects Render's 512 MB RAM budget and lets Supavisor handle heavy pooling)
     - `sslmode=require` in the DSN
4. **Repository Pattern & Security:**
   - `MeasurementRepository` defines one backend interface with two implementations: `PostgresMeasurementRepository` (production, server-side only via `SUPABASE_DB_URL` in Render env) and `InMemoryMeasurementRepository` (unit tests only).
   - `SUPABASE_SERVICE_ROLE_KEY` and `SUPABASE_DB_URL` never reach the frontend or any `VITE_` variable.
   - Atomic job claiming uses `WITH picked AS (... FOR UPDATE SKIP LOCKED) UPDATE ...` so duplicate `/internal/tick` cron hits are idempotent.
