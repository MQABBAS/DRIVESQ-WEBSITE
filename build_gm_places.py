#!/usr/bin/env python3
"""Build _data/gm_places.json: every named place in the ten Greater Manchester boroughs (OS Open Names populated places),
each with facts measured from its own point: postcodes and sectors within 800 m, named roads within 700 m, A and B roads
within 1.5 km, stations and tram stops within 2 km, secondary schools and colleges within 2 km, hospitals within 3 km,
other named places within 2 km, its ward (from the nearest postcodes) and the straight-line distance to each of the nine
Greater Manchester driving test centres (positions from GOV.UK Find a driving test centre).
A place is kept only if it has at least 40 postcodes within 800 m and 12 named roads within 700 m, so every page has real local detail.
Contains OS data (c) Crown copyright and database right 2026 (Code-Point Open, Open Names), Open Government Licence v3.0.
Usage: python3 build_gm_places.py <Code-Point Open folder> <OS Open Names folder>"""
import csv, json, math, os, re, sys
from collections import Counter, defaultdict

import openpyxl
from pyproj import Transformer

HERE = os.path.dirname(os.path.abspath(__file__))
CPO, ONF = sys.argv[1], sys.argv[2]
to_ll = Transformer.from_crs("EPSG:27700", "EPSG:4326", always_xy=True)
BORO = {"E08000001": "Bolton", "E08000002": "Bury", "E08000003": "Manchester", "E08000004": "Oldham", "E08000005": "Rochdale", "E08000006": "Salford",
        "E08000007": "Stockport", "E08000008": "Tameside", "E08000009": "Trafford", "E08000010": "Wigan"}
LOCS = {}
for f in ("dvsa_locations_bolton.json", "dvsa_locations_wythenshawe.json"):
    for k, v in json.load(open(os.path.join(HERE, "_data", f)))["practical"].items(): LOCS[k] = (v["lat"], v["lon"])
GC = ["cheetham-hill", "west-didsbury", "sale", "bredbury", "bury", "bolton", "atherton", "rochdale", "chadderton"]
CENTRES = {k: LOCS[k] for k in GC}
def slugify(n): return re.sub(r"[^a-z0-9]+", "-", n.lower().replace("'", "")).strip("-")
def hav(a, b, c, d):
    r = math.radians; x = math.sin(r(c - a) / 2) ** 2 + math.cos(r(a)) * math.cos(r(c)) * math.sin(r(d - b) / 2) ** 2
    return 3958.8 * 2 * math.asin(math.sqrt(x))


class Grid:
    """1 km buckets so 'everything within N metres' is fast"""
    def __init__(self, items): 
        self.g = defaultdict(list)
        for it in items: self.g[(int(it[1] // 1000), int(it[2] // 1000))].append(it)
    def near(self, x, y, m):
        r = int(m // 1000) + 1; cx, cy = int(x // 1000), int(y // 1000)
        for i in range(cx - r, cx + r + 1):
            for j in range(cy - r, cy + r + 1):
                for it in self.g.get((i, j), ()):
                    d = math.hypot(it[1] - x, it[2] - y)
                    if d <= m: yield d, it


names = {}
wb = openpyxl.load_workbook(os.path.join(CPO, "Doc/Codelist.xlsx"), read_only=True)
for sh in wb.sheetnames:
    for r in wb[sh].iter_rows(values_only=True):
        if r and len(r) > 1 and isinstance(r[1], str) and r[1].startswith("E05"): names[r[1]] = r[0].replace(" Ward", "")
PCS = []
for f in os.listdir(os.path.join(CPO, "Data/CSV")):
    for r in csv.reader(open(os.path.join(CPO, "Data/CSV", f))):
        if len(r) >= 10 and r[8] in BORO and r[2] != "0": PCS.append((r[0], float(r[2]), float(r[3]), names.get(r[9], r[9]), BORO[r[8]]))
xs, ys = [p[1] for p in PCS], [p[2] for p in PCS]; X0, X1, Y0, Y1 = min(xs) - 3000, max(xs) + 3000, min(ys) - 3000, max(ys) + 3000
places, roads, nroads, stations, schools, hosp = [], [], [], [], [], []
for fn in os.listdir(os.path.join(ONF, "Data")):
    if not fn[:2] in ("SD", "SJ"): continue
    for r in csv.reader(open(os.path.join(ONF, "Data", fn), encoding="utf-8-sig")):
        if len(r) < 25 or r[0] == "ID": continue
        x, y = float(r[8]), float(r[9])
        if not (X0 <= x <= X1 and Y0 <= y <= Y1): continue
        t, lt, n = r[6], r[7], r[2]
        if lt == "Named Road": roads.append((n, x, y))
        elif lt == "Numbered Road": nroads.append((n, x, y))
        elif lt == "Railway Station": stations.append((n, x, y))
        elif lt == "Hospital": hosp.append((n, x, y))
        elif "Secondary Education" in lt or "Further Education" in lt or "University" in lt: schools.append((n, x, y, "university" if "University" in lt else "college" if "Further" in lt else "school"))
        elif t == "populatedPlace" and r[21] in BORO.values() and lt in ("Suburban Area", "Village", "Town", "Hamlet", "Other Settlement"): places.append((n, x, y, r[16], r[21], lt))
print("postcodes", len(PCS), "places", len(places), "roads", len(roads), "stations", len(stations), "schools", len(schools), "hospitals", len(hosp))
GP, GR, GN, GS, GE, GH, GPL = Grid(PCS), Grid(roads), Grid(nroads), Grid(stations), Grid(schools), Grid(hosp), Grid(places)

out, seen = [], set()
for name, x, y, pd, boro, lt in sorted(places, key=lambda p: (p[0], p[4])):
    key = (slugify(name), boro)
    if key in seen: continue
    within = sorted(GP.near(x, y, 800), key=lambda t: t[0])
    if len(within) < 40: continue
    rd = {}
    for d, (n, _, _) in GR.near(x, y, 700):
        if d < rd.get(n, 9e9): rd[n] = d
    if len(rd) < 12: continue
    seen.add(key)
    ward = Counter(it[3] for _, it in within[:25]).most_common(1)[0][0]
    sect = Counter(it[0][:-2].strip() for _, it in within)
    lo, la = to_ll.transform(x, y)
    num = {}
    for d, (n, _, _) in GN.near(x, y, 1500):
        if re.match(r"^[AB]\d", n) and d < num.get(n, 9e9): num[n] = d
    def lst(g, m, k=None):
        best = {}
        for d, it in g.near(x, y, m):
            if it[0] != name and d < best.get(it[0], (9e9,))[0]: best[it[0]] = (d,) + tuple(it[3:4])
        return [[round(v[0] / 1609.34, 1), n] + list(v[1:]) for n, v in sorted(best.items(), key=lambda kv: kv[1][0])]
    out.append({"slug": slugify(name), "name": name, "boro": boro, "type": lt, "district": pd or Counter(it[0].split()[0] for _, it in within).most_common(1)[0][0],
                "ward": ward, "lat": round(la, 4), "lon": round(lo, 4), "postcodes": len(within), "sectors": [[s, n] for s, n in sect.most_common(8)],
                "centres": {k: round(hav(la, lo, *v), 1) for k, v in CENTRES.items()},
                "roads": [n for n, _ in sorted(rd.items(), key=lambda kv: kv[1])][:45], "aroads": [n for n, _ in sorted(num.items(), key=lambda kv: kv[1])][:8],
                "stations": lst(GS, 2000)[:5], "schools": lst(GE, 2000)[:8], "hospitals": lst(GH, 3000)[:3], "near": lst(GPL, 2000)[:12]})
# colleges, universities and hospitals: one page each (facts measured from the site's own point)
sites, sseen = [], set()
for kind, items in (("college", [it for it in schools if it[3] in ("college", "university")]), ("hospital", hosp)):
    for n, x, y, *_ in items:
        pc = sorted(GP.near(x, y, 400), key=lambda t: t[0])
        if not pc or slugify(n) in sseen: continue
        sseen.add(slugify(n)); lo, la = to_ll.transform(x, y)
        near = sorted(((round(d / 1609.34, 1), it[0]) for d, it in GPL.near(x, y, 2500)), key=lambda t: t[0])
        nb, seen_n = [], set()
        for d, m in near:
            if m not in seen_n: seen_n.add(m); nb.append([d, m])
        sites.append({"slug": slugify(n), "name": n, "kind": kind, "uni": any(it[0] == n and it[3] == "university" for it in schools), "boro": pc[0][1][4], "ward": pc[0][1][3],
                      "district": pc[0][1][0].split()[0], "lat": round(la, 4), "lon": round(lo, 4), "centres": {k: round(hav(la, lo, *v), 1) for k, v in CENTRES.items()},
                      "stations": [[round(d / 1609.34, 1), it[0]] for d, it in sorted(GS.near(x, y, 2000), key=lambda t: t[0])][:3], "near": nb[:8]})
# every named road within a mile of each test centre, nearest first (tests start and finish there)
to_os = Transformer.from_crs("EPSG:4326", "EPSG:27700", always_xy=True)
croads = {}
for k, (la, lo) in CENTRES.items():
    x, y = to_os.transform(lo, la); rd, num = {}, {}
    for d, (n, _, _) in GR.near(x, y, 1609):
        if d < rd.get(n, 9e9): rd[n] = d
    for d, (n, _, _) in GN.near(x, y, 3218):
        if re.match(r"^[AMB]\d", n) and d < num.get(n, 9e9): num[n] = d
    croads[k] = {"roads": [[round(d / 1609.34, 2), n] for n, d in sorted(rd.items(), key=lambda kv: kv[1])],
                 "aroads": [[round(d / 1609.34, 1), n] for n, d in sorted(num.items(), key=lambda kv: kv[1])][:12],
                 "stations": [[round(d / 1609.34, 1), it[0]] for d, it in sorted(GS.near(x, y, 3000), key=lambda t: t[0])][:5],
                 "postcodes": sum(1 for _ in GP.near(x, y, 1609)),
                 "places": sorted({(round(d / 1609.34, 1), it[0]) for d, it in GPL.near(x, y, 3218)})[:12]}
# a name used in two boroughs gets the borough in its URL
cnt = Counter(p["slug"] for p in out)
for p in out: p["dup"] = cnt[p["slug"]] > 1
json.dump({"source": "OS Open Names and Code-Point Open (Contains OS data © Crown copyright and database right 2026, OGL v3); test centre positions: GOV.UK Find a driving test centre.",
           "built": "2026-12-19", "centres": CENTRES, "places": out, "sites": sites, "croads": croads}, open(os.path.join(HERE, "_data/gm_places.json"), "w"), ensure_ascii=False, separators=(",", ":"))
print(len(sites), "sites", Counter(x["kind"] for x in sites)); print(len(out), "places kept |", Counter(p["boro"] for p in out).most_common(), "| dup names", sum(p["dup"] for p in out))
