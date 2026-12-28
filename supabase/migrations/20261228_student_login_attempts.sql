-- rate limit for the student-login function (attempts per device address)
create table if not exists public.student_login_attempts (id bigserial primary key, ip text not null, at timestamptz not null default now());
create index if not exists student_login_attempts_ip_at on public.student_login_attempts (ip, at);
alter table public.student_login_attempts enable row level security;
revoke all on public.student_login_attempts from anon, authenticated;
create policy "admin_only" on public.student_login_attempts for all to authenticated using (dsq_is_admin()) with check (dsq_is_admin());
