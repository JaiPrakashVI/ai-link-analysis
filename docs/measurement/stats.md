# Small-Sample Statistics (`docs/measurement/stats.md`)

- **Wilson 95% Score Interval (`app/measure/stats.py`):** Implemented with Python stdlib `math` only (`z = 1.96`), avoiding `scipy` bloat on Render's 512 MB free tier.
- **Minimum-$n$ Rule:** Below `n = 5`, Citeline displays `"Not enough runs yet (need X more for a 5-run baseline)"`.
- **Noise vs Signal:** Period-over-period changes use Wilson interval non-overlap (`intervals_overlap`). Overlapping intervals stay neutral (`within_noise = true`).
