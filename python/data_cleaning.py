"""
Project #14: Hospital Admissions and Bed Occupancy Dashboard
Standalone Python Data Cleaning, Validation, and Occupancy Verification Pipeline
"""

from pathlib import Path
import numpy as np
import pandas as pd

CUTOFF_DATE = pd.Timestamp("2026-06-30")
START_DATE = pd.Timestamp("2026-01-01")
TOTAL_BEDS = 40

DEPT_CANONICAL_MAP = {
    "general medicine": ("General Medicine", 11),
    "gen medicine": ("General Medicine", 11),
    "cardiology": ("Cardiology", 7),
    "orthopedics": ("Orthopedics", 6),
    "ortho": ("Orthopedics", 6),
    "emergency & icu": ("Emergency & ICU", 6),
    "icu & emergency": ("Emergency & ICU", 6),
    "neurology": ("Neurology", 5),
    "pediatrics": ("Pediatrics", 5),
}


def parse_mixed_date(series: pd.Series) -> pd.Series:
    """Parse ISO YYYY-MM-DD, YYYY/MM/DD, and DD/MM/YYYY date strings safely."""
    cleaned = series.astype(str).str.strip().replace({"": np.nan, "nan": np.nan, "None": np.nan})
    iso_parsed = pd.to_datetime(cleaned, format="%Y-%m-%d", errors="coerce")
    slash_ymd = pd.to_datetime(cleaned, format="%Y/%m/%d", errors="coerce")
    dmy_parsed = pd.to_datetime(cleaned, format="%d/%m/%Y", errors="coerce")
    return iso_parsed.fillna(slash_ymd).fillna(dmy_parsed)


def run_cleaning_pipeline(raw_csv_path: Path, clean_csv_path: Path, quarantine_csv_path: Path) -> dict:
    # 1. Load raw CSV preserving identifiers as strings
    df = pd.read_csv(raw_csv_path, dtype={"Patient_ID": str, "Admission_ID": str, "Bed_ID": str})
    raw_row_count = len(df)

    # 2. Remove exact duplicate Admission_ID records
    df = df.drop_duplicates(subset=["Admission_ID"], keep="first").copy()
    duplicates_removed = raw_row_count - len(df)

    # 3. Clean whitespace and standardize department names
    dept_key = (
        df["Department"]
        .astype(str)
        .str.strip()
        .str.replace(r"\s+", " ", regex=True)
        .str.lower()
    )
    df["Department"] = dept_key.map(lambda k: DEPT_CANONICAL_MAP.get(k, (k.title(), 10))[0])
    df["Bed_Capacity"] = dept_key.map(lambda k: DEPT_CANONICAL_MAP.get(k, ("", 10))[1])

    # 4. Parse mixed date columns
    df["Admission_Date"] = parse_mixed_date(df["Admission_Date"])
    df["Discharge_Date"] = parse_mixed_date(df["Discharge_Date"])

    # 5. Quarantine invalid records (missing admission date or Discharge < Admission)
    invalid_mask = df["Admission_Date"].isna() | (
        df["Discharge_Date"].notna() & (df["Discharge_Date"] < df["Admission_Date"])
    )
    quarantine_df = df[invalid_mask].copy()
    clean_df = df[~invalid_mask].copy()

    # 6. Handle missing discharge dates (preserve active patients as Admitted)
    clean_df["Patient_Status"] = np.where(clean_df["Discharge_Date"].isna(), "Admitted", "Discharged")

    # 7. Calculate Length of Stay (calendar days; 0 for same-day; NaN for active patients)
    clean_df["Length_of_Stay"] = (clean_df["Discharge_Date"] - clean_df["Admission_Date"]).dt.days

    # 8. Detect overlapping stays on the same Bed_ID (Test Case 3)
    clean_df = clean_df.sort_values(["Bed_ID", "Admission_Date", "Admission_ID"]).reset_index(drop=True)
    effective_end = clean_df["Discharge_Date"].fillna(CUTOFF_DATE)
    prev_end = effective_end.groupby(clean_df["Bed_ID"]).shift(1)
    clean_df["Overlap_Flag"] = np.where(
        prev_end.notna() & (clean_df["Admission_Date"] < prev_end),
        "OVERLAP_DETECTED",
        "OK",
    )

    # 9. Compute deduplicated Occupied Bed-Days via daily calendar expansion
    occupied_pairs = set()
    naive_bed_days = 0
    for _, row in clean_df.iterrows():
        start = row["Admission_Date"]
        if pd.isna(row["Discharge_Date"]):
            days = pd.date_range(start, CUTOFF_DATE, freq="D")
        elif row["Discharge_Date"] == start:
            days = [start]  # Test Case 1: same-day turnover bed slot
        else:
            days = pd.date_range(start, row["Discharge_Date"] - pd.Timedelta(days=1), freq="D")
        naive_bed_days += len(days)
        for d in days:
            if START_DATE <= d <= CUTOFF_DATE:
                occupied_pairs.add((row["Bed_ID"], d))

    total_days = (CUTOFF_DATE - START_DATE).days + 1
    available_bed_days = TOTAL_BEDS * total_days
    dedup_occupied_days = len(occupied_pairs)
    occupancy_pct = round((dedup_occupied_days / available_bed_days) * 100, 2)

    discharged = clean_df[clean_df["Patient_Status"] == "Discharged"]
    alos = round(float(discharged["Length_of_Stay"].mean()), 2)

    # 10. Sort chronologically and export cleaned + quarantined CSVs
    clean_df = clean_df.sort_values(["Admission_Date", "Admission_ID"]).reset_index(drop=True)
    clean_df.to_csv(clean_csv_path, index=False, date_format="%Y-%m-%d")
    quarantine_df.to_csv(quarantine_csv_path, index=False, date_format="%Y-%m-%d")

    return {
        "raw_rows": raw_row_count,
        "duplicates_removed": duplicates_removed,
        "quarantined_rows": len(quarantine_df),
        "clean_rows": len(clean_df),
        "discharged_patients": len(discharged),
        "active_patients": int((clean_df["Patient_Status"] == "Admitted").sum()),
        "same_day_discharges": int((discharged["Length_of_Stay"] == 0).sum()),
        "naive_bed_days": naive_bed_days,
        "dedup_occupied_bed_days": dedup_occupied_days,
        "available_bed_days": available_bed_days,
        "bed_occupancy_pct": occupancy_pct,
        "average_length_of_stay": alos,
    }


if __name__ == "__main__":
    base = Path(__file__).resolve().parent.parent / "public" / "data"
    metrics = run_cleaning_pipeline(
        raw_csv_path=base / "hospital_admissions_raw.csv",
        clean_csv_path=base / "hospital_admissions_cleaned.csv",
        quarantine_csv_path=base / "hospital_admissions_quarantine.csv",
    )
    print("Python Data Cleaning & Occupancy Summary:")
    for k, v in metrics.items():
        print(f"  {k}: {v}")
