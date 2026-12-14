# Excel Pivot Tables & Structured Formula Cross-Checks (Project #14)

## Six Mandatory Pivot Tables

1. **Department-wise Admissions**
   - Rows: `Department` | Values: `Count of Admission_ID` | Filters: `Admission_Month`, `Patient_Status`
2. **Monthly Admissions**
   - Rows: `Admission_Date` (Grouped by Months) | Columns: `Admission_Type` | Values: `Count of Admission_ID` | Filters: `Department`
3. **Average Length of Stay by Department**
   - Rows: `Department` | Values: `Average of Length_of_Stay` (`0.00`) | Filters: `Patient_Status = "Discharged"`
4. **Monthly Discharges**
   - Rows: `Discharge_Date` (Grouped by Months) | Values: `Count of Admission_ID` | Filters: `Patient_Status = "Discharged"`, `Department`
5. **Department-wise Bed Occupancy**
   - Source: Daily Census Bridge Table (`tblDailyCensus`)
   - Rows: `Department` | Values: `Sum of Deduplicated_Occupied_Bed_Days`, `Sum of Available_Bed_Days`, Calculated Field `=Occupied / Available`
6. **Daily Peak Hospital Load**
   - Rows: `Calendar_Date` (Sorted descending by `Occupied_Beds`) | Values: `Distinct Count of Bed_ID` | Filters: `Department`, `Calendar_Month`

## Structured Table Cross-Check Formulas (`tblAdmissions`)

- Total Admissions (`COUNTA`): `=COUNTA(tblAdmissions[Admission_ID])` -> `816`
- Discharged Patients (`COUNT`): `=COUNT(tblAdmissions[Length_of_Stay])` -> `788`
- Active In-House Patients (`COUNTIF`): `=COUNTIF(tblAdmissions[Patient_Status], "Admitted")` -> `28`
- Same-Day Discharges (`COUNTIFS`): `=COUNTIFS(tblAdmissions[Patient_Status], "Discharged", tblAdmissions[Length_of_Stay], 0)` -> `18`
- Average Length of Stay (`AVERAGE` + `IFERROR`): `=IFERROR(AVERAGE(tblAdmissions[Length_of_Stay]), 0)` -> `5.73`
- Department ALOS (`AVERAGEIF` + `IFERROR`): `=IFERROR(AVERAGEIF(tblAdmissions[Department], A10, tblAdmissions[Length_of_Stay]), 0)`
- Total Discharged Inpatient Days (`SUM`): `=SUM(tblAdmissions[Length_of_Stay])` -> `4513`
- Snapshot Occupied Beds on `2026-06-30` (`$B$2`): `=COUNTIFS(tblAdmissions[Admission_Date], "<="&$B$2, tblAdmissions[Discharge_Date], ">"&$B$2) + COUNTIFS(tblAdmissions[Admission_Date], "<="&$B$2, tblAdmissions[Discharge_Date], "")` -> `28`
