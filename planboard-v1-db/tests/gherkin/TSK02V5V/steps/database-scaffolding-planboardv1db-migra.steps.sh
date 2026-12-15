#!/usr/bin/env bash
# Static SQL checks for TSK02V5V — Database: Scaffolding planboard-v1-db migration bundle.
# db-flavor fallback tier: uses sqlfluff + grep/bash checks (no live DB at task level).
# Runs via: task test:planboard-v1-db (from repo root) or directly: bash <this-file>
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# steps/ → TSK02V5V/ → gherkin/ → tests/ → planboard-v1-db/
PKG_DIR="$(cd "${SCRIPT_DIR}/../../../../" && pwd)"

PASS=0
FAIL=0

check_pass() { echo "  ✅ $1"; PASS=$((PASS + 1)); }
check_fail() { echo "  ❌ $1"; FAIL=$((FAIL + 1)); }

# ---------------------------------------------------------------------------
# Scenario 1: baseline SQL file passes sqlfluff lint
# ---------------------------------------------------------------------------
echo "Scenario: baseline SQL file passes sqlfluff lint"
BASELINE="${PKG_DIR}/sql/migrations/V1__baseline.sql"
if [ ! -f "${BASELINE}" ]; then
  check_fail "V1__baseline.sql not found at ${BASELINE}"
else
  if sqlfluff lint --dialect postgres "${BASELINE}" >/dev/null 2>&1; then
    check_pass "V1__baseline.sql passes sqlfluff lint (dialect: postgres)"
  else
    LINT_OUT=$(sqlfluff lint --dialect postgres "${BASELINE}" 2>&1 || true)
    check_fail "V1__baseline.sql has sqlfluff errors: ${LINT_OUT}"
  fi
fi

# ---------------------------------------------------------------------------
# Scenario 2: baseline SQL has no volatile functions in constraint predicates
# ---------------------------------------------------------------------------
echo "Scenario: baseline SQL has no volatile functions in constraint predicates"
SQL_DIR="${PKG_DIR}/sql/migrations"
VOLATILE_HITS=$(grep -rn \
  -e "WHERE[[:space:]].*NOW()" \
  -e "WHERE[[:space:]].*CURRENT_TIMESTAMP" \
  -e "CHECK[[:space:]]*([^)]*NOW()" \
  -e "CHECK[[:space:]]*([^)]*CURRENT_TIMESTAMP" \
  -e "GENERATED[[:space:]].*NOW()" \
  -e "GENERATED[[:space:]].*CURRENT_TIMESTAMP" \
  "${SQL_DIR}" 2>/dev/null || true)
if [ -z "${VOLATILE_HITS}" ]; then
  check_pass "No volatile functions found in constraint/index predicates"
else
  check_fail "Volatile functions found in constraint/index predicates: ${VOLATILE_HITS}"
fi

# ---------------------------------------------------------------------------
# Scenario 3: flyway config reads credentials from environment only
# ---------------------------------------------------------------------------
echo "Scenario: flyway config reads credentials from environment only"
FLYWAY_CONF="${PKG_DIR}/flyway.conf"
if [ ! -f "${FLYWAY_CONF}" ]; then
  check_fail "flyway.conf not found at ${FLYWAY_CONF}"
else
  # Check that no literal flyway.url / flyway.user / flyway.password values are set
  # (the docker-compose passes FLYWAY_URL, FLYWAY_USER, FLYWAY_PASSWORD env vars)
  CRED_HITS=$(grep -n \
    -e "^[[:space:]]*flyway\.url[[:space:]]*=" \
    -e "^[[:space:]]*flyway\.user[[:space:]]*=" \
    -e "^[[:space:]]*flyway\.password[[:space:]]*=" \
    "${FLYWAY_CONF}" 2>/dev/null || true)
  if [ -z "${CRED_HITS}" ]; then
    check_pass "flyway.conf has no hardcoded url/user/password (credentials come from env)"
  else
    check_fail "flyway.conf contains hardcoded credential lines: ${CRED_HITS}"
  fi
fi

# ---------------------------------------------------------------------------
# Scenario 4: Dockerfile excludes dev seeds from production image
# ---------------------------------------------------------------------------
echo "Scenario: Dockerfile excludes dev seeds from production image"
DOCKERFILE="${PKG_DIR}/Dockerfile"
if [ ! -f "${DOCKERFILE}" ]; then
  check_fail "Dockerfile not found at ${DOCKERFILE}"
else
  # Confirm FROM flyway/flyway:10 is present
  if grep -q "^FROM flyway/flyway:10" "${DOCKERFILE}"; then
    check_pass "Dockerfile uses FROM flyway/flyway:10"
  else
    check_fail "Dockerfile does not use FROM flyway/flyway:10"
  fi

  # Confirm seeds/dev is not COPYed into the image
  SEED_COPY=$(grep -n "COPY.*seeds" "${DOCKERFILE}" 2>/dev/null || true)
  if [ -z "${SEED_COPY}" ]; then
    check_pass "Dockerfile does not COPY seeds/dev (dev credentials excluded from production image)"
  else
    check_fail "Dockerfile COPYs seeds/: ${SEED_COPY}"
  fi

  # Confirm flyway.conf is copied
  if grep -q "COPY.*flyway\.conf" "${DOCKERFILE}"; then
    check_pass "Dockerfile COPYs flyway.conf to /flyway/conf/"
  else
    check_fail "Dockerfile does not COPY flyway.conf"
  fi
fi

# ---------------------------------------------------------------------------
echo ""
echo "Results: ${PASS} passed, ${FAIL} failed"
[ "${FAIL}" -eq 0 ]
