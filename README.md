# Vessel Market Dashboard

A full-stack dashboard for tracking daily vessel performance by comparing **Hire Rate** (what a vessel earns) against **Market Rate** (what the market pays), based on [requirements.md](requirements.md).

## Features
- **Per-Vessel View (Screen 1):** Filter by vessel and date range (`From Date` / `To Date`), view daily Hire vs. Market lines with hover tooltips showing **HS Code**, and zoom using the bottom range slider (`Brush`).
- **Aggregated View (Screen 2, Admin only):** View daily sums of Hire Rate vs. Market Rate across all vessels. **HS Codes are intentionally excluded** from both the API response and tooltip.
- **Role-Based Access:** Simple **Office User** (read-only) vs. **Office Admin** (data entry + aggregated view) toggle, enforced on the backend via the `x-role` request header.
- **Daily Data Entry (Admin only):** Form to add daily records (`vessel`, `region`, `date`, `hireRate`, `marketRate`, `hsCode`) with validation and duplicate (`vessel + date`) protection (`409`).

## Tech Stack
- **Frontend (`client/`):** React 18, Vite, Recharts
- **Backend (`server/`):** Node.js (ES modules), Express 4, Mongoose 8, CORS, dotenv
- **Database:** MongoDB

## Project Structure
```text
.
├── client/          # React + Recharts frontend (Vite dev server on port 5173)
├── server/          # Express + Mongoose API (port 5001)
│   ├── scripts/
│   │   └── seed.js  # Sample data loader (5 vessels, 05/2025–09/2025)
│   └── src/         # Models, routes, middleware, utilities
├── requirements.md  # Product requirements & assumptions
└── README.md
```

> **Note on port `5001`:** The backend defaults to port `5001` instead of `5000` because macOS ControlCenter (AirPlay Receiver) occupies port `5000`.

## Prerequisites
- **Node.js** 18+ and **npm**
- **MongoDB** (either a local MongoDB instance or a MongoDB Atlas connection string)

### Starting MongoDB locally (macOS with Homebrew)
```bash
brew tap mongodb/brew
brew install mongodb-community
brew services start mongodb-community
```

If you prefer **MongoDB Atlas**, copy your connection string for step 2 below.

## Setup Steps

### 1. Configure and start the backend
```bash
cd server
npm install
```

Create `server/.env` from the example (if it does not already exist):
```bash
cp .env.example .env
```

Default values in `server/.env`:
```env
PORT=5001
MONGODB_URI=mongodb://127.0.0.1:27017/vessel_market
CORS_ORIGIN=http://localhost:5173
```
*(Replace `MONGODB_URI` with your Atlas URI if not using local MongoDB.)*

Load the seed data (see below), then start the server:
```bash
npm run seed
npm run dev
```
The API will run at `http://localhost:5001` (`GET /api/health` returns `{"status":"ok"}`). Use `npm start` instead of `npm run dev` to run without `--watch`.

### 2. Start the frontend
Open a second terminal:
```bash
cd client
npm install
npm run dev
```
Open `http://localhost:5173`. Vite proxies `/api` requests to `http://localhost:5001`.

To build for production:
```bash
cd client
npm run build
```

## Loading Seed Data
From inside `server/`:

```bash
npm run seed
```
This script ([server/scripts/seed.js](server/scripts/seed.js)) is **idempotent**—it uses `upsert` with `$setOnInsert`, so re-running it will not duplicate records or overwrite entries you added manually.

It inserts daily records from **`2025-05-01` to `2025-09-30`** (153 days × 5 vessels = **765 records**):

| Vessel | Region | Sample HS Codes |
|---|---|---|
| East Bangkok | Southeast Asia | `HS1_38`, `HS1_42`, `HS1_45` |
| West Singapore | Southeast Asia | `HS2_14`, `HS2_19`, `HS2_23` |
| Gulf Horizon | Middle East | `HS3_21`, `HS3_27`, `HS3_31` |
| Nordic Star | Europe | `HS4_08`, `HS4_11`, `HS4_15` |
| Pacific Meridian | East Asia | `HS5_33`, `HS5_37`, `HS5_41` |

To wipe the `rates` collection and re-seed from scratch:
```bash
npm run seed -- --reset
```

## How to Switch Roles

Authentication is intentionally out of scope for this version; roles are controlled with a simple toggle.

### In the UI
Use the **Office User / Office Admin** toggle in the top-right header:
- **Office Admin:** Shows the blue **Admin** button to open the Aggregated View (Screen 2) and Daily Rate Entry form. Click **Back** to return to Screen 1.
- **Office User:** Hides the **Admin** button and entry form. If you switch from Admin to User while on Screen 2, the app returns automatically to Screen 1.

### Via the API
Pass the `x-role` header with requests:
- `x-role: admin` — allowed to call Admin endpoints.
- `x-role: user` (or omitted/unknown) — rejected with `403 Forbidden` on Admin endpoints.

## API Reference

| Method | Route | Role | Description |
|---|---|---|---|
| `GET` | `/api/health` | All | Server health check |
| `GET` | `/api/vessels` | All | Sorted list of distinct vessels |
| `GET` | `/api/rates?vessel=&from=&to=` | All | Per-vessel daily rates including `hsCode` |
| `GET` | `/api/rates/aggregate?from=&to=` | Admin | Daily sums across all vessels (**no `hsCode`**) |
| `POST` | `/api/rates` | Admin | Create a daily rate entry (`409` on duplicate vessel + date) |

### Example `curl` requests
```bash
# List vessels
curl http://localhost:5001/api/vessels

# Per-vessel data (includes hsCode)
curl "http://localhost:5001/api/rates?vessel=East%20Bangkok&from=2025-05-01&to=2025-05-05"

# Aggregated daily sums (Admin only, excludes hsCode)
curl -H "x-role: admin" "http://localhost:5001/api/rates/aggregate?from=2025-07-28&to=2025-08-02"

# Add a daily entry (Admin only)
curl -X POST http://localhost:5001/api/rates \
  -H "Content-Type: application/json" \
  -H "x-role: admin" \
  -d '{
    "vessel": "East Bangkok",
    "region": "Southeast Asia",
    "date": "2025-10-01",
    "hireRate": 110,
    "marketRate": 114,
    "hsCode": "HS1_45"
  }'

# Verify Office User writes are rejected (403)
curl -i -X POST http://localhost:5001/api/rates \
  -H "Content-Type: application/json" \
  -H "x-role: user" \
  -d '{
    "vessel": "East Bangkok",
    "region": "Southeast Asia",
    "date": "2025-10-02",
    "hireRate": 110,
    "marketRate": 114,
    "hsCode": "HS1_45"
  }'
```

## Out of Scope (for now)
- Real authentication/authorization (JWT, sessions, password login)
- Cloud deployment setup
- Bulk CSV/Excel import
