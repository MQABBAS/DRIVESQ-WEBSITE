#!/usr/bin/env python3
"""Greater Manchester, every place: a page for each named place in the ten boroughs that has no DriveSQ page yet,
a page for each main college, university and NHS hospital, the roads around each of the nine test centres,
a hub for every borough, a Greater Manchester hub and the DriveSQ app page for Greater Manchester.
Every fact on a place page is measured from that place's own point (_data/gm_places.json, built by build_gm_places.py
from OS Open Names and Code-Point Open) or comes from DVSA's test centre tables (_data/dvsa_centres_gm.json).
Run after generate_gm.py:  python3 generate_gm_places.py"""
from generate_gm import *          # noqa: F401,F403
import generate_gm as GMM

DP = json.load(open(os.path.join(HERE, "_data/gm_places.json"), encoding="utf-8"))
PL, SITES, CROADS = DP["places"], DP["sites"], DP["croads"]
BOROS = ["Bolton", "Bury", "Manchester", "Oldham", "Rochdale", "Salford", "Stockport", "Tameside", "Trafford", "Wigan"]
from collections import Counter
TODAY = "2026-12-19"
GHUB2 = "driving-lessons-greater-manchester-every-area.html"
APPF = "driving-lesson-app-manchester.html"
EXISTING_BORO = {"Bolton": "driving-lessons-bolton.html", "Bury": "driving-lessons-bury.html", "Manchester": "driving-lessons-manchester.html", "Oldham": "driving-lessons-oldham.html",
                 "Rochdale": "driving-lessons-rochdale.html", "Salford": "driving-lessons-salford.html", "Stockport": "driving-lessons-stockport.html", "Tameside": "driving-lessons-tameside.html",
                 "Trafford": "driving-lessons-trafford.html", "Wigan": "driving-lessons-wigan.html"}
I.SRC.update({"gm_os": ("OS Open Names and Code-Point Open — places, roads, schools, stations and postcodes (Contains OS data © Crown copyright 2026)", "https://www.ordnancesurvey.co.uk/products/os-open-names"),
              "gm_find": ("GOV.UK — find a driving test centre (test centre addresses and positions)", "https://www.gov.uk/find-driving-test-centre")})


def bhub(b): return f"driving-lessons-{b.lower()}-every-area.html"
def ours(f):
    p = os.path.join(HERE, f)
    return os.path.exists(p) and 'id="gmFaq"' in open(p, encoding="utf-8").read()
def title_of(f):
    m = re.search(r"<title>([^<]*)", open(os.path.join(HERE, f), encoding="utf-8", errors="ignore").read(4000)); return m.group(1) if m else ""
def is_gm_page(f): return os.path.exists(os.path.join(HERE, f)) and not ours(f) and not re.search("Birmingham|Solihull", title_of(f))


# which places already have a Manchester-area page (linked, not duplicated), and the URL for every new one
for p in PL:
    s, b = p["slug"], p["boro"].lower()
    cands = ([] if p["dup"] else [f"driving-lessons-{s}.html", f"driving-lessons-near-me-{s}.html"]) + [f"driving-lessons-{s}-{b}.html", f"driving-lessons-{s}-wythenshawe.html"]
    hit = [c for c in cands if is_gm_page(c)]
    p["old"] = hit[0] if hit else None
    plain = f"driving-lessons-{s}.html"
    p["file"] = p["old"] or (plain if not p["dup"] and (not os.path.exists(os.path.join(HERE, plain)) or ours(plain)) else f"driving-lessons-{s}-{b}.html")
NEW = [p for p in PL if not p["old"]]
BYNAME = {}
for p in PL: BYNAME.setdefault(p["name"], p)


def plink(n, boro=None):
    p = next((q for q in PL if q["name"] == n and (boro is None or q["boro"] == boro)), None) or BYNAME.get(n)
    return p["file"] if p else None


def miles(d): return f"{d:g} mile" + ("" if d == 1 else "s")
def nth(i): return {1: "1st", 2: "2nd", 3: "3rd"}.get(i, f"{i}th")


def centre_rows(dist):
    by = sorted(GC, key=lambda k: dist[k])
    return by, table(["Test centre", "Distance", f"Pass rate {Y}", "First attempt", f"Median wait ({WMO})"],
                     [(glink(k, SG[k]["short"]), f"{dist[k]} mi", fmt(SG[k]["p"]), fmt(SG[k]["first"]), fmt(SG[k]["med"], " wks")) for k in by[:6]],
                     "Pass rates and waits: DVSA via GOV.UK. Distances: straight line from OS data.")


def choice(name, dist):
    """Which test centre suits a learner here: nearest, then what a short extra trip would change (DVSA data only)."""
    by = sorted(GC, key=lambda k: dist[k]); k0 = by[0]; s0 = SG[k0]
    near = [k for k in by[1:] if dist[k] <= dist[k0] + 4]
    out = [f"The nearest test centre to {e(name)} is <b>{e(s0['name'])}</b>, {miles(dist[k0])} away. It passed {fmt(s0['p'])} of tests in {Y} (Great Britain {fmt(NP)}) and the median wait was {fmt(s0['med'], ' weeks')} in {WMO}."]
    quick = min(near, key=lambda k: SG[k]["med"]) if near else None
    if quick and SG[quick]["med"] < s0["med"] - 1:
        out.append(f"{e(SG[quick]['short'])} is {miles(dist[quick])} away and its median wait was shorter, {fmt(SG[quick]['med'], ' weeks')}.")
    best = max(near, key=lambda k: SG[k]["p"]) if near else None
    if best and SG[best]["p"] > s0["p"] + 2:
        out.append(f"{e(SG[best]['short'])} ({miles(dist[best])}) had a higher pass rate, {fmt(SG[best]['p'])}.")
    out.append("Most learners still do best at the nearest centre, because lessons happen on the roads the test uses. Your instructor helps you choose.")
    return "<p>" + " ".join(out) + "</p>"


def place(p):
    n, f, b = p["name"], p["file"], p["boro"]
    dist = p["centres"]; by, ctab = centre_rows(dist); k0 = by[0]; s0 = SG[k0]
    roads = p["roads"]; main = [r for r in roads if re.search(r"\b(Road|Lane|Street|Avenue|Way|Hill|Brow|Drive|Parade)$", r)][:6] or roads[:6]
    st, sch, hos, nb, ar = p["stations"], p["schools"], p["hospitals"], p["near"], p["aroads"]
    coll = [x for x in sch if x[2] in ("college", "university")]; secd = [x for x in sch if x[2] == "school"]
    kind = {"Suburban Area": "a suburb", "Village": "a village", "Town": "a town", "Hamlet": "a hamlet", "Other Settlement": "a settlement"}[p["type"]]
    story = (f"<p>{e(n)} is {kind} in the borough of {e(b)}, in the {p['district']} postcode district and the {e(p['ward'])} ward. "
             f"Within half a mile of its centre there are {p['postcodes']:,} postcodes and {len(roads)}{'+' if len(roads) >= 45 else ''} named roads, starting with {e(', '.join(roads[:4]))}. "
             + (f"A and B roads within a mile include {e(', '.join(ar[:5]))}, useful for practising busier traffic and junctions. " if ar else "")
             + (f"The nearest railway station is {e(st[0][1])}, {miles(st[0][0])} away. " if st else "")
             + "Lessons start and finish at your home, school, college or work.</p>")
    cs = [("bi-signpost-split", "Roads near the middle", ", ".join(main) + ".")]
    if ar: cs.append(("bi-sign-turn-right", "Main roads nearby", ", ".join(ar[:6]) + "."))
    if st: cs.append(("bi-train-front", "Railway stations", "; ".join(f"{x} ({d} mi)" for d, x in st[:3]) + "."))
    if nb: cs.append(("bi-houses", "Nearby places", ", ".join(f"{x} ({d} mi)" for d, x, *_ in nb[:5]) + "."))
    if coll or secd: cs.append(("bi-mortarboard", "Schools and colleges nearby", "; ".join(f"{x[1]} ({x[0]} mi)" for x in (coll + secd)[:4]) + ". Students get 10 hours for £320."))
    if hos: cs.append(("bi-hospital", "Hospitals nearby", "; ".join(f"{x[1]} ({x[0]} mi)" for x in hos[:2]) + ". NHS staff get 10 hours for £320."))
    streets = f'<details class="mt-3"><summary style="cursor:pointer;font-weight:600">All {len(roads)} named roads within 700 m of {e(n)}</summary><p class="sol-note mt-2" style="columns:2 180px">{e(", ".join(roads))}.</p></details>'
    near_chips = [(plink(x, b) or plink(x), x) for _, x, *_ in nb if plink(x)][:10]
    more_chips = [(bhub(b), f"Every {b} area"), (gcpage(k0), f"{GSHORT[k0]} test centre"), (croad(k0), f"Roads around {GSHORT[k0]} test centre")] + \
                 ([(EXISTING_BORO[b], f"Driving lessons in {b}")] if os.path.exists(os.path.join(HERE, EXISTING_BORO[b])) else []) + [(APPF, "The DriveSQ app")]
    secs = [kpis([(f"{dist[k0]} mi", f"to {s0['short']} test centre"), (fmt(s0["p"]), f"{s0['short']} pass rate {Y}"), (fmt(s0["med"], " wks"), f"median wait ({WMO})"), (f"{p['postcodes']:,}", "postcodes within ½ mile")]),
            sec("local", n, f"Learning to drive in {e(n)}", f"{b} · {p['district']} · {e(p['ward'])} ward", story + cards(cs) + streets),
            sec("centres", "Test centres", f"Which driving test centre for {e(n)}?", "", choice(n, dist) + ctab, alt=True),
            sec("sectors", "Postcodes", f"Postcode sectors around {e(n)}", "",
                table(["Sector", "Postcodes within ½ mile"], [(e(sc), f"{c:,}") for sc, c in p["sectors"]], "Source: OS Code-Point Open. Send your full postcode and we confirm an instructor before you pay.")),
            sec("prices", "Prices", f"Driving lesson prices in {e(n)}", "Manual and automatic are the same price.", price_cards(), alt=True),
            sec("nearby", "Nearby", f"Around {e(n)}", "", chips(near_chips + more_chips))]
    faqs = [(f"How much are driving lessons in {n}?", "£35 an hour for lessons of 2 hours or more, £40 for a single hour, £350 for 10 hours, manual or automatic. New learners get their first 10 hours for £330; students and NHS staff £320."),
            (f"Which driving test centre is nearest to {n}?", f"{s0['name']}, about {miles(dist[k0])} away in a straight line. Next is {SG[by[1]]['name']} at {miles(dist[by[1]])}."),
            (f"What is the pass rate at {s0['short']} test centre?", f"{fmt(s0['p'])} in {Y}, and {fmt(s0['first'])} for first attempts (DVSA). The Great Britain figure was {fmt(NP)}."),
            (f"Do you cover {n} ({p['district']})?", "Send your full postcode in the form. We confirm an instructor for your street before you pay, or tell you straight away if we can't."),
            (f"Can I be picked up from school or college in {n}?", "Yes. Lessons can start and finish at home, school, college or work" + (f", for example {(coll + secd)[0][1]}" if coll or secd else "") + "."),
            ("Is there an app?", "Yes: the DriveSQ Portal, free with lessons. Book and move lessons, see your progress and practise theory. On the App Store for iPhone, and in any browser on Android.")]
    t = next((x for x in (f"Driving Lessons {n}, {b} | DriveSQ", f"Driving Lessons {n} | £35/hr | DriveSQ", f"Driving Lessons {n} | DriveSQ", f"Driving Lessons {n}") if len(x) <= 60), f"Driving Lessons {n}"[:60])
    d = f"Driving lessons in {n}, {b} ({p['district']}): £35/hr, pick-up from home or college, nearest test centre {s0['short']} ({dist[k0]} mi) and its DVSA pass rate."
    if len(d) > 160: d = f"Driving lessons in {n} ({p['district']}): £35/hr, home pick-up, nearest test centre {s0['short']} ({dist[k0]} mi) and DVSA pass rates."
    if len(d) > 160: d = f"Driving lessons in {n} ({p['district']}): £35/hr, home pick-up, nearest test centre and DVSA pass rates."
    gpage(f, n, t, d, f"driving lessons {n.lower()}, driving instructor {n.lower()}, driving school {n.lower()}, driving lessons {p['district'].lower()}, automatic driving lessons {n.lower()}, driving lessons {b.lower()}",
          hero(f"{b} · {p['district']}", "Driving lessons", f"{e(n)}.", f"£35 an hour, pick-up in {e(n)}, free app", [("bi-geo-alt", p["district"]), ("bi-cash-coin", "£35/hr"), ("bi-phone", "Free app")], ("#local", "bi-signpost-split", "Local roads")),
          secs, faqs, ["gm_os", "data", "gwaits", "app"], pick=near_chips[:8] + [(bhub(b), f"Every {b} area")])


# ───────────────────────── colleges, universities and hospitals ─────────────────────────
SITE_OK = {"Bolton Sixth Form College": None, "Holy Cross College": None, "Loreto College": None, "Xaverian College": None, "Connell Sixth Form College": None,
           "Manchester Metropolitan University": None, "Royal Northern College of Music": None, "The University of Law": "The University of Law Manchester",
           "Oldham Sixth Form College": None, "University Campus Oldham": None, "Rochdale Sixth Form College": None, "Pendleton College": None, "Aquinas College": None,
           "Cheadle and Marple Sixth Form College": None, "Stockport College of Further and Higher Education": "Stockport College", "Ashton-under-Lyne Sixth Form College": None,
           "Clarendon Sixth Form College": None, "Leigh Sixth Form College": None, "St John Rigby Roman Catholic Sixth Form College": "St John Rigby College", "Winstanley College": None,
           "Royal Bolton Hospital": None, "Fairfield General Hospital": None, "North Manchester General Hospital": None, "The Christie": "The Christie Hospital",
           "Withington Community Hospital": None, "The Royal Oldham Hospital": "Royal Oldham Hospital", "Rochdale Infirmary": None, "Salford Royal Hospital": None,
           "Stepping Hill Hospital": None, "Tameside Hospital": None, "Trafford General Hospital": None, "Altrincham Hospital": None, "Leigh Infirmary": None,
           "Royal Albert Edward Infirmary": None, "University Dental Hospital of Manchester": None}


def sfile(n): return "driving-lessons-near-" + re.sub(r"[^a-z0-9]+", "-", n.lower().replace("'", "")).strip("-") + ".html"


def site(x):
    n = SITE_OK[x["name"]] or x["name"]; f = sfile(n)
    if is_gm_page(f): return
    hosp = x["kind"] == "hospital"; who, offer = ("NHS staff", "Show your NHS ID when you book.") if hosp else ("students", "Show your student ID when you book.")
    dist = x["centres"]; by, ctab = centre_rows(dist); k0 = by[0]; s0 = SG[k0]
    nb = [(d, m) for d, m in x["near"] if m != n][:6]
    story = (f"<p>{e(n)} is in the {x['district']} postcode district, in {e(x['ward'])} ward, {e(x['boro'])}. "
             + (f"The nearest railway station is {e(x['stations'][0][1])}, {miles(x['stations'][0][0])} away. " if x["stations"] else "")
             + f"Lessons can start and finish at {e(n)}, at home or at work, booked and moved in the DriveSQ Portal app.</p>")
    cs = [("bi-geo-alt", "Pick-up point", f"We meet you at {n} or at home. Send your postcode and we confirm an instructor before you pay."),
          ("bi-cash-coin", f"£320 for {who}", f"10 hours for £320 instead of £350. {offer}"),
          ("bi-calendar-week", "Around shifts" if hosp else "Around lessons and lectures", "Pick times in the app. Evening and weekend lessons depend on your instructor's diary."),
          ("bi-houses", "Places nearby", ", ".join(f"{m} ({d} mi)" for d, m in nb[:5]) + "." if nb else f"{x['boro']} and the surrounding areas.")]
    secs = [kpis([(f"{dist[k0]} mi", f"to {s0['short']} test centre"), (fmt(s0["p"]), f"{s0['short']} pass rate {Y}"), (fmt(s0["med"], " wks"), f"median wait ({WMO})"), ("£320", f"10 hours for {who}")]),
            sec("local", "Hospital" if hosp else "College", f"Driving lessons near {e(n)}", f"{x['boro']} · {x['district']}", story + cards(cs)),
            sec("centres", "Test centres", f"Test centres near {e(n)}", "", choice(n, dist) + ctab, alt=True),
            sec("prices", "Prices", "What lessons cost", f"£320 for 10 hours for {who}.", price_cards()),
            sec("nearby", "Nearby", "Areas nearby", "", chips([(plink(m), f"Driving lessons {m}") for _, m in nb if plink(m)] + [(bhub(x["boro"]), f"Every {x['boro']} area"), (gcpage(k0), f"{GSHORT[k0]} test centre"), (APPF, "The DriveSQ app")]), alt=True)]
    faqs = [(f"Can I have driving lessons from {n}?", f"Yes. Lessons can start and finish at {n} or at your home. Send your postcode and we confirm an instructor before you pay."),
            (f"Is there a discount for {who}?", f"Yes: 10 hours for £320 instead of £350. {offer} Standard lessons are £35 an hour for 2 hours or more."),
            (f"Which driving test centre is nearest to {n}?", f"{s0['name']}, about {miles(dist[k0])} away. Next is {SG[by[1]]['name']} at {miles(dist[by[1]])}."),
            ("Manual or automatic?", "Both, at the same price."),
            ("Is there an app?", "Yes: the DriveSQ Portal, free with lessons, on the App Store and in any browser.")]
    t = next(t for t in (f"Driving Lessons near {n} | DriveSQ", f"Driving Lessons near {n}", f"Driving Lessons: {n}"[:60]) if len(t) <= 60)
    d = f"Driving lessons near {n}: 10 hours £320 for {who}, pick-up on site, nearest test centre {s0['short']} ({dist[k0]} mi) and its DVSA pass rate."
    if len(d) > 160: d = f"Driving lessons near {n}: 10 hours £320 for {who}, pick-up on site and the nearest test centre."
    if len(d) > 160: d = f"Driving lessons near {n[:80]}: £320 for 10 hours for {who}, pick-up on site."
    gpage(f, n, t, d, f"driving lessons near {n.lower()}, {'nhs' if hosp else 'student'} driving lessons {x['boro'].lower()}, driving lessons {x['district'].lower()}",
          hero(f"{x['boro']} · {'NHS' if hosp else 'students'}", "Driving lessons near", f"{e(n)}.", f"10 hours for £320 for {who}", [("bi-geo-alt", "Pick-up on site"), ("bi-cash-coin", "£320 / 10 hrs"), ("bi-phone", "Free app")], ("#local", "bi-info-circle", "How it works")),
          secs, faqs, ["gm_os", "data", "app"])
    return f, n, hosp, x["boro"]


# ───────────────────────── roads around each test centre ─────────────────────────
def croad(k): return f"{k}-test-centre-roads-guide.html"


def centre_roads(k):
    c = CROADS[k]; s = SG[k]; n = s["short"]; rd = c["roads"]; f = croad(k)
    bands = [(0, .25, "Within a quarter of a mile"), (.25, .5, "A quarter to half a mile"), (.5, 1.01, "Half a mile to a mile")]
    blocks = "".join(f'<h3 class="h6 mt-3">{t} ({sum(1 for d, _ in rd if a <= d < z)} roads)</h3><p class="sol-note" style="columns:2 180px">{e(", ".join(x for d, x in rd if a <= d < z))}.</p>' for a, z, t in bands)
    secs = [kpis([(str(len(rd)), "named roads within a mile"), (f"{c['postcodes']:,}", "postcodes within a mile"), (fmt(s["p"]), f"pass rate {Y}"), (fmt(s["med"], " wks"), f"median wait ({WMO})")]),
            sec("why", "Test routes", f"Why the roads around {e(n)} matter", "", "<p>DVSA does not publish driving test routes, and no school has the real ones. What is certain is that every test at "
                f"{e(s['name'])} starts and finishes at the centre, so the roads nearest to it are the ones every candidate drives. "
                f"This page lists every named road within a mile, from Ordnance Survey data, so you and your instructor can practise them.</p>" +
                cards([("bi-sign-turn-right", "Main roads within 2 miles", ", ".join(x for _, x in c["aroads"][:8]) + "." if c["aroads"] else "See the full list below."),
                       ("bi-train-front", "Railway stations", "; ".join(f"{x} ({d} mi)" for d, x in c["stations"][:3]) + "." if c["stations"] else "No railway station within 2 miles (Metrolink stops are not counted here)."),
                       ("bi-houses", "Areas around the centre", ", ".join(f"{x} ({d} mi)" for d, x in c["places"][:6]) + "."),
                       ("bi-clipboard-check", "Mock test here", "A DriveSQ mock test uses these roads and is marked like the real test.")])),
            sec("roads", "Every road", f"Every named road within a mile of {e(n)} test centre", "Nearest first, in three distance bands.", blocks + '<p class="sol-note">Source: OS Open Names (Contains OS data © Crown copyright 2026). Straight-line distance from the test centre.</p>', alt=True),
            sec("data", "DVSA data", f"{e(n)} test centre results", "", compare_table(k))]
    faqs = [(f"What are the {n} driving test routes?", "DVSA does not publish test routes. Every test starts and finishes at the centre, so the roads listed here, nearest first, are the ones to practise."),
            (f"How many roads are near {n} test centre?", f"{len(rd)} named roads within a mile, from OS data."),
            (f"What is the pass rate at {n}?", f"{fmt(s['p'])} in {Y}; first attempts {fmt(s['first'])}."),
            ("Can my instructor take me on the test routes?", "Yes. Lessons and mock tests can use any of these public roads."),
            ("Is there an app?", "Yes: the DriveSQ Portal, free with lessons, on the App Store and in any browser.")]
    gpage(f, f"Roads around {n}", f"{n} Driving Test Routes: Every Road Nearby"[:60] if len(f"{n} Driving Test Routes: Every Road Nearby") <= 60 else f"{n} Test Routes: Every Road Nearby",
          f"Every named road within a mile of {n} driving test centre ({len(rd)} roads, nearest first), the main roads nearby and DVSA pass rates.",
          f"{n.lower()} driving test routes, {n.lower()} test centre roads, {n.lower()} test routes, driving test routes {n.lower()}",
          hero(f"{GM} · test routes", n, "test centre roads.", f"{len(rd)} named roads within a mile", [("bi-signpost-split", f"{len(rd)} roads"), ("bi-bar-chart", fmt(s["p"]) + " pass rate"), ("bi-clipboard-check", "Mock tests")], ("#roads", "bi-signpost-split", "The roads")),
          secs, faqs, ["gm_os", "gm_find", "data", "app"])


# ───────────────────────── hubs ─────────────────────────
def boro_hub(b, sites):
    ps = sorted([p for p in PL if p["boro"] == b], key=lambda p: p["name"]); f = bhub(b)
    rows = []
    for p in ps:
        k = min(GC, key=lambda c: p["centres"][c])
        rows.append((f'<a href="{p["file"]}">{e(p["name"])}</a>', p["district"], e(p["ward"]), glink(k, GSHORT[k]), f'{p["centres"][k]} mi'))
    cn = Counter(min(GC, key=lambda c: p["centres"][c]) for p in ps)
    secs = [kpis([(str(len(ps)), f"places in {b} with a page"), (f"{sum(p['postcodes'] for p in ps):,}", "postcodes near their centres"), (str(len(cn)), "test centres nearest to them"), ("£35/hr", "lessons")]),
            sec("places", b, f"Driving lessons in every part of {e(b)}", "Each place, its postcode district, ward and nearest test centre.", table(["Place", "Postcode", "Ward", "Nearest test centre", "Distance"], rows, "Source: OS Open Names and Code-Point Open; straight-line distances.")),
            sec("centres", "Test centres", f"Test centres {e(b)} learners use", "", "<p>" + "; ".join(f"{glink(k, GSHORT[k])} is the nearest for {c} of these places" for k, c in cn.most_common()) + ".</p>" + compare_table(), alt=True)]
    if sites: secs.append(sec("sites", "Colleges and hospitals", f"Colleges and hospitals in {e(b)}", "", chips([(sf, sn) for sf, sn, _, _ in sites])))
    secs.append(sec("others", "Greater Manchester", "Other boroughs", "", chips([(bhub(o), f"Every {o} area") for o in BOROS if o != b] + [(GHUB2, "All of Greater Manchester")]), alt=True))
    faqs = [(f"Which areas of {b} do you cover?", f"The {len(ps)} places listed here and the streets between them. Send your postcode and we confirm an instructor before you pay."),
            (f"How much are driving lessons in {b}?", "£35 an hour for 2 hours or more, £40 single, £350 for 10 hours. New learners: first 10 hours £330. Students and NHS staff: £320."),
            (f"Which test centre is nearest to {b}?", "It depends where you live: " + "; ".join(f"{GSHORT[k]} for {c} places" for k, c in cn.most_common(3)) + "."),
            ("Is there an app?", "Yes: the DriveSQ Portal, free with lessons, on the App Store and in any browser.")]
    gpage(f, f"Every {b} area", f"Driving Lessons in Every {b} Area | DriveSQ", f"Driving lessons in all {len(ps)} places in {b} with a DriveSQ page: postcode, ward and nearest driving test centre for each, from £35/hr.",
          f"driving lessons {b.lower()}, driving school {b.lower()}, driving instructor {b.lower()}, driving lessons near me {b.lower()}",
          hero(f"{GM} · {b}", "Every", f"{e(b)} area.", f"{len(ps)} places, each with its own page", [("bi-geo", f"{len(ps)} places"), ("bi-cash-coin", "£35/hr"), ("bi-phone", "Free app")], ("#places", "bi-list", "All places")),
          secs, faqs, ["gm_os", "data", "app"])


def gm_hub(site_pages):
    rows = [(f'<a href="{bhub(b)}">{b}</a>', str(sum(1 for p in PL if p["boro"] == b)), (f'<a href="{EXISTING_BORO[b]}">Driving lessons in {b}</a>' if os.path.exists(os.path.join(HERE, EXISTING_BORO[b])) else "")) for b in BOROS]
    secs = [kpis([(str(len(PL)), "places with a page"), ("10", "boroughs"), ("9", "test centres with DVSA data"), ("Free", "DriveSQ Portal app")]),
            sec("boroughs", "Boroughs", "Every Greater Manchester borough", "", table(["Borough", "Places", "Main page"], rows)),
            sec("centres", "Test centres", "The nine test centres", "", chips(CENTRE_CHIPS + [(croad(k), f"Roads around {GSHORT[k]}") for k in GC] + [(GHUB, "All 9 compared")]), alt=True),
            sec("colleges", "Colleges and universities", "Driving lessons near colleges and universities", "", chips([(f, n) for f, n, h, _ in site_pages if not h])),
            sec("hospitals", "Hospitals", "Driving lessons near NHS hospitals", "", chips([(f, n) for f, n, h, _ in site_pages if h]), alt=True),
            sec("data", "Data and guides", "Test data and learner guides", "", chips(TOPICS + [(APPF, "The DriveSQ app")]))]
    faqs = [("Which parts of Greater Manchester do you cover?", "All ten boroughs. Send your postcode and we confirm an instructor for your street before you pay."),
            ("How much are driving lessons in Greater Manchester?", "£35 an hour for 2 hours or more, £40 single, £350 for 10 hours. New learners: first 10 hours £330. Students and NHS staff: £320."),
            ("How many driving test centres are there in Greater Manchester?", "Nine: Cheetham Hill, West Didsbury, Sale, Bredbury, Bury, Bolton, Atherton, Rochdale and Chadderton."),
            ("Is there an app?", "Yes: the DriveSQ Portal, free with lessons, on the App Store and in any browser.")]
    gpage(GHUB2, "Every area", "Driving Lessons in Every Greater Manchester Area",
          f"DriveSQ driving lessons across all 10 Greater Manchester boroughs: {len(PL)} local pages, 9 test centres with DVSA data, colleges, hospitals and the free app.",
          "driving lessons greater manchester, driving school greater manchester, driving instructor near me manchester, driving lessons near me",
          hero(GM, "Every", "area.", f"{len(PL)} places across 10 boroughs", [("bi-geo", "10 boroughs"), ("bi-bar-chart", "9 test centres"), ("bi-phone", "Free app")], ("#boroughs", "bi-list", "Boroughs")),
          secs, faqs, ["gm_os", "data", "app"])


def app_page():
    secs = [kpis([("Free", "with DriveSQ lessons"), ("iPhone", "on the App Store"), ("Android", "in any browser"), ("700+", "theory questions")]),
            app_sec(full=True, where=GM).replace("Most Birmingham driving schools give", "Most driving schools give"),
            sec("how", "Getting it", "How Greater Manchester learners get the app", "", LOC_steps([
                ("Book lessons.", "Send your postcode; we confirm an instructor before you pay."), ("Get your login.", "Your instructor links your account to you."),
                ("iPhone:", "download DriveSQ Portal from the App Store."), ("Android or laptop:", "open the portal in your browser; it works the same way."),
                ("Use it every lesson.", "Book and move lessons, see your skill ratings, practise theory and message your instructor.")]), alt=True),
            sec("compare", "Why it matters", "What most driving schools give you instead", "", table(["", ""], [(e(a), e(b)) for a, b in APP_WHY]))]
    faqs = [("Is the DriveSQ app free?", "Yes, for DriveSQ learners. It comes with your lessons."),
            ("Is there an Android app?", "Not yet. Android users open the same portal in their browser."),
            ("What can I do in the app?", "Book and move lessons, see your hours and skill ratings, practise theory questions and mock tests, and message your instructor."),
            ("Do I need the app to have lessons?", "No, but it makes it easier to keep track of your progress."),
            ("Where do I download it?", "Search for DriveSQ Portal on the App Store, or use the link on this page.")]
    gpage(APPF, "The DriveSQ app", "DriveSQ Portal App for Manchester Learners | Free",
          "The free DriveSQ Portal app for Greater Manchester learners: book lessons, track your progress and practise theory. On the App Store and in any browser.",
          "driving lesson app manchester, learner driver app, driving school app manchester, drivesq app, drivesq portal",
          hero(f"{GM} · app", "The DriveSQ", "app.", "Free with every DriveSQ lesson", [("bi-apple", "App Store"), ("bi-globe", "Any browser"), ("bi-graph-up", "Your progress")], ("#app", "bi-phone", "See the app")),
          secs, faqs, ["app", "data"], app=False)


def LOC_steps(items): return '<ol style="font-size:.95rem">' + "".join(f'<li class="mb-2"><b>{e(a)}</b> {e(b)}</li>' for a, b in items) + "</ol>"


def link_old():
    """existing Manchester place pages get a link to their borough hub and the app (idempotent)"""
    mark = "<!-- DSQ-GM-PLACES -->"; st = "display:inline-block;margin:0 8px 8px 0;padding:8px 14px;border:1px solid rgba(209,10,17,.35);border-radius:999px;font-size:.85rem;text-decoration:none"
    n = 0
    targets = {p["old"]: p for p in PL if p["old"]}
    targets.update({EXISTING_BORO[b]: {"boro": b, "near": [], "name": b} for b in BOROS if os.path.exists(os.path.join(HERE, EXISTING_BORO[b]))})
    for t, p in targets.items():
        path = os.path.join(HERE, t); h = open(path, encoding="utf-8").read()
        items = [(bhub(p["boro"]), f"Every {p['boro']} area")] + [(plink(x[1]), x[1]) for x in p["near"] if plink(x[1]) and plink(x[1]) != t][:6] + [(GHUB2, "All of Greater Manchester"), (APPF, "The DriveSQ app")]
        block = mark + '<section class="sol-sec" style="padding:28px 0"><div class="container"><span class="eye" style="display:block;margin-bottom:10px">Near ' + e(p["name"]) + '</span><div style="display:flex;flex-wrap:wrap">' + \
            "".join(f'<a href="{a}" style="{st}">{e(b)}</a>' for a, b in items) + "</div></div></section>" + mark.replace("<!--", "<!--/")
        h = re.sub(re.escape(mark) + ".*?" + re.escape(mark.replace("<!--", "<!--/")) + "\n?", "", h, flags=re.S)
        end = "</main>" if "</main>" in h else "<footer" if "<footer" in h else None
        if not end: continue
        open(path, "w", encoding="utf-8").write(h.replace(end, block + "\n" + end, 1)); n += 1
    return n


def main():
    for p in NEW: place(p)
    site_pages = [r for r in (site(x) for x in SITES if x["name"] in SITE_OK) if r]
    for k in GC: centre_roads(k)
    for b in BOROS: boro_hub(b, [s for s in site_pages if s[3] == b])
    gm_hub(site_pages); app_page()
    for f, h in GPAGES.items(): open(os.path.join(HERE, f), "w", encoding="utf-8").write(h)
    os.makedirs(os.path.join(HERE, "assets/dsq"), exist_ok=True)
    for a, body in GMM.ASSETS.items(): open(os.path.join(HERE, a), "w", encoding="utf-8").write(body)
    sm = os.path.join(HERE, "sitemap-1.xml"); x = open(sm, encoding="utf-8").read()
    for f in GPAGES:
        loc = f"<loc>{L.SITE}/{f}</loc>"
        x = re.sub(re.escape(loc) + r"<lastmod>[^<]*</lastmod>", loc + f"<lastmod>{TODAY}</lastmod>", x) if loc in x else x.replace("</urlset>", f"  <url>{loc}<lastmod>{TODAY}</lastmod></url>\n</urlset>")
    open(sm, "w", encoding="utf-8").write(x)
    print("wrote", len(GPAGES), f"pages ({len(NEW)} places, {len(site_pages)} colleges/hospitals) | linked from", link_old(), "existing pages")


if __name__ == "__main__":
    main()
