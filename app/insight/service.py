"""
Unified Insight & Action service:
- Paste a real answer (user-pasted provenance, zero quota)
- Source Stack aggregation & persistent overrides
- Transparent Prioritized Fix Queue & Shipped Markers
- Honest Before/After Experiment evaluation (Wilson intervals + control warning)
- Fact Sheet & Wrong-Facts Findings
"""

from __future__ import annotations

import secrets
from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from app.audit.service import get_audit_service
from app.jobs.runner import get_measurement_service
from app.measure.extractor import extract_run_metrics
from app.measure.stats import intervals_overlap, summarize_rate, wilson_interval
from app.providers.base import CitationItem
from app.sources.classifier import SourceCategory, aggregate_sources


@dataclass
class PastedAnswerRecord:
    id: str
    prompt_id: str
    user_id: str
    app_name: str
    observed_date: str
    answer_text: str
    cited_urls: List[str]
    provenance: str  # always "user-pasted"
    extraction: Dict[str, Any]
    created_at: str

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


@dataclass
class FixQueueItem:
    id: str
    user_id: str
    source_kind: str  # "audit" | "lost_prompt" | "source_gap" | "wrong_fact" | "referral"
    title: str
    why: str
    evidence: str
    steps: List[str]
    snippet: str
    unified_diff: str
    severity: str  # critical | high | medium | low
    breadth: int
    effort: str  # S | M | L
    priority_score: float
    formula_inputs: Dict[str, Any]
    expected_effect: str
    status: str = "todo"  # todo | in_progress | shipped | dismissed
    notes: str = ""
    created_at: str = ""
    updated_at: str = ""

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


@dataclass
class FixEventMarker:
    id: str
    user_id: str
    fix_id: Optional[str]
    title: str
    shipped_date: str  # YYYY-MM-DD
    target_url: str = ""
    created_at: str = ""

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


def compute_priority_score(severity: str, breadth: int, effort: str) -> tuple[float, Dict[str, Any]]:
    """
    Transparent priority formula:
      score = round((severity_weight * max(1, breadth)) / effort_divisor, 2)
    severity_weight: critical=10, high=7, medium=4, low=2
    effort_divisor:  S=1.0, M=1.8, L=3.0
    """
    sev_map = {"critical": 10.0, "high": 7.0, "medium": 4.0, "low": 2.0}
    eff_map = {"S": 1.0, "M": 1.8, "L": 3.0}
    sw = sev_map.get(severity.lower(), 4.0)
    ed = eff_map.get(effort.upper(), 1.8)
    b = max(1, int(breadth))
    score = round((sw * b) / ed, 2)
    return score, {
        "severity": severity,
        "severity_weight": sw,
        "breadth": b,
        "effort": effort,
        "effort_divisor": ed,
        "formula": "(severity_weight * breadth) / effort_divisor",
    }


def evaluate_experiment(
    *,
    pre_k: int,
    pre_n: int,
    post_k: int,
    post_n: int,
    pre_days: int,
    post_days: int,
    control_delta_pct: Optional[float] = None,
    other_changes_count: int = 0,
) -> Dict[str, Any]:
    """
    Honest before/after readout:
    - Enforces minimum windows (pre_days >= 7 & post_days >= 7) and minimum n >= 5
    - Uses Wilson 95% interval non-overlap
    - Wording is strictly 'no clear change yet' or 'consistent with an improvement/decline'
    """
    pre_summary = summarize_rate(pre_k, pre_n, "Pre-fix rate")
    post_summary = summarize_rate(post_k, post_n, "Post-fix rate")

    warnings: List[str] = []
    if pre_days < 7 or post_days < 7:
        warnings.append(f"Short window ({pre_days}d pre / {post_days}d post); at least 7 days each is recommended.")
    if other_changes_count > 0:
        warnings.append(f"{other_changes_count} other change(s) occurred in the same window; effects cannot be isolated.")

    if pre_n < 5 or post_n < 5:
        verdict = "not_enough_data"
        verdict_text = f"No clear change yet (need at least 5 runs in both pre and post windows; currently {pre_n} pre / {post_n} post)."
    else:
        _, pre_lo, pre_hi = wilson_interval(pre_k, pre_n)
        _, post_lo, post_hi = wilson_interval(post_k, post_n)
        if intervals_overlap(pre_lo, pre_hi, post_lo, post_hi):
            verdict = "within_noise"
            verdict_text = "No clear change yet: 95% confidence intervals overlap (within normal run-to-run variation)."
        elif post_lo > pre_hi:
            verdict = "consistent_improvement"
            verdict_text = "Consistent with an improvement (intervals do not overlap). Correlation only—not proof of causation."
        else:
            verdict = "consistent_decline"
            verdict_text = "Consistent with a decline (intervals do not overlap). Check prompt drift or external model updates."

    return {
        "verdict": verdict,
        "verdict_text": verdict_text,
        "pre": pre_summary.to_dict(),
        "post": post_summary.to_dict(),
        "pre_days": pre_days,
        "post_days": post_days,
        "control_delta_pct": control_delta_pct,
        "warnings": warnings,
    }


class InsightService:
    def __init__(self) -> None:
        self._pasted: Dict[str, List[PastedAnswerRecord]] = {}  # prompt_id -> [...]
        self._source_overrides: Dict[str, Dict[str, SourceCategory]] = {}  # user_id -> {domain: cat}
        self._comparisons: Dict[str, List[Dict[str, Any]]] = {}  # user_id -> [...]
        self._fact_sheets: Dict[str, Dict[str, Any]] = {}  # user_id -> {...}
        self._fact_findings: Dict[str, List[Dict[str, Any]]] = {}  # user_id -> [...]
        self._fix_items: Dict[str, Dict[str, FixQueueItem]] = {}  # user_id -> {id: item}
        self._fix_events: Dict[str, List[FixEventMarker]] = {}  # user_id -> [...]
        self._experiments: Dict[str, List[Dict[str, Any]]] = {}  # user_id -> [...]
        self._drift_tests: Dict[str, List[Dict[str, Any]]] = {}  # user_id -> [...]

    def clear(self) -> None:
        self._pasted.clear()
        self._source_overrides.clear()
        self._comparisons.clear()
        self._fact_sheets.clear()
        self._fact_findings.clear()
        self._fix_items.clear()
        self._fix_events.clear()
        self._experiments.clear()
        self._drift_tests.clear()

    # --- Paste a real answer ---
    async def add_pasted_answer(
        self,
        *,
        user_id: str,
        prompt_id: str,
        app_name: str,
        observed_date: str,
        answer_text: str,
        cited_urls: List[str],
    ) -> PastedAnswerRecord:
        meas = get_measurement_service()
        p = await meas.get_prompt(user_id, prompt_id)
        if not p:
            raise ValueError("Prompt not found.")

        cits = [CitationItem(url=u.strip()) for u in cited_urls if u.strip().startswith(("http://", "https://"))]
        ext = extract_run_metrics(
            answer_text=answer_text,
            brand_aliases=p.aliases,
            brand_domain=p.domain,
            competitors=p.competitors,
            citations=cits,
            grounded=len(cits) > 0,
        )
        rec = PastedAnswerRecord(
            id=secrets.token_urlsafe(8),
            prompt_id=prompt_id,
            user_id=user_id,
            app_name=app_name.strip() or "Consumer App",
            observed_date=observed_date.strip() or datetime.now(timezone.utc).strftime("%Y-%m-%d"),
            answer_text=answer_text.strip(),
            cited_urls=[c.url for c in cits],
            provenance="user-pasted",
            extraction=ext.to_dict(),
            created_at=datetime.now(timezone.utc).isoformat(),
        )
        self._pasted.setdefault(prompt_id, []).append(rec)
        return rec

    def list_pasted_answers(self, user_id: str, prompt_id: Optional[str] = None) -> List[Dict[str, Any]]:
        if prompt_id:
            return [r.to_dict() for r in self._pasted.get(prompt_id, []) if r.user_id == user_id]
        return [r.to_dict() for rows in self._pasted.values() for r in rows if r.user_id == user_id]

    # --- Source Stack ---
    def set_source_override(self, user_id: str, domain: str, category: SourceCategory) -> Dict[str, Any]:
        ov = self._source_overrides.setdefault(user_id, {})
        clean = domain.strip().lower().removeprefix("www.")
        ov[clean] = category
        return {"domain": clean, "category": category}

    async def get_source_stack(self, user_id: str) -> Dict[str, Any]:
        meas = get_measurement_service()
        prompts = await meas.repo.list_prompts(user_id)
        runs = await meas.repo.list_runs_for_user(user_id)

        owned = [p.domain for p in prompts if p.domain]
        competitors = [c for p in prompts for c in p.competitors]
        overrides = self._source_overrides.get(user_id, {})

        entries: List[Dict[str, Any]] = []
        for r in runs:
            prov = "api-grounded" if r.grounded else "model-knowledge"
            for c in r.citations:
                url = c.get("url") if isinstance(c, dict) else getattr(c, "url", "")
                if url:
                    entries.append({"url": url, "prompt_id": r.prompt_id, "provenance": prov})

        for pa in self.list_pasted_answers(user_id):
            for url in pa.get("cited_urls", []):
                entries.append({"url": url, "prompt_id": pa["prompt_id"], "provenance": "user-pasted"})

        sources = aggregate_sources(
            entries,
            owned_domains=owned,
            competitor_domains=competitors,
            overrides=overrides,
        )
        return {
            "sources": [s.to_dict() for s in sources],
            "total_citations": len(entries),
            "overrides": overrides,
        }

    # --- Fact Sheets & Findings ---
    def save_fact_sheet(self, user_id: str, facts: Dict[str, Any]) -> Dict[str, Any]:
        self._fact_sheets[user_id] = dict(facts)
        return self._fact_sheets[user_id]

    def get_fact_sheet(self, user_id: str) -> Dict[str, Any]:
        return self._fact_sheets.get(user_id, {})

    def set_findings(self, user_id: str, findings: List[Dict[str, Any]]) -> None:
        self._fact_findings[user_id] = findings

    def get_findings(self, user_id: str) -> List[Dict[str, Any]]:
        return self._fact_findings.get(user_id, [])

    def update_finding_status(self, user_id: str, finding_id: str, status: str) -> Optional[Dict[str, Any]]:
        for f in self._fact_findings.get(user_id, []):
            if f["id"] == finding_id:
                f["status"] = status
                return f
        return None

    # --- Fix Queue & Chart Markers ---
    async def rebuild_and_list_fix_queue(self, user_id: str) -> List[Dict[str, Any]]:
        store = self._fix_items.setdefault(user_id, {})
        now = datetime.now(timezone.utc).isoformat()

        # 1. Seed from Audit Service findings
        audit_svc = get_audit_service()
        for hist in audit_svc.list_history(limit=3):
            rec = audit_svc.get_audit(hist["id"])
            if not rec:
                continue
            for fx in rec.fixes:
                fid = f"audit-{fx['id']}"
                if fid not in store:
                    score, inputs = compute_priority_score(fx.get("severity", "medium"), 1, fx.get("effort", "S"))
                    store[fid] = FixQueueItem(
                        id=fid,
                        user_id=user_id,
                        source_kind="audit",
                        title=fx["title"],
                        why=fx["why"],
                        evidence=fx["evidence"],
                        steps=[f"Inspect {fx['target_file']}", "Copy snippet or unified diff", "Deploy and click Mark shipped"],
                        snippet=fx["snippet"],
                        unified_diff=fx.get("unified_diff", ""),
                        severity=fx.get("severity", "medium"),
                        breadth=1,
                        effort=fx.get("effort", "S"),
                        priority_score=score,
                        formula_inputs=inputs,
                        expected_effect=fx["expected_effect"],
                        created_at=now,
                        updated_at=now,
                    )

        # 2. Seed from lost prompts & wrong facts
        meas = get_measurement_service()
        prompts = await meas.list_prompts(user_id)
        for p in prompts:
            if p["run_count"] > 0 and (p["mentioned"].get("rate") or 0) < 0.5:
                fid = f"prompt-{p['id']}"
                if fid not in store:
                    score, inputs = compute_priority_score("high", 1, "M")
                    store[fid] = FixQueueItem(
                        id=fid,
                        user_id=user_id,
                        source_kind="lost_prompt",
                        title=f"Publish direct answer for \"{p['prompt_text'][:60]}\"",
                        why="Your site appeared in fewer than half of runs for this buyer question.",
                        evidence=p["mentioned"]["plain_text"],
                        steps=[
                            "Create or update a dedicated section answering this exact question in the first paragraph.",
                            "Keep pricing/feature facts in a clean HTML table or list.",
                            "Mark shipped to track before/after runs.",
                        ],
                        snippet=f"<section>\n  <h2>{p['prompt_text']}</h2>\n  <p>TODO: 2-sentence direct answer for {p['brand_name']}.</p>\n</section>",
                        unified_diff="",
                        severity="high",
                        breadth=1,
                        effort="M",
                        priority_score=score,
                        formula_inputs=inputs,
                        expected_effect="Hypothesis: clear answer-first copy on this topic may raise future mention rate.",
                        created_at=now,
                        updated_at=now,
                    )

        for finding in self.get_findings(user_id):
            if finding.get("finding_class") == "possible_contradiction" and finding.get("status") != "dismissed":
                fid = f"fact-{finding['id']}"
                if fid not in store:
                    score, inputs = compute_priority_score("high", 1, "S")
                    store[fid] = FixQueueItem(
                        id=fid,
                        user_id=user_id,
                        source_kind="wrong_fact",
                        title=f"Clarify contradicted fact on your site ({finding['conflicting_fact'][:45]})",
                        why="An AI answer stated a claim that conflicts with your Fact Sheet.",
                        evidence=f"[{finding['provenance']}] \"{finding['quote']}\"",
                        steps=[
                            "Update your About page and homepage pricing/fact copy.",
                            "Update Organization JSON-LD and official profiles you own.",
                            "Never edit third-party wikis deceptively.",
                        ],
                        snippet="",
                        unified_diff="",
                        severity="high",
                        breadth=1,
                        effort="S",
                        priority_score=score,
                        formula_inputs=inputs,
                        expected_effect="Hypothesis: consistent first-party facts reduce future model contradictions.",
                        created_at=now,
                        updated_at=now,
                    )

        items = sorted(store.values(), key=lambda x: x.priority_score, reverse=True)
        return [x.to_dict() for x in items]

    def create_custom_fix(
        self,
        *,
        user_id: str,
        title: str,
        why: str,
        evidence: str,
        severity: str = "medium",
        breadth: int = 1,
        effort: str = "S",
        expected_effect: str = "Hypothesis: addressing this gap may improve clarity.",
        source_kind: str = "manual",
    ) -> FixQueueItem:
        now = datetime.now(timezone.utc).isoformat()
        fid = f"fix-{secrets.token_urlsafe(6)}"
        score, inputs = compute_priority_score(severity, breadth, effort)
        item = FixQueueItem(
            id=fid,
            user_id=user_id,
            source_kind=source_kind,
            title=title,
            why=why,
            evidence=evidence,
            steps=["Apply fix", "Mark shipped to log chart marker"],
            snippet="",
            unified_diff="",
            severity=severity,
            breadth=breadth,
            effort=effort,
            priority_score=score,
            formula_inputs=inputs,
            expected_effect=expected_effect,
            created_at=now,
            updated_at=now,
        )
        self._fix_items.setdefault(user_id, {})[fid] = item
        return item

    def update_fix_status(
        self,
        *,
        user_id: str,
        fix_id: str,
        status: str,
        notes: Optional[str] = None,
        shipped_date: Optional[str] = None,
        target_url: str = "",
    ) -> tuple[Optional[FixQueueItem], Optional[FixEventMarker]]:
        item = self._fix_items.get(user_id, {}).get(fix_id)
        if not item:
            return None, None
        item.status = status
        if notes is not None:
            item.notes = notes
        item.updated_at = datetime.now(timezone.utc).isoformat()

        marker: Optional[FixEventMarker] = None
        if status == "shipped":
            marker = FixEventMarker(
                id=secrets.token_urlsafe(6),
                user_id=user_id,
                fix_id=fix_id,
                title=item.title,
                shipped_date=shipped_date or datetime.now(timezone.utc).strftime("%Y-%m-%d"),
                target_url=target_url,
                created_at=datetime.now(timezone.utc).isoformat(),
            )
            self._fix_events.setdefault(user_id, []).append(marker)
        return item, marker

    def list_markers(self, user_id: str) -> List[Dict[str, Any]]:
        return [m.to_dict() for m in self._fix_events.get(user_id, [])]

    def save_experiment(self, user_id: str, exp: Dict[str, Any]) -> Dict[str, Any]:
        rec = {"id": secrets.token_urlsafe(6), **exp, "created_at": datetime.now(timezone.utc).isoformat()}
        self._experiments.setdefault(user_id, []).append(rec)
        return rec

    def list_experiments(self, user_id: str) -> List[Dict[str, Any]]:
        return list(self._experiments.get(user_id, []))

    def save_comparison(self, user_id: str, comp: Dict[str, Any]) -> Dict[str, Any]:
        rec = {"id": secrets.token_urlsafe(6), **comp, "created_at": datetime.now(timezone.utc).isoformat()}
        self._comparisons.setdefault(user_id, []).append(rec)
        return rec

    def save_drift_test(self, user_id: str, drift: Dict[str, Any]) -> Dict[str, Any]:
        rec = {"id": secrets.token_urlsafe(6), **drift, "created_at": datetime.now(timezone.utc).isoformat()}
        self._drift_tests.setdefault(user_id, []).append(rec)
        return rec

    def list_drift_tests(self, user_id: str) -> List[Dict[str, Any]]:
        return list(self._drift_tests.get(user_id, []))


_DEFAULT_INSIGHT_SERVICE = InsightService()


def get_insight_service() -> InsightService:
    return _DEFAULT_INSIGHT_SERVICE
