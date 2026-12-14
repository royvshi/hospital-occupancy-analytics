# Excel Power Query Cleaning Workflow (Project #14)

## 10-Step Transformation Procedure

1. **Import hospital dataset into Excel**: `Data → Get Data → From Text/CSV → public/data/hospital_admissions_raw.csv`, load to `Sheet1` as `tblRawAdmissions`.
2. **Open Power Query**: Select any cell in `tblRawAdmissions` → `Data → Get Data → From Table/Range`.
3. **Remove duplicate records**: Select `Admission_ID` → `Home → Remove Rows → Remove Duplicates` (removes 12 duplicate entries).
4. **Fix inconsistent department names**: Normalize casing and map shorthand (`Ortho` → `Orthopedics`, `Icu & Emergency` → `Emergency & ICU`).
5. **Use Trim and Clean**: `Transform → Format → Trim` then `Clean` on `Department`, `Admission_ID`, and `Bed_ID`.
6. **Convert date columns**: `Change Type → Using Locale → Date` on `Admission_Date` and `Discharge_Date`.
7. **Replace errors appropriately**: Filter out impossible records where `Discharge_Date < Admission_Date` (2 quarantined rows).
8. **Handle missing discharge dates without removing active patients**: Keep `null` values in `Discharge_Date`; add conditional column `[Patient_Status]` (`Admitted` if `null`, else `Discharged`).
9. **Remove unnecessary columns**: Drop temporary helper/audit columns before loading.
10. **Load cleaned data back into Excel**: `Close & Load To → Table → New Worksheet (Cleaned_Admissions)` named `tblAdmissions`.

See `excel/hospital_cleaning.pq` for the complete Power Query M script.
