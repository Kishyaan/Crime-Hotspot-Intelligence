# Database

The relational schema (brief §9) is defined in code at `backend/app/models/tables.py`
(SQLAlchemy). `schema.sql` in this folder is the generated DDL for reference.

- **Create & load:** `cd backend && python -m scripts.ingest ../data/raw/crime_district.csv`
  Creates all tables and loads the star schema. Uses `DATABASE_URL` (PostgreSQL in Docker)
  or falls back to a local SQLite file when unset, so the DB layer runs without Postgres.
- **Migrations:** Alembic is included in `requirements.txt`. Initialise with `alembic init`
  and point `sqlalchemy.url` at `DATABASE_URL`; the models above are the migration target.
- **No double counting:** `dim_crime.is_aggregate` and `dim_geography.geography_level`
  tag the aggregate rows (`type='all'`, `district='All'`, `state='Malaysia'`) so queries can
  select a single level. See the README for the leaf-reconstruction check.
