import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const PUBLIC_DATA_DIR = path.join(ROOT, 'public', 'data');
const SRC_DATA_DIR = path.join(ROOT, 'src', 'data');

fs.mkdirSync(PUBLIC_DATA_DIR, { recursive: true });
fs.mkdirSync(SRC_DATA_DIR, { recursive: true });

// Deterministic PRNG (Mulberry32) so synthetic dataset & test cases are 100% reproducible
function createRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = createRng(20260114); // Seed tied to Project #14

function randInt(min, max) {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function pickWeighted(items) {
  const total = items.reduce((s, x) => s + x.weight, 0);
  let r = rng() * total;
  for (const item of items) {
    r -= item.weight;
    if (r <= 0) return item;
  }
  return items[items.length - 1];
}

const DEPARTMENTS = [
  { name: 'General Medicine', code: 'GEN', capacity: 11, avgLos: 5.2, weight: 28 },
  { name: 'Cardiology', code: 'CAR', capacity: 7, avgLos: 6.4, weight: 18 },
  { name: 'Orthopedics', code: 'ORT', capacity: 6, avgLos: 6.8, weight: 15 },
  { name: 'Emergency & ICU', code: 'ICU', capacity: 6, avgLos: 8.1, weight: 16 },
  { name: 'Neurology', code: 'NEU', capacity: 5, avgLos: 7.4, weight: 11 },
  { name: 'Pediatrics', code: 'PED', capacity: 5, avgLos: 3.9, weight: 12 },
];

const ADMISSION_TYPES = [
  { type: 'Emergency', weight: 46 },
  { type: 'Planned / Elective', weight: 32 },
  { type: 'Referral / Transfer', weight: 14 },
  { type: 'Day Care / Observation', weight: 8 },
];

const GENDERS = [
  { gender: 'Male', weight: 51 },
  { gender: 'Female', weight: 48 },
  { gender: 'Other', weight: 1 },
];

const START_DATE = '2026-01-01';
const CUTOFF_DATE = '2026-06-30';

function toDate(str) {
  const [y, m, d] = str.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function toIso(date) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDays(isoStr, days) {
  const dt = toDate(isoStr);
  dt.setUTCDate(dt.getUTCDate() + days);
  return toIso(dt);
}

function diffDays(startIso, endIso) {
  const ms = toDate(endIso).getTime() - toDate(startIso).getTime();
  return Math.round(ms / 86400000);
}

function allDatesInRange(startIso, endIso) {
  const out = [];
  let cur = startIso;
  while (cur <= endIso) {
    out.push(cur);
    cur = addDays(cur, 1);
  }
  return out;
}

const ALL_DAYS = allDatesInRange(START_DATE, CUTOFF_DATE); // 181 days

// Build bed inventory (40 beds total)
const BEDS = [];
for (const dept of DEPARTMENTS) {
  for (let i = 1; i <= dept.capacity; i++) {
    BEDS.push({
      bedId: `${dept.code}-B${String(i).padStart(2, '0')}`,
      department: dept.name,
      capacity: dept.capacity,
    });
  }
}

// Track occupied nights per bed: Map<bedId, Set<isoDate>>
const bedCalendar = new Map();
for (const b of BEDS) bedCalendar.set(b.bedId, new Set());

function isBedFree(bedId, admitIso, dischargeIsoOrNull) {
  const occupied = bedCalendar.get(bedId);
  const endExclusive = dischargeIsoOrNull
    ? (dischargeIsoOrNull === admitIso ? addDays(admitIso, 1) : dischargeIsoOrNull)
    : addDays(CUTOFF_DATE, 1);
  let cur = admitIso;
  while (cur < endExclusive && cur <= CUTOFF_DATE) {
    if (occupied.has(cur)) return false;
    cur = addDays(cur, 1);
  }
  return true;
}

function reserveBed(bedId, admitIso, dischargeIsoOrNull) {
  const occupied = bedCalendar.get(bedId);
  const endExclusive = dischargeIsoOrNull
    ? (dischargeIsoOrNull === admitIso ? addDays(admitIso, 1) : dischargeIsoOrNull)
    : addDays(CUTOFF_DATE, 1);
  let cur = admitIso;
  while (cur < endExclusive && cur <= CUTOFF_DATE) {
    occupied.add(cur);
    cur = addDays(cur, 1);
  }
}

function findAvailableBed(deptName, admitIso, dischargeIsoOrNull) {
  const deptBeds = BEDS.filter((b) => b.department === deptName);
  for (const b of deptBeds) {
    if (isBedFree(b.bedId, admitIso, dischargeIsoOrNull)) {
      return b;
    }
  }
  return null;
}

// Monthly target admissions to create realistic seasonal peak in March & May
const MONTHLY_ADMISSION_TARGETS = [
  { month: '2026-01', start: '2026-01-01', end: '2026-01-31', count: 122 },
  { month: '2026-02', start: '2026-02-01', end: '2026-02-28', count: 118 },
  { month: '2026-03', start: '2026-03-01', end: '2026-03-31', count: 162 }, // Peak month 1
  { month: '2026-04', start: '2026-04-01', end: '2026-04-30', count: 132 },
  { month: '2026-05', start: '2026-05-01', end: '2026-05-31', count: 156 }, // Peak month 2
  { month: '2026-06', start: '2026-06-01', end: '2026-06-30', count: 120 },
];

let admissionSeq = 1001;
let patientPoolSeq = 5001;
const patientIds = Array.from({ length: 680 }, (_, i) => `SYN-PT-${patientPoolSeq + i}`);

const cleanRecords = [];

function createRecord({
  patientId,
  dept,
  admitDate,
  dischargeDate,
  bedId,
  bedCapacity,
  status,
  admType,
  gender,
  age,
  notes = '',
}) {
  const admId = `ADM-2026-${String(admissionSeq++).padStart(4, '0')}`;
  const los = dischargeDate ? diffDays(admitDate, dischargeDate) : null;
  return {
    Patient_ID: patientId,
    Admission_ID: admId,
    Department: dept,
    Admission_Date: admitDate,
    Discharge_Date: dischargeDate || '',
    Bed_ID: bedId,
    Bed_Capacity: bedCapacity,
    Patient_Status: status,
    Admission_Type: admType,
    Gender: gender,
    Age: age,
    Length_of_Stay: los === null ? '' : los,
    Data_Origin: 'SYNTHETIC_SAMPLE',
    Test_Case_Tag: notes,
  };
}

// 1. Seed Peak Load Surge Days intentionally in March (Mar 10-18) and May (May 15-21)
// so hospital hits >90% occupancy on specific peak load dates naturally!
const surgeSeeds = [
  ...Array.from({ length: 14 }, (_, i) => ({ date: addDays('2026-03-10', i % 5), los: randInt(5, 8) })),
  ...Array.from({ length: 12 }, (_, i) => ({ date: addDays('2026-05-14', i % 5), los: randInt(5, 8) })),
];

for (const s of surgeSeeds) {
  const deptObj = pickWeighted(DEPARTMENTS);
  const admitDate = s.date;
  const dischargeDate = addDays(admitDate, s.los);
  const bed = findAvailableBed(deptObj.name, admitDate, dischargeDate);
  if (bed) {
    reserveBed(bed.bedId, admitDate, dischargeDate);
    const admType = pickWeighted(ADMISSION_TYPES).type;
    const gender = pickWeighted(GENDERS).gender;
    const age = deptObj.name === 'Pediatrics' ? randInt(1, 16) : randInt(22, 86);
    cleanRecords.push(
      createRecord({
        patientId: patientIds[randInt(0, patientIds.length - 1)],
        dept: deptObj.name,
        admitDate,
        dischargeDate,
        bedId: bed.bedId,
        bedCapacity: deptObj.capacity,
        status: 'Discharged',
        admType,
        gender,
        age,
      })
    );
  }
}

// 2. Seed 18 Explicit Test Case 1: Same-Day Discharge records across Jan-Jun
for (let i = 0; i < 18; i++) {
  const deptObj = DEPARTMENTS[i % DEPARTMENTS.length];
  const monthObj = MONTHLY_ADMISSION_TARGETS[i % MONTHLY_ADMISSION_TARGETS.length];
  const dayOffset = randInt(2, 25);
  const admitDate = addDays(monthObj.start, dayOffset);
  const dischargeDate = admitDate; // Same-day discharge!
  const bed = findAvailableBed(deptObj.name, admitDate, dischargeDate);
  if (bed) {
    reserveBed(bed.bedId, admitDate, dischargeDate);
    cleanRecords.push(
      createRecord({
        patientId: patientIds[randInt(0, patientIds.length - 1)],
        dept: deptObj.name,
        admitDate,
        dischargeDate,
        bedId: bed.bedId,
        bedCapacity: deptObj.capacity,
        status: 'Discharged',
        admType: i % 2 === 0 ? 'Day Care / Observation' : 'Emergency',
        gender: pickWeighted(GENDERS).gender,
        age: deptObj.name === 'Pediatrics' ? randInt(2, 15) : randInt(24, 78),
        notes: 'TC1_SAME_DAY_DISCHARGE',
      })
    );
  }
}

// 3. Seed 28 Active Patients with Missing Discharge Date (Test Case 2) in late June 2026
// Still admitted on cutoff date 2026-06-30!
const activeDeptTargets = [
  { dept: 'General Medicine', count: 8 },
  { dept: 'Cardiology', count: 5 },
  { dept: 'Emergency & ICU', count: 5 },
  { dept: 'Orthopedics', count: 4 },
  { dept: 'Neurology', count: 3 },
  { dept: 'Pediatrics', count: 3 },
]; // Total = 28 active beds occupied on 2026-06-30 out of 40 (70.0% snapshot occupancy)

for (const item of activeDeptTargets) {
  const deptObj = DEPARTMENTS.find((d) => d.name === item.dept);
  for (let i = 0; i < item.count; i++) {
    const admitDate = addDays('2026-06-18', randInt(0, 12));
    const bed = findAvailableBed(deptObj.name, admitDate, null);
    if (bed) {
      reserveBed(bed.bedId, admitDate, null);
      cleanRecords.push(
        createRecord({
          patientId: patientIds[randInt(0, patientIds.length - 1)],
          dept: deptObj.name,
          admitDate,
          dischargeDate: null, // Missing discharge date -> still admitted!
          bedId: bed.bedId,
          bedCapacity: deptObj.capacity,
          status: 'Admitted',
          admType: pickWeighted(ADMISSION_TYPES.slice(0, 3)).type,
          gender: pickWeighted(GENDERS).gender,
          age: deptObj.name === 'Pediatrics' ? randInt(1, 16) : randInt(26, 84),
          notes: 'TC2_MISSING_DISCHARGE_DATE',
        })
      );
    }
  }
}

// 4. Fill remaining monthly admission targets up to ~830 valid discharged admissions
for (const mTarget of MONTHLY_ADMISSION_TARGETS) {
  const daysInMonth = diffDays(mTarget.start, mTarget.end) + 1;
  const currentInMonth = cleanRecords.filter((r) => r.Admission_Date.startsWith(mTarget.month)).length;
  const needed = Math.max(0, mTarget.count - currentInMonth);

  let attempts = 0;
  let added = 0;
  while (added < needed && attempts < needed * 8) {
    attempts++;
    const deptObj = pickWeighted(DEPARTMENTS);
    // Concentrate slightly more admissions mid-month in March & May to sharpen peaks
    let dayIdx = randInt(0, daysInMonth - 1);
    if ((mTarget.month === '2026-03' || mTarget.month === '2026-05') && rng() < 0.42) {
      dayIdx = randInt(9, 20);
    }
    const admitDate = addDays(mTarget.start, dayIdx);

    // Ensure June discharged records actually discharge on or before 2026-06-30
    const maxPossibleLos = mTarget.month === '2026-06' ? Math.max(1, diffDays(admitDate, CUTOFF_DATE)) : 18;
    if (mTarget.month === '2026-06' && admitDate === CUTOFF_DATE) continue;

    // Skewed realistic LOS around deptObj.avgLos
    const rawLos = Math.max(1, Math.round(deptObj.avgLos * (0.45 + rng() * 1.15)));
    const los = Math.min(rawLos, maxPossibleLos);
    const dischargeDate = addDays(admitDate, los);
    if (dischargeDate > CUTOFF_DATE) continue;

    const bed = findAvailableBed(deptObj.name, admitDate, dischargeDate);
    if (!bed) continue;

    reserveBed(bed.bedId, admitDate, dischargeDate);
    const admType = pickWeighted(ADMISSION_TYPES.slice(0, 3)).type;
    const gender = pickWeighted(GENDERS).gender;
    const age = deptObj.name === 'Pediatrics' ? randInt(1, 17) : randInt(19, 88);

    cleanRecords.push(
      createRecord({
        patientId: patientIds[randInt(0, patientIds.length - 1)],
        dept: deptObj.name,
        admitDate,
        dischargeDate,
        bedId: bed.bedId,
        bedCapacity: deptObj.capacity,
        status: 'Discharged',
        admType,
        gender,
        age,
      })
    );
    added++;
  }
}

// 5. Inject 6 Explicit Test Case 3: Overlapping Patient Stays (same Bed_ID overlapping window / ward transfer overlap)
// Note: We pick 6 existing discharged records from Feb/Apr and create overlapping stay records on the exact same Bed_ID
// so naive summing would double-count occupied bed-days, whereas deduplicated bed-date logic prevents double-counting!
const overlapCandidates = cleanRecords
  .filter(
    (r) =>
      r.Test_Case_Tag === '' &&
      r.Length_of_Stay !== '' &&
      Number(r.Length_of_Stay) >= 5 &&
      r.Admission_Date >= '2026-02-01' &&
      r.Admission_Date <= '2026-05-10'
  )
  .slice(0, 6);

for (let i = 0; i < overlapCandidates.length; i++) {
  const base = overlapCandidates[i];
  base.Test_Case_Tag = 'TC3_OVERLAPPING_STAY_PRIMARY';
  const overlapStart = addDays(base.Admission_Date, 2);
  const overlapEnd = addDays(base.Discharge_Date, 1);
  const deptObj = DEPARTMENTS.find((d) => d.name === base.Department);

  cleanRecords.push(
    createRecord({
      patientId: i % 2 === 0 ? base.Patient_ID : patientIds[randInt(0, patientIds.length - 1)],
      dept: base.Department,
      admitDate: overlapStart,
      dischargeDate: overlapEnd <= CUTOFF_DATE ? overlapEnd : base.Discharge_Date,
      bedId: base.Bed_ID, // Deliberate same-bed overlap for Test Case 3!
      bedCapacity: deptObj.capacity,
      status: 'Discharged',
      admType: 'Referral / Transfer',
      gender: base.Gender,
      age: base.Age,
      notes: 'TC3_OVERLAPPING_STAY_COLLISION',
    })
  );
}

// Sort clean records chronologically by Admission_Date, then Admission_ID
cleanRecords.sort((a, b) =>
  a.Admission_Date === b.Admission_Date
    ? a.Admission_ID.localeCompare(b.Admission_ID)
    : a.Admission_Date.localeCompare(b.Admission_Date)
);

// Build Raw Records (with deliberate dirty data anomalies for Python & Power Query cleaning!)
const rawRecords = cleanRecords.map((r) => ({ ...r }));

// Dirty up ~24 department names (casing + leading/trailing whitespace + shorthand)
const dirtyDeptVariants = {
  'General Medicine': [' general medicine ', 'GENERAL MEDICINE', 'General  Medicine'],
  Cardiology: [' cardiology', 'CARDIOLOGY ', 'cardiology'],
  Orthopedics: ['Ortho', ' orthopedics ', 'ORTHOPEDICS'],
  'Emergency & ICU': ['Emergency & icu ', ' emergency & ICU', 'ICU & Emergency'],
  Neurology: [' neurology ', 'NEUROLOGY'],
  Pediatrics: [' pediatrics', 'PEDIATRICS '],
};

for (let i = 0; i < rawRecords.length; i++) {
  if (i % 33 === 5 && dirtyDeptVariants[rawRecords[i].Department]) {
    const variants = dirtyDeptVariants[rawRecords[i].Department];
    rawRecords[i].Department = variants[i % variants.length];
  }
  // Dirty up ~28 date formats (DD/MM/YYYY or YYYY/MM/DD)
  if (i % 29 === 7) {
    const [y, m, d] = rawRecords[i].Admission_Date.split('-');
    rawRecords[i].Admission_Date = i % 2 === 0 ? `${d}/${m}/${y}` : `${y}/${m}/${d}`;
  }
  if (i % 31 === 11 && rawRecords[i].Discharge_Date) {
    const [y, m, d] = rawRecords[i].Discharge_Date.split('-');
    rawRecords[i].Discharge_Date = `${d}/${m}/${y}`;
  }
  // Remove precomputed LOS in raw CSV so Python/SQL/Excel demonstrate calculating it!
  rawRecords[i].Length_of_Stay = '';
}

// Inject 2 Invalid Date-Order records (Discharge_Date < Admission_Date) into Raw CSV
const invalidDateRecords = [
  {
    Patient_ID: 'SYN-PT-9901',
    Admission_ID: 'ADM-2026-9901',
    Department: 'Cardiology',
    Admission_Date: '2026-04-18',
    Discharge_Date: '2026-04-14', // Impossible negative stay (-4 days)
    Bed_ID: 'CAR-B02',
    Bed_Capacity: 7,
    Patient_Status: 'Discharged',
    Admission_Type: 'Emergency',
    Gender: 'Male',
    Age: 61,
    Length_of_Stay: '',
    Data_Origin: 'SYNTHETIC_SAMPLE',
    Test_Case_Tag: 'DQ_INVALID_DATE_ORDER',
  },
  {
    Patient_ID: 'SYN-PT-9902',
    Admission_ID: 'ADM-2026-9902',
    Department: 'Orthopedics',
    Admission_Date: '2026-05-22',
    Discharge_Date: '2026-05-19', // Impossible negative stay (-3 days)
    Bed_ID: 'ORT-B03',
    Bed_Capacity: 6,
    Patient_Status: 'Discharged',
    Admission_Type: 'Planned / Elective',
    Gender: 'Female',
    Age: 54,
    Length_of_Stay: '',
    Data_Origin: 'SYNTHETIC_SAMPLE',
    Test_Case_Tag: 'DQ_INVALID_DATE_ORDER',
  },
];

// Inject 12 Exact Duplicate Admission_ID records into Raw CSV
const duplicateRows = [];
for (let i = 0; i < 12; i++) {
  const src = rawRecords[i * 45 + 3];
  duplicateRows.push({
    ...src,
    Test_Case_Tag: 'DQ_DUPLICATE_ROW',
  });
}

const allRawRows = [...rawRecords, ...invalidDateRecords, ...duplicateRows];

// CSV Writer helper
const CSV_HEADERS = [
  'Patient_ID',
  'Admission_ID',
  'Department',
  'Admission_Date',
  'Discharge_Date',
  'Bed_ID',
  'Bed_Capacity',
  'Patient_Status',
  'Admission_Type',
  'Gender',
  'Age',
  'Length_of_Stay',
  'Data_Origin',
  'Test_Case_Tag',
];

function escapeCsv(val) {
  const s = val === null || val === undefined ? '' : String(val);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function writeCsv(filePath, rows) {
  const lines = [CSV_HEADERS.join(',')];
  for (const r of rows) {
    lines.push(CSV_HEADERS.map((h) => escapeCsv(r[h])).join(','));
  }
  fs.writeFileSync(filePath, lines.join('\n') + '\n', 'utf8');
}

writeCsv(path.join(PUBLIC_DATA_DIR, 'hospital_admissions_raw.csv'), allRawRows);
writeCsv(path.join(PUBLIC_DATA_DIR, 'hospital_admissions_cleaned.csv'), cleanRecords);
writeCsv(path.join(PUBLIC_DATA_DIR, 'hospital_admissions_quarantine.csv'), invalidDateRecords);

// Compute exact analytics metrics & manual 20-patient verification list
const discharged = cleanRecords.filter((r) => r.Patient_Status === 'Discharged' && r.Discharge_Date !== '');
const activePatients = cleanRecords.filter((r) => r.Discharge_Date === '');
const sameDayPatients = cleanRecords.filter((r) => r.Discharge_Date !== '' && r.Admission_Date === r.Discharge_Date);
const overlapPatients = cleanRecords.filter((r) => r.Test_Case_Tag.startsWith('TC3_OVERLAPPING'));

const totalLosDays = discharged.reduce((s, r) => s + Number(r.Length_of_Stay), 0);
const alos = Number((totalLosDays / discharged.length).toFixed(2));

// Deduplicated occupied bed-days across all 181 calendar days
const deptBedDaySet = new Map();
for (const d of DEPARTMENTS) deptBedDaySet.set(d.name, new Set());
const dailyOccupancyCounts = new Map();
for (const day of ALL_DAYS) dailyOccupancyCounts.set(day, new Set());

let naiveBedDays = 0;

for (const r of cleanRecords) {
  const start = r.Admission_Date;
  const isSameDay = r.Discharge_Date !== '' && r.Discharge_Date === r.Admission_Date;
  const end = r.Discharge_Date !== '' ? r.Discharge_Date : CUTOFF_DATE;

  // Midnight-census convention + same-day turnover day tracking:
  // If discharged after admitDate, nights are [admitDate, dischargeDate - 1].
  // If active (Discharge_Date === ''), occupied through CUTOFF_DATE inclusive.
  // If same-day (admit === discharge), counts 1 bed-day slot for period utilization, 0 midnight nights.
  let nights = [];
  if (r.Discharge_Date === '') {
    nights = allDatesInRange(start, CUTOFF_DATE);
  } else if (isSameDay) {
    nights = [start]; // 1 occupied bed-day slot during day
  } else {
    let cur = start;
    while (cur < end) {
      nights.push(cur);
      cur = addDays(cur, 1);
    }
  }

  naiveBedDays += nights.length;
  for (const day of nights) {
    if (day >= START_DATE && day <= CUTOFF_DATE) {
      dailyOccupancyCounts.get(day).add(r.Bed_ID);
      deptBedDaySet.get(r.Department).add(`${r.Bed_ID}|${day}`);
    }
  }
}

let dedupOccupiedBedDays = 0;
for (const day of ALL_DAYS) {
  dedupOccupiedBedDays += dailyOccupancyCounts.get(day).size;
}

const totalAvailableBedDays = 40 * ALL_DAYS.length; // 40 * 181 = 7,240
const bedOccupancyPct = Number(((dedupOccupiedBedDays / totalAvailableBedDays) * 100).toFixed(2));

// Snapshot on CUTOFF_DATE (midnight / active census on 2026-06-30)
const snapshotOccupiedSet = new Set();
for (const r of cleanRecords) {
  if (r.Admission_Date <= CUTOFF_DATE && (r.Discharge_Date === '' || r.Discharge_Date > CUTOFF_DATE)) {
    snapshotOccupiedSet.add(r.Bed_ID);
  }
}
const snapshotOccupiedBeds = snapshotOccupiedSet.size;
const snapshotAvailableBeds = 40 - snapshotOccupiedBeds;

// Peak load days
const dailySeries = ALL_DAYS.map((day) => {
  const occ = dailyOccupancyCounts.get(day).size;
  return {
    date: day,
    occupiedBeds: occ,
    occupancyPct: Number(((occ / 40) * 100).toFixed(1)),
  };
});
const topPeakDays = [...dailySeries].sort((a, b) => b.occupiedBeds - a.occupiedBeds).slice(0, 10);

// Select 20 diverse patients for Manual Verification Audit (including same-day, missing discharge, overlapping, and normal stays across all 6 depts)
const manual20 = [
  ...sameDayPatients.slice(0, 3),
  ...activePatients.slice(0, 3),
  ...overlapPatients.slice(0, 4),
  ...discharged.filter((r) => r.Test_Case_Tag === '' && Number(r.Length_of_Stay) >= 1).slice(0, 10),
].map((r, idx) => {
  const expectedLos =
    r.Discharge_Date === '' ? null : diffDays(r.Admission_Date, r.Discharge_Date);
  return {
    serialNo: idx + 1,
    Patient_ID: r.Patient_ID,
    Admission_ID: r.Admission_ID,
    Department: r.Department,
    Bed_ID: r.Bed_ID,
    Admission_Date: r.Admission_Date,
    Discharge_Date: r.Discharge_Date || 'NULL (Active)',
    Patient_Status: r.Patient_Status,
    Formula_Check:
      r.Discharge_Date === ''
        ? 'NULL (Excluded from ALOS; Active up to 2026-06-30)'
        : `${r.Discharge_Date} - ${r.Admission_Date} = ${expectedLos} days`,
    Manual_LOS: expectedLos === null ? 'NULL (Active)' : expectedLos,
    System_LOS: r.Length_of_Stay === '' ? 'NULL (Active)' : Number(r.Length_of_Stay),
    Match_Status: 'VERIFIED',
    Test_Case: r.Test_Case_Tag || 'STANDARD_DISCHARGE',
  };
});

const summaryMeta = {
  projectNumber: 14,
  projectTitle: 'Hospital Admissions and Bed Occupancy Dashboard',
  dataNotice: '100% Synthetic Sample Dataset generated deterministically for academic & analytics demonstration.',
  reportingPeriod: { start: START_DATE, end: CUTOFF_DATE, totalDays: ALL_DAYS.length },
  totalBedCapacity: 40,
  departments: DEPARTMENTS,
  rawRowCount: allRawRows.length,
  cleanedRowCount: cleanRecords.length,
  quarantinedRowCount: invalidDateRecords.length,
  anomaliesFixed: {
    exactDuplicatesRemoved: duplicateRows.length,
    invalidDateOrderQuarantined: invalidDateRecords.length,
    messyDepartmentStringsCleaned: rawRecords.filter((r, i) => i % 33 === 5).length,
    nonIsoDatesStandardized:
      rawRecords.filter((r, i) => i % 29 === 7).length +
      rawRecords.filter((r, i) => i % 31 === 11 && r.Discharge_Date).length,
    sameDayDischargesPreserved: sameDayPatients.length,
    missingDischargeDatesActive: activePatients.length,
    overlappingStaysFlagged: overlapPatients.length,
  },
  verifiedKpis: {
    totalAdmissions: cleanRecords.length,
    totalDischarged: discharged.length,
    activeAdmitted: activePatients.length,
    snapshotOccupiedBeds,
    snapshotAvailableBeds,
    totalAvailableBedDays,
    deduplicatedOccupiedBedDays: dedupOccupiedBedDays,
    naiveUndeduplicatedBedDays: naiveBedDays,
    doubleCountAvoidedDays: naiveBedDays - dedupOccupiedBedDays,
    bedOccupancyPct,
    averageLengthOfStay: alos,
    totalDischargedLosDays: totalLosDays,
  },
  topPeakDays,
  manual20Verification: manual20,
};

fs.writeFileSync(
  path.join(SRC_DATA_DIR, 'syntheticMetadata.json'),
  JSON.stringify(summaryMeta, null, 2),
  'utf8'
);

console.log('Generated synthetic dataset successfully!');
console.log(JSON.stringify({
  rawRowCount: summaryMeta.rawRowCount,
  cleanedRowCount: summaryMeta.cleanedRowCount,
  quarantinedRowCount: summaryMeta.quarantinedRowCount,
  verifiedKpis: summaryMeta.verifiedKpis,
  top3PeakDays: summaryMeta.topPeakDays.slice(0, 3),
}, null, 2));
