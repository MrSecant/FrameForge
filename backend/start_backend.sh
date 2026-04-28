#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────
# start_backend.sh  —  FrameForge Video Generation Backend
# ─────────────────────────────────────────────────────────
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo ""
echo "╔══════════════════════════════════════════╗"
echo "║   FrameForge  —  Backend Startup         ║"
echo "╚══════════════════════════════════════════╝"
echo ""

# ── 1. Python environment ──────────────────────────────
if [ ! -d ".venv" ]; then
  echo "▶ Creating virtual environment…"
  python3 -m venv .venv
fi

source .venv/bin/activate
echo "▶ Python: $(python --version)"

# ── 2. Install / upgrade dependencies ─────────────────
echo "▶ Installing dependencies…"
pip install -q --upgrade pip
pip install -q -r requirements.txt

# ── 3. GPU check ───────────────────────────────────────
python - <<'PY'
import torch
if torch.cuda.is_available():
    print(f"✔ CUDA available — {torch.cuda.get_device_name(0)}")
else:
    print("⚠  No GPU detected — inference will run on CPU (slow!)")
PY

# ── 4. Output directories ──────────────────────────────
mkdir -p outputs uploads
echo "▶ Output dirs: outputs/  uploads/"

# ── 5. Launch FastAPI ──────────────────────────────────
echo ""
echo "▶ Starting API server on http://0.0.0.0:8000"
echo "   Health check: http://localhost:8000/api/health"
echo ""
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
