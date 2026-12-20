#!/usr/bin/env python3
"""Birmingham phase 6: a page for every named Birmingham place without one (OS Open Names), from _data/birmingham_places.json.
Every fact on a page is measured from that place's own point: roads within 700 m, postcodes and sectors within 800 m,
stations and other places within 2 km, universities and hospitals within 2.5 km, and distances to the five test centres."""
import json
from generate_birmingham_base import *          # noqa: F401,F403
import generate_birmingham_local as LOC
import generate_birmingham_deep as DEEP
import generate_birmingham_roads as RDS

PL = json.load(open(os.path.join(HERE, "_data/birmingham_places.json"), encoding="utf-8"))["places"]
BYSLUG = {p["slug"]: p for p in PL}
BYNAME = {p["name"]: p for p in PL}
BY_AREA = {}
for p in PL: BY_AREA.setdefault(p["area"], []).append(p)
GROUP = "Every Birmingham place"


def pfile(slug): return f"driving-lessons-{slug}.html"


def place_link(n):
    """A page for a named place: its own place page, or the neighbourhood page that carries its name."""
    if n in BYNAME: return pfile(BYNAME[n]["slug"])
    s = re.sub(r"[^a-z0-9]+", "-", n.lower().replace("'", "")).strip("-")
    return area_page(s) if s in AREAS else None


def near_list(lat, lon, items, km=2.5):
    return sorted(((round(hav(lat, lon, la, lo), 1), n) for n, la, lo in items if hav(lat, lon, la, lo) <= km / 1.609), key=lambda t: t[0])


def title(p):
    for t in (f"Driving Lessons {p['name']}, Birmingham | DriveSQ", f"Driving Lessons {p['name']} | £35/hr | DriveSQ", f"Driving Lessons {p['name']} | DriveSQ"):
        if len(t) <= 60: return t
    return f"Driving Lessons {p['name']}"[:60]


def place(p):
    n, f = p["name"], pfile(p["slug"])
    by = sorted(BC, key=lambda k: p["centres"][k]); k0 = by[0]; s0 = S[k0]
    a = AREAS.get(p["area"]); an = a["name"] if a else "Birmingham"
    roads = p["roads"]; main = [r for r in roads if re.search(r"\b(Road|Lane|Street|Avenue|Way|Hill|Parade|Drive)$", r)][:6] or roads[:6]
    st = p["stations"]; nb = p["near"]
    edu = near_list(p["lat"], p["lon"], LOC.UNIS, 2.5)[:3]; hosp = near_list(p["lat"], p["lon"], LOC.HOSP, 2.5)[:2]
    story = (f"<p>{e(n)} is in the {p['district']} postcode district, in Birmingham's {e(p['ward'])} ward, part of our {e(an)} area. "
             f"Within half a mile of the middle of {e(n)} there are {p['postcodes']:,} postcodes and {len(roads)}{'+' if len(roads) >= 45 else ''} named roads, starting with {e(', '.join(roads[:4]))}. "
             + (f"The nearest station is {e(st[0][1])}, {st[0][0]} miles away. " if st else "There is no railway station within a mile and a quarter, so lessons start from your door. ")
             + f"The nearest driving test centre is {e(s0['name'])}, {p['centres'][k0]} miles in a straight line; it passed {fmt(s0['p'])} of tests in {Y}, with a median wait of {fmt(s0['med'], ' weeks')} in {WMO}.</p>")
    cs = [("bi-signpost-split", "Roads near the middle", ", ".join(main) + ".")]
    if st: cs.append(("bi-train-front", "Stations", "; ".join(f"{x} ({d} mi)" for d, x in st[:3]) + "."))
    if nb: cs.append(("bi-houses", "Nearby places", ", ".join(f"{x} ({d} mi)" for d, x in nb[:5]) + "."))
    if edu or hosp: cs.append(("bi-mortarboard", "Colleges and hospitals nearby", "; ".join(f"{x} ({d} mi)" for d, x in edu + hosp) + ". Pick-ups from there too."))
    streets = f'<details class="mt-3"><summary style="cursor:pointer;font-weight:600">All {len(roads)} named roads within 700 m of {e(n)}</summary><p class="sol-note mt-2" style="columns:2 180px">{e(", ".join(roads))}.</p></details>'
    near_chips = [(place_link(x), x) for _, x in nb if place_link(x)][:8]
    more_chips = ([(area_page(p["area"]), f"Driving lessons in {an}")] if a else []) + \
                 ([(DEEP.dfile(p["district"]), f"{p['district']} driving lessons")] if p["district"] in DEEP.NEWD else []) + \
                 [(DEEP.rfile(k0), f"{SHORT[k0]} test routes"), (cpage(k0), f"{SHORT[k0]} test centre data")] + \
                 ([(LOC.gfile(x, p["area"]), f"{LOC.SVC[x]['short']} in {an}") for x in LOC.SVC] if p["area"] in LOC.GRID else [(LOC.HUBS[x], f"{LOC.SVC[x]['short']} in Birmingham") for x in LOC.SVC])
    secs = [kpis([(f"{p['centres'][k0]} mi", f"to {s0['short']} test centre"), (fmt(s0["p"]), f"{s0['short']} pass rate {Y}"), (fmt(s0["med"], " wks"), f"median wait ({WMO})"), (f"{p['postcodes']:,}", "postcodes within ½ mile")]),
            sec("local", n, f"Learning to drive in {e(n)}", f"{p['district']} · {e(p['ward'])} ward", story + cards(cs) + streets),
            RDS.rsec(f"p|{p['slug']}", n, alt=True),
            sec("centres", "Test centres", f"Birmingham test centres from {e(n)}", "", centres_table(by, p["centres"])),
            sec("sectors", "Postcodes", f"Postcode sectors around {e(n)}", "",
                table(["Sector", "Postcodes within ½ mile"], [(e(sc), f"{c:,}") for sc, c in p["sectors"]], "Source: OS Code-Point Open. Send your full postcode and we confirm an instructor before you pay.")),
            sec("prices", "Prices", f"Driving lesson prices in {e(n)}", "", price_cards(), alt=True),
            sec("nearby", "Nearby", f"Around {e(n)}", "", chips(near_chips + more_chips))]
    faqs = [(f"How much are driving lessons in {n}?", "£35 an hour for lessons of 2 hours or more, £40 single, £350 for 10 hours, manual or automatic. New learners get their first 10 hours for £330."),
            (f"Which driving test centre is nearest to {n}?", f"{s0['name']}, about {p['centres'][k0]} miles away. Next is {S[by[1]]['name']} at {p['centres'][by[1]]} miles."),
            RDS.rfaq(f"p|{p['slug']}", n),
            (f"Do you cover {n} ({p['district']})?", "Send your full postcode in the form. We confirm an instructor for your street before you pay, or tell you straight away if we can't."),
            (f"Can I be picked up from home in {n}?", "Yes. Lessons start and finish at your home, college or work" + (f", for example {edu[0][1]}" if edu else "") + "."),
            ] + local_faqs(n, k0, main[0] if main else None)[:1] + [("Is there an app?", "Yes: the DriveSQ Portal, free with lessons, on the App Store and in any browser.")]
    d = f"Driving lessons in {n}, Birmingham ({p['district']}): £35/hr, pick-up from home, the nearest test centre ({s0['short']}, {p['centres'][k0]} mi) and DVSA pass rates."
    if len(d) > 160: d = f"Driving lessons in {n} ({p['district']}): £35/hr, pick-up from home, nearest test centre {s0['short']} ({p['centres'][k0]} mi) and DVSA pass rates."
    if len(d) > 160: d = f"Driving lessons in {n} ({p['district']}): £35/hr, home pick-up, nearest test centre and DVSA pass rates."
    page(f, n, title(p), d,
         f"driving lessons {n.lower()}, driving instructor {n.lower()}, driving school {n.lower()}, driving lessons {p['district'].lower()}, automatic driving lessons {n.lower()}",
         hero(f"Birmingham · {p['district']}", "Driving lessons", f"{e(n)}.", f"£35 an hour, pick-up in {e(n)}, free app", [("bi-geo-alt", p["district"]), ("bi-cash-coin", "£35/hr"), ("bi-phone", "Free app")], ("#local", "bi-signpost-split", "Local roads")),
         secs, faqs, ["data", "waits", "os", "app", "roads"], pick=[(pfile(BYNAME[x]["slug"]), x) for _, x in nb if x in BYNAME][:10] + ([(area_page(p["area"]), an)] if a else []),
         group=GROUP, label=n, protect=n)


def chips_for_area(slug):
    return chips([(pfile(p["slug"]), p["name"]) for p in sorted(BY_AREA.get(slug, []), key=lambda p: p["name"])])


def build():
    for p in PL: place(p)
