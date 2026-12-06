---
name: llm-provider-adapters
description: Adapter contract, error taxonomy, retry/backoff, and dynamic model discovery for Citeline LLM providers.
---
# LLM Provider Adapters
- **Adapter Contract:** `run(prompt, options) -> ProviderResult(text, citations, model_id, grounded, usage, latency_ms)`.
- **Error Taxonomy:** `RPM_LIMIT`, `DAILY_LIMIT`, `MODEL_NOT_FOUND`, `AUTH`, `SAFETY_BLOCK`, `TRANSIENT`, `UNKNOWN`.
- **No Hardcoded Model IDs:** Discover available models via the provider's list endpoint (`v1beta/models` for Gemini, `/models` for OpenAI-compatible) at startup and on refresh, classify into `fast` vs `strong` tiers from capability/name metadata, and fall back on `MODEL_NOT_FOUND`.
- **Retry Policy:** Use `tenacity` with exponential backoff + jitter ONLY on `RPM_LIMIT` and `TRANSIENT`. Never retry `DAILY_LIMIT`, `AUTH`, or `SAFETY_BLOCK`.
