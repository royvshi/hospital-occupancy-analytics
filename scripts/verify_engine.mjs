import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { parseCsvText, cleanHospitalDataset } from '../src/utils/csvParser.js';
import { computeDashboardAnalytics } from '../src/utils/analyticsEngine.js';

const root = process.cwd();
const rawText = fs.readFileSync(path.join(root, 'public', 'data', 'hospital_admissions_raw.csv'), 'utf8');
const cleanText = fs.readFileSync(path.join(root, 'public', 'data', 'hospital_admissions_cleaned.csv'), 'utf8');
const meta = JSON.parse(fs.readFileSync(path.join(root, 'src', 'data', 'syntheticMetadata.json'), 'utf8'));

const parsedRaw = parseCsvText(rawText);
assert.equal(parsedRaw.length, meta.rawRowCount, 'Raw row count mismatch');

const cleanResult = cleanHospitalDataset(parsedRaw);
assert.equal(cleanResult.cleaned.length, meta.cleanedRowCount, 'Cleaned count mismatch after client pipeline');
assert.equal(cleanResult.quarantined.length, meta.quarantinedRowCount, 'Quarantined count mismatch');
assert.equal(cleanResult.audit.duplicatesRemoved, meta.anomaliesFixed.exactDuplicatesRemoved, 'Duplicates mismatch');

const parsedClean = parseCsvText(cleanText).map((r) => ({
  ...r,
  Bed_Capacity: Number(r.Bed_Capacity),
  Age: Number(r.Age),
  Length_of_Stay: r.Length_of_Stay === '' ? null : Number(r.Length_of_Stay),
}));

const globalOut = computeDashboardAnalytics(parsedClean, {
  department: 'ALL',
  month: 'ALL',
  admissionType: 'ALL',
  patientStatus: 'ALL',
});

assert.equal(globalOut.kpis.totalAdmissions, meta.verifiedKpis.totalAdmissions);
assert.equal(globalOut.kpis.totalDischarged, meta.verifiedKpis.totalDischarged);
assert.equal(globalOut.kpis.activePatientsInScope, meta.verifiedKpis.activeAdmitted);
assert.equal(globalOut.kpis.occupiedBedsSnapshot, meta.verifiedKpis.snapshotOccupiedBeds);
assert.equal(globalOut.kpis.availableBedsSnapshot, meta.verifiedKpis.snapshotAvailableBeds);
assert.equal(globalOut.kpis.occupiedBedDays, meta.verifiedKpis.deduplicatedOccupiedBedDays);
assert.equal(globalOut.kpis.bedOccupancyPct, meta.verifiedKpis.bedOccupancyPct);
assert.equal(globalOut.kpis.averageLengthOfStay, meta.verifiedKpis.averageLengthOfStay);
assert.equal(globalOut.kpis.doubleCountPrevented, meta.verifiedKpis.doubleCountAvoidedDays);

// Verify dynamic slicer behavior (Cardiology + March 2026)
const cardOut = computeDashboardAnalytics(parsedClean, {
  department: 'Cardiology',
  month: 'ALL',
  admissionType: 'ALL',
  patientStatus: 'ALL',
});
assert.equal(cardOut.kpis.totalCapacityInScope, 7, 'Cardiology capacity should be 7 beds');
assert.ok(cardOut.kpis.totalAdmissions > 0 && cardOut.kpis.totalAdmissions < globalOut.kpis.totalAdmissions);

const marOut = computeDashboardAnalytics(parsedClean, {
  department: 'ALL',
  month: '2026-03',
  admissionType: 'ALL',
  patientStatus: 'ALL',
});
assert.equal(marOut.kpis.periodDayCount, 31, 'March 2026 should have 31 calendar days');
assert.equal(marOut.kpis.availableBedDays, 40 * 31, 'March available bed-days should be 1240');

// Verify cross-check between client-cleaned raw CSV and pre-cleaned CSV
const fromRawAnalytics = computeDashboardAnalytics(cleanResult.cleaned, {
  department: 'ALL',
  month: 'ALL',
  admissionType: 'ALL',
  patientStatus: 'ALL',
});
assert.equal(fromRawAnalytics.kpis.averageLengthOfStay, globalOut.kpis.averageLengthOfStay);
assert.equal(fromRawAnalytics.kpis.bedOccupancyPct, globalOut.kpis.bedOccupancyPct);

console.log('ALL VERIFICATION ASSERTIONS PASSED!');
console.log({
  globalKpis: globalOut.kpis,
  cardiologySample: {
    admissions: cardOut.kpis.totalAdmissions,
    capacity: cardOut.kpis.totalCapacityInScope,
    occupancyPct: cardOut.kpis.bedOccupancyPct,
    alos: cardOut.kpis.averageLengthOfStay,
  },
  marchSample: {
    admissions: marOut.kpis.totalAdmissions,
    occupancyPct: marOut.kpis.bedOccupancyPct,
    peakDay: marOut.insights.highestPeakDay,
  },
});
