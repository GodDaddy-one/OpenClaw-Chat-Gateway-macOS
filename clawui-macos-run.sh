#!/bin/bash
set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "$0")" && pwd)"
PORT="${1:-3115}"
BACKEND_PORT="${BACKEND_PORT:-3110}"
DATA_DIR="${CLAWUI_DATA_DIR:-.clawui_release}"
LOG_DIR="$PROJECT_ROOT/.clawui_logs"
PID_DIR="$PROJECT_ROOT/.clawui_pids"

mkdir -p "$LOG_DIR" "$PID_DIR"

stop_existing() {
  for name in backend frontend; do
    pidfile="$PID_DIR/$name.pid"
    if [ -f "$pidfile" ]; then
      pid="$(cat "$pidfile" 2>/dev/null || true)"
      if [ -n "${pid:-}" ] && kill -0 "$pid" 2>/dev/null; then
        kill "$pid" 2>/dev/null || true
        sleep 1
        kill -9 "$pid" 2>/dev/null || true
      fi
      rm -f "$pidfile"
    fi
  done
}

stop_existing
pkill -f "node dist/index.js" 2>/dev/null || true
pkill -f "vite preview --port $PORT" 2>/dev/null || true
sleep 1

cd "$PROJECT_ROOT/backend"
PORT="$BACKEND_PORT" CLAWUI_DATA_DIR="$DATA_DIR" nohup npm start >"$LOG_DIR/backend.log" 2>&1 &
echo $! > "$PID_DIR/backend.pid"

cd "$PROJECT_ROOT/frontend"
BACKEND_PORT="$BACKEND_PORT" FRONTEND_PORT="$PORT" nohup npm run dev -- --host 0.0.0.0 --port "$PORT" >"$LOG_DIR/frontend.log" 2>&1 &
echo $! > "$PID_DIR/frontend.pid"

sleep 2

echo "ClawUI started"
echo "Frontend: http://127.0.0.1:$PORT"
echo "Backend:  http://127.0.0.1:$BACKEND_PORT"
echo "Logs: $LOG_DIR"
