#!/usr/bin/env python3
"""Build _data/birmingham_places.json: every named Birmingham place (OS Open Names "Suburban Area") that has no
neighbourhood page of its own yet, with its own local facts measured from its own point:
postcodes and sectors within 800 m, named roads within 700 m, stations within 2 km, other named places within 2 km,
its ward (from the nearest postcode) and the straight-line distance to each Birmingham driving test centre.
Contains OS data (c) Crown copyright and database right 2026 (Code-Point Open, Open Names), Open Government Licence v3.0.
Usage: python3 build_birmingham_places.py <Code-Point Open folder> <OS Open Names folder>"""
import csv, json, math, os, re, sys
from collections import Counter, defaultdict

import openpyxl
from pyproj import Transformer

HERE = os.path.dirname(os.path.abspath(__file__))
CPO, ONF = sys.argv[1], sys.argv[2]
BHAM = "E08000025"
to_ll = Transformer.from_crs("EPSG:27700", "EPSG:4326", always_xy=True)
AR = json.load(open(os.path.join(HERE, "_data/birmingham_areas.json"), encoding="utf-8"))
CENTRES = AR["centres"]
AREA_OF_WARD = {w: a["slug"] for a in AR["areas"] for w in a["wards"]}
# places that already have their own neighbourhood page URL (driving-lessons-<slug>.html). A second name in a combined
# title ("Nechells & Aston") still gets its own page, because people search for it by name.
TAKEN = {a["slug"].replace("-", " ") for a in AR["areas"]}
def slugify(n): return re.sub(r"[^a-z0-9]+", "-", n.lower().replace("'", "")).strip("-")


SKIP = {"birmingham", "royal sutton coldfield", "hill", "chester road", "sutton coldfield"}


def hav(a, b, c, d):
    r = math.radians; x = math.sin(r(c - a) / 2) ** 2 + math.cos(r(a)) * math.cos(r(c)) * math.sin(r(d - b) / 2) ** 2
    return 3958.8 * 2 * math.asin(math.sqrt(x))


names = {}
wb = openpyxl.load_workbook(os.path.join(CPO, "Doc/Codelist.xlsx"), read_only=True)
for sh in wb.sheetnames:
    for r in wb[sh].iter_rows(values_only=True):
        if r and len(r) > 1 and isinstance(r[1], str) and r[1].startswith("E05"): names[r[1]] = r[0].replace(" Ward", "")
PCS = []
for f in os.listdir(os.path.join(CPO, "Data/CSV")):
    for r in csv.reader(open(os.path.join(CPO, "Data/CSV", f))):
        if len(r) >= 10 and r[8] == BHAM: PCS.append((r[0], float(r[2]), float(r[3]), names.get(r[9], r[9])))
places, roads, stations = [], [], []
for fn in os.listdir(os.path.join(ONF, "Data")):
    for r in csv.reader(open(os.path.join(ONF, "Data", fn), encoding="utf-8-sig")):
        if len(r) < 25: continue
        lt, x, y = r[7], float(r[8]), float(r[9])
        if lt == "Named Road": roads.append((r[2], x, y))
        elif lt == "Railway Station": stations.append((r[2], x, y))
        elif lt == "Suburban Area" and r[21] == "Birmingham": places.append((r[2], x, y, r[16]))
print("postcodes", len(PCS), "places", len(places), "roads", len(roads), "stations", len(stations))


out, seen = [], set()
for name, x, y, pd in sorted(places):
    key = slugify(name).replace("-", " ")
    if key in TAKEN or key in SKIP or slugify(name) in seen: continue
    near = [(math.hypot(px - x, py - y), pc, w) for pc, px, py, w in PCS]
    within = [t for t in near if t[0] <= 800]
    if len(within) < 60: continue
    ward = Counter(w for d, _, w in sorted(within)[:25]).most_common(1)[0][0]
    area = AREA_OF_WARD.get(ward)
    sect = Counter(pc[:-2].strip() for _, pc, _ in within)
    lo, la = to_ll.transform(x, y)
    rd = {}
    for n, rx, ry in roads:
        d = math.hypot(rx - x, ry - y)
        if d <= 700 and d < rd.get(n, 9e9): rd[n] = d
    if len(rd) < 8: continue
    st = sorted({(round(math.hypot(sx - x, sy - y) / 1609.34, 1), n) for n, sx, sy in stations if math.hypot(sx - x, sy - y) <= 2000})
    nb = sorted({(round(math.hypot(px - x, py - y) / 1609.34, 1), n) for n, px, py, _ in places if n != name and math.hypot(px - x, py - y) <= 2000})
    seen.add(slugify(name))
    out.append({"slug": slugify(name), "name": name, "district": pd or Counter(pc.split()[0] for _, pc, _ in within).most_common(1)[0][0],
                "ward": ward, "area": area, "lat": round(la, 4), "lon": round(lo, 4), "postcodes": len(within),
                "sectors": [[s, n] for s, n in sect.most_common(8)],
                "centres": {k: round(hav(la, lo, *v), 1) for k, v in CENTRES.items()},
                "roads": [n for n, _ in sorted(rd.items(), key=lambda kv: kv[1])][:45], "stations": [[d, n] for d, n in st[:5]], "near": [[d, n] for d, n in nb[:10]]})
json.dump({"source": "OS Open Names and Code-Point Open (Contains OS data © Crown copyright and database right 2026, OGL v3).", "built": "2026-12-14", "places": out},
          open(os.path.join(HERE, "_data/birmingham_places.json"), "w"), ensure_ascii=False, indent=0)
for p in out: print(f"{p['slug']:24} {p['district']:5} {p['postcodes']:4} roads={len(p['roads']):2} st={len(p['stations'])} {p['ward'][:22]:22} -> {p['area']}")
print(len(out), "places")
