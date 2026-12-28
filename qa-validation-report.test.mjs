import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const R = createRequire(import.meta.url)('./qa-validation-report.js');

const ORGS = { gc: { code: 'AHBA', name: 'AHBA Development (GC)' }, s1: { code: 'ZZ_MS01', name: 'Zz Subcon' }, s2: { code: 'ZZ_MS02', name: "Aa/Sub [x]: y*?" } };
const job = (id, o) => Object.assign({ id, org_id: 'gc', team: 'ZZ_SLI01', load_type: null, load_date: '2026-12-15', status: 'completed', validated: false,
  completed_at: '2026-12-18T04:05:00Z', ibass_acct_no: '9990000000001', subscriber: 'ZZ TEST ' + id }, o || {});
const all = R.CHECKLIST.slice();
const cell = (s, r, c) => (s.cells[r] || [])[c] || {};

test('the checklist follows the mobile rule: 26 from Dec 9, 25 from Nov 21, the old 15 before, and the short lists by type', () => {
  assert.equal(R.CHECKLIST.length, 26);
  assert.equal(R.labelsFor(job('a', { load_date: '2026-12-09' })).length, 26);
  assert.equal(R.labelsFor(job('a', { load_date: '2026-12-08' })).length, 25);
  assert.equal(R.labelsFor(job('a', { load_date: '2026-11-21' })).length, 25);
  assert.equal(R.labelsFor(job('a', { load_date: '2026-11-20' })).length, 15);
  assert.equal(R.labelsFor(job('a', { load_date: null })).length, 26);
  assert.deepEqual(R.labelsFor(job('a', { load_type: 'SLR-TICKET' })), ['REPAIR PROOF']);
  assert.equal(R.labelsFor(job('a', { load_type: 'Transfer' })).length, 3);
  assert.equal(R.labelsFor(job('a', { load_type: 'IPTV' })).length, 3);
  assert.ok(R.V1.every(l => R.CHECKLIST.includes(l)), 'every old-checklist label is one of the 26 columns');
  assert.equal(R.canon('OPTICAL POWER READING - GUI SCREENSHOT'), 'OPTICAL POWER READING - ONU SCREENSHOT');
});

test('status: validated = COMPLIANCE, returned and not re-completed = NON COMPLIANCE, everything else = PENDING', () => {
  assert.equal(R.statusOf({ validated: true, qa_returned_at: 'x' }), 'COMPLIANCE');
  assert.equal(R.statusOf({ qa_returned_at: 'x' }), 'NON COMPLIANCE');
  assert.equal(R.statusOf({ qa_returned_at: 'x', qa_return_resolved_at: 'y' }), 'PENDING');
  assert.equal(R.statusOf({}), 'PENDING');
});

test('a JO with every photo is all ✔; a missing label is ✘; a label outside its checklist is N/A', () => {
  const jobs = [job('ZZ-1'), job('ZZ-2'), job('ZZ-3', { load_date: '2026-11-25' }), job('ZZ-4', { load_date: '2026-10-01' }), job('ZZ-5')];
  const photos = { 'ZZ-1': all.concat(['Incomplete proof', all[0]]), 'ZZ-2': all.filter((l, i) => i !== 3 && i !== 19), 'ZZ-3': all.slice(0, 25),
    'ZZ-4': R.V1.map(l => l === 'OPTICAL POWER READING - ONU SCREENSHOT' ? 'OPTICAL POWER READING - GUI SCREENSHOT' : l) };
  const rep = R.build({ jobs, photos, orgs: ORGS, from: '2026-12-15', to: '2026-12-20' });
  const rows = Object.fromEntries(rep.contractors[0].install.map(x => [x.id, x]));
  assert.deepEqual([rows['ZZ-1'].uploaded, rows['ZZ-1'].required, rows['ZZ-1'].kulang], [26, 26, 0]);
  assert.ok(rows['ZZ-1'].marks.every(m => m === R.YES));
  assert.deepEqual([rows['ZZ-2'].uploaded, rows['ZZ-2'].kulang], [24, 2]);
  assert.equal(rows['ZZ-2'].marks[3], R.NO); assert.equal(rows['ZZ-2'].marks[19], R.NO); assert.equal(rows['ZZ-2'].marks[0], R.YES);
  assert.deepEqual([rows['ZZ-3'].required, rows['ZZ-3'].kulang, rows['ZZ-3'].marks[25]], [25, 0, R.NA]);
  assert.deepEqual([rows['ZZ-4'].required, rows['ZZ-4'].uploaded, rows['ZZ-4'].kulang], [15, 15, 0], 'the old GUI SCREENSHOT upload counts for the ONU slot');
  assert.equal(rows['ZZ-4'].marks.filter(m => m === R.NA).length, 11);
  assert.deepEqual([rows['ZZ-5'].uploaded, rows['ZZ-5'].kulang], [0, 26], 'no photos at all = every requirement missing');
  assert.ok(rows['ZZ-5'].marks.every(m => m === R.NO));
});

test('one group per contractor, GC first; SLR tickets and Transfer / IPTV are kept apart from the installs', () => {
  const jobs = [job('ZZ-S1', { org_id: 's1' }), job('ZZ-G1'), job('SLRT-ZZ-1', { load_type: 'SLR-TICKET' }), job('SLRT-ZZ-2', { load_type: 'SLR-TICKET' }),
    job('ZZ-T1', { load_type: 'Transfer', org_id: 's1' }), job('ZZ-X1', { org_id: 'nope' })];
  const rep = R.build({ jobs, photos: { 'SLRT-ZZ-1': ['REPAIR PROOF', 'REPAIR PROOF'], 'ZZ-T1': ['SAR'] }, orgs: ORGS, from: '2026-12-18', to: '2026-12-18' });
  assert.deepEqual(rep.contractors.map(g => g.name), ['GC (AHBA)', 'WALANG ORG', 'ZZ SUBCON']);
  assert.deepEqual([rep.jobs, rep.installs, rep.slr, rep.other], [6, 3, 2, 1]);
  const gc = rep.contractors[0];
  assert.deepEqual(gc.slr.map(x => [x.id, x.kulang, x.photos]), [['SLRT-ZZ-1', 0, 2], ['SLRT-ZZ-2', 1, 0]]);
  const t = rep.contractors[2].other[0];
  assert.deepEqual([t.required, t.uploaded, t.kulang, t.missing], [3, 1, 2, ['NEW ADDRESS / PREMISE', 'CPE INSTALLED AT NEW LOCATION']]);
});

test('rows are ordered by completion time and carry account, name, Manila date, status and remarks', () => {
  const jobs = [job('ZZ-B', { completed_at: '2026-12-18T09:00:00Z', validated: true }),
    job('ZZ-A', { completed_at: '2026-12-18T01:30:00Z', qa_returned_at: '2026-12-18T02:00:00Z', qa_return_remarks: 'Kulang ang NAP photos', qa_returned_by: 'ZZ_QA' }),
    job('ZZ-C', { completed_at: null, updated_at: '2026-12-18T10:00:00Z', subscriber: '', first_name: 'Zz', last_name: 'Test', ibass_acct_no: null,
      qa_returned_at: '2026-12-17T02:00:00Z', qa_return_resolved_at: '2026-12-18T10:00:00Z', qa_return_remarks: 'Malabo ang SAR' })];
  const rows = R.build({ jobs, photos: {}, orgs: ORGS, from: '2026-12-18', to: '2026-12-18' }).contractors[0].install;
  assert.deepEqual(rows.map(x => x.id), ['ZZ-A', 'ZZ-B', 'ZZ-C']);
  assert.deepEqual(rows.map(x => x.status), ['NON COMPLIANCE', 'COMPLIANCE', 'PENDING']);
  assert.equal(rows[0].completed, 'Dec 18, 2026, 9:30 AM');
  assert.equal(rows[0].remarks, 'Kulang ang NAP photos — by ZZ_QA');
  assert.equal(rows[1].remarks, '');
  assert.match(rows[2].remarks, /^Re-submitted Dec 18, 2026, 6:00 PM \(dating kulang: Malabo ang SAR\)$/);
  assert.deepEqual([rows[2].name, rows[2].acct], ['Zz Test', '']);
});

test('date range: both dates, in order, at most 31 days', () => {
  assert.equal(R.rangeError('2026-12-01', '2026-12-31'), '');
  assert.equal(R.rangeError('2026-12-18', '2026-12-18'), '');
  assert.match(R.rangeError('2026-12-01', '2027-01-01'), /31 araw/);
  assert.match(R.rangeError('2026-12-19', '2026-12-18'), /mas maaga/);
  assert.match(R.rangeError('', '2026-12-18'), /Piliin/);
});

test('sheet names are legal for Excel: no forbidden characters, at most 31 characters, never repeated', () => {
  const used = {};
  const a = R.sheetName("Aa/Sub [x]: y*?", used), b = R.sheetName('A VERY LONG CONTRACTOR NAME THAT GOES ON AND ON', used), c = R.sheetName('A VERY LONG CONTRACTOR NAME THAT GOES ON AND ON', used);
  for (const n of [a, b, c]) { assert.ok(n.length <= 31, n); assert.doesNotMatch(n, /[\[\]:*?\/\\]/); }
  assert.notEqual(b, c);
  assert.equal(R.sheetName("'QUOTED'", {}), 'QUOTED');
});

test('toSheets: SUMMARY first, one sheet per contractor, the summary numbers agree with the rows', () => {
  const jobs = [job('ZZ-1', { validated: true }), job('ZZ-2'), job('ZZ-3', { qa_returned_at: 'x' }), job('ZZ-S1', { org_id: 's1', validated: true }),
    job('SLRT-ZZ-1', { load_type: 'SLR-TICKET' }), job('ZZ-I1', { load_type: 'IPTV', org_id: 's2' })];
  const photos = { 'ZZ-1': all, 'ZZ-2': all.filter((l, i) => i !== 3), 'ZZ-3': all.filter((l, i) => i !== 3 && i !== 4), 'ZZ-S1': all, 'SLRT-ZZ-1': ['REPAIR PROOF'] };
  const sheets = R.toSheets(R.build({ jobs, photos, orgs: ORGS, from: '2026-12-15', to: '2026-12-20' }));
  assert.deepEqual(sheets.map(s => s.name), ['SUMMARY', 'GC (AHBA)', 'GC (AHBA) - SLR', 'AA SUB X Y - TRANSFER IPTV', 'ZZ SUBCON']);
  const [sum, gc, slr] = sheets;
  // contractor sheet: header row 6, first JO on row 7, 16 JO info columns, then the 26 checklist columns from Q
  assert.equal(cell(gc, 5, 2).v, 'ACCT NO'); assert.equal(cell(gc, 4, 16).v, 'PHOTO ATTACHMENT CHECKLIST');
  assert.match(cell(gc, 5, 16).v, /^01  SAR/); assert.match(cell(gc, 5, 41).v, /^26  PHOTO OF TECHNICIAN/);
  assert.equal(cell(gc, 5, 45).v, 'STATUS'); assert.equal(cell(gc, 5, 46).v, 'QA UPLOAD STATUS');
  assert.deepEqual([cell(gc, 6, 14).v, cell(gc, 6, 42).v, cell(gc, 6, 44).v, cell(gc, 6, 45).v], ['ZZ-1', 26, 0, 'COMPLIANCE']);
  assert.deepEqual([cell(gc, 7, 19).v, cell(gc, 7, 19).s, cell(gc, 7, 44).v, cell(gc, 7, 44).s], [R.NO, 'no', 1, 'bad']);
  assert.equal(typeof cell(gc, 6, 2).v, 'string', 'the account number stays text');
  assert.deepEqual(gc.autofilter, { r1: 5, c1: 0, r2: 8, c2: 49 });
  assert.equal(gc.cols.length, 50);
  assert.deepEqual([47, 48, 49].map(c => cell(gc, 5, c).v), ['DATE RETURNED (NON COMPLIANCE)', 'DATE OF COMPLIANCE', 'QA REMARKS']);
  // summary: GC = 3 JO, 1 complete, 2 with missing; subcon = 1 JO complete
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8].map(c => cell(sum, 5, c).v), ['GC (AHBA)', 3, 1, 2, 1 / 3, 1, 1, 1]);
  assert.deepEqual([1, 2, 3, 4].map(c => cell(sum, 6, c).v), ['ZZ SUBCON', 1, 1, 0]);
  assert.deepEqual([1, 2, 3, 4, 5].map(c => cell(sum, 7, c).v), ['LAHAT', 4, 2, 2, 0.5]);
  // per-requirement table: NAP STENCIL (no. 4) is missing on 2 GC JOs, no. 5 on 1
  const head = sum.cells.findIndex(r => r && r[1] && r[1].v === 'REQUIREMENT');
  assert.deepEqual([cell(sum, head, 2).v, cell(sum, head, 3).v, cell(sum, head, 4).v], ['GC (AHBA)', 'ZZ SUBCON', 'LAHAT']);
  assert.deepEqual([cell(sum, head + 4, 1).v, cell(sum, head + 4, 2).v, cell(sum, head + 4, 3).v, cell(sum, head + 4, 4).v], ['NAP STENCIL', 2, 0, 2]);
  assert.deepEqual([cell(sum, head + 5, 2).v, cell(sum, head + 1, 2).v], [1, 0]);
  assert.deepEqual([cell(slr, 5, 14).v, cell(slr, 5, 16).v, cell(slr, 6, 16).v, cell(slr, 6, 17).v], ['TICKET NO.', 'REPAIR PROOF', R.YES, 1]);
});

test('toWorkbook: text stays text, numbers stay numbers, merges / widths / filter / rotated header are carried', () => {
  const jobs = [job('ZZ-1', { validated: true, ibass_acct_no: '0099000000001' }), job('ZZ-2')];
  const sheets = R.toSheets(R.build({ jobs, photos: { 'ZZ-1': all }, orgs: ORGS, from: '2026-12-18', to: '2026-12-18' }));
  const wb = R.toWorkbook(sheets);
  assert.deepEqual(wb.SheetNames, ['SUMMARY', 'GC (AHBA)']);
  const gc = wb.Sheets['GC (AHBA)'], sum = wb.Sheets.SUMMARY;
  assert.deepEqual([gc.C7.t, gc.C7.v], ['s', '0099000000001'], 'leading zeros of the account number survive');
  assert.deepEqual([gc.A7.t, gc.A7.v, gc.AQ7.t, gc.AQ7.v], ['n', 1, 'n', 26]);
  assert.equal(gc.Q6.s.alignment.textRotation, 90); assert.equal(gc['!rows'][5].hpt, 215);
  assert.equal(gc.Q7.v, R.YES); assert.equal(gc.Q8.v, R.NO); assert.equal(gc.Q8.s.font.color.rgb, 'B23A26');
  assert.deepEqual([gc.AT7.v, gc.AT8.v], ['COMPLIANCE', 'PENDING']);
  assert.equal(gc['!ref'], 'A1:AX8'); assert.equal(gc['!autofilter'].ref, 'A6:AX8'); assert.equal(gc['!cols'].length, 50);
  assert.ok(gc['!merges'].some(m => m.s.r === 4 && m.s.c === 16 && m.e.c === 41), 'PHOTO ATTACHMENT CHECKLIST spans the 26 columns');
  assert.deepEqual([sum.F6.t, sum.F6.v, sum.F6.z], ['n', 0.5, '0%']);
  for (const ws of Object.values(wb.Sheets)) for (const [k, c] of Object.entries(ws)) if (k[0] !== '!') { assert.ok(c.s && c.s.font && c.s.font.name === 'Arial', k); assert.ok(c.t === 's' || c.t === 'n'); }
});

test('rangeQuery mirrors the page rule over a Manila range, never selects *, and leaves soft-deleted JOs out', () => {
  const q = R.rangeQuery('2026-12-15', '2026-12-20');
  assert.match(q, /completed_at\.gte\.2026-12-15T00:00:00%2B08:00,completed_at\.lte\.2026-12-20T23:59:59\.999%2B08:00/);
  assert.match(q, /and\(completed_at\.is\.null,updated_at\.gte\.2026-12-15T00:00:00%2B08:00,updated_at\.lte\.2026-12-20T23:59:59\.999%2B08:00\)/);
  assert.match(q, /or\(status\.eq\.completed,and\(status\.eq\.in-progress,qa_returned_at\.not\.is\.null,qa_return_resolved_at\.is\.null\)\)/);
  assert.match(q, /&deleted_at=is\.null&select=id,org_id,/); assert.doesNotMatch(q, /select=\*/); assert.match(q, /&order=id\.asc$/);
  assert.doesNotMatch(q, /\+/, 'no raw + (it would be read as a space)');
  assert.equal(R.fileName('2026-12-15', '2026-12-20'), 'AHBA_QA_Validation_Report_2026-12-15_to_2026-12-20.xlsx');
  assert.equal(R.fileName('2026-12-18', '2026-12-18'), 'AHBA_QA_Validation_Report_2026-12-18.xlsx');
});

test('one date of completion: it is the first completion and stays put; the return and the compliance have their own dates', () => {
  const first = '2026-12-14T08:47:00Z';                                           // Dec 14, 4:47 PM Manila
  const jobs = [
    job('ZZ-R1', { completed_at: first, updated_at: '2026-12-16T08:26:00Z', qa_returned_at: '2026-12-16T01:00:00Z', qa_returned_by: 'ZZ_QA', qa_return_remarks: 'ZZ kulang' }),
    job('ZZ-R2', { completed_at: first, updated_at: '2026-12-18T03:00:00Z', qa_returned_at: '2026-12-16T01:00:00Z', qa_return_resolved_at: '2026-12-17T02:30:00Z', validated: true, validated_at: '2026-12-18T03:00:00Z' }),
    job('ZZ-R3', { completed_at: first, validated: false, validated_at: '2026-12-15T03:00:00Z' }),
    job('SLRT-ZZ-9', { load_type: 'SLR-TICKET', completed_at: first, validated: true, validated_at: '2026-12-15T03:00:00Z' })];
  const rep = R.build({ jobs, photos: {}, orgs: ORGS, from: '2026-12-14', to: '2026-12-14' }), rows = Object.fromEntries(rep.contractors[0].install.map(x => [x.id, x]));
  for (const id of ['ZZ-R1', 'ZZ-R2', 'ZZ-R3']) assert.equal(rows[id].completed, 'Dec 14, 2026, 4:47 PM', id + ' keeps its first completion date');
  assert.deepEqual([rows['ZZ-R1'].status, rows['ZZ-R1'].returned, rows['ZZ-R1'].complied], ['NON COMPLIANCE', 'Dec 16, 2026, 9:00 AM', '']);
  assert.deepEqual([rows['ZZ-R2'].status, rows['ZZ-R2'].returned, rows['ZZ-R2'].complied], ['COMPLIANCE', 'Dec 16, 2026, 9:00 AM', 'Dec 18, 2026, 11:00 AM']);
  assert.deepEqual([rows['ZZ-R3'].status, rows['ZZ-R3'].returned, rows['ZZ-R3'].complied], ['PENDING', '', ''], 'a validation that was undone leaves no compliance date');
  const [, gc, slr] = R.toSheets(rep);
  const r1 = gc.cells.findIndex(r => r && r[14] && r[14].v === 'ZZ-R2');
  assert.deepEqual([13, 45, 47, 48].map(c => cell(gc, r1, c).v), ['Dec 14, 2026, 4:47 PM', 'COMPLIANCE', 'Dec 16, 2026, 9:00 AM', 'Dec 18, 2026, 11:00 AM']);
  assert.deepEqual([18, 20, 21, 22].map(c => cell(slr, 5, c).v), ['STATUS', 'DATE RETURNED (NON COMPLIANCE)', 'DATE OF COMPLIANCE', 'QA REMARKS']);
  assert.deepEqual([13, 20, 21].map(c => cell(slr, 6, c).v), ['Dec 14, 2026, 4:47 PM', '', 'Dec 15, 2026, 11:00 AM']);
  assert.match(R.COLUMNS, /validated_at/);
});

test('JO info columns: JO no., mobile, address, NAP code, package, modem serial, reel and the QA upload status (owner 2026-12-28)', () => {
  const filed = (o) => Object.assign({ id: 'R1', status: 'completed', superseded_at: null, cpe: [{ category: 'modem', serial: 'ZZMODEM0001' }, { category: 'iptv', serial: 'ZZIPTV1' }],
    foc_start_m: 1850, foc_end_m: 1722, foc_reel_no: 'ZZ-REEL-07', foc2_end_m: null, foc2_reel_no: null }, o);
  const j1 = job('ZZ-1', { validated: true, qa_uploaded_at: '2026-12-19T03:00:00Z', job_order_no: 'JO-0099001', primary_no: '09990000001', other_contact_no: '09990000002',
    address: '  12 ZZ STREET,  BRGY ZZ,   ZZ CITY ', plan: 'ZZ PLAN 1699' });
  const j2 = job('ZZ-2', { validated: false, qa_uploaded_at: '2026-12-19T03:00:00Z', job_order_no: 'JO-0099002', primary_no: '09990000003', address: '', house_no: '7', street_name: 'ZZ AVE', brgy: 'BRGY ZZ', city: 'ZZ CITY' });
  const j3 = job('SLRT-ZZ-1', { load_type: 'SLR-TICKET', validated: true });
  const wims = { 'ZZ-1': { receipts: [filed({}), filed({ id: 'R0', superseded_at: '2026-12-18T00:00:00Z', cpe: [{ category: 'modem', serial: 'ZZOLD' }] }), filed({ id: 'R9', status: 'open', cpe: [{ category: 'modem', serial: 'ZZOPEN' }] })] },
    'ZZ-2': { receipts: [filed({ id: 'R2', cpe: [], modem_serial: 'ZZMODEM0002', foc_start_m: 0, foc_end_m: 300, foc_reel_no: 'ZZ-REEL-08', foc2_end_m: 120, foc2_reel_no: 'ZZ-REEL-09' })] },
    'SLRT-ZZ-1': { receipts: [] } };
  const ports = { 'ZZ-1': { stencil: ' QCY001 LP001 NP1 ', assigned: 'NP1 P5' } };
  const rep = R.build({ jobs: [j1, j2, j3], photos: {}, orgs: ORGS, from: '2026-12-18', to: '2026-12-18', wims, ports });
  const [a, b] = rep.contractors[0].install.map(r => r.info);
  assert.deepEqual(a, { jo: 'JO-0099001', mobile: '09990000001 / 09990000002', address: '12 ZZ STREET, BRGY ZZ, ZZ CITY', plan: 'ZZ PLAN 1699', nap: 'QCY001 LP001 NP1', port: 'NP1 P5',
    modem: 'ZZMODEM0001', reelStart: '1850', reelEnd: '1722', reelNo: 'ZZ-REEL-07', upload: 'UPLOADED' });   // only the FILED declaration counts
  assert.deepEqual(b, { jo: 'JO-0099002', mobile: '09990000003', address: '7, ZZ AVE, BRGY ZZ, ZZ CITY', plan: '', nap: '', port: '',
    modem: 'ZZMODEM0002', reelStart: '0', reelEnd: '300 · R2: 120', reelNo: 'ZZ-REEL-08 · R2: ZZ-REEL-09', upload: 'NOT YET UPLOADED' });   // not Validated → never "uploaded"
  assert.deepEqual([rep.wimsLoaded, rep.portsLoaded], [true, true]);

  const sheets = R.toSheets(rep), gc = sheets[1], slr = sheets[2];
  assert.deepEqual(Array.from({ length: 16 }, (_, c) => cell(gc, 5, c).v), ['#', 'JO NO.', 'ACCT NO', 'NAME', 'MOBILE NO.', 'COMPLETE ADDRESS', 'NAP CODE', 'PORT ASSIGNED', 'PACKAGE', 'MODEM SERIAL NO.',
    'REEL START (M)', 'REEL END (M)', 'REEL NO.', 'DATE COMPLETED', 'WO NO.', 'TEAM']);
  assert.deepEqual([1, 4, 6, 7, 9, 10, 12].map(c => cell(gc, 6, c).v), ['JO-0099001', '09990000001 / 09990000002', 'QCY001 LP001 NP1', 'NP1 P5', 'ZZMODEM0001', '1850', 'ZZ-REEL-07']);
  assert.deepEqual([cell(gc, 6, 46).v, cell(gc, 6, 46).s, cell(gc, 7, 46).v, cell(gc, 7, 46).s], ['UPLOADED', 'st_ok', 'NOT YET UPLOADED', 'st_pend']);
  assert.deepEqual([cell(slr, 5, 19).v, cell(slr, 6, 19).v, cell(slr, 6, 9).v], ['QA UPLOAD STATUS', 'NOT YET UPLOADED', '']);
  const wb = R.toWorkbook(sheets);
  assert.deepEqual([wb.Sheets['GC (AHBA)'].E7.t, wb.Sheets['GC (AHBA)'].B7.t, wb.Sheets['GC (AHBA)'].K7.t], ['s', 's', 's'], 'mobile no., JO no. and reel readings stay text');

  // a source that could not be read says so instead of looking empty
  const blind = R.build({ jobs: [j1], photos: {}, orgs: ORGS, from: '2026-12-18', to: '2026-12-18' });
  const x = blind.contractors[0].install[0].info;
  assert.deepEqual([x.modem, x.reelStart, x.reelEnd, x.reelNo, x.nap, x.port, x.jo, x.upload], ['NOT LOADED', 'NOT LOADED', 'NOT LOADED', 'NOT LOADED', 'NOT LOADED', 'NOT LOADED', 'JO-0099001', 'UPLOADED']);
  assert.deepEqual([blind.wimsLoaded, blind.portsLoaded], [false, false]);
  assert.match(R.COLUMNS, /job_order_no,primary_no,other_contact_no,address,house_no,street_name,village,brgy,city,area,plan,qa_uploaded_at$/);
});

test('port assigned: the port the team picked at close-out, named by the real NP number of the stencil (owner 2026-12-28)', () => {
  const box = (np, asg) => Array.from({ length: 8 }, (_, i) => Object.assign({ np, port: i + 1, status: i === asg ? 'occupied' : 'vacant' }, i === asg ? { assigned: true } : {}));
  assert.deepEqual(R.npLabels('qcy03 lp114 np6-7-8'), ['6', '7', '8']);
  assert.equal(R.portAssignedOf('QCY03 LP114 NP5', box(1, 2)), 'NP5 P3');                                        // one box: its own number, not "NP1"
  assert.equal(R.portAssignedOf('QCY03 LP114 NP6-7-8', box(1, -1).concat(box(2, 4), box(3, -1))), 'NP7 P5');     // box 2 of NP6-7-8 is NP7
  assert.equal(R.portAssignedOf('ZZ NO NP TOKEN', box(1, 0)), 'NP1 P1');                                          // no number to read → the position
  // readings filed before the field existed: only what the team typed after the NP in the stencil
  assert.equal(R.portAssignedOf('QCY03 LP114 NP5 P7', box(1, -1)), 'NP5 P7');
  assert.equal(R.portAssignedOf('QCY03 LP114 NP6-7-8 PORT4', null), 'P4');                                        // three boxes: the box is not known
  assert.equal(R.portAssignedOf('QCY03 LP114 NP5', box(1, -1)), '');
  assert.equal(R.portAssignedOf('QCY03 LP114 NP5 P', []), '');
  assert.equal(R.portAssignedOf(null, null), '');
  assert.equal(R.portAssignedOf('QCY03 LP114 NP5 P7', box(1, 1)), 'NP5 P2', 'the pick wins over what was typed');

  // in the report: straight from a raw port reading too (stencil + ports), on every sheet kind
  const j1 = job('ZZ-1', {}), j2 = job('ZZ-2', {}), j3 = job('ZZ-3', {});
  const rep = R.build({ jobs: [j1, j2, j3], photos: {}, orgs: ORGS, from: '2026-12-18', to: '2026-12-18',
    ports: { 'ZZ-1': { stencil: 'QCY03 LP114 NP6-7', ports: box(1, -1).concat(box(2, 0)) }, 'ZZ-2': { stencil: 'QCY03 LP114 NP2 P8' } } });
  assert.deepEqual(rep.contractors[0].install.map(r => [r.info.nap, r.info.port]), [['QCY03 LP114 NP6-7', 'NP7 P1'], ['QCY03 LP114 NP2 P8', 'NP2 P8'], ['', '']]);
  const gc = R.toSheets(rep)[1];
  assert.deepEqual([cell(gc, 5, 7).v, cell(gc, 6, 7).v, cell(gc, 7, 7).v, cell(gc, 8, 7).v], ['PORT ASSIGNED', 'NP7 P1', 'NP2 P8', '']);
  assert.equal(R.LEAD, 16);
});
