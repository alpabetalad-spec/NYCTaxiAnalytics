# NYCTaxiAnalysis — Agent Rules

## Environment
- **OS:** Windows (PowerShell 5.1). No WSL. No Linux.
- **Python:** Thonny's bundled `C:\Users\Pi.manzanilla\AppData\Local\Programs\Thonny\python.exe`
- **Node:** v24.15.0 (available as `node` / `npm`)
- **ClickHouse Cloud** (no local clickhouse-client binary)

## How to Query ClickHouse
All ClickHouse communication goes through `run_query.py` in the project root. Never call ClickHouse directly, never use curl, MCP, or any other method.

```powershell
# Inline query:
& "C:\Users\Pi.manzanilla\AppData\Local\Programs\Thonny\python.exe" run_query.py --query "SELECT 1"

# From a .sql file:
& "C:\Users\Pi.manzanilla\AppData\Local\Programs\Thonny\python.exe" run_query.py --file clickhouse/queries/gold_extent.sql
```

## Credential Rules
- Credentials are in `.env` — loaded automatically by `run_query.py`. Never pass credentials as arguments.
- Never print, echo, expose, or commit `.env` contents. `.env` is in `.gitignore`.

## Dashboard
- The dashboard is a self-contained HTML file at `dashboard/index.html` with data embedded.
- To update data: run `node dashboard/fetch_data.js` then `node dashboard/rebuild.js`.
- Chart.js 4.4.7 is loaded from CDN — no npm build needed for the dashboard itself.

## Project Structure
```
clickhouse/
├── tables/                  Bronze layer — CREATE TABLE statements
│   ├── create_bronze_db.sql
│   ├── bronze_tables.sql    (yellow_taxi_trips — 23M rows)
│   └── zone_lookup.sql      (taxi_zones — 265 zones)
├── materialized_views/      Silver layer — cleaning & transforms
│   └── silver_clean_trips.sql
├── queries/                 Gold layer — analytical queries
│   ├── gold_extent.sql      Overall KPIs
│   ├── gold_what.sql        Payment/distance/duration breakdown
│   ├── gold_when.sql        Time-series by date/hour/dow
│   ├── gold_where.sql       Location analysis by zone/borough
│   └── gold_anomalies.sql   Data quality issues
└── seed/                    Data ingestion scripts (.sql + .csv)
dashboard/                   HTML dashboard + data + build scripts
run_query.py                 ClickHouse query runner (Python)
SCHEMA.md.md                 Full column profiles & anomaly notes
```

## Architecture (Medallion)
- **Bronze:** `NYCTaxiAnalysis_bronze` — raw `yellow_taxi_trips` + `taxi_zones`
- **Silver:** `NYCTaxiAnalysis_silver` — `clean_yellow_taxi_trips` (materialized view filtering years < 2025, negative fares, extreme distances, adding `trip_duration_seconds`)
- **Gold:** Analytical SQL queries against the silver layer

## CLI Commands
```powershell
# Fetch fresh data from ClickHouse into data.json
node dashboard/fetch_data.js

# Rebuild dashboard HTML with embedded data
node dashboard/rebuild.js

# Open dashboard
Start-Process dashboard/index.html
```

## Schema Reference
See `SCHEMA.md.md` for detailed column profiles, anomaly documentation, and the "6M NULL batch" note. Update it whenever the schema changes.
