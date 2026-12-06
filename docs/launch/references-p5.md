# Prompt 5 Launch UX & Account Pattern Study (`docs/launch/references-p5.md`)

**Date:** 2026-12-06 (public docs/pages only; no assets copied)

1. **Read-Only Shared Reports (`Google PageSpeed Insights`, `Mozilla Observatory`, `Plausible`):**
   - Citeline creates frozen, unguessable `/s/:token` snapshots with noindex, zero analytics, clear provenance (`api-grounded` / `model-knowledge` / `user-pasted`), `n` and Wilson intervals, and optional competitor/private prompt hiding.
2. **Exports & Print-to-PDF:**
   - Server/client CSV & full-data JSON downloads plus crisp CSS `@media print` styling (`window.print()`) instead of heavy headless PDF binaries on Render's 512 MB free tier.
3. **Plain-Language Trust & Account Deletion (`Plausible`, `37signals`, `GOV.UK`, `Linear`):**
   - Plain-language Privacy/Terms labeled as drafts for lawyer review, transparent Limits & Costs page linked from navigation/footer, accessible 1-click Data Inventory + Danger Zone full account deletion test-verified across all owned tables.
4. **Demo Mode & Interactive Onboarding:**
   - Read-only `/demo` workspace clearly bannered as **Sample Data** on every card so visitors explore safely before signing in.
