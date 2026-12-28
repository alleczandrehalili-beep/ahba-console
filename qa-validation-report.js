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

  // ---- JO info columns (owner 2026-12-28: JO no., mobile no., complete address, NAP code, package, modem serial, reel start /
  // end / number, QA upload status). Three sources, each read once for the whole range by app.js:
  //   jobs row  → JO no., mobile no., address, package, upload mark
  //   WIMS      → modem serial + FOC reel, from the team's FILED material declaration (qa.validation_wims_export, as the ZIP sheet)
  //   port read → NAP code = the stencil the team typed in the port reading at close-out (live since 2026-12-22)
  // "Port assigned" is not here: no part of the system records which port the subscriber was given.
  var NOT_LOADED = 'NOT LOADED', UPLOADED = 'UPLOADED', NOT_UPLOADED = 'NOT YET UPLOADED';
  function has(v) { return v !== undefined && v !== null && String(v).trim() !== ''; }
  function uniq(list) { var seen = {}, out = []; list.forEach(function (v) { if (!has(v)) return; v = String(v).trim(); if (!seen[v]) { seen[v] = true; out.push(v); } }); return out; }
  function addressOf(job) {
    if (has(job.address)) return String(job.address).replace(/\s+/g, ' ').trim();      // the encoded address already carries every part
    return uniq([job.house_no, job.street_name, job.village, job.brgy, job.city || job.area]).join(', ');
  }
  function mobileOf(job) { return uniq([job.primary_no, job.other_contact_no]).join(' / '); }
  // ev = one row of qa.validation_wims_export ({ receipts: [...] }); undefined = that JO has no WIMS evidence row.
  // Only a FILED declaration counts (not superseded, status completed). Two declarations on one JO are both shown, ' | ' between them.
  function wimsOf(ev) {
    var filed = ((ev && ev.receipts) || []).filter(function (r) { return r && !r.superseded_at && r.status === 'completed'; });
    var each = function (fn) { return uniq(filed.map(fn)).join(' | '); };
    var second = function (a, b) { return has(a) ? String(a).trim() + (has(b) ? ' · R2: ' + String(b).trim() : '') : (has(b) ? 'R2: ' + String(b).trim() : ''); };
    return {
      modem: each(function (r) { return uniq(((r.cpe || []).filter(function (c) { return c && c.category === 'modem'; }).map(function (c) { return c.serial; })).concat([r.modem_serial])).join(', '); }),
      reelStart: each(function (r) { return has(r.foc_start_m) ? String(r.foc_start_m) : ''; }),
      reelEnd: each(function (r) { return second(r.foc_end_m, r.foc2_end_m); }),
      reelNo: each(function (r) { return second(r.foc_reel_no, r.foc2_reel_no); })
    };
  }
  // PORT ASSIGNED (owner 2026-12-28) = the port the subscriber was connected to. The team picks it in the port reading at close-out
  // (ports[].assigned === true). np in ports[] is the box's POSITION in the stencil, so the real NP number comes from the stencil
  // ("NP6-7-8", box 2 → NP7). Readings from before that field: the "P#" the team typed after the NP in the stencil, when there is one.
  function npLabels(stencil) {
    var m = String(stencil == null ? '' : stencil).toUpperCase().match(/NP\s*(\d+(?:\s*-\s*\d+)*)/);
    return m ? m[1].split('-').map(function (x) { return x.trim(); }) : [];
  }
  function portAssignedOf(stencil, ports) {
    var labels = npLabels(stencil), hit = null;
    (Array.isArray(ports) ? ports : []).forEach(function (p) { if (!hit && p && p.assigned === true) hit = p; });
    if (hit) return 'NP' + (labels[hit.np - 1] || hit.np) + ' P' + hit.port;
    var m = String(stencil == null ? '' : stencil).toUpperCase().match(/NP\s*\d+(?:\s*-\s*\d+)*[\s,.\/-]*(?:PORT|P)\s*[-#.:]?\s*(\d{1,2})\s*$/);
    return m ? (labels.length === 1 ? 'NP' + labels[0] + ' ' : '') + 'P' + Number(m[1]) : '';
  }
  // null wims / ports = that source could not be read → the cells say so instead of looking empty
  function infoOf(job, wims, ports) {
    var w = wims ? wimsOf(wims[job.id]) : { modem: NOT_LOADED, reelStart: NOT_LOADED, reelEnd: NOT_LOADED, reelNo: NOT_LOADED };
    var p = ports ? ports[job.id] : null;
    return { jo: String(job.job_order_no == null ? '' : job.job_order_no), mobile: mobileOf(job), address: addressOf(job), plan: String(job.plan == null ? '' : job.plan),
      nap: ports ? (p && has(p.stencil) ? String(p.stencil).trim() : '') : NOT_LOADED,
      port: ports ? (p ? (typeof p.assigned === 'string' ? p.assigned : portAssignedOf(p.stencil, p.ports)) : '') : NOT_LOADED,
      modem: w.modem, reelStart: w.reelStart, reelEnd: w.reelEnd, reelNo: w.reelNo,
      upload: job.validated === true && has(job.qa_uploaded_at) ? UPLOADED : NOT_UPLOADED };
  }

  // opts: { jobs, photos: { jobId: [label, …] }, orgs: { orgId: { code, name } }, from, to,
  //         wims: { jobId: evidence } | null, ports: { jobId: { stencil } } | null }   (null / absent = not loaded)
  function build(opts) {
    opts = opts || {};
    var jobs = opts.jobs || [], photos = opts.photos || {}, orgs = opts.orgs || {}, wims = opts.wims || null, ports = opts.ports || null;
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
        required: labels.length, uploaded: labels.length - missing.length, kulang: missing.length, missing: missing, photos: list.length,
        info: infoOf(j, wims, ports) };
      if (kind === 'install') row.marks = CHECKLIST.map(function (l) { return !need[l] ? NA : (have[l] ? YES : NO); });
      groups[key][kind].push(row);
    });
    var list = order.map(function (k) { return groups[k]; }).sort(function (a, b) {
      if (a.gc !== b.gc) return a.gc ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    list.forEach(function (g) { ['install', 'slr', 'other'].forEach(function (k) { g[k].sort(function (a, b) { return a.sort.localeCompare(b.sort) || String(a.id).localeCompare(String(b.id)); }); }); });
    var count = function (k) { return list.reduce(function (n, g) { return n + g[k].length; }, 0); };
    return { from: opts.from || '', to: opts.to || '', contractors: list, jobs: jobs.length, installs: count('install'), slr: count('slr'), other: count('other'),
      wimsLoaded: !!wims, portsLoaded: !!ports };
  }

  function rangeText(rep) {
    var f = function (d) { var x = new Date(d + 'T00:00:00+08:00'); return isNaN(x) ? d : x.toLocaleDateString('en-US', { timeZone: 'Asia/Manila', month: 'short', day: 'numeric', year: 'numeric' }); };
    return rep.from === rep.to ? f(rep.from) : f(rep.from) + ' – ' + f(rep.to);
  }
  var STATUS_STYLE = { 'COMPLIANCE': 'st_ok', 'NON COMPLIANCE': 'st_no', 'PENDING': 'st_pend' };
  var MARK_STYLE = {}; MARK_STYLE[YES] = 'yes'; MARK_STYLE[NO] = 'no'; MARK_STYLE[NA] = 'na';
  var INFO_NOTE = '    ·    MODEM / REEL = galing sa WIMS declaration ng team    ·    NAP CODE = stencil na tinype ng team sa port reading (mula Dec 22, 2026)    ·    PORT ASSIGNED = port na pinili ng team sa close-out (mas lumang JO: ang "P#" na tinype sa stencil, kung mayroon)    ·    QA UPLOAD STATUS = ang check na "Uploaded" sa QA Validation';
  var LEGEND = YES + ' = may na-upload na photo sa requirement    ' + NO + ' = walang photo    ' + NA + ' = hindi kasama sa checklist ng JO na iyon (mas lumang checklist)    ·    DATE COMPLETED = unang completion ng JO (hindi nagbabago kahit ibalik ng QA)' + INFO_NOTE;
  var UPLOAD_STYLE = {}; UPLOAD_STYLE[UPLOADED] = 'st_ok'; UPLOAD_STYLE[NOT_UPLOADED] = 'st_pend';
  // The first 16 columns of every contractor sheet, in the order the owner listed them; idCol = 'WO NO.' or 'TICKET NO.'
  var LEAD_W = [4, 18, 16, 28, 16, 44, 22, 13, 20, 20, 11, 13, 16, 22, 20, 12], LEAD = LEAD_W.length;
  function leadHead(s, idCol) {
    ['#', 'JO NO.', 'ACCT NO', 'NAME', 'MOBILE NO.', 'COMPLETE ADDRESS', 'NAP CODE', 'PORT ASSIGNED', 'PACKAGE', 'MODEM SERIAL NO.', 'REEL START (M)', 'REEL END (M)', 'REEL NO.', 'DATE COMPLETED', idCol, 'TEAM']
      .forEach(function (h, i) { put(s, HEAD, i, h, 'head'); });
  }
  function leadRow(s, r, n, row) {
    var x = row.info;
    put(s, r, 0, n, 'center'); put(s, r, 1, x.jo, 'text'); put(s, r, 2, row.acct, 'text'); put(s, r, 3, row.name, 'text'); put(s, r, 4, x.mobile, 'text');
    put(s, r, 5, x.address, 'wrap'); put(s, r, 6, x.nap, 'text'); put(s, r, 7, x.port, 'ctext'); put(s, r, 8, x.plan, 'text'); put(s, r, 9, x.modem, 'text');
    put(s, r, 10, x.reelStart, 'ctext'); put(s, r, 11, x.reelEnd, 'ctext'); put(s, r, 12, x.reelNo, 'text');
    put(s, r, 13, row.completed, 'center'); put(s, r, 14, row.id, 'text'); put(s, r, 15, row.team, 'center');
  }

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
        var C1 = LEAD, CL = C1 + CHECKLIST.length - 1, s = sheet(sheetName(g.name, used)); g.sheet = s.name; withInstall.push(g);
        titles(s, 'QA VALIDATION REPORT — ' + g.title, 'New install / SLI · Date completed: ' + span, LEGEND, CL + 9);
        put(s, HEAD - 1, C1, 'PHOTO ATTACHMENT CHECKLIST', 'head'); for (var c = C1 + 1; c <= CL; c++) put(s, HEAD - 1, c, '', 'head');
        s.merges.push({ r1: HEAD - 1, c1: C1, r2: HEAD - 1, c2: CL });
        leadHead(s, 'WO NO.');
        CHECKLIST.forEach(function (l, i) { put(s, HEAD, C1 + i, (i < 9 ? '0' : '') + (i + 1) + '  ' + l, 'headrot'); });
        ['PHOTOS UPLOADED', 'REQUIRED', 'KULANG', 'STATUS', 'QA UPLOAD STATUS', 'DATE RETURNED (NON COMPLIANCE)', 'DATE OF COMPLIANCE', 'QA REMARKS'].forEach(function (h, i) { put(s, HEAD, CL + 1 + i, h, 'head'); });
        s.rowHeights[HEAD] = 215;
        g.install.forEach(function (row, i) {
          var r = FIRST + i;
          leadRow(s, r, i + 1, row);
          row.marks.forEach(function (m, k) { put(s, r, C1 + k, m, MARK_STYLE[m]); });
          put(s, r, CL + 1, row.uploaded, 'center'); put(s, r, CL + 2, row.required, 'center'); put(s, r, CL + 3, row.kulang, row.kulang ? 'bad' : 'center');
          put(s, r, CL + 4, row.status, STATUS_STYLE[row.status]); put(s, r, CL + 5, row.info.upload, UPLOAD_STYLE[row.info.upload]);
          put(s, r, CL + 6, row.returned, 'center'); put(s, r, CL + 7, row.complied, 'center'); put(s, r, CL + 8, row.remarks, 'wrap');
        });
        s.cols = LEAD_W.concat(CHECKLIST.map(function () { return 6.5; }), [10, 10, 9, 17, 20, 22, 22, 40]);
        s.autofilter = { r1: HEAD, c1: 0, r2: FIRST + g.install.length - 1, c2: CL + 8 };
        out.push(s);
      }
      if (g.slr.length) {
        var s2 = sheet(sheetName(g.name.slice(0, 25) + ' - SLR', used));
        titles(s2, 'QA VALIDATION REPORT — ' + g.title + ' · SLR TICKETS', 'SLR ticket · Date completed: ' + span,
          'Iisa lang ang required na photo ng SLR ticket: REPAIR PROOF.    ' + YES + ' = may na-upload    ' + NO + ' = wala' + INFO_NOTE, LEAD + 7);
        leadHead(s2, 'TICKET NO.');
        ['REPAIR PROOF', 'NO. OF PHOTOS', 'STATUS', 'QA UPLOAD STATUS', 'DATE RETURNED (NON COMPLIANCE)', 'DATE OF COMPLIANCE', 'QA REMARKS'].forEach(function (h, i) { put(s2, HEAD, LEAD + i, h, 'head'); });
        s2.rowHeights[HEAD] = 30;
        g.slr.forEach(function (row, i) {
          var r = FIRST + i, m = row.kulang ? NO : YES;
          leadRow(s2, r, i + 1, row);
          put(s2, r, LEAD, m, MARK_STYLE[m]); put(s2, r, LEAD + 1, row.photos, 'center');
          put(s2, r, LEAD + 2, row.status, STATUS_STYLE[row.status]); put(s2, r, LEAD + 3, row.info.upload, UPLOAD_STYLE[row.info.upload]);
          put(s2, r, LEAD + 4, row.returned, 'center'); put(s2, r, LEAD + 5, row.complied, 'center'); put(s2, r, LEAD + 6, row.remarks, 'wrap');
        });
        s2.cols = LEAD_W.concat([13, 13, 17, 20, 22, 22, 40]);
        s2.autofilter = { r1: HEAD, c1: 0, r2: FIRST + g.slr.length - 1, c2: LEAD + 6 };
        out.push(s2);
      }
      if (g.other.length) {
        var s3 = sheet(sheetName(g.name.slice(0, 17) + ' - TRANSFER IPTV', used));
        titles(s3, 'QA VALIDATION REPORT — ' + g.title + ' · TRANSFER / IPTV', 'Transfer / IPTV · Date completed: ' + span,
          'Tatlo lang ang required na photo ng Transfer at ng IPTV. Nakalista sa "MGA KULANG NA PHOTO" ang walang na-upload.' + INFO_NOTE, LEAD + 10);
        leadHead(s3, 'WO NO.');
        ['TYPE', 'PHOTOS UPLOADED', 'REQUIRED', 'KULANG', 'MGA KULANG NA PHOTO', 'STATUS', 'QA UPLOAD STATUS', 'DATE RETURNED (NON COMPLIANCE)', 'DATE OF COMPLIANCE', 'QA REMARKS'].forEach(function (h, i) { put(s3, HEAD, LEAD + i, h, 'head'); });
        s3.rowHeights[HEAD] = 30;
        g.other.forEach(function (row, i) {
          var r = FIRST + i;
          leadRow(s3, r, i + 1, row);
          put(s3, r, LEAD, row.type, 'center');
          put(s3, r, LEAD + 1, row.uploaded, 'center'); put(s3, r, LEAD + 2, row.required, 'center'); put(s3, r, LEAD + 3, row.kulang, row.kulang ? 'bad' : 'center');
          put(s3, r, LEAD + 4, row.missing.join(', '), 'wrap'); put(s3, r, LEAD + 5, row.status, STATUS_STYLE[row.status]); put(s3, r, LEAD + 6, row.info.upload, UPLOAD_STYLE[row.info.upload]);
          put(s3, r, LEAD + 7, row.returned, 'center'); put(s3, r, LEAD + 8, row.complied, 'center'); put(s3, r, LEAD + 9, row.remarks, 'wrap');
        });
        s3.cols = LEAD_W.concat([12, 10, 10, 9, 44, 17, 20, 22, 22, 40]);
        s3.autofilter = { r1: HEAD, c1: 0, r2: FIRST + g.other.length - 1, c2: LEAD + 9 };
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
    ctext: { font: font(), border: BOX, alignment: MID, numFmt: '@' },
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
  var COLUMNS = 'id,org_id,team,load_type,load_date,status,validated,validated_at,qa_returned_at,qa_return_resolved_at,qa_return_remarks,qa_returned_by,completed_at,updated_at,ibass_acct_no,subscriber,first_name,middle_name,last_name,job_order_no,primary_no,other_contact_no,address,house_no,street_name,village,brgy,city,area,plan,qa_uploaded_at';
  function rangeQuery(from, to) {
    var s = (from + 'T00:00:00+08:00').replace('+', '%2B'), e = (to + 'T23:59:59.999+08:00').replace('+', '%2B');
    var day = 'or(and(completed_at.gte.' + s + ',completed_at.lte.' + e + '),and(completed_at.is.null,updated_at.gte.' + s + ',updated_at.lte.' + e + '))';
    var state = 'or(status.eq.completed,and(status.eq.in-progress,qa_returned_at.not.is.null,qa_return_resolved_at.is.null))';
    return 'and=(' + day + ',' + state + ')&deleted_at=is.null&select=' + COLUMNS + '&order=id.asc';
  }
  function fileName(from, to) { return 'AHBA_QA_Validation_Report_' + (from === to ? from : from + '_to_' + to) + '.xlsx'; }

  return { CHECKLIST: CHECKLIST, V1: V1, V2: V2, BY_TYPE: BY_TYPE, MAX_DAYS: MAX_DAYS, YES: YES, NO: NO, NA: NA, STYLES: STYLES, COLUMNS: COLUMNS, LEAD: LEAD, NOT_LOADED: NOT_LOADED, UPLOADED: UPLOADED, NOT_UPLOADED: NOT_UPLOADED, wimsOf: wimsOf, portAssignedOf: portAssignedOf, npLabels: npLabels, infoOf: infoOf,
    canon: canon, labelsFor: labelsFor, kindOf: kindOf, statusOf: statusOf, rangeError: rangeError, sheetName: sheetName, build: build, toSheets: toSheets,
    toWorkbook: toWorkbook, rangeQuery: rangeQuery, fileName: fileName };
});
