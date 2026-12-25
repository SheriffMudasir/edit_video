#!/usr/bin/env bash
set -euo pipefail

# Idempotent environment setup for edit_video (FFmpeg, Noto Yoruba fonts,
# Remotion headless Chromium dependencies, Node.js packages, and Python SDKs).

if ! command -v ffmpeg >/dev/null 2>&1 || ! command -v sox >/dev/null 2>&1; then
  sudo apt-get update
  sudo DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
    ffmpeg \
    sox \
    libsox-fmt-all \
    fonts-dejavu-core \
    fonts-liberation \
    fonts-noto-core \
    fonts-noto-color-emoji \
    ca-certificates \
    libnss3 \
    libatk1.0-0t64 \
    libatk-bridge2.0-0t64 \
    libcups2t64 \
    libdrm2 \
    libxkbcommon0 \
    libxcomposite1 \
    libxdamage1 \
    libxfixes3 \
    libxrandr2 \
    libgbm1 \
    libasound2t64 \
    libpango-1.0-0 \
    libcairo2 \
    libatspi2.0-0t64 \
    libglib2.0-0t64 \
    libx11-xcb1 \
    libxcb-dri3-0
fi

mkdir -p raw public/media out
touch raw/.gitkeep public/media/.gitkeep out/.gitkeep

if [ -f package-lock.json ]; then
  npm ci --no-audit --no-fund
else
  npm install --no-audit --no-fund
fi

npx remotion browser ensure
python3 -m pip install --no-cache-dir -r requirements.txt
