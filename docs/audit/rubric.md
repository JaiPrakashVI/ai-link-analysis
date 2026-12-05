# Citeline Static AI Readiness Rubric (`docs/audit/rubric.md`)

**Rubric Version:** `v1.0`  
**Important Disclaimer:** This score (`0–100`) measures **technical and structural AI & search readiness** (whether crawlers can reach, parse, and understand your pages). It is **not** a prediction of AI rankings or guaranteed citations.

---

## Category Weights (Total = 100 Points)

| Category | Weight | What It Measures |
| :--- | :---: | :--- |
| **1. AI Crawler Access (`robots.txt`)** | **20 pts** | Whether AI search bots (`OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot`, `Googlebot`, `Applebot`) are allowed. Blocking training bots (`GPTBot`, `ClaudeBot`, `Google-Extended`, `CCBot`) does **not** deduct points. |
| **2. Raw HTML Visibility (Heuristic)** | **15 pts** | Heuristic check for extractable text in raw HTML (`>= 600` chars), absence of empty SPA-only root markers, and `<noscript>` fallback. *(No headless browser used.)* |
| **3. Structured Data (JSON-LD / Microdata)** | **20 pts** | Presence and required-field completeness of `Organization`, `WebSite`, `Product`, `Article`, or `FAQPage` schemas. |
| **4. Answer-Readiness (Heuristic)** | **15 pts** | Question-style headings, concise answer-first paragraphs, lists/tables, visible dates, and named authors. |
| **5. Entity Clarity** | **15 pts** | Consistent brand name across `<title>`, `<h1>`, and schema, plus `About`/`Contact` links and `sameAs` social profiles. |
| **6. Basics & Indexability** | **15 pts** | HTTPS, `200 OK` status, `<link rel="canonical">`, `<title>` & `<meta name="description">`, `sitemap.xml`, and no accidental `noindex`/`nosnippet` traps. |
| **7. `llms.txt` & Page Speed** | **0 pts (Informational)** | `llms.txt` is scored `pass`/`warn` (0-pt deduction because impact is unproven). PageSpeed API is `not-measured` unless a free API key is configured (never penalizes score). |

---

## Point Mapping per Check
- **`pass`:** Full category points for that check.
- **`warn`:** 50% of the check's points.
- **`fail`:** 0% of the check's points.
- **`not-measured`:** Excluded from denominator (never lowers the user's score).
