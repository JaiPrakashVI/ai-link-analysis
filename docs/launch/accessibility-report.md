# Accessibility Report (WCAG 2.2 AA)

Audited per `.agents/skills/accessibility-audit/SKILL.md` using `@axe-core/playwright` (`wcag2a`, `wcag2aa`, `wcag22aa` tags) and Playwright interactive keyboard & viewport reflow checks.

## Automated Axe-Core Results (`frontend/tests/e2e.spec.ts` + `frontend/tests/launch.spec.ts`)
Zero violations reported on every tested route:
- `/` (Landing Scan + FAQ + Footer)
- `/r/:id` (Audit Result & Fix Snippets)
- `/demo` (Read-only Sample Workspace)
- `/s/:token` (Public Frozen Share Snapshot)
- `/overview`, `/prompts`, `/sources`, `/fix`, `/audit`, `/settings`
- `/about`, `/limits`, `/privacy`, `/terms`, `/data-inventory`, `/accessibility`, `/status`, `/changelog`, `/feedback`

## Manual & Keyboard Checks Verified
- **Skip link (`Skip to content`):** First `Tab` press on `/` focuses `.skip-link`, moving focus cleanly to `#main-content` (`launch.spec.ts`).
- **Focus Appearance (`2.4.11`):** Global `:focus-visible { outline: 2px solid var(--signal); outline-offset: 2px; }` in `frontend/src/index.css`.
- **Reflow (`1.4.10`):** Tested at `320px × 640px` (equivalent to `400%` zoom at `1280px`) with zero horizontal overflow (`scrollWidth <= innerWidth + 1`).
- **Dialogs & Shortcuts:** Modals (`ShareExportModal`, BYOK, `CommandPalette`) implement `role="dialog"`, `aria-modal="true"`, Escape handling, and accessible close buttons.
- **No Color-Only Meaning:** Pass/Warn/Fail and Signal/Noise badges always pair color with explicit status labels and text ranges.

## Screenshots Captured (`docs/design/screens/`)
- `launch-landing-desktop.png`
- `launch-landing-mobile-320.png`
- `launch-demo-desktop.png`
- `launch-demo-dark.png`
- `launch-share-desktop.png`
