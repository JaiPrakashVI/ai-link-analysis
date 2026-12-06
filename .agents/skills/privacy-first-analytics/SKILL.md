---
name: privacy-first-analytics
description: Cookieless AI referral counting, GPC/DNT honoring, sendBeacon design, daily aggregates, and spam resistance.
---
# Privacy-First Analytics
- **Client Beacon (`snippet/`):** Under 2 KB gzipped. Reads `document.referrer` and `utm_source` (`chatgpt.com`, `perplexity.ai`, etc.) against a versioned referrer list. Sends 1 `navigator.sendBeacon` with `{ site_key, category, path }` (stripping query strings).
- **Zero Tracking Artifacts:** Zero cookies, zero `localStorage`, zero fingerprinting, zero IP storage, zero third-party SDKs. Respect `navigator.globalPrivacyControl` and `navigator.doNotTrack === "1"` by exiting immediately without sending. Ignore obvious bot User-Agents.
- **Daily Aggregates Only:** Server stores daily counts `(site_key, day, category, path)`—no raw event log table—keeping Postgres well within Supabase's 500 MB free limit.
- **Honesty Label:** Always label counts *"At least this many visits: ad-blockers, privacy browsers, and GPC/DNT can hide some visits."*
