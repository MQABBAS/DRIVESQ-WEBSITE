#!/usr/bin/env python3
"""Build dsq-sectors.js: the centre point of every postcode sector in the M, BL, OL, SK, WN, WA and B postcode areas
(mean of its postcodes in OS Code-Point Open), used by driving-test-centre-finder.html so a postcode can be placed
in the visitor's browser without sending it anywhere.
Usage: python3 build_sector_points.py <Code-Point Open folder containing Data/CSV>"""
import csv, json, os, sys
from collections import defaultdict
from pyproj import Transformer

HERE = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.join(sys.argv[1], "Data", "CSV")
to_ll = Transformer.from_crs("EPSG:27700", "EPSG:4326", always_xy=True)
acc = defaultdict(lambda: [0, 0, 0])
for area in ("m", "bl", "ol", "sk", "wn", "wa", "b"):
    for row in csv.reader(open(os.path.join(SRC, area + ".csv"), encoding="latin1")):
        pc = row[0].replace(" ", ""); e, n = int(row[2]), int(row[3])
        if not e or not n: continue
        sec = pc[:-3] + " " + pc[-3]; a = acc[sec]; a[0] += e; a[1] += n; a[2] += 1
out = {}
for sec, (e, n, c) in sorted(acc.items()):
    lon, lat = to_ll.transform(e / c, n / c); out[sec] = [round(lat, 4), round(lon, 4)]
open(os.path.join(HERE, "dsq-sectors.js"), "w").write("/* Postcode sector centre points. Contains OS data © Crown copyright and database right 2026 (OS Code-Point Open, OGL v3). Built by build_sector_points.py */\nwindow.DSQ_SECTORS=" + json.dumps(out, separators=(",", ":")) + ";\n")
print(len(out), "sectors")
