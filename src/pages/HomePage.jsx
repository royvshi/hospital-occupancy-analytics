import React from 'react';
import {
  ArrowRight,
  BarChart3,
  Database,
  Code2,
  ServerCog,
  FileSpreadsheet,
  PieChart,
  ShieldCheck,
  Target,
  Activity,
  BedDouble,
  Clock,
  TrendingUp,
} from 'lucide-react';
import SyntheticNotice from '../components/SyntheticNotice';

export default function HomePage({ analytics, metadata, onNavigate, isCustomData, fileName, onOpenUpload }) {
  const { kpis, insights } = analytics;

  const objectives = [
    {
      icon: Activity,
      title: 'Monitor Admission Volume & Trends',
      desc: 'Track monthly, departmental, and admission-type patient inflows to uncover seasonal surges and referral patterns.',
    },
    {
      icon: Clock,
      title: 'Measure Patient Length of Stay (ALOS)',
      desc: 'Standardize discharge date math across Python, Oracle SQL, and Excel while preserving same-day and active in-patient cases.',
    },
    {
      icon: BedDouble,
      title: 'Prevent Bed-Occupancy Distortion',
      desc: 'Compute capacity-normalized bed occupancy (%) with deduplicated bed-date logic so overlapping stays never inflate utilization.',
    },
    {
      icon: TrendingUp,
      title: 'Pinpoint Peak Hospital Load Days',
      desc: 'Identify calendar dates exceeding 85% and 90% capacity thresholds to support nurse rostering and surge-bed planning.',
    },
  ];

  const techStack = [
    {
      title: 'Python (Pandas + Flask)',
      role: 'Date parsing, duplicate removal, negative-stay quarantine, overlap flagging, and REST API adapter.',
      page: 'python',
      icon: Code2,
      badge: 'ETL & Cleaning',
    },
    {
      title: 'Oracle SQL',
      role: 'Normalized DDL, SQL*Loader scripts, CONNECT BY daily calendar census, ALOS queries, and BI views.',
      page: 'sql',
      icon: ServerCog,
      badge: 'Database Layer',
    },
    {
      title: 'Excel Power Query & Pivot',
      role: '10-step M-code cleaning workflow, 6 Pivot Tables, structured formula cross-checks, and slicer dashboard.',
      page: 'excel',
      icon: FileSpreadsheet,
      badge: 'Spreadsheet BI',
    },
    {
      title: 'Power BI Desktop',
      role: 'Star Schema data model, DAX time-intelligence & occupancy KPIs, drill-down visuals, and department slicers.',
      page: 'powerbi',
      icon: PieChart,
      badge: 'Executive BI',
    },
    {
      title: 'React.js + Recharts',
      role: 'Interactive web application with live CSV ingestion, dynamic multi-slicer filtering, and 7 interactive charts.',
      page: 'dashboard',
      icon: BarChart3,
      badge: 'Web Platform',
    },
    {
      title: 'Validation & QA Suite',
      role: 'Manual 20-patient LOS verification, 3 official edge-case tests, and 5-tool metric reconciliation.',
      page: 'validation',
      icon: ShieldCheck,
      badge: 'Quality Assurance',
    },
  ];

  return (
    <div>
      <SyntheticNotice
        isCustomData={isCustomData}
        fileName={fileName}
        onOpenUpload={onOpenUpload}
      />

      {/* Hero Section */}
      <section className="hero-card">
        <div>
          <span className="badge badge-blue">
            Project #14 • Healthcare Analytics Solution
          </span>
          <h1 className="hero-headline">Smarter Healthcare Through Data Analytics</h1>
          <p className="hero-subtitle">
            Analyze hospital admissions, monitor bed occupancy and uncover actionable healthcare insights.
          </p>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 24, lineHeight: 1.65 }}>
            Built as an end-to-end B.Tech Data Analyst portfolio platform integrating{' '}
            <strong>Python</strong>, <strong>Oracle SQL</strong>, <strong>Excel Power Query &amp; Pivot Tables</strong>,{' '}
            <strong>Power BI</strong>, and <strong>React.js</strong> — engineered with strict healthcare KPI definitions
            and verified test cases.
          </p>
          <div className="hero-actions">
            <button type="button" className="btn btn-primary" onClick={() => onNavigate('dashboard')}>
              <BarChart3 size={17} />
              Launch Interactive Dashboard
              <ArrowRight size={16} />
            </button>
            <button type="button" className="btn btn-outline" onClick={() => onNavigate('dataset')}>
              <Database size={16} />
              Explore Dataset ({kpis.totalAdmissions} Rows)
            </button>
            <button type="button" className="btn btn-outline" onClick={() => onNavigate('validation')}>
              <ShieldCheck size={16} />
              Verify 3 Official Test Cases
            </button>
          </div>
        </div>

        {/* Live Computed Dashboard Preview Widget */}
        <div className="hero-preview-box">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <div>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: '#1e40af', textTransform: 'uppercase' }}>
                Live Dashboard Preview
              </div>
              <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--bg-navy)' }}>
                Facility Census ({kpis.periodStart} to {kpis.periodEnd})
              </div>
            </div>
            <span className="badge badge-green">Live Computed</span>
          </div>

          <div className="grid-2" style={{ gap: 12, marginBottom: 14 }}>
            <div style={{ background: '#ffffff', borderRadius: 10, padding: 14, border: '1px solid #bfdbfe' }}>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>Total Admissions</div>
              <div className="tabular-nums" style={{ fontSize: 24, fontWeight: 800, color: 'var(--bg-navy)' }}>
                {kpis.totalAdmissions.toLocaleString()}
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--accent-green)', fontWeight: 600 }}>
                {kpis.totalDischarged} discharged • {kpis.activePatientsInScope} active
              </div>
            </div>

            <div style={{ background: '#ffffff', borderRadius: 10, padding: 14, border: '1px solid #bfdbfe' }}>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>Period Bed Occupancy</div>
              <div className="tabular-nums" style={{ fontSize: 24, fontWeight: 800, color: 'var(--accent-blue)' }}>
                {kpis.bedOccupancyPct}%
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                {kpis.occupiedBedDays.toLocaleString()} / {kpis.availableBedDays.toLocaleString()} bed-days
              </div>
            </div>

            <div style={{ background: '#ffffff', borderRadius: 10, padding: 14, border: '1px solid #bfdbfe' }}>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>Snapshot Occupied</div>
              <div className="tabular-nums" style={{ fontSize: 24, fontWeight: 800, color: 'var(--bg-navy)' }}>
                {kpis.occupiedBedsSnapshot} / {kpis.totalCapacityInScope}
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                {kpis.availableBedsSnapshot} beds available on cutoff
              </div>
            </div>

            <div style={{ background: '#ffffff', borderRadius: 10, padding: 14, border: '1px solid #bfdbfe' }}>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>Average LOS</div>
              <div className="tabular-nums" style={{ fontSize: 24, fontWeight: 800, color: 'var(--accent-green)' }}>
                {kpis.averageLengthOfStay} days
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                Peak load: {insights.highestPeakDay?.occupancyPct}% ({insights.highestPeakDay?.date})
              </div>
            </div>
          </div>

          <div
            style={{
              background: '#ffffff',
              borderRadius: 10,
              padding: '10px 14px',
              border: '1px solid #dbeafe',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: 12.5,
            }}
          >
            <span>
              <strong>QA Audit:</strong> {metadata.anomaliesFixed.exactDuplicatesRemoved} duplicates &amp;{' '}
              {kpis.doubleCountPrevented} double-counted bed-days resolved
            </span>
            <button
              type="button"
              className="btn btn-accent btn-sm"
              onClick={() => onNavigate('dashboard')}
            >
              Inspect Charts
            </button>
          </div>
        </div>
      </section>

      {/* Main Project Objectives */}
      <section style={{ marginBottom: 28 }}>
        <div className="section-header">
          <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <Target size={20} color="var(--accent-blue)" />
            Main Project Objectives
          </h2>
          <p className="section-subtitle">
            Aligned with Project #14 official healthcare analytics specifications and acceptance criteria.
          </p>
        </div>

        <div className="grid-4">
          {objectives.map((obj) => {
            const Icon = obj.icon;
            return (
              <div key={obj.title} className="card card-hover" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="kpi-icon-wrap" style={{ background: 'var(--bg-kpi)' }}>
                  <Icon size={18} />
                </div>
                <h3 style={{ fontSize: 15.5, fontWeight: 700, color: 'var(--bg-navy)' }}>{obj.title}</h3>
                <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.55 }}>{obj.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Technologies & Interactive Navigation Cards */}
      <section>
        <div className="section-header">
          <h2 className="section-title">End-to-End Analytics Stack &amp; Platform Modules</h2>
          <p className="section-subtitle">
            Every workflow below is fully documented, code-complete, and cross-reconciled against the active dataset.
          </p>
        </div>

        <div className="grid-3">
          {techStack.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="card card-hover"
                style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <div className="kpi-icon-wrap" style={{ background: 'var(--bg-kpi)' }}>
                      <Icon size={18} />
                    </div>
                    <span className="badge badge-slate">{item.badge}</span>
                  </div>
                  <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--bg-navy)', marginBottom: 6 }}>
                    {item.title}
                  </h3>
                  <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.55 }}>{item.role}</p>
                </div>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  style={{ alignSelf: 'flex-start' }}
                  onClick={() => onNavigate(item.page)}
                >
                  Open Module
                  <ArrowRight size={14} />
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
