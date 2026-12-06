"""
Deterministic Source Stack domain classifier and citation aggregator.
Enforces user overrides, owned/competitor rules, versioned domains.json,
earnable rules, and strict anti-astroturf legitimate guidance.
"""

from __future__ import annotations

import json
from dataclasses import asdict, dataclass, field
from pathlib import Path
from typing import Any, Dict, List, Literal, Optional
from urllib.parse import urlparse

import tldextract

SourceCategory = Literal[
    "owned",
    "competitor",
    "forum",
    "review",
    "editorial",
    "docs",
    "social",
    "marketplace",
    "other",
]

DOMAINS_PATH = Path(__file__).with_name("domains.json")
_DOMAIN_DATA: Optional[Dict[str, Any]] = None


def load_domain_registry() -> Dict[str, Any]:
    global _DOMAIN_DATA
    if _DOMAIN_DATA is None:
        _DOMAIN_DATA = json.loads(DOMAINS_PATH.read_text(encoding="utf-8"))
    return _DOMAIN_DATA


def extract_registered_domain(url_or_host: str) -> str:
    s = (url_or_host or "").strip()
    if "://" in s:
        s = urlparse(s).hostname or s
    ext = tldextract.extract(s)
    if ext.domain and ext.suffix:
        return f"{ext.domain}.{ext.suffix}".lower()
    return s.lower().removeprefix("www.")


@dataclass
class ClassifiedSource:
    domain: str
    category: SourceCategory
    earnable: bool
    earnable_rule: str
    legitimate_next_step: str
    overridden: bool = False
    citations_count: int = 0
    urls: List[str] = field(default_factory=list)
    prompt_ids: List[str] = field(default_factory=list)
    provenance_mix: Dict[str, int] = field(default_factory=dict)

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


def earnable_rule_for_category(category: SourceCategory, domain: str) -> tuple[bool, str, str]:
    """Return (earnable, explicit_rule, legitimate_next_step) respecting ethics-no-astroturf.md."""
    if category == "owned":
        return (
            False,
            "Owned domain -> fix directly on your site.",
            "Improve structured data, headings, and answer-first copy on your own cited pages.",
        )
    if category == "competitor":
        return (
            False,
            "Competitor domain -> not earnable.",
            "Run a structural comparison against this URL and improve your own matching page.",
        )
    if "wikipedia.org" in domain or category == "docs":
        return (
            False,
            "Reference/docs site -> follow their rules; do not self-promote.",
            "Follow Wikipedia WP:COI or docs guidelines. Earn neutral third-party coverage instead of editing references yourself.",
        )
    if category == "forum":
        return (
            True,
            "Forum/community -> earnable through genuine, disclosed participation.",
            "Answer real user questions authentically following subreddit/forum self-promotion rules and disclose your affiliation.",
        )
    if category == "review":
        return (
            True,
            "Review site -> earnable via verified product profile & real customer feedback.",
            "Claim your official vendor profile, keep pricing/specs accurate, and invite authentic reviews without incentives or fakes.",
        )
    if category == "editorial":
        return (
            True,
            "Editorial/news -> earnable via transparent pitching & benchmarks.",
            "Share verifiable product benchmarks, data, or founder stories with editors.",
        )
    if category == "marketplace":
        return (
            True,
            "Marketplace/directory -> earnable by completing your official listing.",
            "Update your official app/package listing description, screenshots, and documentation links.",
        )
    if category == "social":
        return (
            True,
            "Social profile -> earnable via official channel publishing.",
            "Link your verified social profile in Organization sameAs JSON-LD and publish helpful demos.",
        )
    return (
        False,
        "Other / unclassified -> inspect page manually before acting.",
        "Review whether this site accepts official listings or editorial submissions.",
    )


def classify_domain(
    url_or_domain: str,
    *,
    owned_domains: Optional[List[str]] = None,
    competitor_domains: Optional[List[str]] = None,
    overrides: Optional[Dict[str, SourceCategory]] = None,
) -> tuple[str, SourceCategory, bool]:
    """Return (registered_domain, category, was_overridden)."""
    raw = (url_or_domain or "").strip().lower()
    host = (urlparse(raw).hostname or raw) if "://" in raw else raw.split("/")[0]
    host = host.removeprefix("www.")
    reg = extract_registered_domain(host)

    ovr = overrides or {}
    if reg in ovr:
        return reg, ovr[reg], True
    if host in ovr:
        return reg, ovr[host], True

    owned_set = {extract_registered_domain(d) for d in (owned_domains or []) if d}
    if reg in owned_set or host in owned_set:
        return reg, "owned", False

    comp_set = {extract_registered_domain(d) for d in (competitor_domains or []) if d}
    if reg in comp_set or host in comp_set:
        return reg, "competitor", False

    registry = load_domain_registry()["domains"]
    if host in registry:
        return reg, registry[host], False
    if reg in registry:
        return reg, registry[reg], False

    # Heuristics for unknown domains
    if host.startswith("docs.") or "/docs" in raw or "wiki" in host:
        return reg, "docs", False
    if "forum" in host or "community" in host:
        return reg, "forum", False
    if "review" in host or "alternatives" in host:
        return reg, "review", False
    if "news" in host or "blog" in host:
        return reg, "editorial", False

    return reg, "other", False


def aggregate_sources(
    entries: List[Dict[str, Any]],
    *,
    owned_domains: Optional[List[str]] = None,
    competitor_domains: Optional[List[str]] = None,
    overrides: Optional[Dict[str, SourceCategory]] = None,
) -> List[ClassifiedSource]:
    """Aggregate cited URLs across api-grounded, model-knowledge, and user-pasted rows."""
    by_domain: Dict[str, ClassifiedSource] = {}

    for row in entries:
        url = str(row.get("url", "")).strip()
        if not url:
            continue
        prompt_id = str(row.get("prompt_id", ""))
        provenance = str(row.get("provenance", "api-grounded"))

        reg, cat, was_ovr = classify_domain(
            url,
            owned_domains=owned_domains,
            competitor_domains=competitor_domains,
            overrides=overrides,
        )
        if reg not in by_domain:
            earnable, rule, next_step = earnable_rule_for_category(cat, reg)
            by_domain[reg] = ClassifiedSource(
                domain=reg,
                category=cat,
                earnable=earnable,
                earnable_rule=rule,
                legitimate_next_step=next_step,
                overridden=was_ovr,
            )

        src = by_domain[reg]
        src.citations_count += 1
        if url not in src.urls and len(src.urls) < 12:
            src.urls.append(url)
        if prompt_id and prompt_id not in src.prompt_ids:
            src.prompt_ids.append(prompt_id)
        src.provenance_mix[provenance] = src.provenance_mix.get(provenance, 0) + 1

    return sorted(by_domain.values(), key=lambda s: s.citations_count, reverse=True)
