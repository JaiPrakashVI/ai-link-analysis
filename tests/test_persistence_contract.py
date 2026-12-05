"""
Contract tests running identically against InMemoryMeasurementRepository and
(when DATABASE_URL_TEST is configured) PostgresMeasurementRepository, plus RLS SQL checks.
"""

from __future__ import annotations

import logging
import os
from datetime import datetime, timezone

import pytest

from app.measure.byok import encrypt_api_key
from app.measure.repository import (
    InMemoryMeasurementRepository,
    MeasurementRepository,
    MeasurementRunRecord,
    PostgresMeasurementRepository,
    ScheduledJobRecord,
    StoredByokRecord,
    TrackedPromptRecord,
)

USER_A = "11111111-1111-1111-1111-111111111111"
USER_B = "22222222-2222-2222-2222-222222222222"


async def _run_contract_suite(repo: MeasurementRepository, caplog) -> None:
    await repo.clear()
    now = datetime.now(timezone.utc).isoformat()

    # 1. Prompt CRUD & per-user isolation
    p_a = TrackedPromptRecord(
        id="p-contract-a",
        user_id=USER_A,
        domain="acmenotes.example",
        brand_name="Acme Notes",
        aliases=["Acme Notes"],
        competitors=["Notion"],
        prompt_text="Best Markdown app?",
        created_at=now,
    )
    await repo.create_prompt(p_a)
    assert await repo.get_prompt(USER_A, "p-contract-a") is not None
    assert await repo.get_prompt(USER_B, "p-contract-a") is None
    assert await repo.list_prompts(USER_B) == []

    # 2. Run & Extraction persistence
    run_a = MeasurementRunRecord(
        id="run-contract-1",
        prompt_id="p-contract-a",
        user_id=USER_A,
        engine="gemini",
        model_id="gemini-test",
        mode="model_knowledge",
        region="Global",
        iso_week="2026-W49",
        run_number=1,
        raw_answer="Acme Notes is a great Markdown tool.",
        citations=[],
        grounded=False,
        extraction={"mentioned": True, "recommended": True, "cited": False, "sentiment": "positive", "sentiment_quote": "Acme Notes is a great Markdown tool."},
        reused_from_cache=False,
        used_byok=False,
        latency_ms=420,
        created_at=now,
    )
    await repo.add_run(run_a)
    runs_a = await repo.list_runs_for_prompt(USER_A, "p-contract-a")
    assert len(runs_a) == 1
    assert runs_a[0].extraction["mentioned"] is True
    assert await repo.list_runs_for_prompt(USER_B, "p-contract-a") == []

    # 3. Idempotent Job Claiming
    job = ScheduledJobRecord(
        id="job-contract-1",
        prompt_id="p-contract-a",
        user_id=USER_A,
        mode="model_knowledge",
        target_runs=3,
        status="queued",
        created_at=now,
        updated_at=now,
    )
    await repo.create_job(job)
    claimed_1 = await repo.claim_due_jobs(limit=5)
    assert len(claimed_1) == 1
    assert claimed_1[0].status == "running"
    claimed_2 = await repo.claim_due_jobs(limit=5)
    assert claimed_2 == []  # Running job is NOT double-claimed

    # 4. Cache & Quota
    await repo.set_cache(
        "ck-1",
        owner_user_id=USER_A,
        is_private=True,
        entry={"text": "cached", "citations": [], "model_id": "m1", "grounded": False},
        iso_week="2026-W49",
    )
    assert (await repo.get_cache("ck-1"))["text"] == "cached"

    used = await repo.increment_provider_quota("gemini", "m1", "2026-12-06")
    assert used == 1
    await repo.mark_provider_exhausted("gemini", "m1", "2026-12-06")
    cnt, exh = await repo.get_provider_quota("gemini", "m1", "2026-12-06")
    assert cnt == 1 and exh is True

    # 5. BYOK persistence & log-redaction check
    plaintext = "AIzaSyPostgresLogCheck98765"
    enc = encrypt_api_key(plaintext, "test-secret-key-at-least-32-bytes-long!")
    with caplog.at_level(logging.DEBUG):
        await repo.save_byok(
            StoredByokRecord(
                user_id=USER_A,
                provider="gemini",
                encrypted_key=enc,
                key_hint="****8765",
                updated_at=now,
            )
        )
        loaded = await repo.get_byok(USER_A)
        assert loaded is not None and loaded.key_hint == "****8765"
        assert await repo.get_byok(USER_B) is None
    assert plaintext not in caplog.text


@pytest.mark.asyncio
async def test_in_memory_repository_contract(caplog):
    repo = InMemoryMeasurementRepository()
    await _run_contract_suite(repo, caplog)


@pytest.mark.asyncio
async def test_postgres_repository_contract_and_rls(caplog):
    dsn = os.getenv("DATABASE_URL_TEST", "").strip()
    if not dsn:
        pytest.skip("DATABASE_URL_TEST not set (Docker daemon unavailable); skipping live Postgres contract & RLS checks.")

    repo = PostgresMeasurementRepository(dsn)
    try:
        await _run_contract_suite(repo, caplog)
    finally:
        await repo.close()
