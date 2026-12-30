"""SQLAlchemy session factory. PostgreSQL in production (docker-compose);
falls back to a local SQLite file when DATABASE_URL is unset, so the DB layer
and ingestion can be demonstrated without a running Postgres.
"""
from __future__ import annotations
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.config import settings

DB_URL = settings.database_url or "sqlite:///./chi.db"
engine = create_engine(DB_URL, connect_args={"check_same_thread": False} if DB_URL.startswith("sqlite") else {})
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
