# Data Quality Report (Synthetic Sample Dataset)

**Notice:** All records in `public/data/hospital_admissions_*.csv` are **100% synthetic sample data** generated deterministically for Project #14 demonstration.

## Summary Metrics
- **Raw Records Imported**: `830`
- **Exact Duplicate `Admission_ID` Rows Removed**: `12`
- **Invalid Date Order (`Discharge_Date < Admission_Date`) Quarantined**: `2`
- **Cleaned Analytical Records**: `816` (`788` Discharged, `28` Active Admitted)
- **Messy Department Strings Standardized**: `25`
- **Mixed Non-ISO Date Strings Normalized**: `53`

## Test Case Verification Results
1. **Same-Day Discharge (`TC1`)**: `18` records preserved (`Length_of_Stay = 0` calendar days; `1` turnover bed-day).
2. **Missing Discharge Date (`TC2`)**: `28` records preserved with `Patient_Status = 'Admitted'` and `Length_of_Stay = NULL`.
3. **Overlapping Patient Stays (`TC3`)**: `6` collision pairs (`12` tagged rows) detected on shared `Bed_ID` intervals; naive bed-day sum (`4,711`) reduced by `32` duplicate bed-days to deduplicated `4,679` bed-days (`64.63%` overall occupancy).
4. **20-Patient Manual LOS Audit**: `20 / 20` sampled records match manual subtraction (`VERIFIED`).
