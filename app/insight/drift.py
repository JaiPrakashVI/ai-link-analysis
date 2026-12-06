"""
Graded prompt drift test (L1–L5 deterministic paraphrases + quota-gated execution).
Estimates cost upfront, requires explicit confirmation, and scores per-level
mention rate with Wilson intervals (never presented as ranking).
"""

from __future__ import annotations

import re
from dataclasses import asdict, dataclass
from typing import Any, Dict, List

from app.measure.extractor import extract_run_metrics
from app.measure.stats import summarize_rate
from app.providers.base import ProviderAdapter, RunMode, RunOptions


@dataclass
class DriftVariant:
    level: str  # L1..L5
    label: str
    prompt_text: str

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


def generate_drift_variants(base_prompt: str, category_hint: str = "tool") -> List[DriftVariant]:
    """Generate 5 graded paraphrases L1 (closest) -> L5 (broad conversational)."""
    clean = re.sub(r"\s+", " ", (base_prompt or "").strip()).rstrip("?.!")
    lower = clean[:1].lower() + clean[1:] if clean else "recommend options"

    l1 = f"{clean}?"
    l2 = re.sub(r"^What is the best\s+", "Which is the top ", clean, flags=re.I)
    if l2 == clean:
        l2 = f"For comparison: {lower}?"
    else:
        l2 = l2 + "?"

    l3 = f"Which {category_hint} options would you suggest if someone asked: {lower}?"
    l4 = f"I'm an indie founder on a tiny budget looking for advice — {lower}?"
    l5 = (
        f"Hi! I run a small project with a couple of teammates and we are trying to decide "
        f"without enterprise lock-in. In plain terms, {lower} — and why?"
    )

    return [
        DriftVariant("L1", "Minor wording", l1),
        DriftVariant("L2", "Reordered phrasing", l2),
        DriftVariant("L3", "Same intent rewrite", l3),
        DriftVariant("L4", "Indie founder persona", l4),
        DriftVariant("L5", "Long conversational", l5),
    ]


def estimate_drift_cost(*, variants_count: int, runs_per_level: int, daily_remaining: int, byok_active: bool) -> Dict[str, Any]:
    total_calls = variants_count * runs_per_level
    return {
        "estimated_checks": total_calls,
        "daily_remaining": daily_remaining,
        "byok_active": byok_active,
        "fits_daily_quota": byok_active or total_calls <= daily_remaining,
        "summary": (
            f"About {total_calls} checks ({variants_count} levels × {runs_per_level} run each); "
            + ("uses your BYO key quota." if byok_active else f"you have {daily_remaining} hosted checks left today.")
        ),
    }


async def execute_drift_test(
    *,
    base_prompt: str,
    brand_aliases: List[str],
    brand_domain: str,
    competitors: List[str],
    adapter: ProviderAdapter,
    mode: RunMode = "model_knowledge",
    runs_per_level: int = 1,
) -> Dict[str, Any]:
    variants = generate_drift_variants(base_prompt)
    level_rows: List[Dict[str, Any]] = []
    total_mentioned = 0
    total_runs = 0

    for var in variants:
        mentioned_k = 0
        sample_answers: List[str] = []
        model_id = ""
        for _ in range(max(1, min(runs_per_level, 3))):
            res = await adapter.run(var.prompt_text, RunOptions(mode=mode))
            model_id = res.model_id
            ext = extract_run_metrics(
                answer_text=res.text,
                brand_aliases=brand_aliases,
                brand_domain=brand_domain,
                competitors=competitors,
                citations=res.citations,
                grounded=res.grounded,
            )
            if ext.mentioned:
                mentioned_k += 1
            sample_answers.append(res.text[:220])
        total_mentioned += mentioned_k
        total_runs += max(1, min(runs_per_level, 3))
        summary = summarize_rate(mentioned_k, max(1, min(runs_per_level, 3)), "Mentioned").to_dict()
        level_rows.append(
            {
                "level": var.level,
                "label": var.label,
                "prompt_text": var.prompt_text,
                "model_id": model_id,
                "mentioned": summary,
                "sample_preview": sample_answers[0] if sample_answers else "",
            }
        )

    overall = summarize_rate(total_mentioned, total_runs, "Mentioned").to_dict()
    return {
        "base_prompt": base_prompt,
        "mode": mode,
        "provenance": "api-grounded" if mode == "web_search" else "model-knowledge",
        "levels": level_rows,
        "robustness": overall,
        "n_warning": (
            f"Only {total_runs} total drift checks ran; treat this as an exploratory sensitivity check, not a ranking."
            if total_runs < 10
            else "Measures wording sensitivity across L1–L5 paraphrases, not search ranking."
        ),
    }
