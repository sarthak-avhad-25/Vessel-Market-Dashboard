# Vessel Market Dashboard

A full-stack dashboard for tracking daily vessel performance region-wise by comparing **Hire Rate** (what a vessel earns) against **Market Rate** (what the market pays).

## Tech Stack
- **Frontend (`client/`):** React 18, Vite, Recharts
- **Backend (`backend/`):** Python, Django 5, Django REST Framework, `django-cors-headers`, `psycopg` (PostgreSQL), Gunicorn, WhiteNoise
- **Database:** PostgreSQL 16 (configured strictly via environment variables — `POSTGRES_*` or `DATABASE_URL`)
- **Authentication:** Django session authentication + PBKDF2 password hashing + CSRF protection (`X-CSRFToken`) + server-side `Office Admin` permissions
- **Deployment:** All-in-one Render Blueprint ([render.yaml](render.yaml)) serving React + Django + PostgreSQL from a single HTTPS URL

## Features
- **Direct Viewing & Server-Side Admin Protection**
  - Opening the app loads **Screen 1 (`User View`)** immediately in read-only mode—no login wall blocking the dashboard.
  - Clicking **Admin** opens an on-demand **Admin Sign-In** modal backed by Django sessions and CSRF protection (`X-CSRFToken`).
  - No `x-role` header or client-side role spoofing anywhere. Admin writes and aggregated reads are strictly enforced server-side (`401` anonymous, `403` authenticated non-admin).
- **Screen 1 — Vessel Performance (`User View`)**
  - Filters: **Region** (`All Regions` or specific region), **Select Vessel** (filtered by region), **From Date**, **To Date**, and **Reset**.
  - Yellow **Hire Rate** and blue **Market Rate** area-line curves with circular markers, KPI summary strip with animated count-ups, horizontal readable date ticks, clickable legend pills to isolate a series, and an interactive `Brush` range slider.
  - Hover tooltip displays **Date**, **Hire Rate**, **Market Rate**, **Spread (H − M)**, and **HS Code**.
- **Screen 2 — Aggregated Fleet Performance (`Admin View`)**
  - Optional **Region** filter (defaults to All Vessels).
  - Daily **SUM** of Hire Rate and Market Rate across vessels.
  - Hover tooltip displays **Date**, **Hire Rate Sum**, **Market Rate Sum**, and spread — **HS codes are strictly excluded from both the API response and UI**.
  - **Back** button returns to Screen 1.
  - **Daily Rate Entry** form (Admin only) with strict validation and case-insensitive duplicate prevention (`409 Conflict`).
- **UI & Accessibility**
  - Responsive layout, **Dark / Light mode** toggle (persisted via `localStorage`, no flash on reload), shimmer loading skeletons, subtle card spotlight/hover micro-interactions, and `prefers-reduced-motion` support.

## Project Structure
```text
.
├── backend/                          # Django + DRF + PostgreSQL API & SPA host (port 8000)
│   ├── .env.example
│   ├── requirements.txt
│   ├── manage.py
│   ├── build.sh                      # Render build: pip install, React build, collectstatic
│   ├── start-render.sh               # Render start: migrate, optional seed/admin, Gunicorn
│   ├── config/                       # Settings, URLs (API + SPA serving), WSGI/ASGI
│   └── market/                       # Models, migrations, permissions, views, commands, tests
│       ├── migrations/0001_initial.py
│       ├── management/commands/
│       │   ├── seed_rates.py         # Idempotent sample data loader
│       │   └── create_dashboard_user.py
│       └── tests/test_api.py         # Automated backend test suite
├── client/                           # React + Recharts frontend (Vite dev server on port 5173)
│   └── src/
├── render.yaml                       # Render Blueprint (PostgreSQL 16 + Python Web Service)
├── start.sh                          # One-command local launcher (http://127.0.0.1:8000)
├── requirements.md                   # Assignment requirements
└── README.md
```

## Quick Start (Local — Single Command)

Django serves both `/api/*` and the built React UI (`client/dist`) on **`http://127.0.0.1:8000`**, so you only need **one** terminal once PostgreSQL and `backend/.env` are configured:

```bash
cd /Users/admin/Desktop/cymsol
chmod +x start.sh
./start.sh
```

After changing frontend files, rebuild with:
```bash
./start.sh --build
```

`start.sh` checks PostgreSQL, ensures Python dependencies are installed, runs non-destructive migrations, runs the idempotent `seed_rates` command, builds `client/dist` if missing, opens your browser at `http://127.0.0.1:8000`, and starts Django.

## Prerequisites
- **Python** 3.10+ (3.12+ recommended; Render uses `3.12.8`)
- **PostgreSQL** 14+ (local or cloud via `DATABASE_URL`)
- **Node.js** 18+ and **pnpm** (or **npm**)

## 1. PostgreSQL Setup (Local)

On macOS with Homebrew:
```bash
brew install postgresql@16
brew services start postgresql@16
```

Create the database and user (pick your own strong password):
```bash
psql postgres -c "CREATE DATABASE vessel_market;"
psql postgres -c "CREATE USER vessel_user WITH PASSWORD 'your_strong_password' CREATEDB;"
psql vessel_market -c "GRANT ALL PRIVILEGES ON DATABASE vessel_market TO vessel_user;"
psql vessel_market -c "GRANT ALL ON SCHEMA public TO vessel_user;"
```
*(The `CREATEDB` privilege allows `python manage.py test market` to create an isolated temporary test database without touching your working data.)*

## 2. Backend Setup (Django + DRF + PostgreSQL)

```bash
cd /Users/admin/Desktop/cymsol/backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp -n .env.example .env
```

Edit `backend/.env` (never commit `.env` to Git):
```env
DJANGO_SECRET_KEY=replace-with-a-long-random-secret-key
DJANGO_DEBUG=true
DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1
DJANGO_SECURE_COOKIES=false
DJANGO_SECURE_SSL_REDIRECT=false

POSTGRES_DB=vessel_market
POSTGRES_USER=vessel_user
POSTGRES_PASSWORD=your_strong_password
POSTGRES_HOST=127.0.0.1
POSTGRES_PORT=5432

CORS_ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173,http://localhost:8000,http://127.0.0.1:8000
CSRF_TRUSTED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173,http://localhost:8000,http://127.0.0.1:8000
```
You may alternatively set `DATABASE_URL=postgresql://user:password@host:5432/dbname` (optional `?sslmode=require` is automatically passed to PostgreSQL).

### Run checks, migrations, and sample data
```bash
python manage.py check
python manage.py migrate
python manage.py seed_rates
```

`seed_rates` is **idempotent** and **never deletes existing records**. It creates the `Office Admin` and `Office User` groups and seeds daily sample data matching the assignment's example window (**`2025-05-01` to `2025-09-30`**, 153 days × 5 vessels = **765 records**):

| Vessel | Region | Sample HS Codes |
|---|---|---|
| East Bangkok | Southeast Asia | `HS1_38`, `HS1_42`, `HS1_45` |
| West Singapore | Southeast Asia | `HS2_14`, `HS2_19`, `HS2_23` |
| Gulf Horizon | Middle East | `HS3_21`, `HS3_27`, `HS3_31` |
| Nordic Star | Europe | `HS4_08`, `HS4_11`, `HS4_15` |
| Pacific Meridian | East Asia | `HS5_33`, `HS5_37`, `HS5_41` |

*(You can enter records for 2026 or any other year in **Admin → Daily Rate Entry**; raise **To Date** on Screen 1 to view them.)*

### Create & manage login accounts (no hardcoded passwords)
```bash
python manage.py create_dashboard_user --username office_admin --role admin
python manage.py create_dashboard_user --username office_user --role user
```

To change an existing user's password later:
```bash
python manage.py changepassword office_admin
```

## 3. Frontend Development & Build

For live-reload frontend editing (Terminal 2, while Django runs on port `8000`):
```bash
cd /Users/admin/Desktop/cymsol/client
pnpm install        # or: npm install
pnpm run dev        # proxies /api to http://127.0.0.1:8000
```
Open `http://localhost:5173`.

Production build (served by Django at `http://127.0.0.1:8000`):
```bash
cd /Users/admin/Desktop/cymsol/client
pnpm run build      # or: npm run build
```

## API Reference

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Server & PostgreSQL connectivity check (`SELECT 1`, exempt from SSL redirect) |
| `GET` | `/api/auth/csrf` | Public | Sets `csrftoken` cookie and returns `{ csrfToken }` |
| `GET` | `/api/auth/me` | Public | Returns current session user & fresh CSRF token |
| `POST` | `/api/auth/login` | Public (CSRF) | Authenticate with `username` + `password` |
| `POST` | `/api/auth/logout` | Public (CSRF) | Clear session cookie |
| `GET` | `/api/regions` | Public (read-only) | Authoritative list of regions |
| `GET` | `/api/vessels?region=` | Public (read-only) | Distinct vessel names (optionally filtered by region) |
| `GET` | `/api/rates?vessel=&region=&from=&to=` | Public (read-only) | Per-vessel daily records including `hsCode` |
| `POST` | `/api/rates` | Admin (CSRF) | Create daily rate (`400` invalid, `409` duplicate vessel + date) |
| `GET` | `/api/rates/aggregate?region=&from=&to=` | Admin | Daily sums (`hireRateSum`, `marketRateSum`) — **no `hsCode`** |

### Database Constraints (`vessel_rates`)
- `UniqueConstraint(Lower('vessel'), 'date', name='unique_vessel_rate_per_day_ci')`
- `CheckConstraint(condition=Q(hire_rate__gte=0), name='hire_rate_non_negative')`
- `CheckConstraint(condition=Q(market_rate__gte=0), name='market_rate_non_negative')`
- Composite indexes on `(region, date)` and `(vessel, region, date)`.

## Running Automated Tests

From `backend/` (uses an isolated temporary test database; does not touch your working data):
```bash
cd /Users/admin/Desktop/cymsol/backend
source .venv/bin/activate
python manage.py check
python manage.py makemigrations --check --dry-run
python manage.py test market
```

[backend/market/tests/test_api.py](backend/market/tests/test_api.py) covers:
- Health check & DB connectivity
- Public read-only access + `401` rejection on Admin endpoints even when spoofing `x-role: admin`
- CSRF protection on login and `POST /api/rates`
- Session login, invalid credentials, and logout
- Office User `403` rejection on writes and aggregated endpoint
- Admin record creation (`201`) and `created_by` audit field
- Case-insensitive duplicate rejection (`409`) and DB `IntegrityError` constraint
- Input/query validation (`400`)
- Region, vessel, and date-range filtering
- Daily aggregation sums and strict absence of `hsCode` / `hs_code`
- Idempotency of `seed_rates` preserving existing records

## Deploying on Render (All-in-One)

[render.yaml](render.yaml) deploys **PostgreSQL 16 + Django (Gunicorn + WhiteNoise) + built React UI (`client/dist`)** on a single HTTPS URL. `buildFilter` ignores legacy Express/MongoDB files (`server/`, `api/`, `vercel.json`, root `package.json`).

1. Commit and push your latest code to GitHub (verify `backend/.env` is **not** staged).
2. In the [Render Dashboard](https://dashboard.render.com/), choose **New + → Blueprint** and select **`sarthak-avhad-25/Vessel-Market-Dashboard`**.
3. Review the preview (`vessel-market-db` + `vessel-market-dashboard`) and click **Apply**.
4. Verify `https://<your-service>.onrender.com/api/health` returns `{"status":"ok","database":"ok"}` and `/` opens the dashboard.
5. Create your initial **Office Admin** account (no hardcoded passwords in Git):
   - **Render Free plan (no Shell tab):** add `ADMIN_USERNAME` and a strong `ADMIN_PASSWORD` in **Environment**, then click **Save, rebuild, and deploy**. `start-render.sh` creates the account once (skipping if it already exists). You can remove `ADMIN_PASSWORD` afterward.
   - **Paid Render plan (Shell available):** run `cd backend && python manage.py create_dashboard_user --username office_admin --role admin`.

### Expected Render Costs
- **Free tier (`$0/mo`):** 512 MB RAM web service (sleeps after 15 min idle, ~60s wake-up, no Shell tab) + Free PostgreSQL 16 (**expires after 30 days**, 14-day grace period before deletion).
- **Starter / always-on (`~$13–$14/mo`):** Starter Web Service (`$7/mo`, always-on + Shell) + Basic Postgres (`$6/mo` + `$0.30/GB/mo` storage, point-in-time recovery, does not expire) on a Hobby Workspace (`$0/mo`).

## Legacy Prototype Cleanup (Optional)
If legacy files from the earlier Express/MongoDB/Vercel prototype still exist in your folder, they are unused by Django/React/Render and can be backed up outside the project and removed:
```bash
cd /Users/admin/Desktop/cymsol
BACKUP_DIR="$HOME/Desktop/cymsol-legacy-backup-20261221"
mkdir -p "$BACKUP_DIR/client/src/constants"
cp -R server api package.json vercel.json "$BACKUP_DIR/"
cp client/src/constants/regions.js "$BACKUP_DIR/client/src/constants/"
rm -rf server api package.json vercel.json client/src/constants/regions.js
```
Keep `requirements.md`, the original assignment PDF, both screenshots, `.git`, `backend/.env`, `backend/`, `client/`, `render.yaml`, `start.sh`, `.gitignore`, and `README.md`.
