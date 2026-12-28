-- qa-10-ROLLBACK.sql — takes the "Uploaded" mark rule of qa-10 off public.jobs.
-- The two columns (qa_uploaded_at / qa_uploaded_by) are LEFT in place on purpose: they hold the marks the validators already ticked,
-- and an older console simply ignores them. Paste the whole file and Run once; the last statement is the check.

drop trigger if exists trg_jobs_guard_upload_mark on public.jobs;
drop function if exists public.jobs_guard_upload_mark();

notify pgrst, 'reload schema';

-- CHECK (expected: rule = 'REMOVED')
select case when exists (select 1 from pg_trigger where tgrelid = 'public.jobs'::regclass and tgname = 'trg_jobs_guard_upload_mark' and not tgisinternal)
            then 'STILL THERE' else 'REMOVED' end as rule,
       (select count(*) from public.jobs where qa_uploaded_at is not null) as marks_kept;
