// AHBA Console — QA loads on the Dashboard (owner 2026-12-22). DOM only; every rule lives in qa-team-dispatch.js.
// The SLI Dispatcher sees the same "For dispatch" queue as QA Audit → Dispatch and drags a QA load onto an AHBA team row.
// app.js owns the Dashboard: it calls sync() at the top of renderTimeline, trackExtra() per team row, and wire() after the grid is drawn.
(function (root) {
  'use strict';
  function create(o) {
    var T = root.QaTeamDispatch, api = o.api, MAX = 150;
    var $ = function (s) { return document.querySelector(s); }, $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
    var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
    var S = { mode: 'jo', f: { district: '', barangay: '', contractor: '', aging: '', kind: '', q: '' }, sort: 'oldest', queue: [], board: [], total: 0,
      date: '', at: 0, qAt: 0, cAt: 0, busy: false, again: null, sel: {}, drag: null, err: '' };

    function isQa() { return S.mode === 'qa'; }
    function byId(id) { return S.queue.concat(S.board).filter(function (a) { return a.id === id; })[0] || null; }
    function rowsOf(code) { var c = String(code).toUpperCase(); return S.board.filter(function (a) { return String(a.assigned_to || '').toUpperCase() === c; }); }
    function onTeams() { var codes = (o.teams() || []).map(function (t) { return String(t.code).toUpperCase(); }); return S.board.filter(function (a) { return codes.indexOf(String(a.assigned_to || '').toUpperCase()) >= 0; }); }
    function sig() { return JSON.stringify([S.total, S.date, S.err, S.queue.map(function (a) { return a.id; }).join(), S.board.map(function (a) { return [a.id, a.assigned_to, a.status, a.scheduled_time, a.team_travel_at, a.team_arrived_at]; })]); }
    function visible() { var t = o.today(); return T.sortRows(T.filter(S.queue, S.f, t), S.sort, t); }

    // The day's assigned audits refresh every 60 s; the full queue only while "QA loads" is showing (every 120 s) — in "JO loads"
    // mode a one-row count request feeds the badge. Re-renders the Dashboard ONLY when something changed (no render loop).
    function sync(date, force) {
      if (S.busy) { if (force) S.again = date; return; }
      var now = Date.now();
      var needBoard = force || date !== S.date || now - S.at > 60000, needQueue = isQa() && (force || !S.qAt || now - S.qAt > 120000), needCount = !isQa() && (force || !S.cAt || now - S.cAt > 120000);
      if (!needBoard && !needQueue && !needCount) return;
      S.busy = true;
      Promise.all([needBoard ? api.teamBoard(date) : null, needQueue ? api.queuedAudits() : null, needCount ? api.listAudits({ status: ['queued'], pageSize: 1 }) : null]).then(function (r) {
        var before = sig();
        if (r[0]) { S.board = r[0]; S.date = date; S.at = Date.now(); }
        if (r[1]) { S.queue = r[1]; S.total = r[1].length; S.qAt = Date.now(); }
        if (r[2]) { S.total = r[2].total; S.cAt = Date.now(); }
        S.err = ''; done(before);
      }, function (e) { var before = sig(); S.date = date; S.at = S.qAt = S.cAt = Date.now(); S.err = (e && e.message) || String(e); done(before); });
    }
    function done(before) { S.busy = false; var again = S.again; S.again = null; if (sig() !== before) o.rerender(); if (again) sync(again, true); }

    // ---------- the panel ----------
    function paintToggle() {
      var m = $('#tlLoadMode'); if (!m) return; m.hidden = false;
      $$('#tlLoadMode [data-qdmode]').forEach(function (b) { b.classList.toggle('on', b.dataset.qdmode === S.mode); b.onclick = function () { if (S.mode === b.dataset.qdmode) return; S.mode = b.dataset.qdmode; S.sel = {}; hideTip(); o.rerender(); }; });
      var c = $('#tlQaCount'); if (c) c.textContent = S.total;
    }
    function opt(v, label, n, cur) { return '<option value="' + esc(v) + '"' + (String(cur) === String(v) ? ' selected' : '') + '>' + esc(label) + (n == null ? '' : ' (' + n + ')') + '</option>'; }
    function paintBar() {
      var bar = $('#tlQaBar'); if (!bar) return; bar.hidden = !isQa(); if (!isQa()) return;
      var fc = T.facets(S.queue, S.f, o.today()), f = S.f, byName = function (a, b) { return a.localeCompare(b); };
      function sel(key, all, labelOf, order) {
        var m = fc[key], keys = Object.keys(m).sort(order || function (a, b) { return m[b] - m[a] || a.localeCompare(b); });
        if (f[key] && keys.indexOf(f[key]) < 0) keys.unshift(f[key]);
        return '<select class="qd-sel" data-qdf="' + key + '">' + opt('', all, null, f[key]) + keys.map(function (k) { return opt(k, labelOf(k), m[k] || 0, f[key]); }).join('') + '</select>';
      }
      bar.innerHTML = '<span class="qd-lab">QA filter</span>' +
        sel('district', 'All districts', function (k) { return k === '__none' ? 'No district' : 'District ' + k; }, byName) +
        sel('barangay', 'All barangays', function (k) { return k === '__none' ? '(no barangay)' : k; }) +
        sel('contractor', 'All contractors', function (k) { return k === '__none' ? '(no contractor)' : k; }) +
        sel('aging', 'Any age', function (k) { return k === '__none' ? 'No close date' : k + ' days since close'; }, byName) +
        sel('kind', 'Subcon + in-house', function (k) { return k === 'inhouse' ? 'In-house' : k === 'subcon' ? 'Subcon' : 'Unknown'; }) +
        '<input class="qd-q" id="qdQ" type="search" placeholder="Search name / address / JO / account" value="' + esc(f.q) + '">' +
        '<select class="qd-sel" id="qdSort">' + opt('oldest', 'Oldest first', null, S.sort) + opt('barangay', 'By barangay', null, S.sort) + opt('contractor', 'By contractor', null, S.sort) + '</select>' +
        '<button type="button" class="qd-btn" id="qdClear">Clear</button><button type="button" class="qd-btn" id="qdRefresh">Refresh</button>';
      $$('#tlQaBar [data-qdf]').forEach(function (s) { s.onchange = function () { S.f[s.dataset.qdf] = s.value; if (s.dataset.qdf === 'district') S.f.barangay = ''; paintBar(); paintChips(); }; });
      $('#qdQ').oninput = function () { S.f.q = $('#qdQ').value; paintChips(); };      // chips only — repainting the bar would drop the focus
      $('#qdSort').onchange = function () { S.sort = $('#qdSort').value; paintChips(); };
      $('#qdClear').onclick = function () { S.f = { district: '', barangay: '', contractor: '', aging: '', kind: '', q: '' }; S.sel = {}; paintBar(); paintChips(); };
      $('#qdRefresh').onclick = function () { sync(S.date || o.today(), true); };
    }
    function chip(a, today) {
      var d = T.ageDays(a, today), can = o.canEdit();
      return '<span class="tl-chip qd-chip' + (S.sel[a.id] ? ' qd-on' : '') + '"' + (can ? ' draggable="true"' : '') + ' data-qdchip="' + esc(a.id) + '" data-qdtip="' + esc(a.id) + '">' +
        (can ? '<input type="checkbox" class="qd-ck" data-qdck="' + esc(a.id) + '"' + (S.sel[a.id] ? ' checked' : '') + '>' : '') +
        '<span class="qd-tag">QA</span><span class="qd-body"><b>' + esc(a.subscriber || '—') + '</b><small>' + esc((a.barangay || 'no barangay') + ' · ' + (a.contractor_name || '—')) +
        ' · <span class="' + (d != null && d > 14 ? 'qd-old' : '') + '">' + (d == null ? '—' : d + ' d') + '</span></small></span></span>';
    }
    function paintChips() {
      var bl = $('#tlBacklog'); if (!bl || !isQa()) return;
      var rows = visible(), today = o.today(), nSel = Object.keys(S.sel).length, can = o.canEdit();
      bl.innerHTML = (S.err ? '<div class="qd-note qd-err">Could not load the QA queue: ' + esc(S.err) + '</div>' : '') +
        '<div class="qd-note"><b>' + rows.length + '</b> of ' + S.queue.length + ' QA loads waiting' + (rows.length > MAX ? ' · showing the first ' + MAX + ' — narrow the filter' : '') +
        (can && rows.length ? ' · <button type="button" class="qd-link" id="qdAll">Select all shown</button>' : '') +
        (can && nSel ? ' · <b>' + nSel + '</b> selected — drag one of them onto a team · <button type="button" class="qd-link" id="qdNone">Clear selection</button>' : '') + '</div>' +
        (rows.length ? rows.slice(0, MAX).map(function (a) { return chip(a, today); }).join('') : '<span class="qd-note">No QA load matches the filter.</span>');
      $$('#tlBacklog [data-qdchip]').forEach(function (c) {
        c.onclick = function (e) { if (e.target.closest('[data-qdck]')) return; openInfo(c.dataset.qdchip); };
        c.ondragstart = function (e) {
          hideTip(); var id = c.dataset.qdchip;
          S.drag = { ids: S.sel[id] ? visible().filter(function (a) { return S.sel[a.id]; }).map(function (a) { return a.id; }) : [id], from: 'queue' };
          try { e.dataTransfer.setData('text/plain', 'qa:' + id); } catch (x) {}
        };
        c.ondragend = function () { S.drag = null; };
      });
      $$('#tlBacklog [data-qdck]').forEach(function (k) { k.onchange = function () { if (k.checked) S.sel[k.dataset.qdck] = 1; else delete S.sel[k.dataset.qdck]; paintChips(); }; });
      var all = $('#qdAll'); if (all) all.onclick = function () { rows.slice(0, MAX).forEach(function (a) { S.sel[a.id] = 1; }); paintChips(); };
      var none = $('#qdNone'); if (none) none.onclick = function () { S.sel = {}; paintChips(); };
    }
    function paintCounts() {
      var el = $('#tlQaCounts'); if (!el) return; var rows = onTeams(); el.hidden = !(isQa() || rows.length); if (el.hidden) return;
      var n = function (st) { return rows.filter(function (a) { return st.indexOf(T.stage(a)) >= 0; }).length; };
      el.innerHTML = '<span class="tl-count" style="background:#fce7f4;color:#8f2066;border:1px solid #f0b3d9"><b>' + rows.length + '</b>QA loads on teams · ' + esc(S.date) + '</span>' +
        [['#fce7f4', '#8f2066', '#f0b3d9', n(['assigned']), 'Not started'], ['#f8c9e6', '#751a52', '#e793c7', n(['en-route', 'on-site', 'in-progress']), 'On the way / inspecting'],
          ['#e7f7ef', '#11825f', '#c4ecd9', n(['done']), 'Done'], ['#fff', '#56655f', '#d4dcd5', S.total, 'Waiting (queue)']]
          .map(function (d) { return '<span class="tl-count" style="background:' + d[0] + ';color:' + d[1] + ';border:1px solid ' + d[2] + '"><b>' + d[3] + '</b>' + d[4] + '</span>'; }).join('');
    }

    // ---------- QA blocks on a team row: a second band under the JO blocks, so the two never cover each other ----------
    function trackExtra(code) {
      var list = rowsOf(code); if (!list.length) return { html: '', height: 0 };
      var bl = T.blocks(list, o.axis), maxRow = bl.reduce(function (m, x) { return Math.max(m, x.row); }, 0), can = o.canEdit();
      return { height: 42 + (maxRow + 1) * 24 + 4, html: bl.map(function (x) {
        var a = x.a, st = T.stage(a);
        return '<div class="qd-block qd-' + st + '"' + (can && a.status === 'assigned' ? ' draggable="true"' : '') + ' data-qdblock="' + esc(a.id) + '" data-qdtip="' + esc(a.id) + '" style="left:' + (x.left == null ? 0 : x.left) + '%;width:' +
          (x.width == null ? 100 / o.axis.hours : x.width) + '%;top:' + (42 + x.row * 24) + 'px"><b>QA' + (st === 'done' ? ' ✓' : '') + '</b> ' + esc(a.subscriber || '') + '</div>';
      }).join('') };
    }

    // ---------- writes ----------
    function plain(msg) {
      if (/OWN_INSTALL/.test(msg)) return 'Not allowed: that team installed this JO. Give the QA load to another team.';
      if (/REINSPECTION/.test(msg)) return 'A re-inspection stays with a QA inspector.';
      if (/Not a QA inspector or an AHBA team/.test(msg)) return 'QA loads can only go to an AHBA team.';
      if (/QA Head only/.test(msg)) return 'Your account cannot dispatch QA loads.';
      return 'Failed: ' + msg;
    }
    // One selected load per hour starting at the dropped time, in the order shown.
    function assign(ids, team, hour) {
      if (!o.canEdit() || !ids.length || !team) return;
      var date = S.date || o.today(), i = 0, ok = 0, fails = [], last = o.axis.start + o.axis.hours - 1;
      (function next() {
        if (i >= ids.length) {
          S.sel = {};
          o.toast((ok ? ok + ' QA load' + (ok > 1 ? 's' : '') + ' → ' + team : '') + (ok && fails.length ? ' · ' : '') + (fails.length ? plain(fails[0]) + (fails.length > 1 ? ' (+' + (fails.length - 1) + ' more)' : '') : ''));
          if (ok) o.push(team, ok, date);
          return sync(date, true);
        }
        var id = ids[i], h = Math.min(last, hour + i); i++;
        api.scheduleAudit(id, { inspector: team, date: date, time: T.hourToTime(h) }).then(function () { ok++; }, function (e) { fails.push((e && e.message) || String(e)); }).then(next);
      })();
    }
    function unassign(ids) {
      if (!o.canEdit()) return;
      api.unassignAudits(ids).then(function (n) { o.toast(n ? 'Returned to the QA queue' : 'Nothing returned — that QA load is already finished'); sync(S.date || o.today(), true); },
        function (e) { o.toast(plain((e && e.message) || String(e))); });
    }

    // ---------- wiring (called by app.js after the grid is drawn and after its own drag-and-drop wiring) ----------
    function wrapDrop(el, handle) {
      var prev = el.ondrop; if (prev && prev._qd) prev = prev._prev;
      var fn = function (e) { if (!S.drag) { if (prev) prev.call(el, e); return; } e.preventDefault(); el.classList.remove('tl-over'); var d = S.drag; S.drag = null; handle(d, e); };
      fn._qd = true; fn._prev = prev; el.ondrop = fn;
    }
    function wire() {
      $$('#tlGrid [data-qdblock]').forEach(function (b) {
        b.onclick = function (e) { e.stopPropagation(); openInfo(b.dataset.qdblock); };
        b.ondragstart = function (e) { e.stopPropagation(); hideTip(); S.drag = { ids: [b.dataset.qdblock], from: 'team' }; try { e.dataTransfer.setData('text/plain', 'qa:' + b.dataset.qdblock); } catch (x) {} };
        b.ondragend = function () { S.drag = null; };
      });
      $$('#tlGrid .tl-track').forEach(function (tr) {
        wrapDrop(tr, function (d, e) {
          var r = tr.getBoundingClientRect(), x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
          assign(d.ids, tr.dataset.tlteam, Math.min(o.axis.start + o.axis.hours - 1, Math.round((o.axis.start + x * o.axis.hours) * 2) / 2));
        });
      });
      var bl = $('#tlBacklog'); if (bl) wrapDrop(bl, function (d) { if (d.from === 'team') unassign(d.ids); });
      $$('[data-qdjo][title]').forEach(function (el) { el.removeAttribute('title'); });   // the pop-up replaces the browser tooltip
      paintToggle(); paintBar(); paintChips(); paintCounts();
    }

    // ---------- hover pop-up + click dialog (owner 2026-12-22: full details of the load) ----------
    var tipEl = null, tipT = null;
    function details(el) {
      if (el.dataset.qdtip) { var a = byId(el.dataset.qdtip); return a ? { qa: true, title: 'QA INSPECTION · ' + a.id, rows: T.tipRows(a, o.today()) } : null; }
      return o.jobRows ? o.jobRows(el.dataset.qdjo) : null;
    }
    function table(d) { return '<div class="qd-tip-h' + (d.qa ? '' : ' qd-jo') + '">' + esc(d.title) + '</div><table>' + d.rows.map(function (r) { return '<tr><th>' + esc(r[0]) + '</th><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</table>'; }
    function hideTip() { clearTimeout(tipT); if (tipEl) tipEl.style.display = 'none'; }
    function showTip(el) {
      var d = details(el); if (!d) return;
      if (!tipEl) { tipEl = document.createElement('div'); tipEl.className = 'qd-tip'; document.body.appendChild(tipEl); }
      tipEl.innerHTML = table(d); tipEl.style.display = 'block';
      var r = el.getBoundingClientRect(), w = tipEl.offsetWidth, h = tipEl.offsetHeight, vw = window.innerWidth, vh = window.innerHeight;
      var left = Math.max(8, Math.min(vw - w - 8, r.left)), top = r.bottom + 8;                      // below the load,
      if (top + h > vh - 8) top = r.top - h - 8;                                                     // else above it,
      if (top < 8) { top = Math.max(8, Math.min(vh - h - 8, r.top)); left = r.right + 8 + w <= vw - 8 ? r.right + 8 : Math.max(8, r.left - w - 8); }   // else beside it
      tipEl.style.left = left + 'px'; tipEl.style.top = top + 'px';
    }
    function tipTarget(e) { return e.target && e.target.closest ? e.target.closest('[data-qdtip],[data-qdjo]') : null; }
    document.addEventListener('mouseover', function (e) { var el = tipTarget(e); if (!el) return; clearTimeout(tipT); tipT = setTimeout(function () { if (!S.drag && document.body.contains(el)) showTip(el); }, 200); });
    document.addEventListener('mouseout', function (e) { var el = tipTarget(e); if (el && !(e.relatedTarget && el.contains(e.relatedTarget))) hideTip(); });
    document.addEventListener('scroll', hideTip, true); document.addEventListener('mousedown', hideTip, true); // A drag that starts anywhere else (a JO chip, a JO block) must never be mistaken for a QA drag left over from an interrupted one.
    document.addEventListener('dragstart', function (e) { hideTip(); if (!(e.target && e.target.closest && e.target.closest('[data-qdchip],[data-qdblock]'))) S.drag = null; }, true);
    function openInfo(id) {
      var a = byId(id); if (!a) return; hideTip();
      var dlg = document.createElement('dialog'); dlg.className = 'qd-dlg';
      dlg.innerHTML = table({ qa: true, title: 'QA INSPECTION · ' + a.id, rows: T.tipRows(a, o.today()) }) + '<div class="qd-dlg-foot"><button type="button" class="qd-btn">Close</button></div>';
      document.body.appendChild(dlg); dlg.querySelector('button').onclick = function () { dlg.close(); }; dlg.onclose = function () { dlg.remove(); }; dlg.showModal();
    }

    return { isQa: isQa, sync: sync, trackExtra: trackExtra, wire: wire };
  }
  root.ConsoleQaDispatch = { create: create };
})(typeof self !== 'undefined' ? self : this);
