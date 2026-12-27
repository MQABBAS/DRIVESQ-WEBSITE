-- From 1 January 2027 (UK time) the standard referral fee is £30.
-- Admin and the WhatsApp bot already pick £30 in their own code, but the live WhatsApp function may be an older
-- version, so the database makes sure: a new referral recorded at the old standard £25 on/after that date is stored as £30.
-- Other amounts (£0 franchise, £40 or any fee set by hand) are left alone. Only new rows; existing referrals keep their fee.
create or replace function public.referral_fee_now(amount numeric, at timestamptz) returns numeric
language sql stable set search_path = public as $$
  select case when amount = 25 and (coalesce(at, now()) at time zone 'Europe/London')::date >= date '2027-01-01' then 30::numeric else amount end
$$;

create or replace function public.referral_fee_30() returns trigger
language plpgsql set search_path = public as $$
begin
  new.amount := public.referral_fee_now(new.amount, coalesce(new.created_at, now()));
  return new;
end $$;
revoke all on function public.referral_fee_30() from public, anon, authenticated;

drop trigger if exists referral_fee_30 on public.referrals;
create trigger referral_fee_30 before insert on public.referrals
for each row execute function public.referral_fee_30();
