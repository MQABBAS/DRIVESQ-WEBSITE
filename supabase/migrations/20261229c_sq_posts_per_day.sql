-- SQ Studio: each channel can post several videos a day. sent_today counts how many of today's times are used (it only means anything when last_run_date is today).
alter table public.sq_channels add column if not exists posts_per_day int not null default 1 check (posts_per_day between 1 and 10);
alter table public.sq_channels add column if not exists sent_today int not null default 0;
update public.sq_channels set sent_today = 1 where last_run_date = (now() at time zone coalesce(tz, 'Europe/London'))::date and sent_today = 0;
