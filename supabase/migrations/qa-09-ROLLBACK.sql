-- qa-09-ROLLBACK.sql — puts back the qa-05h rule: a JO without a team cannot be returned. Nothing else changes; no data is touched.
create or replace function qa.return_job_for_photos(p_job_id text, p_remarks text) returns public.jobs
language plpgsql volatile security definer set search_path = qa, public, pg_temp as $$
declare j public.jobs; a qa.audits; v_remarks text := coalesce(trim(p_remarks), ''); v_by text := qa.actor(); v_stamp text;
begin
  if not (qa.is_head() or qa.is_inspector()) then raise exception 'QA Head or inspector only'; end if;
  if v_remarks = '' then raise exception 'Remarks required (which photo to replace)'; end if;
  select * into j from public.jobs where id = p_job_id and deleted_at is null for update;
  if j.id is null or j.status is distinct from 'completed' or j.team is null then
    raise exception 'Job % is not a completed job with a team', p_job_id;
  end if;
  v_stamp := to_char(now() at time zone 'Asia/Manila', 'FMMon FMDD, FMHH12:MI AM');
  update public.jobs
     set status = 'in-progress',
         qa_return_remarks = v_remarks, qa_returned_at = now(), qa_returned_by = v_by, qa_return_resolved_at = null,
         qa_status = 'RETURNED TO TEAM', updated_at = now(),
         history = btrim(coalesce(history, '') || E'\n[' || v_stamp || '] ' || '↩ Returned by QA (' || v_by || ') — replace photo: ' || v_remarks, E' \n\r\t')
   where id = p_job_id
  returning * into j;
  select * into a from qa.audits where deleted_at is null and job_id = p_job_id order by created_at desc limit 1;
  if a.id is not null then
    perform qa.log(a.id, 'job_returned', jsonb_build_object('job', p_job_id, 'team', j.team, 'remarks', v_remarks));
  end if;
  return j;
end $$;
revoke execute on function qa.return_job_for_photos(text, text) from public, anon;
grant execute on function qa.return_job_for_photos(text, text) to authenticated;
notify pgrst, 'reload schema';
select case when pg_get_functiondef('qa.return_job_for_photos(text,text)'::regprocedure) like '%j.team is null%' then 'OK — old rule is back' else 'NOT rolled back' end as rollback_check;
