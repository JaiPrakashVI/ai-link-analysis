# Polite Comparison Engine Benchmark (`docs/insight/benchmark.md`)

**Date:** 2026-12-06  
**User-Agent:** `CitelineAuditBot/1.0 (+https://citeline.app/bot)`  
**Politeness:** 1.0s delay between pairs; SSRF checks active; 0 LLM calls.

## Results (5 Public Page Pairs)

| Pair | Status | Diffs Found | Word Counts | Elapsed |
| :--- | :---: | :---: | :---: | :---: |
| `https://crest.dxora.com` vs `https://fastapi.tiangolo.com` | OK | 2 | 1594 vs 3093 | 3068 ms |
| `https://example.com` vs `https://vite.dev` | OK | 2 | 27 vs 620 | 2935 ms |
| `https://render.com` vs `https://supabase.com` | OK | 3 | 1451 vs 1444 | 4847 ms |
| `https://vercel.com` vs `https://docs.python.org/3/` | OK | 1 | 556 vs 466 | 2708 ms |
| `https://crest.dxora.com` vs `https://supabase.com` | OK | 2 | 1594 vs 1444 | 7476 ms |

- **Peak traced memory (`tracemalloc`):** `35.87 MB` (comfortably within Render free tier's 512 MB RAM).
- **Failures / Blocks:** `0`.
