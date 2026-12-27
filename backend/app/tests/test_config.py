import os
import subprocess
import sys
from pathlib import Path

import pytest


def _import_settings(env_overrides, statement="from app.core.config import settings"):
    backend_dir = Path(__file__).resolve().parents[2]
    env = os.environ.copy()
    for key in ("VERCEL", "VERCEL_ENV", "DATABASE_URL", "POSTGRES_URL"):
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
        },
        "from app.core.config import settings; print(settings.DATABASE_URL)",
    )

    assert result.returncode == 0, result.stderr
    assert result.stdout.strip() == "postgresql://user:pass@db.example.com/graminhub"
