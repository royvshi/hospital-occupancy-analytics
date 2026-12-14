import React, { useState } from 'react';
import { Upload, X, RotateCcw, AlertCircle, CheckCircle2 } from 'lucide-react';
import { parseCsvText, cleanHospitalDataset } from '../utils/csvParser';

export default function CsvUploadModal({ isOpen, onClose, onDataLoaded, onResetDefault, isCustomData }) {
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  if (!isOpen) return null;

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setStatusMsg('');

    try {
      const text = await file.text();
      const parsed = parseCsvText(text);
      if (!parsed.length) {
        setError('CSV file appears empty or missing header columns.');
        return;
      }
      const requiredCols = ['Patient_ID', 'Admission_ID', 'Department', 'Admission_Date'];
      const firstRowKeys = Object.keys(parsed[0]);
      const missing = requiredCols.filter((c) => !firstRowKeys.includes(c));
      if (missing.length > 0) {
        setError(`Missing required column(s): ${missing.join(', ')}`);
        return;
      }

      const result = cleanHospitalDataset(parsed);
      if (result.cleaned.length === 0) {
        setError('No valid admission records remained after date validation.');
        return;
      }

      onDataLoaded({
        fileName: file.name,
        rawRows: parsed,
        cleanedRows: result.cleaned,
        quarantinedRows: result.quarantined,
        audit: result.audit,
      });
      setStatusMsg(
        `Loaded ${result.cleaned.length} cleaned records (${result.audit.duplicatesRemoved} duplicates removed, ${result.quarantined.length} quarantined).`
      );
      setTimeout(() => {
        onClose();
      }, 900);
    } catch (err) {
      setError(`Could not parse CSV: ${err.message}`);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Upload Hospital CSV">
      <div className="modal-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 19, fontWeight: 700 }}>
              Replace Sample Data with Your CSV
            </h3>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
              Client-side cleaning pipeline runs deduplication, date standardization, and LOS validation automatically.
            </p>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose} aria-label="Close modal">
            <X size={16} />
          </button>
        </div>

        <div
          style={{
            background: 'var(--bg-kpi)',
            border: '1px dashed var(--accent-blue)',
            borderRadius: 12,
            padding: 24,
            textAlign: 'center',
            marginBottom: 16,
          }}
        >
          <Upload size={28} color="var(--accent-blue)" style={{ marginBottom: 10 }} />
          <p style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>
            Select a hospital admissions CSV file (.csv)
          </p>
          <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 14 }}>
            Required headers: <code>Patient_ID</code>, <code>Admission_ID</code>, <code>Department</code>,{' '}
            <code>Admission_Date</code>. Optional: <code>Discharge_Date</code>, <code>Bed_ID</code>,{' '}
            <code>Bed_Capacity</code>, <code>Patient_Status</code>, <code>Admission_Type</code>.
          </p>
          <label className="btn btn-accent" style={{ cursor: 'pointer' }}>
            <Upload size={15} />
            Choose CSV File
            <input type="file" accept=".csv,text/csv" onChange={handleFileChange} style={{ display: 'none' }} />
          </label>
        </div>

        {error && (
          <div
            style={{
              background: 'var(--bg-subtle-red)',
              border: '1px solid var(--border-red)',
              color: '#991b1b',
              padding: '10px 14px',
              borderRadius: 8,
              fontSize: 13,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              marginBottom: 12,
            }}
          >
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {statusMsg && (
          <div
            style={{
              background: 'var(--bg-subtle-green)',
              border: '1px solid var(--border-green)',
              color: '#065f46',
              padding: '10px 14px',
              borderRadius: 8,
              fontSize: 13,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              marginBottom: 12,
            }}
          >
            <CheckCircle2 size={16} />
            <span>{statusMsg}</span>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
          {isCustomData ? (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                onResetDefault();
                onClose();
              }}
            >
              <RotateCcw size={14} />
              Restore Synthetic Sample Dataset
            </button>
          ) : (
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Currently using bundled Project #14 synthetic sample dataset.
            </span>
          )}
          <button type="button" className="btn btn-primary btn-sm" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
