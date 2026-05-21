#!/usr/bin/env bash
# Build a fresh public snapshot from chore/open-source-snapshot (no git history).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="${1:-/tmp/heir-open-snapshot}"
BRANCH="${SNAPSHOT_BRANCH:-chore/open-source-snapshot}"

cd "$ROOT"
git fetch origin 2>/dev/null || true
git checkout "$BRANCH"

rm -rf "$OUT"
mkdir -p "$OUT"
git archive --format=tar HEAD | tar -x -C "$OUT"

cd "$OUT"
if [ ! -d .git ]; then
  git init -b main
  git add .
  git commit -m "Initial public release v1.0.0"
fi

echo "Snapshot ready at: $OUT"
echo "Next: cd $OUT && gh repo create heirlabs/heir-open --public --source=. --remote=origin && git push -u origin main"
