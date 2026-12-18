#!/usr/bin/env python3
"""Birmingham phase 7: the search terms that still had no Birmingham page (manual lessons, retaking after a fail, a car for the
test, overseas licence holders, how many lessons, provisional licence). Rules are GOV.UK's; numbers are DVSA's; nothing promised
that DriveSQ doesn't already say elsewhere on the site."""
from generate_birmingham_base import *          # noqa: F401,F403
import generate_birmingham_local as LOC

I.SRC.update({
    "nongb": ("GOV.UK — driving in Great Britain on a non-GB licence", "https://www.gov.uk/driving-nongb-licence"),
    "exch": ("GOV.UK — exchange a non-GB driving licence", "https://www.gov.uk/exchange-nongb-driving-licence"),
    "nat_std": ("GOV.UK — the national standard for driving cars", "https://www.gov.uk/government/publications/national-standard-for-driving-cars-and-light-vans"),
})

NEW = [("manual-driving-lessons-birmingham.html", "Manual lessons"), ("failed-driving-test-birmingham.html", "Failed your test?"),
       ("car-for-driving-test-birmingham.html", "Car for your test"), ("driving-lessons-foreign-licence-birmingham.html", "Overseas licence holders"),
       ("how-many-driving-lessons-birmingham.html", "How many lessons?"), ("provisional-licence-birmingham.html", "Provisional licence")]
LOC.SERVICES.extend(NEW)          # same list object as SERVICE_CHIPS: every service page's chips now include these


def manual(k):
    s = S[k]; return round((s["p"] * s["n"] - s["auto"] * s["auto_n"]) / (s["n"] - s["auto_n"]), 1)


def build():
    svc, steps, rate_table = LOC.svc, LOC.steps, LOC.rate_table
    ks, sh = S["kingstanding"], S["shirley"]
    allr = lambda f, lab: table(["Test centre", lab, "Overall", f"Median wait ({WMO})"], [(clink(k), fmt(f(k)), fmt(S[k]["p"]), fmt(S[k]["med"], " wks")) for k in BC])

    bm = max(BC, key=manual)
    svc("manual-driving-lessons-birmingham.html", "Manual lessons", "Manual Driving Lessons Birmingham | £35/hr",
        "Manual driving lessons in Birmingham at £35/hr, 10 hours £350. A manual licence covers automatics too. Manual pass rates for every Birmingham test centre.",
        "manual driving lessons birmingham, manual driving instructor birmingham, manual driving school birmingham, learn to drive manual birmingham, gearbox lessons birmingham",
        hero("Birmingham · manual", "Manual", "lessons.", "£35 an hour, one licence for both", [("bi-gear", "Clutch & gears"), ("bi-cash-coin", "£35/hr"), ("bi-phone", "Free app")], ("#why", "bi-info-circle", "Why manual")),
        [("£35/hr", "manual or automatic"), (fmt(manual(bm)), f"manual pass rate, {SHORT[bm]} (derived)"), (f"{sum(S[k]['n'] - S[k]['auto_n'] for k in BC):,}", f"manual tests in Birmingham, {Y}"), ("Both", "a manual licence covers automatics")],
        ("Manual", "Manual driving lessons in Birmingham", "Clutch control, gears and hill starts: harder at first, but the licence lets you drive both kinds of car.",
         [("bi-key", "One licence, both cars", "Pass in a manual and you can drive manual and automatic cars. An automatic licence covers automatics only."),
          ("bi-cash-stack", "Cheaper first cars", "Second-hand manuals are usually cheaper to buy, and many family cars are still manual."),
          ("bi-signpost-2", "Hill starts at home", "Birmingham has plenty of hills to practise on: Rednal, Frankley, Weoley Castle and the Lickey Road side of Longbridge."),
          ("bi-graph-up", "Progress you can see", "Clutch control, gears and hill starts are all rated in the DriveSQ Portal app, so you know when they're done.")]),
        [sec("rates", "DVSA data", "Manual pass rates at Birmingham's test centres",
             "Derived from DVSA figures: all tests minus automatic tests. DVSA doesn't publish a manual-only rate.",
             allr(manual, "Manual (derived)"))],
        [("How much are manual driving lessons in Birmingham?", "£35 an hour for lessons of 2 hours or more, £40 for a single hour, £350 for 10 hours. New learners get their first 10 hours for £330. Automatic is the same price."),
         ("Should I learn manual or automatic?", "Manual if you want to drive any car, or expect to buy a cheaper second-hand one. Automatic if you want fewer things to learn. You can switch after a few lessons; tell your instructor."),
         ("Is the manual pass rate higher in Birmingham?", f"At all five Birmingham centres it was higher than the automatic rate: for example Kingstanding {fmt(manual('kingstanding'))} manual (derived) against {fmt(ks['auto'])} automatic in {Y}."),
         ("Can I upgrade from automatic to manual later?", "Yes, by passing a manual practical test. You don't need another theory test (GOV.UK).")],
        src=["data", "test_what", "app"], areas=LOC.grid_chips("man"))

    svc("failed-driving-test-birmingham.html", "Failed your test?", "Failed Your Driving Test in Birmingham? Next Steps",
        "Failed your driving test in Birmingham? Rebook at least 10 working days away, fix the faults on your report, and switch instructor with no penalty.",
        "failed driving test birmingham, retake driving test birmingham, failed driving test what next, resit driving test birmingham, driving lessons after failing test",
        hero("Birmingham · retake", "Failed", "your test?", "what to do next, step by step", [("bi-arrow-repeat", "10 working days"), ("bi-clipboard-check", "Fix the faults"), ("bi-phone", "Free app")], ("#steps", "bi-list-ol", "Next steps")),
        [("10", "working days before a retest (GOV.UK)"), (fmt(ks["p"]), f"Kingstanding pass rate {Y}"), (fmt(ks["first"]), "first-attempt rate there"), (f"£{FEE}", f"test fee (£{FEE_EVE} evenings/weekends)")],
        ("After a fail", "Most people who pass didn't on their first go", f"In {Y}, {fmt(ks['first'])} of first attempts at Kingstanding passed against {fmt(ks['p'])} of all tests. A fail tells you exactly what to work on.",
         [("bi-file-earmark-text", "Keep the report", "The examiner marks every driving, serious and dangerous fault. That's your lesson plan."),
          ("bi-calendar-plus", "Rebook straight away", "You choose a date at least 10 working days away. Waits are long in Birmingham, so book now and cancel later if needed."),
          ("bi-arrow-left-right", "Switching is easy", "Bring your report and we start where you are, not from scratch. An assessment lesson first."),
          ("bi-geo", "Same centre or another?", "Your choice. We teach routes around Kingstanding, Garretts Green, South Yardley, Kings Heath and Shirley.")]),
        [sec("steps", "Step by step", "From fail to retest", "", steps([
            ("Today.", "Read the test report. Note each serious fault and any driving fault marked more than once."),
            ("This week.", f"Rebook on GOV.UK (at least 10 working days away). The fee is £{FEE} on weekdays, £{FEE_EVE} evenings and weekends."),
            ("First lesson.", "An assessment drive on the roads where the faults happened."),
            ("Lessons.", "Targeted practice, with the topics re-rated in the DriveSQ Portal app."),
            ("Mock test.", "A full mock on your centre's roads, marked the way an examiner marks."),
            ("Retest.", "Your instructor's car, a warm-up drive first.")])),
         sec("rates", "DVSA data", "Overall and first-attempt pass rates", "Rates for all attempts include retests.", allr(lambda k: S[k]["first"], "First attempt"), alt=True)],
        [("How soon can I retake my driving test after failing?", "You have to choose a date at least 10 working days away (GOV.UK). In Birmingham the real limit is usually the wait for a slot."),
         ("Can I appeal a failed driving test?", "Only if you can prove the examiner didn't follow the law. Even then the result can't be changed, but you might get a refund or a free retest (GOV.UK)."),
         ("I failed with another school. Can I switch to DriveSQ?", "Yes. Send your postcode and your test report. There's no penalty for switching and we start from where you are."),
         ("How many lessons will I need before a retest?", "It depends on the faults. One serious fault on a roundabout might need a few focused hours; several faults usually need more. Your instructor will say after the first lesson.")],
        src=["fail", "book", "fees", "data", "attempts"])

    svc("car-for-driving-test-birmingham.html", "Car for your test", "Car for Driving Test Birmingham | DriveSQ",
        "Need a car for your driving test in Birmingham? DriveSQ learners use their instructor's car at no extra charge, with a warm-up drive first. GOV.UK car rules.",
        "car for driving test birmingham, car hire for driving test birmingham, use instructor car for test, driving test car rental birmingham, test day car birmingham",
        hero("Birmingham · test day", "A car for", "your test.", "your instructor's car, no extra charge", [("bi-car-front", "Dual controls"), ("bi-cash-coin", "No hire fee"), ("bi-sun", "Warm-up drive")], ("#why", "bi-info-circle", "How it works")),
        [("£0", "car hire for DriveSQ learners"), ("Warm-up", "drive before the test"), (fmt(ks["med"], " wks"), f"Kingstanding median wait ({WMO})"), ("5", "Birmingham test centres")],
        ("Test day", "Using your instructor's car for the test", "The car you learned in, an instructor who knows the centre, and a short drive first to settle nerves.",
         [("bi-car-front", "The car you know", "Same mirrors, same biting point, same seat. One less new thing on the day."),
          ("bi-cash-coin", "No hire fee", "When you learn with DriveSQ, your instructor provides the car for your test at no extra charge. You pay for your lessons and the DVSA test fee only."),
          ("bi-shield-check", "Meets the rules", "Extra rear-view mirror for the examiner, L-plates, insured for the test, no warning lights: GOV.UK's checklist, already done."),
          ("bi-chat-dots", "Arrange it in the app", "Tell your instructor your test date and time in the DriveSQ Portal app.")]),
        [sec("rules", "GOV.UK", "If you use your own car instead", "Your test is cancelled, and you pay again, if the car doesn't meet the rules.", table(["Rule", "What it means"],
            [("Extra interior mirror", "Fitted for the examiner"), ("Passenger seatbelt and head restraint", "Slip-on head restraints aren't allowed"), ("No warning lights", "For example the airbag light"),
             ("Tyres", "Legal tread, no damage, no space-saver spare"), ("L-plates", "Front and rear"), ("Taxed, MOT, insured", "Insured for a driving test: check with your insurer"),
             ("Speed and speedometer", "Can reach 62 mph, with a properly fitted mph speedometer"), ("Smoke-free and tidy", "No rubbish in footwells, door pockets or cup holders")], "Source: GOV.UK, using your own car for your test.")),
         sec("centres", "Test centres", "Birmingham test centres", "", centres_table(), alt=True)],
        [("Can I hire a car just for my driving test in Birmingham?", "We provide the test car for DriveSQ learners, with a warm-up drive first. If you haven't learned with us, book a few lessons first so the instructor can see you're ready."),
         ("Is there an extra charge for the test car?", "No. When you learn with DriveSQ there's no hire fee or test-day surcharge."),
         ("Can I take my test in my own car?", "Yes, if it meets GOV.UK's rules: an extra mirror for the examiner, L-plates, a passenger head restraint, no warning lights, and insurance that covers a driving test."),
         ("Can I take the test in an automatic?", "Yes. If you pass in an automatic, your licence covers automatics only.")],
        src=["car", "book", "fees", "data"])

    svc("driving-lessons-foreign-licence-birmingham.html", "Overseas licence holders", "Driving Lessons for Overseas Licence Holders Birmingham",
        "Moved to Birmingham with a foreign licence? Check if you can exchange it, then lessons at £35/hr to pass the UK test: theory, practical and test routes.",
        "foreign driving licence birmingham, overseas licence uk test birmingham, international driving licence birmingham, driving lessons for foreigners birmingham, convert foreign licence uk",
        hero("Birmingham · overseas licence", "Overseas", "licence?", "lessons for the UK test, from £35/hr", [("bi-globe2", "Any country"), ("bi-cash-coin", "£35/hr"), ("bi-phone", "Free theory app")], ("#steps", "bi-list-ol", "Step by step")),
        [("12 months", "usual limit on a non-exchangeable licence after you become resident"), ("£23", "theory test"), (f"£{FEE}", "practical test (weekday)"), ("700+", "theory questions in the app")],
        ("Experienced drivers", "Lessons for drivers with a licence from abroad", "You can already drive. What's new is driving on the left, UK roundabouts, Birmingham's bus lanes and how the UK test is marked.",
         [("bi-arrow-left-right", "Exchange first, if you can", "Some countries' licences can be swapped for a GB licence without a test. Use GOV.UK's checker before booking anything."),
          ("bi-signpost-split", "Driving on the left", "Roundabouts clockwise, right turns across traffic, and lane discipline on islands like Kingstanding Circle."),
          ("bi-clipboard-check", "How the test is marked", "Mirror checks, signals and speed are marked strictly. Habits from home are the usual faults."),
          ("bi-book", "Theory in your pocket", "The DriveSQ Portal app has 700+ questions, 14 mock tests and hazard perception practice.")]),
        [sec("steps", "Step by step", "From an overseas licence to a GB licence", "", steps([
            ("Check your licence.", "Use GOV.UK's checker: you may be able to exchange it, or drive on it for a limited time."),
            ("Provisional licence.", "If you need to take a test, apply for a GB provisional licence (£34 online). You need to have been allowed to live in Great Britain for at least 185 days."),
            ("Theory test.", "£23, booked on GOV.UK. Practise in the app first."),
            ("Assessment lesson.", "Usually 2 hours. Your instructor tells you honestly how many more you need, often far fewer than a beginner."),
            ("Book the practical.", f"£{FEE} weekdays, £{FEE_EVE} evenings and weekends. Only you can book it on GOV.UK."),
            ("Test-route practice.", "Mock tests around your chosen centre, then the test in your instructor's car.")])),
         sec("centres", "Test centres", "Birmingham test centres", "", centres_table(), alt=True)],
        [("Can I drive in Birmingham on my foreign licence?", "Often for a limited time. Many drivers who become resident can use a full licence from a non-exchangeable country for up to 12 months. Check your own case with the GOV.UK checker; the rules depend on the country and when you became resident."),
         ("Can I exchange my licence without a test?", "For some countries, yes. GOV.UK's exchange checker tells you whether yours qualifies."),
         ("How many lessons will I need?", "Experienced drivers often need far fewer than the DVSA average of 45 hours for beginners. Book a 2-hour assessment and your instructor will give you a realistic number."),
         ("Do you offer lessons in other languages?", "Ask on WhatsApp. We'll tell you honestly if we have an instructor near you who speaks your language; we don't promise it.")],
        src=["nongb", "exch", "prov", "th_book", "book", "fees"])

    hrs = table(["Starting point", "Typical lessons", "At £35/hr", "With private practice"],
                [("Complete beginner", "40–50 hours", "£1,400–£1,750", "Fewer, if you practise with family"),
                 ("Some experience", "20–30 hours", "£700–£1,050", "Practise between lessons"),
                 ("Licence from abroad", "5–15 hours", "£175–£525", "Mostly test standards and local roads"),
                 ("Failed a test", "4–10 hours", "£140–£350", "Focused on the faults on your report")],
                "A planning guide, not a promise. DVSA's average for beginners is about 45 hours of lessons plus 22 hours of private practice. New learners: first 10 hours £330.")
    svc("how-many-driving-lessons-birmingham.html", "How many lessons?", "How Many Driving Lessons Do I Need? Birmingham",
        "How many driving lessons do you need in Birmingham? DVSA's average is 45 hours plus 22 of practice. Typical hours and costs at £35/hr, and how to need fewer.",
        "how many driving lessons do i need, how many driving lessons birmingham, average driving lessons to pass, how many hours to pass driving test, driving lessons cost birmingham",
        hero("Birmingham · planning", "How many", "lessons?", "a realistic answer, in hours and pounds", [("bi-clock", "45 + 22 hrs"), ("bi-cash-coin", "£35/hr"), ("bi-graph-up", "Track it in the app")], ("#hours", "bi-table", "Hours and cost")),
        [("45", "hours of lessons, DVSA average"), ("22", "hours of private practice"), ("£1,575", "45 hours at £35/hr"), ("0", "minimum lessons before you can book (GOV.UK)")],
        ("The honest answer", "It depends on you, and you can see it happening", "There's no legal minimum. You're ready when you can drive the national standard without help. The DriveSQ Portal shows how close you are.",
         [("bi-graph-up", "Topic ratings", "All 33 topics rated from Not started to Independent after every lesson."),
          ("bi-check2-square", "Readiness score", "Six checks before you book a test, so you don't pay for one too early."),
          ("bi-clock-history", "Two-hour lessons", "Less warm-up time per pound than single hours; most learners need fewer in total."),
          ("bi-people", "Private practice", "Practice with family between lessons cuts the number of paid hours.")]),
        [sec("hours", "Planning", "Hours and cost by starting point", "", hrs),
         sec("rates", "DVSA data", "First-attempt pass rates in Birmingham", "Passing first time saves a retest fee and more lessons.", allr(lambda k: S[k]["first"], "First attempt"), alt=True)],
        [("How many driving lessons do I need to pass in Birmingham?", "DVSA's average is about 45 hours of lessons plus 22 hours of private practice. Some people need fewer, some more. Your instructor will give you an estimate after the first lesson."),
         ("Is there a minimum number of lessons before the test?", "No. GOV.UK says there's no minimum; you should take the test when you can drive to the national standard without instruction."),
         ("How much will it cost in total?", "45 hours at £35 is £1,575; new learners pay £330 for the first 10 hours. Add £34 for the provisional licence, £23 theory and £62 for the practical test (£75 evenings and weekends)."),
         ("How can I need fewer lessons?", "Book 2-hour lessons, practise privately if you can, revise theory in the app, and check your topic ratings so each lesson targets what's left.")],
        src=["hours", "test_what", "fees", "attempts", "app"])

    svc("provisional-licence-birmingham.html", "Provisional licence", "Provisional Driving Licence Birmingham: How to Apply",
        "How to get a provisional driving licence in Birmingham: £34 online from age 15 years 9 months, about a week to arrive, then your first lesson.",
        "provisional licence birmingham, apply for provisional driving licence, provisional licence cost, how long does a provisional licence take, provisional licence age",
        hero("Birmingham · getting started", "Provisional", "licence.", "the first step, explained", [("bi-person-vcard", "£34 online"), ("bi-calendar", "From 15y 9m"), ("bi-envelope", "About a week")], ("#steps", "bi-list-ol", "How to apply")),
        [("£34", "online (£43 by post)"), ("15y 9m", "earliest you can apply"), ("17", "usual age to start driving a car"), ("~1 week", "to arrive, applying online")],
        ("Step one", "Your provisional licence, then your first lesson", "You need it before any lesson, theory test or practice with family. You apply to DVLA yourself.",
         [("bi-laptop", "Apply online", "£34 on GOV.UK. By post, form D1 from the Post Office, is £43."),
          ("bi-eye", "Eyesight", "You must be able to read a number plate from 20 metres; your instructor checks this on the first lesson."),
          ("bi-house", "Living in Great Britain", "You need to have been allowed to live in Great Britain for at least 185 days."),
          ("bi-car-front", "Book your first lesson", "Book now and we confirm an instructor for your postcode, ready for when the licence arrives.")]),
        [sec("steps", "Step by step", "From provisional licence to test", "", steps([
            ("Provisional licence.", "£34 online. Usually arrives within a week."), ("First lesson.", "Pick-up from home, an eyesight check and the controls."),
            ("Theory test.", "£23. Practise in the DriveSQ Portal app first."), ("Lessons and practice.", "Ratings for all 33 topics in the app."),
            ("Practical test.", f"£{FEE} weekdays, £{FEE_EVE} evenings and weekends, at one of Birmingham's five centres.")]))],
        [("How much is a provisional licence?", "£34 online or £43 by post (GOV.UK)."),
         ("How old do I have to be?", "You can apply from 15 years and 9 months. Most people can start driving a car at 17."),
         ("How long does it take to arrive?", "Usually within a week when you apply online. It can take longer if DVLA needs to make extra checks."),
         ("Can I book lessons before it arrives?", "You can book, but you can't drive until you have it. We'll pencil in your first lesson.")],
        src=["prov", "prov2", "fees", "hours"])
