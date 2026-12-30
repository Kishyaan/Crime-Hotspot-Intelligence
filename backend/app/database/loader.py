"""Data layer: load the source CSV, apply the transparent alias merge, and
expose the canonical analytical 'leaf' frame (real district x individual crime
type x year). Every analytics module builds from the leaf — never from source
aggregate rows — so aggregates are never double counted.
"""
from __future__ import annotations
from pathlib import Path
import pandas as pd

from app.core.constants import ALIASES, SOURCE_TO_STD, PERIODS


def load_clean(csv_path: str | Path) -> tuple[pd.DataFrame, list[dict]]:
    """Return (annotated dataframe, data-quality issue list). Source values are
    never altered; the only transformation is the district alias standardisation,
    which is recorded in the issue list."""
    df = pd.read_csv(csv_path)
    df["year"] = pd.to_datetime(df["date"]).dt.year
    df["district_std"] = df["district"].map(lambda d: SOURCE_TO_STD.get(d, d))

    issues: list[dict] = []
    for std, srcs in ALIASES.items():
        for s in (x for x in srcs if x != std):
            yrs = sorted(df.loc[df.district == s, "year"].unique().tolist())
            issues.append(dict(
                issue_type="district_alias_merge",
                affected_geography=f"{s} -> {std}", affected_year=",".join(map(str, yrs)),
                source_value=s, analytical_value=std,
                description=(f"Source spelling '{s}' merged into '{std}'. Each spelling "
                             f"covered only part of 2016-2023; merging yields a complete panel.")))

    # Selangor/Serdang property source inconsistency (2020, 2021) — flagged, not fixed.
    for yr, gap in [(2020, 320), (2021, 369)]:
        issues.append(dict(
            issue_type="aggregate_mismatch",
            affected_geography="Selangor / Serdang (property)", affected_year=str(yr),
            source_value="state 'All' < sum of districts", analytical_value=f"difference of {gap} crimes",
            description=(f"In {yr} the Selangor property state-total is {gap} lower than the sum "
                         f"of its districts (mirrored in Serdang). Left unaltered; analytics build "
                         f"from the individual crime-type leaf.")))
    return df, issues


def leaf_frame(df: pd.DataFrame) -> pd.DataFrame:
    """Canonical base grain: real district x individual subtype x year."""
    m = (df.district != "All") & (df.state != "Malaysia") & (df.type != "all")
    leaf = (df.loc[m, ["state", "district_std", "category", "type", "year", "crimes"]]
              .rename(columns={"district_std": "district"}))
    return (leaf.groupby(["state", "district", "category", "type", "year"], as_index=False)
                .crimes.sum())


def period_mean_annual(frame: pd.DataFrame, y0: int, y1: int) -> float:
    """Mean annual recorded crime in [y0, y1] (periods differ in length)."""
    return frame[(frame.year >= y0) & (frame.year <= y1)].crimes.sum() / (y1 - y0 + 1)
