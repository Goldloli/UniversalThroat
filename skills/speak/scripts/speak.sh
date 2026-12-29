#!/usr/bin/env bash
# Universal Throat v2 — Agent Skill helper wrapper around native `chimera-cli`.
#
# Usage:
#   bash skills/speak/scripts/speak.sh "Hello world." [out_stem] [male|female|child]
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
TEXT="${1:-Every sound comes from air and geometry.}"
OUT_STEM="${2:-$ROOT/out/speech}"
OUT_STEM="${OUT_STEM%.wav}"
BODY="${3:-female}"

mkdir -p "$(dirname "$OUT_STEM")"

BIN="$ROOT/target/release/chimera"
if [[ ! -x "$BIN" ]]; then
  echo "Building native Rust FDTD engine (chimera-cli --release)..." >&2
  (cd "$ROOT" && cargo build --release -p chimera-cli)
fi

(cd "$ROOT" && "$BIN" render text "$OUT_STEM" "$TEXT" "$BODY" --conformer)
echo "Wrote ${OUT_STEM}.wav"
