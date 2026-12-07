-- STEP 1 of 2 for server-checked instructor logins. Safe to run now: it only ADDS things; nothing stops working.
-- instructor_credentials: the PBKDF2 hash the instructor-login function checks. Nobody but the server function can touch it (RLS on, no policies).
create table if not exists instructor_credentials (
  instructor_id uuid primary key,
  pw_hash text not null,
  updated_at timestamptz not null default now()
);
alter table instructor_credentials enable row level security;

-- instructor_secrets: the admin's own copy of each instructor's password (so "Send login details" keeps working).
-- Only a signed-in admin (and the server functions) can read it; the public website key cannot. Needs the "secure admin session" steps (20261128_admin_secure_1.sql) first.
create table if not exists instructor_secrets (
  instructor_id uuid primary key,
  password text,
  updated_at timestamptz not null default now()
);
alter table instructor_secrets enable row level security;
do $$ declare p record; begin
  for p in select policyname from pg_policies where schemaname='public' and tablename='instructor_secrets' loop execute format('drop policy %I on public.instructor_secrets', p.policyname); end loop;
  execute 'create policy "admin_only" on public.instructor_secrets for all to authenticated using (dsq_is_admin()) with check (dsq_is_admin())';
end $$;

create table if not exists instructor_login_attempts (
  id bigint generated always as identity primary key,
  badge text not null,
  at timestamptz not null default now()
);
create index if not exists instructor_login_attempts_idx on instructor_login_attempts (badge, at desc);
alter table instructor_login_attempts enable row level security;
