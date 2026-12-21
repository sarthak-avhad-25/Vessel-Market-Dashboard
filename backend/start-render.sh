#!/usr/bin/env bash
set -euo pipefail

BACKEND_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$BACKEND_DIR"

echo "==> Applying safe database migrations (existing data preserved)"
python manage.py migrate --noinput

if [[ "${SEED_SAMPLE_DATA:-false}" == "true" ]]; then
  echo "==> Running idempotent sample data seed (existing data preserved)"
  python manage.py seed_rates
fi

# Optional one-time Office Admin bootstrap (useful on Render Free plan where Shell is unavailable).
# Never overwrites an existing user and stores no passwords in Git.
if [[ -n "${ADMIN_USERNAME:-}" && -n "${ADMIN_PASSWORD:-}" ]]; then
  if ! python -c "import os, django; os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings'); django.setup(); from django.contrib.auth import get_user_model; raise SystemExit(0 if get_user_model().objects.filter(username=os.environ['ADMIN_USERNAME'].strip()).exists() else 1)"; then
    echo "==> Creating initial Office Admin user from ADMIN_USERNAME/ADMIN_PASSWORD"
    python manage.py create_dashboard_user \
      --username "$ADMIN_USERNAME" \
      --role admin \
      --password-env ADMIN_PASSWORD
  else
    echo "==> Admin user '${ADMIN_USERNAME}' already exists; skipping bootstrap"
  fi
fi

echo "==> Starting Gunicorn on 0.0.0.0:${PORT:-8000}"
exec gunicorn config.wsgi:application \
  --bind "0.0.0.0:${PORT:-8000}" \
  --workers "${WEB_CONCURRENCY:-2}" \
  --timeout 60 \
  --access-logfile - \
  --error-logfile -
