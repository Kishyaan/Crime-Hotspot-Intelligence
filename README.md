# Crime Hotspot Intelligence

**District-level analysis of Malaysia's recorded crime, 2016–2023.** Concentration, archetypes, the MCO-period shift, and districts moving against the national trend — in one interactive dashboard backed by a real analytics pipeline.

> Analyses *recorded* crime only. No per-capita rates, no causation, no safe/dangerous labels.

![Overview](docs/img/overview.png)

---

## Highlights

- **Gini 0.592** — crime is *moderately* concentrated, not 80/20. Top 10 districts = 28.4%; 80% needs 54 of 156.
- **3 district archetypes** from K-Means on crime mix (weak separation, ARI 0.99) — a gradient, not clean clusters.
- **−38%** recorded crime from pre-MCO to MCO; **−46%** by 2023 (no rebound).
- **141** district–crime-type series rising against the national trend (2022→2023).
- **18 passing tests**, including a check that the data reconstructs the official national totals exactly (no double counting).

| | |
|---|---|
| ![Archetypes](docs/img/archetypes.png) | ![MCO](docs/img/mco.png) |

---

## Setup

### Backend
```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload          # API at localhost:8000
pytest -q                              # run tests
```

### Frontend
```bash
cd frontend
npm install
npm run dev                            # UI at localhost:5173
```

That's it — two folders, two setups.

**Standalone dashboard** — open `backend/dashboard/dashboard.html` in any browser. Fully self-contained (analytics + charts + map embedded), no server needed.

---

## Project structure

```
backend/           Python — API + analytics + data
  app/             FastAPI app, analytics engine (SP1–SP4)
  data/            Source CSV, precomputed JSON, state GeoJSON
  tests/           Data-integrity, statistics, ML and API tests
  dashboard/       Self-contained single-file build + build script
  research/        Notebook, figures, written report
  database/        SQL schema

frontend/          React + Vite + TypeScript dashboard (6 pages, ECharts)
  src/             Components, pages, services, hooks
```

![Divergence](docs/img/divergence.png)

---

## How it works

- **Precompute once, serve fast.** The engine computes the full analytical bundle at startup and caches it; endpoints serve from cache.
- **One source of truth.** Notebook, API and static dashboard all call `backend/app` — identical numbers by construction.
- **No double counting.** Everything builds from the leaf grain (district × crime type × year). A test asserts the leaf reconstructs the official national series.
- **Real boundaries only.** State choropleth from official DOSM GeoJSON (all 14 data-states matched).

**Methods:** Gini · Lorenz · Pareto · K-Means + silhouette + PCA · mean-annual period comparison · divergence + median/MAD robust Z.

**Stack:** React · Vite · TypeScript · ECharts · FastAPI · pandas · scikit-learn · SQLAlchemy · PostgreSQL.

## Data
District-level recorded crime, 2016–2023, from data.gov.my / DOSM; state boundaries from DOSM open geodata. Recorded crime ≠ actual crime. MIT licensed.
