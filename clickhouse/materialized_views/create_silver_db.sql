-- create_silver_db.sql
-- Silver layer: cleaned and conformed NYC TLC Yellow Taxi Trip data
-- ClickHouse does not support CREATE SCHEMA; databases serve as schema equivalents.
-- We create a silver database to represent the silver schema layer.


CREATE DATABASE IF NOT EXISTS NYCTaxiAnalysis_silver;
