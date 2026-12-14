import React from 'react';
import { CheckSquare, CheckCircle2, FolderTree, Rocket, AlertCircle, Video } from 'lucide-react';
import CodeBlock from '../components/CodeBlock';

const REPO_TREE = `hospital-occupancy-analytics/
├── README.md
├── package.json
├── index.html
├── vite.config.js
├── scripts/
│   └── generate_dataset.mjs          # Deterministic 830-row synthetic CSV generator
├── public/data/
│   ├── hospital_admissions_raw.csv        # Raw dirty CSV (duplicates, messy depts, mixed dates)
│   ├── hospital_admissions_cleaned.csv    # Clean 816-row CSV ready for SQL/BI/Dashboard
│   └── hospital_admissions_quarantine.csv # 2 invalid Discharge < Admission rows
├── python/
│   ├── data_cleaning.py              # Standalone Pandas ETL & occupancy verification script
│   └── requirements.txt
├── backend/
│   └── app.py                        # Optional Flask REST API (CSV + Oracle SQL adapter)
├── sql/
│   ├── 01_ddl_schema.sql             # Oracle CREATE TABLE & constraints
│   ├── 02_data_loading.sql           # INSERT & SQL*Loader instructions
│   ├── 03_analytics_queries.sql      # All 10 analytical queries (ALOS, occupancy, peaks, overlaps)
│   └── 04_views.sql                  # Oracle views for Power BI / Flask consumption
├── excel/
│   ├── hospital_cleaning.pq          # Power Query M-code script
│   ├── power_query_steps.md          # 10-step Excel Power Query workflow
│   ├── pivot_tables_and_formulas.md  # 6 Pivot blueprints + structured formula cross-checks
│   └── excel_dashboard_blueprint.md  # Dashboard sheet layout & 3 slicers
├── powerbi/
│   └── dax_measures_and_setup.md     # Star Schema + DAX formulas
├── docs/
│   ├── 01_problem_statement_and_kpis.md
│   ├── 02_star_schema_architecture.md
│   ├── 03_data_quality_report.md
│   ├── 04_insights_summary.md
│   └── 05_demo_video_plan.md
└── src/                              # React.js + Recharts + Lucide application source
    ├── components/
    ├── pages/
    ├── utils/
    ├── data/
    └── styles/`;

export default function ConclusionPage({ analytics, metadata }) {
  const { kpis } = analytics;

  const deliverables = [
    'Problem statement & documented KPI definitions',
    'Star-Schema ER Diagram (Oracle SQL & Power BI)',
    'Python Pandas cleaning script + Flask Oracle adapter',
    'Oracle SQL DDL, SQL*Loader, 10 queries & Views',
    'Power BI DAX measures, slicers & drill-down guide',
    'Excel Power Query 10-step workflow & M-code',
    '6 Excel Pivot Table blueprints',
    'Excel Interactive Dashboard + structured cross-check formulas',
    'Data Quality Report (raw vs cleaned vs quarantined)',
    'Analytical Insights Summary (synthetic-data labeled)',
    'GitHub-ready README.md & repository structure',
    '3-minute Project Demonstration Video Plan',
    '20-Patient Manual LOS Verification Audit',
    'Full runnable React.js + Recharts Web Dashboard',
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="section-header" style={{ marginBottom: 4 }}>
        <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <CheckSquare size={20} color="var(--accent-green)" />
          Project Conclusion, Deliverables &amp; Deployment Guide
        </h2>
        <p className="section-subtitle">
          Summary of Project #14 achievements, limitations, real-world clinical applications, and production deployment steps.
        </p>
      </div>

      {/* Achievements & Insights vs Limitations & Future Work */}
      <div className="grid-2">
        <div className="card">
          <h3 style={{ fontSize: 17, fontWeight: 700, color: 'var(--bg-navy)', marginBottom: 10 }}>
            Key Achievements &amp; Verified Outcomes
          </h3>
          <ul style={{ paddingLeft: 18, fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
            <li>
              <strong>Clean Data Pipeline:</strong> Cleaned {metadata.rawRowCount} raw records down to{' '}
              {metadata.cleanedRowCount} validated encounters, eliminating {metadata.anomaliesFixed.exactDuplicatesRemoved} duplicates
              and quarantining {metadata.quarantinedRowCount} impossible negative-LOS rows.
            </li>
            <li>
              <strong>Edge-Case Accuracy:</strong> Passed all 3 official tests—preserving {metadata.anomaliesFixed.sameDayDischargesPreserved} same-day
              discharges, {metadata.anomaliesFixed.missingDischargeDatesActive} active NULL-discharge patients, and preventing{' '}
              {kpis.doubleCountPrevented} double-counted bed-days from overlapping stays.
            </li>
            <li>
              <strong>Multi-Platform Reconciliation:</strong> Achieved identical KPI totals ({kpis.averageLengthOfStay} days ALOS,{' '}
              {kpis.bedOccupancyPct}% period occupancy) across Python, Oracle SQL, Excel, Power BI, and React.
            </li>
          </ul>
        </div>

        <div className="card">
          <h3 style={{ fontSize: 17, fontWeight: 700, color: 'var(--bg-navy)', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertCircle size={18} color="var(--accent-amber)" />
            Limitations &amp; Future Improvements
          </h3>
          <ul style={{ paddingLeft: 18, fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
            <li>
              <strong>Synthetic Demonstration Data:</strong> Current bundled records are synthetic; production rollout requires HL7/FHIR EHR integration.
            </li>
            <li>
              <strong>Hourly vs Daily Granularity:</strong> Midnight-census daily boundaries can be refined to hour-level timestamp bed turnover in future iterations.
            </li>
            <li>
              <strong>Future ML Forecasting:</strong> Integrate Prophet / ARIMA time-series forecasting on top of the Oracle SQL historical views to predict 7-day bed shortages.
            </li>
          </ul>
        </div>
      </div>

      {/* 14 Deliverables Checklist */}
      <div className="card">
        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 17, fontWeight: 700, marginBottom: 14 }}>
          14 Industry-Grade Project Deliverables Checklist
        </h3>
        <div className="grid-3" style={{ gap: 10 }}>
          {deliverables.map((d) => (
            <div
              key={d}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '9px 12px',
                borderRadius: 8,
                background: 'var(--bg-subtle-green)',
                border: '1px solid var(--border-green)',
                fontSize: 13,
                color: '#065f46',
                fontWeight: 500,
              }}
            >
              <CheckCircle2 size={15} style={{ flexShrink: 0 }} />
              <span>{d}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Repo Structure & Demo Video Plan */}
      <div className="grid-2">
        <div>
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
            <FolderTree size={17} color="var(--accent-blue)" />
            GitHub-Ready Repository Structure
          </h3>
          <CodeBlock title="Project Directory Tree" language="text" code={REPO_TREE} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Rocket size={17} color="var(--accent-blue)" />
              Replacing Sample CSV &amp; Deploying
            </h3>
            <ol style={{ paddingLeft: 18, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
              <li><strong>Instant Browser Test:</strong> Click <em>Load Real CSV</em> in the top bar to clean &amp; visualize your actual hospital CSV immediately.</li>
              <li><strong>Static Replacement:</strong> Overwrite <code>public/data/hospital_admissions_raw.csv</code> and run <code>python python/data_cleaning.py</code>.</li>
              <li><strong>Production Hosting:</strong> Run <code>npm run build</code> and deploy the generated <code>dist/</code> folder to Vercel, Netlify, or GitHub Pages.</li>
            </ol>
          </div>

          <div className="card">
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Video size={17} color="var(--accent-green)" />
              Project Demonstration Video Plan (3 Minutes)
            </h3>
            <ol style={{ paddingLeft: 18, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
              <li><strong>0:00–0:35:</strong> Problem statement, 40-bed hospital Star Schema, and Home overview.</li>
              <li><strong>0:35–1:30:</strong> Live Interactive Dashboard demo—filtering by Department, Month, and inspecting Peak Load Days.</li>
              <li><strong>1:30–2:15:</strong> Walk through Python cleaning, Oracle SQL occupancy query, and Excel Power Query / Pivot cross-checks.</li>
              <li><strong>2:15–3:00:</strong> Highlight 3 Official Test Cases (Same-day, NULL discharge, Overlapping stays) and 20-patient verification match.</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
