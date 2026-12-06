# Citeline Launch Plan

## Day 0: Pre-Flight (Owner Manual Steps)
1. Apply Supabase migrations `0001`–`0006` and verify RLS enabled on all tables.
2. Populate Render, Vercel, and GitHub Actions Secrets per `docs/launch/env-matrix.md`.
3. Enable Supabase Google OAuth (or verified SMTP) so sign-up works for non-team users.
4. Merge `feat/launch-ready` -> `main` and test live `/`, `/demo`, `/r/:id`, `/s/:token`, `/status`, and `/settings`.

## Day 1: Quiet Soft Launch (Community Feedback Only)
- Share `/demo` and `/` with 5–10 indie founders / builder peers for real-world audit & mobile readability feedback.
- Watch `/api/admin/watchdog` (hosted quota, estimated DB MB, error counts).

## Week 1: Public Launch (No Automated Posting)
- Publish genuine builder notes (`Show HN` / `r/SideProject` / `Indie Hackers`) explaining *why* Citeline measures sample sizes and confidence bands instead of single-shot mystery scores, linking `/demo` and `/about`.
- Respond personally to every `/feedback` submission and open issue.
- Verify daily `.github/workflows/backup-and-keepalive.yml` artifact uploads cleanly.
