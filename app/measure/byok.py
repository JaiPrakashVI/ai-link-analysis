"""
AES-256-GCM encryption for BYOK (Bring-Your-Own-Key) secrets.
Keys are encrypted at rest, never logged, and never returned in plaintext by any API.
"""

from __future__ import annotations

import base64
import hashlib
import os
from typing import Optional

from cryptography.hazmat.primitives.ciphers.aead import AESGCM


def _derive_key_bytes(raw_secret: str) -> bytes:
    """Derive a 32-byte AES-256 key from base64 or passphrase env secret."""
    if not raw_secret:
        raise ValueError("BYOK_ENCRYPTION_KEY is not configured.")
    try:
        decoded = base64.urlsafe_b64decode(raw_secret.encode("utf-8"))
        if len(decoded) == 32:
            return decoded
    except Exception:
        pass
    return hashlib.sha256(raw_secret.encode("utf-8")).digest()


def encrypt_api_key(plaintext_key: str, encryption_secret: str) -> str:
    """Encrypt a user's API key using AES-256-GCM with a random 12-byte nonce."""
    if not plaintext_key or not plaintext_key.strip():
        raise ValueError("API key cannot be empty.")
    key_bytes = _derive_key_bytes(encryption_secret)
    nonce = os.urandom(12)
    aesgcm = AESGCM(key_bytes)
    ct = aesgcm.encrypt(nonce, plaintext_key.strip().encode("utf-8"), None)
    return base64.urlsafe_b64encode(nonce + ct).decode("ascii")


def decrypt_api_key(encrypted_blob: str, encryption_secret: str) -> str:
    """Decrypt an AES-256-GCM encrypted API key."""
    key_bytes = _derive_key_bytes(encryption_secret)
    raw = base64.urlsafe_b64decode(encrypted_blob.encode("ascii"))
    nonce, ct = raw[:12], raw[12:]
    aesgcm = AESGCM(key_bytes)
    return aesgcm.decrypt(nonce, ct, None).decode("utf-8")


def mask_api_key(plaintext_key: str) -> str:
    """Return safe last-4 hint for UI display (never full key)."""
    s = (plaintext_key or "").strip()
    if len(s) <= 4:
        return "****"
    return f"****{s[-4:]}"
