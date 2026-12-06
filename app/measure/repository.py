"""
Repository layer for Citeline Measurement Engine:
- MeasurementRepository (abstract interface)
- InMemoryMeasurementRepository (unit tests / local no-DB fallback)
- PostgresMeasurementRepository (production Supabase Postgres via Supavisor Transaction Pooler)
"""

from __future__ import annotations

import json
from abc import ABC, abstractmethod
from dataclasses import asdict, dataclass, field
from typing import Any, Dict, List, Optional, Tuple

from psycopg.rows import dict_row
from psycopg_pool import AsyncConnectionPool

from app.providers.base import RunMode


@dataclass
class TrackedPromptRecord:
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
class MeasurementRunRecord:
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
class ScheduledJobRecord:
    id: str
    prompt_id: str
    user_id: str
    mode: RunMode
    target_runs: int
    completed_runs: int = 0
    status: str = "queued"
    reason: str = ""
    created_at: str = ""
    updated_at: str = ""

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


@dataclass
class StoredByokRecord:
    user_id: str
    provider: str
    encrypted_key: str
    key_hint: str
    base_url: str = ""
    selected_model_id: str = ""
    updated_at: str = ""


class MeasurementRepository(ABC):
    """Unified persistence contract implemented by both Postgres and InMemory backends."""

    @abstractmethod
    async def clear(self) -> None: ...

    # BYOK
    @abstractmethod
    async def save_byok(self, cfg: StoredByokRecord) -> None: ...

    @abstractmethod
    async def get_byok(self, user_id: str) -> Optional[StoredByokRecord]: ...

    @abstractmethod
    async def delete_byok(self, user_id: str) -> bool: ...

    # Prompts
    @abstractmethod
    async def create_prompt(self, prompt: TrackedPromptRecord) -> TrackedPromptRecord: ...

    @abstractmethod
    async def get_prompt(self, user_id: str, prompt_id: str) -> Optional[TrackedPromptRecord]: ...

    @abstractmethod
    async def get_prompt_by_id(self, prompt_id: str) -> Optional[TrackedPromptRecord]: ...

    @abstractmethod
    async def list_prompts(self, user_id: str) -> List[TrackedPromptRecord]: ...

    @abstractmethod
    async def update_prompt(self, user_id: str, prompt_id: str, updates: Dict[str, Any]) -> Optional[TrackedPromptRecord]: ...

    @abstractmethod
    async def delete_prompt(self, user_id: str, prompt_id: str) -> bool: ...

    # Runs & Extractions
    @abstractmethod
    async def add_run(self, run: MeasurementRunRecord) -> MeasurementRunRecord: ...

    @abstractmethod
    async def list_runs_for_prompt(self, user_id: str, prompt_id: str) -> List[MeasurementRunRecord]: ...

    @abstractmethod
    async def list_runs_for_user(self, user_id: str) -> List[MeasurementRunRecord]: ...

    # Jobs
    @abstractmethod
    async def create_job(self, job: ScheduledJobRecord) -> ScheduledJobRecord: ...

    @abstractmethod
    async def update_job(self, job: ScheduledJobRecord) -> None: ...

    @abstractmethod
    async def claim_due_jobs(self, limit: int = 5) -> List[ScheduledJobRecord]: ...

    @abstractmethod
    async def latest_job_for_prompt(self, prompt_id: str) -> Optional[ScheduledJobRecord]: ...

    # Cache
    @abstractmethod
    async def get_cache(self, cache_key: str) -> Optional[Dict[str, Any]]: ...

    @abstractmethod
    async def set_cache(
        self,
        cache_key: str,
        *,
        owner_user_id: Optional[str],
        is_private: bool,
        entry: Dict[str, Any],
        iso_week: str,
    ) -> None: ...

    # Quota state
    @abstractmethod
    async def get_provider_quota(self, provider: str, model_id: str, day_key: str) -> Tuple[int, bool]: ...

    @abstractmethod
    async def increment_provider_quota(self, provider: str, model_id: str, day_key: str) -> int: ...

    @abstractmethod
    async def mark_provider_exhausted(self, provider: str, model_id: str, day_key: str) -> None: ...

    @abstractmethod
    async def get_global_daily_used(self, day_key: str) -> int: ...

    @abstractmethod
    async def get_user_usage(self, user_id: str, period_type: str, period_key: str) -> int: ...

    @abstractmethod
    async def increment_user_usage(self, user_id: str, period_type: str, period_key: str) -> int: ...


class InMemoryMeasurementRepository(MeasurementRepository):
    """In-memory repository used only for fast unit tests and offline dev."""

    def __init__(self) -> None:
        self._byok: Dict[str, StoredByokRecord] = {}
        self._prompts: Dict[str, TrackedPromptRecord] = {}
        self._runs: Dict[str, List[MeasurementRunRecord]] = {}
        self._jobs: Dict[str, ScheduledJobRecord] = {}
        self._cache: Dict[str, Dict[str, Any]] = {}
        self._provider_quota: Dict[Tuple[str, str, str], Tuple[int, bool]] = {}
        self._user_usage: Dict[Tuple[str, str, str], int] = {}

    async def clear(self) -> None:
        self._byok.clear()
        self._prompts.clear()
        self._runs.clear()
        self._jobs.clear()
        self._cache.clear()
        self._provider_quota.clear()
        self._user_usage.clear()

    async def save_byok(self, cfg: StoredByokRecord) -> None:
        self._byok[cfg.user_id] = cfg

    async def get_byok(self, user_id: str) -> Optional[StoredByokRecord]:
        return self._byok.get(user_id)

    async def delete_byok(self, user_id: str) -> bool:
        return self._byok.pop(user_id, None) is not None

    async def create_prompt(self, prompt: TrackedPromptRecord) -> TrackedPromptRecord:
        self._prompts[prompt.id] = prompt
        self._runs.setdefault(prompt.id, [])
        return prompt

    async def get_prompt(self, user_id: str, prompt_id: str) -> Optional[TrackedPromptRecord]:
        p = self._prompts.get(prompt_id)
        return p if p and p.user_id == user_id else None

    async def get_prompt_by_id(self, prompt_id: str) -> Optional[TrackedPromptRecord]:
        return self._prompts.get(prompt_id)

    async def list_prompts(self, user_id: str) -> List[TrackedPromptRecord]:
        return [p for p in self._prompts.values() if p.user_id == user_id]

    async def update_prompt(self, user_id: str, prompt_id: str, updates: Dict[str, Any]) -> Optional[TrackedPromptRecord]:
        p = await self.get_prompt(user_id, prompt_id)
        if not p:
            return None
        for k in ("prompt_text", "region", "mode", "is_private", "competitors", "aliases"):
            if k in updates and updates[k] is not None:
                setattr(p, k, updates[k])
        return p

    async def delete_prompt(self, user_id: str, prompt_id: str) -> bool:
        p = await self.get_prompt(user_id, prompt_id)
        if not p:
            return False
        self._prompts.pop(prompt_id, None)
        self._runs.pop(prompt_id, None)
        return True

    async def add_run(self, run: MeasurementRunRecord) -> MeasurementRunRecord:
        self._runs.setdefault(run.prompt_id, []).append(run)
        return run

    async def list_runs_for_prompt(self, user_id: str, prompt_id: str) -> List[MeasurementRunRecord]:
        if not await self.get_prompt(user_id, prompt_id):
            return []
        return list(self._runs.get(prompt_id, []))

    async def list_runs_for_user(self, user_id: str) -> List[MeasurementRunRecord]:
        return [r for p in self._prompts.values() if p.user_id == user_id for r in self._runs.get(p.id, [])]

    async def create_job(self, job: ScheduledJobRecord) -> ScheduledJobRecord:
        self._jobs[job.id] = job
        return job

    async def update_job(self, job: ScheduledJobRecord) -> None:
        self._jobs[job.id] = job

    async def claim_due_jobs(self, limit: int = 5) -> List[ScheduledJobRecord]:
        due = [j for j in self._jobs.values() if j.status in ("queued", "deferred")][:limit]
        for j in due:
            j.status = "running"
        return due

    async def latest_job_for_prompt(self, prompt_id: str) -> Optional[ScheduledJobRecord]:
        for j in reversed(list(self._jobs.values())):
            if j.prompt_id == prompt_id:
                return j
        return None

    async def get_cache(self, cache_key: str) -> Optional[Dict[str, Any]]:
        return self._cache.get(cache_key)

    async def set_cache(
        self,
        cache_key: str,
        *,
        owner_user_id: Optional[str],
        is_private: bool,
        entry: Dict[str, Any],
        iso_week: str,
    ) -> None:
        self._cache[cache_key] = dict(entry)

    async def get_provider_quota(self, provider: str, model_id: str, day_key: str) -> Tuple[int, bool]:
        return self._provider_quota.get((provider, model_id, day_key), (0, False))

    async def increment_provider_quota(self, provider: str, model_id: str, day_key: str) -> int:
        cnt, exh = await self.get_provider_quota(provider, model_id, day_key)
        self._provider_quota[(provider, model_id, day_key)] = (cnt + 1, exh)
        return cnt + 1

    async def mark_provider_exhausted(self, provider: str, model_id: str, day_key: str) -> None:
        cnt, _ = await self.get_provider_quota(provider, model_id, day_key)
        self._provider_quota[(provider, model_id, day_key)] = (cnt, True)

    async def get_global_daily_used(self, day_key: str) -> int:
        return sum(cnt for (_, _, d), (cnt, _) in self._provider_quota.items() if d == day_key)

    async def get_user_usage(self, user_id: str, period_type: str, period_key: str) -> int:
        return self._user_usage.get((user_id, period_type, period_key), 0)

    async def increment_user_usage(self, user_id: str, period_type: str, period_key: str) -> int:
        val = self._user_usage.get((user_id, period_type, period_key), 0) + 1
        self._user_usage[(user_id, period_type, period_key)] = val
        return val


class PostgresMeasurementRepository(MeasurementRepository):
    """
    Production Postgres repository using psycopg v3 AsyncConnectionPool.
    Configured with prepare_threshold=None for Supabase Supavisor Transaction Mode (port 6543).
    """

    def __init__(self, dsn: str, *, max_size: int = 4) -> None:
        self.dsn = dsn
        self._pool = AsyncConnectionPool(
            conninfo=dsn,
            min_size=0,
            max_size=max_size,
            open=False,
            kwargs={"prepare_threshold": None, "row_factory": dict_row},
        )
        self._opened = False

    async def _ensure_open(self) -> AsyncConnectionPool:
        if not self._opened:
            await self._pool.open()
            self._opened = True
        return self._pool

    async def close(self) -> None:
        if self._opened:
            await self._pool.close()
            self._opened = False

    async def clear(self) -> None:
        pool = await self._ensure_open()
        async with pool.connection() as conn:
            async with conn.cursor() as cur:
                await cur.execute(
                    "TRUNCATE public.run_extractions, public.measurement_runs, public.measurement_jobs, "
                    "public.measurement_prompts, public.provider_quota_state, public.byok_keys, "
                    "public.prompt_cache, public.user_quota_usage CASCADE"
                )
            await conn.commit()

    async def save_byok(self, cfg: StoredByokRecord) -> None:
        pool = await self._ensure_open()
        async with pool.connection() as conn:
            await conn.execute(
                """
                INSERT INTO public.byok_keys (user_id, provider, encrypted_key, key_hint, base_url, selected_model_id, updated_at)
                VALUES (%s::uuid, %s, %s, %s, %s, %s, %s::timestamptz)
                ON CONFLICT (user_id) DO UPDATE SET
                  provider = EXCLUDED.provider,
                  encrypted_key = EXCLUDED.encrypted_key,
                  key_hint = EXCLUDED.key_hint,
                  base_url = EXCLUDED.base_url,
                  selected_model_id = EXCLUDED.selected_model_id,
                  updated_at = EXCLUDED.updated_at
                """,
                (cfg.user_id, cfg.provider, cfg.encrypted_key, cfg.key_hint, cfg.base_url, cfg.selected_model_id, cfg.updated_at),
            )
            await conn.commit()

    async def get_byok(self, user_id: str) -> Optional[StoredByokRecord]:
        pool = await self._ensure_open()
        async with pool.connection() as conn:
            cur = await conn.execute(
                "SELECT user_id::text, provider, encrypted_key, key_hint, base_url, selected_model_id, updated_at::text "
                "FROM public.byok_keys WHERE user_id = %s::uuid",
                (user_id,),
            )
            row = await cur.fetchone()
            return StoredByokRecord(**row) if row else None

    async def delete_byok(self, user_id: str) -> bool:
        pool = await self._ensure_open()
        async with pool.connection() as conn:
            cur = await conn.execute("DELETE FROM public.byok_keys WHERE user_id = %s::uuid", (user_id,))
            await conn.commit()
            return cur.rowcount > 0

    async def create_prompt(self, prompt: TrackedPromptRecord) -> TrackedPromptRecord:
        pool = await self._ensure_open()
        async with pool.connection() as conn:
            await conn.execute(
                """
                INSERT INTO public.measurement_prompts
                  (id, user_id, domain, brand_name, aliases, competitors, prompt_text, region, mode, is_private, created_at)
                VALUES (%s, %s::uuid, %s, %s, %s::jsonb, %s::jsonb, %s, %s, %s, %s, %s::timestamptz)
                """,
                (
                    prompt.id,
                    prompt.user_id,
                    prompt.domain,
                    prompt.brand_name,
                    json.dumps(prompt.aliases),
                    json.dumps(prompt.competitors),
                    prompt.prompt_text,
                    prompt.region,
                    prompt.mode,
                    prompt.is_private,
                    prompt.created_at,
                ),
            )
            await conn.commit()
        return prompt

    @staticmethod
    def _row_to_prompt(row: Dict[str, Any]) -> TrackedPromptRecord:
        return TrackedPromptRecord(
            id=row["id"],
            user_id=str(row["user_id"]),
            domain=row["domain"],
            brand_name=row["brand_name"],
            aliases=list(row["aliases"] or []),
            competitors=list(row["competitors"] or []),
            prompt_text=row["prompt_text"],
            region=row["region"],
            mode=row["mode"],
            is_private=bool(row["is_private"]),
            created_at=str(row["created_at"]),
        )

    async def get_prompt(self, user_id: str, prompt_id: str) -> Optional[TrackedPromptRecord]:
        pool = await self._ensure_open()
        async with pool.connection() as conn:
            cur = await conn.execute(
                "SELECT id, user_id::text, domain, brand_name, aliases, competitors, prompt_text, region, mode, is_private, created_at::text "
                "FROM public.measurement_prompts WHERE id = %s AND user_id = %s::uuid",
                (prompt_id, user_id),
            )
            row = await cur.fetchone()
            return self._row_to_prompt(row) if row else None

    async def get_prompt_by_id(self, prompt_id: str) -> Optional[TrackedPromptRecord]:
        pool = await self._ensure_open()
        async with pool.connection() as conn:
            cur = await conn.execute(
                "SELECT id, user_id::text, domain, brand_name, aliases, competitors, prompt_text, region, mode, is_private, created_at::text "
                "FROM public.measurement_prompts WHERE id = %s",
                (prompt_id,),
            )
            row = await cur.fetchone()
            return self._row_to_prompt(row) if row else None

    async def list_prompts(self, user_id: str) -> List[TrackedPromptRecord]:
        pool = await self._ensure_open()
        async with pool.connection() as conn:
            cur = await conn.execute(
                "SELECT id, user_id::text, domain, brand_name, aliases, competitors, prompt_text, region, mode, is_private, created_at::text "
                "FROM public.measurement_prompts WHERE user_id = %s::uuid ORDER BY created_at DESC",
                (user_id,),
            )
            rows = await cur.fetchall()
            return [self._row_to_prompt(r) for r in rows]

    async def update_prompt(self, user_id: str, prompt_id: str, updates: Dict[str, Any]) -> Optional[TrackedPromptRecord]:
        existing = await self.get_prompt(user_id, prompt_id)
        if not existing:
            return None
        for k in ("prompt_text", "region", "mode", "is_private", "competitors", "aliases"):
            if k in updates and updates[k] is not None:
                setattr(existing, k, updates[k])
        pool = await self._ensure_open()
        async with pool.connection() as conn:
            await conn.execute(
                """
                UPDATE public.measurement_prompts
                SET prompt_text = %s, region = %s, mode = %s, is_private = %s,
                    competitors = %s::jsonb, aliases = %s::jsonb
                WHERE id = %s AND user_id = %s::uuid
                """,
                (
                    existing.prompt_text,
                    existing.region,
                    existing.mode,
                    existing.is_private,
                    json.dumps(existing.competitors),
                    json.dumps(existing.aliases),
                    prompt_id,
                    user_id,
                ),
            )
            await conn.commit()
        return existing

    async def delete_prompt(self, user_id: str, prompt_id: str) -> bool:
        pool = await self._ensure_open()
        async with pool.connection() as conn:
            cur = await conn.execute(
                "DELETE FROM public.measurement_prompts WHERE id = %s AND user_id = %s::uuid",
                (prompt_id, user_id),
            )
            await conn.commit()
            return cur.rowcount > 0

    async def add_run(self, run: MeasurementRunRecord) -> MeasurementRunRecord:
        pool = await self._ensure_open()
        ext = run.extraction or {}
        async with pool.connection() as conn:
            await conn.execute(
                """
                INSERT INTO public.measurement_runs
                  (id, prompt_id, user_id, engine, model_id, mode, region, iso_week, run_number,
                   raw_answer, citations, grounded, reused_from_cache, used_byok, latency_ms, created_at)
                VALUES (%s, %s, %s::uuid, %s, %s, %s, %s, %s, %s, %s, %s::jsonb, %s, %s, %s, %s, %s::timestamptz)
                """,
                (
                    run.id,
                    run.prompt_id,
                    run.user_id,
                    run.engine,
                    run.model_id,
                    run.mode,
                    run.region,
                    run.iso_week,
                    run.run_number,
                    run.raw_answer,
                    json.dumps(run.citations),
                    run.grounded,
                    run.reused_from_cache,
                    run.used_byok,
                    run.latency_ms,
                    run.created_at,
                ),
            )
            await conn.execute(
                """
                INSERT INTO public.run_extractions
                  (run_id, user_id, mentioned, recommended, recommendation_is_heuristic, cited,
                   first_mention_position, sentiment, sentiment_quote, matched_aliases,
                   competitor_mentions, cited_domains, created_at)
                VALUES (%s, %s::uuid, %s, %s, %s, %s, %s, %s, %s, %s::jsonb, %s::jsonb, %s::jsonb, %s::timestamptz)
                """,
                (
                    run.id,
                    run.user_id,
                    bool(ext.get("mentioned")),
                    bool(ext.get("recommended")),
                    bool(ext.get("recommendation_is_heuristic", True)),
                    bool(ext.get("cited")),
                    ext.get("first_mention_position"),
                    ext.get("sentiment", "none"),
                    ext.get("sentiment_quote", ""),
                    json.dumps(ext.get("matched_aliases", [])),
                    json.dumps(ext.get("competitor_mentions", {})),
                    json.dumps(ext.get("cited_domains", [])),
                    run.created_at,
                ),
            )
            await conn.commit()
        return run

    @staticmethod
    def _row_to_run(row: Dict[str, Any]) -> MeasurementRunRecord:
        return MeasurementRunRecord(
            id=row["id"],
            prompt_id=row["prompt_id"],
            user_id=str(row["user_id"]),
            engine=row["engine"],
            model_id=row["model_id"],
            mode=row["mode"],
            region=row["region"],
            iso_week=row["iso_week"],
            run_number=int(row["run_number"]),
            raw_answer=row["raw_answer"],
            citations=list(row["citations"] or []),
            grounded=bool(row["grounded"]),
            reused_from_cache=bool(row["reused_from_cache"]),
            used_byok=bool(row["used_byok"]),
            latency_ms=int(row["latency_ms"]),
            created_at=str(row["created_at"]),
            extraction={
                "mentioned": bool(row.get("mentioned")),
                "recommended": bool(row.get("recommended")),
                "recommendation_is_heuristic": bool(row.get("recommendation_is_heuristic", True)),
                "cited": bool(row.get("cited")),
                "first_mention_position": row.get("first_mention_position"),
                "sentiment": row.get("sentiment", "none"),
                "sentiment_quote": row.get("sentiment_quote", ""),
                "matched_aliases": list(row.get("matched_aliases") or []),
                "competitor_mentions": dict(row.get("competitor_mentions") or {}),
                "cited_domains": list(row.get("cited_domains") or []),
            },
        )

    async def list_runs_for_prompt(self, user_id: str, prompt_id: str) -> List[MeasurementRunRecord]:
        pool = await self._ensure_open()
        async with pool.connection() as conn:
            cur = await conn.execute(
                """
                SELECT r.id, r.prompt_id, r.user_id::text, r.engine, r.model_id, r.mode, r.region,
                       r.iso_week, r.run_number, r.raw_answer, r.citations, r.grounded,
                       r.reused_from_cache, r.used_byok, r.latency_ms, r.created_at::text,
                       e.mentioned, e.recommended, e.recommendation_is_heuristic, e.cited,
                       e.first_mention_position, e.sentiment, e.sentiment_quote,
                       e.matched_aliases, e.competitor_mentions, e.cited_domains
                FROM public.measurement_runs r
                LEFT JOIN public.run_extractions e ON e.run_id = r.id
                WHERE r.prompt_id = %s AND r.user_id = %s::uuid
                ORDER BY r.run_number ASC
                """,
                (prompt_id, user_id),
            )
            rows = await cur.fetchall()
            return [self._row_to_run(r) for r in rows]

    async def list_runs_for_user(self, user_id: str) -> List[MeasurementRunRecord]:
        pool = await self._ensure_open()
        async with pool.connection() as conn:
            cur = await conn.execute(
                """
                SELECT r.id, r.prompt_id, r.user_id::text, r.engine, r.model_id, r.mode, r.region,
                       r.iso_week, r.run_number, r.raw_answer, r.citations, r.grounded,
                       r.reused_from_cache, r.used_byok, r.latency_ms, r.created_at::text,
                       e.mentioned, e.recommended, e.recommendation_is_heuristic, e.cited,
                       e.first_mention_position, e.sentiment, e.sentiment_quote,
                       e.matched_aliases, e.competitor_mentions, e.cited_domains
                FROM public.measurement_runs r
                LEFT JOIN public.run_extractions e ON e.run_id = r.id
                WHERE r.user_id = %s::uuid
                ORDER BY r.created_at ASC
                """,
                (user_id,),
            )
            rows = await cur.fetchall()
            return [self._row_to_run(r) for r in rows]

    async def create_job(self, job: ScheduledJobRecord) -> ScheduledJobRecord:
        pool = await self._ensure_open()
        async with pool.connection() as conn:
            await conn.execute(
                """
                INSERT INTO public.measurement_jobs
                  (id, prompt_id, user_id, mode, target_runs, completed_runs, status, reason, created_at, updated_at)
                VALUES (%s, %s, %s::uuid, %s, %s, %s, %s, %s, %s::timestamptz, %s::timestamptz)
                """,
                (
                    job.id,
                    job.prompt_id,
                    job.user_id,
                    job.mode,
                    job.target_runs,
                    job.completed_runs,
                    job.status,
                    job.reason,
                    job.created_at,
                    job.updated_at,
                ),
            )
            await conn.commit()
        return job

    async def update_job(self, job: ScheduledJobRecord) -> None:
        pool = await self._ensure_open()
        async with pool.connection() as conn:
            await conn.execute(
                """
                UPDATE public.measurement_jobs
                SET completed_runs = %s, status = %s, reason = %s, updated_at = %s::timestamptz
                WHERE id = %s
                """,
                (job.completed_runs, job.status, job.reason, job.updated_at, job.id),
            )
            await conn.commit()

    async def claim_due_jobs(self, limit: int = 5) -> List[ScheduledJobRecord]:
        pool = await self._ensure_open()
        async with pool.connection() as conn:
            cur = await conn.execute(
                """
                WITH picked AS (
                  SELECT id FROM public.measurement_jobs
                  WHERE status IN ('queued', 'deferred')
                  ORDER BY created_at ASC
                  LIMIT %s
                  FOR UPDATE SKIP LOCKED
                )
                UPDATE public.measurement_jobs j
                SET status = 'running', updated_at = now()
                FROM picked
                WHERE j.id = picked.id
                RETURNING j.id, j.prompt_id, j.user_id::text, j.mode, j.target_runs,
                          j.completed_runs, j.status, j.reason, j.created_at::text, j.updated_at::text
                """,
                (limit,),
            )
            rows = await cur.fetchall()
            await conn.commit()
            return [ScheduledJobRecord(**r) for r in rows]

    async def latest_job_for_prompt(self, prompt_id: str) -> Optional[ScheduledJobRecord]:
        pool = await self._ensure_open()
        async with pool.connection() as conn:
            cur = await conn.execute(
                "SELECT id, prompt_id, user_id::text, mode, target_runs, completed_runs, status, reason, created_at::text, updated_at::text "
                "FROM public.measurement_jobs WHERE prompt_id = %s ORDER BY created_at DESC LIMIT 1",
                (prompt_id,),
            )
            row = await cur.fetchone()
            return ScheduledJobRecord(**row) if row else None

    async def get_cache(self, cache_key: str) -> Optional[Dict[str, Any]]:
        pool = await self._ensure_open()
        async with pool.connection() as conn:
            cur = await conn.execute(
                "SELECT text, citations, model_id, grounded FROM public.prompt_cache WHERE cache_key = %s",
                (cache_key,),
            )
            row = await cur.fetchone()
            return dict(row) if row else None

    async def set_cache(
        self,
        cache_key: str,
        *,
        owner_user_id: Optional[str],
        is_private: bool,
        entry: Dict[str, Any],
        iso_week: str,
    ) -> None:
        pool = await self._ensure_open()
        async with pool.connection() as conn:
            await conn.execute(
                """
                INSERT INTO public.prompt_cache
                  (cache_key, owner_user_id, is_private, text, citations, model_id, grounded, iso_week)
                VALUES (%s, %s::uuid, %s, %s, %s::jsonb, %s, %s, %s)
                ON CONFLICT (cache_key) DO UPDATE SET
                  text = EXCLUDED.text,
                  citations = EXCLUDED.citations,
                  model_id = EXCLUDED.model_id,
                  grounded = EXCLUDED.grounded
                """,
                (
                    cache_key,
                    owner_user_id if is_private else None,
                    is_private,
                    entry["text"],
                    json.dumps(entry.get("citations", [])),
                    entry["model_id"],
                    bool(entry.get("grounded")),
                    iso_week,
                ),
            )
            await conn.commit()

    async def get_provider_quota(self, provider: str, model_id: str, day_key: str) -> Tuple[int, bool]:
        pool = await self._ensure_open()
        async with pool.connection() as conn:
            cur = await conn.execute(
                "SELECT requests_used, exhausted FROM public.provider_quota_state "
                "WHERE provider = %s AND model_id = %s AND pacific_day = %s",
                (provider, model_id, day_key),
            )
            row = await cur.fetchone()
            return (int(row["requests_used"]), bool(row["exhausted"])) if row else (0, False)

    async def increment_provider_quota(self, provider: str, model_id: str, day_key: str) -> int:
        pool = await self._ensure_open()
        async with pool.connection() as conn:
            cur = await conn.execute(
                """
                INSERT INTO public.provider_quota_state (provider, model_id, pacific_day, requests_used, exhausted)
                VALUES (%s, %s, %s, 1, false)
                ON CONFLICT (provider, model_id, pacific_day) DO UPDATE
                SET requests_used = public.provider_quota_state.requests_used + 1, updated_at = now()
                RETURNING requests_used
                """,
                (provider, model_id, day_key),
            )
            row = await cur.fetchone()
            await conn.commit()
            return int(row["requests_used"]) if row else 1

    async def mark_provider_exhausted(self, provider: str, model_id: str, day_key: str) -> None:
        pool = await self._ensure_open()
        async with pool.connection() as conn:
            await conn.execute(
                """
                INSERT INTO public.provider_quota_state (provider, model_id, pacific_day, requests_used, exhausted)
                VALUES (%s, %s, %s, 0, true)
                ON CONFLICT (provider, model_id, pacific_day) DO UPDATE
                SET exhausted = true, updated_at = now()
                """,
                (provider, model_id, day_key),
            )
            await conn.commit()

    async def get_global_daily_used(self, day_key: str) -> int:
        pool = await self._ensure_open()
        async with pool.connection() as conn:
            cur = await conn.execute(
                "SELECT COALESCE(SUM(requests_used), 0) AS total FROM public.provider_quota_state WHERE pacific_day = %s",
                (day_key,),
            )
            row = await cur.fetchone()
            return int(row["total"]) if row else 0

    async def get_user_usage(self, user_id: str, period_type: str, period_key: str) -> int:
        pool = await self._ensure_open()
        async with pool.connection() as conn:
            cur = await conn.execute(
                "SELECT requests_used FROM public.user_quota_usage "
                "WHERE user_id = %s::uuid AND period_type = %s AND period_key = %s",
                (user_id, period_type, period_key),
            )
            row = await cur.fetchone()
            return int(row["requests_used"]) if row else 0

    async def increment_user_usage(self, user_id: str, period_type: str, period_key: str) -> int:
        pool = await self._ensure_open()
        async with pool.connection() as conn:
            cur = await conn.execute(
                """
                INSERT INTO public.user_quota_usage (user_id, period_type, period_key, requests_used)
                VALUES (%s::uuid, %s, %s, 1)
                ON CONFLICT (user_id, period_type, period_key) DO UPDATE
                SET requests_used = public.user_quota_usage.requests_used + 1, updated_at = now()
                RETURNING requests_used
                """,
                (user_id, period_type, period_key),
            )
            row = await cur.fetchone()
            await conn.commit()
            return int(row["requests_used"]) if row else 1
