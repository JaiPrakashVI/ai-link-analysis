"""Tests for Prompt 4: Source Stack, Paste-Answer, Compare, Facts, Fix Queue, Experiments, Drift & Privacy-First Referrals."""

from __future__ import annotations

import pathlib
import zlib

import httpx
import jwt
import pytest
from fastapi.testclient import TestClient

from app.audit.fetcher import SafeFetchError
from app.collect.service import classify_ai_referrer, get_collector_service, sanitize_landing_path
from app.compare.engine import compare_pages
from app.config import get_settings
from app.facts.detector import detect_fact_findings
from app.insight.drift import estimate_drift_cost, generate_drift_variants
from app.insight.service import compute_priority_score, evaluate_experiment, get_insight_service
from app.jobs.runner import get_measurement_service
from app.main import app
from app.sources.classifier import aggregate_sources, classify_domain, earnable_rule_for_category

TEST_SECRET = "test-secret-key-at-least-32-bytes-long!"


def _auth_header(uid: str = "00000000-0000-0000-0000-000000000010") -> dict[str, str]:
    settings = get_settings()
    settings.SUPABASE_JWT_SECRET = TEST_SECRET
    token = jwt.encode({"sub": uid, "aud": "authenticated", "email": "p4@citeline.test"}, TEST_SECRET, algorithm="HS256")
    return {"Authorization": f"Bearer {token}"}


def test_source_classifier_overrides_and_earnable_ethics():
    reg, cat, ovr = classify_domain("https://www.reddit.com/r/SaaS/comments/123/best-tools/")
    assert reg == "reddit.com" and cat == "forum" and ovr is False
    earnable, rule, step = earnable_rule_for_category(cat, reg)
    assert earnable is True
    assert "disclose" in step.lower()

    # Wikipedia is docs/reference and explicitly blocks self-promotion
    wreg, wcat, _ = classify_domain("https://en.wikipedia.org/wiki/Markdown")
    assert wcat == "docs"
    wearn, _, wstep = earnable_rule_for_category(wcat, wreg)
    assert wearn is False
    assert "do not edit" in wstep.lower() or "wp:coi" in wstep.lower()

    # Owned & competitor overrides
    _, ocat, _ = classify_domain("https://docs.mybrand.io/guide", owned_domains=["mybrand.io"])
    assert ocat == "owned"
    _, ccat, _ = classify_domain("https://competitor.com/pricing", competitor_domains=["competitor.com"])
    assert ccat == "competitor"

    # Explicit user override wins over registry
    _, ucat, uovr = classify_domain("https://reddit.com/r/x", overrides={"reddit.com": "social"})
    assert ucat == "social" and uovr is True

    agg = aggregate_sources(
        [
            {"url": "https://reddit.com/r/SaaS/1", "prompt_id": "p1", "provenance": "user-pasted"},
            {"url": "https://g2.com/products/x", "prompt_id": "p1", "provenance": "api-grounded"},
        ]
    )
    assert len(agg) == 2
    assert agg[0].provenance_mix


@pytest.mark.asyncio
async def test_compare_engine_fixtures_and_ssrf_guard(monkeypatch):
    monkeypatch.setattr("app.audit.fetcher.resolve_and_validate_host", lambda h: ["93.184.216.34"])
    thin_html = "<html><body><h1>My App</h1><p>Hi.</p></body></html>"
    rich_html = (
        "<html><head><script type='application/ld+json'>{\"@type\":\"FAQPage\"}</script></head>"
        "<body><h1>Their App</h1><time datetime='2026-11-01'>Nov 1</time>"
        "<h2>How does pricing compare?</h2>"
        "<p>Their App offers a straightforward transparent pricing tier with unlimited exports for small teams and students.</p>"
        "<table><tr><th>Plan</th><th>Price</th></tr><tr><td>Free</td><td>$0</td></tr></table>"
        "<a href='https://ref1.example'>1</a><a href='https://ref2.example'>2</a><a href='https://ref3.example'>3</a></body></html>"
    )
    res = await compare_pages(
        "https://mysite.example/",
        "https://competitor.example/",
        your_html_override=thin_html,
        competitor_html_override=rich_html,
    )
    areas = {d["area"] for d in res["diffs"]}
    assert "Tables" in areas
    assert "Question Headings" in areas
    assert "Structured Data" in areas
    assert "hypothesis" in res["honesty_note"].lower()

    # SSRF still enforced on comparison URLs
    with pytest.raises(SafeFetchError):
        await compare_pages("http://127.0.0.1/", "https://competitor.example/")


def test_wrong_facts_detector_and_false_positive_traps():
    sheet = {
        "brand_name": "Acme Notes",
        "founding_year": "2024",
        "pricing_summary": "Free open-source",
        "location": "Bengaluru",
        "claims_never_make": ["SOC 2 Type II certified"],
    }
    answers = [
        # Contradiction: claims forbidden cert without negation
        {"source_ref": "Run #1", "provenance": "model-knowledge", "answer_text": "Acme Notes is SOC 2 Type II certified for banks."},
        # Trap (negated): should NOT trigger forbidden-claim contradiction!
        {"source_ref": "Run #2", "provenance": "model-knowledge", "answer_text": "Acme Notes is not SOC 2 Type II certified yet."},
        # Contradiction: wrong year + wrong price
        {"source_ref": "Pasted #1", "provenance": "user-pasted", "answer_text": "Acme Notes launched in 2019 and costs $49/mo."},
        # Match: accurate year + location
        {"source_ref": "Run #3", "provenance": "api-grounded", "answer_text": "Founded in 2024 in Bengaluru, Acme Notes stays free."},
    ]
    findings = detect_fact_findings(fact_sheet=sheet, answers=answers)
    classes = [f.finding_class for f in findings]
    assert "possible_contradiction" in classes
    assert "matches" in classes
    # Ensure the negated Run #2 did not trigger a possible_contradiction
    assert not any(f.source_ref == "Run #2" and f.finding_class == "possible_contradiction" for f in findings)


def test_priority_formula_and_experiment_honesty():
    s_small_high, inputs = compute_priority_score("high", 3, "S")
    assert s_small_high == 21.0
    assert inputs["formula"] == "(severity_weight * breadth) / effort_divisor"

    # Small n -> not_enough_data
    exp_small = evaluate_experiment(pre_k=2, pre_n=3, post_k=3, post_n=3, pre_days=5, post_days=5)
    assert exp_small["verdict"] == "not_enough_data"
    assert len(exp_small["warnings"]) >= 1

    # Overlapping -> within noise
    exp_noise = evaluate_experiment(pre_k=5, pre_n=10, post_k=6, post_n=10, pre_days=7, post_days=7)
    assert exp_noise["verdict"] == "within_noise"
    assert "no clear change yet" in exp_noise["verdict_text"].lower()

    # Clear separation -> consistent_improvement (never claims causation)
    exp_sig = evaluate_experiment(pre_k=1, pre_n=20, post_k=18, post_n=20, pre_days=14, post_days=14)
    assert exp_sig["verdict"] == "consistent_improvement"
    assert "consistent with an improvement" in exp_sig["verdict_text"].lower()
    assert "not proof of causation" in exp_sig["verdict_text"].lower()


def test_drift_variants_and_cost_estimate():
    variants = generate_drift_variants("What is the best Markdown app?")
    assert [v.level for v in variants] == ["L1", "L2", "L3", "L4", "L5"]
    cost = estimate_drift_cost(variants_count=5, runs_per_level=1, daily_remaining=3, byok_active=False)
    assert cost["estimated_checks"] == 5
    assert cost["fits_daily_quota"] is False


def test_snippet_size_privacy_rules_and_collector_abuse():
    built = pathlib.Path(__file__).resolve().parents[1] / "snippet" / "dist" / "citeline-referrals.min.js"
    assert built.exists(), "Built referral snippet missing"
    raw = built.read_bytes()
    gz = zlib.compress(raw, level=9)
    assert len(gz) < 2048
    js_text = raw.decode("utf-8")
    assert "document.cookie" not in js_text.lower()
    assert "localstorage" not in js_text.lower()
    assert "globalPrivacyControl" in js_text

    # Referrer matching
    assert classify_ai_referrer("https://chatgpt.com/c/123") == "chatgpt"
    assert classify_ai_referrer("", "chatgpt.com") == "chatgpt"
    assert classify_ai_referrer("https://www.perplexity.ai/search?q=x") == "perplexity"
    assert classify_ai_referrer("https://claude.ai/chat/1") == "claude"
    assert classify_ai_referrer("https://gemini.google.com/app") == "gemini"
    assert classify_ai_referrer("https://copilot.microsoft.com/") == "copilot"
    assert sanitize_landing_path("/pricing?email=secret@user.com#top") == "/pricing"

    # Collector endpoints & GPC/Origin/SiteKey checks
    col = get_collector_service()
    col.clear()
    client = TestClient(app)
    headers = _auth_header()

    sk_resp = client.post("/api/referrals/site-keys", headers=headers, json={"domain": "mysite.example"})
    assert sk_resp.status_code == 200
    site_key = sk_resp.json()["site_key"]

    # Invalid site key -> 403
    bad_sk = client.post("/collect", content='{"sk":"bad_key","ref":"https://chatgpt.com/"}')
    assert bad_sk.status_code == 403

    # Disallowed origin -> 403
    bad_orig = client.post(
        "/collect",
        headers={"Origin": "https://evil.example"},
        content=f'{{"sk":"{site_key}","ref":"https://chatgpt.com/","path":"/docs?tok=1"}}',
    )
    assert bad_orig.status_code == 403

    # Sec-GPC honored (ignored, not counted)
    gpc_resp = client.post(
        "/collect",
        headers={"Origin": "https://mysite.example", "Sec-GPC": "1"},
        content=f'{{"sk":"{site_key}","ref":"https://chatgpt.com/","path":"/docs"}}',
    )
    assert gpc_resp.status_code == 200 and gpc_resp.json()["accepted"] is False

    # Valid beacon stored as daily aggregate only
    ok_resp = client.post(
        "/collect",
        headers={"Origin": "https://mysite.example"},
        content=f'{{"sk":"{site_key}","ref":"https://chatgpt.com/","path":"/pricing?secret=123"}}',
    )
    assert ok_resp.status_code == 200 and ok_resp.json()["result"] == "chatgpt"

    summary = client.get("/api/referrals/summary", headers=headers).json()
    assert summary["total_ai_visits"] == 1
    assert summary["top_landing_pages"][0]["path"] == "/pricing"
    assert "at least this many visits" in summary["honesty_note"].lower()
    assert client.get("/api/referrals/verify", headers=headers).json()["verified"] is True

    # Delete user referral data
    del_resp = client.delete("/api/referrals/data", headers=headers)
    assert del_resp.status_code == 200 and del_resp.json()["deleted_rows"] == 1


@pytest.mark.asyncio
async def test_paste_answer_to_fix_queue_marker_flow():
    uid = "00000000-0000-0000-0000-000000000011"
    headers = _auth_header(uid)
    meas = get_measurement_service()
    await meas.clear()
    ins = get_insight_service()
    ins.clear()

    p = await meas.create_prompt(
        user_id=uid,
        domain="acmenotes.example",
        brand_name="Acme Notes",
        prompt_text="Best Markdown knowledge base?",
        competitors=["Notion"],
    )
    client = TestClient(app)

    # Paste a real answer -> zero quota, user-pasted provenance
    pa_resp = client.post(
        "/api/insight/paste-answer",
        headers=headers,
        json={
            "prompt_id": p.id,
            "app_name": "ChatGPT Web",
            "observed_date": "2026-12-06",
            "answer_text": "1. Notion is widely used.\n2. Acme Notes is a clean local-first Markdown app.",
            "cited_urls": ["https://reddit.com/r/ObsidianMD/comments/1", "https://notion.so/pricing"],
        },
    )
    assert pa_resp.status_code == 200
    assert pa_resp.json()["provenance"] == "user-pasted"

    # Source Stack picks up reddit (forum, earnable) and notion.so
    src_resp = client.get("/api/insight/sources", headers=headers).json()
    domains = {s["domain"]: s for s in src_resp["sources"]}
    assert domains["reddit.com"]["category"] == "forum"
    assert domains["reddit.com"]["earnable"] is True
    assert domains["reddit.com"]["provenance_mix"]["user-pasted"] == 1

    # Drift run requires confirm=true
    drift_unconfirmed = client.post("/api/insight/drift/run", headers=headers, json={"prompt_id": p.id, "confirm": False})
    assert drift_unconfirmed.status_code == 400
