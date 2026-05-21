#!/usr/bin/env bash
# Run scripts/railway-watch.sh for agents 0–5 in parallel; print a one-line matrix per agent.
# Each row: agent label dev preprod prod (CRH compact from railway-watch.sh; -=Railway skip).
# Exit non-zero if any agent fails CI, HTTP, or a non-SKIP Railway check.
#
# Optional: HEIR_WATCH_JOBS (unused; all six run in parallel via background shells).

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

tmp="${TMPDIR:-/tmp}/heir-railway-watch-all.$$"
mkdir -p "$tmp"
cleanup() { rm -rf "$tmp"; }
trap cleanup EXIT

pids=()
for n in 0 1 2 3 4 5; do
  (
    set +e
    out="$("$ROOT/scripts/railway-watch.sh" "$n" --json-summary 2>"$tmp/err-$n")"
    ec=$?
    set -e
    printf '%s\n' "$out" >"$tmp/out-$n.json"
    echo "$ec" >"$tmp/ec-$n"
  ) &
  pids+=("$!")
done

for pid in "${pids[@]}"; do
  wait "$pid"
done

echo "agent  service        dev    preprod prod   (C=CI R=Railway H=HTTP ok; -=Railway skip; lowercase=fail)"
echo "------  -------------  -----  -------  -----"

overall=0
for n in 0 1 2 3 4 5; do
  if [[ ! -f "$tmp/out-$n.json" ]]; then
    printf "%-7s %-14s %-6s %-8s %s\n" "$n" "(missing)" "?" "?" "?"
    overall=1
    continue
  fi
  agent="$(jq -r .agent "$tmp/out-$n.json")"
  label="$(jq -r .label "$tmp/out-$n.json")"
  d="$(jq -r .dev "$tmp/out-$n.json")"
  p="$(jq -r .preprod "$tmp/out-$n.json")"
  r="$(jq -r .prod "$tmp/out-$n.json")"
  fl="$(jq -r .fail "$tmp/out-$n.json")"
  printf "%-7s %-14s %-6s %-8s %s\n" "$agent" "$label" "$d" "$p" "$r"
  if [[ "$fl" == "true" ]]; then overall=1; fi
  ec="$(cat "$tmp/ec-$n" 2>/dev/null || echo 1)"
  if [[ "$ec" != "0" ]]; then overall=1; fi
done

if [[ "$overall" -ne 0 ]]; then
  echo >&2
  echo "One or more agents failed (CI / HTTP / Railway). Per-agent stderr:" >&2
  for n in 0 1 2 3 4 5; do
    if [[ -s "$tmp/err-$n" ]]; then
      echo "--- stderr agent $n ---" >&2
      cat "$tmp/err-$n" >&2
    fi
  done
fi

exit "$overall"
