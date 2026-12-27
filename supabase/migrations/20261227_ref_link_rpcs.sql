-- ref.html (the "one tap, no login" student update link sent to instructors) reads and updates ONE referral through
-- these two functions, so the referrals table itself can be closed to the public key. The referral id in the link
-- (a random uuid) is the only key; only the fields the page needs are returned, and only the reply fields can change.
create or replace function public.dsq_ref_get(p_id uuid) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('id', r.id, 'instructor_id', r.instructor_id, 'student_name', r.student_name, 'created_at', r.created_at,
    'flag_color', r.flag_color, 'is_cancelled', r.is_cancelled, 'is_paid', r.is_paid, 'reply_status', r.reply_status,
    'instructor_name', i.full_name)
  from referrals r left join instructors i on i.id = r.instructor_id where r.id = p_id
$$;
create or replace function public.dsq_ref_update(p_id uuid, p_reply text, p_note text, p_line text, p_flag text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if p_reply not in ('booked','not_yet','unreachable','not_interested','left') then return false; end if;
  if p_flag is not null and p_flag not in ('green','purple','red') then return false; end if;
  update referrals set reply_status = p_reply, reply_note = nullif(left(coalesce(p_note,''), 400), ''), replied_at = now(),
    admin_notes = concat_ws(E'\n', nullif(admin_notes, ''), nullif(left(coalesce(p_line,''), 600), '')),
    flag_color = coalesce(p_flag, flag_color)
  where id = p_id and not coalesce(is_cancelled, false);
  return found;
end $$;
revoke all on function public.dsq_ref_get(uuid), public.dsq_ref_update(uuid, text, text, text, text) from public;
grant execute on function public.dsq_ref_get(uuid), public.dsq_ref_update(uuid, text, text, text, text) to anon, authenticated;
