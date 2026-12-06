-- Instructor business books: expenses, extra income and mileage (lesson payments are read from the calendar).
create table if not exists instructor_books (
  id uuid primary key default gen_random_uuid(),
  instructor_id uuid not null,
  kind text not null,                          -- expense | income | mileage
  entry_date date not null default current_date,
  category text,
  amount numeric default 0,                    -- pounds (expense / income)
  miles numeric,                               -- mileage entries
  description text,
  created_at timestamptz default now()
);
create index if not exists instructor_books_instr on instructor_books (instructor_id, entry_date);
alter table instructor_books enable row level security;
do $$ begin create policy "Allow all for instructor_books" on instructor_books for all using (true) with check (true); exception when duplicate_object then null; end $$;
