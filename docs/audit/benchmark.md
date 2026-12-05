# Polite Benchmark Report (`docs/audit/benchmark.md`)

**Date:** 2026-12-06  
**User-Agent:** `CitelineAuditBot/1.0 (+https://citeline.app/bot)`  
**Politeness:** 1.0s delay between target domains; `robots.txt` respected; 0 LLM calls.

## Results (8 Public Sites)

| URL | Status | Score | Fixes Generated | Elapsed |
| :--- | :---: | :---: | :---: | :---: |
| `https://crest.dxora.com` | OK | 72 / 100 | 3 | 2552 ms |
| `https://example.com` | OK | 50 / 100 | 5 | 780 ms |
| `https://fastapi.tiangolo.com` | OK | 65 / 100 | 4 | 1812 ms |
| `https://vite.dev` | OK | 65 / 100 | 3 | 1072 ms |
| `https://docs.python.org/3/` | OK | 65 / 100 | 4 | 1944 ms |
| `https://supabase.com` | OK | 92 / 100 | 1 | 2980 ms |
| `https://vercel.com` | OK | 85 / 100 | 2 | 1400 ms |
| `https://render.com` | OK | 85 / 100 | 2 | 2840 ms |

## Memory & Latency Summary
- **Peak traced Python memory (`tracemalloc`):** `47.25 MB` across 8 consecutive scans (well within Render free tier's 512 MB RAM budget).
- **Range of scan times:** `780 ms` to `2980 ms` per site.
- **Failures / Blocks:** `0` across all 8 public targets.
