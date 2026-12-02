#!/usr/bin/env python3
"""Builds the 21 unique postcode hub pages (driving-lessons-<postcode>.html) from:
   - tools/hub_shell.html          the site header, booking form, intensive/videos blocks, CTA and footer (a snapshot of an existing area page)
   - tools/hub_data_a|b|c.py       hand-written local content for each postcode (edit these, then re-run)
   - _data/dvsa_centres_gm.json    DVSA pass rates and test volumes per test centre (GOV.UK, OGL v3.0)
   - index.html                    the real Google reviews (copied word for word, never edited)
Run:  python3 tools/build_postcode_hubs.py
Nothing here invents a review, a statistic or a quote: reviews are copied from index.html, statistics from the DVSA file."""
import glob, html, json, math, os, re, sys
from urllib.parse import quote

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
sys.path.insert(0, os.path.join(ROOT, "tools"))
from hub_data_a import HUBS_A
from hub_data_b import HUBS_B
from hub_data_c import HUBS_C
HUBS = HUBS_A + HUBS_B + HUBS_C
BY_PC = {h["pc"]: h for h in HUBS}
SITE = "https://www.drivesq.co.uk/"
TODAY = "2026-12-02"
APP_STORE = "https://apps.apple.com/gb/app/id6840467373"
esc = html.escape

shell = open("tools/hub_shell.html", encoding="utf-8").read()
dvsa = json.load(open("_data/dvsa_centres_gm.json"))
NATIONAL = dvsa["national"]["years"]["2025-26"]["p"]
CENTRES = {
    "west-didsbury": dict(lat=53.424688, lon=-2.258269, name="West Didsbury", addr="Unit 11, Christie Park, West Didsbury, M21 7QY", guide="98001-west-didsbury-driving-test-centre-guide.html"),
    "sale": dict(lat=53.419437, lon=-2.320199, name="Sale", addr="36-38 Poplar Grove, Sale, M33 7ER", guide="98002-sale-driving-test-centre-guide.html"),
    "bredbury": dict(lat=53.428996, lon=-2.124032, name="Bredbury", addr="Lingard Lane, Bredbury, Stockport, SK6 2QT", guide="98005-bredbury-driving-test-centre-guide.html"),
    "cheetham-hill": dict(lat=53.500897, lon=-2.242266, name="Cheetham Hill", addr="Alderglen Road, Cheetham, Manchester, M8 0AL", guide="98000-cheetham-hill-driving-test-centre-guide.html"),
}


def miles(a1, o1, a2, o2):
    R = 3958.8; d = math.radians
    x = math.sin(d(a2 - a1) / 2) ** 2 + math.cos(d(a1)) * math.cos(d(a2)) * math.sin(d(o2 - o1) / 2) ** 2
    return 2 * R * math.atan2(math.sqrt(x), math.sqrt(1 - x))


# ---------- the real reviews, copied word for word from the homepage ----------
def real_reviews():
    ix = open("index.html", encoding="utf-8").read()
    i = ix.index('id="reviews"'); seg = ix[i:i + 12000]
    out = {}
    for m in re.finditer(r'<div class="rv-name">([^<]+)</div><div class="rv-area">(?:<i[^>]*></i>)?([^<]+)</div><p class="rv-text">([^<]+)</p>', seg):
        name, area, text = [html.unescape(x).strip() for x in m.groups()]
        out[name.split()[0].lower()] = (name, area, text)
    return out
REVIEWS = real_reviews()
assert {"sarah", "james", "priya", "lisa", "zara", "ahmed"} <= set(REVIEWS), REVIEWS.keys()
ix_text = open("index.html", encoding="utf-8").read()
REV_LINK = (re.search(r'href="([^"]+)"[^>]*>\s*Read All 180 Google Reviews', ix_text) or [None, "https://www.drivesq.co.uk/#reviews"])[1]


# ---------- DVSA numbers for one centre ----------
def centre_stats(key):
    c = dvsa["centres"][key]; y = c["years"]; ks = sorted(y); last, prev = ks[-1], ks[-2]
    cur = y[last]; pr = y[prev]
    first = c.get("first", {}).get(last) or {}
    auto = c.get("auto", {}).get(last) or {}
    ages = [a for a in c.get("age", []) if (a.get("n") or 0) >= 150 and a.get("p") is not None]
    best = max(ages, key=lambda a: a["p"]) if ages else None
    months = [m for m in c.get("months", []) if (m.get("n") or 0) >= 300 and m.get("p") is not None]
    return dict(p=cur["p"], n=cur["n"], pp=pr["p"], pn=pr["n"], first=first.get("p"), firstn=first.get("n"), auto=auto.get("p"), auton=auto.get("n"),
                m=cur.get("m"), f=cur.get("f"), best=best, bm=max(months, key=lambda m: m["p"]) if months else None, wm=min(months, key=lambda m: m["p"]) if months else None, yr=last)


def nearest_centres(h, k=2):
    ds = sorted(((miles(h["lat"], h["lon"], c["lat"], c["lon"]), key) for key, c in CENTRES.items()))
    return ds[:k]


# ---------- html pieces ----------
def sec(cls, inner, ident=""):
    return f'<section class="pcx-sec {cls}"{(" id=" + chr(34) + ident + chr(34)) if ident else ""}><div class="pcx-wrap">{inner}</div></section>\n'


def head(eye, title, sub=""):
    return f'<div class="pcx-head"><span class="eye">{esc(eye)}</span><h2 class="sec-t">{title}</h2>{("<p class=pcx-sub>" + sub + "</p>") if sub else ""}</div>'


def card(title, text, icon=""):
    return f'<div class="pcx-card">{("<i class=\"bi " + icon + "\"></i>") if icon else ""}<h3>{esc(title)}</h3><p>{esc(text)}</p></div>'


def build_page(h):
    pc, PC, area = h["slug"], h["pc"], h["area"]
    url = f"{SITE}driving-lessons-{pc}.html"
    cs = nearest_centres(h, 2)
    stats = {k: centre_stats(k) for _, k in cs}
    # ---- facts strip
    d0, k0 = cs[0]; s0 = stats[k0]
    facts = (f'<div class="pcx-facts"><div class="pcx-fact"><b>{PC}</b><span>{esc(area)}</span></div>'
             f'<div class="pcx-fact"><b>{CENTRES[k0]["name"]}</b><span>nearest test centre{(", in " + PC) if (" " + PC + " ") in (" " + CENTRES[k0]["addr"].replace(",", " ") + " ") else (", about %.1f miles away" % d0)}</span></div>'
             f'<div class="pcx-fact"><b>{s0["p"]}%</b><span>pass rate there, April 2025 to March 2026 (national {NATIONAL}%)</span></div>'
             f'<div class="pcx-fact"><b>£35/hr</b><span>manual or automatic, same price</span></div></div>')
    # ---- 1. intro
    s1 = sec("", head(f"Driving lessons in {PC}", f"Learn to drive in {esc(area)}", esc(h["strap"])) +
             '<div class="pcx-lead">' + "".join(f"<p>{esc(p)}</p>" for p in h["intro"]) + "</div>" + facts, "local")
    # ---- 2. known for
    icons = ["bi-geo-alt-fill", "bi-signpost-split-fill", "bi-trees", "bi-train-lightrail-front-fill"]
    s2 = sec("alt", head("What it's known for", f"What {PC} is known for", "The places and streets your lessons will pass.") +
             '<div class="pcx-grid2">' + "".join(card(t, x, icons[i % 4]) for i, (t, x) in enumerate(h["known"])) + "</div>", "known")
    # ---- 3. neighbourhoods
    s3 = sec("", head("Neighbourhoods", f"Areas we teach across {PC}", "Each one drives a little differently.") +
             '<div class="pcx-grid3">' + "".join(f'<div class="pcx-card pcx-sm"><h3>{esc(n)}</h3><p>{esc(x)}</p></div>' for n, x in h["places"]) + "</div>", "areas")
    # ---- 4. roads
    s4 = sec("dark", head("Roads you'll drive", f"The roads you'll learn on in {PC}", "Real roads, with what each one teaches you.") +
             '<div class="pcx-roads">' + "".join(f'<div class="pcx-road"><span class="pcx-n">{i + 1}</span><div><h3>{esc(n)}</h3><p>{esc(x)}</p></div></div>' for i, (n, x) in enumerate(h["roads"])) + "</div>", "roads")
    # ---- 5. app card (mid page)
    app1 = f'<section class="pcx-sec alt"><div class="pcx-wrap"><div data-dsq-appcard></div></div></section>\n'
    # ---- 6. hazards
    s6 = sec("", head("Signs, hazards and road features", f"What to watch for driving in {PC}", "The things that catch learners out here, and how we prepare you.") +
             '<div class="pcx-grid2">' + "".join(card(t, x, "bi-exclamation-triangle-fill") for t, x in h["hazards"]) + "</div>", "hazards")
    # ---- 7. landmarks + transport
    s7 = sec("alt", head("Landmarks and getting around", f"Landmarks, parks and transport in {PC}", "Reference points we use when planning your lessons.") +
             '<div class="pcx-grid2">' + "".join(card(n, x, "bi-pin-map-fill") for n, x in h["landmarks"]) + f'</div><p class="pcx-note"><strong>Transport:</strong> {esc(h["transport"])}</p>', "landmarks")
    # ---- 8. test centres (real DVSA data)
    rows = ""
    for dist, k in cs:
        s = stats[k]; c = CENTRES[k]
        trend = (f"{s['p'] - s['pp']:+.1f} points vs the year before" if s["pp"] is not None else "")
        rows += (f'<tr><th><a href="/{c["guide"]}">{c["name"]}</a><small>{esc(c["addr"])}<br>{("in " + PC) if (" " + PC + " ") in (" " + c["addr"].replace(",", " ") + " ") else ("about %.1f miles from the middle of %s (straight line)" % (dist, PC))}</small></th>'
                 f'<td><b>{s["p"]}%</b><small>{s["n"]:,} tests<br>{trend}</small></td>'
                 f'<td><b>{s["first"]}%</b><small>first attempt, {s["firstn"]:,} tests</small></td>'
                 f'<td><b>{s["auto"]}%</b><small>automatic, {s["auton"]:,} tests</small></td></tr>')
    extra = ""
    sb = stats[k0]
    if sb["best"]:
        extra += f' At {CENTRES[k0]["name"]}, the best-performing age group in this period was {sb["best"]["age"]}-year-olds, with a pass rate of {sb["best"]["p"]}%.'
    if sb["bm"] and sb["wm"]:
        extra += f' Pass rates there ranged from {sb["wm"]["p"]}% in {sb["wm"]["mo"]} to {sb["bm"]["p"]}% in {sb["bm"]["mo"]}.'
    s8 = sec("dark", head("Your driving test", f"Test centres near {PC}", "Real DVSA figures, so you know what to expect. Not a promise: every test is judged on the day.") +
             f'<div class="pcx-tablewrap"><table class="pcx-table"><thead><tr><th>Test centre</th><th>Pass rate</th><th>First-time pass</th><th>Automatic pass</th></tr></thead><tbody>{rows}</tbody></table></div>'
             f'<p class="pcx-note">Figures are for 1 April 2025 to 31 March 2026. The national pass rate was {NATIONAL}%.{esc(extra)} Source: DVSA via GOV.UK (Open Government Licence v3.0).</p>'
             f'<p class="pcx-note"><strong>How we prepare you:</strong> your instructor teaches you the kind of roads, junctions and signs you meet around these centres, runs mock tests, and goes through the most common test faults with you, without ever promising a particular route. See our guides to the '
             + ", ".join(f'<a href="/{CENTRES[k]["guide"]}">{CENTRES[k]["name"]} test centre</a>' for _, k in cs) + ".</p>", "test")
    # ---- 9. first lessons
    s9 = sec("", head("Getting started", f"Your first lessons in {PC}", "A realistic plan, not a script: we always go at your pace.") +
             f'<div class="pcx-lead"><p>{esc(h["firstlessons"])}</p></div>'
             '<div class="pcx-tipgrid"><div class="pcx-tip"><b>Lesson length</b><span>Our minimum lesson is 2 hours, and 1 hour only if your instructor agrees.</span></div>'
             '<div class="pcx-tip"><b>Price</b><span>£35 an hour for manual and automatic. 10 hours for £330.</span></div>'
             '<div class="pcx-tip"><b>Bring</b><span>Your provisional licence. We confirm your pick-up on WhatsApp.</span></div></div>', "start")
    # ---- 10. reviews (real, verbatim)
    keys = list(h["rev"]);
    for k in ["sarah", "james", "priya", "lisa", "zara", "ahmed"]:
        if len(keys) >= 3: break
        if k not in keys: keys.append(k)
    rv = ""
    for k in keys[:3]:
        n, a, t = REVIEWS[k]
        rv += f'<div class="rv"><div class="rv-stars">★★★★★</div><div class="rv-name">{esc(n)}</div><div class="rv-area">📍 {esc(a)}</div><p class="rv-text">{esc(t)}</p><div class="rv-src">🔵 Verified Google Review</div></div>'
    s10 = sec("alt", head("What learners say", '<span style="color:var(--gold)">★★★★★</span> 5/5 on Google', "Real reviews from DriveSQ learners across Greater Manchester, shown exactly as written. The area is where each learner lives.") +
              f'<div class="grid-3">{rv}</div><p class="pcx-note" style="text-align:center"><a href="{esc(REV_LINK)}" target="_blank" rel="noopener"><strong>Read all 180 Google reviews</strong></a></p>', "reviews")
    # ---- 11. FAQ
    faqs = list(h["faq"]) + [
        (f"How much are driving lessons in {PC}?", "Manual and automatic lessons are both £35 an hour, and a 10-hour block is £330. Our minimum lesson is 2 hours."),
        (f"Do you cover all of {PC}?", f"Yes. We cover {area}. Send your full postcode on WhatsApp on 07352 932003 and we will confirm an instructor near you."),
        ("Is there an app for learners?", f"Yes. The free DriveSQ app is on the App Store. You can confirm your lessons, request bookings, practise 700+ theory questions and 14 mock tests, read the practical guides and track your progress. Log in with the phone number you booked with."),
    ]
    faq_html = '<div style="max-width:780px;margin:0 auto">' + "".join(f'<div class="faq-item"><div class="faq-q">{esc(q)} <span>+</span></div><div class="faq-a"><p>{esc(a)}</p></div></div>' for q, a in faqs) + "</div>"
    s11 = sec("", head("Common questions", f"Driving lessons in {PC}: your questions", 'Can\'t find your answer? <a href="https://wa.me/447352932003" target="_blank" rel="nofollow noopener"><strong>WhatsApp us</strong></a> for an instant reply.') + faq_html, "faq")
    # ---- 12. more guides
    near = [BY_PC[p] for p in h["near"] if p in BY_PC]
    see = "".join(f'<a class="chip" href="/{esc(href)}">{esc(lbl)}</a>' for lbl, href in h["see"])
    nearl = "".join(f'<a class="chip" href="/driving-lessons-{n["slug"]}.html">{n["pc"]} {esc(n["area"].split(",")[0].split(" &")[0])}</a>' for n in near)
    allpc = "".join(f'<a class="chip" href="/driving-lessons-{o["slug"]}.html">{o["pc"]}</a>' for o in HUBS if o["pc"] != PC)
    s12 = sec("alt", head("Keep exploring", "More local guides", "") +
              f'<div class="pcx-links"><h3>Nearby postcodes</h3><div>{nearl}</div><h3>Also in this area</h3><div>{see}</div><h3>All our postcode guides</h3><div>{allpc}</div></div>')
    # ---- 13. final app card (the badge card, big)
    app2 = f'<section class="pcx-sec"><div class="pcx-wrap"><div data-dsq-appcard></div></div></section>\n'
    mid_start = shell.index('<section class="content-section"')
    why = shell.index('<section style="padding:64px 0;background:#fff" aria-labelledby="why-h">')
    intensive = shell.index('<section style="background:var(--blk);padding:64px 0" aria-labelledby="int-h">')
    faq_old = shell.index('<section style="background:#f8f8f8;padding:64px 0" aria-labelledby="faq-h">')
    vids = shell.index('<section style="background:var(--blk);padding:64px 0" aria-labelledby="vids-h">')
    cta = shell.index('<section class="cta-section">')
    insight = shell.index("<!-- dsq-local-insight -->")
    related0 = shell.index('<section class="dsq-related"')
    footer0 = shell.index('<footer aria-label="DriveSQ site footer">')
    uf = shell.index('<section class="mt-5 dsq-unique-facts"')
    ef_end = shell.index("</section>", shell.index('<section class="mt-5 dsq-extra-facts"')) + len("</section>")
    mid = '<div id="dsqAppShow"></div>\n' + s1 + s2 + s3 + s4 + app1 + s6 + s7 + s8 + s9 + s10 + s11 + s12 + app2
    # ---- "more lessons in PC" links to the existing programmatic pages for this postcode
    related = related_block(PC, pc)
    head_seg = swap_text(shell[:mid_start], h, url)            # header, hero and booking form only: the M14 wording is swapped here and nowhere else
    tail = shell[intensive:faq_old] + shell[vids:insight] + related + shell[footer0:uf] + shell[ef_end:]
    tail = tail.replace('<script src="/booking-capture.js?v=20261130"></script>', '<script src="/booking-capture.js?v=20261204"></script>\n<script src="/dsq-app-showcase.js?v=20261206" defer></script>\n'
                        '<script>document.addEventListener("DOMContentLoaded",function(){try{var c=window.DSQBooking&&window.DSQBooking.appCard?window.DSQBooking.appCard():"";document.querySelectorAll("[data-dsq-appcard]").forEach(function(e){e.innerHTML=c})}catch(x){}});</script>', 1)
    return head_seg + mid + tail


def related_block(PC, pc):
    pat = re.compile(rf"(^|-){pc}(-\d+)?\.html$")
    files = sorted(f for f in glob.glob("*.html") if pat.search(f) and not f.startswith("driving-lessons-") and not f.startswith("tools"))
    seen, picks = set(), []
    for f in files:
        key = re.sub(r"-?\d+(\.html)?$", "", re.sub(rf"-{pc}.*$", "", f))
        if key in seen: continue
        seen.add(key); picks.append(f)
        if len(picks) >= 12: break
    if not picks: return ""
    items = ""
    for f in picks:
        t = re.search(r"<title>([^<]*)</title>", open(f, encoding="utf-8", errors="ignore").read(6000))
        title = html.unescape(t.group(1)).replace(" | DriveSQ", "").strip() if t else f
        items += f'<li><a href="/{f}">{esc(title)}</a></li>'
    return (f'<section class="dsq-related" aria-label="More driving lessons in {PC}" style="max-width:1100px;margin:28px auto 8px;padding:0 18px"><h2 style="font-size:1.05rem;margin:0 0 8px">More driving lessons in {PC}</h2>'
            f'<ul style="columns:2;column-gap:24px;margin:0 0 10px;padding-left:18px;font-size:.84rem;line-height:1.7">{items}</ul></section>\n')


def swap_text(s, h, url):
    pc, PC, area = h["slug"], h["pc"], h["area"]
    desc = f"{PC} driving lessons in {area}: the local roads, test-centre pass rates from DVSA data and a free learner app. Manual and automatic £35/hr."
    title = f"Driving Lessons {PC} | {area} | DriveSQ"
    s = re.sub(r"<title>[^<]*</title>", f"<title>{esc(title)}</title>", s, count=1)
    s = re.sub(r'<meta name="description" content="[^"]*"/>', f'<meta name="description" content="{esc(desc)}"/>', s, 1)
    s = re.sub(r'<link rel="canonical" href="[^"]*"/>', f'<link rel="canonical" href="{url}"/>', s, 1)
    s = re.sub(r'<meta property="og:title" content="[^"]*"/>', f'<meta property="og:title" content="{esc(title)} | £35/hr"/>', s, 1)
    s = re.sub(r'<meta property="og:description" content="[^"]*"/>', f'<meta property="og:description" content="{esc(desc)}"/>', s, 1)
    s = re.sub(r'<meta property="og:url" content="[^"]*"/>', f'<meta property="og:url" content="{url}"/>', s, 1)
    # structured data
    m = re.search(r'<script type="application/ld\+json">(.*?)</script>', s, re.S)
    ld = json.loads(m.group(1))
    faqs = list(h["faq"])
    for node in ld["@graph"]:
        if node.get("@type") == "DrivingSchool":
            node["areaServed"] = ["Manchester", "Greater Manchester", area]
        if node.get("@type") == "BreadcrumbList":
            node["itemListElement"][-1] = {"@type": "ListItem", "position": 3, "name": f"Driving Lessons {PC}", "item": url}
        if node.get("@type") == "FAQPage":
            node["mainEntity"] = [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faqs]
    ld["@graph"].append({"@type": "WebPage", "name": title, "url": url, "description": desc, "inLanguage": "en-GB", "isPartOf": {"@type": "WebSite", "url": SITE}, "dateModified": TODAY})
    s = s[:m.start(1)] + json.dumps(ld, ensure_ascii=False, indent=1) + s[m.end(1):]
    # stylesheet + app scripts
    s = s.replace('<link href="https://cdn.jsdelivr.net/npm/bootstrap-icons', '<link href="/postcode-hub.css?v=20261202" rel="stylesheet"/>\n<link href="https://cdn.jsdelivr.net/npm/bootstrap-icons', 1)
    # the M14 text that lives in the hero and booking form
    old_area, old_enc = "Rusholme & Fallowfield", "Rusholme%20&%20Fallowfield"
    s = s.replace(old_enc, quote(area))
    s = s.replace(f"{old_area}</div>", f"{esc(area)}</div>").replace("DriveSQ Rusholme & Fallowfield", f"DriveSQ {esc(area)}")
    s = s.replace("in M14 — Rusholme & Fallowfield. Manual & automatic same price", f"in {PC} — {esc(area)}. Manual &amp; automatic same price")
    s = s.replace('Driving Lessons<br><span class="r">M14</span>', f'Driving Lessons<br><span class="r">{PC}</span>')
    s = s.replace("&rsaquo; Driving Lessons M14</div>", f"&rsaquo; Driving Lessons {PC}</div>")
    s = s.replace("Rusholme & Fallowfield", esc(area))
    s = re.sub(r"\bM14\b", PC, s) if PC != "M14" else s
    return s


def main():
    only = set(a.upper() for a in sys.argv[1:])
    n = 0
    for h in HUBS:
        if only and h["pc"] not in only: continue
        out = build_page(h)
        # the finished page must not still talk about another area
        if h["pc"] != "M14":
            for bad in ("Fallowfield", "Rusholme", "Moss Side"):
                body = re.sub(r"<script[\s\S]*?</script>|<style[\s\S]*?</style>", "", out)
                if bad in body and bad not in " ".join([h["area"], json.dumps(h)]):
                    print("WARNING", h["pc"], "still mentions", bad)
        open(f"driving-lessons-{h['slug']}.html", "w", encoding="utf-8").write(out)
        n += 1
    print("built", n, "pages")


if __name__ == "__main__":
    main()
