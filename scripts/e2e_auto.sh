#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${BASE_URL:-http://localhost:8000}"
E2E_SERVICES="${E2E_SERVICES:-db backend pgadmin}"
E2E_WAIT_SECONDS="${E2E_WAIT_SECONDS:-120}"
E2E_DEMO_READY="${E2E_DEMO_READY:-0}"

ensure_docker() {
  if ! docker info >/dev/null 2>&1; then
    echo "Docker daemon is not reachable."
    echo "Start Docker Desktop (or your docker daemon) and re-run: make e2e"
    exit 1
  fi
}

start_stack() {
  echo "Starting services: ${E2E_SERVICES}"
  docker compose up -d --build ${E2E_SERVICES}
}

wait_for_health() {
  echo "Waiting for backend health at ${BASE_URL}/health (timeout: ${E2E_WAIT_SECONDS}s)"
  local start
  start="$(date +%s)"
  while true; do
    if curl -fsS "${BASE_URL}/health" >/dev/null 2>&1; then
      echo "Backend is healthy."
      return 0
    fi
    local now
    now="$(date +%s)"
    if (( now - start >= E2E_WAIT_SECONDS )); then
      echo "Timed out waiting for backend health."
      echo "Tip: run 'docker compose logs --tail=200 backend' to inspect startup errors."
      exit 1
    fi
    sleep 2
  done
}

maybe_seed_demo() {
  if [[ "${E2E_DEMO_READY}" == "1" ]]; then
    echo "Resetting and seeding demo data (E2E_DEMO_READY=1)."
    make demo-ready
  else
    echo "Skipping demo reset/seed (E2E_DEMO_READY=${E2E_DEMO_READY})."
  fi
}

ensure_docker
start_stack
wait_for_health
maybe_seed_demo

echo "Running E2E..."
BASE_URL="${BASE_URL}" ./scripts/e2e.sh
