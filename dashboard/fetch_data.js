const { createClient } = require('@clickhouse/client');
require('dotenv').config();

const url = `https://${process.env.CLICKHOUSE_USER}:${encodeURIComponent(process.env.CLICKHOUSE_PASSWORD)}@${process.env.CLICKHOUSE_HOST}:${process.env.CLICKHOUSE_PORT}`;
const client = createClient({
  url,
});

async function query(sql) {
  const result = await client.query({ query: sql, format: 'JSONEachRow' });
  return await result.json();
}

async function main() {
  const data = {};

  // 1. Extent - overall metrics
  const extent = await query(`
    SELECT
        COUNT(*) AS total_trips,
        SUM(total_amount) AS total_revenue,
        AVG(total_amount) AS avg_fare,
        SUM(trip_distance) AS total_distance,
        AVG(trip_distance) AS avg_distance,
        AVG(trip_duration_seconds) AS avg_duration
    FROM NYCTaxiAnalysis_silver.clean_yellow_taxi_trips
  `);
  // Convert to plain numbers
  data.extent = extent[0] || {};

  // 2. What - payment type, distance, duration breakdown
  data.what = await query(`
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
    GROUP BY payment_type_label, distance_bucket, duration_bucket
    ORDER BY total_trips DESC
  `);

  // 3. When - time series
  data.when = await query(`
    SELECT
        toDate(tpep_pickup_datetime) AS pickup_date,
        toHour(tpep_pickup_datetime) AS pickup_hour,
        toDayOfWeek(tpep_pickup_datetime) AS pickup_day_of_week,
        COUNT(*) AS total_trips,
        SUM(total_amount) AS total_revenue,
        AVG(total_amount) AS avg_fare
    FROM NYCTaxiAnalysis_silver.clean_yellow_taxi_trips
    GROUP BY pickup_date, pickup_hour, pickup_day_of_week
    ORDER BY pickup_date, pickup_hour
  `);

  // 4. Where - location analysis
  data.where = await query(`
    SELECT
        t.PULocationID,
        z.Borough,
        z.Zone,
        COUNT(*) AS total_trips,
        SUM(t.total_amount) AS total_revenue,
        AVG(t.total_amount) AS avg_fare,
        AVG(t.trip_distance) AS avg_distance
    FROM NYCTaxiAnalysis_silver.clean_yellow_taxi_trips t
    LEFT JOIN NYCTaxiAnalysis_bronze.taxi_zones z ON t.PULocationID = z.LocationID
    WHERE z.Zone IS NOT NULL AND z.Zone != ''
    GROUP BY t.PULocationID, z.Borough, z.Zone
    ORDER BY total_trips DESC
  `);

  // 5. Anomalies
  data.anomalies = await query(`
    SELECT
        COUNT(*) AS total_anomalies,
        SUM(CASE WHEN total_amount <= 0 THEN 1 ELSE 0 END) AS negative_or_zero_total,
        SUM(CASE WHEN fare_amount <= 0 THEN 1 ELSE 0 END) AS negative_or_zero_fare,
        SUM(CASE WHEN tip_amount < 0 THEN 1 ELSE 0 END) AS negative_tip,
        SUM(CASE WHEN trip_distance <= 0 THEN 1 ELSE 0 END) AS zero_distance,
        SUM(CASE WHEN trip_distance > 100 THEN 1 ELSE 0 END) AS extreme_distance,
        SUM(CASE WHEN trip_duration_seconds <= 0 THEN 1 ELSE 0 END) AS zero_duration,
        SUM(CASE WHEN passenger_count = 0 THEN 1 ELSE 0 END) AS zero_passenger,
        SUM(CASE WHEN passenger_count > 6 THEN 1 ELSE 0 END) AS high_passenger
    FROM NYCTaxiAnalysis_silver.clean_yellow_taxi_trips
    WHERE total_amount <= 0
       OR fare_amount <= 0
       OR tip_amount < 0
       OR trip_distance <= 0
       OR trip_distance > 100
       OR trip_duration_seconds <= 0
       OR passenger_count = 0
       OR passenger_count > 6
  `);

  const fs = require('fs');
  fs.writeFileSync(__dirname + '/data.json', JSON.stringify(data));
  console.log('Data saved to dashboard/data.json');
}

main().catch(e => { console.error(e); process.exit(1); });
