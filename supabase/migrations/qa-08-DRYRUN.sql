-- qa-08-DRYRUN.sql — TRY qa-08 on the real database WITHOUT keeping anything. Paste the WHOLE file, Run ONCE.
-- It installs qa-08 and runs 14 checks on fake "ZZ" rows, all inside ONE transaction, and then stops itself with an error on purpose.
-- That error undoes everything: the new columns, the functions, the policies and the fake rows. Nothing stays.
--   Red message "QA-08 REHEARSAL PASSED — 14 checks, everything rolled back"  → good. Next: run qa-08-team-dispatch.sql for real.
--   Red message "QA-08 REHEARSAL FAILED at <step>: …" or any other error       → nothing was kept either; send the message back.
-- (The whole paste is one request, so Postgres treats it as one transaction: an error anywhere rolls back all of it.)
-- ============================== PART 1: qa-08-team-dispatch.sql, unchanged ==============================
-- qa-08-team-dispatch.sql — QA loads given to AHBA SLI teams (owner 2026-12-22). ADDITIVE.
-- qa-08-team-dispatch.sql — QA loads given to AHBA SLI teams (owner 2026-12-22). ADDITIVE.
-- Safe to paste whole and Run once, and safe to Run again. The LAST statement is the verification: every row must say OK
-- (rows that start with INFO are numbers to read, not checks).
--   * a queued audit can now be assigned to an AHBA technician account, not only to a qa_inspector
--   * a team cannot be given the QA of a JO it installed itself; re-inspections stay with QA inspectors
--   * the team works the load through five RPCs (list, travel/arrive/start, add photo, remove photo, submit)
--   * the team's answer is a RESULT + remarks + the 9 QA photos — no checklist items, no violation codes, no penalty
-- Undo: qa-08-ROLLBACK.sql.
set search_path = qa, public;

-- ---------- 1. columns ----------
alter table qa.audits add column if not exists team_result text;
alter table qa.audits add column if not exists team_travel_at timestamptz;
alter table qa.audits add column if not exists team_arrived_at timestamptz;
alter table qa.audits drop constraint if exists audits_team_result_check;
alter table qa.audits add constraint audits_team_result_check
  check (team_result is null or team_result in ('STANDARD','SUBSTANDARD','NPA_INSPECTED','NPA_NOT_INSPECTED','UNLOCATED','NON_EXISTENT'));

-- ---------- 2. helpers (internal: called only from the SECURITY DEFINER functions below) ----------
-- An AHBA (GC) field technician account = a team that can be given a QA load.
create or replace function qa.is_team_account(p_user text) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from public.technicians t join public.orgs o on o.id = t.org_id
                  where t.username = p_user and coalesce(t.role, 'technician') = 'technician' and o.code = 'AHBA')
$$;
-- The exact username an audit may be assigned to: a qa_inspector, or an AHBA team (matched without case). Null = not assignable.
create or replace function qa.assignee(p_user text) returns text
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(
    (select t.username from public.technicians t where t.username = p_user and t.role = 'qa_inspector'),
    (select t.username from public.technicians t join public.orgs o on o.id = t.org_id
      where upper(t.username) = upper(p_user) and coalesce(t.role, 'technician') = 'technician' and o.code = 'AHBA'
      order by t.username limit 1))
$$;
-- The ONLY pictures a QA load asks for (owner 2026-12-22). Mirror of QaTeamDispatch.PHOTOS in qa-team-dispatch.js.
create or replace function qa.team_photo_labels() returns text[] language sql immutable as $$
  select array['JHOOK','SCLAMP OF EVERY POLE','MIDSPAN','HOUSE BRACKET','LAYOUT','NIU LOCATION','NIU LOOPING','ACTUAL LOCATION OF MODEM','QA INSPECTION FORM']
$$;
-- True when the audit's JO was done by this very team.
create or replace function qa.own_install(p_job_id text, p_team text) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select p_job_id is not null and exists (select 1 from public.jobs j where j.id = p_job_id and upper(coalesce(j.team, '')) = upper(p_team))
$$;

-- ---------- 3. assign_audits: copy of qa-05f §3; edits are marked qa-08 ----------
create or replace function qa.assign_audits(p_ids text[], p_inspector text, p_date date, p_start_seq int default 1) returns int
language plpgsql security definer set search_path = qa, public, pg_temp as $$
declare v_n int := 0; v_id text; v_seq int := coalesce(p_start_seq, 1); a qa.audits; v_prev text;
        v_who text := qa.assignee(p_inspector); v_team boolean; v_job text; v_src text;                       -- qa-08
begin
  if not qa.is_head() then raise exception 'QA Head only'; end if;
  if v_who is null then raise exception 'Not a QA inspector or an AHBA team account: %', p_inspector; end if;   -- qa-08 (was: qa_inspector only)
  v_team := qa.is_team_account(v_who);                                                                          -- qa-08
  foreach v_id in array p_ids loop
    select assigned_to, job_id, source into v_prev, v_job, v_src from qa.audits where id = v_id for update;
    if v_team and v_src = 'reinspection' then raise exception 'REINSPECTION: % stays with a QA inspector', v_id; end if;                                -- qa-08
    if v_team and qa.own_install(v_job, v_who) then raise exception 'OWN_INSTALL: % did the install of % — give it to another team', v_who, v_id; end if; -- qa-08
    update qa.audits set status = case when assigned_to = v_who and status = 'in_progress' then 'in_progress' else 'assigned' end,
           assigned_to = v_who, assigned_by = qa.actor(), assigned_at = now(),
           scheduled_date = p_date, sequence = v_seq,
           started_at = case when assigned_to = v_who then started_at end,
           inspector = case when assigned_to = v_who then inspector end,
           team_travel_at = case when assigned_to = v_who then team_travel_at end,                              -- qa-08
           team_arrived_at = case when assigned_to = v_who then team_arrived_at end                             -- qa-08
     where id = v_id and deleted_at is null and status in ('pool','queued','assigned','in_progress') returning * into a;
    if found then
      perform qa.sync_job(a);
      if v_prev is not null and v_prev <> v_who then perform qa.log(v_id, 'reassigned', jsonb_build_object('from', v_prev, 'to', v_who, 'date', p_date, 'seq', v_seq));
      else perform qa.log(v_id, 'assigned', jsonb_build_object('to', v_who, 'date', p_date, 'seq', v_seq)); end if;
      v_n := v_n + 1; v_seq := v_seq + 1;
    end if;
  end loop;
  perform qa.reseq_day(v_who, p_date);
  return v_n;
end $$;

-- ---------- 4. schedule_audit: copy of qa-05f §4; the assignee check and v_who are the only edits ----------
create or replace function qa.schedule_audit(p_id text, p_inspector text, p_date date, p_time time) returns qa.audits
language plpgsql security definer set search_path = qa, public, pg_temp as $$
declare a qa.audits; v_prev_insp text; v_prev_date date; v_who text := qa.assignee(p_inspector);                -- qa-08
begin
  if not qa.is_head() then raise exception 'QA Head only'; end if;
  if v_who is null then raise exception 'Not a QA inspector or an AHBA team account: %', p_inspector; end if;   -- qa-08
  select assigned_to, scheduled_date into v_prev_insp, v_prev_date
    from qa.audits where id = p_id and deleted_at is null and status in ('pool','queued','assigned','in_progress') for update;
  if not found then raise exception 'Audit % cannot be scheduled', p_id; end if;
  perform qa.assign_audits(array[p_id], v_who, p_date, 1);
  update qa.audits set scheduled_time = p_time where id = p_id;
  perform qa.reseq_day(v_who, p_date);
  if v_prev_insp is not null and (v_prev_insp is distinct from v_who or v_prev_date is distinct from p_date) then
    perform qa.reseq_day(v_prev_insp, v_prev_date);
  end if;
  select * into a from qa.audits where id = p_id;
  perform qa.log(p_id, 'scheduled', jsonb_build_object('to', v_who, 'date', p_date, 'time', p_time));
  return a;
end $$;

-- ---------- 5. unassign_audits: copy of qa-05f §5; the ONLY edit clears the two team timestamps ----------
create or replace function qa.unassign_audits(p_ids text[]) returns int
language plpgsql security definer set search_path = qa, public, pg_temp as $$
declare v_n int := 0; v_id text; a qa.audits; r qa.rectifications;
begin
  if not qa.is_head() then raise exception 'QA Head only'; end if;
  foreach v_id in array p_ids loop
    update qa.audits set status = 'queued', assigned_to = null, assigned_by = null, assigned_at = null, scheduled_date = null, scheduled_time = null, sequence = null, started_at = null,
           team_travel_at = null, team_arrived_at = null                                                        -- qa-08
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

-- ---------- 6. what the team's phone reads ----------
-- Open loads of the signed-in team plus the ones it finished today (Manila). Anyone who is not an AHBA team gets [].
create or replace function qa.my_team_loads() returns jsonb
language sql stable security definer set search_path = qa, public, pg_temp as $$
  select case when not qa.is_team_account(public.my_team()) then '[]'::jsonb else coalesce((
    select jsonb_agg(jsonb_build_object(
        'id', a.id, 'status', a.status, 'subscriber', a.subscriber, 'address', a.address, 'barangay', a.barangay, 'mobile_no', a.mobile_no,
        'jo_no', a.jo_no, 'acct_no', a.acct_no, 'contractor_name', a.contractor_name, 'kind', a.kind, 'nap_code', a.nap_code, 'port_no', a.port_no,
        'serial_no', a.serial_no, 'tran_type', a.tran_type, 'jo_date_closed', a.jo_date_closed, 'installers_text', a.installers_text,
        'scheduled_date', a.scheduled_date, 'scheduled_time', a.scheduled_time, 'sequence', a.sequence, 'assigned_by', a.assigned_by,
        'team_travel_at', a.team_travel_at, 'team_arrived_at', a.team_arrived_at, 'started_at', a.started_at, 'inspected_at', a.inspected_at,
        'team_result', a.team_result, 'remarks', a.remarks,
        'photos', coalesce((select jsonb_agg(jsonb_build_object('label', ph.label, 'path', ph.path) order by ph.id)
                              from qa.audit_photos ph where ph.audit_id = a.id), '[]'::jsonb))
      order by a.scheduled_date, a.scheduled_time nulls last, a.sequence, a.id)
      from qa.audits a
     where a.assigned_to = public.my_team() and a.deleted_at is null
       and (a.status in ('assigned','in_progress')
            or (a.status = 'done' and a.inspected_at >= (date_trunc('day', now() at time zone 'Asia/Manila') at time zone 'Asia/Manila')))), '[]'::jsonb) end
$$;

-- ---------- 7. travel → arrived → start ----------
-- qa.audits keeps its three live states (assigned / in_progress / done); travel and arrival are timestamps on an assigned row.
-- One QA load at a time per team. (The lock against a running JO is the mobile app's, exactly like the JO lock today.)
create or replace function qa.team_progress(p_id text, p_step text) returns jsonb
language plpgsql security definer set search_path = qa, public, pg_temp as $$
declare a qa.audits; v_me text := public.my_team(); v_busy text;
begin
  if not qa.is_team_account(v_me) then raise exception 'AHBA team accounts only'; end if;
  if coalesce(p_step, '') not in ('travel','arrived','start') then raise exception 'Unknown step %', p_step; end if;
  select * into a from qa.audits where id = p_id and deleted_at is null and assigned_to = v_me and status in ('assigned','in_progress') for update;
  if a.id is null then raise exception 'QA load % is not assigned to %', p_id, v_me; end if;
  select id into v_busy from qa.audits where assigned_to = v_me and deleted_at is null and id <> p_id
     and (status = 'in_progress' or (status = 'assigned' and team_travel_at is not null)) limit 1;
  if v_busy is not null then raise exception 'BUSY: finish % first', v_busy; end if;
  if p_step = 'travel' and a.status = 'assigned' and a.team_travel_at is null then
    update qa.audits set team_travel_at = now() where id = p_id returning * into a;
    perform qa.log(p_id, 'team_travel', null);
  elsif p_step = 'arrived' and a.status = 'assigned' and a.team_arrived_at is null then
    update qa.audits set team_travel_at = coalesce(team_travel_at, now()), team_arrived_at = now() where id = p_id returning * into a;
    perform qa.log(p_id, 'team_arrived', null);
  elsif p_step = 'start' and a.status = 'assigned' then
    update qa.audits set status = 'in_progress', started_at = coalesce(started_at, now()), inspector = coalesce(inspector, v_me),
           team_travel_at = coalesce(team_travel_at, now()), team_arrived_at = coalesce(team_arrived_at, now())
     where id = p_id returning * into a;
    perform qa.sync_job(a);
    perform qa.log(p_id, 'started', jsonb_build_object('team', true));
  end if;
  return jsonb_build_object('id', a.id, 'status', a.status, 'team_travel_at', a.team_travel_at, 'team_arrived_at', a.team_arrived_at, 'started_at', a.started_at);
end $$;

-- ---------- 8. photos of a team's open load ----------
create or replace function qa.team_add_photo(p_id text, p_label text, p_path text) returns jsonb
language plpgsql security definer set search_path = qa, public, pg_temp as $$
declare v_me text := public.my_team(); v_label text := upper(btrim(coalesce(p_label, '')));
begin
  if not qa.is_team_account(v_me) or not exists (select 1 from qa.audits where id = p_id and deleted_at is null and assigned_to = v_me and status = 'in_progress') then
    raise exception 'QA load % is not open for %', p_id, v_me; end if;
  if not (v_label = any (qa.team_photo_labels()) or v_label = 'PROOF OF VISIT') then raise exception 'Unknown QA photo label: %', p_label; end if;
  if p_path is null or p_path not like 'qa/' || p_id || '/%' then raise exception 'Bad photo path'; end if;
  insert into qa.audit_photos(audit_id, item_id, path, label) values (p_id, null, p_path, v_label) on conflict (path) do nothing;
  return jsonb_build_object('ok', true);
end $$;
-- Only a photo of a load that is still open can be taken out (a wrong picture in a slot). The storage object stays.
create or replace function qa.team_remove_photo(p_id text, p_path text) returns jsonb
language plpgsql security definer set search_path = qa, public, pg_temp as $$
declare v_me text := public.my_team();
begin
  if not qa.is_team_account(v_me) or not exists (select 1 from qa.audits where id = p_id and deleted_at is null and assigned_to = v_me and status = 'in_progress') then
    raise exception 'QA load % is not open for %', p_id, v_me; end if;
  delete from qa.audit_photos where audit_id = p_id and path = p_path;
  return jsonb_build_object('ok', true);
end $$;

-- ---------- 9. submit: result + remarks (owner 2026-12-22: "resulta at remarks na lang") ----------
create or replace function qa.submit_team_audit(p_id text, p_payload jsonb) returns jsonb
language plpgsql security definer set search_path = qa, public, pg_temp as $$
declare a qa.audits; v_me text := public.my_team(); v_key text := p_payload->>'submit_key'; v_res text := upper(coalesce(p_payload->>'result', ''));
        v_rem text := btrim(coalesce(p_payload->>'remarks', '')); v_missing text;
begin
  if v_key is null or v_key = '' then raise exception 'submit_key required'; end if;
  if not qa.is_team_account(v_me) then raise exception 'AHBA team accounts only'; end if;
  select * into a from qa.audits where id = p_id and deleted_at is null for update;
  if a.id is null or coalesce(a.assigned_to, '') <> v_me then raise exception 'QA load % is not assigned to %', p_id, v_me; end if;
  if a.status = 'done' and a.submit_key = v_key then return jsonb_build_object('ok', true, 'duplicate', true, 'team_result', a.team_result); end if;
  if a.status <> 'in_progress' then raise exception 'QA load % is % — start the inspection first', p_id, a.status; end if;
  if v_res not in ('STANDARD','SUBSTANDARD','NPA_INSPECTED','NPA_NOT_INSPECTED','UNLOCATED','NON_EXISTENT') then raise exception 'result required'; end if;
  if v_res in ('STANDARD','SUBSTANDARD','NPA_INSPECTED') then
    select string_agg(l, ', ') into v_missing from unnest(qa.team_photo_labels()) l
     where not exists (select 1 from qa.audit_photos ph where ph.audit_id = p_id and upper(ph.label) = l);
    if v_missing is not null then raise exception 'Missing QA photos: %', v_missing; end if;
    if v_res = 'SUBSTANDARD' and v_rem = '' then raise exception 'Remarks are required for Substandard'; end if;
  elsif not exists (select 1 from qa.audit_photos where audit_id = p_id) then
    raise exception 'A proof-of-visit photo is required';
  end if;
  update qa.audits set status = 'done', inspected_at = now(), submit_key = v_key, inspector = coalesce(inspector, v_me),
         lat = coalesce((p_payload->>'lat')::double precision, lat), lng = coalesce((p_payload->>'lng')::double precision, lng),
         team_result = v_res,
         visit_status = case v_res when 'STANDARD' then 'VISITED' when 'SUBSTANDARD' then 'VISITED' when 'NPA_INSPECTED' then 'VISITED / NPA'
                                    when 'NPA_NOT_INSPECTED' then 'VISITED / NPA' when 'UNLOCATED' then 'UNLOCATED' else 'NOT EXIST' end,
         assessment = case v_res when 'STANDARD' then 'GOOD' when 'SUBSTANDARD' then 'FOR RECTIFY' end,
         remarks = nullif(v_rem, ''), total_violations = 0, total_penalty = 0
   where id = p_id returning * into a;
  perform qa.sync_job(a);
  perform qa.log(p_id, 'submitted', jsonb_build_object('team', true, 'result', v_res, 'visit', a.visit_status, 'assessment', a.assessment));
  -- Substandard opens the contractor's rectification (no violation code, no penalty: a team does not encode those).
  perform qa.after_submit_rect(a, case when v_res = 'SUBSTANDARD' then 1 else 0 end);
  return jsonb_build_object('ok', true, 'team_result', v_res, 'rectification_id', (select rectification_id from qa.audits where id = p_id));
end $$;

-- ---------- 10. storage: a team reads and writes the photos of its own QA load ----------
-- Incident rule 2026-09-10: no subquery on an RLS table inside a policy — the policy calls this SECURITY DEFINER helper.
create or replace function qa.team_can_use_photo(p_name text, p_write boolean) returns boolean
language sql stable security definer set search_path = qa, public, pg_temp as $$
  select split_part(p_name, '/', 1) = 'qa' and qa.is_team_account(public.my_team()) and exists (
    select 1 from qa.audits a
     where a.id = split_part(p_name, '/', 2) and a.assigned_to = public.my_team() and a.deleted_at is null
       and (a.status = 'in_progress' or (not p_write and a.status in ('assigned','done'))))
$$;
drop policy if exists qa_photos_team_read on storage.objects;
create policy qa_photos_team_read on storage.objects for select to authenticated
  using (bucket_id = 'qa-photos' and qa.team_can_use_photo(name, false));
drop policy if exists qa_photos_team_write on storage.objects;
create policy qa_photos_team_write on storage.objects for insert to authenticated
  with check (bucket_id = 'qa-photos' and qa.team_can_use_photo(name, true));

-- ---------- 11. the contractor sees the evidence of a team's Substandard ----------
-- Copy of qa-05g PART A plus one OR-branch: every photo of an audit a team marked SUBSTANDARD, on a loop of the caller's own org.
create or replace function qa.subcon_can_read_photo(p_name text) returns boolean
language sql stable security definer set search_path = qa, public, pg_temp as $$
  select exists (
    select 1 from qa.audit_photos ph
      join qa.audit_items i on i.audit_id = ph.audit_id and i.item_id = ph.item_id and i.result = 'fail'
      join qa.audits a on a.id = ph.audit_id
      join qa.rectifications r on r.id = a.rectification_id
     where ph.path = p_name and a.deleted_at is null and r.deleted_at is null
       and r.contractor_org_id is not null and r.contractor_org_id = qa.my_org())
  or exists (                                                                                                   -- qa-08
    select 1 from qa.audit_photos ph
      join qa.audits a on a.id = ph.audit_id
      join qa.rectifications r on r.id = a.rectification_id
     where ph.path = p_name and a.team_result = 'SUBSTANDARD' and a.deleted_at is null and r.deleted_at is null
       and r.contractor_org_id is not null and r.contractor_org_id = qa.my_org())
$$;

-- ---------- 12. rectification_bundle: copy of qa-05-phase-c §8 with the same one-line widening ----------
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
                             and (v_head or a.team_result = 'SUBSTANDARD' or exists (select 1 from qa.audit_items fi
                                                     where fi.audit_id = a.id and fi.item_id = ph.item_id and fi.result = 'fail'))), '[]'::jsonb)
    ) as bundle
      -- the head also sees retired re-inspections (replaced / released visits carry deleted_at); the subcon sees live audits only
      from qa.audits a where a.rectification_id = p_id and (v_head or a.deleted_at is null)) b;
  return jsonb_build_object(
    'rect', to_jsonb(r) || jsonb_build_object('overdue',
       r.status in ('FOR RECTIFICATION','FOR RE-INSPECTION') and r.deadline < (now() at time zone 'Asia/Manila')::date),
    'audits', v_audits);
end $$;

-- ---------- 13. grants ----------
-- New functions are created executable by PUBLIC: lock every one down, then open only what a client calls.
revoke execute on function qa.is_team_account(text), qa.assignee(text), qa.team_photo_labels(), qa.own_install(text,text) from public, anon, authenticated;
revoke execute on function qa.my_team_loads(), qa.team_progress(text,text), qa.team_add_photo(text,text,text), qa.team_remove_photo(text,text),
  qa.submit_team_audit(text,jsonb), qa.team_can_use_photo(text,boolean) from public, anon;
grant execute on function qa.my_team_loads(), qa.team_progress(text,text), qa.team_add_photo(text,text,text), qa.team_remove_photo(text,text),
  qa.submit_team_audit(text,jsonb), qa.team_can_use_photo(text,boolean) to authenticated;
revoke execute on function qa.assign_audits(text[],text,date,int), qa.schedule_audit(text,text,date,time), qa.unassign_audits(text[]),
  qa.subcon_can_read_photo(text), qa.rectification_bundle(text) from public, anon;
grant execute on function qa.assign_audits(text[],text,date,int), qa.schedule_audit(text,text,date,time), qa.unassign_audits(text[]),
  qa.subcon_can_read_photo(text), qa.rectification_bundle(text) to authenticated;
notify pgrst, 'reload schema';

-- ---------- 14. VERIFY (read-only; every non-INFO row must say OK) ----------
select 'columns team_result / team_travel_at / team_arrived_at' as check_,
       case when (select count(*) from information_schema.columns where table_schema = 'qa' and table_name = 'audits'
                   and column_name in ('team_result','team_travel_at','team_arrived_at')) = 3 then 'OK' else 'FAIL' end as result
union all select 'assign_audits accepts a team and blocks its own install',
       case when pg_get_functiondef('qa.assign_audits(text[],text,date,int)'::regprocedure) like '%OWN_INSTALL%' then 'OK' else 'FAIL' end
union all select 'schedule_audit accepts a team',
       case when pg_get_functiondef('qa.schedule_audit(text,text,date,time)'::regprocedure) like '%qa.assignee%' then 'OK' else 'FAIL' end
union all select 'unassign_audits clears the team timestamps',
       case when pg_get_functiondef('qa.unassign_audits(text[])'::regprocedure) like '%team_travel_at = null%' then 'OK' else 'FAIL' end
union all select 'five team RPCs exist and are SECURITY DEFINER',
       case when (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'qa' and p.prosecdef
                   and p.proname in ('my_team_loads','team_progress','team_add_photo','team_remove_photo','submit_team_audit')) = 5 then 'OK' else 'FAIL' end
union all select 'anon cannot call the team RPCs',
       case when not has_function_privilege('anon', 'qa.submit_team_audit(text,jsonb)', 'execute')
             and not has_function_privilege('anon', 'qa.my_team_loads()', 'execute') then 'OK' else 'FAIL' end
union all select 'internal helpers are not callable by clients',
       case when not has_function_privilege('authenticated', 'qa.assignee(text)', 'execute')
             and not has_function_privilege('authenticated', 'qa.own_install(text,text)', 'execute') then 'OK' else 'FAIL' end
union all select 'storage policies qa_photos_team_read / qa_photos_team_write',
       case when (select count(*) from pg_policies where schemaname = 'storage' and tablename = 'objects'
                   and policyname in ('qa_photos_team_read','qa_photos_team_write')) = 2 then 'OK' else 'FAIL' end
union all select 'contractor sees a team Substandard (helper + bundle)',
       case when pg_get_functiondef('qa.subcon_can_read_photo(text)'::regprocedure) like '%team_result%'
             and pg_get_functiondef('qa.rectification_bundle(text)'::regprocedure) like '%team_result%' then 'OK' else 'FAIL' end
union all select 'every AHBA team username is UPPERCASE (the phone signs in as the uppercase name)',
       case when not exists (select 1 from public.technicians t where qa.is_team_account(t.username) and t.username <> upper(t.username)) then 'OK' else 'FAIL' end
union all select 'INFO AHBA team accounts that can be given a QA load (30 on 2026-12-22)',
       (select count(*)::text from public.technicians t where qa.is_team_account(t.username))
union all select 'INFO audits waiting in the queue', (select count(*)::text from qa.audits where status = 'queued' and deleted_at is null)
union all select 'INFO audits now on a team (0 right after the first run)',
       (select count(*)::text from qa.audits a where a.deleted_at is null and a.status in ('assigned','in_progress') and qa.is_team_account(a.assigned_to));

-- ============================== PART 2: the rehearsal (ends with the deliberate error) ==============================
-- team-dispatch-rehearsal.sql — proves qa-08 on fake ZZ rows and ROLLS ITSELF BACK. Needs qa-08 installed: run it alone AFTER qa-08,
-- or use migrations/qa-08-DRYRUN.sql (qa-08 + this file in one transaction that keeps nothing) BEFORE installing qa-08.
-- The run always ends with a red error. That is by design: raising is what undoes every row the rehearsal wrote.
--   "QA-08 REHEARSAL PASSED — 14 checks, everything rolled back"  → good.
--   "QA-08 REHEARSAL FAILED at <step>: …"                         → send the whole line back; nothing was kept either.
-- It writes no subscriber data, sends no push, and reads one existing JO id of a team only to test the own-install rule.
do $$
declare v_head jsonb; v_a jsonb; v_b jsonb; v_ta text; v_tb text; v_insp text; v_job text; a qa.audits; j jsonb; v_step text := 'setup'; v_ok boolean; i int;
        v_labels text[] := qa.team_photo_labels();
begin
  -- real claims of one GC superadmin console user and two AHBA team accounts (nobody is signed in; this only sets request.jwt.claims for this transaction)
  select jsonb_build_object('sub', u.id, 'email', u.email, 'role', 'authenticated', 'app_metadata', coalesce(u.raw_app_meta_data, '{}'::jsonb), 'user_metadata', coalesce(u.raw_user_meta_data, '{}'::jsonb))
    into v_head from public.dashboard_users d join auth.users u on lower(u.email) = lower(d.email)
   where d.is_super or d.org_id = (select id from public.orgs where code = 'AHBA') order by d.is_super desc nulls last, d.username limit 1;
  select t.username, jsonb_build_object('sub', u.id, 'email', u.email, 'role', 'authenticated', 'app_metadata', coalesce(u.raw_app_meta_data, '{}'::jsonb), 'user_metadata', coalesce(u.raw_user_meta_data, '{}'::jsonb))
    into v_ta, v_a from public.technicians t join auth.users u on upper(split_part(u.email, '@', 1)) = t.username where qa.is_team_account(t.username) order by t.username limit 1;
  select t.username, jsonb_build_object('sub', u.id, 'email', u.email, 'role', 'authenticated', 'app_metadata', coalesce(u.raw_app_meta_data, '{}'::jsonb), 'user_metadata', coalesce(u.raw_user_meta_data, '{}'::jsonb))
    into v_tb, v_b from public.technicians t join auth.users u on upper(split_part(u.email, '@', 1)) = t.username where qa.is_team_account(t.username) and t.username <> v_ta order by t.username limit 1;
  select username into v_insp from public.technicians where role = 'qa_inspector' order by username limit 1;
  if v_head is null or v_a is null or v_b is null or v_insp is null then raise exception 'QA-08 REHEARSAL FAILED at setup: need 1 superadmin, 2 AHBA teams and 1 QA inspector with a login'; end if;
  select id into v_job from public.jobs where team = v_ta limit 1;   -- only its id is read; the refusal below happens before anything is written

  insert into qa.audits(id, source, status, subscriber, address, barangay, contractor_name, kind, jo_no, jo_date_closed)
    values ('QA-ZZ-REH-1', 'manual', 'queued', 'ZZ REHEARSAL 1', 'ZZ St.', 'ZZ', 'ZZ', 'subcon', 'JO-ZZ-REH-1', current_date),
           ('QA-ZZ-REH-2', 'manual', 'queued', 'ZZ REHEARSAL 2', 'ZZ St.', 'ZZ', 'ZZ', 'subcon', 'JO-ZZ-REH-2', current_date),
           ('QA-ZZ-REH-3', 'manual', 'queued', 'ZZ REHEARSAL 3', 'ZZ St.', 'ZZ', 'ZZ', 'inhouse', 'JO-ZZ-REH-3', current_date);
  update qa.audits set job_id = v_job where id = 'QA-ZZ-REH-3';

  v_step := '1 head precheck'; perform set_config('request.jwt.claims', v_head::text, true);
  if not qa.is_head() then raise exception 'PRECHECK: qa.is_head() is false for the superadmin claims'; end if;

  v_step := '2 head schedules a queued audit onto a team';
  a := qa.schedule_audit('QA-ZZ-REH-1', lower(v_ta), current_date, '10:00');
  if a.assigned_to <> v_ta or a.status <> 'assigned' or a.scheduled_time <> '10:00' then raise exception 'got %, %, %', a.assigned_to, a.status, a.scheduled_time; end if;

  v_step := '3 a team cannot QA its own install';
  if v_job is not null then
    v_ok := false; begin perform qa.schedule_audit('QA-ZZ-REH-3', v_ta, current_date, '11:00'); exception when others then v_ok := sqlerrm like 'OWN_INSTALL%'; end;
    if not v_ok then raise exception 'the own-install audit was accepted'; end if;
  end if;

  v_step := '4 a team account is not a head'; perform set_config('request.jwt.claims', v_a::text, true);
  if public.my_team() is distinct from v_ta then raise exception 'PRECHECK: my_team() = % for team %', public.my_team(), v_ta; end if;
  v_ok := false; begin perform qa.schedule_audit('QA-ZZ-REH-2', v_ta, current_date, '13:00'); exception when others then v_ok := sqlerrm like 'QA Head only%'; end;
  if not v_ok then raise exception 'a team could schedule an audit'; end if;

  v_step := '5 the team sees its load'; j := qa.my_team_loads();
  if not exists (select 1 from jsonb_array_elements(j) x where x->>'id' = 'QA-ZZ-REH-1') then raise exception 'QA-ZZ-REH-1 missing from my_team_loads'; end if;
  if exists (select 1 from jsonb_array_elements(j) x where x->>'id' = 'QA-ZZ-REH-2') then raise exception 'a queued audit leaked into my_team_loads'; end if;

  v_step := '6 another team cannot touch it'; perform set_config('request.jwt.claims', v_b::text, true);
  v_ok := false; begin perform qa.team_progress('QA-ZZ-REH-1', 'travel'); exception when others then v_ok := sqlerrm like '%not assigned%'; end;
  if not v_ok then raise exception 'team B moved team A''s load'; end if;
  if qa.team_can_use_photo('qa/QA-ZZ-REH-1/x.jpg', false) then raise exception 'team B can read team A''s photos'; end if;

  v_step := '7 travel, arrived, start'; perform set_config('request.jwt.claims', v_a::text, true);
  perform qa.team_progress('QA-ZZ-REH-1', 'travel'); perform qa.team_progress('QA-ZZ-REH-1', 'arrived'); j := qa.team_progress('QA-ZZ-REH-1', 'start');
  if j->>'status' <> 'in_progress' or j->>'team_travel_at' is null or j->>'team_arrived_at' is null then raise exception 'got %', j; end if;

  v_step := '8 submit needs the 9 photos';
  v_ok := false; begin perform qa.submit_team_audit('QA-ZZ-REH-1', '{"submit_key":"zz-1","result":"STANDARD"}'); exception when others then v_ok := sqlerrm like 'Missing QA photos%'; end;
  if not v_ok then raise exception 'submitted with no photos'; end if;

  v_step := '9 photos: only the 9 labels, only this load''s folder';
  v_ok := false; begin perform qa.team_add_photo('QA-ZZ-REH-1', 'SPEED TEST', 'qa/QA-ZZ-REH-1/zz-x.jpg'); exception when others then v_ok := sqlerrm like 'Unknown QA photo label%'; end;
  if not v_ok then raise exception 'an install-photo label was accepted'; end if;
  v_ok := false; begin perform qa.team_add_photo('QA-ZZ-REH-1', 'JHOOK', 'qa/QA-ZZ-REH-2/zz-x.jpg'); exception when others then v_ok := sqlerrm like 'Bad photo path%'; end;
  if not v_ok then raise exception 'a path of another audit was accepted'; end if;
  for i in 1 .. array_length(v_labels, 1) loop perform qa.team_add_photo('QA-ZZ-REH-1', v_labels[i], 'qa/QA-ZZ-REH-1/zz-' || i || '.jpg'); end loop;
  if not qa.team_can_use_photo('qa/QA-ZZ-REH-1/zz-1.jpg', true) then raise exception 'the team cannot upload to its open load'; end if;

  v_step := '10 Substandard needs remarks';
  v_ok := false; begin perform qa.submit_team_audit('QA-ZZ-REH-1', '{"submit_key":"zz-1","result":"SUBSTANDARD"}'); exception when others then v_ok := sqlerrm like 'Remarks are required%'; end;
  if not v_ok then raise exception 'Substandard went through without remarks'; end if;

  v_step := '11 Substandard is recorded and opens a rectification';
  j := qa.submit_team_audit('QA-ZZ-REH-1', '{"submit_key":"zz-1","result":"SUBSTANDARD","remarks":"ZZ loose clamp on pole 2"}');
  select * into a from qa.audits where id = 'QA-ZZ-REH-1';
  if a.status <> 'done' or a.team_result <> 'SUBSTANDARD' or a.visit_status <> 'VISITED' or a.assessment <> 'FOR RECTIFY' or a.rectification_id is null or a.total_penalty <> 0
    then raise exception 'got %, %, %, %, rect %', a.status, a.team_result, a.visit_status, a.assessment, a.rectification_id; end if;

  v_step := '12 the same submit twice is harmless';
  j := qa.submit_team_audit('QA-ZZ-REH-1', '{"submit_key":"zz-1","result":"SUBSTANDARD","remarks":"ZZ loose clamp on pole 2"}');
  if coalesce((j->>'duplicate')::boolean, false) is not true then raise exception 'got %', j; end if;
  if qa.team_can_use_photo('qa/QA-ZZ-REH-1/zz-1.jpg', true) then raise exception 'the team can still upload after submit'; end if;

  v_step := '13 head: unassign returns a team load to the queue'; perform set_config('request.jwt.claims', v_head::text, true);
  perform qa.assign_audits(array['QA-ZZ-REH-2'], v_ta, current_date, 1); perform qa.unassign_audits(array['QA-ZZ-REH-2']);
  select * into a from qa.audits where id = 'QA-ZZ-REH-2';
  if a.status <> 'queued' or a.assigned_to is not null or a.team_travel_at is not null then raise exception 'got %, %', a.status, a.assigned_to; end if;

  v_step := '14 QA inspectors still work as before';
  a := qa.schedule_audit('QA-ZZ-REH-2', v_insp, current_date, '09:00');
  if a.assigned_to <> v_insp or a.status <> 'assigned' then raise exception 'got %, %', a.assigned_to, a.status; end if;
  v_ok := false; begin perform qa.schedule_audit('QA-ZZ-REH-2', 'ZZ_NOT_AN_ACCOUNT', current_date, '09:00'); exception when others then v_ok := sqlerrm like 'Not a QA inspector or an AHBA team account%'; end;
  if not v_ok then raise exception 'an unknown account was accepted'; end if;

  v_step := 'done';
  raise exception 'QA-08 REHEARSAL PASSED — 14 checks, everything rolled back';
exception when others then
  if sqlerrm like 'QA-08 REHEARSAL %' then raise; end if;
  raise exception 'QA-08 REHEARSAL FAILED at %: %', v_step, sqlerrm;
end $$;
