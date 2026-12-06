"""Provider adapter contract and error taxonomy for Citeline measurement runs."""

from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum
from typing import Any, Dict, List, Literal, Optional, Protocol

RunMode = Literal["model_knowledge", "web_search"]
ModelTier = Literal["fast", "strong"]


class ProviderErrorCode(str, Enum):
    RPM_LIMIT = "RPM_LIMIT"
    DAILY_LIMIT = "DAILY_LIMIT"
    MODEL_NOT_FOUND = "MODEL_NOT_FOUND"
    AUTH = "AUTH"
    SAFETY_BLOCK = "SAFETY_BLOCK"
    TRANSIENT = "TRANSIENT"
    UNKNOWN = "UNKNOWN"


class ProviderError(Exception):
    def __init__(
        self,
        code: ProviderErrorCode,
        message: str,
        retry_after_seconds: Optional[float] = None,
    ) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.retry_after_seconds = retry_after_seconds


@dataclass
class DiscoveredModel:
    id: str
    display_name: str
    tier: ModelTier
    supports_generate: bool = True
    supports_grounding: bool = False


@dataclass
class CitationItem:
    url: str
    title: str = ""


@dataclass
class RunOptions:
    mode: RunMode = "model_knowledge"
    tier: ModelTier = "fast"
    model_id: Optional[str] = None
    region: str = "Global"
    temperature: float = 0.7
    max_output_tokens: int = 700
    response_json: bool = False


@dataclass
class ProviderResult:
    text: str
    citations: List[CitationItem] = field(default_factory=list)
    model_id: str = ""
    grounded: bool = False
    usage: Dict[str, Any] = field(default_factory=dict)
    latency_ms: int = 0


class ProviderAdapter(Protocol):
    provider_name: str

    async def list_models(self, force_refresh: bool = False) -> List[DiscoveredModel]:
        ...

    async def run(self, prompt: str, options: RunOptions) -> ProviderResult:
        ...
