# Free-Tier Limits & Terms Verification

**Last Verified:** 2026-12-05  
**Project Stage:** Free, donation-supported (Buy Me a Coffee link only; no paid tiers, ads, or affiliate links)

---

## 1. Stack Summary & Migration Triggers

| Service | Current Tier | Monthly Cost | Hardest Limit / Trap | Migration / Upgrade Trigger |
| :--- | :--- | :--- | :--- | :--- |
| **Render** (Backend API) | Free Web Service (Hobby workspace) | $0 | 15-min idle spin-down (30–60s cold start), 5 GB/mo bandwidth, 750 hrs/mo | Exceeding 5 GB bandwidth, cold starts hurting UX, or adding paid plans |
| **Vercel** (Frontend) | Hobby | $0 | **Non-commercial use only**; 100 GB Fast Data Transfer/mo; pauses on limit | **Immediate:** Adding paid tiers, ads, or affiliate links → move to Vercel Pro or Cloudflare Pages |
| **Supabase** (Auth + Postgres) | Free | $0 | **Pauses after 7 days of inactivity**; 500 MB DB; 50,000 MAU | Exceeding 500 MB DB / 5 GB egress, or needing backups → Neon fallback or Pro |
| **Gemini API** (LLM) | AI Studio Free Tier | $0 | Dynamic RPM/RPD per **project & model**; resets midnight PT; inputs may train Google products | Daily hosted quota exhausted → BYOK + caching; privacy requirement → Paid billing |
| **Buy Me a Coffee** (Donations) | Standard Creator | $0 fixed | **5% platform fee** + Stripe (~2.9% + $0.30) + FX spread; **no UPI** for Indian supporters | N/A (payouts in India require verified Stripe Connect) |

---

## 2. Detailed Service Verification

### A. Render (FastAPI Backend)
- **Official Docs:** [Render Free Tier](https://render.com/docs/free) & [Render Pricing](https://render.com/pricing) *(checked 2026-12-05)*
- **Compute & Instance Hours:** 512 MB RAM, ~0.1 CPU, **750 free instance hours/month** per workspace.
- **Spin-Down Behaviour:** Free web services spin down after **15 minutes of inactivity**; incoming requests trigger a **30–60 second cold start**.
- **Bandwidth & Builds:** **5 GB** outbound bandwidth/month ($0.15/GB overage on Hobby workspace) and **500 build minutes/month**.
- **Database Note:** Free Render Postgres expires/is deleted after 30 days—do **not** use Render Postgres; use Supabase Postgres (with Neon as documented fallback).

### B. Vercel (Frontend Hosting)
- **Official Docs:** [Vercel Hobby Plan](https://vercel.com/docs/plans/hobby) & [Vercel Fair Use / Limits](https://vercel.com/docs/limits) *(checked 2026-12-05)*
- **Commercial-Use Terms:** **Strictly non-commercial / personal use only.** Allowed while the project is free and donation-only.
- **Included Quotas:** **100 GB** Fast Data Transfer/mo, **10 GB** Fast Origin Transfer/mo, **1,000,000** CDN requests/mo, **1,000,000** serverless invocations/mo, **4 CPU-hours/mo**.
- **Overage Behaviour:** Projects are **paused** until the 30-day cycle resets (no surprise overage charges).
- **Mandatory Migration Trigger:** The moment paid plans, ads, or affiliate links are introduced, migrate off Vercel Hobby to **Vercel Pro** or **Cloudflare Pages**.

### C. Supabase (Auth + Postgres) & Neon Fallback
- **Official Docs:** [Supabase Pricing](https://supabase.com/pricing) & [Supabase Free Plan Pausing](https://supabase.com/docs/guides/platform/migrating-and-upgrading-projects) *(checked 2026-12-05)*
- **Limits:** **500 MB** Postgres database, **50,000 Monthly Active Users (MAU)** for Auth, **1 GB** file storage, **5 GB** egress/mo, max **2 active free projects**, no automated backups.
- **Pause Behaviour:** Automatically **paused after 7 days of low/no database activity** (data retained up to 1 year, manual resume in dashboard).
- **Mitigation:** Run a lightweight scheduled **keep-alive** query (e.g., via GitHub Actions cron) every 3–4 days.
- **Documented Fallback:** **Neon** ([neon.tech/pricing](https://neon.tech/pricing)) scales compute to zero without pausing/suspending the database.

### D. Google Gemini API (Live Project Key Probe)
- **Official Docs:** [Gemini API Rate Limits](https://ai.google.dev/gemini-api/docs/rate-limits) & [Gemini API Pricing](https://ai.google.dev/gemini-api/docs/pricing) *(checked 2026-12-05)*
- **Enforcement Rules:**
  - Limits are enforced **per Google Cloud Project and per model** (creating extra API keys in the same project adds zero quota).
  - Three dimensions: **RPM** (requests/min), **TPM** (input tokens/min), and **RPD** (requests/day, resetting at **midnight Pacific Time**).
  - Google no longer publishes a static universal free-tier table; exact active project quotas are visible only in Google AI Studio → Rate Limits.
  - **Privacy:** Free-tier prompts/responses may be used by Google to improve products—never send user secrets or private customer data through free-tier keys.

#### Live Probe of Project Key (`2026-12-05`)
Executed minimal 1-token probe (`max_output_tokens=5`) against the configured `.env` key:

| Model ID | Probe Result | Latency | Notes |
| :--- | :--- | :--- | :--- |
| `gemini-2.5-flash` | `404 NOT_FOUND` | 620 ms | Deprecated for new accounts; API instructs migrating to `gemini-3.5-flash-lite` |
| `gemini-2.5-flash-lite` | `404 NOT_FOUND` | 177 ms | Deprecated for new accounts; API instructs migrating to `gemini-3.5-flash-lite` |
| `gemini-3.1-flash-lite` | **OK (`'OK'`)** | 815 ms | Active and serving on project key |
| `gemini-3.5-flash-lite` | **OK (`'OK'`)** | 1396 ms | Active and serving on project key |

*(Snapshot caveat: `2.5` models are unavailable on this project key; `3.1-flash-lite` and `3.5-flash-lite` are working.)*

### E. Buy Me a Coffee (India Fees & Payout Terms)
- **Official Docs:** [Buy Me a Coffee Help / Payouts](https://help.buymeacoffee.com/) & [Stripe India](https://stripe.com/en-in/pricing) *(checked 2026-12-05)*
- **Payout Method in India:** Supported **only via Stripe Connect** (direct to an Indian bank account after Stripe KYC/verification). **Razorpay, Wise, and Payoneer are not natively integrated** as BMC payout methods.
- **Supporter Payment Catch (No UPI):** BMC checkout accepts international credit/debit cards and PayPal, **not local Indian UPI** (GPay/PhonePe/Paytm), which limits domestic Indian micro-donations unless supporters have international-enabled cards.
- **Fee Breakdown:**
  - **Buy Me a Coffee Platform Fee:** **5%** flat per transaction.
  - **Stripe Processing Fee:** **~2.9% + $0.30 USD** per card transaction (higher for international/currency conversion).
  - **FX Spread:** USD-to-INR conversion spread applied by Stripe/receiving bank on payout.

---

## 3. Capacity Math (Free Quota Budget)

- **Formula:**
  - `calls_per_user_per_week = prompts × runs × engines`
  - `users_supported_per_week = (daily_free_calls × 7) / calls_per_user_per_week`
- **Conservative Hosted Scenario (e.g., 250 RPD on Flash-Lite):**
  - **Phase 0 Static Audit:** **0 LLM calls** → **unlimited** within Render's 5 GB bandwidth & 750 hr compute cap.
  - **Hosted Prompt Sampling (5 prompts × 5 runs × 1 engine = 25 calls/user/week):** `(250 × 7) / 25 = 70 users/week` (assuming 0% cache hit).
  - **With Shared Niche Cache (50% hit rate):** ~**140 users/week**.
  - **With BYOK:** Users supply their own Gemini key, removing hosted RPD bottlenecks entirely.
