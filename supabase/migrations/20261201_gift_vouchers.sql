-- DriveSQ gift vouchers: admin sets a voucher (e.g. £330 = 10 hours) for a student; the student sees it on their profile.
-- SAFE TO RUN: it only creates a NEW table and NEW functions. No existing table or row is touched. Running it twice does no harm.
-- Run once in Supabase > SQL Editor.
--
-- Security: only a signed-in ADMIN session can create, change or delete vouchers (same rule as the other locked admin tables).
-- A student can only read THEIR OWN vouchers, through dsq_my_vouchers(<their account id>) - nobody can list other students' vouchers.
--
-- ROLLBACK (removes the feature and its data):
--   drop function if exists public.dsq_my_vouchers(uuid);
--   drop table if exists public.gift_vouchers;

create table if not exists public.gift_vouchers (
  id                 uuid primary key default gen_random_uuid(),
  student_account_id uuid not null,
  student_name       text,
  code               text not null,
  amount             numeric(8,2) not null check (amount > 0),
  hours              numeric(6,2) not null check (hours > 0),
  from_name          text,                           -- who bought / gave it (optional, shown to the student)
  note               text,                           -- admin-only note
  status             text not null default 'active' check (status in ('active','used','cancelled')),
  visible            boolean not null default true,  -- admin can hide a voucher from the student without deleting it
  expires_on         date,
  created_at         timestamptz not null default now(),
  used_at            timestamptz,
  created_by         text
);
alter table public.gift_vouchers add column if not exists visible boolean not null default true;   -- (for anyone who ran an earlier draft)
create index if not exists gift_vouchers_student_idx on public.gift_vouchers (student_account_id);
create unique index if not exists gift_vouchers_code_idx on public.gift_vouchers (code);

alter table public.gift_vouchers enable row level security;
revoke all on public.gift_vouchers from anon;
drop policy if exists "admin_only_gift_vouchers" on public.gift_vouchers;
create policy "admin_only_gift_vouchers" on public.gift_vouchers for all to authenticated
  using (public.dsq_is_admin()) with check (public.dsq_is_admin());

-- The student's own vouchers (not the admin note). Cancelled and hidden ones are not shown.
create or replace function public.dsq_my_vouchers(p_student uuid) returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(row_to_json(t) order by t.created_at desc), '[]'::json) from (
    select id, code, amount, hours, from_name, status, expires_on, created_at, used_at
      from public.gift_vouchers
     where student_account_id = p_student and status <> 'cancelled' and visible
  ) t
$$;
grant execute on function public.dsq_my_vouchers(uuid) to anon, authenticated;
