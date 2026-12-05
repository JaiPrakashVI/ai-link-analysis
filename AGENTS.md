# Citeline: AI visibility (GEO) platform

Status: knowledge phase. Do not build until the user asks. Always propose a plan and wait.

## What it is
A free, donation-supported web tool (Buy Me a Coffee link only; no paid plans, ads, or affiliate links for now) that shows indie founders, small-site owners, creators, and students how AI answer engines mention, recommend, and cite their site—then tells them in plain language what to fix and gives them ready-to-use snippets to ship the fix. GEO (generative engine optimization) and AEO (answer engine optimization) are buyer labels for the same category.

## Target segment & copy tone
- **Primary users:** Indie founders, small-site owners, creators, and students.
- **Voice:** Plain-language, clear, and practical—no enterprise jargon or bloated buzzwords—while keeping enterprise-grade visual polish and measurement rigor.

## Source of truth: Stack & Design System
- **Runtime stack (stays):** Python FastAPI backend on **Render** (free tier) + React/Vite frontend on **Vercel** (Hobby tier while donation-only), using **Supabase Auth + Supabase Postgres** (with a scheduled keep-alive so the free project does not pause after 7 days of inactivity; **Neon** is the documented fallback).
- **Design system (replaces current 7-tab visual language):** "Editorial instrument" (`design-system.md`): **Instrument Serif** (display), **Geist** (UI), **Geist Mono** (data/code), paper `#F5F2EA`, signal `#E8471C`, and a **5-item nav** (`Overview | Prompts | Sources | Fix | Reports`) replacing the 7 tabs. Treat these tokens as v1, pending competitive-analysis research, which may adjust them.

## Why the market is open (gaps in Profound, Peec AI, Otterly, Semrush AI toolkit, Ahrefs Brand Radar, Scrunch, AthenaHQ, ZipTie, Writesonic GEO and similar)
1. Weak measurement: LLM answers vary run to run. Single-run scores are noise. Few tools show sample size or confidence ranges.
2. One blended number: "mentioned" is treated the same as "recommended" or "cited with URL".
3. Prompt fragility is ignored: visibility can fall by about half when prompt wording drifts far from the tracked phrasing.
4. Monitoring without action: dashboards report gaps but rarely draft or ship the fix.
5. No revenue link: AI citations are not tied to traffic or pipeline.
6. Pricing walls: enterprise-only tiers or cheap tools with few engines. Indie founders, small-site owners, creators, and students are underserved.
7. Brand-level only: per-page and per-product visibility is rare.

## Differentiators (build in this priority order)
Trust layer
- Confidence bands on every metric, e.g. "Recommended in 62% of runs (+/-8, 15 runs)".
- Three separate metrics: Mentioned, Recommended, Cited (with URL).
- Prompt drift test: 10 rewrites of one prompt, shows robustness.
- "Why not me?" explainer per lost prompt: sources used, what the winner has, exact fix.
- Wrong-facts detector: outdated or false claims AI makes about the brand.
GEO layer
- Source Stack map: the Reddit threads, review sites, listicles and docs AI cites in the niche, marked earnable or not.
- AI crawler access check: robots.txt and page access for GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot, Google-Extended, CCBot and others.
- Agent-readable layer generator: llms.txt, JSON-LD schema, answer-first Q&A blocks, markdown versions of key pages.
- Per-page (and later per-product) visibility.
Quota & Donation UX (core product feature)
- Visible **"free checks left today / resets at midnight Pacific"** counter so users always know remaining hosted capacity.
- **Bring-your-own-key (BYOK)** option so users can run deeper prompt tests on their own Gemini quota.
- **Buy Me a Coffee** link placed respectfully after value moments (completed audit, shareable score card) and in the profile menu. No nagging, no popups; donations never unlock features or priority.
Ambitious
- Fix PRs: one-click diff or CMS draft for schema, FAQ, rewritten section.
- Experiment mode: ship a change, compare before/after with a significance read.
- Referral attribution: detect traffic from chatgpt.com, perplexity.ai, gemini, copilot and similar referrers and tie to conversions.
- MCP server so users can query their visibility from an AI assistant.

## Free-launch scope (Phase 0, costs about nothing)
Free AI Readiness Audit (no signup), shareable score card, fix generator (templates), BYO-API-key live prompt tests, tiny capped hosted monitoring only if free quotas hold. See skills.

## Honesty rules (product and marketing)
- With free APIs we measure what those models say, not ChatGPT or Perplexity consumer behaviour. Label every metric with its engine and sample size. Never claim to track an engine we do not query.
- Do not scrape consumer chat interfaces or Google AI Overviews. No terms-of-service violations.
- Report ranges, not false precision.

## Primary user flow (5 nav items)
1. Landing: enter URL, get a free readiness score in under a minute, one concrete finding, no signup.
2. Onboarding (3 steps max): confirm site and competitors; approve about 10 auto-suggested buyer prompts (plain language, editable); pick region and engines. Land on Overview with real data.
3. Navigation: `Overview | Prompts | Sources | Fix | Reports`. Settings (including BYOK and Buy Me a Coffee) in profile menu.
   - Overview: one headline number with confidence band, trend, top 3 plain-language actions this week.
   - Prompts: each prompt with Mentioned/Recommended/Cited, drift test, run history.
   - Sources: Source Stack map.
   - Fix: prioritized action queue, one-click drafts and PRs, experiment results.
   - Reports: shareable link or PDF, weekly email digest.
4. Quality details: command palette (Cmd/Ctrl+K), saved views, audit trail, CSV and JSON export, teaching empty states, a "how was this measured?" drawer on every chart, and the visible daily free-checks counter.
