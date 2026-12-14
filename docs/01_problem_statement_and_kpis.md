# Problem Statement & Official KPI Definitions (Project #14)

## Problem Statement
Hospital administration teams rely on accurate inpatient census tracking to prevent emergency department boarding delays, manage nursing shift staffing, and maintain safe sanitation turnaround windows. Raw hospital encounter logs frequently contain duplicate admission rows, inconsistent department spelling, mixed date formats, blank discharge timestamps for active patients, and overlapping ward transfers. This project builds an end-to-end analytics pipeline across Python, Oracle SQL, Excel Power Query & Pivot Tables, Power BI, and React.js to deliver reliable, capacity-normalized insights.

## Official KPI Definitions & Date Rules

1. **Average Length of Stay (ALOS)**:
   `Total Length of Stay of Discharged Patients / Number of Discharged Patients`
   - Calendar-day difference (`Discharge_Date - Admission_Date`).
   - Same-day discharge evaluates to `0` calendar days (with `1` inclusive bed turnover slot recorded for bed utilization).
   - Active patients (`Discharge_Date IS NULL`) are excluded from ALOS numerator and denominator.

2. **Bed Occupancy Percentage (Period Utilization)**:
   `(Deduplicated Occupied Bed-Days / Total Available Bed-Days) * 100`
   - Evaluated against licensed bed capacity (`40` total beds across 6 departments; `7,240` bed-days over 181 days from `2026-01-01` to `2026-06-30`).
   - Deduplicates `(Bed_ID, Calendar_Date)` so overlapping ward-transfer records never double-count occupancy.

3. **Point-in-Time Occupied Beds vs Period Bed-Days**:
   - **Occupied Beds (Snapshot on `2026-06-30`)**: Distinct beds with `Admission_Date <= 2026-06-30` and (`Discharge_Date IS NULL` or `Discharge_Date > 2026-06-30`). Result: `28 / 40` beds (`70.0%`).
   - **Available Beds (Snapshot)**: `Total Capacity in Scope - Snapshot Occupied Beds` (`12` beds).
