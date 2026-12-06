# Launch & Hardening Sources (`docs/launch/sources.md`)

**Last Verified:** 2026-12-06

1. **Supabase Auth Email & Google OAuth:**
   - Default Supabase Auth email: capped at **2 emails/hour** and restricted to pre-authorized team members; regular users fail with `over_email_send_rate_limit` until Custom SMTP is configured.
   - Google OAuth on Supabase Free Tier: **$0** (requires free Google Cloud Console OAuth Client ID/Secret) and works immediately for external sign-ins without a custom SMTP domain.
   - Official docs: https://supabase.com/docs/guides/auth/auth-smtp & https://supabase.com/docs/guides/auth/social-login/auth-google
2. **Resend Free Tier & Custom Domain Verification:**
   - Free limits: **100 emails/day**, **3,000 emails/month**, max **3 verified domains**, resets midnight UTC.
   - Sending to arbitrary external recipients requires a **verified domain with SPF, DKIM, and DMARC** DNS records (~$10–$15/year domain cost if not already owned).
   - Fallback implemented: full in-app Weekly Digest UI works immediately at `$0`, while outbound email sending is cleanly gated behind `EMAIL_ENABLED=false` until a verified domain + `RESEND_API_KEY` are configured.
   - Official docs: https://resend.com/docs/knowledge-base/what-are-the-limits-of-the-free-plan
3. **Supabase Free Plan Backups:**
   - Automated backups & Point-in-Time Recovery (PITR) are **not included** on the Free Plan.
   - Mitigation: scheduled GitHub Actions `pg_dump` workflow storing gzipped/encrypted backups (never public artifacts) + documented restore test in `docs/launch/backups-and-restore.md`.
4. **Vercel Security Headers & SPA Rewrites:**
   - Official Vercel headers/rewrites docs: https://vercel.com/docs/projects/project-configuration
5. **OWASP Top 10 / API Security Top 10 & JWT Verification:**
   - Explicit `algorithms=["HS256", "ES256", "RS256"]` (never `none`), verify `aud="authenticated"`, `exp`, and `iss`; strict CORS allowlist (`CORS_ALLOWED_ORIGINS` env); non-leaky 500 handlers.
6. **India DPDP Act 2023 & Rules 2025 + GDPR:**
   - MeitY phased enforcement (Nov 2025 DPBI -> Nov 2026 Consent Managers -> May 13, 2027 full fiduciary rules), notice/consent, Grievance Officer disclosure, data export/erasure. Summarized as plain-language drafts for qualified legal review.
7. **WCAG 2.2 Level AA New Success Criteria:**
   - `2.4.11 Focus Appearance`, `2.5.7 Dragging Movements`, `2.5.8 Target Size (Minimum 24×24px)`, `3.2.6 Consistent Help`, `3.3.7 Redundant Entry`, `3.3.8 Accessible Authentication`.
8. **Google Search Central AI Features & Indie Launch Channels:**
   - Search Central AI features: https://developers.google.com/search/docs/appearance/ai-features
   - Product Hunt, Hacker News Show HN, and r/SideProject / r/indiehackers rules (honest tone, disclosed affiliation, zero astroturfing).
