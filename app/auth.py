"""Supabase JWT verification dependency for FastAPI routes."""

from functools import lru_cache
from typing import Optional
import jwt
from jwt import PyJWKClient
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel

from app.config import get_settings

bearer_scheme = HTTPBearer(auto_error=False)


class AuthenticatedUser(BaseModel):
    """Verified Supabase user extracted from JWT claims."""

    id: str
    email: Optional[str] = None
    role: str = "authenticated"


@lru_cache()
def _get_jwk_client(jwks_url: str) -> PyJWKClient:
    return PyJWKClient(jwks_url)


def _decode_supabase_jwt(token: str) -> dict:
    settings = get_settings()
    unverified_header = jwt.get_unverified_header(token)
    alg = unverified_header.get("alg", "")
    if alg not in ("HS256", "RS256", "ES256"):
        raise jwt.InvalidAlgorithmError(f"Unsupported or disallowed JWT algorithm: {alg!r}")

    if alg == "HS256":
        if not settings.SUPABASE_JWT_SECRET:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="SUPABASE_JWT_SECRET is not configured on the server.",
            )
        payload = jwt.decode(
            token,
            settings.SUPABASE_JWT_SECRET,
            algorithms=["HS256"],
            audience="authenticated",
            options={"require": ["sub", "aud"]},
        )
    else:
        if not settings.SUPABASE_URL:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="SUPABASE_URL is not configured for asymmetric JWT verification.",
            )
        jwks_url = f"{settings.SUPABASE_URL.rstrip('/')}/auth/v1/.well-known/jwks.json"
        signing_key = _get_jwk_client(jwks_url).get_signing_key_from_jwt(token)
        payload = jwt.decode(
            token,
            signing_key.key,
            algorithms=["RS256", "ES256"],
            audience="authenticated",
            options={"require": ["sub", "aud"]},
        )

    if settings.SUPABASE_URL and "iss" in payload:
        expected_iss = f"{settings.SUPABASE_URL.rstrip('/')}/auth/v1"
        if payload.get("iss") != expected_iss:
            raise jwt.InvalidIssuerError("JWT issuer does not match configured Supabase project.")
    return payload


async def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
) -> AuthenticatedUser:
    """Verify Supabase Bearer JWT and return the authenticated user."""
    if credentials is None or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing bearer authentication token.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        payload = _decode_supabase_jwt(credentials.credentials)
    except HTTPException:
        raise
    except jwt.PyJWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid or expired authentication token: {exc}",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc

    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token missing subject (sub) claim.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return AuthenticatedUser(
        id=str(user_id),
        email=payload.get("email"),
        role=payload.get("role", "authenticated"),
    )
