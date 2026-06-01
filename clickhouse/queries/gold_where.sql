SELECT
    t.PULocationID,
    z.Borough,
    z.Zone,

    COUNT(*) AS total_trips,
    SUM(t.total_amount) AS total_revenue,
    AVG(t.total_amount) AS avg_fare,
    AVG(t.trip_distance) AS avg_distance

FROM NYCTaxiAnalysis_silver.clean_yellow_taxi_trips t

LEFT JOIN NYCTaxiAnalysis_bronze.taxi_zones z
ON t.PULocationID = z.LocationID

WHERE z.Zone IS NOT NULL
  AND z.Zone != ''   -- ✅ REMOVE EMPTY STRINGS

GROUP BY
    t.PULocationID,
    z.Borough,
    z.Zone

ORDER BY total_trips DESC;