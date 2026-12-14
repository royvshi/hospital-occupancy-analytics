import React, { useMemo, useState } from 'react';
import { Database, Download, Search, Upload, AlertTriangle, CheckCircle2, FileWarning } from 'lucide-react';
import SyntheticNotice from '../components/SyntheticNotice';

const SCHEMA_FIELDS = [
  { col: 'Patient_ID', type: 'VARCHAR2(20) / string', nullable: 'NOT NULL', desc: 'Unique synthetic patient identifier (e.g., SYN-PT-5001).' },
  { col: 'Admission_ID', type: 'VARCHAR2(20) / string', nullable: 'PRIMARY KEY', desc: 'Unique admission encounter ID; deduplicated during cleaning.' },
  { col: 'Department', type: 'VARCHAR2(40) / string', nullable: 'NOT NULL', desc: 'Canonical clinical department trimmed & standardized from raw text.' },
  { col: 'Admission_Date', type: 'DATE / ISO YYYY-MM-DD', nullable: 'NOT NULL', desc: 'Inpatient admission date parsed from mixed raw date formats.' },
  { col: 'Discharge_Date', type: 'DATE / ISO YYYY-MM-DD', nullable: 'NULL ALLOWED', desc: 'Discharge date; NULL indicates patient is currently Admitted.' },
  { col: 'Bed_ID', type: 'VARCHAR2(15) / string', nullable: 'NOT NULL', desc: 'Assigned physical bed code (e.g., CAR-B01) used for overlap deduplication.' },
  { col: 'Bed_Capacity', type: 'NUMBER(4) / int64', nullable: 'NOT NULL', desc: 'Total licensed bed capacity for the assigned department (Facility total = 40).' },
  { col: 'Patient_Status', type: 'VARCHAR2(20) / string', nullable: 'NOT NULL', desc: 'Current encounter state: Discharged or Admitted.' },
  { col: 'Admission_Type', type: 'VARCHAR2(30) / string', nullable: 'NOT NULL', desc: 'Emergency, Planned / Elective, Referral / Transfer, or Day Care / Observation.' },
  { col: 'Gender', type: 'VARCHAR2(10) / string', nullable: 'NOT NULL', desc: 'Patient gender demographic (Male, Female, Other).' },
  { col: 'Age', type: 'NUMBER(3) / int64', nullable: 'NOT NULL', desc: 'Patient age in years at admission.' },
  { col: 'Length_of_Stay', type: 'NUMBER(5) / float64', nullable: 'NULL IF ACTIVE', desc: 'Calendar-day difference (Discharge_Date - Admission_Date); 0 for same-day; NULL if active.' },
];

export default function DatasetPage({
  cleanedRows,
  rawRows,
  quarantinedRows,
  rawAudit,
  isCustomData,
  fileName,
  onOpenUpload,
}) {
  const [viewMode, setViewMode] = useState('cleaned');
  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const activeRows =
    viewMode === 'cleaned' ? cleanedRows : viewMode === 'raw' ? rawRows : quarantinedRows;

  const uniqueDepts = useMemo(
    () => [...new Set(cleanedRows.map((r) => r.Department).filter(Boolean))].sort(),
    [cleanedRows]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeRows.filter((r) => {
      if (deptFilter !== 'ALL' && (r.Department || '').trim() !== deptFilter) return false;
      if (!q) return true;
      return (
        (r.Patient_ID || '').toLowerCase().includes(q) ||
        (r.Admission_ID || '').toLowerCase().includes(q) ||
        (r.Department || '').toLowerCase().includes(q) ||
        (r.Bed_ID || '').toLowerCase().includes(q) ||
        (r.Test_Case_Tag || '').toLowerCase().includes(q)
      );
    });
  }, [activeRows, searchQuery, deptFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageSlice = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const missingDischargeCount = cleanedRows.filter((r) => !r.Discharge_Date).length;

  return (
    <div>
      <SyntheticNotice
        isCustomData={isCustomData}
        fileName={fileName}
        onOpenUpload={onOpenUpload}
      />

      {/* Profile Summary Cards */}
      <div className="grid-4" style={{ marginBottom: 22 }}>
        <div className="kpi-card">
          <div className="kpi-label">Raw vs Clean Records</div>
          <div className="kpi-value tabular-nums">
            {cleanedRows.length} <span style={{ fontSize: 15, color: 'var(--text-muted)' }}>/ {rawRows.length} raw</span>
          </div>
          <div className="kpi-meta">{rawAudit.duplicatesRemoved} duplicates removed</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Dataset Columns</div>
          <div className="kpi-value tabular-nums">14</div>
          <div className="kpi-meta">12 clinical/bed + 2 origin/QA tags</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Missing Discharge Dates</div>
          <div className="kpi-value tabular-nums">{missingDischargeCount}</div>
          <div className="kpi-meta">Preserved as Active Admitted patients</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Quarantined Records</div>
          <div className="kpi-value tabular-nums" style={{ color: 'var(--accent-red)' }}>
            {quarantinedRows.length}
          </div>
          <div className="kpi-meta">Discharge Date &lt; Admission Date</div>
        </div>
      </div>

      {/* Download / Replace Actions */}
      <div className="card" style={{ marginBottom: 22, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 17, fontWeight: 700 }}>
            Dataset Exports &amp; Live Replacement
          </h3>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            Download the synthetic CSV files to test in Python, Oracle SQL, Excel Power Query, or Power BI — or upload your real hospital CSV.
          </p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <a href="/data/hospital_admissions_raw.csv" download className="btn btn-outline btn-sm">
            <Download size={14} />
            Raw CSV ({rawRows.length})
          </a>
          <a href="/data/hospital_admissions_cleaned.csv" download className="btn btn-green btn-sm">
            <Download size={14} />
            Cleaned CSV ({cleanedRows.length})
          </a>
          <a href="/data/hospital_admissions_quarantine.csv" download className="btn btn-outline btn-sm">
            <FileWarning size={14} />
            Quarantine CSV ({quarantinedRows.length})
          </a>
          <button type="button" className="btn btn-accent btn-sm" onClick={onOpenUpload}>
            <Upload size={14} />
            Upload Custom CSV
          </button>
        </div>
      </div>

      {/* Interactive Dataset Preview Table */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
          <div className="tabs-bar" style={{ borderBottom: 'none', paddingBottom: 0, marginBottom: 0 }}>
            <button
              type="button"
              className={`tab-btn ${viewMode === 'cleaned' ? 'active' : ''}`}
              onClick={() => {
                setViewMode('cleaned');
                setPage(1);
              }}
            >
              <CheckCircle2 size={15} />
              Cleaned Dataset ({cleanedRows.length})
            </button>
            <button
              type="button"
              className={`tab-btn ${viewMode === 'raw' ? 'active' : ''}`}
              onClick={() => {
                setViewMode('raw');
                setPage(1);
              }}
            >
              <Database size={15} />
              Raw Dirty Dataset ({rawRows.length})
            </button>
            <button
              type="button"
              className={`tab-btn ${viewMode === 'quarantine' ? 'active' : ''}`}
              onClick={() => {
                setViewMode('quarantine');
                setPage(1);
              }}
            >
              <AlertTriangle size={15} />
              Quarantined ({quarantinedRows.length})
            </button>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', minWidth: 230 }}>
              <Search size={15} style={{ position: 'absolute', left: 11, top: 11, color: 'var(--text-muted)' }} />
              <input
                type="text"
                className="search-input"
                style={{ paddingLeft: 34 }}
                placeholder="Search Patient, Admission, Bed ID..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            <select
              className="slicer-select"
              style={{ width: 190 }}
              value={deptFilter}
              onChange={(e) => {
                setDeptFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="ALL">All Departments</option>
              {uniqueDepts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Admission_ID</th>
                <th>Patient_ID</th>
                <th>Department</th>
                <th>Admission_Date</th>
                <th>Discharge_Date</th>
                <th>Bed_ID</th>
                <th>Cap</th>
                <th>Status</th>
                <th>Admission_Type</th>
                <th>LOS</th>
                <th>QA / Origin Tag</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {pageSlice.map((r, i) => (
                <tr key={`${r.Admission_ID}-${i}`}>
                  <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 600 }}>{r.Admission_ID}</td>
                  <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{r.Patient_ID}</td>
                  <td>
                    <code style={{ fontSize: 12, background: '#f1f5f9', padding: '2px 6px', borderRadius: 4 }}>
                      {r.Department}
                    </code>
                  </td>
                  <td>{r.Admission_Date}</td>
                  <td>
                    {r.Discharge_Date ? (
                      r.Discharge_Date
                    ) : (
                      <span className="badge badge-amber">NULL (Active)</span>
                    )}
                  </td>
                  <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{r.Bed_ID}</td>
                  <td>{r.Bed_Capacity}</td>
                  <td>
                    <span className={`badge ${r.Patient_Status === 'Discharged' ? 'badge-green' : 'badge-blue'}`}>
                      {r.Patient_Status}
                    </span>
                  </td>
                  <td>{r.Admission_Type}</td>
                  <td>
                    {r.Length_of_Stay === '' || r.Length_of_Stay === null ? '—' : `${r.Length_of_Stay} d`}
                  </td>
                  <td>
                    {r.Test_Case_Tag ? (
                      <span
                        className={`badge ${
                          r.Test_Case_Tag.startsWith('DQ_')
                            ? 'badge-red'
                            : r.Test_Case_Tag.startsWith('TC3')
                            ? 'badge-amber'
                            : 'badge-blue'
                        }`}
                      >
                        {r.Test_Case_Tag}
                      </span>
                    ) : (
                      <span className="badge badge-slate">{r.Data_Origin || 'SYNTHETIC_SAMPLE'}</span>
                    )}
                  </td>
                </tr>
              ))}
              {pageSlice.length === 0 && (
                <tr>
                  <td colSpan={11} style={{ textAlign: 'center', padding: 28, color: 'var(--text-muted)' }}>
                    No records match your current search or filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, flexWrap: 'wrap', gap: 10 }}>
          <span style={{ fontSize: 13, color: 'var(--text-secondary)' }} className="tabular-nums">
            Showing {filtered.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}–
            {Math.min(currentPage * pageSize, filtered.length)} of {filtered.length} matching rows
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </button>
            <span style={{ fontSize: 13, alignSelf: 'center', fontWeight: 600 }} className="tabular-nums">
              Page {currentPage} of {totalPages}
            </span>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Data Dictionary & Schema */}
      <div className="card">
        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 17, fontWeight: 700, marginBottom: 12 }}>
          Data Dictionary &amp; Column Types
        </h3>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Column Name</th>
                <th>Data Type (Oracle / Python)</th>
                <th>Constraint</th>
                <th>Clinical &amp; Analytical Definition</th>
              </tr>
            </thead>
            <tbody>
              {SCHEMA_FIELDS.map((f) => (
                <tr key={f.col}>
                  <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{f.col}</td>
                  <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{f.type}</td>
                  <td>
                    <span className={`badge ${f.nullable.includes('NULL ALLOWED') || f.nullable.includes('NULL IF') ? 'badge-amber' : 'badge-slate'}`}>
                      {f.nullable}
                    </span>
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>{f.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
