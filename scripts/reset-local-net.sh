#!/usr/bin/env bash
#
# reset-local-net.sh — Tear down and re-seed the local Soroban network.
#
# Stops and removes the local Soroban Docker container, restarts it with
# stellar-quickstart, redeploys the stellarsettle contract, and creates/funds
# test identities seeded with USDC.
#
# Usage:
#   scripts/reset-local-net.sh [--dry-run] [--help]
#
# Options:
#   --dry-run   Print the commands that would be run without executing them.
#   --help      Show this help message and exit.
#
# Environment overrides:
#   CONTAINER_NAME   Docker container name (default: stellar-local)
#   NETWORK          Stellar network alias (default: local)
#   RPC_URL          Local RPC endpoint (default: http://localhost:8000/soroban/rpc)
#   RPC_HEALTH_URL   RPC health endpoint (default: http://localhost:8000/health)
#   RPC_TIMEOUT      Seconds to wait for RPC health (default: 60)
#   TEST_ACCOUNTS    Space-separated test identity names
#                    (default: "alice bob carol")
#   SEED_AMOUNT      USDC amount seeded per account (default: 1000000000)
#   USDC_TOKEN       Optional USDC token contract ID; if unset, resolved from
#                    the local network's default asset or created via SAC.

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"

# shellcheck source=scripts/lib/common.sh
source "${SCRIPT_DIR}/lib/common.sh"

CONTAINER_NAME="${CONTAINER_NAME:-stellar-local}"
NETWORK="${NETWORK:-local}"
RPC_URL="${RPC_URL:-http://localhost:8000/soroban/rpc}"
RPC_HEALTH_URL="${RPC_HEALTH_URL:-http://localhost:8000/health}"
RPC_TIMEOUT="${RPC_TIMEOUT:-60}"
TEST_ACCOUNTS="${TEST_ACCOUNTS:-alice bob carol}"
SEED_AMOUNT="${SEED_AMOUNT:-1000000000}"
USDC_TOKEN="${USDC_TOKEN:-}"

DRY_RUN=0

usage() {
  cat <<EOF
Usage: $(basename "$0") [--dry-run] [--help]

Tear down and re-seed the local Soroban network:
  1. Stop and remove the local Soroban Docker container
  2. Restart it with stellar-quickstart and wait for RPC health
  3. Redeploy the stellarsettle contract
  4. Create/fund test identities and seed them with USDC

Options:
  --dry-run   Print commands without executing them
  --help      Show this help message and exit

Environment overrides:
  CONTAINER_NAME  Docker container name (default: ${CONTAINER_NAME})
  NETWORK         Stellar network alias (default: ${NETWORK})
  RPC_URL         Local RPC endpoint (default: ${RPC_URL})
  RPC_HEALTH_URL  RPC health endpoint (default: ${RPC_HEALTH_URL})
  RPC_TIMEOUT     Seconds to wait for RPC health (default: ${RPC_TIMEOUT})
  TEST_ACCOUNTS   Space-separated test identity names (default: "${TEST_ACCOUNTS}")
  SEED_AMOUNT     USDC amount seeded per account (default: ${SEED_AMOUNT})
  USDC_TOKEN      Optional USDC token contract ID
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --dry-run)
      DRY_RUN=1
      shift
      ;;
    --help|-h)
      usage
      exit 0
      ;;
    *)
      echo "Unknown option: $1" >&2
      usage >&2
      exit 2
      ;;
  esac
done

# Run a command, or print it when in dry-run mode.
run() {
  if [[ "${DRY_RUN}" -eq 1 ]]; then
    echo "[dry-run] $*"
  else
    echo "+ $*"
    "$@"
  fi
}

# Logging helpers (fall back to plain echo if common.sh doesn't define them).
log_info() {
  if declare -F info >/dev/null 2>&1; then
    info "$@"
  else
    echo "[info] $*"
  fi
}

log_warn() {
  if declare -F warn >/dev/null 2>&1; then
    warn "$@"
  else
    echo "[warn] $*" >&2
  fi
}

log_error() {
  if declare -F error >/dev/null 2>&1; then
    error "$@"
  else
    echo "[error] $*" >&2
  fi
}

require_cmd() {
  local cmd="$1"
  if ! command -v "${cmd}" >/dev/null 2>&1; then
    log_error "Required command not found: ${cmd}"
    exit 1
  fi
}

# ---------------------------------------------------------------------------
# Preflight checks
# ---------------------------------------------------------------------------
preflight() {
  log_info "Running preflight checks..."
  require_cmd docker
  require_cmd stellar
  require_cmd curl

  if [[ "${DRY_RUN}" -eq 0 ]]; then
    if ! docker info >/dev/null 2>&1; then
      log_error "Docker daemon is not running or not accessible."
      exit 1
    fi
  fi
}

# ---------------------------------------------------------------------------
# Step 1: Stop and remove the local Soroban container
# ---------------------------------------------------------------------------
stop_and_remove_container() {
  log_info "Stopping and removing local Soroban container (${CONTAINER_NAME})..."

  # Prefer the stellar CLI container stop when available; fall back to docker.
  if command -v stellar >/dev/null 2>&1; then
    run stellar container stop "${NETWORK}" || true
  fi

  # Force-remove the container if it still exists.
  if [[ "${DRY_RUN}" -eq 1 ]]; then
    echo "[dry-run] docker rm -f ${CONTAINER_NAME}"
  else
    if docker ps -a --format '{{.Names}}' | grep -qx "${CONTAINER_NAME}"; then
      run docker rm -f "${CONTAINER_NAME}"
    else
      log_info "Container ${CONTAINER_NAME} not present; nothing to remove."
    fi
  fi
}

# ---------------------------------------------------------------------------
# Step 2: Restart with stellar-quickstart and wait for RPC health
# ---------------------------------------------------------------------------
start_container() {
  log_info "Starting local Soroban container with stellar-quickstart..."
  run stellar container start "${NETWORK}" --name "${CONTAINER_NAME}" || \
    run stellar container start "${NETWORK}"
}

wait_for_rpc() {
  log_info "Waiting for RPC health endpoint (${RPC_HEALTH_URL})..."

  if [[ "${DRY_RUN}" -eq 1 ]]; then
    echo "[dry-run] curl -fsS ${RPC_HEALTH_URL} (timeout ${RPC_TIMEOUT}s)"
    return 0
  fi

  local elapsed=0
  local interval=1
  while (( elapsed < RPC_TIMEOUT )); do
    if curl -fsS "${RPC_HEALTH_URL}" >/dev/null 2>&1; then
      log_info "RPC is healthy after ${elapsed}s."
      return 0
    fi
    sleep "${interval}"
    elapsed=$(( elapsed + interval ))
  done

  log_error "RPC did not become healthy within ${RPC_TIMEOUT}s."
  exit 1
}

# ---------------------------------------------------------------------------
# Step 3: Redeploy the stellarsettle contract
# ---------------------------------------------------------------------------
redeploy_contract() {
  log_info "Redeploying stellarsettle contract..."

  local contract_dir="${REPO_ROOT}/contracts/stellarsettle"
  if [[ -f "${contract_dir}/Makefile" ]]; then
    run make -C "${contract_dir}" deploy-local
  else
    log_warn "No Makefile found at ${contract_dir}; attempting direct deploy."
    run stellar contract deploy \
      --wasm "${contract_dir}/target/wasm32-unknown-unknown/release/stellarsettle.wasm" \
      --source deployer \
      --network "${NETWORK}"
  fi
}

# ---------------------------------------------------------------------------
# Step 4: Create/fund test identities and seed them with USDC
# ---------------------------------------------------------------------------
ensure_identity() {
  local name="$1"
  if [[ "${DRY_RUN}" -eq 1 ]]; then
    echo "[dry-run] stellar keys generate ${name} --network ${NETWORK} --fund"
    return 0
  fi
  if stellar keys address "${name}" >/dev/null 2>&1; then
    log_info "Identity ${name} already exists."
  else
    run stellar keys generate "${name}" --network "${NETWORK}" --fund
  fi
}

resolve_usdc_token() {
  if [[ -n "${USDC_TOKEN}" ]]; then
    echo "${USDC_TOKEN}"
    return 0
  fi

  # Try to resolve the USDC SAC for the local network.
  if [[ "${DRY_RUN}" -eq 1 ]]; then
    echo "[dry-run] stellar contract id asset --asset native --network ${NETWORK}"
    echo "PLACEHOLDER_USDC_TOKEN"
    return 0
  fi

  local token
  token="$(stellar contract id asset --asset native --network "${NETWORK}" 2>/dev/null || true)"
  if [[ -z "${token}" ]]; then
    log_warn "Could not resolve USDC token contract; skipping USDC seeding."
    echo ""
    return 0
  fi
  echo "${token}"
}

seed_accounts() {
  log_info "Creating and funding test identities: ${TEST_ACCOUNTS}"

  local token
  token="$(resolve_usdc_token)"

  local name
  for name in ${TEST_ACCOUNTS}; do
    ensure_identity "${name}"

    if [[ -z "${token}" ]]; then
      log_warn "No USDC token available; skipping seed for ${name}."
      continue
    fi

    log_info "Seeding ${name} with ${SEED_AMOUNT} USDC..."
    run stellar contract invoke \
      --id "${token}" \
      --source "${name}" \
      --network "${NETWORK}" \
      -- mint \
      --to "$(stellar keys address "${name}" 2>/dev/null || echo "${name}")" \
      --amount "${SEED_AMOUNT}"
  done
}

# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------
main() {
  local start_ts
  start_ts="$(date +%s)"

  preflight
  stop_and_remove_container
  start_container
  wait_for_rpc
  redeploy_contract
  seed_accounts

  local end_ts
  end_ts="$(date +%s)"
  log_info "Local network reset complete in $(( end_ts - start_ts ))s."
}

main "$@"