# Project #14: Hospital Admissions and Bed Occupancy Dashboard

**Domain:** Healthcare Analytics | **Level:** Industry-Grade B.Tech Data Analyst Project

An end-to-end healthcare analytics platform analyzing hospital admissions, patient length of stay (ALOS), deduplicated bed occupancy percentage, department-wise patient distribution, and peak hospital load days across **Python**, **Oracle SQL**, **Excel Power Query & Pivot Tables**, **Power BI**, and **React.js**.

> **Synthetic Data Notice:** All bundled sample records (`830` raw rows -> `816` cleaned admissions across `2026-01-01` to `2026-06-30` for a `40`-bed facility) are **100% synthetic sample data** generated deterministically for academic and portfolio demonstration.

---

## Folder Structure

```text
hospital-occupancy-analytics/
├── README.md
├── package.json
├── index.html
├── vite.config.js
├── scripts/
│   └── generate_dataset.mjs               # Deterministic synthetic hospital CSV generator
├── public/data/
│   ├── hospital_admissions_raw.csv        # 830 raw rows (duplicates, messy depts, mixed dates)
│   ├── hospital_admissions_cleaned.csv    # 816 clean records (ready for SQL/BI/React)
│   └── hospital_admissions_quarantine.csv # 2 quarantined rows (Discharge_Date < Admission_Date)
├── python/
│   ├── data_cleaning.py                   # Standalone Pandas cleaning & occupancy verification script
│   └── requirements.txt
├── backend/
│   └── app.py                             # Optional Flask REST API (CSV + Oracle SQL adapter)
├── sql/
│   ├── 01_ddl_schema.sql                  # Oracle DDL Star Schema
│   ├── 02_data_loading.sql                # Dimension seed + SQL*Loader guide
│   ├── 03_analytics_queries.sql           # 10 analytical queries (ALOS, occupancy, peaks, overlaps)
│   └── 04_views.sql                       # Oracle Views for BI tools
├── excel/
│   ├── hospital_cleaning.pq               # Power Query M-code script
│   ├── power_query_steps.md               # 10-step Excel Power Query guide
│   ├── pivot_tables_and_formulas.md       # 6 Pivot Table blueprints & structured cross-check formulas
│   └── excel_dashboard_blueprint.md       # Dedicated Dashboard sheet & slicers layout
├── powerbi/
│   └── dax_measures_and_setup.md          # Power BI Star Schema, DAX measures & drill-down setup
├── docs/
│   ├── 01_problem_statement_and_kpis.md
│   ├── 02_star_schema_architecture.md
│   ├── 03_data_quality_report.md
│   ├── 04_insights_summary.md
│   └── 05_demo_video_plan.md
└── src/
    ├── components/
    ├── pages/
    ├── utils/
    ├── data/
    └── styles/
```

---

## Dependencies & Tech Stack

- **Frontend Web App:** React `18.3.1`, Vite `6.0.7`, Recharts `2.15.0`, Lucide React `0.469.0`, CSS3
- **Python ETL & Optional Backend:** `pandas>=2.2.0`, `numpy>=1.26.0`, `flask>=3.0.0`, `flask-cors>=4.0.0`, `oracledb>=2.2.0`
- **Database & BI:** Oracle Database 19c/21c SQL, Microsoft Excel (Power Query + PivotTables + Slicers), Power BI Desktop (DAX)

---

## Installation & Running Locally

### 1. Run the React Website (Primary Application)

```bash
cd hospital-occupancy-analytics
npm install
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).

### 2. Build Production Bundle

```bash
npm run build
npm run preview
```

### 3. Run the Streamlit Dashboard (Python Web App)

```bash
pip install -r requirements.txt
streamlit run streamlit_app.py
```

### 4. (Optional) Run Python Cleaning Script & Flask Backend

```bash
pip install -r python/requirements.txt
python python/data_cleaning.py
python backend/app.py
```

To connect the Flask backend to an Oracle Database instead of CSV:

```bash
set DATA_SOURCE=oracle
set ORA_USER=hospital_user
set ORA_PWD=your_password
set ORA_DSN=localhost:1521/ORCLPDB1
python backend/app.py
```

---

## Replacing Sample Data With Actual Hospital Data

1. **Instant In-Browser Replacement (No Code Edits):**
   Click **Replace CSV** in the top navigation bar and upload your `.csv` file. The client-side cleaning engine automatically removes duplicate `Admission_ID`s, trims department whitespace, parses mixed date formats, quarantines `Discharge_Date < Admission_Date`, computes `Length_of_Stay`, and refreshes every chart and KPI card.
2. **Permanent Repository Replacement:**
   Replace `public/data/hospital_admissions_raw.csv` with your raw hospital export (preserving required headers: `Patient_ID`, `Admission_ID`, `Department`, `Admission_Date`, `Discharge_Date`, `Bed_ID`, `Bed_Capacity`, `Patient_Status`, `Admission_Type`, `Gender`, `Age`), then run `python python/data_cleaning.py` to regenerate `hospital_admissions_cleaned.csv`.

---

## Deployment Instructions

1. Run `npm run build` to compile optimized static assets into `dist/`.
2. Deploy `dist/` to any static host:
   - **Vercel:** Connect GitHub repo → Framework Preset: `Vite` → Build Command: `npm run build` → Output Directory: `dist`.
   - **Netlify:** Build command `npm run build`, publish directory `dist`.
   - **GitHub Pages:** Set `base` in `vite.config.js` if deploying under a subpath and publish `dist/` via `gh-pages`.
