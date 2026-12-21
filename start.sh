#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
CLIENT_DIR="$ROOT_DIR/client"
PORT="${PORT:-8000}"
REBUILD=false

if [[ "${1:-}" == "--build" ]]; then
  REBUILD=true
fi

# 1. Start PostgreSQL if not already accepting connections on port 5432.
if command -v pg_isready >/dev/null 2>&1; then
  if ! pg_isready -h 127.0.0.1 -p 5432 >/dev/null 2>&1; then
    if command -v brew >/dev/null 2>&1; then
      echo "Starting PostgreSQL..."
      brew services start postgresql@16 >/dev/null 2>&1 || true
      sleep 2
    fi
  fi
fi

# 2. Ensure backend virtualenv and dependencies exist.
if [[ ! -d "$BACKEND_DIR/.venv" ]]; then
  echo "Creating Python virtualenv..."
  python3 -m venv "$BACKEND_DIR/.venv"
fi
# shellcheck source=/dev/null
source "$BACKEND_DIR/.venv/bin/activate"

if [[ ! -f "$BACKEND_DIR/.env" ]]; then
  echo "Missing backend/.env. Copy backend/.env.example to backend/.env and configure PostgreSQL credentials."
  exit 1
fi

if ! python -c "import django, rest_framework, corsheaders, psycopg, whitenoise, gunicorn" >/dev/null 2>&1; then
  echo "Installing backend Python dependencies..."
  pip install -r "$BACKEND_DIR/requirements.txt"
fi

# 3. Apply migrations and idempotently seed sample data.
cd "$BACKEND_DIR"
python manage.py migrate --noinput
python manage.py seed_rates

# 4. Build React UI if client/dist is missing or --build was passed.
if [[ "$REBUILD" == true || ! -f "$CLIENT_DIR/dist/index.html" ]]; then
  echo "Building React frontend..."
  cd "$CLIENT_DIR"
  if command -v pnpm >/dev/null 2>&1; then
    pnpm install --prefer-offline
    pnpm run build
  else
    npm install
    npm run build
  fi
  cd "$BACKEND_DIR"
fi

# 5. Remind if no login users exist yet.
USER_COUNT="$(python -c "import os, django; os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings'); django.setup(); from django.contrib.auth import get_user_model; print(get_user_model().objects.count())")"
if [[ "$USER_COUNT" == "0" ]]; then
  echo ""
  echo "No user accounts found yet. Create accounts in another terminal with:"
  echo "  cd $BACKEND_DIR && source .venv/bin/activate"
  echo "  python manage.py create_dashboard_user --username office_admin --role admin"
  echo "  python manage.py create_dashboard_user --username office_user --role user"
  echo ""
fi

URL="http://127.0.0.1:${PORT}"
echo ""
echo "Vessel Market Dashboard running at: $URL"
echo "Press Ctrl+C to stop."
echo ""

# Open browser once (macOS) if available.
if command -v open >/dev/null 2>&1; then
  (sleep 1.2 && open "$URL") >/dev/null 2>&1 &
fi

exec python manage.py runserver "127.0.0.1:${PORT}"
