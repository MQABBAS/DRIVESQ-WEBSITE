#!/usr/bin/env python3
"""DriveSQ Birmingham: the shared framework for generate_birmingham.py (plan: docs/birmingham-seo-plan.md).
Page shell (the site's design, via the Solihull generators), DVSA data for the Birmingham test centres, the 42 Birmingham
areas (OS Code-Point Open wards and postcodes) and the DriveSQ Portal app section that every Birmingham page carries.
Data: _data/dvsa_centres_brum.json (python3 build_dvsa_centres.py <ods folder> brum) and _data/birmingham_areas.json
(python3 build_birmingham_areas.py <Code-Point Open folder>)."""
import html as H, importlib.util, json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
_s = importlib.util.spec_from_file_location("b2", os.path.join(HERE, "generate_solihull_batch2.py"))
B2 = importlib.util.module_from_spec(_s); _s.loader.exec_module(B2)
I, L, G = B2.I, B2.L, B2.L.G
e, hav, FEE, FEE_EVE, APP_TAG = H.escape, B2.hav, B2.FEE, B2.FEE_EVE, B2.APP_TAG
TODAY = "2026-12-14"
Y = "2025-26"
LAND, HUB = "driving-lessons-birmingham.html", "birmingham.html"
APPSTORE = "https://apps.apple.com/gb/app/id6840467373"
PRICE = {"hr": 35, "single": 40, "block": 350, "nhs": 320, "new": 330}

D = json.load(open(os.path.join(HERE, "_data/dvsa_centres_brum.json"), encoding="utf-8"))
C, NAT = D["centres"], D["national"]
AR = json.load(open(os.path.join(HERE, "_data/birmingham_areas.json"), encoding="utf-8"))
AREAS = {a["slug"]: a for a in AR["areas"]}
CPOS = AR["centres"]
BC = ["kingstanding", "garretts-green", "south-yardley", "kings-heath", "shirley"]          # the five open Birmingham centres
NEAR = ["lichfield", "nuneaton", "redditch", "dudley", "coventry", "featherstone", "wednesbury", "wolverhampton"]
SHORT = {"kingstanding": "Kingstanding", "garretts-green": "Garretts Green", "south-yardley": "South Yardley", "kings-heath": "Kings Heath", "shirley": "Shirley",
         "lichfield": "Lichfield", "nuneaton": "Nuneaton", "redditch": "Redditch", "dudley": "Dudley", "coventry": "Coventry", "featherstone": "Featherstone",
         "wednesbury": "Wednesbury", "wolverhampton": "Wolverhampton"}
NP, NFIRST, NAUTO = NAT["years"][Y]["p"], NAT["first"][Y]["p"], NAT["auto"][Y]["p"]
NM, NF = NAT["years"][Y]["m"], NAT["years"][Y]["f"]
# DVSA DRT112A, theory test (car) by test centre, April 2025 to March 2026
THEORY = {"Birmingham": (78958, 40.6, 39.0, 42.6), "Sutton Coldfield": (23976, 42.6, 40.5, 45.1), "Dudley": (28272, 40.0, 38.1, 42.1),
          "Wolverhampton": (36811, 40.3, 39.0, 41.7), "Great Britain": (2924426, 44.8, 43.0, 47.2)}   # tests, pass %, male %, female %
fmt = lambda v, u="%": "—" if v is None else f"{v:g}{u}"


def cpage(k):
    return f"{k}-driving-test-centre-pass-rate-wait-time.html" if k in BC else None


def clink(k, label=None):
    p = cpage(k); t = e(label or C[k]["name"])
    return f'<a href="{p}">{t}</a>' if p else t


def stat(k):
    c = C[k]; y = c["years"][Y]
    w = [x for x in c.get("waits", []) if x.get("med") is not None]
    w = w[-1] if w else {"mo": "", "med": None, "in7": None}
    a17 = next((a for a in c.get("age", []) if a["age"] == "17"), None)
    return {"k": k, "name": c["name"], "short": SHORT[k], "p": y["p"], "n": y["n"], "m": y["m"], "f": y["f"], "pass": y.get("pass"),
            "first": c["first"][Y]["p"], "auto": c["auto"][Y]["p"], "auto_n": c["auto"][Y]["n"], "med": w["med"], "in7": w.get("in7"),
            "wmo": w["mo"].replace("-", " "), "cancel": c["cancel"], "a17": a17["p"] if a17 else None, "age": c.get("age", []),
            "months": c.get("months", []), "waits": [x for x in c.get("waits", []) if x.get("med") is not None],
            "hist": [(yy, c["years"][yy]["p"], c["years"][yy]["n"]) for yy in sorted(c["years"]) if yy >= "2015-16"]}


S = {k: stat(k) for k in BC + NEAR}
for _s in S.values(): _s["manual"] = round((_s["p"] * _s["n"] - _s["auto"] * _s["auto_n"]) / (_s["n"] - _s["auto_n"]), 1) if _s["n"] and _s["auto_n"] is not None and _s["n"] > _s["auto_n"] else None   # derived: all tests minus automatic tests (DVSA publishes no manual-only rate)
WMO = S["kingstanding"]["wmo"]          # latest waiting-time month in the data (November 2026)
BEST = max(BC, key=lambda k: S[k]["p"])

I.SRC.update({
    "data": ("GOV.UK — car driving test data by test centre (DVSA, DRT122A–F)", "https://www.gov.uk/government/statistical-data-sets/car-driving-test-data-by-test-centre"),
    "waits": ("GOV.UK — driving test availability by test centre (DVSA, DRT122F, to November 2026)", "https://www.gov.uk/government/statistical-data-sets/car-driving-test-data-by-test-centre"),
    "theory": ("GOV.UK — car theory test pass rates by test centre (DVSA, DRT112A)", "https://www.gov.uk/government/statistical-data-sets/car-driving-test-data-by-test-centre"),
    "os": ("OS Code-Point Open — postcodes and wards (Contains OS data © Crown copyright 2026)", "https://www.ordnancesurvey.co.uk/products/code-point-open"),
    "wards": ("Birmingham City Council — wards and councillors", "https://www.birmingham.gov.uk/directory/16/councillors"),
    "motorway": ("GOV.UK — learner drivers allowed on motorways from 4 June 2018", "https://www.gov.uk/government/news/learner-drivers-allowed-on-motorways-from-4-june-2018"),
    "passplus": ("GOV.UK — Pass Plus", "https://www.gov.uk/pass-plus"),
    "find": ("GOV.UK — find driving schools, lessons and instructors", "https://www.gov.uk/find-driving-schools-and-lessons"),
    "prov2": ("GOV.UK — driving licence: the age you can drive (17 for a car)", "https://www.gov.uk/vehicles-can-drive"),
    "app": ("Apple App Store — DriveSQ Portal", APPSTORE),
    "nh_m6": ("National Highways — M6 Junctions 5 to 8 (Spaghetti Junction area)", "https://nationalhighways.co.uk/our-roads/west-midlands/"),
    "bcc_caz": ("Birmingham City Council — Brum Breathes: Clean Air Zone", "https://www.brumbreathes.co.uk/"),
    "pr_bham": ("passrates.uk — Birmingham driving test centres guide", "https://passrates.uk/guide/birmingham-driving-test-centres-pass-rates"),
    "stats19": ("GOV.UK — reported road casualties Great Britain", "https://www.gov.uk/government/collections/road-accidents-and-safety-statistics"),
})


# ───────────────────────── page shell ─────────────────────────
def kpis(items): return B2.kpis(items)
def table(head, rows, note=""): return B2.table(head, rows, note)
def sec(sid, eye, title, sub, inner, alt=False): return L.sec(sid, eye, title, sub, inner, alt)
def cards(items): return L.cards(items)
def chips(items): return L.chips(items)


def hero(eyebrow, a, b, sub, ticks, cta):
    return (eyebrow, f'<span class="w">{a}</span> <span class="w w--red">{b}</span>', sub, ticks,
            [("red", cta[0], cta[1], cta[2]), ("ghost", "#book", "bi-calendar-check-fill", "Book lessons")])


def crumbs(name, f):
    items = [{"@type": "ListItem", "position": 1, "name": "Home", "item": L.SITE + "/"},
             {"@type": "ListItem", "position": 2, "name": "Birmingham", "item": f"{L.SITE}/{LAND}"}]
    if f != LAND: items.append({"@type": "ListItem", "position": 3, "name": name, "item": f"{L.SITE}/{f}"})
    return {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": items}


def faq_html(faqs):
    items = "".join(f'<div class="accordion-item reveal"><h3 class="accordion-header"><button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#bf{i}">{e(q)}</button></h3><div id="bf{i}" class="accordion-collapse collapse" data-bs-parent="#bhamFaq"><div class="accordion-body">{e(a)}</div></div></div>' for i, (q, a) in enumerate(faqs))
    return f'<section id="faq" class="faq" aria-labelledby="faq-title"><div class="container"><div class="text-center mb-5 reveal"><span class="eye">Common questions</span><h2 id="faq-title" class="sec-t">Driving lessons in Birmingham: FAQs</h2></div><div class="row justify-content-center"><div class="col-lg-8"><div class="accordion" id="bhamFaq">{items}</div></div></div></div></section>'


def booking():
    return '<div class="sol-form" id="book">' + G.form("Book driving lessons in Birmingham", "Send your postcode: we confirm an instructor who covers your area before you pay anything. A real person replies, usually within the hour.", G.LESSON_OPTS) + "</div>"


def sources(keys):
    return sec("sources", "Sources", "Where these facts come from", "Checked December 2026. Figures change, so follow the links for the latest.",
               '<ul style="font-size:.88rem">' + "".join(f'<li><a href="{I.SRC[k][1]}" target="_blank" rel="noopener">{e(I.SRC[k][0])}</a></li>' for k in keys) + "</ul>", alt=True)


# ───────────────────────── the DriveSQ Portal app ─────────────────────────
PORTAL_PAGE = "student-portal-birmingham.html"
PORTAL_NFEAT = 20          # features listed on the student-portal page (checked there)
APP_FEATS = [
    ("bi-calendar-week", "Book and track lessons", "See your week and every booked lesson. Tap a free time to request a lesson; it goes straight to your instructor."),
    ("bi-graph-up-arrow", "Progress on 33 topics", "Your instructor rates every syllabus topic, from cockpit drill to box junctions, from Introduced to Independent."),
    ("bi-journal-check", "700+ theory questions", "Practise by topic, then sit 14 timed 50-question mock tests. Your scores are saved."),
    ("bi-speedometer2", "Test readiness checklist", "Six checks, ending with your instructor's Test Ready mark, before you spend money on a test."),
    ("bi-hourglass-split", "Block hours at a glance", "Hours done, booked and left on your block, so you always know where your money is."),
    ("bi-chat-dots", "Message your instructor", "Questions, lesson changes and notes after each lesson, with push notifications. No personal numbers."),
    ("bi-arrow-repeat", "Reschedule in the app", "Ask to move a lesson with a date, time and reason. Free with 24 hours' notice."),
    ("bi-play-btn", "Video lessons", "Bay and parallel parking, roundabouts, hazard perception, show me tell me and a full mock test."),
    ("bi-person-gear", "Rate lessons, change instructor", "Score every lesson, and ask for a different instructor privately if it isn't working."),
    ("bi-clipboard-check", "Test countdown and plan", "Your theory and practical dates, countdowns and a test-day plan."),
    ("bi-trophy", "Achievements and streaks", "Badges, XP levels and streaks that keep you practising."),
    ("bi-wind", "Calm-breathing tool", "A short breathing exercise for nerves before a lesson or your test."),
]
APP_WHY = [("Most schools", "Lessons arranged by text, progress kept in the instructor's head, theory on a separate paid app."),
           ("DriveSQ", f"One free student portal: lessons, hours, {33}-topic progress, theory, videos and messages, linked to your real instructor.")]


def app_btns():
    return (f'<div class="dsqx-ctas mt-4"><a class="dsqx-btn dsqx-btn--red" href="{APPSTORE}" target="_blank" rel="noopener"><i class="bi bi-apple"></i>Download on the App Store</a>'
            '<a class="dsqx-btn dsqx-btn--ghost" href="student.html"><i class="bi bi-globe"></i>Open in your browser</a>'
            f'<a class="dsqx-btn dsqx-btn--ghost" href="{PORTAL_PAGE}"><i class="bi bi-grid"></i>All {PORTAL_NFEAT} portal features</a></div>')


def app_sec(full=False, where="Birmingham"):
    feats = APP_FEATS if full else APP_FEATS[:6]
    why = ('<div class="sol-wrap reveal mt-4"><table class="sol-tbl"><tbody>' + "".join(f"<tr><td><b>{e(a)}</b></td><td>{e(b)}</td></tr>" for a, b in APP_WHY)
           + "</tbody></table></div>")
    return sec("app", "Free with every lesson", f"The DriveSQ Student Portal for {e(where)} learners",
               f"Most Birmingham driving schools give you lessons. DriveSQ also gives you its own student portal, with {PORTAL_NFEAT} features, built and run by DriveSQ: the DriveSQ Portal app on the App Store for iPhone, and in any browser on Android or a laptop. It's free with your lessons.",
               cards(feats) + shots(["student-home", "student-progress-groups", "student-learn", "student-messages"], "Real screens from the app") + why + app_btns(), alt=True)


def app_schema():
    return {"@context": "https://schema.org", "@type": "MobileApplication", "@id": f"{L.SITE}/driving-lesson-app-birmingham.html#app", "name": "DriveSQ Portal",
            "operatingSystem": "iOS; any modern web browser", "applicationCategory": "EducationalApplication", "installUrl": APPSTORE, "url": APPSTORE,
            "offers": {"@type": "Offer", "price": "0", "priceCurrency": "GBP", "description": "Free with DriveSQ driving lessons"},
            "featureList": [t for _, t, _ in APP_FEATS], "screenshot": [f"{L.SITE}/img/portal/{k}.webp" for k in SHOTS if k.startswith("student")], "publisher": {"@id": f"{L.SITE}/#school"}}


SAMEAS = [APPSTORE, "https://www.instagram.com/drive_sq_academy", "https://g.page/r/Cf5Ww977kUeEEBM/review"]


def service_schema(f, where):
    """Every local page says what is offered where, and who by: the Birmingham school entity on the landing page."""
    return {"@context": "https://schema.org", "@type": "Service", "@id": f"{L.SITE}/{f}#service", "serviceType": "Driving lessons", "url": f"{L.SITE}/{f}",
            "provider": {"@id": f"{L.SITE}/{LAND}#school"}, "areaServed": {"@type": "Place", "name": where if where == "Birmingham" else f"{where}, Birmingham"},
            "offers": {"@type": "Offer", "price": "35", "priceCurrency": "GBP", "description": "Per hour, lessons of 2 hours or more; manual or automatic"}}


def biz_schema(f):
    places = ["Birmingham"] + [a["name"] for a in AR["areas"]]
    return {"@context": "https://schema.org", "@type": "DrivingSchool", "@id": f"{L.SITE}/{LAND}#school", "name": "DriveSQ — Driving Lessons in Birmingham",
            "url": f"{L.SITE}/{f}", "telephone": "+44 7352 932003", "priceRange": "£35–£350",
            "parentOrganization": {"@id": f"{L.SITE}/#school"}, "sameAs": SAMEAS,
            "areaServed": [{"@type": "City", "name": "Birmingham"}] + [{"@type": "Place", "name": p} for p in places[1:]],
            "potentialAction": {"@type": "ReserveAction", "name": "Book driving lessons", "target": {"@type": "EntryPoint", "urlTemplate": f"{L.SITE}/{f}#book"}},
            "makesOffer": [{"@type": "Offer", "name": "Driving lesson (2 hours or more), per hour", "price": "35", "priceCurrency": "GBP"},
                           {"@type": "Offer", "name": "Single 1-hour driving lesson", "price": "40", "priceCurrency": "GBP"},
                           {"@type": "Offer", "name": "10-hour block", "price": "350", "priceCurrency": "GBP"},
                           {"@type": "Offer", "name": "10-hour block for NHS staff and students", "price": "320", "priceCurrency": "GBP"},
                           {"@type": "Offer", "name": "New learner offer: first 10 hours", "price": "330", "priceCurrency": "GBP", "description": G.OFFER_TERMS},
                           {"@type": "Offer", "name": "DriveSQ Portal app", "price": "0", "priceCurrency": "GBP", "itemOffered": {"@id": f"{L.SITE}/driving-lesson-app-birmingham.html#app"}}]}


def price_cards():
    return cards([("bi-cash-coin", f"£{PRICE['hr']} an hour", f"Manual or automatic, the same price, for lessons of 2 hours or more (£{PRICE['single']} for a single hour)."),
                  ("bi-box-seam", f"10 hours £{PRICE['block']}", f"Block booking. New DriveSQ learners pay £{PRICE['new']} for their first 10 hours."),
                  ("bi-heart-pulse", f"£{PRICE['nhs']} for NHS & students", "10 hours for NHS staff and students (can't be combined with the new learner offer)."),
                  ("bi-phone", "Free DriveSQ Portal app", "Lessons, progress, 700+ theory questions and 14 mock tests. On the App Store and in your browser.")])


PAGES, INDEX = {}, []     # filename -> html; (filename, label, group) for the hub


def more(f, pick):
    items = [(x, t) for x, t in pick if x != f][:24] + [(LAND, "Driving lessons in Birmingham"), (HUB, "Every Birmingham page")]
    return sec("more", "Keep reading", "More for Birmingham learners", "", chips(items), alt=True)


# ───────────────────────── App Store card (same design as dsq-store-card.js / dsq-app-promo.js, but in the HTML so search engines see it) ─────────────────────────
APPLE_SVG = '<svg viewBox="0 0 384 512" aria-hidden="true"><path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z"/></svg>'
STORE_CSS = ('<style>.bsc{position:relative;display:flex;align-items:center;gap:14px;padding:16px;margin:0 auto;max-width:940px;border-radius:16px;color:#f3f3f3;'
             'background:linear-gradient(135deg,#0d0d0d,#1c0b0c);border:1px solid rgba(245,197,24,.4);box-shadow:0 8px 26px rgba(0,0,0,.35)}'
             '.bsc img{width:58px;height:58px;border-radius:13px;flex:none;box-shadow:0 0 0 1px rgba(255,255,255,.14)}.bsc .tx{flex:1;min-width:0;line-height:1.35}'
             '.bsc .tx b{display:block;font-size:1.02rem;color:#fff}.bsc .tx span{display:block;font-size:.84rem;color:#c9c9c9;margin:2px 0 10px}'
             '.bsc .bt{display:flex;flex-wrap:wrap;gap:8px;align-items:center}'
             '.bsc a.bdg{display:inline-flex;align-items:center;gap:9px;background:#000;color:#fff!important;text-decoration:none;border:1px solid #a6a6a6;border-radius:10px;padding:6px 14px 6px 11px}'
             '.bsc a.bdg svg{width:24px;height:24px;flex:none;fill:#fff}.bsc a.bdg i{display:block;font-style:normal;line-height:1.05;text-align:left}'
             '.bsc a.bdg small{display:block;font-size:.58rem;letter-spacing:.2px}.bsc a.bdg strong{display:block;font-size:1.12rem;font-weight:600;font-family:-apple-system,"SF Pro Display","Helvetica Neue",Arial,sans-serif}'
             '.bsc a.alt{color:#f3f3f3!important;font-size:.84rem;font-weight:600;text-decoration:none;border:1px solid rgba(255,255,255,.28);border-radius:10px;padding:9px 13px}'
             '.bsc a.alt:hover{border-color:#F5C518}@media(max-width:420px){.bsc{align-items:flex-start;padding:13px;gap:11px}.bsc img{width:46px;height:46px;border-radius:11px}}</style>')


def store_card(where="Birmingham"):
    return ('<section class="sol-sec" aria-label="DriveSQ Portal app on the App Store" style="padding:22px 16px">' + STORE_CSS +
            f'<div class="bsc reveal"><img src="icon-192.png" alt="DriveSQ Portal app icon" width="58" height="58" loading="lazy"><div class="tx"><b>Get the free DriveSQ Portal app</b>'
            f'<span>For DriveSQ learners in {e(where)}: lessons, {PORTAL_NFEAT} portal features, 700+ theory questions and messages with your instructor. On Android, open the Portal in your browser.</span>'
            f'<div class="bt"><a class="bdg" href="{APPSTORE}" target="_blank" rel="noopener" aria-label="Download DriveSQ Portal on the App Store">{APPLE_SVG}<i><small>Download on the</small><strong>App Store</strong></i></a>'
            f'<a class="alt" href="{PORTAL_PAGE}">See all {PORTAL_NFEAT} features</a></div></div></div></section>')


# ───────────────────────── real screenshots and pass photos ─────────────────────────
# Screenshots: the live portal. Any learner's name, phone, email, address or location is cropped, blurred or left out.
SHOTS = {
    "student-welcome": ("The DriveSQ Student Portal sign-in screen: track every lesson, practise theory and message your instructor", "Sign in on any device"),
    "student-home": ("Student Portal home screen with the driving tip of the day, hours done and remaining, topics mastered, streak, XP and test countdowns", "Home: hours, streak, XP"),
    "student-progress": ("Student Portal progress screen showing overall competency and lesson hours against the target", "Overall progress"),
    "student-progress-groups": ("Student Portal progress breakdown for the five syllabus groups", "Progress by group"),
    "student-learn": ("Student Portal Learn screen: 33 practical topics, theory reading, test-day guide and tools", "Learn: 33 topics"),
    "student-learn-topics": ("Student Portal syllabus groups: routines, junctions, manoeuvres, independent driving, theory", "The syllabus"),
    "student-weekly-guide": ("Student Portal weekly guide on parking and manoeuvres with a practice task", "Weekly guide"),
    "student-messages": ("Student Portal messages screen for chatting with your instructor", "Message your instructor"),
    "student-rate-instructor": ("Student Portal screen to rate your instructor out of five and leave feedback", "Rate your instructor"),
    "instructor-dashboard": ("DriveSQ Instructor Portal dashboard: hours today, tomorrow and this week, roster and referrals", "Instructor dashboard"),
    "instructor-diary": ("DriveSQ Instructor Portal weekly diary with week, day and month views (pupil names blurred)", "Diary: week, day, month"),
    "instructor-test-routes": ("DriveSQ Instructor Portal test-route library for Greater Manchester test centres, with instructor tips", "Test-route library"),
    "instructor-theme": ("DriveSQ Instructor Portal with night, day and auto themes", "Night, day or auto"),
}


def shots(keys, title=None):
    items = "".join(f'<figure style="flex:0 0 200px;margin:0;scroll-snap-align:start"><img src="img/portal/{k}.webp" width="480" height="982" alt="{e(SHOTS[k][0])}" loading="lazy" decoding="async" '
                    f'style="width:200px;height:auto;border-radius:18px;border:1px solid rgba(0,0,0,.12);box-shadow:0 6px 18px rgba(0,0,0,.12)"><figcaption class="sol-note mt-2" style="text-align:center">{e(SHOTS[k][1])}</figcaption></figure>' for k in keys)
    return (f'<h3 class="h6 mt-4" style="font-family:Oswald,sans-serif">{e(title)}</h3>' if title else "") + \
        f'<div class="reveal" style="display:flex;gap:16px;overflow-x:auto;scroll-snap-type:x mandatory;padding:8px 2px 12px;-webkit-overflow-scrolling:touch">{items}</div>'


PASSES = [("drivesq-pass-01-red-suv", 1050, 1400, "A learner holding a driving test pass certificate beside a red DriveSQ car with the roof sign"),
          ("drivesq-pass-02-black-volvo", 1050, 1400, "A smiling learner holding a pass certificate in front of a black DriveSQ hatchback"),
          ("drivesq-pass-04-silver-clio", 1050, 1400, "A learner holding a pass certificate next to a silver DriveSQ Renault Clio"),
          ("drivesq-pass-06-white-hyundai", 1400, 1120, "A learner holding a pass certificate beside a white DriveSQ Hyundai with DriveSQ door livery"),
          ("drivesq-pass-03-blue-auris", 601, 1400, "A learner holding a driving test pass certificate behind a blue DriveSQ Toyota Auris"),
          ("drivesq-pass-05-silver-clio-sunny", 1050, 1400, "A learner holding a pass certificate behind a silver DriveSQ Renault Clio on a sunny day"),
          ("drivesq-pass-08-black-audi", 1050, 1400, "A learner holding a pass certificate beside a black DriveSQ Audi"),
          ("drivesq-pass-07-blue-auris-2", 1050, 1400, "A learner with a pass certificate beside a blue DriveSQ Toyota Auris")]


def passes_sec(n=4, start=0, alt=False, where="Birmingham"):
    pick = [PASSES[(start + i) % len(PASSES)] for i in range(n)]
    imgs = "".join(f'<figure style="margin:0"><img src="img/passes/{f}-sm.webp" width="{w}" height="{h}" alt="{e(a)}" loading="lazy" decoding="async" style="width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:14px"></figure>' for f, w, h, a in pick)
    return sec("passes", "Real DriveSQ passes", "DriveSQ learners who passed",
               f"Real DriveSQ learners with their pass certificates, photographed by their instructors in Greater Manchester, where DriveSQ started. {e(where)} pass photos go here as our Birmingham learners pass.",
               f'<div class="reveal" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:12px">{imgs}</div>', alt=alt)


# ───────────────────────── your money is protected (from terms.html) ─────────────────────────
def protect_sec(place="Birmingham"):
    """Plain-English summary of DriveSQ's own published terms (terms.html, sections 3-5). Nothing here goes beyond them."""
    c = cards([("bi-arrow-counterclockwise", "Unused hours refunded", "Stop part-way through a block and the hours you haven't used come back to you. Hours already taken are counted at £35 each."),
               ("bi-shield-check", "14-day cooling-off", "Change your mind within 14 days of buying a package and get a full refund, as long as no lessons have been taken."),
               ("bi-geo-alt", "No instructor, no charge", f"If we can't give you a suitable instructor in {e(place)}, you get a full refund of unused lesson time."),
               ("bi-calendar2-week", "Free to move a lesson", "Move or cancel with more than 24 hours' notice and there's no charge. Block hours last 12 months.")])
    t = table(["Example", "Refund"], [("10-hour block (£330), no lessons taken, within 14 days", "£330"), ("10-hour block (£330), 4 hours taken", "£330 − 4 × £35 = £190"), ("10-hour block (£330), 10 hours taken", "Nothing left to refund")],
              'Worked examples from our <a href="terms.html#s4">terms and conditions</a>. Refunds go back to the card or account you paid from within 10 working days. Test fees paid to DVSA are not ours to refund.')
    return sec("protect", "Your money", f"Your money is protected in {e(place)}", "Pay for a block knowing exactly what happens if your plans change. This is a summary of our published terms, not a sales promise.", c + t, alt=True)


def local_faqs(place, centre=None, road=None):
    """FAQs learners ask every Birmingham school (anxiety, switching schools, first lesson, routes, refunds), answered for this place."""
    q = [(f"I'm a nervous learner. Can you help me in {place}?", f"Yes. Say so in the form and your instructor starts on quiet roads near {place}" + (f", and only moves to busier roads like {road} when you're ready." if road else ", and only moves to busier roads when you're ready.") + " You can see each lesson's topics in the app, so nothing comes as a surprise."),
         ("I had a bad experience with another driving school. Can I switch?", "Yes. Tell us how many hours you've had and whether a test is booked. Your first lesson starts from where you are, not from scratch, and you only pay for lessons you take."),
         (f"What happens on my first driving lesson in {place}?", "Your instructor checks your provisional licence and that you can read a number plate from 20 metres, then starts on quiet roads: controls, moving off, stopping and steering. You leave with a plan for the next lessons in the app.")]
    if centre:
        s = S[centre]
        q.append((f"Will my instructor show me the {s['short']} test routes?", f"DVSA doesn't publish test routes, so no school has the real ones. Your instructor practises on the roads around {s['name']}, where every test starts and finishes; our road guide lists every named road within a mile."))
    q.append(("What if I stop part-way through a block of lessons?", "Unused hours are refunded, with hours already taken counted at £35 each: 4 hours used from a £330 block means £190 back. Full refund within 14 days if no lessons have been taken."))
    return q


# ───────────────────────── lighter pages: shared CSS/JS as cached files ─────────────────────────
ASSETS = {}
def externalise(h, min_len=3000):
    """Move the large inline <style>/<script> blocks every page repeats into content-hashed files, so each page is ~70% smaller and the code is cached once."""
    import hashlib
    def rep(m):
        tag, attrs, body = m.group(1), m.group(2), m.group(3)
        if len(body) < min_len or "ld+json" in attrs or "src=" in attrs: return m.group(0)
        ext = "css" if tag == "style" else "js"
        name = f"assets/dsq/{hashlib.sha1(body.encode()).hexdigest()[:12]}.{ext}"
        ASSETS[name] = body
        if tag == "style": return f'<link rel="stylesheet"{attrs} href="{name}">'
        return f'<script{attrs} src="{name}"></script>'
    return re.sub(r"<(style|script)([^>]*)>([\s\S]*?)</\1>", rep, h)


def page(f, crumb, title, desc, kw, hb, secs, faqs, src, pick=(), app=True, extra=(), group="Guides", label=None, protect=None):
    assert len(H.unescape(title)) <= 60, (f, len(title), title)
    assert 70 <= len(desc) <= 160, (f, len(desc), desc)
    assert f not in PAGES, f
    eyebrow, h1, sub, ticks, ctas = hb
    secs = list(secs); secs.insert(1 if secs else 0, store_card())
    body = secs + ([protect_sec(protect)] if protect else []) + ([app_sec()] if app else []) + [more(f, pick), sources(src), faq_html(faqs), booking()]
    if protect and not any(x.get("@type") == "DrivingSchool" for x in extra): extra = list(extra) + [service_schema(f, protect)]
    h = L.page(f, title, desc, kw, [L.faq_schema(faqs), crumbs(crumb, f)] + list(extra), L.hero(eyebrow, h1, sub, ticks, ctas), body)
    h = h.replace("Driving lessons in Solihull and Greater Manchester.", "Driving lessons in Birmingham, Solihull and Greater Manchester.").replace("Driving lessons in Solihull", "Driving lessons in Birmingham")
    if 'name="apple-itunes-app"' not in h: h = h.replace("</head>", APP_TAG + "</head>", 1)
    PAGES[f] = externalise(h); INDEX.append((f, label or crumb, group))
    return f


# ───────────────────────── data helpers ─────────────────────────
def centre_rows(keys, dist=None):
    rows = []
    for k in keys:
        s = S[k]
        r = [clink(k)] + ([f"{dist[k]} mi"] if dist else []) + [fmt(s["p"]), fmt(s["first"]), fmt(s["auto"]), fmt(s["med"], " wks")]
        rows.append(r)
    return rows


def centres_table(keys=BC, dist=None, note=None):
    head = ["Test centre"] + (["Distance"] if dist else []) + [f"Pass rate {Y}", "First attempt", "Automatic", f"Median wait ({WMO})"]
    return table(head, centre_rows(keys, dist), note or f"Source: DVSA via GOV.UK, April 2025 to March 2026; waits {WMO}. Great Britain: {fmt(NP)} overall, {fmt(NFIRST)} first attempt, {fmt(NAUTO)} automatic.")


def nearest(slug, n=3):
    a = AREAS[slug]; return sorted(BC, key=lambda k: a["centres"][k])[:n]


def neighbours(slug, n=6):
    a = AREAS[slug]; return sorted((x for x in AREAS if x != slug), key=lambda x: hav(a["lat"], a["lon"], AREAS[x]["lat"], AREAS[x]["lon"]))[:n]


def area_page(slug): return f"driving-lessons-{slug}.html"
