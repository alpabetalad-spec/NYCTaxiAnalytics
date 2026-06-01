-- bronze_tables.sql
-- Bronze layer: raw NYC TLC Yellow Taxi Trip data
-- ClickHouse does not support CREATE SCHEMA; databases serve as schema equivalents.
-- We create a bronze database to represent the bronze schema layer.


CREATE DATABASE IF NOT EXISTS NYCTaxiAnalysis_bronze;
