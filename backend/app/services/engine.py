"""Analytical orchestrator.

Builds the full analytics bundle once (precompute) and caches it in memory; the
API serves from the cache. Also exposes `build_json()` as a CLI to emit the
`analytics.json` consumed by the research notebook and the static dashboard.
"""
from __future__ import annotations
import hashlib, json, datetime as dt
from functools import lru_cache
from pathlib import Path

import pandas as pd

from app.core.config import settings
from app.core.constants import SUBTYPES, TYPE_META, PERIODS
from app.database.loader import load_clean, leaf_frame
from app.analytics import concentration, clustering, mco_analysis, trend_divergence
from app.services import findings as findings_mod


def _district_profiles(leaf, clus, div) -> dict:
    cl = {(d["state"], d["district"]): d for d in clus["districts"]}
    profs = {}
    for (s, d), f in leaf.groupby(["state", "district"]):
        comp = f.groupby("type").crimes.sum().reindex(SUBTYPES, fill_value=0)
        cmember = cl.get((s, d), {})
        drows = [r for r in div["rows"] if r["state"] == s and r["district"] == d]
        profs[f"{s}||{d}"] = dict(
            district=d, state=s, total=int(comp.sum()),
            annual={int(y): int(v) for y, v in f.groupby("year").crimes.sum().items()},
            composition={t: int(comp[t]) for t in SUBTYPES},
            cluster=cmember.get("cluster"), cluster_pc=[cmember.get("pc1"), cmember.get("pc2")],
            divergence=sorted(drows, key=lambda r: abs(r["divergence"]) if r["divergence"] is not None else -1,
                              reverse=True)[:6])
    return profs


def build_bundle(csv_path: str | Path | None = None) -> dict:
    csv_path = Path(csv_path or settings.data_csv)
    df, issues = load_clean(csv_path)
    leaf = leaf_frame(df)

    conc = concentration.compute(leaf)
    clus = clustering.compute(leaf)
    mco = mco_analysis.compute(leaf)
    div = trend_divergence.compute(leaf)
    finds = findings_mod.generate(conc, clus, mco, div)
    profs = _district_profiles(leaf, clus, div)

    districts = sorted(leaf.groupby(["state", "district"]).groups.keys())
    didx = {sd: i for i, sd in enumerate(districts)}
    tidx = {t: i for i, t in enumerate(SUBTYPES)}
    facts = [[didx[(r.state, r.district)], tidx[r.type], int(r.year) - 2016, int(r.crimes)]
             for r in leaf.itertuples()]

    meta = dict(generated_at=dt.datetime.now(dt.timezone.utc).isoformat(),
                source_file=csv_path.name,
                source_sha256=hashlib.sha256(csv_path.read_bytes()).hexdigest()[:16],
                n_records=int(len(df)), n_districts=int(len(districts)),
                n_states=int(leaf.state.nunique()), years=[2016, 2023],
                grand_total=int(leaf.crimes.sum()),
                national_by_year={int(y): int(v) for y, v in leaf.groupby("year").crimes.sum().items()},
                periods={k: list(v) for k, v in PERIODS.items()})
    return dict(meta=meta,
                dims=dict(districts=[dict(state=s, district=d) for (s, d) in districts],
                          subtypes=[dict(key=t, label=TYPE_META[t][0], category=TYPE_META[t][1]) for t in SUBTYPES]),
                facts=facts, concentration=conc, clusters=clus, mco=mco, divergence=div,
                findings=finds, district_profiles=profs, data_quality=issues)


@lru_cache(maxsize=1)
def get_bundle() -> dict:
    """Cached singleton used by the API."""
    return build_bundle()


@lru_cache(maxsize=1)
def get_leaf() -> pd.DataFrame:
    """Cached canonical leaf frame for filtered (live) endpoints."""
    df, _ = load_clean(settings.data_csv)
    return leaf_frame(df)


def filtered_concentration(y0=2016, y1=2023, state=None, category=None, crime_type=None) -> dict:
    leaf = get_leaf()
    m = (leaf.year >= y0) & (leaf.year <= y1)
    if state and state != "all":
        m &= leaf.state == state
    if crime_type and crime_type != "all":
        m &= leaf.type == crime_type
    elif category and category != "all":
        m &= leaf.category == category
    sub = leaf[m]
    if sub.empty:
        return dict(empty=True, message="No records match the selected filters.")
    out = concentration.compute(sub)
    # extras for the Overview page: yearly trend, crime-type mix, per-state yearly trend
    out["by_year"] = {int(y): int(v) for y, v in sub.groupby("year").crimes.sum().items()}
    comp = sub.groupby("type").crimes.sum().sort_values(ascending=False)
    out["composition"] = [dict(type=t, label=TYPE_META[t][0], crimes=int(c)) for t, c in comp.items()]
    out["state_by_year"] = {s: {int(y): int(v) for y, v in g.groupby("year").crimes.sum().items()}
                            for s, g in sub.groupby("state")}
    return out


def build_json(out_path: str | Path) -> dict:
    bundle = build_bundle()
    Path(out_path).parent.mkdir(parents=True, exist_ok=True)
    Path(out_path).write_text(json.dumps(bundle))
    return bundle


if __name__ == "__main__":
    import sys
    out = sys.argv[1] if len(sys.argv) > 1 else "data/processed/analytics.json"
    b = build_json(out)
    print(f"wrote {out}: {b['meta']['n_records']} rows, {b['meta']['n_districts']} districts, "
          f"grand total {b['meta']['grand_total']:,}")
