SELECT
    tpep_pickup_datetime,
    tpep_dropoff_datetime,
    passenger_count,
    trip_distance,
    fare_amount,
    total_amount,
    tip_amount,
    trip_duration_seconds
FROM NYCTaxiAnalysis_silver.clean_yellow_taxi_trips
WHERE total_amount <= 0
   OR fare_amount <= 0
   OR tip_amount < 0
   OR trip_distance <= 0
   OR trip_distance > 100
   OR trip_duration_seconds <= 0
   OR passenger_count = 0
   OR passenger_count > 6
LIMIT 100;