-- Security (28 Dec 2026): the instructors table.
-- Before: anyone with the public website key could read, change or DELETE any instructor (all columns).
-- Now:
--  * public key: read only id, full name, phone and photo (the student app shows a learner their instructor). Nothing else, no writes.
--    (The student app will move to its own secure session in the next stage; then even this can be narrowed.)
--  * an instructor (secure session): reads and edits only their own row; status, model, admin notes, blocking etc. can't be changed by them.
--    Other instructors' names for the transfer list come from dsq_instructor_names().
--  * admin: everything. Server functions (auto-assign, emails) use the service role: unaffected.
do $$ declare p record; begin
  for p in select policyname from pg_policies where schemaname='public' and tablename='instructors' loop
    execute format('drop policy %I on public.instructors', p.policyname);
  end loop;
end $$;
alter table public.instructors enable row level security;
revoke all on public.instructors from anon;
revoke all on public.instructors from public;   -- it also gave DELETE to everyone
grant select (id, full_name, phone, profile_photo_url) on public.instructors to anon;
create policy "public_basic_read" on public.instructors for select to anon using (true);
create policy "admin_all" on public.instructors for all to authenticated using (dsq_is_admin()) with check (dsq_is_admin());
create policy "instructor_own_read" on public.instructors for select to authenticated using (id = dsq_my_instructor_id());
create policy "instructor_own_update" on public.instructors for update to authenticated using (id = dsq_my_instructor_id()) with check (id = dsq_my_instructor_id());

create or replace function public.dsq_instructor_names() returns table (id uuid, full_name text)
language sql stable security definer set search_path = public as $$
  select i.id, i.full_name from instructors i
  where i.status = 'approved' and (dsq_my_instructor_id() is not null or dsq_is_admin()) order by i.full_name
$$;
revoke all on function public.dsq_instructor_names() from public, anon;
grant execute on function public.dsq_instructor_names() to authenticated;

-- an instructor may only change their own profile details (what the portal's profile screen saves)
create or replace function public.dsq_instructor_self_guard() returns trigger
language plpgsql set search_path = public as $$
declare k record;
begin
  if dsq_my_instructor_id() is null or dsq_is_admin() then return new; end if;
  k := new; new := old;
  new.full_name := k.full_name; new.phone := k.phone; new.email := k.email; new.area := k.area;
  new.car_make := k.car_make; new.car_model := k.car_model; new.car_plate := k.car_plate; new.car_type := k.car_type;
  new.car_photo_url := k.car_photo_url; new.car_photo_urls := k.car_photo_urls; new.profile_photo_url := k.profile_photo_url;
  new.badge_photo_url := k.badge_photo_url; new.badge_expiry := k.badge_expiry; new.coverage_postcodes := k.coverage_postcodes;
  new.last_login := k.last_login;
  return new;
end $$;
drop trigger if exists dsq_instructor_self_guard on public.instructors;
create trigger dsq_instructor_self_guard before update on public.instructors for each row execute function public.dsq_instructor_self_guard();
