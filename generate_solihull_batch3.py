#!/usr/bin/env python3
"""DriveSQ Solihull, batch 3: the service pages and the service x area grid (plan: docs/solihull-seo-plan.md).
  18 Solihull service pages: automatic, intensive, female instructor, cheap, block booking, nervous, refresher, Pass Plus, motorway,
     17-year-olds, students, NHS staff, evening & weekend, instructor near me, first lesson, mock test, mature learners, best school.
  36 grid pages: automatic / intensive / female x 12 Solihull areas, each with the area's own postcodes, roads, landmarks,
     its three nearest test centres (distance + the matching DVSA rate) and links to the area page and its neighbours.
Prices are DriveSQ's Solihull prices (driving-lessons-solihull.html). Facts about tests and schemes are GOV.UK / DVSA, cited on each page.
Run: python3 generate_solihull_batch3.py (after generate_solihull_batch2.py)."""
import importlib.util, json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
_s = importlib.util.spec_from_file_location("b2", os.path.join(HERE, "generate_solihull_batch2.py"))
B2 = importlib.util.module_from_spec(_s); _s.loader.exec_module(B2)
I, L, e, S, C, kpis, table, hav, CPAGE, FEE, FEE_EVE, Y = B2.I, B2.L, B2.e, B2.S, B2.C, B2.kpis, B2.table, B2.hav, B2.CPAGE, B2.FEE, B2.FEE_EVE, B2.Y
TODAY = "2026-12-13"
AREAS = {a["slug"]: a for a in json.load(open(os.path.join(HERE, "_data/solihull_areas.json"), encoding="utf-8"))["areas"]}
PTS = json.load(open(os.path.join(HERE, "_data/solihull_area_points.json"), encoding="utf-8"))
GRID = ["shirley", "solihull-town-centre", "olton", "knowle", "dorridge", "chelmsley-wood", "castle-bromwich", "kingshurst-smiths-wood",
        "marston-green", "dickens-heath", "balsall-common", "hockley-heath"]
DAY = json.load(open(os.path.join(HERE, "_data/solihull_daylight.json"), encoding="utf-8"))
PRICE = {"hr": 35, "single": 40, "block": 350, "nhs": 320, "new": 330}
I.SRC.update({
    "passplus": ("GOV.UK — Pass Plus", "https://www.gov.uk/pass-plus"),
    "motorway": ("GOV.UK — learner drivers allowed on motorways from 4 June 2018", "https://www.gov.uk/government/news/learner-drivers-allowed-on-motorways-from-4-june-2018"),
    "find": ("GOV.UK — find driving schools, lessons and instructors", "https://www.gov.uk/find-driving-schools-and-lessons"),
    "adi": ("GOV.UK — approved driving instructors (ADI) and trainee licences", "https://www.gov.uk/become-a-driving-instructor"),
    "prov2": ("GOV.UK — driving licence: age you can drive (17 for a car)", "https://www.gov.uk/vehicles-can-drive"),
})

# ───────────────────────── shared bits ─────────────────────────
def near3(slug):
    p = PTS[slug]; return sorted(S.values(), key=lambda s: hav(p["lat"], p["lon"], B2.POS[s["k"]][0], B2.POS[s["k"]][1]))[:3], p


def dist(slug, k):
    p = PTS[slug]; return round(hav(p["lat"], p["lon"], B2.POS[k][0], B2.POS[k][1]), 1)


def price_cards():
    return L.cards([("bi-cash-coin", f"£{PRICE['hr']} an hour", f"Manual or automatic, same price, for lessons of 2 hours or more (£{PRICE['single']} for a single hour)."),
                    ("bi-box-seam", f"10 hours £{PRICE['block']}", f"Block booking. New DriveSQ learners pay £{PRICE['new']} for their first 10 hours."),
                    ("bi-heart-pulse", f"£{PRICE['nhs']} for NHS & students", "10 hours for NHS staff and students (can't be combined with the new learner offer)."),
                    ("bi-phone", "Free Student Portal", "Your lessons, progress, theory practice and messages in one app, free with every lesson.")])


def area_chips(svc):
    return L.chips([(f"{SVC[svc]['slug']}-{a}.html", f"{SVC[svc]['short']} in {AREAS[a]['name']}") for a in GRID])


NEW = []   # filled in main(): every page this batch writes, for the "keep reading" chips


def more(exclude, pick=None):
    items = [(f, t) for f, t in (pick or NEW) if f != exclude][:24] + [("driving-lessons-solihull.html", "Driving lessons in Solihull"), ("solihull.html", "Every Solihull page")]
    return L.sec("more", "Keep reading", "More for Solihull learners", "", L.chips(items), alt=True)


def page(f, crumb, title, desc, kw, hb, secs, faqs, src, pick=None):
    assert len(title.replace('&', '&amp;')) <= 60 or len(title) <= 56, (f, len(title), title); assert 70 <= len(desc) <= 160, (f, len(desc), desc)
    h = I.page(f, crumb, title, desc, kw, hb, secs + [more(f, pick), I.sources(src)], faqs)
    return h if 'name="apple-itunes-app"' in h else h.replace("</head>", B2.APP_TAG + "</head>", 1)


def hero(eyebrow, a, b, sub, ticks, cta):
    return B2.hero(eyebrow, a, b, sub, ticks, cta)


SH = S["shirley"]
CENTRES = lambda rate, label: table(["Centre", label, f"Overall {Y}", "From Solihull"],
                                    [(f'<a href="{CPAGE(s["k"])}">{e(s["name"])}</a>', B2.fmt(s[rate]), B2.fmt(s["p"]), f'{s["mi"]} mi') for s in sorted(S.values(), key=lambda x: -(x[rate] or 0))],
                                    "Source: DVSA via GOV.UK, April 2025 to March 2026. Distance is a straight line from Solihull town centre.")
FEM = {k: s["f"] for k, s in ((k, C[k]["years"][Y]) for k in C)}
for k in S: S[k]["fem"] = FEM[k]

# ───────────────────────── service definitions ─────────────────────────
SVC = {
    "auto": {"slug": "automatic-driving-lessons", "short": "Automatic lessons", "rate": "auto", "rlabel": "Automatic pass rate"},
    "int": {"slug": "intensive-driving-course", "short": "Intensive course", "rate": "first", "rlabel": "First-attempt pass rate"},
    "fem": {"slug": "female-driving-instructor", "short": "Female instructor", "rate": "fem", "rlabel": "Female candidates' pass rate"},
}


def svc_page(f, crumb, title, desc, kw, hb, secs, faqs, src):
    return f, page(f, crumb, title, desc, kw, hb, secs, faqs, src)


def s_auto():
    f = "automatic-driving-lessons-solihull.html"; best = max(S.values(), key=lambda s: s["auto"])
    secs = [kpis([(f"£{PRICE['hr']}/hr", "automatic, same price as manual"), (B2.fmt(SH["auto"]), f"automatic pass rate at Shirley {Y}"), (B2.fmt(best["auto"]), f"highest nearby ({best['short']})"), ("Free", "Student Portal app")]),
            L.sec("why", "Automatic", "Automatic driving lessons in Solihull", "No clutch and no gears, so you can put all your attention on the road: junctions, roundabouts and other traffic.",
                  L.cards([("bi-gear-wide", "Fewer things to learn", "No stalling, no hill-start clutch control. Many learners are test-ready sooner."),
                           ("bi-car-front", "Automatic licence", "Pass in an automatic and you can drive automatics (including electric cars). You'd need another test to drive a manual."),
                           ("bi-lightning-charge", "Electric-ready", "Most new cars sold are automatic or electric. An automatic licence covers them."),
                           ("bi-signpost-split", "Solihull roads", "Practise the A34 Stratford Road, A41 Warwick Road and the M42 junctions in a dual-controlled automatic.")])),
            L.sec("prices", "Prices", "What automatic lessons cost", "Automatic lessons are the same price as manual with DriveSQ. Many schools charge more for automatic.", price_cards(), alt=True),
            L.sec("rates", "DVSA data", "Automatic pass rates at test centres near Solihull", "", CENTRES("auto", "Automatic pass rate")),
            L.sec("areas", "Near you", "Automatic driving lessons by area", "", area_chips("auto"), alt=True)]
    faqs = [("How much are automatic driving lessons in Solihull?", f"£{PRICE['hr']} an hour for lessons of 2 hours or more, £{PRICE['single']} for a single hour, and £{PRICE['block']} for 10 hours: the same price as manual."),
            ("Is it easier to pass in an automatic?", f"Many learners find automatics quicker to learn. At Shirley, automatic candidates passed {B2.fmt(SH['auto'])} in {Y} against {B2.fmt(SH['p'])} overall."),
            ("Can I drive a manual if I pass in an automatic?", "No. An automatic licence covers automatic cars only. You'd need to pass a manual test to drive manual cars."),
            ("Do you cover my area?", "DriveSQ covers Solihull, Shirley, Knowle, Dorridge, Olton, Chelmsley Wood, Castle Bromwich and the villages. Send your postcode in the booking form.")]
    return svc_page(f, "Automatic lessons", "Automatic Driving Lessons Solihull | £35/hr | DriveSQ",
                    f"Automatic driving lessons in Solihull at £35/hr, the same price as manual. 10 hours £350. DVSA automatic pass rates for Shirley and nearby centres.",
                    "automatic driving lessons solihull, automatic driving instructor solihull, automatic lessons shirley, automatic driving school solihull",
                    hero("Solihull · automatic", "Automatic", "lessons.", "£35 an hour, same as manual", [("bi-gear-wide", "No clutch"), ("bi-cash-coin", "£35/hr"), ("bi-phone", "Free app")], ("#why", "bi-info-circle", "Why automatic")),
                    secs, faqs, ["data", "find"])


def s_int():
    f = "intensive-driving-courses-solihull.html"
    plan = table(["Your experience", "Typical course", "Price at £35/hr", "Test fee"],
                 [("Complete beginner", "30–40 hours over 2–4 weeks (semi-intensive)", "£1,050–£1,400", f"£{FEE} / £{FEE_EVE}"),
                  ("Some lessons already", "20–30 hours over 1–2 weeks", "£700–£1,050", f"£{FEE} / £{FEE_EVE}"),
                  ("Nearly test-ready", "10–15 hours in the week before your test", "£350–£525", f"£{FEE} / £{FEE_EVE}")],
                 "Hours are a planning guide, not a promise: your instructor sets the real number after an assessment drive. The test fee is paid to DVSA.")
    secs = [kpis([("£35/hr", "no intensive premium"), (B2.fmt(SH["med"], " wks"), f"median test wait at Shirley ({SH['wmo']})"), ("45 + 22", "DVSA average hours (lessons + practice)"), (B2.fmt(SH["first"]), "first-attempt pass rate at Shirley")]),
            L.sec("how", "Intensive", "Intensive and semi-intensive driving courses in Solihull",
                  "Lots of driving in a short time, planned around a test date. The hard part in 2026 is the test date, not the lessons.",
                  L.cards([("bi-calendar-check", "Start from the test date", f"Waits near Solihull are long (Shirley's median was {B2.fmt(SH['med'], ' weeks')}). Book your test first, then plan the hours back from it."),
                           ("bi-speedometer", "Semi-intensive suits most", "2–3 hours a day, a few days a week. Full days of driving are tiring and you learn less in the last hours."),
                           ("bi-shield-check", "No guarantee games", "Nobody can promise a pass or a test date. Since May 2026 only the learner may book their own test."),
                           ("bi-geo-alt", "Learn the test roads", "Hours on the roads around Shirley, Garretts Green or your chosen centre make the biggest difference.")])),
            L.sec("plan", "Planning", "How many hours and what it costs", "", plan, alt=True),
            L.sec("waits", "Test dates", "Waits at the centres near Solihull", "", table(["Centre", "Median wait", "Month"], [(f'<a href="{CPAGE(s["k"])}">{e(s["name"])}</a>', B2.fmt(s["med"], " wks"), s["wmo"]) for s in sorted(S.values(), key=lambda x: x["med"] or 99)])),
            L.sec("areas", "Near you", "Intensive courses by area", "", area_chips("int"), alt=True)]
    faqs = [("How much is an intensive driving course in Solihull?", "DriveSQ charges its normal £35 an hour, so a 20-hour course is £700 and 30 hours £1,050, plus the DVSA test fee. There's no intensive premium."),
            ("Can you guarantee a test date?", "No. Since 2026 only the learner can book their own test on GOV.UK. We plan your hours around the date you get."),
            ("Can I pass in a week?", "If you're already close to test standard and have a test booked, a week of focused lessons can be enough. Beginners usually need 2–4 weeks of semi-intensive lessons."),
            ("Do you do crash courses for the theory test?", 'We help with theory through the free Student Portal. See <a href="solihull-theory-test-guide.html">the Solihull theory test guide</a>.')]
    return svc_page(f, "Intensive courses", "Intensive Driving Courses Solihull | £35/hr | DriveSQ",
                    "Intensive and semi-intensive driving courses in Solihull at £35/hr, planned around your test date. Hours, prices and current test waits near Solihull.",
                    "intensive driving course solihull, crash course driving solihull, fast pass solihull, semi intensive driving lessons solihull",
                    hero("Solihull · intensive", "Intensive", "courses.", "planned back from your test date", [("bi-speedometer", "Fast-track"), ("bi-cash-coin", "£35/hr, no premium"), ("bi-calendar-check", "Test-date planning")], ("#how", "bi-info-circle", "How it works")),
                    secs, faqs, ["data", "waits", "rules", "hours"])


def s_fem():
    f = "female-driving-instructor-solihull.html"
    secs = [kpis([("Ask", "for a female instructor when you book"), (B2.fmt(SH["fem"]), f"female candidates' pass rate at Shirley {Y}"), (B2.fmt(SH["m"]), "male candidates at Shirley"), ("£35/hr", "same price")]),
            L.sec("how", "Your choice", "A female driving instructor in Solihull",
                  "Lots of learners feel more relaxed with a female instructor. Tell us when you book and we'll tell you straight away who covers your postcode.",
                  L.cards([("bi-chat-heart", "Just ask", "Choose \"female instructor\" in the notes of the booking form, or say so on WhatsApp."),
                           ("bi-person-check", "Checked instructors", "Every DriveSQ instructor is a DVSA ADI (green badge) or a trainee PDI (pink badge), and we tell you which."),
                           ("bi-house-door", "Pick-up from home", "Lessons start from your home, college or work anywhere in Solihull."),
                           ("bi-arrow-repeat", "Change any time", "Not the right fit? We'll switch your instructor, no awkward conversation.")])),
            L.sec("rates", "DVSA data", "Female candidates' pass rates near Solihull", "", CENTRES("fem", "Female pass rate"), alt=True),
            L.sec("areas", "Near you", "Female instructors by area", "", area_chips("fem"))]
    faqs = [("Can I have a female driving instructor in Solihull?", "Yes, ask when you book. We'll tell you straight away whether a female instructor covers your postcode and when she's free."),
            ("Do female instructors cost more?", f"No. It's the same £{PRICE['hr']} an hour."),
            ("What's the pass rate for women at Shirley?", f"{B2.fmt(SH['fem'])} for female candidates in {Y}, against {B2.fmt(SH['m'])} for male candidates."),
            ("Can I switch instructor later?", "Yes. Tell us and we'll arrange it.")]
    return svc_page(f, "Female instructor", "Female Driving Instructor Solihull | DriveSQ",
                    "Ask for a female driving instructor anywhere in Solihull at the same £35/hr. Female candidates' DVSA pass rates at Shirley and nearby test centres.",
                    "female driving instructor solihull, lady driving instructor solihull, female driving instructor shirley, women driving instructor solihull",
                    hero("Solihull · your choice", "Female", "instructor.", "just ask when you book", [("bi-gender-female", "Female instructor"), ("bi-cash-coin", "Same £35/hr"), ("bi-house-door", "Home pick-up")], ("#how", "bi-info-circle", "How it works")),
                    secs, faqs, ["data", "adi"])


def simple(f, crumb, title, desc, kw, hb, intro_t, intro_s, cards, extra, faqs, src):
    secs = [L.sec("main", hb[0].split(" · ")[-1].capitalize(), intro_t, intro_s, L.cards(cards))] + extra
    if not any('id="prices"' in x or 'Free Student Portal</b>' in x for x in extra):
        secs.append(L.sec("prices", "Prices", f"{crumb}: what it costs", "DriveSQ's Solihull prices, the same for every lesson type.", price_cards(), alt=len(secs) % 2 == 1))
    secs.append(L.sec("start", "Getting started", "How to book", "",
                      L.cards([("bi-1-circle", "Send the form", "Your postcode, manual or automatic, and when you're free. Add anything else in the notes."),
                               ("bi-2-circle", "A real person replies", "Usually within the hour, on WhatsApp or by phone, with an instructor who covers your area."),
                               ("bi-3-circle", "First lesson", '<a href="first-driving-lesson-solihull.html">What happens on lesson one</a>, picked up from home.')]), alt=len(secs) % 2 == 1))
    secs.append(L.sec("where", "Where we teach", f"{crumb} across Solihull", "", L.chips([(f"driving-lessons-{a}.html", AREAS[a]["name"]) for a in GRID] + [("driving-instructor-near-me-solihull.html", "Every area")])))
    return svc_page(f, crumb, title, desc, kw, hb, secs, faqs, src)


def s_cheap():
    return simple("cheap-driving-lessons-solihull.html", "Cheap lessons", "Cheap Driving Lessons Solihull from £33/hr | DriveSQ",
                  f"Affordable driving lessons in Solihull: £35/hr, first 10 hours £{PRICE['new']} (£33/hr), NHS and student 10 hours £{PRICE['nhs']}. No booking fees.",
                  "cheap driving lessons solihull, affordable driving lessons solihull, driving lessons offers solihull, discount driving lessons solihull",
                  hero("Solihull · value", "Cheap", "lessons.", "low price, no hidden fees", [("bi-tag", f"First 10 hrs £{PRICE['new']}"), ("bi-heart-pulse", f"NHS & students £{PRICE['nhs']}"), ("bi-x-circle", "No booking fee")], ("#main", "bi-tag", "Prices")),
                  "Affordable driving lessons without the catch", "Cheap lessons are only cheap if you need fewer of them. This is how the price works.",
                  [("bi-tag", f"£{PRICE['new']} first 10 hours", f"£33 an hour for new learners on their first block (manual or automatic)."),
                   ("bi-heart-pulse", f"£{PRICE['nhs']} NHS & students", "10 hours for NHS staff and students: £32 an hour."),
                   ("bi-x-circle", "No booking or app fees", "The Student Portal is free. Pick-up from home, college or work at no extra charge."),
                   ("bi-graph-down-arrow", "Fewer lessons overall", "Two hours a week plus practice between lessons is the cheapest way to pass.")],
                  [L.sec("prices", "All prices", "DriveSQ prices in Solihull", "", price_cards(), alt=True),
                   L.sec("tools", "Plan your budget", "Work out your total", "", L.chips([("solihull-learner-driver-cost-calculator.html", "Licence cost calculator"), ("how-many-driving-lessons-solihull.html", "How many lessons?"), ("driving-lessons-block-booking-solihull.html", "Block booking")]))],
                  [("What's the cheapest way to learn to drive in Solihull?", f"Book a 10-hour block (£{PRICE['new']} for new learners), have two hours a week, and practise with family between lessons."),
                   ("Are there hidden fees?", "No booking fee and no app fee. The DVSA test and licence fees are separate and paid to DVSA."),
                   ("Is a £15 first lesson a good deal?", "Intro offers vary between schools. Compare the price per hour after the offer ends: that's what most of your lessons will cost.")], ["fees", "hours"])


def s_block():
    t = table(["Package", "Price", "Per hour"], [("Single hour", f"£{PRICE['single']}", f"£{PRICE['single']}"), ("2-hour lesson", f"£{PRICE['hr'] * 2}", f"£{PRICE['hr']}"),
                                                 ("10-hour block", f"£{PRICE['block']}", "£35"), ("First 10 hours (new learners)", f"£{PRICE['new']}", "£33"), ("10 hours, NHS staff & students", f"£{PRICE['nhs']}", "£32")])
    return simple("driving-lessons-block-booking-solihull.html", "Block booking", "Block Booking Driving Lessons Solihull | DriveSQ",
                  f"Driving lesson packages in Solihull: 10 hours £{PRICE['block']}, first block £{PRICE['new']}, NHS and students £{PRICE['nhs']}. Hours tracked live in your app.",
                  "block booking driving lessons solihull, driving lesson packages solihull, 10 hour driving lessons solihull, driving lessons deals solihull",
                  hero("Solihull · packages", "Block", "booking.", "10 hours, tracked in your app", [("bi-box-seam", f"10 hrs £{PRICE['block']}"), ("bi-tag", f"New learners £{PRICE['new']}"), ("bi-phone", "Hours left, live")], ("#main", "bi-box-seam", "Packages")),
                  "Driving lesson packages in Solihull", "Pay for 10 hours up front and every lesson comes off your block. You see exactly what's left in the free Student Portal.",
                  [("bi-phone", "Hours left, live", "Done, booked ahead and left, updated after every lesson."),
                   ("bi-gear", "Manual or automatic", "Same block price for both."),
                   ("bi-arrow-repeat", "Top up any time", "Book another block when you need it."),
                   ("bi-gift", "Gift it", 'Blocks make a good 17th birthday present. <a href="driving-lesson-gift-vouchers-solihull.html">Gift vouchers</a>.')],
                  [L.sec("prices", "Packages", "Prices", "", t, alt=True)],
                  [("How much is a 10-hour block in Solihull?", f"£{PRICE['block']}, or £{PRICE['new']} for a new learner's first block, or £{PRICE['nhs']} for NHS staff and students."),
                   ("How do I know how many hours I have left?", "The Student Portal shows hours done, booked and left, updated after each lesson."),
                   ("Can I use a block for automatic lessons?", "Yes, at the same price.")], ["hours"])


def s_nervous():
    return simple("nervous-driver-lessons-solihull.html", "Nervous drivers", "Nervous Driver Lessons Solihull | Calm, Patient | DriveSQ",
                  "Driving lessons for nervous and anxious learners in Solihull: quiet roads first, your pace, female instructor on request, calm-breathing tool in the app.",
                  "nervous driver lessons solihull, anxious driver lessons solihull, patient driving instructor solihull, driving anxiety solihull",
                  hero("Solihull · confidence", "Nervous?", "That's fine.", "quiet roads first, at your pace", [("bi-emoji-smile", "Patient instructors"), ("bi-signpost", "Quiet roads first"), ("bi-wind", "Calm-breathing tool")], ("#main", "bi-info-circle", "How we help")),
                  "Driving lessons for nervous learners", "Nerves are normal. Lessons are planned so you only move on when you're ready.",
                  [("bi-signpost", "Quiet roads first", "Estates in Monkspath, Dickens Heath and Hillfield before the A34 or M42."),
                   ("bi-chat-heart", "You set the pace", "Say when something feels too much: we step back and try again next lesson."),
                   ("bi-gender-female", "Female instructor on request", 'Ask when you book. <a href="female-driving-instructor-solihull.html">More</a>.'),
                   ("bi-wind", "Calm tools in the app", "The Student Portal has a calm-breathing exercise and a test-day plan."),
                   ("bi-gear-wide", "Consider automatic", 'No clutch means less to think about. <a href="automatic-driving-lessons-solihull.html">Automatic lessons</a>.'),
                   ("bi-journal-text", "Notes after every lesson", "What went well and what's next, shared in the app so nothing is a surprise.")],
                  [], [("I'm really nervous. Can I still learn?", "Yes. Many nervous learners pass. Lessons start on quiet roads and only move on when you're ready."),
                       ("Can I have a female instructor?", "Yes, ask when you book."),
                       ("Do you help with test nerves?", "Yes: mock tests, a test-day plan and the calm-breathing tool in the Student Portal.")], ["hours"])


def s_refresh():
    return simple("refresher-driving-lessons-solihull.html", "Refresher lessons", "Refresher Driving Lessons Solihull | DriveSQ",
                  "Refresher driving lessons in Solihull for qualified drivers: confidence after a break, motorway and M42 practice, town centre and new roads. £35/hr.",
                  "refresher driving lessons solihull, driving lessons for qualified drivers solihull, confidence lessons solihull, back to driving solihull",
                  hero("Solihull · qualified drivers", "Refresher", "lessons.", "back behind the wheel, confidently", [("bi-arrow-repeat", "No test"), ("bi-sign-merge-right", "M42 practice"), ("bi-cash-coin", "£35/hr")], ("#main", "bi-info-circle", "What we cover")),
                  "Refresher lessons for qualified drivers", "Already passed? Lessons are built around what you want to feel confident about. No test at the end.",
                  [("bi-sign-merge-right", "Motorways", "M42 junctions 3A to 6, the M6 and M40, in a dual-controlled car."),
                   ("bi-buildings", "Solihull town centre", "Lode Lane, Warwick Road, bus lanes and the Touchwood car parks."),
                   ("bi-arrow-repeat", "New road layouts", 'The M42 J5A / A4545 link and HS2 works. <a href="m42-junction-5a-a4545-new-road-solihull.html">Guide</a>.'),
                   ("bi-car-front", "Your own car", "Lessons can be in your car if it's insured for you, or in ours."),
                   ("bi-globe", "Overseas licence", "Getting used to UK roads and rules."),
                   ("bi-moon-stars", "Night and bad weather", "Practise the conditions you avoid.")],
                  [], [("Do refresher lessons have a test?", "No. They're informal and focused on what you want."),
                       ("Can I have lessons in my own car?", "Yes, if it's roadworthy and insured for you."),
                       ("How many refresher lessons do I need?", "Often 2 to 6 hours, depending on how long you've been away from driving.")], ["motorway"])


def s_passplus():
    return simple("pass-plus-solihull.html", "Pass Plus", "Pass Plus Solihull: Motorway & Night Driving | DriveSQ",
                  "Pass Plus in Solihull: at least 6 hours over 6 modules including motorway and night driving, with an approved instructor. Ask your insurer about discounts.",
                  "pass plus solihull, pass plus course solihull, pass plus motorway solihull, new driver course solihull",
                  hero("Solihull · new drivers", "Pass", "Plus.", "six modules, at least six hours", [("bi-sign-merge-right", "Motorway"), ("bi-moon-stars", "Night driving"), ("bi-award", "DVSA certificate")], ("#main", "bi-info-circle", "The course")),
                  "Pass Plus in Solihull", "A DVSA course for new drivers: at least 6 hours, usually taken in the first year after passing.",
                  [("bi-buildings", "Town", "Solihull town centre and Birmingham's busier streets."),
                   ("bi-tree", "Rural roads", "Country lanes towards Hockley Heath, Berkswell and Meriden."),
                   ("bi-cloud-rain", "All weather", "Driving in rain, fog or low sun (or talked through if the weather won't cooperate)."),
                   ("bi-moon-stars", "Night", "Driving in the dark."),
                   ("bi-signpost-split", "Dual carriageways", "The A45, A452 and A34."),
                   ("bi-sign-merge-right", "Motorways", "The M42 and M6.")],
                  [L.sec("how", "How it works", "Booking Pass Plus", "", L.cards([("bi-person-badge", "Registered instructor", "Pass Plus can only be taken with a Pass Plus registered ADI."),
                                                                                  ("bi-award", "Certificate", "DVSA sends a certificate when you complete it."),
                                                                                  ("bi-shield-check", "Insurance", "Some insurers give a discount: ask yours before you book.")]), alt=True)],
                  [("How long is Pass Plus?", "At least 6 hours, covering 6 modules."), ("Does Pass Plus lower my insurance?", "Some insurers offer a discount. Ask yours first."),
                   ("When can I take Pass Plus?", "Any time after passing, but it's most useful in your first year.")], ["passplus", "motorway"])


def s_motorway():
    return simple("motorway-driving-lessons-solihull.html", "Motorway lessons", "Motorway Driving Lessons Solihull: M42, M6, M40 | DriveSQ",
                  "Motorway driving lessons in Solihull on the M42, M6 and M40 with an ADI in a dual-controlled car. Learners allowed since June 2018. £35/hr.",
                  "motorway driving lessons solihull, m42 driving lessons, learner motorway lessons solihull, motorway lessons birmingham",
                  hero("Solihull · motorways", "Motorway", "lessons.", "M42, M6 and M40, with an ADI", [("bi-sign-merge-right", "M42 J3A–6"), ("bi-person-badge", "ADI only"), ("bi-shield-check", "Dual controls")], ("#main", "bi-info-circle", "What we cover")),
                  "Motorway lessons from Solihull", "Since 4 June 2018 learners can drive on motorways, with an approved instructor in a dual-controlled car.",
                  [("bi-sign-merge-right", "Joining and leaving", "Slip roads at M42 junctions 4, 5 and 6, matching speed and merging."),
                   ("bi-arrow-left-right", "Lane discipline", "Keeping left, overtaking, and the smart motorway signs on the M42 and M6."),
                   ("bi-exclamation-triangle", "Breakdowns", "What to do if you break down, and stopping distances at 70 mph."),
                   ("bi-person-badge", "Always an ADI", "DriveSQ motorway lessons are only with a fully qualified ADI, never a trainee."),
                   ("bi-airplane", "Airport and NEC", 'A45 and M42 J6 routes. <a href="m42-junction-5a-a4545-new-road-solihull.html">New J5A link</a>.'),
                   ("bi-moon-stars", "Optional for learners", "Motorways aren't on the test, but an hour or two before you pass makes the first solo trip much easier.")],
                  [], [("Can learner drivers go on motorways?", "Yes, since 4 June 2018, with an approved instructor in a dual-controlled car."),
                       ("Is motorway driving on the test?", "No, but the test can include fast dual carriageways."),
                       ("Can qualified drivers book motorway lessons?", "Yes: as refresher lessons or as part of Pass Plus.")], ["motorway", "passplus"])


def s_17():
    a17 = [(s["name"], B2.fmt(s["a17"])) for s in sorted(S.values(), key=lambda x: -(x["a17"] or 0))]
    return simple("driving-lessons-17-year-olds-solihull.html", "17-year-olds", "Driving Lessons for 17 Year Olds in Solihull | DriveSQ",
                  f"Start driving at 17 in Solihull: apply for your licence at 15 years 9 months, theory first, then lessons. 17-year-olds passed {B2.fmt(SH['a17'])} at Shirley.",
                  "driving lessons 17 year olds solihull, 17th birthday driving lessons solihull, first driving lessons teenager solihull, young driver lessons solihull",
                  hero("Solihull · age 17", "Driving at", "17.", "the best age to pass, by the numbers", [("bi-cake2", "Start at 17"), ("bi-bar-chart", f"{B2.fmt(SH['a17'])} pass at Shirley"), ("bi-gift", "Gift vouchers")], ("#main", "bi-info-circle", "How to start")),
                  "Learning to drive at 17", f"17-year-olds have the highest pass rate of any age group at Shirley: {B2.fmt(SH['a17'])} in {Y}.",
                  [("bi-person-vcard", "Provisional licence", "Apply from 15 years 9 months old so it's ready for your 17th birthday."),
                   ("bi-laptop", "Theory first", "Start theory practice in the free Student Portal before your first lesson."),
                   ("bi-car-front", "Lessons from day one", "You can start lessons on your 17th birthday once your licence arrives."),
                   ("bi-calendar-week", "Around school", 'Evening and weekend slots around sixth form. <a href="solihull-school-term-dates-driving-lessons.html">Term dates</a>.'),
                   ("bi-people", "Parents' guide", '<a href="solihull-parents-guide-learner-drivers.html">How to help with private practice</a>.'),
                   ("bi-gift", "Birthday gift", '<a href="driving-lesson-gift-vouchers-solihull.html">Gift vouchers</a> for a 17th.')],
                  [L.sec("rates", "DVSA data", "17-year-olds' pass rate at each centre", f"{Y}.", table(["Centre", "Age 17 pass rate"], a17), alt=True)],
                  [("Can I drive at 17?", "Yes. You can drive a car on a provisional licence from 17, with an instructor or a supervising driver."),
                   ("When should I apply for my provisional licence?", "From 15 years and 9 months, so it arrives in time for your 17th birthday."),
                   ("Do 17-year-olds pass more often?", f"At Shirley, 17-year-olds passed {B2.fmt(SH['a17'])} in {Y}, the highest of any age.")], ["prov", "prov2", "data"])


def s_students():
    return simple("driving-lessons-students-solihull.html", "Student lessons", f"Student Driving Lessons Solihull: 10 hrs £{PRICE['nhs']} | DriveSQ",
                  f"Driving lessons for students in Solihull: 10 hours £{PRICE['nhs']}, pick-up from college or sixth form, evening and weekend slots, free theory app.",
                  "student driving lessons solihull, college student driving lessons solihull, sixth form driving lessons solihull, student discount driving lessons",
                  hero("Solihull · students", "Student", "lessons.", f"10 hours for £{PRICE['nhs']}", [("bi-mortarboard", f"£{PRICE['nhs']} / 10 hrs"), ("bi-geo-alt", "Pick-up from college"), ("bi-phone", "Free theory app")], ("#main", "bi-info-circle", "How it works")),
                  "Driving lessons for students in Solihull", "For college, sixth form and university students.",
                  [("bi-tag", f"£{PRICE['nhs']} for 10 hours", "The student price: £32 an hour. Bring your student ID or college email."),
                   ("bi-geo-alt", "Pick-up from college", "Lessons from Solihull College & University Centre (Blossomfield and Woodlands campuses), sixth forms or home."),
                   ("bi-calendar-week", "Around timetables", "Free periods, evenings and weekends."),
                   ("bi-laptop", "Theory on your phone", "Practice questions and mock tests in the free Student Portal.")],
                  [L.sec("areas", "Near you", "Lessons near your campus", "", L.chips([("driving-lessons-solihull-town-centre.html", "Solihull town centre (Blossomfield)"), ("driving-lessons-kingshurst-smiths-wood.html", "Smith's Wood (Woodlands campus)"), ("driving-lessons-chelmsley-wood.html", "Chelmsley Wood"), ("driving-lessons-shirley.html", "Shirley")]), alt=True)],
                  [("Is there a student discount?", f"Yes: 10 hours for £{PRICE['nhs']} with proof you're a student."),
                   ("Can you pick me up from college?", "Yes, from any campus or sixth form in Solihull."),
                   ("Can I combine the student price with the new learner offer?", "No, it's one or the other.")], ["hours"])


def s_nhs():
    return simple("driving-lessons-nhs-staff-solihull.html", "NHS staff", f"NHS Staff Driving Lessons Solihull: 10 hrs £{PRICE['nhs']} | DriveSQ",
                  f"Driving lessons for NHS staff in Solihull: 10 hours £{PRICE['nhs']}, early, late and weekend slots around shifts, pick-up from home or the hospital.",
                  "nhs driving lessons solihull, nhs discount driving lessons, driving lessons for nurses solihull, shift worker driving lessons solihull",
                  hero("Solihull · NHS staff", "NHS", "staff.", f"10 hours for £{PRICE['nhs']}", [("bi-heart-pulse", f"£{PRICE['nhs']} / 10 hrs"), ("bi-clock", "Around shifts"), ("bi-hospital", "Hospital pick-up")], ("#main", "bi-info-circle", "How it works")),
                  "Driving lessons for NHS staff", "A thank-you price for NHS staff, with lessons that fit around shifts.",
                  [("bi-tag", f"£{PRICE['nhs']} for 10 hours", "Show your NHS ID or NHS email."),
                   ("bi-clock", "Shift-friendly", "Early, late and weekend lessons. Rotas change: so can your lessons."),
                   ("bi-hospital", "Pick-up from work", "From Solihull Hospital (Lode Lane), Heartlands, clinics or home."),
                   ("bi-gear-wide", "Automatic, same price", 'Many shift workers choose <a href="automatic-driving-lessons-solihull.html">automatic</a>.')],
                  [], [("Is there an NHS discount?", f"Yes: 10 hours for £{PRICE['nhs']} with NHS ID."), ("Can lessons fit around night shifts?", "Yes. Tell us your rota and we'll plan around it."),
                       ("Can I be picked up from the hospital?", "Yes, from Solihull Hospital, Heartlands or anywhere in Solihull.")], ["hours"])


def s_evening():
    return simple("evening-weekend-driving-lessons-solihull.html", "Evening & weekend", "Evening & Weekend Driving Lessons Solihull | DriveSQ",
                  "Evening and weekend driving lessons in Solihull, including Saturdays and Sundays, at the same £35/hr. Learn around work, school and college.",
                  "evening driving lessons solihull, weekend driving lessons solihull, saturday driving lessons solihull, sunday driving lessons solihull",
                  hero("Solihull · flexible", "Evenings &", "weekends.", "same price, any day", [("bi-moon", "Evenings"), ("bi-calendar-week", "Sat & Sun"), ("bi-cash-coin", "Same £35/hr")], ("#main", "bi-info-circle", "How it works")),
                  "Lessons around your week", "No extra charge for evenings or weekends.",
                  [("bi-moon", "Evening lessons", 'Darker evenings are good practice. <a href="solihull-daylight-driving-planner.html">Daylight planner</a>.'),
                   ("bi-calendar-week", "Saturdays and Sundays", "Popular slots: book a regular time and keep it."),
                   ("bi-signpost", "Quieter roads", "Weekend mornings are calm for early lessons."),
                   ("bi-cash-coin", "Same price", f"£{PRICE['hr']} an hour, any day.")],
                  [L.sec("light", "Daylight", "Sunrise and sunset in Solihull", "Evening lessons are in the dark for much of the year: useful practice, and worth knowing when you book.",
                         table(["Month", "Sunrise", "Sunset", "Daylight (hrs)"], [(m[0], m[1], m[2], m[3]) for m in DAY]), alt=True)], [("Do you do Sunday driving lessons in Solihull?", "Yes, subject to instructor availability."), ("Are evening lessons more expensive?", "No, it's the same price."),
                       ("Can I take my test at the weekend?", f"Some centres offer weekend tests at £{FEE_EVE}.")], ["fees"])


def s_near():
    rows = [(f'<a href="driving-lessons-{a}.html">{e(AREAS[a]["name"])}</a>', ", ".join(AREAS[a]["pcs"]), e(near3(a)[0][0]["name"]), f'{dist(a, near3(a)[0][0]["k"])} mi')
            for a in sorted(PTS, key=lambda x: AREAS.get(x, {}).get("name", x)) if a in AREAS and os.path.exists(os.path.join(HERE, f"driving-lessons-{a}.html"))]
    return simple("driving-instructor-near-me-solihull.html", "Instructor near me", "Driving Instructor Near Me in Solihull | DriveSQ",
                  "Find a driving instructor near you in Solihull: every area and postcode we cover, with the nearest test centre and distance. Manual and automatic, £35/hr.",
                  "driving instructor near me solihull, driving lessons near me solihull, local driving instructor solihull, driving school near me solihull",
                  hero("Solihull · near you", "Instructor", "near you.", "every Solihull area we cover", [("bi-geo-alt", "Home pick-up"), ("bi-map", "46 areas"), ("bi-cash-coin", "£35/hr")], ("#main", "bi-geo-alt", "Find yours")),
                  "A local driving instructor near you", "We pick you up from home, school, college or work. Find your area below.",
                  [("bi-house-door", "Pick-up anywhere", "Lessons start where you are."), ("bi-person-check", "Local instructors", "Instructors who teach on your test routes."),
                   ("bi-whatsapp", "Quick reply", "A real person replies, usually within the hour."), ("bi-phone", "Free app", "Track lessons and progress.")],
                  [L.sec("areas", "Every area", "Areas and nearest test centre", "", table(["Area", "Postcodes", "Nearest test centre", "Distance"], rows), alt=True),
                   L.sec("pc", "Postcodes", "Check your postcode", "", '<p><a href="solihull-postcode-checker.html">Solihull postcode checker</a></p>')],
                  [("Is there a driving instructor near me in Solihull?", "DriveSQ covers every Solihull area in the table, from Castle Bromwich to Hockley Heath."),
                   ("Do you pick up from home?", "Yes, from home, school, college or work."), ("How quickly can I start?", "Send the booking form: a real person replies, usually within the hour.")], ["find", "data"])


def s_first():
    return simple("first-driving-lesson-solihull.html", "First lesson", "First Driving Lesson in Solihull: What to Expect | DriveSQ",
                  "What happens on your first driving lesson in Solihull: licence check, cockpit drill, moving off on quiet roads. What to bring and how long it lasts.",
                  "first driving lesson solihull, what happens on first driving lesson, first driving lesson tips, beginner driving lessons solihull",
                  hero("Solihull · lesson one", "Your first", "lesson.", "what to expect, step by step", [("bi-person-vcard", "Bring your licence"), ("bi-signpost", "Quiet roads"), ("bi-clock", "2 hours")], ("#main", "bi-list-ol", "Step by step")),
                  "What happens on your first driving lesson", "Most first lessons are two hours, starting somewhere quiet.",
                  [("bi-person-vcard", "Licence check", "Your instructor checks your provisional licence and your eyesight (a number plate at 20 metres)."),
                   ("bi-signpost", "Drive to quiet roads", "Your instructor drives to a quiet estate, for example in Monkspath or Hillfield."),
                   ("bi-ui-checks", "Cockpit drill", "Doors, seat, steering, seatbelt, mirrors: the DSSSM routine."),
                   ("bi-car-front", "Controls", "Pedals, steering, gears (or none in an automatic), handbrake and indicators."),
                   ("bi-arrow-right-circle", "Moving off and stopping", "Most learners are driving on quiet roads within the first hour."),
                   ("bi-journal-text", "Notes in your app", "What you covered and what's next appears in the Student Portal.")],
                  [], [("What should I bring to my first driving lesson?", "Your provisional licence, glasses if you need them, and comfortable flat shoes."),
                       ("How long is the first lesson?", "Usually two hours."), ("Will I drive on main roads?", "Not until you're ready. First lessons are on quiet roads.")], ["prov", "hours"])


def s_mock():
    return simple("mock-driving-test-solihull.html", "Mock test", "Mock Driving Test Solihull: Real Test Format | DriveSQ",
                  "Mock driving tests in Solihull in the real DVSA format: 40 minutes, show me tell me, independent driving, a manoeuvre and a marked fault sheet.",
                  "mock driving test solihull, mock test shirley test centre, practice driving test solihull, driving test preparation solihull",
                  hero("Solihull · test prep", "Mock", "test.", "the real format, marked like the real thing", [("bi-clipboard-check", "Marked sheet"), ("bi-clock", "40 minutes"), ("bi-geo-alt", "Near your centre")], ("#main", "bi-info-circle", "What's included")),
                  "Mock driving tests in Solihull", "A full rehearsal on roads like the ones around your test centre.",
                  [("bi-eye", "Eyesight and questions", "Number plate check, a tell me and a show me question."),
                   ("bi-sign-turn-right", "Independent driving", "About 20 minutes following a sat nav or signs."),
                   ("bi-p-square", "A manoeuvre", "Parallel park, bay park or pull up on the right."),
                   ("bi-clipboard-check", "Marked like DVSA", "Driving, serious and dangerous faults on a sheet, then a debrief."),
                   ("bi-graph-up", "Readiness score", "Your result goes into your test-readiness score in the app."),
                   ("bi-geo-alt", "Local roads", "Around Shirley, Garretts Green or the centre you've booked.")],
                  [L.sec("next", "Get ready", "More test preparation", "", L.chips([("what-happens-on-driving-test-solihull.html", "What happens on the test"), ("top-driving-test-faults-solihull.html", "Top 10 faults"), ("solihull-driving-test-readiness-check.html", "Readiness check")]), alt=True)],
                  [("What is a mock driving test?", "A full practice test in the real format, marked the way an examiner would."),
                   ("When should I do a mock test?", "A few weeks before your test, and again close to the date."), ("How many faults can I get?", "Up to 15 driving faults and no serious or dangerous faults.")], ["test_what", "smtm"])


def s_mature():
    older = [a for a in C["shirley"]["age"] if a["age"] in ("23", "24", "25")]
    return simple("driving-lessons-mature-learners-solihull.html", "Mature learners", "Adult & Mature Learner Lessons Solihull | DriveSQ",
                  "Driving lessons for adult and mature learners in Solihull: it's never too late. Patient instructors, automatic option, daytime slots, DVSA pass rates by age.",
                  "adult driving lessons solihull, mature learner driver solihull, driving lessons over 30 solihull, older learner driver lessons",
                  hero("Solihull · adults", "Never too", "late.", "lessons for adult learners", [("bi-person", "Any age"), ("bi-gear-wide", "Automatic option"), ("bi-sun", "Daytime slots")], ("#main", "bi-info-circle", "How we help")),
                  "Learning to drive as an adult", "Many adults learn in their 20s, 30s, 40s and beyond, for work, family or independence.",
                  [("bi-gear-wide", "Automatic is popular", '<a href="automatic-driving-lessons-solihull.html">No clutch</a> and the same price.'),
                   ("bi-sun", "Daytime lessons", "Quieter roads while others are at work."), ("bi-emoji-smile", "Patient instructors", '<a href="nervous-driver-lessons-solihull.html">For nervous learners</a>.'),
                   ("bi-briefcase", "Around work", "Early, lunchtime, evening and weekend slots.")],
                  [L.sec("data", "DVSA data", "Pass rates by age at Shirley", f"{Y}.", table(["Age", "Tests", "Pass rate"], [(a["age"], f'{a["n"]:,}', B2.fmt(a["p"])) for a in C["shirley"]["age"]]), alt=True)],
                  [("Am I too old to learn to drive?", "No. There's no upper age limit."), ("Should adults learn in an automatic?", "Many do: it's quicker to learn and the same price with DriveSQ."),
                   ("Do older learners need more lessons?", "Everyone is different. DVSA's average is about 45 hours plus 22 hours of practice.")], ["data", "hours"])


def s_best():
    return simple("best-driving-school-solihull.html", "Best driving school", "Best Driving School in Solihull? How to Choose | DriveSQ",
                  "How to choose the best driving school in Solihull: check the badge, compare the price per hour, check honest pass rates and real progress tracking.",
                  "best driving school solihull, top driving instructors solihull, driving school reviews solihull, recommended driving school solihull",
                  hero("Solihull · choosing", "Best school?", "Check these.", "seven questions to ask any school", [("bi-person-badge", "Badge"), ("bi-cash-coin", "Real price"), ("bi-graph-up", "Progress")], ("#main", "bi-list-check", "The checklist")),
                  "How to choose a driving school in Solihull", "Use these checks on any school, including us.",
                  [("bi-person-badge", "Check the badge", "ADI (green) or trainee PDI (pink). Ask which you're getting. Check on GOV.UK."),
                   ("bi-cash-coin", "Price per hour after offers", "Intro offers end. Compare the normal hourly and block prices."),
                   ("bi-bar-chart", "Honest pass rates", "A school's own pass rate isn't checked by anyone. DVSA's centre data is."),
                   ("bi-phone", "Progress you can see", "Lesson notes, topics covered and hours left, in writing."),
                   ("bi-geo-alt", "Local test-route knowledge", "Lessons on roads near your test centre."),
                   ("bi-chat-dots", "Fast, real replies", "How quickly do they answer before you've paid?")],
                  [L.sec("compare", "Compared", "Solihull driving schools side by side", "", '<p><a href="solihull-driving-schools-compared.html">See the comparison table</a> of prices and what each school\'s own page says.</p>', alt=True),
                   L.sec("us", "DriveSQ", "What DriveSQ offers", "", price_cards())],
                  [("What is the best driving school in Solihull?", "The one with a qualified instructor near you, a clear price, and lessons on your test roads. Use the checklist above on any school."),
                   ("How do I check an instructor is qualified?", "Look for the green ADI badge in the windscreen, or the pink trainee badge, and ask."),
                   ("Are driving school pass rates reliable?", "Self-reported figures aren't checked. Use DVSA's published test centre data instead.")], ["find", "adi", "data"])


SERVICES = [s_auto, s_int, s_fem, s_cheap, s_block, s_nervous, s_refresh, s_passplus, s_motorway, s_17, s_students, s_nhs, s_evening, s_near, s_first, s_mock, s_mature, s_best]
HUB = {"auto": "automatic-driving-lessons-solihull.html", "int": "intensive-driving-courses-solihull.html", "fem": "female-driving-instructor-solihull.html"}


# ───────────────────────── grid: service x area ─────────────────────────
def grid(svc, slug):
    sv, a = SVC[svc], AREAS[slug]; f = f"{sv['slug']}-{slug}.html"; nm = a["name"]; n3, p = near3(slug)
    roads = ", ".join(r.split(" — ")[0] for r in a["roads"][:3]); near = " and ".join(a["near"][:2]); pcs = ", ".join(a["pcs"])
    rate = sv["rate"]
    ctab = table(["Test centre", "Distance", sv["rlabel"], f"Median wait ({n3[0]['wmo']})"],
                 [(f'<a href="{CPAGE(s["k"])}">{e(s["name"])}</a>', f'{dist(slug, s["k"])} mi', B2.fmt(s[rate]), B2.fmt(s["med"], " wks")) for s in n3],
                 f"Straight-line distance from {e(nm)}. Source: DVSA via GOV.UK, {Y}.")
    sib = [(f"{sv['slug']}-{x}.html", f"{sv['short']} in {AREAS[x]['name']}") for x in GRID if x != slug]
    other = [(f"{SVC[o]['slug']}-{slug}.html", f"{SVC[o]['short']} in {nm}") for o in SVC if o != svc]
    if svc == "auto":
        cards = [("bi-gear-wide", f"Automatic lessons in {nm}", f"No clutch, same £{PRICE['hr']}/hr as manual, picked up from home anywhere in {pcs}."),
                 ("bi-signpost-split", "Your local roads", f"{roads}, plus {near}."),
                 ("bi-bar-chart", "Automatic pass rates nearby", f"At {n3[0]['short']}, your nearest centre ({dist(slug, n3[0]['k'])} miles), automatic candidates passed {B2.fmt(n3[0]['auto'])} in {Y}."),
                 ("bi-lightning-charge", "Electric-ready licence", "An automatic licence covers electric cars too.")]
        t, h1 = f"Automatic Driving Lessons {nm} | £35/hr | DriveSQ", ("Automatic in", nm + ".")
        d = f"Automatic driving lessons in {nm} ({pcs}) at £35/hr, same as manual. Nearest test centre {n3[0]['short']}: {B2.fmt(n3[0]['auto'])} automatic pass rate."
        kw = f"automatic driving lessons {nm.lower()}, automatic driving instructor {nm.lower()}, automatic lessons {pcs.lower()}"
        faqs = [(f"How much are automatic lessons in {nm}?", f"£{PRICE['hr']} an hour (2 hours or more), £{PRICE['block']} for 10 hours, the same as manual."),
                (f"Where do {nm} learners take their test?", f"Usually {n3[0]['name']}, about {dist(slug, n3[0]['k'])} miles away, or {n3[1]['name']} ({dist(slug, n3[1]['k'])} miles).")]
    elif svc == "int":
        cards = [("bi-speedometer", f"Intensive courses in {nm}", f"Semi-intensive and intensive lessons from home anywhere in {pcs}, at our normal £{PRICE['hr']}/hr."),
                 ("bi-calendar-check", "Planned around your test", f"Book your test first. The latest median wait at {n3[0]['short']} was {B2.fmt(n3[0]['med'], ' weeks')}."),
                 ("bi-signpost-split", "Test-route practice", f"Lots of hours on {roads} and the roads around {n3[0]['short']}."),
                 ("bi-check2-circle", "First-time pass rate", f"First-attempt candidates at {n3[0]['short']} passed {B2.fmt(n3[0]['first'])} in {Y}.")]
        t, h1 = f"Intensive Driving Course {nm} | DriveSQ", ("Intensive in", nm + ".")
        d = f"Intensive and semi-intensive driving courses in {nm} ({pcs}) at £35/hr, planned around your test. {n3[0]['short']} median wait {B2.fmt(n3[0]['med'], ' weeks')}."
        kw = f"intensive driving course {nm.lower()}, crash course {nm.lower()}, fast pass driving {nm.lower()}"
        faqs = [(f"How much is an intensive course in {nm}?", f"£{PRICE['hr']} an hour with no intensive premium: 20 hours is £700, plus the DVSA test fee."),
                (f"How long is the wait for a test near {nm}?", f"The latest median wait at {n3[0]['name']} was {B2.fmt(n3[0]['med'], ' weeks')} ({n3[0]['wmo']}).")]
    else:
        cards = [("bi-gender-female", f"Female instructor in {nm}", f"Ask for a female instructor when you book. We'll tell you straight away who covers {pcs}."),
                 ("bi-house-door", "Pick-up from home", f"Lessons start from home, school or work in {nm}, near {near}."),
                 ("bi-signpost-split", "Your local roads", f"{roads}."),
                 ("bi-bar-chart", "Women's pass rate nearby", f"Female candidates at {n3[0]['short']} ({dist(slug, n3[0]['k'])} miles) passed {B2.fmt(n3[0]['fem'])} in {Y}.")]
        t, h1 = f"Female Driving Instructor {nm} | DriveSQ", ("Female instructor,", nm + ".")
        d = f"Ask for a female driving instructor in {nm} ({pcs}) at the same £35/hr. Nearest test centre {n3[0]['short']}: female pass rate {B2.fmt(n3[0]['fem'])}."
        kw = f"female driving instructor {nm.lower()}, lady driving instructor {nm.lower()}, female driving lessons {nm.lower()}"
        faqs = [(f"Is there a female driving instructor in {nm}?", f"Ask when you book and we'll tell you straight away whether a female instructor covers {pcs}."),
                ("Does a female instructor cost more?", f"No, it's the same £{PRICE['hr']} an hour.")]
    if len(t) > 60: t = t.replace(" | £35/hr", "")
    if len(t) > 60: t = t.replace(" | DriveSQ", "")
    if len(d) > 160: d = d[:157].rsplit(" ", 1)[0] + "…"
    faqs.append((f"Do you cover all of {nm}?", f"Yes, all of {pcs}. See the <a href=\"driving-lessons-{slug}.html\">{e(nm)} area page</a> for local roads and routes."))
    secs = [kpis([(f"£{PRICE['hr']}/hr", "manual or automatic"), (n3[0]["short"], f"nearest test centre, {dist(slug, n3[0]['k'])} mi"), (B2.fmt(n3[0][rate]), sv["rlabel"].lower() + " there"), (pcs, "postcodes covered")]),
            L.sec("main", nm, f"{sv['short']} in {nm}", "", L.cards(cards)),
            L.sec("centres", "Test centres", f"Test centres nearest {nm}", "", ctab, alt=True),
            L.sec("links", "Also in " + nm, f"More for {nm} learners", "", L.chips(other + [(f"driving-lessons-{slug}.html", f"Driving lessons in {nm}"), (HUB[svc], f"{sv['short']} across Solihull")]))]
    secs[2:2] = local(svc, slug, n3)
    pick = sib + other
    return f, page(f, f"{sv['short']} {nm}", t, d, kw,
                   hero(f"{nm} · {pcs}", h1[0], h1[1], f"{sv['short'].lower()} from home, £{PRICE['hr']}/hr", [("bi-geo-alt", pcs), ("bi-cash-coin", f"£{PRICE['hr']}/hr"), ("bi-phone", "Free app")], ("#main", "bi-info-circle", "Details")),
                   secs, faqs, ["data", "waits"], pick=pick)


KIND = {"village": ("Village lanes and 20 mph high streets", "Narrow lanes, parked cars, pedestrians and village junctions with limited views: slow, careful planning."),
        "suburb": ("Busy suburban main roads", "Bus routes, parade shops, school-run traffic and multi-lane junctions on the main roads."),
        "estate": ("Estate roads and dual carriageways", "Quiet estate loops for control skills, then fast dual carriageways like the A452 Chester Road."),
        "town": ("Town-centre traffic", "Bus lanes, pedestrian crossings, car parks and one-way sections around the shops and station.")}


def local(svc, slug, n3):
    a, nm = AREAS[slug], AREAS[slug]["name"]; p = PTS[slug]
    nb = sorted([x for x in PTS if x != slug and x in AREAS and os.path.exists(os.path.join(HERE, f"driving-lessons-{x}.html"))], key=lambda x: hav(p["lat"], p["lon"], PTS[x]["lat"], PTS[x]["lon"]))[:5]
    kt, kd = KIND.get(a.get("kind"), KIND["suburb"])
    roads = "".join(f"<li>{e(r)}</li>" for r in a["roads"]); land = "".join(f"<li>{e(x)}</li>" for x in a["near"])
    sect = ", ".join(a.get("sectors") or []) or ", ".join(a["pcs"])
    body = (f'<div class="row g-4"><div class="col-md-6"><h3 class="h5">Roads you\'ll practise</h3><ul>{roads}</ul></div>'
            f'<div class="col-md-6"><h3 class="h5">Local landmarks and meeting points</h3><ul>{land}</ul>'
            f'<p><b>Postcode sectors:</b> {e(sect)}</p></div></div>'
            f'<p><b>{e(kt)}.</b> {e(kd)}</p>')
    if svc == "auto":
        rows = [(e(s["name"]), B2.fmt(s["auto"]), B2.fmt(s["p"]), f'{round(s["auto"] - s["p"], 1):+g} pts') for s in n3]
        extra = L.sec("data", "Automatic vs overall", f"Automatic pass rates at the centres near {nm}", "How automatic candidates compared with all candidates at each centre.",
                      table(["Centre", "Automatic", "All candidates", "Difference"], rows, f"DVSA, {Y}."))
    elif svc == "int":
        wk = n3[0]["med"] or 0
        rows = [("Book your test", f"Median wait at {e(n3[0]['short'])}: {B2.fmt(n3[0]['med'], ' weeks')}"), ("Weeks 1 to " + str(max(2, int(wk) - 4)), "Normal weekly lessons and theory while you wait"),
                ("Final 2 to 4 weeks", f"Intensive block on {e(a['roads'][0].split(' — ')[0])} and the roads around {e(n3[0]['short'])}"), ("Test week", "Mock test, then your test")]
        extra = L.sec("data", "A plan for " + nm, f"How an intensive course works from {nm}", "Because test dates are weeks away, most intensive learners book the test first and time the intensive hours to finish just before it.",
                      table(["Step", "What happens"], rows, "A planning example, not a promise of dates."))
    else:
        rows = [(e(s["name"]), B2.fmt(s["fem"]), B2.fmt(s["m"]), f'{round(s["m"] - s["fem"], 1):g} pts') for s in n3]
        extra = L.sec("data", "Women and men", f"Pass rates by gender near {nm}", "Women pass slightly less often than men at most centres, nationally and locally. Lessons that build confidence on the test routes help close the gap.",
                      table(["Centre", "Female", "Male", "Gap"], rows, f"DVSA, {Y}."))
    nbs = L.sec("nearby", "Next door", f"Areas near {nm}", "", L.chips([(f"driving-lessons-{x}.html", f"Driving lessons in {AREAS[x]['name']}") for x in nb] + [(f"{SVC[svc]['slug']}-{x}.html", f"{SVC[svc]['short']} in {AREAS[x]['name']}") for x in nb if x in GRID]))
    return [L.sec("local", "Local knowledge", f"Learning to drive in {nm}", "", body), extra, nbs]


MARK = "<!-- DSQ-SOLIHULL-B3 -->"


def link_existing(out):
    st = "display:inline-block;margin:0 8px 8px 0;padding:8px 14px;border:1px solid rgba(209,10,17,.35);border-radius:999px;font-size:.85rem;text-decoration:none"
    def sec(title, items):
        ch = '<div style="display:flex;flex-wrap:wrap">' + "".join(f'<a href="{h}" style="{st}">{e(t)}</a>' for h, t in items) + "</div>"
        return f'<section class="sol-sec" style="padding:28px 0"><div class="container">{MARK}<span class="eye" style="display:block;margin-bottom:10px">{e(title)}</span>{ch}{MARK.replace("<!--", "<!--/")}</div></section>'
    svc_items = [(f, t) for f, t in NEW if f in SVCFILES]
    targets = {"solihull.html": sec("Lessons in Solihull", svc_items), "driving-lessons-solihull.html": sec("Lessons in Solihull", svc_items)}
    for a in GRID:
        targets[f"driving-lessons-{a}.html"] = sec(f"Lessons in {AREAS[a]['name']}", [(f"{SVC[s]['slug']}-{a}.html", f"{SVC[s]['short']} in {AREAS[a]['name']}") for s in SVC] + svc_items[:6])
    n = 0
    for t, block in targets.items():
        p = os.path.join(HERE, t)
        if not os.path.exists(p): continue
        h = open(p, encoding="utf-8").read()
        h = re.sub(r'<section class="sol-sec" style="padding:28px 0"><div class="container">' + re.escape(MARK) + ".*?" + re.escape(MARK.replace("<!--", "<!--/")) + r"</div></section>\n?", "", h, flags=re.S)
        end = "</main>" if "</main>" in h else "<footer" if "<footer" in h else None
        if not end: continue
        open(p, "w", encoding="utf-8").write(h.replace(end, block + "\n" + end, 1)); n += 1
    return n


SVCFILES = set()


def main():
    global NEW
    svc_out = [fn() for fn in SERVICES]
    titles = {f: re.search(r"<title>([^<]*)", h).group(1).split(" | ")[0].split(":")[0] for f, h in svc_out}
    NEW[:] = [(f, titles[f]) for f, _ in svc_out]; SVCFILES.update(f for f, _ in svc_out)
    out = dict([fn() for fn in SERVICES])   # rebuild with the full chip list
    out.update(dict(grid(s, a) for s in SVC for a in GRID))
    for f, h in out.items(): open(os.path.join(HERE, f), "w", encoding="utf-8").write(h)
    sm = os.path.join(HERE, "sitemap-1.xml"); x = open(sm, encoding="utf-8").read()
    for f in out:
        loc = f"<loc>{L.SITE}/{f}</loc>"
        x = re.sub(re.escape(loc) + r"<lastmod>[^<]*</lastmod>", loc + f"<lastmod>{TODAY}</lastmod>", x) if loc in x else x.replace("</urlset>", f"  <url>{loc}<lastmod>{TODAY}</lastmod></url>\n</urlset>")
    open(sm, "w", encoding="utf-8").write(x)
    print("wrote", len(out), "pages | linked from", link_existing(out), "pages")


if __name__ == "__main__":
    main()
