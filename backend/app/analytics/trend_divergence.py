"""SP4 — National trend divergence & anomaly detection.

D(i,t) = DistrictChange(i,t) - NationalChange(t), computed per district x crime
type for the latest annual transition. Percentage change is left UNDEFINED when
the previous year is zero (never imputed). Robust Z uses median/MAD within each
crime type's divergence distribution.
"""
from __future__ import annotations
import numpy as np
import pandas as pd

from app.core.constants import SUBTYPES, TYPE_META, YEARS
from app.analytics.anomaly_detection import robust_z, ANOMALY_Z

DIVERGENCE_FLAT = 10.0  # |pts| below this = "moving with" the national trend
MIN_SERIES = 20         # minimum total crimes for a district-type series to be scored


def _pct_series(s: pd.Series) -> dict:
    s = s.reindex(YEARS)
    out = {}
    for y in YEARS[1:]:
        prev, cur = s.get(y - 1), s.get(y)
        out[y] = None if (pd.isna(prev) or pd.isna(cur) or prev == 0) else (cur - prev) / prev * 100
    return out


def compute(leaf: pd.DataFrame) -> dict:
    LAST = YEARS[-1]
    nat_pct = {t: _pct_series(leaf[leaf.type == t].groupby("year").crimes.sum()) for t in SUBTYPES}

    rows = []
    for (s, d, t), f in leaf.groupby(["state", "district", "type"]):
        ser = f.set_index("year").crimes
        if ser.sum() < MIN_SERIES:
            continue
        pct = _pct_series(ser)
        dp, npv = pct[LAST], nat_pct[t][LAST]
        defined = [v for v in pct.values() if v is not None]
        vol = round(float(np.std(defined)), 2) if len(defined) >= 2 else None
        if dp is None or npv is None:
            cls, div = "Insufficient baseline", None
        else:
            div = round(dp - npv, 2)
            if abs(div) < DIVERGENCE_FLAT:
                cls = "Moving with national trend"
            elif dp > 0 and npv <= 0:
                cls = "Increasing against national trend"
            elif dp < 0 and npv >= 0:
                cls = "Declining against national trend"
            else:
                cls = "Moving with national trend"
        rows.append(dict(district=d, state=s, type=t, label=TYPE_META[t][0], category=TYPE_META[t][1],
                         district_pct=None if dp is None else round(dp, 2),
                         national_pct=None if npv is None else round(npv, 2),
                         divergence=div, volatility=vol, classification=cls, total=int(ser.sum())))

    for t in SUBTYPES:
        subset = [r for r in rows if r["type"] == t and r["divergence"] is not None]
        dist = [r["divergence"] for r in subset]
        for r in subset:
            z = robust_z(r["divergence"], dist)
            r["robust_z"] = round(z, 2) if z is not None else None
    for r in rows:
        r.setdefault("robust_z", None)
        r["anomaly"] = bool(r["robust_z"] is not None and abs(r["robust_z"]) >= ANOMALY_Z)

    ranked = sorted((r for r in rows if r["divergence"] is not None),
                    key=lambda r: abs(r["divergence"]), reverse=True)
    anomalies = sorted((r for r in rows if r["anomaly"]), key=lambda r: abs(r["robust_z"]), reverse=True)
    return dict(last_transition=f"{LAST-1}->{LAST}",
                national_pct_latest={t: (None if nat_pct[t][LAST] is None else round(nat_pct[t][LAST], 2))
                                     for t in SUBTYPES},
                rows=rows, top_divergence=ranked[:40], anomalies=anomalies[:40])
