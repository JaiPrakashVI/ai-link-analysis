---
trigger: model_decision
description: Apply when creating or editing any UI, component, page, CSS, tokens, copy tone, logo or illustration
---
# Design system: "Editorial instrument" (v1 tokens, pending competitive-analysis research)
Concept: a research notebook for brands, not a sci-fi dashboard. Paper, ink, one signal colour. Replaces the current 7-tab visual language.

## Tokens (v1)
Light: paper `#F5F2EA`, surface `#FBF9F4`, ink `#16150F`, line `#D9D4C7`, muted `#6B675C`, signal `#E8471C`, good `#3E6B4A`, watch `#B7791F`.
Dark: bg `#0F0F0D`, surface `#171714`, text `#ECE8DC`, line `#2B2A25`, same signal and status hues (check contrast).
Signal colour marks only what needs action. Status is never colour alone: always pair with a label or icon.

## Type (all open-licensed, free)
Display and big numbers: **Instrument Serif** (or Fraunces). UI: **Geist** (or Inter). Data, prompts, code: **Geist Mono**. Use tabular numerals (`tabular-nums`) for metrics.

## Components
Hairline borders, little or no shadow, 6–8px radius, dense-but-airy tables, sparklines with confidence bands, real AI answers shown as quoted text blocks with the source underneath.
Icons: Lucide. Base: Tailwind plus shadcn/ui primitives, restyled to these tokens. Charts: Recharts or uPlot.
Motion only to explain change (count-up after a scan, band easing). Respect `prefers-reduced-motion`.

## Banned (AI-slop list)
Purple-to-blue gradients, glassmorphism, glowing orbs, sparkle or magic-wand icons, "supercharge/unlock/revolutionize" copy, emoji as UI, stock 3D blobs, identical rounded cards in a 3-column grid for everything.

## Logo
Mark: citation footnote (superscript 1) or square bracket motif, in the signal colour. Wordmark in the display serif. Must work in one colour at 16px.

## UX principles
Max **5 primary nav items** (`Overview | Prompts | Sources | Fix | Reports`), replacing the 7 tabs. Plain-language, non-enterprise-jargon copy tailored for indie founders, small-site owners, creators, and students. Every screen answers: what is happening, why, what do I do next. First value before signup. Keyboard navigable, WCAG AA contrast, mobile-first tables that collapse to cards.
