-- bronze_tables.sql
-- Bronze layer: raw NYC TLC Yellow Taxi Trip data
-- ClickHouse does not support CREATE SCHEMA; databases serve as schema equivalents.
-- We create a bronze database to represent the bronze schema layer.


CREATE TABLE IF NOT EXISTS NYCTaxiAnalysis_bronze.yellow_taxi_trips

(
    VendorID              UInt8,
    tpep_pickup_datetime  DateTime,
    tpep_dropoff_datetime DateTime,
    passenger_count       Nullable(UInt8),
    trip_distance         Float64,
    RatecodeID            Nullable(UInt8),
    store_and_fwd_flag    String,
    PULocationID          UInt16,
    DOLocationID          UInt16,
    payment_type          Nullable(UInt8),
    fare_amount           Float64,
    extra                 Float64,
    mta_tax               Float64,
    tip_amount            Float64,
    tolls_amount          Float64,
    improvement_surcharge Float64,
    total_amount          Float64,
    congestion_surcharge  Nullable(Float64),
    AirportFee            Nullable(Float64)
)
ENGINE = MergeTree
PARTITION BY toYYYYMM(tpep_pickup_datetime)
ORDER BY (VendorID, tpep_pickup_datetime);
