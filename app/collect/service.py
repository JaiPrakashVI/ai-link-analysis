"""
Privacy-first, cookieless AI referral attribution service.
Stores ONLY daily aggregates (site_key, day, category, landing_path, visits).
Zero cookies, zero localStorage, zero IP addresses, zero raw event logs.
"""

from __future__ import annotations

import json
import re
import secrets
from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import parse_qs, urlparse

REFERRERS_PATH = Path(__file__).with_name("referrers.json")
_REF_DATA: Optional[Dict[str, Any]] = None

_BOT_UA_RE = re.compile(r"(bot|crawler|spider|headless|slurp|curl|wget|python-httpx)", re.I)


def load_referrer_registry() -> Dict[str, Any]:
    global _REF_DATA
    if _REF_DATA is None:
        _REF_DATA = json.loads(REFERRERS_PATH.read_text(encoding="utf-8"))
    return _REF_DATA


def classify_ai_referrer(referrer_url: str = "", utm_source: str = "") -> str:
    """Match document.referrer or utm_source against versioned AI referrer data."""
    utm = (utm_source or "").strip().lower()
    host = ""
    full = (referrer_url or "").strip().lower()
    if full:
        try:
            parsed = urlparse(full if "://" in full else f"https://{full}")
            host = (parsed.hostname or "").removeprefix("www.")
            if not utm and parsed.query:
                qs = parse_qs(parsed.query)
                if "utm_source" in qs and qs["utm_source"]:
                    utm = qs["utm_source"][0].strip().lower()
        except Exception:
            host = ""

    for entry in load_referrer_registry()["referrers"]:
        cat = str(entry["category"])
        hosts = [str(h).lower() for h in entry.get("hosts", [])]
        utms = [str(u).lower() for u in entry.get("utm_sources", [])]
        if utm and any(utm == u or u in utm for u in utms):
            return cat
        if host and any(host == h or host.endswith("." + h) or (f"{host}/chat" == h) for h in hosts):
            return cat
        if full and any(h in full for h in hosts if "/" in h):
            return cat

    return "none"


def sanitize_landing_path(raw_path: str) -> str:
    """Strip query string and fragment so no PII or session tokens are ever stored."""
    p = (raw_path or "/").split("?")[0].split("#")[0].strip()
    if not p.startswith("/"):
        p = "/" + p
    return p[:160]


def is_obvious_bot(user_agent: str = "") -> bool:
    return bool(_BOT_UA_RE.search(user_agent or ""))


@dataclass
class SiteKeyRecord:
    site_key: str
    user_id: str
    domain: str
    allowed_origins: List[str] = field(default_factory=list)
    created_at: str = ""

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


class ReferralCollectorService:
    def __init__(self) -> None:
        self._keys: Dict[str, SiteKeyRecord] = {}
        # (site_key, YYYY-MM-DD, category, landing_path) -> visits int
        self._daily_aggregates: Dict[Tuple[str, str, str, str], int] = {}

    def clear(self) -> None:
        self._keys.clear()
        self._daily_aggregates.clear()

    def create_site_key(self, user_id: str, domain: str, allowed_origins: Optional[List[str]] = None) -> SiteKeyRecord:
        clean_dom = domain.strip().lower().removeprefix("https://").removeprefix("http://").split("/")[0]
        sk = f"cit_{secrets.token_urlsafe(10)}"
        origins = allowed_origins or [f"https://{clean_dom}", f"http://{clean_dom}"]
        rec = SiteKeyRecord(
            site_key=sk,
            user_id=user_id,
            domain=clean_dom,
            allowed_origins=[o.rstrip("/").lower() for o in origins],
            created_at=datetime.now(timezone.utc).isoformat(),
        )
        self._keys[sk] = rec
        return rec

    def list_site_keys(self, user_id: str) -> List[Dict[str, Any]]:
        return [k.to_dict() for k in self._keys.values() if k.user_id == user_id]

    def record_beacon(
        self,
        *,
        site_key: str,
        referrer: str = "",
        utm_source: str = "",
        category_override: str = "",
        landing_path: str = "/",
        origin: str = "",
        user_agent: str = "",
        gpc: bool = False,
        dnt: bool = False,
        day_override: Optional[str] = None,
    ) -> Tuple[bool, str]:
        """Validate site key, origin, privacy signals, and store ONLY daily aggregate count."""
        if gpc or dnt:
            return False, "IGNORED_PRIVACY_SIGNAL"
        if is_obvious_bot(user_agent):
            return False, "IGNORED_BOT"

        rec = self._keys.get(site_key)
        if not rec:
            return False, "INVALID_SITE_KEY"

        if origin and rec.allowed_origins:
            norm_origin = origin.rstrip("/").lower()
            if norm_origin not in rec.allowed_origins and "*" not in rec.allowed_origins:
                return False, "ORIGIN_NOT_ALLOWED"

        valid_cats = {"chatgpt", "perplexity", "gemini", "copilot", "claude", "other-ai", "none"}
        cat = category_override if category_override in valid_cats else classify_ai_referrer(referrer, utm_source)
        path = sanitize_landing_path(landing_path)
        day = day_override or datetime.now(timezone.utc).strftime("%Y-%m-%d")

        key = (site_key, day, cat, path)
        self._daily_aggregates[key] = self._daily_aggregates.get(key, 0) + 1
        return True, cat

    def get_summary(self, user_id: str) -> Dict[str, Any]:
        user_keys = {k.site_key: k for k in self._keys.values() if k.user_id == user_id}
        by_category: Dict[str, int] = {}
        by_day: Dict[str, int] = {}
        by_page: Dict[str, int] = {}
        total_ai_visits = 0

        for (sk, day, cat, path), cnt in self._daily_aggregates.items():
            if sk not in user_keys:
                continue
            by_category[cat] = by_category.get(cat, 0) + cnt
            if cat != "none":
                total_ai_visits += cnt
                by_day[day] = by_day.get(day, 0) + cnt
                by_page[path] = by_page.get(path, 0) + cnt

        return {
            "site_keys": [k.to_dict() for k in user_keys.values()],
            "total_ai_visits": total_ai_visits,
            "by_category": [{"category": k, "visits": v} for k, v in sorted(by_category.items(), key=lambda x: x[1], reverse=True)],
            "by_day": [{"day": k, "ai_visits": v} for k, v in sorted(by_day.items())],
            "top_landing_pages": [{"path": k, "ai_visits": v} for k, v in sorted(by_page.items(), key=lambda x: x[1], reverse=True)[:10]],
            "honesty_note": "At least this many visits: ad-blockers, GPC/DNT privacy settings, and Render free-tier cold starts can hide or drop some visits.",
        }

    def verify_install(self, user_id: str, site_key: Optional[str] = None) -> Dict[str, Any]:
        user_keys = [k for k in self._keys.values() if k.user_id == user_id and (not site_key or k.site_key == site_key)]
        if not user_keys:
            return {"verified": False, "message": "Create a site key first."}
        target_sk = user_keys[0].site_key
        total = sum(v for (sk, _, _, _), v in self._daily_aggregates.items() if sk == target_sk)
        return {
            "verified": total > 0,
            "site_key": target_sk,
            "beacons_received": total,
            "message": f"Received {total} aggregate beacon(s) for {user_keys[0].domain}." if total > 0 else "No beacons recorded yet. Install the snippet and visit your page with ?utm_source=chatgpt.com to verify.",
        }

    def delete_user_data(self, user_id: str) -> int:
        user_keys = {k.site_key for k in self._keys.values() if k.user_id == user_id}
        removed = 0
        for key in [k for k in self._daily_aggregates if k[0] in user_keys]:
            self._daily_aggregates.pop(key, None)
            removed += 1
        return removed


_DEFAULT_COLLECTOR = ReferralCollectorService()


def get_collector_service() -> ReferralCollectorService:
    return _DEFAULT_COLLECTOR
