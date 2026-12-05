---
name: fix-generator
description: Generating concrete fixes (schema, FAQ blocks, llms.txt, rewritten sections, outreach briefs) from audit and monitoring findings. Use when building the Fix tab, drafts, diffs or export.
---
# Fix generator
- Each finding maps to a fix template: missing `FAQPage` schema -> generated JSON-LD; blocked bot -> `robots.txt` snippet; no answer-first paragraph -> rewritten intro draft; missing entity links -> `sameAs` block; lost prompt -> content brief citing the sources AI used.
- Output formats: copy-paste snippet, unified diff, and CMS-ready HTML or markdown. GitHub PR integration is a later phase.
- Templates first (free, deterministic). LLM drafting is optional, quota-gated, and always shows the draft for human review.
- Never fabricate facts about the site. Drafts use only user-supplied facts and mark gaps as TODO.
- Every fix has: plain-language "why it matters", evidence, effort (`S`/`M`/`L`), expected effect labelled as hypothesis, and a way to mark done so experiment mode can track it.
