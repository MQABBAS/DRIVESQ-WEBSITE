-- Everything a student sent with their website booking (full message, Google click, source, page, consent...)
-- kept admin-only, so it can be shown in the admin student profile ("Extras") but is never passed to instructors.
-- Copied automatically from waiting_list.notes, so it survives the booking being removed from the list.
create table if not exists public.student_booking_extras (
  id bigserial primary key,
  waiting_list_id text unique,
  student_name text,
  student_phone text,
  details text not null,
  created_at timestamptz not null default now()
);
alter table public.student_booking_extras enable row level security;
revoke all on public.student_booking_extras from anon;
drop policy if exists "admin_only" on public.student_booking_extras;
create policy "admin_only" on public.student_booking_extras for all to authenticated using (dsq_is_admin()) with check (dsq_is_admin());
create index if not exists student_booking_extras_phone on public.student_booking_extras (right(regexp_replace(coalesce(student_phone,''), '\D', '', 'g'), 10));

create or replace function public.keep_student_booking_extras() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(new.notes, '') = '' then return new; end if;
  insert into public.student_booking_extras (waiting_list_id, student_name, student_phone, details, created_at)
  values (new.id::text, new.student_name, new.student_phone, new.notes, coalesce(new.created_at, now()))
  on conflict (waiting_list_id) do update set details = excluded.details, student_name = excluded.student_name, student_phone = excluded.student_phone;
  return new;
end $$;
revoke all on function public.keep_student_booking_extras() from public, anon, authenticated;

drop trigger if exists keep_student_booking_extras on public.waiting_list;
create trigger keep_student_booking_extras after insert or update of notes, student_name, student_phone on public.waiting_list
for each row execute function public.keep_student_booking_extras();

insert into public.student_booking_extras (waiting_list_id, student_name, student_phone, details, created_at)
select id::text, student_name, student_phone, notes, created_at from public.waiting_list where coalesce(notes, '') <> ''
on conflict (waiting_list_id) do nothing;
