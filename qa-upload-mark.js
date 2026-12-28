// AHBA Console — QA Validation · "Uploaded" mark (owner 2026-12-28: "lagyan mo ng checkbox sa QA Validation, palatandaan na uploaded
// na or hindi pa uploaded ang QA Job Order"). A marker only: the QA Validator ticks it once the JO has been uploaded to the client's
// system; the console itself uploads nothing. Rules the owner chose: a tick by hand · only on a Validated JO · QA Validation editors
// (plus the accounts named below) may tick, everyone else just sees it.
// Pure logic only: no DOM, no fetch — app.js paints the checkbox and sends the write described by change().
// Columns: public.jobs.qa_uploaded_at / qa_uploaded_by (supabase/migrations/qa-10-upload-mark.sql). Until that SQL has run the rows
// do not carry the column, supported() is false and the page looks exactly as before.
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.QaUploadMark = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var EXTRA_USERS = ['AHBA_ADMIN01'];   // owner 2026-12-28: "isama mo si AHBA_ADMIN01" — may tick whatever its QA Validation access is

  function supported(job) { return !!job && Object.prototype.hasOwnProperty.call(job, 'qa_uploaded_at'); }
  function canShow(job) { return supported(job) && job.validated === true; }
  function isOn(job) { return canShow(job) && !!job.qa_uploaded_at; }
  function canMark(user, canEditValidation) {
    if (!user) return false;
    if (user.is_super || canEditValidation) return true;
    return EXTRA_USERS.indexOf(String(user.username || '').toUpperCase()) >= 0;
  }
  // The PATCH for a tick / untick. The filter carries the state the click saw, so two people clicking at once never overwrite each
  // other (0 rows change instead). updated_at is left alone on purpose: the mark must not reorder the day's list or wake the phones.
  function change(jobId, on, who, nowIso, wasBy) {
    var id = 'id=eq.' + encodeURIComponent(jobId);
    if (on) return { filter: id + '&validated=is.true&qa_uploaded_at=is.null', body: { qa_uploaded_at: nowIso, qa_uploaded_by: who }, history: '📤 Marked as UPLOADED by ' + who };
    return { filter: id + '&qa_uploaded_at=not.is.null', body: { qa_uploaded_at: null, qa_uploaded_by: null },
      history: '📤 Uploaded mark removed by ' + who + (wasBy ? ' (was marked by ' + wasBy + ')' : '') };
  }
  // Extra fields for the "Undo validation" write: a JO that is no longer validated cannot stay marked as uploaded.
  function clearOnUndo(job) { return supported(job) && job.qa_uploaded_at ? { qa_uploaded_at: null, qa_uploaded_by: null } : {}; }

  return { EXTRA_USERS: EXTRA_USERS, supported: supported, canShow: canShow, isOn: isOn, canMark: canMark, change: change, clearOnUndo: clearOnUndo };
});
