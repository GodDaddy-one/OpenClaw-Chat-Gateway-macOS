#!/bin/bash
set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "$0")" && pwd)"
VERSION_TAG="${1:-macos-compatible}"
OUT_NAME="OpenClaw-Chat-Gateway-${VERSION_TAG}.tar.gz"
OUT_PATH="$PROJECT_ROOT/$OUT_NAME"

cd "$PROJECT_ROOT"
rm -f "$OUT_PATH"

tar \
  --exclude="$OUT_NAME" \
  --exclude='.git' \
  --exclude='node_modules' \
  --exclude='frontend/node_modules' \
  --exclude='backend/node_modules' \
  --exclude='.clawui' \
  --exclude='.clawui_dev' \
  --exclude='.clawui_release' \
  --exclude='.clawui_logs' \
  --exclude='.clawui_pids' \
  --exclude='*.log' \
  -czf "$OUT_PATH" .

echo "$OUT_PATH"
