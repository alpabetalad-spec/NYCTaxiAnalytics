# SCHEMA: `NYCTaxiAnalysis_bronze.yellow_taxi_trips`

**Engine:** MergeTree  
**Partition Key:** `toYYYYMM(tpep_pickup_datetime)`  
**Order Key:** `(VendorID, tpep_pickup_datetime)`  
**Total Rows:** 23,364,320  
**Date Range:** `2001-01-01` to `2026-05-02` (see anomalies below)

---

## Column Profiles

### 1. `VendorID` — `UInt8`

TPEP provider code.

| Value | Meaning | Row Count |
|-------|---------|-----------|
| 1 | Creative Mobile Technologies | 4,520,760 |
| 2 | VeriFone Inc. | 18,535,975 |
| 6 | Unknown vendor | 37,696 |
| 7 | Unknown vendor | 269,889 |

- **Anomalies:** Values 6 and 7 are not in the official NYC TLC spec; these appear only in 2025–2026 data.
- **Nulls:** 0
- **Cleaning:** Cast 6/7 to a sentinel value or investigate source.

---

### 2. `tpep_pickup_datetime` — `DateTime`

Trip start timestamp.

- Min: `2001-01-01 09:23:58`
- Max: `2026-05-01 00:01:28`
- **Anomalies:**
  - 1 row in **2001**
  - 2 rows in **2008**
  - 6 rows in **2009**
  - All other 23,364,311 rows are in **2025** (8,486,453) or **2026** (14,877,858)
  - 1,442 rows have `pickup > dropoff` (negative duration) — almost all in 2025, 5 in 2026
  - 272,435 rows have `pickup == dropoff` (zero duration)
- **Nulls:** 0
- **Cleaning:** Filter out or flag rows with years < 2025 as data-entry errors; handle negative/zero-duration trips.

---

### 3. `tpep_dropoff_datetime` — `DateTime`

Trip end timestamp.

- Min: `2001-01-01 16:09:38`
- Max: `2026-05-02 12:06:09`
- Mirrors the same anomalies as `tpep_pickup_datetime`.
- **Nulls:** 0

---

### 4. `passenger_count` — `Nullable(UInt8)`

Number of passengers on the trip.

| Count | Rows |
|-------|------|
| NULL | 6,067,131 |
| 0 | 91,099 |
| 1 | 14,068,113 |
| 2 | 2,197,301 |
| 3 | 504,359 |
| 4 | 350,768 |
| 5 | 54,651 |
| 6 | 30,864 |
| 7 | 6 |
| 8 | 23 |
| 9 | 5 |

- **Anomalies:**
  - 91,099 trips with 0 passengers (impossible — data error or no-show?)
  - Values 7–9 exist (34 rows); physically unrealistic for a yellow taxi
  - 6M NULLs — all part of the same source-data batch (see `store_and_fwd_flag` / `RatecodeID`)
- **Cleaning:** NULLs should remain NULL or be filled with a default; values > 6 and = 0 should be flagged or filtered.

---

### 5. `trip_distance` — `Float64`

Distance of the trip in miles.

| Metric | Value |
|--------|-------|
| Min | 0.00 |
| P25 | 1.04 |
| P50 | 1.86 |
| P75 | 3.74 |
| P95 | 11.83 |
| P99 | 19.15 |
| Max | 328,522.20 |
| Zero-distance trips | 725,424 |
| Trips > 100 miles | 1,051 |

- **Anomalies:** Maximum of 328,522 miles is clearly impossible (likely a GPS/odometer error). 1,051 trips over 100 miles also suspicious. 725,424 zero-distance trips may be cancellations or no-shows.
- **Nulls:** 0 (no NULLs; values < 0: 0)
- **Cleaning:** Cap or filter extreme values; apply reasonable bounds (e.g., < 100 mi); investigate zero-distance rows.

---

### 6. `RatecodeID` — `Nullable(UInt8)`

Rate code describing the fare structure.

| Value | Meaning | Rows |
|-------|---------|------|
| NULL | — | 6,067,131 |
| 1 | Standard rate | 15,700,934 |
| 2 | JFK | 540,643 |
| 3 | Newark | 74,905 |
| 4 | Nassau/Westchester | 51,745 |
| 5 | Negotiated fare | 206,257 |
| 6 | Group ride | 23 |
| 99 | Unknown | 722,682 |

- **Anomalies:**
  - Value 99 is not a standard NYC TLC RatecodeID (~3% of all trips)
  - 23 rows with value 6 (group ride — rare but valid)
  - 6M NULLs match the same batch as other NULL columns
- **Cleaning:** Map 99 to a sentinel or investigate; NULLs mirror other columns.

---

### 7. `store_and_fwd_flag` — `String`

Whether the trip record was held in vehicle memory before sending to the server.

| Value | Meaning | Rows |
|-------|---------|------|
| (empty) | Unknown / not provided | 6,067,131 |
| N | Not stored and forwarded | 17,274,668 |
| Y | Stored and forwarded | 22,521 |

- **Anomalies:** Empty string (6M rows) is the same batch giving NULLs in other columns; these should be NULL, not empty string.
- **Cleaning:** Convert empty string to NULL.

---

### 8. `PULocationID` — `UInt16`

Pickup location — NYC TLC Taxi Zone ID.

- Range: 1 – 265
- **0 values:** 0
- **Top pickup zones:** 237 (Upper East Side South: 1,050,934), 236 (Upper East Side North: 956,169), 161 (Midtown Center: 954,697)
- **Anomalies:** None detected; values are within the expected 1–265 TLC zone range.
- **Cleaning:** Consider FOREIGN KEY validation against a zone lookup table.

---

### 9. `DOLocationID` — `UInt16`

Dropoff location — NYC TLC Taxi Zone ID.

- Range: 1 – 265
- **0 values:** 0
- **Top dropoff zones:** 236 (Upper East Side North: 976,295), 237 (Upper East Side South: 953,566), 161 (Midtown Center: 788,389)
- **Anomalies:** None detected.
- **Cleaning:** Same as PULocationID.

---

### 10. `payment_type` — `Nullable(UInt8)`

Method of payment.

| Value | Meaning | Rows |
|-------|---------|------|
| NULL | — | 6,067,131 |
| 0 | Unknown | 6,067,131 |
| 1 | Credit card | 14,842,512 |
| 2 | Cash | 2,073,804 |
| 3 | No charge | 94,406 |
| 4 | Dispute | 286,467 |

- **Anomalies:** Payment type 0 is not in the official NYC TLC spec. All 6,067,131 NULLs appear as both NULL and as value 0 — but from the query, `payment_type = 0` returns 6,067,131 rows, which suggests the NULL batch was stored as 0 OR these are two separate issues. Need to distinguish: the 6M NULL rows from the bad batch may be stored with payment_type=0.
- **Cleaning:** Map 0 to NULL or investigate source; confirm the relationship with the 6M-row batch.

---

### 11. `fare_amount` — `Float64`

Base fare (before surcharges, taxes, tips).

| Metric | Value |
|--------|-------|
| Min | -2,555.20 |
| P25 | 9.30 |
| P50 | 15.34 |
| P75 | 26.10 |
| P95 | 59.86 |
| P99 | 84.90 |
| Max | 2,555.20 |
| Zero-fare rows | 15,361 |
| Negative-fare rows | 544,504 |

- **Anomalies:**
  - 544,504 negative fares — drivers don't pay passengers; likely adjustments, refunds, or data errors
  - Max/min are symmetric (±$2,555.20) — suspicious, possibly a sign-extended or erroneous value
  - 15,361 rows with $0 fare
  - 9,235 rows over $200; 363 over $500
- **Nulls:** 0
- **Cleaning:** Flag/filter negative and zero fares; cap extreme outliers.

---

### 12. `extra` — `Float64`

Miscellaneous extras and surcharges (e.g., rush-hour, overnight).

| Value | Rows |
|-------|------|
| 0.00 | 13,782,808 |
| 1.00 | 3,360,970 |
| 2.50 | 2,830,517 |
| 3.25 | 1,137,711 |
| 5.00 | 602,657 |
| Others | ~1.6M |

- Min: -8.50
- Max: 20.71
- **Anomalies:** 100,064 rows with negative extra; max 20.71 seems high for a standard surcharge.
- **Nulls:** 0
- **Cleaning:** Investigate negative values; validate against known NYC TLC surcharge rates.

---

### 13. `mta_tax` — `Float64`

MTA tax applied to each trip in NYC.

| Value | Rows |
|-------|------|
| 0.50 | 22,861,825 |
| 0.00 | 312,504 |
| -0.50 | 189,663 |
| Others (1, 3–10.5) | ~300 |

- **Anomalies:** 189,663 rows have negative MTA tax (-0.50); 312,504 rows have zero (may be outside MTA district). A few hundred rows have values > 0.50 (up to 96).
- **Nulls:** 0
- **Cleaning:** Negative MTA tax is anomalous; > 0.50 values are suspicious.

---

### 14. `tip_amount` — `Float64`

Tip amount (credit card tips only; cash tips not captured).

| Metric | Value |
|--------|-------|
| Min | -333.33 |
| P50 | 2.00 |
| P95 | 10.21 |
| Max | 800.00 |
| Zero-tip rows | 9,401,969 |
| Negative-tip rows | 345 |

- **Anomalies:** 345 negative tips; max $800 is high but possible for a very expensive trip.
- **Nulls:** 0
- **Cleaning:** Flag negative tips; these are impossible in practice.

---

### 15. `tolls_amount` — `Float64`

Total tolls paid.

| Metric | Value |
|--------|-------|
| Min | -115.05 |
| P50 | 0.00 |
| Max | 1,400.00 |
| Nonzero rows | 1,562,424 |
| Negative rows | 17,568 |

- **Anomalies:** 17,568 negative toll values; max $1,400 seems high for standard NYC tolls.
- **Nulls:** 0
- **Cleaning:** Flag negatives; validate max against plausible toll routes.

---

### 16. `improvement_surcharge` — `Float64`

$0.30 surcharge to fund TLC improvement initiatives.

| Value | Rows |
|-------|------|
| 1.00 | 22,635,415 |
| 0.00 | 728,905 |
| -1.00 | 199,481 |
| Others (0.30, 0.50, 2.50) | very few |

- **Anomalies:** Expected value is 0.30, but the dominant value is 1.00. 199,481 negative values. This suggests the actual surcharge changed over time or the data uses a different base unit.
- **Nulls:** 0
- **Cleaning:** The expected $0.30 is almost absent; the $1.00 value may represent a different fee. Investigate TLC rate history and reconcile.

---

### 17. `total_amount` — `Float64`

Total amount charged to the passenger (fare + surcharges + tax + tip + tolls).

| Metric | Value |
|--------|-------|
| Min | -2,560.20 |
| P25 | 16.86 |
| P50 | 22.95 |
| P75 | 34.15 |
| P95 | 77.97 |
| P99 | 106.42 |
| Max | 2,560.20 |
| Zero-total rows | 3,170 |
| Negative-total rows | 279,242 |

- **Anomalies:** Min/max are symmetric (±2560.20) — reflects the symmetric fare_amount outliers. 279,242 negative totals are clearly invalid.
- **Nulls:** 0
- **Cleaning:** Recalculate from components in silver layer to validate.

---

### 18. `congestion_surcharge` — `Nullable(Float64)`

$2.50 congestion surcharge for trips in Manhattan below 96th St (effective 2019).

- Non-NULL: 17,297,189 rows
  - Median: 2.50
  - Nonzero: 15,380,368
  - Zero: 1,916,821
- NULL: 6,067,131 (the same source batch)
- **Anomalies:** 1.9M rows with $0 (outside congestion zone or before surcharge start); 157,701 rows have negative values.
- **Cleaning:** NULLs from the bad batch; zeros may be legitimate (outside zone); negatives should be flagged.

---

### 19. `AirportFee` — `Nullable(Float64)`

$1.25 fee for trips departing from LaGuardia or JFK airports.

- **All 23,364,320 rows are NULL.**
- **Anomalies:** Entirely empty column — the fee was never populated in this dataset.
- **Cleaning:** Drop the column in the silver layer, or populate from a zone-based lookup.

---

## Cross-Column Anomalies

### The "6M NULL Batch"
6,067,131 rows share this pattern:
- `passenger_count` = NULL
- `RatecodeID` = NULL
- `store_and_fwd_flag` = '' (empty string)
- `payment_type` = 0
- `congestion_surcharge` = NULL
- All other columns populated

This appears to be one upstream data source that omitted several fields. The empty-string flag should be converted to NULL.

### Date Anomalies
- 9 rows with years 2001, 2008, 2009 (all VendorID=2) — likely corrupted timestamps
- 1,442 rows where pickup > dropoff (negative trip duration)
- 272,435 rows where pickup == dropoff (zero-duration)
- No future dates detected

### Vendor Anomalies
- VendorIDs 6 and 7 appear in 2025–2026 data only — not standard TLC codes

---

## Silver Layer Recommendations

1. **Filter impossible dates:** Remove or flag rows with `tpep_pickup_datetime` < 2025-01-01.
2. **Fix the 6M batch:** Convert empty `store_and_fwd_flag` to NULL; keep other NULLs as-is or impute from defaults.
3. **Negatives and zeros:** Flag or filter negative `fare_amount`, `total_amount`, `tip_amount`, `tolls_amount`, `mta_tax`, `extra`, `improvement_surcharge`. Reconsider zero-distance and zero-fare trips.
4. **Outliers:** Cap `trip_distance` at a reasonable max (e.g., 100 mi). Investigate `fare_amount` and `total_amount` extremes beyond ±$500.
5. **Drop `AirportFee`:** Entirely NULL — no value in keeping it.
6. **Validate LocationIDs:** Join against a zone lookup to ensure 1–265 range is respected.
7. **Add trip_duration:** A computed column `dateDiff('second', tpep_pickup_datetime, tpep_dropoff_datetime)` would be useful.
8. **Cast `store_and_fwd_flag`:** Change to `Nullable(String)` with empty → NULL.
