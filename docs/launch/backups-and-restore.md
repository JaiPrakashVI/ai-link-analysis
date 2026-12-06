# Backups, Keep-Alive & Restore Guide

Because **Supabase Free Tier includes no automated daily backups or Point-in-Time Recovery (PITR)** and pauses projects after **7 days of inactivity**, Citeline pairs a daily GitHub Actions workflow (`.github/workflows/backup-and-keepalive.yml`) with this restore runbook.

## Automated Daily Routine (`.github/workflows/backup-and-keepalive.yml`)
1. Runs daily at `03:00 UTC` (plus manual `workflow_dispatch`).
2. Executes `SELECT 1;` against `SUPABASE_DB_URL` so the project remains active on Free Tier.
3. Runs `pg_dump "$SUPABASE_DB_URL" --no-owner --no-acl | gzip`, encrypts via `openssl enc -aes-256-cbc -pbkdf2 -salt`, and uploads `citeline-encrypted-db-backup-<run_id>` with 14-day artifact retention.

## Restore Procedure (Verified Commands)
1. Download `citeline-backup.sql.gz.enc` from GitHub Actions Artifacts.
2. Decrypt locally:
   ```bash
   openssl enc -d -aes-256-cbc -pbkdf2 -in citeline-backup.sql.gz.enc -out citeline-backup.sql.gz -pass env:BACKUP_ENCRYPTION_KEY
   gunzip citeline-backup.sql.gz
   ```
3. Restore into a fresh Supabase/Postgres target (never overwrite production without verifying in a scratch DB first):
   ```bash
   psql "$TARGET_DB_URL" -f citeline-backup.sql
   ```
