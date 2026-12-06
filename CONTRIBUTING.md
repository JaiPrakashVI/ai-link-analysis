# Contributing to Citeline

Thank you for helping make AI visibility measurement transparent, free, and accessible for indie builders!

## Ground Rules
1. **Follow `.agents/rules/`:** Preserve measurement honesty (`measurement-integrity.md`), free-stack rules (`free-stack-constraints.md`), no-astroturf ethics (`ethics-no-astroturf.md`), and design system tokens (`design-system.md`).
2. **Never commit secrets or PII:** Run secret checks before opening a PR; never add real API keys or payment IDs.
3. **Zero paid dependencies:** New services must fit free tiers without billing enabled.

## Local Test Checklist Before Opening a PR
```bash
pytest -q
cd frontend
npx tsc --noEmit
npm run build
npx playwright test
```
