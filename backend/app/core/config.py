"""Application settings (environment-driven)."""
from __future__ import annotations
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "Crime Hotspot Intelligence API"
    api_prefix: str = "/api"
    # Path to the raw source CSV (mounted into the container in docker-compose).
    data_csv: Path = Path(__file__).resolve().parents[2] / "data" / "raw" / "crime_district.csv"
    # Optional PostgreSQL URL. If unset, the API runs purely from the in-memory
    # analytical bundle computed at startup (no DB required to demo).
    database_url: str | None = None
    cors_origins: list[str] = ["http://localhost:5173", "http://localhost:3000"]


settings = Settings()
