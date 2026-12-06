# Prompt Drift Test (`docs/insight/drift-test.md`)

`app/insight/drift.py` generates 5 graded paraphrases (`L1` minor wording -> `L5` long conversational) deterministically, previews the exact quota cost (`"About N checks; you have M hosted checks left today"`), requires explicit user confirmation (`confirm=true`), and scores per-level mention rate with Wilson 95% bounds. Never presented as a ranking.
