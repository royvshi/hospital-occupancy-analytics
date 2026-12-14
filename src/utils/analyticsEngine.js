// Unified Healthcare Analytics Engine
// Single source of truth for KPIs, filtering, bed-day deduplication, and peak load analytics.

const MONTH_NAMES = {
  '01': 'Jan',
  '02': 'Feb',
  '03': 'Mar',
  '04': 'Apr',
  '05': 'May',
  '06': 'Jun',
  '07': 'Jul',
  '08': 'Aug',
  '09': 'Sep',
  '10': 'Oct',
  '11': 'Nov',
  '12': 'Dec',
};

export function formatMonthLabel(ym) {
  if (!ym || !ym.includes('-')) return ym;
  const [y, m] = ym.split('-');
  return `${MONTH_NAMES[m] || m} ${y}`;
}

export function addDaysIso(isoStr, days) {
  const [y, m, d] = isoStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + days);
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(
    dt.getUTCDate()
  ).padStart(2, '0')}`;
}

export function enumerateDates(startIso, endIso) {
  const out = [];
  let cur = startIso;
  while (cur <= endIso) {
    out.push(cur);
    cur = addDaysIso(cur, 1);
  }
  return out;
}

export function getFilterOptions(records) {
  const departments = [...new Set(records.map((r) => r.Department).filter(Boolean))].sort();
  const months = [...new Set(records.map((r) => r.Admission_Date?.slice(0, 7)).filter(Boolean))].sort();
  const admissionTypes = [...new Set(records.map((r) => r.Admission_Type).filter(Boolean))].sort();
  const statuses = [...new Set(records.map((r) => r.Patient_Status).filter(Boolean))].sort();
  return { departments, months, admissionTypes, statuses };
}

/**
 * Computes consistent bed capacity in scope across all records (or filtered departments)
 * so Bed Occupancy % never uses patient count as capacity.
 */
export function getDepartmentCapacities(allRecords) {
  const capMap = new Map();
  for (const r of allRecords) {
    if (!r.Department) continue;
    const cap = Number(r.Bed_Capacity) || 0;
    if (cap > (capMap.get(r.Department) || 0)) {
      capMap.set(r.Department, cap);
    }
  }
  return capMap;
}

export function computeDashboardAnalytics(allRecords, filters) {
  const deptCapMap = getDepartmentCapacities(allRecords);

  // Determine overall dataset reporting bounds
  const allAdmitDates = allRecords.map((r) => r.Admission_Date).filter(Boolean).sort();
  const allDischargeDates = allRecords.map((r) => r.Discharge_Date).filter(Boolean).sort();
  const globalMinDate = allAdmitDates[0] || '2026-01-01';
  const globalMaxDate =
    [allAdmitDates[allAdmitDates.length - 1], allDischargeDates[allDischargeDates.length - 1]]
      .filter(Boolean)
      .sort()
      .pop() || '2026-06-30';

  // Period bounds respect Month filter when active
  let periodStart = globalMinDate;
  let periodEnd = globalMaxDate;
  if (filters.month && filters.month !== 'ALL') {
    const [y, m] = filters.month.split('-').map(Number);
    const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
    periodStart = `${filters.month}-01`;
    const candidateEnd = `${filters.month}-${String(lastDay).padStart(2, '0')}`;
    periodEnd = candidateEnd < globalMaxDate ? candidateEnd : globalMaxDate;
  }
  const periodDays = enumerateDates(periodStart, periodEnd);

  // Capacity in scope respects Department filter
  const scopedDepartments =
    filters.department && filters.department !== 'ALL'
      ? [filters.department]
      : [...deptCapMap.keys()].sort();

  const totalCapacityInScope = scopedDepartments.reduce(
    (sum, d) => sum + (deptCapMap.get(d) || 0),
    0
  );

  // Filtered records for Admission-level metrics (Total Admissions, ALOS, Discharged, Distributions)
  const filteredRecords = allRecords.filter((r) => {
    if (filters.department !== 'ALL' && r.Department !== filters.department) return false;
    if (filters.month !== 'ALL' && !r.Admission_Date.startsWith(filters.month)) return false;
    if (filters.admissionType !== 'ALL' && r.Admission_Type !== filters.admissionType) return false;
    if (filters.patientStatus !== 'ALL' && r.Patient_Status !== filters.patientStatus) return false;
    return true;
  });

  // Records relevant for bed-occupancy census (do NOT drop cross-month stays if Month filter is set;
  // evaluate all stays matching Dept / AdmType / Status that overlap [periodStart, periodEnd])
  const censusCohort = allRecords.filter((r) => {
    if (filters.department !== 'ALL' && r.Department !== filters.department) return false;
    if (filters.admissionType !== 'ALL' && r.Admission_Type !== filters.admissionType) return false;
    if (filters.patientStatus !== 'ALL' && r.Patient_Status !== filters.patientStatus) return false;
    const stayEnd = r.Discharge_Date || globalMaxDate;
    return r.Admission_Date <= periodEnd && stayEnd >= periodStart;
  });

  // KPI 1: Total Admissions
  const totalAdmissions = filteredRecords.length;

  // KPI 6: Total Discharged Patients
  const dischargedRecords = filteredRecords.filter(
    (r) => r.Patient_Status === 'Discharged' && r.Discharge_Date !== '' && r.Length_of_Stay !== null
  );
  const totalDischarged = dischargedRecords.length;

  // KPI 5: Average Length of Stay (Discharged patients only)
  const totalLosDays = dischargedRecords.reduce((s, r) => s + Number(r.Length_of_Stay || 0), 0);
  const averageLengthOfStay =
    totalDischarged > 0 ? Number((totalLosDays / totalDischarged).toFixed(2)) : 0;

  // Bed-Day Deduplication across periodDays (Test Case 3 safe: deduplicate by Bed_ID per day)
  const dailyBedSets = new Map();
  for (const day of periodDays) dailyBedSets.set(day, new Set());

  const deptBedDaySets = new Map();
  for (const d of scopedDepartments) deptBedDaySets.set(d, new Set());

  let naiveBedDays = 0;

  for (const r of censusCohort) {
    const isSameDay = r.Discharge_Date !== '' && r.Discharge_Date === r.Admission_Date;
    let stayDays = [];

    if (r.Discharge_Date === '') {
      // Test Case 2: Active patient occupies bed through periodEnd
      const s = r.Admission_Date > periodStart ? r.Admission_Date : periodStart;
      stayDays = enumerateDates(s, periodEnd);
    } else if (isSameDay) {
      // Test Case 1: Same-day stay counts 1 bed turnover slot if inside period
      if (r.Admission_Date >= periodStart && r.Admission_Date <= periodEnd) {
        stayDays = [r.Admission_Date];
      }
    } else {
      // Midnight-census nights: [Admission_Date, Discharge_Date - 1]
      const lastNight = addDaysIso(r.Discharge_Date, -1);
      const s = r.Admission_Date > periodStart ? r.Admission_Date : periodStart;
      const e = lastNight < periodEnd ? lastNight : periodEnd;
      if (s <= e) {
        stayDays = enumerateDates(s, e);
      }
    }

    naiveBedDays += stayDays.length;
    for (const day of stayDays) {
      dailyBedSets.get(day)?.add(r.Bed_ID);
      deptBedDaySets.get(r.Department)?.add(`${r.Bed_ID}|${day}`);
    }
  }

  let occupiedBedDays = 0;
  const dailyOccupancySeries = periodDays.map((day) => {
    const occ = dailyBedSets.get(day)?.size || 0;
    occupiedBedDays += occ;
    const pct = totalCapacityInScope > 0 ? Number(((occ / totalCapacityInScope) * 100).toFixed(1)) : 0;
    return {
      date: day,
      shortDate: day.slice(5),
      occupiedBeds: occ,
      capacity: totalCapacityInScope,
      occupancyPct: pct,
    };
  });

  const availableBedDays = totalCapacityInScope * periodDays.length;
  const bedOccupancyPct =
    availableBedDays > 0 ? Number(((occupiedBedDays / availableBedDays) * 100).toFixed(2)) : 0;

  // Point-in-time Snapshot Occupied Beds at periodEnd (active census on snapshot date)
  const snapshotBeds = new Set();
  for (const r of censusCohort) {
    if (r.Admission_Date <= periodEnd && (r.Discharge_Date === '' || r.Discharge_Date > periodEnd)) {
      snapshotBeds.add(r.Bed_ID);
    }
  }
  const occupiedBedsSnapshot = snapshotBeds.size;
  const availableBedsSnapshot = Math.max(0, totalCapacityInScope - occupiedBedsSnapshot);
  const snapshotOccupancyPct =
    totalCapacityInScope > 0
      ? Number(((occupiedBedsSnapshot / totalCapacityInScope) * 100).toFixed(1))
      : 0;

  // Chart 1 & Chart 4: Monthly Admission Trends & Admission vs Discharge
  const allMonths =
    filters.month !== 'ALL'
      ? [filters.month]
      : [...new Set(allRecords.map((r) => r.Admission_Date.slice(0, 7)))].sort();

  const monthlySeries = allMonths.map((ym) => {
    const admCount = filteredRecords.filter((r) => r.Admission_Date.startsWith(ym)).length;
    // Discharges occurring in month ym (matching non-month filters)
    const discCount = allRecords.filter((r) => {
      if (filters.department !== 'ALL' && r.Department !== filters.department) return false;
      if (filters.admissionType !== 'ALL' && r.Admission_Type !== filters.admissionType) return false;
      if (filters.patientStatus !== 'ALL' && r.Patient_Status !== filters.patientStatus) return false;
      return r.Discharge_Date !== '' && r.Discharge_Date.startsWith(ym);
    }).length;
    return {
      month: ym,
      label: formatMonthLabel(ym),
      admissions: admCount,
      discharges: discCount,
    };
  });

  // Chart 2 & Chart 3: Department-wise Admissions & Bed Occupancy by Department
  const departmentMetrics = scopedDepartments.map((dept) => {
    const deptRows = filteredRecords.filter((r) => r.Department === dept);
    const deptDischarged = deptRows.filter((r) => r.Discharge_Date !== '' && r.Length_of_Stay !== null);
    const deptAlos =
      deptDischarged.length > 0
        ? Number(
            (
              deptDischarged.reduce((s, r) => s + Number(r.Length_of_Stay || 0), 0) /
              deptDischarged.length
            ).toFixed(2)
          )
        : 0;
    const cap = deptCapMap.get(dept) || 0;
    const deptOccDays = deptBedDaySets.get(dept)?.size || 0;
    const deptAvailDays = cap * periodDays.length;
    const occPct = deptAvailDays > 0 ? Number(((deptOccDays / deptAvailDays) * 100).toFixed(1)) : 0;

    return {
      department: dept,
      admissions: deptRows.length,
      discharged: deptDischarged.length,
      active: deptRows.filter((r) => r.Discharge_Date === '').length,
      capacity: cap,
      occupiedBedDays: deptOccDays,
      availableBedDays: deptAvailDays,
      occupancyPct: occPct,
      avgLos: deptAlos,
    };
  });

  // Chart 6: Patient Distribution (Department & Admission Type)
  const deptDistribution = departmentMetrics
    .filter((d) => d.admissions > 0)
    .map((d) => ({ name: d.department, value: d.admissions }));

  const typeCounts = new Map();
  for (const r of filteredRecords) {
    typeCounts.set(r.Admission_Type, (typeCounts.get(r.Admission_Type) || 0) + 1);
  }
  const admissionTypeDistribution = [...typeCounts.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  // Chart 7: Top 10 Peak Hospital Load Days
  const peakLoadDays = [...dailyOccupancySeries]
    .sort((a, b) => b.occupiedBeds - a.occupiedBeds || a.date.localeCompare(b.date))
    .slice(0, 10)
    .map((d) => ({
      ...d,
      isHighPressure: d.occupancyPct >= 85,
    }));

  // Dynamic Analytical Insights derived directly from current filtered scope
  const topAdmissionsDept = [...departmentMetrics].sort((a, b) => b.admissions - a.admissions)[0];
  const topOccupancyDept = [...departmentMetrics].sort((a, b) => b.occupancyPct - a.occupancyPct)[0];
  const peakMonth = [...monthlySeries].sort((a, b) => b.admissions - a.admissions)[0];
  const highestPeakDay = peakLoadDays[0];
  const highPressureDaysCount = dailyOccupancySeries.filter((d) => d.occupancyPct >= 85).length;
  const criticalPressureDaysCount = dailyOccupancySeries.filter((d) => d.occupancyPct >= 90).length;

  return {
    kpis: {
      totalAdmissions,
      occupiedBedsSnapshot,
      availableBedsSnapshot,
      totalCapacityInScope,
      snapshotOccupancyPct,
      bedOccupancyPct,
      occupiedBedDays,
      availableBedDays,
      naiveBedDays,
      doubleCountPrevented: Math.max(0, naiveBedDays - occupiedBedDays),
      averageLengthOfStay,
      totalLosDays,
      totalDischarged,
      activePatientsInScope: filteredRecords.filter((r) => r.Discharge_Date === '').length,
      sameDayDischarges: filteredRecords.filter(
        (r) => r.Discharge_Date !== '' && r.Admission_Date === r.Discharge_Date
      ).length,
      periodStart,
      periodEnd,
      periodDayCount: periodDays.length,
    },
    monthlySeries,
    departmentMetrics,
    dailyOccupancySeries,
    deptDistribution,
    admissionTypeDistribution,
    peakLoadDays,
    insights: {
      topAdmissionsDept,
      topOccupancyDept,
      peakMonth,
      highestPeakDay,
      highPressureDaysCount,
      criticalPressureDaysCount,
    },
  };
}
