#!/usr/bin/env bash
# Static SQL checks for TSK02V64 — task and milestone schema migration.
# db-flavor fallback tier: uses sqlfluff parse/lint (no live DB at task level).
# Runs via: task test:planboard-v1-db (from repo root) or directly: bash <this-file>
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# steps/ → TSK02V64/ → gherkin/ → tests/ → planboard-v1-db/
PKG_DIR="$(cd "${SCRIPT_DIR}/../../../../" && pwd)"
MIGRATION="${PKG_DIR}/sql/migrations/V2__create_task_and_milestone_tables.sql"
RESULTS_DIR="${PKG_DIR}/../.gherkin-results/planboard-v1-db"

PASS=0
FAIL=0
declare -a SCENARIO_NAMES=()
declare -a SCENARIO_STATUS=()
declare -a SCENARIO_DURATION=()

check_pass() {
  echo "  ✅ $1"
  PASS=$((PASS + 1))
  SCENARIO_NAMES+=("$1")
  SCENARIO_STATUS+=("passed")
  SCENARIO_DURATION+=("0")
}

check_fail() {
  echo "  ❌ $1: $2"
  FAIL=$((FAIL + 1))
  SCENARIO_NAMES+=("$1")
  SCENARIO_STATUS+=("failed")
  SCENARIO_DURATION+=("0")
}

# ---------------------------------------------------------------------------
# Scenario 1: V2 migration file exists
# ---------------------------------------------------------------------------
echo "Scenario: V2 migration file exists"
if [ -f "${MIGRATION}" ]; then
  check_pass "V2__create_task_and_milestone_tables.sql exists"
else
  check_fail "V2__create_task_and_milestone_tables.sql exists" "file not found at ${MIGRATION}"
fi

# ---------------------------------------------------------------------------
# Scenario 2: V2 migration passes sqlfluff lint
# ---------------------------------------------------------------------------
echo "Scenario: V2 migration passes sqlfluff lint"
if [ -f "${MIGRATION}" ]; then
  LINT_OUT=$(sqlfluff lint --dialect postgres "${MIGRATION}" 2>&1 || true)
  if echo "${LINT_OUT}" | grep -q "^All Finished"; then
    check_pass "V2 migration passes sqlfluff lint (dialect: postgres)"
  else
    check_fail "V2 migration passes sqlfluff lint" "${LINT_OUT}"
  fi
else
  check_fail "V2 migration passes sqlfluff lint" "migration file not found"
fi

# ---------------------------------------------------------------------------
# Scenario 3: task_status and milestone_status enums are declared
# ---------------------------------------------------------------------------
echo "Scenario: task_status and milestone_status enums are declared in V2 migration"
if [ -f "${MIGRATION}" ]; then
  PARSE_OUT=$(sqlfluff parse --dialect postgres --format json "${MIGRATION}" 2>/dev/null || true)
  if echo "${PARSE_OUT}" | python3 -c "
import sys, json
tree = json.load(sys.stdin)
raw = json.dumps(tree)
found_task   = 'task_status' in raw
found_ms     = 'milestone_status' in raw
if not found_task or not found_ms:
    missing = []
    if not found_task: missing.append('task_status')
    if not found_ms:   missing.append('milestone_status')
    print('MISSING:' + ','.join(missing))
    sys.exit(1)
print('OK')
" 2>&1; then
    check_pass "task_status and milestone_status enums declared"
  else
    MISSING=$(sqlfluff parse --dialect postgres --format json "${MIGRATION}" 2>/dev/null | python3 -c "
import sys, json
tree = json.load(sys.stdin)
raw = json.dumps(tree)
missing = []
if 'task_status' not in raw: missing.append('task_status')
if 'milestone_status' not in raw: missing.append('milestone_status')
print(','.join(missing) if missing else 'none')
" 2>/dev/null || echo "parse-failed")
    check_fail "task_status and milestone_status enums declared" "missing: ${MISSING}"
  fi
else
  check_fail "task_status and milestone_status enums declared" "migration file not found"
fi

# ---------------------------------------------------------------------------
# Scenario 4: tasks and milestones tables are declared
# ---------------------------------------------------------------------------
echo "Scenario: tasks and milestones tables declared in V2 migration"
if [ -f "${MIGRATION}" ]; then
  PARSE_OUT=$(sqlfluff parse --dialect postgres --format json "${MIGRATION}" 2>/dev/null || true)
  TABLES_OK=$(echo "${PARSE_OUT}" | python3 -c "
import sys, json
tree = json.load(sys.stdin)
raw = json.dumps(tree)
found_tasks      = 'tasks' in raw
found_milestones = 'milestones' in raw
print('OK' if found_tasks and found_milestones else 'MISSING')
" 2>/dev/null || echo "MISSING")
  if [ "${TABLES_OK}" = "OK" ]; then
    check_pass "tasks and milestones tables declared"
  else
    check_fail "tasks and milestones tables declared" "one or more tables not found in migration"
  fi
else
  check_fail "tasks and milestones tables declared" "migration file not found"
fi

# ---------------------------------------------------------------------------
# Scenario 5: no volatile functions in constraint/index predicates
# ---------------------------------------------------------------------------
echo "Scenario: no volatile functions in constraint/index predicates"
if [ -f "${MIGRATION}" ]; then
  VOLATILE_HITS=$(grep -n \
    -e "WHERE[[:space:]].*NOW()" \
    -e "WHERE[[:space:]].*CURRENT_TIMESTAMP" \
    -e "CHECK[[:space:]]*([^)]*NOW()" \
    -e "CHECK[[:space:]]*([^)]*CURRENT_TIMESTAMP" \
    -e "GENERATED[[:space:]].*NOW()" \
    -e "GENERATED[[:space:]].*CURRENT_TIMESTAMP" \
    "${MIGRATION}" 2>/dev/null || true)
  if [ -z "${VOLATILE_HITS}" ]; then
    check_pass "No volatile functions in constraint/index predicates"
  else
    check_fail "No volatile functions in constraint/index predicates" "${VOLATILE_HITS}"
  fi
else
  check_fail "No volatile functions in constraint/index predicates" "migration file not found"
fi

# ---------------------------------------------------------------------------
# Write results to .gherkin-results
# ---------------------------------------------------------------------------
mkdir -p "${RESULTS_DIR}"
SUMMARY_FILE="${RESULTS_DIR}/TSK02V64.summary.json"
CTRF_FILE="${RESULTS_DIR}/TSK02V64.ctrf.json"

cat > "${SUMMARY_FILE}" <<SUMMARY_EOF
{"total": $((PASS + FAIL)), "passed": ${PASS}, "failed": ${FAIL}}
SUMMARY_EOF

python3 - <<CTRF_EOF
import json

names   = $(python3 -c "import json,sys; print(json.dumps($(printf '%s\n' "${SCENARIO_NAMES[@]}" | python3 -c 'import sys,json; print(json.dumps([l.strip() for l in sys.stdin]))')))")
statuses= $(python3 -c "import json,sys; print(json.dumps($(printf '%s\n' "${SCENARIO_STATUS[@]}" | python3 -c 'import sys,json; print(json.dumps([l.strip() for l in sys.stdin]))')))")
durs    = $(python3 -c "import json,sys; print(json.dumps($(printf '%s\n' "${SCENARIO_DURATION[@]}" | python3 -c 'import sys,json; print(json.dumps([l.strip() for l in sys.stdin]))')))")

results = []
for n, s, d in zip(names, statuses, durs):
    results.append({"name": n, "status": s, "duration": int(d)})

with open("${CTRF_FILE}", "w") as f:
    json.dump(results, f, indent=2)
print("CTRF written")
CTRF_EOF

# ---------------------------------------------------------------------------
echo ""
echo "Results: ${PASS} passed, ${FAIL} failed"
[ "${FAIL}" -eq 0 ]
