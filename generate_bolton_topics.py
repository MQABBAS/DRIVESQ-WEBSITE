#!/usr/bin/env python3
"""DriveSQ — four Bolton topic pages built from DVSA's official test-centre tables (_data/dvsa_centres_gm.json).
Each answers one question a Bolton learner actually searches, with analysis that is not on any other page:
  driving-test-pass-rate-by-age-bolton.html        ages 17-25 x the 7 centres around Bolton (heatmap) + 'best centre for my age' picker
  automatic-vs-manual-pass-rate-bolton.html        manual (derived) vs automatic at all 7 centres + how fast automatic tests are growing
  first-time-pass-rate-bolton.html                 first attempts vs RETAKES at Bolton (retake pass rate derived from DVSA totals), zero-fault passes
  driving-test-waiting-times-bolton.html           'book by' planner: pick the date you want to pass by, see which centre can deliver
Run:  python3 generate_bolton_topics.py        (adds the pages to sitemap-1.xml and links them from the Bolton pages)"""
import importlib.util, json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
_s = importlib.util.spec_from_file_location("gb", os.path.join(HERE, "generate_bolton.py"))
B = importlib.util.module_from_spec(_s); _s.loader.exec_module(B)
L, e, kpis, card, C, NAT, Y, SHORT, NEAR, COLS, lastwait, lab = B.L, B.e, B.kpis, B.card, B.C, B.NAT, B.Y, B.SHORT, B.NEAR, B.COLS, B.lastwait, B.lab
TODAY = "2026-12-06"
F_AGE, F_AM, F_FIRST, F_WAIT = ("driving-test-pass-rate-by-age-bolton.html", "automatic-vs-manual-pass-rate-bolton.html",
                                "first-time-pass-rate-bolton.html", "driving-test-waiting-times-bolton.html")
NEW = [(F_AGE, "Pass rate by age in Bolton"), (F_AM, "Automatic vs manual pass rates in Bolton"), (F_FIRST, "First-time pass rate in Bolton"), (F_WAIT, "Bolton test waiting times planner")]
NOTE = "Official statistics on GOV.UK (Open Government Licence v3.0). Checked December 2026."


def more(exclude):
    """the other new pages, then the usual Bolton links"""
    own = L.chips([(f, t) for f, t in NEW if f != exclude])
    return B.more(exclude).replace('<div class="sol-chips">', '<div class="sol-chips">' + "".join(f'<a href="{f}">{e(t)}</a>' for f, t in NEW if f != exclude), 1) if own else B.more(exclude)


def kt(k): return f'<a href="{B.F_CMP}">{e(SHORT[k])}</a>'


def split(k, y):
    """manual pass rate is derived: DVSA publishes all tests and automatic tests separately"""
    t, a = C[k]["years"].get(y), C[k]["auto"].get(y)
    if not t or not a or not a.get("n"): return None
    ap = round(a["n"] * a["p"] / 100); mn = t["n"] - a["n"]; mp = t["pass"] - ap
    return {"auto": a["p"], "manual": round(100 * mp / mn, 1) if mn else None, "share": round(100 * a["n"] / t["n"], 1), "an": a["n"], "mn": mn}


def page(f, crumb, title, desc, kw, hero, secs, faqs, data, script, picks):
    return B.build(f, crumb, title, desc, kw, hero, secs, faqs, data, script, [B.dataset(title.split(" | ")[0], desc, "Driver and Vehicle Standards Agency", B.SRC["dvsa"][1])], picks)


# ─────────────────────────── 1. pass rate by age ───────────────────────────
def by_age():
    ages = [str(a) for a in range(17, 26)]
    grid = {k: {a["age"]: a["p"] for a in C[k]["age"]} for k in NEAR}
    cnt = {k: {a["age"]: a["n"] for a in C[k]["age"]} for k in NEAR}

    def comb(age):
        rows = [(cnt[k][age], grid[k][age]) for k in NEAR if cnt[k].get(age)]
        n = sum(r[0] for r in rows); return round(sum(r[0] * r[1] for r in rows) / n, 1) if n else None
    combined = {a: comb(a) for a in ages}
    lo, hi = 35.0, 80.0
    bg = lambda v: "#f3f4f6" if v is None else f"rgba(209,10,17,{0.08 + 0.62 * max(0, min(1, (v - lo) / (hi - lo))):.2f})"
    head = "".join(f"<th>{a}</th>" for a in ages)
    body = "".join(f'<tr{" style=" + chr(34) + "font-weight:700" + chr(34) if k == "bolton" else ""}><td>{e(SHORT[k])}</td>' + "".join(
        f'<td style="background:{bg(grid[k].get(a))};text-align:center;font-weight:600">{grid[k][a] if grid[k].get(a) is not None else "—"}</td>' for a in ages) + "</tr>" for k in NEAR)
    body += '<tr><td><b>All 7 combined</b></td>' + "".join(f'<td style="text-align:center;font-weight:800">{combined[a]}</td>' for a in ages) + "</tr>"
    b = C["bolton"]; bp = {a["age"]: a for a in b["age"]}
    rank = lambda age: sorted(NEAR, key=lambda k: -(grid[k].get(age) or 0)).index("bolton") + 1
    bolton_above = [a for a in ages if bp[a]["p"] > combined[a]]
    best17 = max(NEAR, key=lambda k: grid[k].get("17") or 0); worst25 = min(NEAR, key=lambda k: grid[k].get("25") or 99)
    bn = sum(a["n"] for a in b["age"]); under20 = sum(bp[a]["n"] for a in ("17", "18", "19")); u20p = round(100 * under20 / bn)
    drop = round(bp["17"]["p"] - bp["20"]["p"], 1)
    tool = ('<div class="sol-card reveal" style="padding:22px"><label style="font-size:.95rem;font-weight:600">Your age <select id="agSel" class="form-select" style="max-width:160px;display:inline-block;margin-left:8px">'
            + "".join(f'<option{" selected" if a == "18" else ""}>{a}</option>' for a in ages) + '</select></label><div id="agNote" class="small text-muted mt-2"></div><div id="agOut" style="margin-top:12px"></div></div>')
    secs = [
        kpis([(bp["17"]["p"], 1, "%", "Bolton, age 17"), (bp["25"]["p"], 1, "%", "Bolton, age 25"), (u20p, 0, "%", "of Bolton tests are taken by under-20s"), (rank("17"), 0, "", f"Bolton's rank for 17s (of {len(NEAR)} centres)")]),
        L.sec("tool", "Your age", "Which test centre near Bolton suits your age?", "Pick your age: the seven centres re-sort on DVSA's 2025-26 pass rates for that age.", tool),
        L.sec("heatmap", "Heatmap", f"Pass rate by age at every centre around Bolton ({Y})", "Darker red = higher pass rate. DVSA only publishes ages 17 to 25 by centre. Bolton is in bold.",
              f'<div class="sol-wrap reveal"><table class="sol-tbl"><thead><tr><th>Centre</th>{head}</tr></thead><tbody>{body}</tbody></table></div>', alt=True),
        L.sec("bolton", "Bolton in detail", f"At Bolton, a 17-year-old is {drop} points more likely to pass than a 20-year-old",
              f"Bolton beat the seven-centre average at {len(bolton_above)} of the 9 ages ({', '.join(bolton_above)}). {u20p}% of Bolton's {bn:,} tests were taken by 17 to 19-year-olds, so a good part of Bolton's overall figure is simply its young test-takers.",
              card("chBolton", '<p class="small text-muted mt-2 mb-0">Red: Bolton · Grey: all seven centres combined (weighted by tests taken).</p>')),
        L.sec("why", "What it means", "Why do younger learners pass more often?", "",
              L.cards([("bi-1-circle", "Fresh habits", "Most 17-year-olds test soon after starting, with few bad habits picked up from years as a passenger."),
                       ("bi-calendar-check", "Regular lessons", "Many younger learners have a fixed weekly lesson and family practice; older learners often squeeze lessons around shifts and childcare."),
                       ("bi-arrow-repeat", "Retakes", f'Older age groups include more retakes, which pulls the average down. At Bolton, <a href="{F_FIRST}">around half of all tests are retakes</a>.'),
                       ("bi-person-check", "Age isn't destiny", (f"At {SHORT[worst25]} the 25-year-old pass rate was {grid[worst25]['25']}%, against {grid['bolton']['25']}% at Bolton. Where you test matters, but being properly ready matters more." if worst25 != 'bolton' else f"At Bolton the 25-year-old pass rate was {grid['bolton']['25']}%, lower than the {grid['bolton']['17']}% for 17-year-olds, but the age gap is an average. Being properly ready matters more."))]) +
              f'<p class="mt-3">More Bolton data: <a href="{B.F_TC}">Bolton test centre</a> · <a href="{B.F_CMP}">centres compared</a> · <a href="{F_AM}">automatic vs manual</a> · <a href="{F_FIRST}">first-time pass rate</a></p>', alt=True),
        B.photos((5, 0, 3), "Recent DriveSQ passes"), more(F_AGE), B.sources(("dvsa", "finder", "rules"), NOTE)]
    faqs = [("What age has the highest driving test pass rate near Bolton?", f"17-year-olds: {combined['17']}% across the seven centres around Bolton in {Y} (Bolton itself {bp['17']['p']}%), falling to {combined['25']}% for 25-year-olds (DVSA)."),
            ("Which test centre near Bolton is best for 18-year-olds?", f"{C[max(NEAR, key=lambda k: grid[k]['18'])]['name']}, where 18-year-olds passed {max(grid[k]['18'] for k in NEAR)}% in {Y}. Bolton was {bp['18']['p']}%."),
            ("Do older learners fail more often in Bolton?", f"Pass rates fall from {bp['17']['p']}% at 17 to {bp['20']['p']}% at 20 at Bolton, then level off around {bp['22']['p']}% at 22 and {bp['25']['p']}% at 25. Older groups include more retakes, so it is not only about ability."),
            ("Does DVSA publish pass rates for over-25s by test centre?", "No. The by-centre age table stops at 25. Over-25s are included in each centre's overall pass rate.")]
    data = {"grid": grid, "names": SHORT, "bolton": [bp[a]["p"] for a in ages], "all": [combined[a] for a in ages], "ages": ages, "cnt": cnt}
    script = """function u(){var a=document.getElementById('agSel').value,it=Object.keys(D.grid).filter(function(k){return D.grid[k][a]!=null;}).sort(function(x,y){return D.grid[y][a]-D.grid[x][a];}).map(function(k,i){return{label:D.names[k],value:D.grid[k][a],hi:i===0,note:(D.cnt[k][a]||0).toLocaleString('en-GB')+' tests'};});
DSQCharts.bars(document.getElementById('agOut'),it,{unit:'%',max:85});var r=it.map(function(x){return x.label;}).indexOf('Bolton')+1;document.getElementById('agNote').textContent='Age '+a+': Bolton ranks '+r+' of '+it.length+' for pass rate.';}
document.getElementById('agSel').addEventListener('change',u);u();
DSQCharts.line(document.getElementById('chBolton'),{label:'Pass rate by age',unit:'%',min:30,series:[{name:'Bolton',color:'#D10A11',pts:D.ages.map(function(l,i){return[l,D.bolton[i]];})},{name:'All seven centres',color:'#555',dash:1,pts:D.ages.map(function(l,i){return[l,D.all[i]];})}]});"""
    hero = L.hero("Official DVSA data · Bolton", '<span class="w">Pass Rate</span> <span class="w w--red">by Age</span> <span class="w">Bolton.</span>', "ages 17 to 25 at all seven centres around Bolton",
                  [("bi-person", "Ages 17–25"), ("bi-grid-3x3", "Heatmap"), ("bi-sliders", "Best centre for your age")], [("red", "#tool", "bi-sliders", "Pick your age"), ("ghost", "#book", "bi-calendar-check-fill", "Book lessons")])
    desc = f"Driving test pass rate by age (17–25) at Bolton and the six centres around it, from official DVSA {Y} data. Bolton 17-year-olds: {bp['17']['p']}%."
    return F_AGE, page(F_AGE, "Pass rate by age", "Driving Test Pass Rate by Age: Bolton (DVSA 2026) | DriveSQ", desc,
                       "bolton driving test pass rate by age, pass rate 17 year olds bolton, best test centre for 17 year olds near bolton, driving test age bolton, bolton test centre age", hero, secs, faqs, data, script, (5, 0, 3))


# ─────────────────────────── 2. automatic vs manual ───────────────────────────
def auto_manual():
    cur = {k: split(k, Y) for k in NEAR}
    gbt, gba = NAT["years"][Y], NAT["auto"][Y]
    gbm = round(100 * (gbt["n"] * gbt["p"] / 100 - gba["n"] * gba["p"] / 100) / (gbt["n"] - gba["n"]), 1)
    years = [y for y in sorted(NAT["years"]) if y >= "2015-16" and y in NAT["auto"]]
    share = {k: [(split(k, y) or {}).get("share") for y in years] for k in NEAR}
    gbshare = [round(100 * NAT["auto"][y]["n"] / NAT["years"][y]["n"], 1) for y in years]
    rows = "".join(f'<tr{" style=" + chr(34) + "font-weight:700;background:rgba(209,10,17,.06)" + chr(34) if k == "bolton" else ""}><td>{e(SHORT[k])}</td><td><b>{cur[k]["manual"]}%</b></td><td><b>{cur[k]["auto"]}%</b></td><td>{cur[k]["manual"] - cur[k]["auto"]:+.1f}</td><td>{cur[k]["share"]}%</td><td>{cur[k]["an"]:,}</td></tr>' for k in NEAR)
    rows += f'<tr><td><b>Great Britain</b></td><td>{gbm}%</td><td>{gba["p"]}%</td><td>{gbm - gba["p"]:+.1f}</td><td>{round(100 * gba["n"] / gbt["n"], 1)}%</td><td>{gba["n"]:,}</td></tr>'
    bo = cur["bolton"]; first_y = next(y for y in years if (split("bolton", y) or {}).get("share"))
    bs0 = split("bolton", first_y)["share"]
    gap_all = sorted(NEAR, key=lambda k: cur[k]["manual"] - cur[k]["auto"])
    secs = [
        kpis([(bo["manual"], 1, "%", "Bolton manual pass rate (derived)"), (bo["auto"], 1, "%", "Bolton automatic pass rate"), (bo["share"], 1, "%", "of Bolton tests are now automatic"), (gba["p"], 1, "%", "automatic, Great Britain")]),
        L.sec("compare", "Side by side", f"Manual vs automatic at the seven centres around Bolton ({Y})", "Red: automatic. Grey: manual. Every value is shown.", card("chAM")),
        L.sec("table", "The numbers", "The full table", "Manual pass rate = all passes minus automatic passes, divided by manual tests (DVSA publishes totals and automatic tests separately). Gap = manual minus automatic, in points.",
              f'<div class="sol-wrap reveal"><table class="sol-tbl"><thead><tr><th>Centre</th><th>Manual</th><th>Automatic</th><th>Gap (pts)</th><th>Automatic share</th><th>Automatic tests</th></tr></thead><tbody>{rows}</tbody></table></div>', alt=True),
        L.sec("trend", "The switch to automatic", f"Bolton went from {bs0}% automatic tests in {first_y} to {bo['share']}% in {Y}", "Automatic share of all car tests, each year since 2015-16. Dashed black: Great Britain.", card("chShare")),
        L.sec("choose", "Manual or automatic?", "Which should you learn in?", f"Bolton's gap between the two was {bo['manual'] - bo['auto']:.1f} points in {Y}; it was widest at {SHORT[gap_all[-1]]} ({cur[gap_all[-1]]['manual'] - cur[gap_all[-1]]['auto']:.1f}) and narrowest at {SHORT[gap_all[0]]} ({cur[gap_all[0]]['manual'] - cur[gap_all[0]]['auto']:.1f}).",
              L.cards([("bi-gear", "Automatic", "Fewer controls to master, often fewer hours to test standard, but a licence for automatic cars only. All electric cars are automatic."),
                       ("bi-gear-wide-connected", "Manual", "A licence for both. Manual pass rates are usually a little higher, partly because of who chooses each."),
                       ("bi-cash", "Same price at DriveSQ", '£35/hr either way. See <a href="driving-lesson-prices-bolton.html">Bolton prices</a> and the <a href="automatic-driving-lessons-bolton.html">automatic lessons page</a>.'),
                       ("bi-question-circle", "Still unsure?", '<a href="manual-or-automatic-decider.html">Try the manual or automatic decider</a>.')]) +
              f'<p class="mt-3">More Bolton data: <a href="{B.F_TC}">Bolton test centre</a> · <a href="{F_AGE}">pass rate by age</a> · <a href="{F_FIRST}">first-time pass rate</a></p>', alt=True),
        B.photos((1, 7, 8), "Recent DriveSQ passes"), more(F_AM), B.sources(("dvsa", "finder"), NOTE)]
    faqs = [("Is the automatic driving test pass rate lower at Bolton?", f"Yes, slightly: automatic tests passed {bo['auto']}% at Bolton in {Y} against about {bo['manual']}% for manual (DVSA). Across Great Britain it was {gba['p']}% automatic and about {gbm}% manual."),
            ("How many driving tests at Bolton are automatic?", f"{bo['share']}% in {Y} ({bo['an']:,} of {bo['an'] + bo['mn']:,} tests), up from {bs0}% in {first_y}. Nationally about {round(100 * gba['n'] / gbt['n'])}% were automatic."),
            ("Is automatic easier to pass?", "It has fewer controls to learn, so many people reach test standard in fewer hours. Pass rates are a little lower, partly because of who chooses automatic."),
            ("Which test centre near Bolton has the best automatic pass rate?", f"{SHORT[max(NEAR, key=lambda k: cur[k]['auto'])]}, at {max(cur[k]['auto'] for k in NEAR)}% in {Y}. Bolton was {bo['auto']}%.")]
    data = {"names": SHORT, "cur": cur, "share": share, "gbshare": gbshare, "labels": [lab(y) for y in years], "cols": COLS, "order": NEAR}
    script = """var it=[];D.order.forEach(function(k){it.push({label:D.names[k]+' — automatic',value:D.cur[k].auto,hi:true});it.push({label:D.names[k]+' — manual',value:D.cur[k].manual});});DSQCharts.bars(document.getElementById('chAM'),it,{unit:'%',max:70});
var S=D.order.map(function(k){return{name:D.names[k],color:D.cols[k],pts:D.labels.map(function(l,i){return[l,D.share[k][i]];})};});S.push({name:'Great Britain',color:'#111',dash:1,pts:D.labels.map(function(l,i){return[l,D.gbshare[i]];})});DSQCharts.line(document.getElementById('chShare'),{label:'Automatic share of tests',unit:'%',min:0,series:S});"""
    hero = L.hero("Official DVSA data · Bolton", '<span class="w">Automatic</span> <span class="w w--red">vs</span> <span class="w">Manual.</span>', "pass rates for both at all seven centres around Bolton",
                  [("bi-gear", "Manual vs auto"), ("bi-graph-up", "Automatic share since 2015"), ("bi-bar-chart", "DVSA 2025-26")], [("red", "#compare", "bi-bar-chart", "See the comparison"), ("ghost", "#book", "bi-calendar-check-fill", "Book lessons")])
    desc = f"Automatic vs manual driving test pass rates at Bolton and nearby centres (DVSA {Y}). Bolton: {bo['auto']}% automatic, {bo['manual']}% manual."
    return F_AM, page(F_AM, "Automatic vs manual", "Automatic vs Manual Pass Rates: Bolton (DVSA 2026) | DriveSQ", desc,
                      "automatic driving test pass rate bolton, manual vs automatic pass rate, automatic driving lessons bolton, bolton automatic test, is automatic easier to pass", hero, secs, faqs, data, script, (1, 7, 8))


# ─────────────────────────── 3. first-time pass rate & retakes ───────────────────────────
def first_time():
    b = C["bolton"]; yb = b["years"][Y]; fb = b["first"][Y]
    years = [y for y in sorted(b["first"]) if y in b["years"] and y >= "2013-14"]
    fpass = lambda k, y: round(C[k]["first"][y]["n"] * C[k]["first"][y]["p"] / 100)

    def retake(k, y):
        t, f = C[k]["years"][y], C[k]["first"][y]; n = t["n"] - f["n"]
        return None if n <= 0 else {"n": n, "p": round(100 * (t["pass"] - fpass(k, y)) / n, 1), "share": round(100 * n / t["n"], 1)}
    rt = retake("bolton", Y)
    rows = {k: {"first": C[k]["first"][Y]["p"], "re": (retake(k, Y) or {}).get("p"), "share": (retake(k, Y) or {}).get("share"), "zero": C[k]["first"][Y]["zero"], "fn": C[k]["first"][Y]["n"],
                "zpk": round(1000 * C[k]["first"][Y]["zero"] / C[k]["first"][Y]["n"], 1)} for k in NEAR}
    rank = sorted(NEAR, key=lambda k: -rows[k]["first"])
    tbl = "".join(f'<tr{" style=" + chr(34) + "font-weight:700;background:rgba(209,10,17,.06)" + chr(34) if k == "bolton" else ""}><td>{e(SHORT[k])}</td><td>{rows[k]["first"]}%</td><td>{rows[k]["re"]}%</td><td>{rows[k]["share"]}%</td><td>{rows[k]["zero"]}</td><td>{rows[k]["zpk"]}</td></tr>' for k in rank)
    hist_f = [b["first"][y]["p"] for y in years]; hist_a = [b["years"][y]["p"] for y in years]
    gbf = NAT["first"][Y]
    secs = [
        kpis([(fb["p"], 1, "%", f"pass first time at Bolton ({fb['n']:,} first attempts)"), (rt["p"], 1, "%", f"pass a retake ({rt['n']:,} retakes)"), (rt["share"], 0, "%", "of Bolton tests are retakes"), (fb["zero"], 0, "", "passed first time with zero faults")]),
        L.sec("split", "First time vs retake", f"{rt['share']:.0f}% of the tests at Bolton are retakes", f"DVSA publishes every test and every first attempt separately, so the difference is the retakes: {rt['n']:,} of {yb['n']:,} tests in {Y}. First attempts passed {fb['p']}%; retakes passed {rt['p']}%.",
              L.cards([("bi-1-circle", "First attempt", f"{fb['n']:,} tests, {fb['p']}% passed. Great Britain: {gbf['p']}%."),
                       ("bi-arrow-repeat", "Retakes", f"{rt['n']:,} tests, {rt['p']}% passed. Every retake is another fee, another wait ({lastwait('bolton')['med']} weeks at the latest DVSA median) and more lessons."),
                       ("bi-stars", "Zero faults", f"{fb['zero']} Bolton learners passed first time with no driving faults at all: about {rows['bolton']['zpk']} in every 1,000 first attempts.")])),
        L.sec("trend", "Thirteen years", "First-time pass rate against all tests at Bolton", "Red: first attempts. Grey dashed: all tests including retakes. The lines sit close together: a retake passes only slightly less often, but it costs another fee and another wait.",
              card("chTrend"), alt=True),
        L.sec("table", "Around Bolton", f"First attempts, retakes and zero-fault passes at the seven centres ({Y})", "Retake pass rate is derived from DVSA totals: (all passes − first-time passes) ÷ (all tests − first attempts).",
              f'<div class="sol-wrap reveal"><table class="sol-tbl"><thead><tr><th>Centre</th><th>First time</th><th>Retake</th><th>Retakes (share of tests)</th><th>Zero-fault passes</th><th>Zero-fault per 1,000 first attempts</th></tr></thead><tbody>{tbl}</tbody></table></div>'),
        L.sec("how", "Passing first time", "What first-time passers do differently", "",
              L.cards([("bi-clipboard-check", "They test when ready", 'Our mock tests copy the real thing on roads around the centre. We book the test when mocks say you are ready, not when a date appears. See the <a href="bolton-driving-test-routes-guide.html">Bolton test routes guide</a>.'),
                       ("bi-eye", "They drill observations", "Most test faults are about observation and judgement at junctions and roundabouts, not clutch control."),
                       ("bi-hourglass-split", "They plan around the wait", f'With a median wait of {lastwait("bolton")["med"]} weeks, booking early matters: use the <a href="{F_WAIT}">Bolton book-by planner</a>.'),
                       ("bi-phone", "They revise on their phone", 'The free <a href="drivesq-student-portal.html">DriveSQ Student Portal</a> has 700+ theory questions and 14 mock tests for every learner.')]) +
              f'<p class="mt-3">More Bolton data: <a href="{B.F_TC}">Bolton test centre</a> · <a href="{F_AGE}">pass rate by age</a> · <a href="{F_AM}">automatic vs manual</a></p>', alt=True),
        B.photos((4, 9, 6), "Recent DriveSQ passes"), more(F_FIRST), B.sources(("dvsa", "rules", "release"), NOTE)]
    faqs = [("What is the first-time pass rate at Bolton driving test centre?", f"{fb['p']}% in {Y}: {fb['n']:,} first attempts, with {fb['zero']} passing first time with zero faults (DVSA). Great Britain: {gbf['p']}%."),
            ("Do retakes pass more or less often at Bolton?", f"On DVSA's totals, retakes passed {rt['p']}% against {fb['p']}% for first attempts in {Y}. Retakes made up {rt['share']:.0f}% of Bolton's tests."),
            ("How many people pass their test first time with no faults?", f"At Bolton, {fb['zero']} of {fb['n']:,} first attempts in {Y} (about {rows['bolton']['zpk']} per 1,000). Nationally {gbf['zero']:,} of {gbf['n']:,}."),
            ("Which centre near Bolton has the best first-time pass rate?", f"{SHORT[rank[0]]}, at {rows[rank[0]]['first']}% in {Y}. Bolton was {rows['bolton']['first']}% ({rank.index('bolton') + 1} of {len(NEAR)}).")]
    data = {"years": [lab(y) for y in years], "first": hist_f, "all": hist_a}
    script = """DSQCharts.line(document.getElementById('chTrend'),{label:'Bolton pass rate',unit:'%',min:30,series:[{name:'First attempts',color:'#D10A11',pts:D.years.map(function(l,i){return[l,D.first[i]];})},{name:'All tests',color:'#555',dash:1,pts:D.years.map(function(l,i){return[l,D.all[i]];})}]});"""
    hero = L.hero("Official DVSA data · Bolton", '<span class="w">First-Time</span> <span class="w w--red">Pass Rate</span> <span class="w">Bolton.</span>', "first attempts, retakes and zero-fault passes at Bolton test centre",
                  [("bi-1-circle", f"{fb['p']}% first time"), ("bi-arrow-repeat", f"{rt['share']:.0f}% retakes"), ("bi-stars", f"{fb['zero']} zero-fault passes")], [("red", "#split", "bi-bar-chart", "See the data"), ("ghost", "#book", "bi-calendar-check-fill", "Book lessons")])
    desc = f"Bolton first-time driving test pass rate: {fb['p']}% in {Y}, retakes {rt['p']}%, {fb['zero']} zero-fault passes. Official DVSA data."
    return F_FIRST, page(F_FIRST, "First-time pass rate", "First-Time Pass Rate at Bolton Test Centre | DriveSQ", desc,
                         "bolton first time pass rate, bolton driving test retake pass rate, zero fault pass bolton, pass first time bolton, how many fail driving test bolton", hero, secs, faqs, data, script, (4, 9, 6))


# ─────────────────────────── 4. waiting times: the book-by planner ───────────────────────────
def waits():
    rec = {k: lastwait(k) for k in NEAR}; wm = rec["bolton"]["mo"].replace("-", " ")
    series = {k: [x for x in C[k]["waits"] if x["med"] is not None and (x["mo"].endswith("2025") or x["mo"].endswith("2026"))] for k in NEAR}
    labs = [x["mo"][:3] + " " + x["mo"][-2:] for x in series["bolton"]]
    bw = [x["med"] for x in series["bolton"]]; lo, hi = min(bw), max(bw)
    lo_m = series["bolton"][bw.index(lo)]["mo"].replace("-", " "); hi_m = series["bolton"][bw.index(hi)]["mo"].replace("-", " ")
    fast = min(NEAR, key=lambda k: rec[k]["med"])
    rows = {k: {"name": SHORT[k], "med": rec[k]["med"], "in7": rec[k].get("in7"), "p": C[k]["years"][Y]["p"]} for k in NEAR}
    tool = ('<div class="sol-card reveal" style="padding:22px"><b style="font-family:Oswald,sans-serif;font-size:1.1rem">When do you want to have passed by?</b><p class="sol-note mb-2">Pick a date. We count back using DVSA\'s latest median wait at each centre.</p>'
            '<div style="display:flex;gap:12px;flex-wrap:wrap;align-items:flex-end"><label style="font-size:.85rem;font-weight:600">Pass by<input id="pbDate" type="date" class="form-control" style="max-width:190px"></label>'
            '<label style="font-size:.85rem;font-weight:600">Allow for a retake<select id="pbRetake" class="form-select" style="max-width:240px"><option value="0">No, I plan to pass first time</option><option value="1">Yes, leave time for one retake</option></select></label></div>'
            '<div id="pbOut" style="margin-top:16px"></div></div>')
    secs = [
        kpis([(rec["bolton"]["med"], 1, " wks", f"Bolton median wait, {wm}"), (rec[fast]["med"], 1, " wks", f"shortest nearby: {SHORT[fast]}"), (lo, 1, " wks", f"Bolton's lowest since 2025 ({lo_m})"), (hi, 1, " wks", f"Bolton's highest since 2025 ({hi_m})")]),
        L.sec("tool", "Book-by planner", "Find the latest date to book your Bolton driving test", "Medians are DVSA statistics, not promises, so the planner adds a safety margin and tells you what it assumed.", tool),
        L.sec("chart", "Waiting times since 2025", "How the wait has moved at the seven centres", "Median weeks from booking to test, every month since January 2025 (DVSA).", card("chW"), alt=True),
        L.sec("tips", "Getting an earlier test", "What can bring your date forward", "",
              L.cards([("bi-arrow-left-right", "Move to a nearby centre", f"A Bolton booking can be moved to Atherton, Bury or Cheetham Hill, if the wait is shorter there. You get two changes per booking. See <a href=\"{B.F_CMP}\">the centres compared</a>."),
                       ("bi-bell", "Check for released dates", 'DVSA releases appointments on set dates and cancelled slots appear on GOV.UK. Only you can book, and paid "cancellation finder" services are banned.'),
                       ("bi-calendar-check", "Book before you are ready", "Booking early while you finish lessons is how most people avoid a long gap. We use mock tests to decide whether to keep the date."),
                       ("bi-cash-coin", "If DVSA cancels", "DVSA rebooks you free and you can claim expenses if it cancels with less than 3 full working days' notice (not for weather).")]) +
              f'<p class="mt-3">More Bolton data: <a href="{B.F_TC}">Bolton test centre</a> · <a href="{F_FIRST}">first-time pass rate</a> · <a href="{F_AGE}">pass rate by age</a></p>'),
        B.rules_sec(alt=True), B.photos((0, 2, 5), "Recent DriveSQ passes"), more(F_WAIT), B.sources(("dvsa", "rules", "move", "release", "cancel"), NOTE)]
    faqs = [("How long is the wait for a driving test in Bolton?", f"DVSA's median wait at Bolton was {rec['bolton']['med']} weeks in {wm}. Since January 2025 it has ranged from {lo} weeks ({lo_m}) to {hi} weeks ({hi_m})."),
            ("When should I book my driving test in Bolton?", f"Count back from the date you want to have passed by: the median wait ({rec['bolton']['med']} weeks) plus a margin, and a second wait if you allow for a retake. The planner on this page does that sum."),
            ("Which test centre near Bolton has the shortest wait?", f"In {wm}, {SHORT[fast]} had the shortest median wait ({rec[fast]['med']} weeks) of the seven centres around Bolton."),
            ("Can I move my Bolton test to get an earlier date?", "Only to one of the three nearest centres (Atherton, Bury or Cheetham Hill, per GOV.UK), and you get two changes per booking.")]
    data = {"rows": rows, "order": NEAR, "cols": COLS, "labels": labs, "ws": {k: [x["med"] for x in series[k]] for k in NEAR}, "names": SHORT, "month": wm}
    script = """var pb=document.getElementById('pbDate');var d=new Date();d.setDate(d.getDate()+120);pb.value=d.toISOString().slice(0,10);pb.min=new Date().toISOString().slice(0,10);
function fmt(x){return x.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'long',year:'numeric'});}
function plan(){var t=new Date(pb.value+'T12:00:00'),now=new Date(),out=document.getElementById('pbOut');if(isNaN(t)){out.innerHTML='';return;}
var retake=document.getElementById('pbRetake').value==='1',days=Math.round((t-now)/864e5),margin=2;
if(days<7){out.innerHTML='<div class="alert alert-warning mb-0">That is under a week away. Look for cancelled slots on GOV.UK, or pick a later date.</div>';return;}
var rows=D.order.map(function(k){var r=D.rows[k],cycle=(r.med+margin)*(retake?2:1)*7,book=new Date(t.getTime()-cycle*864e5);return{k:k,r:r,cycle:cycle,book:book,ok:book>=new Date(now.getTime()-864e5)};}).sort(function(a,b){return a.cycle-b.cycle;});
out.innerHTML='<div class="bt-rank">'+rows.map(function(x,i){return '<div><i>'+(i+1)+'</i><span><b>'+x.r.name+'</b><small>median wait '+x.r.med+' wks'+(x.r.in7!=null?' · '+Math.round(x.r.in7)+'% tested within 7 wks':'')+' · pass rate '+x.r.p+'%</small></span><b style="text-align:right;font-size:.9rem">'+(x.ok?'book by<br>'+fmt(x.book):'<span style="color:#b45309">too late<br>for this date</span>')+'</b></div>';}).join('')+'</div><p class="small text-muted mt-3 mb-0">Assumes the DVSA median for '+D.month+' plus a 2-week margin'+(retake?', counted twice to leave room for one retake':'')+'. Real waits move month to month, so check GOV.UK when you book.</p>';}
pb.addEventListener('change',plan);document.getElementById('pbRetake').addEventListener('change',plan);plan();
DSQCharts.line(document.getElementById('chW'),{label:'Median waits',min:0,digits:1,series:D.order.map(function(k){return{name:D.names[k],color:D.cols[k],pts:D.labels.map(function(l,i){return[l,D.ws[k][i]];})};})});"""
    hero = L.hero("Official DVSA data · Bolton", '<span class="w">Bolton</span> <span class="w w--red">Test Wait</span> <span class="w">Planner.</span>', "work out the latest date to book so you pass by the date you need",
                  [("bi-hourglass-split", f"{rec['bolton']['med']}-week median wait"), ("bi-calendar-check", "Book-by planner"), ("bi-bar-chart", "7 centres compared")], [("red", "#tool", "bi-calendar-check", "Plan my booking"), ("ghost", "#book", "bi-calendar-check-fill", "Book lessons")])
    desc = f"Bolton driving test waiting times ({rec['bolton']['med']}-week median, {wm}) from DVSA, plus a planner for the latest date to book your test."
    return F_WAIT, page(F_WAIT, "Waiting times planner", "Bolton Driving Test Waiting Times & Planner | DriveSQ", desc,
                        "bolton driving test waiting time, how long to wait for driving test bolton, when to book driving test bolton, bolton test centre cancellations, earliest driving test bolton", hero, secs, faqs, data, script, (0, 2, 5))


PAGES = [by_age, auto_manual, first_time, waits]


def link_existing():
    """add the four new pages next to the 'Bolton test centre data' chip on the pages that already carry it"""
    chip = '<a href="bolton-driving-test-centre-pass-rate-wait-time.html">Bolton test centre data</a>'
    add = "".join(f'<a href="{f}">{e(t)}</a>' for f, t in NEW); n = 0
    for fn in sorted(os.listdir(HERE)):
        if not fn.endswith(".html") or fn in dict(NEW): continue
        p = os.path.join(HERE, fn); h = open(p, encoding="utf-8").read()
        if chip in h and F_AGE not in h: open(p, "w", encoding="utf-8").write(h.replace(chip, chip + add, 1)); n += 1
    return n


def main():
    out = dict(fn() for fn in PAGES)
    for f, h in out.items(): open(os.path.join(HERE, f), "w", encoding="utf-8").write(h)
    sm = os.path.join(HERE, "sitemap-1.xml"); x = open(sm, encoding="utf-8").read()
    for f in out:
        loc = f"<loc>{L.SITE}/{f}</loc>"
        x = re.sub(re.escape(loc) + r"<lastmod>[^<]*</lastmod>", loc + f"<lastmod>{TODAY}</lastmod>", x) if loc in x else x.replace("</urlset>", f"  <url>{loc}<lastmod>{TODAY}</lastmod></url>\n</urlset>")
    open(sm, "w", encoding="utf-8").write(x)
    print("wrote", ", ".join(out), "| linked from", link_existing(), "pages")


if __name__ == "__main__":
    main()
