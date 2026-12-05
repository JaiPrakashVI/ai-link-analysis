"""
Real-key measurement probe script (DO NOT run automatically without owner confirmation).

Usage (only after owner confirms quota usage):
    python scripts/probe_measurement_key.py
"""

from __future__ import annotations

import asyncio
from datetime import datetime, timezone

from app.config import get_settings
from app.providers.base import RunOptions
from app.providers.gemini import GeminiAdapter


async def main() -> None:
    settings = get_settings()
    if not settings.GEMINI_API_KEY:
        print("GEMINI_API_KEY is not set in .env")
        return

    adapter = GeminiAdapter(settings.GEMINI_API_KEY, is_free_tier=True)
    models = await adapter.list_models(force_refresh=True)
    print(f"Discovered {len(models)} generateContent models on {datetime.now(timezone.utc).isoformat()}:")
    for m in models[:10]:
        print(f"  - {m.id} (tier={m.tier}, grounding={m.supports_grounding})")

    res = await adapter.run(
        "What is a lightweight Markdown knowledge base for indie founders?",
        RunOptions(mode="model_knowledge", tier="fast", max_output_tokens=120),
    )
    print(f"\nSample run succeeded: model_id={res.model_id}, latency_ms={res.latency_ms}")
    print(f"Preview: {res.text[:160]}...")


if __name__ == "__main__":
    asyncio.run(main())
