---
name: stats-for-small-samples
description: Wilson 95% intervals, minimum-n rules, noise vs signal gating, and plain-language uncertainty copy.
---
# Stats for Small Samples
- **Wilson Score Interval (stdlib `math` only):** Compute 95% (`z = 1.96`) lower/upper bounds for `k` successes in `n` runs.
- **Minimum-n Rule:** If `n < 5`, display `"Not enough runs yet (need X more for a 5-run baseline)"` and avoid trend claims.
- **Noise vs Signal:** Compare two periods using Wilson interval non-overlap. If intervals overlap, keep change indicators neutral (`"Within normal run-to-run variation"`).
- **Plain Language:** Always pair percentages with counts and range, e.g. `"Appeared in 6 of 10 runs (about 31% to 83%)"`.
