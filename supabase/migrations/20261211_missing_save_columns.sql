-- Columns the apps already write to but the live database does not have (found in the Dec 2026 audit).
-- admin.html "Save notes" on a student writes student_accounts.notes -> every save currently fails ("Failed to save notes").
-- admin.html finance panel reads and settles lessons.instructor_pay_settled -> the "owed to instructors" total and "mark settled" never work.
alter table if exists student_accounts add column if not exists notes text;
alter table if exists lessons add column if not exists instructor_pay_settled boolean default false;
