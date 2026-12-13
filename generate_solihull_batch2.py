#!/usr/bin/env python3
"""DriveSQ Solihull, batch 2: search-intent pages built on DVSA test centre data (_data/dvsa_centres.json, _data/dvsa_extra.json).
  shirley-vs-<centre>-driving-test.html (6)      head-to-head: Shirley against each other centre Solihull learners use
  easiest-driving-test-centre-near-solihull.html  the 7 centres ranked on pass rate, first-time rate, automatic rate, wait and distance
  is-shirley-driving-test-hard.html               what the numbers say about Birmingham (Shirley)
  what-happens-on-driving-test-solihull.html      the test, minute by minute, with the local centres
  driving-test-day-checklist-solihull.html        what to bring and do on the day
  how-many-driving-lessons-solihull.html          DVSA's 45 + 22 hours, and what changes it
  failed-driving-test-retake-solihull.html        retake waits, fees and pass rate by attempt
Different angle from SQ Driving School's Solihull pages (they cover lesson types, prices, areas and roads), so the two sites don't compete.
Run: python3 generate_solihull_batch2.py (after generate_solihull_insights.py)."""
import importlib.util, json, math, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
_s = importlib.util.spec_from_file_location("ins", os.path.join(HERE, "generate_solihull_insights.py"))
I = importlib.util.module_from_spec(_s); _s.loader.exec_module(I)
L, e = I.L, I.e
D = json.load(open(os.path.join(HERE, "_data/dvsa_centres.json"), encoding="utf-8"))
X = json.load(open(os.path.join(HERE, "_data/dvsa_extra.json"), encoding="utf-8"))
C, NAT = D["centres"], D["national"]
TODAY = "2026-12-13"
Y = "2025-26"
TOWN = (52.413, -1.778)   # Solihull town centre
POS = {"shirley": (52.402, -1.822, "B90 4AA"), "garretts-green": (52.474, -1.773, "B33 0SD"), "south-yardley": (52.464, -1.810, "B26 1EA"),
       "kings-heath": (52.414, -1.888, "B14 5JA"), "redditch": (52.304, -1.952, "B97 6HJ"), "coventry": (52.467, -1.483, "CV7 9EJ"), "warwick": (52.291, -1.597, "")}
SHORT = {"shirley": "Shirley", "garretts-green": "Garretts Green", "south-yardley": "South Yardley", "kings-heath": "Kings Heath",
         "coventry": "Coventry", "redditch": "Redditch", "warwick": "Warwick"}
FEE, FEE_EVE = 62, 75   # GOV.UK practical test fee, weekday / evenings, weekends and bank holidays (Oct 2026)
CPAGE = lambda k: f"{k}-driving-test-centre-pass-rate-wait-time.html"
I.SRC.update({
    "data": ("GOV.UK — car driving test data by test centre (DVSA, DRT122)", "https://www.gov.uk/government/statistical-data-sets/car-driving-test-data-by-test-centre"),
    "attempts": ("GOV.UK — car driving test pass rates by number of attempts (DVSA, DRT121)", "https://www.gov.uk/government/statistical-data-sets/car-driving-test-data-by-number-of-attempts"),
    "waits": ("GOV.UK — driving test waiting times by test centre (DVSA, DRT122F)", "https://www.gov.uk/government/statistical-data-sets/car-driving-test-data-by-test-centre"),
    "faults_src": ("GOV.UK — top 10 reasons for failing the car driving test (DVSA)", "https://www.gov.uk/government/statistical-data-sets/car-driving-test-data-by-test-centre"),
    "fees": ("GOV.UK — driving test fees", "https://www.gov.uk/driving-test-cost"),
    "bring": ("GOV.UK — driving test: what to take", "https://www.gov.uk/driving-test/what-to-take"),
    "car": ("GOV.UK — driving test: using your own car", "https://www.gov.uk/driving-test/using-your-own-car"),
    "fail": ("GOV.UK — if you fail your driving test", "https://www.gov.uk/driving-test/test-result"),
})


def hav(a, b, c, d):
    r = math.radians; x = math.sin(r(c - a) / 2) ** 2 + math.cos(r(a)) * math.cos(r(c)) * math.sin(r(d - b) / 2) ** 2
    return 3958.8 * 2 * math.asin(math.sqrt(x))


def miles(k): p = POS[k]; return round(hav(TOWN[0], TOWN[1], p[0], p[1]), 1)


def lastwait(k):
    w = [x for x in C[k].get("waits", []) if x.get("med") is not None]
    return w[-1] if w else {"mo": "", "med": None, "in7": None}


def stat(k):
    c = C[k]; y = c["years"][Y]; w = lastwait(k)
    a17 = next((a for a in c.get("age", []) if a["age"] == "17"), None)
    return {"k": k, "name": c["name"], "short": SHORT[k], "p": y["p"], "n": y["n"], "m": y["m"], "f": y["f"],
            "first": c["first"][Y]["p"], "auto": c["auto"][Y]["p"], "med": w["med"], "in7": w["in7"], "wmo": w["mo"].replace("-", " "),
            "cancel": c["cancel"]["total"], "a17": a17["p"] if a17 else None, "mi": miles(k), "pc": POS[k][2],
            "hist": [(yy, c["years"][yy]["p"]) for yy in sorted(c["years"]) if yy >= "2016-17"]}


S = {k: stat(k) for k in C}
NP = NAT["years"][Y]["p"]
fmt = lambda v, u="%": "—" if v is None else f"{v:g}{u}"


def kpis(items):
    return '<section class="sol-sec" style="padding-top:36px"><div class="container"><div class="sol-kpi reveal">' + "".join(f'<div><b>{e(str(a))}</b><span>{e(b)}</span></div>' for a, b in items) + "</div></div></section>"


def table(head, rows, note=""):
    return (f'<div class="sol-wrap reveal"><table class="sol-tbl"><thead><tr>{"".join(f"<th>{h}</th>" for h in head)}</tr></thead><tbody>'
            + "".join("<tr>" + "".join(f"<td>{c}</td>" for c in r) + "</tr>" for r in rows) + "</tbody></table></div>"
            + (f'<p class="sol-note mt-2">{note}</p>' if note else ""))


def more(exclude):
    items = [(f, t) for f, t in NEW if f != exclude] + [(CPAGE(k), f"{SHORT[k]} test centre data") for k in C] + [
        ("driving-test-waiting-times-solihull.html", "Waiting times tracker"), ("top-driving-test-faults-solihull.html", "Top 10 test faults"),
        ("driving-test-rule-changes-2026-solihull.html", "2026 test rule changes"), ("solihull-driving-test-centre-finder.html", "Test centre finder"),
        ("solihull.html", "Every Solihull page")]
    return L.sec("more", "Keep reading", "More for Solihull learners", "", L.chips(items), alt=True)


def hero(eyebrow, h1a, h1b, sub, ticks, first_cta):
    return (eyebrow, f'<span class="w">{h1a}</span> <span class="w w--red">{h1b}</span>', sub, ticks,
            [("red", first_cta[0], first_cta[1], first_cta[2]), ("ghost", "#book", "bi-calendar-check-fill", "Book lessons")])


def page(f, crumb, title, desc, kw, hb, secs, faqs, src):
    assert len(title) <= 60, (f, len(title)); assert 70 <= len(desc) <= 160, (f, len(desc))
    h = I.page(f, crumb, title, desc, kw, hb, secs + [more(f), I.sources(src)], faqs)
    return h if 'name="apple-itunes-app"' in h else h.replace("</head>", APP_TAG + "</head>", 1)   # Safari app banner + app cards, as on every public page


# ───────────────────────── 1. Shirley vs each centre ─────────────────────────
def vs(k):
    a, b = S["shirley"], S[k]; f = f"shirley-vs-{k}-driving-test.html"
    def win(x, y, hi=True):
        if x is None or y is None or x == y: return "Level"
        return a["short"] if (x > y) == hi else b["short"]
    rows = [("Pass rate " + Y, fmt(a["p"]), fmt(b["p"]), win(a["p"], b["p"])),
            ("First-attempt pass rate", fmt(a["first"]), fmt(b["first"]), win(a["first"], b["first"])),
            ("Automatic pass rate", fmt(a["auto"]), fmt(b["auto"]), win(a["auto"], b["auto"])),
            ("17-year-olds' pass rate", fmt(a["a17"]), fmt(b["a17"]), win(a["a17"], b["a17"])),
            (f"Median wait ({a['wmo']})", fmt(a["med"], " wks"), fmt(b["med"], " wks"), win(a["med"], b["med"], hi=False)),
            ("Tests taken " + Y, f"{a['n']:,}", f"{b['n']:,}", "—"),
            ("Tests cancelled by DVSA", f"{a['cancel']:,}", f"{b['cancel']:,}", win(a["cancel"], b["cancel"], hi=False)),
            ("Distance from Solihull town centre", f"{a['mi']} mi", f"{b['mi']} mi", win(a["mi"], b["mi"], hi=False))]
    gap = round(a["p"] - b["p"], 1); hi = a if gap >= 0 else b; lo = b if gap >= 0 else a
    hist = table(["Year", a["short"], b["short"]], [(y, fmt(p), fmt(dict(b["hist"]).get(y))) for y, p in a["hist"]][::-1],
                 "Every car test at each centre, all ages. Source: DVSA via GOV.UK.")
    advice = L.cards([("bi-geo-alt", "Learn where you'll test", f"Most of your lessons should be on the roads around the centre you book. {a['short']} is {a['mi']} miles from Solihull town centre, {b['short']} is {b['mi']} miles."),
                      ("bi-hourglass-split", "Waits move every week", f"DVSA adds new dates at 6am on Mondays. The latest median wait is {fmt(a['med'], ' weeks')} at {a['short']} and {fmt(b['med'], ' weeks')} at {b['short']}."),
                      ("bi-arrow-left-right", "Moving your test", 'Since 2026 a test can only be moved to one of its nearest centres, and you get two changes per booking. <a href="driving-test-rule-changes-2026-solihull.html">The 2026 rules</a>.'),
                      ("bi-bar-chart", "A pass rate isn't the whole story", "Pass rates reflect who tests there as much as the roads. Being ready matters far more than the centre: first-attempt passes are higher everywhere for learners who wait until they're test-ready.")])
    secs = [kpis([(fmt(a["p"]), f"{a['short']} pass rate {Y}"), (fmt(b["p"]), f"{b['short']} pass rate {Y}"), (f"{abs(gap):g} pts", f"gap in favour of {hi['short']}"), (fmt(NP), "Great Britain average")]),
            L.sec("compare", "Head to head", f"{a['short']} vs {b['short']}: the numbers",
                  f"Birmingham (Shirley) against {b['name']}, from DVSA's published data for April 2025 to March 2026.", table(["Measure", a["short"], b["short"], "Better"], rows)),
            L.sec("history", "Ten years", "Pass rate year by year", f"How the two centres have moved since 2016–17.", hist, alt=True),
            L.sec("choose", "Choosing", f"Should a Solihull learner book {a['short']} or {b['short']}?", "", advice)]
    faqs = [(f"Is {a['short']} or {b['short']} easier to pass?", f"In {Y} {hi['short']} had the higher pass rate ({fmt(hi['p'])} against {fmt(lo['p'])}). Pass rates reflect who tests there as much as the routes, so book the centre whose roads you know."),
            (f"Which has the shorter wait, {a['short']} or {b['short']}?", f"The latest DVSA median wait was {fmt(a['med'], ' weeks')} at {a['short']} and {fmt(b['med'], ' weeks')} at {b['short']} ({a['wmo']}). Waits change weekly."),
            (f"How far is {b['short']} test centre from Solihull?", f"About {b['mi']} miles in a straight line from Solihull town centre; {a['short']} is about {a['mi']} miles."),
            ("Can I move my test between these centres?", "Only to one of your booked centre's nearest centres, and only twice per booking, under the 2026 DVSA rules.")]
    t = f"Shirley vs {b['short']} Driving Test: Pass Rates | DriveSQ"
    if len(t) > 60: t = f"Shirley vs {b['short']} Driving Test | DriveSQ"
    return f, page(f, f"Shirley vs {b['short']}", t,
                   f"Birmingham Shirley vs {b['name']}: pass rate {fmt(a['p'])} vs {fmt(b['p'])}, first-time, automatic, waits and distance from Solihull, from DVSA data.",
                   f"shirley vs {b['short'].lower()} driving test, {b['short'].lower()} test centre pass rate, easiest test centre solihull, shirley test centre",
                   hero("DVSA data · Solihull", "Shirley vs", e(b["short"]) + ".", "which test centre suits a Solihull learner?",
                        [("bi-bar-chart", f"{fmt(a['p'])} vs {fmt(b['p'])}"), ("bi-hourglass-split", "Latest waits"), ("bi-geo-alt", "Distance from Solihull")], ("#compare", "bi-bar-chart-fill", "See the numbers")),
                   secs, faqs, ["data", "waits", "rules", "book"])


# ───────────────────────── 2. easiest centre near Solihull ─────────────────────────
def easiest():
    f = "easiest-driving-test-centre-near-solihull.html"
    order = sorted(S.values(), key=lambda s: -s["p"]); best = order[0]
    rows = [(f'{i + 1}', f'<a href="{CPAGE(s["k"])}">{e(s["name"])}</a>', fmt(s["p"]), fmt(s["first"]), fmt(s["auto"]), fmt(s["a17"]), fmt(s["med"], " wks"), f'{s["mi"]} mi')
            for i, s in enumerate(order)]
    secs = [kpis([(best["short"], f"highest pass rate near Solihull ({fmt(best['p'])})"), (order[-1]["short"], f"lowest ({fmt(order[-1]['p'])})"), (fmt(NP), "Great Britain average"), ("7", "centres compared")]),
            L.sec("ranking", "Ranked", "Driving test centres near Solihull, ranked by pass rate",
                  f"All seven centres Solihull learners use, {Y} (April 2025 to March 2026). Tap a centre for its full page.",
                  table(["#", "Centre", "Pass rate", "First attempt", "Automatic", "Age 17", "Median wait", "From Solihull"], rows,
                        f"Median wait is DVSA's latest published month for each centre. Distance is a straight line from Solihull town centre. Source: DVSA via GOV.UK.")),
            L.sec("meaning", "Reading the table", "Does an \"easy\" test centre exist?", "",
                  L.cards([("bi-people", "Who tests there matters", "A centre's pass rate depends on its learners (age, experience, how ready they are) as much as on its roads."),
                           ("bi-signpost-2", "Familiar roads help", "Learners usually do best at the centre whose roundabouts, junctions and dual carriageways they have practised."),
                           ("bi-arrow-left-right", "You can't hop around", 'Under the 2026 rules a booked test can only move to one of its nearest centres, twice. <a href="driving-test-rule-changes-2026-solihull.html">Details</a>.'),
                           ("bi-check2-circle", "Ready beats lucky", f"First-attempt pass rates near Solihull run from {fmt(min(s['first'] for s in order))} to {fmt(max(s['first'] for s in order))}. Booking when you're ready is the biggest lever you control.")]), alt=True),
            L.sec("vs", "Head to head", "Compare Shirley with another centre", "", L.chips([(f"shirley-vs-{k}-driving-test.html", f"Shirley vs {SHORT[k]}") for k in C if k != "shirley"]))]
    faqs = [("What is the easiest driving test centre near Solihull?", f"On DVSA's {Y} figures, {best['name']} had the highest pass rate of the seven centres Solihull learners use, at {fmt(best['p'])}. The best centre for you is the one whose roads you know."),
            ("What is the closest driving test centre to Solihull?", f"Birmingham (Shirley), about {S['shirley']['mi']} miles from Solihull town centre, then {sorted(S.values(), key=lambda s: s['mi'])[1]['name']}."),
            ("What is the pass rate at Shirley driving test centre?", f"{fmt(S['shirley']['p'])} in {Y}, against a Great Britain average of {fmt(NP)}.")]
    return f, page(f, "Easiest test centre near Solihull", "Easiest Driving Test Centre Near Solihull (2026) | DriveSQ",
                   f"The 7 driving test centres near Solihull ranked by DVSA pass rate, first-time and automatic rates, waits and distance. Highest: {best['short']}.",
                   "easiest driving test centre near solihull, easiest test centre birmingham, best driving test centre solihull, test centre pass rates solihull",
                   hero("DVSA data · Solihull", "Easiest test", "centre?", "seven centres near Solihull, ranked",
                        [("bi-trophy", f"Top: {best['short']}"), ("bi-bar-chart", "Pass, first-time, auto"), ("bi-geo-alt", "Distance from Solihull")], ("#ranking", "bi-list-ol", "See the ranking")),
                   secs, faqs, ["data", "waits", "rules"])


# ───────────────────────── 3. is Shirley hard? ─────────────────────────
def shirley_hard():
    f = "is-shirley-driving-test-hard.html"; s = S["shirley"]
    rank = sorted(S.values(), key=lambda x: -x["p"]).index(s) + 1
    hist = table(["Year", "Shirley", "Great Britain"], [(y, fmt(p), fmt(NAT["years"].get(y, {}).get("p"))) for y, p in s["hist"]][::-1], "Source: DVSA via GOV.UK.")
    faults = X["faults"].get("April 2025 to March 2026", [])[:5]
    secs = [kpis([(fmt(s["p"]), f"Shirley pass rate {Y}"), (fmt(NP), "Great Britain average"), (f"{rank} of 7", "among centres near Solihull"), (fmt(s["med"], " wks"), f"median wait ({s['wmo']})")]),
            L.sec("verdict", "The short answer", "Is the Shirley driving test hard?",
                  f"Not by the numbers. Birmingham (Shirley) passed {fmt(s['p'])} of {s['n']:,} car tests in {Y}, "
                  f"{'above' if s['p'] > NP else 'below'} the Great Britain average of {fmt(NP)}. First-attempt candidates passed {fmt(s['first'])}, "
                  f"automatic candidates {fmt(s['auto'])}, and 17-year-olds {fmt(s['a17'])}.",
                  L.cards([("bi-arrow-repeat", "Busy roundabouts", "The A34 Stratford Road and the roads towards the M42 bring multi-lane roundabouts and fast-changing lanes. Practise them until they feel routine."),
                           ("bi-signpost-split", "Independent driving", "About 20 minutes following a sat nav or road signs. Lane choice on the approach to roundabouts is where marks go."),
                           ("bi-eye", "Observation at junctions", "The most common reason for failing in Great Britain. Effective, timed looks at every junction."),
                           ("bi-speedometer2", "Changing limits", "Limits change often between estates, main roads and dual carriageways. Read every sign.")])),
            L.sec("faults", "Where tests are lost", "Top reasons for failing in Great Britain", f"DVSA's most common serious faults, {Y}.",
                  "<ol>" + "".join(f"<li>{e(x)}</li>" for x in faults) + '</ol><p><a href="top-driving-test-faults-solihull.html">All ten, explained for Solihull roads</a></p>', alt=True),
            L.sec("history", "Ten years", "Shirley's pass rate over time", "", hist)]
    faqs = [("Is Shirley a hard test centre?", f"No. Its {Y} pass rate was {fmt(s['p'])}, {'above' if s['p'] > NP else 'below'} the Great Britain average of {fmt(NP)}, and it ranked {rank} of the 7 centres near Solihull."),
            ("What is the first-time pass rate at Shirley?", f"{fmt(s['first'])} in {Y}."),
            ("How long is the wait for a test at Shirley?", f"DVSA's latest median wait was {fmt(s['med'], ' weeks')} ({s['wmo']}). New dates are released at 6am every Monday."),
            ("Where is Shirley driving test centre?", "Birmingham (Shirley) driving test centre is in Shirley, Solihull, postcode B90 4AA.")]
    return f, page(f, "Is the Shirley test hard?", "Is the Shirley Driving Test Hard? Pass Rate Data | DriveSQ",
                   f"Shirley test centre passed {fmt(s['p'])} of tests in {Y} (GB {fmt(NP)}). First-time and automatic rates, waits, ten-year trend and where tests are lost.",
                   "is shirley driving test hard, shirley test centre pass rate, birmingham shirley driving test, shirley test centre solihull",
                   hero("Birmingham (Shirley) · B90", "Is Shirley", "hard?", "what DVSA's own figures say",
                        [("bi-bar-chart", f"{fmt(s['p'])} pass rate"), ("bi-hourglass-split", f"{fmt(s['med'], ' wk')} median wait"), ("bi-graph-up", "Ten-year trend")], ("#verdict", "bi-question-circle", "The answer")),
                   secs, faqs, ["data", "waits", "faults_src"])


# ───────────────────────── 4. what happens on the test ─────────────────────────
STEPS = [("bi-person-badge", "Arrive and check in", "Arrive a few minutes early with your photocard licence. The examiner checks your licence and asks you to sign a declaration about insurance and residency."),
         ("bi-eye", "Eyesight check", "Read a number plate from 20 metres (20.5 metres for an old-style plate). Fail this and the test ends."),
         ("bi-wrench-adjustable", "Tell me question", "One vehicle safety question before you drive, such as how you'd check the tyres."),
         ("bi-car-front", "General driving", "Around 40 minutes in total on varied roads: estates, main roads and dual carriageways, with stops, pulling out and possibly a hill start."),
         ("bi-sign-turn-right", "Independent driving", "About 20 minutes following a sat nav (set up by the examiner) or traffic signs."),
         ("bi-p-square", "One reversing manoeuvre", "Parallel park, park in a bay (forwards or in reverse), or pull up on the right, reverse two car lengths and rejoin."),
         ("bi-sign-stop", "Possibly an emergency stop", "Not every test has one."),
         ("bi-chat-square-text", "Show me question", "One question answered while driving, such as switching on the rear demister."),
         ("bi-clipboard-check", "Your result", "You pass with no more than 15 driving faults and no serious or dangerous faults. The examiner explains your result and any faults.")]


def what_happens():
    f = "what-happens-on-driving-test-solihull.html"
    centres = table(["Centre", "Postcode", "From Solihull", f"Pass rate {Y}"], [(f'<a href="{CPAGE(s["k"])}">{e(s["name"])}</a>', s["pc"] or "—", f'{s["mi"]} mi', fmt(s["p"])) for s in sorted(S.values(), key=lambda x: x["mi"])])
    secs = [L.sec("steps", "Step by step", "What happens on a driving test", "The car test is the same at every centre. This is the order it usually runs in.", L.cards(STEPS)),
            L.sec("centres", "Near Solihull", "Where Solihull learners take the test", "The seven centres within reach, nearest first.", centres, alt=True),
            L.sec("prep", "Getting ready", "How to prepare in Solihull", "",
                  L.chips([("driving-test-day-checklist-solihull.html", "Test day checklist"), ("show-me-tell-me-questions-trainer.html", "Show me, tell me trainer"),
                           ("top-driving-test-faults-solihull.html", "Top 10 faults"), ("solihull-driving-test-readiness-check.html", "Readiness check"),
                           ("is-shirley-driving-test-hard.html", "Is Shirley hard?")]))]
    faqs = [("How long is the driving test?", "About 40 minutes of driving, plus the checks before you set off."),
            ("How many faults can you get and still pass?", "Up to 15 driving faults, and no serious or dangerous faults."),
            ("Is there always an emergency stop?", "No. Some tests include one; many don't."),
            ("Which test centre is closest to Solihull?", f"Birmingham (Shirley), about {S['shirley']['mi']} miles from the town centre (B90 4AA).")]
    return f, page(f, "What happens on the test", "What Happens on a Driving Test in Solihull | DriveSQ",
                   "The UK car driving test step by step: eyesight check, show me tell me, independent driving, manoeuvre and result, plus the 7 centres near Solihull.",
                   "what happens on driving test solihull, driving test solihull, shirley driving test what happens, driving test steps",
                   hero("Driving test · Solihull", "What", "happens?", "the test, step by step",
                        [("bi-clock", "About 40 minutes"), ("bi-sign-turn-right", "20 min independent"), ("bi-clipboard-check", "15 faults max")], ("#steps", "bi-list-ol", "The steps")),
                   secs, faqs, ["test_what", "smtm", "data"])


# ───────────────────────── 5. test day checklist ─────────────────────────
def checklist():
    f = "driving-test-day-checklist-solihull.html"
    items = [("bi-person-vcard", "Your photocard licence", "The UK provisional licence. Without it, the test won't go ahead and you lose the fee."),
             ("bi-car-front", "A car that meets the rules", "Your instructor's car, or your own: taxed, insured for a test, roadworthy, L plates front and back, and an extra interior mirror for the examiner."),
             ("bi-eyeglasses", "Glasses or contacts", "If you need them to read a number plate at 20 metres, wear them."),
             ("bi-alarm", "Time to warm up", "A lesson just before the test settles nerves and gets you used to the traffic that day."),
             ("bi-thermometer-sun", "Weather plan", 'DVSA can cancel for ice, fog or snow. <a href="winter-driving-solihull.html">Winter driving in Solihull</a>.'),
             ("bi-cash-coin", "Know the fee", f"£{FEE} on weekdays, £{FEE_EVE} for evenings, weekends and bank holidays. Change or cancel at least 10 working days before for a refund.")]
    secs = [L.sec("bring", "Before you leave", "Driving test day checklist", "Tick these off the night before.", L.cards(items)),
            L.sec("centres", "Where", "Test centres near Solihull", "", L.chips([(CPAGE(k), S[k]["name"]) for k in sorted(C, key=lambda k: S[k]["mi"])]), alt=True),
            L.sec("on", "On the day", "What happens next", "", '<p>See <a href="what-happens-on-driving-test-solihull.html">what happens on the test</a>, step by step.</p>')]
    faqs = [("What do I need to bring to my driving test?", "Your UK photocard provisional licence and a car that meets the rules (or your instructor's car)."),
            ("Can I use my instructor's car?", "Yes. Most learners do: it is dual-controlled, insured for tests and familiar."),
            ("What if my test is cancelled for bad weather?", "DVSA rebooks you automatically at no cost."),
            ("How much does the driving test cost?", f"£{FEE} on weekdays and £{FEE_EVE} for evenings, weekends and bank holidays.")]
    return f, page(f, "Test day checklist", "Driving Test Day Checklist for Solihull Learners | DriveSQ",
                   f"What to bring and check on your driving test day in Solihull: licence, car rules, glasses, weather and the £{FEE}/£{FEE_EVE} fee, plus the centres near you.",
                   "driving test checklist solihull, what to bring to driving test, driving test day solihull, shirley test centre what to bring",
                   hero("Test day · Solihull", "Test day", "checklist.", "everything to sort the night before",
                        [("bi-person-vcard", "Licence"), ("bi-car-front", "Car rules"), ("bi-cash-coin", f"£{FEE} / £{FEE_EVE}")], ("#bring", "bi-check2-square", "The checklist")),
                   secs, faqs, ["bring", "car", "fees", "cancel"])


# ───────────────────────── 6. how many lessons ─────────────────────────
def how_many():
    f = "how-many-driving-lessons-solihull.html"
    secs = [kpis([("45 hrs", "average professional lessons (DVSA)"), ("22 hrs", "average private practice (DVSA)"), (fmt(S["shirley"]["first"]), "first-time pass rate at Shirley"), ("£35", "DriveSQ hourly rate")]),
            L.sec("average", "The average", "How many driving lessons do you need?",
                  "DVSA says learners who pass have had, on average, about 45 hours of lessons with an instructor and 22 hours of private practice. Your number depends on you.",
                  L.cards([("bi-person-check", "Practice between lessons", "Private practice with a family member cuts the paid hours most learners need."),
                           ("bi-calendar-week", "Regular lessons", "Two hours a week, every week, beats long gaps where skills fade."),
                           ("bi-gear", "Automatic or manual", f"Automatic learners often need fewer hours to be test-ready. Automatic candidates at Shirley passed {fmt(S['shirley']['auto'])} in {Y}."),
                           ("bi-geo-alt", "Practise local roads", "Time on the roads around your test centre: Stratford Road, the M42 junctions and busy roundabouts.")])),
            L.sec("plan", "Plan it", "Build your own plan", "", L.chips([("solihull-learner-driver-lesson-plan.html", "Week-by-week lesson plan"), ("solihull-driving-test-readiness-check.html", "Am I ready?"),
                                                                     ("solihull-pass-by-date-planner.html", "Pass-by-date planner"), ("solihull-learner-driver-cost-calculator.html", "Cost calculator")]), alt=True)]
    faqs = [("How many lessons does it take to pass in Solihull?", "DVSA's national average is about 45 hours of lessons plus 22 hours of private practice. Many learners need fewer, some more."),
            ("How many hours a week should I have?", "Around two hours a week, plus private practice if you can, keeps progress steady."),
            ("Can I pass with fewer lessons?", "Yes, especially with regular private practice, an automatic car or previous experience.")]
    return f, page(f, "How many lessons?", "How Many Driving Lessons Do You Need? Solihull | DriveSQ",
                   "DVSA's average is 45 hours of lessons plus 22 hours of practice. What changes the number for Solihull learners, and tools to plan your own.",
                   "how many driving lessons solihull, how many lessons to pass, driving lessons hours solihull, how long to learn to drive solihull",
                   hero("Learning to drive · Solihull", "How many", "lessons?", "the DVSA average, and what changes it",
                        [("bi-clock-history", "45 + 22 hours"), ("bi-calendar-week", "2 hrs a week"), ("bi-tools", "Free planners")], ("#average", "bi-calculator", "The answer")),
                   secs, faqs, ["hours", "data"])


# ───────────────────────── 7. failed test, retake ─────────────────────────
def retake():
    f = "failed-driving-test-retake-solihull.html"; at = X["attempts_2526"]
    rows = [(k + (" attempts" if k != "1" else " (first)"), f'{v["n"]:,}', fmt(v["p"])) for k, v in at.items()]
    waits = table(["Centre", "Median wait", "Month"], [(f'<a href="{CPAGE(s["k"])}">{e(s["name"])}</a>', fmt(s["med"], " wks"), s["wmo"]) for s in sorted(S.values(), key=lambda x: (x["med"] is None, x["med"] or 0))])
    secs = [kpis([(fmt(at["2"]["p"]), "pass rate on a second attempt (GB)"), (f"£{FEE}", "weekday retake fee"), (f"{min(s['med'] for s in S.values() if s['med'])} wks", "shortest median wait nearby"), ("10 days", "working days' notice for a refund")]),
            L.sec("next", "What to do now", "Failed your driving test in Solihull?", "Most people who fail pass next time. This is what to do in the first week.",
                  L.cards([("bi-journal-text", "Read your fault sheet", "The examiner's report shows each serious fault and where it happened. Bring it to your next lesson."),
                           ("bi-calendar-plus", "Book the retake", "You can book straight away, but the test date must be at least 10 working days after the one you failed."),
                           ("bi-bullseye", "Fix the faults, not everything", "Focused lessons on the exact faults, on the same roads, work best."),
                           ("bi-arrow-repeat", "Keep driving", "Don't stop lessons while you wait for a date: skills fade fast.")])),
            L.sec("attempts", "DVSA data", "Pass rate by attempt (Great Britain)", f"Car tests, {Y}.", table(["Attempt", "Tests", "Pass rate"], rows), alt=True),
            L.sec("waits", "Waits near Solihull", "How long until your retake?", "DVSA's latest median wait at each centre.", waits)]
    faqs = [("How soon can I retake my driving test?", "The new test must be at least 10 working days after the one you failed. You can book it straight away."),
            ("How much is a driving test retake?", f"The same as any test: £{FEE} on weekdays, £{FEE_EVE} for evenings, weekends and bank holidays."),
            ("Are you more likely to pass on your second attempt?", f"Second-attempt candidates in Great Britain passed {fmt(at['2']['p'])} in {Y}, about the same as first attempts ({fmt(at['1']['p'])}).")]
    return f, page(f, "Failed test? Retake", "Failed Your Driving Test? Solihull Retake Guide | DriveSQ",
                   f"Failed your test in Solihull? The 10-working-day rule, the £{FEE} retake fee, pass rate by attempt and current waits at the 7 centres near you.",
                   "failed driving test solihull, driving test retake solihull, rebook driving test, second driving test pass rate",
                   hero("After the test · Solihull", "Failed?", "Retake.", "what to do in the first week",
                        [("bi-calendar-plus", "10 working days"), ("bi-cash-coin", f"£{FEE} retake"), ("bi-hourglass-split", "Waits nearby")], ("#next", "bi-arrow-right-circle", "What to do")),
                   secs, faqs, ["fail", "attempts", "waits", "fees"])


NEW = [(f"shirley-vs-{k}-driving-test.html", f"Shirley vs {SHORT[k]}") for k in C if k != "shirley"] + [
    ("easiest-driving-test-centre-near-solihull.html", "Easiest test centre near Solihull"), ("is-shirley-driving-test-hard.html", "Is the Shirley test hard?"),
    ("what-happens-on-driving-test-solihull.html", "What happens on the test"), ("driving-test-day-checklist-solihull.html", "Test day checklist"),
    ("how-many-driving-lessons-solihull.html", "How many lessons?"), ("failed-driving-test-retake-solihull.html", "Failed test? Retake guide")]
MARK = "<!-- DSQ-SOLIHULL-B2 -->"
APP_TAG = '<meta name="apple-itunes-app" content="app-id=6840467373"><script src="/dsq-app-promo.js?v=20261130" defer></script>'


def link_existing():
    """one chip row on the Solihull hub, the 7 centre pages and the related Solihull guides (idempotent)."""
    st = "display:inline-block;margin:0 8px 8px 0;padding:8px 14px;border:1px solid rgba(209,10,17,.35);border-radius:999px;font-size:.85rem;text-decoration:none"
    chips = '<div style="display:flex;flex-wrap:wrap">' + "".join(f'<a href="{h}" style="{st}">{e(t)}</a>' for h, t in NEW) + "</div>"   # inline styles: the older Solihull pages have no chip CSS
    block = MARK + chips + MARK.replace("<!--", "<!--/")
    n = 0
    targets = ["solihull.html", "driving-lessons-solihull.html", "solihull-driving-test-centres-data.html", "solihull-driving-test-centre-finder.html",
               "driving-test-waiting-times-solihull.html", "top-driving-test-faults-solihull.html", "first-time-pass-rate-solihull.html"] + [CPAGE(k) for k in C]
    for t in targets:
        p = os.path.join(HERE, t)
        if not os.path.exists(p): continue
        h = open(p, encoding="utf-8").read()
        h = re.sub(r'<section class="sol-sec"[^>]*><div class="container"><span class="eye"[^>]*>More for Solihull learners</span>(?:' + re.escape(MARK) + ".*?" + re.escape(MARK.replace("<!--", "<!--/")) + r')?</div></section>\n?', "", h, flags=re.S)   # the whole section, so re-runs leave nothing behind
        sec = f'<section class="sol-sec" style="padding:28px 0"><div class="container"><span class="eye" style="display:block;margin-bottom:10px">More for Solihull learners</span>{block}</div></section>'
        end = "</main>" if "</main>" in h else "<footer" if "<footer" in h else None   # the older Solihull pages have no <main>
        if not end: continue
        h = h.replace(end, sec + "\n" + end, 1); open(p, "w", encoding="utf-8").write(h); n += 1
    return n


def main():
    out = dict([vs(k) for k in C if k != "shirley"] + [easiest(), shirley_hard(), what_happens(), checklist(), how_many(), retake()])
    for f, h in out.items(): open(os.path.join(HERE, f), "w", encoding="utf-8").write(h)
    sm = os.path.join(HERE, "sitemap-1.xml"); x = open(sm, encoding="utf-8").read()
    for f in out:
        loc = f"<loc>{L.SITE}/{f}</loc>"
        x = re.sub(re.escape(loc) + r"<lastmod>[^<]*</lastmod>", loc + f"<lastmod>{TODAY}</lastmod>", x) if loc in x else x.replace("</urlset>", f"  <url>{loc}<lastmod>{TODAY}</lastmod></url>\n</urlset>")
    open(sm, "w", encoding="utf-8").write(x)
    print("wrote", len(out), "pages | linked from", link_existing(), "pages")


if __name__ == "__main__":
    main()
