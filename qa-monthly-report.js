// qa-monthly-report.js — QA Audit monthly report (owner decisions 2026-12-15). Pure: takes rows already read, returns the report.
//   total work of a month = every completed work order that is NOT an SLR ticket, FieldOps counter-checked against the GSheet by JO
//   number, each JO once; month = Manila completed date (FieldOps wins when completed there, else the GSheet close date); in-house and
//   subcon are both the union of the two sources. Each JO then carries one of eight QA categories (four touched, four untouched).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.QaMonthlyReport = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  var CATEGORY = {
    STANDARD: 'Standard Installation', SUBSTANDARD: 'Substandard Installation',
    NPA_INSPECTED: 'Visited (Inspected) No People Around', NPA_NOT_INSPECTED: 'Visited (Not Inspected) No People Around',
    NOT_DISPATCHED: 'Not Yet Dispatched', FOR_VISIT: 'For Visit (QA Assigned)', UNLOCATED: 'Unlocated', NON_EXISTENT: 'Non Existent'
  };
  var TOUCHED = [CATEGORY.STANDARD, CATEGORY.SUBSTANDARD, CATEGORY.NPA_INSPECTED, CATEGORY.NPA_NOT_INSPECTED];
  var UNTOUCHED = [CATEGORY.NOT_DISPATCHED, CATEGORY.FOR_VISIT, CATEGORY.UNLOCATED, CATEGORY.NON_EXISTENT];
  var ORDER = TOUCHED.concat(UNTOUCHED);
  var RECT_TEXT = { 'FOR RECTIFICATION': 'Hindi pa naaayos (for rectification)', 'FOR RE-INSPECTION': 'For re-inspection', 'RECTIFIED': 'Naayos na (rectified)', 'CLOSED': 'Closed' };
  var FRESH_MINUTES = 30;   // the automatic sheet sync runs every 15 minutes

  function normJo(s) { return String(s == null ? '' : s).trim().toUpperCase(); }
  function manila(iso) { if (!iso) return null; var d = new Date(iso); if (isNaN(d.getTime())) return null; return new Date(d.getTime() + 8 * 3600000).toISOString(); }
  function ymOf(iso) { var m = manila(iso); return m ? m.slice(0, 7) : null; }
  function ymdOf(iso) { var m = manila(iso); return m ? m.slice(0, 10) : null; }
  function isSlr(j) { return String(j.load_type || '').toUpperCase() === 'SLR-TICKET' || /^SLRT/i.test(String(j.id || '')); }
  function emptyCats() { var o = {}; ORDER.forEach(function (c) { o[c] = 0; }); return o; }
  function bucket() { return { total: 0, touched: 0, untouched: 0, cats: emptyCats() }; }
  function add(b, row) { b.total++; b[row.group]++; b.cats[row.category]++; }

  function categoryOf(a, nItems, nFails, nViol) {
    if (!a) return CATEGORY.NOT_DISPATCHED;
    if (a.status === 'assigned' || a.status === 'in_progress') return CATEGORY.FOR_VISIT;
    if (a.status !== 'done') return CATEGORY.NOT_DISPATCHED;             // pool / queued
    var v = String(a.visit_status || '').toUpperCase();
    if (v === 'UNLOCATED') return CATEGORY.UNLOCATED;
    if (v === 'NOT EXIST') return CATEGORY.NON_EXISTENT;
    if (v === 'H.CLOSED') return CATEGORY.NPA_NOT_INSPECTED;
    if (v === 'VISITED / NPA') return nItems > 0 ? CATEGORY.NPA_INSPECTED : CATEGORY.NPA_NOT_INSPECTED;
    if (v === 'VISITED') return (a.assessment === 'GOOD' && nFails === 0 && nViol === 0 && !(a.total_violations > 0)) ? CATEGORY.STANDARD : CATEGORY.SUBSTANDARD;
    return CATEGORY.FOR_VISIT;                                            // done without a real visit result (e.g. FOR VISIT)
  }

  function build(input) {
    input = input || {};
    var month = input.month;
    var orgById = {}; (input.orgs || []).forEach(function (o) { orgById[o.id] = o; });
    var contractorBySheet = {}, contractorByOrg = {};
    (input.contractors || []).forEach(function (c) {
      contractorBySheet[normJo(c.sheet_name)] = c;
      if (c.org_id) { var cur = contractorByOrg[c.org_id]; if (!cur || /^AHBA_MS/i.test(cur.sheet_name)) contractorByOrg[c.org_id] = c; }   // prefer the human name over the org-code alias
    });
    var labelById = {}; (input.checklist || []).forEach(function (c) { labelById[c.id] = c.label; });

    function contractorOfOrg(orgId) {
      var org = orgById[orgId] || {};
      if (org.code === 'AHBA') return { key: 'inhouse', name: 'AHBA (in-house)', kind: 'inhouse' };
      var c = contractorByOrg[orgId];
      return { key: 'org:' + (orgId || 'none'), name: (c && c.display_name) || org.name || org.code || '(no org)', kind: (c && c.kind === 'inhouse') ? 'inhouse' : 'subcon' };
    }
    function contractorOfComp(comp) {
      var k = normJo(comp), c = contractorBySheet[k];
      if ((c && c.kind === 'inhouse') || k === 'AHBA') return { key: 'inhouse', name: 'AHBA (in-house)', kind: 'inhouse' };
      if (c && c.org_id) return contractorOfOrg(c.org_id);
      return { key: 'sheet:' + (k || 'blank'), name: (c && c.display_name) || k || '(blank COMP)', kind: 'subcon' };
    }

    // ---- FieldOps completions of the month (never SLR) ----
    var dupFo = 0, noJo = 0, foByKey = {}, foKeys = [];
    (input.jobs || []).forEach(function (j) {
      if (isSlr(j) || j.deleted_at || j.status !== 'completed' || ymOf(j.completed_at) !== month) return;
      var key = normJo(j.job_order_no); if (!key) { key = 'ID:' + j.id; noJo++; }
      if (foByKey[key]) { dupFo++; return; }
      foByKey[key] = j; foKeys.push(key);
    });
    // ---- GSheet rows: of the month, and every row we know by JO (for the counter-check of FieldOps-only candidates) ----
    var sheetAny = {}, sheetMonth = {}, sheetKeys = [], dupSheet = 0, sheetBlank = 0;
    (input.sheetByJo || []).concat(input.sheetRows || []).forEach(function (r) { var k = normJo(r.jo_no); if (k) sheetAny[k] = r; });
    (input.sheetRows || []).forEach(function (r) {
      if (String(r.jo_date_closed || '').slice(0, 7) !== month) return;
      var k = normJo(r.jo_no); if (!k) { sheetBlank++; return; }
      if (sheetMonth[k]) { dupSheet++; return; }
      sheetMonth[k] = r; sheetKeys.push(k);
    });
    var jobsAny = {};
    (input.jobsByJo || []).forEach(function (j) { var k = normJo(j.job_order_no); if (k) (jobsAny[k] = jobsAny[k] || []).push(j); });

    // ---- audits ----
    var auditsByJo = {}, auditsByJob = {};
    (input.audits || []).forEach(function (a) {
      if (a.deleted_at || a.source === 'reinspection' || a.reinspection_of) return;      // the JO's main inspection, never a re-inspection visit
      var k = normJo(a.jo_no); if (k) (auditsByJo[k] = auditsByJo[k] || []).push(a);
      if (a.job_id) (auditsByJob[a.job_id] = auditsByJob[a.job_id] || []).push(a);
    });
    function pick(list) {
      if (!list || !list.length) return null;
      return list.slice().sort(function (x, y) {
        var dx = x.status === 'done' ? 1 : 0, dy = y.status === 'done' ? 1 : 0; if (dx !== dy) return dy - dx;
        return String(y.inspected_at || y.updated_at || '').localeCompare(String(x.inspected_at || x.updated_at || ''));
      })[0];
    }
    var itemsBy = {}, violBy = {}, rectBy = {}, rectById = {};
    (input.items || []).forEach(function (i) { (itemsBy[i.audit_id] = itemsBy[i.audit_id] || []).push(i); });
    (input.violations || []).forEach(function (v) { (violBy[v.audit_id] = violBy[v.audit_id] || []).push(v); });
    (input.rectifications || []).forEach(function (r) { if (r.deleted_at) return; rectById[r.id] = r; rectBy[r.audit_id] = r; });

    function qaOf(row, key, jobId) {
      var a = pick(auditsByJo[key]) || (jobId ? pick(auditsByJob[jobId]) : null);
      var its = a ? (itemsBy[a.id] || []) : [], vio = a ? (violBy[a.id] || []) : [];
      var fails = its.filter(function (i) { return i.result === 'fail'; });
      row.category = categoryOf(a, its.length, fails.length, vio.length);
      row.group = TOUCHED.indexOf(row.category) >= 0 ? 'touched' : 'untouched';
      row.auditId = a ? a.id : null;
      row.visitDate = a && a.status === 'done' ? ymdOf(a.inspected_at) : null;
      row.inspector = a ? (a.inspector || a.assigned_to || null) : null;
      row.remarks = a ? (a.remarks || null) : null;
      row.findings = []; row.rectification = null;
      if (row.category === CATEGORY.SUBSTANDARD) {
        fails.forEach(function (i) { row.findings.push((labelById[i.item_id] || ('Item ' + i.item_id)) + (i.remark ? ' — ' + i.remark : '')); });
        vio.forEach(function (v) { row.findings.push(v.code + (v.description ? ' ' + v.description : '') + (v.remark ? ' — ' + v.remark : '')); });
        if (!row.findings.length && a.assessment) row.findings.push('Assessment: ' + a.assessment);
        var rc = (a.rectification_id && rectById[a.rectification_id]) || rectBy[a.id];
        row.rectification = rc ? (RECT_TEXT[rc.status] || rc.status) + (rc.status === 'CLOSED' && rc.close_reason ? ' — ' + rc.close_reason : '') : 'Walang rectification record';
      }
      return row;
    }

    var rows = [], excluded = [];
    foKeys.forEach(function (key) {
      var j = foByKey[key], sh = sheetAny[key], c = contractorOfOrg(j.assigned_org_id || j.org_id);
      var row = { jo: /^ID:/.test(key) ? '' : key, acct: j.ibass_acct_no || (sh && sh.acct_no) || '', subscriber: j.subscriber || (sh && sh.subscriber_name) || '', team: j.team || '',
        contractor: c.name, contractorKey: c.key, kind: c.kind, completed: ymdOf(j.completed_at), source: sh ? 'both' : 'fieldops', fieldopsId: j.id, fieldopsStatus: 'completed', flags: [] };
      if (/^ID:/.test(key)) row.flags.push('Walang JO number sa FieldOps');
      if (sh && String(sh.jo_date_closed || '').slice(0, 7) !== month) row.flags.push('Date differs: GSheet closed ' + (String(sh.jo_date_closed || '').slice(0, 10) || 'no date'));
      rows.push(qaOf(row, key, j.id));
    });
    sheetKeys.forEach(function (key) {
      if (foByKey[key]) return;
      var r = sheetMonth[key], js = jobsAny[key] || [], live = js.filter(function (j) { return !j.deleted_at; });
      var other = live.filter(function (j) { return j.status === 'completed' && !isSlr(j) && ymOf(j.completed_at) && ymOf(j.completed_at) !== month; })[0];
      if (other) { excluded.push({ jo: key, comp: r.comp || '', reason: 'Completed in FieldOps in ' + ymOf(other.completed_at) + ' — counted in that month' }); return; }
      var c = contractorOfComp(r.comp), st = js.length ? (live.length ? live[0].status : 'deleted') : 'not in FieldOps';
      var row = { jo: key, acct: r.acct_no || '', subscriber: r.subscriber_name || '', team: '', contractor: c.name, contractorKey: c.key, kind: c.kind,
        completed: String(r.jo_date_closed || '').slice(0, 10), source: 'gsheet', fieldopsId: live.length ? live[0].id : null, fieldopsStatus: st, flags: [] };
      if (st === 'cancelled' || st === 'negative' || st === 'rejected' || st === 'deleted') row.flags.push('Completed per GSheet but ' + st + ' in FieldOps');
      rows.push(qaOf(row, key, row.fieldopsId));
    });
    rows.sort(function (a, b) { return (a.kind === b.kind ? 0 : (a.kind === 'inhouse' ? -1 : 1)) || a.contractor.localeCompare(b.contractor) || String(a.completed).localeCompare(String(b.completed)) || a.jo.localeCompare(b.jo); });

    // ---- totals ----
    var totals = { all: bucket(), inhouse: bucket(), subcon: bucket() };
    var match = { both: { inhouse: 0, subcon: 0, total: 0 }, fieldops: { inhouse: 0, subcon: 0, total: 0 }, gsheet: { inhouse: 0, subcon: 0, total: 0 } };
    var byC = {}, cOrder = [];
    rows.forEach(function (r) {
      add(totals.all, r); add(totals[r.kind], r);
      match[r.source][r.kind]++; match[r.source].total++;
      if (!byC[r.contractorKey]) { byC[r.contractorKey] = Object.assign({ key: r.contractorKey, name: r.contractor, kind: r.kind }, bucket()); cOrder.push(r.contractorKey); }
      add(byC[r.contractorKey], r);
    });
    var contractorsOut = cOrder.map(function (k) { return byC[k]; });

    // ---- accuracy checks ----
    var catSum = ORDER.reduce(function (s, c) { return s + totals.all.cats[c]; }, 0);
    var seen = {}, dupRows = 0; rows.forEach(function (r) { var k = r.jo || ('ID:' + r.fieldopsId); if (seen[k]) dupRows++; seen[k] = 1; });
    var ageMin = input.lastSyncAt && input.now ? Math.round((new Date(input.now) - new Date(input.lastSyncAt)) / 60000) : null;
    var nDate = rows.filter(function (r) { return r.flags.some(function (f) { return /^Date differs/.test(f); }); }).length;
    var nCanc = rows.filter(function (r) { return r.flags.some(function (f) { return /^Completed per GSheet but/.test(f); }); }).length;
    var checks = [
      { id: 'sum', ok: match.both.total + match.fieldops.total + match.gsheet.total === totals.all.total && totals.inhouse.total + totals.subcon.total === totals.all.total, label: 'Nasa pareho + FieldOps lang + GSheet lang = total', value: match.both.total + ' + ' + match.fieldops.total + ' + ' + match.gsheet.total + ' = ' + totals.all.total },
      { id: 'unique', ok: dupRows === 0 && dupFo === 0 && dupSheet === 0, label: 'Walang JO na nabilang nang dalawang beses', value: (dupFo + dupSheet + dupRows) + ' dobleng JO sa pinagmulan (isang beses lang binilang)' },
      { id: 'categories', ok: catSum === totals.all.total && totals.all.touched + totals.all.untouched === totals.all.total, label: 'Ang walong QA status ay katumbas ng total', value: totals.all.touched + ' touched + ' + totals.all.untouched + ' untouched = ' + totals.all.total },
      { id: 'fresh', ok: ageMin != null && ageMin >= 0 && ageMin <= FRESH_MINUTES, label: 'Bago ang GSheet data', value: ageMin == null ? 'Hindi alam ang huling sync' : 'Huling sync ' + ageMin + ' minuto ang nakalipas' },
      { id: 'date_differs', ok: nDate === 0, label: 'Magkaibang petsa sa FieldOps at GSheet', value: nDate, info: true },
      { id: 'cancelled', ok: nCanc === 0, label: 'Completed sa GSheet pero cancelled / negative sa FieldOps', value: nCanc, info: true },
      { id: 'other_month', ok: excluded.length === 0, label: 'GSheet row na sa ibang buwan nabilang (ayon sa FieldOps)', value: excluded.length, info: true },
      { id: 'no_jo', ok: noJo === 0 && sheetBlank === 0, label: 'Walang JO number', value: noJo + sheetBlank, info: true }
    ];
    return { month: month, asOf: input.now || null, lastSyncAt: input.lastSyncAt || null, syncAgeMinutes: ageMin, totals: totals, match: match, contractors: contractorsOut,
      rows: rows, excluded: excluded, checks: checks, ok: checks.every(function (c) { return c.ok; }), categories: ORDER, touched: TOUCHED, untouched: UNTOUCHED };
  }

  // Drill-down filter. f: { kind, contractor (name) | contractorKey, category, group, source, flag (regex source), q }
  function filter(report, f) {
    f = f || {};
    var words = String(f.q || '').toLowerCase().split(/\s+/).filter(Boolean), flagRe = f.flag ? new RegExp(f.flag, 'i') : null;
    return (report.rows || []).filter(function (r) {
      if (f.kind && r.kind !== f.kind) return false;
      if (f.contractor && r.contractor !== f.contractor) return false;
      if (f.contractorKey && r.contractorKey !== f.contractorKey) return false;
      if (f.category && r.category !== f.category) return false;
      if (f.group && r.group !== f.group) return false;
      if (f.source && r.source !== f.source) return false;
      if (flagRe && !r.flags.some(function (x) { return flagRe.test(x); })) return false;
      if (words.length) { var hay = [r.jo, r.acct, r.subscriber, r.contractor, r.team, r.category, r.inspector, r.remarks].filter(Boolean).join(' ').toLowerCase(); if (!words.every(function (w) { return hay.indexOf(w) >= 0; })) return false; }
      return true;
    });
  }
  var SOURCE_TEXT = { both: 'FieldOps + GSheet', fieldops: 'FieldOps lang', gsheet: 'GSheet lang' };
  function exportRows(rows) {
    return (rows || []).map(function (r) {
      return { 'JO NO.': r.jo, 'ACCOUNT NO.': r.acct, 'SUBSCRIBER': r.subscriber, 'CONTRACTOR': r.contractor, 'IN-HOUSE / SUBCON': r.kind === 'inhouse' ? 'IN-HOUSE' : 'SUBCON', 'TEAM': r.team || '',
        'DATE COMPLETED': r.completed || '', 'QA STATUS': r.category, 'TOUCHED / UNTOUCHED': r.group === 'touched' ? 'TOUCHED' : 'UNTOUCHED', 'QA VISIT DATE': r.visitDate || '', 'INSPECTOR': r.inspector || '',
        'REMARKS': r.remarks || '', 'FINDINGS': (r.findings || []).join('; '), 'RECTIFICATION': r.rectification || '', 'SOURCE': SOURCE_TEXT[r.source] || r.source, 'FIELDOPS STATUS': r.fieldopsStatus || '', 'FLAGS': (r.flags || []).join('; ') };
    });
  }
  return { CATEGORY: CATEGORY, TOUCHED: TOUCHED, UNTOUCHED: UNTOUCHED, ORDER: ORDER, SOURCE_TEXT: SOURCE_TEXT, build: build, filter: filter, exportRows: exportRows, normJo: normJo, isSlr: isSlr, ymOf: ymOf };
});
