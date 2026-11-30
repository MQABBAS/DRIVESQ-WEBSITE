-- DriveSQ lesson reminders for instructors: runs the "lesson-reminders" function every 10 minutes.
-- Same method as your weekly summary (pg_cron + pg_net). If either extension line errors, turn it on in
-- Supabase > Database > Extensions (search "pg_cron" and "pg_net") and run this file again.
-- SAFE TO RUN: it only adds one schedule. Running it twice replaces the schedule, it does not double it.
-- Deploy the function FIRST (Edge Functions > lesson-reminders), then run this.
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule('dsq-lesson-reminders') where exists (select 1 from cron.job where jobname = 'dsq-lesson-reminders');
select cron.schedule('dsq-lesson-reminders', '*/10 * * * *', $job$
  select net.http_post(
    url := 'https://vwvbfqrlumvoabzkjxoa.supabase.co/functions/v1/lesson-reminders',
    headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ3dmJmcXJsdW12b2FiemtqeG9hIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODExNzQ4MzgsImV4cCI6MjA5Njc1MDgzOH0.c5UNle-sh1DYuyqaNYvG9r9ru74EMP89uhdteQu2qho'),
    body := '{}'::jsonb);
$job$);

-- ROLLBACK (to stop the reminders at any time):
--   select cron.unschedule('dsq-lesson-reminders');
