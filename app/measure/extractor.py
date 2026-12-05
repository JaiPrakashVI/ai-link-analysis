"""
Deterministic-first extraction of brand mentions, recommendations, citations,
first-mention position, competitor counts, and quote-backed sentiment.
"""

from __future__ import annotations

import re
from dataclasses import asdict, dataclass, field
from typing import Any, Dict, List, Optional
from urllib.parse import urlparse

from app.providers.base import CitationItem

_RECOMMEND_CUE_RE = re.compile(
    r"\b(recommend|recommended|best|top|standout|ideal|great choice|solid option|go-to|pick)\b",
    re.I,
)
_POSITIVE_RE = re.compile(
    r"\b(best|great|fast|reliable|clean|easy|popular|trusted|strong|excellent|ideal|affordable)\b",
    re.I,
)
_NEGATIVE_RE = re.compile(
    r"\b(limited|lacks|missing|slow|expensive|confusing|outdated|weak|avoid|drawback|downside)\b",
    re.I,
)
_LIST_ITEM_RE = re.compile(r"^\s*(?:\d+[\.\)]|[-*•])\s+(.+)$", re.M)


@dataclass
class ExtractionResult:
    mentioned: bool
    recommended: bool
    recommendation_is_heuristic: bool
    cited: bool
    first_mention_position: Optional[int]
    sentiment: str  # "positive" | "neutral" | "negative" | "none"
    sentiment_quote: str
    matched_aliases: List[str] = field(default_factory=list)
    competitor_mentions: Dict[str, int] = field(default_factory=dict)
    cited_domains: List[str] = field(default_factory=list)
    list_items_count: int = 0

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


def _brand_pattern(aliases: List[str]) -> Optional[re.Pattern[str]]:
    cleaned = [re.escape(a.strip()) for a in aliases if a and a.strip()]
    if not cleaned:
        return None
    return re.compile(r"\b(" + "|".join(cleaned) + r")\b", re.I)


def _split_sentences(text: str) -> List[str]:
    return [s.strip() for s in re.split(r"(?<=[.!?])\s+|\n+", text or "") if s.strip()]


def _extract_domain(url: str) -> str:
    try:
        host = urlparse(url).hostname or ""
        return host.lower().removeprefix("www.")
    except Exception:
        return ""


def extract_run_metrics(
    *,
    answer_text: str,
    brand_aliases: List[str],
    brand_domain: str,
    competitors: Optional[List[str]] = None,
    citations: Optional[List[CitationItem]] = None,
    grounded: bool = False,
) -> ExtractionResult:
    """Extract Mentioned, Recommended (heuristic), Cited (grounded only), and quote-backed sentiment."""
    text = answer_text or ""
    pat = _brand_pattern(brand_aliases)
    matches = list(pat.finditer(text)) if pat else []
    mentioned = len(matches) > 0
    matched_aliases = sorted({m.group(0) for m in matches})

    first_pos: Optional[int] = None
    if matches:
        first_char = matches[0].start()
        prefix = text[:first_char]
        first_pos = len(prefix.split()) + 1

    list_items = _LIST_ITEM_RE.findall(text)
    sentences = _split_sentences(text)

    # Recommendation heuristic: brand appears in a list item OR in a sentence with recommendation cues
    recommended = False
    sentiment = "none"
    sentiment_quote = ""

    if mentioned and pat:
        for item in list_items:
            if pat.search(item):
                recommended = True
                break

        for sent in sentences:
            if pat.search(sent):
                if not sentiment_quote:
                    sentiment_quote = sent[:260]
                if _RECOMMEND_CUE_RE.search(sent):
                    recommended = True
                if _NEGATIVE_RE.search(sent):
                    sentiment = "negative"
                    sentiment_quote = sent[:260]
                elif _POSITIVE_RE.search(sent) and sentiment != "negative":
                    sentiment = "positive"
                    sentiment_quote = sent[:260]

        if sentiment == "none":
            sentiment = "neutral"

    # Cited: ONLY true when grounded=True and brand_domain matches a cited URL
    norm_brand_domain = brand_domain.lower().removeprefix("www.").strip()
    cited_domains = sorted({_extract_domain(c.url) for c in (citations or []) if _extract_domain(c.url)})
    cited = bool(
        grounded
        and norm_brand_domain
        and any(d == norm_brand_domain or d.endswith("." + norm_brand_domain) for d in cited_domains)
    )

    comp_mentions: Dict[str, int] = {}
    for comp in competitors or []:
        cpat = _brand_pattern([comp])
        if cpat:
            cnt = len(cpat.findall(text))
            if cnt > 0:
                comp_mentions[comp] = cnt

    return ExtractionResult(
        mentioned=mentioned,
        recommended=recommended,
        recommendation_is_heuristic=True,
        cited=cited,
        first_mention_position=first_pos,
        sentiment=sentiment,
        sentiment_quote=sentiment_quote,
        matched_aliases=matched_aliases,
        competitor_mentions=comp_mentions,
        cited_domains=cited_domains,
        list_items_count=len(list_items),
    )
