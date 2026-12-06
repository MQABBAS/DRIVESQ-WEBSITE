-- After-lesson notes from the instructor (shared with the student) and the student's own reflective log.
-- Safe to re-run.
create table if not exists lesson_notes (
  id uuid primary key default gen_random_uuid(),
  instructor_id uuid,
  student_account_id uuid,
  student_profile_id uuid,
  student_name text,
  lesson_date date default current_date,
  topics jsonb default '[]'::jsonb,
  note text,
  next_focus text,
  instructor_rating integer,                   -- 1 to 5: how the lesson went
  shared boolean default true,                 -- the student can see it
  created_at timestamptz default now()
);
create index if not exists lesson_notes_acc on lesson_notes (student_account_id, lesson_date);
create index if not exists lesson_notes_instr on lesson_notes (instructor_id, lesson_date);
create table if not exists reflective_logs (
  id uuid primary key default gen_random_uuid(),
  student_account_id uuid,
  instructor_id uuid,
  lesson_note_id uuid,
  lesson_date date default current_date,
  confidence integer,                          -- 1 to 5: how the student felt it went
  went_well text,
  to_improve text,
  goal text,
  created_at timestamptz default now()
);
create index if not exists reflective_logs_acc on reflective_logs (student_account_id, lesson_date);
alter table lesson_notes enable row level security;
alter table reflective_logs enable row level security;
do $$ begin create policy "Allow all for lesson_notes" on lesson_notes for all using (true) with check (true); exception when duplicate_object then null; end $$;
do $$ begin create policy "Allow all for reflective_logs" on reflective_logs for all using (true) with check (true); exception when duplicate_object then null; end $$;
