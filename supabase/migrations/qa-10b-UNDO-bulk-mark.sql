-- qa-10b-UNDO-bulk-mark.sql — takes back ONLY the bulk "Uploaded" mark of qa-10 (the JOs stamped 'BULK MARK (Dec 1–23)').
-- A mark that a validator ticked by hand is not touched. Paste the whole file and Run once; the last statement is the check.

update public.jobs
   set qa_uploaded_at = null, qa_uploaded_by = null,
       history = btrim(coalesce(history, '') || E'\n[' || to_char(now() at time zone 'Asia/Manila', 'FMMon FMDD, FMHH12:MI AM')
                 || '] 📤 Bulk Uploaded mark (Dec 1–23) taken back', E' \n\r\t')
 where qa_uploaded_by = 'BULK MARK (Dec 1–23)';

-- CHECK (expected: bulk_marks_left = 0)
select (select count(*) from public.jobs where qa_uploaded_by = 'BULK MARK (Dec 1–23)') as bulk_marks_left,
       (select count(*) from public.jobs where qa_uploaded_at is not null) as hand_marks_kept;
