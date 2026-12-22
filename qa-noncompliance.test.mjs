// Tests for the QA Validation · Non Compliance list. Every row is fake ("ZZ") — no subscriber data lives in this repo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const N = require('./qa-noncompliance.js');
const R = require('./qa-validation-report.js');

const NOW = Date.parse('2026-12-21T07:00:00Z');   // Dec 21, 3:00 PM Manila
const ORGS = { gc: { code: 'AHBA', name: 'AHBA Development (GC)' }, s1: { code: 'ZZ_MS01', name: 'ZZ Subcon' } };
const job = (n, o) => Object.assign({ id: 'WO-ZZ-' + n, org_id: 's1', team: 'ZZ_SLI01', subscriber: 'ZZ SAMPLE ' + n, ibass_acct_no: '99900' + n, job_order_no: 'JO-ZZ-' + n,
  load_type: null, load_date: '2026-12-16', status: 'completed', validated: false, completed_at: '2026-12-16T02:15:00Z', updated_at: '2026-12-16T02:15:00Z', area: 'ZZ AREA' }, o);
const OPEN = { status: 'in-progress', qa_returned_at: '2026-12-18T01:40:00Z', qa_returned_by: 'ZZ QA', qa_return_remarks: 'Kulang ang NAP photos' };

test('state: only a JO that QA returned is on the list; validated wins, then open, then re-submitted', () => {
  assert.equal(N.stateOf(job(1, {})), '');
  assert.equal(N.stateOf(job(1, OPEN)), 'open');
  assert.equal(N.stateOf(job(1, { ...OPEN, status: 'completed', qa_return_resolved_at: '2026-12-20T07:02:00Z' })), 'resubmitted');
  assert.equal(N.stateOf(job(1, { ...OPEN, status: 'completed', qa_return_resolved_at: '2026-12-20T07:02:00Z', validated: true })), 'compliance');
  assert.equal(N.stateOf(job(1, { ...OPEN, validated: true })), 'compliance');   // same precedence as the page and the Excel report
  assert.equal(N.build({ jobs: [job(1, {})], orgs: ORGS, now: NOW }).rows.length, 0);
});

test('days open are Manila calendar days since the return', () => {
  assert.equal(N.daysSince('2026-12-18T01:40:00Z', NOW), 3);
  assert.equal(N.daysSince('2026-12-20T16:30:00Z', NOW), 0);   // Dec 21, 12:30 AM Manila = today
  assert.equal(N.daysSince('2026-12-20T15:30:00Z', NOW), 1);   // Dec 20, 11:30 PM Manila = yesterday
  assert.equal(N.daysSince('2026-12-25T00:00:00Z', NOW), 0);   // never negative
  assert.equal(N.daysSince('', NOW), 0);
});

test('rows: one completion date, own return / re-submitted / compliance dates, missing photos from the checklist of the JO', () => {
  const labels = R.labelsFor(job(1, {}));
  const have = labels.filter(l => !/NAP STENCIL|NAP LOCATION/.test(l));
  const rep = N.build({ now: NOW, orgs: ORGS, photos: { 'WO-ZZ-1': have, 'WO-ZZ-3': labels }, jobs: [
    job(1, OPEN),
    job(2, { ...OPEN, status: 'completed', qa_return_resolved_at: '2026-12-20T07:02:00Z' }),
    job(3, { ...OPEN, status: 'completed', qa_return_resolved_at: '2026-12-19T07:02:00Z', validated: true, validated_at: '2026-12-20T01:00:00Z' })] });
  const [a, b, c] = rep.rows;
  assert.deepEqual([a.id, a.state, a.label, a.days, a.required, a.uploaded], ['WO-ZZ-1', 'open', 'Non Compliance', 3, 26, 24]);
  assert.deepEqual(a.missing, ['NAP STENCIL', 'NAP LOCATION']);
  assert.equal(a.completedAt, '2026-12-16T02:15:00Z'); assert.equal(a.resubmittedAt, ''); assert.equal(a.compliedAt, '');
  assert.deepEqual([a.contractor, a.gc, a.by, a.remarks, a.acct, a.name], ['ZZ SUBCON', false, 'ZZ QA', 'Kulang ang NAP photos', '999001', 'ZZ SAMPLE 1']);
  assert.deepEqual([b.state, b.days, b.resubmittedAt, b.missing, b.uploaded], ['resubmitted', 0, '2026-12-20T07:02:00Z', null, null]);   // photos not loaded → unknown, not "complete"
  assert.deepEqual([c.state, c.compliedAt, c.missing.length, c.uploaded], ['compliance', '2026-12-20T01:00:00Z', 0, 26]);
  assert.deepEqual(rep.summary, { open: 1, resubmitted: 1, compliance: 1, total: 3, aged: 1 });
});

test('order: open first with the longest open on top, then re-submitted, then compliance; contractors GC first', () => {
  const rep = N.build({ now: NOW, orgs: ORGS, jobs: [
    job(1, { ...OPEN, qa_returned_at: '2026-12-20T01:00:00Z' }),
    job(2, { ...OPEN, org_id: 'gc', qa_returned_at: '2026-12-15T01:00:00Z' }),
    job(3, { ...OPEN, validated: true, qa_returned_at: '2026-12-10T01:00:00Z' }),
    job(4, { ...OPEN, qa_return_resolved_at: '2026-12-19T01:00:00Z', qa_returned_at: '2026-12-12T01:00:00Z' }),
    job(5, { ...OPEN, org_id: 'gone', qa_returned_at: '2026-12-21T01:00:00Z' })] });
  assert.deepEqual(rep.rows.map(r => r.id), ['WO-ZZ-2', 'WO-ZZ-1', 'WO-ZZ-5', 'WO-ZZ-4', 'WO-ZZ-3']);
  assert.deepEqual(rep.contractors.map(c => [c.name, c.open, c.resubmitted, c.compliance, c.total]), [['GC (AHBA)', 1, 0, 0, 1], ['WALANG ORG', 1, 0, 0, 1], ['ZZ SUBCON', 1, 1, 1, 3]]);
  assert.deepEqual(rep.summary, { open: 3, resubmitted: 1, compliance: 1, total: 5, aged: 1 });   // only the Dec 15 return is 2+ days old
});

test('filter: by state, by contractor, and every typed word must appear', () => {
  const rep = N.build({ now: NOW, orgs: ORGS, jobs: [job(1, OPEN), job(2, { ...OPEN, org_id: 'gc', team: 'AHBA_SLI09', qa_return_remarks: 'Malabo ang SAR' }),
    job(3, { ...OPEN, validated: true })] });
  assert.deepEqual(N.filter(rep.rows, { state: 'open' }).map(r => r.id), ['WO-ZZ-1', 'WO-ZZ-2']);
  assert.deepEqual(N.filter(rep.rows, { state: '', org: 'gc' }).map(r => r.id), ['WO-ZZ-2']);
  assert.deepEqual(N.filter(rep.rows, { q: '  malabo   sli09 ' }).map(r => r.id), ['WO-ZZ-2']);
  assert.deepEqual(N.filter(rep.rows, { q: 'malabo zz_sli01' }), []);
  assert.equal(N.filter(rep.rows, {}).length, 3);
  assert.deepEqual(N.summarize(N.filter(rep.rows, { org: 's1' })), { open: 1, resubmitted: 0, compliance: 1, total: 2, aged: 1 });
});

test('Excel: one sheet, header row 5, account number stays text, statuses styled, workbook builds', () => {
  const rep = N.build({ now: NOW, orgs: ORGS, photos: { 'WO-ZZ-1': [] }, jobs: [job(1, OPEN), job(2, { ...OPEN, validated: true, validated_at: '2026-12-20T01:00:00Z' })] });
  const [sh] = N.toSheets(rep, { scope: 'ZZ SUBCON', asOf: 'Dec 21, 2026' });
  assert.equal(sh.name, 'NON COMPLIANCE');
  assert.match(sh.cells[1][0].v, /^ZZ SUBCON · .* as of Dec 21, 2026$/);
  assert.match(sh.cells[2][0].v, /Non Compliance \(nasa team pa\): 1 .* Compliance: 1 .* pataas: 1/);
  assert.deepEqual(sh.cells[4].map(c => c.v), N.HEAD);
  const r1 = sh.cells[5], r2 = sh.cells[6];
  assert.deepEqual([r1[0].v, r1[1].v, r1[2].v, r1[3].v, r1[3].s, r1[8].v, r1[8].s, r1[11].v, r1[12].v, r1[16].v, r1[16].s],
    [1, 'ZZ SUBCON', 'WO-ZZ-1', '999001', 'text', 3, 'bad', 0, 26, 'NON COMPLIANCE', 'st_no']);
  assert.equal(r1[13].v.split(' · ').length, 26);
  assert.match(r1[6].v, /^Dec 16, 2026/); assert.match(r1[7].v, /^Dec 18, 2026/); assert.equal(r1[14].v, ''); assert.equal(r1[15].v, '');
  assert.deepEqual([r2[8].v, r2[11].v, r2[13].v, r2[16].v, r2[16].s], ['', '', '', 'COMPLIANCE', 'st_ok']);
  assert.match(r2[15].v, /^Dec 20, 2026/);
  assert.deepEqual(sh.autofilter, { r1: 4, c1: 0, r2: 6, c2: N.HEAD.length - 1 });
  const wb = R.toWorkbook(N.toSheets(rep)), ws = wb.Sheets['NON COMPLIANCE'];
  assert.deepEqual(wb.SheetNames, ['NON COMPLIANCE']);
  assert.equal(ws.D6.t, 's'); assert.equal(ws.I6.t, 'n'); assert.equal(ws['!autofilter'].ref, 'A5:Q7');
  const empty = N.toSheets(N.build({ jobs: [], orgs: ORGS, now: NOW }))[0];
  assert.equal(empty.cells.length, 5); assert.equal(empty.autofilter, null);
  assert.deepEqual(N.toSheets(rep, { rows: N.filter(rep.rows, { state: 'open' }) })[0].cells.length, 6);
});

test('SLI / SLR: SLR = repair (ticket or office-loaded), SLI = everything else; the filter and the badge count follow the choice', () => {
  assert.deepEqual([null, undefined, '', 'SLI', 'Transfer', 'IPTV', 'Migration', 'SLR-TICKET', 'SLR', 'slr'].map(N.typeOf), ['sli', 'sli', 'sli', 'sli', 'sli', 'sli', 'sli', 'slr', 'slr', 'slr']);
  assert.deepEqual([N.typeOk('SLR-TICKET', 'sli'), N.typeOk('SLR-TICKET', 'slr'), N.typeOk('SLR-TICKET', ''), N.typeOk(null, 'sli'), N.typeOk(null, 'slr'), N.typeOk('IPTV', undefined)], [false, true, true, true, false, true]);
  const rep = N.build({ now: NOW, orgs: ORGS, jobs: [job(1, OPEN), job(2, { ...OPEN, org_id: 'gc', load_type: 'SLR-TICKET' }), job(3, { ...OPEN, load_type: 'Transfer' }), job(4, { ...OPEN, org_id: 'gc', load_type: 'SLR-TICKET', validated: true })] });
  assert.deepEqual(N.filter(rep.rows, { type: 'sli' }).map(r => r.id), ['WO-ZZ-1', 'WO-ZZ-3']);
  assert.deepEqual(N.filter(rep.rows, { type: 'slr' }).map(r => r.id), ['WO-ZZ-2', 'WO-ZZ-4']);
  assert.deepEqual(N.filter(rep.rows, { type: 'slr', state: 'open', org: 'gc' }).map(r => r.id), ['WO-ZZ-2']);
  assert.equal(N.filter(rep.rows, { type: '' }).length, 4);
  assert.deepEqual(N.summarize(N.filter(rep.rows, { type: 'sli' })), { open: 2, resubmitted: 0, compliance: 0, total: 2, aged: 2 });
  const base = 'select=id&qa_returned_at=not.is.null&qa_return_resolved_at=is.null&validated=not.is.true&deleted_at=is.null';
  assert.equal(N.openCountQuery('sli'), base + '&or=(load_type.is.null,load_type.not.ilike.SLR*)');
  assert.equal(N.openCountQuery('slr'), base + '&load_type=ilike.SLR*');
  assert.equal(N.openCountQuery(''), base);
  assert.deepEqual(N.TYPE_LABEL, { sli: 'SLI', slr: 'SLR', '': 'SLI + SLR' });
});

test('queries and file name', () => {
  assert.equal(N.query(), 'qa_returned_at=not.is.null&deleted_at=is.null&select=' + N.COLUMNS + '&order=qa_returned_at.asc,id.asc');
  assert.equal(N.openCountQuery(), 'select=id&qa_returned_at=not.is.null&qa_return_resolved_at=is.null&validated=not.is.true&deleted_at=is.null');
  assert.ok(!/history|primary_no|address/.test(N.COLUMNS));
  assert.equal(N.fileName('2026-12-21'), 'AHBA_QA_Non_Compliance_2026-12-21.xlsx');
});

test('daily log contractor filter: one entry per contractor that did a JO, GC first, with counts; a JO without an org is its own entry', () => {
  const jobs = [job(1, {}), job(2, {}), job(3, { org_id: 'gc' }), job(4, { org_id: null }), job(5, { org_id: 'unknown-org' })];
  assert.deepEqual(N.contractorsOf(jobs, ORGS).map(c => [c.key, c.name, c.count]), [['gc', 'GC (AHBA)', 1], ['(none)', 'WALANG ORG', 2], ['s1', 'ZZ SUBCON', 2]]);
  assert.equal(N.contractorKey(jobs[0], ORGS), 's1'); assert.equal(N.contractorKey(jobs[3], ORGS), '(none)'); assert.equal(N.contractorKey(jobs[4], ORGS), '(none)');
  assert.deepEqual(N.contractorsOf([], ORGS), []);
});
