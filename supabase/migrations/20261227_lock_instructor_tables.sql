-- Security stage 2 (27 Dec 2026): tables only the instructor portal and admin use.
-- An instructor (secure session from the instructor-login function) sees and changes only their own rows; admin sees all;
-- the public website key sees nothing. Server functions (auto-assign, reminders, emails) use the service role and are unaffected.
-- The student app does not use any of these tables. ref.html uses dsq_ref_get / dsq_ref_update instead of the referrals table.
-- UNDO for one table if something breaks:  create policy tmp_open on public.<table> for all using (true) with check (true); grant all on public.<table> to anon;

create or replace function public.dsq_my_instructor_id() returns uuid
language sql stable set search_path = public as $$
  select case when (auth.jwt() -> 'app_metadata' ->> 'role') = 'instructor'
              then nullif(auth.jwt() -> 'app_metadata' ->> 'instructor_id', '')::uuid end
$$;
grant execute on function public.dsq_my_instructor_id() to authenticated;

do $$ declare t text; p record; begin
  foreach t in array array['instructor_availability','lesson_reminders','referrals','student_link_events','student_requests','transfer_requests'] loop
    for p in select policyname from pg_policies where schemaname='public' and tablename=t loop
      execute format('drop policy %I on public.%I', p.policyname, t);
    end loop;
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('create policy "admin_all" on public.%I for all to authenticated using (dsq_is_admin()) with check (dsq_is_admin())', t);
  end loop;
end $$;

create policy "instructor_own" on public.instructor_availability for all to authenticated
  using (instructor_id = dsq_my_instructor_id()) with check (instructor_id = dsq_my_instructor_id());
create policy "instructor_own" on public.lesson_reminders for all to authenticated
  using (instructor_id = dsq_my_instructor_id()) with check (instructor_id = dsq_my_instructor_id());
create policy "instructor_own" on public.student_requests for all to authenticated
  using (instructor_id = dsq_my_instructor_id()) with check (instructor_id = dsq_my_instructor_id());
create policy "instructor_own" on public.transfer_requests for all to authenticated
  using (from_instructor_id = dsq_my_instructor_id() or to_instructor_id = dsq_my_instructor_id())
  with check (from_instructor_id = dsq_my_instructor_id());
create policy "instructor_read_own" on public.referrals for select to authenticated using (instructor_id = dsq_my_instructor_id());
create policy "instructor_update_own" on public.referrals for update to authenticated
  using (instructor_id = dsq_my_instructor_id()) with check (instructor_id = dsq_my_instructor_id());
create policy "instructor_read_own" on public.student_link_events for select to authenticated
  using (instructor_id = dsq_my_instructor_id()
         or student_code in (select a.student_code from student_accounts a where a.instructor_id = dsq_my_instructor_id()));

-- An instructor may only change the reply fields of their referral (what the portal's "has the student booked?" buttons
-- change). Money, paid/cancelled state and who it belongs to can only be changed by admin or the server.
create or replace function public.dsq_referral_instructor_guard() returns trigger
language plpgsql set search_path = public as $$
declare k record;
begin
  if dsq_my_instructor_id() is null or dsq_is_admin() then return new; end if;
  k := new;
  new := old;
  new.reply_status := k.reply_status; new.reply_note := k.reply_note; new.replied_at := k.replied_at;
  new.admin_notes := k.admin_notes; new.flag_color := k.flag_color; new.admin_notified := k.admin_notified;
  return new;
end $$;
drop trigger if exists dsq_referral_instructor_guard on public.referrals;
create trigger dsq_referral_instructor_guard before update on public.referrals for each row execute function public.dsq_referral_instructor_guard();
