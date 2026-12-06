"""
Gemini API adapter with dynamic model discovery, RPM/RPD error classification,
MODEL_NOT_FOUND fallback, and explicit free-tier grounding boundaries.
"""

from __future__ import annotations

import time
from typing import Any, Dict, List, Optional

import httpx
from tenacity import AsyncRetrying, retry_if_exception, stop_after_attempt, wait_exponential

from app.providers.base import (
    CitationItem,
    DiscoveredModel,
    ModelTier,
    ProviderError,
    ProviderErrorCode,
    ProviderResult,
    RunOptions,
)

GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta"


def classify_gemini_model_tier(model_id: str, display_name: str = "") -> ModelTier:
    """Classify discovered Gemini models into fast vs strong tiers from metadata."""
    hay = f"{model_id} {display_name}".lower()
    if any(tok in hay for tok in ("lite", "flash", "nano", "mini", "8b")):
        return "fast"
    return "strong"


def _is_retryable_error(exc: BaseException) -> bool:
    return isinstance(exc, ProviderError) and exc.code in (
        ProviderErrorCode.RPM_LIMIT,
        ProviderErrorCode.TRANSIENT,
    )


class GeminiAdapter:
    provider_name = "gemini"

    def __init__(
        self,
        api_key: str,
        *,
        is_free_tier: bool = True,
        transport: Optional[httpx.AsyncBaseTransport] = None,
        retry_attempts: int = 2,
    ) -> None:
        self.api_key = api_key
        self.is_free_tier = is_free_tier
        self.transport = transport
        self.retry_attempts = retry_attempts
        self._discovered_models: List[DiscoveredModel] = []

    async def list_models(self, force_refresh: bool = False) -> List[DiscoveredModel]:
        """Discover available generateContent models from Gemini v1beta/models."""
        if self._discovered_models and not force_refresh:
            return self._discovered_models

        async with httpx.AsyncClient(timeout=12.0, transport=self.transport) as client:
            resp = await client.get(
                f"{GEMINI_API_BASE}/models",
                headers={"x-goog-api-key": self.api_key},
            )
        if resp.status_code in (401, 403):
            raise ProviderError(ProviderErrorCode.AUTH, "Gemini API key was rejected.")
        if resp.status_code == 429:
            raise ProviderError(ProviderErrorCode.RPM_LIMIT, "Rate limited while listing Gemini models.")
        if resp.status_code >= 500:
            raise ProviderError(ProviderErrorCode.TRANSIENT, f"Gemini models endpoint returned {resp.status_code}.")

        data = resp.json()
        models: List[DiscoveredModel] = []
        for item in data.get("models", []):
            methods = item.get("supportedGenerationMethods", [])
            if "generateContent" not in methods:
                continue
            raw_name = str(item.get("name", ""))
            model_id = raw_name.removeprefix("models/")
            if not model_id or "embedding" in model_id or "aqa" in model_id:
                continue
            display_name = str(item.get("displayName", model_id))
            models.append(
                DiscoveredModel(
                    id=model_id,
                    display_name=display_name,
                    tier=classify_gemini_model_tier(model_id, display_name),
                    supports_generate=True,
                    supports_grounding=not self.is_free_tier,
                )
            )
        self._discovered_models = models
        return models

    def _pick_candidates(
        self,
        models: List[DiscoveredModel],
        requested_id: Optional[str],
        tier: ModelTier,
    ) -> List[str]:
        if requested_id:
            others = [m.id for m in models if m.id != requested_id and m.tier == tier]
            return [requested_id] + others
        preferred = [m.id for m in models if m.tier == tier]
        fallback = [m.id for m in models if m.tier != tier]
        return preferred + fallback

    def _parse_error(self, resp: httpx.Response) -> ProviderError:
        text = resp.text or ""
        lower = text.lower()
        if resp.status_code in (401, 403):
            return ProviderError(ProviderErrorCode.AUTH, "Invalid or unauthorized Gemini API key.")
        if resp.status_code == 404:
            return ProviderError(ProviderErrorCode.MODEL_NOT_FOUND, "Requested Gemini model is not available.")
        if resp.status_code == 429:
            if any(k in lower for k in ("perday", "per_day", "daily", "rpd", "requests per day")):
                return ProviderError(ProviderErrorCode.DAILY_LIMIT, "Gemini daily request quota (RPD) reached.")
            return ProviderError(ProviderErrorCode.RPM_LIMIT, "Gemini per-minute rate limit (RPM) reached.", retry_after_seconds=4.0)
        if resp.status_code >= 500:
            return ProviderError(ProviderErrorCode.TRANSIENT, f"Gemini upstream error HTTP {resp.status_code}.")
        return ProviderError(ProviderErrorCode.UNKNOWN, f"Gemini error HTTP {resp.status_code}: {text[:180]}")

    async def _invoke_once(self, model_id: str, prompt: str, options: RunOptions) -> ProviderResult:
        if options.mode == "web_search" and self.is_free_tier:
            raise ProviderError(
                ProviderErrorCode.AUTH,
                "With web search (Google Search grounding) is not available on the standard Gemini free tier; use Model knowledge or a paid-tier BYOK key.",
            )

        body: Dict[str, Any] = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {
                "temperature": options.temperature,
                "maxOutputTokens": options.max_output_tokens,
            },
        }
        if options.response_json:
            body["generationConfig"]["responseMimeType"] = "application/json"
        if options.mode == "web_search":
            body["tools"] = [{"google_search": {}}]

        t0 = time.perf_counter()
        async with httpx.AsyncClient(timeout=20.0, transport=self.transport) as client:
            resp = await client.post(
                f"{GEMINI_API_BASE}/models/{model_id}:generateContent",
                headers={"x-goog-api-key": self.api_key},
                json=body,
            )
        latency_ms = int((time.perf_counter() - t0) * 1000)

        if resp.status_code != 200:
            raise self._parse_error(resp)

        payload = resp.json()
        candidates = payload.get("candidates", [])
        if not candidates:
            block_reason = payload.get("promptFeedback", {}).get("blockReason")
            if block_reason:
                raise ProviderError(ProviderErrorCode.SAFETY_BLOCK, f"Blocked by Gemini safety filter ({block_reason}).")
            raise ProviderError(ProviderErrorCode.UNKNOWN, "Gemini returned no candidates.")

        cand = candidates[0]
        if cand.get("finishReason") == "SAFETY":
            raise ProviderError(ProviderErrorCode.SAFETY_BLOCK, "Response blocked by Gemini safety filter.")

        parts = cand.get("content", {}).get("parts", [])
        text = "".join(str(p.get("text", "")) for p in parts).strip()

        citations: List[CitationItem] = []
        grounding = cand.get("groundingMetadata") or {}
        for chunk in grounding.get("groundingChunks", []):
            web = chunk.get("web") or {}
            uri = web.get("uri")
            if uri:
                citations.append(CitationItem(url=str(uri), title=str(web.get("title", ""))))

        return ProviderResult(
            text=text,
            citations=citations,
            model_id=model_id,
            grounded=options.mode == "web_search" and len(citations) > 0,
            usage=payload.get("usageMetadata", {}),
            latency_ms=latency_ms,
        )

    async def run(self, prompt: str, options: RunOptions) -> ProviderResult:
        models = await self.list_models()
        candidates = self._pick_candidates(models, options.model_id, options.tier)
        if not candidates:
            raise ProviderError(ProviderErrorCode.MODEL_NOT_FOUND, "No compatible Gemini models discovered.")

        last_err: Optional[ProviderError] = None
        for model_id in candidates:
            try:
                async for attempt in AsyncRetrying(
                    retry=retry_if_exception(_is_retryable_error),
                    stop=stop_after_attempt(max(1, self.retry_attempts)),
                    wait=wait_exponential(multiplier=0.1, min=0.05, max=1.0),
                    reraise=True,
                ):
                    with attempt:
                        return await self._invoke_once(model_id, prompt, options)
            except ProviderError as exc:
                last_err = exc
                if exc.code == ProviderErrorCode.MODEL_NOT_FOUND:
                    continue
                raise
        raise last_err or ProviderError(ProviderErrorCode.MODEL_NOT_FOUND, "All discovered Gemini models failed.")
