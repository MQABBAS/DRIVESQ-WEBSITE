-- DriveSQ LTD payment details (for referral-fee statements) moved out of admin.html / dashboard.html code.
-- Stored in an admin-only table; dsq_payment_details() answers only a signed-in admin or instructor.
-- (The row itself was loaded once with a temporary function that was dropped straight after; values are not kept in the repository.)
create table if not exists public.dsq_private_settings (key text primary key, value jsonb not null, updated_at timestamptz not null default now());
alter table public.dsq_private_settings enable row level security;
revoke all on public.dsq_private_settings from anon;
create policy "admin_only" on public.dsq_private_settings for all to authenticated using (dsq_is_admin()) with check (dsq_is_admin());
create or replace function public.dsq_payment_details() returns jsonb
language sql stable security definer set search_path = public as $$
  select value from dsq_private_settings where key = 'bank' and (dsq_is_admin() or dsq_my_instructor_id() is not null)
$$;
revoke all on function public.dsq_payment_details() from public, anon;
grant execute on function public.dsq_payment_details() to authenticated;
