-- 28 Dec 2026 (applied as migrations lock_student_views and lock_admin_push_functions)
-- These two views ran with the owner's rights, so the public key could read every learner's details through them.
alter view public.student_overview set (security_invoker = true);
alter view public.student_count_summary set (security_invoker = true);
revoke all on public.student_overview from anon, public;
revoke all on public.student_count_summary from anon, public;
grant select on public.student_overview to authenticated;
grant select on public.student_count_summary to authenticated;
-- Anyone could call these and send a notification to the admin's phone. Only the scheduled job uses them.
revoke execute on function public.dsq_admin_push(text, text, text) from anon, authenticated, public;
revoke execute on function public.dsq_admin_watch() from anon, authenticated, public;
