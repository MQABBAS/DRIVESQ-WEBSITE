#!/usr/bin/env python3
"""DriveSQ - more Bolton pages (batch 3), all built from data already in the repo or computed:
  driving-lessons-bl1-bolton.html .. bl7   postcode-district pages: wards, sectors, roads, nearest centres from the district's own centre (OS Code-Point Open + DVSA)
  bolton-driving-test-pass-rate-history.html   13 years of DVSA pass rates, Bolton vs neighbours vs Great Britain
  how-many-driving-lessons-bolton.html     calculator: DVSA average hours (45 + 22) -> your hours, cost and earliest test date
  driving-lessons-in-the-dark-bolton.html  sunrise/sunset for Bolton computed for every month + a 'will it be dark?' lesson-slot checker
Run: python3 generate_bolton_more.py   (writes pages, adds them to sitemap-1.xml, links them from the Bolton pages)"""
import importlib.util, json, math, os, re, datetime as dt

HERE = os.path.dirname(os.path.abspath(__file__))
_s = importlib.util.spec_from_file_location("gb", os.path.join(HERE, "generate_bolton.py"))
B = importlib.util.module_from_spec(_s); _s.loader.exec_module(B)
L, e, kpis, card, C, NAT, Y, SHORT, NEAR, lastwait, lab = B.L, B.e, B.kpis, B.card, B.C, B.NAT, B.Y, B.SHORT, B.NEAR, B.lastwait, B.lab
A, LOCS, AF = B.A, B.LOCS, B.AF
TODAY = "2026-12-10"
NOTE = "Official statistics on GOV.UK (Open Government Licence v3.0) and Ordnance Survey open data. Checked December 2026."
B.SRC["learn"] = ("GOV.UK - Learn to drive a car: step by step (DVSA)", "https://www.gov.uk/learn-to-drive-a-car")
B.SRC["cpo"] = B.SRC.get("cpo", ("Ordnance Survey - Code-Point Open and OS Open Roads (Contains OS data © Crown copyright and database right 2026)", "https://www.ordnancesurvey.co.uk/products/os-open-roads"))
F_HIST, F_HOW, F_DARK = "bolton-driving-test-pass-rate-history.html", "how-many-driving-lessons-bolton.html", "driving-lessons-in-the-dark-bolton.html"
F_THH, F_BUSY = "bolton-theory-test-pass-rate-history.html", "how-busy-is-bolton-driving-test-centre.html"
F_APP_ = "driving-lesson-app-bolton.html"
DISTRICTS = ["BL1", "BL2", "BL3", "BL4", "BL5", "BL6", "BL7"]
F_DIST = {d: f"driving-lessons-{d.lower()}-bolton.html" for d in DISTRICTS}
F_APP = "driving-lesson-app-bolton.html"
F_GM = "easiest-driving-test-centre-greater-manchester.html"
TERMS = [("best-driving-school-bolton.html", "Best driving school in Bolton"), ("what-happens-on-driving-test-bolton.html", "What happens on the driving test"), ("show-me-tell-me-questions-bolton.html", "Show me tell me questions"),
         ("provisional-licence-bolton.html", "Provisional licence guide"), ("learner-driver-insurance-bolton.html", "Learner driver insurance"), ("driving-test-day-checklist-bolton.html", "Test day checklist"),
         ("test-manoeuvres-explained-bolton.html", "Test manoeuvres explained"), ("first-driving-lesson-bolton.html", "Your first driving lesson"), ("driving-lessons-17-year-olds-bolton.html", "Lessons for 17-year-olds"),
         ("become-a-driving-instructor-bolton.html", "Become a driving instructor")]
TERMS2 = [("move-your-driving-test-from-bolton.html", "Move your test from Bolton"), ("failed-driving-test-retake-bolton.html", "Failed your test? Retakes in Bolton"),
          ("driving-lessons-bolton-town-centre.html", "Town centre driving lessons"), ("lane-discipline-roundabouts-bolton.html", "Lane discipline and roundabouts"),
          ("eco-driving-lessons-bolton.html", "Eco and smooth driving"), ("evening-driving-lessons-bolton.html", "Evening driving lessons"),
          ("nhs-driving-lessons-bolton.html", "NHS staff driving lessons"), ("driving-lessons-mature-learners-bolton.html", "Lessons for mature learners")]
VSMORE = [(f"bolton-vs-{k}-driving-test.html", f"Bolton vs {n}") for k, n in (('chadderton', 'Chadderton'), ('sale', 'Sale'), ('west-didsbury', 'West Didsbury'), ('bredbury', 'Bredbury'))]
NEW = TERMS + TERMS2 + VSMORE + [(F_GM, "Greater Manchester centres ranked")] + [(F_DIST[d], f"Driving lessons {d}") for d in DISTRICTS] + [(F_APP, "Free driving lesson app"), (F_THH, "Bolton theory pass rate history"), (F_BUSY, "How busy is Bolton test centre?"), (F_HIST, "Bolton pass rate history"), (F_HOW, "How many lessons do I need?"), (F_DARK, "Driving in the dark in Bolton")]


def more(exclude):
    base = B.more(exclude)
    chips = "".join(f'<a href="{f}">{e(t)}</a>' for f, t in NEW if f != exclude)
    return base.replace('<div class="sol-chips">', '<div class="sol-chips">' + chips, 1)


def page(f, crumb, title, desc, kw, hero, secs, faqs, data, script, picks, ds=True):
    extra = [B.dataset(title.split(" | ")[0], desc, "Driver and Vehicle Standards Agency", B.SRC["dvsa"][1])] if ds else []
    return B.build(f, crumb, title, desc, kw, hero, secs, faqs, data, script, extra, picks)


def hav(a, b, c, d):
    r = 3958.8; p1, p2 = math.radians(a), math.radians(c); dp = p2 - p1; dl = math.radians(d - b)
    h = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(h))


# ───────────── postcode districts ─────────────
def district(d, idx):
    f = F_DIST[d]; ws = [(w, A[w]["districts"][d]) for w in A if A[w]["districts"].get(d)]
    ws.sort(key=lambda x: -x[1]); n = sum(x[1] for x in ws)
    lat = sum(A[w]["lat"] * c for w, c in ws) / n; lon = sum(A[w]["lon"] * c for w, c in ws) / n
    sectors = {}
    for w, _ in ws:
        for s, c in A[w]["sectors"].items():
            if s.startswith(d + " "): sectors[s] = sectors.get(s, 0) + c
    sectors = dict(sorted(sectors.items()))
    roads = []
    for w, _ in ws:
        for rd, num in A[w]["main"]:
            if all(rd != r[0] for r in roads): roads.append((rd, num))
    cen = sorted(((hav(lat, lon, LOCS["practical"][k]["lat"], LOCS["practical"][k]["lon"]), k) for k in NEAR))
    th = LOCS["theory"][0]; thd = hav(lat, lon, th["lat"], th["lon"]) if "lat" in th else None
    near_mi, nk = cen[0]; ny = C[nk]["years"][Y]
    trows = "".join(
        f'<tr{" style=" + chr(34) + "background:rgba(209,10,17,.06)" + chr(34) if i == 0 else ""}><td><b>{e(SHORT[k])}</b><small style="display:block;color:#777">{e(LOCS["practical"][k]["addr"])}</small></td>'
        f'<td data-l="Distance"><b>{mi:.1f} mi</b></td><td data-l="Pass rate">{C[k]["years"][Y]["p"]}%</td><td data-l="First time">{C[k]["first"][Y]["p"]}%</td><td data-l="Median wait">{lastwait(k)["med"]} wks</td></tr>'
        for i, (mi, k) in enumerate(cen[:4]))
    wrows = "".join(f'<tr><td><a href="{AF[w]}"><b>{e(w)}</b></a></td><td data-l="Postcodes in {d}">{c:,}</td><td data-l="Share">{round(100 * c / n)}%</td><td data-l="Nearest centre">{e(SHORT[A[w]["tc"][0]["k"]])} ({A[w]["tc"][0]["mi"]} mi)</td></tr>' for w, c in ws)
    srows = "".join(f"<span style='display:inline-block;margin:0 8px 6px 0;padding:4px 10px;border:1px solid #e5e7eb;border-radius:8px;font-size:.86rem'><b>{s}</b> · {c:,}</span>" for s, c in sectors.items())
    bz = any(A[w]["lanes"] or A[w]["boxes"] for w, _ in ws)
    lanes = sorted({k for w, _ in ws for k in A[w]["lanes"]})
    others = [x for x in DISTRICTS if x != d]
    secs = [
        kpis([(n, 0, "", f"postcodes in {d}"), (len(ws), 0, "", "Bolton wards it covers"), (near_mi, 1, " mi", f"to {SHORT[nk]} test centre"), (ny["p"], 1, "%", f"{SHORT[nk]} pass rate {Y}")]),
        L.sec("wards", "Where it is", f"Which parts of Bolton are in {d}?", f"Ordnance Survey's Code-Point Open lists {n:,} postcodes starting {d} inside the borough. They sit in these wards (biggest first):",
              f'<div class="sol-wrap reveal"><table class="sol-tbl"><thead><tr><th>Ward</th><th>Postcodes in {d}</th><th>Share</th><th>Nearest test centre</th></tr></thead><tbody>{wrows}</tbody></table></div>'
              f'<h3 style="font-family:Oswald,sans-serif;font-size:1.1rem;margin-top:22px">Postcode sectors</h3><p class="small text-muted">Number of postcodes in each sector.</p><div>{srows}</div>'),
        L.sec("centres", "Test centres", f"Your nearest driving test centres from {d}",
              f"Straight-line distances from the centre of {d}'s Bolton postcodes to DVSA's centre locations, with each centre's official {Y} figures. Median waits are DVSA's for {lastwait('bolton')['mo'].replace('-', ' ')}.",
              f'<div class="sol-wrap reveal"><table class="sol-tbl bt-cent"><thead><tr><th>Centre</th><th>Distance</th><th>Pass rate</th><th>First time</th><th>Median wait</th></tr></thead><tbody>{trows}</tbody></table></div>'
              f'<p class="mt-3" style="font-size:.9rem">Theory test: Bolton theory centre, {e(th["addr"])}. <a href="{B.F_TC}">Full Bolton test centre data</a> · <a href="{B.F_CMP}">compare the centres</a>.</p>', alt=True),
        L.sec("roads", "Roads you'll learn on", f"Main roads through {d}", f"The A and B roads OS Open Roads lists in the {len(ws)} wards {d} covers. Expect to practise junctions, roundabouts and lane discipline on them.",
              L.chips([("#wards", f"{rd} ({num})") for rd, num in roads[:18]]) +
              (f'<p class="mt-3"><b>Bus lanes:</b> {e(", ".join(lanes))}. <a href="{B.F_TOWN}">See all of Bolton\'s bus lanes and their hours</a>.</p>' if lanes else f'<p class="mt-3">See <a href="{B.F_TOWN}">Bolton\'s bus lanes and their hours</a> before you drive into the town centre.</p>')),
        B.photos(((idx) % 10, (idx + 3) % 10, (idx + 6) % 10), "Recent DriveSQ passes"),
        L.sec("near", "Nearby", "Other Bolton postcode districts", "", L.chips([(F_DIST[o], f"Driving lessons {o}") for o in others] + [(AF[w], w) for w, _ in ws])),
        more(f), B.sources(("finder", "dvsa", "cpo"), NOTE)]
    wnames = ", ".join(w for w, _ in ws[:3])
    faqs = [(f"Where is {d} in Bolton?", f"{d} postcodes in Bolton are mainly in {wnames}{' and others' if len(ws) > 3 else ''} ({n:,} postcodes, Ordnance Survey Code-Point Open)."),
            (f"What is the nearest driving test centre to {d}?", f"{SHORT[nk]} ({LOCS['practical'][nk]['addr']}), about {near_mi:.1f} miles in a straight line from the middle of {d}. Its pass rate was {ny['p']}% in {Y} (DVSA)."),
            (f"Do you teach in {d}?", f"Yes: manual and automatic lessons with pick-up anywhere in {d}, £35 an hour or 10 hours for £350. Book in 60 seconds at the top of this page."),
            (f"Which Bolton areas does {d} cover?", f"{', '.join(w for w, _ in ws)}. Each has its own page with local roads and a postcode check.")]
    hero = L.hero(f"Bolton · {d}", f'<span class="w">Driving lessons</span> <span class="w w--red">{d} Bolton.</span>', f"{n:,} postcodes, {len(ws)} wards, nearest test centres and local roads",
                  [("bi-geo-alt", f"{near_mi:.1f} mi to {SHORT[nk]} test centre"), ("bi-signpost-split", f"{len(roads)} main roads"), ("bi-cash", "£35/hr manual or automatic")],
                  [("red", "#centres", "bi-geo-alt", "Nearest test centres"), ("ghost", "#book", "bi-calendar-check-fill", "Book lessons")])
    title = B.short_title(f"Driving Lessons {d} Bolton", f"Driving Lessons {d}")
    desc = f"Driving lessons in {d}, Bolton: {n:,} postcodes across {len(ws)} wards, nearest test centre {SHORT[nk]} ({near_mi:.1f} mi, {ny['p']}% pass rate), local roads. Manual or automatic £35/hr."
    return f, page(f, f"Driving lessons {d}", title, desc, f"driving lessons {d.lower()}, driving lessons {d} bolton, driving instructor {d.lower()}, {d} driving school, {d} driving test centre",
                   hero, secs, faqs, {}, "", ((idx) % 10, (idx + 3) % 10, (idx + 6) % 10), ds=False)


# ───────────── pass-rate history ─────────────
def history():
    years = sorted(y for y in C["bolton"]["years"] if y in NAT["years"])
    bs = [C["bolton"]["years"][y]["p"] for y in years]; gb = [NAT["years"][y]["p"] for y in years]
    hi = years[bs.index(max(bs))]; lo = years[bs.index(min(bs))]; above = sum(1 for a, b in zip(bs, gb) if a > b)
    first, last = years[0], years[-1]; chg = round(bs[-1] - bs[0], 1)
    rows = "".join(f'<tr{" style=" + chr(34) + "font-weight:700" + chr(34) if y == Y else ""}><td>{y}</td><td>{C["bolton"]["years"][y]["n"]:,}</td><td><b>{C["bolton"]["years"][y]["p"]}%</b></td><td>{NAT["years"][y]["p"]}%</td>'
                   f'<td>{C["bolton"]["years"][y]["p"] - NAT["years"][y]["p"]:+.1f}</td></tr>' for y in reversed(years))
    series = {k: [C[k]["years"][y]["p"] if y in C[k]["years"] else None for y in years] for k in NEAR}
    secs = [
        kpis([(bs[-1], 1, "%", f"Bolton pass rate {last}"), (max(bs), 1, "%", f"Bolton's best year ({hi})"), (min(bs), 1, "%", f"Bolton's lowest year ({lo})"), (above, 0, f" of {len(years)}", "years Bolton beat Great Britain")]),
        L.sec("chart", "The trend", f"Bolton's driving test pass rate, {lab(first)} to {lab(last)}", "Red: Bolton. Dashed black: Great Britain. Grey lines: the six other centres around Bolton.", card("chH")),
        L.sec("table", "Year by year", "Every year, Bolton against Great Britain", f"All car practical tests taken at Bolton (Manchester). Difference = Bolton minus Great Britain, in percentage points.",
              f'<div class="sol-wrap reveal"><table class="sol-tbl"><thead><tr><th>Year</th><th>Tests</th><th>Bolton pass rate</th><th>Great Britain</th><th>Difference (pts)</th></tr></thead><tbody>{rows}</tbody></table></div>', alt=True),
        L.sec("read", "What it means", "How to read a pass-rate trend", "",
              L.cards([("bi-people", "Who takes the test", "A pass rate reflects who sits the test as well as how good the centre is. More retakes or more young candidates move it without any change in standards."),
                       ("bi-calendar-x", "2020-21 is odd", "Tests were suspended and limited during the pandemic, so that year had far fewer candidates, mostly key workers and the best-prepared learners."),
                       ("bi-bullseye", "Your odds are personal", f'Use the figures to compare centres, then <a href="{B.F_TC}">see Bolton test centre data</a> or <a href="bolton-vs-nearby-driving-test-centres.html">compare Bolton with its neighbours</a>.')])),
        B.photos((2, 4, 9), "Recent DriveSQ passes"), more(F_HIST), B.sources(("dvsa", "finder"), NOTE)]
    faqs = [("Is Bolton's driving test pass rate going up or down?", f"From {bs[0]}% in {first} to {bs[-1]}% in {last} ({chg:+.1f} points). The best year was {hi} ({max(bs)}%) and the lowest was {lo} ({min(bs)}%)."),
            ("Does Bolton pass more people than the national average?", f"Bolton beat Great Britain in {above} of the {len(years)} years DVSA data covers. In {last} Bolton was {bs[-1]}% against {gb[-1]}%."),
            ("Where does this data come from?", "DVSA's official tables of car driving tests by test centre, published on GOV.UK under the Open Government Licence.")]
    data = {"labels": [lab(y) for y in years], "series": series, "gb": gb, "names": SHORT}
    script = """var ser=[];Object.keys(D.series).forEach(function(k){if(k==='bolton')return;ser.push({name:D.names[k],color:'#cbd5e1',pts:D.labels.map(function(l,i){return[l,D.series[k][i]];})});});
ser.push({name:'Great Britain',color:'#111',pts:D.labels.map(function(l,i){return[l,D.gb[i]];})});
ser.push({name:'Bolton',color:'#D10A11',pts:D.labels.map(function(l,i){return[l,D.series.bolton[i]];})});
DSQCharts.line(document.getElementById('chH'),{label:'Pass rate',unit:'%',digits:1,min:30,series:ser});"""
    hero = L.hero("Official DVSA data · Bolton", '<span class="w">Pass Rate</span> <span class="w w--red">History</span> <span class="w">Bolton.</span>', f"{len(years)} years of DVSA data, Bolton against Great Britain",
                  [("bi-graph-up", f"{lab(first)} to {lab(last)}"), ("bi-flag", "Bolton vs Great Britain"), ("bi-shield-check", "DVSA official")], [("red", "#chart", "bi-graph-up", "See the trend"), ("ghost", "#book", "bi-calendar-check-fill", "Book lessons")])
    desc = f"Bolton driving test pass rate for {len(years)} years ({lab(first)} to {lab(last)}) from DVSA data: {bs[-1]}% in {last}, best year {hi} ({max(bs)}%), against Great Britain."
    return f_(F_HIST, page(F_HIST, "Pass rate history", "Bolton Driving Test Pass Rate History (DVSA) | DriveSQ", desc,
                           "bolton driving test pass rate history, bolton driving test pass rate by year, is bolton driving test getting easier, bolton test centre pass rate trend", hero, secs, faqs, data, script, (2, 4, 9)))


def f_(f, h): return f, h


# ───────────── how many lessons ─────────────
def how_many():
    w = lastwait("bolton")["med"]
    tool = ('<div class="sol-card reveal" style="padding:22px"><div class="row g-3">'
            '<div class="col-sm-6"><label class="small fw-bold">Hours of professional lessons so far</label><input id="hmPro" type="number" min="0" max="200" value="0" class="form-control"></div>'
            '<div class="col-sm-6"><label class="small fw-bold">Hours of private practice so far</label><input id="hmPriv" type="number" min="0" max="200" value="0" class="form-control"></div>'
            '<div class="col-sm-6"><label class="small fw-bold">Lessons per week (hours)</label><select id="hmWk" class="form-select"><option>1</option><option selected>2</option><option>3</option><option>4</option><option>6</option><option>10</option></select></div>'
            '<div class="col-sm-6"><label class="small fw-bold">Rate</label><select id="hmRate" class="form-select"><option value="35">Standard, £35/hr</option><option value="32">Student or NHS, £32/hr (10 for £320)</option></select></div></div>'
            '<div id="hmOut" class="mt-3"></div></div>')
    secs = [
        kpis([(45, 0, " hrs", "average professional lessons (DVSA)"), (22, 0, " hrs", "average private practice (DVSA)"), (35, 0, "", "£ an hour in Bolton"), (w, 1, " wks", "Bolton median wait for a test")]),
        L.sec("tool", "Your estimate", "How many more lessons do you need?", "Enter what you have done. This uses DVSA's average of 45 hours of lessons plus 22 hours of practice, so treat the answer as a guide, not a promise. Your instructor will tell you when you are ready.", tool),
        L.sec("avg", "The facts", "What DVSA says about learning hours", "",
              L.cards([("bi-clock-history", "About 45 + 22 hours", "DVSA's research found learners who pass typically take around 45 hours of professional lessons plus around 22 hours of private practice."),
                       ("bi-shield-check", "No legal minimum", "There is no minimum number of lessons before you can book a test. You must hold a provisional licence and have passed your theory test."),
                       ("bi-speedometer2", "Everyone is different", "Younger learners, people with driving experience abroad and intensive learners can need fewer; anxious learners or those with little practice can need more."),
                       ("bi-calendar-check", "Plan around the wait", f'Bolton\'s latest median wait for a car test is {w} weeks. <a href="driving-test-waiting-times-bolton.html">Use the book-by planner</a> to work backwards from your target date.')]), alt=True),
        L.sec("cost", "What it costs", "Typical cost in Bolton", "At DriveSQ's £35 an hour (10 hours for £350):",
              '<div class="sol-wrap reveal"><table class="sol-tbl"><thead><tr><th>Lessons</th><th>Cost</th></tr></thead><tbody>' + "".join(f"<tr><td>{h} hours</td><td><b>£{h * 35:,}</b></td></tr>" for h in (10, 20, 30, 45)) + "</tbody></table></div>"
              f'<p class="mt-3 small">See <a href="driving-lesson-prices-bolton.html">Bolton driving lesson prices</a> and <a href="driving-lessons-students-bolton.html">student and NHS rates</a>.</p>'),
        B.photos((1, 3, 6), "Recent DriveSQ passes"), more(F_HOW), B.sources(("learn", "dvsa", "finder"), NOTE)]
    faqs = [("How many driving lessons do I need in Bolton?", "DVSA's average is about 45 hours of professional lessons plus about 22 hours of private practice. Your own number depends on your age, experience and how often you practise."),
            ("How much do 45 hours of driving lessons cost in Bolton?", "At £35 an hour, 45 hours is £1,575. Block bookings of 10 hours are £350."),
            ("Can I take the test with fewer lessons?", "Yes, there is no legal minimum, but the test is only worth booking when your instructor and your mock tests say you are consistent."),
            ("How long does it take to learn to drive in Bolton?", f"With two one-hour lessons a week, 45 hours takes about 22 weeks, and Bolton's latest median test wait is {w} weeks, so booking your test early in your learning can save time.")]
    script = """function go(){var p=+document.getElementById('hmPro').value||0,q=+document.getElementById('hmPriv').value||0,wk=+document.getElementById('hmWk').value,r=+document.getElementById('hmRate').value;
var lp=Math.max(0,45-p),lq=Math.max(0,22-q),wks=Math.ceil(lp/wk),d=new Date();d.setDate(d.getDate()+wks*7);
document.getElementById('hmOut').innerHTML='<div class="row g-3 text-center"><div class="col-6 col-md-3"><div class="fs-2 fw-bold" style="color:#D10A11">'+lp+'</div><small>lesson hours left</small></div><div class="col-6 col-md-3"><div class="fs-2 fw-bold">'+lq+'</div><small>practice hours left</small></div><div class="col-6 col-md-3"><div class="fs-2 fw-bold">£'+(lp*r).toLocaleString()+'</div><small>lesson cost</small></div><div class="col-6 col-md-3"><div class="fs-2 fw-bold">'+wks+'</div><small>weeks at '+wk+' hr/week</small></div></div><p class="small mt-3 mb-0">'+(lp?'You could be test-ready around <b>'+d.toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})+'</b>. Because Bolton tests are booked about '+D.w+' weeks ahead, book yours at about the halfway point.':'You have reached the DVSA average. Ask your instructor for a mock test.')+'</p>';}
['hmPro','hmPriv','hmWk','hmRate'].forEach(function(i){document.getElementById(i).addEventListener('input',go);document.getElementById(i).addEventListener('change',go);});go();"""
    hero = L.hero("Bolton · Lessons and cost", '<span class="w">How Many</span> <span class="w w--red">Lessons</span> <span class="w">Do I Need?</span>', "DVSA's averages, your hours, your cost and your earliest test date",
                  [("bi-calculator", "Lesson calculator"), ("bi-cash", "£35/hr in Bolton"), ("bi-calendar-check", "Test date planner")], [("red", "#tool", "bi-calculator", "Work it out"), ("ghost", "#book", "bi-calendar-check-fill", "Book lessons")])
    desc = f"How many driving lessons do you need in Bolton? DVSA says about 45 hours plus 22 of practice. Calculator for your hours, cost at £35/hr and test date."
    return f_(F_HOW, page(F_HOW, "How many lessons", "How Many Driving Lessons Do I Need? Bolton | DriveSQ", desc,
                          "how many driving lessons do i need bolton, how many driving lessons to pass, how long does it take to learn to drive bolton, how much do driving lessons cost bolton", hero, secs, faqs, {"w": w}, script, (1, 3, 6), ds=False))


# ───────────── daylight ─────────────
LAT, LON = 53.578, -2.436


def sun(date):
    """NOAA sunrise/sunset in UTC hours for LAT/LON on `date` (official zenith 90.833)"""
    n = date.timetuple().tm_yday; g = 2 * math.pi / 365 * (n - 1)
    eqt = 229.18 * (0.000075 + 0.001868 * math.cos(g) - 0.032077 * math.sin(g) - 0.014615 * math.cos(2 * g) - 0.040849 * math.sin(2 * g))
    dec = 0.006918 - 0.399912 * math.cos(g) + 0.070257 * math.sin(g) - 0.006758 * math.cos(2 * g) + 0.000907 * math.sin(2 * g) - 0.002697 * math.cos(3 * g) + 0.00148 * math.sin(3 * g)
    la = math.radians(LAT); ha = math.degrees(math.acos(math.cos(math.radians(90.833)) / (math.cos(la) * math.cos(dec)) - math.tan(la) * math.tan(dec)))
    return (720 - 4 * (LON + ha) - eqt) / 60, (720 - 4 * (LON - ha) - eqt) / 60


def bst(d):
    def last_sun(m):
        x = dt.date(2027, m, 31)
        while x.weekday() != 6: x -= dt.timedelta(1)
        return x
    return last_sun(3) <= d < last_sun(10)


def hm(h): m = round(h * 60); return f"{m // 60 % 24:02d}:{m % 60:02d}"


def dark():
    rows = []; mon = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
    for m in range(1, 13):
        d = dt.date(2027, m, 15); r, s = sun(d); off = 1 if bst(d) else 0; rows.append((mon[m - 1], r + off, s + off, d))
    longest = max(rows, key=lambda x: x[2] - x[1]); shortest = min(rows, key=lambda x: x[2] - x[1])
    dec = rows[11]; jun = rows[5]
    tr = "".join(f"<tr><td>{n}</td><td>{hm(r)}</td><td>{hm(s)}</td><td>{int((s - r))}h {round(((s - r) % 1) * 60):02d}m</td></tr>" for n, r, s, d in rows)
    tool = ('<div class="sol-card reveal" style="padding:22px"><div class="row g-3"><div class="col-sm-6"><label class="small fw-bold">Month</label><select id="dkM" class="form-select">'
            + "".join(f'<option value="{i}">{n}</option>' for i, (n, *_ ) in enumerate(rows)) + '</select></div><div class="col-sm-6"><label class="small fw-bold">Lesson start time</label><input id="dkT" type="time" value="17:00" class="form-control"></div></div><div id="dkOut" class="mt-3"></div></div>')
    secs = [
        kpis([(hm(dec[1]), 0, "", "sunrise mid-December (UK time)"), (hm(dec[2]), 0, "", "sunset mid-December"), (hm(jun[2]), 0, "", "sunset mid-June"), (round(longest[2] - longest[1] - (shortest[2] - shortest[1]), 1), 1, " hrs", "difference in daylight, June vs December")]),
        L.sec("tool", "Will it be dark?", "Check your lesson slot", "Pick a month and the time your lesson starts. This uses the sunrise and sunset calculated for Bolton, and treats the lesson as 1 hour long.", tool),
        L.sec("table", "Sunrise and sunset", "Sunrise and sunset in Bolton by month", "Times on the 15th of each month in UK clock time (GMT or BST). Calculated for Bolton's latitude and longitude using the NOAA solar equations; the real times can differ by a minute or two.",
              f'<div class="sol-wrap reveal"><table class="sol-tbl"><thead><tr><th>Month (15th)</th><th>Sunrise</th><th>Sunset</th><th>Daylight</th></tr></thead><tbody>{tr}</tbody></table></div>', alt=True),
        L.sec("tips", "Learning in the dark", "How to get the most from winter lessons", "",
              L.cards([("bi-moon-stars", "Dark is part of driving", "You will drive in the dark once you pass, so a few lessons after sunset are valuable. Ask for them early in winter when it is dark by 4pm."),
                       ("bi-cloud-rain", "Wet and dark together", f'See our guides to <a href="96477-night-driving-lessons-bolton.html">night driving lessons</a> and <a href="96968-wet-weather-driving-lessons-bolton.html">wet weather lessons</a> in Bolton.'),
                       ("bi-clock", "After you pass", "Your first solo drives will not always be in daylight, so practise dusk and dark driving before you take the test."),
                       ("bi-lightbulb", "Practise the basics", "Dipped headlights, anti-glare mirror use and judging distance to oncoming lights are easiest to learn with an instructor beside you.")])),
        B.photos((0, 5, 8), "Recent DriveSQ passes"), more(F_DARK), B.sources(("finder",), "Sunrise and sunset computed with the NOAA solar position equations for Bolton (53.58°N, 2.44°W). Checked December 2026.")]
    faqs = [("What time is sunset in Bolton in December?", f"Around {hm(dec[2])} in mid-December, with sunrise about {hm(dec[1])}, so only about {int(dec[2] - dec[1])} hours of daylight."),
            ("Can I have driving lessons in the dark in Bolton?", "Yes. DriveSQ offers evening and night lessons: ask when you book."),
            ("When is it lightest in Bolton?", f"Mid-June, with sunrise about {hm(jun[1])} and sunset about {hm(jun[2])}, almost {int(jun[2] - jun[1])} hours of daylight.")]
    data = {"rows": [[n, r, s] for n, r, s, d in rows]}
    script = """function f(h){var m=Math.round(h*60);return ('0'+Math.floor(m/60)%24).slice(-2)+':'+('0'+m%60).slice(-2);}
function go(){var r=D.rows[+document.getElementById('dkM').value],t=document.getElementById('dkT').value.split(':'),s=(+t[0])+(+t[1])/60,e=s+1,o=document.getElementById('dkOut'),m;
if(e<=r[1]||s>=r[2]+0.5)m='🌙 <b>Dark</b> the whole lesson.';else if(s>=r[1]&&e<=r[2])m='☀️ <b>Daylight</b> the whole lesson.';else if(s<r[1])m='🌅 <b>Dark at the start</b>, light from about '+f(r[1])+'.';else m='🌇 <b>Light at the start</b>, sunset about '+f(r[2])+' so the end is in the dark.';
o.innerHTML=m+'<p class="small mt-2 mb-0">'+r[0]+': sunrise '+f(r[1])+', sunset '+f(r[2])+'.</p>';}
document.getElementById('dkM').addEventListener('change',go);document.getElementById('dkT').addEventListener('input',go);go();"""
    hero = L.hero("Bolton · Daylight data", '<span class="w">Driving In</span> <span class="w w--red">The Dark</span> <span class="w">Bolton.</span>', "sunrise and sunset by month and a lesson-slot checker",
                  [("bi-sunset", "Sunrise and sunset"), ("bi-moon-stars", "Night lessons"), ("bi-clock", "Slot checker")], [("red", "#tool", "bi-moon-stars", "Check my slot"), ("ghost", "#book", "bi-calendar-check-fill", "Book lessons")])
    desc = f"Sunrise and sunset times in Bolton for every month, plus a checker to see if your driving lesson will be in the dark. Mid-December: sunset about {hm(dec[2])}."
    return f_(F_DARK, page(F_DARK, "Driving in the dark", "Driving Lessons in the Dark, Bolton: Sunset Times | DriveSQ", desc,
                           "sunset times bolton, driving lessons in the dark bolton, night driving lessons bolton, when does it get dark bolton, winter driving lessons bolton", hero, secs, faqs, data, script, (0, 5, 8), ds=False))


# ───────────── theory history ─────────────


def theory_hist():
    T = B.X["theory"]["centres"]; G = B.X["theory"]["gb"]; b = T["Bolton"]
    ys = sorted(b["years"]); gy = sorted(G)
    bp = [b["years"][y]["p"] for y in ys]; gp = [G[y]["p"] for y in ys]
    gap = [round(x - z, 1) for x, z in zip(bp, gp)]
    rows = "".join(f'<tr{" style=" + chr(34) + "font-weight:700" + chr(34) if y == Y else ""}><td>{y}</td><td>{b["years"][y]["n"]:,}</td><td><b>{b["years"][y]["p"]}%</b></td><td>{b["years"][y]["m"]}%</td><td>{b["years"][y]["f"]}%</td><td>{G[y]["p"]}%</td><td>{b["years"][y]["p"] - G[y]["p"]:+.1f}</td></tr>' for y in reversed(ys))
    gdrop = round(G["2007-08"]["p"] - G[gy[-1]]["p"], 1)
    secs = [
        kpis([(bp[-1], 1, "%", f"Bolton theory pass rate {ys[-1]}"), (G[gy[-1]]["p"], 1, "%", "Great Britain"), (b["years"][ys[-1]]["n"], 0, "", "theory tests at Bolton"), (gdrop, 1, " pts", f"fall in the GB pass rate since 2007-08")]),
        L.sec("table", "Year by year", "Bolton theory test pass rate, every year DVSA gives", "Car theory tests at the Bolton centre. Great Britain for comparison. Difference = Bolton minus Great Britain.",
              f'<div class="sol-wrap reveal"><table class="sol-tbl"><thead><tr><th>Year</th><th>Tests</th><th>Pass rate</th><th>Men</th><th>Women</th><th>Great Britain</th><th>Diff (pts)</th></tr></thead><tbody>{rows}</tbody></table></div>'),
        L.sec("gb", "The bigger picture", f"The national theory pass rate has fallen from {G['2007-08']['p']}% to {G[gy[-1]]['p']}%", "Great Britain, car theory test, every year since 2007-08.", card("chG"), alt=True),
        L.sec("tips", "What to do", "Beat the Bolton theory average", "", L.cards([("bi-journal-check", "Practise free", "DriveSQ learners get 700+ practice questions and 14 mock tests in the Student Portal."),
              ("bi-graph-up", "Latest month-by-month data", f'<a href="{B.F_TH}">Bolton theory test pass rates</a> with men vs women by month.'),
              ("bi-geo-alt", "Nearby centres", f"Bolton {bp[-1]}% against Manchester {T['Manchester']['years'][Y]['p']}%, Stockport {T['Stockport']['years'][Y]['p']}% and Preston {T['Preston']['years'][Y]['p']}% in {Y}.")])),
        B.photos((4, 6, 8), "Recent DriveSQ passes"), more(F_THH), B.sources(("dvsa", "theory"), NOTE)]
    faqs = [("Has the Bolton theory test pass rate changed over time?", f"At Bolton it went from {bp[0]}% in {ys[0]} to {bp[-1]}% in {ys[-1]}. Great Britain went from {gp[0]}% to {gp[-1]}% over the same years."),
            ("Do women pass the theory test more often in Bolton?", f"Yes. In {ys[-1]}, {b['years'][ys[-1]]['f']}% of women passed against {b['years'][ys[-1]]['m']}% of men."),
            ("How many people take the theory test at Bolton?", f"{b['years'][ys[-1]]['n']:,} car theory tests in {ys[-1]}, up from {b['years'][ys[0]]['n']:,} in {ys[0]}.")]
    data = {"gl": [lab(y) for y in gy], "gv": [G[y]["p"] for y in gy]}
    script = "DSQCharts.line(document.getElementById('chG'),{label:'GB theory pass rate',unit:'%',digits:1,min:30,series:[{name:'Great Britain',color:'#111',pts:D.gl.map(function(l,i){return[l,D.gv[i]];})}]});"
    hero = L.hero("Official DVSA data · Bolton", '<span class="w">Theory Pass Rate</span> <span class="w w--red">History</span> <span class="w">Bolton.</span>', "every year of DVSA theory test data for the Bolton centre",
                  [("bi-graph-up", f"{lab(ys[0])} to {lab(ys[-1])}"), ("bi-people", "Men vs women"), ("bi-shield-check", "DVSA official")], [("red", "#table", "bi-table", "See the years"), ("ghost", "#book", "bi-calendar-check-fill", "Book lessons")])
    desc = f"Bolton theory test pass rate by year from DVSA: {bp[-1]}% in {ys[-1]} ({G[gy[-1]]['p']}% nationally), men vs women, and the fall since 2007-08."
    return f_(F_THH, page(F_THH, "Theory pass rate history", "Bolton Theory Test Pass Rate History (DVSA) | DriveSQ", desc,
                          "bolton theory test pass rate history, theory test pass rate by year, is the theory test getting harder, bolton theory test centre", hero, secs, faqs, data, script, (4, 6, 8)))


# ───────────── how busy ─────────────
def busy():
    ys = [y for y in sorted(C["bolton"]["years"]) if y >= "2015-16"]
    last = ys[-1]; n = {k: C[k]["years"][last]["n"] for k in NEAR}
    order = sorted(NEAR, key=lambda k: -n[k]); rank = order.index("bolton") + 1
    bn = [C["bolton"]["years"][y]["n"] for y in ys]
    rows = "".join(f'<tr{" style=" + chr(34) + "font-weight:700;background:rgba(209,10,17,.06)" + chr(34) if k == "bolton" else ""}><td>{e(SHORT[k])}</td><td>{n[k]:,}</td><td>{round(n[k] / 253)}</td><td>{C[k]["years"][last]["p"]}%</td></tr>' for k in order)
    series = {k: [C[k]["years"][y]["n"] if y in C[k]["years"] else None for y in ys] for k in NEAR}
    peak = ys[bn.index(max(bn))]
    secs = [
        kpis([(n["bolton"], 0, "", f"car tests at Bolton in {last}"), (round(n["bolton"] / 253), 0, "", "tests per working day (about)"), (rank, 0, f" of {len(NEAR)}", "Bolton's rank by tests among nearby centres"), (round(100 * (bn[-1] - bn[0]) / bn[0]), 0, "%", f"change in tests since {lab(ys[0])}")]),
        L.sec("table", "The seven centres", f"How many tests each centre ran in {last}", "Tests per working day is an estimate: the year's total divided by about 253 working days.",
              f'<div class="sol-wrap reveal"><table class="sol-tbl"><thead><tr><th>Centre</th><th>Tests in {last}</th><th>Per working day (est.)</th><th>Pass rate</th></tr></thead><tbody>{rows}</tbody></table></div>'),
        L.sec("trend", "Over time", f"Tests taken at the centres around Bolton since {lab(ys[0])}", f"Bolton's busiest year was {peak} with {max(bn):,} tests. Red: Bolton.", card("chB"), alt=True),
        L.sec("so", "So what?", "Why volume matters", "", L.cards([("bi-hourglass-split", "Waits", f'A busy centre usually has a longer queue. See the <a href="driving-test-waiting-times-bolton.html">book-by planner</a> for current waits.'),
              ("bi-bar-chart", "Pass rates", f'Compare <a href="{B.F_CMP}">all seven centres</a> on DVSA {Y} data.')])),
        B.photos((3, 7, 9), "Recent DriveSQ passes"), more(F_BUSY), B.sources(("dvsa", "finder"), NOTE)]
    faqs = [("How busy is Bolton driving test centre?", f"{n['bolton']:,} car tests in {last}, about {round(n['bolton'] / 253)} every working day, which ranks {rank} of the {len(NEAR)} centres around Bolton."),
            ("Is Bolton the busiest test centre near Manchester?", f"Among the seven centres around Bolton, the busiest in {last} was {SHORT[order[0]]} with {n[order[0]]:,} tests.")]
    data = {"labels": [lab(y) for y in ys], "series": series, "names": SHORT}
    script = """var ser=Object.keys(D.series).map(function(k){return{name:D.names[k],color:k==='bolton'?'#D10A11':'#cbd5e1',pts:D.labels.map(function(l,i){return[l,D.series[k][i]];})};});
ser.sort(function(a,b){return a.name==='Bolton'?1:b.name==='Bolton'?-1:0;});DSQCharts.line(document.getElementById('chB'),{label:'Tests per year',unit:'',digits:0,min:0,series:ser});"""
    hero = L.hero("Official DVSA data · Bolton", '<span class="w">How Busy Is</span> <span class="w w--red">Bolton</span> <span class="w">Test Centre?</span>', "tests taken each year, against the six centres around it",
                  [("bi-people", f"{n['bolton']:,} tests in {last}"), ("bi-calendar-week", f"~{round(n['bolton'] / 253)} a working day"), ("bi-shield-check", "DVSA official")], [("red", "#table", "bi-table", "See the numbers"), ("ghost", "#book", "bi-calendar-check-fill", "Book lessons")])
    desc = f"How busy is Bolton driving test centre? {n['bolton']:,} car tests in {last} (about {round(n['bolton'] / 253)} a working day), ranked against six nearby centres from DVSA data."
    return f_(F_BUSY, page(F_BUSY, "How busy is Bolton test centre", "How Busy Is Bolton Driving Test Centre? (DVSA) | DriveSQ", desc,
                           "how busy is bolton driving test centre, bolton test centre number of tests, bolton driving test centre size", hero, secs, faqs, data, script, (3, 7, 9)))


# ───────────── the app ─────────────
F_APP = "driving-lesson-app-bolton.html"
APPSTORE = "https://apps.apple.com/gb/app/id6840467373"


def app_page():
    th = B.X["theory"]["centres"]["Bolton"]["years"][Y]
    secs = [
        kpis([(700, 0, "+", "theory practice questions"), (14, 0, "", "full timed mock tests"), (14, 0, "", "official theory categories"), (0, 0, "", "£ extra: free with your lessons")]),
        L.sec("get", "Get the app", "DriveSQ Portal: the iPhone app for Bolton learners",
              "Free for every DriveSQ learner. Install it from the App Store, or use the same portal in any phone or computer browser (Android included). You sign in with your phone number.",
              f'<div class="dsqx-ctas"><a class="dsqx-btn dsqx-btn--red" href="{APPSTORE}" target="_blank" rel="noopener"><i class="bi bi-apple me-1"></i>Download on the App Store</a><a class="dsqx-btn dsqx-btn--ghost" href="student.html"><i class="bi bi-box-arrow-in-right me-1"></i>Open in your browser</a><a class="dsqx-btn dsqx-btn--ghost" href="drivesq-student-portal.html"><i class="bi bi-phone me-1"></i>See inside the portal</a></div>'),
        L.sec("learn", "Learn", "Theory test practice", f"Only {th['p']}% of car theory tests at the Bolton centre were passes in {Y}. Practising in the app is the cheapest way to beat that.",
              L.cards([("bi-journal-check", "700+ questions", "DVSA-style questions across all 14 official categories, each with an explanation."),
                       ("bi-stopwatch", "14 mock tests", "Full 50-question timed mocks with instant results, so you know when to book."),
                       ("bi-camera-video", "Hazard perception", "Practise spotting developing hazards."),
                       ("bi-wifi-off", "Offline", "Revise on the bus with no signal."),
                       ("bi-graph-up-arrow", "Progress", "See your scores and weak categories over time.")]), alt=True),
        L.sec("lessons", "Your lessons", "Lessons, reminders and chat", "The part of the app that makes learning with DriveSQ easier day to day.",
              L.cards([("bi-calendar-event", "Your lessons in one place", "Lessons your instructor books show up in the app, with date, time and pick-up."),
                       ("bi-bell", "Reminders", "A notification before each lesson, and when a lesson is changed."),
                       ("bi-chat-dots", "Message your instructor", "Ask a quick question or tell them you are running late, without hunting for their number."),
                       ("bi-flag", "Test date and result", "Keep your test date and centre with you, with a countdown."),
                       ("bi-card-checklist", "Test readiness", "A checklist your instructor updates as you improve.")])),
        L.sec("bolton", "For Bolton", "Built around Bolton data", "", L.cards([("bi-graph-up", "Know the odds", f'<a href="{B.F_TH}">Bolton theory pass rates</a> · <a href="{F_THH}">history</a>'),
              ("bi-geo-alt", "Know the centre", f'<a href="{B.F_TC}">Bolton test centre data</a> · <a href="bolton-driving-test-routes-guide.html">test routes guide</a>'),
              ("bi-calculator", "Plan it", f'<a href="{F_HOW}">How many lessons do I need?</a> · <a href="driving-test-waiting-times-bolton.html">book-by planner</a>')]), alt=True),
        B.photos((0, 4, 7), "Recent DriveSQ passes"), more(F_APP), B.sources(("dvsa", "theory"), NOTE)]
    faqs = [("Is there a driving lesson app for Bolton learners?", "Yes. The DriveSQ Portal is free for every DriveSQ learner, on the App Store for iPhone and in any browser on Android or a computer."),
            ("Does the app cost anything?", "No. It is free with your lessons."),
            ("What can I do in the DriveSQ app?", "Practise 700+ theory questions, sit 14 timed mock tests, train hazard perception, see your lessons and reminders, message your instructor and track your test date and progress."),
            ("Is there an Android app?", "Not yet. Android users sign in to the same portal in their phone's browser.")]
    hero = L.hero("DriveSQ Portal · Bolton", '<span class="w">The Driving</span> <span class="w w--red">Lesson App</span> <span class="w">Bolton.</span>', "theory practice, mock tests, your lessons and your instructor in one free app",
                  [("bi-apple", "iPhone app"), ("bi-journal-check", "700+ questions"), ("bi-bell", "Lesson reminders")], [("red", "#get", "bi-apple", "Get the app"), ("ghost", "#book", "bi-calendar-check-fill", "Book lessons")])
    desc = "DriveSQ Portal, the free driving lesson and theory test app for Bolton learners: 700+ questions, 14 mock tests, lesson reminders and instructor chat."
    return f_(F_APP, page(F_APP, "Driving lesson app Bolton", "Driving Lesson & Theory Test App Bolton | DriveSQ", desc,
                          "driving lesson app bolton, theory test app bolton, driving school app, learner driver app, drivesq portal app", hero, secs, faqs, {}, "", (0, 4, 7), ds=False))


# ───────────── Greater Manchester league table ─────────────
F_GM = "easiest-driving-test-centre-greater-manchester.html"


def gm_rank():
    ks = list(C)
    nm = {k: B.SHORT.get(k) or C[k]["name"].split(" (")[0] for k in ks}
    cur = {k: C[k]["years"][Y] for k in ks}
    order = sorted(ks, key=lambda k: -cur[k]["p"]); rank = order.index("bolton") + 1
    def row(i, k):
        c = cur[k]; w8 = lastwait(k)
        return (f'<tr{" style=" + chr(34) + "background:rgba(209,10,17,.06);font-weight:700" + chr(34) if k == "bolton" else ""}><td>{i}</td><td>{e(nm[k])}</td><td data-l="Pass rate"><b>{c["p"]}%</b></td>'
                f'<td data-l="First time">{C[k]["first"][Y]["p"]}%</td><td data-l="Automatic">{C[k]["auto"][Y]["p"]}%</td><td data-l="Median wait">{w8["med"]} wks</td><td data-l="Tests">{c["n"]:,}</td></tr>')
    rows = "".join(row(i + 1, k) for i, k in enumerate(order))
    top, bot = order[0], order[-1]
    wo = sorted(ks, key=lambda k: lastwait(k)["med"])
    items = [{"label": nm[k], "value": cur[k]["p"], "hi": k == "bolton"} for k in order]
    secs = [
        kpis([(cur["bolton"]["p"], 1, "%", "Bolton pass rate"), (rank, 0, f" of {len(ks)}", "Bolton's rank on pass rate"), (cur[top]["p"], 1, "%", f"highest: {nm[top]}"), (cur[bot]["p"], 1, "%", f"lowest: {nm[bot]}")]),
        L.sec("table", "League table", f"Greater Manchester driving test centres ranked by pass rate, {Y}", f"The {len(ks)} centres in DVSA's data around Greater Manchester and East Lancashire. Median wait is DVSA's figure for {lastwait('bolton')['mo'].replace('-', ' ')}. Bolton is highlighted.",
              f'<div class="sol-wrap reveal"><table class="sol-tbl"><thead><tr><th>#</th><th>Centre</th><th>Pass rate</th><th>First time</th><th>Automatic</th><th>Median wait</th><th>Tests</th></tr></thead><tbody>{rows}</tbody></table></div>'),
        L.sec("chart", "At a glance", "Pass rate by centre", "Red: Bolton.", card("chR"), alt=True),
        L.sec("wait", "Shortest waits", "Which centre has the shortest wait?", "", L.cards([("bi-hourglass-split", f"{nm[k]}: {lastwait(k)['med']} weeks", f"Pass rate {cur[k]['p']}%") for k in wo[:3]])),
        L.sec("easy", "Easiest?", "Is 'easiest test centre' the right question?", "", L.cards([("bi-people", "Different candidates", "Pass rates reflect who takes the test, not only the roads."), ("bi-geo-alt", "Distance matters", f'A Bolton test can only be moved to Atherton, Bury or Cheetham Hill. <a href="{B.F_CMP}">Compare the seven centres around Bolton</a>.'), ("bi-bullseye", "Be ready", "Book when your mock tests and instructor say you are consistent.")]), alt=True),
        B.photos((1, 5, 9), "Recent DriveSQ passes"), more(F_GM), B.sources(("dvsa", "finder"), NOTE)]
    faqs = [("Which driving test centre has the highest pass rate in Greater Manchester?", f"{nm[top]} at {cur[top]['p']}% in {Y}, on DVSA data for the {len(ks)} centres around Greater Manchester."),
            ("Where does Bolton rank?", f"{rank} of {len(ks)} on pass rate ({cur['bolton']['p']}%), against a top of {cur[top]['p']}% and a bottom of {cur[bot]['p']}%."),
            ("Which centre has the shortest wait?", f"{nm[wo[0]]}, at {lastwait(wo[0])['med']} weeks (latest DVSA median).")]
    data = {"items": items}
    script = "DSQCharts.bars(document.getElementById('chR'),D.items,{unit:'%',max:80});"
    hero = L.hero("Official DVSA data · Greater Manchester", '<span class="w">Easiest Test Centre</span> <span class="w w--red">Greater</span> <span class="w">Manchester?</span>', f"all {len(ks)} centres ranked on DVSA {Y} data",
                  [("bi-trophy", f"Bolton ranks {rank} of {len(ks)}"), ("bi-hourglass-split", "Waits"), ("bi-shield-check", "DVSA official")], [("red", "#table", "bi-table", "See the league table"), ("ghost", "#book", "bi-calendar-check-fill", "Book lessons")])
    desc = f"Greater Manchester driving test centres ranked on DVSA {Y} data: {nm[top]} {cur[top]['p']}%, Bolton {cur['bolton']['p']}% ({rank} of {len(ks)}), plus waits and tests."
    return f_(F_GM, page(F_GM, "Test centres ranked", "Easiest Driving Test Centre in Greater Manchester | DriveSQ", desc,
                         "easiest driving test centre greater manchester, driving test pass rate manchester centres, best test centre near manchester, bolton test centre rank", hero, secs, faqs, data, script, (1, 5, 9)))


def link_existing():
    chip = '<a href="bolton-driving-test-centre-pass-rate-wait-time.html">Bolton test centre data</a>'
    n = 0; names = {f for f, _ in NEW}
    for fn in sorted(os.listdir(HERE)):
        if not fn.endswith(".html") or fn in names: continue
        p = os.path.join(HERE, fn); h = open(p, encoding="utf-8").read()
        add = "".join(f'<a href="{f}">{e(t)}</a>' for f, t in NEW if f'href="{f}"' not in h)
        if chip in h and add: open(p, "w", encoding="utf-8").write(h.replace(chip, chip + add, 1)); n += 1
    return n


def link_hubs():
    """one idempotent 'More Bolton guides' block on every page that already carries the Bolton data block (the hubs / service pages)"""
    a, z = "<!-- DSQ-BOLTON-GUIDES -->", "<!-- /DSQ-BOLTON-GUIDES -->"
    chips = "".join(f'<a href="/{f}" style="display:inline-block;margin:0 8px 8px 0;padding:7px 14px;border:1px solid #e5e7eb;border-radius:999px;font-size:.86rem;color:#111;text-decoration:none">{e(t)}</a>' for f, t in NEW)
    blk = (a + '<section style="padding:10px 16px 30px"><div style="max-width:1100px;margin:0 auto"><h2 style="font-family:Oswald,sans-serif;font-size:1.4rem">More Bolton guides, data and tools</h2>'
           '<p style="font-size:.9rem;color:#555">Test centre data, postcode areas, the free app and everything else for learning to drive in Bolton.</p>' + chips + "</div></section>" + z)
    n = 0
    for fn in sorted(os.listdir(HERE)):
        if not fn.endswith(".html"): continue
        p = os.path.join(HERE, fn); h = open(p, encoding="utf-8").read()
        if "</main>" not in h or ("<!-- DSQ-BOLTON-DATA -->" not in h and not ("bolton" in fn and 'class="sol-' not in h)): continue
        new = re.sub(re.escape(a) + ".*?" + re.escape(z), lambda m: blk, h, flags=re.S) if a in h else h.replace("</main>", blk + "</main>", 1)
        if new != h: open(p, "w", encoding="utf-8").write(new); n += 1
    return n


def main():
    out = dict([district(d, i) for i, d in enumerate(DISTRICTS)] + [history(), how_many(), dark(), theory_hist(), busy(), app_page(), gm_rank()])
    for f, h in out.items(): open(os.path.join(HERE, f), "w", encoding="utf-8").write(h)
    sm = os.path.join(HERE, "sitemap-1.xml"); x = open(sm, encoding="utf-8").read()
    for f in out:
        loc = f"<loc>{L.SITE}/{f}</loc>"
        x = re.sub(re.escape(loc) + r"<lastmod>[^<]*</lastmod>", loc + f"<lastmod>{TODAY}</lastmod>", x) if loc in x else x.replace("</urlset>", f"  <url>{loc}<lastmod>{TODAY}</lastmod></url>\n</urlset>")
    open(sm, "w", encoding="utf-8").write(x)
    print("wrote", len(out), "pages | linked from", link_existing(), "pages | hubs", link_hubs())


if __name__ == "__main__":
    main()
