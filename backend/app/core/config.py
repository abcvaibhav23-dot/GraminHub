"""App settings and database setup."""
from __future__ import annotations

import os
from pathlib import Path
from typing import Generator

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker, Session


BASE_DIR = Path(__file__).resolve().parents[2]
load_dotenv(BASE_DIR / ".env")
IS_VERCEL_DEPLOYMENT = (
    os.getenv("VERCEL", "").lower() == "1"
    or os.getenv("VERCEL_ENV", "").lower() in {"preview", "production"}
)
DEFAULT_DATABASE_URL = (
    ""
    if IS_VERCEL_DEPLOYMENT
    else "postgresql+psycopg2://marketplace:marketplace@localhost:5432/marketplace"
)


def _get_database_url() -> str:
    database_url = (
        os.getenv("DATABASE_URL", "").strip()
        or os.getenv("POSTGRES_URL", "").strip()
        or DEFAULT_DATABASE_URL
    )
    if database_url.startswith("postgres://"):
        return "postgresql://" + database_url.removeprefix("postgres://")
    return database_url


class Settings:
    APP_NAME: str = os.getenv("APP_NAME", "GraminHub")
    APP_ENV: str = os.getenv("APP_ENV", "development")
    DEBUG: bool = os.getenv("DEBUG", "0") == "1"
    # Default to v2 to avoid serving legacy UI when running locally without env vars.
    UI_MODE: str = os.getenv("UI_MODE", "v2").strip().lower()
    SHOW_DEMO_HINTS: bool = os.getenv(
        "SHOW_DEMO_HINTS",
        "0" if os.getenv("APP_ENV", "development").lower() == "production" else "0",
    ) == "1"
    # Controls how the DB schema is prepared at startup.
    # - runtime: legacy MVP behavior (create_all + ad-hoc DDL + seeding in app startup)
    # - migrations: production-safe mode (requires Alembic migrations pre-applied)
    DB_BOOTSTRAP_MODE: str = os.getenv(
        "DB_BOOTSTRAP_MODE",
        "migrations" if os.getenv("APP_ENV", "development").lower() == "production" else "runtime",
    ).strip().lower()
    DATABASE_URL: str = _get_database_url()
    JWT_SECRET_KEY: str = os.getenv("JWT_SECRET_KEY", "change-me-in-env")
    JWT_ALGORITHM: str = os.getenv("JWT_ALGORITHM", "HS256")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60"))
    OTP_CODE_LENGTH: int = int(os.getenv("OTP_CODE_LENGTH", "4"))
    OTP_EXPIRY_MINUTES: int = int(os.getenv("OTP_EXPIRY_MINUTES", "5"))
    OTP_MAX_VERIFY_ATTEMPTS: int = int(os.getenv("OTP_MAX_VERIFY_ATTEMPTS", "5"))
    OTP_RESEND_INTERVAL_SECONDS: int = int(os.getenv("OTP_RESEND_INTERVAL_SECONDS", "30"))
    OTP_EXPOSE_IN_RESPONSE: bool = os.getenv(
        "OTP_EXPOSE_IN_RESPONSE",
        "0"
        if IS_VERCEL_DEPLOYMENT or os.getenv("APP_ENV", "development").lower() == "production"
        else "1",
    ) == "1"
    OTP_DELIVERY_MODE: str = os.getenv(
        "OTP_DELIVERY_MODE",
        "webhook"
        if IS_VERCEL_DEPLOYMENT or os.getenv("APP_ENV", "development").lower() == "production"
        else "console",
    ).strip().lower()
    EMAIL_OTP_DELIVERY_MODE: str = os.getenv(
        "EMAIL_OTP_DELIVERY_MODE",
        "resend"
        if IS_VERCEL_DEPLOYMENT or os.getenv("APP_ENV", "development").lower() == "production"
        else "console",
    ).strip().lower()
    OTP_WEBHOOK_URL: str = os.getenv("OTP_WEBHOOK_URL", "").strip()
    OTP_WEBHOOK_TOKEN: str = os.getenv("OTP_WEBHOOK_TOKEN", "").strip()
    OTP_HASH_PEPPER: str = os.getenv("OTP_HASH_PEPPER", "").strip()
    RESEND_API_KEY: str = os.getenv("RESEND_API_KEY", "").strip()
    OTP_FROM_EMAIL: str = os.getenv("OTP_FROM_EMAIL", "").strip()
    SMTP_HOST: str = os.getenv("SMTP_HOST", "").strip()
    SMTP_PORT: int = int(os.getenv("SMTP_PORT", "587"))
    SMTP_USERNAME: str = os.getenv("SMTP_USERNAME", "").strip()
    SMTP_PASSWORD: str = os.getenv("SMTP_PASSWORD", "").strip()
    SMTP_USE_SSL: bool = os.getenv("SMTP_USE_SSL", "0") == "1"
    CORS_ORIGINS: str = os.getenv(
        "CORS_ORIGINS",
        "http://localhost:8001,http://127.0.0.1:8001,https://graminhub.in,https://www.graminhub.in",
    )
    RATE_LIMIT_PER_MINUTE: int = int(os.getenv("RATE_LIMIT_PER_MINUTE", "120"))
    ADMIN_PHONE_ALLOWLIST: str = os.getenv(
        "ADMIN_PHONE_ALLOWLIST",
        "" if IS_VERCEL_DEPLOYMENT else "9000000001",
    )
    ADMIN_EMAIL_ALLOWLIST: str = os.getenv(
        "ADMIN_EMAIL_ALLOWLIST",
        "cba.vaibhav23@gmail.com",
    ).strip().lower()

    PUBLIC_SUPPORT_EMAIL: str = os.getenv("PUBLIC_SUPPORT_EMAIL", "support@graminhub.in").strip()
    PUBLIC_SUPPORT_PHONE: str = os.getenv("PUBLIC_SUPPORT_PHONE", "+91-6362272078").strip()
    PUBLIC_SUPPORT_WHATSAPP: str = os.getenv("PUBLIC_SUPPORT_WHATSAPP", "+91-6362272078").strip()

    # AI Search (ChatGPT-style assistant)
    AI_SEARCH_ENABLED: bool = os.getenv("AI_SEARCH_ENABLED", "0") == "1"
    AI_SEARCH_ALLOWED_HOSTS: str = os.getenv(
        "AI_SEARCH_ALLOWED_HOSTS",
        "localhost,127.0.0.1,graminhub.in,www.graminhub.in",
    )
    AI_SEARCH_RATE_LIMIT_PER_MINUTE: int = int(os.getenv("AI_SEARCH_RATE_LIMIT_PER_MINUTE", "20"))
    AI_SEARCH_TIMEOUT_SECONDS: float = float(os.getenv("AI_SEARCH_TIMEOUT_SECONDS", "12"))
    AI_SEARCH_MAX_QUERY_CHARS: int = int(os.getenv("AI_SEARCH_MAX_QUERY_CHARS", "320"))

    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "").strip()
    OPENAI_BASE_URL: str = os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1").strip()
    OPENAI_MODEL: str = os.getenv("OPENAI_MODEL", "gpt-5").strip()

    # Uploads (supplier service images)
    # NOTE: For serverless/ephemeral filesystems, prefer external object storage.
    UPLOADS_ENABLED: bool = os.getenv(
        "UPLOADS_ENABLED",
        "0" if os.getenv("APP_ENV", "development").lower() == "production" else "1",
    ) == "1"
    UPLOADS_DIR: str = os.getenv("UPLOADS_DIR", str(BASE_DIR / "app" / "static" / "uploads")).strip()
    UPLOAD_MAX_BYTES: int = int(os.getenv("UPLOAD_MAX_BYTES", "5242880"))  # 5MB


settings = Settings()

if settings.UI_MODE not in {"v1", "v2"}:
    raise RuntimeError("UI_MODE must be 'v1' or 'v2'")
if settings.DB_BOOTSTRAP_MODE not in {"runtime", "migrations"}:
    raise RuntimeError("DB_BOOTSTRAP_MODE must be 'runtime' or 'migrations'")
if not settings.DATABASE_URL.strip():
    error = (
        "DATABASE_URL or POSTGRES_URL must be configured for Vercel deployments"
        if IS_VERCEL_DEPLOYMENT
        else "DATABASE_URL must be configured"
    )
    raise RuntimeError(error)

if IS_VERCEL_DEPLOYMENT and settings.JWT_SECRET_KEY in {
    "change-me-in-env",
    "replace-with-long-random-secret",
    "",
}:
    raise RuntimeError("JWT_SECRET_KEY must be configured for Vercel deployments")

if settings.OTP_CODE_LENGTH < 4 or settings.OTP_CODE_LENGTH > 8:
    raise RuntimeError("OTP_CODE_LENGTH must be between 4 and 8")
if settings.OTP_EXPIRY_MINUTES < 1 or settings.OTP_EXPIRY_MINUTES > 15:
    raise RuntimeError("OTP_EXPIRY_MINUTES must be between 1 and 15")
if settings.OTP_MAX_VERIFY_ATTEMPTS < 1 or settings.OTP_MAX_VERIFY_ATTEMPTS > 10:
    raise RuntimeError("OTP_MAX_VERIFY_ATTEMPTS must be between 1 and 10")
if settings.OTP_RESEND_INTERVAL_SECONDS < 0 or settings.OTP_RESEND_INTERVAL_SECONDS > 300:
    raise RuntimeError("OTP_RESEND_INTERVAL_SECONDS must be between 0 and 300")
if settings.EMAIL_OTP_DELIVERY_MODE not in {"console", "resend", "smtp"}:
    raise RuntimeError("EMAIL_OTP_DELIVERY_MODE must be 'console', 'resend', or 'smtp'")
if settings.SMTP_PORT < 1 or settings.SMTP_PORT > 65535:
    raise RuntimeError("SMTP_PORT must be between 1 and 65535")

if settings.APP_ENV.lower() == "production":
    insecure_secrets = {
        "change-me-in-env",
        "replace-with-long-random-secret",
        "",
    }
    if settings.JWT_SECRET_KEY in insecure_secrets:
        raise RuntimeError("JWT_SECRET_KEY must be set to a strong value in production")
    if settings.OTP_EXPOSE_IN_RESPONSE:
        raise RuntimeError("OTP_EXPOSE_IN_RESPONSE must be disabled in production")
    if settings.OTP_DELIVERY_MODE == "console":
        raise RuntimeError("OTP_DELIVERY_MODE=console is not allowed in production")
    if settings.EMAIL_OTP_DELIVERY_MODE == "console":
        raise RuntimeError("EMAIL_OTP_DELIVERY_MODE=console is not allowed in production")
    if settings.OTP_DELIVERY_MODE == "webhook" and not settings.OTP_WEBHOOK_URL:
        raise RuntimeError("OTP_WEBHOOK_URL is required for OTP webhook delivery in production")
    if not settings.CORS_ORIGINS.strip():
        raise RuntimeError("CORS_ORIGINS must be set in production")
    if settings.AI_SEARCH_ENABLED and not settings.OPENAI_API_KEY:
        raise RuntimeError("OPENAI_API_KEY is required when AI_SEARCH_ENABLED=1")
    if settings.UPLOADS_ENABLED:
        # Vercel/serverless deployments often have ephemeral filesystem; require explicit operator choice.
        raise RuntimeError("UPLOADS_ENABLED must be disabled in production (use external storage instead)")

_default_log_dir = BASE_DIR / "logs"
try:
    _default_log_dir.mkdir(parents=True, exist_ok=True)
    LOG_DIR = _default_log_dir
except OSError:
    LOG_DIR = Path("/tmp/graminhub-logs")
    LOG_DIR.mkdir(parents=True, exist_ok=True)

connect_args = {"check_same_thread": False} if settings.DATABASE_URL.startswith("sqlite") else {}
engine_kwargs = {"connect_args": connect_args, "future": True}
if not settings.DATABASE_URL.startswith("sqlite"):
    engine_kwargs["pool_pre_ping"] = True
engine = create_engine(settings.DATABASE_URL, **engine_kwargs)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine, future=True)
Base = declarative_base()


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
