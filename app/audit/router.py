"""
FastAPI router for Citeline free static AI readiness audits (/api/audit/*).

Zero LLM calls. Includes slowapi rate limiting, honeypot bot trap,
SSE progress stream, server-rendered 1200x630 PNG share card,
Your-facts fix re-rendering, and immediate delete-my-result support.
"""

from __future__ import annotations

from typing import Dict, Optional

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from slowapi import Limiter
from slowapi.util import get_remote_address

from app.audit.fetcher import SafeFetchError
from app.audit.service import AuditService, get_audit_service
from app.config import Settings, get_settings

limiter = Limiter(key_func=get_remote_address)

router = APIRouter(prefix="/api/audit", tags=["Audit"])


class AuditCreateRequest(BaseModel):
    url: str = Field(..., min_length=1, max_length=2048, description="Target site URL to audit")
    html_override: Optional[str] = Field(
        default=None,
        max_length=2_000_000,
        description="Optional pasted HTML fallback if target blocks automated fetchers",
    )
    force_refresh: bool = Field(default=False, description="Bypass 24h URL cache")
    user_facts: Optional[Dict[str, str]] = Field(
        default=None,
        description="Optional user-supplied brand/product facts for deterministic fix templates",
    )
    hp_field: Optional[str] = Field(
        default="",
        description="Honeypot field; must remain empty for legitimate requests",
    )


class FactsUpdateRequest(BaseModel):
    user_facts: Dict[str, str] = Field(default_factory=dict)


@router.post("", summary="Run a free zero-LLM static AI readiness audit")
@limiter.limit("20/minute")
async def create_audit(
    request: Request,
    payload: AuditCreateRequest,
    settings: Settings = Depends(get_settings),
    service: AuditService = Depends(get_audit_service),
) -> Dict[str, object]:
    if payload.hp_field:
        raise HTTPException(status_code=400, detail="Invalid request.")
    if settings.KILL_SWITCH_AUDIT:
        raise HTTPException(status_code=503, detail="Public site audits are temporarily paused by administrator.")
    if settings.BLOCKLIST_DOMAINS:
        blocked = {d.strip().lower() for d in settings.BLOCKLIST_DOMAINS.split(",") if d.strip()}
        target_lower = payload.url.lower()
        if any(b in target_lower for b in blocked):
            raise HTTPException(status_code=403, detail="This domain is on the blocklist.")

    try:
        record = await service.run_audit(
            payload.url,
            html_override=payload.html_override,
            force_refresh=payload.force_refresh,
            user_facts=payload.user_facts,
            pagespeed_api_key=settings.PAGESPEED_API_KEY or None,
        )
    except SafeFetchError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail={"code": exc.code, "message": exc.message},
        ) from exc

    return record.to_public_dict()


@router.get("/history", summary="List recent static audits")
async def list_audit_history(
    limit: int = 20,
    service: AuditService = Depends(get_audit_service),
) -> Dict[str, object]:
    safe_limit = max(1, min(limit, 50))
    return {"items": service.list_history(limit=safe_limit)}


@router.get("/{audit_id}", summary="Get a public audit result by unguessable ID")
async def get_audit_result(
    audit_id: str,
    service: AuditService = Depends(get_audit_service),
) -> Dict[str, object]:
    record = service.get_audit(audit_id)
    if not record:
        raise HTTPException(status_code=404, detail="Audit result not found or was deleted.")
    return record.to_public_dict()


@router.get("/{audit_id}/stream", summary="Stream audit progress events via SSE")
async def stream_audit_result(
    audit_id: str,
    service: AuditService = Depends(get_audit_service),
) -> StreamingResponse:
    return StreamingResponse(
        service.stream_progress(audit_id),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )


@router.get("/{audit_id}/card.png", summary="Render 1200x630 PNG share card for an audit")
async def get_audit_share_card(
    audit_id: str,
    service: AuditService = Depends(get_audit_service),
) -> Response:
    png_bytes = service.render_card_png(audit_id)
    if png_bytes is None:
        raise HTTPException(status_code=404, detail="Audit card not found.")
    return Response(
        content=png_bytes,
        media_type="image/png",
        headers={"Cache-Control": "public, max-age=3600"},
    )


@router.post("/{audit_id}/fixes/render", summary="Re-render deterministic fixes using Your facts")
async def rerender_audit_fixes(
    audit_id: str,
    payload: FactsUpdateRequest,
    service: AuditService = Depends(get_audit_service),
) -> Dict[str, object]:
    record = service.rerender_fixes(audit_id, payload.user_facts)
    if not record:
        raise HTTPException(status_code=404, detail="Audit result not found.")
    return record.to_public_dict()


@router.post("/{audit_id}/fixes/{fix_id}/ship", summary="Mark a deterministic fix as shipped")
async def mark_audit_fix_shipped(
    audit_id: str,
    fix_id: str,
    service: AuditService = Depends(get_audit_service),
) -> Dict[str, object]:
    record = service.mark_fix_shipped(audit_id, fix_id)
    if not record:
        raise HTTPException(status_code=404, detail="Audit result not found.")
    return record.to_public_dict()


@router.delete("/{audit_id}", summary="Delete an audit result immediately")
async def delete_audit_result(
    audit_id: str,
    service: AuditService = Depends(get_audit_service),
) -> Dict[str, object]:
    deleted = service.delete_audit(audit_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Audit result not found.")
    return {"deleted": True, "id": audit_id}
