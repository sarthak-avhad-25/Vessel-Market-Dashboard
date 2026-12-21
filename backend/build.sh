#!/usr/bin/env bash
set -euo pipefail

BACKEND_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$BACKEND_DIR/.." && pwd)"
CLIENT_DIR="$ROOT_DIR/client"

echo "==> Installing Django backend dependencies"
pip install --upgrade pip
pip install -r "$BACKEND_DIR/requirements.txt"

echo "==> Building React frontend"
cd "$CLIENT_DIR"
npm install --include=dev --no-audit --no-fund
npm run build

echo "==> Collecting Django static files"
cd "$BACKEND_DIR"
python manage.py collectstatic --noinput

echo "==> Build complete"
