"""Golden and substitution tests for the deterministic zero-LLM fix generator."""

from __future__ import annotations

import pytest

from app.audit.checks import run_all_checks
from app.audit.fetcher import FetchResult
from app.fixes.generator import generate_fixes


MINIMAL_HTML = """<!doctype html>
<html>
<head><title>IndieApp</title></head>
<body><div id="root"></div></body>
</html>
"""


@pytest.mark.asyncio
async def test_fix_generator_creates_todo_placeholders_when_facts_missing():
    fetch = FetchResult(
        requested_url="https://indieapp.example/",
        normalized_url="https://indieapp.example/",
        final_url="https://indieapp.example/",
        status_code=200,
        headers={},
        html=MINIMAL_HTML,
        redirect_chain=[],
        robots_txt="User-agent: OAI-SearchBot\nDisallow: /\n",
        robots_status=200,
        llms_txt=None,
        llms_status=404,
        sitemap_present=False,
    )
    analysis = await run_all_checks(fetch)
    fixes = generate_fixes(fetch, analysis)

    fix_ids = {f.id for f in fixes}
    assert "fix-robots-ai-crawlers" in fix_ids
    assert "fix-structured-data-org" in fix_ids
    assert "fix-basics-meta" in fix_ids
    assert "fix-answer-readiness-faq" in fix_ids
    assert "fix-raw-html-ssr" in fix_ids
    assert "fix-llms-txt" in fix_ids

    # Every fix must frame expected_effect as a hypothesis, not a guarantee
    for fix in fixes:
        assert "hypothesis" in fix.expected_effect.lower()
        assert fix.effort in ("S", "M", "L")
        assert "--- a/" in fix.unified_diff or fix.unified_diff != ""

    llms_fix = next(f for f in fixes if f.id == "fix-llms-txt")
    assert llms_fix.uses_todo_placeholders is True
    assert "TODO:" in llms_fix.snippet


@pytest.mark.asyncio
async def test_fix_generator_substitutes_user_facts():
    fetch = FetchResult(
        requested_url="https://indieapp.example/",
        normalized_url="https://indieapp.example/",
        final_url="https://indieapp.example/",
        status_code=200,
        headers={},
        html=MINIMAL_HTML,
        redirect_chain=[],
        robots_txt="",
        robots_status=404,
        llms_txt=None,
        llms_status=404,
        sitemap_present=False,
    )
    analysis = await run_all_checks(fetch)
    fixes = generate_fixes(
        fetch,
        analysis,
        user_facts={
            "brand_name": "IndieApp",
            "summary": "Zero-config uptime alerts for solo founders.",
            "audience": "Indie hackers and small SaaS teams.",
            "same_as_url": "https://github.com/indieapp",
            "faq_q1": "How fast are alerts?",
            "faq_a1": "Alerts fire within 30 seconds via email or webhook.",
        },
    )

    org_fix = next(f for f in fixes if f.id == "fix-structured-data-org")
    assert org_fix.uses_todo_placeholders is False
    assert "Zero-config uptime alerts for solo founders." in org_fix.snippet
    assert "https://github.com/indieapp" in org_fix.snippet

    faq_fix = next(f for f in fixes if f.id == "fix-answer-readiness-faq")
    assert faq_fix.uses_todo_placeholders is False
    assert "How fast are alerts?" in faq_fix.snippet
    assert "Alerts fire within 30 seconds via email or webhook." in faq_fix.snippet
