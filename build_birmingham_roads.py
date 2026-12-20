#!/usr/bin/env python3
"""Build _data/birmingham_roads.json: what a learner meets on the road within a mile of every Birmingham area, named place,
campus, hospital and test centre, measured from OS Open Roads (see build_gm_roads.measure).
Usage: python3 build_birmingham_roads.py <OS Open Roads shapefile folder containing SP_*, SO_*, SK_* and SJ_*>"""
import json, os, sys
from build_gm_roads import HERE, SOURCE, measure, to_os
import generate_birmingham_local as LOC

A = json.load(open(os.path.join(HERE, "_data/birmingham_areas.json"), encoding="utf-8"))
P = json.load(open(os.path.join(HERE, "_data/birmingham_places.json"), encoding="utf-8"))["places"]
PTS = {}
for a in A["areas"]: PTS[f"a|{a['slug']}"] = to_os.transform(a["lon"], a["lat"])
for p in P: PTS[f"p|{p['slug']}"] = to_os.transform(p["lon"], p["lat"])
for k, (la, lo) in A["centres"].items(): PTS[f"c|{k}"] = to_os.transform(lo, la)
for n, la, lo in LOC.UNIS + LOC.HOSP: PTS[f"s|{n}"] = to_os.transform(lo, la)
out = measure(PTS, sys.argv[1], ("SP", "SO", "SK", "SJ"))
json.dump({"source": SOURCE, "built": "2026-12-20", "roads": out}, open(os.path.join(HERE, "_data/birmingham_roads.json"), "w"), ensure_ascii=False, separators=(",", ":"))
for k in ("a|erdington", "a|birmingham-city-centre", "c|kingstanding"): print(k, out[k])
print(len(out), "points")
