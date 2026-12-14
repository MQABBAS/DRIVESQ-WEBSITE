#!/usr/bin/env python3
"""Build _data/birmingham_areas.json: DriveSQ's Birmingham neighbourhoods, each made of one or more city wards.
For every area: its wards, postcode districts and sectors (with how many postcodes each has), a centre point and the
straight-line distance to each Birmingham driving test centre. Roads and landmarks are written by hand below.
Postcodes, wards and positions: OS Code-Point Open (Contains OS data (c) Crown copyright and database right 2026, OGL v3).
Streets, places and stations: OS Open Names, each feature given to the ward of its nearest Birmingham postcode (within 300 m).
Usage: python3 build_birmingham_areas.py <Code-Point Open folder: Data/CSV/*.csv and Doc/Codelist.xlsx> [<OS Open Names folder: Data/*.csv>]"""
import csv, json, math, os, sys
from collections import Counter, defaultdict

import openpyxl
from pyproj import Transformer

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = sys.argv[1] if len(sys.argv) > 1 else "."
BHAM = "E08000025"   # Birmingham district
to_ll = Transformer.from_crs("EPSG:27700", "EPSG:4326", always_xy=True)

# slug: (name, [wards], kind, [roads], [landmarks])   kind: city | inner | suburb | outer | town
A = {
    "birmingham-city-centre": ("Birmingham city centre", ["Ladywood"], "city",
        ["A38 Queensway and its tunnels", "A4540 Middleway ring road", "Broad Street", "Suffolk Street Queensway"], ["New Street station", "Bullring", "Five Ways island"]),
    "jewellery-quarter": ("Jewellery Quarter", ["Soho & Jewellery Quarter"], "inner",
        ["Great Hampton Street", "Constitution Hill", "Icknield Street", "Warstone Lane"], ["Jewellery Quarter station", "St Paul's Square"]),
    "digbeth": ("Digbeth", ["Bordesley & Highgate"], "inner",
        ["Digbeth High Street", "Bradford Street", "Moseley Road", "A4540 Middleway"], ["Custard Factory", "Birmingham Coach Station"]),
    "edgbaston": ("Edgbaston", ["Edgbaston", "North Edgbaston"], "inner",
        ["A456 Hagley Road", "A38 Bristol Road", "A441 Pershore Road", "Five Ways island"], ["Edgbaston Stadium", "Birmingham Botanical Gardens"]),
    "harborne": ("Harborne", ["Harborne"], "suburb",
        ["Harborne High Street", "Lordswood Road", "War Lane", "Harborne Park Road"], ["Harborne High Street shops", "Queen Elizabeth Hospital (nearby)"]),
    "selly-oak": ("Selly Oak", ["Weoley & Selly Oak", "Bournbrook & Selly Park"], "suburb",
        ["A38 Bristol Road", "Harborne Lane", "Oak Tree Lane", "Selly Oak New Road"], ["University of Birmingham", "Queen Elizabeth Hospital"]),
    "quinton": ("Quinton", ["Quinton"], "suburb",
        ["A456 Hagley Road West", "Ridgacre Road", "M5 junction 3"], ["Quinton village", "Woodgate Valley Country Park"]),
    "bartley-green": ("Bartley Green", ["Bartley Green"], "outer",
        ["Genners Lane", "Jiggins Lane", "Wood Lane", "Scotland Lane"], ["Bartley Reservoir", "Newman University"]),
    "northfield": ("Northfield", ["Northfield", "Allens Cross"], "suburb",
        ["A38 Bristol Road South", "Church Road", "Frankley Beeches Road", "Hole Lane"], ["Northfield shopping centre", "Royal Orthopaedic Hospital"]),
    "longbridge": ("Longbridge & West Heath", ["Longbridge & West Heath"], "suburb",
        ["A38 Bristol Road South", "Longbridge Lane", "West Heath Road", "Lickey Road"], ["Longbridge town centre", "Longbridge station"]),
    "rubery-rednal": ("Rubery, Rednal & Frankley", ["Rubery & Rednal", "Frankley Great Park"], "outer",
        ["A38 Bristol Road South", "Lickey Road", "New Road", "Frankley Beeches Road"], ["Lickey Hills Country Park", "Frankley Reservoir"]),
    "kings-norton": ("Kings Norton", ["King's Norton North", "King's Norton South"], "suburb",
        ["A441 Redditch Road", "Pershore Road South", "Wharf Road", "Masshouse Lane"], ["Kings Norton Green", "Kings Norton station"]),
    "bournville": ("Bournville & Cotteridge", ["Bournville & Cotteridge"], "suburb",
        ["Linden Road", "Bournville Lane", "Mary Vale Road", "A441 Pershore Road South"], ["Cadbury World", "Bournville village green"]),
    "stirchley": ("Stirchley", ["Stirchley"], "suburb",
        ["A441 Pershore Road", "Hazelwell Street", "Fordhouse Lane", "Bournville Lane"], ["Stirchley high street", "Bournville station (nearby)"]),
    "kings-heath": ("Kings Heath", ["Brandwood & King's Heath", "Highter's Heath", "Druids Heath & Monyhull"], "suburb",
        ["A435 Alcester Road South", "Vicarage Road", "Howard Road", "Brandwood Road"], ["Kings Heath High Street", "Birmingham (Kings Heath) driving test centre", "Highbury Park"]),
    "moseley": ("Moseley", ["Moseley"], "suburb",
        ["A435 Alcester Road", "Wake Green Road", "Salisbury Road", "St Mary's Row"], ["Moseley village", "Moseley Bog", "Cannon Hill Park (nearby)"]),
    "balsall-heath": ("Balsall Heath", ["Balsall Heath West"], "inner",
        ["Moseley Road", "Edward Road", "Ladypool Road", "Belgrave Middleway"], ["Ladypool Road", "Cannon Hill Park"]),
    "sparkhill": ("Sparkhill & Sparkbrook", ["Sparkhill", "Sparkbrook & Balsall Heath East"], "inner",
        ["A34 Stratford Road", "Ladypool Road", "Golden Hillock Road", "Warwick Road"], ["Stratford Road shops", "Sparkhill Park"]),
    "hall-green": ("Hall Green", ["Hall Green North", "Hall Green South"], "suburb",
        ["A34 Stratford Road", "Fox Hollies Road", "School Road", "Robin Hood Lane"], ["Robin Hood island", "Sarehole Mill", "Hall Green station"]),
    "billesley": ("Billesley & Yardley Wood", ["Billesley"], "suburb",
        ["Brook Lane", "Yardley Wood Road", "Highfield Road", "Chinn Brook Road"], ["Billesley Common", "Trittiford Mill Pool"]),
    "acocks-green": ("Acocks Green & Tyseley", ["Acocks Green", "Tyseley & Hay Mills"], "suburb",
        ["A41 Warwick Road", "Westley Road", "Shirley Road", "Yardley Road"], ["Acocks Green village", "Acocks Green station", "Tyseley station"]),
    "small-heath": ("Small Heath", ["Small Heath", "Heartlands"], "inner",
        ["A45 Coventry Road", "Golden Hillock Road", "Green Lane", "Small Heath Highway"], ["St Andrew's stadium", "Small Heath Park"]),
    "bordesley-green": ("Bordesley Green", ["Bordesley Green"], "inner",
        ["Bordesley Green", "Bordesley Green East", "Belchers Lane", "Cherrywood Road"], ["Heartlands Hospital (Bordesley Green East)"]),
    "alum-rock": ("Alum Rock & Ward End", ["Alum Rock", "Ward End"], "inner",
        ["Alum Rock Road", "Washwood Heath Road", "Highfield Road", "Saltley Road"], ["Alum Rock Road shops", "Ward End Park"]),
    "yardley": ("Yardley", ["South Yardley", "Yardley East"], "suburb",
        ["A45 Coventry Road", "Church Road", "Stoney Lane", "Lea Village"], ["Birmingham (South Yardley) driving test centre", "Old Yardley village"]),
    "stechford": ("Stechford", ["Yardley West & Stechford"], "suburb",
        ["Station Road", "Stechford Lane", "Flaxley Lane", "Albert Road"], ["Stechford station", "Stechford retail park"]),
    "sheldon": ("Sheldon", ["Sheldon"], "suburb",
        ["A45 Coventry Road", "Wells Road", "Sheldon Heath Road", "Barrows Lane"], ["Sheldon Country Park", "Birmingham Airport (nearby)"]),
    "garretts-green": ("Garretts Green & Tile Cross", ["Garretts Green", "Glebe Farm & Tile Cross"], "outer",
        ["Garretts Green Lane", "Tile Cross Road", "Kitts Green Road", "Meadway"], ["Birmingham (Garretts Green) driving test centre", "Tile Cross shops"]),
    "shard-end": ("Shard End", ["Shard End"], "outer",
        ["Shard End Crescent", "Packington Avenue", "Bucklands End Lane", "Cooks Lane"], ["Shard End shops", "Cole Valley"]),
    "hodge-hill": ("Hodge Hill", ["Bromford & Hodge Hill"], "suburb",
        ["Coleshill Road", "Hodge Hill Road", "Bromford Lane", "Stechford Road"], ["Hodge Hill Common", "Fort Shopping Park (nearby)"]),
    "nechells": ("Nechells & Aston", ["Nechells", "Aston"], "inner",
        ["A38(M) Aston Expressway", "A5127 Lichfield Road", "A47 Nechells Parkway", "Park Circus"], ["Villa Park", "Aston Hall"]),
    "newtown": ("Newtown & Hockley", ["Newtown", "Lozells"], "inner",
        ["A34 New John Street West", "Newtown Row", "Lozells Road", "Wheeler Street"], ["Newtown shopping centre", "Aston University (nearby)"]),
    "handsworth": ("Handsworth", ["Handsworth", "Handsworth Wood", "Holyhead"], "inner",
        ["A41 Soho Road", "Hamstead Road", "A41 Holyhead Road", "Wellington Road"], ["Handsworth Park", "Soho Road shops"]),
    "perry-barr": ("Perry Barr & Great Barr", ["Perry Barr", "Birchfield"], "suburb",
        ["A34 Walsall Road", "A34 Birchfield Road", "Aldridge Road", "Wellhead Lane"], ["Alexander Stadium", "One Stop shopping centre", "Perry Barr station"]),
    "kingstanding": ("Kingstanding & Oscott", ["Kingstanding", "Oscott"], "outer",
        ["Kingstanding Road", "A453 College Road", "Kings Road", "Hawthorn Road"], ["Birmingham (Kingstanding) driving test centre, Birdbrook Road", "Kingstanding Circle"]),
    "erdington": ("Erdington", ["Erdington", "Stockland Green", "Perry Common", "Gravelly Hill"], "suburb",
        ["A5127 Erdington High Street and Gravelly Hill", "A452 Chester Road", "Sutton Road", "Kingsbury Road"], ["Spaghetti Junction (M6 junction 6)", "Erdington station"]),
    "castle-vale": ("Castle Vale & Pype Hayes", ["Castle Vale", "Pype Hayes"], "outer",
        ["A38 Tyburn Road", "A452 Chester Road", "Kingsbury Road", "Farnborough Road"], ["Pype Hayes Park", "Jaguar Land Rover Castle Bromwich (Chester Road)"]),
    "sutton-coldfield": ("Sutton Coldfield", ["Sutton Trinity", "Sutton Vesey", "Sutton Four Oaks", "Sutton Mere Green", "Sutton Reddicap", "Sutton Roughley",
                                              "Sutton Walmley & Minworth", "Sutton Wylde Green"], "town",
        ["A5127 Birmingham Road and Lichfield Road", "A452 Chester Road", "A38 Sutton Coldfield bypass", "Boldmere Road"], ["Sutton Park", "Sutton Coldfield town centre", "Mere Green"]),
    "four-oaks": ("Four Oaks", ["Sutton Four Oaks"], "suburb",
        ["Four Oaks Road", "A5127 Lichfield Road", "Belwell Lane", "Hill Village Road"], ["Four Oaks station", "Sutton Park (Four Oaks gate)"]),
    "mere-green": ("Mere Green", ["Sutton Mere Green"], "suburb",
        ["Mere Green Road", "A5127 Lichfield Road", "Hill Village Road", "Lichfield Road roundabout"], ["Mere Green shops", "Butlers Lane station"]),
    "walmley": ("Walmley & Minworth", ["Sutton Walmley & Minworth"], "suburb",
        ["Walmley Road", "Walmley Ash Road", "Penns Lane", "Kingsbury Road"], ["Walmley village", "New Hall Valley Country Park"]),
    "boldmere": ("Boldmere & Wylde Green", ["Sutton Vesey", "Sutton Wylde Green"], "suburb",
        ["Boldmere Road", "A452 Chester Road", "Jockey Road", "Wylde Green Road"], ["Boldmere village", "Sutton Park (Boldmere gate)", "Wylde Green station"]),
}
CENTRE_PC = {"shirley": "B904AA", "garretts-green": "B330SD", "south-yardley": "B261EA", "kings-heath": "B145JA", "kingstanding": "B449UL"}   # DVSA centre postcodes
CENTRES = {}


def hav(a, b, c, d):
    r = math.radians; x = math.sin(r(c - a) / 2) ** 2 + math.cos(r(a)) * math.cos(r(c)) * math.sin(r(d - b) / 2) ** 2
    return 3958.8 * 2 * math.asin(math.sqrt(x))


names = {}
wb = openpyxl.load_workbook(os.path.join(SRC, "Doc/Codelist.xlsx"), read_only=True)
for sh in wb.sheetnames:
    for r in wb[sh].iter_rows(values_only=True):
        if r and len(r) > 1 and isinstance(r[1], str) and r[1].startswith("E05"): names[r[1]] = r[0].replace(" Ward", "")
W = defaultdict(list)
cp = {}
for f in os.listdir(os.path.join(SRC, "Data/CSV")):
    for r in csv.reader(open(os.path.join(SRC, "Data/CSV", f))):
        if len(r) < 10: continue
        pc = r[0].replace(" ", "")
        for k, v in CENTRE_PC.items():
            if pc == v: cp[k] = (float(r[2]), float(r[3]))
        if r[8] == BHAM: W[names.get(r[9], r[9])].append((r[0], float(r[2]), float(r[3])))
for k in CENTRE_PC:
    lon, lat = to_ll.transform(*cp[k]); CENTRES[k] = (round(lat, 4), round(lon, 4))
unknown = [w for a in A.values() for w in a[1] if w not in W]
assert not unknown, unknown
ONF = sys.argv[2] if len(sys.argv) > 2 else None
WARD_OF = {}                 # postcode -> ward
CELL = 300.0
grid = defaultdict(list)
for w, pcs in W.items():
    for pc, x, y in pcs: grid[(int(x // CELL), int(y // CELL))].append((x, y, w))


def ward_at(x, y):
    best, bd = None, 300.0 ** 2
    gx, gy = int(x // CELL), int(y // CELL)
    for i in (-1, 0, 1):
        for j in (-1, 0, 1):
            for px, py, w in grid.get((gx + i, gy + j), ()):
                d = (px - x) ** 2 + (py - y) ** 2
                if d < bd: best, bd = w, d
    return best


ROADS, PLACES, STATIONS = defaultdict(set), defaultdict(set), defaultdict(set)
DROADS, DPLACES = defaultdict(set), defaultdict(set)
CROADS = {k: {} for k in CENTRE_PC}
if ONF:
    for fn in os.listdir(os.path.join(ONF, "Data")):
        for r in csv.reader(open(os.path.join(ONF, "Data", fn), encoding="utf-8-sig")):
            if len(r) < 25: continue
            lt = r[7]
            if lt not in ("Named Road", "Suburban Area", "Railway Station"): continue
            if lt == "Named Road":
                for k, (cx, cy) in cp.items():
                    d = math.hypot(float(r[8]) - cx, float(r[9]) - cy)
                    if d <= 1609 and d < CROADS[k].get(r[2], 9e9): CROADS[k][r[2]] = d
            if r[24] != "Birmingham" and r[21] != "Birmingham": continue
            if r[16]:
                (DROADS if lt == "Named Road" else DPLACES if lt == "Suburban Area" else defaultdict(set))[r[16]].add(r[2])
            w = ward_at(float(r[8]), float(r[9]))
            if not w: continue
            {"Named Road": ROADS, "Suburban Area": PLACES, "Railway Station": STATIONS}[lt][w].add(r[2])
    print("roads", sum(map(len, ROADS.values())), "places", sum(map(len, PLACES.values())), "stations", sum(map(len, STATIONS.values())))
out = []
for slug, (name, wards, kind, roads, marks) in A.items():
    pcs = [p for w in wards for p in W[w]]
    x = sum(p[1] for p in pcs) / len(pcs); y = sum(p[2] for p in pcs) / len(pcs)
    lo, la = to_ll.transform(x, y)
    dist = Counter(p[0].split()[0] for p in pcs)
    sect = Counter(p[0][:-2].strip() for p in pcs)
    sxy = defaultdict(list)
    for p in pcs: sxy[p[0][:-2].strip()].append((p[1], p[2]))
    sectors = []
    for sc, n in sect.most_common():
        if n < 8: continue
        sx = sum(q[0] for q in sxy[sc]) / n; sy = sum(q[1] for q in sxy[sc]) / n; so, sa = to_ll.transform(sx, sy)
        dd = {k: hav(sa, so, *v) for k, v in CENTRES.items()}; k = min(dd, key=dd.get)
        sectors.append([sc, n, k, round(dd[k], 1)])
    streets = sorted({x for w in wards for x in ROADS[w]})
    places = sorted({x for w in wards for x in PLACES[w]})
    stations = sorted({x for w in wards for x in STATIONS[w]})
    out.append({"slug": slug, "name": name, "wards": wards, "kind": kind, "roads": roads, "landmarks": marks,
                "lat": round(la, 4), "lon": round(lo, 4), "postcodes": len(pcs),
                "districts": [d for d, n in dist.most_common() if n >= 5],
                "sectors": [s for s, n in sect.most_common() if n >= 8][:10],
                "centres": {k: round(hav(la, lo, *v), 1) for k, v in CENTRES.items()},
                "sector_table": sectors, "streets": streets, "places": places, "stations": stations})
WARDS_OF = defaultdict(Counter); DPCS = defaultdict(list)
for w, pcs in W.items():
    for pc, x, y in pcs:
        d = pc.split()[0]; WARDS_OF[d][w] += 1; DPCS[d].append((pc, x, y))
AREA_OF_WARD = {w: slug for slug, v in A.items() for w in v[1]}
dists = []
for d in sorted(DPCS, key=lambda z: int(z[1:])):
    pcs = DPCS[d]
    if len(pcs) < 100: continue
    x = sum(p[1] for p in pcs) / len(pcs); y = sum(p[2] for p in pcs) / len(pcs); lo, la = to_ll.transform(x, y)
    sxy = defaultdict(list)
    for p in pcs: sxy[p[0][:-2].strip()].append((p[1], p[2]))
    secs = []
    for sc, pts in sorted(sxy.items(), key=lambda kv: -len(kv[1])):
        if len(pts) < 5: continue
        sx = sum(q[0] for q in pts) / len(pts); sy = sum(q[1] for q in pts) / len(pts); so, sa = to_ll.transform(sx, sy)
        dd = {k: hav(sa, so, *v) for k, v in CENTRES.items()}; k = min(dd, key=dd.get)
        secs.append([sc, len(pts), k, round(dd[k], 1)])
    wards = [[w, n] for w, n in WARDS_OF[d].most_common()]
    areas = []
    for w, n in wards:
        a = AREA_OF_WARD.get(w)
        if a and a not in areas: areas.append(a)
    dists.append({"district": d, "postcodes": len(pcs), "lat": round(la, 4), "lon": round(lo, 4), "wards": wards, "areas": areas, "sector_table": secs,
                  "streets": sorted(DROADS[d]), "places": sorted(DPLACES[d]), "centres": {k: round(hav(la, lo, *v), 1) for k, v in CENTRES.items()}})
centre_roads = {k: [[n, round(v)] for n, v in sorted(r.items(), key=lambda kv: kv[1])] for k, r in CROADS.items()}
json.dump({"source": "OS Code-Point Open (Contains OS data © Crown copyright and database right 2026, Open Government Licence v3.0); Birmingham City Council wards.",
           "built": "2026-12-14", "centres": CENTRES, "areas": out, "districts": dists, "centre_roads": centre_roads}, open(os.path.join(HERE, "_data/birmingham_areas.json"), "w"), ensure_ascii=False, indent=0)
for a in out: print(f"{a['slug']:24} {a['postcodes']:5} st={len(a['streets']):4} pl={len(a['places']):2} rs={len(a['stations'])} {','.join(a['districts'])[:30]:30} {min(a['centres'], key=a['centres'].get):15} {min(a['centres'].values())}")
print("centres", CENTRES)
print("districts", [(d["district"], d["postcodes"], len(d["streets"])) for d in dists])
print("centre roads", {k: len(v) for k, v in centre_roads.items()}, centre_roads["kings-heath"][:8])
