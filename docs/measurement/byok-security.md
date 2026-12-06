# BYOK Security & Data-Use Honesty (`docs/measurement/byok-security.md`)

- **App-Layer AES-256-GCM (`app/measure/byok.py`):** Encrypts user API keys with a random 12-byte nonce and `BYOK_ENCRYPTION_KEY` before storage (`byok_keys` table in `0003_measurement.sql`). Chosen over Supabase Vault for portability across Supabase, Neon fallback, and local tests.
- **Zero-Leakage Guarantees:**
  - Plaintext keys are never logged (Gemini uses `x-goog-api-key` header instead of `?key=` URL params; verified by `caplog` test).
  - `GET /api/byok` and `POST /api/byok` return only `key_hint` (e.g. `****9999`), never the plaintext key.
- **Free-Tier Data-Use Notice:** Prompts sent through the hosted free Gemini key are subject to Google's free-tier terms (inputs may be used to improve Google products). The UI warns users to write prompts like public buyer questions and never paste secrets.
