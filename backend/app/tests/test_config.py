import os
import subprocess
import sys
from pathlib import Path

import pytest


@pytest.mark.parametrize("vercel_env", [{"VERCEL": "1"}, {"VERCEL_ENV": "preview"}])
def test_vercel_requires_database_url(vercel_env):
    backend_dir = Path(__file__).resolve().parents[2]
    env = os.environ.copy()
    env.pop("VERCEL", None)
    env.pop("VERCEL_ENV", None)
    env.update(
        {
            "APP_ENV": "development",
            "DB_BOOTSTRAP_MODE": "runtime",
            "DATABASE_URL": "",
            "PYTHONPATH": str(backend_dir),
            **vercel_env,
        }
    )

    result = subprocess.run(
        [sys.executable, "-c", "from app.core.config import settings"],
        check=False,
        capture_output=True,
        env=env,
        text=True,
    )

    assert result.returncode != 0
    assert "DATABASE_URL must be configured for Vercel deployments" in result.stderr
