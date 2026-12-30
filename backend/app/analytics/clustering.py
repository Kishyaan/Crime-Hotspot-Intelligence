"""SP2 — District crime archetypes (K-Means on composition).

Features are within-district crime-type proportions (composition, not volume),
standardised. k is chosen by silhouette with an interpretability tie-break;
stability is checked via Adjusted Rand Index across seeds; PCA gives a 2-D view.
Clusters describe compositional similarity only — never risk.
"""
from __future__ import annotations
import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans
from sklearn.decomposition import PCA
from sklearn.metrics import silhouette_score, adjusted_rand_score

from app.core.constants import SUBTYPES, TYPE_META

EPS = 0.02  # silhouette tolerance band for the interpretability tie-break


def _label(mean_comp: dict) -> str:
    veh = sum(v for t, v in mean_comp.items() if t.startswith("theft_vehicle"))
    mc = mean_comp["theft_vehicle_motorcycle"]
    assault = 1 - sum(v for t, v in mean_comp.items() if TYPE_META[t][1] == "property")
    if veh >= 0.35 or mc >= 0.28:
        return "Vehicle-theft-dominated"
    if assault >= 0.20:
        return "Assault-weighted"
    if mean_comp["break_in"] >= 0.24:
        return "Break-in & general-theft"
    return "General-theft weighted"


def compute(leaf: pd.DataFrame, k_range=range(2, 9), random_state=42) -> dict:
    piv = (leaf.groupby(["state", "district", "type"]).crimes.sum()
               .unstack("type").fillna(0.0).reindex(columns=SUBTYPES, fill_value=0.0))
    totals = piv.sum(axis=1)
    piv, totals = piv[totals > 0], totals[totals > 0]
    props = piv.div(totals, axis=0)
    X = StandardScaler().fit_transform(props.values)

    sil = {}
    for k in k_range:
        km = KMeans(n_clusters=k, n_init=10, random_state=random_state).fit(X)
        sil[k] = round(float(silhouette_score(X, km.labels_)), 4)
    best = max(sil.values())
    k_sel = max(k for k, s in sil.items() if s >= best - EPS)
    rule = (f"Silhouette peaks at k={max(sil, key=sil.get)} ({best:.3f}) but is near-flat; "
            f"selected k={k_sel} as the largest value within {EPS:.2f} of the peak "
            f"(silhouette {sil[k_sel]:.3f}) for interpretable archetypes.")

    km = KMeans(n_clusters=k_sel, n_init=25, random_state=random_state).fit(X)
    labels = km.labels_
    aris = [adjusted_rand_score(labels, KMeans(k_sel, n_init=10, random_state=s).fit_predict(X))
            for s in (1, 7, 13, 21, 99)]
    pcs = PCA(n_components=2, random_state=random_state).fit(X)
    xy = pcs.transform(X)

    meta = piv.reset_index()[["state", "district"]]
    districts = []
    for i in range(len(meta)):
        comp = {t: round(float(props.iloc[i][t]), 4) for t in SUBTYPES}
        districts.append(dict(district=meta.iloc[i]["district"], state=meta.iloc[i]["state"],
                              cluster=int(labels[i]), total=int(totals.iloc[i]),
                              pc1=round(float(xy[i, 0]), 3), pc2=round(float(xy[i, 1]), 3),
                              composition=comp))
    profiles = []
    for c in range(k_sel):
        members = [d for d in districts if d["cluster"] == c]
        mean_comp = {t: round(float(np.mean([m["composition"][t] for m in members])), 4) for t in SUBTYPES}
        dom = sorted(mean_comp.items(), key=lambda kv: kv[1], reverse=True)[:3]
        profiles.append(dict(cluster=c, label=_label(mean_comp), size=len(members),
                             avg_total=int(np.mean([m["total"] for m in members])),
                             mean_composition=mean_comp,
                             dominant_types=[dict(type=t, label=TYPE_META[t][0], share=round(v * 100, 1))
                                             for t, v in dom]))
    return dict(k_selected=int(k_sel), silhouette_by_k=sil, selection_rule=rule,
                silhouette_peak_k=int(max(sil, key=sil.get)),
                stability_ari=round(float(np.mean(aris)), 3),
                pca_evr=[round(float(v), 4) for v in pcs.explained_variance_ratio_],
                districts=districts, profiles=profiles)
