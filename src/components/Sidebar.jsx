import React from 'react';
import {
  Activity,
  Home,
  BarChart3,
  Lightbulb,
  Database,
  ShieldCheck,
  Code2,
  ServerCog,
  FileSpreadsheet,
  PieChart,
  Info,
  CheckSquare,
  X,
} from 'lucide-react';

export const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { id: 'home', label: 'Home & Architecture', icon: Home },
      { id: 'dashboard', label: 'Interactive Dashboard', icon: BarChart3 },
      { id: 'insights', label: 'Healthcare Insights', icon: Lightbulb },
    ],
  },
  {
    label: 'Data & Validation',
    items: [
      { id: 'dataset', label: 'Dataset Overview', icon: Database },
      { id: 'validation', label: 'Validation & Test Cases', icon: ShieldCheck },
    ],
  },
  {
    label: 'Analytics Workflows',
    items: [
      { id: 'python', label: 'Python Data Cleaning', icon: Code2 },
      { id: 'sql', label: 'Oracle SQL Analysis', icon: ServerCog },
      { id: 'excel', label: 'Excel Power Query & Pivot', icon: FileSpreadsheet },
      { id: 'powerbi', label: 'Power BI & Star Schema', icon: PieChart },
    ],
  },
  {
    label: 'Project Report',
    items: [
      { id: 'about', label: 'About the Project', icon: Info },
      { id: 'conclusion', label: 'Conclusion & Deliverables', icon: CheckSquare },
    ],
  },
];

export default function Sidebar({ activePage, onNavigate, isOpen, onClose, datasetInfo }) {
  return (
    <>
      <div className={`sidebar-backdrop ${isOpen ? 'open' : ''}`} onClick={onClose} />
      <aside className={`sidebar ${isOpen ? 'open' : ''}`} aria-label="Primary Navigation">
        <div className="sidebar-header">
          <div className="brand-mark">
            <div className="brand-icon">
              <Activity size={20} />
            </div>
            <div>
              <div className="brand-title">MedPulse Analytics</div>
              <div className="brand-subtitle">Project #14 • Bed Occupancy</div>
            </div>
          </div>
          <button
            type="button"
            className="mobile-menu-btn"
            style={{ background: 'transparent', borderColor: 'rgba(255,255,255,0.2)', color: '#fff' }}
            onClick={onClose}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-scroll">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="nav-group">
              <div className="nav-group-label">{group.label}</div>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`nav-item ${active ? 'active' : ''}`}
                    onClick={() => {
                      onNavigate(item.id);
                      onClose();
                    }}
                  >
                    <Icon size={17} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="dataset-pill">
            <span className={`status-dot ${datasetInfo.isCustom ? 'custom' : ''}`} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 600, color: '#f8fafc', fontSize: 12 }}>
                {datasetInfo.isCustom ? 'Custom CSV Active' : 'Synthetic Sample Active'}
              </div>
              <div style={{ fontSize: 11, color: '#94a3b8' }} className="tabular-nums">
                {datasetInfo.cleanedCount} clean / {datasetInfo.rawCount} raw rows
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
