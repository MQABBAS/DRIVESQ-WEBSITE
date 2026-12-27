-- Keep each website booking's Google ad click (gclid) even after the booking is removed from the waiting list.
-- booking-capture.js writes a line "Google click: gclid:XXXX @ 2026-12-27T21:11:18.000Z" into waiting_list.notes.
-- Admin's Remove button deletes the waiting_list row; this copy keeps the click so the Google Ads file
-- (google-ads-feed edge function) can still match the learner when they are confirmed booked in Referrals.
-- Server only: RLS on, no policies (the edge function uses the service role). Kept 100 days (Google takes 90).

create table if not exists public.google_ad_clicks (
  id bigserial primary key,
  waiting_list_id text unique,
  student_name text,
  student_phone text,
  click_line text not null,
  created_at timestamptz not null default now()
);
alter table public.google_ad_clicks enable row level security;
revoke all on public.google_ad_clicks from anon, authenticated;
create index if not exists google_ad_clicks_created_at on public.google_ad_clicks (created_at);

create or replace function public.keep_google_ad_click() returns trigger
language plpgsql security definer set search_path = public as $$
declare line text;
begin
  line := substring(coalesce(new.notes, '') from 'Google click: (?:gclid|gbraid|wbraid):[A-Za-z0-9_.\-]+(?: @ \S+)?');
  if line is null then return new; end if;
  insert into public.google_ad_clicks (waiting_list_id, student_name, student_phone, click_line, created_at)
  values (new.id::text, new.student_name, new.student_phone, line, coalesce(new.created_at, now()))
  on conflict (waiting_list_id) do update set click_line = excluded.click_line, student_phone = excluded.student_phone, student_name = excluded.student_name;
  delete from public.google_ad_clicks where created_at < now() - interval '100 days';
  return new;
end $$;
revoke all on function public.keep_google_ad_click() from public, anon, authenticated;

drop trigger if exists keep_google_ad_click on public.waiting_list;
create trigger keep_google_ad_click after insert or update of notes on public.waiting_list
for each row execute function public.keep_google_ad_click();

-- the clicks already in the waiting list
insert into public.google_ad_clicks (waiting_list_id, student_name, student_phone, click_line, created_at)
select id::text, student_name, student_phone,
       substring(notes from 'Google click: (?:gclid|gbraid|wbraid):[A-Za-z0-9_.\-]+(?: @ \S+)?'), created_at
from public.waiting_list
where notes like '%Google click: %' and created_at > now() - interval '100 days'
on conflict (waiting_list_id) do nothing;
