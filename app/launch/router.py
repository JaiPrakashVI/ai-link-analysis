"""
FastAPI router for Prompt 5 Launch Kit:
- /api/shares & public /api/s/{token}
- /api/export/json & /api/export/csv
- /api/digest/* (preview, preferences, signed unsubscribe, idempotent send)
- DELETE /api/account (full data deletion)
- /api/demo (read-only sample workspace)
- /api/feedback (rate-limited), /api/status, /api/admin/watchdog
"""

from __future__ import annotations

from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import JSONResponse, PlainTextResponse
from pydantic import BaseModel, Field

from app.audit.router import limiter
from app.audit.service import get_audit_service
from app.auth import AuthenticatedUser, get_current_user
from app.collect.service import get_collector_service
from app.config import Settings, get_settings
from app.jobs.runner import get_measurement_service
from app.launch.digest import make_unsubscribe_token, render_digest_bodies, send_via_resend, verify_unsubscribe_token
from app.launch.service import LaunchService, get_launch_service
from app.quota.scheduler import pacific_day_key, pacific_week_key

launch_router = APIRouter(tags=["Launch"])


class ShareCreateRequest(BaseModel):
    title: str = Field(default="Citeline AI Visibility Report", max_length=120)
    expires_in_days: Optional[int] = Field(default=None, ge=1, le=90)
    hide_competitors: bool = Field(default=False)
    hide_private_prompts: bool = Field(default=True)


class DigestPrefRequest(BaseModel):
    email: str = Field(default="", max_length=255)
    opt_in: bool = Field(default=False)


class DeleteAccountRequest(BaseModel):
    confirm_text: str = Field(..., min_length=1, max_length=64)


class FeedbackRequest(BaseModel):
    message: str = Field(..., min_length=4, max_length=1500)
    page: str = Field(default="/", max_length=120)


# --- A. Share Snapshots & Exports ---
@launch_router.get("/api/shares", summary="List owner share links with view counts")
async def list_shares(
    user: AuthenticatedUser = Depends(get_current_user),
    launch: LaunchService = Depends(get_launch_service),
) -> Dict[str, Any]:
    return {"items": launch.list_user_shares(user.id)}


@launch_router.post("/api/shares", summary="Create a frozen, revocable public share snapshot")
async def create_share(
    payload: ShareCreateRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    launch: LaunchService = Depends(get_launch_service),
) -> Dict[str, Any]:
    rec = await launch.create_share_snapshot(
        user_id=user.id,
        title=payload.title,
        expires_in_days=payload.expires_in_days,
        hide_competitors=payload.hide_competitors,
        hide_private_prompts=payload.hide_private_prompts,
    )
    return rec.to_owner_dict()


@launch_router.get("/api/s/{token}", summary="Fetch a read-only public frozen share snapshot")
@limiter.limit("60/minute")
async def read_public_share(
    request: Request,
    token: str,
    launch: LaunchService = Depends(get_launch_service),
) -> Dict[str, Any]:
    rec, state = launch.get_public_share(token)
    if state == "EXPIRED":
        raise HTTPException(status_code=410, detail="This shared report has expired.")
    if not rec:
        raise HTTPException(status_code=404, detail="Shared report not found or revoked.")
    return rec.to_public_dict()


@launch_router.delete("/api/shares/{token}", summary="Revoke a shared report immediately")
async def revoke_share(
    token: str,
    user: AuthenticatedUser = Depends(get_current_user),
    launch: LaunchService = Depends(get_launch_service),
) -> Dict[str, Any]:
    if not launch.revoke_share(user.id, token):
        raise HTTPException(status_code=404, detail="Share link not found.")
    return {"revoked": True, "token": token}


@launch_router.get("/api/export/json", summary="Download all owned data as JSON")
async def export_json(
    user: AuthenticatedUser = Depends(get_current_user),
    launch: LaunchService = Depends(get_launch_service),
) -> JSONResponse:
    data = await launch.export_all_json(user.id)
    return JSONResponse(
        content=data,
        headers={"Content-Disposition": 'attachment; filename="citeline-export.json"'},
    )


@launch_router.get("/api/export/csv", summary="Download prompts, runs, sources, fixes, or referrals as CSV")
async def export_csv(
    kind: str = "prompts",
    user: AuthenticatedUser = Depends(get_current_user),
    launch: LaunchService = Depends(get_launch_service),
) -> PlainTextResponse:
    try:
        csv_text = await launch.export_csv(user.id, kind=kind)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return PlainTextResponse(
        content=csv_text,
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="citeline-{kind}.csv"'},
    )


# --- B. Weekly Digest ---
@launch_router.get("/api/digest/preferences", summary="Read digest opt-in preference")
async def read_digest_pref(
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
    launch: LaunchService = Depends(get_launch_service),
) -> Dict[str, Any]:
    pref = launch.get_digest_pref(user.id)
    return {
        "email": pref.email or (user.email or ""),
        "opt_in": pref.opt_in,
        "email_delivery_enabled": settings.EMAIL_ENABLED and bool(settings.RESEND_API_KEY),
        "updated_at": pref.updated_at,
    }


@launch_router.put("/api/digest/preferences", summary="Update weekly digest opt-in preference")
async def update_digest_pref(
    payload: DigestPrefRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    launch: LaunchService = Depends(get_launch_service),
) -> Dict[str, Any]:
    pref = launch.set_digest_pref(user.id, payload.email or (user.email or ""), payload.opt_in)
    return {"email": pref.email, "opt_in": pref.opt_in, "updated_at": pref.updated_at}


@launch_router.get("/api/digest/preview", summary="Render in-app weekly digest preview (plain text + HTML)")
async def preview_digest(
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
    launch: LaunchService = Depends(get_launch_service),
) -> Dict[str, Any]:
    meas = get_measurement_service()
    overview = await meas.get_overview(user.id)
    byok = await meas.get_byok_status(user.id)
    quota = await meas.quota.get_user_quota_status(user.id, byok_active=bool(byok.get("configured")))
    tok = make_unsubscribe_token(user.id, settings.DIGEST_SIGNING_SECRET or settings.SUPABASE_JWT_SECRET)
    bodies = render_digest_bodies(
        iso_week=pacific_week_key(),
        overview=overview,
        quota=quota,
        unsubscribe_url=f"/api/digest/unsubscribe?token={tok}",
    )
    return {
        "iso_week": pacific_week_key(),
        "email_delivery_enabled": settings.EMAIL_ENABLED and bool(settings.RESEND_API_KEY),
        **bodies,
    }


@launch_router.get("/api/digest/unsubscribe", summary="Signed one-click weekly digest unsubscribe")
async def unsubscribe_digest(
    token: str,
    settings: Settings = Depends(get_settings),
    launch: LaunchService = Depends(get_launch_service),
) -> Dict[str, Any]:
    uid = verify_unsubscribe_token(token, settings.DIGEST_SIGNING_SECRET or settings.SUPABASE_JWT_SECRET)
    if not uid:
        raise HTTPException(status_code=400, detail="Invalid or tampered unsubscribe token.")
    pref = launch.get_digest_pref(uid)
    launch.set_digest_pref(uid, pref.email, False)
    return {"unsubscribed": True, "user_id": uid}


@launch_router.post("/api/digest/send-weekly", summary="Idempotently send weekly digest when opted in and EMAIL_ENABLED=true")
async def send_weekly_digest(
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
    launch: LaunchService = Depends(get_launch_service),
) -> Dict[str, Any]:
    pref = launch.get_digest_pref(user.id)
    if not pref.opt_in:
        return {"sent": False, "reason": "NOT_OPTED_IN"}
    wk = pacific_week_key()
    if launch.has_sent_digest(user.id, wk):
        return {"sent": False, "reason": "ALREADY_SENT_THIS_WEEK"}
    if not (settings.EMAIL_ENABLED and settings.RESEND_API_KEY):
        return {"sent": False, "reason": "EMAIL_DISABLED_IN_APP_ONLY"}

    meas = get_measurement_service()
    overview = await meas.get_overview(user.id)
    quota = await meas.quota.get_user_quota_status(user.id)
    tok = make_unsubscribe_token(user.id, settings.DIGEST_SIGNING_SECRET or settings.SUPABASE_JWT_SECRET)
    bodies = render_digest_bodies(
        iso_week=wk,
        overview=overview,
        quota=quota,
        unsubscribe_url=f"/api/digest/unsubscribe?token={tok}",
    )
    await send_via_resend(
        resend_api_key=settings.RESEND_API_KEY,
        from_addr=settings.EMAIL_FROM,
        to_email=pref.email or (user.email or ""),
        subject=bodies["subject"],
        text=bodies["text"],
        html=bodies["html"],
    )
    launch.mark_digest_sent(user.id, wk)
    return {"sent": True, "iso_week": wk}


# --- C. Data Rights: Complete Account & Data Deletion ---
@launch_router.delete("/api/account", summary="Delete account data and revoke all shares, keys & site keys")
async def delete_my_account(
    payload: DeleteAccountRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    launch: LaunchService = Depends(get_launch_service),
) -> Dict[str, Any]:
    if payload.confirm_text.strip() != "DELETE MY ACCOUNT":
        raise HTTPException(status_code=400, detail="Confirmation text must match 'DELETE MY ACCOUNT'.")
    deleted_counts = await launch.delete_account_data(user.id)
    return {"deleted": True, "counts": deleted_counts}


# --- D. Demo, Feedback, Public Status, & Admin Watchdog ---
@launch_router.get("/api/demo", summary="Read-only sample workspace for visitors")
async def read_demo_workspace(launch: LaunchService = Depends(get_launch_service)) -> Dict[str, Any]:
    return launch.get_demo_workspace()


@launch_router.post("/api/feedback", summary="Submit lightweight product feedback (rate-limited)")
@limiter.limit("5/minute")
async def submit_feedback(
    request: Request,
    payload: FeedbackRequest,
    launch: LaunchService = Depends(get_launch_service),
) -> Dict[str, Any]:
    launch._feedback.append({"message": payload.message.strip(), "page": payload.page})
    return {"received": True}


@launch_router.get("/api/status", summary="Public service status and kill-switch visibility")
async def public_status(settings: Settings = Depends(get_settings)) -> Dict[str, Any]:
    return {
        "status": "ok",
        "environment": settings.ENVIRONMENT,
        "audit_paused": settings.KILL_SWITCH_AUDIT,
        "hosted_llm_paused": settings.KILL_SWITCH_HOSTED_LLM,
        "email_delivery_enabled": settings.EMAIL_ENABLED and bool(settings.RESEND_API_KEY),
    }


@launch_router.get("/api/admin/watchdog", summary="Owner-only free-tier resource & migration trigger watchdog")
async def admin_watchdog(
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
    launch: LaunchService = Depends(get_launch_service),
) -> Dict[str, Any]:
    if not settings.ADMIN_USER_ID or user.id != settings.ADMIN_USER_ID:
        raise HTTPException(status_code=403, detail="Admin watchdog access denied.")

    meas = get_measurement_service()
    audit_svc = get_audit_service()
    col = get_collector_service()

    day = pacific_day_key()
    global_used = await meas.quota.repo.get_global_daily_used(day)
    audits_count = len(audit_svc._records)
    beacons_count = sum(col._daily_aggregates.values())
    shares_count = len(launch._shares)
    approx_db_mb = round((audits_count * 4 + beacons_count * 0.2 + shares_count * 8) / 1024, 3)

    warnings: List[str] = []
    if global_used >= settings.HOSTED_DAILY_QUOTA * 0.8:
        warnings.append("Hosted Gemini daily quota >= 80%: BYOK + caching absorbing overflow.")
    if approx_db_mb > 400:
        warnings.append("Approaching 500 MB Supabase Free DB cap -> archive older audits or migrate.")

    return {
        "pacific_day": day,
        "hosted_quota": {"used_today": global_used, "limit": settings.HOSTED_DAILY_QUOTA},
        "row_estimates": {
            "audits": audits_count,
            "referral_beacons": beacons_count,
            "shares": shares_count,
            "feedback": len(launch._feedback),
        },
        "estimated_db_mb": approx_db_mb,
        "supabase_free_limit_mb": 500,
        "error_count": launch._error_count,
        "email_sends": launch._email_send_count,
        "warnings": warnings,
        "migration_triggers": "Move off Vercel Hobby immediately if adding paid plans/ads/affiliate links.",
    }
