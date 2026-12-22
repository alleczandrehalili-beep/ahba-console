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
const acct = jo => ('ZZ00000000000' + String(jo || 'X')).slice(-13);   // 13 characters like a real account number, one per JO
const job = (id, jo, org, completed, extra) => Object.assign({ id, job_order_no: jo, ibass_acct_no: acct(jo), subscriber: 'ZZ ' + jo, team: 'T', org_id: org, assigned_org_id: null, load_type: null, status: 'completed', completed_at: completed, deleted_at: null }, extra || {});
const row = (jo, comp, closed, extra) => Object.assign({ jo_no: jo, acct_no: acct(String(jo).trim().toUpperCase()), comp, subscriber_name: 'ZZ ' + jo, tran_type: 'MAINLINE APPLICATION', jo_date_closed: closed }, extra || {});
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

// ===== account number is the key (owner 2026-12-15: "ang pinaka-unique na pwede pagbasehan ay yung account number lang, ang JO ay
// pwedeng maulit sa magkaibang tao"). One account = one work per month, in-house and subcon. =====
const byAcct = (rep, a) => rep.rows.filter(r => r.acct === a);

test('account key: a FieldOps work order and a GSheet row of the same account are one work, whatever their JO numbers', () => {
  const b = base();
  b.jobs.push(job('WO-30', null, ORG.AHBA, '2026-11-20T03:00:00Z', { ibass_acct_no: '1878000000030', subscriber: 'ZZ THIRTY' }));   // no JO number in FieldOps
  b.sheetRows.push(row('R30', 'AHBA', '2026-11-21', { acct_no: '1878-0000-00030' }));                                                // same account, typed with dashes
  const rep = R.build(b), rows = byAcct(rep, '1878000000030');
  assert.equal(rows.length, 1);
  assert.equal(rep.totals.all.total, 15, '14 + one work, not two');
  const r = rows[0];
  assert.equal(r.source, 'both'); assert.equal(r.jo, 'R30'); assert.equal(r.kind, 'inhouse'); assert.equal(r.merged, 2);
  assert.equal(r.completed, '2026-11-20', 'the FieldOps date is the date of the work');
  assert.equal(r.subscriber, 'ZZ THIRTY');
  assert.ok(r.flags.some(f => /^Pinagsama/.test(f)));
  assert.equal(r.flags.some(f => /Walang JO/.test(f)), false, 'the GSheet row supplies the JO number');
  assert.equal(rep.match.both.inhouse, 2);
  assert.equal(rep.checks.find(c => c.id === 'merged').value, 1);
  assert.equal(rep.checks.find(c => c.id === 'merged').ok, true, 'merging is by design, never a warning');
});

test('account key: mainline + VAS of one account is one work; the QA status with an actual update wins and the heavier result leads', () => {
  const b = base();
  b.sheetRows.push(row('L3', 'J2', '2026-11-08', { acct_no: acct('R3'), tran_type: 'APPLICATION FOR VAS' }));
  let rep = R.build(b), r = byAcct(rep, acct('R3'))[0];
  assert.equal(byAcct(rep, acct('R3')).length, 1);
  assert.equal(rep.totals.all.total, 14); assert.equal(rep.totals.subcon.total, 11);
  assert.equal(r.jo, 'R3 + L3'); assert.equal(r.source, 'both'); assert.equal(r.completed, '2026-11-07');
  assert.equal(r.category, R.CATEGORY.SUBSTANDARD, 'touched beats the VAS line that has no audit');
  assert.equal(rep.contractors.find(c => c.name === 'J2').total, 2);
  // the VAS line gets its own audit, inspected later and found good: substandard still leads, the latest update is shown beside it
  b.audits.push(audit('QA-L3', 'L3', 'done', { source: 'sheet', visit_status: 'VISITED', assessment: 'GOOD', inspector: 'AHBA_QA05', inspected_at: '2026-11-25T05:30:00Z' }));
  b.items.push({ audit_id: 'QA-L3', item_id: 1, result: 'pass', remark: null });
  rep = R.build(b); r = byAcct(rep, acct('R3'))[0];
  assert.equal(r.category, R.CATEGORY.SUBSTANDARD); assert.equal(r.auditId, 'QA-3'); assert.equal(r.inspector, 'AHBA_QA02');
  assert.ok(r.findings.some(f => /Drop wire clamp/.test(f)));
  assert.match(r.rectification, /hindi pa naaayos/i);
  assert.equal(r.lastUpdateText, R.CATEGORY.STANDARD); assert.equal(r.lastUpdate, '2026-11-25 13:30'); assert.equal(r.lastUpdateBy, 'AHBA_QA05');
  assert.equal(rep.totals.all.touched, 5);
});

test('account key: one account is one work per month however far apart the dates are (owner: B)', () => {
  const b = base();
  b.sheetRows.push(row('R50', 'JHANRENZ', '2026-11-28', { acct_no: '1878000000050' }), row('R51', 'JHANRENZ', '2026-11-02', { acct_no: '1878000000050' }));
  const rep = R.build(b), rows = byAcct(rep, '1878000000050');
  assert.equal(rows.length, 1); assert.equal(rows[0].source, 'gsheet'); assert.equal(rows[0].completed, '2026-11-02', 'earliest GSheet date');
  assert.equal(rows[0].jo, 'R51 + R50'); assert.equal(rep.totals.all.total, 15);
});

test('account key: a blank or too-short account number is never used to merge — the JO number is used and the row is flagged', () => {
  const b = base();
  b.jobs.push(job('WO-40', 'R40', ORG.AHBA, '2026-11-20T03:00:00Z', { ibass_acct_no: '' }), job('WO-41', 'R41', ORG.AHBA, '2026-11-20T03:00:00Z', { ibass_acct_no: '123456' }), job('WO-42', 'R42', ORG.AHBA, '2026-11-21T03:00:00Z', { ibass_acct_no: '123456' }));
  const rep = R.build(b);
  assert.equal(rep.totals.all.total, 17);
  for (const jo of ['R40', 'R41', 'R42']) assert.ok(byJo(rep, jo).flags.some(f => /^Walang maaasahang account/.test(f)), jo);
  const c = rep.checks.find(x => x.id === 'no_acct'); assert.equal(c.value, 3); assert.equal(c.ok, false);
  assert.equal(R.filter(rep, { flag: '^Walang maaasahang account' }).length, 3);
  // a placeholder in FieldOps but a real account on the GSheet row of the same JO: the real one is the key
  const b2 = base(); b2.jobs.find(j => j.id === 'WO-1').ibass_acct_no = '123456';
  const r1 = byJo(R.build(b2), 'R1');
  assert.equal(r1.acct, acct('R1')); assert.equal(r1.flags.some(f => /account/i.test(f)), false);
});

test('account key: the same JO number on two different accounts is two works, and such a JO never moves a GSheet row to another month', () => {
  const b = base();
  b.sheetRows.push(row('R2', 'AHBA', '2026-11-06', { acct_no: '1878000009999', subscriber_name: 'ZZ IBANG TAO' }));   // R2 in FieldOps is another account
  let rep = R.build(b);
  assert.equal(rep.totals.all.total, 15);
  const two = rep.rows.filter(r => r.jo === 'R2');
  assert.equal(two.length, 2); assert.deepEqual(two.map(r => r.source).sort(), ['fieldops', 'gsheet']);
  for (const r of two) assert.ok(r.flags.some(f => /^Parehong JO number/.test(f)));
  assert.equal(rep.checks.find(c => c.id === 'jo_conflict').value, 2);
  assert.equal(two.find(r => r.source === 'fieldops').auditId, null, 'an audit known only by the shared JO number is not assumed to be the FieldOps account');
  const b2 = base(); b2.jobsByJo.find(j => j.id === 'WO-23').ibass_acct_no = '1878000008888';   // October job with the same JO but another account
  rep = R.build(b2);
  assert.ok(byJo(rep, 'R23'), 'counted in November: the October job is somebody else');
  assert.equal(rep.excluded.length, 0);
});

test('account key: FieldOps decides the contractor when the same account is in-house in one source and subcon in the other', () => {
  const b = base();
  b.jobs.push(job('WO-60', 'R60', ORG.J2, '2026-11-20T03:00:00Z', { ibass_acct_no: '1878000000060' }));
  b.sheetRows.push(row('L60', 'AHBA', '2026-11-20', { acct_no: '1878000000060' }));
  const r = byAcct(R.build(b), '1878000000060');
  assert.equal(r.length, 1); assert.equal(r[0].kind, 'subcon'); assert.equal(r[0].contractor, 'J2');
  assert.ok(r[0].flags.some(f => /^In-house at subcon/.test(f)));
});

test('latest QA update: what, when (Manila) and who — inspection, assignment, rectification; nothing when QA has not acted', () => {
  const b = base();
  let rep = R.build(b);
  assert.equal(byJo(rep, 'R1').lastUpdateText, R.CATEGORY.STANDARD); assert.equal(byJo(rep, 'R1').lastUpdate, '2026-11-21 10:00'); assert.equal(byJo(rep, 'R1').lastUpdateBy, 'AHBA_QA01');
  assert.match(byJo(rep, 'R9').lastUpdateText, /assign/i); assert.equal(byJo(rep, 'R9').lastUpdate, '2026-11-20 08:00'); assert.equal(byJo(rep, 'R9').lastUpdateBy, 'AHBA_QA03');
  assert.equal(byJo(rep, 'R2').lastUpdate, null, 'pool: no QA update yet'); assert.equal(byJo(rep, 'R21').lastUpdate, null);
  assert.equal(byJo(rep, 'R3').lastUpdateText, R.CATEGORY.SUBSTANDARD, 'an open rectification is not a newer update than the inspection');
  b.rectifications[0] = Object.assign({}, b.rectifications[0], { status: 'RECTIFIED', updated_at: '2026-12-02T01:00:00Z' });
  rep = R.build(b);
  assert.match(byJo(rep, 'R3').lastUpdateText, /naayos na/i); assert.equal(byJo(rep, 'R3').lastUpdate, '2026-12-02 09:00');
  assert.equal(byJo(rep, 'R3').category, R.CATEGORY.SUBSTANDARD, 'the QA status itself does not change');
  const x = R.exportRows(rep.rows).find(o => o['JO NO.'] === 'R3');
  for (const k of ['BILANG NG JO', 'HULING UPDATE NG QA', 'PETSA NG HULING UPDATE', 'NAG-UPDATE']) assert.ok(k in x, k);
  assert.equal(x['PETSA NG HULING UPDATE'], '2026-12-02 09:00');
});

test('qa-08: an SLI team answers with the result itself — the category follows team_result, not the checklist', () => {
  const done = (o) => Object.assign({ status: 'done' }, o);
  assert.equal(R.categoryOf(done({ team_result: 'NPA_INSPECTED', visit_status: 'VISITED / NPA' }), 0, 0, 0), R.CATEGORY.NPA_INSPECTED);       // no items, yet inspected
  assert.equal(R.categoryOf(done({ team_result: 'NPA_NOT_INSPECTED', visit_status: 'VISITED / NPA' }), 0, 0, 0), R.CATEGORY.NPA_NOT_INSPECTED);
  assert.equal(R.categoryOf(done({ team_result: 'STANDARD', visit_status: 'VISITED', assessment: 'GOOD' }), 0, 0, 0), R.CATEGORY.STANDARD);
  assert.equal(R.categoryOf(done({ team_result: 'SUBSTANDARD', visit_status: 'VISITED', assessment: 'FOR RECTIFY' }), 0, 0, 0), R.CATEGORY.SUBSTANDARD);
  assert.equal(R.categoryOf(done({ team_result: 'UNLOCATED', visit_status: 'UNLOCATED' }), 0, 0, 0), R.CATEGORY.UNLOCATED);
  assert.equal(R.categoryOf(done({ team_result: 'NON_EXISTENT', visit_status: 'NOT EXIST' }), 0, 0, 0), R.CATEGORY.NON_EXISTENT);
  assert.equal(R.categoryOf({ status: 'assigned', team_result: null }, 0, 0, 0), R.CATEGORY.FOR_VISIT);                                       // on a team, not yet answered
  assert.equal(R.categoryOf(done({ visit_status: 'VISITED / NPA' }), 0, 0, 0), R.CATEGORY.NPA_NOT_INSPECTED);                                // inspector rows: unchanged
});
