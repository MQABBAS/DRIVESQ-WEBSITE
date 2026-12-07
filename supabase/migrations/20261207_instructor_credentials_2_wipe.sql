-- STEP 2 of 2 (run LAST, and only when ALL of these are true):
--   1. the instructor-login function is deployed and the website with the new login is live;
--   2. every instructor is on the NEW iPhone app build (the old app still reads the readable password column to sign in and would stop working);
--   3. in admin you ran "Secure instructor passwords" (it copies every password into the locked tables first).
-- After this nobody can read an instructor's password with the public website key.
update instructors set password = null, password_hash = 'migrated' where id in (select instructor_id from instructor_credentials);
