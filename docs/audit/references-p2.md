# Reference Study: Free Audit & Grading UI Patterns (`docs/audit/references-p2.md`)

**Date:** 2026-12-06  
**Note:** Patterns documented in words from public pages; no assets, copy, or layouts are copied.

## 1. Best-in-Class Audit Report UIs
- **Google PageSpeed Insights / Lighthouse:** Separates overall category gauges from expandable diagnostic rows, explicitly marking **Not Applicable / Not Measured** rather than faking zeros. *Adopted:* 4 honest states (`pass`, `warn`, `fail`, `not-measured`).
- **Mozilla HTTP Observatory & Qualys SSL Labs:** Transparent letter/numeric rubric showing exact point deductions per check so users understand *why* they got an 82 instead of a black-box number. *Adopted:* Visible rubric table + exact point weights in `docs/audit/rubric.md` and UI drawer.
- **Google Rich Results Test / Schema Validator:** Shows exact detected `@type` items alongside missing required/recommended properties rather than a generic "Schema Missing" warning. *Adopted:* Per-type JSON-LD field checks.

## 2. Single-Input Landing & Instant Flows
- **Plausible.io / Linear / Vercel / Resend:** Calm single-input or focused hero with generous breathing room, crisp hairline borders, and a clear explanation of what happens next before asking for an account. *Adopted:* Zero-signup landing URL bar + 3-step explanation + honest Render cold-start indicator.

## 3. Free Competitor GEO/AEO Graders (Match / Skip / Improve)
- **Match:** Free zero-signup readiness audit (like Ahrefs AI Checker / Knowatoa console), `robots.txt` AI bot checker (Semrush AI Audit / Otterly), schema & `llms.txt` generator (Goodie / Writesonic free utilities), shareable score card.
- **Skip (Later / Paid):** Server-log bot analytics (Profound/Scrunch), edge HTML rewriting (Scrunch AXP), live multi-engine tracking (Prompt 3+).
- **Improve:**
  1. Never shame site owners for blocking training bots (`GPTBot`, `ClaudeBot`) while allowing search bots (`OAI-SearchBot`, `PerplexityBot`).
  2. State honestly that `llms.txt` is an emerging convention with unproven ranking impact.
  3. Generate fixes from a **"Your facts"** form with explicit `TODO`s—never fabricate brand claims.
