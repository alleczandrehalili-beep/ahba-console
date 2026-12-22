// qa-api-team.test.mjs — the calls behind QA loads for SLI teams (qa-08). Fake rows only ("ZZ").
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const QaApi = createRequire(import.meta.url)('./qa-api.js');

function fakeClient(pages) {
  const calls = [];
  const qa = {
    rpc: (name, args) => { calls.push(['rpc', name, args]); return Promise.resolve({ data: name === 'my_team_loads' ? null : { ok: true }, error: null }); },
    from: (table) => {
      const ops = []; const b = {};
      ['select', 'eq', 'is', 'not', 'order'].forEach(m => { b[m] = (...a) => { ops.push([m, ...a]); return b; }; });
      b.range = (from, to) => { calls.push(['range', table, from, to, ops]); return Promise.resolve({ data: pages.shift() || [], error: null }); };
      return b;
    }
  };
  return { client: { schema: () => qa, storage: { from: () => ({}) }, from: () => ({}) }, calls };
}

test('queuedAudits reads only queued, not-deleted audits, oldest close date first, page after page', async () => {
  const page1 = Array.from({ length: 1000 }, (_, i) => ({ id: 'QA-ZZ-' + i })), f = fakeClient([page1, [{ id: 'QA-ZZ-LAST' }]]);
  const rows = await QaApi.create(f.client, {}).queuedAudits();
  assert.equal(rows.length, 1001);
  const [, table, from, to, ops] = f.calls[0];
  assert.equal(table, 'audits'); assert.deepEqual([from, to], [0, 999]);
  assert.deepEqual(ops.find(o => o[0] === 'eq'), ['eq', 'status', 'queued']);
  assert.deepEqual(ops.find(o => o[0] === 'is'), ['is', 'deleted_at', null]);
  const cols = ops.find(o => o[0] === 'select')[1].split(',');
  ['id', 'job_id', 'jo_no', 'acct_no', 'contractor_name', 'kind', 'subscriber', 'address', 'barangay', 'jo_date_closed', 'installers_text'].forEach(c => assert.ok(cols.includes(c), c));
  assert.equal(cols.includes('*'), false);
  assert.deepEqual(f.calls[1].slice(2, 4), [1000, 1999]);
});

test('team calls map to the qa-08 RPCs with their argument names', async () => {
  const f = fakeClient([]), api = QaApi.create(f.client, {});
  assert.deepEqual(await api.teamLoads(), []);
  await api.teamProgress('QA-ZZ-1', 'travel');
  await api.teamAddPhoto('QA-ZZ-1', 'JHOOK', 'qa/QA-ZZ-1/a.jpg');
  await api.teamRemovePhoto('QA-ZZ-1', 'qa/QA-ZZ-1/a.jpg');
  await api.submitTeamAudit('QA-ZZ-1', { submit_key: 'k', result: 'STANDARD' });
  assert.deepEqual(f.calls.map(c => [c[1], c[2]]), [
    ['my_team_loads', {}],
    ['team_progress', { p_id: 'QA-ZZ-1', p_step: 'travel' }],
    ['team_add_photo', { p_id: 'QA-ZZ-1', p_label: 'JHOOK', p_path: 'qa/QA-ZZ-1/a.jpg' }],
    ['team_remove_photo', { p_id: 'QA-ZZ-1', p_path: 'qa/QA-ZZ-1/a.jpg' }],
    ['submit_team_audit', { p_id: 'QA-ZZ-1', p_payload: { submit_key: 'k', result: 'STANDARD' } }]
  ]);
});

test('teamBoard reads the assigned audits of one day with explicit columns, team progress included', async () => {
  const f = fakeClient([[{ id: 'QA-ZZ-1', assigned_to: 'ZZ_TEAM01' }]]), rows = await QaApi.create(f.client, {}).teamBoard('2026-12-22');
  assert.equal(rows.length, 1);
  const ops = f.calls[0][4], cols = ops.find(o => o[0] === 'select')[1].split(',');
  assert.deepEqual(ops.find(o => o[0] === 'eq'), ['eq', 'scheduled_date', '2026-12-22']);
  assert.deepEqual(ops.find(o => o[0] === 'not'), ['not', 'assigned_to', 'is', null]);
  ['assigned_to', 'scheduled_time', 'team_travel_at', 'team_arrived_at', 'team_result'].forEach(c => assert.ok(cols.includes(c), c));
  assert.equal(cols.includes('*'), false);
});
