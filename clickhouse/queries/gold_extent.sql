SELECT
    COUNT(*) AS total_trips,
    SUM(total_amount) AS total_revenue,
    AVG(total_amount) AS avg_fare,
    SUM(trip_distance) AS total_distance,
    AVG(trip_distance) AS avg_distance,
    AVG(trip_duration_seconds) AS avg_duration
FROM NYCTaxiAnalysis_silver.clean_yellow_taxi_trips
