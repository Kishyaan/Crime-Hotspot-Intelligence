# Crime Hotspot Intelligence
### A District-Level Analysis of Malaysia's Crime Landscape (2016–2023)

**A research-oriented analysis of recorded crime concentration, composition and changing trends across Malaysian districts.**

---

## Abstract

Crime in Malaysia is usually reported as national or state aggregates, which can conceal substantial
variation between districts. Using the official district-level recorded-crime dataset for 2016–2023
(19,152 source rows; 605,497 recorded crimes across 156 districts after standardisation), this study
investigates four questions: where recorded crime is concentrated (SP1), what compositional archetypes
districts fall into (SP2), how the COVID-19 MCO period coincided with changes in recorded crime (SP3),
and which districts diverge from the national trend (SP4). We find that recorded crime is **moderately
concentrated (Gini 0.592)** rather than following an 80/20 rule; that districts vary along a **gradient
of crime composition** that resolves into three descriptive archetypes rather than cleanly separated
clusters; that recorded crime **fell 38% into the MCO period** and had not recovered by 2023; and that a
sizeable minority of district–crime-type series move against the national direction. Throughout, we
analyse *recorded* crime only and make no per-capita or causal claims.

## 1. Introduction

Aggregated crime statistics support national comparison but obscure the district scale at which
patterns actually differ. A low-crime state may contain high-concentration districts, and a high-crime
state may contain districts in decline. This platform analyses crime **below the state level** to locate
concentration, characterise composition, and surface divergence worth further investigation.

## 2. Problem statement

*Does Malaysia's state-level crime picture conceal important differences in crime concentration,
composition and changing trends between districts?*

## 3. Research objectives

- **SP1 — Concentration.** Quantify how unequally recorded crime is distributed across districts.
- **SP2 — Archetypes.** Discover districts with similar crime *composition* using unsupervised learning.
- **SP3 — MCO.** Compare recorded crime before, during and after the 2020–2021 restriction period.
- **SP4 — Divergence.** Identify districts moving against the national trend, with robust anomaly flags.

## 4. Dataset description

| Property | Value |
|---|---|
| Source | `crime_district.csv` (data.gov.my open crime data) |
| Period | 2016–2023 (8 annual snapshots) |
| Source rows | 19,152 (6 columns; no nulls, no duplicate rows, no negative counts) |
| Geography | 14 states/territories; 156 districts after alias standardisation |
| Crime structure | 2 categories (assault, property); 12 individual crime types + `all` aggregate |
| Grand total recorded crime | 605,497 |

The data is a **nested hierarchy**: `type = "all"` rows are category totals, and `district = "All"` /
`state = "Malaysia"` rows are geographic aggregates. All analysis builds from the **leaf grain** — real
district × individual crime type × year — and aggregates upward, so aggregate rows are never summed
alongside their components. Leaf-reconstructed national totals match the official `Malaysia/All` series
exactly for every year.

**Data quality.** The only cleaning transformation is a transparent merge of three district alias pairs
(`Bandar Bharu`→`Bandar Baharu`, `Cameron Highland`→`Cameron Highlands`, `Sg. Buloh`→`Sungai Buloh`),
which resolves all 84 incomplete-panel series. One genuine source inconsistency — the Selangor property
state total being 320 (2020) and 369 (2021) below the sum of its districts, mirrored in Serdang — is
**flagged, not altered**.

## 5. Methodology

- **SP1:** Gini coefficient and Lorenz curve on district totals; Pareto cumulative contribution;
  top-k shares. The 80/20 rule is tested, not assumed.
- **SP2:** K-Means on standardised within-district crime-type **proportions** (composition, not volume);
  k selected by silhouette with an interpretability tie-break; stability via Adjusted Rand Index across
  five random seeds; PCA for 2-D projection. Volume is retained as a separate descriptive variable.
- **SP3:** Mean-annual recorded crime compared across Pre (2016–19), MCO (2020–21) and Post (2022–23).
  Mean-annual is used because the periods differ in length. Observational only.
- **SP4:** Year-over-year percentage change per district×type versus the national change for the same
  type; divergence D = district − national (pts); robust Z via median/MAD within each crime type.
  Percentage change is left **undefined** where the prior year is zero (never imputed).

## 6. Findings — SP1: Crime concentration

Recorded crime is **moderately concentrated (Gini 0.592)**. The top 5 / 10 / 20 / 30 districts account
for **16.2% / 28.4% / 47.6% / 62.3%** of recorded crime respectively; reaching 80% requires the top
**54 of 156** districts (35%). This is **not an 80/20 distribution** — it is a gradient. The highest-count
districts are large urban centres: **Petaling Jaya (3.8%), Dang Wangi (3.3%), Kajang (3.2%)**. High
counts reflect district size, not per-capita risk. *(See `figures/02_pareto.png`, `03_lorenz.png`.)*

## 7. Findings — SP2: District archetypes

Silhouette scores are **near-flat** (peak 0.223 at k=2; 0.216 at k=3), indicating districts vary along a
compositional *gradient* rather than forming well-separated clusters — itself a reportable result. We
select **k=3** (within 0.02 of the peak, stability ARI **0.99**) for interpretable archetypes:

| Archetype | Districts | Avg recorded crime | Leading type |
|---|---|---|---|
| Vehicle-theft-dominated | 70 | 6,788 | Motorcycle theft (30.9%) |
| Break-in & general-theft | 74 | 1,686 | Other theft (33.3%) |
| Assault-weighted | 12 | 460 | Other theft (34.9%), higher assault share |

Archetypes describe crime **mix only**, never risk. *(See `figures/05_pca_clusters.png`, `06_archetype_heatmap.png`.)*

## 8. Findings — SP3: MCO investigation

Mean annual recorded crime fell from **95,911 (Pre) → 59,299 (MCO): −38.2%**, then a further
**−12.9%** into the Post period (**−46.2% net** Pre→Post) — i.e. no recovery by 2023. **Every** crime
type declined Pre→MCO; the steepest were armed/gang robbery (gang-armed −85%, solo-armed −65%,
gang-unarmed −64%), while assault types such as solo-unarmed robbery (−9%) and rape (−12%) declined
least, shifting composition toward interpersonal/assault crime. Largest district declines included
**Nusajaya (−99.8%)** and **Johor Bahru Selatan (−61.6%)**; a few Sarawak districts (**Saratok +51.6%**,
**Kota Samarahan +14.6%**) rose against the national fall. These are observational associations, not
causal effects of the restrictions. *(See `figures/01_national_trend.png`, `07_mco_type_change.png`.)*

## 9. Findings — SP4: Trend divergence

For the latest transition (**2022→2023**), **141** district–crime-type series were classified as
*increasing against the national trend* and **32** had an undefined baseline (prior year zero). The
largest divergences are concentrated in low-count assault series where single-year percentage swings are
extreme and volatile — e.g. **Temerloh** solo-unarmed robbery (+700% vs national −8%, +708 pts,
robust Z 13.5). Such flags identify series **worth further investigation**, not confirmed anomalies, and
must be read against the 8-point annual history. *(See `figures/08_divergence.png`.)*

## 10. Overall discussion

State aggregates do conceal meaningful district structure. Recorded crime concentrates in large urban
districts (a volume effect, not a risk measure), districts differ by crime *mix* along a continuum,
recorded crime dropped sharply across the MCO window without rebounding, and a non-trivial set of
districts move against the national direction. Together these support analysing crime below the state
level while being explicit about what recorded counts can and cannot say.

## 11. Limitations

- **No population data** → no per-capita rates; counts track district size.
- **Annual only (8 points)** → no seasonality; anomaly detection is descriptive, not confirmatory.
- **Aggregate counts, not incidents** → no co-occurrence, no locations, and **no causation** (MCO included).
- **Clusters denote compositional similarity**, never safety or risk categories.
- **Recorded crime ≠ actual crime**; reporting and recording practices vary across districts and years.
- One documented source inconsistency (Selangor/Serdang property, 2020–21) is retained unaltered.

## 12. Conclusion

District-level analysis reveals concentration, compositional structure and divergence that national and
state aggregates hide. All findings in this report are reproducible from `crime_district.csv` via the
`backend/app` analytics package and the accompanying research notebook; no statistic is hard-coded.

## References

1. Department of Statistics Malaysia (DOSM) / data.gov.my — district-level recorded crime, 2016–2023.
2. DOSM open administrative boundaries — state-level GeoJSON (`administrative_1_state`).
3. Gini, C. (1912). *Variabilità e mutabilità.* (Concentration measure.)
4. Lloyd, S. (1982). Least squares quantization in PCM. *IEEE Trans. Information Theory* (K-Means).
5. Rousseeuw, P. (1987). Silhouettes: a graphical aid to cluster interpretation. *J. Comp. Appl. Math.*
6. Leys, C. et al. (2013). Detecting outliers: use median absolute deviation. *J. Exp. Soc. Psychol.*

*Generated from the supplied dataset. Figures: `research/figures/`. Reproduce via `research/notebooks/analysis.ipynb`.*
