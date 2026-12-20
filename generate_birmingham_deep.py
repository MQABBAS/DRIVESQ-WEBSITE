#!/usr/bin/env python3
"""DriveSQ Birmingham, phase 2 (plan: docs/birmingham-seo-plan.md, section 4): run via generate_birmingham.py.
  35 postcode district pages (B1 to B76, the districts that are mostly in Birmingham and have no DriveSQ page yet)
  5 'roads around the test centre' guides (named roads within a mile of each centre, from OS Open Names)
Each district page: its wards and neighbourhoods, every postcode sector with its nearest test centre, the distance to all five
centres and their DVSA figures, and its named streets."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from generate_birmingham_base import *          # noqa: F401,F403
import generate_birmingham_local as LOC
import generate_birmingham_roads as RDS

DISTRICTS = {d["district"]: d for d in AR["districts"]}
SKIP = {"B43", "B62", "B99"}                     # mostly outside Birmingham, or not a geographic district
SOLIHULL_DONE = {"B25", "B26", "B27", "B28", "B33", "B34", "B35", "B36", "B37"}     # already have pages (generate_solihull_postcodes.py)
NEWD = [d for d in DISTRICTS if d not in SKIP | SOLIHULL_DONE]
OLDD = sorted(SOLIHULL_DONE, key=lambda z: int(z[1:]))
CROADS = AR["centre_roads"]
ADDR = {"kingstanding": "Birdbrook Road, Kingstanding, B44 9UL", "south-yardley": "Clay Lane, South Yardley, B26 1EA", "kings-heath": "Alcester Road South, B14 5JA",
        "garretts-green": "postcode B33 0SD", "shirley": "postcode B90 4AA"}


def dfile(d): return f"driving-lessons-{d.lower()}.html"
def rfile(k): return f"{k}-driving-test-routes.html"


def district_chips():
    return chips([(dfile(d), d) for d in sorted(NEWD + OLDD, key=lambda z: int(z[1:]))])


# ───────────────────────── postcode district pages ─────────────────────────
def district(d):
    x = DISTRICTS[d]; f = dfile(d)
    main = AREAS[x["areas"][0]]["name"] if x["areas"] else d
    names = ", ".join(AREAS[a]["name"] for a in x["areas"][:3])
    by = sorted(BC, key=lambda k: x["centres"][k]); k0, k1 = by[0], by[1]; s0 = S[k0]
    wt = table(["Ward", "Postcodes in " + d, "Neighbourhood guide"],
               [(e(w), f"{n:,}", (lambda a: f'<a href="{area_page(a)}">{e(AREAS[a]["name"])}</a>' if a else "—")(next((s for s, v in AREAS.items() if w in v["wards"]), None))) for w, n in x["wards"]],
               "Birmingham postcodes only. Source: OS Code-Point Open.")
    st = table(["Sector", "Postcodes", "Nearest test centre", "Distance", f"Pass rate {Y}", f"Median wait ({WMO})"],
               [(sc, f"{n:,}", clink(k, SHORT[k]), f"{dd} mi", fmt(S[k]["p"]), fmt(S[k]["med"], " wks")) for sc, n, k, dd in x["sector_table"]])
    streets = x["streets"]
    story = (f"<p>{d} covers {x['postcodes']:,} Birmingham postcodes across {len(x['wards'])} ward{'s' if len(x['wards']) > 1 else ''} "
             f"({', '.join(w for w, _ in x['wards'][:4])}). The nearest driving test centre to the middle of {d} is {e(s0['name'])}, {x['centres'][k0]} miles away, "
             f"then {e(S[k1]['name'])} at {x['centres'][k1]} miles. {e(s0['short'])} passed {fmt(s0['p'])} of tests in {Y} and its median wait in {WMO} was {fmt(s0['med'], ' weeks')}.</p>")
    places = [p for p in x["places"] if not re.search(r"\b(Road|Lane|Street|Way)$", p)]
    secs = [kpis([(f"{x['postcodes']:,}", f"postcodes in {d}"), (f"{x['centres'][k0]} mi", f"to {s0['short']}"), (fmt(s0["p"]), f"{s0['short']} pass rate"), ("£35/hr", "manual or automatic")]),
            sec("local", d, f"Driving lessons in {d}", names, story + cards(
                [("bi-map", "Wards", ", ".join(w for w, _ in x["wards"]) + "."), ("bi-signpost-split", "Streets", f"{len(streets):,} named roads in OS Open Names.")]
                + ([("bi-houses", "Named places", ", ".join(places[:10]) + ".")] if places else []))
                + (f'<details class="mt-3"><summary style="cursor:pointer;font-weight:600">All {len(streets):,} named roads in {d}</summary><p class="sol-note mt-2" style="columns:2 180px">{e(", ".join(streets))}.</p></details>' if streets else "")),
            sec("sectors", "Sector by sector", f"Every {d} postcode sector and its nearest test centre", "", st, alt=True),
            sec("wards", "Wards", f"The wards in {d}", "", wt),
            sec("centres", "Test centres", f"All five Birmingham test centres from {d}", "", centres_table(by, x["centres"]), alt=True),
            sec("prices", "Prices", f"Driving lesson prices in {d}", "", price_cards()),
            sec("lessons", "Lessons", f"Lessons in {d}", "", chips([(LOC.gfile(s, a), f"{LOC.SVC[s]['short']} in {AREAS[a]['name']}") for a in x["areas"][:2] for s in LOC.SVC] + LOC.SERVICES[:6]), alt=True)]
    faqs = [(f"How much are driving lessons in {d}?", "£35 an hour for lessons of 2 hours or more, £40 single, £350 for 10 hours, manual or automatic. New learners: first 10 hours £330."),
            (f"Which test centre is nearest to {d}?", f"{s0['name']}, about {x['centres'][k0]} miles from the middle of {d}. Some sectors are nearer another centre: see the sector table."),
            (f"Do you cover every {d} street?", "Send your full postcode. We confirm an instructor for your street before you pay, or tell you straight away if we can't."),
            ("Is there an app?", "Yes: the DriveSQ Portal app, free with lessons, on the App Store and in any browser.")] + local_faqs(d, k0)
    title = f"Driving Lessons {d} | {main} | DriveSQ"
    if len(title) > 60: title = f"Driving Lessons {d} | {main.split(' & ')[0].split(',')[0]} | DriveSQ"
    desc = f"Driving lessons in {d} ({names}): £35/hr, every postcode sector's nearest test centre, DVSA pass rates and waits, and {len(streets):,} local streets."
    if len(desc) > 160: desc = f"Driving lessons in {d} ({main}): £35/hr, each sector's nearest test centre, DVSA pass rates and waits, and local streets."
    page(f, f"{d} driving lessons", title, desc,
         f"driving lessons {d.lower()}, driving instructor {d.lower()}, driving school {d.lower()}, driving lessons {main.lower()}",
         hero(f"Birmingham · {d}", "Driving lessons", f"{d}.", f"{e(names)}", [("bi-mailbox", d), ("bi-cash-coin", "£35/hr"), ("bi-phone", "Free app")], ("#sectors", "bi-table", "Your sector")),
         secs, faqs, ["data", "waits", "os", "app"], pick=[(dfile(z), f"{z} driving lessons") for z in NEWD], group="Postcode districts", label=f"{d} ({main})", protect=d)


# ───────────────────────── roads around each test centre ─────────────────────────
def routes(k):
    s = S[k]; f = rfile(k); roads = CROADS[k]
    near = [r for r in roads if r[1] <= 800]
    band = lambda m: "under ¼ mile" if m < 402 else "¼–½ mile" if m < 805 else "½–1 mile"
    t = table(["Road", "Distance from the centre"], [(e(n), band(m)) for n, m in roads[:40]], "Straight-line distance from the centre's postcode to the nearest named point of each road (OS Open Names, OS Code-Point Open).")
    ars = sorted(AREAS.values(), key=lambda a: a["centres"][k])[:8]
    secs = [kpis([(str(len(roads)), "named roads within a mile"), (fmt(s["p"]), f"pass rate {Y}"), (fmt(s["med"], " wks"), f"median wait, {WMO}"), ("~35 min", "of driving on the test")]),
            sec("about", "Test routes", f"{e(s['name'])}: roads around the centre",
                f"DVSA doesn't publish driving test routes, so nobody can give you 'the' routes. What we can show is every named road within a mile of the centre ({e(ADDR[k])}). Tests start and finish here, so these are the roads you're most likely to drive.",
                cards([("bi-signpost-split", "Independent driving", "About 20 minutes following a sat nav or road signs."),
                       ("bi-p-square", "One manoeuvre", "Parallel park, park in a bay (forwards or reverse) or pull up on the right and reverse."),
                       ("bi-sign-stop", "Maybe an emergency stop", "Some tests include one, so practise it."),
                       ("bi-question-circle", "Show me, tell me", "Two vehicle safety questions: one before you drive, one while you drive.")]) + t
                + f'<details class="mt-3"><summary style="cursor:pointer;font-weight:600">All {len(roads)} named roads within a mile</summary><p class="sol-note mt-2" style="columns:2 180px">{e(", ".join(n for n, _ in roads))}.</p></details>'),
            sec("practise", "Practise", "How to use this list", "",
                cards([("bi-1-circle", "Start with the closest roads", f"{len(near)} named roads are within half a mile; you'll leave and return on some of them."),
                       ("bi-2-circle", "Add the main roads", "Most routes reach a main road quickly: roundabouts, dual carriageways and 40 mph limits are common."),
                       ("bi-3-circle", "Mock test", "Book a full mock test starting from the centre (see our mock test page)."),
                       ("bi-4-circle", "Practise at test times", "Try the same time of day as your test: school runs and rush hour change the roads.")]), alt=True),
            RDS.rsec(f"c|{k}", f"{s['short']} test centre"),
            sec("months", Y, f"{e(s['short'])} month by month", "", table(["Month", "Tests", "Pass rate"], [(m["mo"], f"{m['n']:,}", fmt(m["p"])) for m in s["months"]])),
            sec("waits", "Waits", f"Waiting time at {e(s['short'])}", "", LOC.wait_trend([k]), alt=True),
            sec("near", "Learners", f"Areas closest to {e(s['short'])}", "", chips([(area_page(a["slug"]), f"{a['name']} ({a['centres'][k]} mi)") for a in ars]))]
    faqs = [(f"Does DVSA publish {s['short']} test routes?", "No. DVSA doesn't publish driving test routes. Practise on the roads around the centre and on the main roads nearby."),
            (f"Where is the {s['short']} driving test centre?", f"{ADDR[k]}. Check the exact address on GOV.UK when you book."),
            (f"What is the {s['short']} pass rate?", f"{fmt(s['p'])} in {Y} from {s['n']:,} car tests (DVSA). First attempt {fmt(s['first'])}, automatic {fmt(s['auto'])}."),
            (f"Are there roundabouts near {s['short']} test centre?", f"{RDS.RD['c|' + k]['roundabouts']} full-size roundabouts and {RDS.RD['c|' + k]['mini']} small ones within a mile, with {RDS.RD['c|' + k]['dual']:g} miles of dual carriageway and {RDS.RD['c|' + k]['a']:g} miles of A road (OS Open Roads)."),
            ("How long is the driving test?", "You drive for around 35 minutes, most of it independent driving following a sat nav or traffic signs (GOV.UK).")]
    page(f, f"{s['short']} test routes", f"{s['short']} Driving Test Routes: Roads Near the Centre",
         f"{s['name']} test routes: DVSA doesn't publish them, so here are the {len(roads)} named roads within a mile, what the test includes, pass rates and waits.",
         f"{s['short'].lower()} driving test routes, {s['short'].lower()} test routes, {s['short'].lower()} test centre roads, birmingham driving test routes",
         hero(f"Test centre · {s['short']}", s["short"], "test routes.", "the roads around the centre", [("bi-signpost-split", f"{len(roads)} roads"), ("bi-bar-chart", fmt(s["p"]) + " pass"), ("bi-hourglass", fmt(s["med"], " wks"))], ("#about", "bi-signpost-split", "See the roads")),
         secs, faqs, ["data", "waits", "test_what", "os", "roads"], pick=[(rfile(z), f"{SHORT[z]} test routes") for z in BC] + [(cpage(z), f"{SHORT[z]} test centre") for z in BC],
         group="Test centres & data", label=f"{s['short']} test routes")


def build():
    for d in NEWD: district(d)
    for k in BC: routes(k)
