# Synthesis & Reboot Recommendations for Citeline

**Date:** 2026-12-05  
**Target Segment:** Indie founders, small-site owners, creators, and students (donation-supported via Buy Me a Coffee; FastAPI on Render + Vercel + Supabase Auth/Postgres + Neon fallback).

---

## 1. Stress-Testing Our Planned Differentiators

| Planned Differentiator | Status vs. Market | Evidence & Reasoning | Confidence |
| :--- | :--- | :--- | :---: |
| **Confidence bands & sample size `n`** | **Validated — White Space** | Reddit (`r/seo`, `r/aeo`) complains single-run scores are noise `[Reported]`. Only Evertune uses statistical panels (Enterprise-only) `[Reported]`. Nobody gives indie users Wilson intervals `[Inferred]`. | **High** |
| **Mentioned / Recommended / Cited split** | **Validated — Table Stakes / Parity** | Peec AI, Ahrefs Brand Radar, and Profound separate mentions vs. citations `[Reported]`. Must-have to be credible; adding **Recommended** as a middle tier sharpens it `[Inferred]`. | **High** |
| **Prompt Drift Test (10 rewrites)** | **Validated — Differentiator** | Most tools track fixed static prompts or query fan-out (Profound) `[Reported]`, not robustness across wording drift. *Caveat:* expensive on free quota, so keep BYOK-only `[Inferred]`. | **Medium-High** |
| **"Why not me?" explainer** | **Validated — High Value** | Directly answers the *"thermometer, not a heater"* complaint `[Reported]`. Peec AI splits owned/earned actions `[Reported]`, but per-lost-prompt winner diffs are still rare for SMBs `[Inferred]`. | **High** |
| **Wrong-facts detector** | **Already Built (Enterprise)** | AthenaHQ (*The Oracle*) already ships this at $295+/mo `[Reported]`. White space exists only for a lightweight free/BYOK version `[Inferred]`. | **Medium** |
| **Source Stack map (earnable vs. not)** | **Partially Built** | Profound, Peec AI, and AthenaHQ show cited domains `[Reported]`, but explicitly tagging sources as *earnable* (Reddit, G2, directories) vs. *non-earnable* is actionable for solo founders `[Inferred]`. | **High** |
| **AI crawler access check (`robots.txt`)** | **Already Built — Table Stakes** | Semrush AI Site Audit, Peec AI, Scrunch, and Otterly check `GPTBot`/`ClaudeBot`/`PerplexityBot` `[Reported]`. Must have at Phase 0 because it costs $0 `[Inferred]`. | **High** |
| **Agent-readable layer (`llms.txt`, JSON-LD, Q&A)** | **Partially Built — Phase 0 Wedge** | Scrunch AXP ($250–Enterprise) serves bot pages dynamically `[Reported]`; Semrush flags missing `llms.txt` `[Reported]`. Giving free copy-paste templates without signup wins founders `[Inferred]`. | **High** |
| **Experiment mode (before/after)** | **Validated — Later** | Semrush Site Audit tracks crawl progress `[Reported]`, but GEO before/after significance reads are rare `[Inferred]`. Needs historical DB first (Phase 3) `[Inferred]`. | **Medium** |
| **Referral attribution** | **Already Built (Enterprise/Paid)** | Profound, Scrunch, Otterly ($189+), and Goodie track AI bot/referral traffic `[Reported]`. High demand, but requires JS snippet + analytics storage `[Inferred]`. | **Medium** |
| **Free AI Readiness Audit (no signup)** | **Validated — Strongest Wedge** | Ahrefs has a basic checker and Knowatoa a free console `[Reported]`, but nobody pairs a **rubric-transparent static audit + concrete fix generator** at zero cost `[Inferred]`. | **High** |

---

## 2. True White Space (And Why Nobody Serves It)

1. **Honest, free-to-start GEO for indie founders, creators, and students:** Vendors avoid this segment because multi-engine daily prompt runs cost real money, so they set $95–$599/mo floors `[Inferred]`. Citeline solves this by leading with **$0 static audits**, **shared weekly cache**, a **visible daily cap**, and **BYOK**.
2. **Statistical honesty on small budgets:** Enterprise vendors hide uncertainty behind sleek single-number scores (`74% Visibility`) because confidence intervals look "less magical" in sales decks `[Inferred]`. Plain-language ranges (`Recommended in 6/10 runs`) build lasting practitioner trust `[Inferred]`.

---

## 3. Five Navigation & Layout Principles to Adopt

1. **One Screen, One Main Question (Plausible principle):** Every view must answer a single question in ≤5 seconds before offering secondary drilldowns `[Observed]`.
2. **Max 5 Top-Level Nav Items (Peec AI / Anti-Semrush):** Cap primary navigation at 5 items so lean users never face 200-tab cockpit fatigue `[Inferred]`.
3. **Split-Pane Master-Detail for Diagnostics & Prompts (Linear principle):** Keep the list on the left and the quoted answer / fix diff on the right to eliminate tab-switching `[Observed]`.
4. **Progressive Disclosure Over Card Grids (Plausible + Editorial Instrument):** Show 1 headline metric + trend + top 3 actions on Overview; tuck model IDs, sample sizes, and formulas into a `"How was this measured?"` drawer `[Inferred]`.
5. **Visible Quota & Non-Intrusive Support:** Keep `"X free checks left today · resets midnight PT"` visible in the header/utility bar so limits feel fair and predictable `[Inferred]`.

---

## 4. Five Category Mistakes to Avoid

1. **Acting as a "thermometer, not a heater":** Showing a low score without giving the exact `robots.txt`, JSON-LD, or `llms.txt` fix `[Reported]`.
2. **Opaque credit math:** Charging 0.25 credits for one model and 4 credits for another (Rankscale/Otterly) confuses users `[Reported]`; use clear run counts + BYOK.
3. **False precision without sample size:** Printing `AI Rank #2` from a single stochastic run destroys credibility `[Reported]`.
4. **Enterprise jargon & AI-slop UI:** Avoid sparkle icons, purple gradients, and bloated CMO buzzwords for indie/student users `[Inferred]`.
5. **Gating first value behind signup/sales calls:** Requiring an account before showing a single readiness finding kills conversion `[Inferred]`.

---

## 5. Proposed Top-Level Navigation (5 Items Max)

| Nav Item | Single Main Question It Answers | Research Justification |
| :--- | :--- | :--- |
| **1. Overview** | *"How visible and AI-ready is my site right now, and what are my top 3 actions?"* | Plausible-style top-to-bottom pulse (`Headline metric + band → Top 3 fixes`) `[Observed/Inferred]`. |
| **2. Prompts** | *"Which buyer questions mention, recommend, or cite me vs. competitors?"* | Core workflow in Peec AI & Otterly; separates Mentioned/Recommended/Cited + drift test `[Reported]`. |
| **3. Sources** | *"Which third-party sites and pages do AI engines cite instead of—or alongside—me?"* | Source Stack map (owned vs. earned, like Peec AI) + earnable tags `[Reported/Inferred]`. |
| **4. Fix** | *"What exact code, schema, `llms.txt`, or copy change should I ship next?"* | Closes the insight-to-action gap (ZipTie briefs / Goodie Action Queue) `[Reported]`. |
| **5. Reports** | *"How do I share or export what changed and how it was measured?"* | Agency/founder staple (Rankscale share links, CSV/JSON, weekly digest) `[Reported]`. |

*(Settings—including BYOK key management and Buy Me a Coffee—live cleanly in the profile menu, plus a subtle Buy Me a Coffee link after completed audit / score card value moments.)*

---

## 6. Three-Tier Prioritized Feature Roadmap

### Tier 1: Must Have at Launch (Phase 0 + Phase 1 Core)
| Feature | Why | Effort | Fits Zero-Cost Constraint? |
| :--- | :--- | :---: | :--- |
| **Free Static AI Readiness Audit (no signup)** | Zero-LLM-cost acquisition wedge; checks `robots.txt` (AI bots), HTML vs. JS rendering, JSON-LD, `llms.txt`, headings, canonical, HTTPS. | **M** | **Yes** (~$0, CPU + HTTP fetch) |
| **Visible Rubric + Shareable Score Card** | Builds instant trust and organic sharing; pairs with respectful Buy Me a Coffee link. | **S** | **Yes** (~$0) |
| **Deterministic Fix Generator (`llms.txt`, JSON-LD, `robots.txt`)** | Solves "thermometer vs. heater" immediately with copy-paste snippets. | **M** | **Yes** (~$0) |
| **Supabase Auth + Postgres (+ Keep-Alive)** | Persists user sites, prompts, and encrypted BYOK keys; keep-alive prevents 7-day pause. | **M** | **Yes** (50k MAU / 500 MB free) |
| **BYOK + Visible Daily Quota Counter** | Lets users run live multi-sample Gemini prompt tests without exhausting hosted free quota. | **S** | **Yes** (user's Gemini quota) |
| **Mentioned / Recommended / Cited + Wilson Bands** | Core measurement differentiator on Prompts view. | **M** | **Yes** (bounded by BYOK + cache) |

### Tier 2: Next (Phase 2 — Capped Hosted Monitoring)
| Feature | Why | Effort | Fits Zero-Cost Constraint? |
| :--- | :--- | :---: | :--- |
| **Shared Niche Prompt Cache + Scheduler** | Reuses `(prompt_hash, engine, model, week)` to stretch free Gemini RPD across users. | **M** | **Yes** (reduces LLM calls) |
| **Source Stack Map (Earnable vs. Not)** | Turns cited URLs into concrete outreach targets (Reddit, G2, docs). | **M** | **Yes** (regex/domain classifier) |
| **"Why Not Me?" Winner Diff** | Compares user page vs. cited winner to explain exact content/entity gaps. | **M** | **Yes** (static DOM diff + optional 1 LLM call) |
| **Weekly Digest Email + CSV/JSON Export** | Retains indie/small-site users without requiring daily logins. | **S** | **Yes** (within free email tier caps) |

### Tier 3: Later (Phase 3–4 — Action & Attribution)
| Feature | Why | Effort | Fits Zero-Cost Constraint? |
| :--- | :--- | :---: | :--- |
| **Prompt Drift Test (10 paraphrases)** | Exposes fragile visibility; too quota-heavy for hosted free tier (run on BYOK). | **M** | **BYOK-only** |
| **Wrong-Facts Detector (Fact Sheet vs. AI)** | Competes with AthenaHQ's *Oracle* for catching outdated pricing/claims. | **M** | **BYOK / quota-gated** |
| **Experiment Mode (Before/After)** | Tracks whether shipped fixes correlate with citation lift. | **L** | **Yes** (DB storage only) |
| **AI Referral Snippet + MCP Server** | Connects `chatgpt.com`/`perplexity.ai` referrers and exposes data to AI assistants. | **L** | **Yes** (lightweight script/endpoint) |

---

## 7. Open Questions & Risks
1. **Vercel Hobby & Donation Boundary:** Verify whether a Buy Me a Coffee link on Vercel Hobby stays cleanly within Vercel's non-commercial hobby policy, and keep Cloudflare Pages ready as the immediate migration path if traffic/monetization grows `[Inferred]`.
2. **Render Free-Tier Cold Starts (30–60s):** First-time landing visitors hitting a sleeping Render backend may think the audit is broken; needs a fast optimistic UI or edge-cached static check `[Inferred]`.
3. **Buy Me a Coffee India Friction:** BMC lacks UPI checkout for Indian supporters (cards/PayPal only) and requires Stripe Connect in India `[Reported]`.
4. **Additional Research Needed:** Direct hands-on walkthroughs (free trials) of **Peec AI**, **Otterly.AI**, and **Rankscale** to inspect exact mobile table collapse behavior and chart-drawer micro-copy `[Unverified]`.
