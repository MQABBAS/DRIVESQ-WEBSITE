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
TODAY = "2026-12-20"
RD = json.load(open(os.path.join(HERE, "_data/gm_roads.json"), encoding="utf-8"))["roads"]
SQH = json.load(open(os.path.join(HERE, "_data/sq_hoods.json"), encoding="utf-8"))      # place pages on sqdrivingschool.com (sister school), by slug
SQ = "https://sqdrivingschool.com/"
ROADF = "greater-manchester-roads-for-learners.html"
GHUB2 = "driving-lessons-greater-manchester-every-area.html"
APPF = "driving-lesson-app-manchester.html"
EXISTING_BORO = {"Bolton": "driving-lessons-bolton.html", "Bury": "driving-lessons-bury.html", "Manchester": "driving-lessons-manchester.html", "Oldham": "driving-lessons-oldham.html",
                 "Rochdale": "driving-lessons-rochdale.html", "Salford": "driving-lessons-salford.html", "Stockport": "driving-lessons-stockport.html", "Tameside": "driving-lessons-tameside.html",
                 "Trafford": "driving-lessons-trafford.html", "Wigan": "driving-lessons-wigan.html"}
I.SRC.update({"gm_os": ("OS Open Names and Code-Point Open — places, roads, schools, stations and postcodes (Contains OS data © Crown copyright 2026)", "https://www.ordnancesurvey.co.uk/products/os-open-names"),
              "gm_roads": ("OS Open Roads — roundabouts, dual carriageways, A and B roads, dead ends and motorway junctions (Contains OS data © Crown copyright and database right 2026)", "https://www.ordnancesurvey.co.uk/products/os-open-roads"),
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
def nth(i): return f"{i}th" if 10 < i % 100 < 14 else f"{i}" + {1: "st", 2: "nd", 3: "rd"}.get(i % 10, "th")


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


# ───────────────────────── what is on the road (OS Open Roads, within a mile) ─────────────────────────
def rkey(p): return f"p|{p['slug']}|{p['boro']}"
def mj_name(x): return re.sub(r"^(\S+) J", r"\1 junction ", x)
def sq_url(p):
    b = SQH.get(p["slug"])
    return SQ + f"driving-lessons/{p['slug']}.html" if b and (b == p["boro"] or not p["dup"]) else None


def road_advice(r, n):
    """plain advice that follows from the numbers, so no two places read the same"""
    out = []
    if r["roundabouts"] == 0 and r["mini"] == 0: out.append(f"There is no roundabout within a mile of {e(n)}, so roundabout lessons mean a short drive out. Ask your instructor to plan it in early.")
    elif r["roundabouts"] == 0: out.append(f"There are {r['mini']} small roundabouts within a mile but no full-size one, so larger roundabouts are practised a short drive away.")
    elif r["roundabouts"] >= 5: out.append(f"With {r['roundabouts']} full-size roundabouts within a mile, lane choice and signalling on roundabouts can be practised close to home.")
    if r["dual"] < 0.3: out.append("There is almost no dual carriageway nearby, so joining and leaving faster roads is practised further out.")
    elif r["dual"] >= 3: out.append(f"{r['dual']:g} miles of dual carriageway within a mile gives plenty of practice at lane changes and higher speeds.")
    if r["ends"] >= 300: out.append(f"{r['ends']} dead-end roads nearby give quiet places for a first lesson, turning in the road and parking.")
    elif r["ends"] < 150: out.append("Fewer quiet dead-end roads than most places, so early lessons may start on a nearby estate.")
    if r["mj"] and r["mj"][0][0] <= 1.5: out.append(f"{mj_name(r['mj'][0][1])} is {miles(r['mj'][0][0])} away. Learners can drive on motorways only with an approved instructor in a dual-control car.")
    return out


def road_sec(key, n, alt=False):
    r = RD.get(key)
    if not r: return None
    P = [v for k, v in RD.items() if k[0] == "p"]
    def rank(f): return sum(1 for v in P if v[f] > r[f]) + 1
    rows = [("Full-size roundabouts", str(r["roundabouts"]), ("On " + e("; ".join(r["rb_on"][:4]))) if r["rb_on"] else ("None within a mile" if not r["roundabouts"] else "")),
            ("Small roundabouts (mostly mini)", str(r["mini"]), ""),
            ("Dual carriageway", f"{r['dual']:g} mi", ""),
            ("A roads", f"{r['a']:g} mi", e(", ".join(f"{x} ({m:g} mi)" for x, m in r["numbered"] if x[0] == "A")[:160])),
            ("B roads", f"{r['b']:g} mi", e(", ".join(f"{x} ({m:g} mi)" for x, m in r["numbered"] if x[0] == "B")[:160])),
            ("Slip roads", str(r["slips"]), "Joining and leaving faster roads"),
            ("Dead-end roads", str(r["ends"]), "Quiet places for first lessons and manoeuvres"),
            ("Junctions", f"{r['junctions']:,}", "Every point where roads meet"),
            ("All roads", f"{r['total']:g} mi", f"{r['local']:g} miles of it are local streets")]
    if r["mway"]: rows.insert(3, ("Motorway", f"{r['mway']:g} mi", "Learners may drive on it only with an approved instructor in a dual-control car"))
    if r["mj"]: rows.append(("Nearest motorway junctions", "", e("; ".join(f"{mj_name(x)} ({miles(d)})" for d, x in r["mj"]))))
    if r["tunnel"]: rows.append(("Road tunnel", "Yes", "At least one road within a mile runs through a tunnel"))
    adv = road_advice(r, n)
    return sec("onroad", "Measured", f"What you'll meet on the road in {e(n)}", "Counted within one mile, from Ordnance Survey road data.",
               table(["Within 1 mile", "How much", "Detail"], rows, f"Source: OS Open Roads. Of the {len(P)} Greater Manchester places we measured, {rank('roundabouts') - 1} have more full-size roundabouts within a mile than {e(n)} and {rank('dual') - 1} have more dual carriageway. "
                     f'<a href="{ROADF}">Compare every place</a>.') + ("<ul>" + "".join(f"<li>{a}</li>" for a in adv) + "</ul>" if adv else ""), alt)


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
    sister = (f'<p class="sol-note mt-3">Our sister school, SQ Driving School, has lesson notes for {e(n)}: pick-up points, the roads lessons use and a 10-hour plan. '
              f'<a href="{sq_url(p)}">Read the {e(n)} lesson notes on sqdrivingschool.com</a>.</p>') if sq_url(p) else ""
    secs = [kpis([(f"{dist[k0]} mi", f"to {s0['short']} test centre"), (fmt(s0["p"]), f"{s0['short']} pass rate {Y}"), (fmt(s0["med"], " wks"), f"median wait ({WMO})"), (f"{p['postcodes']:,}", "postcodes within ½ mile")]),
            sec("local", n, f"Learning to drive in {e(n)}", f"{b} · {p['district']} · {e(p['ward'])} ward", story + cards(cs) + streets),
            road_sec(rkey(p), n, alt=True),
            sec("centres", "Test centres", f"Which driving test centre for {e(n)}?", "", choice(n, dist) + ctab),
            sec("sectors", "Postcodes", f"Postcode sectors around {e(n)}", "",
                table(["Sector", "Postcodes within ½ mile"], [(e(sc), f"{c:,}") for sc, c in p["sectors"]], "Source: OS Code-Point Open. Send your full postcode and we confirm an instructor before you pay.")),
            sec("prices", "Prices", f"Driving lesson prices in {e(n)}", "Manual and automatic are the same price.", price_cards()),
            sec("nearby", "Nearby", f"Around {e(n)}", "", chips(near_chips + more_chips) + sister, alt=True)]
    secs = [x for x in secs if x]; r = RD[rkey(p)]
    faqs = [(f"How much are driving lessons in {n}?", "£35 an hour for lessons of 2 hours or more, £40 for a single hour, £350 for 10 hours, manual or automatic. New learners get their first 10 hours for £330; students and NHS staff £320."),
            (f"Which driving test centre is nearest to {n}?", f"{s0['name']}, about {miles(dist[k0])} away in a straight line. Next is {SG[by[1]]['name']} at {miles(dist[by[1]])}."),
            (f"What is the pass rate at {s0['short']} test centre?", f"{fmt(s0['p'])} in {Y}, and {fmt(s0['first'])} for first attempts (DVSA). The Great Britain figure was {fmt(NP)}."),
            (f"Are there roundabouts and dual carriageways to practise on near {n}?", f"Within a mile of {n} there are {r['roundabouts']} full-size roundabouts, {r['mini']} small ones, {r['dual']:g} miles of dual carriageway and {r['a']:g} miles of A road (OS Open Roads)."
             + (f" The nearest motorway junction is {mj_name(r['mj'][0][1])}, {miles(r['mj'][0][0])} away." if r["mj"] else "")),
            (f"Do you cover {n} ({p['district']})?", "Send your full postcode in the form. We confirm an instructor for your street before you pay, or tell you straight away if we can't."),
            (f"Can I be picked up from school or college in {n}?", "Yes. Lessons can start and finish at home, school, college or work" + (f", for example {(coll + secd)[0][1]}" if coll or secd else "") + "."),
            ("Is there an app?", "Yes: the DriveSQ Portal, free with lessons. Book and move lessons, see your progress and practise theory. On the App Store for iPhone, and in any browser on Android.")]
    t = next((x for x in (f"Driving Lessons {n}, {b} | DriveSQ", f"Driving Lessons {n} | £35/hr | DriveSQ", f"Driving Lessons {n} | DriveSQ", f"Driving Lessons {n}") if len(x) <= 60), f"Driving Lessons {n}"[:60])
    d = f"Driving lessons in {n}, {b} ({p['district']}): £35/hr, pick-up from home or college, nearest test centre {s0['short']} ({dist[k0]} mi) and its DVSA pass rate."
    if len(d) > 160: d = f"Driving lessons in {n} ({p['district']}): £35/hr, home pick-up, nearest test centre {s0['short']} ({dist[k0]} mi) and DVSA pass rates."
    if len(d) > 160: d = f"Driving lessons in {n} ({p['district']}): £35/hr, home pick-up, nearest test centre and DVSA pass rates."
    gpage(f, n, t, d, f"driving lessons {n.lower()}, driving instructor {n.lower()}, driving school {n.lower()}, driving lessons {p['district'].lower()}, automatic driving lessons {n.lower()}, driving lessons {b.lower()}",
          hero(f"{b} · {p['district']}", "Driving lessons", f"{e(n)}.", f"£35 an hour, pick-up in {e(n)}, free app", [("bi-geo-alt", p["district"]), ("bi-cash-coin", "£35/hr"), ("bi-phone", "Free app")], ("#local", "bi-signpost-split", "Local roads")),
          secs, faqs, ["gm_os", "gm_roads", "data", "gwaits", "app"], pick=near_chips[:8] + [(bhub(b), f"Every {b} area")])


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
            road_sec(f"s|{x['slug']}", n),
            sec("prices", "Prices", "What lessons cost", f"£320 for 10 hours for {who}.", price_cards()),
            sec("nearby", "Nearby", "Areas nearby", "", chips([(plink(m), f"Driving lessons {m}") for _, m in nb if plink(m)] + [(bhub(x["boro"]), f"Every {x['boro']} area"), (gcpage(k0), f"{GSHORT[k0]} test centre"), (APPF, "The DriveSQ app")]), alt=True)]
    faqs = [(f"Can I have driving lessons from {n}?", f"Yes. Lessons can start and finish at {n} or at your home. Send your postcode and we confirm an instructor before you pay."),
            (f"Is there a discount for {who}?", f"Yes: 10 hours for £320 instead of £350. {offer} Standard lessons are £35 an hour for 2 hours or more."),
            (f"Which driving test centre is nearest to {n}?", f"{s0['name']}, about {miles(dist[k0])} away. Next is {SG[by[1]]['name']} at {miles(dist[by[1]])}."),
            ("Manual or automatic?", "Both, at the same price."),
            ("Is there an app?", "Yes: the DriveSQ Portal, free with lessons, on the App Store and in any browser.")]
    secs = [y for y in secs if y]
    t = next(t for t in (f"Driving Lessons near {n} | DriveSQ", f"Driving Lessons near {n}", f"Driving Lessons: {n}"[:60]) if len(t) <= 60)
    d = f"Driving lessons near {n}: 10 hours £320 for {who}, pick-up on site, nearest test centre {s0['short']} ({dist[k0]} mi) and its DVSA pass rate."
    if len(d) > 160: d = f"Driving lessons near {n}: 10 hours £320 for {who}, pick-up on site and the nearest test centre."
    if len(d) > 160: d = f"Driving lessons near {n[:80]}: £320 for 10 hours for {who}, pick-up on site."
    gpage(f, n, t, d, f"driving lessons near {n.lower()}, {'nhs' if hosp else 'student'} driving lessons {x['boro'].lower()}, driving lessons {x['district'].lower()}",
          hero(f"{x['boro']} · {'NHS' if hosp else 'students'}", "Driving lessons near", f"{e(n)}.", f"10 hours for £320 for {who}", [("bi-geo-alt", "Pick-up on site"), ("bi-cash-coin", "£320 / 10 hrs"), ("bi-phone", "Free app")], ("#local", "bi-info-circle", "How it works")),
          secs, faqs, ["gm_os", "gm_roads", "data", "app"])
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
            road_sec(f"c|{k}", f"{n} test centre"),
            sec("data", "DVSA data", f"{e(n)} test centre results", "", compare_table(k), alt=True)]
    r = RD[f"c|{k}"]
    faqs = [(f"What are the {n} driving test routes?", "DVSA does not publish test routes. Every test starts and finishes at the centre, so the roads listed here, nearest first, are the ones to practise."),
            (f"How many roads are near {n} test centre?", f"{len(rd)} named roads within a mile, from OS data."),
            (f"Are there roundabouts near {n} test centre?", f"{r['roundabouts']} full-size roundabouts and {r['mini']} small ones within a mile, with {r['dual']:g} miles of dual carriageway and {r['a']:g} miles of A road (OS Open Roads)."),
            (f"What is the pass rate at {n}?", f"{fmt(s['p'])} in {Y}; first attempts {fmt(s['first'])}."),
            ("Can my instructor take me on the test routes?", "Yes. Lessons and mock tests can use any of these public roads."),
            ("Is there an app?", "Yes: the DriveSQ Portal, free with lessons, on the App Store and in any browser.")]
    gpage(f, f"Roads around {n}", f"{n} Driving Test Routes: Every Road Nearby"[:60] if len(f"{n} Driving Test Routes: Every Road Nearby") <= 60 else f"{n} Test Routes: Every Road Nearby",
          f"Every named road within a mile of {n} driving test centre ({len(rd)} roads, nearest first), the main roads nearby and DVSA pass rates.",
          f"{n.lower()} driving test routes, {n.lower()} test centre roads, {n.lower()} test routes, driving test routes {n.lower()}",
          hero(f"{GM} · test routes", n, "test centre roads.", f"{len(rd)} named roads within a mile", [("bi-signpost-split", f"{len(rd)} roads"), ("bi-bar-chart", fmt(s["p"]) + " pass rate"), ("bi-clipboard-check", "Mock tests")], ("#roads", "bi-signpost-split", "The roads")),
          secs, faqs, ["gm_os", "gm_roads", "gm_find", "data", "app"])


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
            sec("data", "Data and guides", "Test data and learner guides", "", chips(TOPICS + [(ROADF, "Roads for learners: the data"), (APPF, "The DriveSQ app")]))]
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


def old_data(p):
    """measured facts for an existing place page: nearest test centres with DVSA results and what is on the road within a mile"""
    r = RD.get(rkey(p)) if "slug" in p else None
    if not r: return ""
    n = p["name"]; by = sorted(GC, key=lambda k: p["centres"][k])[:3]
    td = 'style="padding:7px 10px;border-bottom:1px solid rgba(128,128,128,.25);text-align:left;font-size:.9rem"'
    tab = lambda head, rows: '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;margin:10px 0 18px"><tr>' + "".join(f"<th {td}>{h}</th>" for h in head) + "</tr>" + \
        "".join("<tr>" + "".join(f"<td {td}>{c}</td>" for c in row) + "</tr>" for row in rows) + "</table></div>"
    t1 = tab(["Test centre", "Distance", f"Pass rate {Y}", "First attempts", f"Median wait ({WMO})"],
             [(f'<a href="{gcpage(k)}">{e(GSHORT[k])}</a>', f"{p['centres'][k]} mi", fmt(SG[k]["p"]), fmt(SG[k]["first"]), fmt(SG[k]["med"], " wks")) for k in by])
    rows = [("Full-size roundabouts", str(r["roundabouts"]) + (" (" + e("; ".join(r["rb_on"][:3])) + ")" if r["rb_on"] else "")), ("Small roundabouts (mostly mini)", str(r["mini"])),
            ("Dual carriageway", f"{r['dual']:g} mi"), ("A roads", f"{r['a']:g} mi" + (" (" + e(", ".join(x for x, _ in r["numbered"] if x[0] == "A")[:80]) + ")" if r["a"] else "")),
            ("B roads", f"{r['b']:g} mi"), ("Dead-end roads for quiet practice", str(r["ends"])), ("All roads", f"{r['total']:g} mi")]
    if r["mj"]: rows.append(("Nearest motorway junctions", e("; ".join(f"{mj_name(x)} ({miles(d)})" for d, x in r["mj"]))))
    adv = road_advice(r, n)
    sis = f' Our sister school has <a href="{sq_url(p)}">lesson notes for {e(n)} on sqdrivingschool.com</a>.' if sq_url(p) else ""
    return (f'<h2 style="font-size:1.35rem;margin:0 0 6px">{e(n)} in numbers: test centres and roads</h2>'
            f'<p style="font-size:.95rem">Measured from the centre of {e(n)}. Test results are DVSA figures; road counts are within one mile, from Ordnance Survey data.</p>' + t1 + tab(["On the road within 1 mile", "How much"], rows)
            + ("<ul style='font-size:.95rem'>" + "".join(f"<li>{a}</li>" for a in adv) + "</ul>" if adv else "")
            + f'<p style="font-size:.8rem;opacity:.8">Sources: <a href="https://www.gov.uk/government/statistical-data-sets/car-driving-test-data-by-test-centre" rel="nofollow">DVSA car driving test data by test centre</a>; OS Open Roads and OS Open Names '
              f'(Contains OS data © Crown copyright and database right 2026). Straight-line distances. <a href="{ROADF}">Compare every Greater Manchester place</a>.{sis}</p>')


def link_old():
    """existing Manchester place pages get their measured data (test centres, roads) and links to their borough hub and the app (idempotent)"""
    mark = "<!-- DSQ-GM-PLACES -->"; st = "display:inline-block;margin:0 8px 8px 0;padding:8px 14px;border:1px solid rgba(209,10,17,.35);border-radius:999px;font-size:.85rem;text-decoration:none"
    n = 0
    targets = {EXISTING_BORO[b]: {"boro": b, "near": [], "name": b} for b in BOROS if os.path.exists(os.path.join(HERE, EXISTING_BORO[b]))}
    targets.update({p["old"]: p for p in PL if p["old"]})
    for t, p in targets.items():
        path = os.path.join(HERE, t); h = open(path, encoding="utf-8").read()
        items = [(bhub(p["boro"]), f"Every {p['boro']} area")] + [(plink(x[1]), x[1]) for x in p["near"] if plink(x[1]) and plink(x[1]) != t][:6] + [(GHUB2, "All of Greater Manchester"), (ROADF, "Roads for learners"), (APPF, "The DriveSQ app")]
        block = mark + '<section class="sol-sec" style="padding:28px 0"><div class="container">' + old_data(p) + '<span class="eye" style="display:block;margin-bottom:10px">Near ' + e(p["name"]) + '</span><div style="display:flex;flex-wrap:wrap">' + \
            "".join(f'<a href="{a}" style="{st}">{e(b)}</a>' for a, b in items) + "</div></div></section>" + mark.replace("<!--", "<!--/")
        h = re.sub(re.escape(mark) + ".*?" + re.escape(mark.replace("<!--", "<!--/")) + "\n?", "", h, flags=re.S)
        end = "</main>" if "</main>" in h else "<footer" if "<footer" in h else None
        if not end: continue
        open(path, "w", encoding="utf-8").write(h.replace(end, block + "\n" + end, 1)); n += 1
    return n


def roads_page():
    P = [(p, RD[rkey(p)]) for p in PL if rkey(p) in RD]
    pl = lambda p: f'<a href="{p["file"]}">{e(p["name"])}</a>'
    top = lambda f, k=20: [(pl(p), p["boro"], (f"{r[f]:g} mi" if f in ("dual", "a", "mway") else str(r[f]))) for p, r in sorted(P, key=lambda t: (-t[1][f], t[0]["name"]))[:k]]
    brow = []
    for b in BOROS:
        q = [r for p, r in P if p["boro"] == b]; m = lambda f: sum(r[f] for r in q) / len(q)
        brow.append((f'<a href="{bhub(b)}">{b}</a>', str(len(q)), f"{m('roundabouts'):.1f}", f"{m('mini'):.1f}", f"{m('dual'):.1f} mi", f"{m('a'):.1f} mi", str(sum(1 for r in q if r["roundabouts"] == 0)), str(sum(1 for r in q if r["mj"] and r["mj"][0][0] <= 1.5))))
    crow = [(f'<a href="{croad(k)}">{GSHORT[k]}</a>', str(c["roundabouts"]), str(c["mini"]), f"{c['dual']:g} mi", f"{c['a']:g} mi", f"{c['b']:g} mi", str(c["slips"]), (f"{mj_name(c['mj'][0][1])} ({c['mj'][0][0]} mi)" if c["mj"] else "")) for k in GC for c in [RD[f"c|{k}"]]]
    allrows = [(pl(p), p["boro"], str(r["roundabouts"]), str(r["mini"]), f"{r['dual']:g}", f"{r['a']:g}", str(r["ends"]), (f"{r['mj'][0][1]} ({r['mj'][0][0]})" if r["mj"] else "")) for p, r in sorted(P, key=lambda t: t[0]["name"])]
    zero = sum(1 for _, r in P if r["roundabouts"] == 0); zero2 = sum(1 for _, r in P if r["roundabouts"] == 0 and r["mini"] == 0); nod = sum(1 for _, r in P if r["dual"] < 0.3)
    mx = max(RD[f"c|{k}"]["roundabouts"] for k in GC); rbtop = " and ".join(GSHORT[k] for k in GC if RD[f"c|{k}"]["roundabouts"] == mx)
    mostrb = max(GC, key=lambda k: RD[f"c|{k}"]["roundabouts"]); mostd = max(GC, key=lambda k: RD[f"c|{k}"]["dual"])
    secs = [kpis([(str(len(P)), "places measured"), (str(zero), "have no full-size roundabout within a mile"), (str(nod), "have almost no dual carriageway"), ("9", "test centres measured")]),
            sec("why", "Why it matters", "Where you live decides what you practise", "", f"<p>The driving test can include roundabouts, dual carriageways and busy A roads. Some parts of {GM} have all three on the doorstep and some have none. "
                f"We counted them within one mile of {len(P)} places, using Ordnance Survey's open road map, so you and your instructor can see what needs a planned trip.</p>" +
                cards([("bi-arrow-repeat", f"{zero} places with no roundabout", f"No full-size roundabout within a mile. {zero2} of them have no mini-roundabout either."),
                       ("bi-speedometer2", f"{nod} places with no dual carriageway", "Less than 0.3 miles within a mile, so faster roads are practised further out."),
                       ("bi-signpost-2", "Test centres differ too", f"{rbtop} {'have' if ' and ' in rbtop else 'has'} the most full-size roundabouts within a mile of the centre ({mx}); {GSHORT[mostd]} has the most dual carriageway."),
                       ("bi-info-circle", "What this is not", "These are counts of roads near a place. DVSA does not publish test routes and these are not routes.")])),
            sec("centres", "Test centres", "Roads within a mile of each test centre", "Every test starts and finishes at the centre.",
                table(["Test centre", "Roundabouts", "Small roundabouts", "Dual carriageway", "A roads", "B roads", "Slip roads", "Nearest motorway junction"], crow, "Source: OS Open Roads. Counted within one mile of the test centre."), alt=True),
            sec("boroughs", "Boroughs", "Borough by borough", "Averages across the places we measured in each borough.",
                table(["Borough", "Places", "Roundabouts (avg)", "Small roundabouts (avg)", "Dual carriageway (avg)", "A roads (avg)", "Places with no roundabout", "Places within 1.5 mi of a motorway junction"], brow, "Source: OS Open Roads.")),
            sec("toprb", "Roundabouts", "Most roundabouts within a mile", "Full-size roundabouts only.", table(["Place", "Borough", "Roundabouts"], top("roundabouts")), alt=True),
            sec("topdual", "Dual carriageways", "Most dual carriageway within a mile", "", table(["Place", "Borough", "Dual carriageway"], top("dual"))),
            sec("topa", "A roads", "Most A road within a mile", "", table(["Place", "Borough", "A roads"], top("a")), alt=True),
            sec("topend", "Quiet roads", "Most dead-end roads within a mile", "Good for first lessons and manoeuvres.", table(["Place", "Borough", "Dead-end roads"], top("ends"))),
            sec("all", "Every place", f"All {len(P)} places", "Miles are within one mile of the place's centre.",
                f'<details><summary style="cursor:pointer;font-weight:600">Show all {len(P)} places</summary>' + table(["Place", "Borough", "Roundabouts", "Small roundabouts", "Dual carriageway (mi)", "A roads (mi)", "Dead ends", "Nearest motorway junction (mi)"], allrows, "Source: OS Open Roads.") + "</details>", alt=True)]
    faqs = [(f"Which {GM} test centre has the most roundabouts nearby?", f"{rbtop}, with {mx} full-size roundabouts within a mile of the centre (OS Open Roads)."),
            (f"Which {GM} test centre has the most dual carriageway nearby?", f"{GSHORT[mostd]}, with {RD['c|' + mostd]['dual']:g} miles within a mile of the centre."),
            ("Are these the driving test routes?", "No. DVSA does not publish test routes. These are counts of the roads within a mile of each place and each test centre."),
            ("Can learners drive on motorways?", "Yes, but only with an approved driving instructor in a car fitted with dual controls. Motorway driving is not part of the driving test."),
            ("Where does the data come from?", "OS Open Roads, Ordnance Survey's open map of every road in Great Britain. We counted roundabouts, dual carriageways, A and B roads, slip roads and dead ends within one mile of each place.")]
    gpage(ROADF, "Roads for learners", "Greater Manchester Roads for Learner Drivers: The Data",
          f"Roundabouts, dual carriageways, A roads and quiet streets within a mile of {len(P)} Greater Manchester places and all 9 driving test centres, from OS data.",
          "roundabouts manchester learner drivers, where to practise driving manchester, dual carriageway practice manchester, quiet roads to practise driving manchester, driving test centre roundabouts manchester",
          hero(f"{GM} · road data", "Roads for", "learner drivers.", f"{len(P)} places and 9 test centres measured", [("bi-arrow-repeat", "Roundabouts"), ("bi-speedometer2", "Dual carriageways"), ("bi-signpost-split", "Quiet roads")], ("#centres", "bi-bar-chart", "Test centres")),
          secs, faqs, ["gm_roads", "gm_os", "gm_find", "app"])


def sq_export():
    """short facts for the matching place pages on sqdrivingschool.com, so both sites quote the same numbers"""
    out = {}
    for p in PL:
        r = RD.get(rkey(p))
        if not r or (p["slug"] in out and SQH.get(p["slug"]) != p["boro"]): continue
        by = sorted(GC, key=lambda k: p["centres"][k])[:2]
        out[p["slug"]] = {"boro": p["boro"], "url": f"{L.SITE}/{p['file']}", "centres": [[GSHORT[k], p["centres"][k], SG[k]["p"], SG[k]["first"], SG[k]["med"], f"{L.SITE}/{gcpage(k)}"] for k in by],
                          "rb": r["roundabouts"], "rb_on": r["rb_on"][:2], "mini": r["mini"], "dual": r["dual"], "a": r["a"], "ends": r["ends"], "mj": r["mj"][:1], "aroads": [x for x, _ in r["numbered"] if x[0] == "A"][:4]}
    json.dump({"year": Y, "wait_month": WMO, "national": NP, "roads_page": f"{L.SITE}/{ROADF}", "places": out}, open(os.path.join(HERE, "_data/sq_export.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"), sort_keys=True)


def main():
    for p in NEW: place(p)
    site_pages = [r for r in (site(x) for x in SITES if x["name"] in SITE_OK) if r]
    for k in GC: centre_roads(k)
    for b in BOROS: boro_hub(b, [s for s in site_pages if s[3] == b])
    gm_hub(site_pages); app_page(); roads_page(); sq_export()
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
