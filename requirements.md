# Vessel Market Dashboard: Requirements

## 1. Purpose
Track vessel performance region-wise by comparing the daily
**Hire Rate** (what the vessel earns) against the daily **Market Rate**
(what the market pays).

Source: `docs/original.pdf` (an "Initial Understanding" draft, not a final spec).
Screenshots: `docs/screenshot-1-vessel-view.png`, `docs/screenshot-2-aggregated-view.png`

## 2. User roles

| Role | Permissions |
|---|---|
| Office Admin | Enter daily data, view per-vessel charts, view aggregated chart |
| Office User | View only. Cannot enter or edit data |

## 3. Features

### 3.1 Data entry (Admin only)
- Admin enters data daily, categorized by region and market rate.
- Each entry: vessel, region, date, hire rate, market rate, HS code.
- Office Users must not see the entry form, and the API must reject their write requests.

### 3.2 Screen 1: Vessel view (screenshot-1)
- Header: "Vessel Market Dashboard" with an "Admin" button (top right).
- Filters: Select Vessel dropdown, From Date, To Date
  (example: East Bangkok, 05/01/2025 to 09/30/2025).
- Line chart titled "Hire vs Market Rate (Hover to see HS Code)":
  - Yellow line = Hire Rate, blue line = Market Rate, one point per day
  - Legend below the chart
- Hover tooltip: date, Hire Rate, Market Rate, HS Code (e.g. `HS1_38`)
- Range slider (Recharts Brush) under the chart to zoom into a date window.

### 3.3 Screen 2: Aggregated view (screenshot-2)
- Header: "Vessel Market Dashboard" with a "Back" button returning to Screen 1.
- Chart titled "Aggregated Hire vs Market (All Vessels)":
  - Daily SUM of hire rates vs daily SUM of market rates across all vessels
- Tooltip: date, Hire Rate Sum, Market Rate Sum.
  **HS codes must NOT be shown here.**
- Same range slider as Screen 1.

## 4. Data model (proposed)

| Field | Type | Notes |
|---|---|---|
| vessel | string | e.g. "East Bangkok" |
| region | string | tracked region-wise |
| date | date | one record per vessel per day |
| hireRate | number | |
| marketRate | number | |
| hsCode | string | e.g. "HS1_38", per-vessel view only |

## 5. API (proposed)

| Method | Route | Access | Purpose |
|---|---|---|---|
| POST | /api/rates | Admin | Add daily data |
| GET | /api/vessels | All | List vessels for dropdown |
| GET | /api/rates?vessel=&from=&to= | All | Per-vessel data incl. HS code |
| GET | /api/rates/aggregate?from=&to= | Admin | Daily sums, no HS code |

## 6. Suggested stack
React + Recharts, Node/Express, MongoDB.
Role handling can start as a simple Admin/User toggle.

## 7. Assumptions (not stated in the PDF)
- Region is a dropdown, not free text.
- HS code is stored per record and shown only in the per-vessel view.
- Auth is a simple role toggle, not real login.
- Seed/sample data is needed so the charts are not empty.

## 8. Open questions
- The PDF says admins "retain full access to all other functions" under
  Office Users. Most likely it means users can view but not enter data.
- Is HS code tied to region?
- Should there be a region filter? The text says region-wise tracking, but
  the screenshots show no region filter.
- Is bulk upload (CSV/Excel) expected?

## 9. Out of scope (for now)
Real authentication, deployment, bulk import.
