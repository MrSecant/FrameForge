#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────
# start_frontend.sh  —  FrameForge Video Generation UI
# ─────────────────────────────────────────────────────────
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo ""
echo "╔══════════════════════════════════════════╗"
echo "║   FrameForge  —  Frontend Startup        ║"
echo "╚══════════════════════════════════════════╝"
echo ""

# ── Install dependencies ───────────────────────────────
if [ ! -d "node_modules" ]; then
  echo "▶ Installing npm packages…"
  npm install
else
  echo "▶ node_modules found — skipping install"
fi

# ── Dev server ─────────────────────────────────────────
echo ""
echo "▶ Starting dev server on http://localhost:3000"
echo "   API proxy → http://localhost:8000"
echo ""
npm run dev
