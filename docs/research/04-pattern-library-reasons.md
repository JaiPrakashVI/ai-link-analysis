# UI Pattern Library of Reasons

**Date:** 2026-12-05  
**Purpose:** Document recurring UI patterns observed across GEO tools and adjacent benchmarks, explaining **why** each works or backfires.

---

## 1. Single-Screen Vertical Flow with Interactive KPI Toggles
- **Seen in:** Plausible Analytics `[Observed]`, Peec AI Overview `[Reported]`.
- **Structure:** One primary time-series or headline score at the top; clicking a KPI cell updates the chart in-place; breakdown tables sit directly underneath.
- **Why it works:** Eliminates navigation hunting. A founder answers *"Am I visible and trending up?"* in under 5 seconds without opening 4 tabs.
- **When it backfires:** If too many metrics (>4–5) are crammed into the top strip, each cell shrinks and loses hierarchy.

## 2. Split-Pane Master-Detail Inspector
- **Seen in:** Linear `[Observed]`, Scrunch AI (AXP diff preview) `[Reported]`.
- **Structure:** Left pane (~55%) shows a dense, scannable list (prompts, audit checks, or cited sources); right pane (~45%) displays the selected item's full evidence, quoted AI answer, or copy-paste fix.
- **Why it works:** Preserves list context while giving deep diagnostic space. Reduces insight-to-action distance to 1 click.
- **When it backfires:** On narrow mobile viewports (`<768px`), split panes must collapse into a drawer or stacked detail view—otherwise both panes become unreadable.

## 3. Quoted AI Answer + Grounded Source Drawer
- **Seen in:** ZipTie (screenshots + exact text) `[Reported]`, Profound / Peec AI `[Reported]`.
- **Structure:** Renders the actual AI response excerpt as a clean quote block with cited URLs and model/timestamp metadata underneath.
- **Why it works:** Raw percentages (`42% Cited`) feel abstract and untrustworthy. Seeing the exact sentence the model wrote—and *why* a competitor was linked instead—creates immediate "aha" trust.
- **When it backfires:** Showing walls of unformatted 800-word LLM output per row overwhelms tables; keep answers truncated with expand-on-click.

## 4. Inline Proportional Bars Inside Tables
- **Seen in:** Plausible Analytics `[Observed]`, Ahrefs / Semrush tables `[Reported]`.
- **Structure:** Subtle horizontal fill bars behind percentage cells inside Source Stack or Competitor Share-of-Voice tables.
- **Why it works:** Lets the eye compare magnitudes across 10 rows instantly without needing a separate bar chart widget.
- **When it backfires:** Using bright saturated fills across every row creates visual noise; keep bar fills muted (`8–12%` opacity) and reserve the signal color (`#E8471C`) strictly for the user's brand or critical gaps.

## 5. Persistent Inline Filter Bar + `Cmd+K` Escape Hatch
- **Seen in:** Linear `[Observed]`, Goodie / Otterly workspaces `[Reported]`.
- **Structure:** Compact sticky header with domain/engine/timeframe filters, plus `Cmd+K` to jump to any screen or action.
- **Why it works:** Keeps primary navigation to ≤5 items while letting power users slice by engine (`Gemini`), intent, or date without leaving the screen.
- **When it backfires:** Hiding essential filters behind nested popovers causes users to miss segment comparisons.

## 6. Visible Rubric & Measurement Drawer ("How was this measured?")
- **Seen in:** Gaps identified across competitors `[Inferred]`, Citeline `measurement-integrity.md`.
- **Structure:** A compact `?` / `"How was this measured?"` drawer on every chart/score card showing engine(s), model ID, sample size `n`, confidence band, and date window.
- **Why it works:** Directly neutralizes the #1 Reddit complaint (stochastic LLM noise) by being radically honest about sample size and variance.
- **When it backfires:** Putting statistical formulas in the main headline UI confuses non-technical founders; keep the headline plain-language (`Recommended in 62% of runs (±8%, 15 runs)`) and tuck details into the drawer.
