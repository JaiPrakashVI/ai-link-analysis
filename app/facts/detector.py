"""
Deterministic Wrong-Facts Detector using rapidfuzz + structured rule matching.
Compares user-maintained Fact Sheets against brand-mentioning sentences in
api-grounded, model-knowledge, and user-pasted answers.
"""

from __future__ import annotations

import re
import secrets
from dataclasses import asdict, dataclass
from typing import Any, Dict, List, Optional

from rapidfuzz import fuzz

_YEAR_RE = re.compile(r"\b(19\d{2}|20[0-3]\d)\b")
_PRICE_RE = re.compile(r"(?:\$|€|£|₹)\s?\d+(?:[.,]\d+)?(?:\s*/\s*(?:mo|month|yr|year|seat))?", re.I)
_NEGATION_RE = re.compile(r"\b(not|never|no longer|doesn't|does not|isn't|is not|without|no)\b", re.I)


@dataclass
class FactFinding:
    id: str
    source_ref: str
    provenance: str
    finding_class: str  # possible_contradiction | unverified_claim | matches
    quote: str
    conflicting_fact: str
    guidance: str
    status: str = "open"  # open | confirmed | dismissed

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


def _split_sentences(text: str) -> List[str]:
    return [s.strip() for s in re.split(r"(?<=[.!?])\s+|\n+", text or "") if s.strip()]


def detect_fact_findings(
    *,
    fact_sheet: Dict[str, Any],
    answers: List[Dict[str, Any]],
) -> List[FactFinding]:
    """
    Compare brand-mentioning sentences against the user's fact sheet:
    - claims_never_make: if sentence mentions a forbidden claim without negation -> possible_contradiction
    - founding_year: if sentence mentions founding/launched + a different year -> possible_contradiction
    - pricing_summary / free status: if sentence states contradictory price -> possible_contradiction
    - matching facts -> matches; unverified numbers/claims -> unverified_claim
    """
    brand = str(fact_sheet.get("brand_name", "")).strip()
    if not brand:
        return []
    brand_re = re.compile(r"\b" + re.escape(brand) + r"\b", re.I)

    founding_year = str(fact_sheet.get("founding_year", "")).strip()
    pricing_summary = str(fact_sheet.get("pricing_summary", "")).strip()
    location = str(fact_sheet.get("location", "")).strip()
    never_claims = [str(c).strip() for c in fact_sheet.get("claims_never_make", []) if str(c).strip()]

    findings: List[FactFinding] = []
    official_guidance = (
        "Publish or clarify this fact on your homepage, About page, and Organization JSON-LD, "
        "and update official profiles you own. Never edit third-party wikis deceptively."
    )

    for row in answers:
        text = str(row.get("answer_text", ""))
        provenance = str(row.get("provenance", "model-knowledge"))
        source_ref = str(row.get("source_ref", "run"))

        for sent in _split_sentences(text):
            if not brand_re.search(sent):
                continue

            matched_issue = False

            # 1. Forbidden claims ("claims we never make")
            for bad_claim in never_claims:
                score = fuzz.partial_ratio(bad_claim.lower(), sent.lower())
                if score >= 82 and not _NEGATION_RE.search(sent):
                    findings.append(
                        FactFinding(
                            id=secrets.token_urlsafe(6),
                            source_ref=source_ref,
                            provenance=provenance,
                            finding_class="possible_contradiction",
                            quote=sent[:260],
                            conflicting_fact=f"Claims never made: '{bad_claim}'",
                            guidance=official_guidance,
                        )
                    )
                    matched_issue = True
                    break
            if matched_issue:
                continue

            # 2. Founding year mismatch
            if founding_year and any(k in sent.lower() for k in ("founded", "launched", "started", "since")):
                years = _YEAR_RE.findall(sent)
                if years and founding_year not in years:
                    findings.append(
                        FactFinding(
                            id=secrets.token_urlsafe(6),
                            source_ref=source_ref,
                            provenance=provenance,
                            finding_class="possible_contradiction",
                            quote=sent[:260],
                            conflicting_fact=f"Fact sheet founding_year={founding_year} (answer said {', '.join(years)})",
                            guidance=official_guidance,
                        )
                    )
                    continue
                elif years and founding_year in years:
                    findings.append(
                        FactFinding(
                            id=secrets.token_urlsafe(6),
                            source_ref=source_ref,
                            provenance=provenance,
                            finding_class="matches",
                            quote=sent[:260],
                            conflicting_fact=f"Matches founding_year={founding_year}",
                            guidance="No correction needed.",
                        )
                    )
                    continue

            # 3. Pricing contradiction check (e.g., Fact sheet says "Free", answer says "$99/mo")
            if pricing_summary:
                prices_in_sent = _PRICE_RE.findall(sent)
                prices_in_fact = _PRICE_RE.findall(pricing_summary)
                is_free_fact = "free" in pricing_summary.lower() and not prices_in_fact
                if prices_in_sent:
                    if is_free_fact or (prices_in_fact and not any(p in pricing_summary for p in prices_in_sent)):
                        findings.append(
                            FactFinding(
                                id=secrets.token_urlsafe(6),
                                source_ref=source_ref,
                                provenance=provenance,
                                finding_class="possible_contradiction",
                                quote=sent[:260],
                                conflicting_fact=f"Fact sheet pricing='{pricing_summary}' vs answer '{', '.join(prices_in_sent)}'",
                                guidance=official_guidance,
                            )
                        )
                        continue
                    else:
                        findings.append(
                            FactFinding(
                                id=secrets.token_urlsafe(6),
                                source_ref=source_ref,
                                provenance=provenance,
                                finding_class="matches",
                                quote=sent[:260],
                                conflicting_fact=f"Matches pricing='{pricing_summary}'",
                                guidance="No correction needed.",
                            )
                        )
                        continue

            # 4. Location match / unverified fallback
            if location and fuzz.partial_ratio(location.lower(), sent.lower()) >= 85:
                findings.append(
                    FactFinding(
                        id=secrets.token_urlsafe(6),
                        source_ref=source_ref,
                        provenance=provenance,
                        finding_class="matches",
                        quote=sent[:260],
                        conflicting_fact=f"Matches location='{location}'",
                        guidance="No correction needed.",
                    )
                )
            elif _PRICE_RE.search(sent) or _YEAR_RE.search(sent):
                findings.append(
                    FactFinding(
                        id=secrets.token_urlsafe(6),
                        source_ref=source_ref,
                        provenance=provenance,
                        finding_class="unverified_claim",
                        quote=sent[:260],
                        conflicting_fact="Contains numeric/date claim not covered in your fact sheet.",
                        guidance="Add this fact to your fact sheet to track future contradictions.",
                    )
                )

    return findings
