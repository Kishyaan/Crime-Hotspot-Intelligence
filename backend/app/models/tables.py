"""Relational schema (brief §9). Star-style model with explicit aggregate-level
tagging so aggregate rows can be queried without double counting.
"""
from __future__ import annotations
from sqlalchemy import Integer, String, ForeignKey, DateTime, func
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


class Base(DeclarativeBase):
    pass


class DimGeography(Base):
    __tablename__ = "dim_geography"
    geography_id: Mapped[int] = mapped_column(primary_key=True)
    state_name: Mapped[str] = mapped_column(String(64), index=True)
    district_name: Mapped[str] = mapped_column(String(80))
    original_district_name: Mapped[str] = mapped_column(String(80))
    standardised_district_name: Mapped[str] = mapped_column(String(80))
    geography_level: Mapped[str] = mapped_column(String(16))  # national | state | district


class DimCrime(Base):
    __tablename__ = "dim_crime"
    crime_id: Mapped[int] = mapped_column(primary_key=True)
    category: Mapped[str] = mapped_column(String(16), index=True)
    crime_type: Mapped[str] = mapped_column(String(32), index=True)
    is_aggregate: Mapped[bool] = mapped_column(default=False)  # True for type == 'all'


class DimDate(Base):
    __tablename__ = "dim_date"
    date_id: Mapped[int] = mapped_column(primary_key=True)
    year: Mapped[int] = mapped_column(Integer, index=True)


class FactCrime(Base):
    __tablename__ = "fact_crime"
    fact_id: Mapped[int] = mapped_column(primary_key=True)
    geography_id: Mapped[int] = mapped_column(ForeignKey("dim_geography.geography_id"), index=True)
    crime_id: Mapped[int] = mapped_column(ForeignKey("dim_crime.crime_id"), index=True)
    date_id: Mapped[int] = mapped_column(ForeignKey("dim_date.date_id"), index=True)
    recorded_crimes: Mapped[int] = mapped_column(Integer)


class DataQualityIssue(Base):
    __tablename__ = "data_quality_issues"
    issue_id: Mapped[int] = mapped_column(primary_key=True)
    issue_type: Mapped[str] = mapped_column(String(48))
    affected_geography: Mapped[str] = mapped_column(String(128))
    affected_year: Mapped[str] = mapped_column(String(64))
    source_value: Mapped[str] = mapped_column(String(128))
    analytical_value: Mapped[str] = mapped_column(String(128))
    description: Mapped[str] = mapped_column(String(512))


class IngestionRun(Base):
    __tablename__ = "ingestion_runs"
    run_id: Mapped[int] = mapped_column(primary_key=True)
    filename: Mapped[str] = mapped_column(String(128))
    ingestion_timestamp: Mapped["DateTime"] = mapped_column(DateTime(timezone=True), server_default=func.now())
    record_count: Mapped[int] = mapped_column(Integer)
    checksum: Mapped[str] = mapped_column(String(64))
    status: Mapped[str] = mapped_column(String(16))
