# UI & UX Teardown: Information Architecture, Workflows & Scoring

**Date Accessed:** 2026-12-05  
**Scope:** 11 active GEO competitors + 2 adjacent UI benchmarks (Plausible Analytics, Linear). *(Note: `searchless.app` is omitted from GEO dashboard scoring as it is a browser chat-history extension `[Observed]`.)*

---

## 1. Category-Wide UX Observations (The "Why")

### Information Architecture & Navigation
- **Pure-play GEO tools (Peec AI, Otterly.AI, ZipTie, Rankscale)** organize top-level navigation around **entities of action**: *Overview → Prompts → Citations/Sources → Audits/Actions* `[Reported]`. Why: users think in terms of *"What questions am I winning?"* and *"Which pages do I fix?"*, not database tables `[Inferred]`.
- **Legacy SEO suites (Semrush, Ahrefs, Writesonic)** nest AI visibility inside massive multi-module sidebars `[Reported]`. Why: they protect existing SEO muscle memory, but newcomers suffer high cognitive load and deep click paths `[Inferred]`.

### Onboarding & Time to First Value
- **High-friction norm:** Almost every GEO tool (Profound, Peec AI, Scrunch, Goodie, Writesonic) gates value behind account creation or a sales demo, followed by multi-step prompt setup `[Reported]`.
- **Exception:** **Ahrefs AI Visibility Checker** and **Knowatoa** let users run a quick check before paying `[Reported]`, and **Ahrefs Brand Radar's pre-collected Index** avoids waiting for fresh prompt runs `[Reported]`.

### Home / Overview Screen
- **Profound, Peec AI, Otterly.AI:** Anchor on a **Visibility / Share of Voice %** time-series chart paired with a competitor comparison bar and platform breakdown `[Reported]`.
- **Plausible (Adjacent Benchmark):** Proves a single vertical screen with 1 headline trend + clickable KPIs + inline-bar tables answers *"How am I doing?"* in <5 seconds `[Observed]`.

### How They Handle Uncertainty, Confidence & Sample Size
- **Category-wide failure:** Most tools display crisp single-point percentages (e.g., `64% Visibility`) or `Rank #2` without confidence intervals or run counts `[Reported]`. Only **Evertune** (panel-based) and **Peec AI** (explicit `Prompts × Models × Days` formula) surface sampling mechanics `[Reported]`, while none visibly render Wilson confidence bands on every metric `[Unverified]`.

### Insight-to-Action Distance
- **Passive trackers (Ahrefs Brand Radar, Rankscale basic):** 3–5+ steps (see drop → inspect prompt → export URL → figure out fix externally) `[Inferred]`.
- **Closed-loop platforms (Goodie Action Queue, Scrunch AXP, Otterly Recommendations, ZipTie Briefs):** 1–2 clicks from visibility gap to a page-level brief or draft `[Reported]`.

### Visual Language & "AI Slop" Risk
- **Credible:** **Peec AI**, **Plausible**, and **Linear** rely on restrained light/neutral palettes, clean typography, hairline borders, and high data-ink ratios `[Observed/Reported]`.
- **Cluttered / Heavy:** **Writesonic** (blending writing + SEO + GEO) and **Semrush** (200-tab legacy cockpit) suffer visual density overload `[Reported/Inferred]`.

### Accessibility & Responsiveness
- Dense multi-column prompt tables across GEO tools frequently struggle on mobile screens unless collapsed into stacked cards; exact WCAG AA compliance across third-party apps is `unverified`.

---

## 2. Competitor & Benchmark UX Scorecard (1–5)

*Tests: **Q1** = One-Screen-One-Question (5s clarity), **TTFV** = Time to First Value, **Nav** = Reach any feature in ≤2 clicks, **I2A** = Insight-to-Action distance, **Trust** = Sample/uncertainty transparency, **Load** = Low cognitive load (5 = cleanest).*

| Product | Q1 (5s) | TTFV | Nav (≤2 clicks) | I2A Distance | Trust Signals | Low Cog. Load | One-Line Reason |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Plausible** *(Benchmark)* | **5** | **5** | **5** | 3 | **5** | **5** | Single vertical page with clickable KPIs answers site health in 3 seconds `[Observed]`. |
| **Linear** *(Benchmark)* | **5** | 4 | **5** | **5** | 4 | **5** | Split-pane inspectors and `Cmd+K` eliminate page jumps and visual noise `[Observed]`. |
| **Peec AI** | **4** | 3 | **4** | **4** | 3 | **4** | Cleanest pure-play GEO UI; splits owned/earned actions and shows run formula `[Reported]`. |
| **Otterly.AI** | **4** | **4** | **4** | **4** | 3 | **4** | Accessible workspace switcher and direct monitoring-to-recommendations link `[Reported]`. |
| **Profound** | **4** | 2 | 3 | **4** | 3 | 3 | Rich executive visibility & agent workflows, but enterprise-gated onboarding `[Reported]`. |
| **ZipTie** | **4** | 3 | **4** | **4** | **4** | **4** | Screenshot artifacts of real browser runs build trust; page briefs shorten I2A `[Reported]`. |
| **AthenaHQ** | 3 | 3 | 3 | **4** | **4** | 3 | *The Oracle* fact-checker adds high trust; dual operator/CMO views add complexity `[Reported]`. |
| **Scrunch AI** | 3 | 2 | 3 | **4** | 3 | 3 | Funnel-stage views & AXP bot diff previews are powerful, but technical and gated `[Reported]`. |
| **Goodie** | 3 | 2 | 3 | **4** | 3 | 3 | Multi-dimensional grid + Action Queue is strong, but dense for small teams `[Reported]`. |
| **Ahrefs Brand Radar** | **4** | **4** | 3 | 2 | 3 | 3 | Pre-collected Index gives instant TTFV, but buried inside legacy Ahrefs suite `[Reported]`. |
| **Semrush AI Toolkit** | 3 | 3 | 2 | 3 | 3 | 2 | Side-by-side SERP/AI comparison is useful, but inside a heavy 200-tab UI `[Reported]`. |
| **Writesonic GEO** | 3 | 3 | 2 | **4** | 2 | 2 | Tight content-drafting loop, but cluttered by overlapping writing/SEO tools `[Reported]`. |
| **Rankscale** | 3 | 3 | **4** | 2 | 3 | 3 | Uncluttered tracking and share links, but variable credit math and basic action UX `[Reported]`. |
