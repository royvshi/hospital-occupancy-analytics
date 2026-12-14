import React from 'react';

export default function KpiCard({ label, value, subtitle, icon: Icon, tone = 'blue' }) {
  const iconToneClass =
    tone === 'green' ? 'kpi-icon-wrap green' : tone === 'amber' ? 'kpi-icon-wrap amber' : 'kpi-icon-wrap';

  return (
    <div className="kpi-card">
      <div className="kpi-top">
        <span className="kpi-label">{label}</span>
        {Icon && (
          <div className={iconToneClass}>
            <Icon size={18} />
          </div>
        )}
      </div>
      <div className="kpi-value tabular-nums">{value}</div>
      {subtitle && <div className="kpi-meta">{subtitle}</div>}
    </div>
  );
}
