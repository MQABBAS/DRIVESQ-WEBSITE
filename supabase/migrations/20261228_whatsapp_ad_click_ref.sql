-- WhatsApp enquiries that started from a Google ad click.
-- A visitor who clicked an ad (and accepted cookies) and then taps a WhatsApp button gets a short code added to the
-- pre-filled message, e.g. "Ad ref: G-7K2QXM". booking-capture.js saves the code with the Google click here first.
-- When that chat later becomes a waiting-list enquiry, the trigger below finds the code in the learner's own inbound
-- WhatsApp messages (wa_log) and writes the same "Google click: gclid:… @ …" line a website booking carries, so
-- keep_google_ad_click and the google-ads-feed function treat it exactly like a website booking.
-- Nothing is sent to anyone. Holds a click ID and a time only: no name, phone or message text. Kept 100 days.

create table if not exists public.wa_click_refs (
  ref text primary key,
  click_line text not null,
  created_at timestamptz not null default now()
);
alter table public.wa_click_refs enable row level security;
revoke all on public.wa_click_refs from anon, authenticated;

-- The website saves a code through this function only (it cannot read or change the table).
create or replace function public.save_wa_click_ref(p_ref text, p_kind text, p_value text, p_at timestamptz default null)
returns void language plpgsql security definer set search_path = public as $$
declare t timestamptz := coalesce(p_at, now());
begin
  if p_ref is null or p_ref !~ '^G-[A-HJ-NP-Z2-9]{6}$' then return; end if;
  if p_kind is null or p_kind not in ('gclid', 'gbraid', 'wbraid') then return; end if;
  if p_value is null or p_value !~ '^[A-Za-z0-9_.\-]{10,200}$' then return; end if;
  if t > now() + interval '1 day' or t < now() - interval '95 days' then t := now(); end if;
  insert into public.wa_click_refs (ref, click_line)
  values (p_ref, 'Google click: ' || p_kind || ':' || p_value || ' @ ' || to_char(t at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'))
  on conflict (ref) do nothing;
  delete from public.wa_click_refs where created_at < now() - interval '100 days';
end $$;
revoke all on function public.save_wa_click_ref(text, text, text, timestamptz) from public;
grant execute on function public.save_wa_click_ref(text, text, text, timestamptz) to anon, authenticated;

-- Add the Google click line to an enquiry whose learner sent a code on WhatsApp. Never blocks the save.
create or replace function public.wa_ref_to_google_click() returns trigger
language plpgsql security definer set search_path = public as $$
declare ph text; line text;
begin
  begin
    if coalesce(new.notes, '') like '%Google click: %' then return new; end if;
    ph := right(regexp_replace(coalesce(new.student_phone, ''), '\D', '', 'g'), 10);
    if length(ph) < 10 then return new; end if;
    select r.click_line into line
    from public.wa_log l
    join public.wa_click_refs r on r.ref = substring(upper(l.body) from 'AD REF: ?(G-[A-HJ-NP-Z2-9]{6})')
    where l.direction ilike 'in%'
      and l.created_at > now() - interval '90 days'
      and l.body ilike '%ad ref:%'
      and right(regexp_replace(coalesce(l.to_phone, ''), '\D', '', 'g'), 10) = ph
    order by l.created_at desc
    limit 1;
    if line is not null then
      new.notes := case when coalesce(new.notes, '') = '' then line else new.notes || E'\n' || line end;
    end if;
  exception when others then
    return new;
  end;
  return new;
end $$;
revoke all on function public.wa_ref_to_google_click() from public, anon, authenticated;

drop trigger if exists a_wa_ref_to_google_click on public.waiting_list;
create trigger a_wa_ref_to_google_click before insert or update of notes on public.waiting_list
for each row execute function public.wa_ref_to_google_click();
