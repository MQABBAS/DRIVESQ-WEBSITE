-- Run 27 Dec 2026: every instructor has a secure (PBKDF2) password in instructor_credentials and the admin copy in
-- instructor_secrets, so the readable copies in the public instructors table are blanked.
update instructors set password = null, password_hash = 'migrated' where id in (select instructor_id from instructor_credentials);
-- the old forgot-password shortcut wrote a readable password back into instructors; the portal now uses the instructor-login function
revoke execute on function public.reset_instructor_password(text, text, text) from public, anon, authenticated;
