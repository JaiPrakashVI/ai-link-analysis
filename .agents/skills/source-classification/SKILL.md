---
name: source-classification
description: Domain taxonomy, versioned data-file maintenance, user override rules, and earnable logic for Citeline's Source Stack.
---
# Source Classification
- **Taxonomy Categories:** `owned`, `competitor`, `forum`, `review`, `editorial`, `docs`, `social`, `marketplace`, `other`.
- **Classification Precedence:**
  1. User-persisted override (`source_overrides`)
  2. Owned domain (matches user's domain/subdomains)
  3. Competitor domain (matches user-defined competitor domains)
  4. Exact match from versioned `app/sources/domains.json` (with `last_verified` date)
  5. Heuristic URL/domain signals (`docs.`, `/docs`, `reddit.com`, `news.ycombinator`, `wikipedia.org`, etc.)
  6. Fallback `other`.
- **Earnable Rules (always shown in UI):**
  - `forum`, `review`, `editorial` -> `Earnable` (genuine participation, product listing, or editorial pitch following community rules).
  - `owned` -> `Fix on your site`.
  - `competitor` -> `Not earnable` (study structure on your own pages instead).
  - `docs` / encyclopedic reference (`wikipedia.org`) -> `Reference only` ("Follow their rules; do not self-promote").
