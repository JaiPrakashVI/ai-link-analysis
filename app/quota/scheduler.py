"""
Quota-aware scheduler:
- Token bucket per (provider, model_id) for RPM
- Daily RPD counter per (provider, model_id) resetting at midnight America/Los_Angeles (DST-aware)
- Per-user daily and weekly allowances for fair sharing
"""

from __future__ import annotations

import time
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from typing import Dict, Optional, Tuple
from zoneinfo import ZoneInfo

PACIFIC_TZ = ZoneInfo("America/Los_Angeles")


def pacific_day_key(now: Optional[datetime] = None) -> str:
    """Return YYYY-MM-DD in America/Los_Angeles (handles PST/PDT transitions)."""
    dt = now or datetime.now(timezone.utc)
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(PACIFIC_TZ).strftime("%Y-%m-%d")


def pacific_week_key(now: Optional[datetime] = None) -> str:
    dt = now or datetime.now(timezone.utc)
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    pt = dt.astimezone(PACIFIC_TZ)
    year, week, _ = pt.isocalendar()
    return f"{year}-W{week:02d}"


def next_pacific_midnight_utc(now: Optional[datetime] = None) -> datetime:
    """Compute the exact UTC timestamp of the next midnight in America/Los_Angeles."""
    dt = now or datetime.now(timezone.utc)
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    pt = dt.astimezone(PACIFIC_TZ)
    next_day = (pt + timedelta(days=1)).date()
    next_midnight_pt = datetime(next_day.year, next_day.month, next_day.day, 0, 0, 0, tzinfo=PACIFIC_TZ)
    return next_midnight_pt.astimezone(timezone.utc)


@dataclass
class TokenBucket:
    capacity: float
    refill_per_sec: float
    tokens: float
    last_refill: float

    def consume(self, amount: float = 1.0, now_mono: Optional[float] = None) -> bool:
        now = now_mono if now_mono is not None else time.monotonic()
        elapsed = max(0.0, now - self.last_refill)
        self.tokens = min(self.capacity, self.tokens + elapsed * self.refill_per_sec)
        self.last_refill = now
        if self.tokens >= amount:
            self.tokens -= amount
            return True
        return False


class QuotaManager:
    """Tracks RPM token buckets, daily RPD per model, and per-user fair-share allowances."""

    def __init__(
        self,
        *,
        hosted_daily_limit: int = 250,
        hosted_rpm_limit: int = 15,
        user_daily_limit: int = 10,
        user_weekly_limit: int = 25,
    ) -> None:
        self.hosted_daily_limit = hosted_daily_limit
        self.hosted_rpm_limit = hosted_rpm_limit
        self.user_daily_limit = user_daily_limit
        self.user_weekly_limit = user_weekly_limit

        self._rpm_buckets: Dict[Tuple[str, str], TokenBucket] = {}
        self._model_daily_counts: Dict[Tuple[str, str, str], int] = {}
        self._model_exhausted_day: Dict[Tuple[str, str], str] = {}
        self._user_daily_counts: Dict[Tuple[str, str], int] = {}
        self._user_weekly_counts: Dict[Tuple[str, str], int] = {}

    def clear(self) -> None:
        self._rpm_buckets.clear()
        self._model_daily_counts.clear()
        self._model_exhausted_day.clear()
        self._user_daily_counts.clear()
        self._user_weekly_counts.clear()

    def is_model_exhausted(self, provider: str, model_id: str, now: Optional[datetime] = None) -> bool:
        day = pacific_day_key(now)
        if self._model_exhausted_day.get((provider, model_id)) == day:
            return True
        used = self._model_daily_counts.get((provider, model_id, day), 0)
        return used >= self.hosted_daily_limit

    def mark_model_exhausted(self, provider: str, model_id: str, now: Optional[datetime] = None) -> None:
        day = pacific_day_key(now)
        self._model_exhausted_day[(provider, model_id)] = day

    def try_consume_rpm(self, provider: str, model_id: str, now_mono: Optional[float] = None) -> bool:
        key = (provider, model_id)
        bucket = self._rpm_buckets.get(key)
        if bucket is None:
            cap = float(max(1, self.hosted_rpm_limit))
            bucket = TokenBucket(
                capacity=cap,
                refill_per_sec=cap / 60.0,
                tokens=cap,
                last_refill=now_mono if now_mono is not None else time.monotonic(),
            )
            self._rpm_buckets[key] = bucket
        return bucket.consume(1.0, now_mono=now_mono)

    def can_user_run_hosted(self, user_id: str, now: Optional[datetime] = None) -> Tuple[bool, str]:
        day = pacific_day_key(now)
        week = pacific_week_key(now)
        d_used = self._user_daily_counts.get((user_id, day), 0)
        if d_used >= self.user_daily_limit:
            return False, f"Daily hosted limit reached ({self.user_daily_limit}/day). Resets at midnight Pacific."
        w_used = self._user_weekly_counts.get((user_id, week), 0)
        if w_used >= self.user_weekly_limit:
            return False, f"Weekly hosted limit reached ({self.user_weekly_limit}/week). Add a BYO key to continue."
        return True, ""

    def record_hosted_call(
        self,
        user_id: str,
        provider: str,
        model_id: str,
        now: Optional[datetime] = None,
    ) -> None:
        day = pacific_day_key(now)
        week = pacific_week_key(now)
        mkey = (provider, model_id, day)
        self._model_daily_counts[mkey] = self._model_daily_counts.get(mkey, 0) + 1
        self._user_daily_counts[(user_id, day)] = self._user_daily_counts.get((user_id, day), 0) + 1
        self._user_weekly_counts[(user_id, week)] = self._user_weekly_counts.get((user_id, week), 0) + 1

    def get_user_quota_status(
        self,
        user_id: str,
        *,
        byok_active: bool = False,
        now: Optional[datetime] = None,
    ) -> Dict[str, object]:
        day = pacific_day_key(now)
        week = pacific_week_key(now)
        d_used = self._user_daily_counts.get((user_id, day), 0)
        w_used = self._user_weekly_counts.get((user_id, week), 0)
        reset_utc = next_pacific_midnight_utc(now)
        reset_pt = reset_utc.astimezone(PACIFIC_TZ)

        global_used = sum(
            v for (_, _, d), v in self._model_daily_counts.items() if d == day
        )

        return {
            "user_id": user_id,
            "daily_used": d_used,
            "daily_limit": self.user_daily_limit,
            "daily_remaining": max(0, self.user_daily_limit - d_used),
            "weekly_used": w_used,
            "weekly_limit": self.user_weekly_limit,
            "weekly_remaining": max(0, self.user_weekly_limit - w_used),
            "global_daily_used": global_used,
            "global_daily_limit": self.hosted_daily_limit,
            "global_daily_remaining": max(0, self.hosted_daily_limit - global_used),
            "resets_at_utc": reset_utc.isoformat(),
            "resets_at_pacific": reset_pt.strftime("%Y-%m-%d %H:%M %Z"),
            "byok_active": byok_active,
        }
