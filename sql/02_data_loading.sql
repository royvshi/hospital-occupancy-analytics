-- ============================================================================
-- Project #14: Hospital Admissions and Bed Occupancy Dashboard
-- File: sql/02_data_loading.sql
-- Purpose: Seed Dimension Tables + Sample INSERT + SQL*Loader Instructions
-- ============================================================================

INSERT INTO DIM_DEPARTMENT (DEPARTMENT_ID, DEPARTMENT_NAME, BED_CAPACITY) VALUES ('GEN', 'General Medicine', 11);
INSERT INTO DIM_DEPARTMENT (DEPARTMENT_ID, DEPARTMENT_NAME, BED_CAPACITY) VALUES ('CAR', 'Cardiology', 7);
INSERT INTO DIM_DEPARTMENT (DEPARTMENT_ID, DEPARTMENT_NAME, BED_CAPACITY) VALUES ('ORT', 'Orthopedics', 6);
INSERT INTO DIM_DEPARTMENT (DEPARTMENT_ID, DEPARTMENT_NAME, BED_CAPACITY) VALUES ('ICU', 'Emergency & ICU', 6);
INSERT INTO DIM_DEPARTMENT (DEPARTMENT_ID, DEPARTMENT_NAME, BED_CAPACITY) VALUES ('NEU', 'Neurology', 5);
INSERT INTO DIM_DEPARTMENT (DEPARTMENT_ID, DEPARTMENT_NAME, BED_CAPACITY) VALUES ('PED', 'Pediatrics', 5);
COMMIT;

-- Populate DIM_BED dynamically using Oracle CONNECT BY sequence
INSERT INTO DIM_BED (BED_ID, DEPARTMENT_ID)
SELECT
    d.DEPARTMENT_ID || '-B' || LPAD(LEVEL, 2, '0'),
    d.DEPARTMENT_ID
FROM DIM_DEPARTMENT d
CONNECT BY LEVEL <= d.BED_CAPACITY
   AND PRIOR d.DEPARTMENT_ID = d.DEPARTMENT_ID
   AND PRIOR DBMS_RANDOM.VALUE IS NOT NULL;
COMMIT;

-- Sample INSERT demonstrating Discharged, Same-Day, and Active NULL records
INSERT INTO FACT_ADMISSIONS (
    PATIENT_ID, ADMISSION_ID, DEPARTMENT_NAME, ADMISSION_DATE, DISCHARGE_DATE,
    BED_ID, BED_CAPACITY, PATIENT_STATUS, ADMISSION_TYPE, GENDER, AGE, LENGTH_OF_STAY, DATA_ORIGIN
) VALUES (
    'SYN-PT-5012', 'ADM-2026-1001', 'Cardiology',
    TO_DATE('2026-01-05', 'YYYY-MM-DD'), TO_DATE('2026-01-11', 'YYYY-MM-DD'),
    'CAR-B01', 7, 'Discharged', 'Emergency', 'Male', 62, 6, 'SYNTHETIC_SAMPLE'
);

-- ============================================================================
-- Bulk Load Command via SQL*Loader (run from shell after cleaning CSV):
-- sqlldr userid=hospital_user/password@ORCLPDB1 control=hospital_admissions.ctl
--
-- Control File (hospital_admissions.ctl):
-- OPTIONS (SKIP=1)
-- LOAD DATA
-- INFILE '../public/data/hospital_admissions_cleaned.csv'
-- INTO TABLE FACT_ADMISSIONS
-- FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"'
-- TRAILING NULLCOLS
-- (
--   PATIENT_ID, ADMISSION_ID, DEPARTMENT_NAME,
--   ADMISSION_DATE DATE "YYYY-MM-DD",
--   DISCHARGE_DATE DATE "YYYY-MM-DD" NULLIF DISCHARGE_DATE=BLANKS,
--   BED_ID, BED_CAPACITY, PATIENT_STATUS, ADMISSION_TYPE,
--   GENDER, AGE, LENGTH_OF_STAY NULLIF LENGTH_OF_STAY=BLANKS,
--   DATA_ORIGIN, TEST_CASE_TAG
-- )
-- ============================================================================
