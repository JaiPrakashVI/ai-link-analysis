# Privacy Policy (Draft)

> **Important:** This is a plain-language **draft for review with a qualified person** (not legal advice). Before launching publicly, review entity name, contact email, and applicable rules (including India's DPDP Rules 2025 timeline, GDPR/CCPA if applicable).

## 1. Who Runs Citeline
Citeline is a free, donation-supported web tool built by Jai Prakash (`[Insert contact email before launch]`).

## 2. What We Collect & Why
- **Free URL Audits (no sign-in):** We fetch the public URL you submit (respecting SSRF protections and `robots.txt`), extract check results, and cache the report for 24 hours.
- **Workspace Accounts:** When you sign in via Supabase Auth (magic link or Google OAuth), we store your account UUID and email solely to isolate your workspace via Row-Level Security.
- **Bring-Your-Own-Key (BYOK):** If you add a Gemini or OpenAI-compatible API key, it is encrypted at rest with AES-256-GCM, never logged, and never sent back to the browser.
- **Weekly Digest (optional):** Off by default. When enabled, we send plain-language summaries without tracking pixels and include a signed one-click unsubscribe link.
- **Cookieless Referral Snippet:** Stores daily aggregate counts (`date + referrer_family + path`) only. No cookies, no `localStorage`, no IP addresses, and honors Global Privacy Control (GPC) and Do Not Track (DNT).

## 3. Your Rights
- **Export everything:** Use Settings -> `Export All Data (JSON)` or CSV exports anytime.
- **Delete everything:** Use Settings -> Danger Zone (`DELETE MY ACCOUNT`) to wipe your prompts, runs, BYOK keys, referral site keys, digest preferences, and active share snapshots immediately.
