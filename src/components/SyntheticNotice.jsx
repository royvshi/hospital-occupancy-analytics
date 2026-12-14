import React from 'react';
import { ShieldAlert, CheckCircle2, Upload } from 'lucide-react';

export default function SyntheticNotice({ isCustomData, fileName, onOpenUpload }) {
  if (isCustomData) {
    return (
      <div
        className="synthetic-banner"
        style={{ background: '#eff6ff', borderColor: '#bfdbfe', color: '#1e3a8a' }}
      >
        <div className="synthetic-banner-left">
          <CheckCircle2 size={16} color="#1d4ed8" />
          <span>
            <strong>Custom Dataset Loaded:</strong> Displaying live analytics computed from{' '}
            <code>{fileName}</code>.
          </span>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={onOpenUpload}>
          <Upload size={13} />
          Switch / Restore Dataset
        </button>
      </div>
    );
  }

  return (
    <div className="synthetic-banner">
      <div className="synthetic-banner-left">
        <ShieldAlert size={16} color="#059669" />
        <span>
          <strong>Synthetic Sample Data Notice:</strong> All patient, admission, and bed records below are{' '}
          <strong>100% synthetic sample data</strong> generated for Project #14 demonstration — not real clinical
          patient records.
        </span>
      </div>
      <button type="button" className="btn btn-outline btn-sm" onClick={onOpenUpload}>
        <Upload size={13} />
        Load Real CSV
      </button>
    </div>
  );
}
