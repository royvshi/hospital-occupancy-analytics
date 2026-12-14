// Clean RFC-4180 compliant CSV parser + live raw-CSV standardization pipeline
// Mirrors Python Pandas & Excel Power Query cleaning transformations in browser memory

const DEPARTMENT_CANONICAL_MAP = {
  'general medicine': { name: 'General Medicine', capacity: 11 },
  'gen medicine': { name: 'General Medicine', capacity: 11 },
  cardiology: { name: 'Cardiology', capacity: 7 },
  orthopedics: { name: 'Orthopedics', capacity: 6 },
  ortho: { name: 'Orthopedics', capacity: 6 },
  'emergency & icu': { name: 'Emergency & ICU', capacity: 6 },
  'icu & emergency': { name: 'Emergency & ICU', capacity: 6 },
  emergency: { name: 'Emergency & ICU', capacity: 6 },
  icu: { name: 'Emergency & ICU', capacity: 6 },
  neurology: { name: 'Neurology', capacity: 5 },
  pediatrics: { name: 'Pediatrics', capacity: 5 },
};

export function parseCsvText(csvText) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  const text = csvText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      if (row.some((cell) => cell.trim() !== '')) {
        rows.push(row);
      }
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    if (row.some((cell) => cell.trim() !== '')) {
      rows.push(row);
    }
  }

  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.trim());
  const objects = [];

  for (let r = 1; r < rows.length; r++) {
    const obj = {};
    for (let c = 0; c < headers.length; c++) {
      obj[headers[c]] = (rows[r][c] ?? '').trim();
    }
    objects.push(obj);
  }
  return objects;
}

export function normalizeDateString(raw) {
  if (!raw) return '';
  const cleaned = String(raw).trim();
  if (!cleaned) return '';

  // YYYY-MM-DD or YYYY/MM/DD
  let m = cleaned.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (m) {
    const [, y, mo, d] = m;
    return `${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }

  // DD/MM/YYYY or DD-MM-YYYY
  m = cleaned.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (m) {
    const [, d, mo, y] = m;
    return `${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }

  const parsed = new Date(cleaned);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getUTCFullYear();
    const mo = String(parsed.getUTCMonth() + 1).padStart(2, '0');
    const d = String(parsed.getUTCDate()).padStart(2, '0');
    return `${y}-${mo}-${d}`;
  }
  return '';
}

export function normalizeDepartment(raw) {
  const collapsed = String(raw || '').trim().replace(/\s+/g, ' ');
  const mapped = DEPARTMENT_CANONICAL_MAP[collapsed.toLowerCase()];
  if (mapped) return mapped.name;
  return collapsed
    .split(' ')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : ''))
    .join(' ');
}

export function diffCalendarDays(startIso, endIso) {
  if (!startIso || !endIso) return null;
  const [sy, sm, sd] = startIso.split('-').map(Number);
  const [ey, em, ed] = endIso.split('-').map(Number);
  const ms = Date.UTC(ey, em - 1, ed) - Date.UTC(sy, sm - 1, sd);
  return Math.round(ms / 86400000);
}

/**
 * Cleans an arbitrary raw or pre-cleaned hospital admissions CSV record array,
 * returning cleaned records, quarantined invalid rows, and audit counters.
 */
export function cleanHospitalDataset(rawRows) {
  const seenAdmissionIds = new Set();
  const cleaned = [];
  const quarantined = [];
  let duplicatesRemoved = 0;
  let departmentsFixed = 0;
  let datesStandardized = 0;

  for (const row of rawRows) {
    const admId = (row.Admission_ID || '').trim();
    if (admId && seenAdmissionIds.has(admId)) {
      duplicatesRemoved++;
      continue;
    }
    if (admId) seenAdmissionIds.add(admId);

    const rawDept = row.Department || '';
    const normDept = normalizeDepartment(rawDept);
    if (rawDept !== normDept) departmentsFixed++;

    const rawAdmit = row.Admission_Date || '';
    const normAdmit = normalizeDateString(rawAdmit);
    if (rawAdmit && rawAdmit !== normAdmit) datesStandardized++;

    const rawDisc = row.Discharge_Date || '';
    const normDisc = normalizeDateString(rawDisc);
    if (rawDisc && rawDisc !== normDisc) datesStandardized++;

    if (!normAdmit) {
      quarantined.push({ ...row, Quarantine_Reason: 'MISSING_ADMISSION_DATE' });
      continue;
    }

    const los = normDisc ? diffCalendarDays(normAdmit, normDisc) : null;
    if (los !== null && los < 0) {
      quarantined.push({ ...row, Quarantine_Reason: 'DISCHARGE_BEFORE_ADMISSION' });
      continue;
    }

    const mappedCap = DEPARTMENT_CANONICAL_MAP[normDept.toLowerCase()]?.capacity;
    const capacityNum = Number(row.Bed_Capacity) || mappedCap || 10;

    cleaned.push({
      Patient_ID: row.Patient_ID || '',
      Admission_ID: admId,
      Department: normDept,
      Admission_Date: normAdmit,
      Discharge_Date: normDisc,
      Bed_ID: row.Bed_ID || `${normDept.slice(0, 3).toUpperCase()}-B01`,
      Bed_Capacity: capacityNum,
      Patient_Status: normDisc ? (row.Patient_Status || 'Discharged') : 'Admitted',
      Admission_Type: row.Admission_Type || 'Planned / Elective',
      Gender: row.Gender || 'Unknown',
      Age: Number(row.Age) || 0,
      Length_of_Stay: los,
      Data_Origin: row.Data_Origin || 'USER_UPLOADED_CSV',
      Test_Case_Tag: row.Test_Case_Tag || '',
    });
  }

  cleaned.sort((a, b) =>
    a.Admission_Date === b.Admission_Date
      ? a.Admission_ID.localeCompare(b.Admission_ID)
      : a.Admission_Date.localeCompare(b.Admission_Date)
  );

  return {
    cleaned,
    quarantined,
    audit: {
      rawRowCount: rawRows.length,
      cleanedRowCount: cleaned.length,
      quarantinedRowCount: quarantined.length,
      duplicatesRemoved,
      departmentsFixed,
      datesStandardized,
    },
  };
}
