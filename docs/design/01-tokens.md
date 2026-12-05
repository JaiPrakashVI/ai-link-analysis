# Design Tokens & WCAG 2.1 Contrast Audit (`01-tokens.md`)

**Verified:** 2026-12-06 via `node scripts/check_contrast.mjs`

## Color Usage Rules
- **Never use color alone for status:** Every status chip pairs a semantic hue with a Lucide icon and explicit text label.
- **Small-text AA rule:** `#E8471C` (`3.51:1` on paper) and `#B7791F` (`3.25:1` on paper) fail WCAG AA (`4.5:1`) for small body text. They are reserved strictly for **fills, large display text (≥18pt / 24px), focus rings, and icons**.
- **Accessible small-text tokens:** Use `--accent-signal-text` (`#B3310E`, `5.58:1` on paper) and `--status-watch-text` (`#7D510D`, `6.14:1` on paper) for all small text, and `#CF3C14` (`4.63:1` with `#FBF9F4`) for small-text primary button fills.

## Contrast Table (Light & Dark)

| Mode | Pair | Foreground | Background | Ratio | AA Small (≥4.5:1) | AA Large (≥3.0:1) | Usage |
| :--- | :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| Light | `ink` on `paper` | `#16150F` | `#F5F2EA` | `16.35:1` | **PASS** | PASS | Body & headings |
| Light | `ink` on `surface` | `#16150F` | `#FBF9F4` | `17.38:1` | **PASS** | PASS | Card text |
| Light | `muted` on `paper` | `#6B675C` | `#F5F2EA` | `5.05:1` | **PASS** | PASS | Secondary text |
| Light | `muted` on `surface` | `#6B675C` | `#FBF9F4` | `5.37:1` | **PASS** | PASS | Card secondary text |
| Light | `signal` on `paper` | `#E8471C` | `#F5F2EA` | `3.51:1` | **FAIL** | PASS | Icons / large text only |
| Light | `signal-text` on `paper` | `#B3310E` | `#F5F2EA` | `5.58:1` | **PASS** | PASS | Small signal text |
| Light | `signal-text` on `signal-soft` | `#B3310E` | `#FAE9E3` | `5.30:1` | **PASS** | PASS | Action chip text |
| Light | `surface` on `signal` | `#FBF9F4` | `#E8471C` | `3.73:1` | **FAIL** | PASS | Large button text only |
| Light | `surface` on `signal-fill` | `#FBF9F4` | `#CF3C14` | `4.63:1` | **PASS** | PASS | Primary CTA button (12px) |
| Light | `good` on `paper` | `#3E6B4A` | `#F5F2EA` | `5.51:1` | **PASS** | PASS | Good status text |
| Light | `good` on `good-bg` | `#3E6B4A` | `#E8F0EA` | `5.31:1` | **PASS** | PASS | Good chip text |
| Light | `watch` on `paper` | `#B7791F` | `#F5F2EA` | `3.25:1` | **FAIL** | PASS | Icons / large text only |
| Light | `watch-text` on `paper` | `#7D510D` | `#F5F2EA` | `6.14:1` | **PASS** | PASS | Small watch text |
| Light | `watch-text` on `watch-bg` | `#7D510D` | `#F6EEDD` | `5.96:1` | **PASS** | PASS | Watch chip text |
| Dark | `text` on `bg` | `#ECE8DC` | `#0F0F0D` | `15.66:1` | **PASS** | PASS | Body & headings |
| Dark | `text` on `surface` | `#ECE8DC` | `#171714` | `14.66:1` | **PASS** | PASS | Card text |
| Dark | `muted-dark` on `bg` | `#A59F91` | `#0F0F0D` | `7.28:1` | **PASS** | PASS | Secondary text |
| Dark | `signal-dark` on `bg` | `#F06A43` | `#0F0F0D` | `6.26:1` | **PASS** | PASS | Signal text dark |
| Dark | `good-dark` on `bg` | `#6FA87E` | `#0F0F0D` | `6.92:1` | **PASS** | PASS | Good text dark |
| Dark | `watch-dark` on `bg` | `#D9A243` | `#0F0F0D` | `8.41:1` | **PASS** | PASS | Watch text dark |
