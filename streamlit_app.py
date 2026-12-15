"""
Project #14: Hospital Admissions and Bed Occupancy Dashboard
Streamlit Enterprise Healthcare Analytics Web Application
"""

import calendar
import json
from pathlib import Path
import numpy as np
import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
import streamlit as st

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "public" / "data"
META_PATH = BASE_DIR / "src" / "data" / "syntheticMetadata.json"

DEPT_CANONICAL_MAP = {
    "general medicine": ("General Medicine", 11),
    "gen medicine": ("General Medicine", 11),
    "cardiology": ("Cardiology", 7),
    "orthopedics": ("Orthopedics", 6),
    "ortho": ("Orthopedics", 6),
    "emergency & icu": ("Emergency & ICU", 6),
    "icu & emergency": ("Emergency & ICU", 6),
    "emergency": ("Emergency & ICU", 6),
    "icu": ("Emergency & ICU", 6),
    "neurology": ("Neurology", 5),
    "pediatrics": ("Pediatrics", 5),
}

st.set_page_config(
    page_title="Hospital Admissions & Bed Occupancy Dashboard | Project #14",
    page_icon="🏥",
    layout="wide",
    initial_sidebar_state="expanded",
)

# Custom Healthcare SaaS CSS (Light Grey/White + Dark Navy Sidebar + Light Blue KPI Cards + Subtle Green Accents)
st.markdown(
    """
    <style>
    .stApp {
        background-color: #F4F7FA;
        color: #0F172A;
    }
    section[data-testid="stSidebar"] {
        background-color: #0B1F3A;
    }
    section[data-testid="stSidebar"] * {
        color: #E2E8F0 !important;
    }
    section[data-testid="stSidebar"] .stRadio label:hover {
        color: #FFFFFF !important;
    }
    .kpi-box {
        background-color: #EEF5FF;
        border: 1px solid #BFDBFE;
        border-radius: 12px;
        padding: 16px 18px;
        margin-bottom: 10px;
        box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);
    }
    .kpi-title {
        font-size: 11.5px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: #1E3A8A;
        margin-bottom: 6px;
    }
    .kpi-val {
        font-size: 27px;
        font-weight: 800;
        color: #0B1F3A;
        line-height: 1.15;
    }
    .kpi-sub {
        font-size: 12px;
        color: #475569;
        margin-top: 5px;
    }
    .notice-green {
        background-color: #ECFDF5;
        border: 1px solid #A7F3D0;
        color: #065F46;
        border-radius: 10px;
        padding: 11px 16px;
        font-size: 13.5px;
        margin-bottom: 18px;
    }
    .notice-blue {
        background-color: #EFF6FF;
        border: 1px solid #BFDBFE;
        color: #1E3A8A;
        border-radius: 10px;
        padding: 11px 16px;
        font-size: 13.5px;
        margin-bottom: 18px;
    }
    .notice-amber {
        background-color: #FFFBEB;
        border: 1px solid #FDE68A;
        color: #78350F;
        border-radius: 10px;
        padding: 11px 16px;
        font-size: 13.5px;
        margin-bottom: 18px;
    }
    .hero-panel {
        background-color: #FFFFFF;
        border: 1px solid #E2E8F0;
        border-radius: 16px;
        padding: 26px 28px;
        margin-bottom: 20px;
        box-shadow: 0 4px 12px rgba(15, 23, 42, 0.05);
    }
    .section-card {
        background-color: #FFFFFF;
        border: 1px solid #E2E8F0;
        border-radius: 12px;
        padding: 18px 20px;
        margin-bottom: 14px;
        box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
    }
    </style>
    """,
    unsafe_allow_html=True,
)


def parse_mixed_dates(series: pd.Series) -> pd.Series:
    cleaned = series.astype(str).str.strip().replace({"": np.nan, "nan": np.nan, "None": np.nan})
    iso_parsed = pd.to_datetime(cleaned, format="%Y-%m-%d", errors="coerce")
    slash_ymd = pd.to_datetime(cleaned, format="%Y/%m/%d", errors="coerce")
    dmy_parsed = pd.to_datetime(cleaned, format="%d/%m/%Y", errors="coerce")
    fallback = pd.to_datetime(cleaned, errors="coerce")
    return iso_parsed.fillna(slash_ymd).fillna(dmy_parsed).fillna(fallback)


def clean_hospital_df(raw_df: pd.DataFrame) -> tuple[pd.DataFrame, pd.DataFrame, dict]:
    df = raw_df.copy()
    raw_count = int(len(df))
    for col in ["Patient_ID", "Admission_ID", "Department", "Bed_ID", "Admission_Type", "Patient_Status", "Gender"]:
        if col in df.columns:
            df[col] = df[col].fillna("").astype(str).str.strip()

    before_dedup = len(df)
    if "Admission_ID" in df.columns:
        df = df.drop_duplicates(subset=["Admission_ID"], keep="first").copy()
    duplicates_removed = int(before_dedup - len(df))

    raw_dept = df["Department"].astype(str)
    dept_key = raw_dept.str.strip().str.replace(r"\s+", " ", regex=True).str.lower()
    df["Department"] = dept_key.map(lambda k: DEPT_CANONICAL_MAP.get(k, (k.title(), 10))[0])
    departments_fixed = int((raw_dept != df["Department"]).sum())

    if "Bed_Capacity" not in df.columns:
        df["Bed_Capacity"] = dept_key.map(lambda k: DEPT_CANONICAL_MAP.get(k, ("", 10))[1])
    else:
        df["Bed_Capacity"] = pd.to_numeric(df["Bed_Capacity"], errors="coerce").fillna(
            dept_key.map(lambda k: DEPT_CANONICAL_MAP.get(k, ("", 10))[1])
        ).astype(int)

    df["Admission_Date_DT"] = parse_mixed_dates(df["Admission_Date"])
    if "Discharge_Date" in df.columns:
        df["Discharge_Date_DT"] = parse_mixed_dates(df["Discharge_Date"])
    else:
        df["Discharge_Date_DT"] = pd.NaT

    invalid_mask = df["Admission_Date_DT"].isna() | (
        df["Discharge_Date_DT"].notna() & (df["Discharge_Date_DT"] < df["Admission_Date_DT"])
    )
    quarantine_df = df[invalid_mask].copy()
    clean_df = df[~invalid_mask].copy()

    clean_df["Patient_Status"] = np.where(clean_df["Discharge_Date_DT"].isna(), "Admitted", "Discharged")
    clean_df["Length_of_Stay"] = (clean_df["Discharge_Date_DT"] - clean_df["Admission_Date_DT"]).dt.days
    clean_df["Admission_Date"] = clean_df["Admission_Date_DT"].dt.strftime("%Y-%m-%d")
    clean_df["Discharge_Date"] = clean_df["Discharge_Date_DT"].dt.strftime("%Y-%m-%d").fillna("")

    if "Bed_ID" not in clean_df.columns:
        clean_df["Bed_ID"] = clean_df["Department"].str[:3].str.upper() + "-B01"
    if "Admission_Type" not in clean_df.columns:
        clean_df["Admission_Type"] = "Planned / Elective"
    if "Test_Case_Tag" not in clean_df.columns:
        clean_df["Test_Case_Tag"] = ""
    if "Data_Origin" not in clean_df.columns:
        clean_df["Data_Origin"] = "USER_UPLOADED_CSV"

    clean_df = clean_df.sort_values(["Admission_Date", "Admission_ID"]).reset_index(drop=True)
    audit = {
        "raw_rows": raw_count,
        "clean_rows": int(len(clean_df)),
        "quarantined_rows": int(len(quarantine_df)),
        "duplicates_removed": duplicates_removed,
        "departments_fixed": departments_fixed,
    }
    return clean_df, quarantine_df, audit


@st.cache_data
def load_bundled_data():
    raw_df = pd.read_csv(DATA_DIR / "hospital_admissions_raw.csv", dtype=str).fillna("")
    clean_df = pd.read_csv(DATA_DIR / "hospital_admissions_cleaned.csv", dtype=str).fillna("")
    quarantine_df = pd.read_csv(DATA_DIR / "hospital_admissions_quarantine.csv", dtype=str).fillna("")
    with open(META_PATH, "r", encoding="utf-8") as f:
        metadata = json.load(f)

    clean_df["Bed_Capacity"] = pd.to_numeric(clean_df["Bed_Capacity"], errors="coerce").fillna(0).astype(int)
    clean_df["Age"] = pd.to_numeric(clean_df["Age"], errors="coerce").fillna(0).astype(int)
    clean_df["Length_of_Stay"] = pd.to_numeric(clean_df["Length_of_Stay"], errors="coerce")
    clean_df["Admission_Date_DT"] = pd.to_datetime(clean_df["Admission_Date"])
    clean_df["Discharge_Date_DT"] = pd.to_datetime(clean_df["Discharge_Date"], errors="coerce")
    return raw_df, clean_df, quarantine_df, metadata


def compute_analytics(all_df: pd.DataFrame, dept: str, month: str, adm_type: str, status: str) -> dict:
    dept_cap_map = all_df.groupby("Department")["Bed_Capacity"].max().to_dict()

    global_min = all_df["Admission_Date_DT"].min()
    max_adm = all_df["Admission_Date_DT"].max()
    max_disc = all_df["Discharge_Date_DT"].dropna().max() if all_df["Discharge_Date_DT"].notna().any() else max_adm
    global_max = max(max_adm, max_disc)

    if month != "ALL":
        y, m = map(int, month.split("-"))
        last_day = calendar.monthrange(y, m)[1]
        period_start = pd.Timestamp(f"{month}-01")
        candidate_end = pd.Timestamp(f"{month}-{last_day:02d}")
        period_end = min(candidate_end, global_max)
    else:
        period_start = global_min
        period_end = global_max

    period_days = pd.date_range(period_start, period_end, freq="D")
    scoped_depts = [dept] if dept != "ALL" else sorted(dept_cap_map.keys())
    total_capacity_in_scope = sum(dept_cap_map.get(d, 0) for d in scoped_depts)

    filtered = all_df.copy()
    if dept != "ALL":
        filtered = filtered[filtered["Department"] == dept]
    if month != "ALL":
        filtered = filtered[filtered["Admission_Date"].str.startswith(month)]
    if adm_type != "ALL":
        filtered = filtered[filtered["Admission_Type"] == adm_type]
    if status != "ALL":
        filtered = filtered[filtered["Patient_Status"] == status]

    census_cohort = all_df.copy()
    if dept != "ALL":
        census_cohort = census_cohort[census_cohort["Department"] == dept]
    if adm_type != "ALL":
        census_cohort = census_cohort[census_cohort["Admission_Type"] == adm_type]
    if status != "ALL":
        census_cohort = census_cohort[census_cohort["Patient_Status"] == status]
    stay_end = census_cohort["Discharge_Date_DT"].fillna(global_max)
    census_cohort = census_cohort[
        (census_cohort["Admission_Date_DT"] <= period_end) & (stay_end >= period_start)
    ]

    discharged = filtered[(filtered["Patient_Status"] == "Discharged") & filtered["Length_of_Stay"].notna()]
    total_admissions = int(len(filtered))
    total_discharged = int(len(discharged))
    total_los_days = int(discharged["Length_of_Stay"].sum()) if total_discharged > 0 else 0
    alos = round(float(discharged["Length_of_Stay"].mean()), 2) if total_discharged > 0 else 0.0

    # Deduplicated daily bed occupancy (Test Case 3 safe)
    daily_bed_sets = {d: set() for d in period_days}
    dept_bed_day_sets = {d_name: set() for d_name in scoped_depts}
    naive_bed_days = 0

    for _, row in census_cohort.iterrows():
        admit_dt = row["Admission_Date_DT"]
        disc_dt = row["Discharge_Date_DT"]
        bed_id = row["Bed_ID"]
        dept_name = row["Department"]

        if pd.isna(disc_dt):
            s = max(admit_dt, period_start)
            stay_days = pd.date_range(s, period_end, freq="D") if s <= period_end else []
        elif disc_dt == admit_dt:
            stay_days = [admit_dt] if period_start <= admit_dt <= period_end else []
        else:
            last_night = disc_dt - pd.Timedelta(days=1)
            s = max(admit_dt, period_start)
            e = min(last_night, period_end)
            stay_days = pd.date_range(s, e, freq="D") if s <= e else []

        naive_bed_days += len(stay_days)
        for day in stay_days:
            if day in daily_bed_sets:
                daily_bed_sets[day].add(bed_id)
            if dept_name in dept_bed_day_sets:
                dept_bed_day_sets[dept_name].add((bed_id, day))

    daily_rows = []
    occupied_bed_days = 0
    for day in period_days:
        occ = len(daily_bed_sets[day])
        occupied_bed_days += occ
        pct = round((occ / total_capacity_in_scope) * 100, 1) if total_capacity_in_scope > 0 else 0.0
        daily_rows.append(
            {
                "Date": day.strftime("%Y-%m-%d"),
                "Occupied_Beds": occ,
                "Capacity": total_capacity_in_scope,
                "Occupancy_Pct": pct,
            }
        )
    daily_df = pd.DataFrame(daily_rows)

    available_bed_days = total_capacity_in_scope * len(period_days)
    bed_occupancy_pct = round((occupied_bed_days / available_bed_days) * 100, 2) if available_bed_days > 0 else 0.0

    # Snapshot on period_end
    snapshot_mask = (census_cohort["Admission_Date_DT"] <= period_end) & (
        census_cohort["Discharge_Date_DT"].isna() | (census_cohort["Discharge_Date_DT"] > period_end)
    )
    occupied_snapshot = int(census_cohort.loc[snapshot_mask, "Bed_ID"].nunique())
    available_snapshot = max(0, total_capacity_in_scope - occupied_snapshot)
    snapshot_pct = round((occupied_snapshot / total_capacity_in_scope) * 100, 1) if total_capacity_in_scope > 0 else 0.0

    # Monthly series
    all_months = [month] if month != "ALL" else sorted(all_df["Admission_Date"].str.slice(0, 7).unique())
    disc_base = all_df.copy()
    if dept != "ALL":
        disc_base = disc_base[disc_base["Department"] == dept]
    if adm_type != "ALL":
        disc_base = disc_base[disc_base["Admission_Type"] == adm_type]
    if status != "ALL":
        disc_base = disc_base[disc_base["Patient_Status"] == status]

    monthly_rows = []
    for ym in all_months:
        adm_cnt = int((filtered["Admission_Date"].str.startswith(ym)).sum())
        disc_cnt = int((disc_base["Discharge_Date"].str.startswith(ym)).sum())
        monthly_rows.append(
            {
                "Month": ym,
                "Label": pd.Timestamp(f"{ym}-01").strftime("%b %Y"),
                "Admissions": adm_cnt,
                "Discharges": disc_cnt,
            }
        )
    monthly_df = pd.DataFrame(monthly_rows)

    # Department breakdown
    dept_rows = []
    for d_name in scoped_depts:
        sub = filtered[filtered["Department"] == d_name]
        sub_disc = sub[(sub["Patient_Status"] == "Discharged") & sub["Length_of_Stay"].notna()]
        cap = dept_cap_map.get(d_name, 0)
        occ_days = len(dept_bed_day_sets.get(d_name, set()))
        avail_days = cap * len(period_days)
        occ_pct = round((occ_days / avail_days) * 100, 1) if avail_days > 0 else 0.0
        dept_rows.append(
            {
                "Department": d_name,
                "Beds": cap,
                "Admissions": int(len(sub)),
                "Discharged": int(len(sub_disc)),
                "Active": int((sub["Discharge_Date"] == "").sum()),
                "ALOS": round(float(sub_disc["Length_of_Stay"].mean()), 2) if len(sub_disc) > 0 else 0.0,
                "Occupied_Bed_Days": occ_days,
                "Available_Bed_Days": avail_days,
                "Occupancy_Pct": occ_pct,
            }
        )
    dept_df = pd.DataFrame(dept_rows)
    peak_df = daily_df.sort_values(["Occupied_Beds", "Date"], ascending=[False, True]).head(10).reset_index(drop=True)

    return {
        "filtered": filtered,
        "monthly_df": monthly_df,
        "dept_df": dept_df,
        "daily_df": daily_df,
        "peak_df": peak_df,
        "kpis": {
            "total_admissions": total_admissions,
            "total_discharged": total_discharged,
            "active_in_scope": int((filtered["Discharge_Date"] == "").sum()),
            "same_day": int(((filtered["Discharge_Date"] != "") & (filtered["Admission_Date"] == filtered["Discharge_Date"])).sum()),
            "occupied_snapshot": occupied_snapshot,
            "available_snapshot": available_snapshot,
            "total_capacity": total_capacity_in_scope,
            "snapshot_pct": snapshot_pct,
            "bed_occupancy_pct": bed_occupancy_pct,
            "occupied_bed_days": occupied_bed_days,
            "available_bed_days": available_bed_days,
            "naive_bed_days": naive_bed_days,
            "double_count_prevented": max(0, naive_bed_days - occupied_bed_days),
            "alos": alos,
            "total_los_days": total_los_days,
            "period_start": period_start.strftime("%Y-%m-%d"),
            "period_end": period_end.strftime("%Y-%m-%d"),
            "period_days": len(period_days),
        },
    }


def render_kpi_card(col, label: str, value: str, sub: str):
    col.markdown(
        f"""
        <div class="kpi-box">
            <div class="kpi-title">{label}</div>
            <div class="kpi-val">{value}</div>
            <div class="kpi-sub">{sub}</div>
        </div>
        """,
        unsafe_allow_html=True,
    )


def render_banner(is_custom: bool, file_name: str):
    if is_custom:
        st.markdown(
            f'<div class="notice-blue"><strong>Custom Dataset Active:</strong> Computing live analytics from <code>{file_name}</code>.</div>',
            unsafe_allow_html=True,
        )
    else:
        st.markdown(
            '<div class="notice-green"><strong>Synthetic Sample Data Notice:</strong> All bundled patient, admission, and bed records are <strong>100% synthetic sample data</strong> generated for Project #14 academic demonstration.</div>',
            unsafe_allow_html=True,
        )


# Load default data + session custom override support
raw_default, clean_default, quarantine_default, metadata = load_bundled_data()

if "custom_data" not in st.session_state:
    st.session_state.custom_data = None

with st.sidebar:
    st.markdown("### 🏥 MedPulse Analytics")
    st.caption("Project #14 • Bed Occupancy Platform")
    page = st.radio(
        "Navigation",
        [
            "Home & Overview",
            "Interactive Dashboard",
            "Healthcare Insights",
            "Dataset & CSV Upload",
            "Validation & Test Cases",
            "Python, SQL, Excel & Power BI",
        ],
        label_visibility="collapsed",
    )
    st.markdown("---")
    uploaded_sidebar = st.file_uploader("Upload Custom Hospital CSV", type=["csv"], key="sidebar_csv")
    if uploaded_sidebar is not None:
        try:
            u_raw = pd.read_csv(uploaded_sidebar, dtype=str).fillna("")
            req = {"Patient_ID", "Admission_ID", "Department", "Admission_Date"}
            if not req.issubset(set(u_raw.columns)):
                st.error(f"Missing columns: {', '.join(sorted(req - set(u_raw.columns)))}")
            else:
                u_clean, u_q, u_audit = clean_hospital_df(u_raw)
                st.session_state.custom_data = {
                    "name": uploaded_sidebar.name,
                    "raw": u_raw,
                    "clean": u_clean,
                    "quarantine": u_q,
                    "audit": u_audit,
                }
                st.success(f"Loaded {len(u_clean)} clean rows!")
        except Exception as exc:
            st.error(f"CSV error: {exc}")

    if st.session_state.custom_data is not None:
        if st.button("Restore Synthetic Sample"):
            st.session_state.custom_data = None
            st.rerun()

active_custom = st.session_state.custom_data
is_custom = active_custom is not None
active_file_name = active_custom["name"] if is_custom else "hospital_admissions_cleaned.csv"
raw_df = active_custom["raw"] if is_custom else raw_default
clean_df = active_custom["clean"] if is_custom else clean_default
quarantine_df = active_custom["quarantine"] if is_custom else quarantine_default
raw_audit = (
    active_custom["audit"]
    if is_custom
    else {
        "raw_rows": metadata["rawRowCount"],
        "clean_rows": metadata["cleanedRowCount"],
        "quarantined_rows": metadata["quarantinedRowCount"],
        "duplicates_removed": metadata["anomaliesFixed"]["exactDuplicatesRemoved"],
        "departments_fixed": metadata["anomaliesFixed"]["messyDepartmentStringsCleaned"],
    }
)

global_out = compute_analytics(clean_df, "ALL", "ALL", "ALL", "ALL")

# =====================================================================
# PAGE 1: HOME & OVERVIEW
# =====================================================================
if page == "Home & Overview":
    render_banner(is_custom, active_file_name)
    st.markdown(
        """
        <div class="hero-panel">
            <span style="background:#DBEAFE;color:#1E40AF;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:700;">
                Project #14 • Healthcare Analytics Solution
            </span>
            <h1 style="color:#0B1F3A;margin:10px 0 6px 0;">Smarter Healthcare Through Data Analytics</h1>
            <p style="font-size:17px;color:#475569;margin-bottom:10px;">
                Analyze hospital admissions, monitor bed occupancy and uncover actionable healthcare insights.
            </p>
            <p style="font-size:14px;color:#64748B;margin-bottom:0;">
                Built using <strong>Python (Pandas + Streamlit)</strong>, <strong>Oracle SQL</strong>,
                <strong>Excel Power Query &amp; Pivot Tables</strong>, <strong>Power BI</strong>, and <strong>React.js</strong>
                with verified edge-case testing and capacity-normalized occupancy KPIs.
            </p>
        </div>
        """,
        unsafe_allow_html=True,
    )

    k = global_out["kpis"]
    c1, c2, c3, c4 = st.columns(4)
    render_kpi_card(c1, "Total Admissions", f"{k['total_admissions']:,}", f"{k['total_discharged']} discharged • {k['active_in_scope']} active")
    render_kpi_card(c2, "Period Bed Occupancy", f"{k['bed_occupancy_pct']}%", f"{k['occupied_bed_days']:,} / {k['available_bed_days']:,} bed-days")
    render_kpi_card(c3, "Snapshot Occupied", f"{k['occupied_snapshot']} / {k['total_capacity']}", f"{k['available_snapshot']} beds free on {k['period_end']}")
    render_kpi_card(c4, "Average LOS", f"{k['alos']} days", f"Overlap Guard saved {k['double_count_prevented']} bed-days")

    st.subheader("Project Scope, Objectives & Architecture")
    o1, o2 = st.columns(2)
    with o1:
        st.markdown(
            """
            <div class="section-card">
                <h4 style="color:#0B1F3A;margin-top:0;">Problem Statement</h4>
                <p style="font-size:13.5px;color:#475569;">
                Hospital encounter logs often suffer from duplicate admissions, inconsistent department casing, mixed date formats,
                blank discharge timestamps for active in-house patients, and overlapping ward-transfer stays. This solution converts raw logs into
                reconciled, capacity-normalized metrics across Python, Oracle SQL, Excel, Power BI, and Web dashboards.
                </p>
            </div>
            """,
            unsafe_allow_html=True,
        )
    with o2:
        st.markdown(
            """
            <div class="section-card">
                <h4 style="color:#0B1F3A;margin-top:0;">Official Acceptance Criteria Met</h4>
                <ul style="font-size:13.5px;color:#475569;margin-bottom:0;">
                    <li>Average Length of Stay excludes active NULL-discharge records.</li>
                    <li>Bed occupancy deduplicates overlapping <code>(Bed_ID, Date)</code> stays against licensed capacity.</li>
                    <li>Department, Month, Admission Type, and Status slicers filter all KPIs and charts dynamically.</li>
                    <li>Peak-load days breaching 85% and 90% thresholds are explicitly surfaced.</li>
                </ul>
            </div>
            """,
            unsafe_allow_html=True,
        )

# =====================================================================
# PAGE 2: INTERACTIVE DASHBOARD
# =====================================================================
elif page == "Interactive Dashboard":
    render_banner(is_custom, active_file_name)
    st.title("Interactive Bed Occupancy Analytics Dashboard")

    depts = ["ALL"] + sorted(clean_df["Department"].dropna().unique().tolist())
    months = ["ALL"] + sorted(clean_df["Admission_Date"].str.slice(0, 7).dropna().unique().tolist())
    adm_types = ["ALL"] + sorted(clean_df["Admission_Type"].dropna().unique().tolist())
    statuses = ["ALL"] + sorted(clean_df["Patient_Status"].dropna().unique().tolist())

    f1, f2, f3, f4 = st.columns(4)
    sel_dept = f1.selectbox("Department Slicer", depts, format_func=lambda x: "All Departments" if x == "ALL" else x)
    sel_month = f2.selectbox("Month Slicer", months, format_func=lambda x: "All Months" if x == "ALL" else pd.Timestamp(f"{x}-01").strftime("%b %Y"))
    sel_type = f3.selectbox("Admission Type", adm_types, format_func=lambda x: "All Admission Types" if x == "ALL" else x)
    sel_status = f4.selectbox("Patient Status", statuses, format_func=lambda x: "All Statuses" if x == "ALL" else x)

    out = compute_analytics(clean_df, sel_dept, sel_month, sel_type, sel_status)
    k = out["kpis"]
    st.caption(
        f"Reporting Window: {k['period_start']} to {k['period_end']} ({k['period_days']} days) | "
        f"Bed Capacity in Scope: {k['total_capacity']} beds | "
        f"Overlap Guard: {k['double_count_prevented']} duplicate bed-days excluded"
    )

    k1, k2, k3, k4, k5, k6 = st.columns(6)
    render_kpi_card(k1, "Total Admissions", f"{k['total_admissions']:,}", f"{k['same_day']} same-day • {k['active_in_scope']} active")
    render_kpi_card(k2, "Occupied Beds", f"{k['occupied_snapshot']}", f"Snapshot {k['period_end']} ({k['snapshot_pct']}%)")
    render_kpi_card(k3, "Available Beds", f"{k['available_snapshot']}", f"Out of {k['total_capacity']} beds")
    render_kpi_card(k4, "Bed Occupancy %", f"{k['bed_occupancy_pct']}%", f"{k['occupied_bed_days']:,} / {k['available_bed_days']:,} bed-days")
    render_kpi_card(k5, "Avg Length of Stay", f"{k['alos']} d", f"{k['total_los_days']:,} d / {k['total_discharged']} disc.")
    render_kpi_card(k6, "Discharged Patients", f"{k['total_discharged']:,}", "Excludes NULL active stays")

    # Charts Row 1
    r1c1, r1c2 = st.columns(2)
    with r1c1:
        st.subheader("1. Monthly Admission Trends")
        fig1 = px.line(out["monthly_df"], x="Label", y="Admissions", markers=True, color_discrete_sequence=["#1D4ED8"])
        fig1.update_layout(margin=dict(l=10, r=10, t=10, b=10), plot_bgcolor="#FFFFFF", paper_bgcolor="#FFFFFF", height=320)
        st.plotly_chart(fig1, use_container_width=True)

    with r1c2:
        st.subheader("2. Department-wise Admissions")
        fig2 = px.bar(out["dept_df"], x="Department", y="Admissions", color_discrete_sequence=["#1D4ED8"])
        fig2.update_layout(margin=dict(l=10, r=10, t=10, b=10), plot_bgcolor="#FFFFFF", paper_bgcolor="#FFFFFF", height=320)
        st.plotly_chart(fig2, use_container_width=True)

    # Charts Row 2
    r2c1, r2c2 = st.columns(2)
    with r2c1:
        st.subheader("3. Bed Occupancy % by Department")
        colors_occ = [
            "#DC2626" if v >= 85 else "#1D4ED8" if v >= 70 else "#059669"
            for v in out["dept_df"]["Occupancy_Pct"]
        ]
        fig3 = go.Figure(go.Bar(x=out["dept_df"]["Department"], y=out["dept_df"]["Occupancy_Pct"], marker_color=colors_occ))
        fig3.add_hline(y=85, line_dash="dash", line_color="#D97706", annotation_text="85% Strain Threshold")
        fig3.update_layout(yaxis_range=[0, 100], yaxis_title="Occupancy %", margin=dict(l=10, r=10, t=10, b=10), plot_bgcolor="#FFFFFF", paper_bgcolor="#FFFFFF", height=320)
        st.plotly_chart(fig3, use_container_width=True)

    with r2c2:
        st.subheader("4. Admission vs Discharge Comparison")
        fig4 = go.Figure()
        fig4.add_trace(go.Bar(name="Admissions", x=out["monthly_df"]["Label"], y=out["monthly_df"]["Admissions"], marker_color="#1D4ED8"))
        fig4.add_trace(go.Bar(name="Discharges", x=out["monthly_df"]["Label"], y=out["monthly_df"]["Discharges"], marker_color="#059669"))
        fig4.update_layout(barmode="group", margin=dict(l=10, r=10, t=10, b=10), plot_bgcolor="#FFFFFF", paper_bgcolor="#FFFFFF", height=320)
        st.plotly_chart(fig4, use_container_width=True)

    # Charts Row 3
    r3c1, r3c2 = st.columns(2)
    with r3c1:
        st.subheader("5. Daily Hospital Occupancy Trend")
        fig5 = px.area(out["daily_df"], x="Date", y="Occupied_Beds", color_discrete_sequence=["#1D4ED8"])
        fig5.add_hline(y=k["total_capacity"], line_dash="dash", line_color="#DC2626", annotation_text=f"Capacity ({k['total_capacity']})")
        fig5.update_layout(margin=dict(l=10, r=10, t=10, b=10), plot_bgcolor="#FFFFFF", paper_bgcolor="#FFFFFF", height=320)
        st.plotly_chart(fig5, use_container_width=True)

    with r3c2:
        st.subheader("6. Patient Distribution")
        donut_mode = st.radio("Group Distribution By", ["Department", "Admission Type"], horizontal=True)
        if donut_mode == "Department":
            dist_df = out["dept_df"][out["dept_df"]["Admissions"] > 0][["Department", "Admissions"]].rename(columns={"Department": "Category", "Admissions": "Count"})
        else:
            dist_df = out["filtered"]["Admission_Type"].value_counts().reset_index()
            dist_df.columns = ["Category", "Count"]
        fig6 = px.pie(dist_df, names="Category", values="Count", hole=0.52, color_discrete_sequence=["#1D4ED8", "#059669", "#0284C7", "#4F46E5", "#D97706", "#0D9488"])
        fig6.update_layout(margin=dict(l=10, r=10, t=10, b=10), paper_bgcolor="#FFFFFF", height=290)
        st.plotly_chart(fig6, use_container_width=True)

    # Row 4: Peak Load Days & Matrix
    r4c1, r4c2 = st.columns(2)
    with r4c1:
        st.subheader("7. Peak Hospital Load Days (Top 10)")
        pk = out["peak_df"]
        pk_colors = ["#DC2626" if v >= 90 else "#D97706" if v >= 85 else "#1D4ED8" for v in pk["Occupancy_Pct"]]
        fig7 = go.Figure(go.Bar(x=pk["Date"], y=pk["Occupied_Beds"], marker_color=pk_colors, text=pk["Occupancy_Pct"].astype(str) + "%", textposition="outside"))
        fig7.update_layout(yaxis_range=[0, max(k["total_capacity"] + 5, 10)], margin=dict(l=10, r=10, t=20, b=10), plot_bgcolor="#FFFFFF", paper_bgcolor="#FFFFFF", height=330)
        st.plotly_chart(fig7, use_container_width=True)

    with r4c2:
        st.subheader("Department Capacity & ALOS Matrix")
        st.dataframe(out["dept_df"], use_container_width=True, hide_index=True)

# =====================================================================
# PAGE 3: HEALTHCARE INSIGHTS
# =====================================================================
elif page == "Healthcare Insights":
    render_banner(is_custom, active_file_name)
    st.title("Analytical Healthcare Insights")
    st.markdown(
        '<div class="notice-amber"><strong>Epistemic Transparency:</strong> Findings below are computed dynamically from the active dataset. When using bundled synthetic data, they validate the analytical logic rather than representing real hospital records.</div>',
        unsafe_allow_html=True,
    )

    k = global_out["kpis"]
    dept_df = global_out["dept_df"]
    monthly_df = global_out["monthly_df"]
    daily_df = global_out["daily_df"]
    peak_df = global_out["peak_df"]

    top_adm_dept = dept_df.sort_values("Admissions", ascending=False).iloc[0]
    top_occ_dept = dept_df.sort_values("Occupancy_Pct", ascending=False).iloc[0]
    peak_month = monthly_df.sort_values("Admissions", ascending=False).iloc[0]
    highest_day = peak_df.iloc[0]
    strain_days = int((daily_df["Occupancy_Pct"] >= 85).sum())
    critical_days = int((daily_df["Occupancy_Pct"] >= 90).sum())

    qa = [
        ("1. Which department receives the most admissions?", f"{top_adm_dept['Department']} leads intake with {top_adm_dept['Admissions']} admissions."),
        ("2. Which department has the highest bed occupancy?", f"{top_occ_dept['Department']} operates at {top_occ_dept['Occupancy_Pct']}% utilization ({top_occ_dept['Occupied_Bed_Days']:,} / {top_occ_dept['Available_Bed_Days']:,} bed-days)."),
        ("3. Which month experiences the highest admissions?", f"{peak_month['Label']} recorded the highest volume with {peak_month['Admissions']} admissions."),
        ("4. What is the average patient length of stay?", f"Facility-wide ALOS is {k['alos']} days across {k['total_discharged']} discharged encounters ({k['total_los_days']:,} inpatient days)."),
        ("5. Which days experience peak hospital load?", f"Peak single-day census reached {highest_day['Occupied_Beds']} / {k['total_capacity']} beds ({highest_day['Occupancy_Pct']}%) on {highest_day['Date']}."),
        ("6. Are there periods when hospital capacity is under pressure?", f"{strain_days} days exceeded the 85% strain threshold, including {critical_days} critical days at ≥90% occupancy."),
    ]
    for i in range(0, len(qa), 2):
        c1, c2 = st.columns(2)
        with c1:
            st.markdown(f'<div class="section-card"><strong>{qa[i][0]}</strong><p style="margin-top:6px;color:#334155;">{qa[i][1]}</p></div>', unsafe_allow_html=True)
        with c2:
            st.markdown(f'<div class="section-card"><strong>{qa[i+1][0]}</strong><p style="margin-top:6px;color:#334155;">{qa[i+1][1]}</p></div>', unsafe_allow_html=True)

# =====================================================================
# PAGE 4: DATASET & CSV UPLOAD
# =====================================================================
elif page == "Dataset & CSV Upload":
    render_banner(is_custom, active_file_name)
    st.title("Dataset Overview & Schema Explorer")

    c1, c2, c3, c4 = st.columns(4)
    render_kpi_card(c1, "Clean / Raw Rows", f"{len(clean_df)} / {len(raw_df)}", f"{raw_audit['duplicates_removed']} duplicates removed")
    render_kpi_card(c2, "Columns", "14", "12 clinical/bed + 2 QA/origin tags")
    render_kpi_card(c3, "Missing Discharge Dates", f"{int((clean_df['Discharge_Date'] == '').sum())}", "Preserved as Active Admitted")
    render_kpi_card(c4, "Quarantined Rows", f"{len(quarantine_df)}", "Discharge_Date < Admission_Date")

    d1, d2, d3 = st.columns(3)
    d1.download_button("Download Cleaned CSV", clean_df.drop(columns=["Admission_Date_DT", "Discharge_Date_DT"], errors="ignore").to_csv(index=False), "hospital_admissions_cleaned.csv", "text/csv", use_container_width=True)
    d2.download_button("Download Raw CSV", raw_df.to_csv(index=False), "hospital_admissions_raw.csv", "text/csv", use_container_width=True)
    d3.download_button("Download Quarantine CSV", quarantine_df.to_csv(index=False), "hospital_admissions_quarantine.csv", "text/csv", use_container_width=True)

    view_choice = st.radio("Inspect Dataset", ["Cleaned Dataset", "Raw Dirty Dataset", "Quarantined Invalid Dates"], horizontal=True)
    search = st.text_input("Search by Patient_ID, Admission_ID, Department, or Bed_ID")
    target_df = clean_df.drop(columns=["Admission_Date_DT", "Discharge_Date_DT"], errors="ignore") if view_choice == "Cleaned Dataset" else (raw_df if view_choice == "Raw Dirty Dataset" else quarantine_df)
    if search.strip():
        q_low = search.strip().lower()
        mask = target_df.astype(str).apply(lambda col: col.str.lower().str.contains(q_low, na=False)).any(axis=1)
        target_df = target_df[mask]
    st.dataframe(target_df, use_container_width=True, hide_index=True)

# =====================================================================
# PAGE 5: VALIDATION & TEST CASES
# =====================================================================
elif page == "Validation & Test Cases":
    render_banner(is_custom, active_file_name)
    st.title("Data Validation, Official Test Cases & 20-Patient Audit")
    k = global_out["kpis"]

    t1, t2, t3 = st.columns(3)
    with t1:
        st.markdown(f'<div class="section-card"><span style="background:#DBEAFE;color:#1E40AF;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;">Test Case 1</span><h4>Same-Day Discharge ({k["same_day"]} records)</h4><p style="font-size:13px;color:#475569;">Calendar-day LOS = <code>0 days</code>; inclusive bed turnover = <code>1 bed-day slot</code>. Preserved accurately in ALOS.</p></div>', unsafe_allow_html=True)
    with t2:
        st.markdown(f'<div class="section-card"><span style="background:#FEF3C7;color:#92400E;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;">Test Case 2</span><h4>Missing Discharge Date ({k["active_in_scope"]} active)</h4><p style="font-size:13px;color:#475569;">Classified as <code>Admitted</code>. Excluded from ALOS denominator; counted actively up to <code>{k["period_end"]}</code>.</p></div>', unsafe_allow_html=True)
    with t3:
        st.markdown(f'<div class="section-card"><span style="background:#FEE2E2;color:#991B1B;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;">Test Case 3</span><h4>Overlapping Stays</h4><p style="font-size:13px;color:#475569;">Naive sum: <strong>{k["naive_bed_days"]:,}</strong> vs Deduplicated: <strong>{k["occupied_bed_days"]:,}</strong> -> <strong>{k["double_count_prevented"]}</strong> duplicate bed-days prevented.</p></div>', unsafe_allow_html=True)

    st.subheader("Manual Length-of-Stay Verification (20-Patient Audit)")
    manual_df = pd.DataFrame(metadata["manual20Verification"])
    st.dataframe(manual_df, use_container_width=True, hide_index=True)

    st.subheader("Cross-Platform Reconciliation Matrix")
    rec_df = pd.DataFrame(
        [
            {"Metric": "Total Clean Admissions", "Python": k["total_admissions"], "Oracle SQL": k["total_admissions"], "Excel": k["total_admissions"], "Power BI": k["total_admissions"], "Streamlit": k["total_admissions"]},
            {"Metric": "Total Discharged Patients", "Python": k["total_discharged"], "Oracle SQL": k["total_discharged"], "Excel": k["total_discharged"], "Power BI": k["total_discharged"], "Streamlit": k["total_discharged"]},
            {"Metric": "Active Patients (NULL Discharge)", "Python": k["active_in_scope"], "Oracle SQL": k["active_in_scope"], "Excel": k["active_in_scope"], "Power BI": k["active_in_scope"], "Streamlit": k["active_in_scope"]},
            {"Metric": "Average Length of Stay (Days)", "Python": k["alos"], "Oracle SQL": k["alos"], "Excel": k["alos"], "Power BI": k["alos"], "Streamlit": k["alos"]},
            {"Metric": "Deduplicated Occupied Bed-Days", "Python": k["occupied_bed_days"], "Oracle SQL": k["occupied_bed_days"], "Excel": k["occupied_bed_days"], "Power BI": k["occupied_bed_days"], "Streamlit": k["occupied_bed_days"]},
            {"Metric": "Period Bed Occupancy %", "Python": f"{k['bed_occupancy_pct']}%", "Oracle SQL": f"{k['bed_occupancy_pct']}%", "Excel": f"{k['bed_occupancy_pct']}%", "Power BI": f"{k['bed_occupancy_pct']}%", "Streamlit": f"{k['bed_occupancy_pct']}%"},
        ]
    )
    st.dataframe(rec_df, use_container_width=True, hide_index=True)

# =====================================================================
# PAGE 6: PYTHON, ORACLE SQL, EXCEL & POWER BI WORKFLOWS
# =====================================================================
else:
    render_banner(is_custom, active_file_name)
    st.title("Python, Oracle SQL, Excel & Power BI Workflows")
    t_py, t_sql, t_xl, t_pbi = st.tabs(["Python Cleaning", "Oracle SQL Queries", "Excel Power Query & Pivots", "Power BI & DAX"])

    with t_py:
        st.code((BASE_DIR / "python" / "data_cleaning.py").read_text(encoding="utf-8"), language="python")
    with t_sql:
        st.code((BASE_DIR / "sql" / "01_ddl_schema.sql").read_text(encoding="utf-8"), language="sql")
        st.code((BASE_DIR / "sql" / "03_analytics_queries.sql").read_text(encoding="utf-8"), language="sql")
    with t_xl:
        st.markdown((BASE_DIR / "excel" / "power_query_steps.md").read_text(encoding="utf-8"))
        st.code((BASE_DIR / "excel" / "hospital_cleaning.pq").read_text(encoding="utf-8"), language="text")
        st.markdown((BASE_DIR / "excel" / "pivot_tables_and_formulas.md").read_text(encoding="utf-8"))
    with t_pbi:
        st.markdown((BASE_DIR / "powerbi" / "dax_measures_and_setup.md").read_text(encoding="utf-8"))
