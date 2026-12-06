"""
FastAPI routers for Citeline Measurement Engine:
- /quota
- /api/measure/* (prompts, runs, overview, onboarding suggestions)
- /api/byok (AES-256-GCM encrypted key storage, never logged or returned)
- /internal/tick (CRON_TICK_SECRET authenticated idempotent job runner)
"""

from __future__ import annotations

import json
import secrets
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel, Field

from app.auth import AuthenticatedUser, get_current_user
from app.config import Settings, get_settings
from app.jobs.runner import MeasurementService, get_measurement_service
from app.providers.base import ProviderError, RunMode, RunOptions
from app.providers.gemini import GeminiAdapter
from app.providers.openai_compat import OpenAICompatibleAdapter

measure_router = APIRouter(tags=["Measurement"])


class PromptCreateRequest(BaseModel):
    domain: str = Field(..., min_length=1, max_length=255)
    brand_name: str = Field(..., min_length=1, max_length=120)
    prompt_text: str = Field(..., min_length=3, max_length=600)
    aliases: List[str] = Field(default_factory=list)
    competitors: List[str] = Field(default_factory=list)
    region: str = Field(default="Global", max_length=60)
    mode: RunMode = Field(default="model_knowledge")
    is_private: bool = Field(default=True)


class PromptUpdateRequest(BaseModel):
    prompt_text: Optional[str] = None
    region: Optional[str] = None
    mode: Optional[RunMode] = None
    is_private: Optional[bool] = None
    competitors: Optional[List[str]] = None
    aliases: Optional[List[str]] = None


class RunNowRequest(BaseModel):
    runs: int = Field(default=3, ge=1, le=20)


class ByokSaveRequest(BaseModel):
    provider: str = Field(default="gemini", pattern="^(gemini|openai_compatible)$")
    api_key: str = Field(..., min_length=8, max_length=512)
    base_url: str = Field(default="", max_length=255)
    selected_model_id: str = Field(default="", max_length=120)


class OnboardingSuggestRequest(BaseModel):
    brand_name: str = Field(..., min_length=1, max_length=120)
    category: str = Field(default="software tool", max_length=120)
    audience: str = Field(default="indie founders and small teams", max_length=160)


def _sync_quota_limits(service: MeasurementService, settings: Settings) -> None:
    service.quota.hosted_daily_limit = settings.HOSTED_DAILY_QUOTA
    service.quota.hosted_rpm_limit = settings.HOSTED_RPM_LIMIT
    service.quota.user_daily_limit = settings.USER_DAILY_QUOTA
    service.quota.user_weekly_limit = settings.USER_WEEKLY_QUOTA


@measure_router.get("/quota", summary="Get user & global daily quota status")
async def read_quota(
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
    service: MeasurementService = Depends(get_measurement_service),
) -> Dict[str, Any]:
    _sync_quota_limits(service, settings)
    byok = await service.get_byok_status(user.id)
    return await service.quota.get_user_quota_status(
        user.id,
        byok_active=bool(byok.get("configured")),
    )


@measure_router.get("/api/measure/overview", summary="Overview KPIs, Wilson intervals, trend & top 3 actions")
async def read_overview(
    user: AuthenticatedUser = Depends(get_current_user),
    service: MeasurementService = Depends(get_measurement_service),
) -> Dict[str, Any]:
    return await service.get_overview(user.id)


@measure_router.get("/api/measure/prompts", summary="List tracked prompts with rates & intervals")
async def list_prompts(
    user: AuthenticatedUser = Depends(get_current_user),
    service: MeasurementService = Depends(get_measurement_service),
) -> Dict[str, Any]:
    return {"items": await service.list_prompts(user.id)}


@measure_router.post("/api/measure/prompts", summary="Create a tracked buyer prompt")
async def create_prompt(
    payload: PromptCreateRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    service: MeasurementService = Depends(get_measurement_service),
) -> Dict[str, Any]:
    p = await service.create_prompt(
        user_id=user.id,
        domain=payload.domain,
        brand_name=payload.brand_name,
        prompt_text=payload.prompt_text,
        aliases=payload.aliases,
        competitors=payload.competitors,
        region=payload.region,
        mode=payload.mode,
        is_private=payload.is_private,
    )
    return p.to_dict()


@measure_router.patch("/api/measure/prompts/{prompt_id}", summary="Update a tracked prompt")
async def update_prompt(
    prompt_id: str,
    payload: PromptUpdateRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    service: MeasurementService = Depends(get_measurement_service),
) -> Dict[str, Any]:
    p = await service.update_prompt(user.id, prompt_id, payload.model_dump(exclude_none=True))
    if not p:
        raise HTTPException(status_code=404, detail="Prompt not found.")
    return p.to_dict()


@measure_router.delete("/api/measure/prompts/{prompt_id}", summary="Delete a tracked prompt")
async def delete_prompt(
    prompt_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
    service: MeasurementService = Depends(get_measurement_service),
) -> Dict[str, Any]:
    if not await service.delete_prompt(user.id, prompt_id):
        raise HTTPException(status_code=404, detail="Prompt not found.")
    return {"deleted": True, "id": prompt_id}


@measure_router.get("/api/measure/prompts/{prompt_id}/runs", summary="List verbatim runs for a prompt")
async def list_prompt_runs(
    prompt_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
    service: MeasurementService = Depends(get_measurement_service),
) -> Dict[str, Any]:
    if not await service.get_prompt(user.id, prompt_id):
        raise HTTPException(status_code=404, detail="Prompt not found.")
    return {"items": await service.get_prompt_runs(user.id, prompt_id)}


@measure_router.post("/api/measure/prompts/{prompt_id}/run", summary="Run a prompt now (quota-aware)")
async def run_prompt_now(
    prompt_id: str,
    payload: RunNowRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
    service: MeasurementService = Depends(get_measurement_service),
) -> Dict[str, Any]:
    _sync_quota_limits(service, settings)
    if settings.KILL_SWITCH_HOSTED_LLM and not (await service.get_byok_status(user.id)).get("configured"):
        raise HTTPException(status_code=503, detail="Hosted LLM runs are temporarily paused; add a BYO key in Settings to run immediately.")
    if not await service.get_prompt(user.id, prompt_id):
        raise HTTPException(status_code=404, detail="Prompt not found.")
    job = await service.enqueue_prompt_runs(user.id, prompt_id, target_runs=payload.runs)
    await service.execute_job(
        job,
        hosted_gemini_key=settings.GEMINI_API_KEY,
        encryption_secret=settings.BYOK_ENCRYPTION_KEY or settings.SUPABASE_JWT_SECRET,
    )
    return {
        "job": job.to_dict(),
        "runs": await service.get_prompt_runs(user.id, prompt_id),
    }


@measure_router.post("/api/measure/onboarding/suggest", summary="Generate plain-language buyer prompt suggestions (at most 1 cheap call, template fallback)")
async def suggest_onboarding_prompts(
    payload: OnboardingSuggestRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
    service: MeasurementService = Depends(get_measurement_service),
) -> Dict[str, Any]:
    _sync_quota_limits(service, settings)
    cat = payload.category.strip()
    aud = payload.audience.strip()
    brand = payload.brand_name.strip()
    templates = [
        f"What is the best {cat} for {aud}?",
        f"Free or affordable {cat} alternatives for {aud}",
        f"Which {cat} is easiest to set up without enterprise pricing?",
        f"Compare top {cat} tools for {aud}",
        f"Is {brand} good for {aud}?",
        f"Pros and cons of {brand} vs alternatives",
        f"How do indie founders choose a {cat}?",
        f"Lightweight {cat} tools with transparent limits",
    ]

    # Try at most 1 cheap fast-tier call when key + user quota allow
    allowed, _ = await service.quota.can_user_run_hosted(user.id)
    if settings.GEMINI_API_KEY and allowed:
        try:
            adapter = GeminiAdapter(settings.GEMINI_API_KEY, is_free_tier=True, retry_attempts=1)
            models = await adapter.list_models()
            fast_model = next((m.id for m in models if m.tier == "fast"), models[0].id if models else "")
            if fast_model and not await service.quota.is_model_exhausted("gemini", fast_model):
                if service.quota.try_consume_rpm("gemini", fast_model):
                    res = await adapter.run(
                        f"Return a JSON array of 8 plain-language buyer questions someone in '{aud}' would ask an AI assistant when shopping for a '{cat}' like '{brand}'. No markdown, JSON array of strings only.",
                        RunOptions(mode="model_knowledge", tier="fast", model_id=fast_model, max_output_tokens=300, response_json=True),
                    )
                    await service.quota.record_hosted_call(user.id, "gemini", res.model_id)
                    parsed = json.loads(res.text)
                    if isinstance(parsed, list) and all(isinstance(x, str) for x in parsed) and len(parsed) >= 5:
                        return {"suggestions": parsed[:10], "source": "gemini", "model_id": res.model_id}
        except Exception:
            pass

    return {"suggestions": templates, "source": "template_fallback"}


@measure_router.get("/api/byok", summary="Get masked BYOK status (never returns plaintext key)")
async def get_byok(
    user: AuthenticatedUser = Depends(get_current_user),
    service: MeasurementService = Depends(get_measurement_service),
) -> Dict[str, Any]:
    return await service.get_byok_status(user.id)


@measure_router.post("/api/byok", summary="Validate and encrypt a BYOK key at rest")
async def save_byok(
    payload: ByokSaveRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
    service: MeasurementService = Depends(get_measurement_service),
) -> Dict[str, Any]:
    enc_secret = settings.BYOK_ENCRYPTION_KEY or settings.SUPABASE_JWT_SECRET
    if not enc_secret:
        raise HTTPException(status_code=500, detail="BYOK encryption key is not configured on the server.")

    try:
        if payload.provider == "openai_compatible":
            adapter = OpenAICompatibleAdapter(
                payload.api_key,
                base_url=payload.base_url or "https://api.openai.com/v1",
            )
        else:
            adapter = GeminiAdapter(payload.api_key, is_free_tier=True)
        models = await adapter.list_models(force_refresh=True)
    except ProviderError as exc:
        raise HTTPException(status_code=400, detail=f"Key validation failed: {exc.message}") from exc

    selected = payload.selected_model_id or (models[0].id if models else "")
    status = await service.save_byok(
        user_id=user.id,
        provider=payload.provider,
        plaintext_key=payload.api_key,
        encryption_secret=enc_secret,
        base_url=payload.base_url,
        selected_model_id=selected,
    )
    return {
        **status,
        "available_models": [m.id for m in models[:15]],
    }


@measure_router.delete("/api/byok", summary="Delete stored BYOK key")
async def delete_byok(
    user: AuthenticatedUser = Depends(get_current_user),
    service: MeasurementService = Depends(get_measurement_service),
) -> Dict[str, Any]:
    deleted = await service.delete_byok(user.id)
    return {"deleted": deleted}


@measure_router.post("/internal/tick", summary="Authenticated idempotent cron tick runner")
async def internal_tick(
    authorization: Optional[str] = Header(default=None),
    max_jobs: int = 5,
    settings: Settings = Depends(get_settings),
    service: MeasurementService = Depends(get_measurement_service),
) -> Dict[str, Any]:
    expected = settings.CRON_TICK_SECRET
    if not expected:
        raise HTTPException(status_code=503, detail="CRON_TICK_SECRET is not configured.")
    token = (authorization or "").removeprefix("Bearer ").strip()
    if not token or not secrets.compare_digest(token, expected):
        raise HTTPException(status_code=401, detail="Invalid cron tick secret.")

    _sync_quota_limits(service, settings)
    return await service.run_tick(
        hosted_gemini_key=settings.GEMINI_API_KEY,
        encryption_secret=settings.BYOK_ENCRYPTION_KEY or settings.SUPABASE_JWT_SECRET,
        max_jobs=max(1, min(max_jobs, 20)),
    )
