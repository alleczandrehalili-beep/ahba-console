// qa-monthly-report.test.mjs — rules of the QA monthly report (owner decisions 2026-12-15). Fake rows only ("ZZ").
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const R = createRequire(import.meta.url)('./qa-monthly-report.js');

const ORG = { AHBA: 'o-ahba', J2: 'o-j2', RIA: 'o-ria' };
const orgs = [{ id: ORG.AHBA, code: 'AHBA', name: 'AHBA Development (GC)' }, { id: ORG.J2, code: 'AHBA_MS02', name: 'J2' }, { id: ORG.RIA, code: 'AHBA_MS08', name: 'RIA TECHNOLOGY' }];
const contractors = [
  { sheet_name: 'AHBA', display_name: 'AHBA (in-house)', org_id: null, kind: 'inhouse' },
  { sheet_name: 'J2', display_name: 'J2', org_id: ORG.J2, kind: 'subcon' },
  { sheet_name: 'AHBA_MS02', display_name: 'J2', org_id: ORG.J2, kind: 'subcon' },
  { sheet_name: 'RIA', display_name: 'RIA', org_id: ORG.RIA, kind: 'subcon' },
  { sheet_name: 'JHANRENZ', display_name: 'JHANRENZ', org_id: null, kind: 'subcon' },
];
const checklist = [{ id: 1, label: 'Drop wire clamp' }, { id: 2, label: 'Modem placement' }];
const job = (id, jo, org, completed, extra) => Object.assign({ id, job_order_no: jo, ibass_acct_no: 'A' + jo, subscriber: 'ZZ ' + jo, team: 'T', org_id: org, assigned_org_id: null, load_type: null, status: 'completed', completed_at: completed, deleted_at: null }, extra || {});
const row = (jo, comp, closed, extra) => Object.assign({ jo_no: jo, acct_no: 'A' + jo, comp, subscriber_name: 'ZZ ' + jo, tran_type: 'MAINLINE APPLICATION', jo_date_closed: closed }, extra || {});
const audit = (id, jo, status, extra) => Object.assign({ id, source: 'fieldops', job_id: null, jo_no: jo, status, visit_status: null, assessment: null, inspector: null, assigned_to: null, inspected_at: null, remarks: null, total_violations: 0, reinspection_of: null, rectification_id: null, updated_at: '2026-11-20T00:00:00Z' }, extra || {});

function base() {
  return {
    month: '2026-11', now: '2026-12-15T06:20:00Z', lastSyncAt: '2026-12-15T06:10:00Z', orgs, contractors, checklist,
    jobs: [
      job('WO-1', 'R1', ORG.AHBA, '2026-11-05T03:00:00Z'),                    // in both, in-house, standard
      job('WO-2', 'R2', ORG.AHBA, '2026-11-06T03:00:00Z'),                    // FieldOps only, in-house, not dispatched (pool)
      job('WO-3', 'R3', ORG.J2, '2026-11-07T03:00:00Z'),                      // in both, subcon, substandard
      job('WO-4', 'R4', ORG.J2, '2026-11-30T17:30:00Z'),                      // 01:30 Dec 1 Manila → NOT November
      job('SLRT-5', null, ORG.AHBA, '2026-11-08T03:00:00Z', { load_type: 'SLR-TICKET' }),   // SLR — never counted
      job('WO-6', 'R6', ORG.RIA, '2026-10-31T16:30:00Z'),                     // 00:30 Nov 1 Manila → November; sheet says October → date differs
      job('WO-7', 'R7', ORG.RIA, '2026-11-09T03:00:00Z'),                     // NPA without checklist
      job('WO-8', 'R8', ORG.RIA, '2026-11-10T03:00:00Z'),                     // NPA with checklist
      job('WO-9', 'R9', ORG.RIA, '2026-11-11T03:00:00Z'),                     // assigned
      job('WO-10', 'R10', ORG.RIA, '2026-11-12T03:00:00Z'),                   // unlocated
      job('WO-11', 'R11', ORG.RIA, '2026-11-13T03:00:00Z'),                   // not exist
      job('WO-12', 'R12', ORG.RIA, '2026-11-14T03:00:00Z'),                   // house closed
    ],
    sheetRows: [
      row('R1', 'AHBA', '2026-11-05'), row('r3 ', 'J2', '2026-11-07'), row('R7', 'RIA', '2026-11-09'), row('R8', 'RIA', '2026-11-10'),
      row('R20', 'J2', '2026-11-15'),            // GSheet only, FieldOps job still pending
      row('R21', 'AHBA', '2026-11-16'),          // GSheet only, not in FieldOps at all (in-house, counted — owner)
      row('R22', 'JHANRENZ', '2026-11-17'),      // GSheet only, contractor without an org
      row('R23', 'J2', '2026-11-18'),            // completed in FieldOps in October → belongs to October
      row('R24', 'RIA', '2026-11-19'),           // cancelled in FieldOps, closed per GSheet → counted + flagged
    ],
    jobsByJo: [
      job('WO-20', 'R20', ORG.J2, null, { status: 'pending' }),
      job('WO-23', 'R23', ORG.J2, '2026-10-20T03:00:00Z'),
      job('WO-24', 'R24', ORG.RIA, null, { status: 'cancelled' }),
    ],
    sheetByJo: [row('R6', 'RIA', '2026-10-31')],
    audits: [
      audit('QA-1', 'R1', 'done', { visit_status: 'VISITED', assessment: 'GOOD', inspector: 'AHBA_QA01', inspected_at: '2026-11-21T02:00:00Z', remarks: 'ok' }),
      audit('QA-2', 'R2', 'pool'),
      audit('QA-3', 'R3', 'done', { visit_status: 'VISITED', assessment: 'FOR RECTIFY', inspector: 'AHBA_QA02', inspected_at: '2026-11-22T02:00:00Z', remarks: 'ayusin', total_violations: 1, rectification_id: 'RX-3' }),
      audit('QA-3r', 'R3x', 'assigned', { source: 'reinspection', reinspection_of: 'QA-3', jo_no: null, job_id: 'WO-3' }),   // never the JO's main audit
      audit('QA-7', 'R7', 'done', { visit_status: 'VISITED / NPA', inspected_at: '2026-11-23T02:00:00Z', inspector: 'AHBA_QA01' }),
      audit('QA-8', 'R8', 'done', { visit_status: 'VISITED / NPA', inspected_at: '2026-11-23T03:00:00Z', inspector: 'AHBA_QA01' }),
      audit('QA-9', 'R9', 'assigned', { assigned_to: 'AHBA_QA03' }),
      audit('QA-10', 'R10', 'done', { visit_status: 'UNLOCATED' }),
      audit('QA-11', 'R11', 'done', { visit_status: 'NOT EXIST' }),
      audit('QA-12', null, 'done', { job_id: 'WO-12', visit_status: 'H.CLOSED' }),      // linked by job id only
      audit('QA-20', 'R20', 'queued', { source: 'sheet' }),
    ],
    items: [{ audit_id: 'QA-1', item_id: 1, result: 'pass', remark: null }, { audit_id: 'QA-3', item_id: 1, result: 'fail', remark: 'walang clamp' }, { audit_id: 'QA-3', item_id: 2, result: 'pass', remark: null }, { audit_id: 'QA-8', item_id: 1, result: 'pass', remark: null }],
    violations: [{ audit_id: 'QA-3', code: 'V-01', description: 'No drop wire clamp', remark: null }],
    rectifications: [{ id: 'RX-3', audit_id: 'QA-3', status: 'FOR RECTIFICATION', close_reason: null, rectified_at: null, deadline: '2026-12-01' }],
  };
}
const byJo = (rep, jo) => rep.rows.find(r => r.jo === jo);

test('scope and month: SLR tickets never count; the month is the Manila completed date; FieldOps wins over the GSheet date', () => {
  const rep = R.build(base());
  assert.equal(byJo(rep, 'R4'), undefined, 'completed 01:30 Dec 1 Manila is December');
  assert.ok(byJo(rep, 'R6'), 'completed 00:30 Nov 1 Manila is November');
  assert.ok(byJo(rep, 'R6').flags.some(f => /date differs/i.test(f)), 'GSheet says October → flagged');
  assert.equal(rep.rows.some(r => /SLRT/.test(r.fieldopsId || '')), false);
  assert.equal(byJo(rep, 'R23'), undefined, 'a GSheet November row completed in FieldOps in October belongs to October');
  assert.ok(rep.excluded.some(x => x.jo === 'R23' && /2026-10/.test(x.reason)));
});

test('counter-check: in both / FieldOps only / GSheet only, split in-house and subcon, each JO once', () => {
  const rep = R.build(base());
  assert.equal(rep.totals.all.total, 14);          // 10 FieldOps November WO (R1,R2,R3,R6..R12) + R20, R21, R22, R24
  assert.deepEqual(JSON.parse(JSON.stringify(rep.match)), { both: { inhouse: 1, subcon: 4, total: 5 }, fieldops: { inhouse: 1, subcon: 4, total: 5 }, gsheet: { inhouse: 1, subcon: 3, total: 4 } });
  assert.equal(rep.totals.inhouse.total, 3); assert.equal(rep.totals.subcon.total, 11);
  assert.equal(byJo(rep, 'R3').source, 'both', 'JO numbers match trimmed and case-insensitively');
  assert.equal(byJo(rep, 'R20').fieldopsStatus, 'pending');
  assert.equal(byJo(rep, 'R21').fieldopsStatus, 'not in FieldOps');
  assert.equal(byJo(rep, 'R21').kind, 'inhouse', 'in-house GSheet-only rows are counted (owner)');
  assert.ok(byJo(rep, 'R24').flags.some(f => /cancelled/i.test(f)));
  assert.equal(new Set(rep.rows.map(r => r.jo)).size, rep.rows.length);
});

test('the eight QA categories', () => {
  const rep = R.build(base()), C = R.CATEGORY;
  const cat = jo => byJo(rep, jo).category;
  assert.equal(cat('R1'), C.STANDARD);
  assert.equal(cat('R3'), C.SUBSTANDARD);
  assert.equal(cat('R8'), C.NPA_INSPECTED);
  assert.equal(cat('R7'), C.NPA_NOT_INSPECTED);
  assert.equal(cat('R12'), C.NPA_NOT_INSPECTED, 'house closed = visited, not inspected');
  assert.equal(cat('R2'), C.NOT_DISPATCHED, 'pool = not dispatched');
  assert.equal(cat('R20'), C.NOT_DISPATCHED, 'queued = not dispatched');
  assert.equal(cat('R21'), C.NOT_DISPATCHED, 'no audit at all = not dispatched');
  assert.equal(cat('R9'), C.FOR_VISIT);
  assert.equal(cat('R10'), C.UNLOCATED);
  assert.equal(cat('R11'), C.NON_EXISTENT);
  for (const jo of ['R1', 'R3', 'R7', 'R8', 'R12']) assert.equal(byJo(rep, jo).group, 'touched', jo);
  for (const jo of ['R2', 'R9', 'R10', 'R11', 'R20', 'R21']) assert.equal(byJo(rep, jo).group, 'untouched', jo);
  assert.equal(rep.totals.all.touched, 5); assert.equal(rep.totals.all.untouched, 9);
  assert.equal(byJo(rep, 'R3').auditId, 'QA-3', 'a re-inspection audit is never the main audit of the JO');
});

test('standard needs everything good: GOOD with a failed item or a violation is substandard', () => {
  const b = base();
  b.items.push({ audit_id: 'QA-1', item_id: 2, result: 'fail', remark: 'mali' });
  assert.equal(byJo(R.build(b), 'R1').category, R.CATEGORY.SUBSTANDARD);
  const b2 = base(); b2.violations.push({ audit_id: 'QA-1', code: 'V-02', description: 'x', remark: null });
  assert.equal(byJo(R.build(b2), 'R1').category, R.CATEGORY.SUBSTANDARD);
});

test('updates: visit date, inspector, remarks, findings and rectification of a substandard JO', () => {
  const r = byJo(R.build(base()), 'R3');
  assert.equal(r.inspector, 'AHBA_QA02'); assert.equal(r.visitDate, '2026-11-22'); assert.equal(r.remarks, 'ayusin');
  assert.ok(r.findings.some(f => /Drop wire clamp/.test(f) && /walang clamp/.test(f)));
  assert.ok(r.findings.some(f => /V-01/.test(f) && /No drop wire clamp/.test(f)));
  assert.equal(r.findings.some(f => /Modem placement/.test(f)), false, 'passed items are not findings');
  assert.match(r.rectification, /hindi pa naaayos/i);
  const b = base(); b.rectifications[0].status = 'RECTIFIED';
  assert.match(byJo(R.build(b), 'R3').rectification, /naayos na/i);
  assert.equal(byJo(R.build(base()), 'R9').inspector, 'AHBA_QA03', 'an assigned JO shows its inspector');
});

test('per contractor: in-house is one row; a subcon is grouped by its org whatever name the source used', () => {
  const rep = R.build(base());
  const names = rep.contractors.map(c => c.name);
  assert.equal(names.filter(n => /in-house/i.test(n)).length, 1);
  const j2 = rep.contractors.find(c => c.name === 'J2');
  assert.equal(j2.total, 2, 'R3 (FieldOps org) + R20 (sheet COMP J2) are the same contractor');
  assert.ok(rep.contractors.find(c => c.name === 'JHANRENZ'), 'a contractor without an org still gets its row');
  for (const c of rep.contractors) assert.equal(Object.values(c.cats).reduce((a, b) => a + b, 0), c.total, c.name);
  assert.equal(rep.contractors.reduce((a, c) => a + c.total, 0), rep.totals.all.total);
});

test('accuracy checks: sums, duplicates, categories, GSheet freshness, anomalies', () => {
  const rep = R.build(base());
  const chk = id => rep.checks.find(c => c.id === id);
  for (const id of ['sum', 'unique', 'categories', 'fresh']) assert.equal(chk(id).ok, true, id);
  assert.equal(chk('date_differs').value, 1); assert.equal(chk('other_month').value, 1); assert.equal(chk('cancelled').value, 1);
  assert.equal(rep.ok, false, 'anomalies make the badge amber');
  const stale = base(); stale.lastSyncAt = '2026-12-14T00:00:00Z';
  assert.equal(R.build(stale).checks.find(c => c.id === 'fresh').ok, false);
  const dup = base(); dup.jobs.push(job('WO-1b', 'R1', ORG.AHBA, '2026-11-25T03:00:00Z'));
  const rd = R.build(dup);
  assert.equal(rd.totals.all.total, 14, 'the same JO is still counted once');
  assert.equal(rd.checks.find(c => c.id === 'unique').ok, false);
  const clean = base(); clean.sheetRows = clean.sheetRows.filter(r => !['R23', 'R24'].includes(r.jo_no)); clean.sheetByJo = []; clean.jobs = clean.jobs.filter(j => j.id !== 'WO-6');
  assert.equal(R.build(clean).ok, true);
});

test('filter and export rows', () => {
  const rep = R.build(base());
  assert.equal(R.filter(rep, { kind: 'subcon', category: R.CATEGORY.NOT_DISPATCHED }).length, 4);      // R6, R20, R22, R24
  assert.equal(R.filter(rep, { group: 'touched' }).length, 5);
  assert.equal(R.filter(rep, { source: 'gsheet', kind: 'inhouse' }).length, 1);
  assert.equal(R.filter(rep, { contractor: 'J2' }).length, 2);
  assert.equal(R.filter(rep, { q: 'zz r21' }).length, 1);
  const x = R.exportRows(rep.rows)[0];
  for (const k of ['JO NO.', 'ACCOUNT NO.', 'SUBSCRIBER', 'CONTRACTOR', 'IN-HOUSE / SUBCON', 'DATE COMPLETED', 'QA STATUS', 'TOUCHED / UNTOUCHED', 'QA VISIT DATE', 'INSPECTOR', 'REMARKS', 'FINDINGS', 'RECTIFICATION', 'SOURCE', 'FIELDOPS STATUS', 'FLAGS']) assert.ok(k in x, k);
});
