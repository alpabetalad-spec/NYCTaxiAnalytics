-- zone_lookup.sql
-- Bronze layer: NYC TLC Taxi Zone lookup table
-- Used to enrich trips with Borough, Zone, and service_zone names.

CREATE TABLE IF NOT EXISTS NYCTaxiAnalysis_bronze.taxi_zones

(
    LocationID   UInt16,
    Borough      String,
    Zone         String,
    service_zone String
)
ENGINE = MergeTree
ORDER BY LocationID;
