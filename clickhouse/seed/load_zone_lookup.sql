-- Loads NYC TLC Taxi Zone lookup data into the bronze table.
-- Source: https://www.nyc.gov/site/tlc/about/tlc-trip-record-data.page

INSERT INTO NYCTaxiAnalysis_bronze.taxi_zones
SELECT
    LocationID,
    Borough,
    Zone,
    service_zone
FROM url(
    'https://d37ci6vzurychx.cloudfront.net/misc/taxi+zone_lookup.csv',
    'CSVWithNames',
    'LocationID UInt16, Borough String, Zone String, service_zone String'
);


