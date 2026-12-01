-- AUTO-ASSIGN / WHATSAPP HARDENING (idempotent: safe to run twice).
-- Run AFTER 20261128_admin_secure_2_lock_batch1.sql and ..._3_lock_batch2.sql, and only once the admin page shows the green
-- "Secure admin session" badge when you sign in (the admin pages talk to the database with a signed-in admin token: dsq_is_admin()).
-- The WhatsApp function uses the service key, which ignores all of this, so it is not affected.
--
-- WHAT IT DOES
--   (a) one incoming WhatsApp message can only be logged once  (so a repeat delivery from Meta cannot be handled twice)
--   (b) one open "Needs you" item per (waiting_id, kind)         (so the same alert is not created over and over)
--   (c) growth_settings and admin_activity_log: anon can no longer read/change them, EXCEPT what the instructor portal needs (see below)
--   (d) wa_log / auto_assign_jobs / admin_attention: if any public (anon) policy is still there, replace it with admin-only
--
-- WHO READS WHAT (searched every .html and .js in the site):
--   wa_log, auto_assign_jobs, admin_attention ........ admin.html, admin-autohub.js, admin-whatsapp.js only (no portal)   -> admin only
--   growth_settings .................................... admin pages, AND dashboard.html (the INSTRUCTOR portal, anon key) reads two keys:
--                                                        'instructor_blocks' and 'packages'. So anon keeps SELECT on exactly those two keys; every
--                                                        other key (auto_assign_cfg with the admin phone, wa_optout phone list, claude_usage,
--                                                        ai_sweep_state, instructor_traits, adi_ip_limits ...) and ALL writes become admin-only.
--   admin_activity_log ................................. admin-autohub.js / admin-insights.js read it (admin). dashboard.html (instructor portal)
--                                                        WRITES to it through dsq-log.js (insert only, never reads). So anon keeps INSERT only;
--                                                        reading, changing and deleting become admin-only.
--   app_settings ....................................... admin.html / admin-autoassign.js only. Already locked by batch 2; re-applied here (no change).

-- ---------------------------------------------------------------------------------------------------------------------
-- (a) wa_log: a given incoming message id may appear once.
-- If duplicates already exist the index cannot be built, so this block only reports them and skips (nothing is deleted).
-- To clean them up by hand FIRST (keeps the oldest row of each message), then run this file again:
--   delete from wa_log a using wa_log b
--    where a.direction = 'in' and b.direction = 'in' and a.wa_message_id is not null
--      and a.wa_message_id = b.wa_message_id and (a.created_at, a.id::text) > (b.created_at, b.id::text);
-- To just look at them:
--   select wa_message_id, count(*) from wa_log where direction = 'in' and wa_message_id is not null group by 1 having count(*) > 1;
do $$
begin
  if to_regclass('public.wa_log') is null then return; end if;
  if exists (select 1 from public.wa_log where direction = 'in' and wa_message_id is not null group by wa_message_id having count(*) > 1) then
    raise notice 'wa_log has duplicate incoming wa_message_id values: unique index NOT created. See the comment above for how to remove them, then run this file again.';
  else
    execute 'create unique index if not exists wa_log_in_msgid_uniq on public.wa_log (wa_message_id) where direction = ''in'' and wa_message_id is not null';
  end if;
end $$;

-- ---------------------------------------------------------------------------------------------------------------------
-- (b) admin_attention: one OPEN item per (waiting_id, kind). Older open duplicates are first marked resolved (the newest one stays open;
-- nothing is deleted), because the old code could create the same alert many times.
do $$
begin
  if to_regclass('public.admin_attention') is null then return; end if;
  update public.admin_attention a set resolved = true, resolved_at = now()
   where a.resolved = false and a.waiting_id is not null
     and a.id in (select id from (select id, row_number() over (partition by waiting_id, kind order by created_at desc, id desc) rn
                                    from public.admin_attention where resolved = false and waiting_id is not null) d where d.rn > 1);
  execute 'create unique index if not exists admin_attention_open_uniq on public.admin_attention (waiting_id, kind) where resolved = false and waiting_id is not null';
end $$;

-- ---------------------------------------------------------------------------------------------------------------------
-- (d) wa_log, auto_assign_jobs, admin_attention: only touched if a policy open to the public/anon role is still there
-- (batch 1 normally already made them admin-only; then this does nothing).
do $$
declare t text; p record;
begin
  foreach t in array array['wa_log','auto_assign_jobs','admin_attention'] loop
    if to_regclass('public.' || t) is null then continue; end if;
    if exists (select 1 from pg_policies where schemaname = 'public' and tablename = t and (roles && array['public','anon']::name[])) or
       not exists (select 1 from pg_policies where schemaname = 'public' and tablename = t and policyname = 'admin_only') then
      for p in select policyname from pg_policies where schemaname = 'public' and tablename = t loop
        execute format('drop policy %I on public.%I', p.policyname, t);
      end loop;
      execute format('alter table public.%I enable row level security', t);
      execute format('create policy "admin_only" on public.%I for all to authenticated using (dsq_is_admin()) with check (dsq_is_admin())', t);
    end if;
  end loop;
end $$;

-- ---------------------------------------------------------------------------------------------------------------------
-- (c1) app_settings: admin only (same as batch 2; re-applied, no portal uses it).
do $$
declare p record;
begin
  if to_regclass('public.app_settings') is null then return; end if;
  for p in select policyname from pg_policies where schemaname = 'public' and tablename = 'app_settings' loop
    execute format('drop policy %I on public.app_settings', p.policyname);
  end loop;
  alter table public.app_settings enable row level security;
  create policy "admin_only" on public.app_settings for all to authenticated using (dsq_is_admin()) with check (dsq_is_admin());
end $$;

-- (c2) growth_settings: admin can do everything; the instructor portal (anon key) may only READ the two keys it uses.
do $$
declare p record;
begin
  if to_regclass('public.growth_settings') is null then return; end if;
  for p in select policyname from pg_policies where schemaname = 'public' and tablename = 'growth_settings' loop
    execute format('drop policy %I on public.growth_settings', p.policyname);
  end loop;
  alter table public.growth_settings enable row level security;
  create policy "admin_only" on public.growth_settings for all to authenticated using (dsq_is_admin()) with check (dsq_is_admin());
  create policy "portal_read_keys" on public.growth_settings for select to anon, authenticated using (key in ('instructor_blocks','packages'));
end $$;

-- (c3) admin_activity_log: admin can do everything; the instructor portal may only ADD rows (it never reads them).
do $$
declare p record;
begin
  if to_regclass('public.admin_activity_log') is null then return; end if;
  for p in select policyname from pg_policies where schemaname = 'public' and tablename = 'admin_activity_log' loop
    execute format('drop policy %I on public.admin_activity_log', p.policyname);
  end loop;
  alter table public.admin_activity_log enable row level security;
  create policy "admin_only" on public.admin_activity_log for all to authenticated using (dsq_is_admin()) with check (dsq_is_admin());
  create policy "portal_insert_only" on public.admin_activity_log for insert to anon, authenticated with check (true);
end $$;

-- ---------------------------------------------------------------------------------------------------------------------
-- ROLLBACK (undo everything above; run only if something breaks):
--   drop index if exists public.wa_log_in_msgid_uniq;
--   drop index if exists public.admin_attention_open_uniq;
--   -- (the older duplicate "Needs you" items that were marked resolved can be reopened with:
--   --   update admin_attention set resolved = false, resolved_at = null where resolved_at >= '<time you ran this file>' and waiting_id is not null;  -- review first)
--   do $$ declare t text; begin foreach t in array array['growth_settings','admin_activity_log','app_settings','wa_log','auto_assign_jobs','admin_attention'] loop
--     if to_regclass('public.'||t) is null then continue; end if;
--     execute format('drop policy if exists "admin_only" on public.%I', t);
--     execute format('drop policy if exists "portal_read_keys" on public.%I', t);
--     execute format('drop policy if exists "portal_insert_only" on public.%I', t);
--     execute format('create policy "tmp_open" on public.%I for all using (true) with check (true)', t);
--   end loop; end $$;
--   -- (then re-run 20261128_admin_secure_2_lock_batch1.sql / _3_ when ready to lock them again)
