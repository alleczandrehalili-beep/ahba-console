// console-job-photos.js — required photos when a JO is closed from the console (owner 2026-12-22):
// "lagyan mo ng rule sa pag-close/complete ng JO (SLI) kahit console ang gumawa. dapat requirement parin ang mga photo upon
// closing/completion ng load." The phone already refuses to complete a load with a missing photo; this gives the console the same rule,
// and the place to attach the photos. The same dialog lets a console user fix a JO that QA tagged Non Compliance and send it back to QA.
// Rules (applies / checklist / summary / canFinish) are pure and tested; create() is the dialog and only talks through the functions it is given.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./qa-validation-report.js'), require('./qa-noncompliance.js'));
  else root.ConsoleJobPhotos = factory(root.QaValidationReport, root.QaNonCompliance);
})(typeof self !== 'undefined' ? self : this, function (R, N) {
  // SLI = every JO that is not a repair (SLR): new install, Transfer, IPTV, Migration. The checklist is the one of the JO's own type.
  function applies(job) { return !!job && N.typeOf(job.load_type) !== 'slr'; }

  // photos: [{ path, label }] in upload order → one entry per required photo, in checklist order.
  function checklist(job, photos) {
    var by = {};
    (photos || []).forEach(function (p) { var k = R.canon(p && p.label); if (!k) return; (by[k] = by[k] || []).push(p); });
    return R.labelsFor(job).map(function (l) { var list = by[R.canon(l)] || []; return { label: l, photos: list, ok: list.length > 0 }; });
  }
  function summary(items) {
    var missing = (items || []).filter(function (i) { return !i.ok; }).map(function (i) { return i.label; });
    return { required: (items || []).length, done: (items || []).length - missing.length, missing: missing };
  }
  // complete: every required photo is there. resubmit (a JO QA returned): the same, and something must have changed in this sitting —
  // sending it back to QA untouched fixes nothing.
  function canFinish(mode, sum, changed) {
    if (!sum || sum.missing.length) return false;
    return mode !== 'resubmit' || changed > 0;
  }

  function create(o) {
    var esc = o.esc, st = null, dlg = null, file = null;
    function el() {
      if (dlg) return dlg;
      dlg = document.createElement('dialog'); dlg.className = 'jp-dlg';
      file = document.createElement('input'); file.type = 'file'; file.accept = 'image/*'; file.style.display = 'none';
      document.body.appendChild(dlg); document.body.appendChild(file);
      dlg.addEventListener('cancel', function (e) { if (st && st.busy) e.preventDefault(); });
      dlg.addEventListener('close', function () { st = null; });
      dlg.addEventListener('click', onClick);
      file.addEventListener('change', onFile);
      return dlg;
    }
    function items() { return checklist(st.job, st.photos); }
    function paint() {
      if (!st) return;
      var j = st.job, its = st.loading ? [] : items(), sum = summary(its), pct = sum.required ? Math.round(sum.done * 100 / sum.required) : 0;
      var returned = !!(j.qa_returned_at && !j.qa_return_resolved_at);
      var head = '<div class="jp-head"><div><h3>Required photos</h3><p>' + esc(j.id) + (j.subscriber ? ' · ' + esc(j.subscriber) : '') + ' · ' + esc(j.load_type || 'SLI') + (j.team ? ' · ' + esc(j.team) : ' · no team (closed from the console)') + '</p></div><button type="button" class="jp-x" data-jpclose aria-label="Close">×</button></div>';
      var note = returned ? '<div class="jp-note ret"><b>QA · Non Compliance</b> ' + esc(j.qa_return_remarks || '') + '<span>' + esc([j.qa_returned_by ? 'by ' + j.qa_returned_by : '', o.when ? o.when(j.qa_returned_at) : ''].filter(Boolean).join(' · ')) + '</span></div>' : '';
      var body;
      if (st.loading) body = '<div class="jp-empty">Loading the photos of this JO…</div>';
      else if (st.error) body = '<div class="jp-empty err">' + esc(st.error) + '</div>';
      else {
        var gate = sum.missing.length
          ? '<div class="jp-note stop"><b>' + (st.mode === 'resubmit' ? 'Cannot be re-submitted yet' : 'This JO cannot be marked Completed yet') + '</b> ' + sum.missing.length + ' required photo' + (sum.missing.length === 1 ? ' is' : 's are') + ' missing. Attach ' + (sum.missing.length === 1 ? 'it' : 'them') + ' below.</div>'
          : (st.mode === 'resubmit' && !st.changed ? '<div class="jp-note info"><b>All ' + sum.required + ' photos are attached.</b> Replace the photo QA pointed out, then re-submit.</div>'
            : '<div class="jp-note ok"><b>Complete.</b> All ' + sum.required + ' required photos are attached.</div>');
        body = gate + '<div class="jp-bar"><div class="jp-meter"><i style="width:' + pct + '%"></i></div><b>' + sum.done + ' / ' + sum.required + '</b><span>' + (sum.missing.length ? sum.missing.length + ' missing' : 'complete') + '</span></div>'
          + '<div class="jp-grid">' + its.map(function (it, i) {
            var last = it.photos[it.photos.length - 1], up = st.busy === i;
            return '<div class="jp-card ' + (it.ok ? 'ok' : 'miss') + '">'
              + (last ? '<button type="button" class="jp-thumb" data-jpview="' + i + '" title="View"><img loading="lazy" alt="" src="' + esc(o.photoUrl(last.path)) + '"></button>' : '<div class="jp-thumb none">' + (up ? '…' : '+') + '</div>')
              + '<div class="jp-lab"><em>' + (i + 1) + '</em>' + esc(it.label) + '</div>'
              + '<div class="jp-act"><span class="' + (it.ok ? 'y' : 'n') + '">' + (up ? 'Uploading…' : it.ok ? '✓ Attached' + (it.photos.length > 1 ? ' (' + it.photos.length + ')' : '') : '✕ Missing') + '</span>'
              + '<button type="button" class="jp-up" data-jpup="' + i + '"' + (st.busy != null ? ' disabled' : '') + '>' + (it.ok ? 'Replace' : 'Attach photo') + '</button></div></div>';
          }).join('') + '</div>';
      }
      var ready = !st.loading && !st.error && canFinish(st.mode, sum, st.changed) && st.busy == null && !st.finishing;
      var foot = '<div class="jp-foot"><span class="jp-msg">' + esc(st.msg || 'Photos attached here are saved on the JO right away, under your name.') + '</span>'
        + '<button type="button" class="jp-btn" data-jpclose>Close</button>'
        + '<button type="button" class="jp-btn go" data-jpgo' + (ready ? '' : ' disabled') + '>' + (st.finishing ? 'Saving…' : st.mode === 'resubmit' ? 'Re-submit to QA' : 'Mark as Completed') + '</button></div>';
      var keep = dlg.querySelector('.jp-body'), top = keep ? keep.scrollTop : 0;
      dlg.innerHTML = head + '<div class="jp-body">' + note + body + '</div>' + foot;
      var nb = dlg.querySelector('.jp-body'); if (nb) nb.scrollTop = top;
    }
    function onClick(e) {
      if (!st) return;
      var t = e.target.closest ? e.target.closest('[data-jpclose],[data-jpup],[data-jpview],[data-jpgo]') : null; if (!t) return;
      if (t.hasAttribute('data-jpclose')) { if (st.busy == null && !st.finishing) dlg.close(); return; }
      if (t.hasAttribute('data-jpup')) { st.slot = Number(t.getAttribute('data-jpup')); file.value = ''; file.click(); return; }
      if (t.hasAttribute('data-jpview')) {
        var it = items()[Number(t.getAttribute('data-jpview'))]; if (!it || !it.photos.length || !o.lightbox) return;
        o.lightbox(it.photos.map(function (p) { return { url: o.photoUrl(p.path), label: it.label, name: st.job.subscriber || st.job.id }; }), it.photos.length - 1); return;
      }
      if (t.hasAttribute('data-jpgo')) finish();
    }
    function onFile() {
      var f = file.files && file.files[0]; if (!f || !st || st.slot == null) return;
      attach(st.slot, f);
    }
    // Attach = one more photo under that label. Replace = the new photo goes in, then the ones it replaces come out (never the other way round).
    function attach(i, f) {
      var it = items()[i]; if (!it) return Promise.resolve();
      var old = it.photos.slice(); st.busy = i; st.msg = ''; paint();
      return Promise.resolve().then(function () { return o.upload(st.job, it.label, f); }).then(function (p) {
        st.photos.push(p); st.changed++;
        if (!old.length || !o.remove) return;
        return old.reduce(function (q, ph) { return q.then(function () { return o.remove(st.job, ph); }).then(function () { st.photos = st.photos.filter(function (x) { return x !== ph; }); }); }, Promise.resolve());
      }).then(function () { st.msg = '✓ ' + it.label + ' — saved'; }, function (err) { st.msg = '❌ ' + (err && err.message || err); })
        .then(function () { if (st) { st.busy = null; st.slot = null; paint(); } });
    }
    function finish() {
      if (!st || st.finishing || !canFinish(st.mode, summary(items()), st.changed)) return;
      var s = st; s.finishing = true; paint();
      return Promise.resolve().then(function () { return o.complete(s.job, s.mode); }).then(function () {
        var done = s.onDone; if (dlg.open) dlg.close(); if (done) done(s.job);
      }, function (err) { if (st === s) { s.finishing = false; s.msg = '❌ ' + (err && err.message || err); paint(); } });
    }
    // opts: { mode: 'complete' | 'resubmit', onDone(job), photos (already loaded, optional) }
    function open(job, opts) {
      opts = opts || {}; el();
      st = { job: job, mode: opts.mode || 'complete', onDone: opts.onDone || null, photos: [], loading: true, error: '', busy: null, slot: null, changed: 0, msg: '', finishing: false };
      var s = st; paint(); if (!dlg.open) dlg.showModal();
      return Promise.resolve().then(function () { return opts.photos || o.fetchPhotos(job.id); }).then(function (list) { if (st === s) { s.photos = (list || []).slice(); s.loading = false; paint(); } },
        function (err) { if (st === s) { s.loading = false; s.error = 'The photos could not be loaded — ' + (err && err.message || err); paint(); } });
    }
    // The rule itself, for the place that closes a JO: resolves { ok, sum } without opening anything.
    function check(job) {
      if (!applies(job)) return Promise.resolve({ ok: true, sum: null, photos: null });
      return Promise.resolve().then(function () { return o.fetchPhotos(job.id); }).then(function (list) { var sum = summary(checklist(job, list)); return { ok: !sum.missing.length, sum: sum, photos: list }; });
    }
    return { open: open, check: check, _state: function () { return st; }, _attach: attach, _finish: finish };
  }

  return { applies: applies, checklist: checklist, summary: summary, canFinish: canFinish, create: create };
});
