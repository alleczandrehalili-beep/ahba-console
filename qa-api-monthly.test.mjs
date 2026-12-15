// qa-api-monthly.test.mjs — the reads behind the monthly QA report: explicit columns, the month window, lookups by JO in chunks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const QaApi = createRequire(import.meta.url)('./qa-api.js');

function fakeClient(handler) {
  const calls = [];
  const mk = (schema, table) => {
    const q = { schema, table, ops: [] }; const b = {};
    ['select', 'eq', 'is', 'gte', 'lt', 'lte', 'in', 'order', 'limit', 'not'].forEach(m => { b[m] = (...a) => { q.ops.push([m, ...a]); return b; }; });
    b.range = (from, to) => { q.ops.push(['range', from, to]); calls.push(q); return Promise.resolve(handler(q)); };
    b.then = (res, rej) => { calls.push(q); return Promise.resolve(handler(q)).then(res, rej); };
    return b;
  };
  const client = { calls, from: t => mk('public', t), storage: { from() { return {}; } },
    schema: () => ({ from: t => mk('qa', t), rpc: (name) => { calls.push({ schema: 'qa', rpc: name, ops: [] }); return Promise.resolve(handler({ schema: 'qa', rpc: name, ops: [] })); } }) };
  return client;
}
const op = (q, name) => q.ops.filter(o => o[0] === name);
const sel = q => op(q, 'select')[0][1];

test('monthlyReportData reads the month window with explicit columns and resolves the unmatched JOs in both directions', async () => {
  const jobs = [{ id: 'WO-1', job_order_no: 'R1', status: 'completed', completed_at: '2026-11-05T03:00:00Z', load_type: null }, { id: 'WO-2', job_order_no: 'R2', status: 'completed', completed_at: '2026-11-06T03:00:00Z', load_type: null },
    { id: 'SLRT-9', job_order_no: null, status: 'completed', completed_at: '2026-11-06T03:00:00Z', load_type: 'SLR-TICKET' }];
  const sheet = [{ jo_no: 'R1', comp: 'AHBA', jo_date_closed: '2026-11-05' }, { jo_no: 'R20', comp: 'J2', jo_date_closed: '2026-11-15' }];
  const client = fakeClient(q => {
    if (q.rpc === 'sync_status') return { data: { last_sync_at: '2026-12-15T06:10:00Z' }, error: null };
    if (q.rpc === 'is_head') return { data: true, error: null };
    const inOp = op(q, 'in')[0];
    if (q.table === 'jobs') return { data: inOp ? [{ id: 'WO-20', job_order_no: 'R20', status: 'pending' }] : jobs, error: null };
    if (q.table === 'sheet_rows') return { data: inOp ? [] : sheet, error: null };
    if (q.table === 'audits') return { data: [{ id: 'QA-1', jo_no: 'R1', status: 'done' }, { id: 'QA-2', jo_no: 'R2', status: 'pool' }], error: null };
    if (q.table === 'orgs') return { data: [{ id: 'o1', code: 'AHBA', name: 'AHBA' }], error: null };
    return { data: [], error: null };
  });
  const d = await QaApi.create(client, {}).monthlyReportData('2026-11');
  assert.equal(d.month, '2026-11'); assert.equal(d.jobs.length, 3); assert.equal(d.sheetRows.length, 2); assert.equal(d.lastSyncAt, '2026-12-15T06:10:00Z'); assert.equal(d.sheetReadable, true);
  const jobMonth = client.calls.find(q => q.table === 'jobs' && !op(q, 'in').length);
  assert.deepEqual(op(jobMonth, 'gte')[0], ['gte', 'completed_at', '2026-11-01T00:00:00+08:00']);
  assert.deepEqual(op(jobMonth, 'lt')[0], ['lt', 'completed_at', '2026-12-01T00:00:00+08:00']);
  assert.deepEqual(op(jobMonth, 'eq')[0], ['eq', 'status', 'completed']);
  for (const q of client.calls.filter(q => q.table)) { assert.ok(!sel(q).includes('*'), q.table + ' selects explicit columns'); assert.ok(!/payment|crew_|valid_id/.test(sel(q))); }
  const sheetMonth = client.calls.find(q => q.table === 'sheet_rows' && !op(q, 'in').length);
  assert.deepEqual(op(sheetMonth, 'gte')[0], ['gte', 'jo_date_closed', '2026-11-01']); assert.deepEqual(op(sheetMonth, 'lt')[0], ['lt', 'jo_date_closed', '2026-12-01']);
  const jobLookup = client.calls.find(q => q.table === 'jobs' && op(q, 'in').length);
  assert.deepEqual(op(jobLookup, 'in')[0], ['in', 'job_order_no', ['R20']], 'GSheet rows not completed in FieldOps this month are looked up by JO');
  const sheetLookup = client.calls.find(q => q.table === 'sheet_rows' && op(q, 'in').length);
  assert.deepEqual(op(sheetLookup, 'in')[0], ['in', 'jo_no', ['R2']], 'FieldOps jobs missing from the month\'s sheet rows are looked up by JO (never the SLR ticket)');
  const auditJo = client.calls.find(q => q.table === 'audits' && op(q, 'in').some(o => o[1] === 'jo_no'));
  assert.deepEqual(op(auditJo, 'in')[0][2].slice().sort(), ['R1', 'R2', 'R20']);
  assert.equal(d.jobsByJo.length, 1); assert.equal(d.audits.length, 2);
  const items = client.calls.find(q => q.table === 'audit_items');
  assert.deepEqual(op(items, 'in')[0], ['in', 'audit_id', ['QA-1']], 'checklist items are read for the done audits only');
});

test('monthlyReportData: December rolls into the next year; lookups are chunked; a read error is surfaced', async () => {
  const many = Array.from({ length: 320 }, (_, i) => ({ id: 'WO-' + i, job_order_no: 'R' + i, status: 'completed', completed_at: '2026-12-05T03:00:00Z', load_type: null }));
  const client = fakeClient(q => {
    if (q.rpc) return { data: q.rpc === 'is_head' ? false : {}, error: null };
    if (q.table === 'jobs' && !op(q, 'in').length) { const r = op(q, 'range')[0]; return { data: many.slice(r[1], r[2] + 1), error: null }; }
    return { data: [], error: null };
  });
  const d = await QaApi.create(client, {}).monthlyReportData('2026-12');
  const jobMonth = client.calls.find(q => q.table === 'jobs' && !op(q, 'in').length);
  assert.deepEqual(op(jobMonth, 'lt')[0], ['lt', 'completed_at', '2027-01-01T00:00:00+08:00']);
  assert.equal(d.jobs.length, 320); assert.equal(d.sheetReadable, false, 'a non-head cannot read the GSheet mirror — the screen must say so');
  const lookups = client.calls.filter(q => q.table === 'sheet_rows' && op(q, 'in').length);
  assert.ok(lookups.length >= 3 && lookups.every(q => op(q, 'in')[0][2].length <= 150), 'chunks of at most 150 JOs');
  const bad = fakeClient(() => ({ data: null, error: { message: 'permission denied for table jobs' } }));
  await assert.rejects(QaApi.create(bad, {}).monthlyReportData('2026-11'), /permission denied/);
  await assert.rejects(QaApi.create(bad, {}).monthlyReportData('2026-13'), /month/i);
});
