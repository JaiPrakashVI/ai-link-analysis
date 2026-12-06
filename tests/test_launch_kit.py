"""Tests for Prompt 5: Share snapshots, Exports, Weekly Digest, Data Rights, Security Headers, JWT & Watchdog."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

import httpx
import jwt
import pytest
import respx
from fastapi.testclient import TestClient

from app.collect.service import get_collector_service
from app.config import get_settings
from app.insight.service import get_insight_service
from app.jobs.runner import get_measurement_service
from app.launch.service import get_launch_service
from app.main import app

TEST_SECRET = "test-secret-key-at-least-32-bytes-long!"
USER_A = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"
USER_B = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb"


def _auth_header(uid: str = USER_A, email: str = "a@citeline.test") -> dict[str, str]:
    settings = get_settings()
    settings.SUPABASE_JWT_SECRET = TEST_SECRET
    token = jwt.encode(
        {"sub": uid, "aud": "authenticated", "email": email, "exp": datetime.now(timezone.utc) + timedelta(hours=1)},
        TEST_SECRET,
        algorithm="HS256",
    )
    return {"Authorization": f"Bearer {token}"}


@pytest.mark.asyncio
async def test_share_snapshot_freeze_hide_expire_revoke_and_exports():
    meas = get_measurement_service()
    ins = get_insight_service()
    launch = get_launch_service()
    await meas.clear()
    ins.clear()
    launch.clear()

    await meas.create_prompt(
        user_id=USER_A,
        domain="acmenotes.example",
        brand_name="Acme Notes",
        prompt_text="Public buyer question?",
        competitors=["SecretCompetitor"],
        is_private=False,
    )
    await meas.create_prompt(
        user_id=USER_A,
        domain="acmenotes.example",
        brand_name="Acme Notes",
        prompt_text="Private internal prompt?",
        is_private=True,
    )

    client = TestClient(app)
    headers_a = _auth_header(USER_A)
    headers_b = _auth_header(USER_B)

    # Create frozen share hiding competitors & private prompts
    create_resp = client.post(
        "/api/shares",
        headers=headers_a,
        json={"title": "Q4 Share", "expires_in_days": 7, "hide_competitors": True, "hide_private_prompts": True},
    )
    assert create_resp.status_code == 200
    token = create_resp.json()["token"]

    # Mutate data AFTER share creation -> snapshot must stay frozen
    await meas.create_prompt(
        user_id=USER_A,
        domain="acmenotes.example",
        brand_name="Acme Notes",
        prompt_text="Added after snapshot?",
        is_private=False,
    )

    pub_resp = client.get(f"/api/s/{token}")
    assert pub_resp.status_code == 200
    pub_data = pub_resp.json()
    assert "view_count" not in pub_data
    prompt_texts = [p["prompt_text"] for p in pub_data["snapshot"]["prompts"]]
    assert "Public buyer question?" in prompt_texts
    assert "Private internal prompt?" not in prompt_texts
    assert "Added after snapshot?" not in prompt_texts
    assert pub_data["snapshot"]["overview"]["competitors"] == []

    # Owner sees incremented view_count
    list_a = client.get("/api/shares", headers=headers_a).json()["items"]
    assert list_a[0]["view_count"] == 1

    # Expired link returns 410
    rec = launch._shares[token]
    rec.expires_at = (datetime.now(timezone.utc) - timedelta(minutes=5)).isoformat()
    assert client.get(f"/api/s/{token}").status_code == 410
    rec.expires_at = None

    # User B cannot revoke User A's share
    assert client.delete(f"/api/shares/{token}", headers=headers_b).status_code == 404
    # User A revokes -> returns 404 publicly
    assert client.delete(f"/api/shares/{token}", headers=headers_a).status_code == 200
    assert client.get(f"/api/s/{token}").status_code == 404

    # JSON & CSV exports
    exp_json = client.get("/api/export/json", headers=headers_a)
    assert exp_json.status_code == 200 and exp_json.json()["user_id"] == USER_A
    exp_csv = client.get("/api/export/csv?kind=prompts", headers=headers_a)
    assert exp_csv.status_code == 200 and "Public buyer question?" in exp_csv.text


@pytest.mark.asyncio
async def test_weekly_digest_opt_in_idempotency_signed_unsubscribe_and_no_pixels():
    launch = get_launch_service()
    launch.clear()
    settings = get_settings()
    settings.DIGEST_SIGNING_SECRET = TEST_SECRET
    settings.EMAIL_ENABLED = True
    settings.RESEND_API_KEY = "re_test_key"

    client = TestClient(app)
    headers = _auth_header(USER_A, "founder@citeline.test")

    # Preview contains plain-text and HTML without any tracking pixels (<img)
    prev = client.get("/api/digest/preview", headers=headers).json()
    assert "Not enough runs yet" in prev["text"]
    assert "<img" not in prev["html"].lower()

    # Without opt-in, send returns NOT_OPTED_IN
    s1 = client.post("/api/digest/send-weekly", headers=headers).json()
    assert s1 == {"sent": False, "reason": "NOT_OPTED_IN"}

    # Opt in and send via mocked Resend
    client.put("/api/digest/preferences", headers=headers, json={"email": "founder@citeline.test", "opt_in": True})
    with respx.mock:
        respx.post("https://api.resend.com/emails").mock(return_value=httpx.Response(200, json={"id": "msg_1"}))
        s2 = client.post("/api/digest/send-weekly", headers=headers).json()
        assert s2["sent"] is True

        # Second call same ISO week is idempotent
        s3 = client.post("/api/digest/send-weekly", headers=headers).json()
        assert s3 == {"sent": False, "reason": "ALREADY_SENT_THIS_WEEK"}

    # Tampered unsubscribe rejected; real unsubscribe succeeds
    assert client.get("/api/digest/unsubscribe?token=bad.token").status_code == 400
    unsub_path = [line.split("Unsubscribe: ")[1] for line in prev["text"].splitlines() if line.startswith("Unsubscribe: ")][0]
    assert client.get(unsub_path).json()["unsubscribed"] is True
    assert client.get("/api/digest/preferences", headers=headers).json()["opt_in"] is False

    settings.EMAIL_ENABLED = False
    settings.RESEND_API_KEY = ""


@pytest.mark.asyncio
async def test_account_deletion_removes_all_owned_data():
    meas = get_measurement_service()
    ins = get_insight_service()
    col = get_collector_service()
    launch = get_launch_service()
    await meas.clear()
    ins.clear()
    col.clear()
    launch.clear()

    client = TestClient(app)
    headers = _auth_header(USER_A)

    p = await meas.create_prompt(user_id=USER_A, domain="d.example", brand_name="D", prompt_text="Best tool?")
    await ins.add_pasted_answer(user_id=USER_A, prompt_id=p.id, app_name="ChatGPT", observed_date="2026-12-06", answer_text="Try D.", cited_urls=[])
    col.create_site_key(USER_A, "d.example")
    await launch.create_share_snapshot(user_id=USER_A, title="S1")

    # Wrong confirm_text rejected
    bad_del = client.request("DELETE", "/api/account", headers=headers, json={"confirm_text": "nope"})
    assert bad_del.status_code == 400

    # Confirmed deletion wipes all owned stores
    ok_del = client.request("DELETE", "/api/account", headers=headers, json={"confirm_text": "DELETE MY ACCOUNT"})
    assert ok_del.status_code == 200
    counts = ok_del.json()["counts"]
    assert counts["measurement_prompts"] == 1
    assert counts["share_snapshots"] == 1
    assert counts["site_keys"] == 1

    # Verify zero leftover data
    assert await meas.repo.list_prompts(USER_A) == []
    assert ins.list_pasted_answers(USER_A) == []
    assert launch.list_user_shares(USER_A) == []
    assert col.list_site_keys(USER_A) == []


def test_security_headers_jwt_edge_cases_cors_kill_switches_and_watchdog():
    client = TestClient(app)
    settings = get_settings()
    settings.SUPABASE_JWT_SECRET = TEST_SECRET
    settings.ADMIN_USER_ID = USER_A

    # 1. Security headers on API responses
    health = client.get("/health")
    assert health.headers["x-content-type-options"] == "nosniff"
    assert health.headers["x-frame-options"] == "DENY"
    assert health.headers["referrer-policy"] == "strict-origin-when-cross-origin"

    # 2. Strict CORS allowlist blocks untrusted origin
    evil_preflight = client.options(
        "/api/status",
        headers={"Origin": "https://evil.example", "Access-Control-Request-Method": "GET"},
    )
    assert evil_preflight.headers.get("access-control-allow-origin") != "https://evil.example"

    # 3. JWT alg=none rejected
    none_tok = jwt.encode({"sub": USER_A, "aud": "authenticated"}, "", algorithm="none")
    assert client.get("/me", headers={"Authorization": f"Bearer {none_tok}"}).status_code == 401

    # 4. Expired JWT rejected
    exp_tok = jwt.encode(
        {"sub": USER_A, "aud": "authenticated", "exp": datetime.now(timezone.utc) - timedelta(minutes=1)},
        TEST_SECRET,
        algorithm="HS256",
    )
    assert client.get("/me", headers={"Authorization": f"Bearer {exp_tok}"}).status_code == 401

    # 5. Watchdog restricted strictly to ADMIN_USER_ID
    assert client.get("/api/admin/watchdog", headers=_auth_header(USER_B)).status_code == 403
    wd = client.get("/api/admin/watchdog", headers=_auth_header(USER_A))
    assert wd.status_code == 200 and "supabase_free_limit_mb" in wd.json()

    # 6. Audit kill switch & blocklist
    settings.KILL_SWITCH_AUDIT = True
    assert client.post("/api/audit", json={"url": "https://example.com"}).status_code == 503
    settings.KILL_SWITCH_AUDIT = False

    settings.BLOCKLIST_DOMAINS = "blocked.example"
    assert client.post("/api/audit", json={"url": "https://blocked.example/"}).status_code == 403
    settings.BLOCKLIST_DOMAINS = ""
