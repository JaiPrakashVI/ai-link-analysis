---
name: accessibility-audit
description: WCAG 2.2 AA automated and manual passes, focus management, keyboard-only scripts, zoom/reflow, and target size checks.
---
# Accessibility Audit (WCAG 2.2 AA)
- **Automated Axe Gate:** Zero `serious` or `critical` violations across public (`/`, `/r/:id`, `/demo`, `/about`, `/privacy`, `/terms`, `/limits`) and workspace routes (`/overview`, `/prompts`, `/sources`, `/fix`, `/audit`, `/settings`).
- **WCAG 2.2 New Criteria:** Focus appearance (`:focus-visible` `2px` ring), minimum `24×24px` target sizes on interactive buttons/links, consistent help links in shell/footer, accessible authentication (magic link / OAuth, no cognitive CAPTCHAs), no dragging-only interactions.
- **Keyboard & Focus Management:** Dialogs and drawers trap or return focus cleanly and close on `Escape`; horizontal `<pre>` blocks carry `tabIndex={0}`.
- **Reduced Motion & Zoom:** Respect `prefers-reduced-motion: reduce`; verify `200%` and `400%` reflow at `320px` width without horizontal scrolling.
