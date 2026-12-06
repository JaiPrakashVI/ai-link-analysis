"""
Deterministic, zero-LLM static AI readiness checks and scoring.

Implements the rubric documented in ``docs/audit/rubric.md``:
1. AI Crawler Access (20 pts) - Protego + crawlers.json
2. Raw HTML Visibility (15 pts) - Heuristic (no headless browser)
3. Structured Data (20 pts) - extruct JSON-LD & microdata
4. Answer-Readiness (15 pts) - Heuristic scannability & attribution
5. Entity Clarity (15 pts) - Brand consistency, About/Contact, sameAs
6. Basics & Indexability (15 pts) - HTTPS, canonical, meta, sitemap, noindex
7. llms.txt (0 pts, informational) & PageSpeed (0 pts, not-measured without key)
"""

from __future__ import annotations

import json
import re
from dataclasses import asdict, dataclass, field
from pathlib import Path
from typing import Any, Dict, List, Literal, Optional
from urllib.parse import urlparse

import extruct
import httpx
import tldextract
from bs4 import BeautifulSoup
from protego import Protego

from app.audit.fetcher import FetchResult

CheckStatus = Literal["pass", "warn", "fail", "not-measured"]
Severity = Literal["critical", "high", "medium", "low", "info"]

RUBRIC_VERSION = "v1.0"
CRAWLERS_PATH = Path(__file__).with_name("crawlers.json")

_CRAWLER_CACHE: Optional[Dict[str, Any]] = None


def load_crawlers_catalog() -> Dict[str, Any]:
    """Load the versioned AI crawler registry from crawlers.json."""
    global _CRAWLER_CACHE
    if _CRAWLER_CACHE is None:
        _CRAWLER_CACHE = json.loads(CRAWLERS_PATH.read_text(encoding="utf-8"))
    return _CRAWLER_CACHE


@dataclass
class CheckResult:
    id: str
    category: str
    title: str
    status: CheckStatus
    points: float
    max_points: float
    severity: Severity
    evidence: str
    why: str
    fix_summary: str
    is_heuristic: bool = False
    details: Dict[str, Any] = field(default_factory=dict)

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


@dataclass
class AuditAnalysis:
    score: int
    rubric_version: str
    disclaimer: str
    checks: List[CheckResult]
    categories: List[Dict[str, Any]]
    site_facts: Dict[str, Any]

    def to_dict(self) -> Dict[str, Any]:
        return {
            "score": self.score,
            "rubric_version": self.rubric_version,
            "disclaimer": self.disclaimer,
            "checks": [c.to_dict() for c in self.checks],
            "categories": self.categories,
            "site_facts": self.site_facts,
        }


def _clean_text(text: str) -> str:
    return re.sub(r"\s+", " ", text or "").strip()


def _extract_visible_text(soup: BeautifulSoup) -> str:
    """Extract visible text from raw HTML after stripping non-content tags."""
    clone = BeautifulSoup(str(soup), "lxml")
    for tag in clone(["script", "style", "noscript", "svg", "template"]):
        tag.decompose()
    return _clean_text(clone.get_text(" ", strip=True))


def _flatten_jsonld_items(raw_items: List[Any]) -> List[Dict[str, Any]]:
    """Flatten JSON-LD @graph lists into a flat list of typed objects."""
    flattened: List[Dict[str, Any]] = []
    for item in raw_items or []:
        if not isinstance(item, dict):
            continue
        graph = item.get("@graph")
        if isinstance(graph, list):
            for node in graph:
                if isinstance(node, dict):
                    flattened.append(node)
        else:
            flattened.append(item)
    return flattened


def _get_schema_types(node: Dict[str, Any]) -> List[str]:
    raw_type = node.get("@type")
    if isinstance(raw_type, list):
        return [str(t) for t in raw_type]
    if isinstance(raw_type, str):
        return [raw_type]
    return []


def check_robots_ai_crawlers(fetch: FetchResult) -> CheckResult:
    """Check robots.txt against AI search, user-fetch, and training crawlers using Protego."""
    catalog = load_crawlers_catalog()
    crawlers = catalog["crawlers"]
    parsed_url = urlparse(fetch.final_url)
    target_path = parsed_url.path or "/"
    if parsed_url.query:
        target_path = f"{target_path}?{parsed_url.query}"

    robots_text = fetch.robots_txt or ""
    has_robots = fetch.robots_status == 200 and bool(robots_text.strip())
    rp = Protego.parse(robots_text) if has_robots else Protego.parse("")

    bot_results: List[Dict[str, Any]] = []
    blocked_search_bots: List[str] = []
    blocked_training_bots: List[str] = []

    for bot in crawlers:
        ua = bot["user_agent"]
        allowed_root = rp.can_fetch("/", ua) if has_robots else True
        allowed_target = rp.can_fetch(target_path, ua) if has_robots else True
        allowed = bool(allowed_root and allowed_target)
        bot_results.append(
            {
                "user_agent": ua,
                "operator": bot["operator"],
                "role": bot["role"],
                "allowed": allowed,
                "description": bot["description"],
                "source": bot["source"],
            }
        )
        if not allowed:
            if bot["role"] == "search":
                blocked_search_bots.append(ua)
            elif bot["role"] == "training":
                blocked_training_bots.append(ua)

    max_pts = 20.0
    if fetch.robots_status is None:
        return CheckResult(
            id="robots_ai_crawlers",
            category="AI Crawler Access",
            title="AI search crawlers can access your site",
            status="not-measured",
            points=0.0,
            max_points=0.0,
            severity="info",
            evidence="Not measured in pasted-HTML mode (robots.txt was not fetched).",
            why="AI answer engines check robots.txt before reading your pages.",
            fix_summary="Run a live URL scan to inspect robots.txt rules.",
            is_heuristic=False,
            details={"robots_status": None, "robots_present": False, "bots": []},
        )
    if fetch.robots_status >= 500:
        status: CheckStatus = "warn"
        points = 10.0
        severity: Severity = "medium"
        evidence = f"robots.txt returned HTTP {fetch.robots_status}; AI search bots may retry or skip indexing."
    elif blocked_search_bots:
        status = "fail"
        points = 0.0
        severity = "critical"
        evidence = (
            f"robots.txt blocks AI search crawlers: {', '.join(blocked_search_bots)}."
        )
    else:
        status = "pass"
        points = max_pts
        severity = "info"
        if not has_robots:
            evidence = "No robots.txt found (HTTP 404/empty), so all AI search crawlers are allowed by default."
        elif blocked_training_bots:
            evidence = (
                "All AI search crawlers are allowed. Training-only bots blocked (no score penalty): "
                + ", ".join(blocked_training_bots)
                + "."
            )
        else:
            evidence = "robots.txt allows all tracked AI search crawlers (OAI-SearchBot, Claude-SearchBot, PerplexityBot, Googlebot, Applebot)."

    return CheckResult(
        id="robots_ai_crawlers",
        category="AI Crawler Access",
        title="AI search crawlers can access your site",
        status=status,
        points=points,
        max_points=max_pts,
        severity=severity,
        evidence=evidence,
        why=(
            "AI answer engines use dedicated search bots (like OAI-SearchBot, Claude-SearchBot, and PerplexityBot) "
            "to read and cite live pages. Blocking search bots removes your site from cited answers; blocking training bots does not."
        ),
        fix_summary=(
            "Allow AI search bots in robots.txt while optionally keeping Disallow rules for training-only bots."
        ),
        is_heuristic=False,
        details={
            "robots_status": fetch.robots_status,
            "robots_present": has_robots,
            "crawlers_last_verified": catalog["last_verified"],
            "blocked_search_bots": blocked_search_bots,
            "blocked_training_bots": blocked_training_bots,
            "bots": bot_results,
        },
    )


def check_raw_html_visibility(fetch: FetchResult, soup: BeautifulSoup) -> CheckResult:
    """Heuristic check for extractable content in the raw HTML response."""
    visible_text = _extract_visible_text(soup)
    char_count = len(visible_text)
    word_count = len(visible_text.split()) if visible_text else 0

    spa_markers = []
    for marker_id in ("root", "app", "__next", "__nuxt"):
        el = soup.find(id=marker_id)
        if el is not None and len(_clean_text(el.get_text(" ", strip=True))) < 40:
            spa_markers.append(f"#{marker_id}")

    has_noscript = soup.find("noscript") is not None
    max_pts = 15.0

    if char_count >= 600 and not spa_markers:
        status: CheckStatus = "pass"
        points = max_pts
        severity: Severity = "info"
        evidence = f"Extracted {word_count} words ({char_count} characters) directly from raw HTML."
    elif char_count >= 150 or (spa_markers and char_count >= 120):
        status = "warn"
        points = 7.5
        severity = "medium"
        marker_note = f" Empty app shell detected ({', '.join(spa_markers)})." if spa_markers else ""
        evidence = f"Only {word_count} words ({char_count} chars) found in raw HTML.{marker_note}"
    else:
        status = "fail"
        points = 0.0
        severity = "high"
        marker_note = f" Empty JS shell ({', '.join(spa_markers)})" if spa_markers else " Very little text"
        noscript_note = " with <noscript> fallback" if has_noscript else " and no <noscript> fallback"
        evidence = f"{marker_note}{noscript_note}: only {word_count} words ({char_count} chars) in raw HTML."

    return CheckResult(
        id="raw_html_visibility",
        category="Raw HTML Visibility",
        title="Content is readable without running JavaScript",
        status=status,
        points=points,
        max_points=max_pts,
        severity=severity,
        evidence=evidence,
        why=(
            "Many AI fetchers read only the initial HTML response and skip client-side JavaScript. "
            "If your main copy renders only after JS runs, crawlers see a blank page. (Heuristic check; no headless browser used.)"
        ),
        fix_summary="Server-render or pre-render your key landing copy, headings, and FAQ content in the initial HTML.",
        is_heuristic=True,
        details={
            "char_count": char_count,
            "word_count": word_count,
            "empty_spa_markers": spa_markers,
            "has_noscript": has_noscript,
        },
    )


def check_structured_data(fetch: FetchResult) -> CheckResult:
    """Inspect JSON-LD and Microdata via extruct."""
    max_pts = 20.0
    try:
        extracted = extruct.extract(
            fetch.html or "",
            base_url=fetch.final_url,
            syntaxes=["json-ld", "microdata"],
            uniform=True,
        )
    except Exception as exc:
        return CheckResult(
            id="structured_data",
            category="Structured Data",
            title="Structured data (JSON-LD) is valid and complete",
            status="warn",
            points=10.0,
            max_points=max_pts,
            severity="medium",
            evidence=f"Structured data parser encountered malformed markup ({type(exc).__name__}).",
            why="Valid JSON-LD helps search and AI systems identify your brand, products, and FAQs unambiguously.",
            fix_summary="Validate and embed clean JSON-LD blocks for Organization, WebSite, and FAQPage.",
            is_heuristic=False,
            details={"parse_error": str(exc)},
        )

    jsonld_nodes = _flatten_jsonld_items(extracted.get("json-ld", []))
    microdata_nodes = extracted.get("microdata", [])

    found_types: List[str] = []
    missing_fields: List[str] = []
    key_types = {
        "Organization",
        "WebSite",
        "Product",
        "Article",
        "BlogPosting",
        "NewsArticle",
        "FAQPage",
        "SoftwareApplication",
        "Person",
        "LocalBusiness",
    }

    for node in jsonld_nodes:
        types = _get_schema_types(node)
        found_types.extend(types)
        if "Organization" in types or "LocalBusiness" in types:
            if not node.get("name"):
                missing_fields.append("Organization.name")
            if not node.get("url"):
                missing_fields.append("Organization.url")
        if "WebSite" in types:
            if not node.get("name"):
                missing_fields.append("WebSite.name")
            if not node.get("url"):
                missing_fields.append("WebSite.url")
        if "FAQPage" in types and not node.get("mainEntity"):
            missing_fields.append("FAQPage.mainEntity")
        if any(t in types for t in ("Article", "BlogPosting", "NewsArticle")):
            if not node.get("headline"):
                missing_fields.append("Article.headline")
            if not node.get("datePublished"):
                missing_fields.append("Article.datePublished")
        if "Product" in types and not node.get("name"):
            missing_fields.append("Product.name")

    for node in microdata_nodes:
        raw_type = str(node.get("type", ""))
        if raw_type:
            found_types.append(raw_type.rsplit("/", 1)[-1])

    unique_types = sorted(set(found_types))
    has_key_type = any(t in key_types for t in unique_types)

    if has_key_type and not missing_fields:
        status: CheckStatus = "pass"
        points = max_pts
        severity: Severity = "info"
        evidence = f"Found complete structured data types: {', '.join(unique_types)}."
    elif unique_types:
        status = "warn"
        points = 10.0
        severity = "medium"
        miss_note = f" Missing fields: {', '.join(sorted(set(missing_fields)))}." if missing_fields else ""
        evidence = f"Found schema types ({', '.join(unique_types)}), but key details are incomplete.{miss_note}"
    else:
        status = "fail"
        points = 0.0
        severity = "high"
        evidence = "No JSON-LD or Microdata structured data found on this page."

    return CheckResult(
        id="structured_data",
        category="Structured Data",
        title="Structured data (JSON-LD) identifies your site",
        status=status,
        points=points,
        max_points=max_pts,
        severity=severity,
        evidence=evidence,
        why=(
            "JSON-LD gives crawlers machine-readable facts about who you are, what your product does, "
            "and direct Q&A pairs without guessing from page layout."
        ),
        fix_summary="Add Organization, WebSite, and FAQPage JSON-LD blocks inside <head>.",
        is_heuristic=False,
        details={
            "found_types": unique_types,
            "missing_fields": sorted(set(missing_fields)),
            "jsonld_count": len(jsonld_nodes),
            "microdata_count": len(microdata_nodes),
        },
    )


def check_answer_readiness(soup: BeautifulSoup) -> CheckResult:
    """Heuristic check for scannable Q&A structure, concise answers, lists, dates, and authors."""
    headings = [_clean_text(h.get_text(" ", strip=True)) for h in soup.find_all(["h1", "h2", "h3"])]
    question_re = re.compile(r"(\?$|^(what|how|why|when|where|who|which|can|does|is|are)\b)", re.I)
    question_headings = [h for h in headings if h and question_re.search(h)]

    paragraphs = [_clean_text(p.get_text(" ", strip=True)) for p in soup.find_all("p")]
    concise_paragraphs = [p for p in paragraphs if 18 <= len(p.split()) <= 95]

    lists_or_tables = len(soup.find_all(["ul", "ol", "table"]))
    has_date = bool(
        soup.find("time")
        or soup.find("meta", attrs={"property": re.compile(r"published_time|modified_time", re.I)})
        or soup.find("meta", attrs={"name": re.compile(r"date|pubdate", re.I)})
    )
    has_author = bool(
        soup.find("meta", attrs={"name": re.compile(r"^author$", re.I)})
        or soup.find("a", attrs={"rel": lambda v: v and "author" in v})
    )

    signals = sum(
        [
            bool(question_headings),
            bool(concise_paragraphs),
            lists_or_tables >= 1,
            has_date,
            has_author,
        ]
    )

    max_pts = 15.0
    if signals >= 3:
        status: CheckStatus = "pass"
        points = max_pts
        severity: Severity = "info"
    elif signals >= 1:
        status = "warn"
        points = 7.5
        severity = "medium"
    else:
        status = "fail"
        points = 0.0
        severity = "medium"

    evidence = (
        f"Detected {len(question_headings)} question headings, {len(concise_paragraphs)} concise answer-sized paragraphs, "
        f"{lists_or_tables} lists/tables, date={'yes' if has_date else 'no'}, author={'yes' if has_author else 'no'}."
    )

    return CheckResult(
        id="answer_readiness",
        category="Answer-Readiness",
        title="Page uses clear, quotable answer structure",
        status=status,
        points=points,
        max_points=max_pts,
        severity=severity,
        evidence=evidence,
        why=(
            "Answer engines quote pages that state direct answers right after question-style headings, "
            "backed by scannable lists, tables, and visible dates. (Heuristic check.)"
        ),
        fix_summary="Add an answer-first FAQ section with question headings and 2–3 sentence direct answers.",
        is_heuristic=True,
        details={
            "question_headings": question_headings[:5],
            "concise_paragraph_count": len(concise_paragraphs),
            "lists_or_tables": lists_or_tables,
            "has_date": has_date,
            "has_author": has_author,
        },
    )


def check_entity_clarity(fetch: FetchResult, soup: BeautifulSoup) -> CheckResult:
    """Check brand consistency across title/h1/domain, About/Contact links, and sameAs."""
    title_text = _clean_text(soup.title.get_text(" ", strip=True)) if soup.title else ""
    h1_el = soup.find("h1")
    h1_text = _clean_text(h1_el.get_text(" ", strip=True)) if h1_el else ""

    ext = tldextract.extract(fetch.final_url)
    domain_token = (ext.domain or "").lower()

    about_or_contact = False
    for a in soup.find_all("a", href=True):
        href = str(a["href"]).lower()
        text = _clean_text(a.get_text(" ", strip=True)).lower()
        if any(k in href or k in text for k in ("about", "contact", "company", "team")):
            about_or_contact = True
            break

    same_as_links: List[str] = []
    for script in soup.find_all("script", attrs={"type": "application/ld+json"}):
        try:
            data = json.loads(script.string or "{}")
            for node in _flatten_jsonld_items(data if isinstance(data, list) else [data]):
                sa = node.get("sameAs")
                if isinstance(sa, list):
                    same_as_links.extend(str(x) for x in sa)
                elif isinstance(sa, str):
                    same_as_links.append(sa)
        except Exception:
            continue

    brand_in_title = bool(domain_token and domain_token in title_text.lower()) or bool(title_text)
    has_h1 = bool(h1_text)
    max_pts = 15.0

    if brand_in_title and has_h1 and (about_or_contact or same_as_links):
        status: CheckStatus = "pass"
        points = max_pts
        severity: Severity = "info"
        evidence = (
            f"Clear brand identity across <title> and <h1>, with "
            f"{'About/Contact links' if about_or_contact else 'sameAs profiles'}."
        )
    elif title_text or h1_text:
        status = "warn"
        points = 7.5
        severity = "medium"
        missing = []
        if not has_h1:
            missing.append("<h1> heading")
        if not about_or_contact:
            missing.append("About/Contact link")
        if not same_as_links:
            missing.append("sameAs social links in JSON-LD")
        evidence = f"Partial entity signals; missing {', '.join(missing)}."
    else:
        status = "fail"
        points = 0.0
        severity = "high"
        evidence = "Missing both <title> and <h1>, making it hard to identify who runs this site."

    return CheckResult(
        id="entity_clarity",
        category="Entity Clarity",
        title="Brand and entity identity are unmistakable",
        status=status,
        points=points,
        max_points=max_pts,
        severity=severity,
        evidence=evidence,
        why=(
            "AI models verify who a site belongs to by cross-checking the domain, <title>, <h1>, "
            "About/Contact pages, and official social links (sameAs)."
        ),
        fix_summary="Align your brand name in <title> and <h1>, link an About/Contact page, and add sameAs URLs to Organization JSON-LD.",
        is_heuristic=False,
        details={
            "title": title_text,
            "h1": h1_text,
            "domain_token": domain_token,
            "has_about_or_contact": about_or_contact,
            "same_as_count": len(same_as_links),
        },
    )


def check_basics_indexability(fetch: FetchResult, soup: BeautifulSoup) -> CheckResult:
    """Check HTTPS, HTTP 200, canonical, title, meta description, sitemap.xml, and noindex/nosnippet."""
    is_https = fetch.final_url.startswith("https://")
    is_200 = fetch.status_code == 200

    title_text = _clean_text(soup.title.get_text(" ", strip=True)) if soup.title else ""
    meta_desc_el = soup.find("meta", attrs={"name": re.compile(r"^description$", re.I)})
    meta_desc = _clean_text(meta_desc_el.get("content", "")) if meta_desc_el else ""

    canonical_el = next(
        (el for el in soup.find_all("link") if "canonical" in [str(x).lower() for x in (el.get("rel") or [])]),
        None,
    )
    canonical_href = _clean_text(canonical_el.get("href", "")) if canonical_el else ""

    robots_meta_el = soup.find("meta", attrs={"name": re.compile(r"^robots$", re.I)})
    robots_meta = _clean_text(robots_meta_el.get("content", "")).lower() if robots_meta_el else ""
    x_robots = fetch.headers.get("x-robots-tag", "").lower()

    has_noindex = "noindex" in robots_meta or "noindex" in x_robots
    has_nosnippet = "nosnippet" in robots_meta or "nosnippet" in x_robots

    max_pts = 15.0
    if has_noindex or not is_200 or not is_https:
        status: CheckStatus = "fail"
        points = 0.0
        severity: Severity = "critical" if has_noindex else "high"
        reasons = []
        if has_noindex:
            reasons.append("noindex directive blocks search & AI indexing")
        if not is_https:
            reasons.append("page is not served over HTTPS")
        if not is_200:
            reasons.append(f"HTTP status {fetch.status_code}")
        evidence = "; ".join(reasons) + "."
    else:
        missing = []
        if not title_text:
            missing.append("<title>")
        if not meta_desc:
            missing.append("meta description")
        if not canonical_href:
            missing.append("rel=canonical")
        if not fetch.sitemap_present:
            missing.append("sitemap.xml")
        if has_nosnippet:
            missing.append("remove nosnippet directive")

        if not missing:
            status = "pass"
            points = max_pts
            severity = "info"
            evidence = "HTTPS, HTTP 200, title, meta description, canonical tag, and sitemap.xml are all present."
        else:
            status = "warn"
            points = 7.5
            severity = "medium"
            evidence = f"Page is indexable over HTTPS, but missing: {', '.join(missing)}."

    return CheckResult(
        id="basics_indexability",
        category="Basics & Indexability",
        title="Core SEO & indexability tags are in place",
        status=status,
        points=points,
        max_points=max_pts,
        severity=severity,
        evidence=evidence,
        why=(
            "Search-grounded AI engines still rely on fundamental web hygiene—HTTPS, clean canonical URLs, "
            "meta descriptions, and sitemaps—to discover and attribute pages."
        ),
        fix_summary="Add missing <meta name='description'>, <link rel='canonical'>, or sitemap.xml, and ensure noindex is not set.",
        is_heuristic=False,
        details={
            "https": is_https,
            "status_code": fetch.status_code,
            "has_title": bool(title_text),
            "has_meta_description": bool(meta_desc),
            "canonical": canonical_href,
            "sitemap_present": fetch.sitemap_present,
            "has_noindex": has_noindex,
            "has_nosnippet": has_nosnippet,
        },
    )


def check_llms_txt(fetch: FetchResult) -> CheckResult:
    """Informational 0-point check for /llms.txt."""
    content = (fetch.llms_txt or "").strip()
    valid = fetch.llms_status == 200 and len(content) >= 20 and ("#" in content or "http" in content)
    if valid:
        status: CheckStatus = "pass"
        evidence = f"Found /llms.txt ({len(content)} chars)."
    else:
        status = "warn"
        evidence = "No /llms.txt found (0-point informational check; citation impact is not yet proven)."

    return CheckResult(
        id="llms_txt",
        category="llms.txt & Speed",
        title="llms.txt summary file (optional)",
        status=status,
        points=0.0,
        max_points=0.0,
        severity="low",
        evidence=evidence,
        why=(
            "llms.txt is a proposed Markdown file at /llms.txt that gives AI assistants a clean summary of your site's key pages. "
            "Its impact on rankings is unproven, so missing it never lowers your score."
        ),
        fix_summary="Publish a concise /llms.txt Markdown index of your homepage, docs, pricing, and about pages.",
        is_heuristic=False,
        details={"llms_status": fetch.llms_status, "llms_length": len(content)},
    )


async def check_pagespeed(
    fetch: FetchResult,
    pagespeed_api_key: Optional[str] = None,
    transport: Optional[httpx.AsyncBaseTransport] = None,
) -> CheckResult:
    """Optional PageSpeed Insights check; returns not-measured when no key is configured."""
    if not pagespeed_api_key:
        return CheckResult(
            id="pagespeed",
            category="llms.txt & Speed",
            title="PageSpeed performance (optional)",
            status="not-measured",
            points=0.0,
            max_points=0.0,
            severity="info",
            evidence="Not measured: no PageSpeed API key configured (never lowers your score).",
            why="Fast pages are easier for crawlers to fetch within timeout budgets.",
            fix_summary="Configure a free Google PageSpeed Insights API key to include performance metrics.",
            is_heuristic=False,
            details={"measured": False},
        )

    endpoint = "https://www.googleapis.com/pagespeedonline/v5/runPagespeed"
    try:
        async with httpx.AsyncClient(timeout=8.0, transport=transport) as client:
            resp = await client.get(
                endpoint,
                params={"url": fetch.final_url, "key": pagespeed_api_key, "strategy": "mobile"},
            )
            resp.raise_for_status()
            payload = resp.json()
            perf = payload["lighthouseResult"]["categories"]["performance"]["score"]
            perf_pct = int(round(float(perf) * 100))
            return CheckResult(
                id="pagespeed",
                category="llms.txt & Speed",
                title="PageSpeed performance (mobile)",
                status="pass" if perf_pct >= 75 else "warn",
                points=0.0,
                max_points=0.0,
                severity="info" if perf_pct >= 75 else "low",
                evidence=f"Mobile Lighthouse performance score: {perf_pct}/100.",
                why="Fast pages reduce crawler timeouts and improve user experience.",
                fix_summary="Optimize large images and blocking scripts if score is below 75.",
                is_heuristic=False,
                details={"measured": True, "performance_score": perf_pct},
            )
    except Exception as exc:
        return CheckResult(
            id="pagespeed",
            category="llms.txt & Speed",
            title="PageSpeed performance (optional)",
            status="not-measured",
            points=0.0,
            max_points=0.0,
            severity="info",
            evidence=f"Not measured: PageSpeed request unavailable ({type(exc).__name__}).",
            why="Fast pages reduce crawler timeouts.",
            fix_summary="Retry later or inspect Lighthouse locally.",
            is_heuristic=False,
            details={"measured": False, "error": str(exc)},
        )


async def run_all_checks(
    fetch: FetchResult,
    pagespeed_api_key: Optional[str] = None,
    pagespeed_transport: Optional[httpx.AsyncBaseTransport] = None,
) -> AuditAnalysis:
    """Run all 8 deterministic checks and compute the weighted 0–100 score."""
    soup = BeautifulSoup(fetch.html or "", "lxml")

    checks = [
        check_robots_ai_crawlers(fetch),
        check_raw_html_visibility(fetch, soup),
        check_structured_data(fetch),
        check_answer_readiness(soup),
        check_entity_clarity(fetch, soup),
        check_basics_indexability(fetch, soup),
        check_llms_txt(fetch),
        await check_pagespeed(fetch, pagespeed_api_key=pagespeed_api_key, transport=pagespeed_transport),
    ]

    earned = sum(c.points for c in checks if c.status != "not-measured")
    possible = sum(c.max_points for c in checks if c.status != "not-measured")
    score = int(round((earned / possible) * 100)) if possible > 0 else 0

    categories = [
        {
            "id": c.id,
            "name": c.category,
            "status": c.status,
            "points": c.points,
            "max_points": c.max_points,
        }
        for c in checks
    ]

    title_text = _clean_text(soup.title.get_text(" ", strip=True)) if soup.title else ""
    meta_desc_el = soup.find("meta", attrs={"name": re.compile(r"^description$", re.I)})
    meta_desc = _clean_text(meta_desc_el.get("content", "")) if meta_desc_el else ""
    h1_el = soup.find("h1")
    h1_text = _clean_text(h1_el.get_text(" ", strip=True)) if h1_el else ""

    ext = tldextract.extract(fetch.final_url)
    brand_guess = title_text.split("|")[0].split("—")[0].split("-")[0].strip() or ext.domain.capitalize()

    site_facts = {
        "url": fetch.final_url,
        "domain": f"{ext.domain}.{ext.suffix}" if ext.suffix else ext.domain,
        "brand_name": brand_guess,
        "title": title_text,
        "description": meta_desc,
        "h1": h1_text,
    }

    return AuditAnalysis(
        score=score,
        rubric_version=RUBRIC_VERSION,
        disclaimer=(
            "Measures technical and structural AI & search readiness (0–100). "
            "Not a prediction of AI rankings or guaranteed citations."
        ),
        checks=checks,
        categories=categories,
        site_facts=site_facts,
    )
