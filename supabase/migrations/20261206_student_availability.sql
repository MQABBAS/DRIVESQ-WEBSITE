-- Student availability (which days and parts of the day suit them, and whether they want a message when a lesson slot opens at short notice).
-- Safe to re-run.
create table if not exists student_availability (
  id uuid primary key default gen_random_uuid(),
  student_account_id uuid unique,
  instructor_id uuid,
  days jsonb default '{}'::jsonb,        -- {"mon":["am","pm","eve"],"sat":["am"]}
  short_notice boolean default true,
  note text,
  updated_at timestamptz default now()
);
create index if not exists student_availability_instr on student_availability (instructor_id);
alter table student_availability enable row level security;
do $$ begin
  create policy "Allow all for student_availability" on student_availability for all using (true) with check (true);
exception when duplicate_object then null; end $$;
