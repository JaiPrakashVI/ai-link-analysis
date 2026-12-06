"""Application configuration management via Pydantic Settings."""

from functools import lru_cache
from typing import Literal
from pydantic import AliasChoices, Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Production settings schema supporting environment variables and .env overrides."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # Core API secrets and identifiers
    GEMINI_API_KEY: str = Field(
        default="",
        description="Google Gemini API key for LLM structured generations",
    )
    SUPABASE_URL: str = Field(
        default="",
        description="Supabase project URL (used for JWKS verification)",
    )
    SUPABASE_JWT_SECRET: str = Field(
        default="",
        description="Supabase JWT secret for HS256 token verification (backend-only)",
    )
    SUPABASE_SERVICE_ROLE_KEY: str = Field(
        default="",
        description="Supabase service role key (strictly backend-only, never exposed to frontend)",
    )
    PAGESPEED_API_KEY: str = Field(
        default="",
        description="Optional Google PageSpeed Insights API key (free tier; skipped when empty)",
    )
    AUDIT_CACHE_TTL_SECONDS: int = Field(
        default=86400,
        ge=0,
        description="24-hour cache TTL for static site audits",
    )
    BYOK_ENCRYPTION_KEY: str = Field(
        default="",
        description="Base64-encoded 32-byte key for AES-256-GCM BYOK encryption",
    )
    CRON_TICK_SECRET: str = Field(
        default="",
        description="Bearer secret for authenticated POST /internal/tick cron runner",
    )
    HOSTED_DAILY_QUOTA: int = Field(
        default=250,
        ge=1,
        description="Global hosted daily RPD budget (configured from env, never hardcoded)",
    )
    HOSTED_RPM_LIMIT: int = Field(
        default=15,
        ge=1,
        description="Global hosted per-minute RPM limit",
    )
    USER_DAILY_QUOTA: int = Field(
        default=10,
        ge=1,
        description="Per-user daily hosted prompt run allowance",
    )
    USER_WEEKLY_QUOTA: int = Field(
        default=25,
        ge=1,
        description="Per-user weekly hosted prompt run allowance",
    )
    SUPABASE_DB_URL: str = Field(
        default="",
        description="Supabase Supavisor Transaction Pooler Postgres URL (port 6543) for backend persistence",
    )
    DATABASE_URL_TEST: str = Field(
        default="",
        description="Optional Postgres test URL for repository contract tests",
    )
    DIGEST_SIGNING_SECRET: str = Field(
        default="",
        description="HMAC secret for signed unsubscribe and feedback tokens via itsdangerous",
    )
    EMAIL_ENABLED: bool = Field(
        default=False,
        description="Gate outbound digest emails behind verified domain + Resend key",
    )
    RESEND_API_KEY: str = Field(
        default="",
        description="Optional Resend API key for verified custom-domain weekly digest emails",
    )
    EMAIL_FROM: str = Field(
        default="Citeline <digest@citeline.app>",
        description="Verified sender address when EMAIL_ENABLED=true",
    )
    CORS_ALLOWED_ORIGINS: str = Field(
        default="http://localhost:5173,http://127.0.0.1:5173,http://127.0.0.1:4173",
        description="Comma-separated strict CORS allowlist (set production Vercel origin in Render)",
    )
    KILL_SWITCH_AUDIT: bool = Field(
        default=False,
        description="Emergency kill switch for public audit URL fetcher",
    )
    KILL_SWITCH_HOSTED_LLM: bool = Field(
        default=False,
        description="Emergency kill switch for hosted Gemini prompt runs",
    )
    BLOCKLIST_DOMAINS: str = Field(
        default="",
        description="Comma-separated domains blocked from audit/compare fetching",
    )
    ADMIN_USER_ID: str = Field(
        default="",
        description="Single Supabase user UUID allowed to access /api/admin/watchdog",
    )

    # Server Bind Configuration
    APP_HOST: str = Field(default="0.0.0.0", description="Host binding IP")
    APP_PORT: int = Field(
        default=4000,
        validation_alias=AliasChoices("APP_PORT", "PORT"),
        description="Server port (accepts APP_PORT or standard Cloud PORT)",
    )
    ENVIRONMENT: Literal["development", "staging", "production", "test"] = Field(
        default="production",
        description="Deployment runtime environment",
    )

    # LLM Model Hierarchy & Fallback
    PRIMARY_MODEL: str = Field(
        default="gemini-3.1-flash-lite",
        description="Primary model for high-signal structured link analysis",
    )
    FALLBACK_MODEL: str = Field(
        default="gemini-3.5-flash-lite",
        description="Resilience fallback model in case of primary model unavailability",
    )

    # In-Memory TTL Cache Configuration
    CACHE_TTL_SECONDS: int = Field(
        default=3600,
        description="Cache validity window in seconds (default 1 hour)",
    )

    # Web Scraping & Ingestion Guardrails
    REQUEST_TIMEOUT_SECONDS: float = Field(
        default=15.0,
        description="HTTP network request timeout in seconds",
    )
    MAX_CONTENT_CHARS: int = Field(
        default=15000,
        description="Maximum characters of distilled text payload sent to LLM context",
    )
    MAX_REDIRECTS: int = Field(
        default=5,
        description="Maximum redirect hops before aborting HTTP connection",
    )
    MAX_RETRIES: int = Field(
        default=2,
        description="Retry attempts for transient external failures",
    )

    # Published LLM Pricing (USD per 1,000,000 tokens)
    GEMINI_2_5_FLASH_INPUT_COST_PER_M: float = 0.075
    GEMINI_2_5_FLASH_OUTPUT_COST_PER_M: float = 0.30
    GEMINI_2_5_FLASH_LITE_INPUT_COST_PER_M: float = 0.0375
    GEMINI_2_5_FLASH_LITE_OUTPUT_COST_PER_M: float = 0.15


@lru_cache()
def get_settings() -> Settings:
    """Retrieve cached singleton instance of Settings."""
    return Settings()
