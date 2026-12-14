import React from 'react';
import { PieChart, Layers, CheckCircle2 } from 'lucide-react';
import StarSchemaDiagram from '../components/StarSchemaDiagram';
import CodeBlock from '../components/CodeBlock';
import SyntheticNotice from '../components/SyntheticNotice';

const DAX_MEASURES = `-- ============================================================
-- POWER BI DAX MEASURES FOR HOSPITAL BED OCCUPANCY DASHBOARD
-- ============================================================

Total Admissions = COUNTROWS(FACT_ADMISSIONS)

Total Discharged Patients =
CALCULATE(
    COUNTROWS(FACT_ADMISSIONS),
    FACT_ADMISSIONS[Patient_Status] = "Discharged"
)

Active In-House Patients =
CALCULATE(
    COUNTROWS(FACT_ADMISSIONS),
    ISBLANK(FACT_ADMISSIONS[Discharge_Date])
)

Average Length of Stay (Days) =
AVERAGEX(
    FILTER(FACT_ADMISSIONS, NOT(ISBLANK(FACT_ADMISSIONS[Discharge_Date]))),
    DATEDIFF(FACT_ADMISSIONS[Admission_Date], FACT_ADMISSIONS[Discharge_Date], DAY)
)

Deduplicated Occupied Bed-Days =
SUMX(
    VALUES(DIM_DATE[Date_Key]),
    VAR CurrentDay = DIM_DATE[Date_Key]
    RETURN
        CALCULATE(
            DISTINCTCOUNT(FACT_ADMISSIONS[Bed_ID]),
            REMOVEFILTERS(DIM_DATE),
            FACT_ADMISSIONS[Admission_Date] <= CurrentDay,
            (
                (ISBLANK(FACT_ADMISSIONS[Discharge_Date]) && CurrentDay <= DATE(2026, 6, 30)) ||
                (FACT_ADMISSIONS[Discharge_Date] = FACT_ADMISSIONS[Admission_Date] && CurrentDay = FACT_ADMISSIONS[Admission_Date]) ||
                (FACT_ADMISSIONS[Discharge_Date] > FACT_ADMISSIONS[Admission_Date] && CurrentDay < FACT_ADMISSIONS[Discharge_Date])
            )
        )
)

Available Bed-Days =
COUNTROWS(VALUES(DIM_DATE[Date_Key])) * SUM(DIM_DEPARTMENT[Bed_Capacity])

Bed Occupancy % =
DIVIDE([Deduplicated Occupied Bed-Days], [Available Bed-Days], 0)

Occupied Beds (Snapshot) =
VAR CutoffDate = MAX(DIM_DATE[Date_Key])
RETURN
    CALCULATE(
        DISTINCTCOUNT(FACT_ADMISSIONS[Bed_ID]),
        REMOVEFILTERS(DIM_DATE),
        FACT_ADMISSIONS[Admission_Date] <= CutoffDate,
        (ISBLANK(FACT_ADMISSIONS[Discharge_Date]) || FACT_ADMISSIONS[Discharge_Date] > CutoffDate)
    )

Available Beds (Snapshot) =
SUM(DIM_DEPARTMENT[Bed_Capacity]) - [Occupied Beds (Snapshot)]`;

export default function PowerBiPage({ isCustomData, fileName, onOpenUpload }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <SyntheticNotice
        isCustomData={isCustomData}
        fileName={fileName}
        onOpenUpload={onOpenUpload}
      />

      <div className="section-header" style={{ marginBottom: 4 }}>
        <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <PieChart size={20} color="var(--accent-blue)" />
          Power BI Occupancy KPIs &amp; Star Schema Architecture
        </h2>
        <p className="section-subtitle">
          Enterprise dimensional model, DAX occupancy measures, drill-down hierarchies, and Oracle SQL direct connectivity.
        </p>
      </div>

      {/* Star Schema Visual */}
      <StarSchemaDiagram />

      {/* Power BI Setup Cards */}
      <div className="grid-3">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span className="badge badge-blue">Model Design</span>
            <Layers size={16} color="var(--accent-blue)" />
          </div>
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>1:N Star Schema Relationships</h3>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
            <code>DIM_DEPARTMENT</code>, <code>DIM_BED</code>, <code>DIM_PATIENT</code>, and <code>DIM_DATE</code> filter{' '}
            <code>FACT_ADMISSIONS</code> via single-direction relationships, keeping slicer filter propagation deterministic.
          </p>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span className="badge badge-green">Drill-Down</span>
            <CheckCircle2 size={16} color="var(--accent-green)" />
          </div>
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>Date &amp; Department Hierarchies</h3>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
            Visuals support drill-down from <code>Quarter → Month → Week → Calendar Date</code> and{' '}
            <code>Department → Individual Bed_ID</code> to pinpoint exact bottlenecks on peak days.
          </p>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span className="badge badge-slate">Direct Connector</span>
            <CheckCircle2 size={16} color="var(--accent-blue)" />
          </div>
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>CSV → Oracle SQL Migration</h3>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
            Developed initially over <code>hospital_admissions_cleaned.csv</code>; switch Power Query source directly to Oracle{' '}
            <code>VW_CLEAN_HOSPITAL_ADMISSIONS</code> without rebuilding visuals or DAX.
          </p>
        </div>
      </div>

      {/* DAX Measures */}
      <CodeBlock title="powerbi/dax_measures.dax" language="dax" code={DAX_MEASURES} />
    </div>
  );
}
