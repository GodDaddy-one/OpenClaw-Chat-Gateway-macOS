#!/bin/bash
set -e

PROJECT_ROOT="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
OS="$(uname -s)"
CLAWUI_PORT=${1:-3115}
SERVICE_NAME="clawui-${CLAWUI_PORT}"
BACKEND_PORT=3110

echo "Deploying OpenClaw Chat Gateway (Consolidated)..."
echo "Project Path:  $PROJECT_ROOT"
echo "Service Port:  $CLAWUI_PORT"
echo "Service Name:  $SERVICE_NAME"
echo "OS:           $OS"

echo "Installing dependencies..."
cd "$PROJECT_ROOT"
npm install
cd backend && npm install && cd ..
cd frontend && npm install && cd ..
chmod +x "$PROJECT_ROOT/clawui-macos-run.sh" "$PROJECT_ROOT/clawui-macos-stop.sh" 2>/dev/null || true

echo "Building projects..."
npm run build

echo "Patching OpenClaw configuration for local backend connections..."
node backend/patch-config.js || echo "Warning: Failed to patch OpenClaw config automatically."

if [ "$OS" = "Darwin" ]; then
    AGENT_DIR="$HOME/Library/LaunchAgents"
    PLIST_PATH="$AGENT_DIR/$SERVICE_NAME.plist"
    mkdir -p "$AGENT_DIR"

    cat > "$PLIST_PATH" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>$SERVICE_NAME</string>
  <key>ProgramArguments</key>
  <array>
    <string>$PROJECT_ROOT/clawui-macos-run.sh</string>
    <string>$CLAWUI_PORT</string>
  </array>
  <key>WorkingDirectory</key>
  <string>$PROJECT_ROOT</string>
  <key>RunAtLoad</key>
  <true/>
  <key>KeepAlive</key>
  <false/>
  <key>StandardOutPath</key>
  <string>$PROJECT_ROOT/.clawui_logs/launchagent.out.log</string>
  <key>StandardErrorPath</key>
  <string>$PROJECT_ROOT/.clawui_logs/launchagent.err.log</string>
  <key>EnvironmentVariables</key>
  <dict>
    <key>CLAWUI_DATA_DIR</key>
    <string>.clawui_release</string>
    <key>BACKEND_PORT</key>
    <string>$BACKEND_PORT</string>
  </dict>
</dict>
</plist>
EOF

    mkdir -p "$PROJECT_ROOT/.clawui_logs"
    launchctl unload "$PLIST_PATH" >/dev/null 2>&1 || true
    launchctl load "$PLIST_PATH"
    "$PROJECT_ROOT/clawui-macos-run.sh" "$CLAWUI_PORT"

    LOCAL_IP=$(ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null || echo "localhost")
    echo "------------------------------------------------"
    echo "Deployment complete (macOS)!"
    echo "Local Access:   http://localhost:$CLAWUI_PORT"
    echo "Network Access: http://$LOCAL_IP:$CLAWUI_PORT"
    echo "Backend API:    http://localhost:$BACKEND_PORT"
    echo "LaunchAgent:    $PLIST_PATH"
    echo "Stop with:      $PROJECT_ROOT/clawui-macos-stop.sh"
    echo "------------------------------------------------"
    exit 0
fi

SERVICE_DIR="$HOME/.config/systemd/user"
echo "Setting up systemd service..."
mkdir -p "$SERVICE_DIR"

if [ "$CLAWUI_PORT" == "3115" ] && [ -f "$SERVICE_DIR/clawui.service" ]; then
    echo "Transitioning from legacy clawui.service to $SERVICE_NAME.service..."
    systemctl --user stop clawui.service 2>/dev/null || true
    systemctl --user disable clawui.service 2>/dev/null || true
    rm -f "$SERVICE_DIR/clawui.service"
fi

cp "$PROJECT_ROOT/clawui.service" "$SERVICE_DIR/$SERVICE_NAME.service"
sed -i "s|WorkingDirectory=.*|WorkingDirectory=$PROJECT_ROOT/backend|" "$SERVICE_DIR/$SERVICE_NAME.service"
sed -i "s/Environment=PORT=.*/Environment=PORT=$CLAWUI_PORT/" "$SERVICE_DIR/$SERVICE_NAME.service"
sed -i "s/Description=.*/Description=ClawUI Service (Port $CLAWUI_PORT)/" "$SERVICE_DIR/$SERVICE_NAME.service"

echo "Reloading systemd daemon..."
systemctl --user daemon-reload

echo "Enabling and starting service $SERVICE_NAME..."
systemctl --user enable "$SERVICE_NAME.service"
systemctl --user restart "$SERVICE_NAME.service"

echo "Enabling lingering for user $(whoami)..."
if command -v loginctl >/dev/null 2>&1; then
    sudo loginctl enable-linger $(whoami) || echo "Warning: Could not enable lingering. Manual action may be required: sudo loginctl enable-linger $(whoami)"
fi

LOCAL_IP=$(hostname -I | awk '{print $1}')
[ -z "$LOCAL_IP" ] && LOCAL_IP="localhost"

echo "------------------------------------------------"
echo "Deployment complete!"
echo "Local Access:   http://localhost:$CLAWUI_PORT"
echo "Network Access: http://$LOCAL_IP:$CLAWUI_PORT"
echo "------------------------------------------------"
echo "Check status with: systemctl --user status $SERVICE_NAME"
