-- TEMPORARY (29 Dec 2026), asked for by the owner: the App Store app (v1.1) still uses the old sign-in and reads these
-- tables with the public key, so the 28 Dec lock stopped every learner using it. This gives the public key its access back.
-- The secure sign-in and its rules stay in place for the website. UNDO once app v1.2 is live: see the bottom of this file.
do $$ declare t text; begin
  foreach t in array array['admin_messages','gift_vouchers','instructor_change_requests','lesson_confirmations','lesson_notes','lessons',
    'pending_notifications','push_subscriptions','reflective_logs','reschedule_requests','student_accounts','student_availability',
    'student_credit_history','student_credit_ledger','student_credit_settings','student_lesson_feedback','student_messages','student_profiles',
    'student_progress','student_test_dates','student_tests','student_theory_mock_results','student_theory_progress','student_topic_ratings'] loop
    continue when to_regclass('public.'||t) is null;   -- a few of these were never created
    execute format('grant select, insert, update, delete on public.%I to anon', t);
    execute format('drop policy if exists legacy_app_anon on public.%I', t);
    execute format('create policy legacy_app_anon on public.%I for all to anon using (true) with check (true)', t);
  end loop;
end $$;
grant execute on function public.dsq_my_vouchers(uuid), public.dsq_student_add_email(uuid, text, boolean),
  public.get_or_create_student_account(uuid, text, text), public.seed_student_progress(uuid, uuid, numeric),
  public.upsert_student_progress(uuid, uuid, numeric, numeric, text, text), public.upsert_topic_rating(uuid, uuid, text, text, integer) to anon;
-- the two guarded functions: let the old app (public key, no session) through as before
do $$ declare d text; begin
  select pg_get_functiondef('public.dsq_student_add_email(uuid,text,boolean)'::regprocedure) into d;
  if position('legacy_app' in d) = 0 then
    d := replace(d, 'if not (dsq_is_admin() or p_student = dsq_my_student_id()) then',
                    'if not (dsq_is_admin() or p_student = dsq_my_student_id() or coalesce(auth.role(),'''') = ''anon'' /* legacy_app */) then');
    if position('legacy_app' in d) = 0 then raise exception 'add_email: not patched'; end if;
    execute d;
  end if;
  select pg_get_functiondef('public.dsq_my_vouchers(uuid)'::regprocedure) into d;
  if position('legacy_app' in d) = 0 then
    d := replace(d, 'and (dsq_is_admin() or p_student = dsq_my_student_id()',
                    'and (coalesce(auth.role(),'''') = ''anon'' /* legacy_app */ or dsq_is_admin() or p_student = dsq_my_student_id()');
    if position('legacy_app' in d) = 0 then raise exception 'vouchers: not patched'; end if;
    execute d;
  end if;
end $$;
-- saving a row runs a check that calls these; the public key needs to be able to run them
grant execute on function public.dsq_my_student_id(), public.dsq_is_admin(), public.dsq_my_instructor_id() to anon;

-- TO UNDO (re-lock): for each table above: drop policy legacy_app_anon; revoke all from anon. Revoke execute on the six
-- functions (and dsq_my_student_id, dsq_is_admin, dsq_my_instructor_id) from anon, and remove the two "legacy_app" conditions.
