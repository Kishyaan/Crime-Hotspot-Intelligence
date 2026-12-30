"""Ingest crime_district.csv into the relational schema.

Populates the dimension and fact tables, records data-quality issues and an
ingestion run. Aggregate rows are tagged (geography_level, is_aggregate) rather
than discarded, so they can be queried without double counting.

Usage:  python -m scripts.ingest [path/to/crime_district.csv]
"""
from __future__ import annotations
import hashlib, sys
from pathlib import Path

import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.core.config import settings
from app.core.constants import TYPE_META
from app.database.loader import load_clean
from app.database.session import engine, SessionLocal
from app.models.tables import (Base, DimGeography, DimCrime, DimDate, FactCrime,
                               DataQualityIssue, IngestionRun)


def main(csv_path: str | None = None):
    csv_path = Path(csv_path or settings.data_csv)
    df, issues = load_clean(csv_path)
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    s = SessionLocal()

    # dim_date
    dates = {y: DimDate(year=int(y)) for y in sorted(df.year.unique())}
    s.add_all(dates.values())
    # dim_crime
    crimes = {}
    for cat, typ in df[["category", "type"]].drop_duplicates().itertuples(index=False):
        c = DimCrime(category=cat, crime_type=typ, is_aggregate=(typ == "all"))
        crimes[(cat, typ)] = c
    s.add_all(crimes.values())
    # dim_geography
    geos = {}
    for row in df[["state", "district", "district_std"]].drop_duplicates().itertuples(index=False):
        level = ("national" if row.state == "Malaysia"
                 else "state" if row.district == "All" else "district")
        g = DimGeography(state_name=row.state, district_name=row.district,
                         original_district_name=row.district,
                         standardised_district_name=row.district_std, geography_level=level)
        geos[(row.state, row.district)] = g
    s.add_all(geos.values())
    s.flush()  # assign PKs

    facts = [FactCrime(geography_id=geos[(r.state, r.district)].geography_id,
                       crime_id=crimes[(r.category, r.type)].crime_id,
                       date_id=dates[r.year].date_id, recorded_crimes=int(r.crimes))
             for r in df.itertuples()]
    s.add_all(facts)
    s.add_all(DataQualityIssue(**i) for i in issues)
    s.add(IngestionRun(filename=csv_path.name, record_count=len(df),
                       checksum=hashlib.sha256(csv_path.read_bytes()).hexdigest(), status="success"))
    s.commit()
    print(f"ingested {len(facts)} fact rows, {len(geos)} geographies, {len(crimes)} crime types, "
          f"{len(issues)} data-quality issues into {engine.url}")
    s.close()


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else None)
