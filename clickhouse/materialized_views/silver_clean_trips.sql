CREATE MATERIALIZED VIEW IF NOT EXISTS NYCTaxiAnalysis_silver.silver_clean_trips_mv
TO NYCTaxiAnalysis_silver.clean_yellow_taxi_trips
AS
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