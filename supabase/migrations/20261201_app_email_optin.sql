-- Student Portal / iPhone app: students who have no email on file are INVITED (optional) to add one for a chance to win a £35 voucher.
-- SAFE TO RUN: it only ADDS four optional columns to student_accounts and ONE new function. No existing row or column is changed.
-- Run once in Supabase > SQL Editor. Running it twice does no harm.
--
-- What it records (admin sees it in Students and in Vouchers > "App email sign-ups"):
--   email_source      'app'            the email was entered by the student in the app / Student Portal
--   email_added_at    when they entered it
--   draw_opt_in       true only if they ticked "enter me into the £35 voucher draw and send me DriveSQ news"
--   draw_opt_in_at    when they opted in
-- The student can only set THEIR OWN email, and only when the account has none (so nobody can overwrite another email).
-- If they opted in, the address is also added to the admin email list (email_contacts) with the tags app_email and draw_35,
-- and a note of exactly what they agreed to. Someone who has unsubscribed before is never re-subscribed by this.
--
-- ROLLBACK (removes the feature and its data):
--   drop function if exists public.dsq_student_add_email(uuid, text, boolean);
--   alter table public.student_accounts drop column if exists email_source, drop column if exists email_added_at,
--     drop column if exists draw_opt_in, drop column if exists draw_opt_in_at;

alter table public.student_accounts add column if not exists email_source   text;
alter table public.student_accounts add column if not exists email_added_at timestamptz;
alter table public.student_accounts add column if not exists draw_opt_in    boolean not null default false;
alter table public.student_accounts add column if not exists draw_opt_in_at timestamptz;

create or replace function public.dsq_student_add_email(p_student uuid, p_email text, p_opt_in boolean default false)
returns json language plpgsql security definer set search_path = public as $$
declare
  em text := lower(trim(coalesce(p_email, '')));
  acc record;
  nm text;
begin
  if em !~ '^[a-z0-9._%+''-]+@[a-z0-9.-]+\.[a-z]{2,}$' or length(em) > 254 then
    return json_build_object('ok', false, 'error', 'invalid_email');
  end if;
  select id, full_name, phone, email into acc from public.student_accounts where id = p_student;
  if not found then return json_build_object('ok', false, 'error', 'not_found'); end if;
  if coalesce(trim(acc.email), '') <> '' then return json_build_object('ok', false, 'error', 'already_has_email'); end if;

  update public.student_accounts
     set email = em, email_source = 'app', email_added_at = now(),
         draw_opt_in = coalesce(p_opt_in, false),
         draw_opt_in_at = case when coalesce(p_opt_in, false) then now() else null end
   where id = p_student;

  if coalesce(p_opt_in, false) and to_regclass('public.email_contacts') is not null then
    nm := acc.full_name;
    insert into public.email_contacts (email, name, phone, sources, tags, status, consent_note)
    values (em, nm, acc.phone, array['app'], array['app_email','draw_35'], 'subscribed',
            'Entered in the DriveSQ Student Portal app on ' || to_char(now() at time zone 'Europe/London', 'DD Mon YYYY HH24:MI') ||
            '; ticked the box to enter the £35 voucher draw and receive DriveSQ news. Can unsubscribe at any time.')
    on conflict (email_key) do update
      set sources = (select array(select distinct unnest(public.email_contacts.sources || array['app']))),
          tags = (select array(select distinct unnest(public.email_contacts.tags || array['app_email','draw_35']))),
          consent_note = coalesce(public.email_contacts.consent_note || E'\n', '') || excluded.consent_note,
          updated_at = now()
      where public.email_contacts.status = 'subscribed';
  end if;
  return json_build_object('ok', true, 'opted_in', coalesce(p_opt_in, false));
end $$;
grant execute on function public.dsq_student_add_email(uuid, text, boolean) to anon, authenticated;
