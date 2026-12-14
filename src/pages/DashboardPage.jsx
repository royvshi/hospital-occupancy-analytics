import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from 'recharts';
import {
  Users,
  BedDouble,
  Bed,
  Percent,
  Clock,
  CheckCircle2,
  RotateCcw,
  Filter,
  AlertTriangle,
} from 'lucide-react';
import KpiCard from '../components/KpiCard';
import SyntheticNotice from '../components/SyntheticNotice';
import { computeDashboardAnalytics, formatMonthLabel, getFilterOptions } from '../utils/analyticsEngine';

const CHART_COLORS = ['#1d4ed8', '#059669', '#0284c7', '#4f46e5', '#d97706', '#0d9488'];

export default function DashboardPage({ records, isCustomData, fileName, onOpenUpload }) {
  const [filters, setFilters] = useState({
    department: 'ALL',
    month: 'ALL',
    admissionType: 'ALL',
    patientStatus: 'ALL',
  });

  const [donutMode, setDonutMode] = useState('department');

  const options = useMemo(() => getFilterOptions(records), [records]);
  const analytics = useMemo(() => computeDashboardAnalytics(records, filters), [records, filters]);

  const {
    kpis,
    monthlySeries,
    departmentMetrics,
    dailyOccupancySeries,
    deptDistribution,
    admissionTypeDistribution,
    peakLoadDays,
  } = analytics;

  const hasActiveFilter =
    filters.department !== 'ALL' ||
    filters.month !== 'ALL' ||
    filters.admissionType !== 'ALL' ||
    filters.patientStatus !== 'ALL';

  const resetFilters = () =>
    setFilters({
      department: 'ALL',
      month: 'ALL',
      admissionType: 'ALL',
      patientStatus: 'ALL',
    });

  const donutData = donutMode === 'department' ? deptDistribution : admissionTypeDistribution;

  return (
    <div>
      <SyntheticNotice
        isCustomData={isCustomData}
        fileName={fileName}
        onOpenUpload={onOpenUpload}
      />

      {/* Slicer Bar */}
      <div className="slicer-bar" role="region" aria-label="Dashboard Slicers">
        <div className="slicer-field">
          <label className="slicer-label" htmlFor="slicer-dept">
            Department Slicer
          </label>
          <select
            id="slicer-dept"
            className="slicer-select"
            value={filters.department}
            onChange={(e) => setFilters((f) => ({ ...f, department: e.target.value }))}
          >
            <option value="ALL">All Departments ({options.departments.length})</option>
            {options.departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div className="slicer-field">
          <label className="slicer-label" htmlFor="slicer-month">
            Month Slicer
          </label>
          <select
            id="slicer-month"
            className="slicer-select"
            value={filters.month}
            onChange={(e) => setFilters((f) => ({ ...f, month: e.target.value }))}
          >
            <option value="ALL">All Months ({options.months.length})</option>
            {options.months.map((m) => (
              <option key={m} value={m}>
                {formatMonthLabel(m)}
              </option>
            ))}
          </select>
        </div>

        <div className="slicer-field">
          <label className="slicer-label" htmlFor="slicer-type">
            Admission Type
          </label>
          <select
            id="slicer-type"
            className="slicer-select"
            value={filters.admissionType}
            onChange={(e) => setFilters((f) => ({ ...f, admissionType: e.target.value }))}
          >
            <option value="ALL">All Admission Types</option>
            {options.admissionTypes.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div className="slicer-field">
          <label className="slicer-label" htmlFor="slicer-status">
            Patient Status
          </label>
          <select
            id="slicer-status"
            className="slicer-select"
            value={filters.patientStatus}
            onChange={(e) => setFilters((f) => ({ ...f, patientStatus: e.target.value }))}
          >
            <option value="ALL">All Statuses</option>
            {options.statuses.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          className={`btn ${hasActiveFilter ? 'btn-accent' : 'btn-outline'}`}
          onClick={resetFilters}
          disabled={!hasActiveFilter}
          style={{ height: 38 }}
        >
          <RotateCcw size={15} />
          Reset
        </button>
      </div>

      {/* Active Filter Context Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
          marginBottom: 16,
          fontSize: 12.5,
          color: 'var(--text-secondary)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <Filter size={14} color="var(--accent-blue)" />
          <span>
            <strong>Reporting Window:</strong> {kpis.periodStart} to {kpis.periodEnd} ({kpis.periodDayCount} days) •{' '}
            <strong>Bed Capacity in Scope:</strong> {kpis.totalCapacityInScope} beds
          </span>
        </div>
        {kpis.doubleCountPrevented > 0 && (
          <span className="badge badge-green">
            Overlap Guard: {kpis.doubleCountPrevented} duplicate bed-days excluded
          </span>
        )}
      </div>

      {/* 6 Mandatory KPI Cards */}
      <div className="grid-kpi-6" style={{ marginBottom: 22 }}>
        <KpiCard
          label="Total Admissions"
          value={kpis.totalAdmissions.toLocaleString()}
          subtitle={`${kpis.sameDayDischarges} same-day • ${kpis.activePatientsInScope} active`}
          icon={Users}
          tone="blue"
        />
        <KpiCard
          label="Occupied Beds"
          value={kpis.occupiedBedsSnapshot}
          subtitle={`Point-in-time on ${kpis.periodEnd} (${kpis.snapshotOccupancyPct}%)`}
          icon={BedDouble}
          tone="amber"
        />
        <KpiCard
          label="Available Beds"
          value={kpis.availableBedsSnapshot}
          subtitle={`Out of ${kpis.totalCapacityInScope} beds in scope`}
          icon={Bed}
          tone="green"
        />
        <KpiCard
          label="Bed Occupancy %"
          value={`${kpis.bedOccupancyPct}%`}
          subtitle={`${kpis.occupiedBedDays.toLocaleString()} / ${kpis.availableBedDays.toLocaleString()} bed-days`}
          icon={Percent}
          tone="blue"
        />
        <KpiCard
          label="Avg Length of Stay"
          value={`${kpis.averageLengthOfStay} d`}
          subtitle={`${kpis.totalLosDays.toLocaleString()} days / ${kpis.totalDischarged} discharged`}
          icon={Clock}
          tone="green"
        />
        <KpiCard
          label="Discharged Patients"
          value={kpis.totalDischarged.toLocaleString()}
          subtitle="Excludes NULL active stays from ALOS"
          icon={CheckCircle2}
          tone="green"
        />
      </div>

      {/* Row 1: Chart 1 (Monthly Trends Line) & Chart 2 (Dept Admissions Bar) */}
      <div className="grid-2" style={{ marginBottom: 20 }}>
        <div className="chart-card">
          <div className="chart-header">
            <div>
              <div className="chart-title">1. Monthly Admission Trends</div>
              <div className="chart-subtitle">Inpatient volume trajectory across reporting months</div>
            </div>
            <span className="badge badge-blue">Line Chart</span>
          </div>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlySeries} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip
                  contentStyle={{ borderRadius: 10, border: '1px solid #cbd5e1', fontSize: 13 }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="admissions"
                  name="Admissions"
                  stroke="#1d4ed8"
                  strokeWidth={3}
                  dot={{ r: 4, fill: '#1d4ed8' }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="chart-card">
          <div className="chart-header">
            <div>
              <div className="chart-title">2. Department-wise Admissions</div>
              <div className="chart-subtitle">Patient intake volume compared across clinical departments</div>
            </div>
            <span className="badge badge-blue">Bar Chart</span>
          </div>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={departmentMetrics} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="department" tick={{ fontSize: 11, fill: '#475569' }} interval={0} angle={-10} textAnchor="end" height={45} />
                <YAxis tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #cbd5e1', fontSize: 13 }} />
                <Bar dataKey="admissions" name="Admissions" fill="#1d4ed8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 2: Chart 3 (Bed Occupancy by Dept) & Chart 4 (Admission vs Discharge Comparison) */}
      <div className="grid-2" style={{ marginBottom: 20 }}>
        <div className="chart-card">
          <div className="chart-header">
            <div>
              <div className="chart-title">3. Bed Occupancy % by Department</div>
              <div className="chart-subtitle">
                Deduplicated Occupied Bed-Days / Available Bed-Days (85% strain line)
              </div>
            </div>
            <span className="badge badge-green">Capacity %</span>
          </div>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={departmentMetrics} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="department" tick={{ fontSize: 11, fill: '#475569' }} interval={0} angle={-10} textAnchor="end" height={45} />
                <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip
                  formatter={(v) => [`${v}%`, 'Bed Occupancy']}
                  contentStyle={{ borderRadius: 10, border: '1px solid #cbd5e1', fontSize: 13 }}
                />
                <ReferenceLine y={85} stroke="#d97706" strokeDasharray="4 4" label={{ value: '85% Target', fill: '#d97706', fontSize: 11 }} />
                <Bar dataKey="occupancyPct" name="Occupancy %" radius={[6, 6, 0, 0]}>
                  {departmentMetrics.map((entry) => (
                    <Cell
                      key={entry.department}
                      fill={entry.occupancyPct >= 85 ? '#dc2626' : entry.occupancyPct >= 70 ? '#1d4ed8' : '#059669'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="chart-card">
          <div className="chart-header">
            <div>
              <div className="chart-title">4. Admission vs Discharge Comparison</div>
              <div className="chart-subtitle">Monthly patient inflow vs completed discharges</div>
            </div>
            <span className="badge badge-slate">Comparison</span>
          </div>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlySeries} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #cbd5e1', fontSize: 13 }} />
                <Legend />
                <Bar dataKey="admissions" name="Admissions" fill="#1d4ed8" radius={[5, 5, 0, 0]} />
                <Bar dataKey="discharges" name="Discharges" fill="#059669" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 3: Chart 5 (Daily Hospital Occupancy Area Chart) & Chart 6 (Patient Distribution Donut) */}
      <div className="grid-2" style={{ marginBottom: 20 }}>
        <div className="chart-card">
          <div className="chart-header">
            <div>
              <div className="chart-title">5. Daily Hospital Occupancy Trend</div>
              <div className="chart-subtitle">
                Daily distinct beds occupied vs {kpis.totalCapacityInScope}-bed licensed capacity ceiling
              </div>
            </div>
            <span className="badge badge-blue">Area Chart</span>
          </div>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyOccupancySeries} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="shortDate" tick={{ fontSize: 11, fill: '#475569' }} minTickGap={16} />
                <YAxis domain={[0, Math.max(kpis.totalCapacityInScope + 2, 10)]} tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip
                  formatter={(v, name) => [name === 'occupiedBeds' ? `${v} beds` : v, 'Occupied Beds']}
                  labelFormatter={(l, p) => `Date: ${p?.[0]?.payload?.date || l}`}
                  contentStyle={{ borderRadius: 10, border: '1px solid #cbd5e1', fontSize: 13 }}
                />
                <ReferenceLine
                  y={kpis.totalCapacityInScope}
                  stroke="#dc2626"
                  strokeDasharray="4 4"
                  label={{ value: `Capacity (${kpis.totalCapacityInScope})`, fill: '#dc2626', fontSize: 11 }}
                />
                <Area
                  type="monotone"
                  dataKey="occupiedBeds"
                  name="Occupied Beds"
                  stroke="#1d4ed8"
                  strokeWidth={2}
                  fill="#dbeafe"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="chart-card">
          <div className="chart-header">
            <div>
              <div className="chart-title">6. Patient Distribution</div>
              <div className="chart-subtitle">
                Share of filtered admissions by {donutMode === 'department' ? 'Department' : 'Admission Type'}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className={`btn btn-sm ${donutMode === 'department' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setDonutMode('department')}
              >
                Department
              </button>
              <button
                type="button"
                className={`btn btn-sm ${donutMode === 'type' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setDonutMode('type')}
              >
                Adm. Type
              </button>
            </div>
          </div>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={donutData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={95}
                  paddingAngle={2}
                >
                  {donutData.map((entry, idx) => (
                    <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #cbd5e1', fontSize: 13 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 4: Chart 7 (Peak Hospital Load Days Bar Chart) & Department Summary Table */}
      <div className="grid-2">
        <div className="chart-card">
          <div className="chart-header">
            <div>
              <div className="chart-title">7. Peak Hospital Load Days (Top 10 Dates)</div>
              <div className="chart-subtitle">Highest daily occupied bed counts; amber/red marks ≥85% capacity load</div>
            </div>
            <span className="badge badge-amber">
              <AlertTriangle size={12} />
              Peak Load
            </span>
          </div>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={peakLoadDays} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="shortDate" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis domain={[0, Math.max(kpis.totalCapacityInScope + 2, 10)]} tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip
                  formatter={(v, _name, item) => [
                    `${v} / ${kpis.totalCapacityInScope} beds (${item.payload.occupancyPct}%)`,
                    'Peak Census',
                  ]}
                  labelFormatter={(l, p) => `Date: ${p?.[0]?.payload?.date || l}`}
                  contentStyle={{ borderRadius: 10, border: '1px solid #cbd5e1', fontSize: 13 }}
                />
                <Bar dataKey="occupiedBeds" name="Occupied Beds" radius={[6, 6, 0, 0]}>
                  {peakLoadDays.map((d) => (
                    <Cell key={d.date} fill={d.occupancyPct >= 90 ? '#dc2626' : d.occupancyPct >= 85 ? '#d97706' : '#1d4ed8'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div style={{ marginBottom: 14 }}>
            <div className="chart-title">Department Capacity &amp; ALOS Matrix</div>
            <div className="chart-subtitle">Live cross-filtered breakdown synchronized with slicer selections</div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Department</th>
                  <th>Beds</th>
                  <th>Admissions</th>
                  <th>Active</th>
                  <th>ALOS (d)</th>
                  <th>Occupancy %</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {departmentMetrics.map((d) => (
                  <tr key={d.department}>
                    <td style={{ fontWeight: 600 }}>{d.department}</td>
                    <td>{d.capacity}</td>
                    <td>{d.admissions}</td>
                    <td>{d.active}</td>
                    <td>{d.avgLos}</td>
                    <td>
                      <span
                        className={`badge ${
                          d.occupancyPct >= 85 ? 'badge-red' : d.occupancyPct >= 70 ? 'badge-blue' : 'badge-green'
                        }`}
                      >
                        {d.occupancyPct}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
