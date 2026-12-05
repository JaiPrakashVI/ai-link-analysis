"""Tests for Supabase JWT authentication dependency and /me endpoint."""

from datetime import datetime, timedelta, timezone
import jwt
from fastapi.testclient import TestClient

from app.main import app
from app.config import get_settings

client = TestClient(app)


def test_me_requires_bearer_token():
    res = client.get("/me")
    assert res.status_code == 401


def test_me_rejects_invalid_token(monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "SUPABASE_JWT_SECRET", "test-secret-for-unit-tests-only-32bytes")

    res = client.get("/me", headers={"Authorization": "Bearer not.a.valid.jwt"})
    assert res.status_code == 401


def test_me_accepts_valid_supabase_jwt(monkeypatch):
    secret = "test-secret-for-unit-tests-only-32bytes"
    settings = get_settings()
    monkeypatch.setattr(settings, "SUPABASE_JWT_SECRET", secret)

    token = jwt.encode(
        {
            "sub": "user-123",
            "email": "founder@example.com",
            "role": "authenticated",
            "aud": "authenticated",
            "exp": datetime.now(timezone.utc) + timedelta(minutes=15),
        },
        secret,
        algorithm="HS256",
    )

    res = client.get("/me", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200
    body = res.json()
    assert body["id"] == "user-123"
    assert body["email"] == "founder@example.com"
    assert body["role"] == "authenticated"
