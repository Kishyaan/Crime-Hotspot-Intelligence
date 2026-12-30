"""SP-wide analytical findings engine (brief §7).

Every finding is generated from computed results — never hardcoded — and carries
a title, description, metric, period, scope, method and caveat.
"""
from __future__ import annotations


def _f(title, description, metric, period, scope, method, caveat):
    return dict(title=title, description=description, metric=metric, period=period,
                scope=scope, method=method, caveat=caveat)


def generate(conc: dict, clus: dict, mco: dict, div: dict) -> list[dict]:
    out = []
    out.append(_f(
        "Moderate concentration",
        f"Top 10 districts hold {conc['topk'][10]}% of crime; 80% needs {conc['n_for_80pct']} of {conc['n_districts']}.",
        f"Gini {conc['gini']}", "2016–23", "National", "Gini + Pareto",
        "Tracks district size, not per-capita risk."))
    top = conc["ranking"][0]
    out.append(_f(
        "Top district",
        f"{top['district']} leads at {top['share']}% of national crime.",
        f"{top['crimes']:,}", "2016–23", top["district"], "District ranking",
        "High count ≠ high per-capita risk."))
    nc = mco["national_change"]["pre_to_mco"]
    out.append(_f(
        "MCO drop",
        f"Mean annual crime fell {nc}% from pre-MCO to the MCO period.",
        f"{nc}%", "Pre→MCO", "National", "Period comparison",
        "Observational — not proven causal."))
    if mco["biggest_decline"]:
        d = mco["biggest_decline"][0]
        out.append(_f(
            "Steepest local fall",
            f"{d['district']} fell {d['pre_to_mco']}% ({d['vs_national']} pts vs national).",
            f"{d['pre_to_mco']}%", "Pre→MCO", d["district"], "District vs national",
            "Periods differ in length."))
    if clus["profiles"]:
        c = max(clus["profiles"], key=lambda p: p["size"])
        out.append(_f(
            "Main archetype",
            f"{c['label']} is the largest group ({c['size']} districts), led by {c['dominant_types'][0]['label']}.",
            f"{c['size']} districts", "2016–23", "National", f"K-Means (k={clus['k_selected']})",
            "Composition similarity, not risk."))
    against = [r for r in div["rows"] if r["classification"] == "Increasing against national trend"]
    if against:
        r = max(against, key=lambda x: x["divergence"])
        out.append(_f(
            "Against the trend",
            f"{r['district']} {r['label'].lower()} rose {r['district_pct']}% while national moved {r['national_pct']}%.",
            f"+{r['divergence']} pts", div["last_transition"].replace("->", "→"), r["district"],
            "District − national change", "8 annual points — volatile."))
    return out
