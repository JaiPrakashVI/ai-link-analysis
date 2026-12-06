# Citeline Static AI Readiness Checks (`docs/audit/checks.md`)

All checks in `app/audit/checks.py` are **100% deterministic** and execute **zero LLM calls**.

| Check ID | Category | Max Points | Method | Heuristic? |
| :--- | :--- | :---: | :--- | :---: |
| `robots_ai_crawlers` | AI Crawler Access | 20 | `Protego` Google-spec parser + `app/audit/crawlers.json` (17 bots). Only AI search bots (`OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot`, `Googlebot`, `Applebot`) affect points; blocking training bots (`GPTBot`, `ClaudeBot`, `Google-Extended`, `CCBot`, etc.) deducts **0 points**. | No |
| `raw_html_visibility` | Raw HTML Visibility | 15 | Strips `<script>`, `<style>`, `<noscript>`, `<svg>`, `<template>` via BeautifulSoup + `lxml`. Checks character count (`>= 600` pass, `150–599` warn, `< 150` fail) and empty SPA shell markers (`#root`, `#app`, `#__next`, `#__nuxt`). | Yes |
| `structured_data` | Structured Data | 20 | `extruct` extraction (`json-ld`, `microdata`). Validates `@type` (`Organization`, `WebSite`, `Product`, `Article`, `FAQPage`, etc.) and required fields. | No |
| `answer_readiness` | Answer-Readiness | 15 | Counts 5 scannability signals: question-style headings, concise 18–95 word answer paragraphs, `<ul>/<ol>/<table>`, `<time>`/date metadata, and author metadata. | Yes |
| `entity_clarity` | Entity Clarity | 15 | Checks brand consistency across `<title>`, `<h1>`, domain token, `About`/`Contact` links, and `sameAs` URLs in JSON-LD. | No |
| `basics_indexability` | Basics & Indexability | 15 | Checks HTTPS, HTTP `200`, `<title>`, `<meta name="description">`, `<link rel="canonical">`, `/sitemap.xml`, and `noindex`/`nosnippet` traps in meta tags or `X-Robots-Tag`. | No |
| `llms_txt` | `llms.txt` & Speed | 0 | Fetches `/llms.txt`. Informational only (`pass` or `warn`); 0-point weight because citation impact is unproven. | No |
| `pagespeed` | `llms.txt` & Speed | 0 | Optional Google PageSpeed Insights v5 call when `PAGESPEED_API_KEY` is set; returns `not-measured` otherwise and never penalizes the score. | No |
