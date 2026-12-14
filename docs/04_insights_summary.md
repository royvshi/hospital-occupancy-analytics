# Analytical Insights Summary (Synthetic Demonstration)

> Note: Findings below are computed from the **synthetic sample dataset** (`2026-01-01` to `2026-06-30`, 40 licensed beds) to validate analytical logic across Python, Oracle SQL, Excel, Power BI, and React.

1. **Top Admission Department**: General Medicine leads overall intake volume (`11` beds).
2. **Highest Bed Occupancy & Longest ALOS**: Intensive/specialty units (`Emergency & ICU`, `Neurology`, `Cardiology`) exhibit longer average stays and elevated capacity pressure compared with `Pediatrics`.
3. **Peak Admission Months**: March 2026 and May 2026 demonstrate seasonal intake surges seeded to evaluate surge detection.
4. **Hospital-Wide ALOS**: `5.73` days across `788` discharged encounters (`4,513` total discharged inpatient days).
5. **Peak Hospital Load Days**: Top single-day census hits `39 / 40` beds (`97.5%`) on `2026-06-28`, followed by `37 / 40` beds (`92.5%`) on `2026-03-19`, `2026-03-20`, `2026-05-19`, `2026-05-23`, and `2026-06-29`.
6. **Capacity Pressure**: Days exceeding `85%` and `90%` occupancy highlight exact intervals requiring surge-bed flexing and morning discharge prioritization.
