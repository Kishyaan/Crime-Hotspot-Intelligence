"""Validation tests for data integrity, statistics, ML and the API."""
from __future__ import annotations
import math
import pandas as pd
import pytest
from fastapi.testclient import TestClient

from app.core.config import settings
from app.core.constants import SUBTYPES
from app.database.loader import load_clean, leaf_frame
from app.analytics import concentration, clustering, mco_analysis, trend_divergence
from app.services.engine import build_bundle
from app.main import app

CSV = settings.data_csv


@pytest.fixture(scope="module")
def leaf():
    df, _ = load_clean(CSV)
    return leaf_frame(df)


@pytest.fixture(scope="module")
def bundle():
    return build_bundle()


# ---- data ----
def test_no_nulls_or_dupes():
    df, _ = load_clean(CSV)
    assert df.isna().sum().sum() == 0
    assert df.duplicated().sum() == 0

def test_national_reconciles(leaf):
    # leaf-reconstructed national total must equal the official Malaysia/All series
    df, _ = load_clean(CSV)
    official = (df[(df.state == "Malaysia") & (df.type == "all")].groupby("year").crimes.sum())
    leaf_nat = leaf.groupby("year").crimes.sum()
    assert (official == leaf_nat).all()

def test_alias_merge_completes_panels(leaf):
    # after merge, each standardised district x type has 8 years (no partial panels from aliases)
    for name in ["Bandar Baharu", "Cameron Highlands", "Sungai Buloh"]:
        yrs = leaf[leaf.district == name].groupby("type").year.nunique()
        assert (yrs == 8).all()

def test_grand_total(leaf):
    assert int(leaf.crimes.sum()) == 605497


# ---- statistics ----
def test_gini_bounds_and_known_value():
    assert concentration.gini([1, 1, 1, 1]) == pytest.approx(0.0, abs=1e-9)
    g = concentration.gini([0, 0, 0, 100])
    assert 0 < g < 1

def test_pareto_monotonic(leaf):
    c = concentration.compute(leaf)
    cum = [r["cum_share"] for r in c["ranking"]]
    assert cum == sorted(cum)
    assert c["ranking"][-1]["cum_share"] == pytest.approx(100, abs=0.01)
    assert c["topk"][5] < c["topk"][10] < c["topk"][20] < c["topk"][30]

def test_zero_baseline_not_imputed(leaf):
    d = trend_divergence.compute(leaf)
    assert any(r["classification"] == "Insufficient baseline" for r in d["rows"])
    for r in d["rows"]:
        if r["district_pct"] is None:
            assert r["divergence"] is None  # never fabricated

def test_mco_periods(leaf):
    m = mco_analysis.compute(leaf)
    assert set(m["national_periods"]) == {"pre", "mco", "post"}
    assert m["national_change"]["pre_to_mco"] < 0


# ---- machine learning ----
def test_clustering_valid(leaf):
    c = clustering.compute(leaf)
    assert sum(p["size"] for p in c["profiles"]) == len(c["districts"])
    assert 2 <= c["k_selected"] <= 8
    assert len(c["pca_evr"]) == 2
    assert 0 <= c["stability_ari"] <= 1
    for d in c["districts"]:
        # compositions are stored rounded to 4 d.p.; allow for accumulated rounding
        assert abs(sum(d["composition"].values()) - 1) < 5e-3 or d["total"] == 0


# ---- API ----
client = TestClient(app)

def test_health():
    assert client.get("/health").json()["status"] == "ok"

@pytest.mark.parametrize("path", ["/api/overview", "/api/concentration", "/api/clusters",
                                  "/api/mco-analysis", "/api/trend-divergence", "/api/data-quality"])
def test_endpoints_ok(path):
    assert client.get(path).status_code == 200

def test_concentration_filter_validation():
    assert client.get("/api/concentration?year_from=2023&year_to=2016").status_code == 422
    assert client.get("/api/concentration?category=bogus").status_code == 422

def test_district_404():
    assert client.get("/api/districts/Nowhere/Nope").status_code == 404
