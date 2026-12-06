"""
Server-generated 1200x630 PNG share card for public audit results (/api/audit/{id}/card.png).

Uses Pillow with self-hosted Geist TTF fonts when available, falling back to
Pillow's built-in default font so rendering never fails in minimal environments.
"""

from __future__ import annotations

import io
from pathlib import Path
from typing import Any, Dict, List, Optional

from PIL import Image, ImageDraw, ImageFont

CARD_WIDTH = 1200
CARD_HEIGHT = 630

# Design system tokens (docs/design/01-tokens.md)
COLOR_PAPER = "#F5F2EA"
COLOR_SURFACE = "#FBF9F4"
COLOR_INK = "#16150F"
COLOR_MUTED = "#6B675C"
COLOR_LINE = "#D9D4C7"
COLOR_SIGNAL = "#E8471C"
COLOR_SIGNAL_TEXT = "#B3310E"
COLOR_GOOD = "#3E6B4A"
COLOR_WATCH = "#7D510D"

_PROJECT_ROOT = Path(__file__).resolve().parents[2]
_GEIST_REGULAR = _PROJECT_ROOT / "frontend" / "node_modules" / "geist" / "dist" / "fonts" / "geist-sans" / "Geist-Regular.ttf"
_GEIST_BOLD = _PROJECT_ROOT / "frontend" / "node_modules" / "geist" / "dist" / "fonts" / "geist-sans" / "Geist-Bold.ttf"
_GEIST_MONO = _PROJECT_ROOT / "frontend" / "node_modules" / "geist" / "dist" / "fonts" / "geist-mono" / "GeistMono-Regular.ttf"


def _load_font(path: Path, size: int) -> ImageFont.ImageFont | ImageFont.FreeTypeFont:
    try:
        if path.exists():
            return ImageFont.truetype(str(path), size=size)
    except Exception:
        pass
    try:
        return ImageFont.load_default(size=size)
    except TypeError:
        return ImageFont.load_default()


def _status_color(status: str) -> str:
    if status == "pass":
        return COLOR_GOOD
    if status == "warn":
        return COLOR_WATCH
    if status == "fail":
        return COLOR_SIGNAL_TEXT
    return COLOR_MUTED


def _truncate(text: str, limit: int) -> str:
    if len(text) <= limit:
        return text
    return text[: limit - 1].rstrip() + "…"


def render_share_card_png(
    *,
    domain: str,
    score: int,
    rubric_version: str,
    categories: List[Dict[str, Any]],
    top_finding: Optional[str] = None,
) -> bytes:
    """Render a crisp 1200x630 PNG share card and return raw PNG bytes."""
    img = Image.new("RGB", (CARD_WIDTH, CARD_HEIGHT), COLOR_PAPER)
    draw = ImageDraw.Draw(img)

    font_mono_sm = _load_font(_GEIST_MONO, 18)
    font_mono_md = _load_font(_GEIST_MONO, 22)
    font_sans_md = _load_font(_GEIST_REGULAR, 24)
    font_sans_lg = _load_font(_GEIST_BOLD, 42)
    font_score = _load_font(_GEIST_BOLD, 108)
    font_sans_sm = _load_font(_GEIST_REGULAR, 19)

    # Outer editorial card container
    margin = 44
    draw.rectangle(
        [margin, margin, CARD_WIDTH - margin, CARD_HEIGHT - margin],
        fill=COLOR_SURFACE,
        outline=COLOR_LINE,
        width=2,
    )

    # Top accent bar
    draw.rectangle([margin, margin, CARD_WIDTH - margin, margin + 8], fill=COLOR_SIGNAL)

    # Header row
    draw.text((margin + 40, margin + 36), "CITELINE  //  AI READINESS AUDIT", fill=COLOR_MUTED, font=font_mono_sm)
    draw.text((CARD_WIDTH - margin - 180, margin + 36), f"RUBRIC {rubric_version.upper()}", fill=COLOR_MUTED, font=font_mono_sm)

    # Domain headline
    draw.text((margin + 40, margin + 84), _truncate(domain or "example.com", 36), fill=COLOR_INK, font=font_sans_lg)

    # Divider
    draw.line([(margin + 40, margin + 150), (CARD_WIDTH - margin - 40, margin + 150)], fill=COLOR_LINE, width=1)

    # Left column: Big score
    draw.text((margin + 40, margin + 176), f"{int(score)}", fill=COLOR_INK, font=font_score)
    draw.text((margin + 235, margin + 235), "/ 100", fill=COLOR_MUTED, font=font_sans_lg)
    draw.text((margin + 40, margin + 312), "Static AI & search readiness", fill=COLOR_MUTED, font=font_sans_md)

    if top_finding:
        draw.text((margin + 40, margin + 360), _truncate(top_finding, 58), fill=COLOR_SIGNAL_TEXT, font=font_sans_sm)

    # Right column: Category summary rows
    col_x = 640
    row_y = margin + 180
    scored_cats = [c for c in categories if c.get("max_points", 0) > 0][:6]
    for cat in scored_cats:
        name = _truncate(str(cat.get("name", "")), 24)
        status = str(cat.get("status", "warn")).upper()
        pts = cat.get("points", 0)
        max_pts = cat.get("max_points", 0)
        color = _status_color(str(cat.get("status", "")))

        draw.text((col_x, row_y), name, fill=COLOR_INK, font=font_sans_sm)
        draw.text((col_x + 280, row_y), f"{int(pts)}/{int(max_pts)}", fill=COLOR_MUTED, font=font_mono_sm)
        draw.text((col_x + 375, row_y), status, fill=color, font=font_mono_md)
        row_y += 42

    # Footer
    footer_y = CARD_HEIGHT - margin - 48
    draw.line([(margin + 40, footer_y - 16), (CARD_WIDTH - margin - 40, footer_y - 16)], fill=COLOR_LINE, width=1)
    draw.text(
        (margin + 40, footer_y),
        "Measures technical & structural readiness only — not a ranking prediction.",
        fill=COLOR_MUTED,
        font=font_sans_sm,
    )

    buf = io.BytesIO()
    img.save(buf, format="PNG", optimize=True)
    return buf.getvalue()
