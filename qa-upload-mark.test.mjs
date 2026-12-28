// Tests for the QA Validation "Uploaded" mark and the "Why returned" quick view. Every row is fake ("ZZ") — no subscriber data lives in this repo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const U = require('./qa-upload-mark.js');
const N = require('./qa-noncompliance.js');
const R = require('./qa-validation-report.js');

const NOW = Date.parse('2026-12-28T07:00:00Z');   // Dec 28, 3:00 PM Manila
const job = (o) => Object.assign({ id: 'WO-ZZ-1', org_id: 's1', team: 'ZZ_SLI01', subscriber: 'ZZ SAMPLE', load_type: null, load_date: '2026-12-26', status: 'completed',
  validated: false, completed_at: '2026-12-26T02:15:00Z', qa_uploaded_at: null, qa_uploaded_by: null }, o);

test('the mark only exists on a Validated JO, and only once the database has the column', () => {
  assert.equal(U.supported(job({})), true);
  assert.equal(U.supported({ id: 'WO-ZZ-9', validated: true }), false);        // SQL not run yet → no checkbox, nothing breaks
  assert.equal(U.canShow(job({})), false);                                      // Pending
  assert.equal(U.canShow(job({ validated: true })), true);
  assert.equal(U.canShow({ id: 'WO-ZZ-9', validated: true }), false);
  assert.equal(U.isOn(job({ validated: true })), false);
  assert.equal(U.isOn(job({ validated: true, qa_uploaded_at: '2026-12-28T06:00:00Z' })), true);
  assert.equal(U.isOn(job({ validated: false, qa_uploaded_at: '2026-12-28T06:00:00Z' })), false);   // a stale mark never shows on a JO that is not validated
});

test('who may tick: QA Validation editors, superadmin, and the accounts the owner named', () => {
  assert.equal(U.canMark(null, true), false);
  assert.equal(U.canMark({ username: 'ZZ_QA', is_super: false }, true), true);
  assert.equal(U.canMark({ username: 'ZZ_SUBCON', is_super: false }, false), false);
  assert.equal(U.canMark({ username: 'ZZ_OWNER', is_super: true }, false), true);
  assert.equal(U.canMark({ username: 'ahba_admin01', is_super: false }, false), true);   // owner 2026-12-28: "isama mo si AHBA_ADMIN01"
});

test('tick and untick: the write only lands on the state it expects', () => {
  const on = U.change('WO-ZZ 1', true, 'ZZ QA', '2026-12-28T07:00:00Z');
  assert.equal(on.filter, 'id=eq.WO-ZZ%201&validated=is.true&qa_uploaded_at=is.null');
  assert.deepEqual(on.body, { qa_uploaded_at: '2026-12-28T07:00:00Z', qa_uploaded_by: 'ZZ QA' });
  assert.equal(on.history, '📤 Marked as UPLOADED by ZZ QA');
  const off = U.change('WO-ZZ-1', false, 'ZZ QA', '2026-12-28T07:05:00Z', 'ZZ OTHER');
  assert.equal(off.filter, 'id=eq.WO-ZZ-1&qa_uploaded_at=not.is.null');
  assert.deepEqual(off.body, { qa_uploaded_at: null, qa_uploaded_by: null });
  assert.equal(off.history, '📤 Uploaded mark removed by ZZ QA (was marked by ZZ OTHER)');
});

test('undoing a validation takes the mark off with it, only where there is one', () => {
  assert.deepEqual(U.clearOnUndo(job({ validated: true })), {});
  assert.deepEqual(U.clearOnUndo({ id: 'WO-ZZ-9', validated: true }), {});
  assert.deepEqual(U.clearOnUndo(job({ validated: true, qa_uploaded_at: '2026-12-28T06:00:00Z', qa_uploaded_by: 'ZZ QA' })), { qa_uploaded_at: null, qa_uploaded_by: null });
});

test('why returned: what QA said and which required photos are not there', () => {
  const j = job({ status: 'in-progress', qa_returned_at: '2026-12-26T05:00:00Z', qa_returned_by: 'ZZ QA', qa_return_remarks: 'Malabo ang NAP stencil, walang NAP location' });
  const labels = R.labelsFor(j), have = labels.filter(l => !/NAP STENCIL|NAP LOCATION/.test(l));
  assert.equal(N.whyOf(job({}), labels, { now: NOW }), null);                 // never returned → no quick view
  const w = N.whyOf(j, have, { now: NOW });
  assert.equal(w.title, 'NON COMPLIANCE · WO-ZZ-1');
  assert.deepEqual(w.rows[0], ['Status', 'Non Compliance — with the team, open for 2 days']);
  assert.deepEqual(w.rows[1], ['What is wrong', 'Malabo ang NAP stencil, walang NAP location']);
  assert.equal(w.rows[2][0], 'Returned by'); assert.equal(w.rows[2][1], 'ZZ QA');
  assert.equal(w.rows[3][0], 'Returned on');
  assert.deepEqual(w.rows[4], ['Required photos', (labels.length - w.missing.length) + ' of ' + labels.length + ' attached']);
  assert.equal(w.missing.length, labels.length - have.length);
  assert.ok(w.missing.every(l => /NAP STENCIL|NAP LOCATION/.test(l)));
  assert.equal(w.note, '');

  const full = N.whyOf(j, labels, { now: NOW });
  assert.deepEqual(full.missing, []);
  assert.equal(full.note, 'All ' + labels.length + ' required photos are attached — what must be replaced is in the QA remark.');

  const unknown = N.whyOf(j, null, { now: NOW });                               // photo list not loaded
  assert.equal(unknown.missing, null);
  assert.equal(unknown.note, 'The photo list could not be loaded.');

  const today = N.whyOf({ ...j, qa_returned_at: '2026-12-28T01:00:00Z' }, have, { now: NOW });
  assert.equal(today.rows[0][1], 'Non Compliance — with the team, returned today');

  const re = N.whyOf({ ...j, status: 'completed', qa_return_resolved_at: '2026-12-27T03:00:00Z' }, labels, { now: NOW });
  assert.equal(re.title, 'RE-SUBMITTED · WO-ZZ-1');
  assert.match(re.rows[0][1], /^Re-submitted — waiting for QA/);
  assert.ok(re.rows.some(r => r[0] === 'Re-submitted on'));

  const ok = N.whyOf({ ...j, status: 'completed', qa_return_resolved_at: '2026-12-27T03:00:00Z', validated: true, validated_at: '2026-12-27T08:00:00Z' }, labels, { now: NOW });
  assert.equal(ok.title, 'WAS RETURNED · WO-ZZ-1');
  assert.match(ok.rows[0][1], /^Compliance/);
});
