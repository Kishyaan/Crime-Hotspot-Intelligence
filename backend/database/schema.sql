-- Crime Hotspot Intelligence — relational schema (PostgreSQL dialect)
-- Generated from backend/app/models/tables.py. Created at runtime by scripts/ingest.py.

CREATE TABLE data_quality_issues (
	issue_id SERIAL NOT NULL, 
	issue_type VARCHAR(48) NOT NULL, 
	affected_geography VARCHAR(128) NOT NULL, 
	affected_year VARCHAR(64) NOT NULL, 
	source_value VARCHAR(128) NOT NULL, 
	analytical_value VARCHAR(128) NOT NULL, 
	description VARCHAR(512) NOT NULL, 
	PRIMARY KEY (issue_id)
);

CREATE TABLE dim_crime (
	crime_id SERIAL NOT NULL, 
	category VARCHAR(16) NOT NULL, 
	crime_type VARCHAR(32) NOT NULL, 
	is_aggregate BOOLEAN NOT NULL, 
	PRIMARY KEY (crime_id)
);

CREATE TABLE dim_date (
	date_id SERIAL NOT NULL, 
	year INTEGER NOT NULL, 
	PRIMARY KEY (date_id)
);

CREATE TABLE dim_geography (
	geography_id SERIAL NOT NULL, 
	state_name VARCHAR(64) NOT NULL, 
	district_name VARCHAR(80) NOT NULL, 
	original_district_name VARCHAR(80) NOT NULL, 
	standardised_district_name VARCHAR(80) NOT NULL, 
	geography_level VARCHAR(16) NOT NULL, 
	PRIMARY KEY (geography_id)
);

CREATE TABLE ingestion_runs (
	run_id SERIAL NOT NULL, 
	filename VARCHAR(128) NOT NULL, 
	ingestion_timestamp TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	record_count INTEGER NOT NULL, 
	checksum VARCHAR(64) NOT NULL, 
	status VARCHAR(16) NOT NULL, 
	PRIMARY KEY (run_id)
);

CREATE TABLE fact_crime (
	fact_id SERIAL NOT NULL, 
	geography_id INTEGER NOT NULL, 
	crime_id INTEGER NOT NULL, 
	date_id INTEGER NOT NULL, 
	recorded_crimes INTEGER NOT NULL, 
	PRIMARY KEY (fact_id), 
	FOREIGN KEY(geography_id) REFERENCES dim_geography (geography_id), 
	FOREIGN KEY(crime_id) REFERENCES dim_crime (crime_id), 
	FOREIGN KEY(date_id) REFERENCES dim_date (date_id)
);
