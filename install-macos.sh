#!/bin/bash
set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "$0")" && pwd)"
PORT="${1:-3115}"

cd "$PROJECT_ROOT"

echo "[1/4] Installing dependencies..."
npm install
( cd backend && npm install )
( cd frontend && npm install )

echo "[2/4] Building backend..."
( cd backend && npm run build )

echo "[3/4] Deploying macOS service..."
chmod +x "$PROJECT_ROOT/deploy-release.sh" "$PROJECT_ROOT/clawui-macos-run.sh" "$PROJECT_ROOT/clawui-macos-stop.sh"
"$PROJECT_ROOT/deploy-release.sh" "$PORT"

echo "[4/4] Done"
echo "Frontend: http://localhost:$PORT"
echo "Backend:  http://localhost:3110"
