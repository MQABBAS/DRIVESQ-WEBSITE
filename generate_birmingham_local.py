#!/usr/bin/env python3
"""DriveSQ Birmingham: the 18 service pages, 42 neighbourhood pages and 36 service x area pages (run via generate_birmingham.py).
Each neighbourhood is one or more Birmingham wards (OS Code-Point Open); each page shows its postcodes, roads, landmarks, the distance
to every Birmingham test centre and that centre's DVSA figures."""
import os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from generate_birmingham_base import *          # noqa: F401,F403
import generate_birmingham_roads as RDS

GRID12 = ["sutton-coldfield", "erdington", "selly-oak", "kings-heath", "small-heath", "hall-green", "edgbaston", "harborne", "handsworth", "northfield", "acocks-green", "kingstanding"]
GRID = GRID12 + [a for a in AREAS if a not in GRID12]      # phase 2: every neighbourhood
SVC = {"auto": {"slug": "automatic-driving-lessons", "short": "Automatic lessons", "rate": "auto", "rlabel": "Automatic pass rate", "group": "Automatic by area"},
       "int": {"slug": "intensive-driving-course", "short": "Intensive course", "rate": "first", "rlabel": "First-attempt pass rate", "group": "Intensive by area"},
       "fem": {"slug": "female-driving-instructor", "short": "Female instructor", "rate": "f", "rlabel": "Women's pass rate", "group": "Female instructor by area"},
       "man": {"slug": "manual-driving-lessons", "short": "Manual lessons", "rate": "manual", "rlabel": "Manual pass rate", "group": "Manual by area"}}
SERVICES = [("automatic-driving-lessons-birmingham.html", "Automatic lessons"), ("intensive-driving-courses-birmingham.html", "Intensive courses"),
            ("female-driving-instructor-birmingham.html", "Female instructors"), ("cheap-driving-lessons-birmingham.html", "Cheap lessons"),
            ("block-booking-driving-lessons-birmingham.html", "Block booking"), ("nervous-driver-lessons-birmingham.html", "Nervous drivers"),
            ("refresher-driving-lessons-birmingham.html", "Refresher lessons"), ("pass-plus-birmingham.html", "Pass Plus"),
            ("motorway-driving-lessons-birmingham.html", "Motorway lessons"), ("driving-lessons-17-year-olds-birmingham.html", "17-year-olds"),
            ("driving-lessons-students-birmingham.html", "Students"), ("driving-lessons-nhs-staff-birmingham.html", "NHS staff"),
            ("evening-weekend-driving-lessons-birmingham.html", "Evening & weekend"), ("driving-instructor-near-me-birmingham.html", "Instructor near me"),
            ("first-driving-lesson-birmingham.html", "First lesson"), ("mock-driving-test-birmingham.html", "Mock test"),
            ("driving-lessons-mature-learners-birmingham.html", "Mature learners"), ("best-driving-school-birmingham.html", "Best driving school")]
SERVICE_CHIPS = SERVICES
SRC_SVC = ["data", "find", "app"]
DAY = json.load(open(os.path.join(HERE, "_data/solihull_daylight.json"), encoding="utf-8"))


HUBS = {"auto": "automatic-driving-lessons-birmingham.html", "int": "intensive-driving-courses-birmingham.html", "fem": "female-driving-instructor-birmingham.html", "man": "manual-driving-lessons-birmingham.html"}


def gfile(svc, slug): return f"{SVC[svc]['slug']}-{slug}.html"
def grid_chips(svc): return chips([(gfile(svc, a), f"{SVC[svc]['short']} in {AREAS[a]['name']}") for a in GRID])   # all 42
def area_chips(): return chips([(area_page(a), AREAS[a]["name"]) for a in AREAS])


def rate_table(rate, label):
    return table(["Test centre", label, f"Overall {Y}", f"Median wait ({WMO})"],
                 [(clink(k), fmt(S[k][rate]), fmt(S[k]["p"]), fmt(S[k]["med"], " wks")) for k in sorted(BC, key=lambda k: -(S[k][rate] or 0))],
                 "Source: DVSA via GOV.UK, April 2025 to March 2026.")


# ───────────────────────── unique data for the service pages ─────────────────────────
UNIS = [("University of Birmingham (Edgbaston campus)", 52.4504, -1.9315), ("University of Birmingham (Selly Oak campus)", 52.4342, -1.9485),
        ("Aston University", 52.4863, -1.8889), ("Birmingham City University (City Centre campus)", 52.4832, -1.8854),
        ("Birmingham City University (Westbourne campus)", 52.4686, -1.9256), ("University College Birmingham", 52.4831, -1.9091),
        ("Newman University", 52.4341, -1.9943), ("The University of Law Birmingham", 52.4885, -1.9076),
        ("South and City College (Bordesley Green)", 52.4795, -1.8505), ("Birmingham Metropolitan College (Sutton Coldfield)", 52.5677, -1.8211),
        ("BMet Matthew Boulton Campus", 52.4832, -1.8894), ("Joseph Chamberlain Sixth Form College", 52.4622, -1.8855),
        ("Cadbury Sixth Form College", 52.4027, -1.9302), ("Bournville College", 52.3978, -1.9837)]
HOSP = [("Queen Elizabeth Hospital", 52.4517, -1.9407), ("Birmingham Women's Hospital", 52.4531, -1.943), ("Birmingham Children's Hospital", 52.4849, -1.8943),
        ("Birmingham Heartlands Hospital", 52.4781, -1.8298), ("Good Hope Hospital", 52.5681, -1.8116), ("The Royal Orthopaedic Hospital", 52.4203, -1.961),
        ("Birmingham City Hospital", 52.4887, -1.9293), ("Birmingham Dental Hospital", 52.4501, -1.9141), ("West Heath Hospital", 52.398, -1.9537)]
JUNCTIONS = [("M6 junction 5", "Castle Bromwich (A452)", "castle-vale"), ("M6 junction 6, Spaghetti Junction", "Gravelly Hill (A38(M), A5127)", "erdington"),
             ("M6 junction 7", "Great Barr (A34)", "perry-barr"), ("M5 junction 1", "West Bromwich (A41)", "handsworth"), ("M5 junction 3", "Quinton (A456)", "quinton"),
             ("M5 junction 4", "Lydiate Ash (A38, A491)", "rubery-rednal"), ("M42 junction 2", "Hopwood (A441)", "kings-norton"), ("M42 junction 4", "Shirley (A34)", "hall-green"),
             ("M42 junction 6", "NEC and Birmingham Airport (A45)", "sheldon"), ("A38(M) Aston Expressway", "Aston to the city centre", "nechells")]
PLACE_AREA = {'University of Birmingham (Edgbaston campus)': 'edgbaston', 'University of Birmingham (Selly Oak campus)': 'selly-oak', 'Aston University': 'birmingham-city-centre', 'Birmingham City University (City Centre campus)': 'birmingham-city-centre', 'Birmingham City University (Westbourne campus)': 'edgbaston', 'University College Birmingham': 'birmingham-city-centre', 'Newman University': 'bartley-green', 'The University of Law Birmingham': 'jewellery-quarter', 'South and City College (Bordesley Green)': 'bordesley-green', 'Birmingham Metropolitan College (Sutton Coldfield)': 'sutton-coldfield', 'BMet Matthew Boulton Campus': 'birmingham-city-centre', 'Joseph Chamberlain Sixth Form College': 'balsall-heath', 'Cadbury Sixth Form College': 'kings-norton', 'Bournville College': 'longbridge', 'Queen Elizabeth Hospital': 'edgbaston', "Birmingham Women's Hospital": 'edgbaston', "Birmingham Children's Hospital": 'birmingham-city-centre', 'Birmingham Heartlands Hospital': 'bordesley-green', 'Good Hope Hospital': 'sutton-coldfield', 'The Royal Orthopaedic Hospital': 'northfield', 'Birmingham City Hospital': 'edgbaston', 'Birmingham Dental Hospital': 'edgbaston', 'West Heath Hospital': 'longbridge'}
YRS = ["2019-20", "2020-21", "2021-22", "2022-23", "2023-24", "2024-25", "2025-26"]


def nfile(n): return "driving-lessons-near-" + re.sub(r"[^a-z0-9]+", "-", n.lower().replace("'", "")).strip("-") + ".html"


def place_table(items, label):
    rows = []
    for n, la, lo in items:
        d = {k: hav(la, lo, *CPOS[k]) for k in BC}; k = min(d, key=d.get)
        ar = AREAS[PLACE_AREA[n]]
        rows.append((f'<a href="{nfile(n)}">{e(n)}</a>', f'<a href="{area_page(ar["slug"])}">{e(ar["name"])}</a>', clink(k, SHORT[k]), f"{d[k]:.1f} mi", fmt(S[k]["p"])))
    return table([label, "Area", "Nearest test centre", "Distance", f"Pass rate {Y}"], rows, "Locations from OS Open Names; straight-line distances.")


def year_table(field, label):
    def v(k, y):
        src = C[k]["auto"] if field == "auto" else C[k]["years"]
        r = src.get(y, {}); return fmt(r.get("p" if field == "auto" else field))
    return table(["Year"] + [SHORT[k] for k in BC], [(y,) + tuple(v(k, y) for k in BC) for y in reversed(YRS)], f"{label}. Source: DVSA via GOV.UK.")


def steps(items):
    return '<ol style="font-size:.95rem">' + "".join(f'<li class="mb-2"><b>{e(a)}</b> {e(b)}</li>' for a, b in items) + "</ol>"


def ages_table(lo="21"):
    ages = [a["age"] for a in S["kingstanding"]["age"] if int(a["age"]) >= int(lo)]
    def p(k, ag): return fmt(next((a["p"] for a in S[k]["age"] if a["age"] == ag), None))
    return table(["Age"] + [SHORT[k] for k in BC], [((ag + "+" if ag == "25" else ag),) + tuple(p(k, ag) for k in BC) for ag in ages], f"Source: DVSA via GOV.UK, {Y}.")


def block_costs():
    return table(["Hours", "Standard", "New learner (first block £330)", "NHS staff / students"],
                 [(h, f"£{35 * h:,}", f"£{330 + 35 * (h - 10):,}", f"£{32 * h:,}") for h in (10, 20, 30, 40)],
                 "Standard £350 per 10 hours; new learners pay £330 for their first 10 hours; NHS staff and students £320 per 10 hours. The offers can't be combined.")


def wait_trend(keys=BC):
    months = [w["mo"] for w in S["kingstanding"]["waits"][-6:]]
    def at(k, m):
        w = next((x for x in S[k]["waits"] if x["mo"] == m), None); return fmt(w["med"], " wks") if w else "—"
    return table(["Centre"] + [m.replace("-", " ") for m in months], [(clink(k, SHORT[k]),) + tuple(at(k, m) for m in months) for k in keys], "Median wait from booking to test. Source: DVSA DRT122F.")


EXTRA = {
    "automatic-driving-lessons-birmingham.html": [sec("trend", "Seven years", "Automatic pass rates since 2019-20", "", year_table("auto", "Automatic tests only"), alt=True)],
    "intensive-driving-courses-birmingham.html": [sec("trend", "Test dates", "How Birmingham test waits have moved", "", wait_trend(), alt=True)],
    "female-driving-instructor-birmingham.html": [sec("trend", "Seven years", "Women's pass rates at Birmingham centres since 2019-20", "", year_table("f", "Female candidates"), alt=True),
                                                  sec("gap", "Men and women", f"Men vs women, {Y}", "", table(["Centre", "Women", "Men", "Gap"], [(clink(k), fmt(S[k]["f"]), fmt(S[k]["m"]), f"{S[k]['m'] - S[k]['f']:+.1f} pts") for k in BC]))],
    "cheap-driving-lessons-birmingham.html": [sec("blocks", "Totals", "What 10 to 40 hours cost", "", block_costs(), alt=True)],
    "block-booking-driving-lessons-birmingham.html": [sec("blocks", "Totals", "Block prices from 10 to 40 hours", "", block_costs(), alt=True),
                                                      sec("how", "Using a block", "Getting the most from a block", "", steps([("Assessment first.", "Your first lesson shows roughly how many hours you'll need."), ("Book 2-hour lessons.", "Less warm-up time per pound."), ("Check hours in the app.", "Done, booked and left, always up to date."), ("Top up near the test.", "Add a few hours for mock tests on your centre's roads.")]))],
    "nervous-driver-lessons-birmingham.html": [sec("plan", "Step by step", "A calm route from first lesson to test", "", steps([
        ("Quiet estate roads.", "Moving off, stopping and steering where there's little traffic: estates in Castle Vale, Shard End, Bartley Green or Kingstanding are typical."),
        ("Suburban junctions.", "Give-way lines, mini roundabouts and parked cars in residential streets."),
        ("Your first main road.", "A short stretch of a 30 mph main road at a quiet time of day."),
        ("Bigger roundabouts.", "Lane choice and signals on roundabouts such as Kingstanding Circle or the Robin Hood island, with lots of warning."),
        ("Dual carriageways.", "Joining, keeping a safe gap and leaving, on roads like the A38 or A45."),
        ("Busy traffic.", "Rush-hour practice once you're confident, then a mock test."),
        ("Test when you're ready.", "You decide when to book; we help you choose a centre and a time of day.")]), alt=True)],
    "refresher-driving-lessons-birmingham.html": [sec("topics", "Pick what you need", "What a 2-hour refresher can cover", "", table(["Topic", "Where in Birmingham", "Time"],
        [("Motorway joining and lane discipline", "M6 junctions 5–7, M5 junction 3", "60–90 min"), ("City-centre driving", "The Middleway, Queensway and one-way streets", "60 min"),
         ("Big roundabouts", "Kingstanding Circle, Robin Hood island, Five Ways", "30–45 min"), ("Parking", "Bay, parallel and multi-storey", "30 min"),
         ("Dual carriageways", "A38, A45, A34", "30–45 min")]), alt=True)],
    "pass-plus-birmingham.html": [sec("modules", "Six modules", "Pass Plus modules, the Birmingham way", "", table(["Module", "Where we might go"],
        [("Town driving", "The Middleway, Digbeth and the Jewellery Quarter"), ("All-weather driving", "Whatever the day brings"), ("Rural roads", "Lanes past the Lickey Hills or north towards Lichfield"),
         ("Night driving", "After dark on lit and unlit roads"), ("Dual carriageways", "A38, A45, A34"), ("Motorways", "M6, M5, M42")]), alt=True)],
    "motorway-driving-lessons-birmingham.html": [sec("junctions", "Where to join", "Motorway junctions around Birmingham", "", table(["Junction", "Where", "Area page"],
        [(j, w, f'<a href="{area_page(a)}">{AREAS[a]["name"]}</a>') for j, w, a in JUNCTIONS]), alt=True)],
    "driving-lessons-students-birmingham.html": [sec("campuses", "Campuses", "Universities and colleges: nearest test centre", "", place_table(UNIS, "Campus"), alt=True)],
    "driving-lessons-nhs-staff-birmingham.html": [sec("hospitals", "Hospitals", "Birmingham hospitals: nearest test centre", "", place_table(HOSP, "Hospital"), alt=True)],
    "driving-instructor-near-me-birmingham.html": [sec("all", "All 42 areas", "Every Birmingham area, with its nearest test centre", "", table(["Area", "Postcodes", "Nearest test centre", "Distance"],
        [(f'<a href="{area_page(a["slug"])}">{e(a["name"])}</a>', ", ".join(a["districts"][:4]), clink(min(a["centres"], key=a["centres"].get), SHORT[min(a["centres"], key=a["centres"].get)]), f'{min(a["centres"].values())} mi')
         for a in sorted(AREAS.values(), key=lambda x: x["name"])]), alt=True)],
    "first-driving-lesson-birmingham.html": [sec("steps", "Step by step", "Your first two hours", "", steps([
        ("Pick-up.", "Your instructor arrives at home, college or work and checks your licence."), ("Eyesight check.", "Read a number plate from 20 metres, as on the test."),
        ("Cockpit drill.", "Doors, seat, steering, seatbelt and mirrors (DSSSM)."), ("The controls.", "Pedals, gears or the automatic selector, handbrake and indicators."),
        ("Moving off.", "Mirrors, signal and blind spot, then away on a quiet road."), ("Stopping.", "Pulling up safely on the left."),
        ("Turning.", "Simple left and right turns on quiet roads."), ("Debrief.", "What went well, what's next, and your first ratings in the app.")]), alt=True)],
    "mock-driving-test-birmingham.html": [sec("marking", "Marking", "How a mock test is marked", "", cards([
        ("bi-dash-circle", "Driving faults", "Minor faults. You can have up to 15 and still pass."), ("bi-exclamation-circle", "Serious faults", "Something potentially dangerous. One means a fail."),
        ("bi-x-octagon", "Dangerous faults", "Actual danger to you, the examiner, the public or property. One means a fail."),
        ("bi-arrow-repeat", "Repeated faults", "The same minor fault again and again can become a serious one.")]), alt=True)],
    "driving-lessons-mature-learners-birmingham.html": [sec("ages", "DVSA data", f"Pass rates from age 21, {Y}", "", ages_table("21"), alt=True)],
    "best-driving-school-birmingham.html": [sec("ask", "Questions to ask", "Ten questions to ask any Birmingham driving school", "", table(["Question", "Why it matters", "DriveSQ's answer"],
        [("Is my instructor an ADI or PDI?", "Trainees are allowed but you should know.", "We tell you which before you book."), ("Is automatic the same price?", "Many schools charge more.", "Yes, £35/hr."),
         ("Is there a booking fee?", "It adds to every lesson.", "No."), ("What happens to unused hours?", "You might move or pass early.", "Ask us; it's set out before you pay."),
         ("Do you know my test centre?", "Test-area practice helps.", "We plan around Kingstanding, Garretts Green, South Yardley, Kings Heath or Shirley."),
         ("Can I see my progress?", "You should know what's left.", "Topic ratings and a readiness score in the app."), ("Is there theory help?", "You need a theory pass first.", "700+ questions and 14 mock tests in the app."),
         ("Can I message my instructor?", "Changes happen.", "In the app."), ("Can you book my test?", "Since May 2026 only you can.", "We help you do it yourself."),
         ("Do you promise a pass?", "Nobody can.", "No, and we don't.")]), alt=True)],
}


# ───────────────────────── 18 service pages ─────────────────────────
def svc(f, crumb, title, desc, kw, hb, kp, intro, extra, faqs, src=SRC_SVC, areas=None):
    secs = [kpis(kp), sec("why", intro[0], intro[1], intro[2], cards(intro[3]))] + EXTRA.get(f, []) + [
            sec("prices", "Prices", "What it costs with DriveSQ", "Manual and automatic are the same price. No booking fee.", price_cards(), alt=True)] + extra
    secs.append(sec("areas", "Near you", "Across Birmingham", "", areas or chips([(area_page(a), AREAS[a]["name"]) for a in GRID] + [("driving-instructor-near-me-birmingham.html", "All 42 areas")]), alt=True))
    return page(f, crumb, title, desc, kw, hb, secs, faqs, src, pick=SERVICES, group="Lessons", label=crumb, protect="Birmingham")


def services():
    sh, ks = S["shirley"], S["kingstanding"]
    best_auto = max(BC, key=lambda k: S[k]["auto"])
    svc("automatic-driving-lessons-birmingham.html", "Automatic lessons", "Automatic Driving Lessons Birmingham | £35/hr",
        "Automatic driving lessons in Birmingham at £35/hr, the same price as manual. 10 hours £350. Automatic pass rates for every Birmingham test centre.",
        "automatic driving lessons birmingham, automatic driving instructor birmingham, automatic driving school birmingham, auto lessons birmingham",
        hero("Birmingham · automatic", "Automatic", "lessons.", "£35 an hour, the same as manual", [("bi-gear-wide", "No clutch"), ("bi-cash-coin", "£35/hr"), ("bi-phone", "Free app")], ("#why", "bi-info-circle", "Why automatic")),
        [("£35/hr", "same price as manual"), (fmt(S[best_auto]["auto"]), f"best automatic rate ({SHORT[best_auto]})"), (f"{sum(S[k]['auto_n'] for k in BC):,}", f"automatic tests in Birmingham, {Y}"), ("Free", "DriveSQ Portal app")],
        ("Automatic", "Automatic driving lessons in Birmingham", "No clutch and no gears, so you can concentrate on Birmingham's traffic: roundabouts, bus lanes and busy junctions.",
         [("bi-gear-wide", "Fewer things to learn", "No stalling and no clutch control on hills. Many learners are test-ready sooner."),
          ("bi-car-front", "Automatic licence", "Pass in an automatic and you can drive automatics, including electric cars. A manual needs another test."),
          ("bi-traffic-light", "City traffic", "Stop-start traffic on the A45, A34 and A38 is much easier without a clutch."),
          ("bi-lightning-charge", "Electric-ready", "Most new cars sold are automatic or electric.")]),
        [sec("rates", "DVSA data", "Automatic pass rates at Birmingham's test centres", "", rate_table("auto", "Automatic pass rate"))],
        [("How much are automatic driving lessons in Birmingham?", "£35 an hour for lessons of 2 hours or more, £40 for a single hour and £350 for 10 hours: the same price as manual."),
         ("Is it easier to pass in an automatic in Birmingham?", f"Not by DVSA's figures: automatic pass rates in {Y} were a little below overall rates at most Birmingham centres (for example Kingstanding {fmt(ks['auto'])} vs {fmt(ks['p'])}). Many learners still need fewer lessons."),
         ("Can I drive a manual if I pass in an automatic?", "No. An automatic licence covers automatic cars only.")],
        areas=grid_chips("auto"))

    plan = table(["Your experience", "Typical course", "Price at £35/hr", "Test fee"],
                 [("Complete beginner", "30–40 hours over 2–4 weeks (semi-intensive)", "£1,050–£1,400", f"£{FEE} / £{FEE_EVE}"),
                  ("Some lessons already", "20–30 hours over 1–2 weeks", "£700–£1,050", f"£{FEE} / £{FEE_EVE}"),
                  ("Nearly test-ready", "10–15 hours in the week before your test", "£350–£525", f"£{FEE} / £{FEE_EVE}")],
                 "A planning guide: your instructor sets the real number after an assessment drive. The test fee is paid to DVSA. Compare: PassMeFast advertises 10 hours from £565 and 40 hours from £1,780.")
    svc("intensive-driving-courses-birmingham.html", "Intensive courses", "Intensive Driving Courses Birmingham | £35/hr",
        "Intensive and semi-intensive driving courses in Birmingham at £35/hr with no premium, planned around your test date. Hours, prices and current waits.",
        "intensive driving course birmingham, crash course driving birmingham, fast pass birmingham, semi intensive driving lessons birmingham, one week driving course birmingham",
        hero("Birmingham · intensive", "Intensive", "courses.", "planned back from your test date", [("bi-speedometer", "Fast-track"), ("bi-cash-coin", "No premium"), ("bi-calendar-check", "Test-date planning")], ("#plan", "bi-table", "Hours and prices")),
        [("£35/hr", "no intensive premium"), (fmt(min(S[k]["med"] for k in BC), " wks"), f"shortest Birmingham median wait ({WMO})"), ("45 + 22", "DVSA average hours (lessons + practice)"), (fmt(sh["first"]), "best first-attempt rate (Shirley)")],
        ("Intensive", "Intensive and semi-intensive courses in Birmingham", "Lots of driving in a short time, planned around a test date. The hard part is the test date, not the lessons.",
         [("bi-calendar-check", "Start from the test date", "Book your test on GOV.UK first (only you can, since May 2026), then plan the hours back from it."),
          ("bi-speedometer", "Semi-intensive suits most", "2–3 hours a day, a few days a week. Whole days of driving are tiring."),
          ("bi-shield-check", "No guarantees", "Nobody can promise a pass or a test date."),
          ("bi-geo-alt", "Learn the test roads", "Hours around your centre (Kingstanding, Garretts Green, South Yardley, Kings Heath or Shirley) make the biggest difference.")]),
        [sec("plan", "Planning", "How many hours, and what it costs", "", plan), sec("waits", "Test dates", "Waits at Birmingham's centres", "", rate_table("first", "First-attempt pass rate"), alt=True)],
        [("How much is an intensive driving course in Birmingham?", "DriveSQ charges its normal £35 an hour, so 20 hours is £700 and 30 hours £1,050, plus the DVSA test fee. There's no intensive premium."),
         ("Can you guarantee a test date?", "No. Since 2026 only the learner can book their own test on GOV.UK. We plan your hours around the date you get."),
         ("Can I pass in a week?", "If you're already near test standard and have a test booked, a week of focused lessons can be enough. Beginners usually need 2–4 weeks semi-intensive.")],
        src=["data", "waits", "rules", "hours"], areas=grid_chips("int"))

    svc("female-driving-instructor-birmingham.html", "Female instructors", "Female Driving Instructor Birmingham | DriveSQ",
        "Ask for a female driving instructor in Birmingham: manual or automatic at £35/hr. Women's pass rates at every Birmingham test centre (DVSA).",
        "female driving instructor birmingham, lady driving instructor birmingham, female driving lessons birmingham, women driving instructor",
        hero("Birmingham · your choice", "Female", "instructor.", "just ask when you book", [("bi-person-heart", "Your choice"), ("bi-cash-coin", "£35/hr"), ("bi-phone", "Free app")], ("#why", "bi-info-circle", "How it works")),
        [("Ask", "for a female instructor when you book"), (fmt(sh["f"]), f"women's pass rate at Shirley {Y}"), (fmt(ks["f"]), "women at Kingstanding"), ("£35/hr", "same price")],
        ("Your choice", "A female driving instructor in Birmingham", "Tell us in the booking form or on WhatsApp. We confirm who's available for your postcode before you pay.",
         [("bi-person-heart", "Comfort matters", "Learning is easier when you're relaxed. Choosing your instructor is normal."),
          ("bi-chat-heart", "Same standards", "Every DriveSQ instructor is DVSA-approved (ADI) or a DVSA-licensed trainee (PDI); we tell you which."),
          ("bi-house", "Pick-up from home", "From home, college, university or work."),
          ("bi-phone", "Messages in the app", "Lesson changes and questions go through the DriveSQ Portal app, not a personal number.")]),
        [sec("rates", "DVSA data", "Women's pass rates at Birmingham's test centres", f"Great Britain: women {fmt(NF)}, men {fmt(NM)} in {Y}.", rate_table("f", "Women's pass rate"))],
        [("Can I choose a female driving instructor in Birmingham?", "Yes. Ask in the booking form or on WhatsApp, and we confirm a female instructor for your area before you pay."),
         ("Is it more expensive?", "No. It's the same £35 an hour.")],
        areas=grid_chips("fem"))

    svc("cheap-driving-lessons-birmingham.html", "Cheap lessons", "Cheap Driving Lessons Birmingham | 10 hrs £330",
        "Cheap driving lessons in Birmingham without cutting corners: first 10 hours £330 for new learners, £35/hr after, plus a free app with 700+ theory questions.",
        "cheap driving lessons birmingham, affordable driving lessons birmingham, driving lesson deals birmingham, cheapest driving instructor birmingham",
        hero("Birmingham · value", "Cheap", "lessons.", "low prices without hidden extras", [("bi-tag", "10 hrs £330"), ("bi-cash-coin", "£35/hr"), ("bi-phone", "Free app")], ("#why", "bi-info-circle", "The deal")),
        [("£330", "first 10 hours (£33/hr)"), ("£35/hr", "after that, 2 hrs+"), ("£0", "booking fee"), ("Free", "theory practice in the app")],
        ("Value", "Cheap driving lessons that stay cheap", "The cheapest course is the one that gets you to a pass in the fewest hours.",
         [("bi-tag", "New learner offer", "Your first 10 hours for £330, manual or automatic, paid in advance."),
          ("bi-clock", "Longer lessons", "2-hour lessons at £35 an hour cost less than single hours at £40."),
          ("bi-journal-check", "Free theory practice", "700+ questions and 14 mock tests in the app, instead of a paid theory app."),
          ("bi-exclamation-triangle", "Check the small print", "Some 'from' prices are intro offers, shorter lessons or need a big block.")]),
        [sec("compare", "Compare", "Published Birmingham prices", "", chips([("driving-lessons-cost-birmingham.html", "All published Birmingham prices"), ("birmingham-driving-schools-compared.html", "Schools compared")]))],
        [("What's the cheapest way to learn to drive in Birmingham?", "Block-book, take 2-hour lessons, pass your theory first (free practice in the app) and book your test when you're ready, so you don't pay for a retest."),
         ("How much are cheap driving lessons in Birmingham?", "Published prices we found ranged from about £22 to £40 an hour. DriveSQ's first 10 hours cost £330 for new learners (£33 an hour).")],
        src=["find", "fees", "app"])

    svc("block-booking-driving-lessons-birmingham.html", "Block booking", "Block Booking Driving Lessons Birmingham | DriveSQ",
        "Block-book driving lessons in Birmingham: 10 hours £350, first 10 hours £330 for new learners, £320 NHS staff and students. Track hours in the app.",
        "block booking driving lessons birmingham, driving lesson packages birmingham, 10 hour driving lessons birmingham, driving lesson bundles",
        hero("Birmingham · blocks", "Block", "booking.", "10 hours, tracked in the app", [("bi-box-seam", "10 hrs £350"), ("bi-tag", "£330 new learners"), ("bi-hourglass", "Hours tracker")], ("#why", "bi-info-circle", "How blocks work")),
        [("£350", "10 hours"), ("£330", "first 10, new learners"), ("£320", "NHS staff & students"), ("App", "hours done, booked and left")],
        ("Blocks", "How block booking works", "Pay for 10 hours up front and use them as weekly or semi-intensive lessons.",
         [("bi-box-seam", "10-hour blocks", f"£{PRICE['block']}, or £{PRICE['new']} for your first block as a new learner."),
          ("bi-hourglass-split", "Always know what's left", "The DriveSQ Portal app shows hours done, booked and left on your block."),
          ("bi-calendar-week", "Use them your way", "Weekly 2-hour lessons, or a few days a week before a test."),
          ("bi-heart-pulse", "NHS and students", f"£{PRICE['nhs']} for 10 hours.")]),
        [], [("Do you do block booking discounts in Birmingham?", "Yes: 10 hours for £350 (£35 an hour), £330 for new learners' first block and £320 for NHS staff and students."),
             ("How do I see how many hours I have left?", "In the DriveSQ Portal app: your block shows hours done, booked and left.")])

    svc("nervous-driver-lessons-birmingham.html", "Nervous drivers", "Nervous Driver Lessons Birmingham | DriveSQ",
        "Driving lessons for nervous and anxious learners in Birmingham: quiet roads first, a calm instructor, a breathing tool in the app and a test plan that fits you.",
        "nervous driver lessons birmingham, anxious driver lessons birmingham, driving anxiety birmingham, patient driving instructor birmingham",
        hero("Birmingham · calm", "Nervous", "drivers.", "start quiet, build up at your pace", [("bi-emoji-smile", "Patient"), ("bi-signpost", "Quiet roads first"), ("bi-wind", "Breathing tool")], ("#why", "bi-info-circle", "How we help")),
        [("Quiet", "estate roads to start"), ("2 hrs", "lessons, no rushing"), ("Free", "calm-breathing tool in the app"), ("You", "decide when to book a test")],
        ("Calm", "Lessons for nervous drivers", "Birmingham's traffic can be a lot. We build up slowly, from quiet roads to the city.",
         [("bi-signpost", "Quiet roads first", "Estates and quiet suburbs before the A38, A45 or the Middleway."),
          ("bi-chat-heart", "Talk it through", "Tell your instructor what worries you: roundabouts, buses, speed. Lessons are planned around it."),
          ("bi-wind", "Breathing tool", "The app's calm-breathing exercise before a lesson or test."),
          ("bi-graph-up", "See your progress", "Your instructor's ratings in the app show how far you've come.")]),
        [], [("I'm very nervous about driving in Birmingham. Can you help?", "Yes. We start on quiet roads, go at your pace and only move to busier roads when you're ready."),
             ("Can a nervous driver pass?", "Yes. Many anxious learners pass first time with a steady plan and enough practice on their test centre's roads.")])

    svc("refresher-driving-lessons-birmingham.html", "Refresher lessons", "Refresher Driving Lessons Birmingham | DriveSQ",
        "Refresher driving lessons in Birmingham for returning drivers and those who've passed but lost confidence: city driving, motorways and parking at £35/hr.",
        "refresher driving lessons birmingham, returning driver lessons birmingham, confidence driving lessons, post test lessons birmingham",
        hero("Birmingham · confidence", "Refresher", "lessons.", "for drivers who already have a licence", [("bi-arrow-repeat", "Back on the road"), ("bi-signpost-2", "Motorways"), ("bi-p-square", "Parking")], ("#why", "bi-info-circle", "What we cover")),
        [("£35/hr", "2 hrs or more"), ("Your car", "or our dual-control car"), ("M6 · M5 · M42", "motorway practice"), ("Free", "app access")],
        ("Refresher", "Refresher lessons in Birmingham", "Passed years ago, moved to Birmingham, or nervous since an incident? We start where you are.",
         [("bi-signpost-2", "Motorways", "The M6, M5, M42 and the A38(M), with an instructor beside you."),
          ("bi-building", "City centre", "The Middleway, one-way streets, tunnels and bus lanes."),
          ("bi-p-square", "Parking", "Bay, parallel and multi-storey parking."),
          ("bi-globe", "Overseas licences", "Help adjusting to UK roads before you exchange your licence or take a UK test.")]),
        [], [("Do you do refresher lessons in Birmingham?", "Yes, at £35 an hour for 2 hours or more, in our dual-control car."), ("Can you help with motorway driving?", "Yes, including the M6 around Spaghetti Junction, the M5 and the M42.")])

    svc("pass-plus-birmingham.html", "Pass Plus", "Pass Plus Birmingham | DriveSQ",
        "Pass Plus in Birmingham: six modules after your test (town, all weathers, rural, night, dual carriageways and motorways) with a DVSA-approved instructor.",
        "pass plus birmingham, pass plus course birmingham, pass plus instructor birmingham, after test lessons birmingham",
        hero("Birmingham · after your test", "Pass", "Plus.", "six modules, at least 6 hours", [("bi-award", "DVSA scheme"), ("bi-moon-stars", "Night driving"), ("bi-signpost-2", "Motorways")], ("#why", "bi-info-circle", "The modules")),
        [("6", "modules"), ("6 hrs", "minimum"), ("ADI", "Pass Plus-registered instructor"), ("Insurance", "some insurers give a discount")],
        ("Pass Plus", "Pass Plus in Birmingham", "A DVSA course for new drivers after the test. Some insurers offer a discount: check yours first.",
         [("bi-building", "Town", "Birmingham city centre and the Middleway."), ("bi-cloud-rain", "All weathers", "As the weather allows on the day."),
          ("bi-tree", "Rural roads", "Out towards the Lickey Hills or north Warwickshire lanes."), ("bi-moon-stars", "Night", "After dark, as conditions allow."),
          ("bi-sign-merge-left", "Dual carriageways", "The A38, A45 and A34."), ("bi-signpost-2", "Motorways", "The M6, M5 and M42.")]),
        [], [("How long is Pass Plus?", "At least 6 hours, covering six modules. There's no test at the end; your instructor assesses you."),
             ("Will Pass Plus cut my insurance in Birmingham?", "Some insurers give a discount. Check with yours before booking.")], src=["passplus", "find", "app"])

    svc("motorway-driving-lessons-birmingham.html", "Motorway lessons", "Motorway Driving Lessons Birmingham | M6, M5, M42",
        "Motorway driving lessons in Birmingham on the M6, M5, M42 and A38(M) with an approved instructor in a dual-control car. For learners and new drivers.",
        "motorway driving lessons birmingham, motorway lessons m6, learner motorway lessons birmingham, spaghetti junction lesson",
        hero("Birmingham · motorways", "Motorway", "lessons.", "M6, M5, M42, with an ADI", [("bi-signpost-2", "M6 · M5 · M42"), ("bi-person-check", "ADI only"), ("bi-car-front", "Dual control")], ("#why", "bi-info-circle", "How it works")),
        [("2018", "learners allowed on motorways"), ("ADI", "approved instructor only"), ("M6 J6", "Spaghetti Junction"), ("£35/hr", "2 hrs or more")],
        ("Motorways", "Motorway lessons in Birmingham", "Learners can drive on motorways with an approved driving instructor in a dual-control car (since June 2018).",
         [("bi-sign-merge-left", "Joining and leaving", "Slip roads, matching speed and merging."), ("bi-arrows-move", "Lane discipline", "Overtaking, returning left and planning exits."),
          ("bi-signpost-2", "Spaghetti Junction", "The M6 through junction 6, with lots of preparation first."), ("bi-exclamation-triangle", "Smart motorways", "Variable limits, red X signs and emergency areas.")]),
        [sec("guide", "Guide", "Read first", "", chips([("spaghetti-junction-learner-drivers.html", "Spaghetti Junction for learners")]))],
        [("Can learner drivers go on the motorway in Birmingham?", "Yes, with an approved driving instructor (ADI) in a dual-control car. Trainee instructors (PDIs) and family members can't take a learner on a motorway."),
         ("Which motorways do lessons use?", "Usually the M6, M5, M42 or the A38(M) Aston Expressway, depending on where you live.")], src=["motorway", "hc_mway", "app"])

    a17 = {k: S[k]["a17"] for k in BC}
    svc("driving-lessons-17-year-olds-birmingham.html", "17-year-olds", "Driving Lessons for 17 Year Olds Birmingham",
        "Driving lessons for 17-year-olds in Birmingham: start on your birthday, theory in the app, and 17-year-olds' pass rates at every Birmingham centre (DVSA).",
        "driving lessons 17 year olds birmingham, 17th birthday driving lessons, first driving lesson at 17 birmingham, young driver lessons birmingham",
        hero("Birmingham · age 17", "Driving at", "17.", "start on your birthday", [("bi-cake2", "From your birthday"), ("bi-journal-check", "Theory in the app"), ("bi-bar-chart", "Best pass rates")], ("#why", "bi-info-circle", "How to start")),
        [(fmt(max(a17.values())), f"17-year-olds at {SHORT[max(a17, key=a17.get)]}, {Y}"), ("16", "age you can apply for a provisional licence"), ("£34", "provisional licence online"), ("Free", "theory practice in the app")],
        ("Age 17", "Learning to drive at 17", "Apply for your provisional licence from 15 years 9 months; you can drive a car from 17.",
         [("bi-card-text", "Provisional licence", "£34 online on GOV.UK. Apply before your birthday so it's ready."), ("bi-journal-check", "Theory first", "Start practising in the app straight away."),
          ("bi-calendar-heart", "Birthday lesson", "Book your first lesson for your 17th birthday."), ("bi-backpack", "Around school or college", "After-school and weekend lessons.")]),
        [sec("rates", "DVSA data", "17-year-olds' pass rates in Birmingham", "", table(["Centre", f"Age 17, {Y}", "All ages"], [(clink(k), fmt(S[k]["a17"]), fmt(S[k]["p"])) for k in BC])),
         sec("more", "Data", "Every age", "", chips([("birmingham-driving-test-pass-rate-by-age.html", "Pass rate by age in Birmingham")]), alt=True)],
        [("Can I start driving lessons on my 17th birthday?", "Yes, if your provisional licence has arrived. Apply from 15 years 9 months."),
         ("Do 17-year-olds pass more in Birmingham?", f"Yes: in {Y}, 17-year-olds had the highest pass rate of any age at every Birmingham centre (DVSA).")], src=["prov", "prov2", "data", "app"])

    svc("driving-lessons-students-birmingham.html", "Students", "Driving Lessons for Students Birmingham | £320",
        "Student driving lessons in Birmingham: 10 hours £320, pick-up from campus or halls at UoB, Aston, BCU, UCB and Newman, plus the free theory app.",
        "student driving lessons birmingham, university driving lessons birmingham, driving lessons selly oak students, aston university driving lessons, bcu driving lessons",
        hero("Birmingham · students", "Student", "lessons.", "10 hours for £320", [("bi-mortarboard", "£320 / 10 hrs"), ("bi-geo-alt", "Campus pick-up"), ("bi-phone", "Free app")], ("#why", "bi-info-circle", "How it works")),
        [("£320", "10 hours for students"), ("5", "universities in Birmingham"), ("Campus", "or halls pick-up"), ("Free", "theory app")],
        ("Students", "Driving lessons for Birmingham students", "Around lectures, from your campus or halls.",
         [("bi-building", "University of Birmingham", "Edgbaston and Selly Oak: lessons from campus or Selly Oak halls."),
          ("bi-building", "Aston University and BCU", "City centre campuses; we start you outside the Clean Air Zone traffic."),
          ("bi-building", "UCB and Newman", "University College Birmingham (city centre) and Newman University (Bartley Green)."),
          ("bi-calendar-week", "Term-time plan", "Weekly lessons in term, semi-intensive in the holidays.")]),
        [sec("near", "Areas", "Student areas", "", chips([(area_page(a), AREAS[a]["name"]) for a in ("selly-oak", "edgbaston", "harborne", "birmingham-city-centre", "jewellery-quarter", "bartley-green")]))],
        [("Do you offer student driving lessons in Birmingham?", "Yes: 10 hours for £320 for students (can't be combined with the new learner offer)."),
         ("Can you pick me up from university?", "Yes, from campus, halls or home, wherever your instructor covers.")])

    svc("driving-lessons-nhs-staff-birmingham.html", "NHS staff", "Driving Lessons for NHS Staff Birmingham | £320",
        "NHS staff driving lessons in Birmingham: 10 hours £320, lessons around shifts at the QE, Heartlands, Good Hope and other hospitals.",
        "nhs driving lessons birmingham, nhs discount driving lessons, driving lessons for nurses birmingham, qe hospital driving lessons",
        hero("Birmingham · NHS", "NHS staff", "lessons.", "10 hours for £320, around your shifts", [("bi-heart-pulse", "£320 / 10 hrs"), ("bi-clock", "Around shifts"), ("bi-phone", "Free app")], ("#why", "bi-info-circle", "How it works")),
        [("£320", "10 hours for NHS staff"), ("Shifts", "early, late and weekend lessons"), ("Pick-up", "from home or work"), ("Free", "app")],
        ("NHS", "Lessons around NHS shifts", "Show your NHS ID when you book.",
         [("bi-hospital", "Queen Elizabeth Hospital", "Edgbaston and Selly Oak."), ("bi-hospital", "Heartlands Hospital", "Bordesley Green East."),
          ("bi-hospital", "Good Hope Hospital", "Sutton Coldfield."), ("bi-calendar-week", "Rota-friendly", "Book lessons in the app around your rota.")]),
        [], [("Do you give NHS staff a discount in Birmingham?", "Yes: 10 hours for £320. Show your NHS ID when you book.")])

    day = table(["Month", "Sunrise", "Sunset", "Daylight"], [(m, r, s, f"{h:.1f} h") for m, r, s, h in DAY], "Calculated for the 15th of each month in the south-east of Birmingham (Solihull, about 10 km away; times differ by under a minute). UK clock time.")
    svc("evening-weekend-driving-lessons-birmingham.html", "Evening & weekend", "Evening & Weekend Driving Lessons Birmingham",
        "Evening and weekend driving lessons in Birmingham around work, school or college, with sunrise and sunset times for planning practice in the dark.",
        "evening driving lessons birmingham, weekend driving lessons birmingham, saturday driving lessons birmingham, sunday driving lessons birmingham",
        hero("Birmingham · flexible", "Evening &", "weekend.", "lessons that fit around work", [("bi-moon-stars", "Evenings"), ("bi-calendar-week", "Weekends"), ("bi-phone", "Book in the app")], ("#why", "bi-info-circle", "When we teach")),
        [("Evenings", "after work or college"), ("Weekends", "Saturday and Sunday"), (f"£{FEE_EVE}", "evening/weekend test fee (DVSA)"), ("App", "request a time")],
        ("Flexible", "Evening and weekend lessons", "Ask in the booking form; we match you with an instructor whose diary fits.",
         [("bi-moon-stars", "Dark-evening practice", "Winter evenings are good practice for night driving."), ("bi-calendar-week", "Weekends", "Quieter roads for early lessons."),
          ("bi-phone", "Request in the app", "Tap a free time in the calendar."), ("bi-cash", "Test fees", f"Tests cost £{FEE_EVE} on evenings and weekends, £{FEE} on weekdays.")]),
        [sec("daylight", "Daylight", "Sunrise and sunset in Birmingham", "", day)],
        [("Do you do weekend driving lessons in Birmingham?", "Yes, where your instructor's diary allows. Ask in the booking form."),
         ("Is the driving test more expensive at weekends?", f"Yes: £{FEE_EVE} on evenings, weekends and bank holidays, £{FEE} on weekdays (GOV.UK).")], src=["fees", "find", "app"])

    svc("driving-instructor-near-me-birmingham.html", "Instructor near me", "Driving Instructor Near Me Birmingham | DriveSQ",
        "Find a driving instructor near you in Birmingham: send your postcode and we confirm a DVSA-approved instructor for your area before you pay.",
        "driving instructor near me, driving lessons near me birmingham, local driving instructor birmingham, driving school near me",
        hero("Birmingham · near you", "Instructor", "near me.", "send your postcode, we match you", [("bi-geo-alt", "By postcode"), ("bi-patch-check", "DVSA-approved"), ("bi-phone", "Free app")], ("#areas", "bi-geo", "Find your area")),
        [("42", "Birmingham neighbourhood guides"), ("Postcode", "matching"), ("£35/hr", "2 hrs+"), ("Free", "app")],
        ("Near you", "A local instructor, matched by postcode", "Our system matches learners to instructors by the postcodes they cover.",
         [("bi-geo-alt", "Send your postcode", "In the form or on WhatsApp."), ("bi-check2-circle", "We confirm first", "We confirm an instructor before you pay anything."),
          ("bi-house", "Pick-up from home", "Or college, university or work."), ("bi-patch-check", "Check the badge", "Green badge (ADI) or pink badge (trainee PDI); we tell you which.")]),
        [], [("How do I find a driving instructor near me in Birmingham?", "Send your postcode. We confirm an instructor who covers your area before you pay, or tell you straight away if we can't."),
             ("How do I check an instructor is approved?", "Approved instructors display a green DVSA badge in the windscreen; trainees display a pink one.")])

    svc("first-driving-lesson-birmingham.html", "First lesson", "Your First Driving Lesson in Birmingham | DriveSQ",
        "What happens on your first driving lesson in Birmingham: what to bring, where we start, what you'll learn in 2 hours and how the app tracks it.",
        "first driving lesson birmingham, what happens on first driving lesson, first driving lesson tips, beginner driving lessons birmingham",
        hero("Birmingham · day one", "Your first", "lesson.", "what to expect, step by step", [("bi-card-text", "Bring your licence"), ("bi-signpost", "Quiet roads"), ("bi-phone", "Tracked in the app")], ("#why", "bi-info-circle", "What happens")),
        [("2 hrs", "recommended first lesson"), ("Licence", "your provisional photocard"), ("Quiet", "roads to start"), ("App", "your progress from day one")],
        ("Day one", "What happens on your first lesson", "",
         [("bi-card-text", "Licence check", "Bring your provisional photocard licence. You also need to read a number plate from 20 metres."),
          ("bi-gear", "Cockpit drill", "Seat, mirrors, controls, then moving off and stopping on a quiet road."),
          ("bi-signpost", "Quiet roads", "Estates near home before main roads."), ("bi-graph-up", "Your first ratings", "Your instructor rates the topics you covered in the app.")]),
        [], [("What should I bring to my first driving lesson?", "Your provisional photocard licence, comfortable flat shoes and glasses or lenses if you need them."),
             ("Will I drive on a main road on my first lesson?", "Usually not. Most first lessons stay on quiet roads.")])

    svc("mock-driving-test-birmingham.html", "Mock test", "Mock Driving Test Birmingham | DriveSQ",
        "A mock driving test in Birmingham on the roads around your test centre: a full test drive, marked like DVSA, with a debrief and a plan.",
        "mock driving test birmingham, practice driving test birmingham, mock test kingstanding, mock test garretts green",
        hero("Birmingham · practice", "Mock", "test.", "marked like the real thing", [("bi-clipboard-check", "DVSA-style marking"), ("bi-geo-alt", "Your centre's roads"), ("bi-chat", "Debrief")], ("#why", "bi-info-circle", "How it works")),
        [("35 min", "of driving, like the real test"), ("5", "Birmingham centres"), ("DVSA", "style marking"), ("App", "results logged")],
        ("Mock test", "A mock test on your centre's roads", "",
         [("bi-geo-alt", "Your centre", "Kingstanding, Garretts Green, South Yardley, Kings Heath or Shirley."), ("bi-clipboard-check", "Marked properly", "Driving faults, serious and dangerous faults, as DVSA marks them."),
          ("bi-signpost-split", "Independent driving", "Following a sat nav or signs for about 20 minutes."), ("bi-chat", "Debrief", "What to fix before your real test.")]),
        [sec("centres", "Centres", "Birmingham's test centres", "", centres_table(), alt=True)],
        [("Do you do mock driving tests in Birmingham?", "Yes, as part of your lessons, on the roads around your test centre."),
         ("How many mock tests should I do?", "At least one full mock test before your real test, and more if you're picking up serious faults.")], src=["data", "test_what", "app"])

    svc("driving-lessons-mature-learners-birmingham.html", "Mature learners", "Driving Lessons for Adults Birmingham | DriveSQ",
        "Driving lessons for adult and mature learners in Birmingham: patient instructors, 2-hour lessons around work and family, and DVSA pass rates by age.",
        "adult driving lessons birmingham, mature learner driver birmingham, driving lessons over 30 birmingham, older learner driver",
        hero("Birmingham · adults", "Adult", "learners.", "it's never too late", [("bi-person", "Any age"), ("bi-clock", "Around work"), ("bi-phone", "Free app")], ("#why", "bi-info-circle", "How we help")),
        [("Any age", "no upper limit"), ("2 hrs", "lessons around work"), ("Patient", "instructors"), ("Free", "app")],
        ("Adults", "Learning to drive as an adult", "Plenty of Birmingham learners start in their 20s, 30s or later.",
         [("bi-briefcase", "Around work", "Evening, early and weekend lessons."), ("bi-gear-wide", "Automatic option", "Same price, fewer things to learn."),
          ("bi-graph-up", "Clear progress", "Ratings in the app show exactly what's left."), ("bi-emoji-smile", "No judgement", "Lots of adults are nervous at first.")]),
        [sec("ages", "Data", "Pass rates by age", "", chips([("birmingham-driving-test-pass-rate-by-age.html", "Pass rate by age in Birmingham")]))],
        [("Am I too old to learn to drive?", "No. There's no upper age limit."), ("Is automatic better for adults?", "Many adults choose automatic; it's the same price with DriveSQ.")])

    svc("best-driving-school-birmingham.html", "Best driving school", "Best Driving School in Birmingham? | DriveSQ",
        "How to choose the best driving school in Birmingham: what to check, how schools compare, and what DriveSQ offers (£35/hr, free app, DVSA data).",
        "best driving school birmingham, top driving school birmingham, good driving instructor birmingham, driving school reviews birmingham",
        hero("Birmingham · choosing", "Best driving", "school?", "what to check before you book", [("bi-check2-square", "Checklist"), ("bi-table", "Compared"), ("bi-phone", "Free app")], ("#why", "bi-info-circle", "The checklist")),
        [("6", "things to check"), (f"{len(SERVICES)}", "lesson types"), ("Free", "own app"), ("£35/hr", "one price")],
        ("Choosing", "What makes a good Birmingham driving school", "",
         [("bi-patch-check", "Qualified instructors", "ADI or PDI, and you're told which."), ("bi-cash-stack", "Clear prices", "No booking fee and the same price for automatic."),
          ("bi-geo-alt", "Knows your centre", "Lessons around your test centre's roads."), ("bi-phone", "Support between lessons", "Progress, theory and messages in one app.")]),
        [sec("compare", "Compared", "See how schools compare", "", chips([("birmingham-driving-schools-compared.html", "Birmingham schools compared"), ("driving-lessons-cost-birmingham.html", "What lessons cost")]))],
        [("Which is the best driving school in Birmingham?", "The best one for you covers your area, has qualified instructors, clear prices and support between lessons. Compare a few using our checklist."),
         ("Does DriveSQ claim to be the best?", "We don't make 'best' or pass-rate claims. We publish our prices, our app and DVSA data so you can judge for yourself.")])


# ───────────────────────── 42 area pages ─────────────────────────
KIND = {
    "city": ("City-centre driving", "One-way systems, bus lanes, trams, tunnels, the Middleway and the Clean Air Zone. We plan city lessons for quieter times."),
    "inner": ("Inner-city streets", "Busy high streets, parked cars on both sides, bus routes and lots of pedestrians: the skills are planning ahead, meeting traffic and patience."),
    "suburb": ("Suburban roads", "Main roads into the city, big roundabouts, residential streets and 20 mph zones: a good mix of everything the test uses."),
    "outer": ("Estates and dual carriageways", "Quieter estate roads for first lessons, then dual carriageways and big roundabouts as you progress."),
    "town": ("A town of its own", "Fast dual carriageways (the A38 and A5127), big roundabouts, Sutton Park's edges and a busy town centre."),
}


def sector_table(a, rate=None, label=None):
    rows = []
    for sc, n, k, d in a["sector_table"]:
        r = [sc, f"{n:,}", clink(k, SHORT[k]), f"{d} mi"]
        if rate: r.append(fmt(S[k][rate]))
        rows.append(r)
    return table(["Postcode sector", "Postcodes", "Nearest test centre", "Distance"] + ([label] if rate else []), rows,
                 "Sector centres from OS Code-Point Open; straight-line distance to the nearest Birmingham test centre.")


def story(a):
    by = sorted(BC, key=lambda k: a["centres"][k]); k0, k1 = by[0], by[1]; s0, s1 = S[k0], S[k1]
    cmp = "above" if s0["p"] > NP else "below"
    quicker = k0 if (s0["med"] or 99) <= (s1["med"] or 99) else k1
    w = "ward" if len(a["wards"]) == 1 else "wards"
    pl = [x for x in a["places"] if not re.search(r"\b(Road|Lane|Street|Way)$", x)]
    places = f" Named places in or near it (OS Open Names): {', '.join(pl[:6])}." if pl else ""
    return (f"<p>{e(a['name'])} is made up of the {', '.join(a['wards'])} {w}: {a['postcodes']:,} postcodes and {len(a['streets']):,} named roads in OS data.{e(places)} "
            f"The nearest driving test centre is {e(s0['name'])} ({a['centres'][k0]} miles), then {e(s1['name'])} ({a['centres'][k1]} miles). "
            f"{e(s0['short'])}'s {Y} pass rate of {fmt(s0['p'])} was {cmp} the Great Britain average of {fmt(NP)}, and in {WMO} the shorter wait of the two was at {e(SHORT[quicker])} "
            f"({fmt(S[quicker]['med'], ' weeks')}).</p>")


def streets_block(a, sl=slice(None), title=None):
    st = a["streets"][sl]
    if not st: return ""
    title = title or f"All {len(st):,} named roads in {a['name']} (OS Open Names)"
    return (f'<details class="mt-3"><summary style="cursor:pointer;font-weight:600">{e(title)}</summary>'
            f'<p class="sol-note mt-2" style="columns:2 180px">{e(", ".join(st))}.</p></details>')


def local(a):
    k0 = nearest(a["slug"], 1)[0]
    extra = [("bi-train-front", "Stations", ", ".join(a["stations"]) + ".")] if a["stations"] else []
    pl = [x for x in a["places"] if not re.search(r"\b(Road|Lane|Street|Way)$", x)]
    extra += [("bi-houses", "Named places in or near it", ", ".join(pl[:12]) + ".")] if pl else []
    return [sec("local", "Local knowledge", f"Learning to drive in {e(a['name'])}", KIND[a["kind"]][1],
                story(a) + cards([("bi-signpost-split", "Main roads you'll practise", ", ".join(a["roads"]) + "."),
                                  ("bi-geo-alt", "Landmarks and meeting points", ", ".join(a["landmarks"]) + "."),
                                  ("bi-mailbox", "Postcode districts", f"{', '.join(a['districts'])}."),
                                  ("bi-map", "Wards", f"{', '.join(a['wards'])}. Nearest test centre: {S[k0]['short']}, {a['centres'][k0]} miles.")] + extra)
                + streets_block(a)),
            sec("centres", "Test centres", f"Test centres from {e(a['name'])}", "Straight-line distance from the middle of the area (OS Code-Point Open) and each centre's DVSA figures.",
                centres_table(sorted(BC, key=lambda k: a["centres"][k]), a["centres"]), alt=True),
            sec("sectors", "Postcode by postcode", f"Nearest test centre for each {e(a['name'])} postcode sector", "", sector_table(a))]


def adesc(n, a):
    for d in (f"Driving lessons in {n}, Birmingham ({', '.join(a['districts'][:3])}): £35/hr, local roads, the nearest test centres and DVSA pass rates. Free app.",
              f"Driving lessons in {n}, Birmingham ({', '.join(a['districts'][:2])}): £35/hr, local roads, nearest test centres and DVSA pass rates.",
              f"Driving lessons in {n}, Birmingham: £35/hr, local roads, the nearest test centres and DVSA pass rates."):
        if len(d) <= 160: return d
    raise ValueError(n)


def title_name(a, pattern, alt):
    t = pattern.format(n=a["name"])
    if len(t) <= 60: return t
    t = alt.format(n=a["name"])
    return t if len(t) <= 60 else alt.format(n=a["name"].split(" & ")[0].split(",")[0])


PLACES_BY_AREA = {}
for _q in sorted(json.load(open(os.path.join(HERE, "_data/birmingham_places.json"), encoding="utf-8"))["places"], key=lambda q: q["name"]):
    PLACES_BY_AREA.setdefault(_q["area"], []).append(_q)


def area(slug):
    a = AREAS[slug]; f = area_page(slug); n = a["name"]; k0 = nearest(slug, 1)[0]; s0 = S[k0]
    svc_links = [(gfile(x, slug), f"{SVC[x]['short']} in {n}") for x in SVC if slug in GRID] + SERVICES[:12]
    secs = [kpis([(f"{a['centres'][k0]} mi", f"to {s0['short']} test centre"), (fmt(s0["p"]), f"{s0['short']} pass rate {Y}"), (fmt(s0["med"], " wks"), f"median wait ({WMO})"), ("£35/hr", "manual or automatic")])] + local(a) + [
        RDS.rsec(f"a|{slug}", n, alt=True),
        sec("prices", "Prices", f"Driving lesson prices in {e(n)}", "", price_cards()),
        sec("services", "Lessons", f"Lessons in {e(n)}", "", chips(svc_links), alt=True),
        sec("nearby", "Nearby", "Neighbouring areas and postcode districts", "", chips([(area_page(x), AREAS[x]["name"]) for x in neighbours(slug)]
            + [(f"driving-lessons-{d.lower()}.html", f"{d} driving lessons") for d in a["districts"] if d not in ("B43", "B62", "B99")] + [(RDS.ROADF, "Birmingham roads for learners")]) + RDS.sister(slug, n)),
        *([sec("places", "Places", f"Every part of {e(n)} we cover", f"{len(PLACES_BY_AREA[slug])} more named places, each with its own page", chips([(area_page(q["slug"]), q["name"]) for q in PLACES_BY_AREA[slug]]), alt=True)] if PLACES_BY_AREA.get(slug) else []),
        passes_sec(4, sum(map(ord, slug)) % len(PASSES), where=n)]
    faqs = [(f"How much are driving lessons in {n}?", "£35 an hour for lessons of 2 hours or more, £40 for a single hour and £350 for 10 hours, manual or automatic. New learners get their first 10 hours for £330."),
            (f"Which driving test centre is nearest to {n}?", f"{s0['name']}, about {a['centres'][k0]} miles away in a straight line. Its pass rate was {fmt(s0['p'])} in {Y} (DVSA)."),
            (f"Do you cover {', '.join(a['districts'][:3])} postcodes?", "Send your postcode in the form. We confirm an instructor for your street before you pay, or tell you straight away if we can't."),
            (f"Do you do automatic lessons in {n}?", "Yes, at the same price as manual."),
            RDS.rfaq(f"a|{slug}", n),
            ("Is there an app?", "Yes: the DriveSQ Portal app is free with lessons, on the App Store and in any browser."),
            (f"Can I have a female driving instructor in {n}?", "Yes, ask in the form or on WhatsApp. We confirm a female instructor for your postcode before you pay; the price is the same.")] + local_faqs(n, k0, a["roads"][0] if a["roads"] else None)
    page(f, n, title_name(a, "Driving Lessons {n} | £35/hr | DriveSQ", "Driving Lessons {n} | DriveSQ"),
         adesc(n, a),
         f"driving lessons {n.lower()}, driving instructor {n.lower()}, driving school {n.lower()}, automatic driving lessons {n.lower()}, {' '.join(a['districts'][:3]).lower()} driving lessons",
         hero(f"Birmingham · {', '.join(a['districts'][:2])}", "Driving lessons", f"{e(n)}.", "£35 an hour, local instructors, free app", [("bi-geo-alt", ", ".join(a["districts"][:3])), ("bi-cash-coin", "£35/hr"), ("bi-phone", "Free app")], ("#local", "bi-signpost-split", "Local roads")),
         secs, faqs, ["data", "waits", "os", "roads", "app"], pick=[(area_page(x), AREAS[x]["name"]) for x in neighbours(slug, 10)], group="Neighbourhoods", label=n, protect=n)


# ───────────────────────── 36 service x area pages ─────────────────────────
INTRO = {
    "auto": lambda n: [("bi-gear-wide", "No clutch", f"Concentrate on {n}'s junctions and traffic instead of gears."), ("bi-cash-coin", "Same price", "£35 an hour, the same as manual."),
                       ("bi-car-front", "Automatic licence", "Covers automatic and electric cars."), ("bi-phone", "Track it", "Every lesson and topic in the DriveSQ Portal app.")],
    "int": lambda n: [("bi-calendar-check", "Plan from the test date", "Book your test on GOV.UK, then plan the hours back from it."), ("bi-speedometer", "Semi-intensive", "2–3 hours a day, a few days a week."),
                      ("bi-cash-coin", "No premium", "£35 an hour: 20 hours is £700."), ("bi-geo-alt", "Local roads", f"Pick-ups in {n} and practice on your centre's roads.")],
    "fem": lambda n: [("bi-person-heart", "Just ask", "Request a female instructor in the form or on WhatsApp."), ("bi-check2-circle", "Confirmed first", f"We confirm who's available in {n} before you pay."),
                      ("bi-cash-coin", "Same price", "£35 an hour, manual or automatic."), ("bi-chat-dots", "Messages in the app", "Lesson changes through the app, not a personal number.")],
    "man": lambda n: [("bi-key", "One licence, both cars", "Pass in a manual and you can drive automatics too."), ("bi-gear", "Clutch and gears", f"Clutch control, gear changes and hill starts on {n}'s own roads."),
                      ("bi-cash-coin", "Same price", "£35 an hour, the same as automatic."), ("bi-graph-up", "Rated in the app", "Clutch, gears and hill starts are rated after every lesson.")],
}


def grid(x, slug):
    a = AREAS[slug]; n = a["name"]; sv = SVC[x]; f = gfile(x, slug); k0 = nearest(slug, 1)[0]; s0 = S[k0]
    rate = sv["rate"]
    t = table(["Test centre", "Distance", sv["rlabel"], f"Overall {Y}"], [(clink(k), f"{a['centres'][k]} mi", fmt(S[k][rate]), fmt(S[k]["p"])) for k in sorted(BC, key=lambda k: a["centres"][k])], "Source: DVSA via GOV.UK, April 2025 to March 2026. Distances: OS Code-Point Open, straight line." + (" Manual rates are worked out from DVSA figures: all tests minus automatic tests." if x == "man" else ""))
    secs = [kpis([("£35/hr", "manual or automatic"), (fmt(s0[rate]), f"{sv['rlabel'].lower()} at {s0['short']}"), (f"{a['centres'][k0]} mi", f"to {s0['short']}"), ("Free", "DriveSQ Portal app")]),
            sec("why", sv["short"], f"{sv['short']} in {e(n)}", "", cards(INTRO[x](n))),
            sec("rates", "DVSA data", f"{sv['rlabel']}s near {e(n)}", "", t, alt=True),
            sec("local", "Pick-ups", f"Where we pick up in {e(n)}", KIND[a["kind"]][1],
                story(a) + cards([("bi-signpost-split", "Main roads", ", ".join(a["roads"]) + "."), ("bi-geo-alt", "Meeting points", ", ".join(a["landmarks"] + a["stations"][:3]) + ".")])
                + streets_block(a, slice({"auto": 0, "int": 1, "fem": 2, "man": 1}[x], None, 3 if x != "man" else 2), f"Some of the streets we cover in {n}")),
            sec("sectors", "By postcode", f"{sv['rlabel']} at the nearest centre to each {e(n)} sector", "", sector_table(a, rate, sv["rlabel"]), alt=True)] + [
            sec("other", "More", f"More for {e(n)}", "", chips([(HUBS[x], f"{sv['short']} across Birmingham"), (area_page(slug), f"Driving lessons in {n}")]), alt=True)]
    word = {"auto": "Automatic Driving Lessons {n}", "int": "Intensive Driving Course {n}", "fem": "Female Driving Instructor {n}", "man": "Manual Driving Lessons {n}"}[x]
    title = title_name(a, word + " | DriveSQ", word)
    desc = {"auto": f"Automatic driving lessons in {n}, Birmingham at £35/hr, the same as manual. Automatic pass rates at the nearest test centres and local roads.",
            "int": f"Intensive and semi-intensive driving courses in {n}, Birmingham at £35/hr with no premium. First-time pass rates and waits at nearby centres.",
            "fem": f"A female driving instructor in {n}, Birmingham: ask when you book, £35/hr. Women's pass rates at the nearest test centres and local roads.",
            "man": f"Manual driving lessons in {n}, Birmingham at £35/hr: one licence for manual and automatic. Manual pass rates at the nearest test centres."}[x]
    if len(desc) > 160: desc = desc.replace(", Birmingham", "")
    if len(desc) > 160: desc = desc.replace(" and local roads", "")
    faqs = {"auto": [(f"How much are automatic driving lessons in {n}?", "£35 an hour for 2 hours or more, £40 single, 10 hours £350: the same as manual."),
                     (f"Where do {n} learners take an automatic test?", f"The nearest centre is {s0['name']} ({a['centres'][k0]} miles). Its automatic pass rate was {fmt(s0['auto'])} in {Y}.")],
            "int": [(f"How much is an intensive course in {n}?", "£35 an hour with no premium: 20 hours £700, 30 hours £1,050, plus the DVSA test fee."),
                    (f"How long is the test wait near {n}?", f"{s0['short']}'s median wait was {fmt(s0['med'], ' weeks')} in {WMO} (DVSA).")],
            "fem": [(f"Can I get a female driving instructor in {n}?", "Ask in the booking form or on WhatsApp. We confirm a female instructor for your postcode before you pay."),
                    ("Does it cost more?", "No. It's the same £35 an hour.")],
            "man": [(f"How much are manual driving lessons in {n}?", "£35 an hour for 2 hours or more, £40 single, 10 hours £350: the same as automatic. New learners get their first 10 hours for £330."),
                    (f"What is the manual pass rate near {n}?", f"About {fmt(s0['manual'])} at {s0['name']} in {Y}, against {fmt(s0['auto'])} for automatic tests. The manual figure is worked out from DVSA data (all tests minus automatic tests)."),
                    ("Can I drive an automatic with a manual licence?", "Yes. A manual licence covers both. An automatic licence covers automatics only.")]}[x] + [local_faqs(n, k0, a["roads"][0] if a["roads"] else None)[0 if x != "int" else -1]]
    page(f, f"{sv['short']} in {n}", title, desc,
         f"{sv['slug'].replace('-', ' ')} {n.lower()}, {sv['short'].lower()} {n.lower()} birmingham, driving lessons {n.lower()}",
         hero(f"{n} · {sv['short'].lower()}", sv["short"].split()[0], f"{e(n)}.", f"{sv['short'].lower()} in {e(n)}, £35/hr", [("bi-geo-alt", ", ".join(a["districts"][:2])), ("bi-cash-coin", "£35/hr"), ("bi-phone", "Free app")], ("#why", "bi-info-circle", "How it works")),
         secs, faqs, ["data", "os", "app"], pick=[(gfile(x, g), AREAS[g]["name"]) for g in GRID], group=sv["group"], label=f"{sv['short']} in {n}", protect=n)


def build():
    services()
    for slug in AREAS: area(slug)
    for x in SVC:
        for slug in GRID: grid(x, slug)
