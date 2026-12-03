# Lifecycle emails (send-email function, action `lifecycle`)

What it does
- Referral mark → student email: ✅ booked ("your lessons are booked"), 🟣 will book later ("ready when you are"), 📵 can't reach ("we couldn't reach you"). Not going ahead / left → nothing.
- App reminder series for students who joined on/after the start date: 4 emails over ~3 weeks (App Store for iPhone, online for Android; track lessons + feedback; ask your instructor to book in the app; free learning resources). Skipped for anyone already using the app. Stops after 4.
- Instructors: weekly "students waiting for your update" (students with no mark for 3+ days) and an 8-email Instructor Academy about using the portal app well.
- Progress is stored as tags on the person's contact (lc-booked, lc-app1..4, lcI-1..8, lc-d:DATE), so nothing is ever sent twice. Unsubscribed people are never emailed.

Switch on
1. Deploy `supabase/functions/send-email/index.ts` (Supabase → Edge Functions → send-email).
2. Admin → Email → Loop → "Lifecycle emails": preview, send yourself tests, then switch ON. (Config lives in growth_settings key `lifecycle_config`.)
3. Cron (hourly): POST to the send-email function with body `{"action":"lifecycle","cron":true}` and the same headers as your other email jobs. It only sends 9am–7pm UK.

Roll back: switch it OFF in admin (or delete the cron job). Redeploying the previous function version removes the action.
Daily limit: `dailyBudget` (default 40) covers all lifecycle emails; the Resend free plan allows 100 a day in total across everything.
