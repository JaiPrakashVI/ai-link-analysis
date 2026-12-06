"""
Weekly Digest template renderer & idempotent Resend sender.
Plain-text first, accessible HTML without tracking pixels, signed unsubscribe links.
"""

from __future__ import annotations

from typing import Any, Dict, List, Optional

import httpx
from itsdangerous import BadSignature, URLSafeSerializer
from jinja2 import Environment, select_autoescape

_JINJA = Environment(autoescape=select_autoescape(["html", "xml"]))

_TEXT_TEMPLATE = _JINJA.from_string(
    """Citeline Weekly AI Visibility Digest ({{ iso_week }})
====================================================

{% if total_runs < 5 -%}
Not enough runs yet: you have {{ total_runs }} run(s) recorded (need 5 runs for a baseline).
{% else -%}
Mentioned: {{ mentioned_plain }}
Recommended (heuristic): {{ recommended_plain }}
Cited: {{ cited_plain }}
{% endif %}

Top Actions This Week:
{% for act in top_actions -%}
- [{{ act.source }}] {{ act.title }} — {{ act.expected_effect }}
{% else -%}
- Run a free static audit and sample buyer prompts to populate your Top 3 Actions.
{% endfor %}

Quota Status: {{ daily_remaining }} of {{ daily_limit }} hosted daily checks remaining (resets midnight Pacific).
Measured via API; may differ from the consumer ChatGPT/Perplexity apps.

Unsubscribe: {{ unsubscribe_url }}
"""
)

_HTML_TEMPLATE = _JINJA.from_string(
    """<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Citeline Weekly Digest ({{ iso_week }})</title></head>
<body style="font-family:system-ui,-apple-system,sans-serif;background:#F5F2EA;color:#16150F;padding:24px;margin:0;">
  <div style="max-width:600px;margin:0 auto;background:#FBF9F4;border:1px solid #D9D4C7;border-radius:6px;padding:24px;">
    <p style="font-size:11px;text-transform:uppercase;letter-spacing:0.08em;color:#6B675C;margin:0 0 8px;">Citeline Weekly Digest · {{ iso_week }}</p>
    <h1 style="font-size:22px;margin:0 0 16px;">AI Visibility Summary</h1>
    {% if total_runs < 5 %}
      <p style="font-size:14px;line-height:1.5;background:#F5F2EA;padding:12px;border:1px solid #D9D4C7;border-radius:4px;">
        <strong>Not enough runs yet:</strong> {{ total_runs }} run(s) recorded so far (need 5 runs for a baseline).
      </p>
    {% else %}
      <ul style="font-size:14px;line-height:1.6;padding-left:18px;">
        <li><strong>Mentioned:</strong> {{ mentioned_plain }}</li>
        <li><strong>Recommended (heuristic):</strong> {{ recommended_plain }}</li>
        <li><strong>Cited:</strong> {{ cited_plain }}</li>
      </ul>
    {% endif %}
    <h2 style="font-size:16px;margin:20px 0 8px;">Top Actions This Week</h2>
    <ol style="font-size:13px;line-height:1.6;padding-left:18px;">
      {% for act in top_actions %}
        <li><strong>{{ act.title }}</strong><br><span style="color:#6B675C;">{{ act.expected_effect }}</span></li>
      {% endfor %}
    </ol>
    <p style="font-size:12px;color:#6B675C;border-top:1px solid #D9D4C7;padding-top:12px;margin-top:20px;">
      Quota: {{ daily_remaining }}/{{ daily_limit }} hosted daily checks remaining (resets midnight Pacific).<br>
      Measured via API; may differ from the consumer ChatGPT/Perplexity apps.<br>
      <a href="{{ unsubscribe_url }}" style="color:#B3310E;">Unsubscribe from weekly digests</a>
    </p>
  </div>
</body>
</html>
"""
)


def make_unsubscribe_token(user_id: str, secret: str) -> str:
    ser = URLSafeSerializer(secret or "citeline-dev-digest-secret", salt="digest-unsub")
    return ser.dumps({"uid": user_id})


def verify_unsubscribe_token(token: str, secret: str) -> Optional[str]:
    ser = URLSafeSerializer(secret or "citeline-dev-digest-secret", salt="digest-unsub")
    try:
        data = ser.loads(token)
        return str(data["uid"]) if isinstance(data, dict) and "uid" in data else None
    except BadSignature:
        return None


def render_digest_bodies(
    *,
    iso_week: str,
    overview: Dict[str, Any],
    quota: Dict[str, Any],
    unsubscribe_url: str,
) -> Dict[str, str]:
    ctx = {
        "iso_week": iso_week,
        "total_runs": int(overview.get("total_runs", 0)),
        "mentioned_plain": overview.get("mentioned", {}).get("plain_text", "—"),
        "recommended_plain": overview.get("recommended", {}).get("plain_text", "—"),
        "cited_plain": overview.get("cited", {}).get("plain_text", "Not measured on hosted free runs."),
        "top_actions": overview.get("top_actions", [])[:3],
        "daily_remaining": quota.get("daily_remaining", 10),
        "daily_limit": quota.get("daily_limit", 10),
        "unsubscribe_url": unsubscribe_url,
    }
    text_body = _TEXT_TEMPLATE.render(**ctx)
    html_body = _HTML_TEMPLATE.render(**ctx)
    return {
        "subject": f"Citeline Weekly Digest ({iso_week})",
        "text": text_body,
        "html": html_body,
    }


async def send_via_resend(
    *,
    resend_api_key: str,
    from_addr: str,
    to_email: str,
    subject: str,
    text: str,
    html: str,
    transport: Optional[httpx.AsyncBaseTransport] = None,
) -> Dict[str, Any]:
    async with httpx.AsyncClient(timeout=10.0, transport=transport) as client:
        resp = await client.post(
            "https://api.resend.com/emails",
            headers={
                "Authorization": f"Bearer {resend_api_key}",
                "Content-Type": "application/json",
            },
            json={
                "from": from_addr,
                "to": [to_email],
                "subject": subject,
                "text": text,
                "html": html,
            },
        )
    if resp.status_code >= 400:
        raise RuntimeError(f"Resend returned HTTP {resp.status_code}: {resp.text[:160]}")
    return resp.json()
