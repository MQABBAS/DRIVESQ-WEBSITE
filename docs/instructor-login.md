# Server-checked instructor login (replaces readable passwords)

Why: before this, instructor passwords were stored readable (plain text and Base64) in the `instructors` table, which the public website key can read. Anyone with the key could read them.

## What changed
- `instructor-login` (new edge function) checks passwords on the server: badge + password, PBKDF2 hash, lock-out after 8 wrong tries, rate-limited reset by badge + phone.
- It also makes a real Supabase session for the instructor (`app_metadata.role = instructor`, `instructor_id`), which later steps can use to close the database.
- The instructor portal (`dashboard.html`) uses it for sign-in, registration, forgot-password and change-password. **Until the function is deployed the old behaviour is used, so nothing breaks.**
- Admin keeps seeing and sending passwords from an admin-only table (`instructor_secrets`).

## Do these in order
1. Run `supabase/migrations/20261207_instructor_credentials.sql` (safe: only adds tables). It needs `20261128_admin_secure_1.sql` already run (it defines `dsq_is_admin()`).
2. Deploy the `instructor-login` function (Supabase → Edge Functions → name it exactly `instructor-login` → paste `supabase/functions/instructor-login/index.ts` → turn OFF "Verify JWT" → Deploy). Check: it answers `{"ok":true,"version":"2026-12-07-instructor-login"}` to `{"ping":1}`.
3. Sign in to admin (you need the green "Secure admin session" badge). The first time, admin copies every existing instructor password into the locked tables and shows "🔒 N instructor passwords now stored securely".
4. Build and release the new iPhone app (`npm run sync` in apps/portal) so instructors have the new sign-in. The old app reads the readable password column.
5. **Last**: when every instructor is on the new app, run `supabase/migrations/20261207_instructor_credentials_2_wipe.sql`. After this nobody can read an instructor's password with the public key.

## Not covered yet
- Students sign in with their phone number and no password, and 57 student accounts still have a readable `pin`. Changing that is a product decision (e.g. a WhatsApp one-time code).
- Row-level access on `instructors`, `referrals`, `lessons`, `student_profiles` etc. is still open to the public key (the portals read and write them directly). Closing it needs every portal request to use the signed-in session and per-table policies.
