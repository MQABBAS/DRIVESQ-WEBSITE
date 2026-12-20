#!/usr/bin/env python3
"""Build _data/gm_roads.json: what a learner meets on the road within a mile of every Greater Manchester place,
college, hospital and test centre, measured from OS Open Roads (Contains OS data (c) Crown copyright and database right 2026, OGL v3):
roundabouts (and the roads they are on), small roundabouts drawn as one point (mostly mini-roundabouts), miles of dual carriageway, A road, B road and motorway, slip roads, junctions,
dead ends (handy for turning practice), total miles of road and the nearest motorway junctions.
Usage: python3 build_gm_roads.py <OS Open Roads shapefile folder containing SD_*.shp and SJ_*.shp>
measure() is shared with build_birmingham_roads.py."""
import json, math, os, sys
from collections import Counter, defaultdict

import shapefile
from pyproj import Transformer

HERE = os.path.dirname(os.path.abspath(__file__))
to_os = Transformer.from_crs("EPSG:4326", "EPSG:27700", always_xy=True)
R = 1609.34
SOURCE = "OS Open Roads (Contains OS data © Crown copyright and database right 2026, OGL v3). Everything is counted within one mile of the place's centre point."


class Grid:
    def __init__(self): self.g = defaultdict(list)
    def add(self, x, y, v): self.g[(int(x // 1000), int(y // 1000))].append((x, y, v))
    def near(self, x, y, m):
        r = int(m // 1000) + 1; cx, cy = int(x // 1000), int(y // 1000)
        for i in range(cx - r, cx + r + 1):
            for j in range(cy - r, cy + r + 1):
                for px, py, v in self.g.get((i, j), ()):
                    d = math.hypot(px - x, py - y)
                    if d <= m: yield d, v


def measure(PTS, SRC, tiles):
    """PTS: key -> (easting, northing). Returns key -> road features within one mile."""
    xs = [v[0] for v in PTS.values()]; ys = [v[1] for v in PTS.values()]; X0, X1, Y0, Y1 = min(xs) - 9000, max(xs) + 9000, min(ys) - 9000, max(ys) + 9000
    links, nodes, mj = Grid(), Grid(), []
    rb_links = []          # roundabout links: (startNode, endNode, x, y, label)
    node_names = defaultdict(set)   # node id -> names/numbers of roads that meet there
    for t in tiles:
        r = shapefile.Reader(os.path.join(SRC, f"{t}_RoadLink"), encoding="latin1")
        for sr in r.iterShapeRecords():
            b = sr.shape.bbox; x, y = (b[0] + b[2]) / 2, (b[1] + b[3]) / 2
            if not (X0 <= x <= X1 and Y0 <= y <= Y1): continue
            d = sr.record.as_dict(); label = d["roadNumber"] or d["name1"]
            links.add(x, y, (d["class"], d["formOfWay"], d["length"], d["roadNumber"], d["function"], d["structure"]))
            if d["formOfWay"] == "Roundabout": rb_links.append((d["startNode"], d["endNode"], x, y))
            elif label:
                node_names[d["startNode"]].add(label); node_names[d["endNode"]].add(label)
        r = shapefile.Reader(os.path.join(SRC, f"{t}_RoadNode"), encoding="latin1")
        for sr in r.iterShapeRecords():
            x, y = sr.shape.points[0]
            if X0 <= x <= X1 and Y0 <= y <= Y1: nodes.add(x, y, sr.record["formOfNode"])
        r = shapefile.Reader(os.path.join(SRC, f"{t}_MotorwayJunction"), encoding="latin1")
        for sr in r.iterShapeRecords():
            x, y = sr.shape.points[0]; mj.append((sr.record["number"], x, y))
    # roundabouts = connected groups of roundabout links
    par = {}
    def find(a):
        while par.setdefault(a, a) != a: par[a] = par[par[a]]; a = par[a]
        return a
    for s, e, _, _ in rb_links: par[find(s)] = find(e)
    comp = defaultdict(list)
    for s, e, x, y in rb_links: comp[find(s)].append((s, e, x, y))
    rbs = Grid()
    for c in comp.values():
        x = sum(t[2] for t in c) / len(c); y = sum(t[3] for t in c) / len(c)
        names = Counter(n for s, e, _, _ in c for nd in (s, e) for n in node_names.get(nd, ()))
        num = sorted(n for n in names if n[:1] in "ABM" and n[1:2].isdigit())
        rbs.add(x, y, (num + [n for n, _ in names.most_common() if n not in num])[:3])
    print("roundabouts", len(comp), "motorway junctions", len(mj))

    out = {}
    for key, (x, y) in PTS.items():
        L = [v for _, v in links.near(x, y, R)]
        mi = lambda f: round(sum(v[2] for v in L if f(v)) / 1609.34, 1)
        nd = Counter(v for _, v in nodes.near(x, y, R))
        rb = sorted(rbs.near(x, y, R), key=lambda t: t[0])
        nums = Counter()
        for v in L:
            if v[3]: nums[v[3]] += v[2]
        mjs, seen = [], set()
        for n, jx, jy in sorted(mj, key=lambda j: math.hypot(j[1] - x, j[2] - y)):
            if n in seen: continue
            seen.add(n); d = math.hypot(jx - x, jy - y) / 1609.34
            if d <= 6 and len(mjs) < 3: mjs.append([round(d, 1), n])
        out[key] = {"roundabouts": len(rb), "rb_on": [" / ".join(v) for _, v in rb if v][:5], "dual": mi(lambda v: "Dual" in v[1]), "a": mi(lambda v: v[0] == "A Road"), "b": mi(lambda v: v[0] == "B Road"),
                    "mway": mi(lambda v: v[0] == "Motorway"), "slips": sum(1 for v in L if v[1] == "Slip Road"), "total": mi(lambda v: True),
                    "local": mi(lambda v: v[4] in ("Local Road", "Local Access Road", "Restricted Local Access Road", "Secondary Access Road")),
                    "junctions": nd["junction"], "ends": nd["road end"], "mini": nd["roundabout"], "numbered": [[n, round(m / 1609.34, 1)] for n, m in nums.most_common(8)], "mj": mjs,
                    "tunnel": any(v[5] == "Road In Tunnel" for v in L)}
    return out


if __name__ == "__main__":
    SRC = sys.argv[1]
    D = json.load(open(os.path.join(HERE, "_data/gm_places.json"), encoding="utf-8"))
    PTS = {}
    for p in D["places"]: PTS[f"p|{p['slug']}|{p['boro']}"] = to_os.transform(p["lon"], p["lat"])
    for s in D["sites"]: PTS[f"s|{s['slug']}"] = to_os.transform(s["lon"], s["lat"])
    for k, (la, lo) in D["centres"].items(): PTS[f"c|{k}"] = to_os.transform(lo, la)
    out = measure(PTS, SRC, ("SD", "SJ"))
    json.dump({"source": SOURCE, "built": "2026-12-20", "roads": out}, open(os.path.join(HERE, "_data/gm_roads.json"), "w"), ensure_ascii=False, separators=(",", ":"))
    print(len(out), "points")
