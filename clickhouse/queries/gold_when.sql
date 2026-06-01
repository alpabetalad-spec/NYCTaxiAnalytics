SELECT
    toDate(tpep_pickup_datetime) AS pickup_date,
    toHour(tpep_pickup_datetime) AS pickup_hour,
    toDayOfWeek(tpep_pickup_datetime) AS pickup_day_of_week,

    COUNT(*) AS total_trips,
    SUM(total_amount) AS total_revenue,
    AVG(total_amount) AS avg_fare

FROM NYCTaxiAnalysis_silver.clean_yellow_taxi_trips

GROUP BY
    pickup_date,
    pickup_hour,
    pickup_day_of_week

ORDER BY pickup_date, pickup_hour;