"""SP3 — COVID-19 / MCO period investigation.

Observational before/during/after comparison using mean annual recorded crime
(periods differ in length). No causal claims are made.
"""
from __future__ import annotations
import pandas as pd

from app.core.constants import SUBTYPES, TYPE_META, PERIODS
from app.database.loader import period_mean_annual as pma

MIN_BASE = 30  # minimum pre-period mean-annual crimes for a district to be ranked


def _chg(a: float, b: float):
    return round((b - a) / a * 100, 2) if a else None


def compute(leaf: pd.DataFrame) -> dict:
    nat = leaf.groupby("year").crimes.sum()
    nat_periods = {p: round(float(pma(leaf, *r)), 1) for p, r in PERIODS.items()}
    pre, mco_, post = nat_periods["pre"], nat_periods["mco"], nat_periods["post"]
    nat_change = dict(pre_to_mco=_chg(pre, mco_), mco_to_post=_chg(mco_, post), pre_to_post=_chg(pre, post))

    type_rows = []
    for t in SUBTYPES:
        f = leaf[leaf.type == t]
        v = {p: pma(f, *r) for p, r in PERIODS.items()}
        if v["pre"] > 0:
            type_rows.append(dict(type=t, label=TYPE_META[t][0], category=TYPE_META[t][1],
                                  pre=round(v["pre"], 1), mco=round(v["mco"], 1), post=round(v["post"], 1),
                                  pre_to_mco=_chg(v["pre"], v["mco"]), mco_to_post=_chg(v["mco"], v["post"])))

    drows = []
    for (s, d), f in leaf.groupby(["state", "district"]):
        pre_v, mco_v, post_v = pma(f, *PERIODS["pre"]), pma(f, *PERIODS["mco"]), pma(f, *PERIODS["post"])
        if pre_v < MIN_BASE:
            continue
        drows.append(dict(district=d, state=s, pre=round(pre_v, 1), mco=round(mco_v, 1), post=round(post_v, 1),
                          pre_to_mco=_chg(pre_v, mco_v), mco_to_post=_chg(mco_v, post_v),
                          national_pre_to_mco=nat_change["pre_to_mco"],
                          vs_national=round(_chg(pre_v, mco_v) - nat_change["pre_to_mco"], 2)))
    drows.sort(key=lambda r: r["pre_to_mco"])

    composition = {}
    for p, r in PERIODS.items():
        f = leaf[(leaf.year >= r[0]) & (leaf.year <= r[1])]
        tot = f.crimes.sum()
        composition[p] = {t: round(float(f[f.type == t].crimes.sum() / tot * 100), 2) for t in SUBTYPES}

    return dict(national_by_year={int(y): int(v) for y, v in nat.items()},
                national_periods=nat_periods, national_change=nat_change,
                type_changes=type_rows, district_changes=drows,
                biggest_decline=drows[:10], biggest_increase=list(reversed(drows))[:10],
                composition=composition)
