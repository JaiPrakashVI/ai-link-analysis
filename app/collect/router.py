"""
Privacy-first cookieless AI referral collector & attribution routes.
- POST /collect: public beacon endpoint accepting text/plain JSON Blob (no CORS preflight)
- /api/referrals/*: authenticated site-key management, daily summary, verify & delete
"""

from __future__ import annotations

import json
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Request
from pydantic import BaseModel, Field

from app.audit.router import limiter
from app.auth import AuthenticatedUser, get_current_user
from app.collect.service import ReferralCollectorService, get_collector_service

collect_router = APIRouter(tags=["Referrals"])


class SiteKeyCreateRequest(BaseModel):
    domain: str = Field(..., min_length=3, max_length=255)
    allowed_origins: Optional[List[str]] = None


@collect_router.post("/collect", summary="Receive one cookieless AI referral beacon (text/plain JSON)")
@limiter.limit("60/minute")
async def receive_beacon(
    request: Request,
    origin: Optional[str] = Header(default=""),
    sec_gpc: Optional[str] = Header(default=""),
    dnt: Optional[str] = Header(default=""),
    user_agent: Optional[str] = Header(default=""),
    collector: ReferralCollectorService = Depends(get_collector_service),
) -> Dict[str, Any]:
    raw_body = await request.body()
    if len(raw_body) > 4096:
        raise HTTPException(status_code=413, detail="Beacon payload too large.")

    try:
        data = json.loads(raw_body.decode("utf-8"))
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid JSON beacon.")

    site_key = str(data.get("sk", "")).strip()
    if not site_key:
        raise HTTPException(status_code=400, detail="Missing site key.")

    gpc_active = sec_gpc.strip() == "1" or bool(data.get("gpc"))
    dnt_active = dnt.strip() == "1" or bool(data.get("dnt"))

    ok, info = collector.record_beacon(
        site_key=site_key,
        referrer=str(data.get("ref", "")),
        utm_source=str(data.get("utm", "")),
        category_override=str(data.get("cat", "")),
        landing_path=str(data.get("path", "/")),
        origin=origin or "",
        user_agent=user_agent or "",
        gpc=gpc_active,
        dnt=dnt_active,
    )
    if not ok and info in ("INVALID_SITE_KEY", "ORIGIN_NOT_ALLOWED"):
        raise HTTPException(status_code=403, detail=info)

    return {"accepted": ok, "result": info}


@collect_router.get("/api/referrals/summary", summary="Get daily-aggregated AI referral counts")
async def get_referrals_summary(
    user: AuthenticatedUser = Depends(get_current_user),
    collector: ReferralCollectorService = Depends(get_collector_service),
) -> Dict[str, Any]:
    return collector.get_summary(user.id)


@collect_router.post("/api/referrals/site-keys", summary="Create a privacy-first analytics site key")
async def create_site_key(
    payload: SiteKeyCreateRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    collector: ReferralCollectorService = Depends(get_collector_service),
) -> Dict[str, Any]:
    rec = collector.create_site_key(user.id, payload.domain, payload.allowed_origins)
    return rec.to_dict()


@collect_router.get("/api/referrals/verify", summary="Verify snippet install by checking recorded beacons")
async def verify_install(
    site_key: Optional[str] = None,
    user: AuthenticatedUser = Depends(get_current_user),
    collector: ReferralCollectorService = Depends(get_collector_service),
) -> Dict[str, Any]:
    return collector.verify_install(user.id, site_key=site_key)


@collect_router.delete("/api/referrals/data", summary="Delete all stored referral aggregates for user")
async def delete_referral_data(
    user: AuthenticatedUser = Depends(get_current_user),
    collector: ReferralCollectorService = Depends(get_collector_service),
) -> Dict[str, Any]:
    removed = collector.delete_user_data(user.id)
    return {"deleted_rows": removed}
