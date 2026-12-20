#!/usr/bin/env python3
"""Birmingham: what is on the road within a mile of every area, named place, campus, hospital and test centre
(_data/birmingham_roads.json, built by build_birmingham_roads.py from OS Open Roads), the page that compares them all,
and the short facts shared with sqdrivingschool.com (_data/sq_export_birmingham.json)."""
import json
from generate_birmingham_base import *          # noqa: F401,F403
import generate_roads_common as RC
from generate_roads_common import mj_name, miles

RD = json.load(open(os.path.join(HERE, "_data/birmingham_roads.json"), encoding="utf-8"))["roads"]
PLS = json.load(open(os.path.join(HERE, "_data/birmingham_places.json"), encoding="utf-8"))["places"]
ROADF = "birmingham-roads-for-learners.html"
SQB = "https://sqdrivingschool.com/birmingham/"
I.SRC["roads"] = ("OS Open Roads — roundabouts, dual carriageways, A and B roads, dead ends and motorway junctions (Contains OS data © Crown copyright and database right 2026)", "https://www.ordnancesurvey.co.uk/products/os-open-roads")
ALLP = [v for k, v in RD.items() if k[0] in "ap"]          # the 42 areas and 98 named places


def rsec(key, n, alt=False): return RC.road_sec(RD.get(key), n, ALLP, "Birmingham", ROADF, alt, "in" if key[0] in "ap" else "around")
def rfaq(key, n):
    r = RD[key]
    return (f"Are there roundabouts and dual carriageways to practise on near {n}?", f"Within a mile of {n} there are {r['roundabouts']} full-size roundabouts, {r['mini']} small ones, {r['dual']:g} miles of dual carriageway and {r['a']:g} miles of A road (OS Open Roads)."
            + (f" The nearest motorway junction is {mj_name(r['mj'][0][1])}, {miles(r['mj'][0][0])} away." if r["mj"] else ""))
def sister(slug, n):
    return (f'<p class="sol-note mt-3">Our sister school, SQ Driving School, turns these numbers into a lesson-by-lesson plan for {e(n)}: '
            f'<a href="{SQB}{slug}.html">the {e(n)} lesson plan on sqdrivingschool.com</a>.</p>')


def roads_page():
    A = [(a, RD[f"a|{s}"], area_page(s)) for s, a in AREAS.items()]
    P = A + [(p, RD[f"p|{p['slug']}"], f"driving-lessons-{p['slug']}.html") for p in PLS]
    pl = lambda x, f: f'<a href="{f}">{e(x["name"])}</a>'
    top = lambda f, k=15: [(pl(x, fl), (f"{r[f]:g} mi" if f in ("dual", "a", "mway") else str(r[f]))) for x, r, fl in sorted(P, key=lambda t: (-t[1][f], t[0]["name"]))[:k]]
    crow = [(f'<a href="{k}-driving-test-routes.html">{SHORT[k]}</a>', str(c["roundabouts"]), str(c["mini"]), f"{c['dual']:g} mi", f"{c['a']:g} mi", f"{c['b']:g} mi", str(c["slips"]), (f"{mj_name(c['mj'][0][1])} ({c['mj'][0][0]} mi)" if c["mj"] else "")) for k in BC for c in [RD[f"c|{k}"]]]
    arow = [(pl(x, fl), str(r["roundabouts"]), str(r["mini"]), f"{r['dual']:g}", f"{r['a']:g}", str(r["ends"]), (f"{r['mj'][0][1]} ({r['mj'][0][0]})" if r["mj"] else "")) for x, r, fl in sorted(A, key=lambda t: t[0]["name"])]
    allrows = [(pl(x, fl), str(r["roundabouts"]), str(r["mini"]), f"{r['dual']:g}", f"{r['a']:g}", str(r["ends"]), (f"{r['mj'][0][1]} ({r['mj'][0][0]})" if r["mj"] else "")) for x, r, fl in sorted(P, key=lambda t: t[0]["name"])]
    zero = sum(1 for _, r, _ in P if r["roundabouts"] == 0); nod = sum(1 for _, r, _ in P if r["dual"] < 0.3); tun = sum(1 for _, r, _ in P if r["tunnel"])
    mx = max(RD[f"c|{k}"]["roundabouts"] for k in BC); rbtop = " and ".join(SHORT[k] for k in BC if RD[f"c|{k}"]["roundabouts"] == mx)
    mn = min(RD[f"c|{k}"]["roundabouts"] for k in BC); rblow = " and ".join(SHORT[k] for k in BC if RD[f"c|{k}"]["roundabouts"] == mn)
    mostd = max(BC, key=lambda k: RD[f"c|{k}"]["dual"])
    cols = ["Place", "Roundabouts", "Small roundabouts", "Dual carriageway (mi)", "A roads (mi)", "Dead ends", "Nearest motorway junction (mi)"]
    secs = [kpis([(str(len(P)), "Birmingham places measured"), (str(zero), "have no full-size roundabout within a mile"), (str(nod), "have almost no dual carriageway"), ("5", "test centres measured")]),
            sec("why", "Why it matters", "Where you live decides what you practise", "", f"<p>The driving test can include roundabouts, dual carriageways and busy A roads. Some parts of Birmingham have all three on the doorstep and some have none. "
                f"We counted them within one mile of {len(P)} Birmingham areas and places, using Ordnance Survey's open road map, so you and your instructor can see what needs a planned trip.</p>" +
                cards([("bi-arrow-repeat", f"{zero} places with no roundabout", "No full-size roundabout within a mile, so roundabout lessons need a drive out."),
                       ("bi-speedometer2", f"{nod} places with no dual carriageway", "Less than 0.3 miles within a mile, so faster roads are practised further out."),
                       ("bi-signpost-2", "Test centres differ too", f"{rbtop} {'have' if ' and ' in rbtop else 'has'} the most full-size roundabouts within a mile of the centre ({mx}); {rblow} the fewest ({mn}). {SHORT[mostd]} has the most dual carriageway."),
                       ("bi-info-circle", "What this is not", "These are counts of roads near a place. DVSA does not publish test routes and these are not routes.")])),
            sec("centres", "Test centres", "Roads within a mile of each test centre", "Every test starts and finishes at the centre.",
                table(["Test centre", "Roundabouts", "Small roundabouts", "Dual carriageway", "A roads", "B roads", "Slip roads", "Nearest motorway junction"], crow, "Source: OS Open Roads. Counted within one mile of the test centre."), alt=True),
            sec("areas", "Neighbourhoods", "The 42 Birmingham areas", "Miles are within one mile of the middle of each area.", table(cols, arow, "Source: OS Open Roads.")),
            sec("toprb", "Roundabouts", "Most roundabouts within a mile", "Full-size roundabouts only.", table(["Place", "Roundabouts"], top("roundabouts")), alt=True),
            sec("topdual", "Dual carriageways", "Most dual carriageway within a mile", "", table(["Place", "Dual carriageway"], top("dual"))),
            sec("topend", "Quiet roads", "Most dead-end roads within a mile", "Good for first lessons and manoeuvres.", table(["Place", "Dead-end roads"], top("ends")), alt=True),
            sec("all", "Every place", f"All {len(P)} areas and places", "",
                f'<details><summary style="cursor:pointer;font-weight:600">Show all {len(P)}</summary>' + table(cols, allrows, "Source: OS Open Roads.") + "</details>")]
    faqs = [("Which Birmingham test centre has the most roundabouts nearby?", f"{rbtop}, with {mx} full-size roundabouts within a mile of the centre (OS Open Roads)."),
            ("Which Birmingham test centre has the most dual carriageway nearby?", f"{SHORT[mostd]}, with {RD['c|' + mostd]['dual']:g} miles within a mile of the centre."),
            ("Are these the driving test routes?", "No. DVSA does not publish test routes. These are counts of the roads within a mile of each place and each test centre."),
            ("Can learners drive on motorways?", "Yes, but only with an approved driving instructor in a car fitted with dual controls. Motorway driving is not part of the driving test."),
            ("Where does the data come from?", "OS Open Roads, Ordnance Survey's open map of every road in Great Britain. We counted roundabouts, dual carriageways, A and B roads, slip roads and dead ends within one mile of each place.")]
    page(ROADF, "Roads for learners", "Birmingham Roads for Learner Drivers: The Data",
         f"Roundabouts, dual carriageways, A roads and quiet streets within a mile of {len(P)} Birmingham places and all 5 driving test centres, from OS data.",
         "roundabouts birmingham learner drivers, where to practise driving birmingham, dual carriageway practice birmingham, quiet roads to practise driving birmingham, birmingham test centre roundabouts",
         hero("Birmingham · road data", "Roads for", "learner drivers.", f"{len(P)} places and 5 test centres measured", [("bi-arrow-repeat", "Roundabouts"), ("bi-speedometer2", "Dual carriageways"), ("bi-signpost-split", "Quiet roads")], ("#centres", "bi-bar-chart", "Test centres")),
         secs, faqs, ["roads", "os", "app"], pick=[(f"{k}-driving-test-routes.html", f"{SHORT[k]} test routes") for k in BC], group="Birmingham roads", label="Roads for learners: the data")


def sq_export():
    """short facts for the Birmingham area pages on sqdrivingschool.com, so both sites quote the same numbers"""
    out = {}
    for s, a in AREAS.items():
        r = RD[f"a|{s}"]; by = sorted(BC, key=lambda k: a["centres"][k])[:2]
        near = sorted((x for x in AREAS if x != s), key=lambda x: hav(a["lat"], a["lon"], AREAS[x]["lat"], AREAS[x]["lon"]))[:6]
        out[s] = {"name": a["name"], "districts": a["districts"][:4], "url": f"{L.SITE}/{area_page(s)}", "near": near, "stations": a.get("stations", [])[:2],
                  "centres": [[SHORT[k], a["centres"][k], S[k]["p"], S[k]["first"], S[k]["med"], f"{L.SITE}/{cpage(k)}"] for k in by],
                  "rb": r["roundabouts"], "rb_on": r["rb_on"][:3], "mini": r["mini"], "dual": r["dual"], "a": r["a"], "b": r["b"], "ends": r["ends"], "junctions": r["junctions"], "total": r["total"], "mj": r["mj"][:1],
                  "aroads": [x for x, _ in r["numbered"] if x[0] == "A"][:4], "tunnel": r["tunnel"]}
    json.dump({"year": Y, "wait_month": WMO, "national": NP, "roads_page": f"{L.SITE}/{ROADF}", "hub": f"{L.SITE}/driving-lessons-birmingham.html", "app": f"{L.SITE}/driving-lesson-app-birmingham.html", "areas": out},
              open(os.path.join(HERE, "_data/sq_export_birmingham.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"), sort_keys=True)


def build():
    roads_page(); sq_export()
