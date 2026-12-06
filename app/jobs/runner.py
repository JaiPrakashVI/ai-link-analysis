"""
Measurement service, repository-backed persistence, cache, idempotent job queue,
and Top 3 Actions / honest Not-Measured aggregation.
"""

from __future__ import annotations

import hashlib
import logging
import re
import secrets
import time
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

import orjson

from app.audit.service import get_audit_service
from app.config import get_settings
from app.measure.byok import decrypt_api_key, encrypt_api_key, mask_api_key
from app.measure.extractor import extract_run_metrics
from app.measure.repository import (
    InMemoryMeasurementRepository,
    MeasurementRepository,
    MeasurementRunRecord,
    PostgresMeasurementRepository,
    ScheduledJobRecord,
    StoredByokRecord,
    TrackedPromptRecord,
)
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


def _not_measured_cited() -> Dict[str, Any]:
    return {
        "k": 0,
        "n": 0,
        "rate": None,
        "ci_low": None,
        "ci_high": None,
        "enough_data": False,
        "runs_needed": 0,
        "not_measured": True,
        "plain_text": "Not measured on hosted free runs. Add a BYO key with web search enabled to track live URL citations.",
    }


class MeasurementService:
    def __init__(
        self,
        quota: Optional[QuotaManager] = None,
        repo: Optional[MeasurementRepository] = None,
    ) -> None:
        self.repo: MeasurementRepository = repo or (quota.repo if quota else InMemoryMeasurementRepository())
        self.quota = quota or QuotaManager(repo=self.repo)
        self.quota.repo = self.repo

    async def clear(self) -> None:
        await self.quota.clear()

    # --- BYOK management ---
    async def save_byok(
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
        now_iso = datetime.now(timezone.utc).isoformat()
        cfg = StoredByokRecord(
            user_id=user_id,
            provider=provider,
            encrypted_key=encrypted,
            key_hint=hint,
            base_url=base_url,
            selected_model_id=selected_model_id,
            updated_at=now_iso,
        )
        await self.repo.save_byok(cfg)
        logger.info("Saved encrypted BYOK config for user=%s provider=%s hint=%s", user_id, provider, hint)
        return {
            "configured": True,
            "provider": provider,
            "key_hint": hint,
            "base_url": base_url,
            "selected_model_id": selected_model_id,
            "updated_at": now_iso,
        }

    async def get_byok_status(self, user_id: str) -> Dict[str, Any]:
        cfg = await self.repo.get_byok(user_id)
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

    async def delete_byok(self, user_id: str) -> bool:
        return await self.repo.delete_byok(user_id)

    # --- Prompts CRUD ---
    async def create_prompt(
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
    ) -> TrackedPromptRecord:
        pid = secrets.token_urlsafe(8)
        all_aliases = list(dict.fromkeys([brand_name] + (aliases or [])))
        p = TrackedPromptRecord(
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
        return await self.repo.create_prompt(p)

    async def list_prompts(self, user_id: str) -> List[Dict[str, Any]]:
        prompts = await self.repo.list_prompts(user_id)
        out = []
        for p in prompts:
            runs = await self.repo.list_runs_for_prompt(user_id, p.id)
            n = len(runs)
            m_k = sum(1 for r in runs if r.extraction.get("mentioned"))
            r_k = sum(1 for r in runs if r.extraction.get("recommended"))
            grounded_runs = [r for r in runs if r.grounded]
            c_k = sum(1 for r in grounded_runs if r.extraction.get("cited"))
            latest_job = await self.repo.latest_job_for_prompt(p.id)
            reused_latest = bool(runs and runs[-1].reused_from_cache)

            cited_summary = (
                summarize_rate(c_k, len(grounded_runs), "Cited").to_dict()
                if grounded_runs
                else _not_measured_cited()
            )

            out.append(
                {
                    **p.to_dict(),
                    "run_count": n,
                    "mentioned": summarize_rate(m_k, n, "Mentioned").to_dict(),
                    "recommended": summarize_rate(r_k, n, "Recommended").to_dict(),
                    "cited": cited_summary,
                    "last_run_at": runs[-1].created_at if runs else None,
                    "reused_latest": reused_latest,
                    "job_status": latest_job.status if latest_job else "idle",
                    "job_reason": latest_job.reason if latest_job else "",
                }
            )
        return out

    async def get_prompt(self, user_id: str, prompt_id: str) -> Optional[TrackedPromptRecord]:
        return await self.repo.get_prompt(user_id, prompt_id)

    async def update_prompt(self, user_id: str, prompt_id: str, updates: Dict[str, Any]) -> Optional[TrackedPromptRecord]:
        return await self.repo.update_prompt(user_id, prompt_id, updates)

    async def delete_prompt(self, user_id: str, prompt_id: str) -> bool:
        return await self.repo.delete_prompt(user_id, prompt_id)

    async def get_prompt_runs(self, user_id: str, prompt_id: str) -> List[Dict[str, Any]]:
        runs = await self.repo.list_runs_for_prompt(user_id, prompt_id)
        return [r.to_dict() for r in runs]

    # --- Job queuing & execution ---
    async def enqueue_prompt_runs(self, user_id: str, prompt_id: str, target_runs: int = 3) -> ScheduledJobRecord:
        p = await self.repo.get_prompt(user_id, prompt_id)
        if not p:
            raise ValueError("Prompt not found.")
        now_iso = datetime.now(timezone.utc).isoformat()
        job = ScheduledJobRecord(
            id=secrets.token_urlsafe(8),
            prompt_id=prompt_id,
            user_id=user_id,
            mode=p.mode,
            target_runs=max(1, min(target_runs, 20)),
            status="queued",
            created_at=now_iso,
            updated_at=now_iso,
        )
        return await self.repo.create_job(job)

    async def _resolve_adapter(
        self,
        user_id: str,
        *,
        hosted_gemini_key: str,
        encryption_secret: str,
        adapter_override: Optional[ProviderAdapter] = None,
    ) -> tuple[ProviderAdapter, bool, Optional[str]]:
        if adapter_override is not None:
            return adapter_override, False, None
        byok_cfg = await self.repo.get_byok(user_id)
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
        job: ScheduledJobRecord,
        *,
        hosted_gemini_key: str,
        encryption_secret: str = "",
        adapter_override: Optional[ProviderAdapter] = None,
    ) -> ScheduledJobRecord:
        if job.status == "done":
            return job
        p = await self.repo.get_prompt_by_id(job.prompt_id)
        if not p:
            job.status = "failed"
            job.reason = "Prompt was deleted."
            await self.repo.update_job(job)
            return job

        job.status = "running"
        job.updated_at = datetime.now(timezone.utc).isoformat()
        await self.repo.update_job(job)

        adapter, used_byok, preferred_model = await self._resolve_adapter(
            job.user_id,
            hosted_gemini_key=hosted_gemini_key,
            encryption_secret=encryption_secret,
            adapter_override=adapter_override,
        )

        week = pacific_week_key()
        existing_runs = await self.repo.list_runs_for_prompt(p.user_id, p.id)

        while job.completed_runs < job.target_runs:
            if not used_byok:
                allowed_user, user_reason = await self.quota.can_user_run_hosted(job.user_id)
                if not allowed_user:
                    job.status = "deferred"
                    job.reason = user_reason
                    job.updated_at = datetime.now(timezone.utc).isoformat()
                    await self.repo.update_job(job)
                    return job

            discovered = await adapter.list_models()
            candidate_id = preferred_model or (discovered[0].id if discovered else "")
            if not candidate_id:
                job.status = "failed"
                job.reason = "No models available for this provider."
                await self.repo.update_job(job)
                return job

            if not used_byok and await self.quota.is_model_exhausted(adapter.provider_name, candidate_id):
                job.status = "deferred"
                job.reason = "Daily hosted quota reached; remaining runs deferred until midnight Pacific."
                job.updated_at = datetime.now(timezone.utc).isoformat()
                await self.repo.update_job(job)
                return job

            ckey = build_cache_key(
                prompt_text=p.prompt_text,
                mode=p.mode,
                model_id=candidate_id,
                iso_week=week,
                user_id=p.user_id,
                is_private=p.is_private,
            )

            cached = await self.repo.get_cache(ckey)
            if cached is not None and job.completed_runs == 0:
                extraction = extract_run_metrics(
                    answer_text=cached["text"],
                    brand_aliases=p.aliases,
                    brand_domain=p.domain,
                    competitors=p.competitors,
                    citations=[],
                    grounded=bool(cached["grounded"]),
                )
                run_rec = MeasurementRunRecord(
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
                    citations=list(cached.get("citations") or []),
                    grounded=bool(cached["grounded"]),
                    extraction=extraction.to_dict(),
                    reused_from_cache=True,
                    used_byok=used_byok,
                    latency_ms=0,
                    created_at=datetime.now(timezone.utc).isoformat(),
                )
                await self.repo.add_run(run_rec)
                existing_runs.append(run_rec)
                job.completed_runs += 1
                await self.repo.update_job(job)
                continue

            if not used_byok and not self.quota.try_consume_rpm(adapter.provider_name, candidate_id):
                job.status = "deferred"
                job.reason = "Per-minute rate limit bucket empty; remaining runs deferred to next tick."
                job.updated_at = datetime.now(timezone.utc).isoformat()
                await self.repo.update_job(job)
                return job

            try:
                res = await adapter.run(
                    p.prompt_text,
                    RunOptions(mode=p.mode, model_id=candidate_id, region=p.region),
                )
            except ProviderError as exc:
                if exc.code == ProviderErrorCode.DAILY_LIMIT:
                    if not used_byok:
                        await self.quota.mark_model_exhausted(adapter.provider_name, candidate_id)
                    job.status = "deferred"
                    job.reason = exc.message
                    job.updated_at = datetime.now(timezone.utc).isoformat()
                    await self.repo.update_job(job)
                    return job
                if exc.code == ProviderErrorCode.RPM_LIMIT:
                    job.status = "deferred"
                    job.reason = exc.message
                    job.updated_at = datetime.now(timezone.utc).isoformat()
                    await self.repo.update_job(job)
                    return job
                job.status = "failed"
                job.reason = exc.message
                job.updated_at = datetime.now(timezone.utc).isoformat()
                await self.repo.update_job(job)
                return job

            if not used_byok:
                await self.quota.record_hosted_call(job.user_id, adapter.provider_name, res.model_id)

            cit_dicts = [{"url": c.url, "title": c.title} for c in res.citations]
            await self.repo.set_cache(
                ckey,
                owner_user_id=p.user_id,
                is_private=p.is_private,
                entry={
                    "text": res.text,
                    "citations": cit_dicts,
                    "model_id": res.model_id,
                    "grounded": res.grounded,
                },
                iso_week=week,
            )

            extraction = extract_run_metrics(
                answer_text=res.text,
                brand_aliases=p.aliases,
                brand_domain=p.domain,
                competitors=p.competitors,
                citations=res.citations,
                grounded=res.grounded,
            )
            run_rec = MeasurementRunRecord(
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
            await self.repo.add_run(run_rec)
            existing_runs.append(run_rec)
            job.completed_runs += 1
            await self.repo.update_job(job)

        job.status = "done"
        job.reason = ""
        job.updated_at = datetime.now(timezone.utc).isoformat()
        await self.repo.update_job(job)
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

        due = await self.repo.claim_due_jobs(limit=max_jobs)
        for job in due:
            if (time.monotonic() - t0) > time_budget_seconds:
                job.status = "deferred"
                job.reason = "Tick time budget reached; deferred to next tick."
                await self.repo.update_job(job)
                deferred += 1
                continue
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

        remaining_due = await self.repo.claim_due_jobs(limit=50)
        for j in remaining_due:
            # Revert peeked status back to deferred/queued without running
            j.status = "deferred"
            await self.repo.update_job(j)

        return {
            "processed": processed,
            "done": done,
            "deferred": deferred,
            "remaining_queued": len(remaining_due),
        }

    # --- Overview aggregation & Top 3 actions ---
    async def get_overview(self, user_id: str) -> Dict[str, Any]:
        user_prompts = await self.repo.list_prompts(user_id)
        all_runs = await self.repo.list_runs_for_user(user_id)
        n = len(all_runs)
        m_k = sum(1 for r in all_runs if r.extraction.get("mentioned"))
        r_k = sum(1 for r in all_runs if r.extraction.get("recommended"))
        grounded_runs = [r for r in all_runs if r.grounded]
        c_k = sum(1 for r in grounded_runs if r.extraction.get("cited"))

        cited_summary = (
            summarize_rate(c_k, len(grounded_runs), "Cited").to_dict()
            if grounded_runs
            else _not_measured_cited()
        )

        by_week: Dict[str, List[MeasurementRunRecord]] = {}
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

        comp_totals: Dict[str, int] = {}
        for r in all_runs:
            for cname, cnt in (r.extraction.get("competitor_mentions") or {}).items():
                comp_totals[cname] = comp_totals.get(cname, 0) + int(cnt)

        competitors_panel = [
            {"name": k, "mentions": v}
            for k, v in sorted(comp_totals.items(), key=lambda x: x[1], reverse=True)
        ]

        # Top 3 actions fed by audit failures + lost prompts (hypotheses)
        top_actions: List[Dict[str, str]] = []
        audit_svc = get_audit_service()
        for hist in audit_svc.list_history(limit=3):
            rec = audit_svc.get_audit(hist["id"])
            if rec:
                for fix in rec.fixes:
                    if len(top_actions) >= 2:
                        break
                    top_actions.append(
                        {
                            "source": "Static Audit",
                            "title": fix["title"],
                            "why": fix["why"],
                            "expected_effect": fix["expected_effect"],
                            "target": f"/audit",
                        }
                    )
            if len(top_actions) >= 2:
                break

        for p in user_prompts:
            if len(top_actions) >= 3:
                break
            pruns = [r for r in all_runs if r.prompt_id == p.id]
            if not pruns:
                continue
            pm = sum(1 for r in pruns if r.extraction.get("mentioned"))
            if (pm / len(pruns)) < 0.5:
                top_actions.append(
                    {
                        "source": "Lost Prompt",
                        "title": f"Answer \"{p.prompt_text[:54]}\" directly on your site",
                        "why": f"Mentioned in {pm} of {len(pruns)} runs.",
                        "expected_effect": "Hypothesis: publishing an answer-first FAQ block for this exact buyer question may help crawlers match your page.",
                        "target": "/prompts",
                    }
                )

        if not top_actions:
            top_actions.append(
                {
                    "source": "Setup",
                    "title": "Run a free static audit and sample 5 buyer prompts",
                    "why": "Combines technical crawl blockers with real model mention gaps.",
                    "expected_effect": "Hypothesis: fixing crawl blockers plus missing FAQ answers improves clarity for AI engines.",
                    "target": "/audit",
                }
            )

        byok_cfg = await self.repo.get_byok(user_id)
        model_ids = sorted({r.model_id for r in all_runs if r.model_id})
        modes = sorted({r.mode for r in all_runs})

        return {
            "total_prompts": len(user_prompts),
            "total_runs": n,
            "mentioned": summarize_rate(m_k, n, "Mentioned").to_dict(),
            "recommended": summarize_rate(r_k, n, "Recommended").to_dict(),
            "cited": cited_summary,
            "trend": trend,
            "competitors": competitors_panel,
            "top_actions": top_actions[:3],
            "measurement_meta": {
                "engine": byok_cfg.provider if byok_cfg else "gemini",
                "model_ids": model_ids,
                "modes": modes,
                "honesty_note": "Measured via API; may differ from the consumer ChatGPT/Perplexity apps.",
            },
        }


_DEFAULT_REPO: Optional[MeasurementRepository] = None
_DEFAULT_MEASUREMENT_SERVICE: Optional[MeasurementService] = None


def get_measurement_service() -> MeasurementService:
    global _DEFAULT_REPO, _DEFAULT_MEASUREMENT_SERVICE
    if _DEFAULT_MEASUREMENT_SERVICE is None:
        settings = get_settings()
        if settings.SUPABASE_DB_URL:
            _DEFAULT_REPO = PostgresMeasurementRepository(settings.SUPABASE_DB_URL)
        else:
            _DEFAULT_REPO = InMemoryMeasurementRepository()
        _DEFAULT_MEASUREMENT_SERVICE = MeasurementService(repo=_DEFAULT_REPO)
    return _DEFAULT_MEASUREMENT_SERVICE
