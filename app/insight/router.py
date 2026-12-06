"""
FastAPI router for Citeline Insight & Action features (/api/insight/*):
- Paste a real answer (user-pasted provenance, zero quota)
- Source Stack & classification overrides
- Structural page comparison ("What they have that you don't")
- Wrong-Facts detector & Fact Sheet
- Prioritized Fix Queue, Shipped Markers, & Experiment evaluation
- Prompt Drift Test (quota-gated or BYOK with explicit confirmation)
"""

from __future__ import annotations

from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.audit.fetcher import SafeFetchError
from app.auth import AuthenticatedUser, get_current_user
from app.compare.engine import compare_pages
from app.config import Settings, get_settings
from app.facts.detector import detect_fact_findings
from app.insight.drift import estimate_drift_cost, execute_drift_test, generate_drift_variants
from app.insight.service import InsightService, evaluate_experiment, get_insight_service
from app.jobs.runner import get_measurement_service
from app.sources.classifier import SourceCategory

insight_router = APIRouter(prefix="/api/insight", tags=["Insight"])


class PasteAnswerRequest(BaseModel):
    prompt_id: str = Field(..., min_length=1)
    app_name: str = Field(..., min_length=1, max_length=60)
    observed_date: str = Field(default="", max_length=20)
    answer_text: str = Field(..., min_length=10, max_length=20_000)
    cited_urls: List[str] = Field(default_factory=list, max_length=30)


class SourceOverrideRequest(BaseModel):
    domain: str = Field(..., min_length=2, max_length=255)
    category: SourceCategory


class ComparePagesRequest(BaseModel):
    prompt_id: Optional[str] = None
    your_url: str = Field(..., min_length=3, max_length=1024)
    competitor_url: str = Field(..., min_length=3, max_length=1024)
    your_html_override: Optional[str] = Field(default=None, max_length=2_000_000)
    competitor_html_override: Optional[str] = Field(default=None, max_length=2_000_000)


class FactSheetRequest(BaseModel):
    brand_name: str = Field(..., min_length=1, max_length=120)
    founding_year: str = Field(default="", max_length=10)
    location: str = Field(default="", max_length=120)
    pricing_summary: str = Field(default="", max_length=300)
    plans: str = Field(default="", max_length=400)
    key_features: List[str] = Field(default_factory=list)
    official_urls: List[str] = Field(default_factory=list)
    claims_never_make: List[str] = Field(default_factory=list)


class FindingStatusRequest(BaseModel):
    status: str = Field(..., pattern="^(open|confirmed|dismissed)$")


class FixStatusRequest(BaseModel):
    status: str = Field(..., pattern="^(todo|in_progress|shipped|dismissed)$")
    notes: Optional[str] = Field(default=None, max_length=500)
    shipped_date: Optional[str] = Field(default=None, max_length=20)
    target_url: str = Field(default="", max_length=512)


class ExperimentEvaluateRequest(BaseModel):
    fix_event_id: str = Field(..., min_length=1)
    metric: str = Field(default="mentioned")
    pre_k: int = Field(..., ge=0)
    pre_n: int = Field(..., ge=0)
    post_k: int = Field(..., ge=0)
    post_n: int = Field(..., ge=0)
    pre_days: int = Field(default=7, ge=1, le=90)
    post_days: int = Field(default=7, ge=1, le=90)
    control_delta_pct: Optional[float] = None
    other_changes_count: int = Field(default=0, ge=0)


class DriftRunRequest(BaseModel):
    prompt_id: str = Field(..., min_length=1)
    runs_per_level: int = Field(default=1, ge=1, le=3)
    confirm: bool = Field(default=False)


# --- A. Paste a real answer ---
@insight_router.post("/paste-answer", summary="Analyze a pasted consumer-app AI answer (user-pasted provenance, 0 quota)")
async def paste_answer(
    payload: PasteAnswerRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    insight: InsightService = Depends(get_insight_service),
) -> Dict[str, Any]:
    try:
        rec = await insight.add_pasted_answer(
            user_id=user.id,
            prompt_id=payload.prompt_id,
            app_name=payload.app_name,
            observed_date=payload.observed_date,
            answer_text=payload.answer_text,
            cited_urls=payload.cited_urls,
        )
        return rec.to_dict()
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@insight_router.get("/pasted-answers", summary="List user-pasted answers")
async def list_pasted(
    prompt_id: Optional[str] = None,
    user: AuthenticatedUser = Depends(get_current_user),
    insight: InsightService = Depends(get_insight_service),
) -> Dict[str, Any]:
    return {"items": insight.list_pasted_answers(user.id, prompt_id=prompt_id)}


# --- B. Source Stack ---
@insight_router.get("/sources", summary="Aggregated & classified cited domains across all runs + pasted answers")
async def read_sources(
    user: AuthenticatedUser = Depends(get_current_user),
    insight: InsightService = Depends(get_insight_service),
) -> Dict[str, Any]:
    return await insight.get_source_stack(user.id)


@insight_router.post("/sources/override", summary="Override source domain classification")
async def override_source(
    payload: SourceOverrideRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    insight: InsightService = Depends(get_insight_service),
) -> Dict[str, Any]:
    return insight.set_source_override(user.id, payload.domain, payload.category)


# --- C. What they have that you don't ---
@insight_router.post("/compare", summary="Deterministic structural comparison between your page and a cited competitor page")
async def compare_two_pages(
    payload: ComparePagesRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    insight: InsightService = Depends(get_insight_service),
) -> Dict[str, Any]:
    try:
        result = await compare_pages(
            payload.your_url,
            payload.competitor_url,
            your_html_override=payload.your_html_override,
            competitor_html_override=payload.competitor_html_override,
        )
    except SafeFetchError as exc:
        raise HTTPException(status_code=exc.status_code, detail={"code": exc.code, "message": exc.message}) from exc

    return insight.save_comparison(user.id, {"prompt_id": payload.prompt_id, **result})


# --- D. Fact Sheet & Wrong Facts ---
@insight_router.get("/facts", summary="Get fact sheet and detected findings")
async def read_facts(
    user: AuthenticatedUser = Depends(get_current_user),
    insight: InsightService = Depends(get_insight_service),
) -> Dict[str, Any]:
    return {
        "fact_sheet": insight.get_fact_sheet(user.id),
        "findings": insight.get_findings(user.id),
    }


@insight_router.post("/facts/check", summary="Save fact sheet and run deterministic wrong-facts detector across stored & pasted answers")
async def save_and_check_facts(
    payload: FactSheetRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    insight: InsightService = Depends(get_insight_service),
) -> Dict[str, Any]:
    sheet = insight.save_fact_sheet(user.id, payload.model_dump())
    meas = get_measurement_service()
    runs = await meas.repo.list_runs_for_user(user.id)
    pasted = insight.list_pasted_answers(user.id)

    answers: List[Dict[str, Any]] = [
        {
            "source_ref": f"Run #{r.run_number} ({r.model_id})",
            "provenance": "api-grounded" if r.grounded else "model-knowledge",
            "answer_text": r.raw_answer,
        }
        for r in runs
    ] + [
        {
            "source_ref": f"Pasted ({pa['app_name']})",
            "provenance": "user-pasted",
            "answer_text": pa["answer_text"],
        }
        for pa in pasted
    ]

    findings = [f.to_dict() for f in detect_fact_findings(fact_sheet=sheet, answers=answers)]
    insight.set_findings(user.id, findings)
    return {"fact_sheet": sheet, "findings": findings}


@insight_router.patch("/facts/findings/{finding_id}", summary="Confirm or dismiss a fact finding")
async def update_finding(
    finding_id: str,
    payload: FindingStatusRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    insight: InsightService = Depends(get_insight_service),
) -> Dict[str, Any]:
    updated = insight.update_finding_status(user.id, finding_id, payload.status)
    if not updated:
        raise HTTPException(status_code=404, detail="Finding not found.")
    return updated


# --- E. Fix Queue, Markers, & Experiments ---
@insight_router.get("/fixes", summary="Get transparent prioritized fix queue and shipped chart markers")
async def read_fix_queue(
    user: AuthenticatedUser = Depends(get_current_user),
    insight: InsightService = Depends(get_insight_service),
) -> Dict[str, Any]:
    items = await insight.rebuild_and_list_fix_queue(user.id)
    return {
        "items": items,
        "markers": insight.list_markers(user.id),
        "experiments": insight.list_experiments(user.id),
        "priority_formula": "(severity_weight * breadth) / effort_divisor (critical=10, high=7, medium=4, low=2; S=1.0, M=1.8, L=3.0)",
    }


@insight_router.patch("/fixes/{fix_id}", summary="Update fix status; 'shipped' creates an Overview chart marker")
async def update_fix(
    fix_id: str,
    payload: FixStatusRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    insight: InsightService = Depends(get_insight_service),
) -> Dict[str, Any]:
    item, marker = insight.update_fix_status(
        user_id=user.id,
        fix_id=fix_id,
        status=payload.status,
        notes=payload.notes,
        shipped_date=payload.shipped_date,
        target_url=payload.target_url,
    )
    if not item:
        raise HTTPException(status_code=404, detail="Fix item not found.")
    return {"item": item.to_dict(), "marker": marker.to_dict() if marker else None}


@insight_router.post("/experiments", summary="Evaluate honest before/after experiment with Wilson intervals")
async def create_experiment(
    payload: ExperimentEvaluateRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    insight: InsightService = Depends(get_insight_service),
) -> Dict[str, Any]:
    res = evaluate_experiment(
        pre_k=payload.pre_k,
        pre_n=payload.pre_n,
        post_k=payload.post_k,
        post_n=payload.post_n,
        pre_days=payload.pre_days,
        post_days=payload.post_days,
        control_delta_pct=payload.control_delta_pct,
        other_changes_count=payload.other_changes_count,
    )
    return insight.save_experiment(
        user.id,
        {"fix_event_id": payload.fix_event_id, "metric": payload.metric, "result": res},
    )


# --- G. Prompt Drift Test ---
@insight_router.post("/drift/estimate", summary="Preview L1–L5 paraphrases and quota cost before running drift test")
async def estimate_drift(
    payload: DriftRunRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> Dict[str, Any]:
    meas = get_measurement_service()
    p = await meas.get_prompt(user.id, payload.prompt_id)
    if not p:
        raise HTTPException(status_code=404, detail="Prompt not found.")
    meas.quota.user_daily_limit = settings.USER_DAILY_QUOTA
    byok = await meas.get_byok_status(user.id)
    q = await meas.quota.get_user_quota_status(user.id, byok_active=bool(byok.get("configured")))
    variants = generate_drift_variants(p.prompt_text)
    cost = estimate_drift_cost(
        variants_count=len(variants),
        runs_per_level=payload.runs_per_level,
        daily_remaining=int(q["daily_remaining"]),
        byok_active=bool(q["byok_active"]),
    )
    return {"cost": cost, "variants": [v.to_dict() for v in variants]}


@insight_router.post("/drift/run", summary="Execute confirmed L1–L5 prompt drift test (quota-gated or BYOK)")
async def run_drift(
    payload: DriftRunRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
    insight: InsightService = Depends(get_insight_service),
) -> Dict[str, Any]:
    if not payload.confirm:
        raise HTTPException(status_code=400, detail="Explicit user confirmation (confirm=true) is required before spending quota.")
    meas = get_measurement_service()
    p = await meas.get_prompt(user.id, payload.prompt_id)
    if not p:
        raise HTTPException(status_code=404, detail="Prompt not found.")

    adapter, used_byok, _ = await meas._resolve_adapter(
        user.id,
        hosted_gemini_key=settings.GEMINI_API_KEY,
        encryption_secret=settings.BYOK_ENCRYPTION_KEY or settings.SUPABASE_JWT_SECRET,
    )
    if not used_byok:
        allowed, reason = await meas.quota.can_user_run_hosted(user.id)
        if not allowed:
            raise HTTPException(status_code=429, detail=reason)

    res = await execute_drift_test(
        base_prompt=p.prompt_text,
        brand_aliases=p.aliases,
        brand_domain=p.domain,
        competitors=p.competitors,
        adapter=adapter,
        mode=p.mode,
        runs_per_level=payload.runs_per_level,
    )
    return insight.save_drift_test(user.id, {"prompt_id": p.id, **res})
