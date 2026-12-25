#!/usr/bin/env python3
"""Birmingham phase 5: recruiting driving instructors.

Offer details come from DriveSQ's published franchise terms (instructor-package-terms.html, version 2). Qualification facts and fees match
DriveSQ's ADI Part 3 pages (GOV.UK figures). Demand figures come from DVSA (_data/dvsa_centres_brum.json).
"""
from urllib.parse import quote
from generate_birmingham_base import *          # noqa: F401,F403
import generate_birmingham_portal as PORT

I.SRC.update({
    "adi_become": ("GOV.UK — become a driving instructor", "https://www.gov.uk/become-driving-instructor"),
    "adi_trainee": ("GOV.UK — trainee driving instructor licence", "https://www.gov.uk/trainee-driving-instructor-licence"),
    "adi_p3": ("GOV.UK — ADI part 3 test", "https://www.gov.uk/adi-part-3-test"),
})

G_JOBS = "Instructor jobs"
WA = "https://wa.me/447352932003?text=" + quote("Hi DriveSQ, I'd like to join as a driving instructor in Birmingham")
TESTS = sum(S[k]["n"] for k in BC)
MAXWAIT = max(S[k]["med"] for k in BC)
ADI_IMG = ('<figure class="reveal" style="margin:0 0 1rem"><img src="ADI.webp" width="1360" height="912" loading="lazy" decoding="async" style="width:100%;max-width:640px;height:auto;border-radius:16px" '
           'alt="A new driving instructor holding a sign reading I\'ve just passed my ADI part 3 with DriveSQ, beside his DriveSQ trainer"><figcaption class="sol-note mt-2">A DriveSQ trainee on the day he passed ADI Part 3 (Greater Manchester).</figcaption></figure>')

# One franchise, no packages, no guaranteed students (franchise terms, version 2).
OFFER = [("Weekly fee", "From £60 a week for new instructors"), ("Packages", "None: one franchise for everyone"),
         ("New students", "Shared from DriveSQ's enquiries by area, when we have them. No set number is guaranteed."),
         ("Leaving", "Any time, no notice period. The fee stops from the next full week."), ("Employment", "You stay self-employed")]
FEES = [("ADI Part 1 (theory)", "£81"), ("ADI Part 2 (your driving)", "£111"), ("Trainee licence (optional)", "£140"), ("ADI Part 3 (your teaching)", "£111"), ("First ADI badge", "£300"), ("<b>Total at first attempts</b>", "<b>£743</b>")]

IPORTAL = [("bi-calendar3", "Diary: week, day, month", "Every lesson in one diary, with hours done this week."), ("bi-speedometer", "Today and tomorrow", "Hours booked today, tomorrow and this week at a glance."),
           ("bi-people", "Your roster", "Saved pupils with lesson type and pick-up postcode."), ("bi-person-plus", "Referrals", "New learners DriveSQ sends you, with what's due and when."),
           ("bi-geo-alt", "Pupils by distance", "Every pupil on a map, with distances and radius rings to plan your day."), ("bi-sign-turn-right", "Test-route library", "Routes and instructor tips for test centres, to study with pupils."),
           ("bi-graph-up", "Pupil progress", f"Rate {PORT.NTOP} topics after each lesson; the pupil sees it in their Student Portal."), ("bi-chat-dots", "Message pupils", "Chat with push notifications, without giving out your number."),
           ("bi-cash-stack", "Payments recorded", "Log what each pupil paid against each lesson."), ("bi-file-earmark-text", "Send terms", "Send DriveSQ's terms to a new pupil in one tap."),
           ("bi-bell", "Weekly reminders", "A weekly teaching reminder, such as test preparation."), ("bi-moon-stars", "Night, day or auto", "Built for early starts and late lessons.")]
AREAS_BY = {"North": ["sutton-coldfield", "erdington", "kingstanding", "perry-barr", "handsworth", "castle-vale"], "East": ["small-heath", "alum-rock", "yardley", "stechford", "sheldon", "hodge-hill"],
            "South": ["kings-heath", "moseley", "hall-green", "selly-oak", "northfield", "longbridge"], "West & centre": ["birmingham-city-centre", "edgbaston", "harborne", "quinton", "ladywood", "jewellery-quarter"]}


def apply_btns():
    return (f'<div class="dsqx-ctas mt-4"><a class="dsqx-btn dsqx-btn--red" href="{WA}" target="_blank" rel="noopener"><i class="bi bi-whatsapp"></i>Apply on WhatsApp</a>'
            '<a class="dsqx-btn dsqx-btn--ghost" href="instructor-package-terms.html"><i class="bi bi-file-earmark-text"></i>Franchise terms</a>'
            '<a class="dsqx-btn dsqx-btn--ghost" href="driving-instructor-app-birmingham.html"><i class="bi bi-phone"></i>The Instructor Portal</a>'
            f'<a class="dsqx-btn dsqx-btn--ghost" href="{APPSTORE}" target="_blank" rel="noopener"><i class="bi bi-apple"></i>DriveSQ Portal on the App Store</a></div>')


def pkg_table():
    return table(["", "The DriveSQ franchise"], [(f"<b>{a}</b>", b) for a, b in OFFER],
                 'From our published <a href="instructor-package-terms.html">franchise terms</a>. Your written agreement applies if it differs.')


def demand_table():
    return table(["Test centre", f"Car tests {Y}", f"Median wait ({WMO})", "Pass rate"], [(clink(k), f"{S[k]['n']:,}", fmt(S[k]["med"], " wks"), fmt(S[k]["p"])) for k in BC],
                 f"{TESTS:,} car tests at Birmingham's five centres in {Y} (DVSA). Every one of those learners needed lessons first.")


def areas_html():
    return "".join(f'<h3 class="h6 mt-3" style="font-family:Oswald,sans-serif">{g}</h3>' + chips([(area_page(x), AREAS[x]["name"]) for x in xs if x in AREAS]) for g, xs in AREAS_BY.items())


PICK = [("driving-instructor-jobs-birmingham.html", "Driving instructor jobs"), ("become-a-driving-instructor-birmingham.html", "Become a driving instructor"),
        ("driving-instructor-franchise-birmingham.html", "Driving instructor franchise"), ("trainee-driving-instructor-birmingham.html", "Trainee (PDI) instructor"),
        ("driving-instructor-app-birmingham.html", "The Instructor Portal"), ("adi-part-3-training-manchester.html", "ADI Part 3 training"), ("adi-part-3-cost-calculator.html", "ADI cost calculator"),
        ("join-driving-instructor-switch-franchise.html", "Switching franchise"), ("join-driving-instructor-pdi-to-adi.html", "PDI to ADI"), ("join-driving-instructor-women.html", "Women instructors"),
        ("join-driving-instructor-career-change-40-plus.html", "Career change at 40+"), ("join-driving-instructor-taxi-drivers.html", "From taxi driving")]


def J(f, crumb, title, desc, kw, hb, secs, faqs, src, label):
    return page(f, crumb, title, desc, kw, hb, secs, faqs, src, pick=PICK, app=False, group=G_JOBS, label=label)


def jobs():
    f = "driving-instructor-jobs-birmingham.html"
    secs = [kpis([(f"{TESTS:,}", f"car tests in Birmingham, {Y}"), (fmt(MAXWAIT, " wks"), f"longest median wait ({WMO})"), ("From £60", "a week, self-employed"), ("0", "weeks' notice to leave")]),
            sec("hiring", "We're hiring", "Driving instructor jobs in Birmingham",
                "DriveSQ already has instructors working in Birmingham and is recruiting more across the city: qualified ADIs (green badge), manual or automatic, and trainee instructors (PDIs, pink badge).",
                ADI_IMG + cards([("bi-person-badge", "ADIs", "Manual or automatic, full-time or part-time."), ("bi-mortarboard", "PDIs", "Trainee licence holders working towards Part 3."),
                                 ("bi-car-front", "Your own car", "A dual-controlled car suitable for lessons."), ("bi-phone", "Happy with an app", "You run your diary and pupils in the Instructor Portal.")]) + apply_btns()),
            sec("packages", "Pay", "What it costs you, and what you get", "One simple franchise. No packages and no small print about student numbers.", pkg_table(), alt=True),
            sec("portal", "Your tools", "The Instructor Portal", "Your diary, pupils, referrals, progress records and messages in one app. Real screens below (pupil names blurred).",
                cards(IPORTAL[:4]) + shots(["instructor-dashboard", "instructor-diary", "instructor-test-routes", "instructor-theme"])),
            sec("pupils", "Your pupils get more", "Every pupil gets the Student Portal", f"Your pupils book, track and revise in the DriveSQ Student Portal ({PORTAL_NFEAT} features), so you spend lessons teaching, not chasing.",
                PORT.vs_table() + shots(["student-home", "student-progress-groups", "student-learn"]), alt=True),
            sec("demand", "Demand", "Why Birmingham needs instructors", "", demand_table()),
            sec("areas", "Where", "Areas we're recruiting for", "All of Birmingham. We match learners to the nearest instructor by postcode.", areas_html(), alt=True)]
    faqs = [("Is DriveSQ hiring driving instructors in Birmingham?", "Yes. We have instructors in Birmingham and are recruiting more: qualified ADIs, manual or automatic, and trainee instructors (PDIs)."),
            ("How much does it cost to join?", "One franchise, from £60 a week for new instructors. There are no packages. We share new students from DriveSQ's enquiries by area, but we don't guarantee a set number."),
            ("Can I leave?", "Yes, any time, with no notice period. Your fee stops from the next full week."),
            ("Am I employed by DriveSQ?", "No. You're self-employed, responsible for your own tax, insurance and ADI registration."),
            ("How do I get pupils?", "Learners who contact DriveSQ are matched to the nearest suitable instructor by postcode and appear as referrals in your Instructor Portal."),
            ("How do I apply?", "Message us on WhatsApp on 07352 932003 with your badge type, car (manual or automatic) and the areas you cover.")]
    return J(f, "Driving instructor jobs", "Driving Instructor Jobs Birmingham | DriveSQ Hiring",
             f"Driving instructor jobs in Birmingham: ADIs and PDIs, manual or automatic. One franchise from £60 a week, no notice period, and the DriveSQ Instructor Portal.",
             "driving instructor jobs birmingham, driving instructor vacancies birmingham, adi jobs birmingham, self employed driving instructor birmingham, driving school hiring birmingham",
             hero("Birmingham · we're hiring", "Driving instructor", "jobs.", "ADIs and PDIs across Birmingham", [("bi-person-badge", "ADI & PDI"), ("bi-cash-coin", "From £60/wk"), ("bi-phone", "Instructor app")], (WA, "bi-whatsapp", "Apply on WhatsApp")),
             secs, faqs, ["data", "waits", "adi_become"], "Driving instructor jobs")


def become():
    f = "become-a-driving-instructor-birmingham.html"
    steps = table(["Stage", "What it is", "Pass mark"], [("Apply", "Be 21+, have held a full licence for 3 years, pass a criminal record (DBS) check", "—"),
                                                        ("ADI Part 1", "Theory: multiple choice and hazard perception", "85/100 and 57/75"),
                                                        ("ADI Part 2", "Your own driving, to a high standard", "No more than 6 driving faults"),
                                                        ("Trainee licence (optional)", "Teach paid lessons for 6 months while preparing for Part 3; needs 40 hours of training", "—"),
                                                        ("ADI Part 3", "An examiner watches you teach a pupil", "31 out of 51"),
                                                        ("Qualify", "Register and get your green ADI badge", "—")], 'See <a href="https://www.gov.uk/become-driving-instructor" target="_blank" rel="noopener">GOV.UK</a> for the full rules.')
    secs = [kpis([("21+", "minimum age"), ("3", "tests"), ("£743", "DVSA fees at first attempts"), (f"{TESTS:,}", f"Birmingham car tests {Y}")]),
            sec("path", "The path", "How to become a driving instructor in Birmingham", "", steps),
            sec("fees", "The cost", "DVSA fees", "", table(["Stage", "DVSA fee"], FEES, 'Excludes training and a car. Work yours out with the <a href="adi-part-3-cost-calculator.html">ADI cost calculator</a>.'), alt=True),
            sec("help", "With DriveSQ", "How DriveSQ helps", "", ADI_IMG + cards([("bi-easel", "Part 3 training", 'DriveSQ trains instructors for Part 3: <a href="adi-part-3-training-manchester.html">see the training</a>.'),
                                                                               ("bi-people", "Pupils when you qualify", "Learners matched to you by postcode, through the Instructor Portal."),
                                                                               ("bi-phone", "The tools from day one", f"Diary, pupils and {PORT.NTOP}-topic progress records in the Instructor Portal."),
                                                                               ("bi-shield-check", "No long tie-in", "Leave any time, with no notice period.")]) + apply_btns()),
            sec("demand", "Demand", "Birmingham learners waiting for tests", "", demand_table(), alt=True)]
    faqs = [("How long does it take to become a driving instructor?", "Often 6 to 12 months, depending on how quickly you pass the three tests. You have two years from passing Part 1 to qualify."),
            ("How much does it cost?", "The DVSA fees come to £743 if you pass every stage first time and take a trainee licence. Training and your car are extra."),
            ("Can I earn while I train?", "Yes, with a trainee (PDI) licence you can give paid lessons for 6 months while you prepare for Part 3. DriveSQ talks to trainees.")]
    return J(f, "Become a driving instructor", "Become a Driving Instructor in Birmingham | DriveSQ",
             "How to become a driving instructor in Birmingham: the three ADI tests, £743 in DVSA fees, the trainee licence and how DriveSQ helps with Part 3 and pupils.",
             "become a driving instructor birmingham, how to become a driving instructor, adi training birmingham, driving instructor training birmingham, adi part 3 birmingham",
             hero("Birmingham · new career", "Become an", "instructor.", "three tests, then your own pupils", [("bi-123", "3 tests"), ("bi-cash-coin", "£743 DVSA fees"), ("bi-people", "Pupils from DriveSQ")], ("#path", "bi-signpost-split", "The path")),
             secs, faqs, ["adi_become", "adi_p3", "data"], "Become a driving instructor")


def franchise():
    f = "driving-instructor-franchise-birmingham.html"
    ask = table(["Ask any franchise", "DriveSQ"], [("What's the weekly fee?", "From £60 a week for new instructors"), ("Are there packages or tiers?", "No: one franchise"),
                                                   ("Where do new students come from?", "DriveSQ's enquiries, shared by area"), ("What's the notice period to leave?", "None: leave any time"),
                                                   ("Do my pupils get an app?", f"Yes: the Student Portal, {PORTAL_NFEAT} features"), ("Do I get an app?", "Yes: the Instructor Portal")])
    secs = [kpis([("£60", "a week, from"), ("1", "franchise, no packages"), ("0", "weeks' notice to leave"), ("2", "apps: yours and your pupils'")]),
            sec("packages", "The offer", "The DriveSQ franchise", "", pkg_table()),
            sec("ask", "Compare", "Six questions to ask any driving school franchise in Birmingham", "", ask + apply_btns()),
            sec("portal", "Tools", "Included: the Instructor Portal", "", cards(IPORTAL[:8]), alt=True)]
    faqs = [("How much is a driving instructor franchise in Birmingham with DriveSQ?", "From £60 a week for new instructors. There is one franchise and no packages."),
            ("Is there a contract or notice period?", "You can leave at any time, with no notice period. The fee stops from the next full week."),
            ("Can I switch from another franchise?", "Yes. Check your current agreement's notice period, then message us. See our guide to switching franchise.")]
    return J(f, "Driving instructor franchise", "Driving Instructor Franchise Birmingham | DriveSQ",
             "A driving instructor franchise in Birmingham from £60 a week: one simple franchise, no packages, no notice period to leave, and apps for you and your pupils.",
             "driving instructor franchise birmingham, driving school franchise, cheap driving instructor franchise, adi franchise birmingham, best driving instructor franchise",
             hero("Birmingham · franchise", "A simpler", "franchise.", "one franchise, no packages, no notice period", [("bi-cash-coin", "From £60/wk"), ("bi-phone", "Instructor app"), ("bi-door-open", "No notice")], ("#packages", "bi-table", "See the offer")),
             secs, faqs, ["adi_become"], "Driving instructor franchise")


def pdi():
    f = "trainee-driving-instructor-birmingham.html"
    secs = [kpis([("£140", "trainee licence"), ("6 months", "how long it lasts"), ("40 hrs", "training needed first"), ("31/51", "Part 3 pass mark")]),
            sec("what", "PDI", "Trainee driving instructor (PDI) in Birmingham", "A trainee licence (pink badge) lets you give paid lessons while you prepare for ADI Part 3.",
                table(["", ""], [("Who can apply", "Passed ADI Part 2, and had at least 40 hours of training from a qualified ADI"), ("Cost", "£140"), ("Lasts", "6 months"),
                                 ("Conditions", "Supervision or extra training, as GOV.UK sets out"), ("Then", "Pass Part 3 (31/51) to get your green badge")])),
            sec("help", "With DriveSQ", "Training with DriveSQ", "", ADI_IMG + cards([("bi-easel", "Part 3 preparation", 'Our <a href="adi-part-3-training-manchester.html">Part 3 training</a>, the marking explained and test-day checklists.'),
                                                                                    ("bi-people", "Real pupils", "Learners through the Instructor Portal, so you build hours and experience."),
                                                                                    ("bi-graph-up", "Structured lessons", f"The same {PORT.NTOP}-topic syllabus your pupils see in their app.")]) + apply_btns(), alt=True),
            sec("guides", "Guides", "Free Part 3 guides", "", chips([("adi-part-3-marking-grades-17-competencies-explained.html", "The 17 competencies"), ("adi-part-3-score-calculator.html", "Score calculator"),
                                                                    ("adi-part-3-lesson-planning-client-centred-learning-guide.html", "Lesson planning"), ("adi-part-3-test-day-checklist.html", "Test-day checklist"),
                                                                    ("adi-part-3-fail-retake-third-attempt-rules.html", "Retake rules"), ("adi-part-3-deadline-calculator.html", "Deadline calculator")]))]
    faqs = [("Does DriveSQ take trainee instructors in Birmingham?", "Yes, we talk to trainees (PDIs). Message us with where you are in the process."),
            ("What's the difference between an ADI and a PDI?", "An ADI has passed all three tests (green badge). A PDI has passed Parts 1 and 2 and holds a trainee licence (pink badge) while preparing for Part 3."),
            ("Do learners know they're booking a PDI?", "Yes. DriveSQ tells learners whether they're booking an ADI or a PDI.")]
    return J(f, "Trainee (PDI) instructor", "Trainee Driving Instructor (PDI) Birmingham | DriveSQ",
             "Trainee driving instructor (PDI) jobs in Birmingham: the £140 trainee licence, 40 hours of training, Part 3 preparation and real pupils through DriveSQ.",
             "trainee driving instructor birmingham, pdi jobs birmingham, pink badge driving instructor, pdi franchise, trainee licence driving instructor",
             hero("Birmingham · trainees", "Trainee", "instructors.", "pink badge to green badge", [("bi-person-badge", "PDI"), ("bi-easel", "Part 3 help"), ("bi-people", "Real pupils")], ("#what", "bi-info-circle", "How it works")),
             secs, faqs, ["adi_trainee", "adi_p3"], "Trainee (PDI) instructor")


def app():
    f = "driving-instructor-app-birmingham.html"
    secs = [kpis([(str(len(IPORTAL)), "headline features"), (str(PORT.NTOP), "topics you rate"), ("Free", "for DriveSQ instructors"), ("2 apps", "yours and your pupils'")]),
            sec("screens", "Screenshots", "Inside the Instructor Portal", "Real screens, pupil names blurred.", shots(["instructor-dashboard", "instructor-diary", "instructor-test-routes", "instructor-theme"])),
            sec("feats", "Features", "Everything in the Instructor Portal", "", cards(IPORTAL), alt=True),
            sec("linked", "Linked", "Linked to your pupils' Student Portal", "What you record appears in your pupil's app straight away.",
                table(["You do this in the Instructor Portal", "Your pupil sees it in the Student Portal"], [("Rate a topic after the lesson", "Their progress charts update"), ("Book a lesson", "It appears in their calendar"),
                                                                                                         ("Mark them Test Ready", "Their readiness checklist completes"), ("Send a message", "A push notification")]) + shots(["student-progress-groups", "student-messages", "student-home"])),
            sec("join", "Join", "Use it as a DriveSQ instructor", "", apply_btns(), alt=True)]
    faqs = [("What is the DriveSQ Instructor Portal?", "DriveSQ's app for its instructors: diary, roster, referrals, pupils by distance, progress records, messages, payments and test-route notes."),
            ("Can I use it without joining DriveSQ?", "No. It's for DriveSQ instructors and is included in your franchise."),
            ("Does it work on my phone?", "Yes: in the DriveSQ Portal app on iPhone (switch to the instructor side), or in any browser on Android or a laptop.")]
    return J(f, "The Instructor Portal", "Driving Instructor App Birmingham | DriveSQ Portal",
             f"The DriveSQ Instructor Portal: diary, roster, referrals, pupils by distance, {PORT.NTOP}-topic progress and messages, linked to each pupil's Student Portal.",
             "driving instructor app, driving instructor diary app, adi app, driving instructor software, driving school management app",
             hero("Birmingham · for instructors", "The instructor", "app.", "diary, pupils and progress in one place", [("bi-calendar3", "Diary"), ("bi-people", "Pupils"), ("bi-graph-up", "Progress")], ("#screens", "bi-phone", "See it")),
             secs, faqs, ["app"], "The Instructor Portal")


def build():
    for fn in (jobs, become, franchise, pdi, app): fn()
