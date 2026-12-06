"""
Opt-in end-to-end reality check script (DO NOT run without owner confirmation; spends Gemini quota).

Flow:
1. Discovers an active Gemini model with GEMINI_API_KEY from .env
2. Creates a prompt and executes 1 real run through MeasurementService -> active Repository (Postgres if SUPABASE_DB_URL set)
3. Reads the stored prompt runs and overview back via FastAPI TestClient using a signed test JWT
4. Prints the verified output so the UI can render it cleanly at /prompts and /overview

Usage (after owner confirms):
    python scripts/e2e_reality_check.py
"""

from __future__ import annotations

import asyncio
import json

import jwt
from fastapi.testclient import TestClient

from app.config import get_settings
from app.jobs.runner import get_measurement_service
from app.main import app


async def main() -> None:
    settings = get_settings()
    if not settings.GEMINI_API_KEY:
        raise SystemExit("GEMINI_API_KEY is not set in .env")
    if not settings.SUPABASE_JWT_SECRET:
        settings.SUPABASE_JWT_SECRET = "local-reality-check-jwt-secret-32-bytes"

    user_id = "00000000-0000-0000-0000-000000000001"
    svc = get_measurement_service()
    prompt = await svc.create_prompt(
        user_id=user_id,
        domain="crest.dxora.com",
        brand_name="Crest",
        prompt_text="What is a lightweight AI visibility checker for indie founders?",
        competitors=["Peec AI", "Otterly.AI"],
        mode="model_knowledge",
    )
    job = await svc.enqueue_prompt_runs(user_id, prompt.id, target_runs=1)
    await svc.execute_job(
        job,
        hosted_gemini_key=settings.GEMINI_API_KEY,
        encryption_secret=settings.BYOK_ENCRYPTION_KEY or settings.SUPABASE_JWT_SECRET,
    )

    token = jwt.encode(
        {"sub": user_id, "aud": "authenticated", "email": "reality@citeline.test"},
        settings.SUPABASE_JWT_SECRET,
        algorithm="HS256",
    )
    client = TestClient(app)
    headers = {"Authorization": f"Bearer {token}"}
    runs_resp = client.get(f"/api/measure/prompts/{prompt.id}/runs", headers=headers)
    ov_resp = client.get("/api/measure/overview", headers=headers)

    print("Prompt ID:", prompt.id)
    print("Job Status:", job.status)
    print("Stored Runs:", json.dumps(runs_resp.json(), indent=2)[:800])
    print("Overview Cited:", json.dumps(ov_resp.json().get("cited"), indent=2))


if __name__ == "__main__":
    asyncio.run(main())
