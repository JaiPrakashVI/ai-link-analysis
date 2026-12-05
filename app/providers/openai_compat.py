"""
OpenAI-compatible chat completions adapter (for BYOK: OpenAI, Groq, OpenRouter, etc.).
Uses plain httpx (no vendor SDK) with /models discovery and error taxonomy mapping.
"""

from __future__ import annotations

import time
from typing import List, Optional

import httpx

from app.providers.base import (
    CitationItem,
    DiscoveredModel,
    ProviderError,
    ProviderErrorCode,
    ProviderResult,
    RunOptions,
)


class OpenAICompatibleAdapter:
    provider_name = "openai_compatible"

    def __init__(
        self,
        api_key: str,
        base_url: str = "https://api.openai.com/v1",
        *,
        transport: Optional[httpx.AsyncBaseTransport] = None,
    ) -> None:
        self.api_key = api_key
        self.base_url = base_url.rstrip("/")
        self.transport = transport

    def _headers(self) -> dict[str, str]:
        return {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }

    async def list_models(self, force_refresh: bool = False) -> List[DiscoveredModel]:
        async with httpx.AsyncClient(timeout=12.0, transport=self.transport) as client:
            resp = await client.get(f"{self.base_url}/models", headers=self._headers())
        if resp.status_code in (401, 403):
            raise ProviderError(ProviderErrorCode.AUTH, "API key was rejected by provider.")
        if resp.status_code == 429:
            raise ProviderError(ProviderErrorCode.RPM_LIMIT, "Rate limited while listing models.")
        if resp.status_code >= 500:
            raise ProviderError(ProviderErrorCode.TRANSIENT, f"Provider returned HTTP {resp.status_code}.")

        data = resp.json()
        models: List[DiscoveredModel] = []
        for item in data.get("data", []):
            mid = str(item.get("id", ""))
            if not mid:
                continue
            tier = "fast" if any(t in mid.lower() for t in ("mini", "nano", "fast", "8b", "flash")) else "strong"
            models.append(DiscoveredModel(id=mid, display_name=mid, tier=tier))
        return models

    async def run(self, prompt: str, options: RunOptions) -> ProviderResult:
        model_id = options.model_id
        if not model_id:
            discovered = await self.list_models()
            if not discovered:
                raise ProviderError(ProviderErrorCode.MODEL_NOT_FOUND, "No models available for this key.")
            model_id = discovered[0].id

        body = {
            "model": model_id,
            "messages": [{"role": "user", "content": prompt}],
            "temperature": options.temperature,
            "max_tokens": options.max_output_tokens,
        }
        t0 = time.perf_counter()
        async with httpx.AsyncClient(timeout=20.0, transport=self.transport) as client:
            resp = await client.post(f"{self.base_url}/chat/completions", headers=self._headers(), json=body)
        latency_ms = int((time.perf_counter() - t0) * 1000)

        if resp.status_code in (401, 403):
            raise ProviderError(ProviderErrorCode.AUTH, "API key unauthorized.")
        if resp.status_code == 404:
            raise ProviderError(ProviderErrorCode.MODEL_NOT_FOUND, f"Model '{model_id}' not found.")
        if resp.status_code == 429:
            lower = (resp.text or "").lower()
            if "insufficient_quota" in lower or "daily" in lower:
                raise ProviderError(ProviderErrorCode.DAILY_LIMIT, "Provider quota exhausted.")
            raise ProviderError(ProviderErrorCode.RPM_LIMIT, "Provider rate limit reached.")
        if resp.status_code >= 500:
            raise ProviderError(ProviderErrorCode.TRANSIENT, f"Provider upstream HTTP {resp.status_code}.")

        payload = resp.json()
        choice = (payload.get("choices") or [{}])[0]
        text = str(choice.get("message", {}).get("content", "")).strip()
        citations = [
            CitationItem(url=str(u))
            for u in payload.get("citations", [])
            if isinstance(u, str) and u.startswith("http")
        ]
        return ProviderResult(
            text=text,
            citations=citations,
            model_id=model_id,
            grounded=len(citations) > 0,
            usage=payload.get("usage", {}),
            latency_ms=latency_ms,
        )
