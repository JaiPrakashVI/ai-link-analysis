# Prompt 4 UI & Workflow Reference Study (`docs/insight/references-p4.md`)

**Date:** 2026-12-06 (public docs/pages only; no assets copied)

1. **Source Classification (`Peec AI`, `Promptwatch`, `Ahrefs Brand Radar`):**
   - Citeline adds transparent classification rules + user overrides + strict anti-spam `"Earnable"` reasoning (never automated outreach or astroturfing) and explicit provenance (`api-grounded`, `model-knowledge`, `user-pasted`).
2. **Side-by-Side Comparison (`Surfer`, `GitHub PR diff`):**
   - Plain-language structural comparison (`"They have a pricing table; you do not"`) framed strictly as **hypotheses** (we cannot inspect hidden LLM retrieval weights).
3. **Wrong-Facts Detector (`ZipTie`):**
   - Fact sheet + `rapidfuzz` deterministic mismatch checks (`Possible contradiction`, `Unverified claim`, `Matches`) with dismiss/confirm actions and official-site correction guidance only.
4. **Fix Queue & Chart Markers (`Linear`, `PostHog`, `Writesonic`):**
   - Transparent formula (`severity * breadth / effort`) with no black-box score; shipped fixes drop clustered/keyboard-accessible markers on the Overview trend chart and unlock honest before/after Experiment comparisons.
5. **Cookieless Referral Analytics (`Plausible`):**
   - Referrer breakdown + top landing pages + platform install instructions + verify-install check, under 2 KB gzipped, zero cookies, GPC/DNT honored, honest lower-bound copy (*"At least this many visits..."*).
