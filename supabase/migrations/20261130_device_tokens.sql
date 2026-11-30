-- DriveSQ Portal iPhone app: push notification tokens.
-- SAFE TO RUN: it only creates a NEW table and two NEW functions. No existing table or row is touched.
-- Run it once in Supabase > SQL Editor. Running it twice does no harm.
--
-- Security: the table is locked (RLS on, no policy for the app's public key), so nobody can read or edit tokens
-- directly. The app can only call register_device_token / unregister_device_token. The sending function
-- (send-push) reads the table with the service key.

create table if not exists public.device_tokens (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null,                              -- student account id OR instructor id
  owner_type  text not null check (owner_type in ('student','instructor')),
  token       text not null unique,                       -- Apple's device token for this phone
  platform    text not null default 'ios',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists device_tokens_owner_idx on public.device_tokens (owner_id);

alter table public.device_tokens enable row level security;
revoke all on public.device_tokens from anon, authenticated;

-- A phone signs in as someone: save (or move) its token to that person.
create or replace function public.register_device_token(p_owner_id uuid, p_owner_type text, p_token text, p_platform text default 'ios')
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_token is null or length(p_token) < 32 or length(p_token) > 400 then raise exception 'bad token'; end if;
  if p_owner_type not in ('student','instructor') then raise exception 'bad owner type'; end if;
  insert into public.device_tokens (owner_id, owner_type, token, platform)
  values (p_owner_id, p_owner_type, p_token, coalesce(p_platform,'ios'))
  on conflict (token) do update set owner_id = excluded.owner_id, owner_type = excluded.owner_type, platform = excluded.platform, updated_at = now();
end $$;

-- A phone signs out: it stops receiving that person's alerts.
create or replace function public.unregister_device_token(p_token text)
returns void language sql security definer set search_path = public as $$
  delete from public.device_tokens where token = p_token;
$$;

grant execute on function public.register_device_token(uuid, text, text, text) to anon, authenticated;
grant execute on function public.unregister_device_token(text) to anon, authenticated;

-- ROLLBACK (only if you ever need to undo this):
--   drop function if exists public.register_device_token(uuid, text, text, text);
--   drop function if exists public.unregister_device_token(text);
--   drop table if exists public.device_tokens;
