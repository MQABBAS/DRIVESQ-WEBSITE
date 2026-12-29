-- SQ Studio channels: each channel is its own project with its own queue, connected accounts and posting settings.
-- The existing queue, accounts and settings become the first channel. Safe to run more than once.

create table if not exists sq_channels (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  about text not null default '',
  hashtags text not null default '',
  enabled boolean not null default false,
  post_time time not null default '17:00',
  tz text not null default 'Europe/London',
  platforms jsonb not null default '{"youtube": true, "instagram": true, "tiktok": true}',
  tiktok_privacy text not null default '',
  tiktok_ai_label boolean not null default true,
  last_run_date date,
  created_at timestamptz not null default now()
);
alter table sq_channels enable row level security;
revoke all on sq_channels from anon;
drop policy if exists sq_channels_admin on sq_channels;
create policy sq_channels_admin on sq_channels for all to authenticated using (dsq_is_admin()) with check (dsq_is_admin());

do $$
declare first_id uuid;
begin
  if not exists (select 1 from sq_channels) then
    if to_regclass('public.sq_settings') is not null then
      execute $q$insert into sq_channels (name, about, hashtags, enabled, post_time, tz, platforms, tiktok_privacy, tiktok_ai_label, last_run_date)
        select 'DriveSQ', 'DriveSQ, a driving school in Greater Manchester. Short driving tips for learner drivers. Invite viewers to book lessons at drivesq.co.uk.',
               '#drivingtest #learnerdriver #drivinglessons #highwaycode #drivesq #manchester', enabled, post_time, tz, platforms, tiktok_privacy, tiktok_ai_label, last_run_date from sq_settings where id = 1$q$;
    end if;
    if not exists (select 1 from sq_channels) then insert into sq_channels (name) values ('DriveSQ'); end if;
  end if;
  select id into first_id from sq_channels order by created_at limit 1;

  alter table sq_videos add column if not exists channel_id uuid references sq_channels(id) on delete cascade;
  update sq_videos set channel_id = first_id where channel_id is null;
  alter table sq_videos alter column channel_id set not null;

  alter table sq_accounts add column if not exists channel_id uuid references sq_channels(id) on delete cascade;
  update sq_accounts set channel_id = first_id where channel_id is null;
  alter table sq_accounts alter column channel_id set not null;
  alter table sq_accounts drop constraint if exists sq_accounts_pkey;
  alter table sq_accounts add primary key (channel_id, platform);

  alter table sq_tokens add column if not exists channel_id uuid references sq_channels(id) on delete cascade;
  update sq_tokens set channel_id = first_id where channel_id is null;
  alter table sq_tokens alter column channel_id set not null;
  alter table sq_tokens drop constraint if exists sq_tokens_pkey;
  alter table sq_tokens add primary key (channel_id, platform);

  alter table sq_oauth_states add column if not exists channel_id uuid references sq_channels(id) on delete cascade;
end $$;

drop index if exists sq_videos_queue;
create index if not exists sq_videos_queue on sq_videos (channel_id, status, position);
drop table if exists sq_settings;
