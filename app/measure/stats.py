"""
Small-sample statistics using standard-library math only (no scipy).
Implements Wilson 95% score intervals, minimum-n guards, and non-overlap noise gating.
"""

from __future__ import annotations

import math
from dataclasses import asdict, dataclass
from typing import Dict

MIN_BASELINE_RUNS = 5


@dataclass
class RateSummary:
    k: int
    n: int
    rate: float
    ci_low: float
    ci_high: float
    enough_data: bool
    runs_needed: int
    plain_text: str

    def to_dict(self) -> Dict[str, object]:
        return asdict(self)


def wilson_interval(k: int, n: int, z: float = 1.96) -> tuple[float, float, float]:
    """
    Compute (point_rate, lower_bound, upper_bound) using the Wilson score interval.
    Returns (0.0, 0.0, 0.0) when n <= 0.
    """
    if n <= 0:
        return 0.0, 0.0, 0.0
    k_clamped = max(0, min(k, n))
    p = k_clamped / n
    z2 = z * z
    denom = 1.0 + z2 / n
    center = (p + z2 / (2.0 * n)) / denom
    half = (z / denom) * math.sqrt((p * (1.0 - p) / n) + (z2 / (4.0 * n * n)))
    return p, max(0.0, center - half), min(1.0, center + half)


def intervals_overlap(a_low: float, a_high: float, b_low: float, b_high: float) -> bool:
    """Return True when two confidence intervals overlap (difference is within noise)."""
    return max(a_low, b_low) <= min(a_high, b_high)


def summarize_rate(k: int, n: int, verb: str = "Appeared") -> RateSummary:
    """Return plain-language summary with Wilson 95% bounds and minimum-n guard."""
    if n <= 0:
        return RateSummary(
            k=0,
            n=0,
            rate=0.0,
            ci_low=0.0,
            ci_high=0.0,
            enough_data=False,
            runs_needed=MIN_BASELINE_RUNS,
            plain_text=f"Not enough runs yet (need {MIN_BASELINE_RUNS} runs for a baseline).",
        )

    rate, low, high = wilson_interval(k, n)
    enough = n >= MIN_BASELINE_RUNS
    needed = max(0, MIN_BASELINE_RUNS - n)
    low_pct = int(round(low * 100))
    high_pct = int(round(high * 100))

    if not enough:
        plain = (
            f"{verb} in {k} of {n} runs — not enough runs yet "
            f"(need {needed} more for a {MIN_BASELINE_RUNS}-run baseline)."
        )
    else:
        plain = f"{verb} in {k} of {n} runs (about {low_pct}% to {high_pct}%)."

    return RateSummary(
        k=k,
        n=n,
        rate=round(rate, 4),
        ci_low=round(low, 4),
        ci_high=round(high, 4),
        enough_data=enough,
        runs_needed=needed,
        plain_text=plain,
    )
