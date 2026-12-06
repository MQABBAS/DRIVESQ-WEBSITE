-- Automatic driving-test reminders (7 days, 2 days, the evening before, the morning of): remembers what was sent so nothing is sent twice.
-- Safe to re-run.
create table if not exists test_reminders (
  id uuid primary key default gen_random_uuid(),
  test_id uuid,
  who text,                  -- student | instructor
  reminder_key text,         -- e.g. t2d:2026-12-10 09:40
  sent_at timestamptz default now(),
  unique (test_id, who, reminder_key)
);
alter table test_reminders enable row level security;
do $$ begin
  create policy "Allow all for test_reminders" on test_reminders for all using (true) with check (true);
exception when duplicate_object then null; end $$;
