"""FastAPI application entry point."""
from __future__ import annotations
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.api.routes import router
from app.services.engine import get_bundle


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Warm the analytical cache at startup (precompute once, serve fast).
    get_bundle()
    yield


app = FastAPI(title=settings.app_name, version="1.0.0", lifespan=lifespan,
              description="District-level crime concentration & pattern intelligence "
                          "for Malaysia, 2016-2023. Analyses recorded crime statistics; "
                          "does not measure per-capita risk or causation.")
app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins,
                   allow_methods=["GET"], allow_headers=["*"])
app.include_router(router, prefix=settings.api_prefix)


@app.get("/health")
def health():
    return {"status": "ok", "records": get_bundle()["meta"]["n_records"]}
