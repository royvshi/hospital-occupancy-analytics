import React from 'react';

export default function StarSchemaDiagram() {
  return (
    <div className="card" style={{ overflowX: 'auto' }}>
      <div style={{ marginBottom: 14 }}>
        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 17, fontWeight: 700 }}>
          Hospital Bed Occupancy Star Schema (Oracle SQL &amp; Power BI Data Model)
        </h3>
        <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
          Central <code>FACT_ADMISSIONS</code> table linked to four normalized dimensions (`1:N` single-direction
          relationships) preventing circular ambiguity and enabling department/month slicers.
        </p>
      </div>

      <svg
        viewBox="0 0 920 430"
        style={{ width: '100%', minWidth: 680, height: 'auto', display: 'block', margin: '0 auto' }}
        role="img"
        aria-label="Hospital Admissions Star Schema Diagram"
      >
        <defs>
          <marker id="arrowBlue" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
            <path d="M0,0 L8,4 L0,8 Z" fill="#1d4ed8" />
          </marker>
        </defs>

        {/* Connector lines from Dimensions to Fact */}
        <line x1="230" y1="95" x2="345" y2="165" stroke="#1d4ed8" strokeWidth="2" markerEnd="url(#arrowBlue)" />
        <line x1="230" y1="335" x2="345" y2="265" stroke="#1d4ed8" strokeWidth="2" markerEnd="url(#arrowBlue)" />
        <line x1="690" y1="95" x2="575" y2="165" stroke="#1d4ed8" strokeWidth="2" markerEnd="url(#arrowBlue)" />
        <line x1="690" y1="335" x2="575" y2="265" stroke="#1d4ed8" strokeWidth="2" markerEnd="url(#arrowBlue)" />

        {/* Relationship cardinality pills */}
        <rect x="268" y="114" width="38" height="20" rx="6" fill="#eff6ff" stroke="#bfdbfe" />
        <text x="287" y="128" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1e40af">1 : *</text>

        <rect x="268" y="294" width="38" height="20" rx="6" fill="#eff6ff" stroke="#bfdbfe" />
        <text x="287" y="308" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1e40af">1 : *</text>

        <rect x="614" y="114" width="38" height="20" rx="6" fill="#eff6ff" stroke="#bfdbfe" />
        <text x="633" y="128" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1e40af">1 : *</text>

        <rect x="614" y="294" width="38" height="20" rx="6" fill="#eff6ff" stroke="#bfdbfe" />
        <text x="633" y="308" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1e40af">1 : *</text>

        {/* DIM_PATIENT */}
        <g transform="translate(20, 20)">
          <rect width="210" height="145" rx="10" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
          <rect width="210" height="34" rx="10" fill="#0b1f3a" />
          <rect y="22" width="210" height="12" fill="#0b1f3a" />
          <text x="14" y="22" fill="#ffffff" fontSize="12.5" fontWeight="700">DIM_PATIENT</text>
          <text x="14" y="54" fill="#0f172a" fontSize="11.5" fontFamily="monospace">PK  Patient_ID</text>
          <text x="14" y="74" fill="#475569" fontSize="11.5" fontFamily="monospace">    Gender</text>
          <text x="14" y="94" fill="#475569" fontSize="11.5" fontFamily="monospace">    Age</text>
          <text x="14" y="114" fill="#475569" fontSize="11.5" fontFamily="monospace">    Age_Group</text>
          <text x="14" y="134" fill="#059669" fontSize="11" fontFamily="monospace">    Data_Origin (Synthetic)</text>
        </g>

        {/* DIM_DATE */}
        <g transform="translate(20, 260)">
          <rect width="210" height="145" rx="10" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
          <rect width="210" height="34" rx="10" fill="#0b1f3a" />
          <rect y="22" width="210" height="12" fill="#0b1f3a" />
          <text x="14" y="22" fill="#ffffff" fontSize="12.5" fontWeight="700">DIM_DATE (Calendar)</text>
          <text x="14" y="54" fill="#0f172a" fontSize="11.5" fontFamily="monospace">PK  Date_Key (YYYY-MM-DD)</text>
          <text x="14" y="74" fill="#475569" fontSize="11.5" fontFamily="monospace">    Year_Month (YYYY-MM)</text>
          <text x="14" y="94" fill="#475569" fontSize="11.5" fontFamily="monospace">    Month_Name / Quarter</text>
          <text x="14" y="114" fill="#475569" fontSize="11.5" fontFamily="monospace">    Day_Of_Week</text>
          <text x="14" y="134" fill="#475569" fontSize="11.5" fontFamily="monospace">    Is_Weekend</text>
        </g>

        {/* FACT_ADMISSIONS */}
        <g transform="translate(345, 70)">
          <rect width="230" height="290" rx="12" fill="#eef5ff" stroke="#1d4ed8" strokeWidth="2" />
          <rect width="230" height="38" rx="12" fill="#1d4ed8" />
          <rect y="24" width="230" height="14" fill="#1d4ed8" />
          <text x="16" y="24" fill="#ffffff" fontSize="13.5" fontWeight="800">FACT_ADMISSIONS</text>
          <text x="16" y="58" fill="#1e3a8a" fontSize="11.5" fontWeight="700" fontFamily="monospace">PK  Admission_ID</text>
          <text x="16" y="79" fill="#0f172a" fontSize="11.5" fontFamily="monospace">FK  Patient_ID</text>
          <text x="16" y="99" fill="#0f172a" fontSize="11.5" fontFamily="monospace">FK  Department_ID</text>
          <text x="16" y="119" fill="#0f172a" fontSize="11.5" fontFamily="monospace">FK  Bed_ID</text>
          <text x="16" y="139" fill="#0f172a" fontSize="11.5" fontFamily="monospace">FK  Admission_Date</text>
          <text x="16" y="159" fill="#0f172a" fontSize="11.5" fontFamily="monospace">    Discharge_Date (NULL ok)</text>
          <text x="16" y="179" fill="#0f172a" fontSize="11.5" fontFamily="monospace">    Admission_Type</text>
          <text x="16" y="199" fill="#0f172a" fontSize="11.5" fontFamily="monospace">    Patient_Status</text>
          <text x="16" y="219" fill="#059669" fontSize="11.5" fontWeight="700" fontFamily="monospace">    Length_of_Stay (Days)</text>
          <text x="16" y="239" fill="#059669" fontSize="11.5" fontWeight="700" fontFamily="monospace">    Occupied_Bed_Days</text>
          <text x="16" y="262" fill="#475569" fontSize="11" fontFamily="monospace">    Overlap_Collision_Flag</text>
          <text x="16" y="278" fill="#475569" fontSize="11" fontFamily="monospace">    Same_Day_Flag</text>
        </g>

        {/* DIM_DEPARTMENT */}
        <g transform="translate(690, 20)">
          <rect width="210" height="145" rx="10" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
          <rect width="210" height="34" rx="10" fill="#0b1f3a" />
          <rect y="22" width="210" height="12" fill="#0b1f3a" />
          <text x="14" y="22" fill="#ffffff" fontSize="12.5" fontWeight="700">DIM_DEPARTMENT</text>
          <text x="14" y="54" fill="#0f172a" fontSize="11.5" fontFamily="monospace">PK  Department_ID</text>
          <text x="14" y="74" fill="#475569" fontSize="11.5" fontFamily="monospace">    Department_Name</text>
          <text x="14" y="94" fill="#475569" fontSize="11.5" fontFamily="monospace">    Dept_Code (GEN/CAR/..)</text>
          <text x="14" y="114" fill="#059669" fontSize="11.5" fontWeight="700" fontFamily="monospace">    Bed_Capacity (Total=40)</text>
          <text x="14" y="134" fill="#475569" fontSize="11.5" fontFamily="monospace">    Clinical_Cluster</text>
        </g>

        {/* DIM_BED */}
        <g transform="translate(690, 260)">
          <rect width="210" height="145" rx="10" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
          <rect width="210" height="34" rx="10" fill="#0b1f3a" />
          <rect y="22" width="210" height="12" fill="#0b1f3a" />
          <text x="14" y="22" fill="#ffffff" fontSize="12.5" fontWeight="700">DIM_BED</text>
          <text x="14" y="54" fill="#0f172a" fontSize="11.5" fontFamily="monospace">PK  Bed_ID (CAR-B01..)</text>
          <text x="14" y="74" fill="#475569" fontSize="11.5" fontFamily="monospace">FK  Department_ID</text>
          <text x="14" y="94" fill="#475569" fontSize="11.5" fontFamily="monospace">    Ward_Wing</text>
          <text x="14" y="114" fill="#475569" fontSize="11.5" fontFamily="monospace">    Acuity_Tier (ICU/Gen)</text>
          <text x="14" y="134" fill="#475569" fontSize="11.5" fontFamily="monospace">    Active_Status</text>
        </g>
      </svg>
    </div>
  );
}
