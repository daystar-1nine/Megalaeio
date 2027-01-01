from __future__ import annotations

import os
import secrets
import warnings
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent


def _parse_bool(value: str | None, default: bool = False) -> bool:
    if value is None or value.strip() == "":
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


def _parse_origins(raw: str | None) -> list[str]:
    if not raw:
        return ["http://localhost:3000", "http://127.0.0.1:3000"]
    origins = [o.strip().rstrip("/") for o in raw.split(",") if o.strip()]
    if "*" in origins:
        raise ValueError("CORS_ORIGINS cannot contain '*' when credentialed cookies are enabled.")
    return origins


class BaseConfig:
    APP_NAME = "MEGALEIO 2027 API"
    TESTING = False
    DEBUG = False
    ENV_NAME = os.getenv("FLASK_ENV", "development").strip().lower()

    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = {
        "pool_pre_ping": True,
    }

    SECRET_KEY = os.getenv("SECRET_KEY", "")
    CORS_ORIGINS = _parse_origins(os.getenv("CORS_ORIGINS"))

    SESSION_COOKIE_NAME = os.getenv("SESSION_COOKIE_NAME", "megaleio_session")
    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = os.getenv("SESSION_COOKIE_SAMESITE", "Lax")
    SESSION_COOKIE_SECURE = _parse_bool(os.getenv("SESSION_COOKIE_SECURE"), default=False)
    SESSION_LIFETIME_HOURS = int(os.getenv("SESSION_LIFETIME_HOURS", "24"))

    TRUSTED_PROXIES = int(os.getenv("TRUSTED_PROXIES", "0"))
    LOG_LEVEL = os.getenv("LOG_LEVEL", "INFO").upper()

    MAX_UPLOAD_MB = int(os.getenv("MAX_UPLOAD_MB", "5"))
    MAX_CONTENT_LENGTH = MAX_UPLOAD_MB * 1024 * 1024 + 1024 * 1024  # slight multipart overhead
    UPLOAD_DIR = str(Path(os.getenv("UPLOAD_DIR", str(BASE_DIR / "uploads"))).resolve())

    # Event metadata (keep EVENT_START_TIME empty until officially confirmed)
    EVENT_START_DATE = os.getenv("EVENT_START_DATE", "2027-02-26")
    EVENT_END_DATE = os.getenv("EVENT_END_DATE", "2027-02-27")
    EVENT_START_TIME = os.getenv("EVENT_START_TIME", "").strip() or None
    EVENT_TIMEZONE = os.getenv("EVENT_TIMEZONE", "Asia/Kolkata")

    # Feature boundaries
    PAYMENT_PROVIDER = os.getenv("PAYMENT_PROVIDER", "none").strip().lower()
    PAYMENT_WEBHOOK_SECRET = os.getenv("PAYMENT_WEBHOOK_SECRET", "").strip()
    PAYMENT_CURRENCY = os.getenv("PAYMENT_CURRENCY", "INR").strip().upper()

    TICKETS_ENABLED = _parse_bool(os.getenv("TICKETS_ENABLED"), default=False)

    EMAIL_PROVIDER = os.getenv("EMAIL_PROVIDER", "none").strip().lower()
    SMTP_HOST = os.getenv("SMTP_HOST", "").strip()
    SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
    SMTP_USERNAME = os.getenv("SMTP_USERNAME", "").strip()
    SMTP_PASSWORD = os.getenv("SMTP_PASSWORD", "")
    EMAIL_FROM = os.getenv("EMAIL_FROM", "").strip()

    RATE_LIMIT_ENABLED = True


def build_config(env_override: str | None = None, overrides: dict | None = None) -> type[BaseConfig]:
    env_name = (env_override or os.getenv("FLASK_ENV", "development")).strip().lower()

    default_sqlite = f"sqlite:///{(BASE_DIR / 'instance' / 'megaleio_dev.db').as_posix()}"
    raw_db_url = os.getenv("DATABASE_URL", "").strip()
    secret_key = os.getenv("SECRET_KEY", "").strip()

    if env_name in {"production", "staging"}:
        if not secret_key or secret_key.startswith("CHANGE_ME") or len(secret_key) < 32:
            if not (overrides and overrides.get("SECRET_KEY")):
                raise RuntimeError(
                    "SECRET_KEY must be set to a random value of at least 32 characters in staging/production."
                )
        if not raw_db_url or "CHANGE_ME" in raw_db_url:
            if not (overrides and overrides.get("SQLALCHEMY_DATABASE_URI")):
                raise RuntimeError(
                    "DATABASE_URL must be explicitly configured for staging/production."
                )
        cookie_secure = _parse_bool(os.getenv("SESSION_COOKIE_SECURE"), default=True)
        payment_provider = os.getenv("PAYMENT_PROVIDER", "none").strip().lower()
        if env_name == "production" and payment_provider == "sandbox":
            raise RuntimeError("PAYMENT_PROVIDER='sandbox' is forbidden in production.")
    else:
        if not secret_key or secret_key.startswith("CHANGE_ME"):
            if env_name != "testing":
                warnings.warn(
                    "SECRET_KEY is not configured; using an ephemeral development key. "
                    "Sessions and QR derivations will reset on restart.",
                    RuntimeWarning,
                    stacklevel=2,
                )
            secret_key = secrets.token_urlsafe(48)
        cookie_secure = _parse_bool(os.getenv("SESSION_COOKIE_SECURE"), default=False)
        payment_provider = os.getenv("PAYMENT_PROVIDER", "none").strip().lower()

    db_uri = raw_db_url if (raw_db_url and "CHANGE_ME" not in raw_db_url) else default_sqlite

    engine_opts: dict = {"pool_pre_ping": True}
    if db_uri.startswith("sqlite"):
        engine_opts = {}

    class ResolvedConfig(BaseConfig):
        ENV_NAME = env_name
        DEBUG = env_name == "development"
        TESTING = env_name == "testing"
        SECRET_KEY = secret_key
        SQLALCHEMY_DATABASE_URI = db_uri
        SQLALCHEMY_ENGINE_OPTIONS = engine_opts
        SESSION_COOKIE_SECURE = cookie_secure
        PAYMENT_PROVIDER = payment_provider

    if overrides:
        for key, value in overrides.items():
            setattr(ResolvedConfig, key, value)

    if getattr(ResolvedConfig, "SQLALCHEMY_DATABASE_URI", "").startswith("sqlite"):
        ResolvedConfig.SQLALCHEMY_ENGINE_OPTIONS = {}

    return ResolvedConfig
