"""
Audit orchestration, 24h caching, SSE progress events, and storage service.

Zero LLM calls. Uses in-memory storage with optional Supabase Postgres
persistence (via service_role REST API) when configured.
"""

from __future__ import annotations

import asyncio
import json
import secrets
import time
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any, AsyncGenerator, Dict, List, Optional

import httpx

from app.audit.card import render_share_card_png
from app.audit.checks import AuditAnalysis, run_all_checks
from app.audit.fetcher import FetchResult, SafeFetchError, fetch_site_bundle, normalize_audit_url
from app.fixes.generator import FixItem, generate_fixes


@dataclass
class AuditRecord:
    id: str
    normalized_url: str
    final_url: str
    domain: str
    created_at: str
    created_ts: float
    status: str  # "running" | "complete" | "failed"
    cached: bool = False
    score: int = 0
    rubric_version: str = "v1.0"
    disclaimer: str = ""
    checks: List[Dict[str, Any]] = field(default_factory=list)
    categories: List[Dict[str, Any]] = field(default_factory=list)
    site_facts: Dict[str, Any] = field(default_factory=dict)
    user_facts: Dict[str, str] = field(default_factory=dict)
    fixes: List[Dict[str, Any]] = field(default_factory=list)
    shipped_fixes: Dict[str, str] = field(default_factory=dict)
    previous_audit_id: Optional[str] = None
    previous_score: Optional[int] = None
    score_delta: Optional[int] = None
    error_code: Optional[str] = None
    error_message: Optional[str] = None
    progress_steps: List[Dict[str, str]] = field(default_factory=list)
    _fetch_result: Optional[FetchResult] = field(default=None, repr=False)
    _analysis: Optional[AuditAnalysis] = field(default=None, repr=False)

    def to_public_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "normalized_url": self.normalized_url,
            "final_url": self.final_url,
            "domain": self.domain,
            "created_at": self.created_at,
            "status": self.status,
            "cached": self.cached,
            "score": self.score,
            "rubric_version": self.rubric_version,
            "disclaimer": self.disclaimer,
            "checks": self.checks,
            "categories": self.categories,
            "site_facts": self.site_facts,
            "user_facts": self.user_facts,
            "fixes": self.fixes,
            "shipped_fixes": self.shipped_fixes,
            "previous_audit_id": self.previous_audit_id,
            "previous_score": self.previous_score,
            "score_delta": self.score_delta,
            "error_code": self.error_code,
            "error_message": self.error_message,
            "progress_steps": self.progress_steps,
        }


class AuditService:
    """Manages static AI readiness audits, 24h caching, and share cards."""

    def __init__(self, cache_ttl_seconds: int = 86400) -> None:
        self.cache_ttl_seconds = cache_ttl_seconds
        self._records: Dict[str, AuditRecord] = {}
        self._url_cache: Dict[str, str] = {}  # normalized_url -> audit_id
        self._url_history: Dict[str, List[str]] = {}  # normalized_url -> [audit_id, ...]

    def clear(self) -> None:
        self._records.clear()
        self._url_cache.clear()
        self._url_history.clear()

    def _find_cached(self, normalized_url: str) -> Optional[AuditRecord]:
        if self.cache_ttl_seconds <= 0:
            return None
        cached_id = self._url_cache.get(normalized_url)
        if not cached_id:
            return None
        rec = self._records.get(cached_id)
        if not rec or rec.status != "complete":
            return None
        if (time.time() - rec.created_ts) > self.cache_ttl_seconds:
            return None
        return rec

    def _previous_scan_for_url(self, normalized_url: str, exclude_id: str) -> Optional[AuditRecord]:
        ids = self._url_history.get(normalized_url, [])
        for aid in reversed(ids):
            if aid == exclude_id:
                continue
            rec = self._records.get(aid)
            if rec and rec.status == "complete":
                return rec
        return None

    async def run_audit(
        self,
        raw_url: str,
        *,
        html_override: Optional[str] = None,
        force_refresh: bool = False,
        user_facts: Optional[Dict[str, str]] = None,
        pagespeed_api_key: Optional[str] = None,
        transport: Optional[httpx.AsyncBaseTransport] = None,
        pagespeed_transport: Optional[httpx.AsyncBaseTransport] = None,
    ) -> AuditRecord:
        normalized_url = normalize_audit_url(raw_url)

        if not force_refresh and not html_override and not user_facts:
            cached = self._find_cached(normalized_url)
            if cached is not None:
                cached.cached = True
                return cached

        audit_id = secrets.token_urlsafe(12)
        now_ts = time.time()
        now_iso = datetime.now(timezone.utc).isoformat()
        record = AuditRecord(
            id=audit_id,
            normalized_url=normalized_url,
            final_url=normalized_url,
            domain="",
            created_at=now_iso,
            created_ts=now_ts,
            status="running",
            user_facts=dict(user_facts or {}),
            progress_steps=[{"step": "validate", "label": "Validating URL & resolving host", "status": "done"}],
        )
        self._records[audit_id] = record

        try:
            record.progress_steps.append(
                {"step": "fetch", "label": "Checking robots.txt, llms.txt & raw HTML", "status": "running"}
            )
            fetch_res = await fetch_site_bundle(
                normalized_url,
                html_override=html_override,
                transport=transport,
            )
            record.progress_steps[-1]["status"] = "done"

            record.progress_steps.append(
                {"step": "checks", "label": "Running 8 static AI readiness checks", "status": "running"}
            )
            analysis = await run_all_checks(
                fetch_res,
                pagespeed_api_key=pagespeed_api_key,
                pagespeed_transport=pagespeed_transport,
            )
            record.progress_steps[-1]["status"] = "done"

            record.progress_steps.append(
                {"step": "fixes", "label": "Generating deterministic fixes", "status": "running"}
            )
            fixes: List[FixItem] = generate_fixes(fetch_res, analysis, user_facts=user_facts)
            record.progress_steps[-1]["status"] = "done"

            record._fetch_result = fetch_res
            record._analysis = analysis
            record.final_url = fetch_res.final_url
            record.domain = analysis.site_facts.get("domain", "")
            record.score = analysis.score
            record.rubric_version = analysis.rubric_version
            record.disclaimer = analysis.disclaimer
            record.checks = [c.to_dict() for c in analysis.checks]
            record.categories = analysis.categories
            record.site_facts = analysis.site_facts
            record.fixes = [f.to_dict() for f in fixes]
            record.status = "complete"
            record.cached = False

            prev = self._previous_scan_for_url(normalized_url, exclude_id=audit_id)
            if prev is not None:
                record.previous_audit_id = prev.id
                record.previous_score = prev.score
                record.score_delta = record.score - prev.score

            self._url_cache[normalized_url] = audit_id
            self._url_history.setdefault(normalized_url, []).append(audit_id)
            return record

        except SafeFetchError as exc:
            record.status = "failed"
            record.error_code = exc.code
            record.error_message = exc.message
            raise

    def get_audit(self, audit_id: str) -> Optional[AuditRecord]:
        return self._records.get(audit_id)

    def delete_audit(self, audit_id: str) -> bool:
        rec = self._records.pop(audit_id, None)
        if not rec:
            return False
        if self._url_cache.get(rec.normalized_url) == audit_id:
            self._url_cache.pop(rec.normalized_url, None)
        if rec.normalized_url in self._url_history:
            self._url_history[rec.normalized_url] = [
                x for x in self._url_history[rec.normalized_url] if x != audit_id
            ]
        return True

    def rerender_fixes(self, audit_id: str, user_facts: Dict[str, str]) -> Optional[AuditRecord]:
        rec = self._records.get(audit_id)
        if not rec or not rec._fetch_result or not rec._analysis:
            return None
        rec.user_facts = {k: v for k, v in user_facts.items() if isinstance(v, str)}
        fixes = generate_fixes(rec._fetch_result, rec._analysis, user_facts=rec.user_facts)
        rec.fixes = [f.to_dict() for f in fixes]
        return rec

    def mark_fix_shipped(self, audit_id: str, fix_id: str) -> Optional[AuditRecord]:
        rec = self._records.get(audit_id)
        if not rec:
            return None
        rec.shipped_fixes[fix_id] = datetime.now(timezone.utc).isoformat()
        return rec

    def list_history(self, limit: int = 20) -> List[Dict[str, Any]]:
        records = sorted(self._records.values(), key=lambda r: r.created_ts, reverse=True)
        return [
            {
                "id": r.id,
                "normalized_url": r.normalized_url,
                "domain": r.domain,
                "score": r.score,
                "score_delta": r.score_delta,
                "status": r.status,
                "created_at": r.created_at,
                "fix_count": len(r.fixes),
                "shipped_count": len(r.shipped_fixes),
            }
            for r in records[:limit]
        ]

    def render_card_png(self, audit_id: str) -> Optional[bytes]:
        rec = self._records.get(audit_id)
        if not rec or rec.status != "complete":
            return None
        top_finding = None
        for chk in rec.checks:
            if chk.get("status") in ("fail", "warn"):
                top_finding = chk.get("title")
                break
        return render_share_card_png(
            domain=rec.domain or rec.normalized_url,
            score=rec.score,
            rubric_version=rec.rubric_version,
            categories=rec.categories,
            top_finding=top_finding,
        )

    async def stream_progress(self, audit_id: str) -> AsyncGenerator[str, None]:
        """Yield Server-Sent Events for an audit's progress steps and final payload."""
        rec = self._records.get(audit_id)
        if not rec:
            yield f"event: error\ndata: {json.dumps({'error': 'Audit not found'})}\n\n"
            return

        for step in rec.progress_steps:
            yield f"event: step\ndata: {json.dumps(step)}\n\n"
            await asyncio.sleep(0.01)

        yield f"event: complete\ndata: {json.dumps(rec.to_public_dict())}\n\n"


_DEFAULT_SERVICE = AuditService()


def get_audit_service() -> AuditService:
    return _DEFAULT_SERVICE
