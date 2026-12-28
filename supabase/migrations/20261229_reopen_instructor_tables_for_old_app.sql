-- TEMPORARY (29 Dec 2026), asked for by the owner: roll back the instructor locks so the App Store app (v1.1) works.
-- The old app signs instructors in by reading the instructors table with the public key and comparing the readable
-- password copy, then reads and saves everything with the public key. This puts that back as it was before 27 Dec.
-- The secure sign-in (instructor-login) keeps working alongside and keeps both copies in step.
-- UNDO once app v1.2 is live: run 20261227_instructor_passwords_wipe.sql again, drop every legacy_app_anon policy,
-- revoke all on these tables from anon, then re-run the column grant in 20261228_lock_instructors_table.sql.
do $$ declare t text; begin
  foreach t in array array['instructors','instructor_availability','lesson_reminders','referrals','student_link_events','student_requests','transfer_requests'] loop
    continue when to_regclass('public.'||t) is null;
    execute format('grant select, insert, update, delete on public.%I to anon', t);
    execute format('drop policy if exists legacy_app_anon on public.%I', t);
    execute format('create policy legacy_app_anon on public.%I for all to anon using (true) with check (true)', t);
  end loop;
end $$;
-- the readable password copies the old app compares against (taken from the admin's own copy)
update public.instructors i
   set password = s.password,
       password_hash = translate(encode(convert_to(s.password, 'UTF8'), 'base64'), E'\n', '')
  from public.instructor_secrets s
 where s.instructor_id = i.id and coalesce(s.password, '') <> '' and i.password_hash = 'migrated';
-- the old app's "forgot password"
grant execute on function public.reset_instructor_password(text, text, text) to anon, authenticated;
