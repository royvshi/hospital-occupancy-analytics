import React, { useEffect, useMemo, useState } from 'react';
import { Menu, BarChart3, Upload, Activity } from 'lucide-react';
import Sidebar, { NAV_GROUPS } from './components/Sidebar';
import CsvUploadModal from './components/CsvUploadModal';
import HomePage from './pages/HomePage';
import DashboardPage from './pages/DashboardPage';
import InsightsPage from './pages/InsightsPage';
import DatasetPage from './pages/DatasetPage';
import ValidationPage from './pages/ValidationPage';
import PythonPage from './pages/PythonPage';
import SqlPage from './pages/SqlPage';
import ExcelPage from './pages/ExcelPage';
import PowerBiPage from './pages/PowerBiPage';
import AboutPage from './pages/AboutPage';
import ConclusionPage from './pages/ConclusionPage';
import { parseCsvText } from './utils/csvParser';
import { computeDashboardAnalytics } from './utils/analyticsEngine';
import syntheticMetadata from './data/syntheticMetadata.json';

const VALID_PAGE_IDS = new Set(NAV_GROUPS.flatMap((g) => g.items.map((i) => i.id)));

const PAGE_TITLES = {
  home: 'Hospital Admissions & Bed Occupancy Overview',
  dashboard: 'Interactive Bed Occupancy Analytics Dashboard',
  insights: 'Healthcare Analytical Insights',
  dataset: 'Dataset Overview & Schema Explorer',
  validation: 'Data Validation, Test Cases & 20-Patient Audit',
  python: 'Data Cleaning & ETL Using Python',
  sql: 'Oracle SQL Analysis & Queries',
  excel: 'Excel Power Query, Pivot Tables & Dashboard',
  powerbi: 'Power BI Occupancy KPIs & Star Schema',
  about: 'About Project #14',
  conclusion: 'Conclusion, Deliverables & Deployment',
};

function getInitialPage() {
  const hash = window.location.hash.replace('#', '').trim();
  return VALID_PAGE_IDS.has(hash) ? hash : 'home';
}

export default function App() {
  const [activePage, setActivePage] = useState(getInitialPage);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);

  const [cleanedRows, setCleanedRows] = useState([]);
  const [rawRows, setRawRows] = useState([]);
  const [quarantinedRows, setQuarantinedRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [customState, setCustomState] = useState({
    isCustom: false,
    fileName: 'hospital_admissions_cleaned.csv',
    audit: {
      rawRowCount: syntheticMetadata.rawRowCount,
      cleanedRowCount: syntheticMetadata.cleanedRowCount,
      quarantinedRowCount: syntheticMetadata.quarantinedRowCount,
      duplicatesRemoved: syntheticMetadata.anomaliesFixed.exactDuplicatesRemoved,
      departmentsFixed: syntheticMetadata.anomaliesFixed.messyDepartmentStringsCleaned,
      datesStandardized: syntheticMetadata.anomaliesFixed.nonIsoDatesStandardized,
    },
  });

  const loadBundledSyntheticData = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [cleanRes, rawRes, qRes] = await Promise.all([
        fetch('/data/hospital_admissions_cleaned.csv'),
        fetch('/data/hospital_admissions_raw.csv'),
        fetch('/data/hospital_admissions_quarantine.csv'),
      ]);
      if (!cleanRes.ok || !rawRes.ok) {
        throw new Error('Failed to load CSV datasets from /data directory.');
      }
      const [cleanText, rawText, qText] = await Promise.all([
        cleanRes.text(),
        rawRes.text(),
        qRes.ok ? qRes.text() : Promise.resolve(''),
      ]);

      const parsedClean = parseCsvText(cleanText).map((r) => ({
        ...r,
        Bed_Capacity: Number(r.Bed_Capacity) || 0,
        Age: Number(r.Age) || 0,
        Length_of_Stay: r.Length_of_Stay === '' ? null : Number(r.Length_of_Stay),
      }));
      const parsedRaw = parseCsvText(rawText);
      const parsedQ = qText ? parseCsvText(qText) : [];

      setCleanedRows(parsedClean);
      setRawRows(parsedRaw);
      setQuarantinedRows(parsedQ);
      setCustomState({
        isCustom: false,
        fileName: 'hospital_admissions_cleaned.csv',
        audit: {
          rawRowCount: parsedRaw.length,
          cleanedRowCount: parsedClean.length,
          quarantinedRowCount: parsedQ.length,
          duplicatesRemoved: syntheticMetadata.anomaliesFixed.exactDuplicatesRemoved,
          departmentsFixed: syntheticMetadata.anomaliesFixed.messyDepartmentStringsCleaned,
          datesStandardized: syntheticMetadata.anomaliesFixed.nonIsoDatesStandardized,
        },
      });
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBundledSyntheticData();
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      const next = window.location.hash.replace('#', '').trim();
      if (VALID_PAGE_IDS.has(next)) setActivePage(next);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (pageId) => {
    if (!VALID_PAGE_IDS.has(pageId)) return;
    setActivePage(pageId);
    window.location.hash = pageId;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCustomCsvLoaded = ({ fileName, rawRows: newRaw, cleanedRows: newClean, quarantinedRows: newQ, audit }) => {
    setRawRows(newRaw);
    setCleanedRows(newClean);
    setQuarantinedRows(newQ);
    setCustomState({
      isCustom: true,
      fileName,
      audit,
    });
  };

  const globalAnalytics = useMemo(
    () =>
      computeDashboardAnalytics(cleanedRows, {
        department: 'ALL',
        month: 'ALL',
        admissionType: 'ALL',
        patientStatus: 'ALL',
      }),
    [cleanedRows]
  );

  const renderPage = () => {
    if (loading) {
      return (
        <div className="card" style={{ textAlign: 'center', padding: 48 }}>
          <Activity size={30} color="var(--accent-blue)" style={{ marginBottom: 12 }} />
          <div style={{ fontSize: 16, fontWeight: 700 }}>Loading Hospital Admissions Dataset...</div>
          <div style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginTop: 4 }}>
            Parsing records and computing deduplicated bed occupancy metrics.
          </div>
        </div>
      );
    }

    if (loadError) {
      return (
        <div className="card" style={{ background: 'var(--bg-subtle-red)', borderColor: 'var(--border-red)' }}>
          <h3 style={{ color: '#991b1b', marginBottom: 6 }}>Dataset Load Error</h3>
          <p style={{ fontSize: 14, color: '#7f1d1d', marginBottom: 12 }}>{loadError}</p>
          <button type="button" className="btn btn-primary btn-sm" onClick={loadBundledSyntheticData}>
            Retry Load
          </button>
        </div>
      );
    }

    switch (activePage) {
      case 'home':
        return (
          <HomePage
            analytics={globalAnalytics}
            metadata={syntheticMetadata}
            onNavigate={navigate}
            isCustomData={customState.isCustom}
            fileName={customState.fileName}
            onOpenUpload={() => setUploadOpen(true)}
          />
        );
      case 'dashboard':
        return (
          <DashboardPage
            records={cleanedRows}
            isCustomData={customState.isCustom}
            fileName={customState.fileName}
            onOpenUpload={() => setUploadOpen(true)}
          />
        );
      case 'insights':
        return (
          <InsightsPage
            analytics={globalAnalytics}
            isCustomData={customState.isCustom}
            fileName={customState.fileName}
            onOpenUpload={() => setUploadOpen(true)}
          />
        );
      case 'dataset':
        return (
          <DatasetPage
            cleanedRows={cleanedRows}
            rawRows={rawRows}
            quarantinedRows={quarantinedRows}
            rawAudit={customState.audit}
            isCustomData={customState.isCustom}
            fileName={customState.fileName}
            onOpenUpload={() => setUploadOpen(true)}
          />
        );
      case 'validation':
        return (
          <ValidationPage
            analytics={globalAnalytics}
            metadata={syntheticMetadata}
            cleanedRows={cleanedRows}
            rawAudit={customState.audit}
            isCustomData={customState.isCustom}
            fileName={customState.fileName}
            onOpenUpload={() => setUploadOpen(true)}
          />
        );
      case 'python':
        return (
          <PythonPage
            rawAudit={customState.audit}
            isCustomData={customState.isCustom}
            fileName={customState.fileName}
            onOpenUpload={() => setUploadOpen(true)}
          />
        );
      case 'sql':
        return (
          <SqlPage
            isCustomData={customState.isCustom}
            fileName={customState.fileName}
            onOpenUpload={() => setUploadOpen(true)}
          />
        );
      case 'excel':
        return (
          <ExcelPage
            analytics={globalAnalytics}
            isCustomData={customState.isCustom}
            fileName={customState.fileName}
            onOpenUpload={() => setUploadOpen(true)}
          />
        );
      case 'powerbi':
        return (
          <PowerBiPage
            isCustomData={customState.isCustom}
            fileName={customState.fileName}
            onOpenUpload={() => setUploadOpen(true)}
          />
        );
      case 'about':
        return <AboutPage />;
      case 'conclusion':
        return <ConclusionPage analytics={globalAnalytics} metadata={syntheticMetadata} />;
      default:
        return null;
    }
  };

  return (
    <div className="app-shell">
      <Sidebar
        activePage={activePage}
        onNavigate={navigate}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        datasetInfo={{
          isCustom: customState.isCustom,
          cleanedCount: cleanedRows.length,
          rawCount: rawRows.length,
        }}
      />

      <div className="main-wrapper">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={19} />
            </button>
            <div className="topbar-breadcrumb">
              <span className="topbar-project-tag">Project #14 • Healthcare Analytics</span>
              <span className="topbar-title">{PAGE_TITLES[activePage]}</span>
            </div>
          </div>

          <div className="topbar-actions">
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setUploadOpen(true)}>
              <Upload size={14} />
              Replace CSV
            </button>
            {activePage !== 'dashboard' && (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => navigate('dashboard')}>
                <BarChart3 size={14} />
                Dashboard
              </button>
            )}
          </div>
        </header>

        <main className="content-container">{renderPage()}</main>
      </div>

      <CsvUploadModal
        isOpen={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onDataLoaded={handleCustomCsvLoaded}
        onResetDefault={loadBundledSyntheticData}
        isCustomData={customState.isCustom}
      />
    </div>
  );
}
