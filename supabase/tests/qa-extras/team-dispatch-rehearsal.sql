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
