# Quota & Cron Scheduling (`docs/measurement/scheduling.md`)

- **Token Buckets & RPD (`app/quota/scheduler.py`):** Tracks per-`(provider, model_id)` RPM token buckets and daily RPD counters resetting at `00:00 America/Los_Angeles` (DST-safe via `zoneinfo.ZoneInfo("America/Los_Angeles")`).
- **Defer, Never Drop:** On `DAILY_LIMIT` or `RPM_LIMIT`, remaining runs transition to `deferred` and resume after reset or on the next tick.
- **External Cron Setup (Render Free Tier):**
  - Render free web services spin down after 15 minutes of inactivity, so in-process schedulers are unreliable.
  - Configure `cron-job.org` (free, 1-min minimum) or GitHub Actions (`schedule` every 5–15 min) to call:
    ```bash
    curl -X POST https://<your-render-app>.onrender.com/internal/tick \
      -H "Authorization: Bearer $CRON_TICK_SECRET"
    ```
  - `POST /internal/tick` is idempotent and processes queued/deferred jobs within a 15-second time budget.
