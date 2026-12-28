#!/usr/bin/env python3
"""DriveSQ Birmingham, phase 1 (plan: docs/birmingham-seo-plan.md): about 113 pages.
  core: landing, hub, schools compared, the app page, lesson costs
  data: Kingstanding centre, all centres, easiest centre, waits, pass rate by age, best month, cancellations, first time, Sutton Coldfield, theory
  roads: Spaghetti Junction, Clean Air Zone
  generate_birmingham_local.py: 18 service pages, 42 area pages, 36 service x area pages
Every figure is DVSA / GOV.UK / OS data, cited on the page. Prices are DriveSQ's published prices.
Run: python3 generate_birmingham.py"""
import os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from generate_birmingham_base import *          # noqa: F401,F403
import generate_birmingham_base as Bb
import generate_birmingham_local as LOC
import generate_birmingham_deep as DEEP
import generate_birmingham_portal as PORT
import generate_birmingham_instructors as INS
import generate_birmingham_places as PLACES
import generate_birmingham_services2 as SV2
import generate_birmingham_guides as GD
import generate_birmingham_roads as RDS

CHECKED = "13–14 December 2026"
# what each school's own Birmingham pages show in search results (name, url, type, what the page shows, price shown, own app)
SCHOOLS = [
    ("Rated Driving", "https://www.rateddriving.com/female-driving-instructors/west-midlands/birmingham/", "Matching service", "Service × area pages: lessons, instructors, female instructors and intensive courses for Birmingham districts", "From £35/hr", "Not advertised"),
    ("driveJohnson's", "https://www.drivejohnsons.co.uk/learners/areas-we-cover/birmingham/", "National school", "A page per area (Edgbaston, Selly Oak, Small Heath, Erdington, Kingstanding, Sutton Coldfield); quotes its own 92–93% first-time pass figure", "Shown after you enter a postcode", "Not advertised"),
    ("Bill Plant", "https://www.billplant.co.uk/driving-lessons/birmingham/", "National franchise", "Area pages (Harborne, Kings Heath, Acocks Green, Erdington, Sutton Coldfield); each instructor sets their own price", "From £35 an hour", "Not advertised"),
    ("PassMeFast", "https://passmefast.co.uk/areas/west-midlands/birmingham/driving-lessons-birmingham", "Intensive course broker", "Birmingham and area pages; intensive and semi-intensive courses", "10 hours from £565 · 40 hours from £1,780", "Not advertised"),
    ("LDC", "https://learnerdriving.com/driving-lessons/birmingham", "Franchise", "Birmingham hub and a B postcode page; lessons and intensive courses", "Not shown in results", "LDC skills app"),
    ("My Four Wheels", "https://myfourwheels.co.uk/locations/birmingham", "National school", "Location pages (Birmingham, Selly Oak, Kings Norton) and a mock-test page", "From £28 a lesson · 10 lessons £260", "Theory software"),
    ("The AA Driving School", "https://www.theaa.com/driving-school/locations/location/birmingham", "National school", "City and Sutton Coldfield pages; lists centre pass rates (some out of date)", "Intro offers", "Not advertised"),
    ("BSM", "https://bsm.co.uk/locations/sutton-coldfield", "National school", "Sutton Coldfield location page", "Intro offers", "Not advertised"),
    ("Just Pass", "https://justpass.co.uk/?p=76211", "Regional school", "Female automatic and manual instructors; intensive courses", "Not shown in results", "Not advertised"),
    ("RSM Driving School", "https://ie.trustpilot.com/review/rsm-drivingschool.co.uk", "Regional school (B10)", "About 900 Trustpilot reviews, rated 4.9", "£35/hr", "Not advertised"),
    ("Aceway Driving School", "https://business.google.com/v/aceway-driving-school/017296265789358858471/0b2f/_", "Independent", "Manual and automatic in Birmingham, Dudley and Walsall; says 20+ years", "2 hrs £60 manual · £62 automatic", "None"),
    ("1Driving.co.uk", "https://www.trustpilot.com/review/1driving.co.uk/location/birmingham", "Independent (B28)", "East and south Birmingham; run by a former DVSA examiner", "Not shown", "None"),
    ("Select Drive", "https://www.trustpilot.com/review/selectdrivedrivingschool.co.uk", "Independent", "Quinton, Selly Oak, Harborne, Halesowen", "Not shown", "None"),
    ("Birmingham Automatic Driving School", "https://birmingham-automatic-driving-school.pages.dev/", "Independent (B38)", "Automatic only: Kings Norton, Northfield, Selly Oak, Moseley", "Not shown", "None"),
    ("i Love Drive", "https://uk.trustpilot.com/review/ilovedrive.co.uk", "Regional school", "Great Barr, Yardley, Sutton Coldfield, Erdington, Handsworth, Kingstanding; automatic and intensive", "Not shown", "None"),
]
PRICES = [("My Four Wheels", "£28 single lesson · £260 for 10 lessons", "https://myfourwheels.co.uk/locations/birmingham"),
          ("Aceway Driving School", "£60 for 2 hours manual (£30/hr) · £62 automatic (£31/hr)", "https://business.google.com/v/aceway-driving-school/017296265789358858471/0b2f/_"),
          ("Bill Plant", "From £35 an hour (each instructor sets their price)", "https://www.billplant.co.uk/driving-lessons/birmingham/"),
          ("Rated Driving", "From £35 an hour", "https://www.rateddriving.com/driving-lessons/west-midlands/sutton-coldfield/"),
          ("RSM Driving School", "£35 an hour", "https://ie.trustpilot.com/review/rsm-drivingschool.co.uk"),
          ("PassMeFast (intensive)", "10 hours from £565 · 40 hours from £1,780", "https://www.passmefast.co.uk/courses"),
          ("DriveSQ", "£35/hr (2 hrs+) · £40 single · 10 hours £350 · first 10 hours £330 for new learners · £320 NHS & students", LAND)]
SRC_CORE = ["data", "waits", "find", "app"]


# ───────────────────────── core ─────────────────────────
def landing():
    rows = "".join(f'<tr><td><a href="{u}" target="_blank" rel="nofollow noopener">{e(n)}</a></td><td>{e(p)}</td><td>{e(a)}</td></tr>' for n, u, _, _, p, a in SCHOOLS[:8])
    cmp = (f'<div class="sol-wrap reveal"><table class="sol-tbl"><thead><tr><th>School</th><th>Price shown</th><th>Own learner app</th></tr></thead><tbody>'
           f'<tr><td><b>DriveSQ</b></td><td>£35/hr (2 hrs+), £40 single, 10 hrs £350</td><td class="sol-yes">Yes: DriveSQ Portal, App Store + browser</td></tr>{rows}</tbody></table></div>'
           f'<p class="sol-note mt-2">From each school\'s own pages as shown in search results, {CHECKED}. <a href="birmingham-driving-schools-compared.html">Full comparison and method →</a></p>')
    groups = {"North": ["sutton-coldfield", "erdington", "kingstanding", "perry-barr", "handsworth", "castle-vale", "boldmere", "four-oaks", "mere-green", "walmley"],
              "East": ["small-heath", "alum-rock", "bordesley-green", "yardley", "stechford", "sheldon", "garretts-green", "shard-end", "hodge-hill", "acocks-green"],
              "South": ["kings-heath", "moseley", "hall-green", "sparkhill", "balsall-heath", "billesley", "stirchley", "bournville", "kings-norton", "northfield", "longbridge", "rubery-rednal"],
              "West & centre": ["birmingham-city-centre", "jewellery-quarter", "digbeth", "edgbaston", "harborne", "selly-oak", "quinton", "bartley-green", "nechells", "newtown"]}
    area_html = "".join(f'<h3 class="h6 mt-4" style="font-family:Oswald,sans-serif">{g}</h3>' + chips([(area_page(s), AREAS[s]["name"]) for s in ss]) for g, ss in groups.items())
    secs = [kpis([("£35/hr", "manual or automatic, 2 hrs+"), ("£330", "first 10 hours, new learners"), (fmt(S[BEST]["p"]), f"best Birmingham centre ({S[BEST]['short']})"), ("Free app", "DriveSQ Portal, App Store")]),
            sec("prices", "Prices", "Driving lesson prices in Birmingham", "One price for manual and automatic. No booking fee. Intensive courses are from £380 for 10 hours.", price_cards()),
            app_sec(full=True),
            passes_sec(4, 0),
            sec("hiring", "We're hiring", "Driving instructors: join DriveSQ in Birmingham", "We have instructors in Birmingham and are recruiting more ADIs and trainee instructors.", chips(INS.PICK[:5]), alt=True),
            sec("portal", "Student portal", "Why the portal makes DriveSQ different", "What you'd normally manage on your own, the DriveSQ Portal does for you.", PORT.vs_table() + chips(PORT.PICK)),
            sec("services", "Lessons", "Every kind of lesson", "", chips(LOC.SERVICE_CHIPS), alt=True),
            sec("centres", "DVSA data", "Birmingham's five driving test centres",
                f"Pass rates for April 2025 to March 2026 and the median wait in {WMO}. Sutton Coldfield no longer runs car tests (see the Sutton Coldfield guide).", centres_table()),
            sec("areas", "Near you", "Driving lessons across Birmingham", "42 neighbourhood guides with local roads, postcodes and the distance to each test centre.", area_html, alt=True),
            sec("postcodes", "By postcode", "Driving lessons by Birmingham postcode", "Every postcode sector with its nearest test centre.", DEEP.district_chips()),
            sec("routes", "Test routes", "Roads around each Birmingham test centre", "", chips([(DEEP.rfile(k), f"{SHORT[k]} test routes") for k in BC]), alt=True),
            sec("compare", "Compared", "How DriveSQ compares with other Birmingham schools", "", cmp),
            sec("how", "How it works", "From first message to test pass", "",
                cards([("bi-chat-left-text", "1. Send your postcode", "Use the form or WhatsApp. We confirm an instructor who covers your area before you pay."),
                       ("bi-car-front", "2. First lesson", "Pick-up from home, college or work. Your instructor assesses where you are and plans the course."),
                       ("bi-phone", "3. Track it in the app", "Every lesson, topic rating, theory score and test date in the DriveSQ Portal app."),
                       ("bi-flag", "4. Book your test", f"Since May 2026 only you can book your test on GOV.UK. We help you pick the right centre and date.")]), alt=True)]
    faqs = [("How much are driving lessons in Birmingham with DriveSQ?", f"£35 an hour for lessons of 2 hours or more, £40 for a single hour and £350 for 10 hours. Manual and automatic are the same price. New learners get their first 10 hours for £330; NHS staff and students pay £320 for 10 hours."),
            ("Do you cover my part of Birmingham?", "Send your postcode in the form or on WhatsApp. We confirm an instructor who covers your area before you pay anything, and tell you straight away if we can't."),
            ("What is the DriveSQ Portal app?", "DriveSQ's own app, free with your lessons: book and track lessons, see your progress and readiness, practise 700+ theory questions and 14 mock tests, and message your instructor. It's on the App Store for iPhone and works in any browser."),
            ("Which is the easiest driving test centre in Birmingham?", f"In {Y} Shirley had the highest pass rate of the five Birmingham centres ({fmt(S['shirley']['p'])}), then Kingstanding ({fmt(S['kingstanding']['p'])}), Kings Heath ({fmt(S['kings-heath']['p'])}), Garretts Green ({fmt(S['garretts-green']['p'])}) and South Yardley ({fmt(S['south-yardley']['p'])}). Source: DVSA."),
            ("How long is the wait for a driving test in Birmingham?", f"In {WMO} the median wait was " + ", ".join(f"{S[k]['short']} {fmt(S[k]['med'], ' weeks')}" for k in BC) + " (DVSA)."),
            ("Is automatic more expensive?", "Not with DriveSQ. Automatic and manual lessons are the same price.")] + local_faqs("Birmingham")
    return page(LAND, "Birmingham", "Driving Lessons Birmingham | £35/hr | Free App | DriveSQ",
                "Driving lessons in Birmingham from £35/hr, manual or automatic. First 10 hours £330. Free DriveSQ Portal app, DVSA data for all 5 test centres.",
                "driving lessons birmingham, driving school birmingham, driving instructor birmingham, automatic driving lessons birmingham, cheap driving lessons birmingham",
                hero("Birmingham · all areas", "Driving lessons", "Birmingham.", "£35 an hour, manual or automatic, plus a free app", [("bi-cash-coin", "£35/hr"), ("bi-phone", "Free app"), ("bi-bar-chart", "DVSA data")], ("#prices", "bi-tag", "See prices")),
                secs, faqs, SRC_CORE, pick=LOC.SERVICE_CHIPS, app=False, extra=[biz_schema(LAND), app_schema()], group="Start here", label="Driving lessons in Birmingham", protect="Birmingham")


def compared():
    f = "birmingham-driving-schools-compared.html"
    rows = [(f'<a href="{u}" target="_blank" rel="nofollow noopener">{e(n)}</a>', e(t), e(d), e(p), e(a)) for n, u, t, d, p, a in SCHOOLS]
    secs = [kpis([(str(len(SCHOOLS)), "Birmingham schools and services checked"), ("1", "with its own App Store lesson app (DriveSQ)"), ("£22–£40", "hourly prices published"), ("5", "open DVSA test centres")]),
            sec("table", "Side by side", "What Birmingham driving schools publish",
                f"We searched every head and local term for Birmingham driving lessons and recorded what each school's own page shows. Checked {CHECKED}; details change, so follow the links.",
                table(["School", "Type", "What its pages show", "Price shown", "Own learner app"], [("<b>DriveSQ</b>", "School + app", "Manual & automatic at one price; DVSA data for every centre; 42 neighbourhood guides", "£35/hr · 10 hrs £350", '<span class="sol-yes">DriveSQ Portal (App Store + browser)</span>')] + rows,
                      "Claims such as pass rates and review counts are each school's own; we have not verified them. Links are to the schools' own pages or review profiles.")),
            sec("what", "What to compare", "Six things worth checking before you book", "",
                cards([("bi-patch-check", "ADI or PDI", "Ask whether your instructor is a fully qualified ADI (green badge) or a trainee PDI (pink badge). Both are allowed; you should know which."),
                       ("bi-cash-stack", "The real hourly price", "Check for booking fees, a higher automatic price and whether a 'from' price needs a big block."),
                       ("bi-arrow-counterclockwise", "Refunds on blocks", "What happens to unused hours if you move, pass early or change instructor?"),
                       ("bi-geo-alt", "Your test centre", "An instructor who teaches around your centre (Kingstanding, Garretts Green, South Yardley, Kings Heath or Shirley) helps."),
                       ("bi-phone", "Between lessons", "Can you see your progress, practise theory and message your instructor? DriveSQ's app does all three."),
                       ("bi-exclamation-triangle", "Guarantees", "Nobody can guarantee a pass or a test date. Since May 2026 only learners can book their own test.")]), alt=True)]
    faqs = [("Which driving school is best in Birmingham?", "It depends on your area, budget and whether you want manual or automatic. Compare the real hourly price, the instructor's badge, refunds on blocks and what support you get between lessons."),
            ("Which Birmingham driving schools have their own app?", "In our checks, DriveSQ was the only Birmingham school offering its own App Store app for lessons, progress and theory. Some national schools mention theory software or skills apps."),
            ("Are cheap driving lessons in Birmingham worth it?", "A low hourly price can be good value, but check the lesson length, the car, whether the instructor is an ADI and how many hours you'll need.")]
    return page(f, "Schools compared", "Birmingham Driving Schools Compared (2026) | DriveSQ",
                f"{len(SCHOOLS)} Birmingham driving schools compared: prices, area pages, apps and claims, from each school's own pages. What to check before you book.",
                "best driving school birmingham, driving schools birmingham compared, driving school reviews birmingham, cheapest driving school birmingham",
                hero("Birmingham · compared", "Schools", "compared.", "what every Birmingham school publishes", [("bi-table", f"{len(SCHOOLS)} schools"), ("bi-phone", "Apps"), ("bi-cash", "Prices")], ("#table", "bi-table", "See the table")),
                secs, faqs, ["find", "data"], pick=LOC.SERVICE_CHIPS, group="Start here", label="Schools compared")


def app_page():
    f = "driving-lesson-app-birmingham.html"
    secs = [kpis([("Free", "with DriveSQ lessons"), ("700+", "theory questions"), ("14", "timed mock tests"), ("iPhone + web", "App Store and any browser")]),
            app_sec(full=True),
            sec("why", "Why it matters", "What the app changes for a Birmingham learner", "",
                cards([("bi-calendar-check", "Fewer missed lessons", "Lesson reminders and a week view mean you always know when your instructor is coming."),
                       ("bi-bar-chart-steps", "You see your progress", "Every topic your instructor rates, from moving off to Spaghetti Junction-style lane discipline, in one place."),
                       ("bi-mortarboard", "Theory done in the gaps", f"Birmingham's theory pass rate was {THEORY['Birmingham'][1]}% in {Y} against {THEORY['Great Britain'][1]}% nationally (DVSA). Use bus rides for mock tests."),
                       ("bi-flag", "A plan for test day", "Your test date, countdown, readiness checklist and test-day plan.")])),
            sec("vs", "Other apps", "How it differs from a theory app", "",
                table(["", "DriveSQ Portal", "A theory-only app"], [("Your real lessons and instructor", '<span class="sol-yes">Yes</span>', "No"), ("Instructor's topic ratings", '<span class="sol-yes">Yes</span>', "No"),
                                                                      ("Block hours left", '<span class="sol-yes">Yes</span>', "No"), ("700+ theory questions, 14 mock tests", '<span class="sol-yes">Yes</span>', "Usually"),
                                                                      ("Message your instructor", '<span class="sol-yes">Yes</span>', "No"), ("Price", "Free with lessons", "Often paid")]), alt=True)]
    faqs = [("Is the DriveSQ Portal app free?", "Yes, it's free for DriveSQ learners. Download it from the App Store on iPhone, or open it in any browser on Android or a laptop."),
            ("Does it work on Android?", "Yes, in the browser: open the Student Portal and add it to your home screen. The iPhone version is on the App Store."),
            ("Can I book lessons in the app?", "You can request a lesson by tapping a free time in the calendar; it goes to your instructor to confirm. You can also confirm, reschedule and rate lessons."),
            ("Does it include theory test practice?", "Yes: over 700 questions by topic and 14 timed 50-question mock tests with your scores saved, plus road signs and hazard perception tips.")]
    return page(f, "The DriveSQ app", "Driving Lesson App Birmingham | DriveSQ Portal",
                "The DriveSQ Portal app for Birmingham learners: book and track lessons, see progress, 700+ theory questions and 14 mock tests. Free on the App Store.",
                "driving lesson app birmingham, learner driver app, driving school app, theory test app birmingham, drivesq portal",
                hero("Birmingham · the app", "Your lessons,", "in an app.", "free with every DriveSQ lesson", [("bi-apple", "App Store"), ("bi-globe", "Any browser"), ("bi-journal-check", "700+ questions")], (APPSTORE, "bi-apple", "Get the app")),
                secs, faqs, ["app", "theory"], pick=PORT.PICK + LOC.SERVICE_CHIPS, app=False, extra=[app_schema()], group="Start here", label="The DriveSQ app")


def cost():
    f = "driving-lessons-cost-birmingham.html"
    rows = [(f'<a href="{u}"{" target=_blank rel=nofollow" if u.startswith("http") else ""}>{e(n)}</a>', e(p)) for n, p, u in PRICES]
    course = table(["", "Hours", "At £35/hr", "Plus fees"],
                   [("DVSA average (GOV.UK)", "45 hours of lessons + 22 hours of practice", "£1,575", f"£34 licence, £23 theory, £{FEE} test"),
                    ("Some experience", "25–30 hours", "£875–£1,050", f"£23 theory, £{FEE} test"),
                    ("Nearly ready", "10 hours", f"£{PRICE['block']} (£{PRICE['new']} new learners)", f"£{FEE} test")],
                   f"Fees from GOV.UK: £34 provisional licence online, £23 theory test, £{FEE} practical test (£{FEE_EVE} evenings, weekends and bank holidays). Hours are a guide; your instructor assesses you.")
    secs = [kpis([("£35/hr", "DriveSQ, manual or automatic"), ("£1,575", "45 hours at £35 (DVSA average)"), (f"£{FEE}", "practical test, weekday"), ("£23", "theory test")]),
            sec("published", "Published prices", "What Birmingham schools publish", f"From each school's own pages and profiles as shown in search results, {CHECKED}. 'From' prices usually need a block or are an intro offer.",
                table(["School", "Price shown"], rows)),
            sec("course", "Total cost", "What it costs to pass in Birmingham", "", course, alt=True),
            sec("save", "Save money", "Six ways to spend less", "",
                cards([("bi-box-seam", "Book a block", f"10 hours for £{PRICE['block']}, or £{PRICE['new']} for your first 10 as a new learner."),
                       ("bi-clock", "2-hour lessons", f"£35 an hour instead of £{PRICE['single']} for a single hour, and less time lost warming up."),
                       ("bi-journal-check", "Pass theory first", f"Birmingham's theory pass rate was {THEORY['Birmingham'][1]}% (DVSA, {Y}). Every resit is £23. The app's mock tests are free."),
                       ("bi-people", "Private practice", "Practice with a family member (insured, 21+, licence held 3 years) on top of lessons."),
                       ("bi-calendar-check", "Book the test when ready", "A failed test costs another £62 and weeks of waiting."),
                       ("bi-heart-pulse", "NHS and students", f"10 hours for £{PRICE['nhs']}.")]), alt=True)]
    faqs = [("How much are driving lessons in Birmingham?", "Published Birmingham prices we found ranged from about £22 to £40 an hour, with most schools at £30–£35. DriveSQ charges £35 an hour (2 hours or more), £40 for a single hour and £350 for 10 hours."),
            ("How much does it cost to pass your driving test in Birmingham?", f"At the DVSA average of 45 hours of lessons, about £1,575 at £35 an hour, plus £34 for a provisional licence, £23 for the theory test and £{FEE} for the practical test."),
            ("Why are some lessons so cheap?", "Check the lesson length, whether it's an intro offer, the instructor's badge and any booking fee. A cheap first lesson often goes back to the normal price afterwards.")]
    return page(f, "Lesson costs", "Driving Lessons Cost Birmingham (2026 Prices) | DriveSQ",
                "How much driving lessons cost in Birmingham in 2026: published prices from local schools, the total cost to pass and six ways to save.",
                "driving lessons cost birmingham, how much are driving lessons birmingham, driving lesson prices birmingham, cheap driving lessons birmingham",
                hero("Birmingham · prices", "What lessons", "cost.", "published Birmingham prices and the total to pass", [("bi-cash-coin", "£35/hr"), ("bi-calculator", "Total cost"), ("bi-piggy-bank", "Save")], ("#published", "bi-table", "See prices")),
                secs, faqs, ["fees", "hours", "find"], pick=LOC.SERVICE_CHIPS, group="Start here", label="What lessons cost", protect="Birmingham")


# ───────────────────────── test centres and data ─────────────────────────
DATA_PAGES = [("kingstanding-driving-test-centre-pass-rate-wait-time.html", "Kingstanding test centre"), ("birmingham-driving-test-centres-pass-rates.html", "All test centres compared"),
              ("easiest-driving-test-centre-birmingham.html", "Easiest test centre"), ("birmingham-driving-test-waiting-times.html", "Test waiting times"),
              ("birmingham-driving-test-pass-rate-by-age.html", "Pass rate by age"), ("best-month-driving-test-birmingham.html", "Best month for your test"),
              ("birmingham-driving-test-cancellations.html", "Test cancellations"), ("birmingham-first-time-pass-rate.html", "First-time pass rates"),
              ("sutton-coldfield-driving-test-centre.html", "Sutton Coldfield test centre"), ("birmingham-theory-test-pass-rate.html", "Theory test pass rate"),
              ("spaghetti-junction-learner-drivers.html", "Spaghetti Junction for learners"), ("birmingham-clean-air-zone-learner-drivers.html", "Clean Air Zone for learners")] + \
             [(cpage(k), f"{SHORT[k]} test centre") for k in BC if k != "kingstanding"]
SRC_DATA = ["data", "waits", "rules", "book"]


def kingstanding():
    k = "kingstanding"; s = S[k]; f = cpage(k)
    near = sorted(AREAS.values(), key=lambda a: a["centres"][k])[:10]
    hist = table(["Year", "Tests", "Pass rate"], [(y, f"{n:,}", fmt(p)) for y, p, n in reversed(s["hist"])], "Source: DVSA via GOV.UK.")
    mon = table(["Month", "Tests", "Pass rate"], [(m["mo"], f"{m['n']:,}", fmt(m["p"])) for m in s["months"]])
    age = table(["Age", "Tests", "Pass rate"], [(a["age"] + ("+" if a["age"] == "25" else ""), f"{a['n']:,}", fmt(a["p"])) for a in s["age"]])
    wt = table(["Month", "Median wait", "Tests available", "Booked"], [(w["mo"].replace("-", " "), fmt(w["med"], " wks"), f"{w['avail']:,}" if w.get("avail") else "—", f"{w['booked']:,}" if w.get("booked") else "—") for w in s["waits"][-6:]])
    secs = [kpis([(fmt(s["p"]), f"pass rate {Y} (GB {fmt(NP)})"), (f"{s['n']:,}", "car tests in a year"), (fmt(s["first"]), "first attempt"), (fmt(s["med"], " wks"), f"median wait, {s['wmo']}")]),
            sec("about", "The centre", "Birmingham (Kingstanding) driving test centre",
                "Kingstanding is north Birmingham's car test centre, on Birdbrook Road (B44 9UL). Since Sutton Coldfield stopped car tests, it serves Kingstanding, Erdington, Perry Barr, Great Barr and most of Sutton Coldfield.",
                cards([("bi-geo-alt", "Roads around it", "Kingstanding Road, College Road (A453), Kings Road and the Kingstanding Circle, plus quick access to Chester Road (A452) and the A38."),
                       ("bi-signpost-split", "What to expect", "Large roundabouts, dual carriageways, bus routes, 30 and 40 mph main roads and estate roads with parked cars. DVSA doesn't publish routes."),
                       ("bi-gender-ambiguous", "Male and female", f"Men passed {fmt(s['m'])} and women {fmt(s['f'])} in {Y}."),
                       ("bi-gear-wide", "Automatic", f"{s['auto_n']:,} automatic tests, {fmt(s['auto'])} passed (GB {fmt(NAUTO)}).")])),
            sec("compare", "Compared", "Kingstanding against Birmingham's other centres", "", centres_table(), alt=True),
            sec("history", "History", "Pass rate year by year", "", hist),
            sec("months", "2025-26", "Month by month", "", mon, alt=True),
            sec("ages", "By age", "Pass rate by age at Kingstanding", "", age),
            sec("waits", "Waiting times", "How long is the wait at Kingstanding?", "", wt, alt=True),
            sec("near", "Learners", "Areas closest to Kingstanding", "", chips([(area_page(a["slug"]), f"{a['name']} ({a['centres'][k]} mi)") for a in near]))]
    faqs = [("What is the pass rate at Kingstanding driving test centre?", f"{fmt(s['p'])} in {Y} from {s['n']:,} car tests (DVSA). The Great Britain average was {fmt(NP)}."),
            ("Where is Kingstanding driving test centre?", "Birdbrook Road, Kingstanding, Birmingham B44 9UL."),
            ("How long is the wait for a test at Kingstanding?", f"The median wait was {fmt(s['med'], ' weeks')} in {s['wmo']} (DVSA)."),
            ("Is Kingstanding harder than other Birmingham centres?", f"Its {Y} pass rate ({fmt(s['p'])}) was second of Birmingham's five centres, behind Shirley ({fmt(S['shirley']['p'])})."),
            ("Does Sutton Coldfield still have a test centre?", "DVSA's tables show no car tests at Birmingham (Sutton Coldfield) after 2023-24. Most Sutton learners now test at Kingstanding.")]
    return page(f, "Kingstanding test centre", "Kingstanding Driving Test Centre: Pass Rate & Wait",
                f"Birmingham (Kingstanding) test centre: {fmt(s['p'])} pass rate in {Y}, {fmt(s['med'], ' week')} median wait, results by month and age, and nearby areas.",
                "kingstanding driving test centre, kingstanding test centre pass rate, birmingham kingstanding driving test, birdbrook road test centre",
                hero("Test centre · B44", "Kingstanding", "test centre.", "DVSA pass rates, waits, months and ages", [("bi-bar-chart", fmt(s["p"]) + " pass"), ("bi-hourglass", fmt(s["med"], " wk wait")), ("bi-geo-alt", "B44 9UL")], ("#compare", "bi-table", "Compare centres")),
                secs, faqs, SRC_DATA, pick=DATA_PAGES, group="Test centres & data", label="Kingstanding test centre")


def all_centres():
    f = "birmingham-driving-test-centres-pass-rates.html"
    near = table(["Centre (outside Birmingham)", f"Pass {Y}", "First attempt", "Automatic", "Median wait"],
                 [(e(S[k]["name"]), fmt(S[k]["p"]), fmt(S[k]["first"]), fmt(S[k]["auto"]), fmt(S[k]["med"], " wks")) for k in sorted(NEAR, key=lambda k: -S[k]["p"])])
    hist = table(["Year"] + [SHORT[k] for k in BC], [(y,) + tuple(fmt(C[k]["years"].get(y, {}).get("p")) for k in BC) for y in sorted({y for k in BC for y in C[k]["years"]}, reverse=True) if y >= "2016-17"])
    secs = [kpis([(fmt(S["shirley"]["p"]), "Shirley, highest"), (fmt(S["south-yardley"]["p"]), "South Yardley, lowest"), (f"{sum(S[k]['n'] for k in BC):,}", "car tests at the 5 centres"), (fmt(NP), "Great Britain")]),
            sec("five", "Birmingham", f"Birmingham's five test centres, {Y}", "", centres_table(sorted(BC, key=lambda k: -S[k]["p"]))),
            sec("near", "Nearby", "The nearest centres outside Birmingham", "Some Birmingham learners test further out. The Black Country centres had some of the lowest pass rates in Great Britain.", near, alt=True),
            sec("trend", "Ten years", "Pass rates since 2016-17", "", hist),
            sec("mf", "Men and women", "Male and female pass rates", "",
                table(["Centre", "Men", "Women", "Gap"], [(clink(k), fmt(S[k]["m"]), fmt(S[k]["f"]), f"{S[k]['m'] - S[k]['f']:+.1f} pts") for k in BC], f"Great Britain: men {fmt(NM)}, women {fmt(NF)}."), alt=True)]
    faqs = [("What are the pass rates at Birmingham driving test centres?", "In " + Y + ": " + ", ".join(f"{S[k]['short']} {fmt(S[k]['p'])}" for k in sorted(BC, key=lambda k: -S[k]['p'])) + " (DVSA)."),
            ("How many driving test centres are there in Birmingham?", "Five run car tests: Kingstanding, Garretts Green, South Yardley, Kings Heath and Shirley (Shirley is just over the Solihull border). Sutton Coldfield has no car tests in DVSA's tables after 2023-24."),
            ("Which test centre near Birmingham has the highest pass rate?", f"Shirley ({fmt(S['shirley']['p'])}). Outside the city, Nuneaton ({fmt(S['nuneaton']['p'])}) and Lichfield ({fmt(S['lichfield']['p'])}) were higher than most.")]
    return page(f, "All test centres", "Birmingham Driving Test Centres: Pass Rates 2025-26",
                "Pass rates at all five Birmingham driving test centres for 2025-26, the nearest centres outside the city, ten-year trends and men vs women (DVSA).",
                "birmingham driving test centres, birmingham driving test pass rates, driving test centres near birmingham, pass rate kingstanding garretts green south yardley kings heath",
                hero("Birmingham · DVSA data", "Test centres", "compared.", "every Birmingham centre, ten years of data", [("bi-geo", "5 centres"), ("bi-graph-up", "10 years"), ("bi-gender-ambiguous", "Men vs women")], ("#five", "bi-table", "See the table")),
                secs, faqs, SRC_DATA + ["pr_bham"], pick=DATA_PAGES, group="Test centres & data", label="All test centres compared")


def easiest():
    f = "easiest-driving-test-centre-birmingham.html"
    allk = BC + NEAR
    rank = table(["#", "Centre", f"Pass {Y}", "First attempt", "Automatic", "Age 17"], [(i + 1, clink(k), fmt(S[k]["p"]), fmt(S[k]["first"]), fmt(S[k]["auto"]), fmt(S[k]["a17"])) for i, k in enumerate(sorted(allk, key=lambda k: -S[k]["p"]))])
    secs = [kpis([("Shirley", f"easiest in Birmingham ({fmt(S['shirley']['p'])})"), ("Kingstanding", f"best in north Birmingham ({fmt(S['kingstanding']['p'])})"), ("South Yardley", f"lowest in Birmingham ({fmt(S['south-yardley']['p'])})"), (fmt(NP), "Great Britain")]),
            sec("rank", "Ranking", "Every centre near Birmingham, ranked", "", rank),
            sec("but", "Before you switch", "Why the 'easiest' centre may not be easiest for you", "",
                cards([("bi-geo-alt", "Know the roads", "You'll drive better on roads you've practised. Your lessons are usually near home."),
                       ("bi-people", "Who tests there matters", "Pass rates reflect who takes tests at a centre (age, experience, first attempt), not just the roads."),
                       ("bi-arrow-left-right", "2026 rules", "Since June 2026 you can only move a booked test to one of the three centres nearest the one you booked."),
                       ("bi-hourglass", "The wait", f"Shirley's median wait was {fmt(S['shirley']['med'], ' weeks')} in {WMO}; South Yardley's was {fmt(S['south-yardley']['med'], ' weeks')}.")]), alt=True)]
    faqs = [("What is the easiest driving test centre in Birmingham?", f"By {Y} pass rate, Shirley ({fmt(S['shirley']['p'])}). Of the centres inside the city, Kingstanding was highest ({fmt(S['kingstanding']['p'])})."),
            ("What is the hardest driving test centre near Birmingham?", f"Of the nearby centres, Wolverhampton ({fmt(S['wolverhampton']['p'])}) and Wednesbury ({fmt(S['wednesbury']['p'])}) had the lowest {Y} pass rates."),
            ("Should I book my test at the easiest centre?", "Only if you can practise there. Knowing the roads and being ready matter more than a few points of pass rate.")]
    return page(f, "Easiest test centre", "Easiest Driving Test Centre in Birmingham (2025-26)",
                "The easiest driving test centres in and near Birmingham ranked by DVSA pass rates for 2025-26, with first-time, automatic and age-17 rates.",
                "easiest driving test centre birmingham, easiest test centre west midlands, highest pass rate test centre birmingham, hardest test centre birmingham",
                hero("Birmingham · ranked", "Easiest", "test centre.", "13 centres ranked by DVSA data", [("bi-trophy", "Ranked"), ("bi-bar-chart", "DVSA 2025-26"), ("bi-geo", "13 centres")], ("#rank", "bi-list-ol", "See the ranking")),
                secs, faqs, SRC_DATA, pick=DATA_PAGES, group="Test centres & data", label="Easiest test centre")


def waits():
    f = "birmingham-driving-test-waiting-times.html"
    months = [w["mo"] for w in S["kingstanding"]["waits"][-6:]]
    def at(k, m):
        w = next((x for x in S[k]["waits"] if x["mo"] == m), None); return fmt(w["med"], " wks") if w else "—"
    t = table(["Centre"] + [m.replace("-", " ") for m in months], [(clink(k),) + tuple(at(k, m) for m in months) for k in BC + NEAR])
    secs = [kpis([(fmt(min(S[k]["med"] for k in BC), " wks"), "shortest Birmingham median"), (fmt(max(S[k]["med"] for k in BC), " wks"), "longest Birmingham median"), (WMO, "latest DVSA month"), ("7 weeks", "government target by end of 2027")]),
            sec("table", "Median waits", "Median wait for a test, last six months", "The median is the middle wait from booking to test: half of learners waited less.", t),
            sec("tips", "Getting a date", "How to get a test date sooner (legally)", "",
                cards([("bi-arrow-repeat", "Check for cancellations", "Log in to change your booking on GOV.UK and look for earlier dates. It's free."),
                       ("bi-2-circle", "Two changes", "Since March 2026 you get two changes per booking, so use them carefully."),
                       ("bi-shield-x", "No swap apps", "Since May 2026 only you can book or change your test. Paying a third party to do it breaks the rules."),
                       ("bi-calendar-plus", "Book early", "Book as soon as your instructor says you're close, and plan lessons back from the date.")]), alt=True)]
    faqs = [("How long is the wait for a driving test in Birmingham?", f"In {WMO}: " + ", ".join(f"{S[k]['short']} {fmt(S[k]['med'], ' weeks')}" for k in BC) + " (DVSA median)."),
            ("Which Birmingham test centre has the shortest wait?", f"{S[min(BC, key=lambda k: S[k]['med'])]['short']} ({fmt(min(S[k]['med'] for k in BC), ' weeks')} in {WMO})."),
            ("Can my instructor book my test?", "No. Since 12 May 2026 only the learner can book or change a car driving test, on GOV.UK.")]
    return page(f, "Test waiting times", "Driving Test Waiting Times Birmingham (Nov 2026)",
                f"Median driving test waits at every Birmingham centre for the last six months to {WMO} (DVSA), and how to get a date sooner under the 2026 rules.",
                "driving test waiting times birmingham, driving test wait kingstanding, garretts green test wait, how long to wait for driving test birmingham",
                hero("Birmingham · waits", "Test", "waiting times.", f"every centre, to {WMO}", [("bi-hourglass-split", "Median waits"), ("bi-calendar3", "6 months"), ("bi-shield-check", "2026 rules")], ("#table", "bi-table", "See the waits")),
                secs, faqs, ["waits", "rules", "rules_news", "book", "waits_median"], pick=DATA_PAGES, group="Test centres & data", label="Test waiting times")


def by_age():
    f = "birmingham-driving-test-pass-rate-by-age.html"
    ages = [a["age"] for a in S["kingstanding"]["age"]]
    def p(k, ag): return fmt(next((a["p"] for a in S[k]["age"] if a["age"] == ag), None))
    t = table(["Age"] + [SHORT[k] for k in BC], [((ag + "+" if ag == "25" else ag),) + tuple(p(k, ag) for k in BC) for ag in ages])
    a17 = {k: S[k]["a17"] for k in BC}
    secs = [kpis([(fmt(max(a17.values())), f"age 17, best ({SHORT[max(a17, key=a17.get)]})"), (fmt(min(a17.values())), f"age 17, lowest ({SHORT[min(a17, key=a17.get)]})"), ("17", "the age with the highest pass rates"), (Y, "DVSA year")]),
            sec("table", "By age", f"Pass rate by age at each Birmingham centre, {Y}", "", t),
            sec("why", "Why", "Why 17-year-olds pass more often", "",
                cards([("bi-backpack", "Regular lessons", "Younger learners often have more time for weekly lessons and practice."),
                       ("bi-journal-check", "Theory fresh", "School-style revision suits the theory test, which comes first."),
                       ("bi-briefcase", "Adults can catch up", "Older learners do well with 2-hour lessons and a clear plan; see mature learners."),
                       ("bi-phone", "Use the gaps", "The DriveSQ Portal app keeps theory and progress going between lessons.")]), alt=True)]
    faqs = [("Do 17-year-olds pass more often in Birmingham?", f"Yes. At every Birmingham centre in {Y}, 17-year-olds had the highest pass rate of any age (DVSA)."),
            ("Is it harder to pass when you're older?", "Pass rates fall with age in DVSA's data, but plenty of adults pass first time. Regular lessons and practice matter more than age.")]
    return page(f, "Pass rate by age", "Birmingham Driving Test Pass Rate by Age (2025-26)",
                f"Driving test pass rates by age at Kingstanding, Garretts Green, South Yardley, Kings Heath and Shirley for {Y} (DVSA), from 17 to 25+.",
                "driving test pass rate by age birmingham, 17 year old driving test pass rate, pass rate by age kingstanding, adult learner birmingham",
                hero("Birmingham · ages", "Pass rate", "by age.", "17 to 25+, every Birmingham centre", [("bi-person", "By age"), ("bi-bar-chart", "DVSA"), ("bi-geo", "5 centres")], ("#table", "bi-table", "See the table")),
                secs, faqs, ["data"], pick=DATA_PAGES, group="Test centres & data", label="Pass rate by age")


def best_month():
    f = "best-month-driving-test-birmingham.html"
    mos = [m["mo"] for m in S["kingstanding"]["months"]]
    def p(k, mo): return next((m["p"] for m in S[k]["months"] if m["mo"] == mo), None)
    avg = {mo: round(sum(p(k, mo) * next(m["n"] for m in S[k]["months"] if m["mo"] == mo) for k in BC) / sum(next(m["n"] for m in S[k]["months"] if m["mo"] == mo) for k in BC), 1) for mo in mos}
    hi, lo = max(avg, key=avg.get), min(avg, key=avg.get)
    t = table(["Month"] + [SHORT[k] for k in BC] + ["All 5"], [(mo,) + tuple(fmt(p(k, mo)) for k in BC) + (f"<b>{fmt(avg[mo])}</b>",) for mo in mos], "Source: DVSA via GOV.UK. 'All 5' is weighted by the number of tests.")
    secs = [kpis([(hi.split()[0], f"best month in {Y} ({fmt(avg[hi])})"), (lo.split()[0], f"lowest month ({fmt(avg[lo])})"), (fmt(round(avg[hi] - avg[lo], 1), " pts"), "gap between them"), ("Readiness", "matters more than the month")]),
            sec("table", "Month by month", f"Pass rates by month at Birmingham's centres, {Y}", "", t),
            sec("plan", "Planning", "Planning around the seasons", "",
                cards([("bi-moon", "Dark evenings", "From late October, practise in the dark and in the rain; both can come up on a winter test."),
                       ("bi-sun", "Spring and summer", "Longer days make evening lessons easier."),
                       ("bi-calendar-check", "Book when ready", "With waits of several weeks, book when your instructor says you're close, not by month.")]), alt=True)]
    faqs = [("What is the best month to take a driving test in Birmingham?", f"In {Y}, {hi.split()[0]} had the highest combined pass rate at Birmingham's five centres ({fmt(avg[hi])}) and {lo.split()[0]} the lowest ({fmt(avg[lo])}). The gap is small; being ready matters more.")]
    return page(f, "Best month for a test", "Best Month for a Driving Test in Birmingham",
                f"Driving test pass rates by month at every Birmingham centre for {Y} (DVSA): which months were best and how to plan your test.",
                "best month to take driving test birmingham, driving test pass rate by month, best time for driving test birmingham",
                hero("Birmingham · months", "Best month", "for your test.", f"{Y}, every Birmingham centre", [("bi-calendar3", "12 months"), ("bi-bar-chart", "DVSA"), ("bi-geo", "5 centres")], ("#table", "bi-table", "See the months")),
                secs, faqs, ["data"], pick=DATA_PAGES, group="Test centres & data", label="Best month for your test")


def cancellations():
    f = "birmingham-driving-test-cancellations.html"
    t = table(["Centre", "Tests", "Cancelled", "Per 1,000 tests", "Examiner unavailable", "Weather", "Car / medical / other"],
              [(clink(k), f"{S[k]['n']:,}", f"{S[k]['cancel']['total']:,}", f"{1000 * S[k]['cancel']['total'] / S[k]['n']:.0f}", f"{S[k]['cancel']['leave']:,}", f"{S[k]['cancel']['weather']:,}", f"{S[k]['cancel']['medical']:,}") for k in BC + NEAR],
              "Source: DVSA DRT122B, cancellations by DVSA, April 2025 to March 2026. Column headings follow DVSA's categories.")
    gg = S["garretts-green"]
    secs = [kpis([(f"{sum(S[k]['cancel']['total'] for k in BC):,}", "DVSA cancellations, 5 Birmingham centres"), (f"{gg['cancel']['total']:,}", "at Garretts Green"), ("Free", "rebooking after a DVSA cancellation"), (Y, "DVSA year")]),
            sec("table", "Cancellations", "Tests cancelled by DVSA", "", t),
            sec("what", "If it happens", "What to do if DVSA cancels your test", "",
                cards([("bi-envelope", "You're told by email", "DVSA rebooks or asks you to choose a new date. You don't pay again."),
                       ("bi-cash", "Out-of-pocket costs", "You can claim some costs (for example lost earnings or the instructor's car hire) if DVSA cancels at short notice."),
                       ("bi-snow", "Bad weather", "Call the centre if the roads are icy. DVSA may cancel on the day for safety.")]), alt=True)]
    faqs = [("How often does DVSA cancel tests in Birmingham?", f"In {Y} DVSA cancelled {sum(S[k]['cancel']['total'] for k in BC):,} tests at Birmingham's five centres (DRT122B)."),
            ("Do I pay again if DVSA cancels my test?", "No. DVSA rebooks it for free, and you may be able to claim out-of-pocket expenses.")]
    return page(f, "Test cancellations", "Driving Test Cancellations Birmingham (DVSA 2025-26)",
                f"How many driving tests DVSA cancelled at each Birmingham centre in {Y}, why, and what to do if your test is cancelled.",
                "driving test cancelled birmingham, dvsa cancellations birmingham, garretts green cancellations, driving test cancelled weather",
                hero("Birmingham · cancellations", "Cancelled", "tests.", "DVSA's own figures for every centre", [("bi-x-octagon", "Cancellations"), ("bi-bar-chart", "DVSA"), ("bi-geo", "13 centres")], ("#table", "bi-table", "See the table")),
                secs, faqs, ["data", "cancel"], pick=DATA_PAGES, group="Test centres & data", label="Test cancellations")


def first_time():
    f = "birmingham-first-time-pass-rate.html"
    t = table(["Centre", "First-attempt pass", "All attempts", "Difference"], [(clink(k), fmt(S[k]["first"]), fmt(S[k]["p"]), f"{S[k]['first'] - S[k]['p']:+.1f} pts") for k in BC + NEAR])
    secs = [kpis([(fmt(S["shirley"]["first"]), "Shirley first attempt"), (fmt(S["kingstanding"]["first"]), "Kingstanding"), (fmt(S["south-yardley"]["first"]), "South Yardley"), (fmt(NFIRST), "Great Britain")]),
            sec("table", "First attempt", f"First-time pass rates near Birmingham, {Y}", "", t),
            sec("how", "Pass first time", "What first-time passers do differently", "",
                cards([("bi-clipboard-check", "Mock tests", "A full mock test on your centre's roads before the real one."),
                       ("bi-geo-alt", "Test-area practice", "Lessons around your centre: its roundabouts, dual carriageways and junctions."),
                       ("bi-graph-up", "Ready, not rushed", "Book when your instructor's ratings show you're independent on every topic."),
                       ("bi-phone", "Track it", "The DriveSQ Portal app shows every topic rating and a readiness score.")]), alt=True)]
    faqs = [("What is the first-time pass rate in Birmingham?", "In " + Y + ": " + ", ".join(f"{S[k]['short']} {fmt(S[k]['first'])}" for k in BC) + f" (DVSA). Great Britain: {fmt(NFIRST)}.")]
    return page(f, "First-time pass rates", "First-Time Driving Test Pass Rates in Birmingham",
                f"First-attempt driving test pass rates at every Birmingham centre and nearby for {Y} (DVSA), and what first-time passers do differently.",
                "first time pass rate birmingham, pass driving test first time birmingham, first attempt pass rate kingstanding",
                hero("Birmingham · first time", "First-time", "pass rates.", "DVSA first-attempt data", [("bi-1-circle", "First attempt"), ("bi-bar-chart", "DVSA"), ("bi-geo", "13 centres")], ("#table", "bi-table", "See the table")),
                secs, faqs, ["data", "attempts"], pick=DATA_PAGES, group="Test centres & data", label="First-time pass rates")


def sutton_centre():
    f = "sutton-coldfield-driving-test-centre.html"
    sc = C["sutton-coldfield"]["years"]
    hist = table(["Year", "Tests", "Pass rate"], [(y, f"{sc[y]['n']:,}" if sc[y].get("n") else "—", fmt(sc[y].get("p"))) for y in sorted(sc, reverse=True)[:8]], "Source: DVSA DRT122A. No car tests are recorded at Birmingham (Sutton Coldfield) in 2024-25 or 2025-26.")
    sut = [a for a in ("sutton-coldfield", "four-oaks", "mere-green", "walmley", "boldmere")]
    d = table(["Area", "Kingstanding", "Garretts Green", "South Yardley"], [(f'<a href="{area_page(a)}">{AREAS[a]["name"]}</a>', f"{AREAS[a]['centres']['kingstanding']} mi", f"{AREAS[a]['centres']['garretts-green']} mi", f"{AREAS[a]['centres']['south-yardley']} mi") for a in sut], "Straight-line distances from the centre of each area (OS Code-Point Open).")
    last = max(y for y in sc if sc[y].get("p"))
    secs = [kpis([(last, "last year with car tests"), (fmt(S["kingstanding"]["p"]), "Kingstanding pass rate now"), (fmt(S["lichfield"]["p"]), f"Lichfield, {Y}"), (fmt(S["kingstanding"]["med"], " wks"), f"Kingstanding wait, {WMO}")]),
            sec("what", "What happened", "Sutton Coldfield test centre: the data", "DVSA's test-centre tables record car tests at Birmingham (Sutton Coldfield) up to " + last + ", and none after. Check GOV.UK's find a test centre service for the latest.", hist),
            sec("where", "Where to test now", "Where Sutton Coldfield learners take their test", "", d + centres_table(["kingstanding", "garretts-green", "south-yardley"]) + f'<p class="mt-3">Outside Birmingham, Lichfield had a {fmt(S["lichfield"]["p"])} pass rate in {Y} from {S["lichfield"]["n"]:,} tests (DVSA).</p>', alt=True)]
    faqs = [("Is Sutton Coldfield driving test centre closed?", f"DVSA's published tables show no car tests at Birmingham (Sutton Coldfield) after {last}. Check GOV.UK's find a test centre service for the latest."),
            ("Where do Sutton Coldfield learners take their driving test?", f"Most use Birmingham (Kingstanding), about 2–4 miles away, which had a {fmt(S['kingstanding']['p'])} pass rate in {Y}. Some choose Lichfield ({fmt(S['lichfield']['p'])})."),
            ("Is there still a theory test centre in Sutton Coldfield?", f"Yes: DVSA's {Y} theory data lists Sutton Coldfield, with a {THEORY['Sutton Coldfield'][1]}% pass rate from {THEORY['Sutton Coldfield'][0]:,} tests.")]
    return page(f, "Sutton Coldfield test centre", "Sutton Coldfield Driving Test Centre: Where Now?",
                "Sutton Coldfield driving test centre: what DVSA's data shows, where Sutton learners test now (Kingstanding, Lichfield) and the distances from each area.",
                "sutton coldfield driving test centre, sutton coldfield test centre closed, driving test sutton coldfield, boldmere road test centre",
                hero("Sutton Coldfield · tests", "Sutton Coldfield", "test centre.", "where Sutton learners test now", [("bi-geo-alt", "Kingstanding"), ("bi-bar-chart", "DVSA data"), ("bi-signpost", "Distances")], ("#where", "bi-geo", "Where to test")),
                secs, faqs, ["data", "book"], pick=DATA_PAGES, group="Test centres & data", label="Sutton Coldfield test centre")


def theory():
    f = "birmingham-theory-test-pass-rate.html"
    t = table(["Theory test centre", "Tests", "Pass rate", "Men", "Women"], [(n, f"{v[0]:,}", f"{v[1]}%", f"{v[2]}%", f"{v[3]}%") for n, v in THEORY.items()], f"Source: DVSA DRT112A, car theory tests, April 2025 to March 2026.")
    secs = [kpis([(f"{THEORY['Birmingham'][1]}%", "Birmingham theory pass rate"), (f"{THEORY['Great Britain'][1]}%", "Great Britain"), (f"{THEORY['Birmingham'][0]:,}", "theory tests in Birmingham"), ("£23", "per attempt")]),
            sec("table", "DVSA data", f"Theory test pass rates around Birmingham, {Y}", "", t),
            sec("pass", "Pass it", "How to pass the theory test first time", "",
                cards([("bi-journal-check", "Practise by topic", "The DriveSQ Portal app has 700+ questions by topic. Fix weak topics first."),
                       ("bi-stopwatch", "Timed mock tests", "Sit the app's 14 timed 50-question mocks until you pass them comfortably (the pass mark is 43 of 50)."),
                       ("bi-camera-video", "Hazard perception", "Practise clips: respond as a hazard develops, not before. Pass mark 44 of 75."),
                       ("bi-calendar-check", "Book early", "You need a theory pass before you can book the practical, and waits are long.")]), alt=True)]
    faqs = [("What is the theory test pass rate in Birmingham?", f"{THEORY['Birmingham'][1]}% in {Y} from {THEORY['Birmingham'][0]:,} car theory tests (DVSA), below the Great Britain rate of {THEORY['Great Britain'][1]}%."),
            ("Where are the theory test centres in Birmingham?", "DVSA's data lists Birmingham and Sutton Coldfield theory test centres; Dudley and Wolverhampton are also nearby. Book on GOV.UK to see exact locations."),
            ("What's the theory test pass mark?", "43 out of 50 for the multiple-choice part and 44 out of 75 for hazard perception. You must pass both at the same sitting.")]
    return page(f, "Theory test pass rate", "Birmingham Theory Test Pass Rate (2025-26)",
                f"Birmingham's car theory test pass rate was {THEORY['Birmingham'][1]}% in {Y} (DVSA): compared with Sutton Coldfield, Dudley, Wolverhampton and GB, and how to pass.",
                "theory test birmingham, theory test pass rate birmingham, theory test centre birmingham, sutton coldfield theory test",
                hero("Birmingham · theory", "Theory test", "pass rates.", "DVSA data and how to pass first time", [("bi-journal-check", f"{THEORY['Birmingham'][1]}% pass"), ("bi-phone", "700+ questions"), ("bi-stopwatch", "14 mocks")], ("#table", "bi-table", "See the data")),
                secs, faqs, ["theory", "th_what", "th_book", "app"], pick=DATA_PAGES, group="Test centres & data", label="Theory test pass rate")


# ───────────────────────── Birmingham road guides ─────────────────────────
def spaghetti():
    f = "spaghetti-junction-learner-drivers.html"
    secs = [kpis([("M6 J6", "Gravelly Hill Interchange"), ("1972", "year it opened"), ("2018", "learners allowed on motorways with an ADI"), ("No", "motorways on the driving test")]),
            sec("what", "The junction", "Spaghetti Junction, explained for learners",
                "Gravelly Hill Interchange (junction 6 of the M6) joins the M6, the A38(M) Aston Expressway into the city centre and the A38 and A5127 local roads, on stacked bridges above Erdington and Gravelly Hill.",
                cards([("bi-signpost-2", "Read the signs early", "Lane signs come up fast and lanes split. Know your exit number and destination before you join."),
                       ("bi-arrows-move", "Lane discipline", "Pick your lane early and stay in it. Late lane changes are the most common mistake here."),
                       ("bi-speedometer2", "Speed changes", "Limits change through the interchange. Watch the gantries and keep a safe gap."),
                       ("bi-sign-merge-left", "Joining and leaving", "Use the slip road to match speed, check your mirrors and blind spot, and merge smoothly.")])),
            sec("learners", "Learners", "Can learners drive on it?", "",
                cards([("bi-person-check", "Motorway parts: with an ADI only", "Since 4 June 2018 learners can drive on motorways (including the M6 and the A38(M)) only with an approved driving instructor in a dual-control car."),
                       ("bi-car-front", "Local roads under it", "The A38 and A5127 local roads around it are normal roads, so they can be part of everyday lessons."),
                       ("bi-flag", "Not on the test", "Your practical test won't use a motorway, but test routes from Kingstanding and Garretts Green use fast dual carriageways."),
                       ("bi-signpost-split", "Book a motorway lesson", "A planned lesson before or just after your test is the safe way to do it for the first time.")]), alt=True),
            sec("near", "Nearby", "Areas around Spaghetti Junction", "", chips([(area_page(a), AREAS[a]["name"]) for a in ("erdington", "nechells", "castle-vale", "perry-barr", "kingstanding", "boldmere")]))]
    faqs = [("Can a learner driver go on Spaghetti Junction?", "Only the motorway parts with an approved driving instructor in a dual-control car (rules since 4 June 2018). The local roads around it can be used on normal lessons."),
            ("What junction is Spaghetti Junction?", "Junction 6 of the M6, the Gravelly Hill Interchange in north Birmingham."),
            ("Will my driving test go on Spaghetti Junction?", "No. Driving tests don't use motorways.")]
    return page(f, "Spaghetti Junction", "Spaghetti Junction for Learner Drivers | DriveSQ",
                "Driving Spaghetti Junction (M6 J6) as a learner or new driver: lanes, signs, merging, whether learners can use it and how to plan a motorway lesson.",
                "spaghetti junction learner driver, gravelly hill interchange, m6 junction 6 driving, motorway lessons birmingham, a38m aston expressway learner",
                hero("Birmingham · M6 J6", "Spaghetti", "Junction.", "a learner's guide to Gravelly Hill", [("bi-signpost-2", "Lanes"), ("bi-sign-merge-left", "Merging"), ("bi-person-check", "With an ADI")], ("#what", "bi-info-circle", "Read the guide")),
                secs, faqs, ["motorway", "hc_mway"], pick=DATA_PAGES, group="Birmingham roads", label="Spaghetti Junction for learners")


def caz():
    f = "birmingham-clean-air-zone-learner-drivers.html"
    old = open(os.path.join(HERE, "birmingham-clean-air-zone-solihull-drivers.html"), encoding="utf-8").read()
    m = re.search(r'<div class="sol-card reveal" style="padding:22px"><b style="display:block;margin-bottom:10px">Will my \(first\) car.*?</script>', old, re.S)
    tool = m.group(0) if m else ""
    secs = [kpis([("£8", "a day for a non-compliant car"), ("24/7", "every day of the year"), ("Inside", "the A4540 Middleway"), ("0", "Birmingham test centres inside the zone")]),
            sec("zone", "The zone", "What the Clean Air Zone means for learners", "Birmingham's Clean Air Zone covers the city centre inside the A4540 Middleway ring road. The Middleway itself isn't charged.",
                cards([("bi-car-front", "Lessons are in our car", "You never pay a charge for a lesson; it's the instructor's car that has to meet the standard."),
                       ("bi-geo", "Test centres are outside it", "Kingstanding, Garretts Green, South Yardley, Kings Heath and Shirley are all outside the zone."),
                       ("bi-signpost", "City-centre lessons", "Learning the Middleway, tunnels and one-way streets is useful; we plan those lessons around the zone."),
                       ("bi-camera", "Enforced by cameras", "No barriers: number-plate cameras, and you pay online by registration.")])),
            sec("check", "First car", "Buying your first car? Check it first", "A cheap older diesel can cost £8 every day it enters the zone.", tool, alt=True),
            sec("near", "Nearby", "City-centre and inner-ring areas", "", chips([(area_page(a), AREAS[a]["name"]) for a in ("birmingham-city-centre", "jewellery-quarter", "digbeth", "edgbaston", "nechells", "newtown", "balsall-heath")]))]
    faqs = [("Do learner drivers pay the Birmingham Clean Air Zone charge?", "Not for lessons: you're in the instructor's car. Once you drive your own car, it's the car that matters: Euro 4 petrol or Euro 6 diesel are compliant, older cars pay £8 a day."),
            ("Are any Birmingham test centres in the Clean Air Zone?", "No. All five Birmingham test centres are outside the A4540 Middleway."),
            ("What's the penalty for not paying?", "£120, reduced to £60 if paid within 14 days, plus the charge.")]
    return page(f, "Clean Air Zone", "Birmingham Clean Air Zone for Learner Drivers",
                "Birmingham's Clean Air Zone for learners and new drivers: lessons, test centres, the £8 charge and a first-car checker.",
                "birmingham clean air zone learner driver, clean air zone driving lessons birmingham, caz first car, birmingham caz charge new driver",
                hero("Birmingham · CAZ", "Clean Air", "Zone.", "for learners and new drivers", [("bi-geo", "Inside the Middleway"), ("bi-cash", "£8 a day"), ("bi-search", "Car checker")], ("#check", "bi-search", "Check a car")),
                secs, faqs, ["caz_pay", "caz_rac", "caz_gov", "bcc_caz"], pick=DATA_PAGES, group="Birmingham roads", label="Clean Air Zone for learners")


# ───────────────────────── hub ─────────────────────────
def hub():
    groups = {}
    for f, t, g in INDEX: groups.setdefault(g, []).append((f, t))
    groups.setdefault("Test centres & data", []).extend((cpage(k), f"{SHORT[k]} test centre") for k in BC if k != "kingstanding")
    groups.setdefault("Postcode districts", []).extend((DEEP.dfile(d), f"{d} driving lessons") for d in DEEP.OLDD)
    order = ["Start here", "Student portal", "Lessons", "Instructor jobs", "Test centres & data", "Birmingham roads", "Neighbourhoods", "Every Birmingham place", "Universities and colleges", "Hospitals", "Postcode districts", "Automatic by area", "Manual by area", "Intensive by area", "Female instructor by area"]
    secs = [kpis([(str(len(INDEX) + 1), "Birmingham pages"), (str(len(DEEP.NEWD) + len(DEEP.OLDD)), "postcode districts"), ("5", "test centres with DVSA data"), ("Free", "DriveSQ Portal app")])]
    for i, g in enumerate(order):
        if g in groups: secs.append(sec(re.sub(r"[^a-z]+", "-", g.lower()).strip("-"), "Birmingham", e(g), "", chips(groups[g]), alt=i % 2 == 1))
    faqs = [("What's on DriveSQ's Birmingham pages?", "Prices, every type of lesson, DVSA data for all five Birmingham test centres, 42 neighbourhood guides and the free DriveSQ Portal app.")]
    return page(HUB, "All Birmingham pages", "Birmingham Driving Lessons: Every Guide | DriveSQ",
                "Every DriveSQ page for Birmingham: lessons and prices, test centres and DVSA data, 42 neighbourhood guides, road guides and the free DriveSQ Portal app.",
                "driving lessons birmingham, birmingham driving school guides, birmingham test centres, driving lessons near me birmingham",
                hero("Birmingham · index", "Every", "Birmingham guide.", "lessons, data, areas and the app", [("bi-list-ul", "All pages"), ("bi-geo", "42 areas"), ("bi-phone", "Free app")], ("#start-here", "bi-list", "Browse")),
                secs, faqs, ["data", "os"], pick=[], group="Start here", label="Every Birmingham page")


# ───────────────────────── link, sitemap, main ─────────────────────────
MARK = "<!-- DSQ-BIRMINGHAM -->"


def link_existing():
    st = "display:inline-block;margin:0 8px 8px 0;padding:8px 14px;border:1px solid rgba(209,10,17,.35);border-radius:999px;font-size:.85rem;text-decoration:none"
    items = [(LAND, "Driving lessons in Birmingham"), (HUB, "Every Birmingham page"), ("kingstanding-driving-test-centre-pass-rate-wait-time.html", "Kingstanding test centre"),
             ("birmingham-driving-test-centres-pass-rates.html", "Birmingham test centres compared"), ("easiest-driving-test-centre-birmingham.html", "Easiest Birmingham test centre"),
             ("driving-lesson-app-birmingham.html", "The DriveSQ app"), (PORT.PORTAL, "DriveSQ Student Portal"), ("driving-instructor-jobs-birmingham.html", "Instructor jobs in Birmingham")]
    block = MARK + '<section class="sol-sec" style="padding:28px 0"><div class="container"><span class="eye" style="display:block;margin-bottom:10px">Learning in Birmingham?</span><div style="display:flex;flex-wrap:wrap">' + \
        "".join(f'<a href="{h}" style="{st}">{e(t)}</a>' for h, t in items) + "</div></div></section>" + MARK.replace("<!--", "<!--/")
    n = 0
    for t in [cpage(k) for k in BC if k != "kingstanding"] + ["solihull.html", "driving-lessons-solihull.html", "birmingham-clean-air-zone-solihull-drivers.html", "index.html"]:
        p = os.path.join(HERE, t)
        if not os.path.exists(p): continue
        h = open(p, encoding="utf-8").read()
        h = re.sub(re.escape(MARK) + ".*?" + re.escape(MARK.replace("<!--", "<!--/")) + "\n?", "", h, flags=re.S)
        end = "</main>" if "</main>" in h else "<footer" if "<footer" in h else None
        if not end: continue
        h = h.replace(end, block + "\n" + end, 1); open(p, "w", encoding="utf-8").write(h); n += 1
    return n


def main():
    LOC.build()                                    # services, areas, grid (fills INDEX first so the hub and landing can list them)
    DEEP.build()                                   # postcode districts, roads around each test centre
    PORT.build()                                   # the DriveSQ Student Portal pages
    INS.build()                                    # recruiting instructors
    SV2.build()                                    # search terms still without a page
    PLACES.build(); GD.build(); RDS.build()                                 # every other named place (OS Open Names)
    for fn in (landing, compared, app_page, cost, kingstanding, all_centres, easiest, waits, by_age, best_month, cancellations, first_time, sutton_centre, theory, spaghetti, caz): fn()
    hub()
    changed = {f for f, h in PAGES.items() if not os.path.exists(os.path.join(HERE, f)) or open(os.path.join(HERE, f), encoding="utf-8").read() != h}     # only changed pages get a new sitemap date
    for f, h in PAGES.items(): open(os.path.join(HERE, f), "w", encoding="utf-8").write(h)
    os.makedirs(os.path.join(HERE, "assets/dsq"), exist_ok=True)
    for a, body in ASSETS.items(): open(os.path.join(HERE, a), "w", encoding="utf-8").write(body)
    sm = os.path.join(HERE, "sitemap-1.xml"); x = open(sm, encoding="utf-8").read()
    for f in PAGES:
        loc = f"<loc>{L.SITE}/{f}</loc>"
        if loc in x and f not in changed: continue
        x = re.sub(re.escape(loc) + r"<lastmod>[^<]*</lastmod>", loc + f"<lastmod>{TODAY}</lastmod>", x) if loc in x else x.replace("</urlset>", f"  <url>{loc}<lastmod>{TODAY}</lastmod></url>\n</urlset>")
    open(sm, "w", encoding="utf-8").write(x)
    print("wrote", len(PAGES), "pages | linked from", link_existing(), "existing pages")


if __name__ == "__main__":
    main()
