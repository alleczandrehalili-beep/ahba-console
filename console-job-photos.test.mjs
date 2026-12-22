// Tests for the required-photos rule of a console close-out. Every row is fake ("ZZ") — no subscriber data lives in this repo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const P = require('./console-job-photos.js');
const R = require('./qa-validation-report.js');

const job = o => Object.assign({ id: 'WO-ZZ-1', subscriber: 'ZZ SAMPLE 1', load_type: null, load_date: '2026-12-20', team: 'ZZ_SLI01' }, o);
const all = j => R.labelsFor(j).map((l, i) => ({ path: 'zz/' + i + '.jpg', label: l }));

test('the rule covers every SLI JO (install, Transfer, IPTV) and leaves SLR alone', () => {
  assert.equal(P.applies(job({})), true);
  assert.equal(P.applies(job({ load_type: 'Transfer' })), true);
  assert.equal(P.applies(job({ load_type: 'IPTV' })), true);
  assert.equal(P.applies(job({ load_type: 'SLR-TICKET' })), false);
  assert.equal(P.applies(job({ load_type: 'SLR' })), false);
  assert.equal(P.applies(null), false);
});

test('checklist follows the JO type and date; a photo counts under its own label only', () => {
  const j = job({}), labels = R.labelsFor(j);
  assert.equal(P.checklist(j, []).length, labels.length);
  const s0 = P.summary(P.checklist(j, []));
  assert.deepEqual([s0.required, s0.done, s0.missing.length], [labels.length, 0, labels.length]);
  const some = all(j).slice(0, 3).concat([{ path: 'zz/x.jpg', label: 'NOT ON THE LIST' }, { path: 'zz/y.jpg', label: '' }]);
  const s1 = P.summary(P.checklist(j, some));
  assert.deepEqual([s1.done, s1.missing.length, s1.missing[0]], [3, labels.length - 3, labels[3]]);
  const s2 = P.summary(P.checklist(j, all(j)));
  assert.deepEqual([s2.done, s2.missing], [labels.length, []]);
  const t = job({ load_type: 'Transfer' });
  assert.deepEqual(P.checklist(t, []).map(i => i.label), R.labelsFor(t));
  assert.equal(P.checklist(t, []).length, 3);
});

test('an old label of the same photo still counts, and two photos under one label are one requirement', () => {
  const j = job({}), list = all(j).map(p => p.label === 'OPTICAL POWER READING - ONU SCREENSHOT' ? { path: p.path, label: 'OPTICAL POWER READING - GUI SCREENSHOT' } : p);
  assert.equal(P.summary(P.checklist(j, list)).missing.length, 0);
  const twice = all(j).concat([{ path: 'zz/again.jpg', label: R.labelsFor(j)[0] }]);
  const first = P.checklist(j, twice)[0];
  assert.deepEqual([first.photos.length, first.ok, P.summary(P.checklist(j, twice)).done], [2, true, R.labelsFor(j).length]);
});

test('finish: complete needs every photo; a re-submit also needs a change in this sitting', () => {
  const full = { required: 3, done: 3, missing: [] }, short = { required: 3, done: 2, missing: ['ZZ'] };
  assert.equal(P.canFinish('complete', short, 5), false);
  assert.equal(P.canFinish('complete', full, 0), true);
  assert.equal(P.canFinish('resubmit', full, 0), false);
  assert.equal(P.canFinish('resubmit', full, 1), true);
  assert.equal(P.canFinish('resubmit', short, 1), false);
  assert.equal(P.canFinish('complete', null, 0), false);
});
