#!/usr/bin/env bash
# Universal Throat — 30-second local quickstart (pure-Rust FDTD CLI & OpenAI TTS API)
#
# Usage:
#   ./quickstart.sh                                  # Build chimera-cli & synthesize ./quickstart.wav
#   ./quickstart.sh "Hello from a physical throat."  # Synthesize custom text
#   ./quickstart.sh --serve                          # Launch OpenAI-compatible API on :8780
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

if ! command -v cargo >/dev/null 2>&1; then
  echo "Error: Rust toolchain (cargo) not found. Install via https://rustup.rs" >&2
  exit 1
fi

BIN="$ROOT/target/release/chimera"
if [[ ! -x "$BIN" ]]; then
  echo "[1/2] Building native Rust FDTD engine (chimera-cli --release)..."
  cargo build --release -p chimera-cli
else
  echo "[1/2] Using existing release binary: $BIN"
fi

if [[ "${1:-}" == "--serve" ]]; then
  if ! command -v python3 >/dev/null 2>&1; then
    echo "Error: python3 not found." >&2
    exit 1
  fi
  if ! python3 -c "import fastapi, uvicorn, multipart" >/dev/null 2>&1; then
    echo "Installing API server Python dependencies (fastapi, uvicorn, python-multipart)..."
    python3 -m pip install -r tools/api-server/requirements.txt
  fi
  if ! command -v ffmpeg >/dev/null 2>&1; then
    echo "Warning: ffmpeg not found on PATH. WAV works out of the box, but MP3/Opus (used by SillyTavern & Open WebUI) requires ffmpeg." >&2
  fi
  echo "[2/2] Starting OpenAI-compatible Universal Throat API at http://127.0.0.1:8780/docs"
  exec python3 tools/api-server/server.py --host 0.0.0.0 --port 8780
fi

TEXT="${1:-Every sound here is air moving through a simulated throat.}"
OUT_STEM="${2:-quickstart}"
OUT_STEM="${OUT_STEM%.wav}"
BODY="${3:-female}"

echo "[2/2] Synthesizing 48 kHz pure-physics English WAV -> ${OUT_STEM}.wav"
"$BIN" render text "$OUT_STEM" "$TEXT" "$BODY" --conformer

OUT="${OUT_STEM}.wav"
echo ""
echo "Done! Wrote $OUT ($(wc -c < "$OUT" | tr -d ' ') bytes)."
echo "Next steps:"
echo "  • OpenAI-compatible local TTS server: ./quickstart.sh --serve"
echo "  • Open WebUI zero-GPU stack:          docker compose -f docker-compose.openwebui.yml up --build"
echo "  • Real-time FDTD CPU benchmark:       cargo run --release -p chimera --example bench"
echo "  • DAW plugin (CLAP/VST3/AU):          cargo build --profile plugin -p chimera-plugin"
