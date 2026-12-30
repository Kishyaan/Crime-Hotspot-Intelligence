"""API routes. Thin layer over the cached analytical bundle and the live
filtered-concentration service. Statistical logic lives in app/analytics.
"""
from __future__ import annotations
from fastapi import APIRouter, HTTPException, Query

from app.core.constants import YEARS, SUBTYPES
from app.services.engine import get_bundle, filtered_concentration

router = APIRouter()
VALID_TYPES = {"all", *SUBTYPES}
VALID_CATS = {"all", "assault", "property"}


@router.get("/overview")
def overview():
    b = get_bundle()
    m, c, mco = b["meta"], b["concentration"], b["mco"]
    return dict(meta=m,
                total_recorded=m["grand_total"], n_districts=m["n_districts"], n_states=m["n_states"],
                study_period=m["years"], national_by_year=m["national_by_year"],
                highest_district=c["ranking"][0], top10_share=c["topk"][10], gini=c["gini"],
                national_change=mco["national_change"], findings=b["findings"],
                state_comparison=c["state_comparison"])


@router.get("/concentration")
def concentration(year_from: int = Query(2016, ge=2016, le=2023),
                  year_to: int = Query(2023, ge=2016, le=2023),
                  state: str = "all", category: str = "all", crime_type: str = "all"):
    if year_from > year_to:
        raise HTTPException(422, "year_from must be <= year_to")
    if category not in VALID_CATS:
        raise HTTPException(422, f"invalid category; one of {sorted(VALID_CATS)}")
    if crime_type not in VALID_TYPES:
        raise HTTPException(422, f"invalid crime_type; one of {sorted(VALID_TYPES)}")
    return filtered_concentration(year_from, year_to, state, category, crime_type)


@router.get("/concentration/districts")
def concentration_districts(limit: int = Query(50, ge=1, le=200)):
    return get_bundle()["concentration"]["ranking"][:limit]


@router.get("/clusters")
def clusters():
    c = get_bundle()["clusters"]
    return {k: c[k] for k in ("k_selected", "silhouette_by_k", "selection_rule",
                              "silhouette_peak_k", "stability_ari", "pca_evr", "profiles")}


@router.get("/clusters/profiles")
def cluster_profiles():
    return get_bundle()["clusters"]["profiles"]


@router.get("/clusters/districts")
def cluster_districts():
    return get_bundle()["clusters"]["districts"]


@router.get("/mco-analysis")
def mco_analysis():
    return get_bundle()["mco"]


@router.get("/trend-divergence")
def trend_divergence():
    d = get_bundle()["divergence"]
    return {k: d[k] for k in ("last_transition", "national_pct_latest", "top_divergence", "rows")}


@router.get("/anomalies")
def anomalies():
    return get_bundle()["divergence"]["anomalies"]


@router.get("/districts")
def districts():
    return get_bundle()["dims"]["districts"]


@router.get("/districts/{state}/{district}")
def district_detail(state: str, district: str):
    prof = get_bundle()["district_profiles"].get(f"{state}||{district}")
    if not prof:
        raise HTTPException(404, "district not found")
    return prof


@router.get("/methodology")
def methodology():
    b = get_bundle()
    return dict(meta=b["meta"], dims=b["dims"],
                cluster_method=b["clusters"]["selection_rule"])


@router.get("/data-quality")
def data_quality():
    return get_bundle()["data_quality"]
