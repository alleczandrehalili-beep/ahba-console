// AHBA Console — QA Validation · NON COMPLIANCE list (owner 2026-12-21: "mas importante na makita ito ng mga console user").
// Every JO that QA has returned to the team (qa.return_job_for_photos), whatever its completion day, with what is lacking and where it
// stands now. Pure logic only: no DOM, no fetch — app.js loads the rows (RLS already limits a subcontractor console user to their own
// org) and paints them. Photo checklist rules come from QaValidationReport (the mirror of the mobile app's photoLabelsFor).
(function (root, factory) {
  'use strict';
  var R = (typeof module === 'object' && module.exports) ? require('./qa-validation-report.js') : root.QaValidationReport;
  if (typeof module === 'object' && module.exports) module.exports = factory(R);
  else root.QaNonCompliance = factory(R);
})(typeof self !== 'undefined' ? self : this, function (R) {
  'use strict';
  var COLUMNS = 'id,org_id,team,load_type,load_date,status,validated,validated_at,validated_by,qa_returned_at,qa_returned_by,qa_return_resolved_at,qa_return_remarks,completed_at,updated_at,ibass_acct_no,job_order_no,subscriber,first_name,middle_name,last_name,area';
  var STATES = ['open', 'resubmitted', 'compliance'];
  var LABEL = { open: 'Non Compliance', resubmitted: 'Re-submitted', compliance: 'Compliance' };
  var AGED_DAYS = 2;
  // SLI / SLR filter of the QA Validation page (owner 2026-12-21: "hindi masyado kailangan QA Validate ang SLR"). SLR = a repair JO:
  // a technician ticket (load_type SLR-TICKET) or an office-loaded repair (load_type SLR — 18 such JOs exist in production);
  // SLI = every other JO (new install, and the Transfer / IPTV / Migration loads the install teams do).
  var TYPE_LABEL = { sli: 'SLI', slr: 'SLR', '': 'SLI + SLR' };
  function typeOf(loadType) { return /^SLR/i.test(String(loadType == null ? '' : loadType)) ? 'slr' : 'sli'; }
  function typeOk(loadType, type) { return !type || typeOf(loadType) === type; }

  // Same precedence as the QA Validation page and the Excel report: Validated wins; an open return = the team must still fix it;
  // a return the team has re-completed and QA has not validated yet = re-submitted.
  function stateOf(job) {
    if (!job || !job.qa_returned_at) return '';
    if (job.validated) return 'compliance';
    if (!job.qa_return_resolved_at) return 'open';
    return 'resubmitted';
  }
  function manilaDay(ts) {
    var d = new Date(ts); if (isNaN(d)) return '';
    return new Date(d.getTime() + 8 * 3600000).toISOString().slice(0, 10);
  }
  // whole Manila calendar days since the return (returned Dec 18, today Dec 21 = 3)
  function daysSince(ts, now) {
    var a = manilaDay(ts), b = manilaDay(now == null ? Date.now() : now); if (!a || !b) return 0;
    return Math.max(0, Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000));
  }
  function when(ts) {
    if (!ts) return '';
    var d = new Date(ts); if (isNaN(d)) return '';
    return d.toLocaleString('en-US', { timeZone: 'Asia/Manila', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  }
  function nameOf(job) {
    var s = String(job.subscriber || '').trim();
    return s || [job.first_name, job.middle_name, job.last_name].filter(Boolean).join(' ').trim();
  }
  function contractorOf(org) {
    if (!org) return { name: 'WALANG ORG', gc: false };
    var gc = org.code === 'AHBA';
    return { name: gc ? 'GC (AHBA)' : String(org.name || org.code || 'SUBCON').toUpperCase(), gc: gc };
  }

  // QA Validation · Daily log (owner 2026-12-22: "lagyan mo ng filtering kung sinong contractor ang gumawa").
  // key = the JO's org id, '(none)' when it has no known org. GC first, then by name; count = JOs of that contractor in the list given.
  function contractorKey(job, orgs) { return job && orgs && orgs[job.org_id] ? String(job.org_id) : '(none)'; }
  function contractorsOf(jobs, orgs) {
    orgs = orgs || {}; var by = {}, order = [];
    (jobs || []).forEach(function (j) {
      var k = contractorKey(j, orgs);
      if (!by[k]) { var c = contractorOf(orgs[j.org_id] || null); by[k] = { key: k, name: c.name, gc: c.gc, count: 0 }; order.push(k); }
      by[k].count++;
    });
    return order.map(function (k) { return by[k]; }).sort(function (a, b) { if (a.gc !== b.gc) return a.gc ? -1 : 1; return a.name.localeCompare(b.name); });
  }

  // jobs: rows of public.jobs that QA has returned · photos: { job_id: [label, …] } (a JO that is absent = photos not loaded → missing = null)
  function build(opts) {
    opts = opts || {};
    var jobs = opts.jobs || [], photos = opts.photos || {}, orgs = opts.orgs || {}, now = opts.now == null ? Date.now() : opts.now;
    var rows = [], byOrg = {}, order = [];
    jobs.forEach(function (j) {
      var state = stateOf(j); if (!state) return;
      var c = contractorOf(orgs[j.org_id] || null), key = orgs[j.org_id] ? String(j.org_id) : '(none)';
      var labels = R.labelsFor(j), missing = null, uploaded = null;
      if (Object.prototype.hasOwnProperty.call(photos, j.id)) {
        var have = {}; (photos[j.id] || []).forEach(function (l) { var k = R.canon(l); if (k) have[k] = true; });
        missing = labels.filter(function (l) { return !have[R.canon(l)]; }); uploaded = labels.length - missing.length;
      }
      rows.push({ id: j.id, org: key, contractor: c.name, gc: c.gc, acct: String(j.ibass_acct_no == null ? '' : j.ibass_acct_no), jo: String(j.job_order_no || ''),
        name: nameOf(j), team: j.team || '', type: j.load_type || '', area: j.area || '', state: state, label: LABEL[state],
        completedAt: j.completed_at || j.updated_at || '', returnedAt: j.qa_returned_at, by: j.qa_returned_by || '', remarks: String(j.qa_return_remarks || '').trim(),
        resubmittedAt: state === 'open' ? '' : (j.qa_return_resolved_at || ''), compliedAt: state === 'compliance' ? (j.validated_at || '') : '',
        days: state === 'open' ? daysSince(j.qa_returned_at, now) : 0, required: labels.length, uploaded: uploaded, missing: missing });
      if (!byOrg[key]) { byOrg[key] = { key: key, name: c.name, gc: c.gc, open: 0, resubmitted: 0, compliance: 0, total: 0 }; order.push(key); }
      byOrg[key][state]++; byOrg[key].total++;
    });
    // open first, the longest open on top; then re-submitted (oldest waiting first); then compliance (latest first)
    var rank = { open: 0, resubmitted: 1, compliance: 2 };
    rows.sort(function (a, b) {
      if (rank[a.state] !== rank[b.state]) return rank[a.state] - rank[b.state];
      var x = String(a.returnedAt), y = String(b.returnedAt);
      if (a.state === 'compliance') return y.localeCompare(x) || String(a.id).localeCompare(String(b.id));
      return x.localeCompare(y) || String(a.id).localeCompare(String(b.id));
    });
    var contractors = order.map(function (k) { return byOrg[k]; }).sort(function (a, b) { if (a.gc !== b.gc) return a.gc ? -1 : 1; return a.name.localeCompare(b.name); });
    return { rows: rows, contractors: contractors, summary: summarize(rows) };
  }
  function summarize(rows) {
    var s = { open: 0, resubmitted: 0, compliance: 0, total: rows.length, aged: 0 };
    rows.forEach(function (r) { s[r.state]++; if (r.state === 'open' && r.days >= AGED_DAYS) s.aged++; });
    return s;
  }
  // f.state: 'open' | 'resubmitted' | 'compliance' | '' (all) · f.org: contractor key or '' · f.type: 'sli' | 'slr' | '' (both) ·
  // f.q: every word must appear in the row
  function filter(rows, f) {
    f = f || {};
    var words = String(f.q || '').toLowerCase().split(/\s+/).filter(Boolean);
    return (rows || []).filter(function (r) {
      if (f.state && r.state !== f.state) return false;
      if (f.org && r.org !== f.org) return false;
      if (!typeOk(r.type, f.type)) return false;
      if (!words.length) return true;
      var hay = [r.id, r.jo, r.acct, r.name, r.team, r.area, r.contractor, r.remarks].join(' ').toLowerCase();
      return words.every(function (w) { return hay.indexOf(w) >= 0; });
    });
  }

  // "Why returned" quick view (owner 2026-12-28: "quickview kung bakit rejected ang JO — kung ano ang mali at mga kulang na photo").
  // job: a row of public.jobs · labels: the labels of its photos, or null when the photo list is not loaded. null = QA never returned it.
  // English on purpose (owner 2026-12-22: QA Validation labels are English).
  var WHY_TITLE = { open: 'NON COMPLIANCE', resubmitted: 'RE-SUBMITTED', compliance: 'WAS RETURNED' };
  function whyOf(job, labels, opts) {
    opts = opts || {};
    if (!stateOf(job)) return null;
    var photos = {}; if (labels) photos[job.id] = labels;
    var r = build({ jobs: [job], photos: photos, orgs: opts.orgs || {}, now: opts.now }).rows[0];
    var status = r.state === 'open' ? 'Non Compliance — with the team, ' + (r.days ? 'open for ' + r.days + ' day' + (r.days === 1 ? '' : 's') : 'returned today')
      : r.state === 'resubmitted' ? 'Re-submitted — waiting for QA validation' : 'Compliance — validated after the return';
    var rows = [['Status', status], ['What is wrong', r.remarks || '—'], ['Returned by', r.by || '—'], ['Returned on', when(r.returnedAt) || '—']];
    if (r.resubmittedAt) rows.push(['Re-submitted on', when(r.resubmittedAt)]);
    if (r.compliedAt) rows.push(['Validated on', when(r.compliedAt)]);
    if (r.missing) rows.push(['Required photos', r.uploaded + ' of ' + r.required + ' attached']);
    var note = r.missing == null ? 'The photo list could not be loaded.'
      : (r.missing.length ? '' : 'All ' + r.required + ' required photos are attached — what must be replaced is in the QA remark.');
    return { id: r.id, state: r.state, title: WHY_TITLE[r.state] + ' · ' + (r.jo || r.id), rows: rows, missing: r.missing, note: note };
  }

  // ---- Excel (same sheet description as QaValidationReport.toSheets → QaValidationReport.toWorkbook) ----
  var HEAD = ['#', 'CONTRACTOR', 'WO NO.', 'ACCT NO', 'NAME', 'TEAM', 'DATE COMPLETED', 'DATE RETURNED (NON COMPLIANCE)', 'DAYS OPEN', 'ANO ANG KULANG (QA REMARKS)', 'RETURNED BY',
    'PHOTOS UPLOADED', 'REQUIRED', 'WALANG PHOTO', 'DATE RE-SUBMITTED', 'DATE OF COMPLIANCE', 'STATUS'];
  var WIDTHS = [5, 20, 22, 16, 30, 14, 21, 21, 8, 44, 20, 9, 9, 44, 21, 21, 17];
  function toSheets(rep, opts) {
    opts = opts || {};
    var rows = opts.rows || rep.rows, s = summarize(rows), c = function (v, st) { return { v: v, s: st || 'cell' }; };
    var sh = { name: 'NON COMPLIANCE', cells: [], merges: [], cols: WIDTHS.slice(), rowHeights: {}, autofilter: null };
    sh.cells.push([c('AHBA QA VALIDATION — NON COMPLIANCE', 'title')]);
    sh.cells.push([c((opts.scope ? opts.scope + ' · ' : '') + 'Lahat ng JO na ibinalik ng QA, kahit anong petsa ng completion' + (opts.asOf ? ' · as of ' + opts.asOf : ''), 'sub')]);
    sh.cells.push([c('Non Compliance (nasa team pa): ' + s.open + '   ·   Re-submitted (hinihintay ang QA): ' + s.resubmitted + '   ·   Compliance: ' + s.compliance + '   ·   Open nang ' + AGED_DAYS + ' araw pataas: ' + s.aged, 'legend')]);
    sh.cells.push([]);
    sh.cells.push(HEAD.map(function (h) { return c(h, 'head'); }));
    sh.rowHeights[4] = 34;
    for (var i = 0; i < 3; i++) sh.merges.push({ r1: i, c1: 0, r2: i, c2: HEAD.length - 1 });
    rows.forEach(function (r, i) {
      var st = r.state === 'open' ? 'st_no' : (r.state === 'compliance' ? 'st_ok' : 'st_pend');
      sh.cells.push([c(i + 1, 'center'), c(r.contractor), c(r.id, 'bold'), c(r.acct, 'text'), c(r.name), c(r.team), c(when(r.completedAt)), c(when(r.returnedAt)),
        r.state === 'open' ? c(r.days, r.days >= AGED_DAYS ? 'bad' : 'center') : c('', 'center'), c(r.remarks, 'wrap'), c(r.by),
        r.uploaded == null ? c('', 'center') : c(r.uploaded, 'center'), c(r.required, 'center'),
        c(r.missing == null ? '' : (r.missing.length ? r.missing.join(' · ') : (r.state === 'open' ? 'Kumpleto ang bilang — tingnan ang remarks' : '')), 'wrap'),
        c(when(r.resubmittedAt)), c(when(r.compliedAt)), c(r.label.toUpperCase(), st)]);
    });
    if (rows.length) sh.autofilter = { r1: 4, c1: 0, r2: 4 + rows.length, c2: HEAD.length - 1 };
    return [sh];
  }
  // PostgREST filters — the list, and the "still with the team" count for the navigation badge
  function query() { return 'qa_returned_at=not.is.null&deleted_at=is.null&select=' + COLUMNS + '&order=qa_returned_at.asc,id.asc'; }
  function openCountQuery(type) {
    return 'select=id&qa_returned_at=not.is.null&qa_return_resolved_at=is.null&validated=not.is.true&deleted_at=is.null' +
      (type === 'slr' ? '&load_type=ilike.SLR*' : (type === 'sli' ? '&or=(load_type.is.null,load_type.not.ilike.SLR*)' : ''));
  }
  function fileName(day) { return 'AHBA_QA_Non_Compliance_' + (day || '') + '.xlsx'; }

  return { COLUMNS: COLUMNS, STATES: STATES, LABEL: LABEL, AGED_DAYS: AGED_DAYS, HEAD: HEAD, TYPE_LABEL: TYPE_LABEL, typeOf: typeOf, typeOk: typeOk, stateOf: stateOf, daysSince: daysSince, when: when, build: build, contractorOf: contractorOf, contractorKey: contractorKey, contractorsOf: contractorsOf,
    summarize: summarize, filter: filter, whyOf: whyOf, toSheets: toSheets, query: query, openCountQuery: openCountQuery, fileName: fileName };
});
