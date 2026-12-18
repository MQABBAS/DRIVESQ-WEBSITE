#!/usr/bin/env python3
"""Birmingham phase 4: the DriveSQ Student Portal pages.

Every feature named here exists in the live portal (student.html, the same portal the App Store app "DriveSQ Portal" opens):
the 33 syllabus topics and 4 rating levels, the 6-point readiness checklist, reschedule and change-instructor requests,
instructor ratings, chat with push notifications, theory practice and timed mocks, video lessons, the stopping-distance tool,
achievements, XP and streaks. Competitors are described only by what their own pages show.
"""
import json
from generate_birmingham_base import *          # noqa: F401,F403

I.SRC.update({
    "hc_stop": ("GOV.UK — The Highway Code, rule 126 and typical stopping distances", "https://www.gov.uk/guidance/the-highway-code/general-rules-techniques-and-advice-for-all-drivers-and-riders-103-to-158"),
    "test_what": ("GOV.UK — the car driving test: what happens", "https://www.gov.uk/driving-test/what-happens-during-test"),
    "theory_book": ("GOV.UK — book your theory test", "https://www.gov.uk/book-theory-test"),
    "showme": ("GOV.UK — car show me, tell me vehicle safety questions", "https://www.gov.uk/government/publications/car-show-me-tell-me-vehicle-safety-questions"),
    "dj_bham": ("driveJohnson's — Birmingham page (prices shown after entering a postcode)", "https://www.drivejohnsons.co.uk/learners/areas-we-cover/birmingham/"),
})

PORTAL = "student-portal-birmingham.html"
P_GROUP = "Student portal"

# The portal's own syllabus (student.html), in the order it shows them.
TOPICS = {
    "Routines & Procedures": ["Cockpit drill", "POM routine", "MSPSL routine", "Meeting and passing traffic", "Mirror checks (MSM)", "Moving off & stopping", "Hill starts"],
    "Junctions & Positioning": ["Road positioning", "Turning left and right", "Emerging from junctions", "Crossroads", "Roundabouts", "Dual carriageway", "Mini roundabouts", "Traffic lights & sequences", "Box junctions"],
    "Manoeuvres": ["Parallel parking", "Forward bay parking", "Reverse bay parking", "Pull up on the right", "Emergency stop", "Turn in the road"],
    "Independent Driving": ["Following road signs", "Following sat-nav", "Motorway awareness", "Night driving", "Lane changes on dual carriageways", "Dealing with pedestrians"],
    "Theory & Awareness": ["Highway Code", "Hazard perception", "Show Me Tell Me checks", "Eco-safe driving", "Stopping distances"],
}
NTOP = sum(len(v) for v in TOPICS.values())
LEVELS = [("Not started", "You haven't covered it yet."), ("Introduced", "Your instructor has shown you it."), ("Under development", "You're practising it with help."), ("Independent", "You do it safely on your own: test standard.")]
READY = ["Completed your target hours (20 by default, set by your instructor)", "All manoeuvres at Independent level", "Junctions & Positioning competent", "Can drive independently (signs or sat-nav)",
         "Theory test passed or booked", "Instructor has marked you Test Ready"]
VIDEOS = ["Bay parking step by step", "Parallel parking made easy", "Roundabouts fully explained", "Mini roundabouts guide", "Hazard perception tips", "How to pass hazard perception",
          "All show me tell me questions", "Show me tell me demonstration", "Full mock driving test"]
BADGES = ["First Lesson", "5 Hours Done", "10 Hours Done", "First Topic Mastered", "5 Topics Mastered", "All Manoeuvres", "Theory Booked", "Test Ready"]

# All portal features, grouped. Each one is in student.html.
FEATS = {
    "Lessons": [("bi-calendar-week", "Calendar and upcoming lessons", "Your week at a glance, every booked lesson with time and pick-up address, and your full lesson history."),
                ("bi-hand-index", "Request a lesson in one tap", "Tap a free time in the calendar and the request goes straight to your instructor."),
                ("bi-arrow-repeat", "Confirm or reschedule", "Confirm a lesson, or ask to move it with a preferred date, time and reason. No awkward texts."),
                ("bi-hourglass-split", "Block hours left", "Hours done, booked and left on your block, so you always know where your money is.")],
    "Progress": [("bi-diagram-3", f"{NTOP}-topic syllabus", f"{NTOP} topics in 5 groups, from cockpit drill to box junctions, each rated by your instructor."),
                 ("bi-bar-chart-line", "Progress charts", "An overview and a group-by-group breakdown, so you see exactly what's left."),
                 ("bi-journal-text", "Feedback after every lesson", "Your instructor's notes on each lesson, kept in one place instead of lost in a message thread."),
                 ("bi-speedometer2", "Readiness checklist", "Six checks, from target hours to your instructor's Test Ready sign-off.")],
    "Theory and test": [("bi-journal-check", "700+ theory questions", "Practise by topic, then sit 14 timed 50-question mock tests. Your scores are saved."),
                        ("bi-play-btn", "Video lessons", "Bay and parallel parking, roundabouts, hazard perception, show me tell me and a full mock test."),
                        ("bi-stopwatch", "Theory and practical countdowns", "Add your test dates and the portal counts down and plans your test day."),
                        ("bi-rulers", "Stopping-distance tool", "Pick a speed and see thinking, braking and total distance, as the theory test asks.")],
    "Support": [("bi-chat-dots", "Message your instructor", "Questions between lessons, with push notifications. Your number stays private."),
                ("bi-star-half", "Rate your lessons", "Score each lesson out of five and leave a comment. DriveSQ sees it, not just the instructor."),
                ("bi-person-gear", "Ask for a different instructor", "Not the right fit? Request a change from the app, with a reason, and DriveSQ handles it."),
                ("bi-wind", "Calm-breathing tool", "A short breathing exercise for nerves before a lesson or your test.")],
    "Motivation": [("bi-trophy", "Achievements", "Badges from First Lesson to Test Ready."), ("bi-lightning-charge", "XP levels and streaks", "Earn XP for practice and keep a streak going."),
                   ("bi-lightbulb", "Daily tip", "One driving or theory tip a day on your home screen."), ("bi-moon-stars", "Day, night or auto theme", "Easy on the eyes, and installable on any phone's home screen.")],
}
NFEAT = sum(len(v) for v in FEATS.values())
assert NFEAT == PORTAL_NFEAT and NTOP == 33, (NFEAT, NTOP)


def feat_secs(groups=FEATS, alt0=False):
    return [sec(f"f-{i}", "In the portal", e(g), "", cards(v), alt=(i % 2 == 1) ^ alt0) for i, (g, v) in enumerate(groups.items())]


YES, NO = '<span class="sol-yes">Yes</span>', "Usually not"
VS = [("Your lessons, times and pick-up address in one place", YES, "Scattered across texts"),
      ("Request, confirm and reschedule lessons", YES, "Text or call the instructor"),
      ("Block hours used and left", YES, "Ask, or keep your own count"),
      (f"Instructor ratings on {NTOP} syllabus topics", YES, NO),
      ("Notes after every lesson", YES, NO),
      ("Readiness checklist before you book a test", YES, NO),
      ("700+ theory questions and 14 timed mocks", YES, "Separate paid app"),
      ("Video lessons for manoeuvres and show me tell me", YES, "YouTube"),
      ("Rate lessons and ask for a different instructor", YES, "Awkward conversation"),
      ("Your phone number kept private", YES, "Instructor's personal number"),
      ("Price", "Free with lessons", "—")]


def vs_table(note=""):
    return table(["", "DriveSQ Student Portal", "Lessons run by text and memory"], VS,
                 note or "What a learner usually manages alone when a school has no portal. Ask any school which of these it gives you.")


def topics_table():
    return table(["Group", "Topics your instructor rates"], [(e(g), e(", ".join(v))) for g, v in TOPICS.items()],
                 f"{NTOP} topics, each rated " + ", ".join(f"<b>{l}</b>" for l, _ in LEVELS) + ".")


def levels_cards():
    icons = ["bi-circle", "bi-circle-half", "bi-arrow-up-right-circle", "bi-check-circle-fill"]
    return cards([(icons[i], f"{i}. {l}", d) for i, (l, d) in enumerate(LEVELS)])


def btns(): return app_btns()


def P(f, crumb, title, desc, kw, hb, secs, faqs, src, label, protect=None):
    return page(f, crumb, title, desc, kw, hb, secs, faqs, src + ["app"], pick=PICK, app=False, extra=[app_schema()], group=P_GROUP, label=label, protect=protect)


PICK = [(PORTAL, "Student portal"), ("driving-lesson-app-birmingham.html", "The DriveSQ app"), ("learner-driver-app-birmingham.html", "Learner driver app"),
        ("book-driving-lessons-online-birmingham.html", "Book lessons online"), ("driving-lesson-progress-tracker-birmingham.html", "Progress tracker"),
        ("theory-test-practice-birmingham.html", "Theory test practice"), ("driving-test-readiness-checklist-birmingham.html", "Test readiness checklist"),
        ("stopping-distances-calculator-birmingham.html", "Stopping distances calculator"), ("change-driving-instructor-birmingham.html", "Change driving instructor"),
        ("driving-school-with-app-birmingham.html", "Why choose a school with an app"), ("driving-test-day-birmingham.html", "Driving test day")]


# ───────────────────────── 1. flagship ─────────────────────────
def portal():
    secs = [kpis([(str(NFEAT), "portal features"), (str(NTOP), "syllabus topics rated"), ("700+", "theory questions"), ("£0", "with DriveSQ lessons")]),
            sec("what", "The DriveSQ Student Portal", "Everything about your driving, in one app",
                "Most Birmingham driving schools sell you lessons. DriveSQ also gives you its own student portal, built and run by DriveSQ. It's the DriveSQ Portal app on the App Store for iPhone, and it opens in any browser on Android or a laptop.",
                cards([("bi-phone", "On your phone", "App Store on iPhone; add to the home screen on Android."), ("bi-person-check", "Linked to your instructor", "Lessons, ratings and notes come from your real instructor, not a generic app."),
                       ("bi-shield-lock", "Private", "Messages go through the portal, so you never need your instructor's personal number."), ("bi-cash-coin", "Free", "Included with every DriveSQ lesson. No subscription.")]) + btns()),
            sec("screens", "Screenshots", "Inside the DriveSQ Student Portal", "Real screens from the app, taken on an iPhone. Swipe to see more.",
                shots([k for k in SHOTS if k.startswith("student")]), alt=True)] \
        + feat_secs() + [
            sec("vs", "Why it matters", "Why a portal makes DriveSQ better than most schools", "The lesson in the car is only part of learning to drive. The rest is organising lessons, knowing what's left and preparing for two tests. The portal does that for you.", vs_table(), alt=True),
            sec("syllabus", "The syllabus", f"The {NTOP} topics your instructor rates", "", topics_table()),
            sec("bham", "Birmingham", "Built for Birmingham's test centres", "",
                cards([("bi-bar-chart", "Know the numbers", f"Pass rates at Birmingham's five centres ranged from {fmt(min(S[k]['p'] for k in BC))} to {fmt(max(S[k]['p'] for k in BC))} in {Y} (DVSA). The readiness checklist stops you booking before you're ready."),
                       ("bi-hourglass", "Waits are long", f"Median waits in {WMO} ran up to {fmt(max(S[k]['med'] for k in BC), ' weeks')}. Add your date and the portal plans your lessons back from it."),
                       ("bi-mortarboard", "Theory first", f"Birmingham's theory pass rate was {THEORY['Birmingham'][1]}% in {Y}, against {THEORY['Great Britain'][1]}% for Great Britain. Practise on the bus, not just the night before."),
                       ("bi-signpost-split", "Local roads", "Your instructor rates topics like roundabouts and dual carriageways on Birmingham's real roads.")]), alt=True),
            passes_sec(4, 0)]
    faqs = [("What is the DriveSQ Student Portal?", f"DriveSQ's own app for learners: {NFEAT} features including lesson booking and rescheduling, block hours, {NTOP}-topic progress ratings, lesson notes, a readiness checklist, 700+ theory questions with 14 mock tests, video lessons and messaging with your instructor."),
            ("Is the portal free?", "Yes. It's included with DriveSQ lessons. There's no subscription."),
            ("Is it on Android?", "The iPhone app is on the App Store as DriveSQ Portal. On Android, open the Student Portal in your browser and add it to your home screen."),
            ("Do other Birmingham driving schools have an app?", "Some large national schools offer one (driveJohnson's, for example, says its learners' app shows instructor feedback). Many local schools and independent instructors run lessons by text. Ask any school what its app actually does."),
            ("Can I see my progress before booking a test?", f"Yes. Your instructor rates {NTOP} topics, and the readiness checklist shows the six things to have in place before you book."),
            ("What if I don't get on with my instructor?", "Ask for a change in the portal, with a reason. DriveSQ arranges a different instructor; you don't have to have that conversation in the car.")]
    return P(PORTAL, "Student portal", "Driving School Student Portal Birmingham | DriveSQ",
             f"The DriveSQ Student Portal: {NFEAT} features for Birmingham learners, from lesson booking to {NTOP}-topic progress, 700+ theory questions and test planning. Free.",
             "student portal driving school, driving school portal birmingham, learner driver portal, driving lesson app birmingham, drivesq portal, best driving school birmingham",
             hero("Birmingham · student portal", "The student", "portal.", f"{NFEAT} features, free with every lesson", [("bi-apple", "App Store"), ("bi-globe", "Any browser"), ("bi-grid", f"{NFEAT} features")], (APPSTORE, "bi-apple", "Get the app")),
             secs, faqs, ["data", "waits", "theory"], "Student portal (all features)", protect="Birmingham")


# ───────────────────────── 2. learner driver app ─────────────────────────
def learner_app():
    f = "learner-driver-app-birmingham.html"
    t = table(["What you need", "DriveSQ Portal", "Theory-only app", "Test-cancellation app", "Notes app"],
              [("Real lessons with your instructor", YES, "No", "No", "No"), ("Instructor's topic ratings", YES, "No", "No", "No"), ("Block hours left", YES, "No", "No", "No"),
               ("Theory practice and mocks", YES, YES, "No", "No"), ("Readiness checklist", YES, "No", "No", "No"), ("Test date countdown", YES, "Some", "Some", "No"),
               ("Messages with your instructor", YES, "No", "No", "No"), ("Price", "Free with lessons", "Often paid", "Often a subscription", "Free")],
              "Categories, not named apps. Since May 2026 only learners can book or change their own test on GOV.UK, so check any test-booking app's terms carefully.") + shots(["student-welcome", "student-home", "student-weekly-guide", "student-messages"], "Real screens")
    secs = [kpis([("1 app", "instead of four"), ("700+", "theory questions"), (str(NTOP), "topics rated"), ("Free", "with lessons")]),
            sec("one", "One app", "The only learner driver app linked to your own lessons", "Theory apps don't know how your lessons are going. The DriveSQ Portal does, because your instructor uses it too.", t),
            sec("day", "A week with it", "How Birmingham learners use it", "",
                cards([("bi-sunrise", "Monday", "Daily tip on the home screen; ten theory questions on the bus into town."), ("bi-car-front", "Wednesday lesson", "Your instructor rates roundabouts as Under development and leaves a note."),
                       ("bi-chat-dots", "Thursday", "You message a question about lane choice; the answer arrives with a push notification."), ("bi-calendar-plus", "Friday", "You tap a free Saturday slot to request an extra lesson.")]), alt=True)] + feat_secs({k: FEATS[k] for k in ("Progress", "Theory and test")})
    faqs = [("What's the best learner driver app in Birmingham?", "For DriveSQ learners, the DriveSQ Portal, because it's linked to your actual lessons and instructor as well as covering theory. A theory-only app covers just one part."),
            ("Do I still need a theory app?", "No. The portal has 700+ questions by topic and 14 timed 50-question mocks, plus hazard perception tips and road signs."),
            ("Can my parents see my progress?", "You can show them your progress charts and readiness checklist in the app. It's your account, so you decide.")]
    return P(f, "Learner driver app", "Learner Driver App Birmingham | DriveSQ Portal",
             "The learner driver app linked to your real lessons: instructor ratings, block hours, 700+ theory questions and test countdowns. Free with DriveSQ lessons.",
             "learner driver app, learner driver app birmingham, best app for learner drivers, driving lessons app, theory test app",
             hero("Birmingham · learner app", "The learner", "driver app.", "linked to your real lessons", [("bi-apple", "App Store"), ("bi-link-45deg", "Linked to lessons"), ("bi-cash-coin", "Free")], (APPSTORE, "bi-apple", "Get the app")),
             secs, faqs, ["theory"], "Learner driver app")


# ───────────────────────── 3. book online ─────────────────────────
def book_online():
    f = "book-driving-lessons-online-birmingham.html"
    steps = cards([("bi-1-circle", "Send your postcode", "Use the form below or WhatsApp. We confirm an instructor who covers your street before you pay."),
                   ("bi-2-circle", "Get your portal login", "Your account is set up with your instructor and block hours."),
                   ("bi-3-circle", "Request times", "Tap free times in the calendar. Your instructor confirms them."),
                   ("bi-4-circle", "Manage it yourself", "Confirm, reschedule with a reason, see hours left and rate each lesson.")])
    rules = table(["You want to…", "In the portal", "Cost"], [("Book a lesson", "Tap a free time to request it", "£35/hr (2 hrs+), £40 single"), ("Move a lesson, 24+ hours ahead", "Reschedule request with date, time and reason", "Free"),
                                                          ("Move a lesson, under 24 hours", "Reschedule request", "£35 per hour booked (terms, section 3)"), ("See what's left on your block", "Hours bar on the home screen", "—"),
                                                          ("Get reminders", "Push notifications", "Free")], 'From our <a href="terms.html#s3">terms</a>.')
    secs = [kpis([("2 min", "to send your postcode"), ("1 tap", "to request a time"), ("24 hrs", "free reschedule notice"), ("£35/hr", "manual or automatic")]),
            sec("how", "How it works", "Book driving lessons online in Birmingham", "", steps),
            sec("rules", "The rules", "Booking, moving and cancelling", "", rules, alt=True),
            sec("prices", "Prices", "What you pay", "", price_cards()),
            sec("why", "Why online", "Why not just text an instructor?", "", vs_table("Booking by text works until a message is missed. The portal keeps a record of every request."), alt=True)]
    faqs = [("Can I book driving lessons online in Birmingham?", "Yes. Send your postcode in the form and we confirm an instructor before you pay. After that, you request lesson times in the DriveSQ Portal."),
            ("Can I pay online?", "Yes: by DriveSQ payment link or bank transfer to DriveSQ. Pay DriveSQ, not an instructor directly, so your money is covered by our terms."),
            ("How do I reschedule?", "Use Reschedule on the lesson in the portal. It's free with more than 24 hours' notice.")]
    return P(f, "Book lessons online", "Book Driving Lessons Online Birmingham | DriveSQ",
             "Book driving lessons online in Birmingham: send your postcode, then request, confirm and reschedule lessons in the free DriveSQ Portal app. £35/hr.",
             "book driving lessons online birmingham, online driving lesson booking, book driving lessons birmingham, driving lessons booking app",
             hero("Birmingham · book online", "Book lessons", "online.", "then manage them in the app", [("bi-geo-alt", "Postcode first"), ("bi-phone", "Portal app"), ("bi-cash-coin", "£35/hr")], ("#how", "bi-list-ol", "How it works")),
             secs, faqs, [], "Book lessons online", protect="Birmingham")


# ───────────────────────── 4. progress tracker ─────────────────────────
def tracker():
    f = "driving-lesson-progress-tracker-birmingham.html"
    secs = [kpis([(str(NTOP), "topics"), ("5", "groups"), ("4", "rating levels"), ("6", "readiness checks")]),
            sec("levels", "How it's rated", "Four levels for every topic", "Your instructor updates these after each lesson. You see them straight away.", levels_cards()),
            sec("syllabus", "The syllabus", f"All {NTOP} topics", "", topics_table() + shots(["student-progress", "student-progress-groups", "student-learn-topics", "student-learn"], "How it looks in the app"), alt=True),
            sec("ready", "Readiness", "When the tracker says you're ready", "", cards([("bi-check2-square", f"Check {i + 1}", e(r)) for i, r in enumerate(READY)])),
            sec("data", "Why track", "Why it matters in Birmingham", "",
                centres_table(note=f"First-attempt pass rates sit close to overall rates. Booking before you're ready wastes a £{FEE} fee and a wait of up to {fmt(max(S[k]['med'] for k in BC), ' weeks')}."), alt=True)]
    faqs = [("How do I track my driving lesson progress?", f"In the DriveSQ Portal your instructor rates {NTOP} topics from Not started to Independent after each lesson. Charts show your overall and group-by-group progress."),
            ("What does Independent mean?", "You can do it safely without help: the standard the examiner looks for."),
            ("Who decides I'm test-ready?", "Your instructor marks you Test Ready in the portal. It's the last of the six readiness checks.")]
    return P(f, "Progress tracker", "Driving Lesson Progress Tracker Birmingham | DriveSQ",
             f"Track your driving lessons: {NTOP} syllabus topics, 4 rating levels and a 6-point readiness checklist, updated by your instructor in the DriveSQ Portal.",
             "driving lesson progress tracker, learner driver progress, driving lesson syllabus, how to track driving lessons, driving progress app",
             hero("Birmingham · progress", "Track your", "progress.", f"{NTOP} topics, rated by your instructor", [("bi-diagram-3", f"{NTOP} topics"), ("bi-bar-chart", "Charts"), ("bi-check2-square", "Readiness")], ("#syllabus", "bi-list-check", "See the syllabus")),
             secs, faqs, ["data", "waits"], "Progress tracker")


# ───────────────────────── 5. theory practice ─────────────────────────
def theory_practice():
    f = "theory-test-practice-birmingham.html"
    rows = [(e(c), f"{n:,}", f"{p}%", f"{m}%", f"{w}%") for c, (n, p, m, w) in THEORY.items()]
    secs = [kpis([("700+", "practice questions"), ("14", "timed mocks"), ("50", "questions per mock"), (f"{THEORY['Birmingham'][1]}%", f"Birmingham pass rate {Y}")]),
            sec("rates", "DVSA data", "Theory test pass rates around Birmingham", "", table(["Theory centre", "Tests", "Pass rate", "Male", "Female"], rows, f"Source: DVSA DRT112A, {Y}."), alt=True),
            sec("how", "In the portal", "How to practise in the DriveSQ Portal", "",
                cards([("bi-list-task", "By topic", "Work through questions topic by topic and see which you get wrong."), ("bi-stopwatch", "Timed mocks", "14 mocks of 50 questions under time pressure, like the real test."),
                       ("bi-signpost", "Road signs", "Road signs and markings to learn."), ("bi-exclamation-triangle", "Hazard perception", "Tips and two videos on how hazard perception is scored."),
                       ("bi-rulers", "Stopping distances", "A tool for the distances the test asks about."), ("bi-stopwatch", "Countdown", "Add your theory date for a countdown.")])),
            sec("plan", "A plan", "A four-week theory plan", "",
                table(["Week", "Do this in the portal"], [("1", "Topics: alertness, attitude, safety margins, road signs"), ("2", "Topics: rules of the road, vulnerable road users, motorway rules"),
                                                         ("3", "Two timed mocks; re-do every wrong topic; hazard perception videos"), ("4", "A mock every other day; aim for 46/50 or better before test day")],
                      'The real test is 50 questions; you need 43 to pass, then the hazard perception part. Book on <a href="https://www.gov.uk/book-theory-test" target="_blank" rel="noopener">GOV.UK</a> (£23).'), alt=True)]
    faqs = [("What is the theory test pass rate in Birmingham?", f"{THEORY['Birmingham'][1]}% at Birmingham's theory centre in {Y}, from {THEORY['Birmingham'][0]:,} tests (DVSA). Great Britain: {THEORY['Great Britain'][1]}%."),
            ("Where can I practise for the theory test?", "DriveSQ learners get 700+ questions and 14 timed mock tests free in the DriveSQ Portal."),
            ("How many questions do I need to pass?", "43 out of 50 in the multiple-choice part, then you must also pass hazard perception.")]
    return P(f, "Theory test practice", "Theory Test Practice Birmingham | 700+ Questions",
             f"Theory test practice for Birmingham learners: 700+ questions and 14 timed mocks free in the DriveSQ Portal. Birmingham's pass rate was {THEORY['Birmingham'][1]}% in {Y}.",
             "theory test practice birmingham, mock theory test, free theory test practice, theory test birmingham, theory test questions",
             hero("Birmingham · theory", "Theory test", "practice.", "700+ questions, 14 mocks, free with lessons", [("bi-journal-check", "700+"), ("bi-stopwatch", "14 mocks"), ("bi-bar-chart", "DVSA data")], ("#how", "bi-play", "How it works")),
             secs, faqs, ["theory", "theory_book"], "Theory test practice")


# ───────────────────────── 6. readiness checklist ─────────────────────────
def readiness():
    f = "driving-test-readiness-checklist-birmingham.html"
    fmt_rows = [("Eyesight check", "Read a number plate from 20 metres"), ("Show me, tell me", "2 vehicle safety questions"), ("General driving", "About 20 minutes on varied roads"),
                ("Independent driving", "About 20 minutes following a sat-nav or signs"), ("Reversing manoeuvre", "1 of: parallel park, bay park, or pull up on the right"), ("Emergency stop", "Some tests include one")]
    secs = [kpis([("6", "readiness checks"), (str(NTOP), "topics rated"), (fmt(NFIRST), f"GB first-attempt pass rate {Y}"), (f"£{FEE}", "weekday test fee")]),
            sec("check", "The checklist", "Six checks before you book a Birmingham test", "The same checklist is in the DriveSQ Portal and ticks itself as you progress.",
                cards([("bi-check2-square", f"{i + 1}. {e(r)}", "") for i, r in enumerate(READY)])),
            sec("test", "The test", "What the test includes", "", table(["Part", "What happens"], fmt_rows), alt=True),
            sec("centres", "DVSA data", "First-attempt pass rates at Birmingham centres", "", centres_table()),
            sec("vs", "Portal", "Why a checklist beats a guess", "", vs_table(), alt=True)]
    faqs = [("How do I know I'm ready for my driving test?", "When all six checks are done: target hours, manoeuvres and junctions at Independent level, independent driving, theory passed or booked, and your instructor's Test Ready mark."),
            ("How many hours should I have?", "There's no legal minimum. DVSA's guide is about 45 hours of lessons plus 22 hours of practice. Your instructor sets your target in the portal."),
            (f"What's the first-time pass rate in Birmingham?", "At the five centres in " + Y + ": " + ", ".join(f"{S[k]['short']} {fmt(S[k]['first'])}" for k in BC) + " (DVSA).")]
    return P(f, "Test readiness checklist", "Am I Ready for My Driving Test? Birmingham Checklist",
             "Six checks before booking a driving test in Birmingham, the same checklist the DriveSQ Portal ticks for you, with first-time pass rates for all five centres.",
             "am i ready for my driving test, driving test readiness checklist, when am i ready for driving test, driving test checklist birmingham",
             hero("Birmingham · readiness", "Ready for", "your test?", "six checks before you book", [("bi-check2-square", "6 checks"), ("bi-bar-chart", "DVSA data"), ("bi-phone", "In the app")], ("#check", "bi-list-check", "The checklist")),
             secs, faqs, ["data", "test_what"], "Test readiness checklist")


# ───────────────────────── 7. stopping distances calculator ─────────────────────────
STOP = [(20, 6, 6), (30, 9, 14), (40, 12, 24), (50, 15, 38), (60, 18, 55), (70, 21, 75)]


def stopping():
    f = "stopping-distances-calculator-birmingham.html"
    tool = ('<div class="sol-wrap reveal" style="padding:20px"><label for="sdv" style="font-weight:600">Speed: <span id="sdo">30</span> mph</label>'
            '<input id="sdv" type="range" min="20" max="70" step="10" value="30" style="width:100%;margin:12px 0" aria-label="Speed in mph">'
            '<p style="font-size:1.1rem;margin:0">Thinking <b id="sdt">9</b> m + braking <b id="sdb">14</b> m = <b id="sds">23</b> m total '
            '(about <b id="sdc">6</b> car lengths).</p></div>'
            '<script>(function(){var D={20:[6,6],30:[9,14],40:[12,24],50:[15,38],60:[18,55],70:[21,75]},r=document.getElementById("sdv");'
            'function u(){var v=+r.value,d=D[v];document.getElementById("sdo").textContent=v;document.getElementById("sdt").textContent=d[0];'
            'document.getElementById("sdb").textContent=d[1];document.getElementById("sds").textContent=d[0]+d[1];document.getElementById("sdc").textContent=Math.round((d[0]+d[1])/4);}'
            'r.addEventListener("input",u);u();})();</script>')
    rows = [(f"{v} mph", f"{t} m", f"{b} m", f"<b>{t + b} m</b>", f"{round((t + b) / 4)}") for v, t, b in STOP]
    secs = [kpis([("23 m", "total at 30 mph"), ("96 m", "total at 70 mph"), ("6 → 14 m", "braking, 20 → 30 mph"), ("×10", "on ice (Highway Code)")]),
            sec("tool", "Calculator", "Stopping distances calculator", "Typical stopping distances from the Highway Code, for a dry road and a car in good condition.", tool),
            sec("table", "The figures", "The Highway Code stopping distances table", "",
                table(["Speed", "Thinking", "Braking", "Total", "Car lengths (≈4 m)"], rows, "Source: The Highway Code, rule 126. Braking can double in the wet and be up to ten times longer on ice."), alt=True),
            sec("remember", "Remember it", "An easy way to remember them", "",
                cards([("bi-1-circle", "Thinking = speed × 0.3", "In metres, near enough: 30 mph → 9 m."), ("bi-2-circle", "Total in feet", "Multiply speed by the 'stopping number': 30 × 2.5, 40 × 3, 50 × 3.5, 60 × 4, 70 × 4.5 (then ÷ 3.3 for metres)."),
                       ("bi-3-circle", "Two-second rule", "On a dry road, stay at least two seconds behind; double it in the wet."), ("bi-phone", "Practise in the portal", "The DriveSQ Portal has the same tool and theory questions on it.")]))]
    faqs = [("What is the stopping distance at 30 mph?", "23 metres: 9 m thinking and 14 m braking (Highway Code)."),
            ("What is the stopping distance at 70 mph?", "96 metres: 21 m thinking and 75 m braking, about 24 car lengths."),
            ("Do stopping distances come up in the theory test?", "Yes, they're a common theory question. DriveSQ learners can practise them in the portal.")]
    return P(f, "Stopping distances calculator", "Stopping Distances Calculator (Highway Code)",
             "Stopping distances calculator: thinking, braking and total distance from 20 to 70 mph from the Highway Code, plus ways to remember them for the theory test.",
             "stopping distances, stopping distances calculator, highway code stopping distances, stopping distance at 30 mph, theory test stopping distances",
             hero("Theory · stopping distances", "Stopping", "distances.", "the Highway Code figures, as a calculator", [("bi-rulers", "20–70 mph"), ("bi-book", "Highway Code"), ("bi-phone", "In the portal")], ("#tool", "bi-sliders", "Use the calculator")),
             secs, faqs, ["hc_stop"], "Stopping distances calculator")


# ───────────────────────── 8. change instructor ─────────────────────────
def change_instructor():
    f = "change-driving-instructor-birmingham.html"
    secs = [kpis([("1 form", "in the portal"), ("No", "awkward conversation"), ("7 days", "to replace an unavailable instructor"), ("£0", "to switch")]),
            sec("how", "How", "How to change driving instructor with DriveSQ", "",
                cards([("bi-person-gear", "Ask in the portal", "Use Change instructor and give a reason. It goes to DriveSQ, not your instructor."), ("bi-telephone", "We talk to you", "We check what went wrong and what you'd like instead, such as a female instructor, automatic or a calmer style."),
                       ("bi-hourglass-split", "Your hours carry over", "Block hours belong to you, not the instructor, and move with you."), ("bi-graph-up", "Your progress carries over", f"Your {NTOP} topic ratings and notes stay in your account, so the new instructor starts from where you are.")])),
            sec("from", "From another school", "Switching from another Birmingham school", "",
                cards([("bi-chat-left-text", "Tell us where you are", "Hours so far, and whether a test is booked."), ("bi-car-front", "First lesson", "An assessment drive, then your topics are rated in the portal."),
                       ("bi-shield-check", "Your money", "Unused DriveSQ hours are always refundable at £35 per hour taken. We can't refund another school's hours.")]), alt=True),
            sec("signs", "Signs", "Signs it's time to change", "",
                shots(["student-rate-instructor", "student-messages"], "Rate and message, privately") + table(["Sign", "What the portal shows you"], [("You don't know what you're working on", "Topic ratings and notes after every lesson"), ("Lessons often start late or get moved", "Lesson history, with times"),
                                                           ("You've no idea when you'll be ready", "The readiness checklist"), ("You feel uncomfortable", "Rate the lesson, or ask for a change, privately")]))]
    faqs = [("Can I change my driving instructor?", "Yes. With DriveSQ, ask in the portal or on WhatsApp. Your hours and progress move with you."),
            ("Will my instructor know I asked?", "The request goes to DriveSQ. We handle the change."),
            ("Can I switch to DriveSQ from another driving school?", "Yes. Tell us how many hours you've had and whether a test is booked; your first lesson is an assessment, not a restart.")]
    return P(f, "Change driving instructor", "Change Driving Instructor in Birmingham | DriveSQ",
             "Unhappy with your driving instructor? With DriveSQ you ask for a change in the student portal, privately, and your hours and progress carry over.",
             "change driving instructor, unhappy with driving instructor, switch driving school birmingham, new driving instructor birmingham, bad driving instructor",
             hero("Birmingham · switching", "Change", "instructor.", "privately, from the portal", [("bi-person-gear", "In the app"), ("bi-hourglass-split", "Hours carry over"), ("bi-graph-up", "Progress carries over")], ("#how", "bi-info-circle", "How it works")),
             secs, faqs, ["find"], "Change driving instructor", protect="Birmingham")


# ───────────────────────── 9. why a school with an app ─────────────────────────
def school_app():
    f = "driving-school-with-app-birmingham.html"
    ask = table(["Ask any Birmingham school", "DriveSQ's answer"],
                [("Are your prices on your website?", "Yes: £35/hr (2 hrs+), £40 single, 10 hours £350, first 10 hours £330."), ("Do I get an app? What does it actually do?", f"Yes, {NFEAT} features: lessons, hours, {NTOP}-topic progress, theory, videos, messages."),
                 ("Can I see my progress after each lesson?", "Yes, topic ratings and notes."), ("How do I know I'm ready to book a test?", "A six-point readiness checklist."),
                 ("What happens if I stop part-way through a block?", "Unused hours refunded; hours taken counted at £35."), ("Can I change instructor without an awkward conversation?", "Yes, in the portal."),
                 ("Do I need my instructor's personal number?", "No. Messages go through the portal.")])
    secs = [kpis([(str(NFEAT), "portal features"), ("7", "questions to ask"), ("£35/hr", "published price"), ("Free", "portal with lessons")]),
            sec("ask", "Before you choose", "Seven questions to ask any Birmingham driving school", "", ask),
            sec("vs", "The difference", "Why DriveSQ's portal puts it ahead of most schools", "", vs_table(), alt=True),
            sec("others", "Fair comparison", "What other schools say", "",
                f'<p>Large national schools sometimes have an app too. driveJohnson\'s, for example, says its "Learners app" lets you "observe your instructor feedback", but its Birmingham page asks for a postcode before showing prices (<a href="{I.SRC["dj_bham"][1]}" target="_blank" rel="nofollow noopener">their page</a>, checked 14 December 2026). Many local schools and independent instructors run lessons by text. Compare what each app actually does, using the table above.</p>'), passes_sec(4, 4, alt=True)] + feat_secs({k: FEATS[k] for k in ("Lessons", "Support")}, alt0=True)
    faqs = [("Why choose a driving school with an app?", "You see your lessons, hours and progress without chasing anyone, you practise theory in the same place, and you can rate lessons or change instructor privately."),
            ("Which Birmingham driving schools have an app?", "DriveSQ has its own, the DriveSQ Portal. Some national schools offer one; many local schools don't. Ask what it does before you book."),
            ("Is DriveSQ the best driving school in Birmingham?", "Judge us on the facts: published prices, published refund terms, DVSA data on every page and a free student portal with more features than most. Then try a lesson.")]
    return P(f, "Why choose a school with an app", "Driving School With an App in Birmingham | DriveSQ",
             f"Why pick a Birmingham driving school with its own app: seven questions to ask any school, and how DriveSQ's {NFEAT}-feature student portal answers them.",
             "driving school with app, best driving school birmingham, driving school app birmingham, which driving school birmingham, driving schools near me",
             hero("Birmingham · choosing a school", "A school with", "an app.", "seven questions to ask before you book", [("bi-question-circle", "7 questions"), ("bi-grid", f"{NFEAT} features"), ("bi-cash-coin", "£35/hr")], ("#ask", "bi-list-check", "The questions")),
             secs, faqs, ["find", "dj_bham"], "Why choose a school with an app", protect="Birmingham")


# ───────────────────────── 10. test day ─────────────────────────
def test_day():
    f = "driving-test-day-birmingham.html"
    addr = {"kingstanding": "Birdbrook Road, B44 9UL", "south-yardley": "Clay Lane, B26 1EA", "kings-heath": "Alcester Road South, B14 5JA", "garretts-green": "Garretts Green, B33 0SD", "shirley": "Shirley, B90 4AA"}
    secs = [kpis([("35 min", "about how long you drive for"), ("10 min", "arrive early"), ("2", "show me tell me questions"), (f"£{FEE}", "weekday fee")]),
            sec("plan", "The plan", "Your Birmingham test-day plan", "The DriveSQ Portal builds this from your test date.",
                table(["When", "Do this"], [("The week before", "A mock test with your instructor; video refresher on your weakest manoeuvre"), ("The night before", "Licence ready; check the centre on GOV.UK; sleep"),
                                         ("2 hours before", "A warm-up lesson on the roads near your centre"), ("10 minutes before", "Arrive, park, use the calm-breathing tool"),
                                         ("During", "Eyesight check, show me tell me, around 35 minutes of driving"), ("After", "Pass: your instructor can drive you home. Not this time: your feedback goes straight into the portal.")])),
            sec("centres", "Where", "Birmingham's five test centres", "",
                table(["Centre", "Where", f"Pass rate {Y}", f"Median wait ({WMO})"], [(clink(k), e(addr[k]), fmt(S[k]["p"]), fmt(S[k]["med"], " wks")) for k in BC], "Source: DVSA via GOV.UK. Check the exact address on GOV.UK when you book."), alt=True),
            sec("bring", "Bring", "What to bring", "", cards([("bi-person-vcard", "Provisional licence", "The photocard. Without it the test won't go ahead."), ("bi-eyeglasses", "Glasses or lenses", "If you need them to read a number plate at 20 metres."),
                                                         ("bi-car-front", "A suitable car", "Your instructor's dual-control car is the usual choice."), ("bi-file-earmark-text", "Theory pass", "Your theory certificate number is checked when you book.")]))]
    faqs = [("What happens on driving test day in Birmingham?", "An eyesight check, two show me tell me questions and around 35 minutes of driving, including independent driving and usually one reversing manoeuvre."),
            ("Can I use my instructor's car?", "Yes; most DriveSQ learners do. Ask when you book your test date."),
            ("How early should I arrive?", "About 10 minutes before. Car parks at Birmingham centres can be busy.")]
    return P(f, "Driving test day", "Driving Test Day in Birmingham: What to Expect",
             "Driving test day in Birmingham: a timed plan, what to bring, and pass rates and waits for Kingstanding, Kings Heath, South Yardley, Garretts Green and Shirley.",
             "driving test day, what to expect on driving test, driving test birmingham, what to bring to driving test, driving test tips birmingham",
             hero("Birmingham · test day", "Test day,", "sorted.", "a plan the portal builds for you", [("bi-clock", "Timed plan"), ("bi-geo", "5 centres"), ("bi-phone", "In the app")], ("#plan", "bi-list-ol", "The plan")),
             secs, faqs, ["data", "waits", "test_what", "showme"], "Driving test day")


def build():
    for fn in (portal, learner_app, book_online, tracker, theory_practice, readiness, stopping, change_instructor, school_app, test_day): fn()
