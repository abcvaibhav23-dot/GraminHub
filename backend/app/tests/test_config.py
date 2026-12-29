import os
import subprocess
import sys
from pathlib import Path

import pytest


def _import_settings(env_overrides, statement="from app.core.config import settings"):
    backend_dir = Path(__file__).resolve().parents[2]
    env = os.environ.copy()
    for key in (
        "VERCEL",
        "VERCEL_ENV",
        "DATABASE_URL",
        "POSTGRES_URL",
        "ADMIN_PHONE_ALLOWLIST",
        "ADMIN_EMAIL_ALLOWLIST",
        "JWT_SECRET_KEY",
        "EMAIL_OTP_DELIVERY_MODE",
        "RESEND_API_KEY",
        "OTP_FROM_EMAIL",
    ):
        env.pop(key, None)
    env.update(
        {
            "APP_ENV": "development",
            "DB_BOOTSTRAP_MODE": "runtime",
            "PYTHONPATH": str(backend_dir),
            **env_overrides,
        }
    )
    return subprocess.run(
        [sys.executable, "-c", statement],
        check=False,
        capture_output=True,
        env=env,
        text=True,
    )


@pytest.mark.parametrize("vercel_env", [{"VERCEL": "1"}, {"VERCEL_ENV": "preview"}])
def test_vercel_requires_database_url(vercel_env):
    result = _import_settings({"DATABASE_URL": "", **vercel_env})

    assert result.returncode != 0
    assert "DATABASE_URL or POSTGRES_URL must be configured for Vercel deployments" in result.stderr


def test_vercel_uses_postgres_url_and_normalizes_legacy_scheme():
    result = _import_settings(
        {
            "VERCEL": "1",
            "DATABASE_URL": "",
            "POSTGRES_URL": "postgres://user:pass@db.example.com/graminhub",
            "JWT_SECRET_KEY": "test-secret",
        },
        "from app.core.config import settings; print(settings.DATABASE_URL)",
    )

    assert result.returncode == 0, result.stderr
    assert result.stdout.strip() == "postgresql://user:pass@db.example.com/graminhub"


def test_vercel_uses_secure_auth_defaults():
    result = _import_settings(
        {
            "VERCEL": "1",
            "DATABASE_URL": "postgresql://user:pass@db.example.com/graminhub",
            "JWT_SECRET_KEY": "test-secret",
        },
        "from app.core.config import settings; "
        "print(settings.OTP_EXPOSE_IN_RESPONSE, settings.OTP_DELIVERY_MODE, "
        "settings.EMAIL_OTP_DELIVERY_MODE, repr(settings.ADMIN_PHONE_ALLOWLIST), "
        "repr(settings.ADMIN_EMAIL_ALLOWLIST))",
    )

    assert result.returncode == 0, result.stderr
    assert result.stdout.strip() == "False webhook resend '' 'cba.vaibhav23@gmail.com'"


def test_email_otp_accepts_smtp_mode():
    result = _import_settings(
        {
            "APP_ENV": "development",
            "EMAIL_OTP_DELIVERY_MODE": "smtp",
            "SMTP_HOST": "smtp.gmail.com",
            "SMTP_PORT": "587",
        },
        "from app.core.config import settings; print(settings.EMAIL_OTP_DELIVERY_MODE, settings.SMTP_PORT)",
    )

    assert result.returncode == 0, result.stderr
    assert result.stdout.strip() == "smtp 587"


def test_otp_code_length_defaults_to_four_digits():
    result = _import_settings(
        {"APP_ENV": "development"},
        "from app.core.config import settings; print(settings.OTP_CODE_LENGTH)",
    )

    assert result.returncode == 0, result.stderr
    assert result.stdout.strip() == "4"


def test_vercel_requires_jwt_secret():
    result = _import_settings(
        {
            "VERCEL": "1",
            "DATABASE_URL": "postgresql://user:pass@db.example.com/graminhub",
        }
    )

    assert result.returncode != 0
    assert "JWT_SECRET_KEY must be configured for Vercel deployments" in result.stderr
