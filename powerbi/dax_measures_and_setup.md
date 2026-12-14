# Power BI Desktop Setup, Star Schema & DAX Measures (Project #14)

## 1. Data Model (Star Schema)
Connect Power BI to `public/data/hospital_admissions_cleaned.csv` (or Oracle view `VW_CLEAN_HOSPITAL_ADMISSIONS`).
Create `1:*` single-direction relationships from:
- `DIM_DEPARTMENT[Department_Name]` -> `FACT_ADMISSIONS[Department]`
- `DIM_BED[Bed_ID]` -> `FACT_ADMISSIONS[Bed_ID]`
- `DIM_PATIENT[Patient_ID]` -> `FACT_ADMISSIONS[Patient_ID]`
- `DIM_DATE[Date_Key]` -> `FACT_ADMISSIONS[Admission_Date]` (active) & `Discharge_Date` (inactive)

## 2. Core DAX Measures

```dax
Total Admissions = COUNTROWS(FACT_ADMISSIONS)

Total Discharged Patients =
CALCULATE(COUNTROWS(FACT_ADMISSIONS), FACT_ADMISSIONS[Patient_Status] = "Discharged")

Average Length of Stay (Days) =
AVERAGEX(
    FILTER(FACT_ADMISSIONS, NOT(ISBLANK(FACT_ADMISSIONS[Discharge_Date]))),
    DATEDIFF(FACT_ADMISSIONS[Admission_Date], FACT_ADMISSIONS[Discharge_Date], DAY)
)

Deduplicated Occupied Bed-Days =
SUMX(
    VALUES(DIM_DATE[Date_Key]),
    VAR CurrentDay = DIM_DATE[Date_Key]
    RETURN
        CALCULATE(
            DISTINCTCOUNT(FACT_ADMISSIONS[Bed_ID]),
            REMOVEFILTERS(DIM_DATE),
            FACT_ADMISSIONS[Admission_Date] <= CurrentDay,
            (
                (ISBLANK(FACT_ADMISSIONS[Discharge_Date]) && CurrentDay <= DATE(2026, 6, 30)) ||
                (FACT_ADMISSIONS[Discharge_Date] = FACT_ADMISSIONS[Admission_Date] && CurrentDay = FACT_ADMISSIONS[Admission_Date]) ||
                (FACT_ADMISSIONS[Discharge_Date] > FACT_ADMISSIONS[Admission_Date] && CurrentDay < FACT_ADMISSIONS[Discharge_Date])
            )
        )
)

Available Bed-Days =
COUNTROWS(VALUES(DIM_DATE[Date_Key])) * SUM(DIM_DEPARTMENT[Bed_Capacity])

Bed Occupancy % =
DIVIDE([Deduplicated Occupied Bed-Days], [Available Bed-Days], 0)
```

## 3. Slicers & Drill-Down
- Add slicers for `DIM_DEPARTMENT[Department_Name]`, `DIM_DATE[Year_Month]`, `FACT_ADMISSIONS[Admission_Type]`, and `FACT_ADMISSIONS[Patient_Status]`.
- Enable hierarchy drill-down: `Year-Month → Calendar Date` on Daily Occupancy Area Chart and `Department → Bed_ID` on Occupancy Matrix.
