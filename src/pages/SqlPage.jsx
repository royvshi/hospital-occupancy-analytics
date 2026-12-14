import React, { useState } from 'react';
import { ServerCog, Database } from 'lucide-react';
import CodeBlock from '../components/CodeBlock';
import SyntheticNotice from '../components/SyntheticNotice';

const SQL_MODULES = [
  {
    id: 'ddl',
    title: '1. CREATE TABLE DDL Statements',
    summary:
      'Defines normalized dimension and fact tables with primary/foreign keys, check constraints for non-negative capacity, and nullable Discharge_Date for active in-house patients.',
    code: `-- ============================================================
-- ORACLE SQL DDL: HOSPITAL ADMISSIONS & BED OCCUPANCY SCHEMA
-- ============================================================
CREATE TABLE DIM_DEPARTMENT (
    DEPARTMENT_ID    VARCHAR2(10)  PRIMARY KEY,
    DEPARTMENT_NAME  VARCHAR2(50)  NOT NULL UNIQUE,
    BED_CAPACITY     NUMBER(4)     NOT NULL CHECK (BED_CAPACITY > 0)
);

CREATE TABLE DIM_BED (
    BED_ID           VARCHAR2(15)  PRIMARY KEY,
    DEPARTMENT_ID    VARCHAR2(10)  NOT NULL REFERENCES DIM_DEPARTMENT(DEPARTMENT_ID),
    IS_ACTIVE        CHAR(1)       DEFAULT 'Y' CHECK (IS_ACTIVE IN ('Y','N'))
);

CREATE TABLE FACT_ADMISSIONS (
    ADMISSION_ID     VARCHAR2(20)  PRIMARY KEY,
    PATIENT_ID       VARCHAR2(20)  NOT NULL,
    DEPARTMENT_NAME  VARCHAR2(50)  NOT NULL,
    ADMISSION_DATE   DATE          NOT NULL,
    DISCHARGE_DATE   DATE          NULL, -- NULL allowed for active patients
    BED_ID           VARCHAR2(15)  NOT NULL REFERENCES DIM_BED(BED_ID),
    BED_CAPACITY     NUMBER(4)     NOT NULL,
    PATIENT_STATUS   VARCHAR2(20)  NOT NULL CHECK (PATIENT_STATUS IN ('Discharged','Admitted')),
    ADMISSION_TYPE   VARCHAR2(35)  NOT NULL,
    GENDER           VARCHAR2(10)  NOT NULL,
    AGE              NUMBER(3)     CHECK (AGE >= 0 AND AGE <= 120),
    LENGTH_OF_STAY   NUMBER(5)     NULL,
    DATA_ORIGIN      VARCHAR2(30)  DEFAULT 'SYNTHETIC_SAMPLE',
    CONSTRAINT CHK_DISCHARGE_ORDER CHECK (DISCHARGE_DATE IS NULL OR DISCHARGE_DATE >= ADMISSION_DATE)
);`,
  },
  {
    id: 'load',
    title: '2. INSERT & SQL*Loader Instructions',
    summary:
      'Shows both direct INSERT syntax (using TO_DATE) and bulk loading from hospital_admissions_cleaned.csv using Oracle SQL*Loader (sqlldr).',
    code: `-- Direct Sample INSERT (demonstrating Discharged, Same-Day, and Active NULL)
INSERT INTO FACT_ADMISSIONS (
    PATIENT_ID, ADMISSION_ID, DEPARTMENT_NAME, ADMISSION_DATE, DISCHARGE_DATE,
    BED_ID, BED_CAPACITY, PATIENT_STATUS, ADMISSION_TYPE, GENDER, AGE, LENGTH_OF_STAY
) VALUES (
    'SYN-PT-5012', 'ADM-2026-1001', 'Cardiology',
    TO_DATE('2026-01-05', 'YYYY-MM-DD'), TO_DATE('2026-01-11', 'YYYY-MM-DD'),
    'CAR-B01', 7, 'Discharged', 'Emergency', 'Male', 62, 6
);

-- Bulk Load Control File (hospital_admissions.ctl) for SQL*Loader:
-- OPTIONS (SKIP=1)
-- LOAD DATA
-- INFILE 'hospital_admissions_cleaned.csv'
-- INTO TABLE FACT_ADMISSIONS
-- FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
-- TRAILING NULLCOLS
-- (
--   PATIENT_ID, ADMISSION_ID, DEPARTMENT_NAME,
--   ADMISSION_DATE DATE "YYYY-MM-DD",
--   DISCHARGE_DATE DATE "YYYY-MM-DD" NULLIF DISCHARGE_DATE=BLANKS,
--   BED_ID, BED_CAPACITY, PATIENT_STATUS, ADMISSION_TYPE,
--   GENDER, AGE, LENGTH_OF_STAY NULLIF LENGTH_OF_STAY=BLANKS
-- )`,
  },
  {
    id: 'dept_adm',
    title: '3. Department-Wise Admission Queries',
    summary:
      'Counts total admissions, discharged patients, active patients, and admission percentage share per clinical department.',
    code: `SELECT
    DEPARTMENT_NAME,
    MAX(BED_CAPACITY) AS LICENSED_BEDS,
    COUNT(*) AS TOTAL_ADMISSIONS,
    SUM(CASE WHEN PATIENT_STATUS = 'Discharged' THEN 1 ELSE 0 END) AS DISCHARGED_CNT,
    SUM(CASE WHEN DISCHARGE_DATE IS NULL THEN 1 ELSE 0 END) AS ACTIVE_CNT,
    ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 2) AS ADMISSION_SHARE_PCT
FROM FACT_ADMISSIONS
GROUP BY DEPARTMENT_NAME
ORDER BY TOTAL_ADMISSIONS DESC;`,
  },
  {
    id: 'alos',
    title: '4. Average Length-of-Stay (ALOS) Queries',
    summary:
      'Computes ALOS strictly over discharged patients (DISCHARGE_DATE IS NOT NULL), preventing active patients from distorting the average.',
    code: `-- Hospital-Wide & Department ALOS (Discharged Patients Only)
SELECT
    NVL(DEPARTMENT_NAME, 'ALL DEPARTMENTS') AS DEPARTMENT_SCOPE,
    COUNT(*) AS DISCHARGED_PATIENTS,
    SUM(DISCHARGE_DATE - ADMISSION_DATE) AS TOTAL_INPATIENT_DAYS,
    ROUND(AVG(DISCHARGE_DATE - ADMISSION_DATE), 2) AS AVG_LENGTH_OF_STAY,
    MIN(DISCHARGE_DATE - ADMISSION_DATE) AS MIN_LOS_SAME_DAY,
    MAX(DISCHARGE_DATE - ADMISSION_DATE) AS MAX_LOS_DAYS
FROM FACT_ADMISSIONS
WHERE DISCHARGE_DATE IS NOT NULL
GROUP BY ROLLUP(DEPARTMENT_NAME)
ORDER BY AVG_LENGTH_OF_STAY DESC NULLS LAST;`,
  },
  {
    id: 'monthly',
    title: '5. Monthly Admission Trends',
    summary:
      'Aggregates monthly inpatient admissions and calculates month-over-month volume change using Oracle LAG() analytic window function.',
    code: `WITH MONTHLY_COUNTS AS (
    SELECT
        TO_CHAR(ADMISSION_DATE, 'YYYY-MM') AS ADMISSION_MONTH,
        COUNT(*) AS MONTHLY_ADMISSIONS
    FROM FACT_ADMISSIONS
    GROUP BY TO_CHAR(ADMISSION_DATE, 'YYYY-MM')
)
SELECT
    ADMISSION_MONTH,
    MONTHLY_ADMISSIONS,
    LAG(MONTHLY_ADMISSIONS) OVER (ORDER BY ADMISSION_MONTH) AS PREV_MONTH_ADMISSIONS,
    MONTHLY_ADMISSIONS - LAG(MONTHLY_ADMISSIONS) OVER (ORDER BY ADMISSION_MONTH) AS MOM_CHANGE
FROM MONTHLY_COUNTS
ORDER BY ADMISSION_MONTH;`,
  },
  {
    id: 'discharges',
    title: '6. Discharge Analysis & Same-Day Check',
    summary:
      'Tracks monthly completed discharges and separately measures Test Case 1 same-day discharge cases where Discharge_Date = Admission_Date.',
    code: `SELECT
    TO_CHAR(DISCHARGE_DATE, 'YYYY-MM') AS DISCHARGE_MONTH,
    COUNT(*) AS TOTAL_DISCHARGES,
    SUM(CASE WHEN DISCHARGE_DATE = ADMISSION_DATE THEN 1 ELSE 0 END) AS SAME_DAY_DISCHARGES,
    ROUND(AVG(DISCHARGE_DATE - ADMISSION_DATE), 2) AS MONTHLY_DISCHARGE_ALOS
FROM FACT_ADMISSIONS
WHERE DISCHARGE_DATE IS NOT NULL
GROUP BY TO_CHAR(DISCHARGE_DATE, 'YYYY-MM')
ORDER BY DISCHARGE_MONTH;`,
  },
  {
    id: 'occupancy',
    title: '7. Deduplicated Bed Occupancy Calculations',
    summary:
      'Expands stays across an Oracle CONNECT BY calendar spine and uses COUNT(DISTINCT BED_ID) per day so overlapping stays NEVER double-count bed occupancy.',
    code: `-- Daily & Period Bed Occupancy % with Overlap Deduplication
WITH CALENDAR_DAYS AS (
    SELECT DATE '2026-01-01' + LEVEL - 1 AS CAL_DATE
    FROM DUAL
    CONNECT BY LEVEL <= (DATE '2026-06-30' - DATE '2026-01-01' + 1)
),
DAILY_OCCUPIED_BEDS AS (
    SELECT
        c.CAL_DATE,
        f.DEPARTMENT_NAME,
        COUNT(DISTINCT f.BED_ID) AS OCCUPIED_BEDS_DEDUP
    FROM CALENDAR_DAYS c
    JOIN FACT_ADMISSIONS f
      ON c.CAL_DATE >= f.ADMISSION_DATE
     AND (
          (f.DISCHARGE_DATE IS NULL AND c.CAL_DATE <= DATE '2026-06-30')
       OR (f.DISCHARGE_DATE = f.ADMISSION_DATE AND c.CAL_DATE = f.ADMISSION_DATE)
       OR (f.DISCHARGE_DATE > f.ADMISSION_DATE AND c.CAL_DATE < f.DISCHARGE_DATE)
     )
    GROUP BY c.CAL_DATE, f.DEPARTMENT_NAME
)
SELECT
    d.DEPARTMENT_NAME,
    d.BED_CAPACITY,
    SUM(NVL(o.OCCUPIED_BEDS_DEDUP, 0)) AS OCCUPIED_BED_DAYS,
    d.BED_CAPACITY * 181 AS AVAILABLE_BED_DAYS,
    ROUND(SUM(NVL(o.OCCUPIED_BEDS_DEDUP, 0)) * 100.0 / (d.BED_CAPACITY * 181), 2) AS BED_OCCUPANCY_PCT
FROM DIM_DEPARTMENT d
LEFT JOIN DAILY_OCCUPIED_BEDS o ON d.DEPARTMENT_NAME = o.DEPARTMENT_NAME
GROUP BY d.DEPARTMENT_NAME, d.BED_CAPACITY
ORDER BY BED_OCCUPANCY_PCT DESC;`,
  },
  {
    id: 'peak',
    title: '8. Peak-Load Day Identification',
    summary:
      'Ranks calendar dates by total distinct occupied beds across the 40-bed hospital to identify days breaching 85% and 90% capacity thresholds.',
    code: `WITH CALENDAR_DAYS AS (
    SELECT DATE '2026-01-01' + LEVEL - 1 AS CAL_DATE
    FROM DUAL
    CONNECT BY LEVEL <= (DATE '2026-06-30' - DATE '2026-01-01' + 1)
),
DAILY_CENSUS AS (
    SELECT
        c.CAL_DATE,
        COUNT(DISTINCT f.BED_ID) AS OCCUPIED_BEDS,
        ROUND(COUNT(DISTINCT f.BED_ID) * 100.0 / 40, 1) AS OCCUPANCY_PCT
    FROM CALENDAR_DAYS c
    JOIN FACT_ADMISSIONS f
      ON c.CAL_DATE >= f.ADMISSION_DATE
     AND (
          (f.DISCHARGE_DATE IS NULL AND c.CAL_DATE <= DATE '2026-06-30')
       OR (f.DISCHARGE_DATE = f.ADMISSION_DATE AND c.CAL_DATE = f.ADMISSION_DATE)
       OR (f.DISCHARGE_DATE > f.ADMISSION_DATE AND c.CAL_DATE < f.DISCHARGE_DATE)
     )
    GROUP BY c.CAL_DATE
)
SELECT CAL_DATE, OCCUPIED_BEDS, OCCUPANCY_PCT,
       CASE WHEN OCCUPANCY_PCT >= 90 THEN 'CRITICAL (>=90%)'
            WHEN OCCUPANCY_PCT >= 85 THEN 'STRAIN (>=85%)'
            ELSE 'NORMAL' END AS CAPACITY_ALERT
FROM DAILY_CENSUS
ORDER BY OCCUPIED_BEDS DESC, CAL_DATE ASC
FETCH FIRST 10 ROWS ONLY;`,
  },
  {
    id: 'nulls',
    title: '9. Handling NULL Discharge Dates (Active Census)',
    summary:
      'Demonstrates how active patients with NULL Discharge_Date are queried for current point-in-time occupied beds without fabricating a fake discharge date.',
    code: `-- Point-in-Time Snapshot Census on Reporting Cutoff Date (2026-06-30)
SELECT
    DEPARTMENT_NAME,
    COUNT(DISTINCT BED_ID) AS CURRENT_OCCUPIED_BEDS,
    MAX(BED_CAPACITY) AS DEPT_CAPACITY,
    MAX(BED_CAPACITY) - COUNT(DISTINCT BED_ID) AS AVAILABLE_BEDS,
    ROUND(COUNT(DISTINCT BED_ID) * 100.0 / MAX(BED_CAPACITY), 1) AS SNAPSHOT_OCCUPANCY_PCT
FROM FACT_ADMISSIONS
WHERE ADMISSION_DATE <= DATE '2026-06-30'
  AND (DISCHARGE_DATE IS NULL OR DISCHARGE_DATE > DATE '2026-06-30')
GROUP BY DEPARTMENT_NAME
ORDER BY SNAPSHOT_OCCUPANCY_PCT DESC;`,
  },
  {
    id: 'overlaps',
    title: '10. Identifying Overlapping Stays',
    summary:
      'Self-joins FACT_ADMISSIONS on identical Bed_ID to flag overlapping stay intervals for clerical audit and prevent double counting.',
    code: `SELECT
    a.BED_ID,
    a.DEPARTMENT_NAME,
    a.ADMISSION_ID AS PRIMARY_ADMISSION_ID,
    a.ADMISSION_DATE AS PRIMARY_START,
    NVL(a.DISCHARGE_DATE, DATE '2026-06-30') AS PRIMARY_END,
    b.ADMISSION_ID AS OVERLAPPING_ADMISSION_ID,
    b.ADMISSION_DATE AS OVERLAP_START,
    NVL(b.DISCHARGE_DATE, DATE '2026-06-30') AS OVERLAP_END
FROM FACT_ADMISSIONS a
JOIN FACT_ADMISSIONS b
  ON a.BED_ID = b.BED_ID
 AND a.ADMISSION_ID < b.ADMISSION_ID
 AND a.ADMISSION_DATE < NVL(b.DISCHARGE_DATE, DATE '2026-06-30')
 AND b.ADMISSION_DATE < NVL(a.DISCHARGE_DATE, DATE '2026-06-30')
ORDER BY a.ADMISSION_DATE, a.BED_ID;`,
  },
];

export default function SqlPage({ isCustomData, fileName, onOpenUpload }) {
  const [selectedId, setSelectedId] = useState('ddl');
  const activeQuery = SQL_MODULES.find((m) => m.id === selectedId) || SQL_MODULES[0];

  return (
    <div>
      <SyntheticNotice
        isCustomData={isCustomData}
        fileName={fileName}
        onOpenUpload={onOpenUpload}
      />

      <div className="section-header">
        <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <ServerCog size={20} color="var(--accent-blue)" />
          Oracle SQL Analysis &amp; Database Queries
        </h2>
        <p className="section-subtitle">
          Complete Oracle Database 19c/21c SQL suite covering DDL, SQL*Loader, ALOS, bed occupancy calendar expansion, peak load ranking, NULL handling, and overlap audits.
        </p>
      </div>

      <div className="split-sidebar-grid">
        {/* Left Query Selector */}
        <div className="card" style={{ padding: 14 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', padding: '4px 8px 10px' }}>
            10 Oracle SQL Modules
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {SQL_MODULES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedId(m.id)}
                className={`btn btn-sm ${selectedId === m.id ? 'btn-primary' : 'btn-outline'}`}
                style={{ justifyContent: 'flex-start', textAlign: 'left', height: 'auto', padding: '9px 12px', whiteSpace: 'normal' }}
              >
                <Database size={14} style={{ flexShrink: 0 }} />
                <span>{m.title}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Right Query Detail */}
        <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <span className="badge badge-blue" style={{ marginBottom: 8 }}>Oracle SQL Syntax</span>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 19, fontWeight: 700, marginBottom: 6 }}>
              {activeQuery.title}
            </h3>
            <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              {activeQuery.summary}
            </p>
          </div>

          <CodeBlock title={`sql/${activeQuery.id}.sql`} language="sql" code={activeQuery.code} />
        </div>
      </div>
    </div>
  );
}
