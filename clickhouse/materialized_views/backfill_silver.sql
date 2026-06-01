-- backfill_silver.sql
-- Backfill: bulk-insert historical bronze data into the silver table.
-- Applies the exact same cleaning rules as the materialized view.
--
-- Run this once after creating the MV to populate the silver table
-- with all existing bronze rows.


INSERT INTO NYCTaxiAnalysis_silver.clean_yellow_taxi_trips
(
    VendorID,
    tpep_pickup_datetime,
    tpep_dropoff_datetime,
    passenger_count,
    trip_distance,
    RatecodeID,
    store_and_fwd_flag,
    PULocationID,
    DOLocationID,
    payment_type,
    fare_amount,
    extra,
    mta_tax,
    tip_amount,
    tolls_amount,
    improvement_surcharge,
    total_amount,
    congestion_surcharge,
    AirportFee,
    trip_duration_seconds
)
SELECT
    VendorID,
    tpep_pickup_datetime,
    tpep_dropoff_datetime,
    passenger_count,
    trip_distance,
    RatecodeID,
    NULLIF(store_and_fwd_flag, '') AS store_and_fwd_flag,
    PULocationID,
    DOLocationID,
    payment_type,
    fare_amount,
    extra,
    mta_tax,
    tip_amount,
    tolls_amount,
    improvement_surcharge,
    total_amount,
    congestion_surcharge,
    AirportFee,
    dateDiff('second', tpep_pickup_datetime, tpep_dropoff_datetime) AS trip_duration_seconds
FROM NYCTaxiAnalysis_bronze.yellow_taxi_trips
WHERE toYear(tpep_pickup_datetime) >= 2025
  AND total_amount >= 0
  AND fare_amount >= 0
  AND trip_distance <= 100;
