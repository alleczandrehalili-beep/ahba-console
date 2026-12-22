-- qa-08-ROLLBACK.sql — undo qa-08-team-dispatch.sql. Safe to paste whole and Run once. The LAST statement is the verification.
-- Keeps: the three columns (additive, harmless) and every finished team inspection (history).
-- Does: returns every OPEN audit that sits on a team to the queue, removes the team RPCs and storage policies,
--       and restores assign / schedule / unassign / subcon photo access / rectification bundle to their pre-qa-08 text.
set search_path = qa, public;

do $$ declare a qa.audits; begin
  if to_regprocedure('qa.is_team_account(text)') is null then return; end if;
  for a in update qa.audits set status = 'queued', assigned_to = null, assigned_by = null, assigned_at = null, scheduled_date = null, scheduled_time = null,
                                sequence = null, started_at = null, team_travel_at = null, team_arrived_at = null
            where deleted_at is null and status in ('assigned','in_progress') and qa.is_team_account(assigned_to) returning * loop
    perform qa.sync_job(a);
    perform qa.log(a.id, 'unassigned', jsonb_build_object('reason', 'qa-08 rollback'));
  end loop;
end $$;

drop policy if exists qa_photos_team_read on storage.objects;
drop policy if exists qa_photos_team_write on storage.objects;
drop function if exists qa.my_team_loads();
drop function if exists qa.team_progress(text,text);
drop function if exists qa.team_add_photo(text,text,text);
drop function if exists qa.team_remove_photo(text,text);
drop function if exists qa.submit_team_audit(text,jsonb);
drop function if exists qa.team_can_use_photo(text,boolean);

-- ---------- the pre-qa-08 definitions follow (copied by command from qa-05f, qa-05g and qa-05-phase-c) ----------
create or replace function qa.assign_audits(p_ids text[], p_inspector text, p_date date, p_start_seq int default 1) returns int
language plpgsql security definer set search_path = qa, public, pg_temp as $$
declare v_n int := 0; v_id text; v_seq int := coalesce(p_start_seq, 1); a qa.audits; v_prev text;
begin
  if not qa.is_head() then raise exception 'QA Head only'; end if;
  if not exists (select 1 from public.technicians where username = p_inspector and role = 'qa_inspector') then
    raise exception 'Not a QA inspector account: %', p_inspector; end if;
  foreach v_id in array p_ids loop
    select assigned_to into v_prev from qa.audits where id = v_id for update;
    update qa.audits set status = case when assigned_to = p_inspector and status = 'in_progress' then 'in_progress' else 'assigned' end,
           assigned_to = p_inspector, assigned_by = qa.actor(), assigned_at = now(),
           scheduled_date = p_date, sequence = v_seq,
           started_at = case when assigned_to = p_inspector then started_at end,
           inspector = case when assigned_to = p_inspector then inspector end
     where id = v_id and deleted_at is null and status in ('pool','queued','assigned','in_progress') returning * into a;
    if found then
      perform qa.sync_job(a);
      if v_prev is not null and v_prev <> p_inspector then perform qa.log(v_id, 'reassigned', jsonb_build_object('from', v_prev, 'to', p_inspector, 'date', p_date, 'seq', v_seq));
      else perform qa.log(v_id, 'assigned', jsonb_build_object('to', p_inspector, 'date', p_date, 'seq', v_seq)); end if;
      v_n := v_n + 1; v_seq := v_seq + 1;
    end if;
  end loop;
  perform qa.reseq_day(p_inspector, p_date);
  return v_n;
end $$;

create or replace function qa.schedule_audit(p_id text, p_inspector text, p_date date, p_time time) returns qa.audits
language plpgsql security definer set search_path = qa, public, pg_temp as $$
declare a qa.audits; v_prev_insp text; v_prev_date date;
begin
  if not qa.is_head() then raise exception 'QA Head only'; end if;
  if not exists (select 1 from public.technicians where username = p_inspector and role = 'qa_inspector') then
    raise exception 'Not a QA inspector account: %', p_inspector; end if;
  select assigned_to, scheduled_date into v_prev_insp, v_prev_date
    from qa.audits where id = p_id and deleted_at is null and status in ('pool','queued','assigned','in_progress') for update;
  if not found then raise exception 'Audit % cannot be scheduled', p_id; end if;
  perform qa.assign_audits(array[p_id], p_inspector, p_date, 1);
  update qa.audits set scheduled_time = p_time where id = p_id;
  perform qa.reseq_day(p_inspector, p_date);
  if v_prev_insp is not null and (v_prev_insp is distinct from p_inspector or v_prev_date is distinct from p_date) then
    perform qa.reseq_day(v_prev_insp, v_prev_date);
  end if;
  select * into a from qa.audits where id = p_id;
  perform qa.log(p_id, 'scheduled', jsonb_build_object('to', p_inspector, 'date', p_date, 'time', p_time));
  return a;
end $$;

create or replace function qa.unassign_audits(p_ids text[]) returns int
language plpgsql security definer set search_path = qa, public, pg_temp as $$
declare v_n int := 0; v_id text; a qa.audits; r qa.rectifications;
begin
  if not qa.is_head() then raise exception 'QA Head only'; end if;
  foreach v_id in array p_ids loop
    update qa.audits set status = 'queued', assigned_to = null, assigned_by = null, assigned_at = null, scheduled_date = null, scheduled_time = null, sequence = null, started_at = null
     where id = v_id and deleted_at is null and status in ('assigned','in_progress') returning * into a;
    if found then
      if a.source = 'reinspection' and a.rectification_id is not null then
        update qa.audits set deleted_at = now(), deleted_by = qa.actor() where id = a.id;            -- a released re-inspection visit is retired, not queued
        update qa.rectifications set status = 'FOR RECTIFICATION' where id = a.rectification_id and status = 'FOR RE-INSPECTION' returning * into r;
        if r.id is not null then perform qa.sync_job_rect(r); end if;
      else
        perform qa.sync_job(a);
      end if;
      perform qa.log(v_id, 'unassigned', null); v_n := v_n + 1;
    end if;
  end loop;
  return v_n;
end $$;

create or replace function qa.subcon_can_read_photo(p_name text) returns boolean
language sql stable security definer set search_path = qa, public, pg_temp as $$
  select exists (
    select 1 from qa.audit_photos ph
      join qa.audit_items i on i.audit_id = ph.audit_id and i.item_id = ph.item_id and i.result = 'fail'
      join qa.audits a on a.id = ph.audit_id
      join qa.rectifications r on r.id = a.rectification_id
     where ph.path = p_name and a.deleted_at is null and r.deleted_at is null
       and r.contractor_org_id is not null and r.contractor_org_id = qa.my_org())
$$;

create or replace function qa.rectification_bundle(p_id text) returns jsonb
language plpgsql stable security definer set search_path = qa, public, pg_temp as $$
declare r qa.rectifications; v_head boolean := qa.is_head(); v_audits jsonb;
begin
  select * into r from qa.rectifications where id = p_id and deleted_at is null;
  if r.id is null then raise exception 'Rectification % not found', p_id; end if;
  if not v_head then
    -- a wrong-org / non-console caller learns nothing beyond "not found".
    -- NULL-safe: a NULL org (either side) makes the comparison NULL, and plpgsql treats `if NULL` as false —
    -- so the test is wrapped in coalesce(..., false) to DENY rather than fall through. is_console() is exists(), never NULL.
    if not (coalesce(r.contractor_org_id = qa.my_org(), false) and public.is_console()) then
      raise exception 'Rectification % not found', p_id;
    end if;
  end if;
  select coalesce(jsonb_agg(b.bundle order by b.created_at, b.id), '[]'::jsonb) into v_audits from (
    select a.created_at, a.id, jsonb_build_object(
      'audit', case when v_head then to_jsonb(a)
                    else to_jsonb(a) - 'subscriber_signature_path' - 'inspector_signature_path' - 'subscriber_signed_name'
                                     - 'lat' - 'lng' - 'sheet_latlong' - 'submit_key' - 'contractor_rep' - 'mobile_no' end,
      'items', coalesce((select jsonb_agg(to_jsonb(i) order by i.item_id) from qa.audit_items i where i.audit_id = a.id), '[]'::jsonb),
      -- the subcon sees that a penalty was overridden and why, but not WHICH head account did it
      'violations', coalesce((select jsonb_agg(case when v_head then to_jsonb(vv) else to_jsonb(vv) - 'override_by' end order by vv.id)
                                from qa.audit_violations vv where vv.audit_id = a.id), '[]'::jsonb),
      'photos', coalesce((select jsonb_agg(to_jsonb(ph) order by ph.id) from qa.audit_photos ph
                           where ph.audit_id = a.id
                             and (v_head or exists (select 1 from qa.audit_items fi
                                                     where fi.audit_id = a.id and fi.item_id = ph.item_id and fi.result = 'fail'))), '[]'::jsonb)
    ) as bundle
      -- the head also sees retired re-inspections (replaced / released visits carry deleted_at); the subcon sees live audits only
      from qa.audits a where a.rectification_id = p_id and (v_head or a.deleted_at is null)) b;
  return jsonb_build_object(
    'rect', to_jsonb(r) || jsonb_build_object('overdue',
       r.status in ('FOR RECTIFICATION','FOR RE-INSPECTION') and r.deadline < (now() at time zone 'Asia/Manila')::date),
    'audits', v_audits);
end $$;

drop function if exists qa.own_install(text,text);
drop function if exists qa.assignee(text);
drop function if exists qa.is_team_account(text);
drop function if exists qa.team_photo_labels();
revoke execute on function qa.assign_audits(text[],text,date,int), qa.schedule_audit(text,text,date,time), qa.unassign_audits(text[]),
  qa.subcon_can_read_photo(text), qa.rectification_bundle(text) from public, anon;
grant execute on function qa.assign_audits(text[],text,date,int), qa.schedule_audit(text,text,date,time), qa.unassign_audits(text[]),
  qa.subcon_can_read_photo(text), qa.rectification_bundle(text) to authenticated;
notify pgrst, 'reload schema';

select 'assign_audits is qa_inspector-only again' as check_,
       case when pg_get_functiondef('qa.assign_audits(text[],text,date,int)'::regprocedure) not like '%OWN_INSTALL%' then 'OK' else 'FAIL' end as result
union all select 'team RPCs are gone', case when to_regprocedure('qa.submit_team_audit(text,jsonb)') is null and to_regprocedure('qa.my_team_loads()') is null then 'OK' else 'FAIL' end
union all select 'team storage policies are gone', case when not exists (select 1 from pg_policies where schemaname = 'storage' and policyname like 'qa_photos_team_%') then 'OK' else 'FAIL' end
union all select 'INFO open audits still on a non-inspector account (must be 0)',
       (select count(*)::text from qa.audits a where a.deleted_at is null and a.status in ('assigned','in_progress')
          and not exists (select 1 from public.technicians t where t.username = a.assigned_to and t.role = 'qa_inspector'));
