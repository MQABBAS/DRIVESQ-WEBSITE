-- A referral fee typed by hand in admin is kept exactly as typed.
-- Only fees written by the automatic paths (auto-assign, edge functions) follow the standard fee (25 until 31 Dec 2026, 30 from 1 Jan 2027).
create or replace function public.referral_fee_30()
returns trigger language plpgsql set search_path to 'public' as $function$
declare who text := '';
begin
  begin who := coalesce(current_setting('request.jwt.claims', true)::json->>'role', ''); exception when others then who := ''; end;
  if who in ('anon', 'authenticated') then return new; end if;
  new.amount := public.referral_fee_now(new.amount, coalesce(new.created_at, now()));
  return new;
end $function$;
