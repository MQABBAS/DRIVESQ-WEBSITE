#!/usr/bin/env python3
"""Puts a "Free DriveSQ Learning Centre" box about a third of the way down every Greater Manchester and Birmingham page,
naming the page's area and its nearest theory test centre. Called from generate_resources.link_in() (which runs last).
Idempotent: the box sits between <!-- DSQ-LCP --> markers and is replaced on each run.
Area: the longest known place name in the page title (then the H1), else a postcode district in the title or file name.
Places: _data/gm_places.json, _data/birmingham_places.json, _data/birmingham_areas.json, _data/solihull_areas.json, dsq-sectors.js
(OS Open Names and Code-Point Open, OGL v3). Theory test centres: GOV.UK Find a theory test centre, checked 20 December 2026;
positions from OS Code-Point Open for each centre's postcode. Distances are straight-line."""
import glob, html, json, math, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
MARK, END = "<!-- DSQ-LCP -->", "<!--/ DSQ-LCP -->"
TC = [("Manchester", "Devonshire Street North, Ardwick", "M12 6JH", 53.47071, -2.21427, "gm"), ("Stockport", "1 St Peters Square", "SK1 1NZ", 53.40983, -2.15957, "gm"),
      ("Bolton", "Knowsley House, Knowsley Street", "BL1 2AH", 53.57993, -2.43007, "gm"), ("Glossop", "Railway Street", "SK13 7AG", 53.444, -1.9509, "gm"),
      ("Burnley", "Yorkshire Street", "BB11 3BT", 53.78912, -2.23481, "gm"), ("Preston", "Marshall House, Ring Way", "PR1 2QD", 53.76127, -2.70145, "gm"),
      ("Liverpool", "10 Duke Street", "L1 5AS", 53.4019, -2.98369, "gm"), ("Huddersfield", "Kirklees House, Market Street", "HD1 2HG", 53.64522, -1.78521, "gm"),
      ("Birmingham", "155 Great Charles Street, Queensway", "B3 3LP", 52.48191, -1.90463, "b"), ("Sutton Coldfield", "31-33 Birmingham Road", "B72 1QE", 52.55855, -1.82623, "b"),
      ("Dudley", "Trafalgar House, Kings Street", "DY2 8PS", 52.50842, -2.0845, "b"), ("Redditch", "Grosvenor House, Prospect Hill", "B97 4DL", 52.30916, -1.93964, "b"),
      ("Wolverhampton", "Derwent House, Waterloo Road", "WV1 4XB", 52.58741, -2.13231, "b")]
TCPAGE = {"gm": "theory-test-centres-greater-manchester.html", "b": "theory-test-centres-birmingham.html"}
SKIP = re.compile(r"^(adi-|.*(instructor-(jobs|franchise|training|recruit|vacanc|career)|franchise|become-a-driving-instructor|driving-instructor-jobs|instructor-pay|join-))")
GM_WORDS = re.compile(r"\b(manchester|salford|trafford|stockport|tameside|oldham|rochdale|bury|bolton|wigan|altrincham|sale|stretford|wythenshawe|didsbury)\b", re.I)
B_WORDS = re.compile(r"\b(birmingham|solihull|sutton coldfield|shirley|kings heath|erdington|edgbaston|selly oak|yardley)\b", re.I)
ALIAS = {"deansgate": (53.4790, -2.2500), "northern quarter": (53.4840, -2.2340), "spinningfields": (53.4800, -2.2530), "new islington": (53.4830, -2.2220), "chorlton park": (53.4290, -2.2640),
         "parrs wood": (53.4070, -2.2200), "piccadilly": (53.4770, -2.2310), "castlefield": (53.4750, -2.2570)}   # Manchester neighbourhoods missing from OS Open Names populated places (approximate centres)
PCD = re.compile(r"\b(M|BL|OL|SK|WN|WA|B)(\d{1,2}[A-Z]?)\b", re.I)


def miles(a, b, c, d):
    r = math.pi / 180; x = math.sin((c - a) * r / 2); y = math.sin((d - b) * r / 2)
    return 2 * 3958.8 * math.asin(math.sqrt(x * x + math.cos(a * r) * math.cos(c * r) * y * y))


def gazetteer():
    S = json.loads(re.search(r"window\.DSQ_SECTORS=(\{.*?\});", open(os.path.join(HERE, "dsq-sectors.js"), encoding="utf-8").read(), re.S).group(1))
    def mean(keys):
        pts = [S[k] for k in keys if k in S]
        return (sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)) if pts else None
    names, dists = {}, {}
    gm = json.load(open(os.path.join(HERE, "_data/gm_places.json"), encoding="utf-8"))
    for p in gm["places"] + gm["sites"]: names.setdefault(p["name"].lower(), (p["name"], p["lat"], p["lon"], "gm"))
    for p in json.load(open(os.path.join(HERE, "_data/birmingham_places.json"), encoding="utf-8"))["places"]: names.setdefault(p["name"].lower(), (p["name"], p["lat"], p["lon"], "b"))
    for p in json.load(open(os.path.join(HERE, "_data/birmingham_areas.json"), encoding="utf-8"))["areas"]:
        if "lat" in p: names.setdefault(p["name"].lower(), (p["name"], p["lat"], p["lon"], "b"))
    for p in json.load(open(os.path.join(HERE, "_data/solihull_areas.json"), encoding="utf-8"))["areas"]:
        m = mean(p.get("sectors", []))
        if m: names.setdefault(p["name"].lower(), (p["name"], m[0], m[1], "b"))
    by = {}
    for k, v in S.items(): by.setdefault(k.split(" ")[0], []).append(k)
    for d, ks in by.items():
        m = mean(ks); dists[d] = (d, m[0], m[1], "b" if re.match(r"B\d", d) else "gm")
    for k, (lat, lon) in ALIAS.items(): names.setdefault(k, (k.title() if k != "deansgate" else "Deansgate", lat, lon, "gm"))
    for bad in ("manchester", "birmingham", "greater manchester", "centre", "city centre", "university", "college", "hospital", "the university of law", "university college"): names.pop(bad, None)   # too broad to name a nearest centre
    pat = re.compile(r"\b(" + "|".join(re.escape(n) for n in sorted(names, key=len, reverse=True)) + r")\b", re.I)
    return names, dists, pat


def area_of(f, h, G):
    names, dists, pat = G
    t = re.search(r"<title>(.*?)</title>", h, re.S); t = html.unescape(re.sub(r"<[^>]+>", "", t.group(1))) if t else ""
    h1 = re.search(r"<h1[^>]*>(.*?)</h1>", h, re.S); h1 = html.unescape(re.sub(r"<[^>]+>", " ", h1.group(1))) if h1 else ""
    if f == "index.html": return (None, None, None, "all")
    txt = t + " " + h1 + " " + f.replace("-", " ")
    b, g = "bhamFaq" in h or bool(B_WORDS.search(txt)), 'id="gmFaq"' in h or bool(GM_WORDS.search(txt))
    reg = "b" if b and not g else "gm" if g and not b else None          # when the page says which region it is in, only accept places there
    for x in (t, h1):
        for m in pat.finditer(x):
            a = names[m.group(1).lower()]
            if reg is None or a[3] == reg: return a
    motorway = re.search(r"motorway", t, re.I)
    for x in (t, f.replace("-", " ").replace(".html", "")):
        for m in PCD.finditer(x):
            d = (m.group(1) + m.group(2)).upper()
            if d in dists and not (motorway and d[0] == "M") and (reg is None or dists[d][3] == reg): return dists[d]
    if reg: return (None, None, None, reg)
    body = h[:len(h) // 2]; nb, ng = len(B_WORDS.findall(body)), len(GM_WORDS.findall(body))    # last resort: which region the page itself talks about
    return (None, None, None, "b") if nb > ng * 2 else (None, None, None, "gm") if ng > nb * 2 else None


def box(a):
    name, lat, lon, reg = a; e = html.escape
    tools = [("theory-test-practice-questions.html", "Theory questions", "240 questions in 8 topics, with answers and reasons"), ("hazard-perception-practice.html", "Hazard perception practice", "Six clips scored 5 to 0, like the real test"),
             ("road-signs-trainer.html", "Road signs trainer", "141 official Highway Code signs"), ("theory-test-flashcards.html", "Theory flashcards", "Missed cards come back sooner"),
             ("stopping-distance-calculator.html", "Stopping distances", "20 to 70 mph, dry, wet and icy"), ("driving-lesson-cost-calculator.html", "Lesson cost calculator", "Lessons plus official fees, to your test")]
    where = e(name) if name else {"gm": "Greater Manchester", "b": "Birmingham", "all": "Manchester and Birmingham"}[reg]
    if name:
        near = sorted(((miles(lat, lon, c[3], c[4]), c) for c in TC), key=lambda x: x[0])[:2]
        (d1, c1), (d2, c2) = near
        local = (f'<b>Nearest theory test centre to {where}:</b> {e(c1[0])} ({e(c1[1])}, {c1[2]}), {d1:.1f} miles in a straight line. '
                 f'Next nearest: {e(c2[0])}, {d2:.1f} miles. <a href="/{TCPAGE[c1[5]]}" style="color:#a3080e">All theory test centres</a>')
    elif reg == "all":
        local = ('<b>Theory test centres:</b> Manchester, Stockport and Bolton in Greater Manchester; Birmingham and Sutton Coldfield in Birmingham. '
                 f'<a href="/{TCPAGE["gm"]}" style="color:#a3080e">Greater Manchester addresses</a> · <a href="/{TCPAGE["b"]}" style="color:#a3080e">Birmingham addresses</a>')
    else:
        cs = [c for c in TC[:3]] if reg == "gm" else [TC[8], TC[9]]
        local = (f'<b>Theory test centres in {where}:</b> ' + ", ".join(f"{e(c[0])} ({c[2]})" for c in cs) + f'. <a href="/{TCPAGE[reg]}" style="color:#a3080e">Addresses and the nearest centre by area</a>')
    card = "display:block;background:#fff;border:1px solid #f1d9a6;border-radius:12px;padding:10px 12px;text-decoration:none;color:#141414"
    return (MARK + '<section aria-label="Free DriveSQ Learning Centre" style="background:#fff7e6;border-top:1px solid #f1d9a6;border-bottom:1px solid #f1d9a6;color:#141414;text-align:left">'
            '<div style="max-width:1100px;margin:0 auto;padding:28px 16px">'
            '<p style="margin:0 0 4px;color:#a3080e;font-weight:700;font-size:.78rem;letter-spacing:.06em;text-transform:uppercase">Free for every learner</p>'
            f'<p style="margin:0 0 8px;font-size:1.35rem;font-weight:800;line-height:1.25">Free DriveSQ Learning Centre for {where} learners</p>'
            '<p style="margin:0 0 12px;max-width:760px">DriveSQ gives every student free learning resources to use between lessons: theory practice, hazard perception, road signs and calculators. No account, no sign-up, nothing to pay.</p>'
            f'<p style="margin:0 0 16px;font-size:.92rem;max-width:860px">{local}</p>'
            '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:8px;margin:0 0 16px">'
            + "".join(f'<a href="/{u}" style="{card}"><b style="display:block;color:#a3080e">{t}</b><span style="font-size:.86rem;color:#5b5b5b">{d}</span></a>' for u, t, d in tools)
            + '</div><a href="/free-learner-driver-resources.html" style="display:inline-block;background:#D10A11;color:#fff;border-radius:10px;padding:10px 18px;font-weight:700;text-decoration:none">Open the free Learning Centre</a>'
            "</div></section>" + END + "\n")


def insert_at(h):
    b = h.find("<main"); b = b if b >= 0 else h.find("<body")
    if b < 0: return -1
    hs = [b + m.start() for m in re.finditer(r"<h2[\s>]", h[b:])]
    if len(hs) < 2: return -1
    s = h.rfind("<section", hs[0], hs[1])
    return s if s >= 0 else hs[1]


def apply(skip=()):
    G = gazetteer(); cur = re.compile(re.escape(MARK) + ".*?" + re.escape(END) + "\n?", re.S); n = {"gm": 0, "b": 0, "named": 0}
    for p in sorted(glob.glob(os.path.join(HERE, "*.html"))):
        f = os.path.basename(p)
        if f in skip or SKIP.match(f): continue
        h0 = open(p, encoding="utf-8", errors="ignore").read()
        if 'rel="canonical"' not in h0 or re.search(r'name="robots"[^>]*noindex', h0): continue
        h = cur.sub("", h0); a = area_of(f, h, G); i = insert_at(h) if a else -1
        if i >= 0:
            h = h[:i] + box(a) + h[i:]; n[a[3]] = n.get(a[3], 0) + 1; n["named"] += bool(a[0])
        if h != h0: open(p, "w", encoding="utf-8").write(h)
    return n
