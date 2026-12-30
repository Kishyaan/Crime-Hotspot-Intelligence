"""SP1 — Crime concentration & inequality.

Gini coefficient, Lorenz curve, Pareto cumulative contribution and top-k shares
over districts. The 80/20 rule is tested against the data, never assumed.
"""
from __future__ import annotations
import numpy as np
import pandas as pd


def gini(values) -> float:
    v = np.sort(np.asarray(values, float))
    n = v.size
    if n == 0 or v.sum() == 0:
        return 0.0
    cum = np.cumsum(v)
    return float((n + 1 - 2 * (cum / cum[-1]).sum()) / n)


def lorenz(values, points: int = 60) -> list[list[float]]:
    v = np.sort(np.asarray(values, float))
    cum = np.concatenate([[0], np.cumsum(v)])
    cum = cum / cum[-1] if cum[-1] else cum
    x = np.linspace(0, 1, len(cum))
    idx = np.linspace(0, len(cum) - 1, min(points, len(cum))).astype(int)
    return [[round(float(x[i]), 4), round(float(cum[i]), 4)] for i in idx]


def compute(leaf: pd.DataFrame) -> dict:
    tot = leaf.groupby(["state", "district"]).crimes.sum().sort_values(ascending=False)
    grand = float(tot.sum())
    share = tot / grand * 100
    cumshare = share.cumsum()
    ranking = [dict(rank=i + 1, district=d, state=s, crimes=int(c),
                    share=round(float(share.iloc[i]), 3), cum_share=round(float(cumshare.iloc[i]), 3))
               for i, ((s, d), c) in enumerate(tot.items())]
    topk = {k: round(float(share.head(k).sum()), 2) for k in (5, 10, 20, 30)}
    n80 = int((cumshare < 80).sum()) + 1
    state_tot = leaf.groupby("state").crimes.sum().sort_values(ascending=False)
    state_cmp = [dict(state=s, crimes=int(c), share=round(float(c / grand * 100), 2),
                      districts=int(leaf[leaf.state == s].district.nunique()),
                      gini=round(gini(leaf[leaf.state == s].groupby("district").crimes.sum().values), 3))
                 for s, c in state_tot.items()]
    return dict(gini=round(gini(tot.values), 4), grand_total=int(grand), n_districts=int(tot.size),
                topk=topk, n_for_80pct=n80, lorenz=lorenz(tot.values), ranking=ranking,
                state_comparison=state_cmp)
