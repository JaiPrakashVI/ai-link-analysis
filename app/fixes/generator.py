"""
Deterministic, zero-LLM fix generator for Citeline static AI readiness audits.

Produces ready-to-ship snippets (robots.txt, llms.txt, JSON-LD, FAQ blocks,
and meta/canonical tags) with unified diffs and explicit TODO placeholders for
any facts the user has not supplied.
"""

from __future__ import annotations

import difflib
import json
from dataclasses import asdict, dataclass
from typing import Any, Dict, List, Literal, Optional

from app.audit.checks import AuditAnalysis, CheckResult
from app.audit.fetcher import FetchResult

Effort = Literal["S", "M", "L"]


@dataclass
class FixItem:
    id: str
    check_id: str
    title: str
    target_file: str
    effort: Effort
    severity: str
    why: str
    evidence: str
    expected_effect: str
    snippet: str
    unified_diff: str
    uses_todo_placeholders: bool

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


def _unified_diff(before: str, after: str, filename: str) -> str:
    before_lines = (before or "").splitlines(keepends=True)
    after_lines = (after or "").splitlines(keepends=True)
    diff = difflib.unified_diff(
        before_lines,
        after_lines,
        fromfile=f"a/{filename}",
        tofile=f"b/{filename}",
        lineterm="",
    )
    return "\n".join(line.rstrip("\n") for line in diff)


def _resolve_facts(analysis: AuditAnalysis, user_facts: Optional[Dict[str, str]] = None) -> Dict[str, str]:
    """Merge extracted site_facts with user-supplied facts, using TODO placeholders for unknowns."""
    sf = analysis.site_facts or {}
    uf = {k: (v or "").strip() for k, v in (user_facts or {}).items()}

    brand = uf.get("brand_name") or sf.get("brand_name") or "TODO: Your Brand Name"
    url = sf.get("url") or "https://example.com"
    summary = uf.get("summary") or sf.get("description") or "TODO: One-sentence description of what your product or site does."
    product_name = uf.get("product_name") or brand
    audience = uf.get("audience") or "TODO: Who this is for (e.g., indie founders, students, small teams)"
    same_as = uf.get("same_as_url") or "TODO: https://github.com/your-org-or-social-profile"
    faq_q1 = uf.get("faq_q1") or f"What does {brand} do?"
    faq_a1 = uf.get("faq_a1") or summary

    return {
        "brand_name": brand,
        "url": url,
        "domain": sf.get("domain") or "example.com",
        "summary": summary,
        "product_name": product_name,
        "audience": audience,
        "same_as_url": same_as,
        "faq_q1": faq_q1,
        "faq_a1": faq_a1,
    }


def _check_map(analysis: AuditAnalysis) -> Dict[str, CheckResult]:
    return {c.id: c for c in analysis.checks}


def generate_fixes(
    fetch: FetchResult,
    analysis: AuditAnalysis,
    user_facts: Optional[Dict[str, str]] = None,
) -> List[FixItem]:
    """Generate prioritized deterministic fixes from audit findings and optional user facts."""
    facts = _resolve_facts(analysis, user_facts)
    checks = _check_map(analysis)
    fixes: List[FixItem] = []

    # 1. robots.txt fix
    robots_check = checks.get("robots_ai_crawlers")
    if robots_check and robots_check.status in ("fail", "warn"):
        robots_snippet = (
            "# Allow AI search & citation crawlers\n"
            "User-agent: OAI-SearchBot\nAllow: /\n\n"
            "User-agent: Claude-SearchBot\nAllow: /\n\n"
            "User-agent: PerplexityBot\nAllow: /\n\n"
            "User-agent: Googlebot\nAllow: /\n\n"
            "User-agent: Applebot\nAllow: /\n\n"
            "# Optional: keep training-only bots blocked without hurting search citations\n"
            "# User-agent: GPTBot\n# Disallow: /\n\n"
            f"Sitemap: {facts['url'].rstrip('/')}/sitemap.xml\n"
        )
        fixes.append(
            FixItem(
                id="fix-robots-ai-crawlers",
                check_id="robots_ai_crawlers",
                title="Allow AI search crawlers in robots.txt",
                target_file="robots.txt",
                effort="S",
                severity=robots_check.severity,
                why=robots_check.why,
                evidence=robots_check.evidence,
                expected_effect=(
                    "Hypothesis: unblocking AI search bots lets engines fetch and cite your pages; "
                    "it does not guarantee citations."
                ),
                snippet=robots_snippet,
                unified_diff=_unified_diff(fetch.robots_txt or "", robots_snippet, "robots.txt"),
                uses_todo_placeholders=False,
            )
        )

    # 2. JSON-LD Organization + WebSite fix
    sd_check = checks.get("structured_data")
    if sd_check and sd_check.status in ("fail", "warn"):
        same_as_val = [facts["same_as_url"]] if facts["same_as_url"] else []
        org_schema = {
            "@context": "https://schema.org",
            "@graph": [
                {
                    "@type": "Organization",
                    "name": facts["brand_name"],
                    "url": facts["url"],
                    "description": facts["summary"],
                    "sameAs": same_as_val,
                },
                {
                    "@type": "WebSite",
                    "name": facts["brand_name"],
                    "url": facts["url"],
                },
            ],
        }
        sd_snippet = (
            '<script type="application/ld+json">\n'
            + json.dumps(org_schema, indent=2)
            + "\n</script>"
        )
        fixes.append(
            FixItem(
                id="fix-structured-data-org",
                check_id="structured_data",
                title="Add Organization & WebSite JSON-LD schema",
                target_file="index.html (<head>)",
                effort="S",
                severity=sd_check.severity,
                why=sd_check.why,
                evidence=sd_check.evidence,
                expected_effect=(
                    "Hypothesis: explicit Organization and WebSite schema reduces brand ambiguity "
                    "for search and AI answer engines."
                ),
                snippet=sd_snippet,
                unified_diff=_unified_diff("<!-- No Organization/WebSite JSON-LD found -->", sd_snippet, "index.html"),
                uses_todo_placeholders="TODO:" in sd_snippet,
            )
        )

    # 3. Basics & indexability fix (canonical, meta description, title)
    basics_check = checks.get("basics_indexability")
    if basics_check and basics_check.status in ("fail", "warn"):
        meta_snippet = (
            f"<title>{facts['brand_name']} — {facts['summary'][:60]}</title>\n"
            f'<meta name="description" content="{facts["summary"]}" />\n'
            f'<link rel="canonical" href="{facts["url"]}" />\n'
            f'<meta property="og:title" content="{facts["brand_name"]}" />\n'
            f'<meta property="og:description" content="{facts["summary"]}" />\n'
            f'<meta property="og:url" content="{facts["url"]}" />'
        )
        fixes.append(
            FixItem(
                id="fix-basics-meta",
                check_id="basics_indexability",
                title="Add canonical link and meta description",
                target_file="index.html (<head>)",
                effort="S",
                severity=basics_check.severity,
                why=basics_check.why,
                evidence=basics_check.evidence,
                expected_effect=(
                    "Hypothesis: clean canonical and meta tags help crawlers index the right URL "
                    "and summarize your page accurately."
                ),
                snippet=meta_snippet,
                unified_diff=_unified_diff("<!-- Missing canonical or meta description -->", meta_snippet, "index.html"),
                uses_todo_placeholders="TODO:" in meta_snippet,
            )
        )

    # 4. Answer-readiness FAQ + JSON-LD FAQPage
    ans_check = checks.get("answer_readiness")
    if ans_check and ans_check.status in ("fail", "warn"):
        faq_schema = {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "mainEntity": [
                {
                    "@type": "Question",
                    "name": facts["faq_q1"],
                    "acceptedAnswer": {
                        "@type": "Answer",
                        "text": facts["faq_a1"],
                    },
                },
                {
                    "@type": "Question",
                    "name": f"Who is {facts['brand_name']} built for?",
                    "acceptedAnswer": {
                        "@type": "Answer",
                        "text": facts["audience"],
                    },
                },
            ],
        }
        faq_snippet = (
            "<section aria-label=\"Frequently Asked Questions\">\n"
            f"  <h2>{facts['faq_q1']}</h2>\n"
            f"  <p>{facts['faq_a1']}</p>\n"
            f"  <h2>Who is {facts['brand_name']} built for?</h2>\n"
            f"  <p>{facts['audience']}</p>\n"
            "</section>\n"
            '<script type="application/ld+json">\n'
            + json.dumps(faq_schema, indent=2)
            + "\n</script>"
        )
        fixes.append(
            FixItem(
                id="fix-answer-readiness-faq",
                check_id="answer_readiness",
                title="Add an answer-first FAQ block & FAQPage schema",
                target_file="index.html (<main>)",
                effort="M",
                severity=ans_check.severity,
                why=ans_check.why,
                evidence=ans_check.evidence,
                expected_effect=(
                    "Hypothesis: concise question-and-answer blocks make it easier for answer engines "
                    "to quote your exact wording."
                ),
                snippet=faq_snippet,
                unified_diff=_unified_diff("<!-- No FAQ section detected -->", faq_snippet, "index.html"),
                uses_todo_placeholders="TODO:" in faq_snippet,
            )
        )

    # 5. Raw HTML visibility fix
    html_check = checks.get("raw_html_visibility")
    if html_check and html_check.status in ("fail", "warn"):
        ssr_snippet = (
            "<main>\n"
            f"  <h1>{facts['brand_name']}</h1>\n"
            f"  <p>{facts['summary']}</p>\n"
            f"  <p>Built for: {facts['audience']}</p>\n"
            "</main>"
        )
        fixes.append(
            FixItem(
                id="fix-raw-html-ssr",
                check_id="raw_html_visibility",
                title="Render core copy in initial HTML (SSR / pre-render)",
                target_file="index.html (or SSR template)",
                effort="L",
                severity=html_check.severity,
                why=html_check.why,
                evidence=html_check.evidence,
                expected_effect=(
                    "Hypothesis: pre-rendering your headline and value proposition ensures fetchers "
                    "that skip JavaScript can still read your page."
                ),
                snippet=ssr_snippet,
                unified_diff=_unified_diff('<div id="root"></div>', ssr_snippet, "index.html"),
                uses_todo_placeholders="TODO:" in ssr_snippet,
            )
        )

    # 6. llms.txt generator (always helpful when missing)
    llms_check = checks.get("llms_txt")
    if llms_check and llms_check.status != "pass":
        base = facts["url"].rstrip("/")
        llms_snippet = (
            f"# {facts['brand_name']}\n\n"
            f"> {facts['summary']}\n\n"
            "## Key Pages\n"
            f"- [Home]({base}/): Overview and core features\n"
            f"- [About]({base}/about): TODO: Link your About or Team page\n"
            f"- [Docs]({base}/docs): TODO: Link your documentation or FAQ\n"
        )
        fixes.append(
            FixItem(
                id="fix-llms-txt",
                check_id="llms_txt",
                title="Publish a concise /llms.txt index",
                target_file="public/llms.txt",
                effort="S",
                severity="low",
                why=llms_check.why,
                evidence=llms_check.evidence,
                expected_effect=(
                    "Hypothesis: /llms.txt gives AI assistants a clean Markdown map of your site; "
                    "citation impact is currently unproven."
                ),
                snippet=llms_snippet,
                unified_diff=_unified_diff(fetch.llms_txt or "", llms_snippet, "llms.txt"),
                uses_todo_placeholders="TODO:" in llms_snippet,
            )
        )

    severity_rank = {"critical": 0, "high": 1, "medium": 2, "low": 3, "info": 4}
    fixes.sort(key=lambda f: severity_rank.get(f.severity, 9))
    return fixes
