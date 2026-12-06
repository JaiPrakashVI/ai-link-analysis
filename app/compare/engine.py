"""
Deterministic structural comparison ("What they have that you don't").
Reuses Citeline's SSRF-safe fetcher and extruct/BeautifulSoup parsers.
Zero LLM calls. Every conclusion is explicitly labeled as a hypothesis.
"""

from __future__ import annotations

import difflib
import re
from dataclasses import asdict, dataclass, field
from typing import Any, Dict, List, Optional
from urllib.parse import urlparse

import extruct
import httpx
from bs4 import BeautifulSoup

from app.audit.fetcher import FetchResult, fetch_site_bundle


@dataclass
class PageStructureProfile:
    url: str
    word_count: int
    headings_count: int
    question_headings_count: int
    has_answer_first_intro: bool
    tables_count: int
    lists_count: int
    schema_types: List[str]
    has_visible_date: bool
    has_author_or_org: bool
    outbound_links_count: int
    heading_outline: List[str] = field(default_factory=list)

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


def extract_page_profile(fetch: FetchResult) -> PageStructureProfile:
    soup = BeautifulSoup(fetch.html or "", "lxml")
    clone = BeautifulSoup(fetch.html or "", "lxml")
    for tag in clone(["script", "style", "noscript", "svg", "template"]):
        tag.decompose()
    text = re.sub(r"\s+", " ", clone.get_text(" ", strip=True)).strip()
    words = len(text.split()) if text else 0

    headings = [re.sub(r"\s+", " ", h.get_text(" ", strip=True)).strip() for h in soup.find_all(["h1", "h2", "h3"])]
    headings = [h for h in headings if h]
    q_re = re.compile(r"(\?$|^(what|how|why|when|where|who|which|can|does|is|are)\b)", re.I)
    q_headings = [h for h in headings if q_re.search(h)]

    first_p = soup.find("p")
    first_p_words = len(first_p.get_text(" ", strip=True).split()) if first_p else 0
    answer_first = 15 <= first_p_words <= 90

    tables_count = len(soup.find_all("table"))
    lists_count = len(soup.find_all(["ul", "ol"]))

    schema_types: List[str] = []
    try:
        ext = extruct.extract(fetch.html or "", base_url=fetch.final_url, syntaxes=["json-ld", "microdata"], uniform=True)
        for node in ext.get("json-ld", []):
            if not isinstance(node, dict):
                continue
            nodes = node.get("@graph", [node]) if isinstance(node.get("@graph"), list) else [node]
            for n in nodes:
                t = n.get("@type")
                if isinstance(t, list):
                    schema_types.extend(str(x) for x in t)
                elif isinstance(t, str):
                    schema_types.append(t)
    except Exception:
        pass
    schema_types = sorted(set(schema_types))

    has_date = bool(
        soup.find("time")
        or soup.find("meta", attrs={"property": re.compile(r"published_time|modified_time", re.I)})
    )
    has_author = bool(
        soup.find("meta", attrs={"name": re.compile(r"^author$", re.I)})
        or any("Organization" in t or "Person" in t for t in schema_types)
    )

    host = (urlparse(fetch.final_url).hostname or "").lower()
    outbound = 0
    for a in soup.find_all("a", href=True):
        href = str(a["href"])
        if href.startswith("http"):
            ahost = (urlparse(href).hostname or "").lower()
            if ahost and ahost != host:
                outbound += 1

    return PageStructureProfile(
        url=fetch.final_url,
        word_count=words,
        headings_count=len(headings),
        question_headings_count=len(q_headings),
        has_answer_first_intro=answer_first,
        tables_count=tables_count,
        lists_count=lists_count,
        schema_types=schema_types,
        has_visible_date=has_date,
        has_author_or_org=has_author,
        outbound_links_count=outbound,
        heading_outline=headings[:15],
    )


def build_structural_diffs(yours: PageStructureProfile, theirs: PageStructureProfile) -> Dict[str, Any]:
    """Compare two page profiles in plain language, labeling every conclusion as a hypothesis."""
    diffs: List[Dict[str, Any]] = []

    if theirs.tables_count > yours.tables_count:
        diffs.append({
            "area": "Tables",
            "plain_summary": f"They have {theirs.tables_count} comparison/data table(s); your page has {yours.tables_count}.",
            "hypothesis": "Hypothesis: structured tables make pricing and feature comparisons easier for engines to quote; we cannot verify which passage was used.",
        })
    if theirs.question_headings_count > yours.question_headings_count:
        diffs.append({
            "area": "Question Headings",
            "plain_summary": f"They use {theirs.question_headings_count} question-style headings; you have {yours.question_headings_count}.",
            "hypothesis": "Hypothesis: question headings aligned to buyer queries may improve snippet matching.",
        })
    if theirs.has_answer_first_intro and not yours.has_answer_first_intro:
        diffs.append({
            "area": "Answer-First Intro",
            "plain_summary": "Their opening paragraph summarizes the answer in 15–90 words; yours does not.",
            "hypothesis": "Hypothesis: leading with a concise definition helps answer engines extract a direct summary.",
        })
    missing_schemas = sorted(set(theirs.schema_types) - set(yours.schema_types))
    if missing_schemas:
        diffs.append({
            "area": "Structured Data",
            "plain_summary": f"They include JSON-LD types you do not: {', '.join(missing_schemas)}.",
            "hypothesis": "Hypothesis: matching Schema.org entity markup clarifies page purpose for search-grounded crawlers.",
        })
    if theirs.has_visible_date and not yours.has_visible_date:
        diffs.append({
            "area": "Freshness Date",
            "plain_summary": "They display a visible published/updated date; your page does not.",
            "hypothesis": "Hypothesis: visible timestamps help engines judge whether product info is current.",
        })
    if theirs.word_count > yours.word_count * 1.5 and theirs.word_count >= 400:
        diffs.append({
            "area": "Content Depth",
            "plain_summary": f"Their page has {theirs.word_count} extractable words vs your {yours.word_count} words.",
            "hypothesis": "Hypothesis: thin raw HTML leaves less concrete detail for crawlers to cite.",
        })
    if theirs.outbound_links_count > yours.outbound_links_count + 2:
        diffs.append({
            "area": "Citations & References",
            "plain_summary": f"They link out to {theirs.outbound_links_count} external sources vs your {yours.outbound_links_count}.",
            "hypothesis": "Hypothesis: linking to verifiable benchmarks and docs can increase perceived authority.",
        })

    if not diffs:
        diffs.append({
            "area": "Comparable Structure",
            "plain_summary": "Your page matches or exceeds the cited page on structural checks.",
            "hypothesis": "Hypothesis: citation differences likely come from third-party authority, brand mentions, or phrasing rather than missing HTML structure.",
        })

    outline_diff = "\n".join(
        difflib.unified_diff(
            yours.heading_outline,
            theirs.heading_outline,
            fromfile="your-headings",
            tofile="cited-headings",
            lineterm="",
        )
    )

    return {
        "your_profile": yours.to_dict(),
        "competitor_profile": theirs.to_dict(),
        "diffs": diffs,
        "heading_diff": outline_diff,
        "honesty_note": "Every difference below is a structural hypothesis; we cannot observe which exact passage the AI engine used.",
    }


async def compare_pages(
    your_url: str,
    competitor_url: str,
    *,
    your_html_override: Optional[str] = None,
    competitor_html_override: Optional[str] = None,
    transport: Optional[httpx.AsyncBaseTransport] = None,
) -> Dict[str, Any]:
    """Fetch both pages safely (SSRF-guarded) and return structural comparison."""
    your_fetch = await fetch_site_bundle(your_url, html_override=your_html_override, transport=transport)
    comp_fetch = await fetch_site_bundle(competitor_url, html_override=competitor_html_override, transport=transport)
    your_prof = extract_page_profile(your_fetch)
    comp_prof = extract_page_profile(comp_fetch)
    result = build_structural_diffs(your_prof, comp_prof)
    result["your_url"] = your_fetch.final_url
    result["competitor_url"] = comp_fetch.final_url
    return result
