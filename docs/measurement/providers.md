# Provider Adapters & Dynamic Model Discovery (`docs/measurement/providers.md`)

- **Contract (`app/providers/base.py`):** `run(prompt, options) -> ProviderResult(text, citations, model_id, grounded, usage, latency_ms)`.
- **Error Taxonomy:** `RPM_LIMIT`, `DAILY_LIMIT`, `MODEL_NOT_FOUND`, `AUTH`, `SAFETY_BLOCK`, `TRANSIENT`, `UNKNOWN`.
- **Adapters:**
  - `GeminiAdapter` (`app/providers/gemini.py`): Uses `httpx` + `x-goog-api-key` header (never query-string `?key=` so HTTP logs never leak keys), discovers models via `GET /v1beta/models`, classifies `fast` vs `strong`, retries `RPM_LIMIT`/`TRANSIENT` via `tenacity`, and falls back on `MODEL_NOT_FOUND`.
  - `OpenAICompatibleAdapter` (`app/providers/openai_compat.py`): Plain `httpx` for BYOK OpenAI, Groq, and OpenRouter endpoints.
- **No Hardcoded Model IDs:** Every run records the dynamically resolved `model_id`.
- **Run Modes:** `model_knowledge` (ungrounded, free tier) and `web_search` (grounded; requires paid-tier key).
