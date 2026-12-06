# Insight & Action Sources (`docs/insight/sources.md`)

**Last Verified:** 2026-12-06

1. **AI Referral Domains & UTM Parameters:**
   - Verified signatures: `chatgpt.com` (`utm_source=chatgpt.com`), `perplexity.ai`, `claude.ai`, `gemini.google.com`, `copilot.microsoft.com` (`bing.com/chat`), `chat.mistral.ai`, `duckduckgo.com` / `duck.ai`, `search.brave.com`, `grok.com` / `grok.x.ai`.
   - Mobile apps (ChatGPT app, Gemini app, Claude app) frequently strip `document.referrer` unless UTM-tagged; Google AI Overviews clicks generally report under Google Search Console / Organic Search rather than a distinct AI referrer.
2. **Global Privacy Control (GPC), Do Not Track & `navigator.sendBeacon`:**
   - W3C Global Privacy Control (`navigator.globalPrivacyControl`, `Sec-GPC`) & Do Not Track (`navigator.doNotTrack === "1"`): W3C Privacy Working Group & MDN (`2026-12-06`).
   - `navigator.sendBeacon` with `Blob(..., { type: "text/plain" })` qualifies as a CORS simple request (avoids `OPTIONS` preflight overhead on Render free tier), capped under 64 KiB, fire-and-forget.
3. **Google Search Central AI Features & Structured Data Eligibility:**
   - Official Search Central AI features guidance: https://developers.google.com/search/docs/appearance/ai-features
   - Structured data must match visible page content; rich results are never guaranteed.
4. **Community & Review Platform Rules (for `ethics-no-astroturf.md`):**
   - Reddit self-promotion guidelines, Wikipedia Conflict of Interest (`WP:COI`), G2/Capterra authentic verified user review policies. Never generate fake reviews, sockpuppet posts, or promotional wiki edits.
5. **Before/After Small-Sample Statistics:**
   - Regression to the mean, seasonality, and concurrent changes make naive percentage deltas misleading at small $n$; use 95% Wilson score interval non-overlap, minimum window/sample checks, and optional unchanged control prompts.
6. **Supabase Free-Plan Storage Planning (500 MB):**
   - Storing daily referral aggregates `(site_key, day, category, path)` instead of raw event logs keeps storage bounded to ~100 bytes per active `(site, day, category, path)` row.
