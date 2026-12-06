"""
Launch service for Prompt 5:
- Frozen, revocable, optionally expiring share snapshots
- Full JSON and per-entity CSV data exports
- Weekly digest preferences & idempotency state
- Full account data deletion across Measurement, Insight, Collector, and Launch stores
- Read-only Demo workspace ("Northwind Notes (Sample Data)")
"""

from __future__ import annotations

import copy
import csv
import io
import secrets
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple

from app.collect.service import get_collector_service
from app.insight.service import get_insight_service
from app.jobs.runner import get_measurement_service


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _utc_iso(dt: Optional[datetime] = None) -> str:
    return (dt or _utc_now()).isoformat()


@dataclass
class ShareSnapshotRecord:
    token: str
    user_id: str
    title: str
    created_at: str
    expires_at: Optional[str]
    hide_competitors: bool
    hide_private_prompts: bool
    snapshot: Dict[str, Any] = field(default_factory=dict)
    view_count: int = 0

    def to_owner_dict(self) -> Dict[str, Any]:
        return {
            "token": self.token,
            "title": self.title,
            "created_at": self.created_at,
            "expires_at": self.expires_at,
            "hide_competitors": self.hide_competitors,
            "hide_private_prompts": self.hide_private_prompts,
            "view_count": self.view_count,
            "snapshot": self.snapshot,
        }

    def to_public_dict(self) -> Dict[str, Any]:
        return {
            "token": self.token,
            "title": self.title,
            "created_at": self.created_at,
            "expires_at": self.expires_at,
            "is_frozen": True,
            "honesty_label": self.snapshot.get(
                "honesty_label",
                "Measured from API model outputs and user-pasted answers with 95% Wilson intervals.",
            ),
            "snapshot": self.snapshot,
        }


@dataclass
class DigestPreference:
    user_id: str
    email: str = ""
    opt_in: bool = False
    updated_at: str = ""


class LaunchService:
    def __init__(self) -> None:
        self._shares: Dict[str, ShareSnapshotRecord] = {}
        self._digest_prefs: Dict[str, DigestPreference] = {}
        self._sent_weeks: set[Tuple[str, str]] = set()
        self._feedback: List[Dict[str, str]] = []
        self._error_count: int = 0
        self._email_send_count: int = 0

    def clear(self) -> None:
        self._shares.clear()
        self._digest_prefs.clear()
        self._sent_weeks.clear()
        self._feedback.clear()
        self._error_count = 0
        self._email_send_count = 0

    def record_error(self) -> None:
        self._error_count += 1

    # --- Share Snapshots ---
    async def create_share_snapshot(
        self,
        *,
        user_id: str,
        title: str = "Citeline AI Visibility Report",
        expires_in_days: Optional[int] = None,
        hide_competitors: bool = False,
        hide_private_prompts: bool = True,
    ) -> ShareSnapshotRecord:
        meas = get_measurement_service()
        ins = get_insight_service()

        overview = copy.deepcopy(await meas.get_overview(user_id))
        raw_prompts = copy.deepcopy(await meas.list_prompts(user_id))
        source_stack = copy.deepcopy(await ins.get_source_stack(user_id))
        fix_queue = copy.deepcopy(await ins.rebuild_and_list_fix_queue(user_id))

        if hide_private_prompts:
            prompts = [p for p in raw_prompts if not p.get("is_private", False)]
        else:
            prompts = raw_prompts

        if hide_competitors:
            overview["competitors"] = []
            for p in prompts:
                p["competitors"] = []
        else:
            # Surface tracked competitors at overview level if not already set
            all_comp: List[str] = list(overview.get("competitors") or [])
            for p in prompts:
                for c in p.get("competitors") or []:
                    if c not in all_comp:
                        all_comp.append(c)
            overview["competitors"] = all_comp

        now = _utc_now()
        expires_at = _utc_iso(now + timedelta(days=expires_in_days)) if expires_in_days else None
        token = f"shr_{secrets.token_urlsafe(12)}"

        snapshot_payload: Dict[str, Any] = {
            "overview": overview,
            "prompts": prompts,
            "sources": source_stack,
            "fixes": fix_queue[:10],
            "honesty_label": (
                "Frozen snapshot measured from configured LLM APIs and user-pasted answers "
                "with 95% Wilson intervals — does not represent ChatGPT or Perplexity consumer traffic."
            ),
        }

        rec = ShareSnapshotRecord(
            token=token,
            user_id=user_id,
            title=title.strip() or "Citeline AI Visibility Report",
            created_at=_utc_iso(now),
            expires_at=expires_at,
            hide_competitors=hide_competitors,
            hide_private_prompts=hide_private_prompts,
            snapshot=snapshot_payload,
            view_count=0,
        )
        self._shares[token] = rec
        return rec

    def list_user_shares(self, user_id: str) -> List[Dict[str, Any]]:
        return [s.to_owner_dict() for s in self._shares.values() if s.user_id == user_id]

    def get_public_share(
        self, token: str, now: Optional[datetime] = None
    ) -> Tuple[Optional[ShareSnapshotRecord], str]:
        rec = self._shares.get(token)
        if not rec:
            return None, "NOT_FOUND"
        check_now = now or _utc_now()
        if rec.expires_at:
            exp = datetime.fromisoformat(rec.expires_at)
            if exp.tzinfo is None:
                exp = exp.replace(tzinfo=timezone.utc)
            if check_now >= exp:
                return None, "EXPIRED"
        rec.view_count += 1
        return rec, "OK"

    def revoke_share(self, user_id: str, token: str) -> bool:
        rec = self._shares.get(token)
        if not rec or rec.user_id != user_id:
            return False
        self._shares.pop(token, None)
        return True

    # --- JSON & CSV Exports ---
    async def export_all_json(self, user_id: str) -> Dict[str, Any]:
        meas = get_measurement_service()
        ins = get_insight_service()
        col = get_collector_service()

        prompts = await meas.list_prompts(user_id)
        runs: List[Dict[str, Any]] = []
        for p in prompts:
            runs.extend(await meas.get_prompt_runs(user_id, p["id"]))

        return {
            "exported_at": _utc_iso(),
            "user_id": user_id,
            "overview": await meas.get_overview(user_id),
            "prompts": prompts,
            "runs": runs,
            "pasted_answers": ins.list_pasted_answers(user_id),
            "source_stack": await ins.get_source_stack(user_id),
            "fix_queue": await ins.rebuild_and_list_fix_queue(user_id),
            "fix_events": ins.list_markers(user_id),
            "experiments": ins.list_experiments(user_id),
            "drift_tests": ins.list_drift_tests(user_id),
            "fact_sheet": ins.get_fact_sheet(user_id),
            "fact_findings": ins.get_findings(user_id),
            "referrals": col.get_summary(user_id),
            "site_keys": col.list_site_keys(user_id),
            "shares": self.list_user_shares(user_id),
        }

    async def export_csv(self, user_id: str, kind: str = "prompts") -> str:
        meas = get_measurement_service()
        ins = get_insight_service()
        col = get_collector_service()

        buf = io.StringIO()
        writer = csv.writer(buf)

        if kind == "prompts":
            writer.writerow(
                ["id", "domain", "brand_name", "prompt_text", "region", "mode", "is_private", "created_at"]
            )
            for p in await meas.list_prompts(user_id):
                writer.writerow(
                    [
                        p.get("id", ""),
                        p.get("domain", ""),
                        p.get("brand_name", ""),
                        p.get("prompt_text", ""),
                        p.get("region", ""),
                        p.get("mode", ""),
                        p.get("is_private", True),
                        p.get("created_at", ""),
                    ]
                )
            return buf.getvalue()

        if kind == "runs":
            writer.writerow(
                [
                    "run_id",
                    "prompt_id",
                    "engine",
                    "model_id",
                    "mode",
                    "iso_week",
                    "mentioned",
                    "recommended",
                    "cited",
                    "created_at",
                ]
            )
            for p in await meas.list_prompts(user_id):
                for r in await meas.get_prompt_runs(user_id, p["id"]):
                    ext = r.get("extraction") or {}
                    writer.writerow(
                        [
                            r.get("id", ""),
                            r.get("prompt_id", ""),
                            r.get("engine", ""),
                            r.get("model_id", ""),
                            r.get("mode", ""),
                            r.get("iso_week", ""),
                            ext.get("mentioned", False),
                            ext.get("recommended", False),
                            ext.get("cited", False),
                            r.get("created_at", ""),
                        ]
                    )
            return buf.getvalue()

        if kind == "sources":
            writer.writerow(["domain", "category", "earnable", "citation_count", "provenance"])
            stack = await ins.get_source_stack(user_id)
            for row in stack.get("sources", []):
                writer.writerow(
                    [
                        row.get("domain", ""),
                        row.get("category", ""),
                        row.get("earnable", False),
                        row.get("citation_count", 0),
                        row.get("provenance", ""),
                    ]
                )
            return buf.getvalue()

        if kind == "fixes":
            writer.writerow(["id", "title", "severity", "effort", "priority_score", "status", "source_type"])
            for item in await ins.rebuild_and_list_fix_queue(user_id):
                writer.writerow(
                    [
                        item.get("id", ""),
                        item.get("title", ""),
                        item.get("severity", ""),
                        item.get("effort", ""),
                        item.get("priority_score", 0),
                        item.get("status", ""),
                        item.get("source_type", ""),
                    ]
                )
            return buf.getvalue()

        if kind == "referrals":
            writer.writerow(["date", "source", "landing_path", "visits"])
            summary = col.get_summary(user_id)
            for row in summary.get("daily", []):
                writer.writerow(
                    [
                        row.get("day", ""),
                        row.get("source", ""),
                        row.get("landing_path", ""),
                        row.get("count", 0),
                    ]
                )
            return buf.getvalue()

        raise ValueError(f"Unsupported CSV export kind: {kind}")

    # --- Digest Preferences ---
    def get_digest_pref(self, user_id: str) -> DigestPreference:
        return self._digest_prefs.get(user_id, DigestPreference(user_id=user_id))

    def set_digest_pref(self, user_id: str, email: str, opt_in: bool) -> DigestPreference:
        pref = DigestPreference(
            user_id=user_id,
            email=(email or "").strip(),
            opt_in=bool(opt_in),
            updated_at=_utc_iso(),
        )
        self._digest_prefs[user_id] = pref
        return pref

    def has_sent_digest(self, user_id: str, iso_week: str) -> bool:
        return (user_id, iso_week) in self._sent_weeks

    def mark_digest_sent(self, user_id: str, iso_week: str) -> None:
        self._sent_weeks.add((user_id, iso_week))
        self._email_send_count += 1

    # --- Data Rights: Complete Account Deletion ---
    async def delete_account_data(self, user_id: str) -> Dict[str, int]:
        meas = get_measurement_service()
        ins = get_insight_service()
        col = get_collector_service()

        prompts = await meas.repo.list_prompts(user_id)
        for p in prompts:
            await meas.delete_prompt(user_id, p.id)

        byok_deleted = 1 if await meas.delete_byok(user_id) else 0

        # Clear insight slices for user_id
        pasted_removed = 0
        for pid, rows in list(ins._pasted.items()):
            kept = [r for r in rows if r.user_id != user_id]
            pasted_removed += len(rows) - len(kept)
            if kept:
                ins._pasted[pid] = kept
            else:
                ins._pasted.pop(pid, None)
        ins._source_overrides.pop(user_id, None)
        ins._comparisons.pop(user_id, None)
        ins._fact_sheets.pop(user_id, None)
        ins._fact_findings.pop(user_id, None)
        fix_removed = len(ins._fix_items.pop(user_id, {}))
        ins._fix_events.pop(user_id, None)
        ins._experiments.pop(user_id, None)
        ins._drift_tests.pop(user_id, None)

        user_site_keys = [k.site_key for k in col._keys.values() if k.user_id == user_id]
        col.delete_user_data(user_id)
        for sk in user_site_keys:
            col._keys.pop(sk, None)
        site_keys_removed = len(user_site_keys)

        share_tokens = [tok for tok, rec in self._shares.items() if rec.user_id == user_id]
        for tok in share_tokens:
            self._shares.pop(tok, None)

        self._digest_prefs.pop(user_id, None)
        for wk_key in [k for k in self._sent_weeks if k[0] == user_id]:
            self._sent_weeks.discard(wk_key)

        return {
            "measurement_prompts": len(prompts),
            "byok_keys": byok_deleted,
            "pasted_answers": pasted_removed,
            "fix_items": fix_removed,
            "site_keys": site_keys_removed,
            "share_snapshots": len(share_tokens),
        }

    # --- Read-Only Demo Workspace ---
    def get_demo_workspace(self) -> Dict[str, Any]:
        return {
            "is_sample_data": True,
            "brand_name": "Northwind Notes (Sample Data)",
            "domain": "northwindnotes.example",
            "honesty_label": (
                "Sample Data — illustrative example using simulated API runs and 95% Wilson intervals; "
                "not live ChatGPT or Perplexity consumer traffic."
            ),
            "overview": {
                "headline": {
                    "mentioned_rate": 0.67,
                    "mentioned_interval": [0.42, 0.85],
                    "recommended_rate": 0.42,
                    "recommended_interval": [0.21, 0.66],
                    "cited_rate": 0.25,
                    "cited_interval": [0.09, 0.50],
                    "sample_n": 12,
                    "signal_status": "signal",
                },
                "competitors": ["OutlineFox", "PaperTrail"],
                "top_actions": [
                    {
                        "title": "Add SoftwareApplication + FAQPage JSON-LD to homepage",
                        "why_plain": "Answer engines cited your pricing FAQ twice as often when structured Q&A was present.",
                        "effort": "10 min",
                    },
                    {
                        "title": "Unblock OAI-SearchBot and PerplexityBot in robots.txt",
                        "why_plain": "One disallow rule was hiding /docs/pricing from search bots.",
                        "effort": "2 min",
                    },
                    {
                        "title": "Publish an /llms.txt index linking core product docs",
                        "why_plain": "Helps AI assistants locate canonical markdown summaries instead of outdated blog posts.",
                        "effort": "5 min",
                    },
                ],
            },
            "prompts": [
                {
                    "id": "demo-p1",
                    "prompt_text": "What is the best lightweight markdown note app for solo founders?",
                    "engine": "gemini",
                    "mode": "api_grounded",
                    "mentioned_rate": 0.75,
                    "mentioned_interval": [0.41, 0.93],
                    "recommended_rate": 0.50,
                    "recommended_interval": [0.22, 0.78],
                    "cited_rate": 0.38,
                    "cited_interval": [0.14, 0.69],
                    "sample_n": 8,
                },
                {
                    "id": "demo-p2",
                    "prompt_text": "Local-first note tools with instant Git sync under $10/month",
                    "engine": "gemini",
                    "mode": "model_knowledge",
                    "mentioned_rate": 0.50,
                    "mentioned_interval": [0.15, 0.85],
                    "recommended_rate": 0.25,
                    "recommended_interval": [0.05, 0.70],
                    "cited_rate": 0.0,
                    "cited_interval": [0.0, 0.49],
                    "sample_n": 4,
                },
            ],
            "sources": [
                {
                    "domain": "news.ycombinator.com",
                    "category": "community_forum",
                    "earnable": True,
                    "citation_count": 4,
                    "provenance": "api_grounded",
                },
                {
                    "domain": "northwindnotes.example",
                    "category": "owned_site",
                    "earnable": True,
                    "citation_count": 3,
                    "provenance": "api_grounded",
                },
                {
                    "domain": "wikipedia.org",
                    "category": "encyclopedia",
                    "earnable": False,
                    "citation_count": 2,
                    "provenance": "api_grounded",
                },
            ],
            "fixes": [
                {
                    "id": "demo-f1",
                    "title": "Allow OAI-SearchBot in robots.txt",
                    "severity": "high",
                    "effort": "quick_win",
                    "priority_score": 9.2,
                    "status": "todo",
                },
                {
                    "id": "demo-f2",
                    "title": "Add concise comparison table on /compare/outlinefox",
                    "severity": "medium",
                    "effort": "medium",
                    "priority_score": 7.4,
                    "status": "todo",
                },
            ],
        }


_launch_service = LaunchService()


def get_launch_service() -> LaunchService:
    return _launch_service
