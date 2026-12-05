---
name: static-geo-audit
description: Building the free AI Readiness Audit using only static analysis (no LLM calls). Use when implementing the landing-page scan, crawler checks, schema checks, llms.txt, or the readiness score.
---
# Static GEO audit: why it costs almost nothing
The audit fetches public files and parses HTML. It uses CPU and a few HTTP requests, not paid model generations.

## Checks (each returns pass/warn/fail + evidence + plain-language fix text)
1. `robots.txt`: parse rules for `GPTBot`, `OAI-SearchBot`, `ChatGPT-User`, `ClaudeBot`, `Claude-SearchBot`, `PerplexityBot`, `Google-Extended`, `CCBot`, `Bytespider`, `Applebot-Extended`. Report allowed or blocked per bot. Blocking training bots while allowing search bots is a legitimate choice: explain, do not shame.
2. `llms.txt` presence and shape. Note honestly that it is an emerging convention with unproven impact. Offer a generated file, never promise ranking gains.
3. Rendering: compare raw HTML text length to expected content. Flag pages whose content only appears after JavaScript.
4. Structured data: parse JSON-LD for `Organization`, `Product`, `FAQPage`, `Article`, `HowTo`, `Review`; validate required fields.
5. Answer-readiness: question-style headings, answer-first paragraph under each, short self-contained passages, lists and tables, dated freshness signals, named authors.
6. Entity clarity: consistent brand name, About page, `sameAs` links to official profiles.
7. Basics: canonical, titles, status codes, sitemap, HTTPS, page speed via the free PageSpeed API.
8. Trust signals: citations to primary sources, contact and policy pages.

## Output
Readiness score `0–100` with a visible rubric (never a black box), top 3 plain-language fixes, and a shareable score card (rendered deterministically, no LLM). Optional single LLM call for a plain-language summary only when quota allows.

## Safety
Respect `robots.txt` for our own fetcher, identify our user agent, rate-limit per domain, block private IP ranges (SSRF), enforce timeouts and size caps.
