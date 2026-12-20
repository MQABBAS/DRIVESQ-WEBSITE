#!/usr/bin/env python3
"""Birmingham phase 8: a page for each university, college and hospital (facts measured from its own point),
and five learner guides built on GOV.UK/DVSA text. Nothing on a campus page is claimed beyond distances and prices."""
from generate_birmingham_base import *          # noqa: F401,F403
import generate_birmingham_local as LOC
import generate_birmingham_deep as DEEP
import generate_birmingham_places as PLACES
import generate_birmingham_roads as RDS

I.SRC.update({
    "top10": ("GOV.UK — top 10 reasons for failing the driving test in Great Britain (DVSA)", "https://www.gov.uk/government/publications/top-10-reasons-for-failing-the-driving-test/top-10-reasons-for-failing-the-driving-test-in-great-britain"),
    "practise": ("GOV.UK — practising with family or friends", "https://www.gov.uk/driving-lessons-learning-to-drive/practising-with-family-or-friends"),
    "auto_lic": ("GOV.UK — driving licence categories (automatic and manual)", "https://www.gov.uk/driving-licence-categories"),
})
TITLE = {"Birmingham Metropolitan College (Sutton Coldfield)": "BMet Sutton Coldfield College", "Birmingham City University (City Centre campus)": "BCU City Centre Campus",
         "Birmingham City University (Westbourne campus)": "BCU Westbourne Campus", "South and City College (Bordesley Green)": "South and City College"}
GROUP_U, GROUP_H = "Universities and colleges", "Hospitals"


def nfile(n): return LOC.nfile(n)


def near_page(n, la, lo, hosp):
    f = nfile(n); d = {k: round(hav(la, lo, *CPOS[k]), 1) for k in BC}; by = sorted(BC, key=d.get); k0 = by[0]; s0 = S[k0]
    a = AREAS[LOC.PLACE_AREA[n]]; an = a["name"]
    areas = sorted(((round(hav(la, lo, x["lat"], x["lon"]), 1), x) for x in AREAS.values()), key=lambda t: t[0])[:6]
    places = sorted(((round(hav(la, lo, p["lat"], p["lon"]), 1), p) for p in PLACES.PL), key=lambda t: t[0])[:8]
    others = sorted(((round(hav(la, lo, y, z), 1), m) for m, y, z in LOC.UNIS + LOC.HOSP if m != n), key=lambda t: t[0])[:5]
    who, offer = ("NHS staff", "Show your NHS ID when you book.") if hosp else ("students", "Show your student ID when you book.")
    story = (f"<p>{e(n)} is in our {e(an)} area of Birmingham. The nearest driving test centre is {e(s0['name'])}, {d[k0]} miles away in a straight line; "
             f"it passed {fmt(s0['p'])} of tests in {Y} and the median wait there was {fmt(s0['med'], ' weeks')} in {WMO}. Next nearest is {e(S[by[1]]['name'])} at {d[by[1]]} miles. "
             f"Lessons can start and finish at {e(n)} or at your home, and you book and move them in the DriveSQ Portal app.</p>")
    cs = [("bi-geo-alt", "Pick-up point", f"We meet you at {n} or at home. Send your postcode and we confirm an instructor before you pay."),
          ("bi-cash-coin", f"£320 for {who}", f"10 hours for £320 instead of £350. {offer}"),
          ("bi-calendar-week", "Around shifts" if hosp else "Around lectures", "Pick lesson times in the app; evening and weekend lessons depend on your instructor's diary."),
          ("bi-houses", "Nearest areas we cover", ", ".join(f"{x['name']} ({m} mi)" for m, x in areas[:4]) + ".")]
    near_t = table(["Place", "Distance", "Postcode"], [(f'<a href="{PLACES.pfile(p["slug"])}">Driving lessons {e(p["name"])}</a>', f"{m} mi", p["district"]) for m, p in places],
                   "Source: OS Open Names; straight-line distances.")
    secs = [kpis([(f"{d[k0]} mi", f"to {s0['short']} test centre"), (fmt(s0["p"]), f"{s0['short']} pass rate {Y}"), (fmt(s0["med"], " wks"), f"median wait ({WMO})"), ("£320", f"10 hours for {who}")]),
            sec("local", "Hospital" if hosp else "Campus", f"Driving lessons near {e(n)}", e(an), story + cards(cs)),
            sec("centres", "Test centres", f"Birmingham test centres from {e(n)}", "", centres_table(by, d), alt=True),
            RDS.rsec(f"s|{n}", n),
            sec("around", "Around here", f"Places within reach of {e(n)}", "", near_t, alt=True),
            sec("prices", "Prices", "What lessons cost", f"£320 for 10 hours for {who}.", price_cards(), alt=True),
            sec("nearby", "Nearby", "Other campuses and hospitals nearby", "",
                chips([(nfile(m), f"{m} ({x} mi)") for x, m in others] + [(area_page(x["slug"]), f"Driving lessons in {x['name']}") for _, x in areas[:5]] +
                      [(DEEP.rfile(k0), f"{SHORT[k0]} test routes"), (cpage(k0), f"{SHORT[k0]} test centre data"),
                       ("driving-lessons-nhs-staff-birmingham.html", "NHS staff lessons") if hosp else ("driving-lessons-students-birmingham.html", "Student lessons")]))]
    faqs = [(f"Can I have driving lessons from {n}?", f"Yes. Lessons can start and finish at {n} or at your home. Send your postcode and we confirm an instructor before you pay."),
            (f"Is there a discount for {who}?", f"Yes: 10 hours for £320 instead of £350. {offer} Standard lessons are £35 an hour for 2 hours or more, or £40 for a single hour."),
            (f"Which driving test centre is nearest to {n}?", f"{s0['name']}, about {d[k0]} miles away in a straight line. Next is {S[by[1]]['name']} at {d[by[1]]} miles."),
            ("Manual or automatic?", "Both, at the same price. A manual licence lets you drive automatics too."),
            ("Is there an app?", "Yes: the DriveSQ Portal, free with lessons, on the App Store and in any browser.")]
    tn = TITLE.get(n, n.replace(" (", ", ").replace(" campus)", "").replace(")", ""))
    title = next(t for t in (f"Driving Lessons near {tn} | DriveSQ", f"Driving Lessons near {tn}", f"Driving Lessons: {tn}") if len(t) <= 60)
    desc = f"Driving lessons near {tn}, Birmingham: 10 hours £320 for {who}, pick-up on site, nearest test centre {s0['short']} ({d[k0]} mi)."
    if len(desc) > 160: desc = f"Driving lessons near {tn}: 10 hours £320 for {who}, pick-up on site, nearest test centre {s0['short']} ({d[k0]} mi)."
    page(f, tn, title, desc, f"driving lessons near {tn.lower()}, driving instructor near {tn.lower()}, {'nhs' if hosp else 'student'} driving lessons {an.lower()}, driving lessons {an.lower()}",
         hero(f"Birmingham · {an}", "Driving lessons near", f"{e(tn)}.", f"10 hours for £320 for {who}", [("bi-geo-alt", "Pick-up on site"), ("bi-cash-coin", "£320 / 10 hrs"), ("bi-phone", "Free app")], ("#local", "bi-info-circle", "How it works")),
         secs, faqs, ["data", "waits", "os", "roads", "app"], pick=[(nfile(m), m) for _, m in others] + [(area_page(a["slug"]), an)], group=GROUP_H if hosp else GROUP_U, label=n, protect="Birmingham")


TELL = [("How would you check that the brakes are working before starting a journey?", "Brakes should not feel spongy or slack. Test them as you set off; the vehicle should not pull to one side."),
        ("Where would you find the recommended tyre pressures, and how should they be checked?", "In the manufacturer's guide. Use a reliable pressure gauge, check and adjust when the tyres are cold, don't forget the spare, and refit the valve caps."),
        ("How do you make sure your head restraint is correctly adjusted?", "The rigid part should be at least as high as your eyes or the top of your ears, and as close to the back of your head as is comfortable."),
        ("How would you check the tyres have enough tread and are safe to use?", "No cuts or bulges, and 1.6mm of tread across the central three-quarters of the tyre's breadth, around the whole circumference."),
        ("How would you check that the headlights and tail lights are working?", "Operate the switch (turning on the ignition if needed), then walk round the vehicle. You don't need to leave the car on the test."),
        ("How would you know if there was a problem with the anti-lock braking system?", "A warning light should come on if there is a fault with the ABS."),
        ("How would you check the direction indicators are working?", "Switch on the hazard lights and walk round the vehicle. You don't need to leave the car on the test."),
        ("How would you check the brake lights are working?", "Press the brake pedal and use reflections in windows or doors, or ask someone to help."),
        ("How would you check the power-assisted steering is working?", "Heavy steering may mean a fault. Gentle pressure on the wheel as the engine starts should give a slight movement; or turn the wheel just after moving off."),
        ("How would you switch on the rear fog light(s), and when would you use them?", "Operate the switch (with dipped headlights and ignition on if needed) and check the warning light. Use them when visibility is below about 100 metres."),
        ("How do you switch from dipped to main beam, and how would you know main beam is on?", "Operate the switch (with ignition or engine on if needed) and check the main beam warning light."),
        ("Open the bonnet: how would you check the engine has enough oil?", "Identify the dipstick or oil level indicator and describe checking the level against the minimum and maximum markers."),
        ("Open the bonnet: how would you check the engine has enough coolant?", "Identify the high and low markings on the header tank, or the radiator filler cap, and describe how to top up to the correct level."),
        ("Open the bonnet: how would you check you have a safe level of hydraulic brake fluid?", "Identify the reservoir and check the level against the high and low markings.")]
SHOW = ["wash and clean the rear windscreen", "wash and clean the front windscreen", "switch on your dipped headlights", "set the rear demister", "operate the horn", "demist the front windscreen", "open and close the side window"]
TOP10 = [("Not making effective observations at junctions", "Look early and keep looking. If you can't see, creep forward until you can."),
         ("Not using mirrors correctly when changing direction", "Mirrors before every signal, lane change and exit from a roundabout."),
         ("Not moving off safely", "A full look round, including the blind spot, every time you pull away."),
         ("Incorrect positioning when turning right at junctions", "Sit just left of the centre line, or in the correct right-turn lane."),
         ("Not responding appropriately to traffic lights", "Stop at the first line, don't block advanced cycle boxes, and go on green only when the way is clear."),
         ("Not having proper control of the steering", "Steer enough, at the right time, with both hands on the wheel where possible."),
         ("Not responding correctly to road markings", "Follow lane arrows, keep out of box junctions unless your exit is clear, and obey give-way and stop lines."),
         ("Not responding correctly to traffic signs", "Speed limits, no entry, bus lanes and mandatory turns: read them early."),
         ("Poor positioning on the road during normal driving", "Keep to the centre of your lane; don't hug the kerb or straddle lanes."),
         ("Not driving at a safe and reasonable speed", "Not over the limit, and not so slowly that you hold up traffic when the road is clear.")]


def rates(): return LOC.rate_table("p", "Pass rate")


def guides(P=None, SS=None, CC=None, SH=None, link=None, rates_html=None, centre_chips=None, pick=None, am_chips=None, kw=None):
    """The five guides. Birmingham by default; generate_gm.py calls it with Greater Manchester data and its own page builder."""
    P = P or page; SS = SS or S; CC = CC or BC; SH = SH or SHORT; link = link or clink; pick = pick or LOC.SERVICES
    kw = kw or dict(group="Lessons", protect="Birmingham"); rates_html = rates_html or rates()
    centre_chips = centre_chips or chips([(cpage(k), f"{SHORT[k]} test centre") for k in BC] + [(DEEP.rfile(k), f"{SHORT[k]} test routes") for k in BC] +
                                         [("mock-driving-test-birmingham.html", "Mock driving test"), ("failed-driving-test-birmingham.html", "Failed your test?")])
    am_chips = am_chips or chips([("manual-driving-lessons-birmingham.html", "Manual lessons in Birmingham"), ("automatic-driving-lessons-birmingham.html", "Automatic lessons in Birmingham"), ("how-many-driving-lessons-birmingham.html", "How many lessons?")])
    # 1 show me, tell me
    P("show-me-tell-me-questions-birmingham.html", "Show me, tell me questions", "Show Me, Tell Me Questions 2026 | Birmingham Driving Test",
         "All 14 tell me and 7 show me questions for the car driving test, with the official DVSA answers, for learners testing in Birmingham.",
         "show me tell me questions, show me tell me questions and answers, tell me questions driving test, show me questions driving test, driving test questions birmingham",
         hero("Birmingham · test day", "Show me,", "tell me.", "All 21 questions with the official answers", [("bi-question-circle", "14 tell me"), ("bi-hand-index", "7 show me"), ("bi-check2", "DVSA answers")], ("#tell", "bi-list-check", "The questions")),
         [kpis([("2", "questions on your test"), ("14", "possible tell me questions"), ("7", "possible show me questions"), ("1", "driving fault at most")]),
          sec("how", "How it works", "Two questions, one fault at most", "", "<p>The examiner asks one <b>tell me</b> question at the start of your test, before you drive, and one <b>show me</b> question while you are driving. "
              "You get one driving fault (a minor) if you get one or both wrong. You fail only if your driving becomes dangerous or potentially dangerous while you answer the show me question (GOV.UK).</p>"),
          sec("tell", "Tell me", "The 14 tell me questions and answers", "Asked before you start driving.", table(["#", "Question", "Answer"], [(str(i), e(q), e(a)) for i, (q, a) in enumerate(TELL, 1)], "Source: DVSA, car show me, tell me questions (Open Government Licence v3.0). Answers shortened."), alt=True),
          sec("show", "Show me", "The 7 show me questions", "Asked while you are driving.", LOC.steps([(f"When it's safe to do so, can you show me how you'd {q}?", "") for q in SHOW]) +
              "<p class='sol-note'>The controls differ from car to car. Your instructor goes through each one in the car you will take to test.</p>"),
          sec("centres", "Birmingham", "Where you will be asked them", "", rates_html + centre_chips, alt=True)],
         [("How many show me, tell me questions are there?", "21 in total: 14 tell me questions and 7 show me questions. You are asked one of each on your test."),
          ("Can you fail on show me, tell me?", "Getting one or both wrong is one driving fault, not a fail. You would fail only if your driving became dangerous or potentially dangerous while doing the show me task."),
          ("When are the questions asked?", "The tell me question is asked at the test centre before you drive. The show me question is asked while you are driving."),
          ("Do I have to open the bonnet?", "Three tell me questions involve opening the bonnet and pointing things out. You explain how you would check; you don't touch a hot engine or pull the dipstick."),
          ("Does DriveSQ practise these in lessons?", "Yes. Your instructor covers all 21 in the car you will use on test day.")],
         ["smtm", "test_what", "data", "app"], pick=pick, **kw)
    # 2 reasons for failing
    P("reasons-for-failing-driving-test-birmingham.html", "Why people fail", "Top 10 Reasons People Fail the Driving Test | Birmingham",
         "DVSA's top 10 reasons for failing the driving test, what each means on Birmingham roads, and the pass rate at each Birmingham test centre.",
         "reasons for failing driving test, why do people fail driving test, most common driving test fails, driving test faults, fail driving test birmingham",
         hero("Birmingham · test day", "Why people", "fail.", "DVSA's top 10 reasons, and how to avoid them", [("bi-eye", "Observation first"), ("bi-list-ol", "Top 10"), ("bi-bar-chart", "DVSA data")], ("#top10", "bi-list-ol", "The top 10")),
         [kpis([(fmt(SS[k]["p"]), f"{SH[k]} pass rate {Y}") for k in CC[:4]]),
          sec("top10", "DVSA top 10", "The 10 most common reasons for failing", "Car tests in Great Britain, April 2024 to March 2025.",
              table(["#", "Reason (DVSA)", "What to do"], [(str(i), e(r), e(t)) for i, (r, t) in enumerate(TOP10, 1)], "Source: DVSA, top 10 reasons for failing the driving test (Open Government Licence v3.0). The advice column is DriveSQ's.")),
          sec("marking", "Marking", "How the test is marked", "", cards([("bi-dash-circle", "Driving faults", "Up to 15 minor faults and you still pass."), ("bi-exclamation-triangle", "Serious faults", "One serious fault is a fail."),
                                                                         ("bi-x-octagon", "Dangerous faults", "One dangerous fault is a fail."), ("bi-graph-up", "In the app", "Your instructor rates each skill after every lesson, so weak spots show up before the test.")]), alt=True),
          sec("centres", "Birmingham", "Pass rates at Birmingham test centres", "", rates_html + centre_chips)],
         [("What is the most common reason for failing the driving test?", "Not making effective observations at junctions. It has been top of DVSA's list for years."),
          ("How many faults can you get and still pass?", "Up to 15 driving faults (minors), with no serious or dangerous faults."),
          ("What happens if I fail?", "You can book another test straight away, but it must be at least 10 working days later. Your examiner explains the faults at the end."),
          ("Which Birmingham test centre has the highest pass rate?", f"In {Y} it was {SS[max(CC, key=lambda k: SS[k]['p'])]['name']} at {fmt(max(SS[k]['p'] for k in CC))}. Pass rates reflect who takes tests there as much as the roads."),
          ("Can a mock test help?", "Yes. A mock test is marked the same way as the real one, so you see which of these faults you actually make.")],
         ["top10", "test_what", "fail", "data", "app"], pick=pick, **kw)
    # 3 manoeuvres
    P("driving-test-manoeuvres-birmingham.html", "Test manoeuvres", "Driving Test Manoeuvres 2026 | Birmingham Lessons",
         "The reversing manoeuvres on the UK driving test: parallel park, bay park and pull up on the right, plus the emergency stop. Lessons in Birmingham £35/hr.",
         "driving test manoeuvres, parallel parking lessons birmingham, bay parking driving test, pull up on the right, emergency stop driving test, manoeuvres lesson birmingham",
         hero("Birmingham · test day", "Test", "manoeuvres.", "One reversing exercise on every test", [("bi-p-square", "Parallel & bay park"), ("bi-arrow-return-right", "Pull up on the right"), ("bi-stopwatch", "Emergency stop")], ("#which", "bi-list-check", "The manoeuvres")),
         [kpis([("1", "reversing exercise per test"), ("3", "it could be"), ("~35 min", "of driving on the test"), ("£35/hr", "lessons")]),
          sec("which", "The manoeuvres", "What you can be asked to do", "The examiner picks one reversing exercise (GOV.UK).", cards([
              ("bi-p-square", "Parallel park", "Park at the side of the road behind another car, reversing in."),
              ("bi-grid-3x3", "Bay park", "Either drive in and reverse out, or reverse in and drive out. The examiner tells you which."),
              ("bi-arrow-return-right", "Pull up on the right", "Pull up on the right-hand side of the road, reverse for about 2 car lengths, and rejoin the traffic."),
              ("bi-stopwatch", "Emergency stop", "You may also be asked to do an emergency stop. Not every test has one.")])),
          sec("also", "Also on the test", "Pulling over and moving off", "", "<p>During the drive you will be asked to pull over and pull away several times, including a normal stop at the side of the road, "
              "pulling out from behind a parked vehicle, and a hill start. The whole drive is around 35 minutes, with about 20 minutes of it independent driving by sat nav or traffic signs (GOV.UK).</p>" +
              cards([("bi-eye", "Observation", "All-round checks before and during every manoeuvre are what examiners watch most."), ("bi-speedometer2", "Slow control", "Walking pace, using the clutch in a manual or the brake in an automatic."),
                     ("bi-bullseye", "Accuracy", "Finish within the bay lines, or reasonably close and parallel to the kerb."), ("bi-phone", "Rated in the app", "Each manoeuvre is rated after your lesson, so you know which one needs work.")]), alt=True),
          sec("centres", "Birmingham", "Practise near your test centre", "", rates_html + centre_chips)],
         [("Which manoeuvres are on the driving test?", "One of three: parallel park at the side of the road, park in a bay, or pull up on the right, reverse about 2 car lengths and rejoin traffic."),
          ("Is the emergency stop on every test?", "No. You may be asked to do one, but not every test includes it."),
          ("Is reversing round a corner still tested?", "No. The reverse around a corner and the turn in the road were removed from the test in December 2017."),
          ("Can I fail on a manoeuvre?", "Yes, if you lose control, hit the kerb hard, or don't look properly around the car. Small corrections are allowed."),
          ("How many lessons do manoeuvres take?", "It varies by learner. Your instructor teaches each one, and the app shows your rating for each after every lesson.")],
         ["test_what", "smtm", "data", "app"], pick=pick, **kw)
    # 4 private practice
    P("private-practice-learner-driver-birmingham.html", "Practising with family", "Private Practice for Learner Drivers | Birmingham",
         "Rules for learner drivers practising with family or friends: who can supervise, insurance, L plates and penalties, with lesson prices in Birmingham.",
         "private practice learner driver, practising driving with parents, who can supervise a learner driver, learner driver insurance rules, driving practice birmingham",
         hero("Birmingham · learning", "Practising with", "family.", "The rules, from GOV.UK", [("bi-person-check", "Supervisor over 21"), ("bi-shield-check", "Insured"), ("bi-sign-stop", "L plates")], ("#rules", "bi-list-check", "The rules")),
         [kpis([("21+", "supervisor's age"), ("3 yrs", "full licence held"), ("£1,000", "maximum fine"), ("6", "penalty points possible")]),
          sec("rules", "The rules", "Who can supervise a learner driver", "From GOV.UK.", cards([
              ("bi-person-check", "The supervisor", "Must be over 21, be qualified to drive the type of vehicle you are learning in (a manual licence for a manual car), and have held a full licence for 3 years."),
              ("bi-shield-check", "Insurance", "You need insurance as a learner in a car you own, or to be covered on the owner's policy. Some insurers require the supervisor to be over 25."),
              ("bi-sign-stop", "L plates", "L plates must be on the front and back of the car whenever you drive."),
              ("bi-phone-vibrate", "No phone for the supervisor", "It is illegal for the person supervising you to use a mobile phone while you drive."),
              ("bi-signpost", "No motorways", "Learners can only drive on a motorway with an approved driving instructor in a car with dual controls."),
              ("bi-exclamation-triangle", "Penalties", "Driving without the right supervision: a fine of up to £1,000 and up to 6 penalty points. Driving uninsured: an unlimited fine, a ban and up to 8 points.")])),
          sec("mix", "Lessons plus practice", "How to combine practice with lessons", "", LOC.steps([
              ("Learn it in a lesson first.", "Your instructor introduces each new skill in a dual-controlled car."), ("Practise what you have been taught.", "Repeat that skill privately on quiet roads."),
              ("Check the app.", "The DriveSQ Portal shows which skills your instructor has rated and what to work on next."), ("Keep the routines the same.", "Ask your supervisor to use the same mirror-signal-manoeuvre routine your instructor teaches.")]), alt=True),
          sec("centres", "Birmingham", "Birmingham test centres", "", rates_html + centre_chips)],
         [("Who can supervise a learner driver?", "Someone over 21 who is qualified to drive the type of vehicle and has held a full licence for 3 years."),
          ("Can my supervisor use their phone while I drive?", "No. It is illegal for the person supervising a learner to use a mobile phone while the learner is driving."),
          ("Can I practise on the motorway with my parents?", "No. Learners may drive on a motorway only with an approved driving instructor in a dual-controlled car."),
          ("Do I need my own insurance to practise?", "You need to be insured: your own learner policy if it is your car, or cover on the owner's policy if it is someone else's."),
          ("Do I still need lessons if I practise privately?", "It is not a legal requirement, but an instructor teaches the test standard and has dual controls. DriveSQ lessons are £35 an hour for 2 hours or more.")],
         ["practise", "hours", "data", "app"], pick=pick, **kw)
    # 5 automatic or manual
    rows = [(link(k), fmt(SS[k]["manual"]), fmt(SS[k]["auto"]), f"{SS[k]['auto_n'] / SS[k]['n'] * 100:.0f}%") for k in CC]
    P("automatic-or-manual-birmingham.html", "Automatic or manual?", "Automatic or Manual Driving Lessons? Birmingham Data",
         "Automatic or manual? Pass rates for both at every Birmingham test centre, what each licence lets you drive, and DriveSQ prices (the same for both).",
         "automatic or manual driving lessons, automatic vs manual pass rate, should i learn automatic or manual, automatic driving test pass rate birmingham, manual vs automatic licence",
         hero("Birmingham · choosing", "Automatic or", "manual?", "Pass rates for both at every Birmingham test centre", [("bi-key", "Licence rules"), ("bi-bar-chart", "DVSA data"), ("bi-cash-coin", "Same price")], ("#data", "bi-bar-chart", "The data")),
         [kpis([(fmt(SS[CC[0]]["manual"]), f"manual at {SH[CC[0]]}"), (fmt(SS[CC[0]]["auto"]), f"automatic at {SH[CC[0]]}"), ("£35/hr", "either gearbox"), (str(len(CC)), "Birmingham test centres")]),
          sec("data", "Pass rates", f"Manual and automatic pass rates, {Y}", "", table(["Test centre", "Manual", "Automatic", "Share of tests in automatics"], rows,
              "Source: DVSA via GOV.UK. Automatic figures are published; manual figures are worked out as all tests minus automatic tests.") +
              "<p class='sol-note'>A lower automatic pass rate does not mean automatics are harder to drive. It may simply reflect who chooses each test.</p>"),
          sec("diff", "The difference", "What each licence lets you drive", "", cards([
              ("bi-key", "Manual licence", "Lets you drive manual and automatic cars."), ("bi-gear", "Automatic licence", "Lets you drive automatics only. To drive a manual later you must pass another test in one."),
              ("bi-lightning-charge", "Electric cars", "Electric cars have no clutch or gears, so an automatic licence covers them."), ("bi-cash-coin", "Price", "DriveSQ charges the same for both: £35 an hour for 2 hours or more.")]), alt=True),
          sec("choose", "Choosing", "Which should you learn in?", "", cards([
              ("bi-check2-circle", "Choose manual if", "You may need to drive a manual car or van for work or family, or want the widest choice of used cars."),
              ("bi-check2-circle", "Choose automatic if", "You find clutch control is holding you back, or you only plan to drive automatics or electric cars.")]) +
              am_chips)],
         [("Is it easier to pass in an automatic?", f"The driving is simpler, but the pass rate is lower: at {SS[CC[0]]['name']} it was {fmt(SS[CC[0]]['auto'])} for automatic tests against about {fmt(SS[CC[0]]['manual'])} for manual in {Y}."),
          ("Can I drive a manual with an automatic licence?", "No. An automatic licence covers automatics only. You would need to pass a test in a manual car."),
          ("Are automatic lessons more expensive?", "Not with DriveSQ. Both are £35 an hour for 2 hours or more, £40 for a single hour."),
          ("Can I switch from manual to automatic part way through?", "Yes. Tell us and we move you to an automatic instructor where one is available for your postcode."),
          ("Is the test different in an automatic?", "No. The route, the manoeuvres and the marking are the same.")],
         ["data", "auto_lic", "test_what", "app"], pick=pick, **kw)


def build():
    for n, la, lo in LOC.UNIS: near_page(n, la, lo, False)
    for n, la, lo in LOC.HOSP: near_page(n, la, lo, True)
    guides()
