import React from 'react';
import {
  TrendingUp,
  Building2,
  Calendar,
  Clock,
  AlertTriangle,
  Activity,
  Info,
} from 'lucide-react';
import SyntheticNotice from '../components/SyntheticNotice';

export default function InsightsPage({ analytics, isCustomData, fileName, onOpenUpload }) {
  const { kpis, insights, peakLoadDays, departmentMetrics } = analytics;

  const slowestDischargeDept = [...departmentMetrics].sort((a, b) => b.avgLos - a.avgLos)[0];
  const fastestTurnoverDept = [...departmentMetrics].filter((d) => d.avgLos > 0).sort((a, b) => a.avgLos - b.avgLos)[0];

  const qaCards = [
    {
      icon: Building2,
      question: '1. Which department receives the most admissions?',
      answer: insights.topAdmissionsDept
        ? `${insights.topAdmissionsDept.department} leads intake with ${insights.topAdmissionsDept.admissions} admissions (${(
            (insights.topAdmissionsDept.admissions / Math.max(1, kpis.totalAdmissions)) *
            100
          ).toFixed(1)}% of total volume).`
        : 'No admission records available.',
      detail: 'Driven by higher baseline bed allocation and frequent acute medical admissions.',
      badge: 'Volume Leader',
      tone: 'badge-blue',
    },
    {
      icon: Activity,
      question: '2. Which department has the highest bed occupancy?',
      answer: insights.topOccupancyDept
        ? `${insights.topOccupancyDept.department} operates at ${insights.topOccupancyDept.occupancyPct}% occupancy (${insights.topOccupancyDept.occupiedBedDays.toLocaleString()} / ${insights.topOccupancyDept.availableBedDays.toLocaleString()} bed-days).`
        : 'No occupancy data available.',
      detail: slowestDischargeDept
        ? `Compare with ${slowestDischargeDept.department}, which records the longest ALOS (${slowestDischargeDept.avgLos} days).`
        : '',
      badge: 'Utilization Leader',
      tone: 'badge-amber',
    },
    {
      icon: Calendar,
      question: '3. Which month experiences the highest admissions?',
      answer: insights.peakMonth
        ? `${insights.peakMonth.label} recorded the highest intake with ${insights.peakMonth.admissions} admissions (${insights.peakMonth.discharges} discharges in the same month).`
        : 'No monthly trend available.',
      detail: 'Seasonal admission spikes create a lagged bed-occupancy crest 3–6 days after intake peaks.',
      badge: 'Peak Month',
      tone: 'badge-blue',
    },
    {
      icon: Clock,
      question: '4. What is the average patient length of stay?',
      answer: `Hospital-wide ALOS is ${kpis.averageLengthOfStay} days across ${kpis.totalDischarged} discharged patients (${kpis.totalLosDays.toLocaleString()} total inpatient days).`,
      detail: fastestTurnoverDept
        ? `${fastestTurnoverDept.department} turns beds fastest (${fastestTurnoverDept.avgLos} days) while ${slowestDischargeDept?.department} averages ${slowestDischargeDept?.avgLos} days.`
        : '',
      badge: 'ALOS Benchmark',
      tone: 'badge-green',
    },
    {
      icon: TrendingUp,
      question: '5. Which days experience peak hospital load?',
      answer: insights.highestPeakDay
        ? `Peak single-day census reached ${insights.highestPeakDay.occupiedBeds} / ${kpis.totalCapacityInScope} beds (${insights.highestPeakDay.occupancyPct}%) on ${insights.highestPeakDay.date}.`
        : 'No daily occupancy data available.',
      detail: `Top 3 load dates: ${peakLoadDays
        .slice(0, 3)
        .map((d) => `${d.date} (${d.occupancyPct}%)`)
        .join(', ')}.`,
      badge: 'Peak Census',
      tone: 'badge-red',
    },
    {
      icon: AlertTriangle,
      question: '6. Are there periods when hospital capacity is under pressure?',
      answer: `Yes — ${insights.highPressureDaysCount} days exceeded the 85% strain threshold, including ${insights.criticalPressureDaysCount} critical days at ≥90% occupancy.`,
      detail:
        'Operating above 85% occupancy compresses turn-around sanitation windows and increases Emergency Department boarding risk.',
      badge: insights.criticalPressureDaysCount > 0 ? 'Capacity Strain Detected' : 'Healthy Buffer',
      tone: insights.criticalPressureDaysCount > 0 ? 'badge-red' : 'badge-green',
    },
  ];

  return (
    <div>
      <SyntheticNotice
        isCustomData={isCustomData}
        fileName={fileName}
        onOpenUpload={onOpenUpload}
      />

      <div
        className="card"
        style={{
          background: '#fffbeb',
          borderColor: '#fde68a',
          marginBottom: 22,
          display: 'flex',
          gap: 12,
          alignItems: 'flex-start',
        }}
      >
        <Info size={19} color="#d97706" style={{ flexShrink: 0, marginTop: 2 }} />
        <div style={{ fontSize: 13.5, color: '#78350f' }}>
          <strong>Epistemic Transparency ({isCustomData ? 'Uploaded CSV' : 'Synthetic Demonstration'}):</strong>{' '}
          {isCustomData
            ? `These findings are computed live from your uploaded file (${fileName}).`
            : 'All numbers below represent deterministic synthetic-data demonstrations designed to validate the analytics pipeline — not clinical discoveries from a real hospital.'}
        </div>
      </div>

      <div className="section-header">
        <h2 className="section-title">Analytical Healthcare Insights</h2>
        <p className="section-subtitle">
          Six executive questions answered dynamically from the active dataset ({kpis.periodStart} to {kpis.periodEnd}).
        </p>
      </div>

      <div className="grid-2" style={{ marginBottom: 24 }}>
        {qaCards.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.question} className="card card-hover" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <div className="kpi-icon-wrap" style={{ background: 'var(--bg-kpi)' }}>
                  <Icon size={18} />
                </div>
                <span className={`badge ${item.tone}`}>{item.badge}</span>
              </div>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--bg-navy)' }}>{item.question}</h3>
              <p style={{ fontSize: 14.5, fontWeight: 600, color: 'var(--text-primary)' }}>{item.answer}</p>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.55 }}>{item.detail}</p>
            </div>
          );
        })}
      </div>

      {/* Operational Recommendations */}
      <div className="card">
        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 17, fontWeight: 700, marginBottom: 12 }}>
          Operational Recommendations for Hospital Bed Management
        </h3>
        <div className="grid-3">
          <div style={{ background: 'var(--bg-kpi)', borderRadius: 10, padding: 16, border: '1px solid var(--border-blue)' }}>
            <h4 style={{ fontSize: 14.5, fontWeight: 700, color: '#1e3a8a', marginBottom: 6 }}>
              1. Surge-Bed Flexing Protocol
            </h4>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              Trigger cross-ward overflow alerts whenever daily census reaches ≥85% ({Math.ceil(kpis.totalCapacityInScope * 0.85)} beds), reallocating
              elective short-stay beds temporarily during seasonal peaks.
            </p>
          </div>
          <div style={{ background: 'var(--bg-subtle-green)', borderRadius: 10, padding: 16, border: '1px solid var(--border-green)' }}>
            <h4 style={{ fontSize: 14.5, fontWeight: 700, color: '#065f46', marginBottom: 6 }}>
              2. Discharge-Before-Noon Scheduling
            </h4>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              Prioritize morning discharge clearance in high-ALOS units like {slowestDischargeDept?.department || 'Emergency & ICU'} to free
              turnover beds before peak afternoon Emergency arrivals.
            </p>
          </div>
          <div style={{ background: '#f8fafc', borderRadius: 10, padding: 16, border: '1px solid var(--border-light)' }}>
            <h4 style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--bg-navy)', marginBottom: 6 }}>
              3. Active-Patient &amp; Transfer Hygiene
            </h4>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              Enforce real-time discharge timestamp entry and automated overlap validation in EHR intake forms so
              missing discharge dates and ward transfers never distort bed availability.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
