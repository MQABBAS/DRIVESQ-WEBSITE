# DriveSQ portals: competitor research and feature plan

## How this was researched (and its limits)
- Sources: Total Drive's App Store / Google Play listings, Total Drive's help-centre article titles, Capterra / GetApp / SoftwareAdvice listings, a Collingwood article, and listings for WeDrive Instructor, MyDriveTime, DriveSchoolPro, MyDriveSchool.Software, EasyWeek, Zutobi Instructor, Learnr, GoRoadie.
- The sandbox could NOT open totaldrive.co.uk or its help centre directly (network blocked), so Total Drive's list below comes from search results and listings, not from using the app. Vendor claims are marketing. To make this airtight: screenshot each Total Drive screen (instructor + pupil app) and I will compare them line by line.

## What competitors offer (mostly Total Drive)
Instructor side
- Diary: Google Calendar / iCal sync, online booking, automated scheduling, filling gaps from cancellations and no-shows, SMS/email/in-app reminders, works offline.
- Pupils: records, lesson cards, future/past lessons, private notes, lesson summaries, DVSA syllabus progress, reflective logs, mock tests.
- Tests: a "driving test results" screen: Pass/Fail, serious and dangerous faults, whether the examiner took physical action, write-up notes; practical test attempts and success rate; theory suite + hazard perception mock/practice results.
- Money: online pupil payments, next-working-day payouts, payment history, Making Tax Digital ready.
- Teaching aids: built-in training material and smart teaching tools for use in lessons.
- School tools: multiple instructors, roles/permissions, allocate new pupils, school reports, per-instructor pass rate and cancellations.
- Price: roughly £10 to £19 a month; free for trainees until qualified; pupil and parent apps free.
Pupil / parent side
- Lessons and reminders, check-in, "day availability" so the instructor can plan, progress chart showing how close to test standard, notifications, payments, resources, theory practice, reflective log, learning aids, lesson gaps (pick up cancelled slots), update theory status in profile, parents can follow progress.
Other apps: WeDrive (pupil matching, in-app marketing, free), DriveSchoolPro (6 calendar views, drag-and-drop, conflict detection), Learnr (marketplace with instructor bio, car, price, reviews), MyDriveSchool.Software (online booking with auto calendar sync).

## What DriveSQ already has (do not rebuild)
Instructor: calendar, students (details, lesson history, messages, topic ratings), requests, transfers, earnings, block bookings (hours paid / done / left), ADI guide, profile + availability, referrals, WhatsApp automation, badges/XP, push notifications.
Student: home, calendar with lesson confirmations and reschedule requests, topics/progress, theory (700 questions, 14 mocks), messages, learn tab (Academy + Theory), XP/badges, parent link, a test-date entry (student types their own theory/practical date; no time, no centre), iPhone app.

## Gaps versus Total Drive (they have it, we do not)
1. Test details set by the INSTRUCTOR (date, time, centre) and test results log (pass/fail, faults, examiner action, notes)
2. Reflective log for the pupil
3. Lesson notes / summary after each lesson, shared with the pupil
4. Syllabus-based progress (we have topic ratings, not the full DVSA syllabus view with levels)
5. Day availability from the pupil; cancelled-slot / gap filling
6. Online payments to the instructor and payment history for the pupil
7. Calendar sync both ways (we have iCal export only)
8. Income/expense, mileage, MTD-friendly reports
9. Parent view that is not the student login

## Feature plan, in priority order
### Tier 1: build first (your example + highest value)
1. **Driving test manager (instructor adds, student sees)**
   - On each student: add / edit a test: type (theory / practical / retest), date, TIME, test centre (dropdown of DVSA centres, Greater Manchester first, with the pass-rate data from the Academy), "who booked it", booking reference, car (own / instructor's), notes.
   - Student sees it on Home with a countdown, centre address, "arrive 10 minutes early", what to bring, and a "test day checklist" link.
   - Reminders (WhatsApp / push / email): 7 days, 2 days, the night before, the morning of. Instructor also reminded to plan a pre-test lesson.
   - Mock-test readiness: the Academy readiness score + the instructor's mock fault results shown next to the test date.
   - Result logging: pass / fail, serious and dangerous faults (tap from the top-10 list), examiner took action (yes/no), notes; auto-prompts a review request on a pass, a rebook flow on a fail.
   - Instructor sees all upcoming tests across students in one list (this week / next).
2. **Lesson notes + after-lesson summary**: instructor ticks topics covered, rates each, writes a short note and a "next lesson focus"; the student gets it in their portal (and optionally WhatsApp).
3. **Full DVSA syllabus progress**: the standard skill list with levels (introduced, prompted, independent, test ready), a visual "test readiness %" for the pupil and instructor.
4. **Pupil reflective log**: after each lesson the student scores themselves and the instructor scores them; the gap is shown (a Part 3-style client-centred feature).

### Tier 2: next
5. Day availability from the student ("which days/times I can do") and instructor "gap alerts": a cancelled slot is offered to students who said they are free (WhatsApp one-tap accept).
6. Student payments and lesson-credit ledger (what they paid, hours left, a receipt/invoice PDF). Online card payments need a payment provider (Stripe or similar) and is a separate decision.
7. Instructor business tools: income and expense log, mileage, weekly/annual summary export for the accountant.
8. Two-way calendar sync (Google/Apple) so lessons appear in the instructor's own calendar.
9. Parent view with its own link (progress, test date, lessons) with the student's permission.

### Tier 3: unique to DriveSQ (nobody in the UK has these together)
10. **Greater Manchester test intelligence inside the portal**: per-centre pass rate, top faults at that centre, the test-route practice guide, Metrolink/bus-lane warnings, and the best-lesson-plan suggestion for the pupil's centre (built on the real DVSA data we already load).
11. **Test-readiness score** shared by instructor + student: combines mock results, syllabus levels, theory readiness and hours driven. A clear "ready / nearly / not yet" with reasons.
12. **Smart next-lesson planner**: from the topic ratings and test date, suggests the next 3 lesson plans (the instructor edits and sends).
13. **Cancellation-risk and drop-off alerts**: flags students who have gone quiet or are at risk of leaving (we already track check-ins).
14. **Theory test tracker**: pupil logs the theory booking and result, the Academy's smart revision feeds the readiness score.
15. **Instructor growth tools**: automatic review requests after a pass, pass-rate badge on their public page, referral bonus for students who bring friends.

## Decisions for you
- Build Tier 1 item 1 (test manager) first? (recommended)
- Test centre list: use the DVSA centres for all of the UK, or Greater Manchester + nearby only?
- Who books the test: the student (DVSA rules: ADIs can book on their behalf only with permission), so the portal records the booking; it does not book with DVSA. Is that right?
- Online payments: do you want a provider integrated (fees, compliance), or keep payments recorded manually for now?
- Parent access: allowed for under-18s only, or everyone?
