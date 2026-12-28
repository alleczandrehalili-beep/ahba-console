-- qa-10-upload-mark.sql — owner 2026-12-28:
--   "lagyan mo ng checkbox sa QA Validation, palatandaan na uploaded na or hindi pa uploaded ang QA Job Order"
-- A marker only: the QA Validator ticks it once the JO has been uploaded to the client's system. Nothing is uploaded by this.
-- What this adds (additive only — no column, row or function that exists today is changed or dropped):
--   1. public.jobs.qa_uploaded_at / qa_uploaded_by — empty on every JO until someone ticks the box.
--   2. One small rule on public.jobs, which runs ONLY when the mark itself is involved:
--        a. a JO that is not Validated can never carry the mark (Undo validation takes it off, by any road);
--        b. only an AHBA console account may tick / untick it (public.is_gc_console() — QA Validators, AHBA_ADMIN01, superadmin).
--           A subcontractor console account and a technician's phone cannot change it; they only see it.
--   3. BULK MARK of the Validated JOs of Dec 1–23 (see the step below).
-- Paste the whole file and Run once; the last statement is the check.

alter table public.jobs add column if not exists qa_uploaded_at timestamptz;
alter table public.jobs add column if not exists qa_uploaded_by text;
comment on column public.jobs.qa_uploaded_at is 'QA Validation: when the validator marked this JO as uploaded to the client system (null = not yet uploaded)';
comment on column public.jobs.qa_uploaded_by is 'QA Validation: who ticked the Uploaded mark';

create or replace function public.jobs_guard_upload_mark() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if new.validated is not true then
    new.qa_uploaded_at := null; new.qa_uploaded_by := null;            -- not Validated → no mark
  elsif new.qa_uploaded_at is distinct from old.qa_uploaded_at
        and current_user = 'authenticated' and not public.is_gc_console() then
    raise exception 'Only an AHBA QA Validator can change the Uploaded mark' using errcode = '42501';
  end if;
  return new;
end $$;

drop trigger if exists trg_jobs_guard_upload_mark on public.jobs;
create trigger trg_jobs_guard_upload_mark before update on public.jobs
  for each row
  when (new.qa_uploaded_at is distinct from old.qa_uploaded_at or (new.qa_uploaded_at is not null and new.validated is not true))
  execute function public.jobs_guard_upload_mark();

-- REHEARSAL on one Validated JO, inside this same Run: tick it, un-validate it, look at the result — then both test writes are undone
-- (the inner block is rolled back whichever way it ends). If the rule does not behave, the whole Run stops with an error and
-- NOTHING of this file is kept.
do $$
declare v_id text; v_at timestamptz; v_step text := 'start';
begin
  select id into v_id from public.jobs
   where deleted_at is null and validated is true and status = 'completed' and qa_uploaded_at is null
   order by completed_at desc nulls last limit 1;
  if v_id is null then
    perform set_config('qa10.rehearsal', 'SKIPPED — no Validated JO to rehearse on', false); return;
  end if;
  begin
    v_step := 'a tick must stay on a Validated JO';
    update public.jobs set qa_uploaded_at = now(), qa_uploaded_by = 'QA-10 REHEARSAL' where id = v_id;
    select qa_uploaded_at into v_at from public.jobs where id = v_id;
    if v_at is null then raise exception 'QA10FAIL'; end if;
    v_step := 'the mark must come off when the JO is no longer Validated';
    update public.jobs set validated = false where id = v_id;
    select qa_uploaded_at into v_at from public.jobs where id = v_id;
    if v_at is not null then raise exception 'QA10FAIL'; end if;
    raise exception 'QA10UNDO';                                   -- passed: undo the two test writes
  exception when others then
    if sqlerrm = 'QA10UNDO' then
      perform set_config('qa10.rehearsal', 'PASSED — 2 checks, test writes undone', false);
    else
      raise exception 'QA-10 rehearsal failed at: % (%). Nothing was changed.', v_step, sqlerrm;
    end if;
  end;
end $$;

-- BULK MARK — owner 2026-12-28: "lahat ng validated sa JO simula dec 1 - 23 mark as uploaded na". He chose the narrower set:
-- a Validated JO that was COMPLETED and VALIDATED within Dec 1–23 (Manila time) — 510 JOs when this was written. A JO of those days
-- that was validated on Dec 24 or later (64 then) is left "Not yet uploaded" for the validator to tick. Nothing else is touched:
-- status, dates and updated_at stay as they are; one line is added to the JO history. Run once (a second Run only marks what is still unmarked).
update public.jobs
   set qa_uploaded_at = now(),
       qa_uploaded_by = 'BULK MARK (Dec 1–23)',
       history = btrim(coalesce(history, '') || E'\n[' || to_char(now() at time zone 'Asia/Manila', 'FMMon FMDD, FMHH12:MI AM')
                 || '] 📤 Marked as UPLOADED — bulk mark of the Validated JOs of Dec 1–23 (owner, 2026-12-28)', E' \n\r\t')
 where deleted_at is null and validated is true and qa_uploaded_at is null
   and completed_at >= '2026-12-01 00:00:00+08' and completed_at < '2026-12-24 00:00:00+08'
   and validated_at >= '2026-12-01 00:00:00+08' and validated_at < '2026-12-24 00:00:00+08';

notify pgrst, 'reload schema';

-- CHECK (expected: columns = 2, rule = 'OK', rehearsal = 'PASSED — 2 checks, test writes undone', bulk_marked = about 510,
--        marked_outside_dec_1_23 = 0, validated_not_marked = the Validated JOs that are still to be ticked by hand)
select (select count(*) from information_schema.columns
         where table_schema = 'public' and table_name = 'jobs' and column_name in ('qa_uploaded_at', 'qa_uploaded_by')) as columns,
       case when exists (select 1 from pg_trigger where tgrelid = 'public.jobs'::regclass and tgname = 'trg_jobs_guard_upload_mark' and not tgisinternal)
            then 'OK' else 'MISSING' end as rule,
       current_setting('qa10.rehearsal', true) as rehearsal,
       (select count(*) from public.jobs where qa_uploaded_by = 'BULK MARK (Dec 1–23)') as bulk_marked,
       (select count(*) from public.jobs where qa_uploaded_at is not null
           and not (completed_at >= '2026-12-01 00:00:00+08' and completed_at < '2026-12-24 00:00:00+08')) as marked_outside_dec_1_23,
       (select count(*) from public.jobs where deleted_at is null and validated is true and qa_uploaded_at is null) as validated_not_marked;
