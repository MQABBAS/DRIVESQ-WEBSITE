#!/usr/bin/env python3
"""DriveSQ — Bolton data pages (same format as the Solihull pages: title → booking card → pass photos → information).
  bolton-driving-test-centre-pass-rate-wait-time.html   Bolton DTC deep dive (DVSA DRT122A-F)
  bolton-area-driving-test-centres-compared.html        Bolton vs the 6 nearest centres + 'which centre suits me'
  bolton-theory-test-pass-rates.html                    Bolton theory test centre (DVSA DRT112A)
  bolton-road-accident-statistics.html                  Bolton road casualties vs the other GM boroughs (DfT RAS0403)
Data: _data/dvsa_centres_gm.json (build_dvsa_centres.py <ods> gm) and _data/bolton_extra.json (build_bolton_extra.py <csv>).
Run:  python3 generate_bolton.py"""
import importlib.util, json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
_s = importlib.util.spec_from_file_location("dt", os.path.join(HERE, "generate_dvsa_topics.py"))
DT = importlib.util.module_from_spec(_s); _s.loader.exec_module(DT)
L, e, kpis, card, CHART, TODAY = DT.L, DT.e, DT.kpis, DT.card, DT.CHART, DT.TODAY
G = L.G
import dsq_photos as PH

GMJ = json.load(open(os.path.join(HERE, "_data", "dvsa_centres_gm.json")))
C, NAT = GMJ["centres"], GMJ["national"]
X = json.load(open(os.path.join(HERE, "_data", "bolton_extra.json")))
LOCS = json.load(open(os.path.join(HERE, "_data", "dvsa_locations_bolton.json")))
Y = "2025-26"
NEAR = ["bolton", "atherton", "bury", "chorley", "blackburn", "cheetham-hill", "rochdale"]
SHORT = {"bolton": "Bolton", "atherton": "Atherton", "bury": "Bury", "chorley": "Chorley", "blackburn": "Blackburn", "cheetham-hill": "Cheetham Hill", "rochdale": "Rochdale",
         "west-didsbury": "West Didsbury", "sale": "Sale", "bredbury": "Bredbury"}
COLS = {"bolton": "#D10A11", "atherton": "#2563eb", "bury": "#16a34a", "chorley": "#d97706", "blackburn": "#7c3aed", "cheetham-hill": "#0891b2", "rochdale": "#db2777"}
HUB = "driving-lessons-bolton.html"
PLACE = "Bolton"
EXAMPLE_PC = "BL1 1RU"   # generate_wythenshawe.py reuses this module with PLACE/HUB changed
MOVE = [("atherton", 6), ("bury", 7), ("cheetham-hill", 11)]   # GOV.UK: centres a Bolton test can be moved to, approx. miles
F_TOWN = "bolton-town-centre-driving-guide-bus-lanes.html"
F_TC, F_CMP, F_TH, F_RD = "bolton-driving-test-centre-pass-rate-wait-time.html", "bolton-area-driving-test-centres-compared.html", "bolton-theory-test-pass-rates.html", "bolton-road-accident-statistics.html"
SRC = {"dvsa": ("DVSA — Car driving test and theory test data by centre (DRT122A–F, DRT112A)", "https://www.gov.uk/government/statistical-data-sets/driving-test-and-theory-test-data-cars"),
       "finder": ("GOV.UK — Find a driving test centre (DVSA)", "https://www.gov.uk/find-driving-test-centre"),
       "rules": ("GOV.UK — Changes to driving test booking rules in 2026", "https://www.gov.uk/guidance/changes-to-driving-test-booking-rules-in-2026"),
       "cancel": ("GOV.UK — Claim expenses if DVSA cancelled your driving test", "https://www.gov.uk/guidance/claim-expenses-if-dvsa-cancelled-your-driving-test"),
       "theory": ("GOV.UK — Book your theory test", "https://www.gov.uk/book-theory-test"),
       "move": ("GOV.UK — Check which driving test centres you can move your test to (updated 15 October 2026)", "https://www.gov.uk/government/publications/check-which-driving-test-centres-you-can-move-your-test-to/check-which-driving-test-centres-you-can-move-your-test-to"),
       "release": ("GOV.UK — Driving test appointments: release dates and finding earlier tests", "https://www.gov.uk/guidance/driving-test-appointments-release-dates-and-finding-earlier-tests"),
       "foi": ("DVSA FOI release — most times a candidate has failed a practical test at Bolton DTC since 2004", "https://www.gov.uk/government/publications/the-most-times-a-candidate-has-failed-a-motorcycle-and-car-practical-driving-test-at-bolton-dtc-since-2004/the-most-times-a-candidate-has-failed-a-motorcycle-and-car-practical-driving-test-at-bolton-dtc-since-2004"),
       "ras": ("DfT — Road safety statistics data tables (RAS0403: casualties by local authority)", "https://www.gov.uk/government/statistical-data-sets/reported-road-accidents-vehicles-and-casualties-tables-for-great-britain"),
       "bl_news": ("Bolton Council — Bus lane enforcement ramps up in Bolton (3 October 2023)", "https://www.bolton.gov.uk/news/article/1626/bus-lane-enforcement-ramps-up-in-bolton"),
       "bl_list": ("Bolton Council — Bus lane locations and hours of operation (PDF)", "https://www.bolton.gov.uk/downloads/file/5203/bus-lane-locations-and-hours-of-operation"),
       "bl_pcn": ("Bolton Council — Pay a bus lane penalty charge", "https://www.bolton.gov.uk/parking-permits/pay-bus-lane-penalty-charge-notice-pcn"),
       "bl_gate": ("Bolton Council — PHV in bus lane/gate (Deansgate bus gate, 18 September 2024)", "https://www.bolton.gov.uk/directory-record/5709/phv-in-bus-lanegate"),
       "mte": ("Bolton Council — Moving traffic enforcement consultation (2023)", "https://www.bolton.gov.uk/directory-record/4182/moving-traffic-enforcement-offenses-consultation"),
       "20mph": ("Bolton Council — Twenty's plenty for Bolton (16 February 2017)", "https://www.bolton.gov.uk/news/article/28/twenty-s-plenty-for-bolton"),
       "tce": ("Bolton Council — Active travel improvements in Bolton town centre (consultation closed 27 March 2026)", "https://www.bolton.gov.uk/directory-record/6924/active-travel-have-your-say-on-walking-and-cycling-improvements-in-bolton-town-centre"),
       "caz": ("GOV.UK — Government backs local plans for clean air in Greater Manchester (23 January 2025)", "https://www.gov.uk/government/news/government-backs-local-plans-for-clean-air-in-greater-manchester--2"),
       "hc141": ("The Highway Code — rule 141 (bus lanes)", "https://www.gov.uk/guidance/the-highway-code/using-the-road-159-to-203"),
       "rasrep": ("DfT — Reported road casualties Great Britain: final results 2025", "https://www.gov.uk/government/statistics/reported-road-casualties-great-britain-annual-report-2025")}
OPTS = ["Manual Lessons", "Automatic Lessons", "Intensive Course", "Test Preparation", "Pass Plus", "Theory Help"]
CSS = ("<style>.rs-split{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:22px;align-items:start}@media (max-width:900px){.rs-split{grid-template-columns:1fr}}"
       ".bt-pick{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px}.bt-rank{display:grid;gap:8px}.bt-rank div{display:grid;grid-template-columns:34px 1fr auto;gap:10px;align-items:center;background:#fff;border:1px solid #eee;border-radius:12px;padding:10px 12px}"
       ".bt-rank b{font-family:Oswald,sans-serif}.bt-rank i{font-style:normal;display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:#111;color:#fff;font-weight:700}.bt-rank div:first-child i{background:#D10A11}"
       ".bt-rank small{display:block;color:#777;font-size:.76rem}"
       "@media (max-width:700px){.bt-cent thead{display:none}.bt-cent tr{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px 10px;padding:12px 4px;border-bottom:1px solid #eee}"
       ".bt-cent td{border:0!important;padding:0!important}.bt-cent td:first-child,.bt-cent td:last-child{grid-column:1/-1}.bt-cent td[data-l]::before{content:attr(data-l);display:block;font-size:.66rem;color:#888;text-transform:uppercase;letter-spacing:.5px}}</style>")


def sources(keys, note="Official statistics on GOV.UK (Open Government Licence v3.0). Checked November 2026."):
    return L.sec("sources", "Sources", "Where this data comes from", note, '<ul style="font-size:.88rem">' + "".join(f'<li><a href="{SRC[k][1]}" target="_blank" rel="noopener">{e(SRC[k][0])}</a></li>' for k in keys) + "</ul>", alt=True)


def more(exclude):
    items = [(F_TC, "Bolton test centre data"), (F_CMP, "Bolton-area centres compared"), (F_TH, "Bolton theory test pass rates"), (F_RD, "Bolton road safety data"),
             (F_TOWN, "Bolton bus lanes & town centre"), ("driving-lesson-prices-bolton.html", "Bolton prices & cost calculator"), ("driving-lessons-students-bolton.html", "Student lessons in Bolton"), ("bolton-driving-test-routes-guide.html", "Bolton test routes guide"), ("automatic-driving-lessons-bolton.html", "Automatic lessons in Bolton"),
             ("intensive-driving-course-bolton.html", "Intensive courses in Bolton"), (HUB, "Driving lessons in Bolton")]
    try: ar = L.chips([(AF[w], w) for w in AF if AF[w] != exclude])
    except NameError: ar = ""
    return L.sec("more", "Keep reading", "More for Bolton learners", "", L.chips([x for x in items if x[0] != exclude]) +
                 ('<h3 style="font-family:Oswald,sans-serif;font-size:1.1rem;margin-top:18px">Bolton neighbourhoods</h3>' + ar if ar else ""))


def photos(picks, title="Recent DriveSQ passes"):
    return L.sec("passes", "Real learners", title, "Real DriveSQ learners on the day they passed.", PH.gallery(picks))


def faq_block(faqs):
    return L.faq_html(faqs).replace("Driving lessons in Solihull: FAQs", f"{PLACE} learners: FAQs")


def crumbs(name, f):
    return {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": L.SITE + "/"},
            {"@type": "ListItem", "position": 2, "name": PLACE, "item": f"{L.SITE}/{HUB}"}, {"@type": "ListItem", "position": 3, "name": name, "item": f"{L.SITE}/{f}"}]}


def dataset(name, desc, creator, src):
    return {"@context": "https://schema.org", "@type": "Dataset", "name": name, "description": desc, "creator": {"@type": "GovernmentOrganization", "name": creator},
            "license": "https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/", "isBasedOn": src, "spatialCoverage": "Bolton, Greater Manchester"}


def portal_sec():
    return L.sec("portal", "Free with your lessons", "The DriveSQ Student Portal",
                 "Every DriveSQ learner gets free access to the Student Portal — your theory revision, test prep and lesson progress in one app on your phone.",
                 L.cards([("bi-journal-check", "700+ theory questions", "DVSA-style questions across all 14 official categories, each with an explanation."),
                          ("bi-stopwatch", "14 timed mock tests", "Full 50-question mocks with instant results, so you know when you're ready to book the real thing."),
                          ("bi-camera-video", "Hazard perception", "Practise spotting developing hazards — the part of the theory test most people underestimate."),
                          ("bi-graph-up-arrow", "Lessons & progress", "Your lesson log, progress charts, test countdowns and a test-readiness checklist your instructor updates."),
                          ("bi-wifi-off", "Works offline", "Revise on the bus or between lectures — no signal needed."),
                          ("bi-bell", "Lesson alerts & chat", "Lessons your instructor books appear in the app straight away, with a reminder before each one, and you can message your instructor in the app."),
                          ("bi-calendar-event", "Test date & results", "Keep your test date, centre and result in one place, with a countdown to the big day.")]) +
                 '<div class="dsqx-ctas mt-3"><a class="dsqx-btn dsqx-btn--red" href="https://apps.apple.com/gb/app/id6840467373" target="_blank" rel="noopener"><i class="bi bi-apple me-1"></i>Get the iPhone app</a><a class="dsqx-btn dsqx-btn--ghost" href="drivesq-student-portal.html"><i class="bi bi-phone me-1"></i>See inside the portal</a><a class="dsqx-btn dsqx-btn--ghost" href="student.html"><i class="bi bi-box-arrow-in-right me-1"></i>Student log in</a></div>', alt=True)


APP_TAG = '<meta name="apple-itunes-app" content="app-id=6840467373"><script src="/dsq-app-promo.js?v=20261130" defer></script>'
RECRUIT = re.compile(r"^(join-driving-instructor|become-(a-)?driving-instructor|driving-instructor-(jobs|training)|driving-school-franchise|independent-vs-franchise|adi-vs-pdi)")


def build(f, crumb, title, desc, kw, hero, secs, faqs, data, script, extra_schema, picks):
    if RECRUIT.match(f):  # instructor-recruitment pages get the ADI join form, never the learner booking form
        booking = '<div id="book"><div id="dsqJoinMount" data-dsq-join></div><script src="/dsq-join-form.js?v=20261203" defer></script></div>'
    else:
        booking = '<div class="sol-form" id="book">' + G.form(f"Book driving lessons in {PLACE}", "A real person replies, usually within the hour. Goes straight to the DriveSQ team.", OPTS) + "</div>"
    schema = [L.faq_schema(faqs), crumbs(crumb, f), PH.schema(L.SITE, picks)] + extra_schema
    i = next((k for k, x in enumerate(secs) if 'id="passes"' in x), len(secs))
    secs = secs[:i] + [portal_sec()] + secs[i:]
    html = L.page(f, title, desc, kw, schema, hero, [CSS] + secs + [faq_block(faqs), booking])
    html = html.replace("Driving lessons in Solihull", f"Driving lessons in {PLACE}").replace("B90 4AA", EXAMPLE_PC)
    if RECRUIT.match(f): html = html.replace("Book lessons</", "Apply to join</")
    if 'name="apple-itunes-app"' not in html:  # Safari "Get the app" banner + app cards, as on every other public page
        html = html.replace("</head>", APP_TAG + "</head>", 1)
    return html.replace("</body>", f'<script type="application/json" id="pdata">{json.dumps(data)}</script>\n{CHART}\n<script>(function(){{var D=JSON.parse(document.getElementById("pdata").textContent);{script}}})();</script>\n</body>', 1)


def rules_sec(alt=False):
    alts = " · ".join(f"<b>{SHORT[k]}</b> (about {mi} miles, {C[k]['years'][Y]['p']}% pass rate, {lastwait(k)['med']}-week wait)" for k, mi in MOVE)
    return L.sec("rules", "2026 booking rules", "What the new rules mean for a Bolton test",
                 "DVSA changed how car tests are booked in 2026. For Bolton learners, this is what matters:",
                 L.cards([("bi-arrow-left-right", "Moving your test", f"A Bolton test can only be moved to one of its three nearest centres: {alts}."),
                          ("bi-2-circle", "Only 2 changes", "Since 31 March 2026 you get two changes per booking. Use them carefully."),
                          ("bi-person-lock", "Only you can book", "Since 12 May 2026 only the learner can book or manage the test on GOV.UK — and paid bot or 'cancellation finder' services are banned."),
                          ("bi-calendar-week", "When new dates appear", "DVSA releases a new week of tests at 6am every Monday, about 24 weeks ahead. Most centres have no cancellation list."),
                          ("bi-cash-coin", "Refunds", "Cancel at least 10 full working days before the test for a full refund.")]), alt=alt)

def short_title(*opts):
    """first option that fits in 60 characters, with ' | DriveSQ' when there's room"""
    for o in opts:
        if len(o + " | DriveSQ") <= 60: return o + " | DriveSQ"
    for o in opts:
        if len(o) <= 60: return o
    return opts[-1][:60]


def lastwait(k): return [w for w in C[k]["waits"] if w["med"] is not None][-1]
def lab(y): return y[2:4] + "/" + y[5:]


# ─────────────────────── A. Bolton test centre deep dive ───────────────────────
def test_centre():
    b = C["bolton"]; yb = b["years"][Y]; gb = NAT["years"][Y]
    years = sorted(b["years"]); fb, ab = b["first"][Y], b["auto"][Y]
    an, ap = ab["n"], ab["p"]; mn = yb["n"] - an; mp = round(100 * (yb["pass"] - round(an * ap / 100)) / mn, 1)
    w = lastwait("bolton"); wm = w["mo"].replace("-", " ")
    best_age = max(b["age"], key=lambda a: a["p"]); age17 = next((a for a in b["age"] if a["age"] == "17"), None)
    cc = b["cancel"]; per = round(1000 * cc["total"] / yb["n"], 1); gbper = round(1000 * NAT["cancel"]["total"] / NAT["years"][Y]["n"], 1)
    rank = sorted(NEAR, key=lambda k: -C[k]["years"][Y]["p"]); pos = rank.index("bolton") + 1
    mo_best = max(b["months"], key=lambda m: m["p"]); mo_worst = min(b["months"], key=lambda m: m["p"])
    hist = [b["years"][y]["p"] for y in years]; hi_y = years[hist.index(max(hist))]
    waits = [x for x in b["waits"] if x["med"] is not None]
    secs = [
        kpis([(yb["p"], 1, "%", f"Bolton pass rate {Y} ({yb['n']:,} tests)"), (gb["p"], 1, "%", "Great Britain average"), (w["med"], 1, " wks", f"median wait, {wm}"), (fb["p"], 1, "%", "first-time pass rate")]),
        L.sec("trend", "Thirteen years", f"Bolton has beaten the national pass rate in {sum(1 for y in years if NAT['years'].get(y) and b['years'][y]['p'] > NAT['years'][y]['p'])} of {len(years)} years",
              f"Every car test at Bolton since {years[0]}, against Great Britain. Its best year was {hi_y} ({max(hist)}%). In {Y}, Bolton ranked {pos} of the {len(NEAR)} centres around Bolton.",
              card("chYears", '<p class="small text-muted mt-2 mb-0">Red: Bolton · Black dashed: Great Britain. 2020-21 was disrupted by lockdowns.</p>')),
        L.sec("months", "Month by month", f"{Y}: from {mo_worst['p']}% to {mo_best['p']}%",
              f"Pass rate for each month of {Y} at Bolton. Best: {mo_best['mo']} ({mo_best['p']}%). Lowest: {mo_worst['mo']} ({mo_worst['p']}%). Small monthly samples swing — don't pick a test month on this alone.",
              card("chMonths"), alt=True),
        L.sec("who", "Who passes", "By age, gender and gearbox", f"Bolton {Y}: men {yb['m']}%, women {yb['f']}%. Automatic {ap}% ({an:,} tests) against about {mp}% manual (derived from DVSA totals).",
              '<div class="rs-split">' + card("chAge", f'<p class="small text-muted mt-2 mb-0">Pass rate by age at Bolton, {Y}. Highest: age {best_age["age"]} ({best_age["p"]}%).</p>') +
              card("chGear", '<p class="small text-muted mt-2 mb-0">Manual = all passes minus automatic passes, divided by manual tests.</p>') + "</div>"),
        L.sec("first", "First time", f"{fb['p']}% pass first time — {fb['zero']} with zero faults",
              f"Of {fb['n']:,} first attempts at Bolton in {Y}, {fb['p']}% passed (Great Britain {NAT['first'][Y]['p']}%). {fb['zero']} people passed their first test without a single driving fault.",
              L.cards([("bi-1-circle", "First attempt matters", "First-time passes save the retest fee, another wait and more lessons. We only put learners in for a test when mock tests say they're ready."),
                       ("bi-stars", f"{fb['zero']} clean sheets", "A zero-fault pass is rare. It comes from planning ahead, steady speed and textbook observations — exactly what we drill."),
                       ("bi-clipboard-check", "Mock tests on real routes", 'Our mock tests use roads around the Bolton centre. See the <a href="bolton-driving-test-routes-guide.html">Bolton test routes guide</a>.')]), alt=True),
        L.sec("waits", "Waiting times", f"{w['med']} weeks: the median wait in {wm}",
              f"Median weeks from booking to test at Bolton, every month DVSA has published since {waits[0]['mo'].replace('-', ' ')}. In {wm}, {round(w['in7']) if w.get('in7') is not None else '—'}% of tests were taken within 7 weeks of booking.",
              card("chWait")),
        L.sec("cancel", "Cancellations", f"DVSA cancelled {cc['total']} Bolton tests in {Y}",
              f"That's {per} per 1,000 tests (Great Britain {gbper}). Reasons: examiner sickness {cc['medical']}, examiner leave {cc['leave']}, weather {cc['weather']}.",
              L.cards([("bi-calendar-plus", "Free new date", "DVSA rebooks you at no cost, and its change doesn't count towards your two allowed changes."),
                       ("bi-cash-coin", "Claim your costs", "If DVSA cancels with less than 3 full working days' notice you can claim expenses such as up to 2 hours of lessons — not for bad weather or poor light."),
                       ("bi-snow", "Winter mornings", "Check your email and texts on the morning of the test in ice or fog.")]), alt=True),
        rules_sec(),
        L.sec("history", "Did you know?", "Two facts from DVSA's own records", "From a DVSA freedom-of-information release about Bolton test centre:",
              L.cards([("bi-arrow-repeat", "23 attempts", "The most car practical tests one person has taken at Bolton since 2004 was 23 — and they then passed. Persistence pays, but good preparation pays sooner."),
                       ("bi-bicycle", "No motorbike tests since 2009", "Motorcycle tests haven't been held at Bolton since April 2009, so the site is cars only.")]), alt=True),
        L.sec("nearby", "Nearby", "How Bolton compares with the centres around it", f'Bolton ranked {pos} of {len(NEAR)} for pass rate in {Y}. <a href="{F_CMP}">Compare all seven in detail</a>.', card("chNear")),
        photos((3, 4, 9, 7, 8), "Recent DriveSQ passes"),
        more(F_TC), sources(("dvsa", "rules", "move", "release", "cancel", "foi"))]
    faqs = [("What is the pass rate at Bolton driving test centre?", f"{yb['p']}% in {Y}, from {yb['n']:,} car tests (DVSA). The Great Britain average was {gb['p']}%."),
            ("How long is the wait for a driving test in Bolton?", f"DVSA's median wait at Bolton was {w['med']} weeks in {wm} — half of tests that month had been booked less than {w['med']} weeks before."),
            ("Is Bolton an easy test centre?", f"It's close to average: {yb['p']}% against {gb['p']}% nationally, and {pos} of the {len(NEAR)} centres around Bolton in {Y}. Being well prepared matters far more than the centre."),
            ("What's the first-time pass rate at Bolton?", f"{fb['p']}% of first attempts passed in {Y}, and {fb['zero']} learners passed first time with zero faults."),
            ("Can I move my Bolton driving test to another centre?", "Only to one of the three nearest centres: Atherton (about 6 miles), Bury (about 7 miles) or Cheetham Hill (about 11 miles), according to GOV.UK. You get two changes per booking."),
            ("Do automatic learners pass less at Bolton?", f"Yes, slightly: automatic {ap}% against about {mp}% manual in {Y}. Nationally automatic was {NAT['auto'][Y]['p']}%.")]
    data = {"years": [lab(y) for y in years], "b": hist, "gb": [NAT["years"].get(y, {}).get("p") for y in years],
            "months": [{"label": m["mo"][:3] + " " + m["mo"][-2:], "value": m["p"], "note": f'{m["n"]:,} tests', "hi": m["mo"] == mo_best["mo"]} for m in b["months"]],
            "age": [{"label": "Age " + a["age"], "value": a["p"], "note": f'{a["n"]:,} tests', "hi": a["age"] == best_age["age"]} for a in b["age"]],
            "gear": [{"label": "Manual (derived)", "value": mp, "note": f"{mn:,} tests"}, {"label": "Automatic", "value": ap, "note": f"{an:,} tests", "hi": True}, {"label": "Automatic — Great Britain", "value": NAT["auto"][Y]["p"]}],
            "wl": [x["mo"][:3] + " " + x["mo"][-2:] for x in waits], "wv": [x["med"] for x in waits],
            "near": [{"label": SHORT[k], "value": C[k]["years"][Y]["p"], "hi": k == "bolton", "note": f'{C[k]["years"][Y]["n"]:,} tests'} for k in rank]}
    script = """DSQCharts.line(document.getElementById('chYears'),{label:'Bolton pass rate by year',unit:'%',series:[{name:'Bolton',color:'#D10A11',pts:D.years.map(function(l,i){return[l,D.b[i]];})},{name:'Great Britain',color:'#111',dash:1,pts:D.years.map(function(l,i){return[l,D.gb[i]];})}]});
DSQCharts.bars(document.getElementById('chMonths'),D.months,{unit:'%',max:70});DSQCharts.bars(document.getElementById('chAge'),D.age,{unit:'%',max:80});DSQCharts.bars(document.getElementById('chGear'),D.gear,{unit:'%',max:70});
DSQCharts.line(document.getElementById('chWait'),{label:'Median wait',min:0,digits:1,series:[{name:'Bolton median wait (weeks)',color:'#D10A11',pts:D.wl.map(function(l,i){return[l,D.wv[i]];})}]});DSQCharts.bars(document.getElementById('chNear'),D.near,{unit:'%',max:70});"""
    hero = L.hero("Official DVSA data · Bolton", '<span class="w">Bolton</span> <span class="w w--red">Test</span> <span class="w">Centre.</span>', "pass rates, waiting times, cancellations and who passes — all the official data",
                  [("bi-graph-up", f"{yb['p']}% pass rate"), ("bi-hourglass-split", f"{w['med']}-week median wait"), ("bi-calendar3", f"{len(years)} years of data")],
                  [("red", "#trend", "bi-bar-chart", "See the data"), ("ghost", "#book", "bi-calendar-check-fill", "Book lessons")])
    desc = f"Bolton driving test centre from official DVSA data: {yb['p']}% pass rate in {Y} ({yb['n']:,} tests), {w['med']}-week median wait ({wm}), first-time passes, pass rate by age, automatic vs manual and DVSA cancellations."
    return F_TC, build(F_TC, "Bolton test centre data", "Bolton Driving Test Centre: Pass Rate & Waits 2026 | DriveSQ", desc,
                       "bolton driving test centre pass rate, bolton test centre waiting times, bolton driving test centre, bolton pass rate 2026, bolton first time pass rate",
                       hero, secs, faqs, data, script, [dataset("Bolton driving test centre statistics", desc, "Driver and Vehicle Standards Agency", SRC["dvsa"][1])], (3, 4, 9, 7, 8))


# ─────────────────────── B. centres around Bolton compared ───────────────────────
def compare():
    row = {}
    for k in NEAR:
        c = C[k]; y = c["years"][Y]; w = lastwait(k)
        row[k] = {"name": SHORT[k], "p": y["p"], "n": y["n"], "first": c["first"][Y]["p"], "auto": c["auto"][Y]["p"], "wait": w["med"], "in7": w.get("in7"),
                  "cpk": round(1000 * c["cancel"]["total"] / y["n"], 1), "zero": c["first"][Y]["zero"], "m": y["m"], "f": y["f"]}
    wm = lastwait("bolton")["mo"].replace("-", " ")
    fast = min(NEAR, key=lambda k: row[k]["wait"]); hi = max(NEAR, key=lambda k: row[k]["p"]); lo = min(NEAR, key=lambda k: row[k]["p"])
    tbl = "".join(f'<tr{" style=" + chr(34) + "font-weight:700;background:rgba(209,10,17,.06)" + chr(34) if k == "bolton" else ""}><td>{e(SHORT[k])}</td><td>{row[k]["p"]}%</td><td>{row[k]["first"]}%</td><td>{row[k]["auto"]}%</td><td>{row[k]["wait"]} wks</td><td>{row[k]["cpk"]}</td><td>{row[k]["n"]:,}</td></tr>'
                  for k in sorted(NEAR, key=lambda k: -row[k]["p"]))
    recent = [x["mo"] for x in C["bolton"]["waits"] if x["mo"].endswith("2025") or x["mo"].endswith("2026")]
    ws = {k: {x["mo"]: x["med"] for x in C[k]["waits"]} for k in NEAR}
    tool = ('<div class="sol-card reveal" style="padding:20px"><b style="font-family:Oswald,sans-serif;font-size:1.1rem">What matters most to you?</b><p class="sol-note mb-2">Ranks the seven centres on DVSA\'s latest figures.</p>'
            '<div class="bt-pick" id="btPick"><button type="button" class="dsqx-btn dsqx-btn--red" data-k="p">Highest pass rate</button><button type="button" class="dsqx-btn dsqx-btn--ghost" data-k="wait">Shortest wait</button>'
            '<button type="button" class="dsqx-btn dsqx-btn--ghost" data-k="first">First-time passes</button><button type="button" class="dsqx-btn dsqx-btn--ghost" data-k="auto">Automatic pass rate</button>'
            '<button type="button" class="dsqx-btn dsqx-btn--ghost" data-k="cpk">Fewest DVSA cancellations</button></div><div class="bt-rank" id="btRank"></div></div>')
    secs = [
        kpis([(row["bolton"]["p"], 1, "%", "Bolton pass rate"), (row[hi]["p"], 1, "%", f"highest: {SHORT[hi]}"), (row[fast]["wait"], 1, " wks", f"shortest wait: {SHORT[fast]} ({wm})"), (len(NEAR), 0, "", "centres compared")]),
        L.sec("pick", "Choose", "Which test centre suits you?", "Tap what matters most. Remember: since 2026 you can only move a test to one of the three centres nearest the one you booked.", tool),
        rules_sec(alt=True),
        L.sec("table", "Side by side", f"The seven centres around Bolton ({Y})", f"Pass rates and cancellations are April 2025 – March 2026; waits are DVSA's median for {wm}. Cancellations are per 1,000 tests.",
              f'<div class="sol-wrap reveal"><table class="sol-tbl"><thead><tr><th>Centre</th><th>Pass rate</th><th>First time</th><th>Automatic</th><th>Median wait</th><th>DVSA cancellations</th><th>Tests</th></tr></thead><tbody>{tbl}</tbody></table></div>', alt=True),
        L.sec("where", "Where they are", "Addresses, tests and access (DVSA)", "Straight from GOV.UK's Find a driving test centre service.",
              '<div class="sol-grid">' + "".join(f'<div class="sol-card reveal"><i class="bi bi-geo-alt"></i><b>{e(SHORT[k])}</b><span>{e(LOCS["practical"][k]["addr"])}<br><small>Tests: {e(LOCS["practical"][k]["types"])}{" · ♿ wheelchair access" if LOCS["practical"][k]["wheelchair"] else ""}</small></span></div>' for k in NEAR) + "</div>"),
        L.sec("waits", "Waits since 2025", "Waiting times move fast", "Median weeks from booking to test, every month since January 2025.", card("chW")),
        L.sec("read", "Reading the numbers", "What the differences really mean", "",
              L.cards([("bi-people", "Who tests there matters", f"A centre's pass rate reflects its learners as much as its roads. {SHORT[lo]} ({row[lo]['p']}%) and {SHORT[hi]} ({row[hi]['p']}%) serve very different areas."),
                       ("bi-signpost-2", "Learn the roads you'll test on", "Testing near where you learn means familiar junctions and roundabouts. We teach on the roads around the centre you book."),
                       ("bi-hourglass", "A short wait isn't everything", "A fast date is only useful if you're ready. A failed test costs another fee and another wait."),
                       ("bi-gear", "Automatic learners", "Automatic pass rates are lower at every centre here — partly because of who chooses automatic. Prepare with mock tests either way.")]), alt=True),
        photos((0, 1, 2, 5, 6), "Recent DriveSQ passes"),
        more(F_CMP), sources(("dvsa", "finder", "rules", "move", "release"))]
    faqs = [("Which test centre near Bolton has the highest pass rate?", f"{SHORT[hi]}, at {row[hi]['p']}% in {Y}. Bolton was {row['bolton']['p']}% (DVSA)."),
            ("Which test centre near Bolton has the shortest wait?", f"In {wm}, {SHORT[fast]} had the shortest median wait ({row[fast]['wait']} weeks). Bolton's was {row['bolton']['wait']} weeks."),
            ("Can I take my driving test at a different centre?", "You can book any centre. Once booked, you can only move it to one of the three nearest centres — for a Bolton test that's Atherton, Bury or Cheetham Hill (GOV.UK) — and you get two changes."),
            ("Is Atherton easier than Bolton?", f"Not on DVSA's figures: Atherton passed {row['atherton']['p']}% in {Y} against Bolton's {row['bolton']['p']}%.")]
    data = {"rows": row, "order": NEAR, "cols": COLS, "labels": [m[:3] + " " + m[-2:] for m in recent], "ws": {k: [ws[k].get(m) for m in recent] for k in NEAR}, "names": SHORT}
    script = """var lab={p:['pass rate','%',-1],wait:['median wait',' wks',1],first:['first-time pass rate','%',-1],auto:['automatic pass rate','%',-1],cpk:['DVSA cancellations per 1,000 tests','',1]};
function rank(k){var o=D.order.slice().sort(function(a,b){return (D.rows[a][k]-D.rows[b][k])*lab[k][2];});document.getElementById('btRank').innerHTML=o.map(function(c,i){var r=D.rows[c];return '<div><i>'+(i+1)+'</i><span><b>'+r.name+'</b><small>'+r.n.toLocaleString('en-GB')+' tests · pass '+r.p+'% · wait '+r.wait+' wks</small></span><b>'+r[k]+lab[k][1]+'</b></div>';}).join('');
[].forEach.call(document.querySelectorAll('#btPick button'),function(b){b.className='dsqx-btn '+(b.getAttribute('data-k')===k?'dsqx-btn--red':'dsqx-btn--ghost');});}
document.getElementById('btPick').addEventListener('click',function(e){var b=e.target.closest('button');if(b)rank(b.getAttribute('data-k'));});rank('p');
DSQCharts.line(document.getElementById('chW'),{label:'Median waits',min:0,digits:1,series:D.order.map(function(k){return{name:D.names[k],color:D.cols[k],pts:D.labels.map(function(l,i){return[l,D.ws[k][i]];})};})});"""
    hero = L.hero("Official DVSA data · Bolton area", '<span class="w">Bolton-area</span> <span class="w w--red">test centres</span> <span class="w">compared.</span>', "Bolton, Atherton, Bury, Chorley, Blackburn, Cheetham Hill and Rochdale side by side",
                  [("bi-trophy", "Pass rates"), ("bi-hourglass-split", "Waiting times"), ("bi-sliders", "Pick what matters")], [("red", "#pick", "bi-sliders", "Find my centre"), ("ghost", "#book", "bi-calendar-check-fill", "Book lessons")])
    desc = f"Compare the driving test centres around Bolton on DVSA data: pass rates ({SHORT[hi]} {row[hi]['p']}%, Bolton {row['bolton']['p']}%), waiting times ({SHORT[fast]} {row[fast]['wait']} weeks), first-time and automatic pass rates and cancellations."
    return F_CMP, build(F_CMP, "Bolton-area centres compared", "Test Centres Near Bolton Compared (2026) | DriveSQ", desc,
                        "driving test centres near bolton, easiest test centre near bolton, atherton vs bolton test centre, bury test centre pass rate, chorley test centre pass rate, shortest driving test wait bolton",
                        hero, secs, faqs, data, script, [dataset("Driving test centres near Bolton compared", desc, "Driver and Vehicle Standards Agency", SRC["dvsa"][1])], (0, 1, 2, 5, 6))


# ─────────────────────── C. theory test ───────────────────────
def theory():
    T = X["theory"]["centres"]; gbT = X["theory"]["gb"]; b = T["Bolton"]; yb = b["years"][Y]; g = gbT[Y]
    ys = sorted(b["years"]); gys = sorted(gbT)
    mbest = max(b["months"], key=lambda m: m["p"]); mlow = min(b["months"], key=lambda m: m["p"])
    cmp_ = sorted(T, key=lambda c: -T[c]["years"][Y]["p"])
    secs = [
        kpis([(yb["p"], 1, "%", f"Bolton theory pass rate {Y}"), (g["p"], 1, "%", "Great Britain"), (yb["n"], 0, "", "theory tests taken at Bolton"), (yb["f"], 1, "%", "women at Bolton (men " + str(yb["m"]) + "%)")]),
        L.sec("why", "The hardest part?", f"Fewer than half pass the theory test in Bolton", f"In {Y}, {yb['p']}% of {yb['n']:,} car theory tests at the Bolton centre were passes — below the Great Britain rate of {g['p']}%. Nationally the theory pass rate has fallen from {gbT[gys[0]]["p"]}% in {gys[0]} to {g["p"]}% today.",
              '<div class="rs-split">' + card("chCmp", "<p class='small text-muted mt-2 mb-0'>Pass rate at nearby theory centres, " + Y + ".</p>") + card("chGB", "<p class='small text-muted mt-2 mb-0'>Great Britain theory pass rate since 2007-08.</p>") + "</div>"),
        L.sec("months", "Month by month", f"From {mlow['p']}% to {mbest['p']}%", f"Bolton theory pass rate each month of {Y}. Men and women shown separately — women passed more often in every month.", card("chMo"), alt=True),
        L.sec("pass", "How to pass first time", "What actually works", "",
              L.cards([("bi-journal-check", "Free Student Portal", "Every DriveSQ learner gets 700+ practice questions and 14 full 50-question mock tests with instant feedback."),
                       ("bi-camera-video", "Hazard perception", "Clips score 0–5 each; you need 44 of 75. Respond as soon as you see a hazard developing — and keep responding as it develops."),
                       ("bi-bar-chart-steps", "Book when you're scoring 47+", "The pass mark is 43 of 50 for multiple choice. Book once you're consistently above it in mocks."),
                       ("bi-car-front", "Learn it on the road", "Questions on stopping distances, signs and junctions stick far better when your instructor shows you them on real Bolton roads.")])),
        photos((8, 0, 3, 5, 1)),
        more(F_TH), sources(("dvsa", "theory"))]
    faqs = [("What is the theory test pass rate in Bolton?", f"{yb['p']}% in {Y}, from {yb['n']:,} car theory tests at the Bolton theory test centre (DVSA). Great Britain: {g['p']}%."),
            ("Is the Bolton theory test centre harder than others?", f"It's slightly below average: Bolton {yb['p']}%, Manchester {T['Manchester']['years'][Y]['p']}%, Stockport {T['Stockport']['years'][Y]['p']}% and Preston {T['Preston']['years'][Y]['p']}% in {Y}. Every centre uses the same national test."),
            ("What's the pass mark for the theory test?", "43 out of 50 for the multiple-choice part, and 44 out of 75 for hazard perception. You must pass both at the same sitting."),
            ("How do I book my theory test?", "On GOV.UK. You need a provisional licence first. Choose any theory test centre — Bolton, Manchester or Stockport are the nearest for most Bolton learners.")]
    data = {"cmp": [{"label": c, "value": T[c]["years"][Y]["p"], "hi": c == "Bolton", "note": f'{T[c]["years"][Y]["n"]:,} tests'} for c in cmp_] + [{"label": "Great Britain", "value": g["p"]}],
            "gl": [lab(y) for y in gys], "gv": [gbT[y]["p"] for y in gys], "ml": [m["mo"] for m in b["months"]], "mm": [m["m"] for m in b["months"]], "mf": [m["f"] for m in b["months"]], "mt": [m["p"] for m in b["months"]]}
    script = """DSQCharts.bars(document.getElementById('chCmp'),D.cmp,{unit:'%',max:60});DSQCharts.line(document.getElementById('chGB'),{label:'GB theory pass rate',unit:'%',min:30,series:[{name:'Great Britain',color:'#111',pts:D.gl.map(function(l,i){return[l,D.gv[i]];})}]});
DSQCharts.line(document.getElementById('chMo'),{label:'Bolton theory monthly',unit:'%',min:30,max:50,series:[{name:'All',color:'#D10A11',pts:D.ml.map(function(l,i){return[l,D.mt[i]];})},{name:'Women',color:'#7c3aed',dash:1,pts:D.ml.map(function(l,i){return[l,D.mf[i]];})},{name:'Men',color:'#2563eb',dash:1,pts:D.ml.map(function(l,i){return[l,D.mm[i]];})}]});"""
    hero = L.hero("Official DVSA data · Bolton", '<span class="w">Bolton</span> <span class="w w--red">Theory</span> <span class="w">Test.</span>', "pass rates at the Bolton theory centre — and how to pass first time",
                  [("bi-journal-check", f"{yb['p']}% pass rate"), ("bi-people", f"{yb['n']:,} tests a year"), ("bi-mortarboard", "700+ free practice questions")], [("red", "#why", "bi-bar-chart", "See the data"), ("ghost", "#book", "bi-calendar-check-fill", "Book lessons")])
    desc = f"Bolton theory test pass rate from DVSA data: {yb['p']}% in {Y} from {yb['n']:,} tests, below the Great Britain {g['p']}%. Monthly figures, men vs women, nearby centres and how to pass first time."
    return F_TH, build(F_TH, "Bolton theory test pass rates", "Bolton Theory Test Pass Rate 2026 & How to Pass | DriveSQ", desc,
                       "bolton theory test pass rate, theory test centre bolton, bolton theory test, theory test pass rate manchester, how to pass theory test first time",
                       hero, secs, faqs, data, script, [dataset("Bolton theory test centre pass rates", desc, "Driver and Vehicle Standards Agency", SRC["dvsa"][1])], (8, 0, 3, 5, 1))


# ─────────────────────── D. road casualties ───────────────────────
def roads():
    R = X["roads"]; yrs = R["years"]; B = R["boroughs"]; b = B["Bolton"]
    c25, c16, k25, k16 = b["cas"]["n"][-1], b["cas"]["n"][0], b["ksi"]["n"][-1], b["ksi"]["n"][0]
    rate = b["cas"]["rate"][-1]; rk = sorted(B, key=lambda k: B[k]["cas"]["rate"][-1]); pos = rk.index("Bolton") + 1
    localshare = round(100 * b["local_col"][-1] / b["col"]["n"][-1])
    U = b["users"]; ped = U["Pedestrian"]["All casualties"]; cyc = U["Pedal Cyclist"]["All casualties"]; moto = U["Motor Cyclist"]["All casualties"]; car = U["Car Occupant"]["All casualties"]
    tbl = "".join(f'<tr{" style=" + chr(34) + "font-weight:700;background:rgba(209,10,17,.06)" + chr(34) if k == "Bolton" else ""}><td>{k}</td><td>{B[k]["cas"]["n"][-1]:,}</td><td>{B[k]["cas"]["rate"][-1]:.0f}</td><td>{B[k]["ksi"]["n"][-1]}</td><td>{B[k]["ksi"]["rate"][-1]:.1f}</td></tr>' for k in rk)
    utab = "".join(f'<tr><td>{u.replace("Veh", "vehicle")}</td><td>{v["All casualties"][0]}</td><td><b>{v["All casualties"][-1]}</b></td><td>{v["KSI (unadjusted)"][-1]}</td></tr>' for u, v in sorted(U.items(), key=lambda x: -x[1]["All casualties"][-1]))
    secs = [
        kpis([(c25, 0, "", "people hurt on Bolton roads in 2025"), (k25, 0, "", "killed or seriously injured"), (rate, 0, "", "casualties per billion vehicle miles"), (localshare, 0, "%", "of collisions on council-run roads")]),
        L.sec("trend", "Ten years", f"Casualties down {round(100 * (c16 - c25) / c16)}% since 2016 — serious injuries up",
              f"All reported casualties in Bolton fell from {c16} (2016) to {c25} (2025). Killed or seriously injured went from {k16} to {k25}; part of that rise reflects changes in how police record injury severity (DfT).",
              '<div class="rs-split">' + card("chT", '<p class="small text-muted mt-2 mb-0">Red: all casualties · Black: killed or seriously injured.</p>') +
              '<div class="sol-wrap reveal"><table class="sol-tbl"><thead><tr><th>Year</th><th>Collisions</th><th>Casualties</th><th>KSI</th><th>Killed</th></tr></thead><tbody>' +
              "".join(f'<tr><td>{y}</td><td>{b["col"]["n"][i]}</td><td>{b["cas"]["n"][i]}</td><td>{b["ksi"]["n"][i]}</td><td>{b["killed"]["n"][i]}</td></tr>' for i, y in reversed(list(enumerate(yrs)))) + "</tbody></table></div></div>"),
        L.sec("gm", "Greater Manchester", f"Bolton ranks {pos} of 10 boroughs per mile driven (1 = safest)",
              "Casualties per billion vehicle miles, 2025 — the fairest way to compare places with different traffic levels. Lower is safer.",
              card("chB") + f'<div class="sol-wrap reveal mt-3"><table class="sol-tbl"><thead><tr><th>Borough (2025)</th><th>Casualties</th><th>Per bn vehicle miles</th><th>KSI</th><th>KSI per bn miles</th></tr></thead><tbody>{tbl}</tbody></table></div>', alt=True),
        L.sec("users", "Who gets hurt", f"Pedestrians: {ped[-1]} hurt in 2025", "Casualties on Bolton roads by road user.",
              '<div class="rs-split">' + card("chU") + f'<div class="sol-wrap reveal"><table class="sol-tbl"><thead><tr><th>Road user</th><th>2016</th><th>2025</th><th>KSI 2025</th></tr></thead><tbody>{utab}</tbody></table></div></div>'),
        L.sec("lessons", "What it means for your lessons", f"{localshare}% of Bolton collisions happen on everyday local roads",
              f"In 2025, {b['local_col'][-1]} of {b['col']['n'][-1]} reported collisions in Bolton were on council-managed roads — not the M61 or other National Highways roads. Those are the town-centre streets, ring road and estates learners drive every week.",
              L.cards([("bi-person-walking", f"Pedestrians ({ped[-1]})", "Busy town-centre crossings, school gates and parked cars: we train early scanning and speed that gives you time to stop."),
                       ("bi-bicycle", f"Cyclists ({cyc[-1]})", "Give at least 1.5 m when passing (Highway Code rule 163) and check left before turning — every lesson."),
                       ("bi-speedometer2", f"Motorcyclists ({moto[-1]})", "Look properly before pulling out at junctions and roundabouts — bikes are easy to miss."),
                       ("bi-car-front", f"Car occupants ({car[-1]})", f"Down from {car[0]} in 2016. Safe gaps, speed for the conditions and no phone keep you out of these figures.")]), alt=True),
        photos((6, 2, 4, 7, 9)),
        more(F_RD), L.sec("sources", "Sources", "Where this data comes from", "Department for Transport table RAS0403 — reported road casualties by local authority, final 2025 figures (Open Government Licence v3.0). Only collisions reported to the police are included. Checked November 2026.",
                          '<ul style="font-size:.88rem">' + "".join(f'<li><a href="{SRC[k][1]}" target="_blank" rel="noopener">{e(SRC[k][0])}</a></li>' for k in ("rasrep", "ras")) + "</ul>", alt=True)]
    faqs = [("How many road accidents were there in Bolton in 2025?", f"{b['col']['n'][-1]} reported road collisions, with {c25} people hurt — {k25} killed or seriously injured and {b['killed']['n'][-1]} killed (DfT RAS0403)."),
            ("Are Bolton's roads getting safer?", f"Total casualties fell from {c16} in 2016 to {c25} in 2025, but killed-or-seriously-injured casualties rose from {k16} to {k25}, partly because of changes in how police record severity."),
            ("How does Bolton compare with the rest of Greater Manchester?", f"Bolton had {rate:.0f} casualties per billion vehicle miles in 2025 — {pos} of the 10 Greater Manchester boroughs from safest. Manchester was highest ({B['Manchester']['cas']['rate'][-1]:.0f}), {rk[0]} lowest ({B[rk[0]]['cas']['rate'][-1]:.0f})."),
            ("Where do most crashes happen in Bolton?", f"On local roads: {localshare}% of 2025 collisions were on council-managed roads rather than the M61 or other National Highways roads.")]
    data = {"y": [str(x) for x in yrs], "ca": b["cas"]["n"], "ksi": b["ksi"]["n"],
            "bo": [{"label": k, "value": B[k]["cas"]["rate"][-1], "hi": k == "Bolton", "note": f'{B[k]["cas"]["n"][-1]:,} casualties'} for k in rk],
            "u": [{"label": u.replace("Veh", "vehicle"), "value": v["All casualties"][-1], "hi": u == "Pedestrian"} for u, v in sorted(U.items(), key=lambda x: -x[1]["All casualties"][-1]) if v["All casualties"][-1] >= 3]}
    script = """var P=function(a){return D.y.map(function(l,i){return[l,a[i]];});};DSQCharts.line(document.getElementById('chT'),{label:'Bolton casualties',min:0,digits:0,series:[{name:'All casualties',color:'#D10A11',pts:P(D.ca)},{name:'Killed or seriously injured',color:'#111',pts:P(D.ksi)}]});
DSQCharts.bars(document.getElementById('chB'),D.bo,{digits:0,max:520});DSQCharts.bars(document.getElementById('chU'),D.u,{digits:0});"""
    hero = L.hero("Official DfT data · 2016–2025", '<span class="w">Bolton</span> <span class="w w--red">road</span> <span class="w">safety.</span>', "ten years of crash and casualty data — and what it means for learners",
                  [("bi-graph-down", f"{round(100 * (c16 - c25) / c16)}% fewer casualties"), ("bi-geo", "vs 9 GM boroughs"), ("bi-shield-check", "Final 2025 figures")], [("red", "#trend", "bi-graph-up", "See the data"), ("ghost", "#book", "bi-calendar-check-fill", "Book lessons")])
    desc = f"Bolton road casualties from official DfT data: {c25} people hurt and {k25} killed or seriously injured in 2025. Ten-year trends, Greater Manchester comparison and what it means for learner drivers."
    return F_RD, build(F_RD, "Bolton road safety data", "Bolton Road Accident Statistics 2016–2025 | DriveSQ", desc,
                       "bolton road accidents, bolton road accident statistics, bolton crash statistics, most dangerous roads bolton, bolton road safety, greater manchester road casualties",
                       hero, secs, faqs, data, script, [dataset("Bolton road casualties 2016–2025", desc, "Department for Transport", SRC["ras"][1])], (6, 2, 4, 7, 9))


# Bolton Council bus lane list (PDF, checked 9 Nov 2026): road, where, hours ('peak' = Mon–Fri 07:00–10:00 and 16:00–19:00)
LANES = [("Newbrook Road", "west side, near Wellington Road and Fletcher Street", "peak"),
         ("St Helens Road", "east side, approaching Plodder Lane", "peak"), ("St Helens Road", "west side, Plodder Lane to Sonning Drive", "peak"),
         ("St Helens Road", "north side, Campbell Road towards Dean Church Lane", "peak"), ("St Helens Road", "south-east side, Henry Lee Street to Morris Green Lane", "peak"),
         ("St Helens Road", "south-west side, Blackledge Street to Church Avenue", "peak"),
         ("Derby Street", "north-west side, Peace Street to University Way", "peak"), ("Derby Street", "north-west side, Willows Lane to Gibbon Street", "peak"),
         ("Deane Road", "north side, Gilnow Lane to Salisbury Street", "peak"),
         ("Knowsley Street", "east side, St George's Road to Corporation Street", "all"), ("St George's Road", "south side, Bridge Street to Knowsley Street", "all"),
         ("Bridge Street", "east side, St George's Street to Bow Street", "all"), ("Deansgate (bus gate)", "between Bradshawgate and Crown Street", "all"),
         ("Great Moor Street", "Bradshawgate to Mawdsley Street", "all")]
BOXES = ["Blackburn Road / Lawson Street", "Trinity Street / Newport Street", "Topp Way / Higher Bridge Street", "Bridge Street / St George's Street", "Cricketers Way / Leigh Road"]


def town():
    f = F_TOWN; npk = sum(1 for l in LANES if l[2] == "peak"); nall = len(LANES) - npk
    tool = ('<div class="sol-card reveal" style="padding:20px"><div style="display:flex;flex-wrap:wrap;gap:10px;align-items:end;margin-bottom:12px">'
            '<label style="font-size:.8rem">Day<br><select id="blDay" class="form-select form-select-sm"><option value="1">Monday</option><option value="2">Tuesday</option><option value="3">Wednesday</option><option value="4">Thursday</option><option value="5">Friday</option><option value="6">Saturday</option><option value="0">Sunday</option></select></label>'
            '<label style="font-size:.8rem">Time<br><input id="blTime" type="time" class="form-control form-control-sm" value="08:30"></label>'
            '<button type="button" class="dsqx-btn dsqx-btn--red" id="blNow">Right now</button><span id="blSum" style="font-weight:700"></span></div>'
            '<div class="sol-wrap"><table class="sol-tbl" style="margin-top:0"><thead><tr><th>Bus lane</th><th>Where</th><th>Hours</th><th>At that time</th></tr></thead><tbody id="blRows"></tbody></table></div>'
            '<p class="sol-note mt-2 mb-0">Hours from Bolton Council\'s published list. Always follow the times on the blue sign at the start of each lane — signs and temporary orders override this table.</p></div>')
    secs = [
        kpis([(len(LANES), 0, "", "bus lanes in Bolton borough"), (nall, 0, "", "enforced 24 hours a day"), (70, 0, "", "£ penalty (£35 if paid in 21 days)"), (2500, 0, "", "residential streets at 20mph (2017)")]),
        L.sec("checker", "Bus lane checker", "Is that bus lane in force right now?",
              f"All {len(LANES)} bus lanes Bolton Council lists. {npk} work at peak times (Monday–Friday 7–10am and 4–7pm); {nall} — mostly in the town centre — are enforced all day, every day. Pick a day and time, or tap “Right now”.", tool),
        L.sec("rules", "Cameras and fines", "Cameras have enforced Bolton's bus lanes since 9 October 2023",
              "Before then, enforcement relied on traffic wardens and the police. Now automatic number plate recognition cameras catch every vehicle in a bus lane during its hours.",
              L.cards([("bi-camera-video", "£70 penalty", "Bolton Council posts a £70 Penalty Charge Notice to the registered keeper — reduced by 50% to £35 if paid within 21 days."),
                       ("bi-sign-stop", "Deansgate bus gate: 24/7", "The bus gate on Deansgate (Bradshawgate to Crown Street) is enforceable at all times. The council reported one survey day with over 600 vehicles driving through it."),
                       ("bi-taxi-front", "Private hire can't use them", "Bolton Council has reminded private hire drivers they can't enter bus lanes or bus gates in Bolton — only vehicles the signs allow."),
                       ("bi-book", "Highway Code rule 141", "Don't drive or stop in a bus lane during its hours of operation unless the signs say you may. Outside those hours you can use the lane.")]), alt=True),
        L.sec("boxes", "Yellow boxes", "Five box junctions the council wants cameras on",
              "In 2023 Bolton Council consulted on taking over moving-traffic enforcement (box junctions, banned turns) from Greater Manchester Police, starting with five junctions. Whether or not cameras are live when you drive, the rule is the same: don't enter the box unless your exit is clear (turning right is the exception when only oncoming traffic stops you).",
              '<div class="sol-grid">' + "".join(f'<div class="sol-card reveal"><i class="bi bi-grid-3x3"></i><b>{e(x)}</b><span>Proposed camera site, 2023 consultation</span></div>' for x in BOXES) + "</div>"),
        L.sec("20mph", "20mph", "Two-thirds of residential roads are 20mph",
              "By February 2017 almost 2,500 residential streets — around 50,000 households — had a 20mph limit. The first phase covered every residential road in Farnworth, Great Lever, Halliwell, Kearsley, Little Lever and Darcy Lever, Rumworth, and Tonge with the Haulgh; more have followed.",
              L.cards([("bi-speedometer", "Read the limit, not the road", "A wide road can still be 20mph. Look for the repeater signs and the start/end signs at each zone — examiners notice."),
                       ("bi-house", "Estates and schools", "20mph zones are where children, parked cars and junctions are closest together. Keep scanning and keep a speed you can stop from."),
                       ("bi-gear", "Gear choice", "In a manual, 20mph usually means second or third gear. Practise smooth, steady speed — no coasting.")]), alt=True),
        L.sec("changes", "What's changing", "Town-centre roadworks and changes to plan around",
              "",
              L.cards([("bi-cone-striped", "Town Centre East — Phase One (2026)", "Bolton Council says its Town Centre East walking and cycling improvements, consulted on in 2020, will be built in 2026. Expect layout changes and temporary signs around the east of the centre."),
                       ("bi-bicycle", "Phase Two consulted (closed March 2026)", "Further walking and cycling changes linking the town centre with Queens Park and Central, and Halliwell, funded by the City Region Sustainable Transport Settlement."),
                       ("bi-wind", "No Clean Air Zone charge", "The government backed Greater Manchester's investment-led clean air plan in January 2025 — there's no charging Clean Air Zone for drivers."),
                       ("bi-bus-front", "Bee Network buses", "Bolton's buses are run by the Bee Network — expect frequent buses pulling out at stops and bus lanes. Give them priority when it's safe.")])),
        photos((0, 7, 4, 2, 6)),
        more(F_TOWN),
        sources(("bl_list", "bl_news", "bl_pcn", "bl_gate", "mte", "20mph", "tce", "caz", "hc141"), "Bolton Council and GOV.UK pages, checked 9 November 2026.")]
    faqs = [("How many bus lanes are there in Bolton?", f"Bolton Council lists {len(LANES)} bus lanes across the borough: {npk} operate Monday–Friday 7–10am and 4–7pm, and {nall} in the town centre operate all day, every day."),
            ("How much is a bus lane fine in Bolton?", "£70, reduced by 50% to £35 if you pay within 21 days of the Penalty Charge Notice being served (Bolton Council)."),
            ("When is the Deansgate bus gate in Bolton enforced?", "At all times — 24 hours a day, Monday to Sunday, between Bradshawgate and Crown Street."),
            ("Can I drive in a Bolton bus lane outside its hours?", "Yes. Outside the times shown on the blue sign at the start of the lane, you can drive in it (Highway Code rule 141). The peak-hours lanes in Bolton are Monday–Friday 7–10am and 4–7pm."),
            ("Are there yellow box junction cameras in Bolton?", "Bolton Council consulted in 2023 on enforcing five box junctions with cameras: Blackburn Road/Lawson Street, Trinity Street/Newport Street, Topp Way/Higher Bridge Street, Bridge Street/St George's Street and Cricketers Way/Leigh Road. Never enter a box unless your exit is clear.")]
    data = {"lanes": [{"r": a, "w": b, "h": c} for a, b, c in LANES]}
    script = """var dS=document.getElementById('blDay'),tS=document.getElementById('blTime');
function on(h,d,m){if(h==='all')return true;if(d<1||d>5)return false;return (m>=420&&m<600)||(m>=960&&m<1140);}
function draw(){var d=+dS.value,p=tS.value.split(':'),m=(+p[0])*60+(+p[1]),n=0;document.getElementById('blRows').innerHTML=D.lanes.map(function(l){var a=on(l.h,d,m);if(a)n++;return '<tr><td><b>'+l.r+'</b></td><td>'+l.w+'</td><td>'+(l.h==='all'?'All day, every day':'Mon–Fri 7–10am, 4–7pm')+'</td><td>'+(a?'<b style="color:#D10A11">⛔ In force — keep out</b>':'<span style="color:#16a34a;font-weight:700">✓ Not in force</span>')+'</td></tr>';}).join('');
document.getElementById('blSum').textContent=n+' of '+D.lanes.length+' bus lanes in force';}
function now(){var t=new Date(new Date().toLocaleString('en-US',{timeZone:'Europe/London'}));dS.value=String(t.getDay());tS.value=('0'+t.getHours()).slice(-2)+':'+('0'+t.getMinutes()).slice(-2);draw();}
dS.onchange=draw;tS.oninput=draw;document.getElementById('blNow').onclick=now;now();"""
    hero = L.hero("Bolton Council data · checked Nov 2026", '<span class="w">Driving in</span> <span class="w w--red">Bolton</span> <span class="w">town centre.</span>', "bus lanes, the Deansgate bus gate, box junctions and 20mph — with a live bus lane checker",
                  [("bi-camera-video", f"{len(LANES)} bus lanes"), ("bi-clock", "Live 'in force now' check"), ("bi-cone-striped", "2026 changes")], [("red", "#checker", "bi-clock", "Check a bus lane"), ("ghost", "#book", "bi-calendar-check-fill", "Book lessons")])
    desc = f"Driving in Bolton town centre: all {len(LANES)} bus lanes and their hours with a live 'in force now' checker, the 24/7 Deansgate bus gate, £70 fines, box junction cameras, 20mph zones and 2026 roadworks — from Bolton Council."
    return f, build(f, "Bolton town centre driving guide", "Bolton Bus Lanes & Town Centre Driving Guide | DriveSQ", desc,
                    "bolton bus lanes, bolton bus lane times, bolton bus lane fine, deansgate bus gate bolton, bolton yellow box junction, driving in bolton town centre, bolton 20mph",
                    hero, secs, faqs, data, script, [], (0, 7, 4, 2, 6))


# ─────────────────────── F. inner Bolton neighbourhood pages (one per council ward) ───────────────────────
A = json.load(open(os.path.join(HERE, "_data", "bolton_areas.json")))["wards"]
LOCS = json.load(open(os.path.join(HERE, "_data", "dvsa_locations_bolton.json")))
SHORT["chadderton"] = "Chadderton"
SLUG = {w: re.sub(r"[^a-z]+", "-", w.lower().replace("&", "")).strip("-") for w in A}
AF = {w: f"driving-lessons-{SLUG[w]}-bolton.html" for w in A}
PH1 = {"Great Lever", "Halliwell", "Rumworth", "Tonge with the Haulgh", "Little Lever & Darcy Lever"}   # Bolton Council's first 20mph phase (2017)
LANE_TXT = {k: v for k, v in [(l[0].replace(" (bus gate)", ""), l) for l in LANES]}
SRC["cpo"] = ("Ordnance Survey — Code-Point Open and OS Open Roads (Contains OS data © Crown copyright and database right 2026)", "https://www.ordnancesurvey.co.uk/products/os-open-roads")
SRC["finder"] = ("GOV.UK — Find a driving test centre (DVSA)", "https://www.gov.uk/find-driving-test-centre")
SRC["tfinder"] = ("GOV.UK — Find a theory test centre", "https://www.gov.uk/find-theory-test-centre")


def area(w, idx):
    d = A[w]; f = AF[w]; name = w.replace("&", "and") if False else w
    dists = ", ".join(k for k in d["districts"] if re.fullmatch(r"BL[1-7]", k)); tc = d["tc"][:4]; near = tc[0]; nk = near["k"]; ny = C[nk]["years"][Y]
    th = d["theory"][0]; mainroads = []
    for rd, num in d["main"]:
        if all(rd != m[0] for m in mainroads): mainroads.append((rd, num))
    trows = ""
    for t in tc:
        k = t["k"]; c = C.get(k); loc = LOCS["practical"][k]; w8 = lastwait(k)
        mv = " ✓" if k in dict(MOVE) else ""
        trows += (f'<tr{" style=" + chr(34) + "background:rgba(209,10,17,.06)" + chr(34) if t is near else ""}><td><b>{e(SHORT[k])}{mv}</b><small style="display:block;color:#777">{e(loc["addr"])}</small></td><td data-l="Distance"><b>{t["mi"]} mi</b></td>'
                  f'<td data-l="Pass rate">{c["years"][Y]["p"]}%</td><td data-l="First time">{c["first"][Y]["p"]}%</td><td data-l="Automatic">{c["auto"][Y]["p"]}%</td><td data-l="Median wait">{w8["med"]} wks</td><td style="font-size:.78rem">{e(loc["types"])}{"<br>♿ wheelchair access" if loc["wheelchair"] else ""}</td></tr>')
    lanes = d["lanes"]; boxes = d["boxes"]
    lane_html = ("".join(f'<div class="sol-card reveal"><i class="bi bi-sign-turn-right"></i><b>{e(LANE_TXT[k][0])}</b><span>{e(LANE_TXT[k][1])} — {"all day, every day" if v == "all" else "Mon–Fri 7–10am and 4–7pm"}. £70 penalty from cameras.</span></div>' for k, v in lanes.items())
                 + "".join(f'<div class="sol-card reveal"><i class="bi bi-grid-3x3"></i><b>{e(b)}</b><span>Yellow box junction the council proposed for camera enforcement (2023 consultation). Only enter when your exit is clear.</span></div>' for b in boxes))
    letters = {}
    for r in d["roads"]: letters.setdefault(r[0].upper(), []).append(r)
    az = "".join(f'<p style="margin:0 0 6px;font-size:.86rem"><b style="color:#D10A11;margin-right:6px">{k}</b>{e(", ".join(v))}</p>' for k, v in sorted(letters.items()))
    others = [x for x in A if x != w]
    finder = (f'<div class="sol-card reveal" style="padding:20px"><div style="display:flex;gap:8px;flex-wrap:wrap"><input id="arPc" class="form-control" style="max-width:230px" placeholder="Your postcode, e.g. {e(d["pcs"][len(d["pcs"]) // 2][0])}" autocomplete="postal-code">'
              '<button type="button" class="dsqx-btn dsqx-btn--red" id="arGo">Check</button></div><div id="arOut" class="mt-3" style="font-size:.92rem"></div>'
              f'<p class="sol-note mt-2 mb-0">Covers all {d["postcodes"]} postcodes in {e(w)} ward. Nearest road from OS Open Roads.</p></div>')
    secs = [
        kpis([(near["mi"], 1, " mi", f"to {SHORT[nk]} test centre"), (ny["p"], 1, "%", f"{SHORT[nk]} pass rate {Y}"), (len(d["roads"]), 0, "", f"named roads in {w}"), (d["postcodes"], 0, "", f"postcodes ({dists})")]),
        L.sec("centres", "Test centres", f"Your nearest driving test centres from {w}",
              f"Straight-line distances from the middle of {w} ward to DVSA's own test centre locations, with each centre's official {Y} figures. Waits are DVSA's median for {lastwait('bolton')['mo'].replace('-', ' ')}. ✓ = a centre a Bolton test can be moved to under the 2026 rules.",
              '<div class="sol-wrap reveal"><table class="sol-tbl bt-cent"><thead><tr><th>Centre</th><th>Distance</th><th>Pass rate</th><th>First time</th><th>Automatic</th><th>Median wait</th><th>Tests there</th></tr></thead><tbody>' + trows + "</tbody></table></div>"
              + f'<p class="mt-3" style="font-size:.9rem">Bolton test centre is at <b>{e(LOCS["practical"]["bolton"]["addr"])}</b>. A test booked there can only be moved to Atherton, Bury or Cheetham Hill. <a href="{F_TC}">Full Bolton test centre data</a> · <a href="{F_CMP}">compare the centres</a>.</p>'),
        L.sec("theory", "Theory test", f"Theory test: {th['mi']} miles to {th['name']}",
              f"The nearest theory test centre is {e(LOCS['theory'][0]['addr'])}. In {Y}, {X['theory']['centres']['Bolton']['years'][Y]['p']}% of car theory tests there were passes (Great Britain {X['theory']['gb'][Y]['p']}%).",
              L.cards([("bi-sign-turn-right", "Getting there by car?", "Knowsley Street's east side is an all-day bus lane — don't follow buses into it. Park legally and walk in."),
                       ("bi-journal-check", "Practise free", "DriveSQ learners get 700+ practice questions and 14 full mock tests in the Student Portal."),
                       ("bi-graph-up", "Bolton theory data", f'<a href="{F_TH}">Month-by-month Bolton theory pass rates</a>.')]), alt=True),
        L.sec("roads", "Roads you'll learn on", f"The main roads through {w}",
              f"OS Open Roads lists {len(d['roads'])} named roads in {w}. These are its A and B roads — the busier routes where you'll practise junctions, roundabouts and lane discipline:",
              L.chips([("#az", f"{rd} ({num})") for rd, num in mainroads[:14]]) +
              (L.sec("lanes", "", "", "", "") if False else "") +
              ('<h3 style="font-family:Oswald,sans-serif;margin-top:22px">Bus lanes and box junctions here</h3><div class="sol-grid">' + lane_html + "</div>" if lane_html else
               f'<p class="mt-3">No Bolton bus lanes or proposed box-junction camera sites fall inside {w}. <a href="{F_TOWN}">See all 14 bus lanes and their hours</a>.</p>')
              + (f'<p class="mt-3"><b>20mph:</b> every residential road in {w.split(" with")[0] if "Tonge" not in w else "Tonge with the Haulgh"} was in Bolton Council\'s first 20mph phase, completed in 2017. Expect 20mph on almost every side street.</p>' if w in PH1 else
                 '<p class="mt-3"><b>20mph:</b> Bolton made around 2,500 residential streets 20mph by 2017, with more since — watch for the repeater signs on estate roads.</p>')),
        L.sec("finder", "Postcode check", f"Is your postcode in {w}?", "Type your full postcode to see your nearest road, nearest test centre and book.", finder, alt=True),
        L.sec("az", "Street index", f"Every named road in {w} (A–Z)", "Your instructor picks you up from home, college or work anywhere in the area.", f'<div class="sol-card reveal" style="padding:18px">{az}</div>'),
        photos(((idx) % 10, (idx + 3) % 10, (idx + 5) % 10, (idx + 7) % 10, (idx + 9) % 10)),
        L.sec("near", "Nearby", "Other Bolton areas", "", L.chips([(AF[o], o) for o in others])),
        more(f),
        sources(("finder", "tfinder", "dvsa", "move", "cpo", "bl_list", "20mph"), "DVSA and Bolton Council pages and Ordnance Survey open data, checked 9 November 2026.")]
    faqs = [(f"What's the nearest driving test centre to {w}?", f"{SHORT[nk]} test centre ({LOCS['practical'][nk]['addr']}), about {near['mi']} miles in a straight line from the middle of {w}. Its pass rate was {ny['p']}% in {Y} (DVSA)."),
            (f"Where do people from {w} take their theory test?", f"Most use the Bolton theory test centre at {LOCS['theory'][0]['addr']}, about {th['mi']} miles away."),
            (f"Which postcodes are in {w}?", f"{w} ward covers {d['postcodes']} postcodes in {dists} (Ordnance Survey Code-Point Open)."),
            (f"Do you give driving lessons in {w}?", f"Yes — manual and automatic lessons with pick-up anywhere in {w}, £35/hr, or 10 hours for £350. Book in 60 seconds at the top of this page.")]
    if lanes: faqs.append((f"Are there bus lanes in {w}?", f"Yes — on {', '.join(LANE_TXT[k][0] for k in lanes)}. Check the hours on the blue signs; Bolton enforces them with cameras (£70, £35 if paid within 21 days)."))
    data = {"pcs": d["pcs"], "ward": w, "near": [{"n": SHORT[t["k"]], "mi": t["mi"], "p": C[t["k"]]["years"][Y]["p"]} for t in tc[:3]]}
    script = """var M={};D.pcs.forEach(function(p){M[p[0].replace(/\\s/g,'')]=p;});
function go(){var raw=document.getElementById('arPc').value.trim().toUpperCase(),v=raw.replace(/[^A-Z0-9]/g,''),o=document.getElementById('arOut'),r=M[v];
if(!v){o.innerHTML='';return;}if(!r){o.innerHTML='ℹ️ <b>'+raw.replace(/[<>&"]/g,'')+'</b> isn\\'t in '+D.ward+' ward — but we cover all of Bolton. <a href="#book">Book anyway</a>.';return;}
o.innerHTML='✅ <b>'+r[0]+'</b> is in <b>'+D.ward+'</b>'+(r[1]?' — nearest road: <b>'+r[1]+'</b>':'')+'.<br>Nearest test centres: '+D.near.map(function(n){return n.n+' ('+n.mi+' mi, '+n.p+'% pass rate)';}).join(' · ')+
'<div class="mt-2"><a class="dsqx-btn dsqx-btn--red" href="#" data-dsq-book-pc="'+r[0]+'">📅 Book lessons from '+r[0]+'</a></div>';}
document.getElementById('arGo').onclick=go;document.getElementById('arPc').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();go();}});"""
    hero = L.hero(f"{'Inner Bolton' if d.get('inner') else 'Bolton'} · {dists}", f'<span class="w">Driving lessons</span> <span class="w w--red">{e(w)}.</span>', f"nearest test centres, local roads, bus lanes and a postcode check for {w}",
                  [("bi-geo-alt", f"{near['mi']} mi to {SHORT[nk]} test centre"), ("bi-signpost-split", f"{len(d['roads'])} local roads"), ("bi-cash", "£35/hr manual or automatic")],
                  [("red", "#centres", "bi-geo-alt", "Nearest test centres"), ("ghost", "#book", "bi-calendar-check-fill", "Book lessons")])
    desc = f"Driving lessons in {w}, Bolton ({dists}): nearest test centre {SHORT[nk]} ({near['mi']} mi, {ny['p']}% pass rate), theory centre, main roads, bus lanes and a postcode check. Manual or automatic £35/hr."
    return f, build(f, f"Driving lessons {w}", short_title(f"Driving Lessons {w}, Bolton", f"Driving Lessons {w}"), desc,
                    f"driving lessons {w.lower()}, driving lessons {w.lower()} bolton, driving instructor {w.lower()}, nearest test centre {w.lower()}, " + ", ".join(f"driving lessons {x.lower()}" for x in d["districts"]),
                    hero, secs, faqs, data, script, [], ((idx) % 10, (idx + 3) % 10, (idx + 5) % 10, (idx + 7) % 10, (idx + 9) % 10))


def areas():
    return [area(w, i) for i, w in enumerate(A)]

F_STU = "driving-lessons-students-bolton.html"


def students():
    f = F_STU; dr = json.load(open(os.path.join(HERE, "_data", "bolton_areas.json")))["deane_road"]; b = C["bolton"]
    ages = {a["age"]: a for a in b["age"]}; tc = dr["tc"][:4]
    trows = "".join(f'<tr><td><b>{e(SHORT[t["k"]])}</b><small style="display:block;color:#777">{e(LOCS["practical"][t["k"]]["addr"])}</small></td><td data-l="From Deane Road"><b>{t["mi"]} mi</b></td><td data-l="Pass rate">{C[t["k"]]["years"][Y]["p"]}%</td><td data-l="Median wait">{lastwait(t["k"])["med"]} wks</td><td></td></tr>' for t in tc)
    th = X["theory"]["centres"]["Bolton"]["years"][Y]
    secs = [
        kpis([(320, 0, "", "£ — 10 hours for students & NHS staff"), (dr["tc"][0]["mi"], 1, " mi", "Deane Road to Bolton test centre"), (dr["theory"][0]["mi"], 1, " mi", "to Bolton theory test centre"), (ages["17"]["p"], 1, "%", "pass rate at 17 in Bolton")]),
        L.sec("price", "Student price", "10 hours for £320 — manual or automatic",
              "Students and NHS staff get 10 hours of lessons for £320 (normally £350). Lessons fit around lectures, college and part-time work, with pick-up from campus, home or work.",
              L.cards([("bi-mortarboard", "Who it's for", "College, sixth-form and university students in Bolton — and NHS staff. Pick the NHS/student package when you book."),
                       ("bi-clock-history", "Around your timetable", "Book lessons between lectures, after college or at weekends. Your instructor works to your free slots."),
                       ("bi-geo-alt", "Pick-up from campus", "We pick up from Deane Road, the town centre or home — anywhere in Bolton."),
                       ("bi-gear", "Manual or automatic", "Same price either way. Automatic is quicker to learn; manual gives you a licence for both.")])),
        L.sec("age", "Start young", f"In Bolton, 17-year-olds pass most often — {ages['17']['p']}%",
              f"DVSA's {Y} figures for Bolton test centre: {ages['17']['p']}% at 17, {ages['18']['p']}% at 18, {ages['19']['p']}% at 19 and {ages['20']['p']}% at 20. Learning while you're at college, with time to practise, pays off.",
              card("chAge"), alt=True),
        L.sec("centres", "Test centres", "Test centres from Deane Road",
              f"Straight-line distances from Deane Road (BL3 5AB) to DVSA's own centre locations, with {Y} pass rates and the latest median waits.",
              f'<div class="sol-wrap reveal"><table class="sol-tbl bt-cent"><thead><tr><th>Centre</th><th>Distance</th><th>Pass rate</th><th>Median wait</th><th></th></tr></thead><tbody>{trows}</tbody></table></div>'
              + f'<p class="mt-3">Theory test: <b>{e(LOCS["theory"][0]["addr"])}</b> — about {dr["theory"][0]["mi"]} miles from Deane Road. {th["p"]}% of theory tests there were passes in {Y}.</p>'),
        L.sec("local", "Local know-how", "Driving around the campus area", "",
              L.cards([("bi-sign-turn-right", "Deane Road bus lane", "The north side of Deane Road, between Gilnow Lane and Salisbury Street, is a bus lane Monday–Friday 7–10am and 4–7pm. Cameras issue £70 penalties."),
                       ("bi-sign-stop", "Town-centre bus gate", "Deansgate (Bradshawgate to Crown Street) is a 24/7 bus gate. Plan routes into town around it."),
                       ("bi-speedometer", "20mph streets", "Many residential streets around Deane Road are 20mph — read the repeater signs."),
                       ("bi-map", "Full town-centre guide", f'<a href="{F_TOWN}">All 14 bus lanes with a live checker</a>.')]), alt=True),
        photos((1, 5, 8, 2, 9)),
        more(f),
        sources(("dvsa", "finder", "tfinder", "bl_list", "cpo"), "DVSA, Bolton Council and Ordnance Survey data, checked 9 November 2026.")]
    faqs = [("Is there a student discount for driving lessons in Bolton?", "Yes — students and NHS staff get 10 hours for £320, manual or automatic (normally £350 for 10 hours, or £35/hr)."),
            ("How far is Bolton test centre from Deane Road?", f"About {dr['tc'][0]['mi']} miles in a straight line — the centre is at {LOCS['practical']['bolton']['addr']}."),
            ("Where is the theory test centre in Bolton?", f"{LOCS['theory'][0]['addr']} — about {dr['theory'][0]['mi']} miles from Deane Road."),
            ("What age is best to learn to drive in Bolton?", f"In {Y}, Bolton test centre's pass rate was highest at 17 ({ages['17']['p']}%) and fell to {ages['19']['p']}% at 19 (DVSA)."),
            ("Do students get the Student Portal?", "Yes — every DriveSQ learner gets the free Student Portal: 700+ theory questions, 14 mock tests, hazard perception and progress tracking.")]
    data = {"age": [{"label": "Age " + a["age"], "value": a["p"], "note": f'{a["n"]:,} tests', "hi": a["age"] == "17"} for a in b["age"]]}
    script = """DSQCharts.bars(document.getElementById('chAge'),D.age,{unit:'%',max:80});"""
    hero = L.hero("Students & sixth form · Bolton", '<span class="w">Student</span> <span class="w w--red">driving lessons</span> <span class="w">Bolton.</span>', "10 hours for £320, lessons around your timetable and a free revision portal",
                  [("bi-mortarboard", "£320 for 10 hours"), ("bi-geo-alt", "Pick-up from campus"), ("bi-phone", "Free Student Portal")], [("red", "#price", "bi-mortarboard", "Student price"), ("ghost", "#book", "bi-calendar-check-fill", "Book lessons")])
    desc = f"Student driving lessons in Bolton: 10 hours for £320 (manual or automatic), pick-up from Deane Road, nearest test centres and theory centre, and Bolton's DVSA pass rates by age ({ages['17']['p']}% at 17). Free Student Portal included."
    return f, build(f, "Student driving lessons Bolton", "Student Driving Lessons Bolton | £320 for 10 Hours", desc,
                    "student driving lessons bolton, driving lessons for students bolton, bolton college driving lessons, university driving lessons bolton, cheap driving lessons bolton students",
                    hero, secs, faqs, data, script, [], (1, 5, 8, 2, 9))

F_PRICE = "driving-lesson-prices-bolton.html"
SRC.update({"prov": ("GOV.UK — Apply for your first provisional driving licence (£34 online, £43 by post)", "https://www.gov.uk/apply-first-provisional-driving-licence"),
            "tfee": ("GOV.UK — Book your theory test (£23)", "https://www.gov.uk/book-theory-test"),
            "pfee": ("GOV.UK — Book your driving test (cars £62 to £75)", "https://www.gov.uk/book-driving-test")})


def prices():
    f = F_PRICE; b = C["bolton"]; yb = b["years"][Y]; fb = b["first"][Y]; th = X["theory"]["centres"]["Bolton"]["years"][Y]
    rows = [("Pay as you go", "2-hour lessons", "£70 per lesson", "£35/hr", "Try us first, or fit lessons around shifts"),
            ("10-hour block", "10 hours", "£350", "£35/hr", "Most learners' first step"),
            ("Students & NHS staff", "10 hours", "£320", "£32/hr", "College, sixth-form, university and NHS staff"),
            ("Intensive / semi-intensive", "Planned to your test date", "Quoted for you", "—", "We plan hours around your experience and test date")]
    tbl = "".join(f'<tr><td><b>{a}</b></td><td>{h}</td><td><b>{p_}</b></td><td>{r}</td><td style="font-size:.84rem">{n}</td></tr>' for a, h, p_, r, n in rows)
    calc = ('<div class="sol-card reveal" style="padding:22px"><div class="row g-3">'
            '<div class="col-sm-4"><label class="dsq-lbl" style="font-size:.8rem;font-weight:700">Hours of lessons</label><input type="range" id="pcH" min="10" max="60" step="2" value="30" style="width:100%"><div><b id="pcHv">30</b> hours</div></div>'
            '<div class="col-sm-4"><label style="font-size:.8rem;font-weight:700">Price</label><select id="pcP" class="form-select form-select-sm"><option value="35">Pay as you go / blocks — £35/hr</option><option value="32">Student or NHS — £32/hr (10-hour blocks)</option></select></div>'
            '<div class="col-sm-4"><label style="font-size:.8rem;font-weight:700">Test day</label><select id="pcT" class="form-select form-select-sm"><option value="62">Weekday test (£62)</option><option value="75">Evening / weekend test (£75)</option></select>'
            '<label style="font-size:.8rem;display:block;margin-top:6px"><input type="checkbox" id="pcL" checked> I still need a provisional licence (£34)</label></div></div>'
            '<div id="pcOut" class="mt-3" style="font-size:1rem"></div><p class="sol-note mt-2 mb-0">Lesson prices are DriveSQ\'s. Licence and test fees are DVSA/DVLA\'s official fees on GOV.UK. Everyone needs a different number of hours — your instructor gives you an honest estimate after the first lesson.</p></div>')
    secs = [
        kpis([(35, 0, "", "£ per hour, manual or automatic"), (350, 0, "", "£ for a 10-hour block"), (320, 0, "", "£ for 10 hours — students & NHS"), (62, 0, "", "£ DVSA practical test (weekday)")]),
        L.sec("prices", "One clear price list", "Driving lesson prices in Bolton (2026)", "No hidden extras and the same price for manual and automatic. Pick-up anywhere in BL1–BL7.",
              f'<div class="sol-wrap reveal"><table class="sol-tbl"><thead><tr><th>Option</th><th>Hours</th><th>Price</th><th>Per hour</th><th>Best for</th></tr></thead><tbody>{tbl}</tbody></table></div>'),
        L.sec("fees", "Official fees", "What you pay DVLA and DVSA", "These go to the government, not to us — check the latest on GOV.UK.",
              L.cards([("bi-card-heading", "Provisional licence: £34", "£34 when you apply online (£43 by post). You need it before your first lesson."),
                       ("bi-journal-check", "Theory test: £23", f"Bolton's theory pass rate was {th['p']}% in {Y} — the Student Portal (700+ questions, 14 mocks) is free with lessons."),
                       ("bi-car-front", "Practical test: £62–£75", "£62 for a weekday car test, up to £75 at evenings, weekends and bank holidays."),
                       ("bi-arrow-repeat", "Retests cost the same again", f"Only {fb['p']}% passed first time at Bolton in {Y}. Being properly ready saves the fee, another wait and more lessons.")]), alt=True),
        L.sec("calc", "Cost calculator", "What will learning to drive cost you?", "Move the slider to the number of hours you think you'll need.", calc),
        L.sec("value", "What's included", "What every DriveSQ lesson includes", "",
              L.cards([("bi-person-badge", "DVSA-approved instructors", "Dual-control cars, manual or automatic."),
                       ("bi-geo-alt", "Pick-up across Bolton", "Home, college, work — anywhere in BL1–BL7."),
                       ("bi-phone", "Free Student Portal", "Theory practice, mock tests, lesson log and test-readiness checklist."),
                       ("bi-signpost-split", "Local test preparation", f'Mock tests on roads around Bolton test centre (Weston Street) — <a href="{F_TC}">see the official data</a>.')]), alt=True),
        photos((4, 9, 2, 6, 1)),
        more(f), sources(("prov", "tfee", "pfee", "dvsa"), "DriveSQ prices; official fees from GOV.UK, checked 9 November 2026.")]
    faqs = [("How much are driving lessons in Bolton?", "£35 an hour with DriveSQ, manual or automatic. A 10-hour block is £350, and students and NHS staff get 10 hours for £320."),
            ("Is automatic more expensive than manual?", "Not with DriveSQ — both are £35/hr."),
            ("How much does the driving test cost?", "The DVSA car practical test costs £62 on weekdays and up to £75 for evenings, weekends and bank holidays. The theory test is £23 (GOV.UK)."),
            ("How much is a provisional licence?", "£34 online or £43 by post (GOV.UK)."),
            ("How many lessons will I need?", "Everyone is different. After your first lesson your instructor gives you an honest estimate and plan; use the calculator above to budget.")]
    data = {}
    script = """var h=document.getElementById('pcH'),pp=document.getElementById('pcP'),t=document.getElementById('pcT'),l=document.getElementById('pcL');
function draw(){var hrs=+h.value,rate=+pp.value,les=hrs*rate,tot=les+23+(+t.value)+(l.checked?34:0);document.getElementById('pcHv').textContent=hrs;
document.getElementById('pcOut').innerHTML='Lessons: <b>£'+les.toLocaleString('en-GB')+'</b> · theory £23 · practical £'+t.value+(l.checked?' · licence £34':'')+'<div style="font-family:Oswald,sans-serif;font-size:1.6rem;color:#D10A11;margin-top:6px">Total ≈ £'+tot.toLocaleString('en-GB')+'</div>';}
[h,pp,t,l].forEach(function(x){x.addEventListener('input',draw);x.addEventListener('change',draw);});draw();"""
    hero = L.hero("Prices · Bolton 2026", '<span class="w">Driving lesson</span> <span class="w w--red">prices</span> <span class="w">Bolton.</span>', "one clear price list, the official test fees and a cost calculator",
                  [("bi-cash", "£35/hr manual or auto"), ("bi-mortarboard", "£320 students & NHS"), ("bi-calculator", "Cost calculator")], [("red", "#prices", "bi-cash", "See prices"), ("ghost", "#book", "bi-calendar-check-fill", "Book lessons")])
    desc = "Driving lesson prices in Bolton 2026: £35/hr manual or automatic, 10 hours £350, students & NHS £320. Official GOV.UK test and licence fees and a full cost calculator."
    return f, build(f, "Driving lesson prices Bolton", "Driving Lesson Prices Bolton 2026 | £35/hr | DriveSQ", desc,
                    "driving lesson prices bolton, how much are driving lessons bolton, cheap driving lessons bolton, driving lessons bolton price, automatic driving lessons price bolton",
                    hero, secs, faqs, data, script, [{"@context": "https://schema.org", "@type": "OfferCatalog", "name": "DriveSQ driving lessons in Bolton",
                                                      "itemListElement": [{"@type": "Offer", "name": a, "price": p_.replace("£", "").split(" ")[0], "priceCurrency": "GBP"} for a, h_, p_, r, n in rows if p_.startswith("£")]}], (4, 9, 2, 6, 1))

PAGES = [test_centre, compare, theory, roads, town, areas, students, prices]


def main():
    out = {}
    for fn in PAGES:
        r = fn(); out.update(r if isinstance(r, list) else [r])
    for f, h in out.items(): open(os.path.join(HERE, f), "w", encoding="utf-8").write(h)
    sm = os.path.join(HERE, "sitemap-1.xml"); x = open(sm, encoding="utf-8").read()
    for f in out:
        loc = f"<loc>{L.SITE}/{f}</loc>"
        x = re.sub(re.escape(loc) + r"<lastmod>[^<]*</lastmod>", loc + f"<lastmod>{TODAY}</lastmod>", x) if loc in x else x.replace("</urlset>", f"  <url>{loc}<lastmod>{TODAY}</lastmod></url>\n</urlset>")
    open(sm, "w", encoding="utf-8").write(x)
    print("wrote", ", ".join(out))


if __name__ == "__main__":
    main()
