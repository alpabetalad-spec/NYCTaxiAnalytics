-- NOTE: This ingestion is performed manually for now.
-- In future it should be automated via a data pipeline
-- (e.g. ClickHouse ClickPipes, Airflow, or dlt).

-- Loads NYC TLC Yellow Trip parquet data for the past 6 months
-- (November 2025 – April 2026) into the bronze table.
-- Source: https://www.nyc.gov/site/tlc/about/tlc-trip-record-data.page



INSERT INTO NYCTaxiAnalysis_bronze.yellow_taxi_trips
SELECT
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
    AirportFee
FROM url(
    'https://d37ci6vzurychx.cloudfront.net/trip-data/yellow_tripdata_2026-01.parquet',
    'Parquet'
);
