import React from 'react';
import { Info, Target, Compass, Sparkles, Building2 } from 'lucide-react';
import StarSchemaDiagram from '../components/StarSchemaDiagram';

export default function AboutPage() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="card" style={{ background: 'var(--bg-kpi)', borderColor: 'var(--border-blue)' }}>
        <span className="badge badge-blue" style={{ marginBottom: 8 }}>Project No. 14 • B.Tech Data Analyst Capstone</span>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 800, color: 'var(--bg-navy)', marginBottom: 8 }}>
          Hospital Admissions and Bed Occupancy Dashboard
        </h2>
        <p style={{ fontSize: 14.5, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
          A comprehensive healthcare analytics solution engineered to convert raw, error-prone inpatient admission logs into
          reliable, capacity-normalized bed occupancy metrics, length-of-stay benchmarks, and peak-load alerts across
          Python, Oracle SQL, Excel, Power BI, and React.
        </p>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3 style={{ fontSize: 17, fontWeight: 700, color: 'var(--bg-navy)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Info size={18} color="var(--accent-blue)" />
            Problem Statement
          </h3>
          <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
            Hospitals frequently track admissions in fragmented spreadsheets or transactional EHR tables containing duplicate
            encounter rows, inconsistent department spelling, mixed date formats, blank discharge timestamps for active
            inpatients, and overlapping ward-transfer bed entries. Without rigorous cleaning and capacity-aware math,
            administrators either undercount active beds or double-count overlapping stays—leading to delayed emergency
            admissions and misallocated nursing staff.
          </p>
        </div>

        <div className="card">
          <h3 style={{ fontSize: 17, fontWeight: 700, color: 'var(--bg-navy)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Building2 size={18} color="var(--accent-green)" />
            Why Bed Occupancy Analysis Matters
          </h3>
          <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
            Healthcare capacity management balances clinical safety with operational efficiency. When hospital bed occupancy
            exceeds <strong>85%</strong>, emergency department waiting times rise sharply, elective surgeries face
            cancellations, and sanitation turnaround windows shrink. Tracking both <strong>Average Length of Stay (ALOS)</strong>{' '}
            and <strong>Daily Bed Occupancy %</strong> gives medical directors early visibility into capacity strain before
            gridlock occurs.
          </p>
        </div>
      </div>

      <div className="grid-3">
        <div className="card">
          <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--bg-navy)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Target size={17} color="var(--accent-blue)" />
            Project Objectives
          </h3>
          <ul style={{ paddingLeft: 18, fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
            <li>Standardize raw date formats and eliminate duplicate admission entries via Python &amp; Excel Power Query.</li>
            <li>Compute accurate ALOS excluding active NULL-discharge encounters.</li>
            <li>Measure deduplicated period bed occupancy against licensed bed capacity in Oracle SQL &amp; Power BI.</li>
            <li>Identify peak hospital load days and seasonal departmental bottlenecks.</li>
          </ul>
        </div>

        <div className="card">
          <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--bg-navy)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Compass size={17} color="var(--accent-green)" />
            Project Scope
          </h3>
          <ul style={{ paddingLeft: 18, fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
            <li>Multi-department 40-bed inpatient facility dataset (830 raw → 816 cleaned synthetic records across 6 months).</li>
            <li>Complete coverage of 3 official edge-case tests + 20-patient manual verification audit.</li>
            <li>Dual BI pipelines: Excel (Power Query + 6 Pivots + Dashboard) and Power BI + Oracle SQL + React Web App.</li>
          </ul>
        </div>

        <div className="card">
          <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--bg-navy)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={17} color="var(--accent-amber)" />
            Expected Outcomes &amp; Real-World Use
          </h3>
          <ul style={{ paddingLeft: 18, fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
            <li>100% reconciled KPIs across all 5 analytical tools.</li>
            <li>Interactive web dashboard capable of ingesting real hospital CSV exports immediately.</li>
            <li>Applicable to ICU bed forecasting, discharge-planning workflows, and hospital staffing optimization.</li>
          </ul>
        </div>
      </div>

      <StarSchemaDiagram />
    </div>
  );
}
