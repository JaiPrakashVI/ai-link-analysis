# Executive Summary: AI Visibility (GEO / AEO) Competitive Research

**Prepared for:** Citeline UI & Product Reboot  
**Date:** 2026-12-05  
**Scope:** 12 core competitors (Profound, Peec AI, Otterly.AI, Semrush AI Visibility Toolkit, Ahrefs Brand Radar, Scrunch AI, AthenaHQ, ZipTie, Writesonic GEO, Rankscale, Goodie, Searchless), 4 fast-growing newcomers (Gauge, Knowatoa, Evertune, LLMrefs), and 2 adjacent UI benchmarks (Plausible Analytics, Linear).

---

## Key Findings

1. **The market is bifurcated into "enterprise thermometers" and "bloated SEO add-ons."**
   Most standalone GEO tools (Profound, Goodie, AthenaHQ, Scrunch) price at **$250–$999+/mo** `[Reported]` for marketing teams with budgets, while legacy suites (Semrush, Ahrefs) bolt AI tracking onto 200-tab SEO cockpits at **$50–$199+/mo** on top of existing plans `[Reported]`. Indie founders, small-site owners, creators, and students are priced out or overwhelmed.
2. **Monitoring without fixing is the #1 user complaint.**
   Across Reddit (`r/seo`, `r/aeo`) and product reviews `[Reported]`, users describe GEO dashboards as *"thermometers, not heaters"*—they show a score dropped, but fail to explain *which* page block, missing schema, or third-party source caused the omission.
3. **Single-run prompt tracking creates false precision and distrust.**
   Users repeatedly report that running the same prompt 5 times yields different brands `[Reported]`. Yet almost every tool (except enterprise panels like Evertune) displays single-point daily scores without confidence bands or sample sizes (`n`).
4. **Free, zero-signup readiness audits are under-utilized as an entry wedge.**
   Ahrefs offers a lightweight AI Visibility Checker and Knowatoa offers a free AI Search Console `[Reported]`, but almost nobody pairs a **100% free, rubric-transparent static AI Readiness Audit + ready-to-paste fix snippets (`llms.txt`, JSON-LD, `robots.txt`)** with an optional BYOK prompt tester.
5. **The best UIs borrow from Plausible and Linear, not legacy SEO tools.**
   Plausible proves a single-screen vertical flow answers *"How am I doing?"* in 3 seconds `[Observed]`; Linear proves flat hierarchy, split-pane inspectors, and `Cmd+K` eliminate dashboard bloat `[Observed]`.

---

## Top Recommendations for Citeline

- **Keep the 5-item navigation (`Overview | Prompts | Sources | Fix | Reports`)** and enforce **"one screen, one main question"**.
- **Lead with the free, no-signup Static AI Readiness Audit + Fix Generator** (zero LLM cost) so users get immediate, concrete value before creating an account.
- **Make measurement honesty a visible UI primitive:** separate **Mentioned / Recommended / Cited**, show `n` runs and Wilson confidence intervals, and include a `"How was this measured?"` drawer on every chart.
- **Show the daily free-check counter (`resets at midnight Pacific`) + BYOK** upfront instead of hiding behind opaque credit math.
- **Place Buy Me a Coffee respectfully after value moments** (completed audit, exported score card) and in the profile menu—never as a gate or popup.

---

## The 10 Most Important "Why" Insights

1. **Why enterprise GEO tools price at \$250–\$999/mo:** Multi-engine daily prompt sampling (especially headless browser scraping like ZipTie and Gauge) has real per-run compute/API costs, forcing vendors upmarket `[Inferred]`.
2. **Why users distrust single-run visibility scores:** LLMs are stochastic; without sample size (`n`) and confidence intervals, daily score swings look like random noise `[Reported]`.
3. **Why "Mentioned" vs. "Cited" must be separated:** Being named in prose builds recall, but only an inline URL citation drives measurable referral traffic `[Observed]`.
4. **Why most tools fail to turn insight into action:** Generating generic "write better content" advice is easy, whereas mapping a lost prompt to an exact HTML/schema/source gap requires deep DOM + citation-graph work `[Inferred]`.
5. **Why `robots.txt` + `llms.txt` checks are exploding in 2025–2026:** Technical SEO teams need to know whether they accidentally blocked `OAI-SearchBot` or `PerplexityBot` while trying to block training scrapers `[Reported]`.
6. **Why Semrush and Ahrefs bolt AI onto existing UIs:** Integrating into familiar workflows reduces churn for existing subscribers, even though it creates high cognitive load for newcomers `[Inferred]`.
7. **Why Peec AI and Otterly.AI win SMB/agency praise:** They strip out legacy SEO clutter and focus on clean prompt setup, clear share-of-voice charts, and direct workspace switching `[Reported]`.
8. **Why credit-based pricing confuses buyers:** When 1 credit means 1 engine-run on some models and 4 credits on others (e.g., Rankscale, Otterly), users cannot predict monthly spend `[Reported]`.
9. **Why Plausible-style vertical flow beats multi-card grids:** Placing one headline metric + trend at the top and drilldown tables below lets users scan performance in under 5 seconds `[Observed]`.
10. **Why a free static audit + BYOK is Citeline's strongest wedge:** It delivers immediate, honest utility at near-zero hosting cost while respecting Gemini free-tier RPD/RPM limits `[Inferred]`.
