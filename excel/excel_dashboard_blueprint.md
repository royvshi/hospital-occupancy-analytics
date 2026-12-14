# Excel Interactive Dashboard Blueprint (Project #14)

## Dedicated Worksheet: `Dashboard`
- Disable worksheet gridlines (`View → Show → Gridlines` unchecked) and use soft `#F4F7FA` / `#EEF5FF` card shading.
- Top KPI Banner (5 linked cards):
  1. Total Admissions
  2. Occupied Beds (Snapshot)
  3. Available Beds (Snapshot)
  4. Average Length of Stay (Days)
  5. Bed Occupancy Percentage (%)
- Four Synchronized PivotCharts:
  1. Department-wise Admissions (Clustered Column Chart)
  2. Monthly Admissions Trend (Line Chart)
  3. Daily Hospital Occupancy Trend (Area Chart with 40-bed capacity line)
  4. Top 10 Peak Hospital Load Days (Bar Chart highlighting >=85% strain)
- Three Interactive Slicers (`Insert → Slicer`, linked via `Report Connections` to all PivotTables):
  1. `Department`
  2. `Admission_Month`
  3. `Admission_Type`
