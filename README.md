# Crime Hotspot Intelligence

**A data-driven crime analytics platform for exploring recorded crime patterns across Malaysia.**

Crime Hotspot Intelligence analyses district-level crime data from **2016 to 2023** to uncover trends, identify areas of concentration, compare district profiles, and investigate changes in recorded crime over time.

Built with **Python, FastAPI, React, and TypeScript**, the platform combines statistical analysis, machine learning, and interactive visualisation into a single analytics dashboard.

> **Scope:** This project analyses recorded crime, not actual crime prevalence. It does not calculate per-capita crime rates, establish causation, or classify locations as safe or dangerous.

---

## Key Findings

| Metric | Finding |
|---|---|
| Total recorded crimes | **605,497** |
| Districts analysed | **156** |
| States and federal territories | **14** |
| Study period | **2016–2023** |
| Gini coefficient | **0.592** |
| Top 10 district share | **28.4%** |
| District–crime-type series rising against the national trend | **141** |
| Automated tests passing | **18** |

### What the analysis reveals

- **Crime concentration:** Recorded crime is unevenly distributed across districts. The top 10 districts account for 28.4% of recorded cases, while 54 districts account for 80%.
- **District profiling:** K-Means identifies three broad district archetypes based on crime composition, although the clusters have weak separation and should be interpreted as a gradient rather than distinct categories.
- **MCO-period changes:** Recorded crime declined by 38% from the pre-MCO period to the MCO period, and remained 46% below the pre-MCO level by 2023.
- **Local divergence:** 141 district–crime-type combinations increased between 2022 and 2023 despite the overall national trend.

---

## Platform Features

- **National Crime Overview** — Explore national-level crime statistics and yearly trends.
- **District Analysis** — Compare districts and examine their contribution to recorded crime.
- **Crime Concentration** — Investigate inequality and distribution using Gini, Lorenz, and Pareto analysis.
- **District Archetypes** — Explore district profiles using unsupervised machine learning.
- **MCO Impact Analysis** — Compare recorded crime across pre-MCO, MCO, and post-MCO periods.
- **Trend Divergence** — Identify district and crime-type combinations that move differently from the national trend.
- **Geospatial Visualisation** — Explore state-level crime distributions using official geographical boundaries.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Visualisation | Apache ECharts |
| Backend | Python, FastAPI |
| Data Processing | pandas, NumPy |
| Statistical Analysis | SciPy, statsmodels |
| Machine Learning | scikit-learn |
| Database Layer | SQLAlchemy, PostgreSQL |
| Testing | pytest |
| Deployment | Vercel, Render |

---

## System Architecture

The platform uses a modular **client–server architecture**, separating the user interface, API services, analytical processing, and data management into distinct layers.

```mermaid
flowchart TB
    USER(["👤 User"])

    subgraph PRESENTATION["PRESENTATION LAYER"]
        direction TB
        UI["React + TypeScript<br/>Interactive Dashboard"]
        VIZ["Apache ECharts<br/>Charts · Maps · Analytics"]
        UI --> VIZ
    end

    subgraph SERVICE["API SERVICE LAYER"]
        direction TB
        API["FastAPI<br/>REST API"]
        ROUTES["API Endpoints<br/>Overview · Districts · Trends"]
        CACHE["Analytics Cache<br/>Precomputed Results"]
        API --> ROUTES --> CACHE
    end

    subgraph ANALYTICS["ANALYTICS ENGINE"]
        direction LR
        STAT["Statistical Analysis<br/>Gini · Lorenz · Pareto"]
        ML["Machine Learning<br/>K-Means · PCA"]
        TREND["Trend Intelligence<br/>MCO · Divergence · MAD"]
    end

    subgraph DATA["DATA LAYER"]
        direction LR
        CRIME[("Crime Dataset<br/>2016–2023")]
        GEO[("Geographical Data<br/>DOSM Boundaries")]
        PRE["Processed Data<br/>Analytical Outputs"]
    end

    USER --> UI
    VIZ <-->|"API Requests / JSON Responses"| API
    CACHE --> STAT
    CACHE --> ML
    CACHE --> TREND
    CRIME --> STAT
    CRIME --> ML
    CRIME --> TREND
    GEO --> TREND
    STAT --> PRE
    ML --> PRE
    TREND --> PRE

    classDef user fill:#172033,stroke:#D6AD60,color:#F8F5EE,stroke-width:2px
    classDef frontend fill:#172B46,stroke:#5B9BD5,color:#FFFFFF
    classDef api fill:#263A50,stroke:#69B7C8,color:#FFFFFF
    classDef analytics fill:#3A304A,stroke:#B69ADB,color:#FFFFFF
    classDef data fill:#3A3425,stroke:#D6AD60,color:#FFFFFF

    class USER user
    class UI,VIZ frontend
    class API,ROUTES,CACHE api
    class STAT,ML,TREND analytics
    class CRIME,GEO,PRE data
```

### Architecture Overview

| Layer | Responsibility |
|---|---|
| Presentation | Displays interactive dashboards, charts, maps, and analytical findings. |
| API Service | Handles frontend requests and delivers analytical results through REST endpoints. |
| Analytics Engine | Performs statistical analysis, machine learning, and crime trend investigation. |
| Data Layer | Supplies recorded crime data, geographical boundaries, and processed analytical outputs. |

**Processing strategy:** Analytical results are precomputed and cached during backend startup. This reduces repeated calculations and allows the API to serve dashboard requests efficiently.

### Data Processing Workflow

1. **Data ingestion** — Load district-level recorded crime data and geographical boundary files.
2. **Data preparation** — Validate, clean, and organise records at the district × crime type × year level.
3. **Statistical analysis** — Calculate crime concentration, distributions, and period comparisons.
4. **Machine learning** — Apply K-Means clustering and evaluate cluster separation.
5. **Trend analysis** — Detect district-level changes and deviations from national trends.
6. **API delivery** — Cache the analytical results and expose them through FastAPI endpoints.
7. **Visualisation** — Present the results through an interactive React dashboard.

---

## Analytical Methods

| Method | Purpose |
|---|---|
| Gini Coefficient | Measure the concentration of recorded crime across districts |
| Lorenz Curve | Visualise inequality in crime distribution |
| Pareto Analysis | Examine how much crime is accounted for by the highest-ranked districts |
| K-Means Clustering | Group districts based on their crime composition |
| Silhouette Score | Evaluate cluster separation |
| Principal Component Analysis (PCA) | Explore patterns in multidimensional crime profiles |
| Period Comparison | Examine changes across pre-MCO, MCO, and post-MCO periods |
| Median / MAD Robust Z-Score | Identify unusual district-level trend movements |

---

## Getting Started

### Prerequisites

Make sure you have the following installed:

- Python 3.12+
- Node.js and npm
- Git

### 1. Clone the repository

```bash
git clone https://github.com/Kishyaan/Crime-Hotspot-Intelligence.git
cd Crime-Hotspot-Intelligence
```

### 2. Start the backend

```bash
cd backend

pip install -r requirements.txt

uvicorn app.main:app --reload
```

The API will be available at:

- API: `http://localhost:8000`
- Interactive API documentation: `http://localhost:8000/docs`

Run the backend tests:

```bash
pytest -q
```

### 3. Start the frontend

Open another terminal:

```bash
cd frontend

npm install

npm run dev
```

The dashboard will be available at:

`http://localhost:5173`

### 4. Configure the API URL

For local development, create `frontend/.env.local`:

```env
VITE_API_BASE=http://localhost:8000/api
```

Restart the Vite development server after changing environment variables.

---

## Project Structure

```text
Crime-Hotspot-Intelligence/
│
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── analytics/
│   │   ├── api/
│   │   └── core/
│   │
│   ├── data/
│   │   ├── crime_district.csv
│   │   ├── processed/
│   │   └── geographical/
│   │
│   ├── database/
│   ├── dashboard/
│   ├── research/
│   ├── tests/
│   └── requirements.txt
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── hooks/
│   │
│   ├── package.json
│   └── vite.config.ts
│
└── README.md
```

---

## Engineering Decisions

- **Single analytical source:** The API, research notebook, and standalone dashboard use the same backend analytics implementation to maintain consistent results.
- **Precomputed analytics:** The analytical bundle is computed at startup and cached, reducing repeated calculations when API requests are received.
- **Consistent data grain:** Analysis is built from district × crime type × year records to minimise aggregation errors and double counting.
- **Data integrity testing:** Automated tests verify statistical calculations, API behaviour, and whether the underlying records reconstruct official national totals.
- **Official geographical boundaries:** State-level visualisations use DOSM geographical boundary data, with all 14 data-states matched.

---

## Data Sources

- **Crime dataset:** [data.gov.my](https://data.gov.my/) — district-level recorded crime statistics, 2016–2023.
- **Geographical data:** Department of Statistics Malaysia (DOSM) — official state boundary data.

The analysis is limited by the coverage, definitions, and reporting practices of the source dataset.

---

## Deployment

- **Live Dashboard:** https://crime-hotspot-intelligence.vercel.app
- **Backend API:** https://crime-hotspot-api.onrender.com
- **API Documentation:** https://crime-hotspot-api.onrender.com/docs
