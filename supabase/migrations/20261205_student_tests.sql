-- Driving test manager: the instructor records each student's test (date, time, centre) and the result.
-- Safe to re-run.
create table if not exists student_tests (
  id uuid primary key default gen_random_uuid(),
  instructor_id uuid,
  student_account_id uuid,
  student_profile_id uuid,
  student_name text,
  student_phone text,
  test_type text default 'practical',          -- practical | theory | retest
  test_date date,
  test_time text,                              -- 'HH:MM'
  centre text,
  booking_ref text,
  car text default 'instructor',               -- instructor | own
  notes text,
  status text default 'booked',                -- booked | passed | failed | cancelled
  minor_faults integer,
  serious_faults jsonb default '[]'::jsonb,
  dangerous_faults jsonb default '[]'::jsonb,
  examiner_action boolean default false,
  result_notes text,
  attempt integer default 1,
  created_by text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create index if not exists student_tests_instr_date on student_tests (instructor_id, test_date);
create index if not exists student_tests_acc on student_tests (student_account_id);
alter table student_tests enable row level security;
do $$ begin
  create policy "Allow all for student_tests" on student_tests for all using (true) with check (true);
exception when duplicate_object then null; end $$;
