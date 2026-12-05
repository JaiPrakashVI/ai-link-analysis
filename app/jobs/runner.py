"""
Measurement service, cache, idempotent job queue, and /internal/tick runner.
Jobs are deferred on DAILY_LIMIT and never dropped.
"""

from __future__ import annotations

import hashlib
import logging
import re
import secrets
import time
from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

import orjson

from app.measure.byok import decrypt_api_key, encrypt_api_key, mask_api_key
from app.measure.extractor import extract_run_metrics
from app.measure.stats import intervals_overlap, summarize_rate, wilson_interval
from app.providers.base import ProviderAdapter, ProviderError, ProviderErrorCode, RunMode, RunOptions
from app.providers.gemini import GeminiAdapter
from app.providers.openai_compat import OpenAICompatibleAdapter
from app.quota.scheduler import QuotaManager, pacific_week_key

logger = logging.getLogger("citeline.measurement")


def normalize_prompt_text(prompt: str) -> str:
    return re.sub(r"\s+", " ", (prompt or "").strip().lower())


def build_cache_key(
    *,
    prompt_text: str,
    mode: str,
    model_id: str,
    iso_week: Optional[str] = None,
    user_id: Optional[str] = None,
    is_private: bool = True,
) -> str:
    """
    Cache key = sha256(normalized_prompt + mode + model_id + iso_week).
    Private prompts include user_id so they are never shared across users.
    """
    week = iso_week or pacific_week_key()
    payload = {
        "p": normalize_prompt_text(prompt_text),
        "mode": mode,
        "model": model_id,
        "week": week,
        "scope": user_id if is_private else "shared",
    }
    raw = orjson.dumps(payload, option=orjson.OPT_SORT_KEYS)
    return hashlib.sha256(raw).hexdigest()


@dataclass
class TrackedPrompt:
    id: str
    user_id: str
    domain: str
    brand_name: str
    aliases: List[str]
    competitors: List[str]
    prompt_text: str
    region: str = "Global"
    mode: RunMode = "model_knowledge"
    is_private: bool = True
    created_at: str = ""

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


@dataclass
class MeasurementRun:
    id: str
    prompt_id: str
    user_id: str
    engine: str
    model_id: str
    mode: RunMode
    region: str
    iso_week: str
    run_number: int
    raw_answer: str
    citations: List[Dict[str, str]]
    grounded: bool
    extraction: Dict[str, Any]
    reused_from_cache: bool
    used_byok: bool
    latency_ms: int
    created_at: str

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


@dataclass
class ScheduledJob:
    id: str
    prompt_id: str
    user_id: str
    mode: RunMode
    target_runs: int
    completed_runs: int = 0
    status: str = "queued"  # queued | running | done | deferred | failed
    reason: str = ""
    created_at: str = ""
    updated_at: str = ""

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


@dataclass
class StoredByokConfig:
    user_id: str
    provider: str  # "gemini" | "openai_compatible"
    encrypted_key: str
    key_hint: str
    base_url: str = ""
    selected_model_id: str = ""
    updated_at: str = ""


class MeasurementService:
    def __init__(self, quota: Optional[QuotaManager] = None) -> None:
        self.quota = quota or QuotaManager()
        self._prompts: Dict[str, TrackedPrompt] = {}
        self._runs: Dict[str, List[MeasurementRun]] = {}  # prompt_id -> [MeasurementRun]
        self._jobs: Dict[str, ScheduledJob] = {}
        self._cache: Dict[str, Dict[str, Any]] = {}
        self._byok: Dict[str, StoredByokConfig] = {}

    def clear(self) -> None:
        self.quota.clear()
        self._prompts.clear()
        self._runs.clear()
        self._jobs.clear()
        self._cache.clear()
        self._byok.clear()

    # --- BYOK management ---
    def save_byok(
        self,
        *,
        user_id: str,
        provider: str,
        plaintext_key: str,
        encryption_secret: str,
        base_url: str = "",
        selected_model_id: str = "",
    ) -> Dict[str, Any]:
        encrypted = encrypt_api_key(plaintext_key, encryption_secret)
        hint = mask_api_key(plaintext_key)
        cfg = StoredByokConfig(
            user_id=user_id,
            provider=provider,
            encrypted_key=encrypted,
            key_hint=hint,
            base_url=base_url,
            selected_model_id=selected_model_id,
            updated_at=datetime.now(timezone.utc).isoformat(),
        )
        self._byok[user_id] = cfg
        logger.info("Saved encrypted BYOK config for user=%s provider=%s hint=%s", user_id, provider, hint)
        return {
            "configured": True,
            "provider": provider,
            "key_hint": hint,
            "base_url": base_url,
            "selected_model_id": selected_model_id,
            "updated_at": cfg.updated_at,
        }

    def get_byok_status(self, user_id: str) -> Dict[str, Any]:
        cfg = self._byok.get(user_id)
        if not cfg:
            return {"configured": False}
        return {
            "configured": True,
            "provider": cfg.provider,
            "key_hint": cfg.key_hint,
            "base_url": cfg.base_url,
            "selected_model_id": cfg.selected_model_id,
            "updated_at": cfg.updated_at,
        }

    def delete_byok(self, user_id: str) -> bool:
        return self._byok.pop(user_id, None) is not None

    # --- Prompts CRUD ---
    def create_prompt(
        self,
        *,
        user_id: str,
        domain: str,
        brand_name: str,
        prompt_text: str,
        aliases: Optional[List[str]] = None,
        competitors: Optional[List[str]] = None,
        region: str = "Global",
        mode: RunMode = "model_knowledge",
        is_private: bool = True,
    ) -> TrackedPrompt:
        pid = secrets.token_urlsafe(8)
        all_aliases = list(dict.fromkeys([brand_name] + (aliases or [])))
        p = TrackedPrompt(
            id=pid,
            user_id=user_id,
            domain=domain,
            brand_name=brand_name,
            aliases=all_aliases,
            competitors=competitors or [],
            prompt_text=prompt_text.strip(),
            region=region,
            mode=mode,
            is_private=is_private,
            created_at=datetime.now(timezone.utc).isoformat(),
        )
        self._prompts[pid] = p
        self._runs.setdefault(pid, [])
        return p

    def list_prompts(self, user_id: str) -> List[Dict[str, Any]]:
        out = []
        for p in self._prompts.values():
            if p.user_id != user_id:
                continue
            runs = self._runs.get(p.id, [])
            n = len(runs)
            m_k = sum(1 for r in runs if r.extraction.get("mentioned"))
            r_k = sum(1 for r in runs if r.extraction.get("recommended"))
            c_k = sum(1 for r in runs if r.extraction.get("cited"))
            latest_job = next(
                (j for j in reversed(list(self._jobs.values())) if j.prompt_id == p.id),
                None,
            )
            out.append(
                {
                    **p.to_dict(),
                    "run_count": n,
                    "mentioned": summarize_rate(m_k, n, "Mentioned").to_dict(),
                    "recommended": summarize_rate(r_k, n, "Recommended").to_dict(),
                    "cited": summarize_rate(c_k, n, "Cited").to_dict(),
                    "last_run_at": runs[-1].created_at if runs else None,
                    "job_status": latest_job.status if latest_job else "idle",
                    "job_reason": latest_job.reason if latest_job else "",
                }
            )
        return out

    def get_prompt(self, user_id: str, prompt_id: str) -> Optional[TrackedPrompt]:
        p = self._prompts.get(prompt_id)
        if not p or p.user_id != user_id:
            return None
        return p

    def update_prompt(self, user_id: str, prompt_id: str, updates: Dict[str, Any]) -> Optional[TrackedPrompt]:
        p = self.get_prompt(user_id, prompt_id)
        if not p:
            return None
        for field_name in ("prompt_text", "region", "mode", "is_private", "competitors", "aliases"):
            if field_name in updates and updates[field_name] is not None:
                setattr(p, field_name, updates[field_name])
        return p

    def delete_prompt(self, user_id: str, prompt_id: str) -> bool:
        p = self.get_prompt(user_id, prompt_id)
        if not p:
            return False
        self._prompts.pop(prompt_id, None)
        self._runs.pop(prompt_id, None)
        return True

    def get_prompt_runs(self, user_id: str, prompt_id: str) -> List[Dict[str, Any]]:
        p = self.get_prompt(user_id, prompt_id)
        if not p:
            return []
        return [r.to_dict() for r in self._runs.get(prompt_id, [])]

    # --- Job queuing & execution ---
    def enqueue_prompt_runs(self, user_id: str, prompt_id: str, target_runs: int = 3) -> ScheduledJob:
        p = self.get_prompt(user_id, prompt_id)
        if not p:
            raise ValueError("Prompt not found.")
        now_iso = datetime.now(timezone.utc).isoformat()
        job = ScheduledJob(
            id=secrets.token_urlsafe(8),
            prompt_id=prompt_id,
            user_id=user_id,
            mode=p.mode,
            target_runs=max(1, min(target_runs, 20)),
            status="queued",
            created_at=now_iso,
            updated_at=now_iso,
        )
        self._jobs[job.id] = job
        return job

    def _resolve_adapter(
        self,
        user_id: str,
        *,
        hosted_gemini_key: str,
        encryption_secret: str,
        adapter_override: Optional[ProviderAdapter] = None,
    ) -> tuple[ProviderAdapter, bool, Optional[str]]:
        if adapter_override is not None:
            return adapter_override, False, None
        byok_cfg = self._byok.get(user_id)
        if byok_cfg and encryption_secret:
            raw_key = decrypt_api_key(byok_cfg.encrypted_key, encryption_secret)
            if byok_cfg.provider == "openai_compatible":
                return (
                    OpenAICompatibleAdapter(raw_key, base_url=byok_cfg.base_url or "https://api.openai.com/v1"),
                    True,
                    byok_cfg.selected_model_id or None,
                )
            return GeminiAdapter(raw_key, is_free_tier=True), True, byok_cfg.selected_model_id or None
        return GeminiAdapter(hosted_gemini_key, is_free_tier=True), False, None

    async def execute_job(
        self,
        job: ScheduledJob,
        *,
        hosted_gemini_key: str,
        encryption_secret: str = "",
        adapter_override: Optional[ProviderAdapter] = None,
    ) -> ScheduledJob:
        if job.status in ("done", "running"):
            return job
        p = self._prompts.get(job.prompt_id)
        if not p:
            job.status = "failed"
            job.reason = "Prompt was deleted."
            return job

        job.status = "running"
        job.updated_at = datetime.now(timezone.utc).isoformat()

        adapter, used_byok, preferred_model = self._resolve_adapter(
            job.user_id,
            hosted_gemini_key=hosted_gemini_key,
            encryption_secret=encryption_secret,
            adapter_override=adapter_override,
        )

        week = pacific_week_key()
        existing_runs = self._runs.setdefault(p.id, [])

        while job.completed_runs < job.target_runs:
            if not used_byok:
                allowed_user, user_reason = self.quota.can_user_run_hosted(job.user_id)
                if not allowed_user:
                    job.status = "deferred"
                    job.reason = user_reason
                    job.updated_at = datetime.now(timezone.utc).isoformat()
                    return job

            discovered = await adapter.list_models()
            candidate_id = preferred_model or (discovered[0].id if discovered else "")
            if not candidate_id:
                job.status = "failed"
                job.reason = "No models available for this provider."
                return job

            if not used_byok and self.quota.is_model_exhausted(adapter.provider_name, candidate_id):
                job.status = "deferred"
                job.reason = "Daily hosted quota reached; remaining runs deferred until midnight Pacific."
                job.updated_at = datetime.now(timezone.utc).isoformat()
                return job

            ckey = build_cache_key(
                prompt_text=p.prompt_text,
                mode=p.mode,
                model_id=candidate_id,
                iso_week=week,
                user_id=p.user_id,
                is_private=p.is_private,
            )

            cached = self._cache.get(ckey)
            if cached is not None and job.completed_runs == 0:
                extraction = extract_run_metrics(
                    answer_text=cached["text"],
                    brand_aliases=p.aliases,
                    brand_domain=p.domain,
                    competitors=p.competitors,
                    citations=[],
                    grounded=cached["grounded"],
                )
                run_rec = MeasurementRun(
                    id=secrets.token_urlsafe(8),
                    prompt_id=p.id,
                    user_id=p.user_id,
                    engine=adapter.provider_name,
                    model_id=cached["model_id"],
                    mode=p.mode,
                    region=p.region,
                    iso_week=week,
                    run_number=len(existing_runs) + 1,
                    raw_answer=cached["text"],
                    citations=cached["citations"],
                    grounded=cached["grounded"],
                    extraction=extraction.to_dict(),
                    reused_from_cache=True,
                    used_byok=used_byok,
                    latency_ms=0,
                    created_at=datetime.now(timezone.utc).isoformat(),
                )
                existing_runs.append(run_rec)
                job.completed_runs += 1
                continue

            if not used_byok and not self.quota.try_consume_rpm(adapter.provider_name, candidate_id):
                job.status = "deferred"
                job.reason = "Per-minute rate limit bucket empty; remaining runs deferred to next tick."
                job.updated_at = datetime.now(timezone.utc).isoformat()
                return job

            try:
                res = await adapter.run(
                    p.prompt_text,
                    RunOptions(mode=p.mode, model_id=candidate_id, region=p.region),
                )
            except ProviderError as exc:
                if exc.code == ProviderErrorCode.DAILY_LIMIT:
                    if not used_byok:
                        self.quota.mark_model_exhausted(adapter.provider_name, candidate_id)
                    job.status = "deferred"
                    job.reason = exc.message
                    job.updated_at = datetime.now(timezone.utc).isoformat()
                    return job
                if exc.code == ProviderErrorCode.RPM_LIMIT:
                    job.status = "deferred"
                    job.reason = exc.message
                    job.updated_at = datetime.now(timezone.utc).isoformat()
                    return job
                job.status = "failed"
                job.reason = exc.message
                job.updated_at = datetime.now(timezone.utc).isoformat()
                return job

            if not used_byok:
                self.quota.record_hosted_call(job.user_id, adapter.provider_name, res.model_id)

            cit_dicts = [{"url": c.url, "title": c.title} for c in res.citations]
            self._cache[ckey] = {
                "text": res.text,
                "citations": cit_dicts,
                "model_id": res.model_id,
                "grounded": res.grounded,
            }

            extraction = extract_run_metrics(
                answer_text=res.text,
                brand_aliases=p.aliases,
                brand_domain=p.domain,
                competitors=p.competitors,
                citations=res.citations,
                grounded=res.grounded,
            )
            run_rec = MeasurementRun(
                id=secrets.token_urlsafe(8),
                prompt_id=p.id,
                user_id=p.user_id,
                engine=adapter.provider_name,
                model_id=res.model_id,
                mode=p.mode,
                region=p.region,
                iso_week=week,
                run_number=len(existing_runs) + 1,
                raw_answer=res.text,
                citations=cit_dicts,
                grounded=res.grounded,
                extraction=extraction.to_dict(),
                reused_from_cache=False,
                used_byok=used_byok,
                latency_ms=res.latency_ms,
                created_at=datetime.now(timezone.utc).isoformat(),
            )
            existing_runs.append(run_rec)
            job.completed_runs += 1

        job.status = "done"
        job.reason = ""
        job.updated_at = datetime.now(timezone.utc).isoformat()
        return job

    async def run_tick(
        self,
        *,
        hosted_gemini_key: str,
        encryption_secret: str = "",
        max_jobs: int = 5,
        time_budget_seconds: float = 15.0,
        adapter_override: Optional[ProviderAdapter] = None,
    ) -> Dict[str, Any]:
        """Idempotent tick processor for POST /internal/tick."""
        t0 = time.monotonic()
        processed = 0
        deferred = 0
        done = 0

        due = [j for j in self._jobs.values() if j.status in ("queued", "deferred")]
        for job in due[:max_jobs]:
            if (time.monotonic() - t0) > time_budget_seconds:
                break
            await self.execute_job(
                job,
                hosted_gemini_key=hosted_gemini_key,
                encryption_secret=encryption_secret,
                adapter_override=adapter_override,
            )
            processed += 1
            if job.status == "done":
                done += 1
            elif job.status == "deferred":
                deferred += 1

        return {
            "processed": processed,
            "done": done,
            "deferred": deferred,
            "remaining_queued": sum(1 for j in self._jobs.values() if j.status in ("queued", "deferred")),
        }

    # --- Overview aggregation ---
    def get_overview(self, user_id: str) -> Dict[str, Any]:
        user_prompts = [p for p in self._prompts.values() if p.user_id == user_id]
        all_runs = [r for p in user_prompts for r in self._runs.get(p.id, [])]
        n = len(all_runs)
        m_k = sum(1 for r in all_runs if r.extraction.get("mentioned"))
        r_k = sum(1 for r in all_runs if r.extraction.get("recommended"))
        c_k = sum(1 for r in all_runs if r.extraction.get("cited"))

        # Weekly trend series with Wilson intervals + noise-gating
        by_week: Dict[str, List[MeasurementRun]] = {}
        for r in all_runs:
            by_week.setdefault(r.iso_week, []).append(r)

        trend = []
        prev_bounds: Optional[tuple[float, float]] = None
        for week in sorted(by_week.keys()):
            w_runs = by_week[week]
            wn = len(w_runs)
            wk = sum(1 for r in w_runs if r.extraction.get("mentioned"))
            rate, low, high = wilson_interval(wk, wn)
            in_noise = True if prev_bounds is None else intervals_overlap(prev_bounds[0], prev_bounds[1], low, high)
            prev_bounds = (low, high)
            trend.append(
                {
                    "week": week,
                    "n": wn,
                    "mentioned_k": wk,
                    "rate_pct": round(rate * 100, 1),
                    "ci_low_pct": round(low * 100, 1),
                    "ci_high_pct": round(high * 100, 1),
                    "within_noise": in_noise,
                }
            )

        # Competitor share counts
        comp_totals: Dict[str, int] = {}
        for r in all_runs:
            for cname, cnt in (r.extraction.get("competitor_mentions") or {}).items():
                comp_totals[cname] = comp_totals.get(cname, 0) + int(cnt)

        competitors_panel = [
            {"name": k, "mentions": v}
            for k, v in sorted(comp_totals.items(), key=lambda x: x[1], reverse=True)
        ]

        model_ids = sorted({r.model_id for r in all_runs if r.model_id})
        modes = sorted({r.mode for r in all_runs})

        return {
            "total_prompts": len(user_prompts),
            "total_runs": n,
            "mentioned": summarize_rate(m_k, n, "Mentioned").to_dict(),
            "recommended": summarize_rate(r_k, n, "Recommended").to_dict(),
            "cited": summarize_rate(c_k, n, "Cited").to_dict(),
            "trend": trend,
            "competitors": competitors_panel,
            "measurement_meta": {
                "engine": "gemini" if not self._byok.get(user_id) else self._byok[user_id].provider,
                "model_ids": model_ids,
                "modes": modes,
                "honesty_note": "Measured via API; may differ from the consumer ChatGPT/Perplexity apps.",
            },
        }


_DEFAULT_MEASUREMENT_SERVICE = MeasurementService()


def get_measurement_service() -> MeasurementService:
    return _DEFAULT_MEASUREMENT_SERVICE
