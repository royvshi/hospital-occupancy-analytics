import React, { useState } from 'react';
import { Code2, Server, CheckCircle2, ArrowRight } from 'lucide-react';
import CodeBlock from '../components/CodeBlock';
import SyntheticNotice from '../components/SyntheticNotice';

const PYTHON_CLEANING_CODE = `import pandas as pd
import numpy as np
from pathlib import Path

CUTOFF_DATE = pd.Timestamp("2026-06-30")

DEPT_CANONICAL_MAP = {
    "general medicine": ("General Medicine", 11),
    "gen medicine": ("General Medicine", 11),
    "cardiology": ("Cardiology", 7),
    "orthopedics": ("Orthopedics", 6),
    "ortho": ("Orthopedics", 6),
    "emergency & icu": ("Emergency & ICU", 6),
    "icu & emergency": ("Emergency & ICU", 6),
    "neurology": ("Neurology", 5),
    "pediatrics": ("Pediatrics", 5),
}

def parse_mixed_date(series: pd.Series) -> pd.Series:
    \"\"\"Handle ISO YYYY-MM-DD, slash YYYY/MM/DD, and DD/MM/YYYY formats safely.\"\"\"
    cleaned = series.astype(str).str.strip().replace({"": np.nan, "nan": np.nan, "None": np.nan})
    iso_parsed = pd.to_datetime(cleaned, format="%Y-%m-%d", errors="coerce")
    slash_ymd = pd.to_datetime(cleaned, format="%Y/%m/%d", errors="coerce")
    dmy_parsed = pd.to_datetime(cleaned, format="%d/%m/%Y", errors="coerce")
    return iso_parsed.fillna(slash_ymd).fillna(dmy_parsed)

def clean_hospital_admissions(raw_path: str, out_clean: str, out_quarantine: str):
    # 1. Load raw CSV data using Pandas
    df = pd.read_csv(raw_path, dtype={"Patient_ID": str, "Admission_ID": str})
    raw_count = len(df)

    # 2. Remove exact duplicate Admission_ID records
    df = df.drop_duplicates(subset=["Admission_ID"], keep="first").copy()

    # 3. Clean whitespace & standardize inconsistent Department names
    dept_key = df["Department"].astype(str).str.strip().str.replace(r"\\s+", " ", regex=True).str.lower()
    df["Department"] = dept_key.map(lambda k: DEPT_CANONICAL_MAP.get(k, (k.title(), 10))[0])
    df["Bed_Capacity"] = dept_key.map(lambda k: DEPT_CANONICAL_MAP.get(k, ("", 10))[1])

    # 4. Convert Admission_Date & Discharge_Date safely
    df["Admission_Date"] = parse_mixed_date(df["Admission_Date"])
    df["Discharge_Date"] = parse_mixed_date(df["Discharge_Date"])

    # 5. Quarantine invalid records (missing admission date or Discharge < Admission)
    invalid_mask = df["Admission_Date"].isna() | (
        df["Discharge_Date"].notna() & (df["Discharge_Date"] < df["Admission_Date"])
    )
    quarantine_df = df[invalid_mask].copy()
    clean_df = df[~invalid_mask].copy()

    # 6. Handle missing Discharge_Date without dropping active patients (Test Case 2)
    clean_df["Patient_Status"] = np.where(clean_df["Discharge_Date"].isna(), "Admitted", "Discharged")

    # 7. Calculate Length of Stay (calendar days; 0 for same-day, NaN for active patients)
    clean_df["Length_of_Stay"] = (clean_df["Discharge_Date"] - clean_df["Admission_Date"]).dt.days

    # 8. Detect overlapping stays on the same Bed_ID (Test Case 3)
    clean_df = clean_df.sort_values(["Bed_ID", "Admission_Date", "Admission_ID"]).reset_index(drop=True)
    effective_end = clean_df["Discharge_Date"].fillna(CUTOFF_DATE)
    prev_end = effective_end.groupby(clean_df["Bed_ID"]).shift(1)
    clean_df["Overlap_Flag"] = np.where(
        prev_end.notna() & (clean_df["Admission_Date"] < prev_end),
        "OVERLAP_DETECTED",
        "OK",
    )

    # 9. Compute deduplicated Occupied Bed-Days via daily calendar expansion
    occupied_pairs = set()
    for _, row in clean_df.iterrows():
        start = row["Admission_Date"]
        if pd.isna(row["Discharge_Date"]):
            days = pd.date_range(start, CUTOFF_DATE, freq="D")
        elif row["Discharge_Date"] == start:
            days = [start]  # Same-day turnover slot (Test Case 1)
        else:
            days = pd.date_range(start, row["Discharge_Date"] - pd.Timedelta(days=1), freq="D")
        for d in days:
            occupied_pairs.add((row["Bed_ID"], d))

    # 10. Export cleaned & quarantined CSV datasets
    clean_df.to_csv(out_clean, index=False, date_format="%Y-%m-%d")
    quarantine_df.to_csv(out_quarantine, index=False, date_format="%Y-%m-%d")
    return {
        "raw_rows": raw_count,
        "clean_rows": len(clean_df),
        "quarantined_rows": len(quarantine_df),
        "dedup_occupied_bed_days": len(occupied_pairs),
        "alos_days": round(clean_df.loc[clean_df["Patient_Status"] == "Discharged", "Length_of_Stay"].mean(), 2),
    }`;

const FLASK_BACKEND_CODE = `from flask import Flask, jsonify, request
import os
import pandas as pd

app = Flask(__name__)

# Architecture supports CSV initially and Oracle SQL seamlessly via DATA_SOURCE=oracle
DATA_SOURCE = os.getenv("DATA_SOURCE", "csv")

def fetch_admissions_df():
    if DATA_SOURCE == "oracle":
        import oracledb
        conn = oracledb.connect(
            user=os.getenv("ORA_USER"),
            password=os.getenv("ORA_PWD"),
            dsn=os.getenv("ORA_DSN"),
        )
        return pd.read_sql("SELECT * FROM VW_CLEAN_HOSPITAL_ADMISSIONS", conn)
    return pd.read_csv("../public/data/hospital_admissions_cleaned.csv")

@app.route("/api/health")
def health():
    return jsonify({"status": "ok", "source": DATA_SOURCE})

@app.route("/api/kpis")
def get_kpis():
    df = fetch_admissions_df()
    dept = request.args.get("department")
    if dept and dept != "ALL":
        df = df[df["Department"] == dept]
    discharged = df[df["Patient_Status"] == "Discharged"]
    return jsonify({
        "totalAdmissions": int(len(df)),
        "totalDischarged": int(len(discharged)),
        "activePatients": int((df["Patient_Status"] == "Admitted").sum()),
        "averageLengthOfStay": round(float(discharged["Length_of_Stay"].mean()), 2) if len(discharged) else 0.0,
    })

if __name__ == "__main__":
    app.run(port=5000, debug=True)`;

export default function PythonPage({ rawAudit, isCustomData, fileName, onOpenUpload }) {
  const [activeTab, setActiveTab] = useState('pandas');

  const steps = [
    { step: '01', title: 'Load Raw CSV via Pandas', desc: 'Reads hospital_admissions_raw.csv preserving IDs as strings so leading zeros never break.' },
    { step: '02', title: 'Drop Exact Duplicates', desc: `Deduplicates on Admission_ID (${rawAudit.duplicatesRemoved} duplicate rows eliminated).` },
    { step: '03', title: 'Clean Department Strings', desc: `Strips whitespace, collapses double spaces, and maps shorthand like Ortho → Orthopedics (${rawAudit.departmentsFixed} fixed).` },
    { step: '04', title: 'Standardize Mixed Dates', desc: `Parses ISO, YYYY/MM/DD, and DD/MM/YYYY into uniform datetime64[ns] (${rawAudit.datesStandardized} fields normalized).` },
    { step: '05', title: 'Quarantine Invalid Dates', desc: `Isolates impossible negative stays where Discharge_Date < Admission_Date (${rawAudit.quarantinedRowCount} rows quarantined).` },
    { step: '06', title: 'Preserve Active Patients', desc: 'Keeps NULL Discharge_Date records tagged as Admitted instead of imputing fake dates.' },
    { step: '07', title: 'Compute Length of Stay', desc: 'Calculates (Discharge_Date - Admission_Date).dt.days; 0 for same-day, NaN for active.' },
    { step: '08', title: 'Detect Overlapping Stays', desc: 'Sorts by (Bed_ID, Admission_Date) and flags overlaps + deduplicates (Bed_ID, Date) tuples.' },
    { step: '09', title: 'Export Cleaned CSV', desc: 'Writes clean CSV ready for Oracle SQL, Excel Power Query, Power BI, and React.' },
  ];

  return (
    <div>
      <SyntheticNotice
        isCustomData={isCustomData}
        fileName={fileName}
        onOpenUpload={onOpenUpload}
      />

      <div className="section-header">
        <h2 className="section-title">Data Cleaning &amp; ETL Pipeline Using Python</h2>
        <p className="section-subtitle">
          Production-structured Pandas cleaning script (`python/data_cleaning.py`) plus Oracle-ready Flask REST API (`backend/app.py`).
        </p>
      </div>

      {/* Pipeline Steps Grid */}
      <div className="grid-3" style={{ marginBottom: 24 }}>
        {steps.map((s) => (
          <div key={s.step} className="card" style={{ padding: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span className="badge badge-blue">Step {s.step}</span>
              <CheckCircle2 size={16} color="var(--accent-green)" />
            </div>
            <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--bg-navy)', marginBottom: 5 }}>{s.title}</h3>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.55 }}>{s.desc}</p>
          </div>
        ))}
      </div>

      {/* Interactive Transformation Flow Banner */}
      <div
        className="card"
        style={{
          background: 'var(--bg-kpi)',
          borderColor: 'var(--border-blue)',
          marginBottom: 22,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-around',
          flexWrap: 'wrap',
          gap: 14,
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 11.5, fontWeight: 700, color: '#1e40af', textTransform: 'uppercase' }}>Raw Input CSV</div>
          <div className="tabular-nums" style={{ fontSize: 24, fontWeight: 800, color: 'var(--bg-navy)' }}>{rawAudit.rawRowCount} rows</div>
        </div>
        <ArrowRight size={22} color="var(--accent-blue)" />
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 11.5, fontWeight: 700, color: '#991b1b', textTransform: 'uppercase' }}>Duplicates &amp; Invalid</div>
          <div className="tabular-nums" style={{ fontSize: 24, fontWeight: 800, color: '#dc2626' }}>
            -{rawAudit.duplicatesRemoved + rawAudit.quarantinedRowCount} rows
          </div>
        </div>
        <ArrowRight size={22} color="var(--accent-blue)" />
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 11.5, fontWeight: 700, color: '#065f46', textTransform: 'uppercase' }}>Cleaned Dataset</div>
          <div className="tabular-nums" style={{ fontSize: 24, fontWeight: 800, color: 'var(--accent-green)' }}>
            {rawAudit.cleanedRowCount} rows
          </div>
        </div>
      </div>

      {/* Code Switcher */}
      <div className="tabs-bar">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'pandas' ? 'active' : ''}`}
          onClick={() => setActiveTab('pandas')}
        >
          <Code2 size={15} />
          Pandas Cleaning Script (python/data_cleaning.py)
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'flask' ? 'active' : ''}`}
          onClick={() => setActiveTab('flask')}
        >
          <Server size={15} />
          Flask API &amp; Oracle SQL Adapter (backend/app.py)
        </button>
      </div>

      {activeTab === 'pandas' ? (
        <CodeBlock title="python/data_cleaning.py" language="python" code={PYTHON_CLEANING_CODE} />
      ) : (
        <CodeBlock title="backend/app.py" language="python" code={FLASK_BACKEND_CODE} />
      )}
    </div>
  );
}
