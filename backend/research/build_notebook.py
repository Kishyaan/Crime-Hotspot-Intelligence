"""Builds the research notebook (analysis.ipynb) with the 12 sections required by
the brief (§14). Run from the repo root:  python research/build_notebook.py
"""
import nbformat as nbf
from pathlib import Path

nb = nbf.v4.new_notebook()
cells = []
def md(t): cells.append(nbf.v4.new_markdown_cell(t))
def code(t): cells.append(nbf.v4.new_code_cell(t))

md("""# Crime Hotspot Intelligence — Research Notebook
### A District-Level Analysis of Malaysia's Crime Landscape (2016–2023)

This notebook documents the full analytical pipeline behind the platform. Every
figure and statistic is computed from the supplied `crime_district.csv`; nothing
is hard-coded. The reusable analytics live in the `backend/app` package, so the
notebook and the production API compute **identical** results.

**Research question.** *Does Malaysia's state-level crime picture conceal
important differences in crime concentration, composition and changing trends
between districts?*""")

code("""import sys, json
from pathlib import Path
import numpy as np, pandas as pd
import matplotlib.pyplot as plt
ROOT = next(p for p in [Path.cwd(), *Path.cwd().parents] if (p / 'backend' / 'app').is_dir())
sys.path.insert(0, str(ROOT / 'backend'))
from app.core.config import settings
from app.core.constants import SUBTYPES, TYPE_META, PERIODS
from app.database.loader import load_clean, leaf_frame
from app.analytics import concentration, clustering, mco_analysis, trend_divergence
plt.rcParams.update({'figure.dpi':110,'axes.spines.top':False,'axes.spines.right':False})
CSV = settings.data_csv
print('dataset:', CSV)""")

md("""## 1. Research introduction
Crime statistics are usually communicated as national or state aggregates, which
can conceal large differences between districts. This project investigates crime
**below the state level** across four sub-problems (SP1–SP4): concentration,
district archetypes, the COVID-19 / MCO period, and divergence from national
trends. It analyses *recorded* crime and makes no per-capita or causal claims.""")

md("## 2. Dataset inspection")
code("""df_raw = pd.read_csv(CSV)
df_raw['year'] = pd.to_datetime(df_raw['date']).dt.year
print('shape:', df_raw.shape)
print('columns:', list(df_raw.columns))
print('years:', sorted(df_raw.year.unique()))
print('categories:', sorted(df_raw.category.unique()))
print('crime types:', sorted(df_raw.type.unique()))
print('states:', sorted(df_raw.state.unique()))
print('district labels:', df_raw.district.nunique())
df_raw.head()""")

md("""## 3. Data cleaning
The only transformation is a **transparent district alias merge** (3 spelling
pairs). Source values are never altered; the cleaner returns a data-quality issue
log alongside the dataframe.""")
code("""df, issues = load_clean(CSV)
leaf = leaf_frame(df)            # canonical grain: district x subtype x year
print('leaf rows:', len(leaf), '| districts after merge:', leaf.district.nunique())
pd.DataFrame(issues)[['issue_type','affected_geography','affected_year','description']]""")

md("""## 4. Data-quality audit
We verify there is no double counting: the leaf, aggregated back up, must equal
the official `Malaysia/All` national series for every year.""")
code("""official = df[(df.state=='Malaysia') & (df.type=='all')].groupby('year').crimes.sum()
reconstructed = leaf.groupby('year').crimes.sum()
recon = pd.DataFrame({'official': official, 'leaf_reconstructed': reconstructed})
recon['match'] = recon.official == recon.leaf_reconstructed
print('reconciles every year:', recon.match.all())
recon""")

md("## 5. Exploratory data analysis")
code("""nat = leaf.groupby('year').crimes.sum()
ax = nat.plot(marker='o', figsize=(7,3.5), color='#4f6ef7', title='National recorded crime by year')
ax.axvspan(2020, 2021, color='#f43f5e', alpha=.1); ax.set_ylabel('recorded crimes'); plt.show()
print('grand total 2016-2023:', int(leaf.crimes.sum()))""")

md("""## 6. SP1 — Crime concentration
**Method.** Gini coefficient, Lorenz curve and Pareto cumulative contribution
over district totals. We *test* the 80/20 rule rather than assume it.""")
code("""conc = concentration.compute(leaf)
print(f"Gini = {conc['gini']}")
print('top-k shares:', conc['topk'])
print(f"districts needed for 80% of crime: {conc['n_for_80pct']} of {conc['n_districts']}")
rk = conc['ranking'][:40]
fig, ax1 = plt.subplots(figsize=(8,3.5)); x=range(len(rk))
ax1.bar(x,[r['share'] for r in rk],color='#8b5cf6'); ax1.set_ylabel('share %')
ax2=ax1.twinx(); ax2.plot(x,[r['cum_share'] for r in rk],color='#f59e0b'); ax2.axhline(80,ls='--',color='#f43f5e'); ax2.set_ylim(0,100)
ax1.set_xticks(x); ax1.set_xticklabels([r['district'] for r in rk],rotation=90,fontsize=6); plt.title('Pareto'); plt.show()""")
md("""**Interpretation.** Concentration is *moderate, not Pareto*: the top 10
districts hold well under half of recorded crime, and ~80% is reached only after
a third of all districts. High counts track district size, not per-capita risk.""")

md("""## 7. SP2 — District archetypes (K-Means)
**Method.** K-Means on standardised within-district crime-type **proportions**
(composition, not volume). k is chosen by silhouette with an interpretability
tie-break; stability is checked with the Adjusted Rand Index; PCA gives a 2-D view.""")
code("""clus = clustering.compute(leaf)
print(clus['selection_rule'])
print('stability ARI:', clus['stability_ari'], '| PCA EVR:', clus['pca_evr'])
cols=['#4f6ef7','#8b5cf6','#14b8a6','#f59e0b','#f43f5e']
plt.figure(figsize=(6,5))
for ci,pr in enumerate(clus['profiles']):
    pts=[(d['pc1'],d['pc2']) for d in clus['districts'] if d['cluster']==ci]
    xs,ys=zip(*pts); plt.scatter(xs,ys,s=20,color=cols[ci],alpha=.7,label=pr['label'])
plt.legend(fontsize=7); plt.xlabel('PC1'); plt.ylabel('PC2'); plt.title('District archetypes (PCA)'); plt.show()
pd.DataFrame([{'archetype':p['label'],'districts':p['size'],'avg_total':p['avg_total'],
               'top_type':p['dominant_types'][0]['label']} for p in clus['profiles']])""")
md("""**Interpretation.** Silhouette is near-flat — districts vary along a
*gradient* of composition rather than forming cleanly separated clusters. The
three archetypes are descriptive of crime *mix* only, never of risk.""")

md("""## 8. SP3 — MCO investigation
**Method.** Observational before/during/after comparison using *mean annual*
recorded crime (periods differ in length). No causal claims.""")
code("""mco = mco_analysis.compute(leaf)
print('national mean-annual by period:', mco['national_periods'])
print('national change:', mco['national_change'])
ty = sorted(mco['type_changes'], key=lambda t: t['pre_to_mco'])
plt.figure(figsize=(7,4))
plt.barh([t['label'] for t in ty],[t['pre_to_mco'] for t in ty],
         color=['#f43f5e' if t['pre_to_mco']>0 else '#14b8a6' for t in ty])
plt.axvline(0,color='#333',lw=.8); plt.title('Crime-type change, Pre→MCO (%)'); plt.show()""")

md("""## 9. SP4 — Trend divergence & anomaly detection
**Method.** D(i,t) = DistrictChange − NationalChange for the latest transition,
per district×type. Percentage change is left **undefined** when the prior year is
zero (never imputed). Robust Z uses median/MAD within each crime type.""")
code("""div = trend_divergence.compute(leaf)
print('transition:', div['last_transition'])
rows = pd.DataFrame(div['rows'])
print('classification counts:'); print(rows['classification'].value_counts())
print('\\nundefined pct always -> no divergence:',
      bool((rows[rows.district_pct.isna()]['divergence'].isna()).all()))
td = div['top_divergence'][:15]
plt.figure(figsize=(7,4.5))
plt.barh([f"{r['district']}·{r['label']}" for r in td][::-1],[r['divergence'] for r in td][::-1],
         color=['#f43f5e' if r['divergence']>0 else '#14b8a6' for r in td][::-1])
plt.axvline(0,color='#333',lw=.8); plt.xlabel('percentage points'); plt.title('Largest divergences'); plt.show()""")

md("""## 10. Limitations
- **No population** → no per-capita rates; counts reflect district size.
- **Annual only (8 points)** → no seasonality; anomaly flags are descriptive.
- **Aggregate counts, not incidents** → no co-occurrence, no locations, no causation.
- **Clusters = compositional similarity**, never safety/risk categories.
- One source inconsistency (Selangor/Serdang property 2020–21) is flagged, not fixed.""")

md("## 11. Research findings")
code("""from app.services.findings import generate
for f in generate(conc, clus, mco, div):
    print(f"• {f['title']} — {f['metric']}\\n    {f['description']}\\n    caveat: {f['caveat']}\\n")""")

md("""## 12. Conclusion
State-level aggregates do conceal substantial district-level structure: recorded
crime is moderately concentrated in large urban districts, districts fall along a
gradient of crime composition (three descriptive archetypes), recorded crime fell
sharply into the MCO period, and a number of districts move against the national
direction in the latest year. All results are reproducible from `crime_district.csv`
via the `backend/app` analytics package.""")

nb['cells'] = cells
nb.metadata['kernelspec'] = {'display_name':'Python 3','language':'python','name':'python3'}
out = Path(__file__).resolve().parent / 'notebooks' / 'analysis.ipynb'
out.parent.mkdir(parents=True, exist_ok=True)
nbf.write(nb, out)
print('wrote', out)
