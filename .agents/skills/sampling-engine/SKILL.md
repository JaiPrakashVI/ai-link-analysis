---
name: sampling-engine
description: Designing the prompt-sampling engine that measures Mentioned, Recommended and Cited rates with confidence intervals under tight free-tier quotas. Use when building monitoring, scheduling, caching, drift tests or scoring.
---
# Sampling engine
## Pipeline
`prompt set -> scheduler (quota-aware) -> provider adapter -> raw answer store -> extractor (brands, URLs, position, sentiment) -> aggregator (rates + intervals) -> UI`

## Design points
- Provider adapter interface: `run(prompt, options) -> {text, citations[], modelId}`. Gemini first; add others without touching callers.
- Scheduler: token buckets per provider and model for RPM and a daily counter for RPD (resets midnight Pacific); jobs deferred, never dropped; separate handling of RPM vs RPD errors.
- Cache key: `hash(normalized prompt) + engine + modelId + ISO week`. Cache hit costs zero quota.
- Extractor: deterministic first (name and alias matching, URL parsing), small-model fallback for sentiment or ambiguous cases.
- Metrics per prompt: mention rate, recommendation rate, citation rate, first-mention position distribution, competitor share, each with Wilson interval and `n`.
- Drift test: generate 10 paraphrases at varying semantic distance, run each, plot rate vs distance. Report a robustness score. Run on demand and on BYO keys by default because it is expensive.
- Experiment mode: store change date; compare pre and post windows; show effect with interval; refuse to claim causation, show "consistent with" language.
- Source Stack: aggregate cited domains and URLs across runs, classify (forum, review site, publisher, docs, social), mark earnable.
- Wrong-facts detector: compare extracted claims about the site with a user-maintained fact sheet.

## BYO key
User pastes a key; encrypt at rest; run only that user's jobs through it; show their remaining quota; never share cache entries made with a private prompt.
