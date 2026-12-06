---
name: audit-rubric-writing
description: How to write static audit checks that show evidence, severity, plain-language why-it-matters, and concrete fixes without overpromising.
---
# Audit Rubric Writing Guide
1. **Four honest statuses:** Every check returns `pass`, `warn`, `fail`, or `not-measured` (never fake a pass/fail when data like PageSpeed API is unavailable).
2. **Evidence first:** Always include the exact observed value (e.g., `title_chars=42`, `GPTBot=Disallowed`, `schema_types=[]`).
3. **Plain-language why:** Write for indie founders, creators, and students—explain the real effect without enterprise jargon.
4. **Never overpromise:**
   - State clearly that the `0–100` score measures *AI & search readiness*—not a prediction of AI rankings.
   - Label `llms.txt` as an emerging convention with unproven ranking impact.
   - Label raw HTML rendering checks as **heuristics** (no headless browser on free tier).
   - Never promise Google rich results from JSON-LD (only eligibility).
   - Explain that blocking AI training bots while allowing AI search bots is a legitimate choice.
