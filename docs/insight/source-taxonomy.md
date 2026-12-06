# Source Taxonomy & Earnable Rules (`docs/insight/source-taxonomy.md`)

**Version:** `2026-12-06` (`app/sources/domains.json`)

## Classification Precedence
1. User override (`source_overrides`)
2. Owned domain (matches tracked domain/subdomains)
3. Competitor domain (matches user-defined competitors)
4. Registry lookup (`app/sources/domains.json`)
5. Heuristic URL/hostname pattern matching (`docs.`, `/docs`, `wiki`, `forum`, `review`)
6. Fallback `other`

## Provenance Tracking
Every citation carries explicit provenance (`api-grounded`, `model-knowledge`, or `user-pasted`) and aggregates counts into `provenance_mix`.

## Earnable & Ethics Rules (`.agents/rules/ethics-no-astroturf.md`)
- **`forum` / `review` / `editorial` / `social` / `marketplace`:** `earnable = true` with legitimate, non-spam guidance (disclose affiliation, follow community self-promotion rules, never fabricate reviews).
- **`owned`:** `earnable = false` -> fix directly on your own site.
- **`competitor`:** `earnable = false` -> study structure via Compare and improve your own matching page.
- **`docs` / Wikipedia (`wikipedia.org`):** `earnable = false` -> follow WP:COI and documentation guidelines; never self-promote or edit third-party reference pages deceptively.
