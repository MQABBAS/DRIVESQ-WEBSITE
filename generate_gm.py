#!/usr/bin/env python3
"""Greater Manchester: DVSA data pages for each test centre, region-wide data pages and the GOV.UK guides.
Data: _data/dvsa_centres_gm.json (DVSA DRT122A-F via GOV.UK). Same page format as the Birmingham pages.
Run:  python3 generate_gm.py     (writes the pages, adds them to sitemap-1.xml and links them from existing Manchester pages)"""
import calendar
from generate_birmingham_base import *          # noqa: F401,F403
import generate_birmingham_base as BB
import generate_birmingham_guides as GD

GM = "Greater Manchester"
GLAND, GHUB = "driving-lessons-manchester.html", "greater-manchester-driving-test-centres-compared.html"
DG = json.load(open(os.path.join(HERE, "_data/dvsa_centres_gm.json"), encoding="utf-8"))
GCEN, GNAT = DG["centres"], DG["national"]
GC = ["cheetham-hill", "west-didsbury", "sale", "bredbury", "bury", "bolton", "atherton", "rochdale", "chadderton"]     # the nine open centres in Greater Manchester
GSHORT = {"cheetham-hill": "Cheetham Hill", "west-didsbury": "West Didsbury", "sale": "Sale", "bredbury": "Bredbury", "bury": "Bury", "bolton": "Bolton",
          "atherton": "Atherton", "rochdale": "Rochdale", "chadderton": "Chadderton"}
BORO = {"cheetham-hill": "north Manchester", "west-didsbury": "south Manchester", "sale": "Trafford", "bredbury": "Stockport", "bury": "Bury", "bolton": "Bolton",
        "atherton": "Wigan borough", "rochdale": "Rochdale", "chadderton": "Oldham"}
# existing DriveSQ pages about each centre (only those that exist are linked)
OLD = {"cheetham-hill": ["cheetham-hill-driving-test-routes-guide.html", "cheetham-hill-mock-driving-test.html", "cheetham-hill-common-driving-test-faults.html"],
       "west-didsbury": ["west-didsbury-driving-test-routes-guide.html", "west-didsbury-mock-driving-test.html", "west-didsbury-common-driving-test-faults.html"],
       "sale": ["sale-driving-test-routes-guide.html", "sale-mock-driving-test.html", "sale-common-driving-test-faults.html"],
       "bredbury": ["bredbury-driving-test-routes-guide.html", "bredbury-mock-driving-test-stockport.html", "bredbury-test-common-faults-stockport.html"],
       "bury": ["bury-driving-test-routes-guide.html", "driving-lessons-bury.html"], "rochdale": ["rochdale-driving-test-routes-guide.html", "driving-lessons-rochdale.html"],
       "chadderton": ["oldham-driving-test-routes-guide.html", "driving-lessons-oldham.html"], "atherton": ["driving-lessons-wigan.html", "driving-lessons-leigh.html"],
       "bolton": ["driving-lessons-bolton.html", "bolton-vs-nearby-driving-test-centres.html"]}
I.SRC.update({"gwaits": ("GOV.UK — driving test availability by test centre (DVSA, DRT122F)", "https://www.gov.uk/government/statistical-data-sets/car-driving-test-data-by-test-centre"),
              "gchange": ("GOV.UK — change your driving test appointment", "https://www.gov.uk/change-driving-test"),
              "gexp": ("GOV.UK — claim expenses if DVSA cancelled your driving test", "https://www.gov.uk/government/publications/application-for-refunding-out-of-pocket-expenses"),
              "gfind": ("GOV.UK — find your nearest driving test centre", "https://www.gov.uk/find-driving-test-centre")})


def gstat(k):
    c = GCEN[k]; y = c["years"][Y]; w = [x for x in c["waits"] if x.get("med") is not None]; a = c["auto"][Y]
    s = {"k": k, "name": c["name"], "short": GSHORT[k], "p": y["p"], "n": y["n"], "m": y["m"], "f": y["f"], "first": c["first"][Y]["p"], "first_n": c["first"][Y]["n"], "zero": c["first"][Y].get("zero"),
         "auto": a["p"], "auto_n": a["n"], "med": w[-1]["med"], "wmo": w[-1]["mo"].replace("-", " "), "waits": w, "cancel": c["cancel"], "age": c["age"], "months": c["months"],
         "hist": [(yy, c["years"][yy]["p"], c["years"][yy]["n"]) for yy in sorted(c["years"]) if yy >= "2015-16"]}
    s["manual"] = round((y["pass"] - a["n"] * a["p"] / 100) / (y["n"] - a["n"]), 3) * 100 if y["n"] > a["n"] else None
    s["manual"] = round(s["manual"], 1) if s["manual"] is not None else None
    s["retake"] = round(100 * (y["pass"] - s["first_n"] * s["first"] / 100) / (y["n"] - s["first_n"]), 1) if y["n"] > s["first_n"] else None
    return s


SG = {k: gstat(k) for k in GC}
WMO = SG["sale"]["wmo"]
NP, NFIRST, NAUTO = GNAT["years"][Y]["p"], GNAT["first"][Y]["p"], GNAT["auto"][Y]["p"]
TOT = sum(SG[k]["n"] for k in GC); GMP = round(100 * sum(GCEN[k]["years"][Y]["pass"] for k in GC) / TOT, 1)
BEST, WORST = max(GC, key=lambda k: SG[k]["p"]), min(GC, key=lambda k: SG[k]["p"])
QUICK, SLOW = min(GC, key=lambda k: SG[k]["med"]), max(GC, key=lambda k: SG[k]["med"])


def gcpage(k): return f"{k}-driving-test-centre-pass-rate-wait-time.html"
def glink(k, label=None): return f'<a href="{gcpage(k)}">{e(label or SG[k]["name"])}</a>'
def exist(fs): return [f for f in fs if os.path.exists(os.path.join(HERE, f))]
def nice(f): return re.sub(r"\.html$", "", f).replace("-", " ").capitalize()


TOPICS = [(GHUB, "All 9 test centres compared"), ("driving-test-waiting-times-greater-manchester.html", "Driving test waiting times"), ("first-time-pass-rate-greater-manchester.html", "First-time pass rates"),
          ("driving-test-pass-rate-by-age-greater-manchester.html", "Pass rate by age"), ("male-vs-female-driving-test-pass-rate-greater-manchester.html", "Men's and women's pass rates"),
          ("best-month-to-take-driving-test-greater-manchester.html", "Best month to take your test"), ("driving-test-cancelled-greater-manchester.html", "Cancelled tests"),
          ("automatic-or-manual-manchester.html", "Automatic or manual?"), ("reasons-for-failing-driving-test-manchester.html", "Why people fail"), ("driving-test-manoeuvres-manchester.html", "Test manoeuvres"),
          ("private-practice-learner-driver-manchester.html", "Practising with family"), ("show-me-tell-me-questions-manchester.html", "Show me, tell me questions")]
CENTRE_CHIPS = [(gcpage(k), f"{GSHORT[k]} test centre") for k in GC]
GPAGES = {}


def compare_table(cur=None):
    rows = [((f"<b>{e(SG[k]['short'])}</b>" if k == cur else glink(k, SG[k]["short"])), BORO[k].capitalize() if BORO[k][0].islower() else BORO[k], fmt(SG[k]["p"]), fmt(SG[k]["first"]), fmt(SG[k]["manual"]), fmt(SG[k]["auto"]), fmt(SG[k]["med"], " wks"), f"{SG[k]['n']:,}")
            for k in sorted(GC, key=lambda k: -SG[k]["p"])]
    rows.append(("<b>Great Britain</b>", "", fmt(NP), fmt(NFIRST), "", fmt(NAUTO), "", ""))
    return table(["Test centre", "Area", f"Pass rate {Y}", "First attempt", "Manual", "Automatic", f"Median wait ({WMO})", "Tests"], rows,
                 "Source: DVSA via GOV.UK (DRT122A-F), April 2025 to March 2026. Manual rates are worked out as all tests minus automatic tests.")


def gpage(f, crumb, title, desc, kw, hb, secs, faqs, src, pick=(), app=True, **_):
    assert len(H.unescape(title)) <= 60, (f, len(title), title)
    assert 70 <= len(desc) <= 160, (f, len(desc), desc)
    assert f not in GPAGES and (not os.path.exists(os.path.join(HERE, f)) or 'id="gmFaq"' in open(os.path.join(HERE, f), encoding="utf-8").read()), f   # never overwrite a page this script didn't write
    eyebrow, h1, sub, ticks, ctas = hb
    secs = list(secs); secs.insert(1 if secs else 0, store_card(GM))
    more_ = sec("more", "Keep reading", "More for Greater Manchester learners", "", chips([(x, t) for x, t in list(pick) + TOPICS + CENTRE_CHIPS if x != f][:30] + [(GLAND, "Driving lessons in Manchester"), ("areas.html", "All areas we cover")]), alt=True)
    book = '<div class="sol-form" id="book">' + G.form("Book driving lessons in Greater Manchester", "Send your postcode: we confirm an instructor who covers your area before you pay anything. A real person replies, usually within the hour.", G.LESSON_OPTS) + "</div>"
    body = secs + [protect_sec(GM)] + ([app_sec(where=GM).replace("Most Birmingham driving schools give", "Most driving schools give")] if app else []) + [more_, sources(src),
                   faq_html(faqs).replace("Driving lessons in Birmingham: FAQs", "Greater Manchester learners: FAQs").replace("bhamFaq", "gmFaq"), book]
    crumb_s = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "Home", "item": L.SITE + "/"}, {"@type": "ListItem", "position": 2, "name": "Manchester", "item": f"{L.SITE}/{GLAND}"},
        {"@type": "ListItem", "position": 3, "name": crumb, "item": f"{L.SITE}/{f}"}]}
    svc = {"@context": "https://schema.org", "@type": "Service", "@id": f"{L.SITE}/{f}#service", "serviceType": "Driving lessons", "url": f"{L.SITE}/{f}", "provider": {"@id": f"{L.SITE}/#school"},
           "areaServed": {"@type": "AdministrativeArea", "name": GM}, "offers": {"@type": "Offer", "price": "35", "priceCurrency": "GBP", "description": "Per hour, lessons of 2 hours or more; manual or automatic"}}
    h = L.page(f, title, desc, kw, [L.faq_schema(faqs), crumb_s, svc], L.hero(eyebrow, h1, sub, ticks, ctas), body)
    h = h.replace("Driving lessons in Solihull and Greater Manchester.", "Driving lessons in Greater Manchester, Birmingham and Solihull.").replace("Driving lessons in Solihull", "Driving lessons in Greater Manchester")
    if 'name="apple-itunes-app"' not in h: h = h.replace("</head>", APP_TAG + "</head>", 1)
    GPAGES[f] = externalise(h); return f


def sw(x):
    """Birmingham wording -> Manchester, for the shared guide text"""
    if isinstance(x, str): return x.replace("-birmingham.html", "-manchester.html").replace("Birmingham", "Manchester").replace("birmingham", "manchester")
    if isinstance(x, (list, tuple)): return type(x)(sw(i) for i in x)
    return x


def guide_page(f, crumb, title, desc, kw, hb, secs, faqs, src, pick=(), **k):
    f = sw(f)
    if f == "show-me-tell-me-questions-manchester.html": return        # already on the site
    return gpage(f, crumb, sw(title), sw(desc), sw(kw), sw(hb), sw(secs), sw(faqs), src, pick)


# ───────────────────────── one page per test centre ─────────────────────────
def centre(k):
    s = SG[k]; n = s["short"]; rank = sorted(GC, key=lambda x: -SG[x]["p"]).index(k) + 1
    hist = table(["Year", n, "Great Britain", "Tests taken"], [(yy, fmt(p), fmt(GNAT["years"][yy]["p"]) if yy in GNAT["years"] else "—", f"{t:,}") for yy, p, t in reversed(s["hist"])], "Source: DVSA DRT122A. Years run April to March.")
    ages = table(["Age", "Pass rate", "Tests"], [(a["age"], fmt(a["p"]), f"{a['n']:,}") for a in s["age"] if a.get("n")], f"Source: DVSA DRT122D, {Y}.")
    months = table(["Month", "Pass rate", "Tests"], [(m["mo"], fmt(m["p"]), f"{m['n']:,}") for m in s["months"]], f"Source: DVSA DRT122A, {Y}.")
    waits = table(["Month", "Median wait"], [(w["mo"].replace("-", " "), fmt(w["med"], " weeks")) for w in s["waits"][-8:]], "Source: DVSA DRT122F, median waiting time in weeks.")
    c = s["cancel"]; bm = max((m for m in s["months"] if m["n"] >= 100), key=lambda m: m["p"]); wm = min((m for m in s["months"] if m["n"] >= 100), key=lambda m: m["p"])
    intro = (f"<p>{e(s['name'])} is the DVSA car test centre for {BORO[k]}. In {Y} it held {s['n']:,} tests and {fmt(s['p'])} were passes, "
             f"{'above' if s['p'] > NP else 'below'} the Great Britain figure of {fmt(NP)}. That puts it {rank}{'st' if rank == 1 else 'nd' if rank == 2 else 'rd' if rank == 3 else 'th'} of the nine Greater Manchester centres. "
             f"First attempts passed at {fmt(s['first'])}; the median wait was {fmt(s['med'], ' weeks')} in {s['wmo']}.</p>")
    old = exist(OLD.get(k, []))
    secs = [kpis([(fmt(s["p"]), f"pass rate {Y}"), (fmt(s["first"]), "first-attempt pass rate"), (fmt(s["med"], " wks"), f"median wait ({s['wmo']})"), (f"{s['n']:,}", "tests in the year")]),
            sec("summary", n, f"{e(n)} driving test centre in numbers", BORO[k].capitalize() if BORO[k][0].islower() else BORO[k], intro + cards([
                ("bi-gender-ambiguous", "Men and women", f"Men {fmt(s['m'])}, women {fmt(s['f'])}."), ("bi-gear", "Manual and automatic", f"Manual about {fmt(s['manual'])}, automatic {fmt(s['auto'])}. {round(100 * s['auto_n'] / s['n'])}% of tests were in automatics."),
                ("bi-1-circle", "First attempts and retakes", f"First attempts {fmt(s['first'])}; later attempts about {fmt(s['retake'])} (worked out from DVSA totals)." + (f" {s['zero']:,} first-time passes had zero faults." if s["zero"] else "")),
                ("bi-calendar3", "Best and worst month", f"Highest: {bm['mo']} ({fmt(bm['p'])}). Lowest: {wm['mo']} ({fmt(wm['p'])}).")])),
            sec("history", "Trend", f"{e(n)} pass rate, year by year", "", hist, alt=True),
            sec("waits", "Waiting times", f"How long is the wait at {e(n)}?", "", waits + f'<p class="sol-note">Compare all nine centres on the <a href="driving-test-waiting-times-greater-manchester.html">Greater Manchester waiting times page</a>.</p>'),
            sec("ages", "By age", f"{e(n)} pass rate by age", "", ages, alt=True),
            sec("months", "By month", f"{e(n)} pass rate by month", "", months),
            sec("cancel", "Cancellations", f"Tests DVSA cancelled at {e(n)}", "", table(["Reason", "Tests cancelled"], [("Examiner unavailable", f"{c['leave']:,}"), ("Weather", f"{c['weather']:,}"), ("Car / medical / other", f"{c['medical']:,}"), ("<b>Total</b>", f"<b>{c['total']:,}</b>")],
                f"Source: DVSA DRT122B, {Y}. If DVSA cancels your test you get a new date free of charge."), alt=True),
            sec("compare", "Compared", f"{e(n)} against the other Greater Manchester centres", "", compare_table(k)),
            sec("local", "Lessons", f"Driving lessons for a {e(n)} test", "", "<p>DriveSQ lessons are £35 an hour for 2 hours or more, manual or automatic, with a mock test on the roads around the centre before your test day. "
                "DVSA does not publish test routes, so no school has the real ones; your instructor practises the roads every test there has to use.</p>" + chips([(f, nice(f)) for f in old] + [(GHUB, "All 9 centres compared")]), alt=True)]
    faqs = [(f"What is the pass rate at {n} driving test centre?", f"{fmt(s['p'])} in {Y} ({s['n']:,} tests), against {fmt(NP)} for Great Britain."),
            (f"How long is the waiting time at {n}?", f"The median wait was {fmt(s['med'], ' weeks')} in {s['wmo']} (DVSA DRT122F). It changes every month."),
            (f"What is the first-time pass rate at {n}?", f"{fmt(s['first'])} in {Y}, against {fmt(NFIRST)} for Great Britain."),
            (f"Is it easier to pass in an automatic at {n}?", f"The automatic pass rate was {fmt(s['auto'])}, against about {fmt(s['manual'])} for manual tests."),
            (f"Is {n} the easiest test centre in Greater Manchester?", f"{SG[BEST]['short']} had the highest pass rate in {Y} at {fmt(SG[BEST]['p'])}; {n} was {rank} of 9. Pass rates reflect who takes tests there as much as the roads."),
            (f"Do you teach learners taking their test at {n}?", "Send your postcode in the form. We confirm an instructor who covers your area before you pay.")]
    gpage(gcpage(k), f"{n} test centre", f"{n} Driving Test Centre: Pass Rate & Wait Times"[:60] if len(f"{n} Driving Test Centre: Pass Rate & Wait Times") <= 60 else f"{n} Test Centre: Pass Rate & Wait Times",
          f"{n} driving test centre: {fmt(s['p'])} pass rate in {Y}, {fmt(s['first'])} first time, median wait {fmt(s['med'], ' weeks')}. DVSA data by age, month and gearbox.",
          f"{n.lower()} driving test centre, {n.lower()} test centre pass rate, {n.lower()} driving test waiting times, {n.lower()} driving test pass rate, driving test {n.lower()}",
          hero(f"{GM} · DVSA data", n, "test centre.", f"{fmt(s['p'])} pass rate · {fmt(s['med'], ' week')} median wait", [("bi-bar-chart", fmt(s["p"]) + " pass rate"), ("bi-hourglass-split", fmt(s["med"], " wk wait")), ("bi-1-circle", fmt(s["first"]) + " first time")], ("#summary", "bi-bar-chart", "The data")),
          secs, faqs, ["data", "gwaits", "gfind", "app"])


# ───────────────────────── region-wide data pages ─────────────────────────
def compared():
    secs = [kpis([(fmt(GMP), f"all 9 centres combined, {Y}"), (fmt(SG[BEST]["p"]), f"highest: {SG[BEST]['short']}"), (fmt(SG[WORST]["p"]), f"lowest: {SG[WORST]['short']}"), (f"{TOT:,}", "tests in the year")]),
            sec("table", "All 9 centres", "Greater Manchester driving test centres compared", "", compare_table()),
            sec("read", "Reading the table", "What the numbers do and don't tell you", "", cards([
                ("bi-people", "Who takes the test matters", "A centre's pass rate reflects its candidates (age, hours of lessons, first attempts) as much as its roads."),
                ("bi-geo-alt", "Local roads matter more", "You pass more easily on roads you have practised. The nearest centre is usually the best choice."),
                ("bi-hourglass-split", "Waits change monthly", "DVSA publishes new waiting times every month, so check before you book."),
                ("bi-arrow-left-right", "You can change centre", "You can change which centre you take a booked test at on GOV.UK, free with 10 full working days' notice. A car test can be changed 2 times.")]), alt=True),
            sec("centres", "Each centre", "The data for each centre", "", chips(CENTRE_CHIPS))]
    faqs = [("Which Greater Manchester test centre has the highest pass rate?", f"{SG[BEST]['name']} at {fmt(SG[BEST]['p'])} in {Y}. The lowest was {SG[WORST]['name']} at {fmt(SG[WORST]['p'])}."),
            ("What is the driving test pass rate in Greater Manchester?", f"{fmt(GMP)} across the nine centres in {Y} ({TOT:,} tests), against {fmt(NP)} for Great Britain."),
            ("Which centre has the shortest wait?", f"In {WMO} it was {SG[QUICK]['short']} with a median of {fmt(SG[QUICK]['med'], ' weeks')}; the longest was {SG[SLOW]['short']} at {fmt(SG[SLOW]['med'], ' weeks')}."),
            ("Should I pick the centre with the highest pass rate?", "Usually not. Learners do best on roads they have practised, so the centre nearest to where you take lessons is normally the right one."),
            ("How many test centres are there in Greater Manchester?", "Nine car test centres are open: Cheetham Hill, West Didsbury, Sale, Bredbury, Bury, Bolton, Atherton, Rochdale and Chadderton.")]
    gpage(GHUB, "Test centres compared", "Greater Manchester Driving Test Centres Compared (2026)",
          f"All 9 Greater Manchester driving test centres compared: pass rates from {fmt(SG[WORST]['p'])} to {fmt(SG[BEST]['p'])}, first-time, manual, automatic and waiting times.",
          "greater manchester driving test centres, manchester driving test pass rates, best driving test centre manchester, driving test centres manchester compared",
          hero(f"{GM} · DVSA data", "9 test centres,", "compared.", f"Pass rates from {fmt(SG[WORST]['p'])} to {fmt(SG[BEST]['p'])}", [("bi-bar-chart", "Pass rates"), ("bi-hourglass-split", "Waiting times"), ("bi-gear", "Manual & automatic")], ("#table", "bi-table", "The table")),
          secs, faqs, ["data", "gwaits", "gfind", "app"])


def waits_page():
    mos = [w["mo"] for w in SG["sale"]["waits"][-6:]]
    def val(k, mo): return next((fmt(w["med"]) for w in SG[k]["waits"] if w["mo"] == mo), "—")
    rows = [(glink(k, SG[k]["short"]),) + tuple(val(k, mo) for mo in mos) for k in sorted(GC, key=lambda k: SG[k]["med"])]
    secs = [kpis([(fmt(SG[QUICK]["med"], " wks"), f"shortest: {SG[QUICK]['short']}"), (fmt(SG[SLOW]["med"], " wks"), f"longest: {SG[SLOW]['short']}"), ("9", "test centres"), (WMO, "latest DVSA month")]),
            sec("table", "Waiting times", "Median wait in weeks, last six months", "Shortest latest wait first.", table(["Test centre"] + [m.replace("-", " ")[:3] + " " + m[-2:] for m in mos], rows, "Source: DVSA DRT122F, median waiting time in weeks.")),
            sec("tips", "Getting a test sooner", "Four things that are allowed", "", cards([
                ("bi-calendar-check", "Book on GOV.UK only", "The official fee is £62 on weekdays and £75 for evenings, weekends and bank holidays. Other sites add a charge."),
                ("bi-arrow-repeat", "Check for cancellations", "Earlier slots appear whenever another learner changes or cancels. There is no waiting list, so check GOV.UK regularly; a car test can be changed 2 times."),
                ("bi-arrow-left-right", "Look at a nearby centre", "Waits differ between centres. Only move if you can practise on that centre's roads first."),
                ("bi-clipboard-check", "Be ready when it comes", "A mock test shows whether you are at test standard before the date arrives.")]), alt=True),
            sec("centres", "Each centre", "The data for each centre", "", chips(CENTRE_CHIPS))]
    faqs = [("How long is the wait for a driving test in Greater Manchester?", f"In {WMO} the median wait ranged from {fmt(SG[QUICK]['med'], ' weeks')} at {SG[QUICK]['short']} to {fmt(SG[SLOW]['med'], ' weeks')} at {SG[SLOW]['short']}."),
            ("Which Manchester test centre has the shortest waiting time?", f"{SG[QUICK]['short']} in {WMO}. It changes month to month."),
            ("How much is a driving test?", "£62 on weekdays and £75 for evenings, weekends and bank holidays, booked on GOV.UK."),
            ("Can I move my test to another centre?", "Yes, on GOV.UK. Give 10 full working days' notice to change a car test for free. You can change a car test 2 times."),
            ("Can DriveSQ find me an earlier test?", "We don't sell test slots. Your instructor tells you when you are ready, and you book or change your test on GOV.UK.")]
    gpage("driving-test-waiting-times-greater-manchester.html", "Waiting times", "Driving Test Waiting Times Greater Manchester (2026)",
          f"Driving test waiting times at all 9 Greater Manchester centres: from {fmt(SG[QUICK]['med'], ' weeks')} ({SG[QUICK]['short']}) to {fmt(SG[SLOW]['med'], ' weeks')} ({SG[SLOW]['short']}) in {WMO}.",
          "driving test waiting times manchester, driving test wait greater manchester, shortest driving test wait manchester, driving test cancellations manchester",
          hero(f"{GM} · DVSA data", "Test waiting", "times.", f"All 9 centres, to {WMO}", [("bi-hourglass-split", "Median waits"), ("bi-calendar3", "Six months"), ("bi-bar-chart", "DVSA data")], ("#table", "bi-table", "The table")),
          secs, faqs, ["gwaits", "gchange", "data", "fees", "app"])


def first_time():
    rows = [(glink(k, SG[k]["short"]), fmt(SG[k]["first"]), fmt(SG[k]["retake"]), fmt(SG[k]["p"]), f"{SG[k]['first_n']:,}", f"{SG[k]['zero']:,}" if SG[k]["zero"] else "—") for k in sorted(GC, key=lambda k: -SG[k]["first"])]
    b = max(GC, key=lambda k: SG[k]["first"])
    secs = [kpis([(fmt(SG[b]["first"]), f"highest: {SG[b]['short']}"), (fmt(NFIRST), "Great Britain first attempts"), (f"{sum(SG[k]['first_n'] for k in GC):,}", "first attempts, 9 centres"), (f"{sum(SG[k]['zero'] or 0 for k in GC):,}", "zero-fault first passes")]),
            sec("table", "First attempts", f"First-time pass rates, {Y}", "", table(["Test centre", "First attempt", "Later attempts", "All tests", "First attempts taken", "Zero-fault passes"], rows,
                "Source: DVSA DRT122C. Later attempts are worked out as all tests minus first attempts.")),
            sec("how", "Passing first time", "What helps", "", cards([("bi-clipboard-check", "A mock test first", "Marked the same way as the real test, on the roads around your centre."), ("bi-eye", "Observation at junctions", "The most common reason for failing, on DVSA's own list."),
                ("bi-graph-up", "Skills rated in the app", "Your instructor rates each skill after every lesson, so you know when you are at test standard."), ("bi-calendar-week", "Don't book too early", "Book when your instructor says you are ready, not when a slot appears.")]), alt=True),
            sec("centres", "Each centre", "The data for each centre", "", chips(CENTRE_CHIPS))]
    faqs = [("What is the first-time pass rate in Greater Manchester?", f"It ranged from {fmt(min(SG[k]['first'] for k in GC))} to {fmt(SG[b]['first'])} across the nine centres in {Y}; Great Britain was {fmt(NFIRST)}."),
            ("Which centre has the best first-time pass rate?", f"{SG[b]['name']} at {fmt(SG[b]['first'])}."),
            ("Do people pass more often on a retake?", "It varies by centre: the table shows first attempts beside later attempts at each one."),
            ("How many people pass with zero faults?", f"{sum(SG[k]['zero'] or 0 for k in GC):,} first-time candidates at the nine centres in {Y}."),
            ("How many lessons do I need to pass first time?", "DVSA says learners who pass have had, on average, around 45 hours of lessons plus 22 hours of private practice.")]
    gpage("first-time-pass-rate-greater-manchester.html", "First-time pass rates", "First-Time Driving Test Pass Rate: Greater Manchester",
          f"First-time driving test pass rates at all 9 Greater Manchester centres in {Y}, beside retake pass rates and zero-fault passes. DVSA data.",
          "first time pass rate manchester, first time driving test pass rate, pass driving test first time manchester, zero fault driving test",
          hero(f"{GM} · DVSA data", "Passing", "first time.", "First attempts at all 9 centres", [("bi-1-circle", "First attempts"), ("bi-arrow-repeat", "Retakes"), ("bi-award", "Zero faults")], ("#table", "bi-table", "The table")),
          secs, faqs, ["data", "hours", "top10", "app"])


def by_age():
    ages = [str(a) for a in range(17, 26)]
    g = {k: {a["age"]: a for a in SG[k]["age"]} for k in GC}
    def comb(a):
        r = [(g[k][a]["n"], g[k][a]["p"]) for k in GC if a in g[k] and g[k][a].get("n")]; n = sum(x for x, _ in r); return round(sum(x * p for x, p in r) / n, 1) if n else None
    rows = [(glink(k, SG[k]["short"]),) + tuple(fmt(g[k][a]["p"]) if a in g[k] else "—" for a in ages) for k in GC] + [("<b>All 9 centres</b>",) + tuple(f"<b>{fmt(comb(a))}</b>" for a in ages)]
    secs = [kpis([(fmt(comb("17")), "pass rate at 17"), (fmt(comb("21")), "pass rate at 21"), (fmt(comb("25")), "pass rate at 25"), ("9", "test centres")]),
            sec("table", "By age", f"Pass rate by age at each centre, {Y}", "Ages 17 to 25.", table(["Test centre"] + ages, rows, "Source: DVSA DRT122D. The bottom row weights each centre by its number of tests.")),
            sec("why", "What it means", "Older learners are not worse drivers", "", "<p>Pass rates fall with age in these DVSA figures. The data does not say why, and it says nothing about any one learner. "
                "A steady weekly lesson and some private practice between lessons help at any age.</p>", alt=True),
            sec("centres", "Each centre", "The data for each centre", "", chips(CENTRE_CHIPS))]
    faqs = [("What is the driving test pass rate for 17 year olds in Greater Manchester?", f"{fmt(comb('17'))} across the nine centres in {Y}."),
            ("Does the pass rate fall with age?", f"In DVSA's figures, yes: {fmt(comb('17'))} at 17 against {fmt(comb('25'))} at 25 across the nine centres."),
            ("Am I too old to learn to drive?", "No. There is no upper age limit, and we teach learners of all ages."),
            ("What age can I start lessons?", "17, or 16 if you get the enhanced rate of the mobility component of PIP. You can apply for a provisional licence at 15 years and 9 months."),
            ("Where does this data come from?", "DVSA's table DRT122D on GOV.UK, which gives pass rates by age for every test centre.")]
    gpage("driving-test-pass-rate-by-age-greater-manchester.html", "Pass rate by age", "Driving Test Pass Rate by Age: Greater Manchester",
          f"Driving test pass rates by age (17 to 25) at all 9 Greater Manchester test centres in {Y}: {fmt(comb('17'))} at 17, {fmt(comb('25'))} at 25. DVSA data.",
          "driving test pass rate by age, pass rate 17 year olds manchester, driving test pass rate by age manchester, older learner driving test",
          hero(f"{GM} · DVSA data", "Pass rate", "by age.", "Ages 17 to 25 at all 9 centres", [("bi-person", "Ages 17-25"), ("bi-bar-chart", "DVSA data"), ("bi-geo", "9 centres")], ("#table", "bi-table", "The table")),
          secs, faqs, ["data", "prov", "app"])


def gender():
    rows = [(glink(k, SG[k]["short"]), fmt(SG[k]["m"]), fmt(SG[k]["f"]), f"{SG[k]['m'] - SG[k]['f']:+.1f}") for k in sorted(GC, key=lambda k: -(SG[k]["m"] - SG[k]["f"]))]
    rows.append(("<b>Great Britain</b>", fmt(GNAT["years"][Y]["m"]), fmt(GNAT["years"][Y]["f"]), f"{GNAT['years'][Y]['m'] - GNAT['years'][Y]['f']:+.1f}"))
    w = [k for k in GC if SG[k]["f"] > SG[k]["m"]]
    secs = [kpis([(fmt(GNAT["years"][Y]["m"]), "men, Great Britain"), (fmt(GNAT["years"][Y]["f"]), "women, Great Britain"), (str(len(w)), "centres where women did better"), ("9", "test centres")]),
            sec("table", "Men and women", f"Pass rates for men and women, {Y}", "", table(["Test centre", "Men", "Women", "Gap (points)"], rows, "Source: DVSA DRT122A.")),
            sec("fem", "Female instructors", "Would you prefer a female instructor?", "", "<p>Ask when you book and we tell you whether one is available for your postcode before you pay. The price is the same.</p>" +
                chips(exist(["female-driving-instructor-manchester.html", "female-driving-instructors-manchester.html"]) and [(exist(["female-driving-instructor-manchester.html", "female-driving-instructors-manchester.html"])[0], "Female driving instructors in Manchester")] or []), alt=True),
            sec("centres", "Each centre", "The data for each centre", "", chips(CENTRE_CHIPS))]
    faqs = [("Do men or women pass the driving test more often in Greater Manchester?", "Men had the higher pass rate at " + (f"{9 - len(w)} of the nine centres" if w else "all nine centres") + f" in {Y}" + (f"; women did better at {', '.join(SG[k]['short'] for k in w)}." if w else ".")),
            ("Why is there a gap?", "DVSA's data does not say. It records results, not reasons."),
            ("Where is the gap smallest?", f"{SG[min(GC, key=lambda k: abs(SG[k]['m'] - SG[k]['f']))]['short']}."),
            ("Can I ask for a female instructor?", "Yes. Ask when you book; we confirm availability for your postcode before you pay."),
            ("Is the test marked differently for men and women?", "No. Every candidate is marked to the same DVSA standard.")]
    gpage("male-vs-female-driving-test-pass-rate-greater-manchester.html", "Men and women", "Male vs Female Driving Test Pass Rate: Gtr Manchester",
          f"Driving test pass rates for men and women at all 9 Greater Manchester test centres in {Y}, with the gap at each centre. DVSA data.",
          "male vs female driving test pass rate, women driving test pass rate manchester, driving test pass rate by gender, female driving instructor manchester",
          hero(f"{GM} · DVSA data", "Men and", "women.", "Pass rates at all 9 centres", [("bi-gender-ambiguous", "By gender"), ("bi-bar-chart", "DVSA data"), ("bi-geo", "9 centres")], ("#table", "bi-table", "The table")),
          secs, faqs, ["data", "app"])


def best_month():
    mos = [m["mo"] for m in SG["sale"]["months"]]
    def comb(mo):
        r = [(m["n"], m["p"]) for k in GC for m in SG[k]["months"] if m["mo"] == mo and m["n"]]; n = sum(x for x, _ in r); return (round(sum(x * p for x, p in r) / n, 1), n)
    c = {mo: comb(mo) for mo in mos}; hi = max(mos, key=lambda m: c[m][0]); lo = min(mos, key=lambda m: c[m][0])
    def mv(k, mo): return next((fmt(m["p"]) for m in SG[k]["months"] if m["mo"] == mo), "—")
    rows = [(mo, f"<b>{fmt(c[mo][0])}</b>", f"{c[mo][1]:,}") + tuple(mv(k, mo) for k in GC) for mo in mos]
    secs = [kpis([(fmt(c[hi][0]), f"highest: {hi}"), (fmt(c[lo][0]), f"lowest: {lo}"), (f"{c[hi][0] - c[lo][0]:.1f}", "points between them"), ("9", "test centres")]),
            sec("table", "By month", f"Pass rate by month, {Y}", "All nine centres combined, then each centre.", table(["Month", "All 9", "Tests"] + [GSHORT[k] for k in GC], rows, "Source: DVSA DRT122A. The combined figure weights each centre by its number of tests.")),
            sec("read", "Reading it", "Don't pick a month, pick a standard", "", f"<p>The gap between the highest and lowest month across Greater Manchester was {c[hi][0] - c[lo][0]:.1f} points in {Y}, and the order changes from year to year. "
                "Being at test standard matters far more than the month. Book when your instructor says you are ready.</p>", alt=True),
            sec("centres", "Each centre", "The data for each centre", "", chips(CENTRE_CHIPS))]
    faqs = [("What is the best month to take a driving test in Greater Manchester?", f"In {Y} the highest combined pass rate was in {hi} ({fmt(c[hi][0])}) and the lowest in {lo} ({fmt(c[lo][0])}). It varies from year to year."),
            ("Is it harder to pass in winter?", "The table shows each month for each centre. DVSA cancels tests in bad weather and gives you a new date free of charge."),
            ("Does the time of day matter?", "DVSA does not publish pass rates by time of day."),
            ("Should I wait for a better month?", "No. The difference between months is small next to the difference between being ready and not ready."),
            ("Where does this data come from?", "DVSA's monthly figures for each test centre in table DRT122A on GOV.UK.")]
    gpage("best-month-to-take-driving-test-greater-manchester.html", "Best month", "Best Month for a Driving Test in Greater Manchester",
          f"Driving test pass rates month by month at all 9 Greater Manchester centres in {Y}: highest in {hi} ({fmt(c[hi][0])}), lowest in {lo} ({fmt(c[lo][0])}).",
          "best month to take driving test, best time to take driving test manchester, driving test pass rate by month, driving test winter",
          hero(f"{GM} · DVSA data", "Best month", "to test.", "Month by month at all 9 centres", [("bi-calendar3", "12 months"), ("bi-bar-chart", "DVSA data"), ("bi-geo", "9 centres")], ("#table", "bi-table", "The table")),
          secs, faqs, ["data", "app"])


def cancelled():
    tot = sum(SG[k]["cancel"]["total"] for k in GC)
    rows = [(glink(k, SG[k]["short"]), f"{SG[k]['n']:,}", f"{SG[k]['cancel']['total']:,}", f"{1000 * SG[k]['cancel']['total'] / SG[k]['n']:.0f}", f"{SG[k]['cancel']['leave']:,}", f"{SG[k]['cancel']['weather']:,}", f"{SG[k]['cancel']['medical']:,}")
            for k in sorted(GC, key=lambda k: -SG[k]["cancel"]["total"] / SG[k]["n"])]
    secs = [kpis([(f"{tot:,}", "tests DVSA cancelled, 9 centres"), (f"{sum(SG[k]['cancel']['weather'] for k in GC):,}", "because of weather"), ("Free", "rebooking after a DVSA cancellation"), (Y, "DVSA year")]),
            sec("table", "Cancellations", f"Tests cancelled by DVSA, {Y}", "Most cancellations per 1,000 tests first.", table(["Test centre", "Tests held", "Cancelled", "Per 1,000 tests", "Examiner unavailable", "Weather", "Car / medical / other"], rows, "Source: DVSA DRT122B. Column headings follow DVSA's categories.")),
            sec("what", "If it happens", "What to do if DVSA cancels your test", "", cards([("bi-envelope", "DVSA sends a new date", "You get a new appointment automatically, free of charge."), ("bi-cash-coin", "Out-of-pocket expenses", "You can claim expenses such as vehicle hire, fuel or lost pay if DVSA cancels with less than 3 full working days' notice. Apply within 6 months."),
                ("bi-cloud-snow", "Bad weather", "Call the test centre on the day if the weather is bad. You cannot claim expenses for a test cancelled because of bad weather."), ("bi-calendar-week", "Keep practising", "Keep a lesson or private practice going until the new date.")]), alt=True),
            sec("centres", "Each centre", "The data for each centre", "", chips(CENTRE_CHIPS))]
    faqs = [("How often does DVSA cancel tests in Greater Manchester?", f"In {Y} DVSA cancelled {tot:,} tests at the nine centres (DRT122B), against {TOT:,} tests held."),
            ("Do I have to pay again if DVSA cancels?", "No. DVSA gives you a new date free of charge."),
            ("Can I claim expenses?", "Yes, if DVSA cancels with less than 3 full working days' notice, except for bad weather, poor light or a problem with your car."),
            ("What if my test is cancelled for weather?", "DVSA books you a new test automatically. You cannot claim expenses for weather cancellations."),
            ("What if I need to cancel?", "You get an automatic refund if you cancel a car test on GOV.UK with 10 full working days' notice.")]
    gpage("driving-test-cancelled-greater-manchester.html", "Cancelled tests", "Driving Test Cancelled? Greater Manchester DVSA Data",
          f"How many driving tests DVSA cancelled at each of the 9 Greater Manchester centres in {Y} ({tot:,} in total), why, and what to do if yours is cancelled.",
          "driving test cancelled manchester, dvsa cancelled my test, driving test cancelled weather, driving test cancellation expenses",
          hero(f"{GM} · DVSA data", "Test", "cancelled?", "What DVSA cancelled at each centre", [("bi-x-circle", "Cancellations"), ("bi-cloud-snow", "Weather"), ("bi-cash-coin", "Expenses")], ("#table", "bi-table", "The table")),
          secs, faqs, ["data", "gexp", "cancel", "gchange", "app"])


def link_existing():
    mark = "<!-- DSQ-GM-DATA -->"; st = "display:inline-block;margin:0 8px 8px 0;padding:8px 14px;border:1px solid rgba(209,10,17,.35);border-radius:999px;font-size:.85rem;text-decoration:none"
    n = 0
    targets = {t: None for t in [GLAND, "manchester-driving-test-pass-rates-by-test-centre.html", "easiest-driving-test-centre-greater-manchester.html", "manchester-test-centres-guide.html", "manchester-driving-test-pass-rates.html",
                                 "show-me-tell-me-questions-manchester.html", "bolton-driving-test-centre-pass-rate-wait-time.html", "areas.html"]}
    for k, fs in OLD.items():
        for t in fs + [f"{k}-test-centre-pass-rate.html", f"{k}-driving-test-centre-guide.html", "bredbury-test-centre-pass-rate-stockport.html" if k == "bredbury" else "bury-driving-test-centre.html" if k == "bury" else ""]:
            if t: targets[t] = k
    for t, k in targets.items():
        p = os.path.join(HERE, t)
        if not os.path.exists(p) or t in GPAGES: continue
        items = ([(gcpage(k), f"{GSHORT[k]} test centre: DVSA pass rates and waits")] if k and gcpage(k) in GPAGES else []) + [x for x in TOPICS if x[0] in GPAGES][:8]
        block = mark + '<section class="sol-sec" style="padding:28px 0"><div class="container"><span class="eye" style="display:block;margin-bottom:10px">Greater Manchester test data</span><div style="display:flex;flex-wrap:wrap">' + \
            "".join(f'<a href="{h}" style="{st}">{e(x)}</a>' for h, x in items) + "</div></div></section>" + mark.replace("<!--", "<!--/")
        h = open(p, encoding="utf-8").read()
        h = re.sub(re.escape(mark) + ".*?" + re.escape(mark.replace("<!--", "<!--/")) + "\n?", "", h, flags=re.S)
        end = "</main>" if "</main>" in h else "<footer" if "<footer" in h else None
        if not end: continue
        open(p, "w", encoding="utf-8").write(h.replace(end, block + "\n" + end, 1)); n += 1
    return n


def main():
    sm = os.path.join(HERE, "sitemap-1.xml"); x = open(sm, encoding="utf-8").read()
    for k in GC:
        if k != "bolton": centre(k)
    for fn in (compared, waits_page, first_time, by_age, gender, best_month, cancelled): fn()
    GD.guides(P=guide_page, SS=SG, CC=GC, SH=GSHORT, link=glink, rates_html='<div data-k="gm-keep">' + compare_table() + "</div>",
              centre_chips='<div data-k="gm-keep">' + chips(CENTRE_CHIPS + [(GHUB, "All 9 centres compared")]) + "</div>",
              am_chips='<div data-k="gm-keep">' + chips([(f, t) for f, t in [("automatic-driving-lessons-manchester.html", "Automatic lessons in Manchester"), ("manual-driving-lessons-manchester.html", "Manual lessons in Manchester")] if exist([f])] + [(GHUB, "All 9 centres compared")]) + "</div>",
              pick=[], kw={})
    for f, h in GPAGES.items(): open(os.path.join(HERE, f), "w", encoding="utf-8").write(h)
    os.makedirs(os.path.join(HERE, "assets/dsq"), exist_ok=True)
    for a, body in BB.ASSETS.items(): open(os.path.join(HERE, a), "w", encoding="utf-8").write(body)
    for f in GPAGES:
        loc = f"<loc>{L.SITE}/{f}</loc>"
        x = re.sub(re.escape(loc) + r"<lastmod>[^<]*</lastmod>", loc + f"<lastmod>{TODAY}</lastmod>", x) if loc in x else x.replace("</urlset>", f"  <url>{loc}<lastmod>{TODAY}</lastmod></url>\n</urlset>")
    open(sm, "w", encoding="utf-8").write(x)
    print("wrote", len(GPAGES), "Greater Manchester pages | linked from", link_existing(), "existing pages")


if __name__ == "__main__":
    main()
