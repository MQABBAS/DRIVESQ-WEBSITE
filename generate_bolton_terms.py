#!/usr/bin/env python3
"""DriveSQ - Bolton search-term pages (batch 7). One page per real search term a Bolton learner uses, each with its own content
(not a place-name swap): tests, rules and learning topics that are accurate everywhere, anchored to Bolton's own DVSA data,
test centre, roads and prices already in the repo. Run: python3 generate_bolton_terms.py"""
import importlib.util, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
_s = importlib.util.spec_from_file_location("gm", os.path.join(HERE, "generate_bolton_more.py"))
M = importlib.util.module_from_spec(_s); _s.loader.exec_module(M)
B, L, e, kpis, C, Y, lastwait = M.B, M.L, M.e, M.kpis, M.C, M.Y, M.lastwait
b = C["bolton"]; bp = b["years"][Y]; W = lastwait("bolton")["med"]; AD = B.LOCS["practical"]["bolton"]["addr"]
FP = b["first"][Y]["p"]; AP = b["auto"][Y]["p"]
NOTE = M.NOTE
GOV = {"licence": ("GOV.UK - Apply for your first provisional driving licence", "https://www.gov.uk/apply-first-provisional-driving-licence"),
       "test": ("GOV.UK - Driving test: cars", "https://www.gov.uk/driving-test"),
       "faults": ("GOV.UK - Driving test: what happens during the test", "https://www.gov.uk/driving-test/what-happens-during-test"),
       "showme": ("GOV.UK - Vehicle safety questions (show me, tell me)", "https://www.gov.uk/government/publications/car-show-me-tell-me-vehicle-safety-questions"),
       "adi": ("GOV.UK - Become an approved driving instructor (ADI)", "https://www.gov.uk/become-a-driving-instructor"),
       "insure": ("GOV.UK - Learning to drive: insurance and supervision rules", "https://www.gov.uk/learn-to-drive-a-car")}
for k, v in GOV.items(): B.SRC["g_" + k] = v
TERMS = [("best-driving-school-bolton.html", "Best driving school in Bolton"), ("what-happens-on-driving-test-bolton.html", "What happens on the driving test"), ("show-me-tell-me-questions-bolton.html", "Show me tell me questions"),
         ("provisional-licence-bolton.html", "Provisional licence guide"), ("learner-driver-insurance-bolton.html", "Learner driver insurance"), ("driving-test-day-checklist-bolton.html", "Test day checklist"),
         ("test-manoeuvres-explained-bolton.html", "Test manoeuvres explained"), ("first-driving-lesson-bolton.html", "Your first driving lesson"), ("driving-lessons-17-year-olds-bolton.html", "Lessons for 17-year-olds"),
         ("become-a-driving-instructor-bolton.html", "Become a driving instructor")]
M.NEW.extend(TERMS)
K = lambda *a: kpis(list(a))
CARD = lambda *c: L.cards(list(c))


def pg(f, crumb, title, desc, kw, h1, sub, ticks, secs, faqs, src, picks, kp=None):
    hero = L.hero("Bolton · DriveSQ", h1, sub, ticks, [("red", "#book", "bi-calendar-check-fill", "Book lessons"), ("ghost", "#" + secs[0][0], "bi-arrow-down", "Read the guide")])
    body = ([kp] if kp else []) + [L.sec(sid, eye, t, s, inner, alt=(i % 2 == 1)) for i, (sid, eye, t, s, inner) in enumerate(secs)]
    body += [B.photos(picks, "Recent DriveSQ passes"), M.more(f), B.sources(src, NOTE)]
    return f, M.page(f, crumb, title, desc, kw, hero, body, faqs, {}, "", picks, ds=False)


def pages():
    out = []
    # 1 best driving school
    out.append(pg("best-driving-school-bolton.html", "Best driving school Bolton", "Best Driving School in Bolton: How to Choose | DriveSQ",
        "How to choose the best driving school in Bolton: what to check, which numbers matter, and what DriveSQ offers. £35/hr manual or automatic, free app.",
        "best driving school bolton, best driving instructor bolton, top driving school bolton, good driving school bolton, which driving school bolton",
        '<span class="w">Best Driving School</span> <span class="w w--red">Bolton.</span>', "what to check before you book, with Bolton's own numbers",
        [("bi-patch-check", "DVSA approved instructors"), ("bi-phone", "Free learner app"), ("bi-cash", "£35/hr")],
        [("check", "Checklist", "Seven things that make a driving school good", "Check these with any school in Bolton, including us.",
          CARD(("bi-patch-check", "A real ADI or PDI badge", "Ask for the instructor's badge number and check it matches a current ADI badge (green) or trainee licence (pink). Every DriveSQ instructor is an ADI or PDI."),
               ("bi-cash-coin", "Clear prices", "A fair hourly rate with no hidden extras. DriveSQ is £35 an hour for manual or automatic, 10 hours for £350."),
               ("bi-star", "Reviews you can read", "Look at recent Google reviews in full, not only the star rating."),
               ("bi-phone", "Help beyond the car", "Theory practice and mock tests make a big difference: only " + str(B.X["theory"]["centres"]["Bolton"]["years"][Y]["p"]) + "% of Bolton theory tests were passes in " + Y + ". DriveSQ learners get 700+ questions and 14 mock tests free in the app."),
               ("bi-signpost-split", "Local knowledge", "Ask whether lessons cover the roads around Bolton test centre. See our <a href=\"bolton-driving-test-routes-guide.html\">test routes guide</a>."),
               ("bi-chat-dots", "Easy contact", "You should reach a real person quickly. DriveSQ replies on WhatsApp 07352 932003, usually within the hour."),
               ("bi-hourglass-split", "Test booking help", f"Bolton's median wait for a test is {W} weeks, so a good school helps you book at the right time. Use our <a href=\"driving-test-waiting-times-bolton.html\">book-by planner</a>."))),
         ("numbers", "Bolton in numbers", "Be wary of pass-rate claims", "Official DVSA figures for the Bolton centre are public. A school's own claim should be compared with them.",
          CARD(("bi-graph-up", f"{bp['p']}% pass rate", f"All Bolton car tests in {Y} (DVSA). First-time pass rate {FP}%."),
               ("bi-hourglass", f"{W} weeks", "Median wait for a Bolton test (DVSA, latest month)."),
               ("bi-trophy", "Rank", f'Bolton ranks 3rd of 11 centres around Greater Manchester. <a href="{M.F_GM}">See the league table</a>.')))],
        [("What makes the best driving school in Bolton?", "A DVSA-approved instructor, clear prices, recent reviews you can read in full, help with theory, local test-route knowledge and quick, friendly contact."),
         ("How much are driving lessons in Bolton?", "DriveSQ charges £35 an hour for manual or automatic lessons, 10 hours for £350, and 10 hours for £320 for students and NHS staff."),
         ("How can I check an instructor is approved?", "Ask to see their badge: green for a fully qualified ADI, pink for a trainee (PDI). You can also check the GOV.UK register of approved driving instructors.")],
        ("finder", "dvsa", "g_adi"), (0, 3, 6)))
    # 2 what happens on test
    out.append(pg("what-happens-on-driving-test-bolton.html", "What happens on the driving test", "What Happens on the Driving Test? Bolton Guide | DriveSQ",
        "What happens on your driving test at Bolton: eyesight check, show me tell me, about 40 minutes of driving, faults explained, and Bolton's pass rate.",
        "what happens on driving test bolton, driving test structure, how long is the driving test, how many faults to fail driving test, bolton driving test what to expect",
        '<span class="w">What Happens On</span> <span class="w w--red">The Test</span> <span class="w">Bolton.</span>', f"from the eyesight check at {AD.split(',')[0]} to your result",
        [("bi-clock", "About 40 minutes"), ("bi-exclamation-triangle", "15 faults = fail"), ("bi-graph-up", f"{bp['p']}% pass rate")],
        [("steps", "Step by step", "Your Bolton driving test, in order", f"The test starts and finishes at the Bolton centre, {AD}.",
          CARD(("bi-1-circle", "Eyesight check", "You read a number plate from a set distance. If you cannot, you fail before driving."),
               ("bi-2-circle", "Show me, tell me", "The examiner asks you one 'tell me' question before you drive and one 'show me' question while driving."),
               ("bi-3-circle", "About 40 minutes driving", "Includes around 20 minutes of independent driving, following traffic signs or a sat nav, plus one manoeuvre. An emergency stop is sometimes asked."),
               ("bi-4-circle", "Result", "The examiner tells you the result and goes through your faults. If you pass, you can drive solo from the day."))),
         ("faults", "How it is marked", "Driving faults, serious faults and dangerous faults", "",
          CARD(("bi-dash-circle", "Driving (minor) faults", "Small mistakes that are not dangerous. You can pass with up to 15."),
               ("bi-exclamation-triangle", "Serious fault", "Potentially dangerous. One serious fault is a fail."),
               ("bi-x-octagon", "Dangerous fault", "Actually dangerous. One is a fail, and the examiner may stop the test."))),
         ("bolton", "At Bolton", "Bolton's numbers", "DVSA, " + Y + ".", CARD(("bi-graph-up", f"{bp['p']}% passed", f"{bp['n']:,} tests at Bolton. First-time pass rate {FP}%."),
               ("bi-signpost-split", "The roads", '<a href="bolton-driving-test-routes-guide.html">Bolton test routes guide</a> · <a href="bolton-driving-test-centre.html">Bolton test centre</a>'),
               ("bi-hourglass-split", "Waits", f'Median wait {W} weeks. <a href="driving-test-waiting-times-bolton.html">Plan your booking</a>.')))],
        [("How long is the driving test?", "About 40 minutes of driving plus the eyesight check and short briefings."),
         ("How many faults do you need to fail?", "More than 15 driving faults, or any serious or dangerous fault."),
         ("Where do Bolton driving tests start?", f"At the Bolton test centre, {AD}."),
         ("Can I use a sat nav on the test?", "Yes, during the independent driving part the examiner may ask you to follow a sat nav or traffic signs. The examiner provides the sat nav.")],
        ("finder", "dvsa", "g_faults"), (2, 5, 8)))
    # 3 show me tell me
    out.append(pg("show-me-tell-me-questions-bolton.html", "Show me tell me questions", "Show Me Tell Me Questions & Answers | Bolton | DriveSQ",
        "Show me tell me questions and answers for the driving test, explained simply, with the Bolton test centre in mind. Practise them in a lesson.",
        "show me tell me questions bolton, show me tell me answers, driving test questions, tell me questions driving test, show me questions",
        '<span class="w">Show Me</span> <span class="w w--red">Tell Me</span> <span class="w">Bolton.</span>', "the vehicle safety questions, with plain-English answers",
        [("bi-question-circle", "Examples with answers"), ("bi-car-front", "Practise in your lesson"), ("bi-patch-check", "DVSA questions")],
        [("tell", "Tell me", "Examples of 'tell me' questions", "You get one of these before you drive. DVSA publishes the full list; here are common ones.",
          CARD(("bi-record-circle", "How would you check the brakes?", "Brakes should not feel spongy or slack. On a short drive, they should work effectively and the car should not pull to one side."),
               ("bi-circle", "How do you check tyres are safe?", "Tread depth at least 1.6mm across the central three-quarters, no bulges or cuts, and the right pressure (see the handbook)."),
               ("bi-droplet", "How would you check engine oil?", "Parked on level ground, engine off for a few minutes, use the dipstick to check the level is between minimum and maximum."),
               ("bi-thermometer", "How do you check engine coolant?", "Find the coolant tank, check the level is between the minimum and maximum marks. Check when the engine is cold."),
               ("bi-lightbulb", "How do you check the lights?", "Switch them on, walk round the car and check each light works. Use a reflection or ask someone to help."))),
         ("show", "Show me", "Examples of 'show me' questions", "You get one of these while driving. Do not worry if you get it a bit wrong: it is at most a driving fault.",
          CARD(("bi-wind", "Show me how you wash and clean the rear windscreen", "Operate the rear washer and wiper control."),
               ("bi-cloud-fog", "Show me how you demist the windscreen", "Use the demister controls, air conditioning and temperature, as appropriate for your car."),
               ("bi-megaphone", "Show me the horn", "Sound the horn, only when the car is parked safely and the road is quiet.")), ),
         ("how", "Learning them", "The easy way to learn them", "", CARD(("bi-calendar-check", "In lessons", "Your DriveSQ instructor will practise them with you in your own test car."),
               ("bi-journal-check", "In the app", '<a href="driving-lesson-app-bolton.html">DriveSQ Portal</a> has theory and test prep.'),
               ("bi-info-circle", "Check the official list", "Always check the current DVSA list at the source below.")))],
        [("How many show me tell me questions are on the test?", "Two: one 'tell me' before you drive and one 'show me' while you are driving."),
         ("What happens if I get a show me tell me question wrong?", "It is at most one driving fault. A wrong answer alone does not fail you, though a serious fault, for example if you did something unsafe while answering, would.")],
        ("g_showme", "finder"), (1, 4, 7)))
    # 4 provisional licence
    out.append(pg("provisional-licence-bolton.html", "Provisional licence Bolton", "Provisional Licence for Bolton Learners | DriveSQ",
        "How to get a provisional driving licence in Bolton: who can apply, what you need, and what to do next. Includes theory test and lessons plan.",
        "provisional licence bolton, apply provisional driving licence, how to get a provisional licence, provisional licence age, first provisional licence",
        '<span class="w">Provisional</span> <span class="w w--red">Licence</span> <span class="w">Bolton.</span>', "who can apply, what you need and what to do next",
        [("bi-card-heading", "Apply on GOV.UK"), ("bi-person-check", "From 15 years 9 months"), ("bi-signpost-split", "Then book lessons")],
        [("how", "The basics", "How to get your first provisional licence", "Apply on GOV.UK. Do not use unofficial websites that charge extra.",
          CARD(("bi-calendar", "When you can apply", "From 15 years and 9 months. You can drive a car from your 17th birthday, or from 16 on the enhanced rate of PIP mobility."),
               ("bi-passport", "What you need", "Your passport or other ID, your National Insurance number if you have one, and addresses for the last three years."),
               ("bi-person-bounding-box", "A photo", "The online process lets you use a digital photo in many cases."),
               ("bi-credit-card", "The fee", "Pay the fee on GOV.UK. Check the current fee there."))),
         ("next", "Next steps", "After you get the licence", "", CARD(("bi-journal-check", "Theory test", "You need a provisional licence to book the theory test. Our <a href=\"" + B.F_TH + "\">Bolton theory guide</a> has pass rates and tips."),
               ("bi-car-front", "Lessons", "You can start lessons once the licence arrives. DriveSQ is £35 an hour. <a href=\"driving-lessons-bolton.html\">Book in Bolton</a>."),
               ("bi-shield-check", "Insurance", "Check insurance if you practise in a private car.")))],
        [("How old do you have to be to get a provisional licence?", "You can apply at 15 years and 9 months and drive a car from your 17th birthday, or from 16 if you receive the enhanced rate of the mobility component of PIP."),
         ("Where do I apply for a provisional licence?", "On GOV.UK. Beware of sites that add fees."),
         ("Do I need a provisional licence before lessons?", "Yes, before you drive on the road.")],
        ("g_licence",), (0, 6, 9)))
    # 5 learner insurance
    out.append(pg("learner-driver-insurance-bolton.html", "Learner driver insurance Bolton", "Learner Driver Insurance in Bolton Explained | DriveSQ",
        "Learner driver insurance in Bolton: what you need for private practice, your options, and why lessons with an instructor are already covered.",
        "learner driver insurance bolton, learner insurance, private practice insurance, short term learner insurance, practice car insurance",
        '<span class="w">Learner Driver</span> <span class="w w--red">Insurance</span> <span class="w">Bolton.</span>', "private practice: what you need to be covered",
        [("bi-shield-check", "In lessons: covered"), ("bi-car-front", "Private car: check"), ("bi-clock", "22 hours of practice")],
        [("rules", "The rules", "When you need insurance", "",
          CARD(("bi-person-badge", "In a lesson", "Your instructor's car is insured for lessons. You do not need your own policy."),
               ("bi-people", "In a family car", "You need insurance covering you as a learner. The owner can add you to their policy or you can buy a separate learner policy."),
               ("bi-clock-history", "Why practise", "DVSA's average is about 45 hours of lessons plus 22 hours of private practice. <a href=\"" + M.F_HOW + "\">Calculate yours</a>."),
               ("bi-exclamation-triangle", "Supervisor", "The person supervising must be at least 21 and have held a full licence for the right category for at least 3 years."))),
         ("tips", "Tips", "Keep it cheap and legal", "", CARD(("bi-tag", "Compare quotes", "Prices vary a lot, compare several."),
               ("bi-file-earmark-text", "Tell the truth", "State accurately who drives and where it is kept."),
               ("bi-car-front-fill", "L plates", "Display L plates when learning.")))],
        [("Do I need insurance for driving lessons in Bolton?", "No. Your instructor's insurance covers the lesson."),
         ("Do I need insurance to practise in my parent's car?", "Yes. You must be insured to drive, either named on their policy or on a separate learner policy."),
         ("Who can supervise me?", "Someone aged at least 21 who has held a full licence for the category for at least 3 years.")],
        ("g_insure",), (2, 5, 8)))
    # 6 test day checklist
    out.append(pg("driving-test-day-checklist-bolton.html", "Driving test day checklist Bolton", "Driving Test Day Checklist for Bolton | DriveSQ",
        "A simple checklist for your driving test day at Bolton: what to bring, when to arrive, car rules and a calm routine. Based on GOV.UK guidance.",
        "driving test day checklist bolton, what to bring to driving test, driving test day tips, bolton driving test checklist, night before driving test",
        '<span class="w">Test Day</span> <span class="w w--red">Checklist</span> <span class="w">Bolton.</span>', f"what to bring and do on test day at {AD.split(',')[0]}",
        [("bi-card-checklist", "What to bring"), ("bi-alarm", "Arrive early"), ("bi-car-front", "Car rules")],
        [("bring", "Bring", "What to bring", "", CARD(("bi-card-heading", "Your photocard licence", "You must bring your photocard driving licence."),
               ("bi-eyeglasses", "Glasses or contacts", "If you need them to read a number plate, wear them."),
               ("bi-car-front", "A suitable car", "It must meet DVSA's test vehicle rules. Your DriveSQ instructor can provide a car for the test."),
               ("bi-droplet", "Water and a snack", "Keep calm and hydrated while you wait."))),
         ("day", "On the day", "A calm routine", "", CARD(("bi-moon", "The night before", "Sleep. Skip cramming, do one last look at your notes."),
               ("bi-sunrise", "Morning", "Eat, drive or be driven to the centre early, and have a short warm-up lesson if you can."),
               ("bi-geo-alt", "Arrive", f"Arrive at {AD} about 10 minutes before your slot."),
               ("bi-hand-thumbs-up", "During", "If you make a mistake, forget it and focus on the next hazard. Examiners expect minor faults."))),
         ("after", "Afterwards", "Pass or not yet", f"Bolton's pass rate was {bp['p']}% in {Y}, so about half pass first time. If it is not yet, learn from the feedback.", CARD(("bi-trophy", "If you pass", "Celebrate and ask about Pass Plus."), ("bi-arrow-repeat", "If you do not", f'<a href="bolton-driving-test-centre-pass-rate-wait-time.html">Check waits</a> and book again when ready.')))],
        [("What do I need to bring to my driving test?", "Your photocard driving licence, glasses or contacts if you need them, and a car that meets DVSA's test vehicle rules."),
         ("When should I arrive for my driving test at Bolton?", "About 10 minutes before your test time."),
         ("Is it normal to be nervous?", "Yes, very. Examiners expect it. See our <a href=\"97193-nervous-driver-lessons-bolton.html\">nervous driver lessons in Bolton</a>.")],
        ("g_test", "finder"), (1, 3, 9)))
    # 7 smart parking manoeuvres
    out.append(pg("test-manoeuvres-explained-bolton.html", "Driving test manoeuvres", "Driving Test Manoeuvres Explained | Bolton | DriveSQ",
        "The driving test manoeuvres explained: parallel park, bay park, pull up on the right and reverse. Tips from Bolton instructors and how to practise.",
        "driving test manoeuvres bolton, parallel parking tips, bay parking driving test, reverse park, pull up on the right, manoeuvres explained",
        '<span class="w">Test</span> <span class="w w--red">Manoeuvres</span> <span class="w">Bolton.</span>', "what is asked on the test and how to get them right",
        [("bi-p-square", "Parallel park"), ("bi-grid-3x3", "Bay park"), ("bi-arrow-left-right", "Pull up on right")],
        [("list", "The manoeuvres", "One of these is on your test", "The examiner chooses one.",
          CARD(("bi-p-square", "Parallel park", "Reverse into a space behind a parked car at the side of the road."),
               ("bi-grid-3x3", "Bay park", "Drive in and reverse out, or reverse in and drive out, of a parking bay. You choose which on test."),
               ("bi-arrow-left-right", "Pull up on the right", "Pull up on the right, reverse for about two car lengths, then rejoin traffic."))),
         ("tips", "Tips", "Make them easy", "", CARD(("bi-eye", "All-round observation", "Look before, during and after every move."),
               ("bi-speedometer", "Slow", "Control the speed with the clutch (or brake in an automatic)."),
               ("bi-arrow-repeat", "Practise", f'Lessons cover each in quiet streets. See our <a href="96130-manoeuvres-driving-lessons-bolton.html">manoeuvres lessons in Bolton</a>.')))],
        [("How many manoeuvres are on the driving test?", "One, chosen by the examiner."),
         ("Do I fail if I hit the kerb?", "Touching the kerb is usually a driving fault, mounting it might be serious. Control and observation matter most.")],
        ("g_test",), (3, 6, 9)))
    # 8 first driving lesson
    out.append(pg("first-driving-lesson-bolton.html", "First driving lesson Bolton", "Your First Driving Lesson in Bolton | DriveSQ",
        "What happens on your first driving lesson in Bolton: what to bring, what you will learn and what to expect. Manual or automatic, from £35 an hour.",
        "first driving lesson bolton, first driving lesson what to expect, first driving lesson tips, beginner driving lesson, what happens first driving lesson",
        '<span class="w">First Driving</span> <span class="w w--red">Lesson</span> <span class="w">Bolton.</span>', "what to bring, what you will do and what happens next",
        [("bi-1-circle", "Start from zero"), ("bi-cash", "£35/hr"), ("bi-geo-alt", "Pick-up in Bolton")],
        [("bring", "Before", "What to bring", "", CARD(("bi-card-heading", "Your provisional licence", "You must have it. <a href=\"provisional-licence-bolton.html\">How to get one</a>."),
               ("bi-eyeglasses", "Glasses", "If you wear them to drive."),
               ("bi-shoe", "Sensible shoes", "Flat, flexible soles, no heels or sliders."))),
         ("do", "In the car", "What you will do", "", CARD(("bi-car-front", "Cockpit drill", "Seat, mirrors, seatbelt, controls."),
               ("bi-play-circle", "Move off and stop", "Controls explained, then moving off and stopping in a quiet road."),
               ("bi-signpost", "Steering and gears", "Basic steering, changing gear or using an automatic."),
               ("bi-chat-dots", "Plan", "Your instructor tells you how many hours you may need. DVSA's average is about 45. <a href=\"" + M.F_HOW + "\">Estimate yours</a>."))),
         ("next", "After", "Next steps", "", CARD(("bi-phone", "Get the app", '<a href="driving-lesson-app-bolton.html">DriveSQ Portal</a> is free: theory questions and your lessons.'), ("bi-journal-check", "Theory test", f'<a href="{B.F_TH}">Bolton theory pass rates</a>.')))],
        [("What happens on a first driving lesson?", "You learn the controls, move off and stop, and practise steering on a quiet road with your instructor's dual controls."),
         ("Do I need a provisional licence for a first lesson?", "Yes."),
         ("How much is a first driving lesson in Bolton?", "£35 for an hour, manual or automatic.")],
        ("g_licence",), (0, 4, 8)))
    # 9 17-year-olds
    ar = {a["age"]: a for a in b["age"]}
    out.append(pg("driving-lessons-17-year-olds-bolton.html", "Driving lessons 17 year olds Bolton", "Driving Lessons for 17-Year-Olds in Bolton | DriveSQ",
        f"Driving lessons for 17-year-olds in Bolton: Bolton's 17-year-old pass rate was {ar['17']['p']}% in {Y}. How to start, theory test and costs.",
        "driving lessons 17 year olds bolton, learn to drive at 17, 17 year old driving lessons, driving test 17 bolton, young drivers bolton",
        '<span class="w">Driving Lessons</span> <span class="w w--red">Age 17</span> <span class="w">Bolton.</span>', "start at 17 with Bolton's own pass-rate data",
        [("bi-person", "From 17"), ("bi-graph-up", f"{ar['17']['p']}% passed at 17"), ("bi-cash", "£35/hr")],
        [("data", "The data", "How 17-year-olds do at Bolton", f"DVSA {Y}: {ar['17']['n']} tests at age 17, pass rate {ar['17']['p']}%; at 18 {ar['18']['p']}%.",
          CARD(("bi-graph-up", "Compare ages", f'<a href="driving-test-pass-rate-by-age-bolton.html">Pass rate by age at every centre near Bolton</a>.'),
               ("bi-calendar", "Start at 17", "You can drive a car from your 17th birthday, and apply for your provisional licence from 15 years and 9 months."),
               ("bi-mortarboard", "Student rate", '10 hours for £320 for students. <a href="driving-lessons-students-bolton.html">Student lessons</a>.'),
               ("bi-journal-check", "Theory first", f'<a href="{B.F_TH}">Theory pass rates in Bolton</a>.')))],
        [("What is the pass rate for 17-year-olds in Bolton?", f"{ar['17']['p']}% in {Y} (DVSA), from {ar['17']['n']} tests."),
         ("Can I learn to drive at 17?", "Yes. You can drive a car from your 17th birthday and apply for the provisional licence earlier."),
         ("How much are lessons for 17-year-olds?", "£35 an hour, or 10 hours for £320 for students.")],
        ("dvsa", "g_licence"), (2, 5, 7)))
    # 10 become instructor
    out.append(pg("become-a-driving-instructor-bolton.html", "Become a driving instructor Bolton", "Become a Driving Instructor in Bolton (ADI) | DriveSQ",
        "How to become a driving instructor in Bolton: ADI requirements, the three tests, the Bolton ADI test centre, and joining DriveSQ.",
        "become a driving instructor bolton, adi training bolton, driving instructor jobs bolton, how to become an adi, driving instructor career",
        '<span class="w">Become A</span> <span class="w w--red">Driving Instructor</span> <span class="w">Bolton.</span>', "ADI qualification, the tests and your first pupils",
        [("bi-mortarboard", "3 tests"), ("bi-geo-alt", "ADI tests at Bolton"), ("bi-chat-dots", "Join DriveSQ")],
        [("path", "The path", "How to qualify", "To be an ADI you must be at least 21, hold a full UK or EU licence for at least 3 years and pass a DBS check.",
          CARD(("bi-1-circle", "Part 1", "Theory and hazard perception."), ("bi-2-circle", "Part 2", "An enhanced driving test."),
               ("bi-3-circle", "Part 3", "Instructional ability: an examiner watches you teach a pupil."))),
         ("bolton", "Bolton", "Tests at Bolton", f"The Bolton test centre ({AD}) offers car, ADI part 2 and ADI part 3 tests ({B.LOCS['practical']['bolton']['types']}).",
          CARD(("bi-geo-alt", "Part 3 at Bolton", '<a href="adi-part-3-test-centre-bolton-manchester.html">ADI part 3 test centre Bolton</a>'),
               ("bi-chat-dots", "Join DriveSQ", "Message 07352 932003 on WhatsApp to join as an instructor."),
               ("bi-phone", "Tools", "DriveSQ instructors get a booking dashboard and the learner app.")))],
        [("How do I become a driving instructor in Bolton?", "Pass the three ADI tests: theory and hazard perception, an advanced driving test, and the instructional ability test. You must be 21+, hold a full licence for 3 years and pass a DBS check."),
         ("Where do ADI tests take place near Bolton?", f"Bolton test centre hosts ADI part 2 and part 3 tests ({AD}).")],
        ("g_adi", "finder"), (0, 2, 9)))
    return out


def link_existing():
    names = {f: t for f, t in M.NEW}
    return M.link_existing()


def main():
    out = dict(pages())
    for f, h in out.items(): open(os.path.join(HERE, f), "w", encoding="utf-8").write(h)
    sm = os.path.join(HERE, "sitemap-1.xml"); x = open(sm, encoding="utf-8").read()
    for f in out:
        loc = f"<loc>{M.L.SITE}/{f}</loc>"
        x = re.sub(re.escape(loc) + r"<lastmod>[^<]*</lastmod>", loc + f"<lastmod>{M.TODAY}</lastmod>", x) if loc in x else x.replace("</urlset>", f"  <url>{loc}<lastmod>{M.TODAY}</lastmod></url>\n</urlset>")
    open(sm, "w", encoding="utf-8").write(x)
    print("wrote", len(out), "pages | linked from", M.link_existing(), "pages | hubs", M.link_hubs())


if __name__ == "__main__":
    main()
