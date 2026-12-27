-- Adding a lesson used to OVERWRITE the student's saved notes, pick-up address and lesson type with the lesson's
-- values (often blank / the 'Manual' default), wiping details from the booking. Now a lesson only fills in blanks.
create or replace function public.sync_roster_from_lesson() returns trigger
language plpgsql security definer set search_path = public as $function$
begin
  if new.instructor_id is null then return new; end if;
  insert into public.student_profiles (id, instructor_id, name, phone, address, lesson_type, notes, created_at, updated_at)
  values (gen_random_uuid(), new.instructor_id, new.student_name, new.student_phone, new.pickup_address, new.lesson_type, new.notes, now(), now())
  on conflict (instructor_id, name, coalesce(phone, ''))
  do update set
    address     = coalesce(nullif(student_profiles.address, ''), excluded.address),
    lesson_type = coalesce(nullif(student_profiles.lesson_type, ''), excluded.lesson_type),
    notes       = coalesce(nullif(student_profiles.notes, ''), excluded.notes),
    updated_at  = now();
  return new;
end $function$;
revoke execute on function public.sync_roster_from_lesson() from public, anon, authenticated;
