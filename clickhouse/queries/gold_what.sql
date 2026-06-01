SELECT
    CASE
        WHEN payment_type = 1 THEN 'Card'
        WHEN payment_type = 2 THEN 'Cash'
        ELSE 'Other'
    END AS payment_type_label,

    CASE
        WHEN trip_distance < 1 THEN '0-1 miles'
        WHEN trip_distance < 3 THEN '1-3 miles'
        WHEN trip_distance < 10 THEN '3-10 miles'
        ELSE '10+ miles'
    END AS distance_bucket,

    CASE
        WHEN trip_duration_seconds < 300 THEN '0-5 min'
        WHEN trip_duration_seconds < 900 THEN '5-15 min'
        WHEN trip_duration_seconds < 1800 THEN '15-30 min'
        ELSE '30+ min'
    END AS duration_bucket,

    COUNT(*) AS total_trips,
    AVG(total_amount) AS avg_fare,
    AVG(tip_amount) AS avg_tip,
    AVG(trip_distance) AS avg_distance,
    AVG(trip_duration_seconds) AS avg_duration

FROM NYCTaxiAnalysis_silver.clean_yellow_taxi_trips

GROUP BY
    payment_type_label,
    distance_bucket,
    duration_bucket

ORDER BY total_trips DESC;