# Star Schema Architecture (Project #14)

## Dimensional Model
- **Fact Table**: `FACT_ADMISSIONS` (Grain: 1 row per unique `Admission_ID`)
- **Dimension Tables**:
  - `DIM_DEPARTMENT` (`Department_ID`, `Department_Name`, `Bed_Capacity`)
  - `DIM_BED` (`Bed_ID`, `Department_ID`, `Is_Active`)
  - `DIM_PATIENT` (`Patient_ID`, `Gender`, `Latest_Age`, `Data_Origin`)
  - `DIM_DATE` (`Date_Key`, `Year_Month`, `Month_Name`, `Quarter`, `Day_Of_Week`)

## Relationships (`1 : *` Single-Direction)
- `DIM_DEPARTMENT[Department_Name]` -> `FACT_ADMISSIONS[Department_Name]`
- `DIM_BED[Bed_ID]` -> `FACT_ADMISSIONS[Bed_ID]`
- `DIM_PATIENT[Patient_ID]` -> `FACT_ADMISSIONS[Patient_ID]`
- `DIM_DATE[Date_Key]` -> `FACT_ADMISSIONS[Admission_Date]`
