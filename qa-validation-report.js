// qa-validation-report.js — QA Validation report (owner 2026-12-21): one Excel sheet per contractor (GC + each subcon) with the
// photo-attachment checklist of every finished JO — which requirement has a photo and which has none — plus the validation status.
// Pure: takes the job rows, their photo labels and the org list; returns plain sheet descriptions (cells + named styles) and the
// workbook object for XLSX.write. The reads, the dialog and the download live in app.js (qaReport…).
//
// The checklist rules MIRROR the mobile app (ahbadevt repo, mobile-a.js PHOTO_LABELS… + mobile-b.js photoLabelsFor). When the
// mobile checklist changes, change it here too.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.QaValidationReport = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var CHECKLIST = [
    'SAR / SUBS ACCEPTANCE REPORT (ALL REQUIRED FIELDS FILLED)', 'MODEM SERIAL NUMBER (AT THE BOTTOM)',
    'SPEED TEST WITH CLIENT / SUBSCRIBER', 'NAP STENCIL', 'NAP OPTICAL POWER READING (SC/APC/UPC PATCH CORD)',
    'NAP CONDITION - BEFORE PATCHING', 'NAP CONDITION - AFTER PATCHING (THERMAL TAGGING VISIBLE)',
    'ACCOUNT LOOKUP - BEFORE', 'ACCOUNT LOOKUP - AFTER',
    'NIU OPTICAL POWER READING (CLEAR OPM + THERMAL TAGGING VISIBLE)', 'NIU LOOPING (INSIDE)',
    'OPTICAL POWER READING - ONU SCREENSHOT', 'MODEM & NIU LOCATION - CLOSE-UP VIEW', 'MODEM & NIU LOCATION - WIDE VIEW',
    'SUBSCRIBER HOUSE / DOOR LATITUDE & LONGITUDE', 'HOUSE BRACKET / CABLE ATTACHMENT POINT',
    'LAST POLE / MID-SPAN INSTALLATION POINT', 'REEL NO. (BEFORE AND END OF FIBER WIRE)', 'NAP LOCATION',
    'J-HOOK WITH S-CLAMP', 'MAINTENANCE LOOP (LOOPING ABOVE THE NAP)', 'ACTIVATION SCREENSHOT W/ PORT ASSIGNED',
    'ACCOUNT LOOKUP SCREENSHOT - REGISTERED PORT', 'ACCOUNT LOOKUP SCREENSHOT - UPLOADED PHOTO',
    'SUBS LOCATION W/ MAPS.ME', 'PHOTO OF TECHNICIAN W/ OR W/O SUBS'];
  // the first 15-photo checklist (JOs loaded before V2_CUTOFF) — positions in CHECKLIST (the old "GUI SCREENSHOT" is the ONU slot)
  var V1 = [0, 1, 2, 3, 4, 5, 6, 9, 10, 11, 12, 13, 14, 15, 16].map(function (i) { return CHECKLIST[i]; });
  var V2 = CHECKLIST.slice(0, 25);
  var V2_CUTOFF = '2026-11-21', V3_CUTOFF = '2026-12-09';
  var ALIAS = { 'OPTICAL POWER READING - GUI SCREENSHOT': 'OPTICAL POWER READING - ONU SCREENSHOT' };
  var BY_TYPE = {
    'Transfer': ['NEW ADDRESS / PREMISE', 'CPE INSTALLED AT NEW LOCATION', 'SAR'],
    'IPTV': ['IPTV SETUP / LOCATION', 'IPTV WORKING (SCREEN ON)', 'SAR'],
    'SLR-TICKET': ['REPAIR PROOF']
  };
  var YES = '✔', NO = '✘', NA = 'N/A';
  var MAX_DAYS = 31;

  function canon(label) { var l = String(label == null ? '' : label).trim(); return ALIAS[l] || l; }
  function kindOf(job) { var t = job && job.load_type; return t === 'SLR-TICKET' ? 'slr' : (BY_TYPE[t] ? 'other' : 'install'); }
  function labelsFor(job) {
    if (job && BY_TYPE[job.load_type]) return BY_TYPE[job.load_type];
    var ld = job && job.load_date ? String(job.load_date).slice(0, 10) : '';
    if (ld && ld < V2_CUTOFF) return V1;
    if (ld && ld < V3_CUTOFF) return V2;
    return CHECKLIST;
  }
  function statusOf(job) {
    if (job.validated) return 'COMPLIANCE';
    if (job.qa_returned_at && !job.qa_return_resolved_at) return 'NON COMPLIANCE';
    return 'PENDING';
  }
  function when(ts) {
    if (!ts) return '';
    var d = new Date(ts); if (isNaN(d)) return '';
    return d.toLocaleString('en-US', { timeZone: 'Asia/Manila', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  }
  function remarksOf(job, status) {
    var r = String(job.qa_return_remarks || '').trim();
    if (status === 'NON COMPLIANCE') return r + (job.qa_returned_by ? (r ? ' — ' : '') + 'by ' + job.qa_returned_by : '');
    if (status === 'PENDING' && job.qa_returned_at && job.qa_return_resolved_at) return 'Re-submitted ' + when(job.qa_return_resolved_at) + (r ? ' (dating kulang: ' + r + ')' : '');
    return '';
  }
  function nameOf(job) {
    var s = String(job.subscriber || '').trim();
    return s || [job.first_name, job.middle_name, job.last_name].filter(Boolean).join(' ').trim();
  }
  function dayCount(from, to) { return Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 86400000) + 1; }
  // '' when the range is usable, else the message to show
  function rangeError(from, to) {
    var re = /^\d{4}-\d{2}-\d{2}$/;
    if (!re.test(from || '') || !re.test(to || '')) return 'Piliin ang From at To na petsa.';
    if (to < from) return 'Ang To ay hindi dapat mas maaga sa From.';
    if (dayCount(from, to) > MAX_DAYS) return 'Hanggang ' + MAX_DAYS + ' araw lang ang isang extraction.';
    return '';
  }
  function sheetName(base, used) {
    var n = String(base || '').replace(/[\[\]:*?\/\\]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^'+|'+$/g, '') || 'NO NAME';
    n = n.slice(0, 31); var out = n, k = 2;
    while (used[out.toUpperCase()]) { var suf = ' ' + k++; out = n.slice(0, 31 - suf.length) + suf; }
    used[out.toUpperCase()] = true; return out;
  }

  // opts: { jobs, photos: { jobId: [label, …] }, orgs: { orgId: { code, name } }, from, to }
  function build(opts) {
    opts = opts || {};
    var jobs = opts.jobs || [], photos = opts.photos || {}, orgs = opts.orgs || {};
    var groups = {}, order = [];
    jobs.forEach(function (j) {
      var o = orgs[j.org_id] || null, key = o ? String(j.org_id) : '(none)';
      if (!groups[key]) {
        var gc = !!(o && o.code === 'AHBA');
        groups[key] = { key: key, gc: gc, name: o ? (gc ? 'GC (AHBA)' : String(o.name || o.code || 'SUBCON').toUpperCase()) : 'WALANG ORG',
          title: o ? (o.name || o.code) : 'Walang org', install: [], slr: [], other: [] };
        order.push(key);
      }
      var labels = labelsFor(j), need = {}, have = {}, list = photos[j.id] || [];
      labels.forEach(function (l) { need[canon(l)] = true; });
      list.forEach(function (l) { var c = canon(l); if (c) have[c] = true; });
      var missing = labels.filter(function (l) { return !have[canon(l)]; });
      var status = statusOf(j), kind = kindOf(j);
      // ONE date of completion (owner 2026-12-21): completed_at is the FIRST completion and never moves when QA returns the JO;
      // the return and the compliance each have their own date (qa_returned_at = latest return, validated_at).
      var row = { id: j.id, acct: String(j.ibass_acct_no == null ? '' : j.ibass_acct_no), name: nameOf(j), completed: when(j.completed_at || j.updated_at),
        sort: String(j.completed_at || j.updated_at || ''), team: j.team || '', type: j.load_type || '', status: status, remarks: remarksOf(j, status),
        returned: when(j.qa_returned_at), complied: j.validated ? when(j.validated_at) : '',
        required: labels.length, uploaded: labels.length - missing.length, kulang: missing.length, missing: missing, photos: list.length };
      if (kind === 'install') row.marks = CHECKLIST.map(function (l) { return !need[l] ? NA : (have[l] ? YES : NO); });
      groups[key][kind].push(row);
    });
    var list = order.map(function (k) { return groups[k]; }).sort(function (a, b) {
      if (a.gc !== b.gc) return a.gc ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    list.forEach(function (g) { ['install', 'slr', 'other'].forEach(function (k) { g[k].sort(function (a, b) { return a.sort.localeCompare(b.sort) || String(a.id).localeCompare(String(b.id)); }); }); });
    var count = function (k) { return list.reduce(function (n, g) { return n + g[k].length; }, 0); };
    return { from: opts.from || '', to: opts.to || '', contractors: list, jobs: jobs.length, installs: count('install'), slr: count('slr'), other: count('other') };
  }

  function rangeText(rep) {
    var f = function (d) { var x = new Date(d + 'T00:00:00+08:00'); return isNaN(x) ? d : x.toLocaleDateString('en-US', { timeZone: 'Asia/Manila', month: 'short', day: 'numeric', year: 'numeric' }); };
    return rep.from === rep.to ? f(rep.from) : f(rep.from) + ' – ' + f(rep.to);
  }
  var STATUS_STYLE = { 'COMPLIANCE': 'st_ok', 'NON COMPLIANCE': 'st_no', 'PENDING': 'st_pend' };
  var MARK_STYLE = {}; MARK_STYLE[YES] = 'yes'; MARK_STYLE[NO] = 'no'; MARK_STYLE[NA] = 'na';
  var LEGEND = YES + ' = may na-upload na photo sa requirement    ' + NO + ' = walang photo    ' + NA + ' = hindi kasama sa checklist ng JO na iyon (mas lumang checklist)    ·    DATE COMPLETED = unang completion ng JO (hindi nagbabago kahit ibalik ng QA)';

  // A sheet under construction: rows of [value, styleName] cells.
  function sheet(name) { return { name: name, cells: [], merges: [], cols: [], rowHeights: {}, autofilter: null }; }
  function put(s, r, c, v, style) { (s.cells[r] = s.cells[r] || [])[c] = { v: v, s: style || 'cell' }; }
  function titles(s, title, sub, legend, width) {
    put(s, 0, 0, title, 'title'); put(s, 1, 0, sub, 'sub'); put(s, 2, 0, legend, 'legend');
    for (var r = 0; r < 3; r++) s.merges.push({ r1: r, c1: 0, r2: r, c2: width - 1 });
  }
  var HEAD = 5, FIRST = 6;                                   // 0-based rows: header on row 6, data from row 7

  // Report → [{ name, cells, merges, cols, rowHeights, autofilter }]: SUMMARY first, then per contractor.
  function toSheets(rep) {
    var used = {}, out = [], span = rangeText(rep);
    var summary = sheet(sheetName('SUMMARY', used)); out.push(summary);
    var withInstall = [];
    rep.contractors.forEach(function (g) {
      if (g.install.length) {
        var C1 = 6, CL = C1 + CHECKLIST.length - 1, s = sheet(sheetName(g.name, used)); g.sheet = s.name; withInstall.push(g);
        titles(s, 'QA VALIDATION REPORT — ' + g.title, 'New install / SLI · Date completed: ' + span, LEGEND, CL + 8);
        put(s, HEAD - 1, C1, 'PHOTO ATTACHMENT CHECKLIST', 'head'); for (var c = C1 + 1; c <= CL; c++) put(s, HEAD - 1, c, '', 'head');
        s.merges.push({ r1: HEAD - 1, c1: C1, r2: HEAD - 1, c2: CL });
        ['#', 'ACCT NO', 'NAME', 'DATE COMPLETED', 'WO NO.', 'TEAM'].forEach(function (h, i) { put(s, HEAD, i, h, 'head'); });
        CHECKLIST.forEach(function (l, i) { put(s, HEAD, C1 + i, (i < 9 ? '0' : '') + (i + 1) + '  ' + l, 'headrot'); });
        ['PHOTOS UPLOADED', 'REQUIRED', 'KULANG', 'STATUS', 'DATE RETURNED (NON COMPLIANCE)', 'DATE OF COMPLIANCE', 'QA REMARKS'].forEach(function (h, i) { put(s, HEAD, CL + 1 + i, h, 'head'); });
        s.rowHeights[HEAD] = 215;
        g.install.forEach(function (row, i) {
          var r = FIRST + i;
          put(s, r, 0, i + 1, 'center'); put(s, r, 1, row.acct, 'text'); put(s, r, 2, row.name, 'text'); put(s, r, 3, row.completed, 'center');
          put(s, r, 4, row.id, 'text'); put(s, r, 5, row.team, 'center');
          row.marks.forEach(function (m, k) { put(s, r, C1 + k, m, MARK_STYLE[m]); });
          put(s, r, CL + 1, row.uploaded, 'center'); put(s, r, CL + 2, row.required, 'center'); put(s, r, CL + 3, row.kulang, row.kulang ? 'bad' : 'center');
          put(s, r, CL + 4, row.status, STATUS_STYLE[row.status]); put(s, r, CL + 5, row.returned, 'center'); put(s, r, CL + 6, row.complied, 'center'); put(s, r, CL + 7, row.remarks, 'wrap');
        });
        s.cols = [4, 16, 28, 22, 20, 12].concat(CHECKLIST.map(function () { return 6.5; }), [10, 10, 9, 17, 22, 22, 40]);
        s.autofilter = { r1: HEAD, c1: 0, r2: FIRST + g.install.length - 1, c2: CL + 7 };
        out.push(s);
      }
      if (g.slr.length) {
        var s2 = sheet(sheetName(g.name.slice(0, 25) + ' - SLR', used));
        titles(s2, 'QA VALIDATION REPORT — ' + g.title + ' · SLR TICKETS', 'SLR ticket · Date completed: ' + span,
          'Iisa lang ang required na photo ng SLR ticket: REPAIR PROOF.    ' + YES + ' = may na-upload    ' + NO + ' = wala', 12);
        ['#', 'ACCT NO', 'NAME', 'DATE COMPLETED', 'TICKET NO.', 'TEAM', 'REPAIR PROOF', 'NO. OF PHOTOS', 'STATUS', 'DATE RETURNED (NON COMPLIANCE)', 'DATE OF COMPLIANCE', 'QA REMARKS'].forEach(function (h, i) { put(s2, HEAD, i, h, 'head'); });
        s2.rowHeights[HEAD] = 30;
        g.slr.forEach(function (row, i) {
          var r = FIRST + i, m = row.kulang ? NO : YES;
          put(s2, r, 0, i + 1, 'center'); put(s2, r, 1, row.acct, 'text'); put(s2, r, 2, row.name, 'text'); put(s2, r, 3, row.completed, 'center');
          put(s2, r, 4, row.id, 'text'); put(s2, r, 5, row.team, 'center'); put(s2, r, 6, m, MARK_STYLE[m]); put(s2, r, 7, row.photos, 'center');
          put(s2, r, 8, row.status, STATUS_STYLE[row.status]); put(s2, r, 9, row.returned, 'center'); put(s2, r, 10, row.complied, 'center'); put(s2, r, 11, row.remarks, 'wrap');
        });
        s2.cols = [4, 16, 28, 22, 20, 12, 13, 13, 17, 22, 22, 40];
        s2.autofilter = { r1: HEAD, c1: 0, r2: FIRST + g.slr.length - 1, c2: 11 };
        out.push(s2);
      }
      if (g.other.length) {
        var s3 = sheet(sheetName(g.name.slice(0, 17) + ' - TRANSFER IPTV', used));
        titles(s3, 'QA VALIDATION REPORT — ' + g.title + ' · TRANSFER / IPTV', 'Transfer / IPTV · Date completed: ' + span,
          'Tatlo lang ang required na photo ng Transfer at ng IPTV. Nakalista sa "MGA KULANG NA PHOTO" ang walang na-upload.', 15);
        ['#', 'ACCT NO', 'NAME', 'DATE COMPLETED', 'WO NO.', 'TEAM', 'TYPE', 'PHOTOS UPLOADED', 'REQUIRED', 'KULANG', 'MGA KULANG NA PHOTO', 'STATUS', 'DATE RETURNED (NON COMPLIANCE)', 'DATE OF COMPLIANCE', 'QA REMARKS'].forEach(function (h, i) { put(s3, HEAD, i, h, 'head'); });
        s3.rowHeights[HEAD] = 30;
        g.other.forEach(function (row, i) {
          var r = FIRST + i;
          put(s3, r, 0, i + 1, 'center'); put(s3, r, 1, row.acct, 'text'); put(s3, r, 2, row.name, 'text'); put(s3, r, 3, row.completed, 'center');
          put(s3, r, 4, row.id, 'text'); put(s3, r, 5, row.team, 'center'); put(s3, r, 6, row.type, 'center');
          put(s3, r, 7, row.uploaded, 'center'); put(s3, r, 8, row.required, 'center'); put(s3, r, 9, row.kulang, row.kulang ? 'bad' : 'center');
          put(s3, r, 10, row.missing.join(', '), 'wrap'); put(s3, r, 11, row.status, STATUS_STYLE[row.status]); put(s3, r, 12, row.returned, 'center'); put(s3, r, 13, row.complied, 'center'); put(s3, r, 14, row.remarks, 'wrap');
        });
        s3.cols = [4, 16, 28, 22, 20, 12, 12, 10, 10, 9, 44, 17, 22, 22, 40];
        s3.autofilter = { r1: HEAD, c1: 0, r2: FIRST + g.other.length - 1, c2: 14 };
        out.push(s3);
      }
    });

    // ---- SUMMARY (new installs only) ----
    titles(summary, 'QA VALIDATION REPORT — SUMMARY', 'New install / SLI · Date completed: ' + span,
      'Bilang ng new install bawat contractor. Hindi kasama rito ang SLR tickets (' + rep.slr + ') at ang Transfer / IPTV (' + rep.other + '); may sarili silang sheet.', 9);
    ['#', 'CONTRACTOR', 'TOTAL JO', 'KUMPLETO ANG PHOTOS', 'MAY KULANG', '% KUMPLETO', 'COMPLIANCE', 'NON COMPLIANCE', 'PENDING'].forEach(function (h, i) { put(summary, 4, i, h, 'head'); });
    summary.rowHeights[4] = 30;
    var tot = [0, 0, 0, 0, 0, 0];
    withInstall.forEach(function (g, i) {
      var r = 5 + i, n = g.install.length, full = g.install.filter(function (x) { return !x.kulang; }).length;
      var st = function (s) { return g.install.filter(function (x) { return x.status === s; }).length; };
      var vals = [n, full, n - full, st('COMPLIANCE'), st('NON COMPLIANCE'), st('PENDING')];
      vals.forEach(function (v, k) { tot[k] += v; });
      put(summary, r, 0, i + 1, 'center'); put(summary, r, 1, g.sheet, 'bold'); put(summary, r, 2, n, 'center'); put(summary, r, 3, full, 'center'); put(summary, r, 4, n - full, 'center');
      put(summary, r, 5, n ? full / n : 0, 'pct'); put(summary, r, 6, vals[3], 'center'); put(summary, r, 7, vals[4], 'center'); put(summary, r, 8, vals[5], 'center');
    });
    var tr = 5 + withInstall.length;
    put(summary, tr, 0, '', 'total'); put(summary, tr, 1, 'LAHAT', 'total_l'); put(summary, tr, 2, tot[0], 'total'); put(summary, tr, 3, tot[1], 'total'); put(summary, tr, 4, tot[2], 'total');
    put(summary, tr, 5, tot[0] ? tot[1] / tot[0] : 0, 'total_pct'); put(summary, tr, 6, tot[3], 'total'); put(summary, tr, 7, tot[4], 'total'); put(summary, tr, 8, tot[5], 'total');
    var t2 = tr + 3;
    put(summary, t2 - 1, 0, 'ILANG JO ANG WALANG PHOTO, BAWAT REQUIREMENT', 'section');
    summary.merges.push({ r1: t2 - 1, c1: 0, r2: t2 - 1, c2: 8 });
    ['#', 'REQUIREMENT'].concat(withInstall.map(function (g) { return g.sheet; }), ['LAHAT']).forEach(function (h, i) { put(summary, t2, i, h, 'head'); });
    summary.rowHeights[t2] = 30;
    CHECKLIST.forEach(function (l, k) {
      var r = t2 + 1 + k, sum = 0;
      put(summary, r, 0, k + 1, 'center'); put(summary, r, 1, l, 'text');
      withInstall.forEach(function (g, i) { var n = g.install.filter(function (x) { return x.marks[k] === NO; }).length; sum += n; put(summary, r, 2 + i, n, n ? 'bad' : 'zero'); });
      put(summary, r, 2 + withInstall.length, sum, 'total');
    });
    summary.cols = [5, 62].concat(new Array(Math.max(7, withInstall.length + 1)).fill(17));
    return out;
  }

  // ---- named styles → xlsx-js-style cell styles (same look as the sample the owner saw) ----
  var GREEN = '0F3D2E', LINE = { style: 'thin', color: { rgb: 'C9D3CF' } }, BOX = { top: LINE, bottom: LINE, left: LINE, right: LINE };
  function font(o) { var f = { name: 'Arial', sz: 10 }; for (var k in (o || {})) f[k] = o[k]; return f; }
  function fill(rgb) { return { patternType: 'solid', fgColor: { rgb: rgb } }; }
  var MID = { horizontal: 'center', vertical: 'center' }, LEFT = { horizontal: 'left', vertical: 'center' };
  var STYLES = {
    title: { font: font({ sz: 14, bold: true, color: { rgb: GREEN } }), alignment: LEFT },
    sub: { font: font({ color: { rgb: '586965' } }), alignment: LEFT },
    legend: { font: font({ italic: true, color: { rgb: '586965' } }), alignment: LEFT },
    section: { font: font({ sz: 11, bold: true, color: { rgb: GREEN } }), alignment: LEFT },
    head: { font: font({ sz: 9, bold: true, color: { rgb: 'FFFFFF' } }), fill: fill(GREEN), border: BOX, alignment: { horizontal: 'center', vertical: 'center', wrapText: true } },
    headrot: { font: font({ sz: 8, bold: true, color: { rgb: 'FFFFFF' } }), fill: fill(GREEN), border: BOX, alignment: { horizontal: 'center', vertical: 'bottom', wrapText: true, textRotation: 90 } },
    cell: { font: font(), border: BOX, alignment: LEFT },
    text: { font: font(), border: BOX, alignment: LEFT, numFmt: '@' },
    center: { font: font(), border: BOX, alignment: MID },
    bold: { font: font({ bold: true }), border: BOX, alignment: LEFT },
    wrap: { font: font({ sz: 9 }), border: BOX, alignment: { horizontal: 'left', vertical: 'center', wrapText: true } },
    yes: { font: font({ bold: true, color: { rgb: '1B6B3A' } }), fill: fill('E3F4EA'), border: BOX, alignment: MID },
    no: { font: font({ bold: true, color: { rgb: 'B23A26' } }), fill: fill('FDE8E4'), border: BOX, alignment: MID },
    na: { font: font({ sz: 8, color: { rgb: '8A9894' } }), fill: fill('F3F5F4'), border: BOX, alignment: MID },
    bad: { font: font({ bold: true, color: { rgb: 'B23A26' } }), border: BOX, alignment: MID },
    zero: { font: font({ color: { rgb: '8A9894' } }), border: BOX, alignment: MID },
    pct: { font: font(), border: BOX, alignment: MID, numFmt: '0%' },
    total: { font: font({ bold: true }), fill: fill('EEF3F1'), border: BOX, alignment: MID },
    total_l: { font: font({ bold: true }), fill: fill('EEF3F1'), border: BOX, alignment: LEFT },
    total_pct: { font: font({ bold: true }), fill: fill('EEF3F1'), border: BOX, alignment: MID, numFmt: '0%' },
    st_ok: { font: font({ bold: true, color: { rgb: '1B6B3A' } }), fill: fill('E3F4EA'), border: BOX, alignment: MID },
    st_no: { font: font({ bold: true, color: { rgb: 'B23A26' } }), fill: fill('FDE8E4'), border: BOX, alignment: MID },
    st_pend: { font: font({ bold: true, color: { rgb: '8A6100' } }), fill: fill('FFF4D6'), border: BOX, alignment: MID }
  };
  function colName(c) { var s = ''; for (c = c + 1; c > 0; c = Math.floor((c - 1) / 26)) s = String.fromCharCode(65 + (c - 1) % 26) + s; return s; }
  function addr(r, c) { return colName(c) + (r + 1); }

  // Sheet descriptions → a workbook object for XLSX.write (xlsx-js-style). Text stays text (an account number is never a number).
  function toWorkbook(sheets) {
    var wb = { SheetNames: [], Sheets: {} };
    sheets.forEach(function (s) {
      var ws = {}, maxR = 0, maxC = 0;
      s.cells.forEach(function (row, r) {
        (row || []).forEach(function (cell, c) {
          if (!cell) return;
          var num = typeof cell.v === 'number';
          ws[addr(r, c)] = { t: num ? 'n' : 's', v: num ? cell.v : String(cell.v == null ? '' : cell.v), s: STYLES[cell.s] || STYLES.cell };
          var st = STYLES[cell.s]; if (num && st && st.numFmt && st.numFmt !== '@') ws[addr(r, c)].z = st.numFmt;
          if (r > maxR) maxR = r; if (c > maxC) maxC = c;
        });
      });
      (s.merges || []).forEach(function (m) { if (m.c2 > maxC) maxC = m.c2; if (m.r2 > maxR) maxR = m.r2; });
      ws['!ref'] = 'A1:' + addr(maxR, maxC);
      ws['!merges'] = (s.merges || []).map(function (m) { return { s: { r: m.r1, c: m.c1 }, e: { r: m.r2, c: m.c2 } }; });
      ws['!cols'] = (s.cols || []).map(function (w) { return { wch: w }; });
      var rows = []; Object.keys(s.rowHeights || {}).forEach(function (r) { rows[Number(r)] = { hpt: s.rowHeights[r] }; });
      rows[0] = rows[0] || { hpt: 22 }; ws['!rows'] = rows;
      if (s.autofilter && s.autofilter.r2 >= s.autofilter.r1) ws['!autofilter'] = { ref: addr(s.autofilter.r1, s.autofilter.c1) + ':' + addr(s.autofilter.r2, s.autofilter.c2) };
      wb.SheetNames.push(s.name); wb.Sheets[s.name] = ws;
    });
    return wb;
  }

  // PostgREST filter for the QA Validation list over a Manila date range — the SAME rule as the page's one-day list (app.js
  // completedQuery): completed in the range, or returned to the team (backjob) and not yet re-completed; soft-deleted JOs are left out.
  var COLUMNS = 'id,org_id,team,load_type,load_date,status,validated,validated_at,qa_returned_at,qa_return_resolved_at,qa_return_remarks,qa_returned_by,completed_at,updated_at,ibass_acct_no,subscriber,first_name,middle_name,last_name';
  function rangeQuery(from, to) {
    var s = (from + 'T00:00:00+08:00').replace('+', '%2B'), e = (to + 'T23:59:59.999+08:00').replace('+', '%2B');
    var day = 'or(and(completed_at.gte.' + s + ',completed_at.lte.' + e + '),and(completed_at.is.null,updated_at.gte.' + s + ',updated_at.lte.' + e + '))';
    var state = 'or(status.eq.completed,and(status.eq.in-progress,qa_returned_at.not.is.null,qa_return_resolved_at.is.null))';
    return 'and=(' + day + ',' + state + ')&deleted_at=is.null&select=' + COLUMNS + '&order=id.asc';
  }
  function fileName(from, to) { return 'AHBA_QA_Validation_Report_' + (from === to ? from : from + '_to_' + to) + '.xlsx'; }

  return { CHECKLIST: CHECKLIST, V1: V1, V2: V2, BY_TYPE: BY_TYPE, MAX_DAYS: MAX_DAYS, YES: YES, NO: NO, NA: NA, STYLES: STYLES, COLUMNS: COLUMNS,
    canon: canon, labelsFor: labelsFor, kindOf: kindOf, statusOf: statusOf, rangeError: rangeError, sheetName: sheetName, build: build, toSheets: toSheets,
    toWorkbook: toWorkbook, rangeQuery: rangeQuery, fileName: fileName };
});
