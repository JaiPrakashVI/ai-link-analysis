# Measurement Engine Sources (`docs/measurement/sources.md`)

**Verified:** 2026-12-06

1. **Gemini API Models List & Rate Limits:**
   - Endpoint: `GET https://generativelanguage.googleapis.com/v1beta/models`
   - Limits enforced per Google Cloud Project and per model (RPM, TPM, RPD; RPD resets at midnight `America/Los_Angeles`).
   - Free-tier inputs/outputs may be used by Google to improve products.
   - Official docs: https://ai.google.dev/gemini-api/docs/rate-limits & https://ai.google.dev/gemini-api/docs/models
2. **Gemini Google Search Grounding:**
   - Not available for automated production calls on the standard free-tier API (available in Paid Tier with `groundingMetadata.groundingChunks`).
   - Official docs: https://ai.google.dev/gemini-api/docs/google-search
3. **OpenAI-Compatible Chat Completions:**
   - `POST {base_url}/chat/completions` (`model`, `messages`, `response_format`), returning `429` for rate/quota limits.
4. **Prefill Deep-Link Formats (Verified 2026-12-06):**
   - ChatGPT: `https://chatgpt.com/?q=<prompt>&hints=search` (native `?q=` support)
   - Perplexity: `https://www.perplexity.ai/search?q=<prompt>` (native `?q=` support)
   - Gemini: `https://gemini.google.com/app` (no native `?q=` parameter support -> copy-to-clipboard + open)
5. **Small-Sample Uncertainty & Wilson Intervals:**
   - Wilson score 95% interval (`z = 1.96`) without continuity correction; GrowthBook, Statsig, and Eppo docs on small-sample variance and avoiding over-interpreting noise.
6. **Render Free Tier & External Cron:**
   - Render free web services spin down after 15 min idle (30–60s cold start). GitHub Actions cron (5-min min, best-effort) and `cron-job.org` (free, 1-min min) calling `POST /internal/tick`.
7. **Chart Library Choice (Recharts vs uPlot):**
   - Chosen: **Recharts** (`recharts`) over `uPlot` because React-declarative `<ComposedChart>` + `<Area>` confidence bands + `<Tooltip>` + responsive containers integrate cleanly with Tailwind tokens and keyboard/screen-reader accessibility with minimal custom canvas code (uPlot is smaller ~35 KB vs ~90 KB gzipped, but requires imperative canvas hooks and custom band/tooltip plumbing).
