"""
Project #14: Hospital Admissions and Bed Occupancy Dashboard
Optional Flask REST API Backend with CSV and Oracle SQL Dual-Source Adapter
"""

import os
from pathlib import Path
from flask import Flask, jsonify, request
from flask_cors import CORS
import pandas as pd

app = Flask(__name__)
CORS(app)

DATA_SOURCE = os.getenv("DATA_SOURCE", "csv")  # Switch to "oracle" in production
BASE_DIR = Path(__file__).resolve().parent.parent
CLEAN_CSV_PATH = BASE_DIR / "public" / "data" / "hospital_admissions_cleaned.csv"
CUTOFF_DATE = pd.Timestamp("2026-06-30")


def load_admissions_df() -> pd.DataFrame:
    if DATA_SOURCE == "oracle":
        import oracledb

        conn = oracledb.connect(
            user=os.getenv("ORA_USER"),
            password=os.getenv("ORA_PWD"),
            dsn=os.getenv("ORA_DSN"),
        )
        try:
            df = pd.read_sql("SELECT * FROM VW_CLEAN_HOSPITAL_ADMISSIONS", conn)
        finally:
            conn.close()
        return df

    df = pd.read_csv(CLEAN_CSV_PATH)
    df["Admission_Date"] = pd.to_datetime(df["Admission_Date"])
    df["Discharge_Date"] = pd.to_datetime(df["Discharge_Date"], errors="coerce")
    return df


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({"status": "healthy", "dataSource": DATA_SOURCE})


@app.route("/api/admissions", methods=["GET"])
def get_admissions():
    df = load_admissions_df()
    dept = request.args.get("department", "ALL")
    month = request.args.get("month", "ALL")
    adm_type = request.args.get("admissionType", "ALL")
    status = request.args.get("patientStatus", "ALL")

    if dept != "ALL":
        df = df[df["Department"] == dept]
    if month != "ALL":
        df = df[df["Admission_Date"].dt.strftime("%Y-%m") == month]
    if adm_type != "ALL":
        df = df[df["Admission_Type"] == adm_type]
    if status != "ALL":
        df = df[df["Patient_Status"] == status]

    out = df.copy()
    out["Admission_Date"] = out["Admission_Date"].dt.strftime("%Y-%m-%d")
    out["Discharge_Date"] = out["Discharge_Date"].dt.strftime("%Y-%m-%d").fillna("")
    return jsonify({"count": int(len(out)), "records": out.fillna("").to_dict(orient="records")})


@app.route("/api/kpis", methods=["GET"])
def get_kpis():
    df = load_admissions_df()
    dept = request.args.get("department", "ALL")
    if dept != "ALL":
        df = df[df["Department"] == dept]

    discharged = df[df["Patient_Status"] == "Discharged"]
    alos = round(float(discharged["Length_of_Stay"].mean()), 2) if len(discharged) else 0.0
    snapshot_active = df[
        (df["Admission_Date"] <= CUTOFF_DATE)
        & (df["Discharge_Date"].isna() | (df["Discharge_Date"] > CUTOFF_DATE))
    ]["Bed_ID"].nunique()

    total_cap = int(df.groupby("Department")["Bed_Capacity"].max().sum()) if len(df) else 0
    return jsonify(
        {
            "totalAdmissions": int(len(df)),
            "totalDischarged": int(len(discharged)),
            "activeAdmitted": int((df["Patient_Status"] == "Admitted").sum()),
            "snapshotOccupiedBeds": int(snapshot_active),
            "snapshotAvailableBeds": max(0, total_cap - int(snapshot_active)),
            "averageLengthOfStay": alos,
        }
    )


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
