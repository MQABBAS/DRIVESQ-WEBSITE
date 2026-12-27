-- Security stage 1 (27 Dec 2026): tables that only the admin page uses are closed to the public website key.
-- Admin works through its secure session (dsq_is_admin); server functions and scheduled jobs use the service role,
-- which these rules don't affect. draw_entries still accepts NEW tickets from the public (the SQ Driving School site
-- adds draw tickets), but nobody outside admin can read or change them.
-- UNDO (only if something breaks), per table:  create policy tmp_open on public.<table> for all using (true) with check (true);
do $$ declare t text; p record; begin
  foreach t in array array['ad_spend','admin_activity','admin_followups','admin_notes','admin_sessions','autopilot_log','draw_entries',
    'draw_results','draw_settings','email_campaigns','email_contacts','email_sends','email_templates','expenses','external_drivers',
    'follow_up_students','income_entries','student_followups','notifications','school_settings','sms_log','students'] loop
    if to_regclass('public.'||t) is null then continue; end if;
    for p in select policyname from pg_policies where schemaname='public' and tablename=t loop
      execute format('drop policy %I on public.%I', p.policyname, t);
    end loop;
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "admin_only" on public.%I for all to authenticated using (dsq_is_admin()) with check (dsq_is_admin())', t);
    execute format('revoke all on public.%I from anon', t);
  end loop;
  execute 'grant insert on public.draw_entries to anon';
  execute 'create policy "public_can_add_ticket" on public.draw_entries for insert to anon, authenticated with check (true)';
end $$;

-- The SQ Driving School site's draw-ticket code reads only these columns before adding a ticket. Winner names/phones stay admin-only.
grant select (id, enabled, months) on public.draw_settings to anon;
grant select (month, status) on public.draw_results to anon;
create policy "public_reads_draw_on_off" on public.draw_settings for select to anon using (true);
create policy "public_reads_month_status" on public.draw_results for select to anon using (true);
