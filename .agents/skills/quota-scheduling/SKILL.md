---
name: quota-scheduling
description: Token buckets, daily RPD counters, America/Los_Angeles DST-aware resets, fair sharing, and idempotent /internal/tick jobs.
---
# Quota Scheduling
- **Two-Layer Limits:** Token bucket per `(provider, model_id)` for RPM; daily counter per `(provider, model_id)` for RPD resetting at `00:00 America/Los_Angeles` (DST-safe via `zoneinfo.ZoneInfo("America/Los_Angeles")`).
- **Defer, Never Drop:** On `DAILY_LIMIT`, mark that model exhausted until next Pacific midnight and defer remaining queued jobs to `deferred` status.
- **Fair Sharing:** Enforce per-user daily/weekly hosted allowances + global budget; BYOK runs bypass hosted RPD but still pass abuse rate limits.
- **Idempotent Ticks:** `POST /internal/tick` claims queued/due jobs atomically within a time budget so duplicate cron triggers never double-run the same job.
