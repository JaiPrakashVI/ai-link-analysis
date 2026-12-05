# Citeline Component Inventory (`03-components.md`)

All components live under `frontend/src/components/primitives/` and `frontend/src/components/auth/`, styled with `design-system.md` tokens (`#F5F2EA` paper, `#FBF9F4` surface, `#16150F` ink, `#E8471C` signal, `1px` `#D9D4C7` hairline borders).

| Component | File | Purpose & States |
| :--- | :--- | :--- |
| `AppShell` | `primitives/AppShell.tsx` | 48px sticky utility bar (domain/engine/date selectors, daily quota counter, Share/Export button, `⌘K` trigger, profile menu with BYOK + `buymeatea.in/jaiprakash` + Sign In/Out), 220px left rail (5 nav items), mobile bottom bar. |
| `LogoMark` | `primitives/LogoMark.tsx` | 16px-legible `[1]` bracket citation mark + `Instrument Serif` wordmark (`BRAND.name`). Supports monochrome mode. |
| `KpiStrip` | `primitives/KpiStrip.tsx` | Unified `1px`-bordered 4-column grid with noise-gated delta badges (neutral when inside confidence interval, `#3E6B4A`/`#7D510D` only when significant) and clickable `"How was this measured?"` pills. |
| `MeasurementDrawer` | `primitives/MeasurementDrawer.tsx` | Right slide-over dialog disclosing engine, model ID, sample size `n`, Wilson 95% interval, date window, and API vs. Consumer UI disclaimer. |
| `CommandPalette` | `primitives/CommandPalette.tsx` | `cmdk`-powered `Cmd+K`/`Ctrl+K` modal for keyboard navigation across all 5 views, domains, and actions. |
| `SupportCard` | `primitives/SupportCard.tsx` | Non-intrusive donation card linking to `https://buymeatea.in/jaiprakash` with cost transparency tied to the daily quota counter. |
| `UiPrimitives` | `primitives/UiPrimitives.tsx` | `Button`, `Input`, `Textarea`, `Select`, `StatusChip` (icon + label, never color alone), `Badge`, `ProgressMeter`, `Skeleton`, `EmptyState`. |
| `ProtectedRoute` | `auth/ProtectedRoute.tsx` | Route guard redirecting unauthenticated users to `/login` for `/prompts`, `/sources`, `/fix`, `/audit`, and `/onboarding`. |
