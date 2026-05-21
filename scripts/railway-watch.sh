#!/usr/bin/env bash
# Read-only health dashboard for HEIR Railway agents 0–5.
# Usage: ./scripts/railway-watch.sh <0-5> [--json-summary]
#
# GitHub: latest deploy workflow run per branch must conclude success.
# HTTP: public health URLs must return 2xx.
# Railway (optional): HEIR_RAILWAY_PROJECT_* + HEIR_RAILWAY_TOKEN_* + railway CLI;
#   latest deployment status must be SUCCESS. If unset, Railway shows SKIP (not a gate).
#
# Requires: gh, curl, jq. Optional: railway.
#
# Optional file (gitignored): scripts/railway-watch.local.env
#
# Tokens (tier-specific, else RAILWAY_TOKEN):
#   HEIR_RAILWAY_TOKEN_DEV, HEIR_RAILWAY_TOKEN_PREPROD, HEIR_RAILWAY_TOKEN_PROD
#
# Project IDs:
#   HEIR_RAILWAY_PROJECT_DEV, HEIR_RAILWAY_PROJECT_PREPROD, HEIR_RAILWAY_PROJECT_PROD
#   HEIR_RAILWAY_VERIFIER_PROD_PROJECT_ID — agent 3 prod (else falls back to PROD)
#   HEIR_RAILWAY_ELIZA_PROJECT_ID — agent 5 all tiers

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
JSON_SUMMARY=0
if [[ "${2:-}" == "--json-summary" ]]; then
  JSON_SUMMARY=1
fi

log() {
  if [[ "$JSON_SUMMARY" == 1 ]]; then
    printf '%s\n' "$*" >&2
  else
    printf '%s\n' "$*"
  fi
}

AGENT="${1:-}"
if [[ ! "$AGENT" =~ ^[0-5]$ ]]; then
  echo "usage: $0 <0-5> [--json-summary]" >&2
  exit 2
fi

for cmd in jq gh curl; do
  command -v "$cmd" >/dev/null || {
    echo "railway-watch.sh: missing required command: $cmd" >&2
    exit 2
  }
done

if [[ -f "$ROOT/scripts/railway-projects.public.env" ]]; then
  set -a
  # shellcheck source=/dev/null
  source "$ROOT/scripts/railway-projects.public.env"
  set +a
fi

if [[ -f "$ROOT/scripts/railway-watch.local.env" ]]; then
  set -a
  # shellcheck source=/dev/null
  source "$ROOT/scripts/railway-watch.local.env"
  set +a
fi

railway_bin="$(command -v railway || true)"

token_for_tier() {
  local tier="$1"
  case "$tier" in
    dev)
      if [[ -n "${HEIR_RAILWAY_TOKEN_DEV:-}" ]]; then echo "$HEIR_RAILWAY_TOKEN_DEV"
      elif [[ -n "${RAILWAY_TOKEN:-}" ]]; then echo "$RAILWAY_TOKEN"
      else echo ""; fi
      ;;
    preprod)
      if [[ -n "${HEIR_RAILWAY_TOKEN_PREPROD:-}" ]]; then echo "$HEIR_RAILWAY_TOKEN_PREPROD"
      elif [[ -n "${RAILWAY_TOKEN:-}" ]]; then echo "$RAILWAY_TOKEN"
      else echo ""; fi
      ;;
    prod)
      if [[ -n "${HEIR_RAILWAY_TOKEN_PROD:-}" ]]; then echo "$HEIR_RAILWAY_TOKEN_PROD"
      elif [[ -n "${RAILWAY_TOKEN:-}" ]]; then echo "$RAILWAY_TOKEN"
      else echo ""; fi
      ;;
  esac
}

project_for_agent_tier() {
  local agent="$1" tier="$2"
  if [[ "$agent" == "5" ]]; then
    echo "${HEIR_RAILWAY_ELIZA_PROJECT_ID:-}"
    return 0
  fi
  if [[ "$agent" == "3" && "$tier" == "prod" ]]; then
    if [[ -n "${HEIR_RAILWAY_VERIFIER_PROD_PROJECT_ID:-}" ]]; then
      echo "$HEIR_RAILWAY_VERIFIER_PROD_PROJECT_ID"
    else
      echo "${HEIR_RAILWAY_PROJECT_PROD:-}"
    fi
    return 0
  fi
  case "$tier" in
    dev) echo "${HEIR_RAILWAY_PROJECT_DEV:-}" ;;
    preprod) echo "${HEIR_RAILWAY_PROJECT_PREPROD:-}" ;;
    prod) echo "${HEIR_RAILWAY_PROJECT_PROD:-}" ;;
  esac
}

case "$AGENT" in
  0)
    LABEL="api"
    REPO="heirlabs/heir-back"
    GIT_DIR="$ROOT/heir-back"
    RAILWAY_SERVICE="api"
    BR_DEV="develop"
    BR_PRE="preprod"
    BR_PROD="main"
    WF_DEV="Deploy to Development"
    WF_PRE="Deploy to Preprod"
    WF_PROD="Deploy to Production"
    URL_DEV="https://api-dev.heir.es/api/health"
    URL_PRE="https://api-preprod.heir.es/api/health"
    URL_PROD="https://api.heir.es/api/health"
    ;;
  1)
    LABEL="front"
    REPO="heirlabs/heir-front"
    GIT_DIR="$ROOT/heir-front"
    RAILWAY_SERVICE="frontend"
    BR_DEV="develop"
    BR_PRE="preprod"
    BR_PROD="main"
    WF_DEV="Deploy to Development"
    WF_PRE="Deploy to Preprod"
    WF_PROD="Deploy to Production"
    URL_DEV="https://dev.heir.es/health"
    URL_PRE="https://preprod.heir.es/health"
    URL_PROD="https://www.heir.es/health"
    ;;
  2)
    LABEL="mcp"
    REPO="heirlabs/heir-mcp"
    GIT_DIR="$ROOT/heir-mcp"
    RAILWAY_SERVICE="heir-mcp"
    BR_DEV="develop"
    BR_PRE="preprod"
    BR_PROD="main"
    WF_DEV="Deploy to Development"
    WF_PRE="Deploy to Preprod"
    WF_PROD="Deploy to Production"
    URL_DEV="https://mcp-dev.heir.es/health"
    URL_PRE="https://mcp-preprod.heir.es/health"
    URL_PROD="https://mcp.heir.es/health"
    ;;
  3)
    LABEL="verifier"
    REPO="heirlabs/heir-verifier"
    GIT_DIR="$ROOT/heir-verifier"
    RAILWAY_SERVICE="heir-verifier"
    BR_DEV="develop"
    BR_PRE="preprod"
    BR_PROD="main"
    WF_DEV="Deploy to Development"
    WF_PRE="Deploy to Preprod"
    WF_PROD="Deploy to Production"
    URL_DEV="https://verifier-dev.heir.es/health"
    URL_PRE="https://ver-preprod.heir.es/health"
    URL_PROD="https://verifier.heir.es/health"
    ;;
  4)
    LABEL="integrations"
    REPO="heirlabs/heir-integrations"
    GIT_DIR="$ROOT/heir-integrations"
    RAILWAY_SERVICE="heir-integrations"
    BR_DEV="develop"
    BR_PRE="preprod"
    BR_PROD="main"
    WF_DEV="Deploy to Development"
    WF_PRE="Deploy to Preprod"
    WF_PROD="Deploy to Production"
    URL_DEV="https://int-dev.heir.es/health"
    URL_PRE="https://int-preprod.heir.es/health"
    URL_PROD="https://integrations.heir.es/health"
    ;;
  5)
    LABEL="eliza"
    REPO="heirlabs/heir-eliza"
    GIT_DIR="$ROOT/heir-eliza"
    RAILWAY_SERVICE="heir-eliza"
    BR_DEV="develop"
    BR_PRE="preprod"
    BR_PROD="main"
    WF_DEV="Deploy to Development"
    WF_PRE="Deploy to Preprod"
    WF_PROD="Deploy to Production"
    URL_DEV="https://eliza-dev.heir.es/health"
    URL_PRE="https://eliza-preprod.heir.es/health"
    URL_PROD="https://eliza.heir.es/health"
    ;;
esac

RAIL_ENV_DEV="development"
RAIL_ENV_PRE="preproduction"
RAIL_ENV_PROD="production"

if [[ ! -d "$GIT_DIR/.git" ]]; then
  echo "agent $AGENT ($LABEL): missing git repo at $GIT_DIR" >&2
  exit 2
fi

git -C "$GIT_DIR" fetch --all --prune

check_gh_deploy() {
  local branch="$1" workflow="$2"
  local json conclusion status
  json="$(gh run list --repo "$REPO" --branch "$branch" --workflow "$workflow" --limit 1 --json conclusion,status,url,displayTitle 2>/dev/null)" || json='[]'
  conclusion="$(echo "$json" | jq -r '.[0].conclusion // "none"')"
  status="$(echo "$json" | jq -r '.[0].status // "none"')"
  if [[ "$conclusion" == "success" ]]; then
    echo "OK"
    return 0
  fi
  echo "CI:${conclusion}/${status}"
  return 1
}

check_railway() {
  local tier="$1" rail_env="$2"
  local tok proj json st
  tok="$(token_for_tier "$tier")"
  proj="$(project_for_agent_tier "$AGENT" "$tier")"
  if [[ -z "$railway_bin" || -z "$tok" || -z "$proj" ]]; then
    echo "SKIP"
    return 0
  fi
  json="$(
    RAILWAY_TOKEN="$tok" RAILWAY_PROJECT_ID="$proj" \
      "$railway_bin" deployment list \
      --service "$RAILWAY_SERVICE" \
      --environment "$rail_env" \
      --limit 1 \
      --json 2>/dev/null
  )" || json='[]'
  st="$(echo "$json" | jq -r '.[0].status // "none"')"
  if [[ "$st" == "SUCCESS" ]]; then
    echo "OK"
    return 0
  fi
  echo "RUN:${st}"
  return 1
}

railway_logs_snippet() {
  local tier="$1" rail_env="$2"
  local tok proj
  tok="$(token_for_tier "$tier")"
  proj="$(project_for_agent_tier "$AGENT" "$tier")"
  if [[ -z "$railway_bin" || -z "$tok" || -z "$proj" ]]; then
    return 0
  fi
  RAILWAY_TOKEN="$tok" RAILWAY_PROJECT_ID="$proj" \
    "$railway_bin" logs \
    --service "$RAILWAY_SERVICE" \
    --environment "$rail_env" \
    --deployment \
    -n 25 2>/dev/null | tail -n 8 || true
}

check_http() {
  local url="$1"
  local code
  code="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 20 "$url" 2>/dev/null)" || code="000"
  if [[ "$code" =~ ^2 ]]; then
    echo "OK"
    return 0
  fi
  echo "HEALTH:${code}"
  return 1
}

run_tier() {
  local name="$1" branch="$2" wf="$3" tier="$4" rail_env="$5" url="$6"
  local c_ci c_rly c_http
  set +e
  c_ci="$(check_gh_deploy "$branch" "$wf")"
  c_rly="$(check_railway "$tier" "$rail_env")"
  c_http="$(check_http "$url")"
  set -e
  printf "%-8s | CI: %-16s | Railway: %-12s | HTTP: %s\n" "$name" "$c_ci" "$c_rly" "$c_http" >&2
  if [[ "$c_rly" != OK && "$c_rly" != SKIP ]]; then
    railway_logs_snippet "$tier" "$rail_env" | tail -n 8 | sed 's/^/           | log: /' >&2 || true
  fi
  printf '%s\t%s\t%s\n' "$c_ci" "$c_rly" "$c_http"
}

fail=0

gate_ci_http() {
  local ci="$1" http="$2"
  if [[ "$ci" != OK ]]; then return 1; fi
  if [[ "$http" != OK ]]; then return 1; fi
  return 0
}

gate_railway() {
  local r="$1"
  if [[ "$r" == OK || "$r" == SKIP ]]; then return 0; fi
  return 1
}

log "=== agent $AGENT — $LABEL ($REPO) ==="
log "Railway service: $RAILWAY_SERVICE | envs: $RAIL_ENV_DEV / $RAIL_ENV_PRE / $RAIL_ENV_PROD"
log ""

mapfile -t OUT_DEV < <(run_tier dev "$BR_DEV" "$WF_DEV" dev "$RAIL_ENV_DEV" "$URL_DEV" | tail -1)
mapfile -t OUT_PRE < <(run_tier preprod "$BR_PRE" "$WF_PRE" preprod "$RAIL_ENV_PRE" "$URL_PRE" | tail -1)
mapfile -t OUT_PROD < <(run_tier prod "$BR_PROD" "$WF_PROD" prod "$RAIL_ENV_PROD" "$URL_PROD" | tail -1)

IFS=$'\t' read -r d_ci d_rly d_http <<<"${OUT_DEV[0]}"
IFS=$'\t' read -r p_ci p_rly p_http <<<"${OUT_PRE[0]}"
IFS=$'\t' read -r r_ci r_rly r_http <<<"${OUT_PROD[0]}"

log ""
log "=== matrix (agent $AGENT $LABEL) ==="
log "$(printf "%-8s  %-16s  %-12s  %s" "tier" "CI" "Railway" "HTTP")"
log "$(printf "%-8s  %-16s  %-12s  %s" "dev" "$d_ci" "$d_rly" "$d_http")"
log "$(printf "%-8s  %-16s  %-12s  %s" "preprod" "$p_ci" "$p_rly" "$p_http")"
log "$(printf "%-8s  %-16s  %-12s  %s" "prod" "$r_ci" "$r_rly" "$r_http")"

compact() {
  local ci="$1" rly="$2" http="$3"
  local c r h
  [[ "$ci" == OK ]] && c=C || c=c
  if [[ "$rly" == OK ]]; then
    r=R
  elif [[ "$rly" == SKIP ]]; then
    r='-'
  else
    r=r
  fi
  [[ "$http" == OK ]] && h=H || h=h
  printf '%s%s%s' "$c" "$r" "$h"
}

C_DEV="$(compact "$d_ci" "$d_rly" "$d_http")"
C_PRE="$(compact "$p_ci" "$p_rly" "$p_http")"
C_PROD="$(compact "$r_ci" "$r_rly" "$r_http")"

log ""
log "Compact (C/c=CI, -=Railway skipped, R/r=Railway, H/h=HTTP): dev=$C_DEV preprod=$C_PRE prod=$C_PROD"

if ! gate_ci_http "$d_ci" "$d_http"; then fail=1; fi
if ! gate_ci_http "$p_ci" "$p_http"; then fail=1; fi
if ! gate_ci_http "$r_ci" "$r_http"; then fail=1; fi
if ! gate_railway "$d_rly"; then fail=1; fi
if ! gate_railway "$p_rly"; then fail=1; fi
if ! gate_railway "$r_rly"; then fail=1; fi

summary_json="$(
  jq -n \
    --argjson agent "$AGENT" \
    --arg label "$LABEL" \
    --arg dev "$C_DEV" \
    --arg pre "$C_PRE" \
    --arg prd "$C_PROD" \
    --argjson fail "$fail" \
    '{agent: $agent, label: $label, dev: $dev, preprod: $pre, prod: $prd, fail: ($fail != 0)}'
)"

if [[ "$JSON_SUMMARY" == 1 ]]; then
  printf '%s\n' "$summary_json"
fi

exit "$fail"
