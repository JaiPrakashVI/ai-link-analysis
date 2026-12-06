# Metric Definitions (`docs/measurement/definitions.md`)

1. **Mentioned (`app/measure/extractor.py`):** True when the brand name or any configured alias appears in the answer text (case-insensitive word-boundary match).
2. **Recommended (Heuristic):** True when the brand appears inside a numbered/bulleted recommendation list or in a sentence containing recommendation cues (`recommend`, `best`, `top`, `standout`, `ideal`, `great choice`, `solid option`, `go-to`, `pick`). Always labeled **Heuristic**.
3. **Cited (with URL):** True **only** on grounded (`With web search`) runs where the brand's normalized domain appears in `citations[].url` (from Gemini `groundingMetadata.groundingChunks`). Ungrounded `Model knowledge` runs never mark `cited = true`.
4. **Sentiment + Quote:** Deterministic sentence-level classification (`positive`, `neutral`, `negative`, `none`) paired with the exact sentence quote from the raw answer.
