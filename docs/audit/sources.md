# Audit Engine Sources & Official References (`docs/audit/sources.md`)

**Date Verified:** 2026-12-06

| Topic | Official / Primary URL | Key Verified Facts |
| :--- | :--- | :--- |
| **OpenAI Crawlers** | https://platform.openai.com/docs/bots | `GPTBot` (model training), `OAI-SearchBot` (ChatGPT Search indexing), `ChatGPT-User` (user-triggered live fetch). `[Reported]` |
| **Anthropic Crawlers** | https://support.anthropic.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler | `ClaudeBot` (training), `Claude-SearchBot` (search indexing), `Claude-User` (user-triggered). `[Reported]` |
| **Perplexity Crawlers** | https://docs.perplexity.ai/guides/bots | `PerplexityBot` (search index), `Perplexity-User` (user-triggered live fetch; may bypass `robots.txt` on explicit user request). `[Reported]` |
| **Google Crawlers & Extended** | https://developers.google.com/search/docs/crawling-indexing/overview-google-crawlers | `Googlebot` (Search & AI Overviews indexing); `Google-Extended` is a control token (not a separate crawler) opting out of Gemini/Vertex AI training without blocking Search. `[Reported]` |
| **Apple Crawlers** | https://support.apple.com/en-us/119829 | `Applebot` (Siri/Spotlight Search); `Applebot-Extended` (training opt-out token). `[Reported]` |
| **Common Crawl, ByteDance, Meta, Amazon, Cohere** | https://commoncrawl.org/faq ; https://developers.facebook.com/docs/sharing/webmasters/web-crawlers | `CCBot` (Common Crawl corpus), `Bytespider` (ByteDance), `meta-externalagent` (Meta AI), `Amazonbot` (Amazon/Alexa), `cohere-ai` (Cohere). `[Reported]` |
| **RFC 9309 (robots.txt)** | https://www.rfc-editor.org/rfc/rfc9309 | Longest-match path precedence, `*` and `$` wildcards, UTF-8, `Allow` overrides equal/shorter `Disallow`. `[Observed]` |
| **llms.txt Specification** | https://llmstxt.org/ | Markdown index at `/llms.txt` (H1, blockquote, H2 sections). Empirical studies (SE Ranking 300k domains, Google statements) show no proven AI-search ranking boost; primarily useful for IDE/coding agents. `[Reported]` |
| **Google Structured Data** | https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data | `FAQPage` rich results fully retired May 7, 2026; `HowTo` and `WebSite` Sitelinks Search Box retired; `Organization` (`sameAs`, `vatID`/`naics`) and `Product` remain active for entity/merchant understanding. `[Reported]` |
| **OWASP SSRF Prevention** | https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html | Restrict schemes (`http/https`), ports (`80/443`), block RFC 1918 / loopback / link-local (`169.254.0.0/16`), validate every redirect hop, defend against DNS rebinding. `[Observed]` |
| **PageSpeed Insights API** | https://developers.google.com/speed/docs/insights/v5/get-started | Free tier ~25,000 queries/day with project key; keyless calls severely throttled (`429 RESOURCE_EXHAUSTED`); optional with `not-measured` fallback. `[Reported]` |
| **Open Graph Image Specs** | https://ogp.me/ | Universal `1200x630` PNG/JPEG (`1.91:1`), keep under 1 MB for Slack/WhatsApp/Discord, 5 MB max for X/LinkedIn, safe zone `1080x600`. `[Reported]` |
| **Render & Vercel Free Limits** | https://render.com/docs/free ; https://vercel.com/docs/plans/hobby | Render Free: 512 MB RAM, ~0.1 CPU, 15-min idle spin-down (30–60s cold start). Vercel Hobby: non-commercial only, 300s max rewrite/function, 100 GB Fast Data Transfer. `[Reported]` |
