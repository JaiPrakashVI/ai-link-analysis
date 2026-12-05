"""Unit, quota, DST, BYOK security, and provider tests for Citeline Measurement Engine."""

from __future__ import annotations

import logging
from datetime import datetime, timezone

import httpx
import jwt
import pytest
import respx
from fastapi.testclient import TestClient
from freezegun import freeze_time

from app.config import get_settings
from app.jobs.runner import MeasurementService, build_cache_key, get_measurement_service
from app.main import app
from app.measure.byok import decrypt_api_key, encrypt_api_key, mask_api_key
from app.measure.extractor import extract_run_metrics
from app.measure.stats import intervals_overlap, summarize_rate, wilson_interval
from app.providers.base import CitationItem, RunOptions
from app.providers.gemini import GeminiAdapter
from app.quota.scheduler import QuotaManager, next_pacific_midnight_utc, pacific_day_key

TEST_JWT_SECRET = "test-secret-key-at-least-32-bytes-long!"


def _make_auth_header(user_id: str = "00000000-0000-0000-0000-000000000001") -> dict[str, str]:
    settings = get_settings()
    settings.SUPABASE_JWT_SECRET = TEST_JWT_SECRET
    token = jwt.encode(
        {"sub": user_id, "aud": "authenticated", "email": "founder@citeline.test"},
        TEST_JWT_SECRET,
        algorithm="HS256",
    )
    return {"Authorization": f"Bearer {token}"}


def test_wilson_interval_and_minimum_n_and_noise_gating():
    rate, low, high = wilson_interval(6, 10)
    assert rate == pytest.approx(0.6)
    assert low == pytest.approx(0.3127, abs=0.002)
    assert high == pytest.approx(0.8318, abs=0.002)

    s_small = summarize_rate(2, 3)
    assert s_small.enough_data is False
    assert s_small.runs_needed == 2
    assert "not enough runs yet" in s_small.plain_text.lower()

    s_ok = summarize_rate(6, 10)
    assert s_ok.enough_data is True
    assert "6 of 10 runs" in s_ok.plain_text

    _, a_lo, a_hi = wilson_interval(5, 10)
    _, b_lo, b_hi = wilson_interval(6, 10)
    assert intervals_overlap(a_lo, a_hi, b_lo, b_hi) is True

    _, c_lo, c_hi = wilson_interval(1, 20)
    _, d_lo, d_hi = wilson_interval(18, 20)
    assert intervals_overlap(c_lo, c_hi, d_lo, d_hi) is False


def test_extraction_mentions_recommendations_citations_and_sentiment():
    answer = (
        "Here are top tools for indie founders:\n"
        "1. Acme Notes - fast and reliable for Markdown docs, though it lacks mobile sync.\n"
        "2. Notion - popular workspace.\n"
    )
    ext_ungrounded = extract_run_metrics(
        answer_text=answer,
        brand_aliases=["Acme Notes", "Acme"],
        brand_domain="acmenotes.example",
        competitors=["Notion", "Obsidian"],
        citations=[CitationItem(url="https://acmenotes.example/docs", title="Docs")],
        grounded=False,
    )
    assert ext_ungrounded.mentioned is True
    assert ext_ungrounded.recommended is True
    assert ext_ungrounded.recommendation_is_heuristic is True
    assert ext_ungrounded.cited is False
    assert ext_ungrounded.sentiment == "negative"
    assert "lacks mobile sync" in ext_ungrounded.sentiment_quote
    assert ext_ungrounded.competitor_mentions == {"Notion": 1}

    ext_grounded = extract_run_metrics(
        answer_text=answer,
        brand_aliases=["Acme Notes"],
        brand_domain="acmenotes.example",
        citations=[CitationItem(url="https://acmenotes.example/docs", title="Docs")],
        grounded=True,
    )
    assert ext_grounded.cited is True


def test_cache_key_determinism_and_private_isolation():
    k1 = build_cache_key(prompt_text="Best   Markdown  App", mode="model_knowledge", model_id="m1", iso_week="2026-W49", user_id="u1", is_private=True)
    k2 = build_cache_key(prompt_text="best markdown app", mode="model_knowledge", model_id="m1", iso_week="2026-W49", user_id="u1", is_private=True)
    k3 = build_cache_key(prompt_text="best markdown app", mode="model_knowledge", model_id="m1", iso_week="2026-W49", user_id="u2", is_private=True)
    assert k1 == k2
    assert k1 != k3


@pytest.mark.asyncio
async def test_gemini_adapter_discovery_and_model_not_found_fallback():
    with respx.mock:
        respx.get("https://generativelanguage.googleapis.com/v1beta/models").mock(
            return_value=httpx.Response(
                200,
                json={
                    "models": [
                        {"name": "models/gemini-old-lite", "displayName": "Gemini Old Lite", "supportedGenerationMethods": ["generateContent"]},
                        {"name": "models/gemini-current-flash-lite", "displayName": "Gemini Current Flash Lite", "supportedGenerationMethods": ["generateContent"]},
                    ]
                },
            )
        )
        respx.post("https://generativelanguage.googleapis.com/v1beta/models/gemini-old-lite:generateContent").mock(
            return_value=httpx.Response(404, json={"error": {"message": "not found"}})
        )
        respx.post("https://generativelanguage.googleapis.com/v1beta/models/gemini-current-flash-lite:generateContent").mock(
            return_value=httpx.Response(
                200,
                json={"candidates": [{"content": {"parts": [{"text": "Try Acme Notes for clean Markdown."}]}}]},
            )
        )

        adapter = GeminiAdapter("fake-key", retry_attempts=1)
        res = await adapter.run("Best markdown tool?", RunOptions(mode="model_knowledge"))
        assert res.model_id == "gemini-current-flash-lite"
        assert "Acme Notes" in res.text


def test_pacific_midnight_reset_across_dst_transition():
    with freeze_time("2026-03-08 07:30:00+00:00"):
        assert pacific_day_key() == "2026-03-07"
        assert next_pacific_midnight_utc() == datetime(2026, 3, 8, 8, 0, 0, tzinfo=timezone.utc)

    with freeze_time("2026-03-08 18:00:00+00:00"):
        assert pacific_day_key() == "2026-03-08"
        assert next_pacific_midnight_utc() == datetime(2026, 3, 9, 7, 0, 0, tzinfo=timezone.utc)


@pytest.mark.asyncio
async def test_quota_defers_on_daily_limit_and_tick_is_idempotent():
    svc = MeasurementService(
        QuotaManager(hosted_daily_limit=2, hosted_rpm_limit=10, user_daily_limit=10, user_weekly_limit=20)
    )
    p = await svc.create_prompt(
        user_id="00000000-0000-0000-0000-000000000001",
        domain="acmenotes.example",
        brand_name="Acme Notes",
        prompt_text="Best markdown app?",
    )
    job = await svc.enqueue_prompt_runs("00000000-0000-0000-0000-000000000001", p.id, target_runs=3)

    with respx.mock:
        respx.get("https://generativelanguage.googleapis.com/v1beta/models").mock(
            return_value=httpx.Response(
                200,
                json={"models": [{"name": "models/gemini-test-lite", "supportedGenerationMethods": ["generateContent"]}]},
            )
        )
        call_count = {"n": 0}

        def gen_handler(request):
            call_count["n"] += 1
            if call_count["n"] == 2:
                return httpx.Response(429, text="Quota exceeded for requests per day (RPD)")
            return httpx.Response(
                200,
                json={"candidates": [{"content": {"parts": [{"text": "Acme Notes is great."}]}}]},
            )

        respx.post("https://generativelanguage.googleapis.com/v1beta/models/gemini-test-lite:generateContent").mock(
            side_effect=gen_handler
        )

        t1 = await svc.run_tick(hosted_gemini_key="k", max_jobs=5)
        assert t1["deferred"] == 1
        latest = await svc.repo.latest_job_for_prompt(p.id)
        assert latest is not None and latest.status == "deferred"
        assert latest.completed_runs == 1

        t2 = await svc.run_tick(hosted_gemini_key="k", max_jobs=5)
        assert call_count["n"] == 2
        assert t2["deferred"] == 1


@pytest.mark.asyncio
async def test_honest_not_measured_cited_on_ungrounded_hosted_runs():
    svc = get_measurement_service()
    await svc.clear()
    uid = "00000000-0000-0000-0000-000000000099"
    p = await svc.create_prompt(
        user_id=uid,
        domain="acmenotes.example",
        brand_name="Acme Notes",
        prompt_text="Best markdown app?",
        mode="model_knowledge",
    )
    job = await svc.enqueue_prompt_runs(uid, p.id, target_runs=2)

    with respx.mock:
        respx.get("https://generativelanguage.googleapis.com/v1beta/models").mock(
            return_value=httpx.Response(
                200,
                json={"models": [{"name": "models/gemini-test-lite", "supportedGenerationMethods": ["generateContent"]}]},
            )
        )
        respx.post("https://generativelanguage.googleapis.com/v1beta/models/gemini-test-lite:generateContent").mock(
            return_value=httpx.Response(
                200,
                json={"candidates": [{"content": {"parts": [{"text": "Acme Notes is a top choice."}]}}]},
            )
        )
        await svc.execute_job(job, hosted_gemini_key="k")

    ov = await svc.get_overview(uid)
    assert ov["cited"]["not_measured"] is True
    assert ov["cited"]["rate"] is None
    assert "Not measured on hosted free runs" in ov["cited"]["plain_text"]
    assert len(ov["top_actions"]) >= 1
    assert "hypothesis" in ov["top_actions"][0]["expected_effect"].lower()


@pytest.mark.asyncio
async def test_byok_encryption_never_logged_and_never_returned_in_api(caplog):
    secret = "super-secret-32-byte-passphrase!!"
    user_key = "AIzaSySecretUserKeyValue9999"

    enc = encrypt_api_key(user_key, secret)
    assert user_key not in enc
    assert decrypt_api_key(enc, secret) == user_key
    assert mask_api_key(user_key) == "****9999"

    svc = get_measurement_service()
    await svc.clear()
    settings = get_settings()
    settings.BYOK_ENCRYPTION_KEY = secret

    with caplog.at_level(logging.DEBUG):
        with respx.mock:
            respx.get("https://generativelanguage.googleapis.com/v1beta/models").mock(
                return_value=httpx.Response(
                    200,
                    json={"models": [{"name": "models/gemini-test-lite", "supportedGenerationMethods": ["generateContent"]}]},
                )
            )
            client = TestClient(app)
            headers = _make_auth_header("00000000-0000-0000-0000-000000000002")
            resp = client.post("/api/byok", headers=headers, json={"provider": "gemini", "api_key": user_key})
            assert resp.status_code == 200
            assert resp.json()["key_hint"] == "****9999"
            assert user_key not in resp.text

            get_resp = client.get("/api/byok", headers=headers)
            assert get_resp.status_code == 200
            assert user_key not in get_resp.text

            q_resp = client.get("/quota", headers=headers)
            assert q_resp.status_code == 200
            assert q_resp.json()["byok_active"] is True

    assert user_key not in caplog.text
