-- Stage 3: lock the student tables (28 Dec 2026).
-- Before: the public website key could read and change every learner's account, lessons, messages and progress.
-- After:  a learner (signed in through the student-login function) sees and changes only their own rows,
--         an instructor only their own students, admin everything. Server functions use the service role and are unaffected.

-- ── who is calling ─────────────────────────────────────────────────────────
create or replace function public.dsq_my_student_id() returns uuid language sql stable as $$
  select case when coalesce(auth.jwt()->'app_metadata'->>'role','') = 'student'
              then nullif(auth.jwt()->'app_metadata'->>'student_account_id','')::uuid end
$$;
-- the instructor of the signed-in learner
create or replace function public.dsq_my_student_instructor() returns uuid language sql stable security definer set search_path = public as $$
  select instructor_id from student_accounts where id = dsq_my_student_id()
$$;
-- does the signed-in instructor own this learner account / roster row / lesson? (text inputs: the credit tables store ids as text)
create or replace function public.dsq_instr_owns_student(p text) returns boolean language sql stable security definer set search_path = public as $$
  select dsq_my_instructor_id() is not null and p is not null
     and exists (select 1 from student_accounts where id::text = p and instructor_id = dsq_my_instructor_id())
$$;
create or replace function public.dsq_instr_owns_profile(p text) returns boolean language sql stable security definer set search_path = public as $$
  select dsq_my_instructor_id() is not null and p is not null
     and exists (select 1 from student_profiles where id::text = p and instructor_id = dsq_my_instructor_id())
$$;
create or replace function public.dsq_instr_owns_lesson(p uuid) returns boolean language sql stable security definer set search_path = public as $$
  select dsq_my_instructor_id() is not null and p is not null
     and exists (select 1 from lessons where id = p and instructor_id = dsq_my_instructor_id())
$$;
create or replace function public.dsq_student_owns_lesson(p uuid) returns boolean language sql stable security definer set search_path = public as $$
  select dsq_my_student_id() is not null and p is not null
     and exists (select 1 from lessons where id = p and student_account_id = dsq_my_student_id())
$$;
revoke all on function public.dsq_my_student_id(), public.dsq_my_student_instructor(), public.dsq_instr_owns_student(text),
  public.dsq_instr_owns_profile(text), public.dsq_instr_owns_lesson(uuid), public.dsq_student_owns_lesson(uuid) from public, anon;
grant execute on function public.dsq_my_student_id(), public.dsq_my_student_instructor(), public.dsq_instr_owns_student(text),
  public.dsq_instr_owns_profile(text), public.dsq_instr_owns_lesson(uuid), public.dsq_student_owns_lesson(uuid) to authenticated;

-- ── for the student app: its instructor's card and busy times (it can no longer read those tables) ──
create or replace function public.dsq_student_instructor() returns json language sql stable security definer set search_path = public as $$
  select row_to_json(t) from (select id, full_name, phone, profile_photo_url from instructors where id = dsq_my_student_instructor()) t
$$;
create or replace function public.dsq_student_busy(p_from date, p_to date) returns table(lesson_date date, start_time text, duration_hours numeric)
language sql stable security definer set search_path = public as $$
  select l.lesson_date::date, l.start_time::text, l.duration_hours::numeric from lessons l
   where dsq_my_student_instructor() is not null and l.instructor_id = dsq_my_student_instructor()
     and l.lesson_date >= p_from and l.lesson_date <= p_to and p_to - p_from <= 120
$$;
revoke all on function public.dsq_student_instructor(), public.dsq_student_busy(date, date) from public, anon;
grant execute on function public.dsq_student_instructor(), public.dsq_student_busy(date, date) to authenticated;

-- ── the two older public functions took any learner id: now only that learner, their instructor or admin ──
create or replace function public.dsq_my_vouchers(p_student uuid) returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(row_to_json(t) order by t.created_at desc), '[]'::json) from (
    select id, code, amount, hours, from_name, status, expires_on, created_at, used_at
      from public.gift_vouchers
     where student_account_id = p_student and status <> 'cancelled' and visible
       and (dsq_is_admin() or p_student = dsq_my_student_id() or dsq_instr_owns_student(p_student::text))
  ) t
$$;
do $$ declare d text; begin
  select pg_get_functiondef('public.dsq_student_add_email(uuid,text,boolean)'::regprocedure) into d;
  if position('dsq_my_student_id' in d) = 0 then
    d := replace(d, 'select id, full_name, phone, email into acc from public.student_accounts where id = p_student;',
      'if not (dsq_is_admin() or p_student = dsq_my_student_id()) then return json_build_object(''ok'', false, ''error'', ''not_signed_in''); end if;' || chr(10) ||
      '  select id, full_name, phone, email into acc from public.student_accounts where id = p_student;');
    if position('dsq_my_student_id' in d) = 0 then raise exception 'dsq_student_add_email: guard not inserted'; end if;
    execute d;
  end if;
end $$;
revoke execute on function public.dsq_my_vouchers(uuid), public.dsq_student_add_email(uuid, text, boolean) from public, anon;
grant execute on function public.dsq_my_vouchers(uuid), public.dsq_student_add_email(uuid, text, boolean) to authenticated;
-- invoker helpers the portal calls with its instructor session (RLS applies inside them)
revoke execute on function public.get_or_create_student_account(uuid, text, text), public.seed_student_progress(uuid, uuid, numeric),
  public.upsert_student_progress(uuid, uuid, numeric, numeric, text, text), public.upsert_topic_rating(uuid, uuid, text, text, integer) from public, anon;
grant execute on function public.get_or_create_student_account(uuid, text, text), public.seed_student_progress(uuid, uuid, numeric),
  public.upsert_student_progress(uuid, uuid, numeric, numeric, text, text), public.upsert_topic_rating(uuid, uuid, text, text, integer) to authenticated, service_role;

-- ── drop every old policy and the public grants on these tables, then add the new ones ──
do $$ declare t text; p record; begin
  foreach t in array array['admin_messages','instructor_change_requests','lesson_confirmations','lessons','pending_notifications','push_subscriptions',
    'reschedule_requests','student_accounts','student_credit_history','student_credit_ledger','student_credit_settings','student_lesson_feedback',
    'student_messages','student_profiles','student_progress','student_test_dates','student_theory_mock_results','student_theory_progress','student_topic_ratings'] loop
    for p in select polname from pg_policy where polrelid = ('public.'||t)::regclass loop
      execute format('drop policy %I on public.%I', p.polname, t);
    end loop;
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, public', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy admin_all on public.%I for all to authenticated using (dsq_is_admin()) with check (dsq_is_admin())', t);
  end loop;
end $$;

-- learner accounts
create policy instructor_own on public.student_accounts for all to authenticated
  using (instructor_id = dsq_my_instructor_id()) with check (instructor_id = dsq_my_instructor_id());
create policy student_self_read on public.student_accounts for select to authenticated using (id = dsq_my_student_id());
create policy student_self_update on public.student_accounts for update to authenticated using (id = dsq_my_student_id()) with check (id = dsq_my_student_id());
-- roster
create policy instructor_own on public.student_profiles for all to authenticated
  using (instructor_id = dsq_my_instructor_id()) with check (instructor_id = dsq_my_instructor_id());
-- lessons
create policy instructor_own on public.lessons for all to authenticated
  using (instructor_id = dsq_my_instructor_id()) with check (instructor_id = dsq_my_instructor_id());
create policy student_own_read on public.lessons for select to authenticated using (student_account_id = dsq_my_student_id());
-- lesson confirmations
create policy instructor_own on public.lesson_confirmations for all to authenticated
  using (instructor_id = dsq_my_instructor_id() or dsq_instr_owns_lesson(lesson_id) or dsq_instr_owns_student(student_account_id::text))
  with check (instructor_id = dsq_my_instructor_id() or dsq_instr_owns_lesson(lesson_id));
create policy student_own_read on public.lesson_confirmations for select to authenticated
  using (student_account_id = dsq_my_student_id() or dsq_student_owns_lesson(lesson_id));
create policy student_own_insert on public.lesson_confirmations for insert to authenticated
  with check (student_account_id = dsq_my_student_id() and dsq_student_owns_lesson(lesson_id));
create policy student_own_update on public.lesson_confirmations for update to authenticated
  using (student_account_id = dsq_my_student_id() or dsq_student_owns_lesson(lesson_id)) with check (dsq_student_owns_lesson(lesson_id));
-- reschedule requests
create policy instructor_own on public.reschedule_requests for all to authenticated
  using (instructor_id = dsq_my_instructor_id() or dsq_instr_owns_lesson(lesson_id) or dsq_instr_owns_student(student_account_id::text))
  with check (instructor_id = dsq_my_instructor_id() or dsq_instr_owns_lesson(lesson_id));
create policy student_own_read on public.reschedule_requests for select to authenticated using (student_account_id = dsq_my_student_id());
create policy student_own_insert on public.reschedule_requests for insert to authenticated with check (student_account_id = dsq_my_student_id());
-- change-of-instructor requests
create policy instructor_read on public.instructor_change_requests for select to authenticated
  using (current_instructor_id = dsq_my_instructor_id() or requested_instructor_id = dsq_my_instructor_id());
create policy student_own_read on public.instructor_change_requests for select to authenticated using (student_account_id = dsq_my_student_id());
create policy student_own_insert on public.instructor_change_requests for insert to authenticated with check (student_account_id = dsq_my_student_id());
-- messages between learner and instructor
create policy instructor_own on public.student_messages for all to authenticated
  using (instructor_id = dsq_my_instructor_id() or dsq_instr_owns_student(student_account_id::text))
  with check (instructor_id = dsq_my_instructor_id() or dsq_instr_owns_student(student_account_id::text));
create policy student_own_read on public.student_messages for select to authenticated using (student_account_id = dsq_my_student_id());
create policy student_own_insert on public.student_messages for insert to authenticated
  with check (student_account_id = dsq_my_student_id() and sender = 'student');
create policy student_own_update on public.student_messages for update to authenticated
  using (student_account_id = dsq_my_student_id()) with check (student_account_id = dsq_my_student_id());
-- progress, skills, test dates, theory, feedback
do $$ declare t text; begin
  foreach t in array array['student_progress','student_topic_ratings','student_lesson_feedback'] loop
    execute format('create policy instructor_own on public.%I for all to authenticated using (instructor_id = dsq_my_instructor_id() or dsq_instr_owns_student(student_account_id::text)) with check (instructor_id = dsq_my_instructor_id() or dsq_instr_owns_student(student_account_id::text))', t);
    execute format('create policy student_own_read on public.%I for select to authenticated using (student_account_id = dsq_my_student_id())', t);
  end loop;
  foreach t in array array['student_test_dates','student_theory_progress','student_theory_mock_results'] loop
    execute format('create policy instructor_own on public.%I for all to authenticated using (dsq_instr_owns_student(student_account_id::text)) with check (dsq_instr_owns_student(student_account_id::text))', t);
    execute format('create policy student_own_read on public.%I for select to authenticated using (student_account_id = dsq_my_student_id())', t);
    execute format('create policy student_own_insert on public.%I for insert to authenticated with check (student_account_id = dsq_my_student_id())', t);
  end loop;
  foreach t in array array['student_test_dates','student_theory_progress'] loop
    execute format('create policy student_own_update on public.%I for update to authenticated using (student_account_id = dsq_my_student_id()) with check (student_account_id = dsq_my_student_id())', t);
  end loop;
end $$;
create policy student_own_insert on public.student_lesson_feedback for insert to authenticated
  with check (student_account_id = dsq_my_student_id());
-- in-app notifications for learners
create policy instructor_own on public.pending_notifications for all to authenticated
  using (dsq_instr_owns_student(student_account_id::text)) with check (dsq_instr_owns_student(student_account_id::text));
create policy student_own_read on public.pending_notifications for select to authenticated using (student_account_id = dsq_my_student_id());
create policy student_own_update on public.pending_notifications for update to authenticated
  using (student_account_id = dsq_my_student_id()) with check (student_account_id = dsq_my_student_id());
-- phone push subscriptions (instructor_id holds the learner's id for learners)
create policy owner_own on public.push_subscriptions for all to authenticated
  using (instructor_id = dsq_my_instructor_id() or instructor_id = dsq_my_student_id())
  with check (instructor_id = dsq_my_instructor_id() or instructor_id = dsq_my_student_id());
-- messages to admin (instructor reports; learner ratings are filed under their instructor)
create policy instructor_own on public.admin_messages for select to authenticated using (instructor_id = dsq_my_instructor_id());
create policy instructor_own_insert on public.admin_messages for insert to authenticated with check (instructor_id = dsq_my_instructor_id());
create policy instructor_own_update on public.admin_messages for update to authenticated
  using (instructor_id = dsq_my_instructor_id()) with check (instructor_id = dsq_my_instructor_id());
create policy student_insert on public.admin_messages for insert to authenticated
  with check (dsq_my_student_id() is not null and instructor_id = dsq_my_student_instructor());
-- block-booking credit (ids stored as text). Learners only read their own lines and can log a "please update" note.
create policy instructor_own on public.student_credit_ledger for all to authenticated
  using (instructor_id = dsq_my_instructor_id()::text or dsq_instr_owns_student(student_account_id) or dsq_instr_owns_profile(student_profile_id))
  with check (instructor_id = dsq_my_instructor_id()::text);
create policy student_own_read on public.student_credit_ledger for select to authenticated using (student_account_id = dsq_my_student_id()::text);
create policy instructor_own on public.student_credit_history for all to authenticated
  using (instructor_id = dsq_my_instructor_id()::text or dsq_instr_owns_student(student_account_id) or dsq_instr_owns_profile(student_profile_id))
  with check (instructor_id = dsq_my_instructor_id()::text);
create policy student_own_insert on public.student_credit_history for insert to authenticated
  with check (student_account_id = dsq_my_student_id()::text and actor_role = 'student' and action = 'reminder');
create policy instructor_own on public.student_credit_settings for all to authenticated
  using (instructor_id = dsq_my_instructor_id()::text) with check (instructor_id = dsq_my_instructor_id()::text);
create policy student_own_read on public.student_credit_settings for select to authenticated using (student_key = dsq_my_student_id()::text);

-- ── what a learner may change on their own rows ──
create or replace function public.dsq_student_row_guard() returns trigger language plpgsql as $$
declare k text; allowed text[]; o jsonb; n jsonb;
begin
  if dsq_my_student_id() is null or dsq_is_admin() then return new; end if;
  allowed := case tg_table_name
    when 'student_accounts' then array['full_name','phone','email','address','profile_photo_url','updated_at','last_login','last_seen','emergency_contact','emergency_phone',
                                       'notification_lesson_sms','notification_progress_sms','notification_msg_sms','email_source','email_added_at','draw_opt_in','draw_opt_in_at']
    when 'student_messages' then array['is_read','read_at']
    when 'lesson_confirmations' then array['student_confirmed','student_confirmed_at','status']
    when 'pending_notifications' then array['is_read']
    else array[]::text[] end;
  o := to_jsonb(old); n := to_jsonb(new);
  for k in select jsonb_object_keys(n) loop
    if (o->k) is distinct from (n->k) and not (k = any(allowed)) then
      raise exception 'You can''t change % here', k using errcode = '42501';
    end if;
  end loop;
  return new;
end $$;
do $$ declare t text; begin
  foreach t in array array['student_accounts','student_messages','lesson_confirmations','pending_notifications'] loop
    execute format('drop trigger if exists dsq_student_row_guard on public.%I', t);
    execute format('create trigger dsq_student_row_guard before update on public.%I for each row execute function public.dsq_student_row_guard()', t);
  end loop;
end $$;
