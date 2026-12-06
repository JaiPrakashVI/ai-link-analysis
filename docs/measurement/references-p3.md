# Prompt 3 UI & Uncertainty Pattern Study (`docs/measurement/references-p3.md`)

**Date:** 2026-12-06 (public docs/marketing pages only; no assets copied)

## Patterns Studied & Citeline Decisions
1. **KPI Strip & Separation of Metrics (`Peec AI`, `Otterly.AI`, `Profound`, `AthenaHQ`):**
   - Competitors often blend "mentioned" and "cited" into one visibility percentage.
   - **Citeline decision:** Separate **Mentioned**, **Recommended**, and **Cited (with URL)** into 3 distinct KPI tiles, each showing `k / n` and its 95% Wilson interval.
2. **Confidence Bands & Noise Gating (`Our World in Data`, `GrowthBook`, `Statsig`, `Eppo`):**
   - Small samples ($n = 5\text{–}20$) have wide intervals. Coloring a 1-run swing green/red misleads users.
   - **Citeline decision:** Plot a shaded 95% Wilson confidence band around the weekly rate line; keep change badges neutral (`muted`) whenever intervals overlap (`"Within noise"`), and color only when intervals separate.
3. **Verbatim Answer & Citation Chips (`Perplexity`, `Promptwatch`, `ZipTie`):**
   - Show the exact raw answer text with highlighted brand/competitor mentions, numbered citation chips (grounded runs only), resolved `model_id`, `mode` (`Model knowledge` vs `With web search`), timestamp, and a `"Verify in ChatGPT / Perplexity"` link-out.
4. **BYOK & Quota Transparency:**
   - Show remaining daily checks, midnight Pacific + local reset time, and plain-language data-use notice for hosted free-tier runs.
