# Citeline Data Inventory

| Store / Table | Data Stored | Purpose | Retention & Deletion |
|---|---|---|---|
| **Static Audits** (`audits`) | Requested URL, final URL, parsed check statuses, evidence snippets, generated fix snippets | 24h audit caching & shareable `/r/:id` result | Cached 24h; owner/creator can delete via API |
| **Measurement Prompts & Runs** (`measurement_prompts`, `measurement_runs`, `run_extractions`) | Prompt copy, brand/aliases/competitors, model ID, raw answer text, extracted flags (`mentioned`, `recommended`, `cited`) | Measure prompt visibility over time with 95% Wilson intervals | Exportable as JSON/CSV anytime; deleted immediately via `DELETE /api/account` |
| **BYOK Keys** (`byok_keys`) | AES-256-GCM ciphertext of user's API key + last-4 character hint + optional base URL | Let users test prompts on their own LLM quota | One-click delete in Settings or `DELETE /api/account`; plaintext key never logged or returned |
| **Pasted Answers & Insight Queues** | User-pasted AI answers, source category overrides, fact sheet, fix queue statuses & markers, drift tests | Compare API runs vs manual checks and track what fixes improved metrics | Included in JSON export; wiped on `DELETE /api/account` |
| **Cookieless AI Referrals** (`referral_beacons`) | UTC date, classified AI referrer family (e.g. `chatgpt`), sanitized landing path, integer visit count | Attribute AI-referred visits without cookies, localStorage, IPs, or visitor IDs | Honors GPC/DNT; zero PII stored; delete anytime in Settings or `DELETE /api/account` |
| **Share Snapshots** (`share_snapshots`) | Point-in-time frozen report JSON, title, optional expiry, owner view counter | Read-only `/s/:token` sharing without exposing live changes | Revoked instantly (`DELETE /api/shares/{token}`) or wiped on account deletion |
| **Digest Preferences** (`digest_preferences`) | User ID, email address, boolean `opt_in`, ISO week send marker | Send optional weekly summaries without tracking pixels | Signed 1-click unsubscribe link or `DELETE /api/account` |
