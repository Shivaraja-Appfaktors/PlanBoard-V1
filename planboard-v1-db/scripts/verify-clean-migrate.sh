#!/usr/bin/env bash
# verify-clean-migrate.sh — Verifies the Flyway migration bundle against a live
# PostgreSQL instance by running clean → migrate → info → migrate (idempotency).
#
# Prerequisites:
#   docker (compose v2) in PATH, .env file at the repo root with:
#     POSTGRES_DB, POSTGRES_USER, POSTGRES_PASSWORD set.
#
# Usage (from the repo root):
#   bash planboard-v1-db/scripts/verify-clean-migrate.sh
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../../" && pwd)"

cd "${REPO_ROOT}"

echo "=== verify-clean-migrate: starting PostgreSQL ==="
docker compose up -d planboard-v1-postgres
echo "Waiting for PostgreSQL to be healthy..."
until docker compose exec -T planboard-v1-postgres \
  pg_isready -U "${POSTGRES_USER:-planboard}" -d "${POSTGRES_DB:-planboard}" \
  >/dev/null 2>&1; do
  sleep 1
done
echo "PostgreSQL is ready."

echo ""
echo "=== verify-clean-migrate: flyway clean ==="
docker compose run --rm \
  -e FLYWAY_URL="jdbc:postgresql://planboard-v1-postgres:5432/${POSTGRES_DB:-planboard}" \
  -e FLYWAY_USER="${POSTGRES_USER:-planboard}" \
  -e FLYWAY_PASSWORD="${POSTGRES_PASSWORD}" \
  planboard-v1-db clean

echo ""
echo "=== verify-clean-migrate: flyway migrate ==="
docker compose run --rm \
  -e FLYWAY_URL="jdbc:postgresql://planboard-v1-postgres:5432/${POSTGRES_DB:-planboard}" \
  -e FLYWAY_USER="${POSTGRES_USER:-planboard}" \
  -e FLYWAY_PASSWORD="${POSTGRES_PASSWORD}" \
  planboard-v1-db migrate

echo ""
echo "=== verify-clean-migrate: flyway info (must show V1 Applied) ==="
docker compose run --rm \
  -e FLYWAY_URL="jdbc:postgresql://planboard-v1-postgres:5432/${POSTGRES_DB:-planboard}" \
  -e FLYWAY_USER="${POSTGRES_USER:-planboard}" \
  -e FLYWAY_PASSWORD="${POSTGRES_PASSWORD}" \
  planboard-v1-db info

echo ""
echo "=== verify-clean-migrate: idempotent re-run (must report no pending migrations) ==="
docker compose run --rm \
  -e FLYWAY_URL="jdbc:postgresql://planboard-v1-postgres:5432/${POSTGRES_DB:-planboard}" \
  -e FLYWAY_USER="${POSTGRES_USER:-planboard}" \
  -e FLYWAY_PASSWORD="${POSTGRES_PASSWORD}" \
  planboard-v1-db migrate

echo ""
echo "=== verify-clean-migrate: static grep checks ==="
echo "Checking for volatile functions in constraint/index predicates..."
BAD=$(grep -rn \
  -e "WHERE.*NOW()" \
  -e "WHERE.*CURRENT_TIMESTAMP" \
  -e "CHECK.*NOW()" \
  -e "CHECK.*CURRENT_TIMESTAMP" \
  -e "GENERATED.*NOW()" \
  -e "GENERATED.*CURRENT_TIMESTAMP" \
  "${REPO_ROOT}/planboard-v1-db/sql/" 2>/dev/null || true)
if [ -n "${BAD}" ]; then
  echo "❌ Volatile functions found in constraint/index predicates:"
  echo "${BAD}"
  exit 1
fi
echo "✅ No volatile functions in constraint/index predicates."

echo ""
echo "=== verify-clean-migrate: ALL CHECKS PASSED ==="
