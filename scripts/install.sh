#!/usr/bin/env bash
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

if [ ! -d node_modules ]; then
  echo "Installing pdf skill dependencies..."
  npm install --no-audit --no-fund
else
  echo "Dependencies already installed."
fi

# Ensure Chromium is downloaded for Puppeteer
if ! npx puppeteer browsers ls 2>/dev/null | grep -q "chrome@"; then
  echo "Installing Chromium for Puppeteer..."
  npx puppeteer browsers install chrome
else
  echo "Chromium already installed."
fi
