# Feature Matrix & The "Why" Analysis

**Date Accessed:** 2026-12-05  
**Evidence Levels:** `O` = Observed, `R` = Reported, `I` = Inferred, `U` = Unverified.

---

## Part A: Feature Inventory & The 7 "Why" Questions

### 1. Tracking & Measurement (Mentioned, Recommended, Cited, Sample Size)
1. **Job-to-be-done:** Tells founders and marketers whether AI engines know they exist, endorse them, or link to them `[Inferred]`.
2. **Why competitors built it:** Buyers needed a replacement for Google rank tracking as zero-click AI answers grew `[Reported]`.
3. **Why users value/distrust it:** Users value share-of-voice trends, but complain on Reddit that single-run scores fluctuate wildly ("noise") `[Reported]`.
4. **Why implemented this way:** Running 1 prompt once per day (`Prompts × Models × Days`) keeps API/scraping costs predictable; multi-run statistical panels (like Evertune) are expensive `[Inferred]`.
5. **Best / Worst:** **Peec AI** & **Ahrefs Brand Radar** clearly separate mentions vs. citations `[Reported]`; **Evertune** leads on panel rigor `[Reported]`; generic single-number "AI Rank" trackers perform worst `[Inferred]`.
6. **Classification:** **Table stakes** (multi-metric split is a **differentiator**; confidence intervals are a **major differentiator**) `[Inferred]`.
7. **If omitted / built better:** Omitting tracking leaves no ongoing product; building it with **separated Mentioned/Recommended/Cited + Wilson confidence intervals** directly fixes the #1 trust complaint `[Inferred]`.

### 2. Engines Covered
1. **Job-to-be-done:** Ensures brands aren't blind to the assistant their specific buyers use (e.g., devs on Claude, researchers on Perplexity, consumers on ChatGPT/Google AI Overviews) `[Inferred]`.
2. **Why competitors built it:** Engine fragmentation—no single LLM owns 100% of search `[Reported]`.
3. **Why users value it:** Agencies need broad coverage for clients, though solo users mostly care about ChatGPT, Google AI Overviews, and Perplexity `[Reported]`.
4. **Why implemented this way:** Competitors gate extra models (Claude, Gemini, Grok) to higher tiers because each engine multiplies API/browser-scraping cost `[Inferred]`. **Rankscale** breaks this pattern by giving all 17+ engines via variable credit burn `[Reported]`.
5. **Best / Worst:** **Rankscale** (no engine gating) and **Peec AI** Enterprise (26+ models) lead on breadth `[Reported]`; **ZipTie** prioritizes depth/accuracy on the top 3 via real browsers `[Reported]`.
6. **Classification:** **Table stakes** for core 3–4 engines; 15+ niche engines is **hype for lean users** `[Inferred]`.
7. **If omitted / built better:** Never claim to track engines we don't query; support Gemini free-tier + BYOK honestly and label every metric with its exact engine `[Inferred]`.

### 3. Prompt Management & Discovery
1. **Job-to-be-done:** Translates SEO keywords into natural buyer questions (`"best X for Y"`) `[Reported]`.
2. **Why competitors built it:** New users don't know what prompts to track during onboarding `[Inferred]`.
3. **Why users value it:** Saves setup time; **Profound's Prompt Volumes** is prized because users want real demand signals rather than guessed prompts `[Reported]`.
4. **Why implemented this way:** Most tools use an LLM to auto-suggest 10–50 prompts from a URL (cheap), while only Profound/Ahrefs have clickstream/conversation datasets `[Reported]`.
5. **Best / Worst:** **Profound** (Prompt Volumes) & **Ahrefs** (search-backed prompts) lead `[Reported]`; rigid templates that ignore prompt wording drift are weakest `[Inferred]`.
6. **Classification:** Auto-suggested editable prompts = **table stakes**; **Prompt Drift Testing** = **differentiator** `[Inferred]`.
7. **If omitted / built better:** Without prompt suggestions, onboarding stalls; adding an optional **drift test** (10 paraphrases on BYOK) exposes fragile visibility `[Inferred]`.

### 4. Citations, Sources & "Why Not Me?"
1. **Job-to-be-done:** Shows *which* third-party pages (Reddit, G2, docs, blogs) the AI read to form its answer `[Reported]`.
2. **Why competitors built it:** RAG models cite external authority; PR/SEO teams need outreach targets `[Reported]`.
3. **Why users value it:** One of the highest-ROI actionable views—users can actually go get listed on a cited comparison page or Reddit thread `[Reported]`.
4. **Why implemented this way:** Extracting URLs from grounded search responses (Perplexity, ChatGPT Search, AI Overviews) and grouping by domain `[Reported]`.
5. **Best / Worst:** **Profound**, **Peec AI** (owned vs. earned split), and **AthenaHQ** (ACE) do this best `[Reported]`.
6. **Classification:** **Table stakes** for GEO; labeling sources as **earnable vs. not** ("Source Stack map") is a **differentiator** `[Inferred]`.
7. **If omitted / built better:** Without source attribution, users don't know where to build off-page authority `[Inferred]`.

### 5. Sentiment & Wrong-Facts / Hallucination Detection
1. **Job-to-be-done:** Detects when AI misstates pricing, features, or frames the brand negatively `[Reported]`.
2. **Why competitors built it:** CMOs worry about brand reputation and wrong pricing in AI answers `[Reported]`.
3. **Why users value it:** Sentiment scores alone feel vague, but catching a **wrong pricing/feature claim** is immediately actionable `[Inferred]`.
4. **Why implemented this way:** LLM classifier tags responses Positive/Neutral/Negative; **AthenaHQ (The Oracle)** compares answers against a user-entered fact sheet `[Reported]`.
5. **Best / Worst:** **AthenaHQ** (fact-checking against brand knowledge base) leads `[Reported]`; generic pie charts of "72% Neutral" are low value `[Inferred]`.
6. **Classification:** Generic sentiment gauge = **hype**; **Wrong-Facts Detector** = **differentiator** `[Inferred]`.
7. **If omitted / built better:** Skip noisy sentiment gauges at launch; build a simple fact-sheet vs. AI-claim checker later `[Inferred]`.

### 6. Competitor Benchmarking
1. **Job-to-be-done:** Shows who wins the recommendation when the user's brand loses `[Reported]`.
2. **Why competitors built it:** Visibility percentages mean nothing without category context `[Inferred]`.
3. **Why users value it:** High—founders immediately want to see themselves next to 2–3 direct rivals `[Reported]`.
4. **Why implemented this way:** Running the same prompt set and counting competitor brand mentions in the stored answers (zero extra LLM cost!) `[Inferred]`.
5. **Best / Worst:** **Peec AI** and **Profound** show clean Share-of-Voice comparisons `[Reported]`.
6. **Classification:** **Table stakes** `[Inferred]`.
7. **If omitted / built better:** Must include 3–5 competitors from onboarding; pair with *"what the winner has that you don't"* `[Inferred]`.

### 7. Content Optimization & Technical Crawler Checks (`robots.txt`, `llms.txt`, Schema)
1. **Job-to-be-done:** Tells the user *why* AI crawlers skip or misread their site and gives them the exact fix `[Reported]`.
2. **Why competitors built it:** Direct response to the "thermometer, not a heater" complaint `[Reported]`.
3. **Why users value it:** Huge value when it produces **concrete snippets** (`llms.txt`, JSON-LD, `robots.txt` rules); low value when it generates generic blog spam `[Inferred]`.
4. **Why implemented this way:** Static HTML/`robots.txt` parsing costs ~$0 (Semrush AI Audit, Otterly GEO Audit) `[Inferred]`; **Scrunch AXP** goes further with dynamic bot-only pages (Enterprise) `[Reported]`.
5. **Best / Worst:** **Semrush AI Site Audit** & **Scrunch** lead technically `[Reported]`; **Gauge/Writesonic** focus on full article generation `[Reported]`.
6. **Classification:** Static crawler + schema check + concrete fix snippets = **table stakes / Phase 0 wedge** `[Inferred]`.
7. **If omitted / built better:** Leaving this out makes Citeline just another passive tracker; building it **free without signup** is our strongest acquisition engine `[Inferred]`.

### 8. Reporting, Exports, API/MCP & Attribution
1. **Job-to-be-done:** Shares progress with clients/teammates and ties AI visibility to traffic `[Reported]`.
2. **Why competitors built it:** Agencies need shareable links/PDFs; technical teams want API/MCP access; CMOs demand ROI `[Reported]`.
3. **Why users value it:** **CSV/JSON export** and **shareable score cards** are heavily used `[Reported]`; full GA4/GSC revenue attribution is requested often, though hard to prove cleanly `[Reported]`.
4. **Why implemented this way:** Shareable read-only links (Rankscale), Looker connectors (Peec, Otterly), MCP servers (Peec, Otterly, Goodie, Gauge), server-log/referrer scripts (Profound, Scrunch, Otterly) `[Reported]`.
5. **Best / Worst:** **Peec AI** (MCP + Looker + unlimited seats) & **Rankscale** (no-login share links) `[Reported]`.
6. **Classification:** Shareable report + CSV/JSON export = **table stakes**; MCP & referral snippet = **later differentiator** `[Inferred]`.
7. **If omitted / built better:** Ship shareable score card + CSV/JSON at launch; add lightweight AI-referrer snippet (`chatgpt.com`, `perplexity.ai`) in Phase 3 `[Inferred]`.

---

## Part B: Feature Matrix

| Capability | Profound | Peec AI | Otterly.AI | Semrush AI | Ahrefs Radar | Scrunch | AthenaHQ | ZipTie | Writesonic | Rankscale | Goodie |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Multi-Engine Tracking | `R` (10) | `R` (26+) | `R` (6+) | `R` (5–9) | `R` (6+) | `R` (4–9) | `R` (8+) | `R` (3) | `R` (6–10) | `R` (17+) | `R` (5–13) |
| Confidence Intervals / `n` | `U` | `U` | `U` | `U` | `U` | `U` | `U` | `U` | `U` | `U` | `U` |
| Mentioned vs. Cited Split | `R` | `R` | `R` | `R` | `R` | `R` | `R` | `R` | `R` | `R` | `R` |
| Prompt Volume Estimates | `R` | `U` | `R` | `R` | `R` | `U` | `R` | `U` | `R` | `U` | `U` |
| Citation / Source Map | `R` | `R` | `R` | `R` | `R` | `R` | `R` | `R` | `R` | `R` | `R` |
| Crawler / `robots.txt` Audit | `R` | `R` | `R` | `R` | `U` | `R` | `R` | `U` | `R` | `R` | `R` |
| `llms.txt` / Schema Fix Gen | `R` | `R` | `R` | `R` | `U` | `R` (AXP) | `R` | `R` (Briefs) | `R` | `R` | `R` |
| Hallucination / Fact Check | `R` | `U` | `U` | `U` | `U` | `U` | `R` (Oracle) | `U` | `U` | `U` | `U` |
| AI Traffic / Bot Logs | `R` | `R` | `R` | `R` | `U` | `R` | `R` (GA4) | `R` (GSC) | `R` | `U` | `R` (GA4) |
| API / MCP Server | `R` (API) | `R` (Both) | `R` (Both) | `R` (API) | `U` | `R` (API) | `R` (API) | `U` | `U` | `R` (API) | `R` (Both) |
| Free Public Entry Tool | `R` (7d trial) | `U` | `U` | `U` | `R` (Checker) | `R` (7d trial) | `R` (300 cr) | `R` (14d trial) | `R` (7d trial) | `U` | `R` (7d trial) |

*(Note: `U` indicates the feature was not observed/verified in public documentation accessed 2026-12-05, not necessarily absent behind enterprise demos.)*

---

## Part C: Table Stakes vs. Hype & User Complaints

### Table Stakes (Cannot Launch Without)
1. **Free, fast URL Audit** with transparent `0–100` rubric (Phase 0).
2. **AI crawler check** (`robots.txt` for `GPTBot`, `OAI-SearchBot`, `ClaudeBot`, `PerplexityBot`, `Google-Extended`).
3. **Structured data & `llms.txt` check + copy-paste fix snippets**.
4. **Separated Mentioned / Recommended / Cited** metrics (Phase 1+ monitoring).
5. **Competitor benchmarking** (side-by-side share of mentions/citations).
6. **Source / Citation URL list** (where AI pulls answers from).
7. **Shareable score card + CSV/JSON export**.

### Hype or Low Value (Avoid Early)
1. **20+ obscure AI engines** when users only care about top 3–4.
2. **Generic Positive/Neutral/Negative pie charts** without showing actual false claims.
3. **Auto-publishing AI-generated blog spam** (creates "information gain" homogenization).
4. **Opaque "credit" systems** where different models burn 0.25–4 credits unpredictably.

### Recurring User Complaints (Ranked)
1. **High price walls & add-on fatigue** ($99–$599/mo+ locks out indie founders, students, and small sites) `[Reported]`.
2. **Prompt volatility / single-run noise** (answers change every run; no confidence bands) `[Reported]`.
3. **"Thermometer, not a heater"** (dashboards show drops without concrete HTML/schema/source fixes) `[Reported]`.
4. **Zero-click attribution gap** (hard to connect AI mentions to real traffic/signups) `[Reported]`.
5. **Legacy SEO cockpit bloat** (200 tabs of traditional SEO clutter) `[Reported]`.

---

## Part D: Pricing & Packaging Analysis
- **Why competitors price at $95–$599/mo:** Headless browser scraping + daily multi-engine LLM queries have non-trivial unit costs, and VC-backed players (Profound, Scrunch, AthenaHQ) target enterprise budgets `[Inferred]`.
- **Where a free tier is credible:**
  - **Static AI Readiness Audit (`robots.txt`, HTML rendering, JSON-LD, `llms.txt`, answer-readiness):** Costs ~$0 (CPU + HTTP fetch) and delivers real, verifiable value with zero LLM burn.
  - **Hosted sampling:** Tightly capped with an honest **"free checks left today / resets at midnight Pacific"** counter + **BYOK** so power users never hit a paywall—just their own Gemini key.
