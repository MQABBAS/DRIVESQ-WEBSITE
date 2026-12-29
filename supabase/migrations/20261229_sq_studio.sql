-- SQ Studio: queue of short videos and automatic daily posting to YouTube, Instagram and TikTok.
-- Safe to run more than once. Adds new tables only; nothing existing is changed.

create table if not exists sq_videos (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  caption text not null default '',
  hashtags text not null default '',
  storage_path text not null unique,
  bytes bigint,
  position double precision not null default 0,
  status text not null default 'queued' check (status in ('queued', 'sent')),
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
create index if not exists sq_videos_queue on sq_videos (status, position);

create table if not exists sq_posts (
  id uuid primary key default gen_random_uuid(),
  video_id uuid not null references sq_videos(id) on delete cascade,
  platform text not null check (platform in ('youtube', 'instagram', 'tiktok')),
  status text not null default 'pending' check (status in ('pending', 'processing', 'posted', 'failed')),
  external_id text,
  url text,
  error text,
  attempts int not null default 0,
  state jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (video_id, platform)
);
create index if not exists sq_posts_open on sq_posts (status) where status in ('pending', 'processing');

create table if not exists sq_settings (
  id int primary key check (id = 1),
  enabled boolean not null default false,
  post_time time not null default '17:00',
  tz text not null default 'Europe/London',
  platforms jsonb not null default '{"youtube": true, "instagram": true, "tiktok": true}',
  tiktok_privacy text not null default '',
  tiktok_ai_label boolean not null default true,
  last_run_date date
);
insert into sq_settings (id) values (1) on conflict do nothing;

-- What the page may show about each connected account. Never holds a token.
create table if not exists sq_accounts (
  platform text primary key check (platform in ('youtube', 'instagram', 'tiktok')),
  account_name text,
  account_id text,
  connected_at timestamptz not null default now(),
  last_error text
);

-- Server only: sign-in tokens, sign-in round-trip states and the scheduler's own key. No policies, so only the server functions can read them.
create table if not exists sq_tokens (
  platform text primary key,
  access_token text,
  refresh_token text,
  access_expires timestamptz,
  refresh_expires timestamptz
);
create table if not exists sq_oauth_states (state text primary key, platform text not null, created_at timestamptz not null default now());
create table if not exists sq_secrets (key text primary key, value text not null);
insert into sq_secrets (key, value) values ('cron', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')) on conflict do nothing;

alter table sq_videos enable row level security;
alter table sq_posts enable row level security;
alter table sq_settings enable row level security;
alter table sq_accounts enable row level security;
alter table sq_tokens enable row level security;
alter table sq_oauth_states enable row level security;
alter table sq_secrets enable row level security;
revoke all on sq_tokens, sq_oauth_states, sq_secrets from anon, authenticated;
revoke all on sq_videos, sq_posts, sq_settings, sq_accounts from anon;

drop policy if exists sq_videos_admin on sq_videos;
create policy sq_videos_admin on sq_videos for all to authenticated using (dsq_is_admin()) with check (dsq_is_admin());
drop policy if exists sq_posts_admin on sq_posts;
create policy sq_posts_admin on sq_posts for select to authenticated using (dsq_is_admin());
drop policy if exists sq_settings_admin on sq_settings;
create policy sq_settings_admin on sq_settings for all to authenticated using (dsq_is_admin()) with check (dsq_is_admin());
drop policy if exists sq_accounts_admin on sq_accounts;
create policy sq_accounts_admin on sq_accounts for select to authenticated using (dsq_is_admin());

-- The video files. Public to read (Instagram fetches the file by its link, and the videos are made to be public); only a signed-in admin can add or remove.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('sq-videos', 'sq-videos', true, 104857600, array['video/mp4'])
on conflict (id) do update set public = true, file_size_limit = 104857600, allowed_mime_types = array['video/mp4'];
drop policy if exists sq_videos_files_insert on storage.objects;
create policy sq_videos_files_insert on storage.objects for insert to authenticated with check (bucket_id = 'sq-videos' and dsq_is_admin());
drop policy if exists sq_videos_files_update on storage.objects;
create policy sq_videos_files_update on storage.objects for update to authenticated using (bucket_id = 'sq-videos' and dsq_is_admin());
drop policy if exists sq_videos_files_delete on storage.objects;
create policy sq_videos_files_delete on storage.objects for delete to authenticated using (bucket_id = 'sq-videos' and dsq_is_admin());

-- Every 10 minutes: post today's video when it is due, and move along any post that is still being processed.
select cron.unschedule('sq-studio-run') where exists (select 1 from cron.job where jobname = 'sq-studio-run');
select cron.schedule('sq-studio-run', '*/10 * * * *', $job$
  select net.http_post(
    url := 'https://vwvbfqrlumvoabzkjxoa.supabase.co/functions/v1/sq-studio',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-key', (select value from sq_secrets where key = 'cron')),
    body := '{"action":"run"}'::jsonb,
    timeout_milliseconds := 120000
  );
$job$);
