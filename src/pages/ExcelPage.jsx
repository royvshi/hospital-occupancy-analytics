import React, { useState } from 'react';
import { FileSpreadsheet, Filter, Table2, Calculator } from 'lucide-react';
import CodeBlock from '../components/CodeBlock';
import SyntheticNotice from '../components/SyntheticNotice';

const POWER_QUERY_STEPS = [
  {
    step: 1,
    title: 'Import Hospital Dataset into Excel',
    why: 'Brings raw CSV records into an isolated Excel staging sheet without altering raw source timestamps.',
    action: 'Open Excel → Data → Get Data → From Text/CSV → Select hospital_admissions_raw.csv → Load into Sheet1 as an Excel Table (Ctrl+T) named tblRawAdmissions.',
  },
  {
    step: 2,
    title: 'Open Data → Get Data → From Table/Range',
    why: 'Launches the Power Query Editor so transformations are repeatable and refreshable on new monthly CSV drops.',
    action: 'Click anywhere inside tblRawAdmissions → Data tab → From Table/Range.',
  },
  {
    step: 3,
    title: 'Remove Duplicate Records',
    why: 'Prevents inflated admission counts and false double-occupancy from duplicated Admission_ID exports.',
    action: 'Select the Admission_ID column → Home → Remove Rows → Remove Duplicates (removes 12 duplicate rows).',
  },
  {
    step: 4,
    title: 'Fix Inconsistent Department Names',
    why: 'Consolidates messy variations (e.g., "Ortho", "CARDIOLOGY ", "general medicine") so Pivot slicers do not fragment.',
    action: 'Transform → Format → Capitalize Each Word, then Replace Values ("Ortho" → "Orthopedics", "Icu & Emergency" → "Emergency & ICU").',
  },
  {
    step: 5,
    title: 'Use Trim and Clean to Correct Text',
    why: 'Strips leading/trailing spaces and hidden non-printable characters that break VLOOKUP/COUNTIFS matching.',
    action: 'Select Department, Patient_ID, Bed_ID → Transform → Format → Trim, followed by Clean.',
  },
  {
    step: 6,
    title: 'Convert Date Columns into Proper Date Formats',
    why: 'Mixed strings (DD/MM/YYYY vs YYYY-MM-DD) cause text sorting bugs and #VALUE! errors in subtraction.',
    action: 'Right-click Admission_Date & Discharge_Date → Change Type → Using Locale... → Date (English India / ISO) to parse mixed formats uniformly.',
  },
  {
    step: 7,
    title: 'Replace Errors Appropriately',
    why: 'Protects Pivot Tables from failing if malformed dates or non-numeric Ages exist in raw extracts.',
    action: 'Add custom validation column [Valid_Date_Order] = if [Discharge_Date] = null or [Discharge_Date] >= [Admission_Date] then "VALID" else "QUARANTINE", filter out invalid rows.',
  },
  {
    step: 8,
    title: 'Handle Missing Discharge Dates Without Removing Active Patients',
    why: 'Blank Discharge_Date represents active in-house patients; dropping them undercounts occupied beds and breaks snapshot occupancy.',
    action: 'Keep null values in Discharge_Date intact. Add conditional column [Patient_Status] = if [Discharge_Date] = null then "Admitted" else "Discharged", and [Length_of_Stay] = if [Discharge_Date] = null then null else Duration.Days([Discharge_Date] - [Admission_Date]).',
  },
  {
    step: 9,
    title: 'Remove Unnecessary Columns',
    why: 'Reduces workbook file size and keeps Pivot Table field lists clean.',
    action: 'Remove temporary helper columns (Valid_Date_Order, Test_Case_Tag if unused in reporting) keeping the 12 core clinical/bed fields.',
  },
  {
    step: 10,
    title: 'Load Cleaned Data Back into Excel',
    why: 'Produces a clean structured Excel Table (tblAdmissions) ready for Pivot Tables, formulas, and slicers.',
    action: 'Home → Close & Load To... → Table → New Worksheet named Cleaned_Admissions (tblAdmissions).',
  },
];

const POWER_QUERY_M_CODE = `let
    Source = Excel.CurrentWorkbook(){[Name="tblRawAdmissions"]}[Content],
    TrimmedText = Table.TransformColumns(Source, {
        {"Department", each Text.Trim(Text.Clean(_)), type text},
        {"Admission_ID", each Text.Trim(Text.Clean(_)), type text},
        {"Bed_ID", each Text.Trim(Text.Clean(_)), type text}
    }),
    RemovedDuplicates = Table.Distinct(TrimmedText, {"Admission_ID"}),
    StandardizedDept = Table.TransformColumns(RemovedDuplicates, {
        {"Department", each
            let lower = Text.Lower(Text.Combine(List.Select(Text.Split(_, " "), each _ <> ""), " "))
            in if lower = "ortho" or lower = "orthopedics" then "Orthopedics"
               else if lower = "icu & emergency" or lower = "emergency & icu" then "Emergency & ICU"
               else Text.Proper(lower), type text}
    }),
    ParsedDates = Table.TransformColumns(StandardizedDept, {
        {"Admission_Date", each Date.FromText(Text.From(_)), type date},
        {"Discharge_Date", each if _ = null or Text.Trim(Text.From(_)) = "" then null else Date.FromText(Text.From(_)), type nullable date}
    }),
    FilteredValidDates = Table.SelectRows(ParsedDates, each [Discharge_Date] = null or [Discharge_Date] >= [Admission_Date]),
    AddedStatus = Table.AddColumn(FilteredValidDates, "Patient_Status", each if [Discharge_Date] = null then "Admitted" else "Discharged", type text),
    AddedLOS = Table.AddColumn(AddedStatus, "Length_of_Stay", each if [Discharge_Date] = null then null else Duration.Days([Discharge_Date] - [Admission_Date]), Int64.Type),
    AddedMonth = Table.AddColumn(AddedLOS, "Admission_Month", each Date.ToText([Admission_Date], "yyyy-MM"), type text)
in
    AddedMonth`;

const PIVOT_BLUEPRINTS = [
  {
    num: 'Pivot 1',
    name: 'Department-wise Admissions',
    rows: 'Department',
    columns: '(None — or Admission_Type for stacked view)',
    values: 'Count of Admission_ID',
    filters: 'Admission_Month, Patient_Status',
    output: 'Ranks departments by intake volume (e.g., General Medicine highest admissions, followed by Cardiology and Emergency & ICU).',
  },
  {
    num: 'Pivot 2',
    name: 'Monthly Admissions',
    rows: 'Admission_Date (Grouped by Months)',
    columns: 'Admission_Type (optional)',
    values: 'Count of Admission_ID',
    filters: 'Department, Patient_Status',
    output: 'Displays month-by-month inflow trajectory highlighting peak seasonal months (March & May).',
  },
  {
    num: 'Pivot 3',
    name: 'Average Length of Stay by Department',
    rows: 'Department',
    columns: '(None)',
    values: 'Average of Length_of_Stay (Number Format: 0.00)',
    filters: 'Patient_Status = "Discharged", Admission_Month',
    output: 'Shows department ALOS benchmarks (Emergency & ICU longest stay; Pediatrics shortest). Automatically ignores NULL active rows.',
  },
  {
    num: 'Pivot 4',
    name: 'Monthly Discharges',
    rows: 'Discharge_Date (Grouped by Months)',
    columns: '(None)',
    values: 'Count of Admission_ID',
    filters: 'Patient_Status = "Discharged", Department',
    output: 'Tracks monthly completed discharges alongside discharge-month ALOS to compare against monthly admissions.',
  },
  {
    num: 'Pivot 5',
    name: 'Department-wise Bed Occupancy',
    rows: 'Department',
    columns: '(None)',
    values: 'Sum of Deduplicated_Bed_Days, Max of Bed_Capacity, Calculated Field: Occupancy %',
    filters: 'Calendar_Month (from Daily Census Bridge Table)',
    output: 'Calculates Occupied Bed-Days / Available Bed-Days % per department without double-counting overlapping stays.',
  },
  {
    num: 'Pivot 6',
    name: 'Daily Peak Hospital Load',
    rows: 'Calendar_Date (sorted descending by Occupied Beds)',
    columns: '(None)',
    values: 'Distinct Count of Bed_ID (Data Model Pivot) or Sum of Unique_Bed_Flag',
    filters: 'Department, Calendar_Month',
    output: 'Identifies exact peak-load dates breaching 85% and 90% capacity thresholds (e.g., 39/40 beds = 97.5%).',
  },
];

const EXCEL_FORMULAS_CODE = `// =========================================================================
// EXCEL STRUCTURED TABLE CROSS-CHECK FORMULAS (Table: tblAdmissions)
// =========================================================================

// 1. Total Admissions KPI (counts non-empty Admission_IDs using COUNTA)
=COUNTA(tblAdmissions[Admission_ID])

// 2. Total Discharged Patients (counts numeric Length_of_Stay entries using COUNT)
=COUNT(tblAdmissions[Length_of_Stay])

// 3. Active Patients (Missing Discharge Date) using COUNTIF
=COUNTIF(tblAdmissions[Patient_Status], "Admitted")

// 4. Same-Day Discharges (Test Case 1) using COUNTIFS
=COUNTIFS(tblAdmissions[Patient_Status], "Discharged", tblAdmissions[Length_of_Stay], 0)

// 5. Department-Specific Admissions (e.g. cell A10 = "Cardiology") using COUNTIF
=COUNTIF(tblAdmissions[Department], A10)

// 6. Average Length of Stay (Hospital-wide) with IFERROR protection
=IFERROR(AVERAGE(tblAdmissions[Length_of_Stay]), 0)

// 7. Department-Specific ALOS (cell A10 = Department) using AVERAGEIF + IFERROR
=IFERROR(AVERAGEIF(tblAdmissions[Department], A10, tblAdmissions[Length_of_Stay]), 0)

// 8. Total Discharged Inpatient Days using SUM
=SUM(tblAdmissions[Length_of_Stay])

// 9. Occupied Beds Snapshot on Cutoff Date (cell B2 = 2026-06-30) using COUNTIFS
=COUNTIFS(tblAdmissions[Admission_Date], "<="&$B$2, tblAdmissions[Discharge_Date], ">"&$B$2) + COUNTIFS(tblAdmissions[Admission_Date], "<="&$B$2, tblAdmissions[Discharge_Date], "")

// 10. Available Beds & Bed Occupancy % (Daily Census Sheet: tblDailyCensus)
=IFERROR(SUM(tblDailyCensus[Unique_Occupied_Beds]) / SUM(tblDailyCensus[Available_Beds]), 0)`;

export default function ExcelPage({ analytics, isCustomData, fileName, onOpenUpload }) {
  const [tab, setTab] = useState('pq');
  const { kpis } = analytics;

  return (
    <div>
      <SyntheticNotice
        isCustomData={isCustomData}
        fileName={fileName}
        onOpenUpload={onOpenUpload}
      />

      <div className="section-header">
        <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <FileSpreadsheet size={20} color="var(--accent-green)" />
          Excel Power Query, Pivot Tables &amp; Interactive Dashboard
        </h2>
        <p className="section-subtitle">
          Complete spreadsheet analytics route (Sections E, F, and G) reconciling 100% with Python, Oracle SQL, and React.
        </p>
      </div>

      <div className="tabs-bar">
        <button type="button" className={`tab-btn ${tab === 'pq' ? 'active' : ''}`} onClick={() => setTab('pq')}>
          <Filter size={15} />
          E. Power Query Cleaning (10 Steps)
        </button>
        <button type="button" className={`tab-btn ${tab === 'pivots' ? 'active' : ''}`} onClick={() => setTab('pivots')}>
          <Table2 size={15} />
          F. 6 Pivot Table Blueprints
        </button>
        <button type="button" className={`tab-btn ${tab === 'dashboard' ? 'active' : ''}`} onClick={() => setTab('dashboard')}>
          <Calculator size={15} />
          G. Excel Dashboard &amp; Formulas
        </button>
      </div>

      {tab === 'pq' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="grid-2">
            {POWER_QUERY_STEPS.map((s) => (
              <div key={s.step} className="card" style={{ padding: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span className="badge badge-green">Power Query Step {s.step}</span>
                </div>
                <h3 style={{ fontSize: 15.5, fontWeight: 700, color: 'var(--bg-navy)', marginBottom: 6 }}>
                  {s.title}
                </h3>
                <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 8 }}>
                  <strong>Why needed:</strong> {s.why}
                </p>
                <div style={{ background: '#f8fafc', padding: 10, borderRadius: 8, fontSize: 12.5, color: 'var(--text-primary)' }}>
                  <strong>Excel Action:</strong> {s.action}
                </div>
              </div>
            ))}
          </div>

          <CodeBlock title="excel/hospital_cleaning.pq (Power Query M Language)" language="powerquery" code={POWER_QUERY_M_CODE} />
        </div>
      )}

      {tab === 'pivots' && (
        <div className="grid-2">
          {PIVOT_BLUEPRINTS.map((p) => (
            <div key={p.num} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <span className="badge badge-blue">{p.num}</span>
                <span className="badge badge-slate">Excel PivotTable</span>
              </div>
              <h3 style={{ fontSize: 16.5, fontWeight: 700, color: 'var(--bg-navy)', marginBottom: 12 }}>
                {p.name}
              </h3>
              <div className="table-wrap">
                <table className="data-table">
                  <tbody>
                    <tr>
                      <th style={{ width: 110 }}>Rows</th>
                      <td><code>{p.rows}</code></td>
                    </tr>
                    <tr>
                      <th>Columns</th>
                      <td><code>{p.columns}</code></td>
                    </tr>
                    <tr>
                      <th>Values</th>
                      <td><code>{p.values}</code></td>
                    </tr>
                    <tr>
                      <th>Filters</th>
                      <td><code>{p.filters}</code></td>
                    </tr>
                    <tr>
                      <th>Expected Output</th>
                      <td style={{ color: 'var(--text-secondary)' }}>{p.output}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'dashboard' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Worksheet Blueprint */}
          <div className="card" style={{ background: 'var(--bg-kpi)', borderColor: 'var(--border-blue)' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 700, color: 'var(--bg-navy)', marginBottom: 10 }}>
              Dedicated Worksheet: <code>Dashboard</code>
            </h3>
            <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginBottom: 16 }}>
              Create a dedicated presentation sheet free of gridlines (`View → Uncheck Gridlines`), linking KPI summary cards to Pivot output cells and structured formulas, and connecting all PivotCharts to 3 synchronized Slicers.
            </p>
            <div className="grid-3">
              <div style={{ background: '#ffffff', padding: 14, borderRadius: 10, border: '1px solid var(--border-blue)' }}>
                <h4 style={{ fontSize: 14, fontWeight: 700, color: '#1e3a8a', marginBottom: 6 }}>5 Top KPI Cards</h4>
                <ul style={{ paddingLeft: 18, fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
                  <li>Total Admissions ({kpis.totalAdmissions})</li>
                  <li>Occupied Beds ({kpis.occupiedBedsSnapshot})</li>
                  <li>Available Beds ({kpis.availableBedsSnapshot})</li>
                  <li>Average Length of Stay ({kpis.averageLengthOfStay} d)</li>
                  <li>Bed Occupancy % ({kpis.bedOccupancyPct}%)</li>
                </ul>
              </div>
              <div style={{ background: '#ffffff', padding: 14, borderRadius: 10, border: '1px solid var(--border-blue)' }}>
                <h4 style={{ fontSize: 14, fontWeight: 700, color: '#1e3a8a', marginBottom: 6 }}>4 Linked PivotCharts</h4>
                <ul style={{ paddingLeft: 18, fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
                  <li>Department-wise Admissions (Clustered Column)</li>
                  <li>Monthly Admissions Trend (Line Chart)</li>
                  <li>Daily Occupancy Curve (Area Chart)</li>
                  <li>Peak-Load Top 10 Days (Bar Chart w/ Conditional Red)</li>
                </ul>
              </div>
              <div style={{ background: '#ffffff', padding: 14, borderRadius: 10, border: '1px solid var(--border-blue)' }}>
                <h4 style={{ fontSize: 14, fontWeight: 700, color: '#1e3a8a', marginBottom: 6 }}>3 Connected Slicers</h4>
                <ul style={{ paddingLeft: 18, fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
                  <li><code>Department</code> Slicer</li>
                  <li><code>Admission_Month</code> Slicer</li>
                  <li><code>Admission_Type</code> Slicer</li>
                  <li>Linked via <em>Report Connections → Select all PivotTables</em></li>
                </ul>
              </div>
            </div>
          </div>

          <CodeBlock
            title="Excel Structured Table Cross-Check Formulas (COUNTA, COUNT, COUNTIF, COUNTIFS, AVERAGE, AVERAGEIF, SUM, IFERROR)"
            language="excel"
            code={EXCEL_FORMULAS_CODE}
          />
        </div>
      )}
    </div>
  );
}
