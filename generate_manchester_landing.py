#!/usr/bin/env python3
"""The main Manchester page: driving-lessons-manchester.html, the one page built to answer "driving lessons manchester".
Everything on it is sourced: DVSA results (_data/dvsa_centres_gm.json), OS Open Roads counts (_data/gm_roads.json), GOV.UK and Highway Code
rules, other schools' own published prices (checked on the date in CHECKED) and DriveSQ's own enquiry totals (ENQ, counted in the booking system;
totals only, nothing about any person). No rankings claims, no invented reviews, no test routes (DVSA does not publish them).
Run:  python3 generate_manchester_landing.py     (after generate_gm.py; before generate_resources.py)"""
import generate_gm as GMOD
from generate_gm import *            # noqa: F401,F403

F = "driving-lessons-manchester.html"
SHELL = "greater-manchester-driving-test-centres-compared.html"      # a generated page in the dark design, used as the page frame
CHECKED = "30 December 2026"
RD = json.load(open(os.path.join(HERE, "_data/gm_roads.json"), encoding="utf-8"))["roads"]
croad = lambda k: f"{k}-test-centre-roads-guide.html"
here = lambda items: [(f, t) for f, t in items if os.path.exists(os.path.join(HERE, f))]

# DriveSQ enquiries from Greater Manchester postcodes, 27 August to 30 December 2026 (booking system totals). Refresh with the query in docs/gm-data-refresh.md.
ENQ = {"n": 561, "from": "27 August", "to": "30 December 2026", "manual": 299, "auto": 246, "intensive": 10,
       "dist": [("M14", "Fallowfield, Rusholme, Moss Side", 24), ("M19", "Levenshulme, Burnage", 20), ("M22", "Wythenshawe, Northenden", 19), ("M34", "Denton, Audenshaw", 18),
                ("SK3", "Stockport: Edgeley, Cheadle Heath", 17), ("M20", "Didsbury, Withington", 16), ("M27", "Swinton, Pendlebury", 15), ("M30", "Eccles", 15),
                ("SK8", "Cheadle, Gatley", 15), ("M40", "Moston, Newton Heath", 14), ("M18", "Gorton, Abbey Hey", 14), ("SK5", "Reddish", 14)],
       "when": [("Afternoon, 12 to 6pm", 238), ("Evening, 6pm to midnight", 180), ("Morning, 6am to noon", 111), ("Night, midnight to 6am", 32)]}
# Automatic share of DriveSQ's Greater Manchester enquiries by month (booking system totals; December counted to the 30th).
AUTO_M = [("September 2026", 50, 15), ("October 2026", 52, 20), ("November 2026", 209, 105), ("December 2026", 248, 107)]
CPC = {"cheetham-hill": "M8 0", "west-didsbury": "M21 7", "sale": "M33 7", "chadderton": "OL9 9", "bredbury": "SK6 2", "bury": "BL9 6", "rochdale": "OL16 5", "bolton": "BL3 2", "atherton": "M46 0"}
pc = lambda a, b: f"{round(100 * a / b)}%"

# Other schools' Manchester pages, as shown on CHECKED. Link is nofollow: these are citations, not recommendations.
OTHERS = [("Bill Plant", "\"Lessons from £35\"; 2-hour lessons from £75", "https://www.billplant.co.uk/driving-lessons/where-to-find-us/manchester/"),
          ("driveJohnson's", "\"From £30.00 per hour\"; first 2-hour automatic lesson £60", "https://www.drivejohnsons.co.uk/learners/areas-we-cover/manchester/"),
          ("My Four Wheels", "2 hours for £66", "https://myfourwheels.co.uk/locations/manchester"),
          ("LDC", "£38 for 1 hour; £76 for 2 hours; £370 for 10 hours", "https://www.learnerdriving.com/driving-lessons/manchester"),
          ("The AA", "No price on the Manchester page", "https://www.theaa.com/driving-school/locations/manchester"),
          ("BSM", "No price on the Manchester page", "https://www.bsm.co.uk/locations/manchester")]

I.SRC.update({"hc_tram": ("The Highway Code — tramways, rules 300 to 307", "https://www.gov.uk/guidance/the-highway-code/road-works-level-crossings-and-tramways-288-to-307"),
              "g_mway": ("GOV.UK — learner drivers on motorways", "https://www.gov.uk/driving-lessons-learning-to-drive/motorways"),
              "g_book": ("GOV.UK — book your driving test", "https://www.gov.uk/book-driving-test"),
              "g_rules": ("GOV.UK — changes to driving test booking rules in 2026", "https://www.gov.uk/guidance/changes-to-driving-test-booking-rules-in-2026"),
              "g_move": ("GOV.UK — check which driving test centres you can move your test to", "https://www.gov.uk/government/publications/check-which-driving-test-centres-you-can-move-your-test-to/check-which-driving-test-centres-you-can-move-your-test-to"),
              "g_change": ("GOV.UK — change your driving test appointment", "https://www.gov.uk/change-driving-test"),
              "g_fees": ("GOV.UK — driving test cost", "https://www.gov.uk/driving-test-cost"),
              "g_prov": ("GOV.UK — apply for your first provisional driving licence", "https://www.gov.uk/apply-first-provisional-driving-licence"),
              "g_fail": ("GOV.UK — top 10 reasons for failing the driving test (DVSA, April 2024 to March 2025)", "https://www.gov.uk/government/publications/top-10-reasons-for-failing-the-driving-test/top-10-reasons-for-failing-the-driving-test-in-great-britain"),
              "g_practice": ("GOV.UK — practising with family or friends", "https://www.gov.uk/driving-lessons-learning-to-drive/practising-with-family-or-friends"),
              "g_eyes": ("GOV.UK — driving eyesight rules", "https://www.gov.uk/driving-eyesight-rules"),
              "g_ready": ("DVSA Ready to Pass? — keeping track of your progress", "https://readytopass.campaign.gov.uk/keeping-track-of-your-progress-when-learning-to-drive/"),
              "g_air": ("GOV.UK — Government backs local plans for clean air in Greater Manchester", "https://www.gov.uk/government/news/government-backs-local-plans-for-clean-air-in-greater-manchester--2"),
              "mcc_bus": ("Manchester City Council — bus gates", "https://www.manchester.gov.uk/parking/tickets-and-fines/bus-gates"),
              "gm_roads": ("OS Open Roads — roundabouts, dual carriageways and motorway junctions (Contains OS data © Crown copyright and database right 2026)", "https://www.ordnancesurvey.co.uk/products/os-open-roads"),
              "g_auto": ("GOV.UK — upgrade an automatic car licence to a manual one", "https://www.gov.uk/automatic-driving-licence-to-manual"),
              "g_test": ("GOV.UK — driving test: what happens during the test", "https://www.gov.uk/driving-test/what-happens-during-test"),
              "dsq_enq": ("DriveSQ booking system — enquiry totals by postcode district, 27 August to 30 December 2026", "https://www.drivesq.co.uk/driving-lessons-manchester.html#demand")})


def src(k, label=None): return f'<a href="{I.SRC[k][1]}" target="_blank" rel="noopener">{e(label or I.SRC[k][0])}</a>'
def note(t): return f'<p class="sol-note mt-2">{t}</p>'
def prose(*ps): return "".join(f'<p class="reveal" style="max-width:820px">{p}</p>' for p in ps)


def review_banner():
    """The only review element on the page: the Google score and count, linked to the Google listing. No quoted reviews."""
    return ('<section id="reviews" aria-label="Google reviews" style="padding:22px 16px"><div class="container"><a href="https://g.page/r/Cf5Ww977kUeEEBM" target="_blank" rel="noopener" '
            'style="display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:14px;text-decoration:none;background:linear-gradient(135deg,rgba(209,10,17,.14),rgba(209,10,17,.04));'
            'border:1px solid rgba(209,10,17,.35);border-radius:16px;padding:18px 22px;color:inherit"><span style="color:#fbbc04;font-size:1.5rem;letter-spacing:3px" aria-hidden="true">★★★★★</span>'
            '<span style="font-family:Oswald,sans-serif;font-size:1.35rem;font-weight:700">5/5 on Google</span><span style="font-size:1rem">from 220+ reviews</span>'
            '<span style="font-size:.85rem;opacity:.8">Read them on Google →</span></a></div></section>')


def auto_share(k, y=Y):
    c = DG["centres"][k]; a, t = c["auto"].get(y), c["years"].get(y)
    return (a["n"], round(100 * a["n"] / t["n"]), a["p"]) if a and t and a.get("n") and t.get("n") else None


def nat_auto(y):
    a, t = DG["national"]["auto"][y], DG["national"]["years"][y]
    return a["n"], round(100 * a["n"] / t["n"], 1), a["p"]


def finder_sec(alt=False):
    """Postcode in, nearest test centre out. Worked out in the browser from OS Code-Point Open sector points; nothing is sent anywhere."""
    sectors = json.loads(re.search(r"window\.DSQ_SECTORS=(\{.*?\});?", open(os.path.join(HERE, "dsq-sectors.js"), encoding="utf-8").read(), re.S).group(1))
    data = []
    for k in GC:
        sh = auto_share(k); la, lo = sectors[CPC[k]]
        data.append({"n": SG[k]["short"], "u": GMOD.gcpage(k), "la": la, "lo": lo, "p": SG[k]["p"], "f": SG[k]["first"], "m": SG[k]["manual"], "a": SG[k]["auto"], "s": sh[1] if sh else None})
    js = ("(function(){var F=document.getElementById('dsqFind');if(!F)return;var C=" + json.dumps(data, separators=(",", ":")) + ",out=document.getElementById('dsqFout');"
          "function hav(a,b,c,d){var R=3958.8,r=Math.PI/180,x=Math.sin((c-a)*r/2),y=Math.sin((d-b)*r/2);return 2*R*Math.asin(Math.sqrt(x*x+Math.cos(a*r)*Math.cos(c*r)*y*y));}"
          "function place(v){var S=window.DSQ_SECTORS||{};v=v.toUpperCase().replace(/[^A-Z0-9]/g,'');if(!v)return null;var m=v.match(/^([A-Z]{1,2}\\d{1,2}[A-Z]?)(\\d)[A-Z]{0,2}$/);"
          "if(m&&S[m[1]+' '+m[2]])return{p:S[m[1]+' '+m[2]],l:m[1]+' '+m[2]};var o=(v.match(/^([A-Z]{1,2}\\d{1,2}[A-Z]?)$/)||[])[1]||(m&&m[1]);if(!o)return null;var la=0,lo=0,n=0;"
          "for(var k in S){if(k.split(' ')[0]===o){la+=S[k][0];lo+=S[k][1];n++;}}return n?{p:[la/n,lo/n],l:o}:null;}"
          "function esc(s){return String(s).replace(/[&<>\"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;'}[c];});}"
          "F.addEventListener('submit',function(ev){ev.preventDefault();var r=place(document.getElementById('dsqPc').value);"
          "if(!r){out.innerHTML='<p><b>We could not place that postcode.</b> Try the first half only, for example M14 or SK3.</p>';return;}"
          "var L=C.map(function(c){return{c:c,d:hav(r.p[0],r.p[1],c.la,c.lo)};}).sort(function(a,b){return a.d-b.d;});"
          "if(L[0].d>15){out.innerHTML='<p><b>'+esc(r.l)+' is more than 15 miles from the nine Greater Manchester test centres.</b> Use GOV.UK to find your nearest centre.</p>';return;}"
          "var n=L[0],h='<h3 style=\"font-family:Oswald,sans-serif;font-size:1.15rem;margin:14px 0 8px\">Nearest test centre to '+esc(r.l)+': <a href=\"'+n.c.u+'\">'+esc(n.c.n)+'</a>, about '+n.d.toFixed(1)+' miles</h3>';"
          "h+='<div class=\"sol-wrap\"><table class=\"sol-tbl\"><thead><tr><th>Test centre</th><th>Distance</th><th>Pass rate</th><th>First attempt</th><th>Manual</th><th>Automatic</th><th>Tests taken in an automatic</th></tr></thead><tbody>';"
          "L.slice(0,4).forEach(function(x,i){var c=x.c;h+='<tr><td><a href=\"'+c.u+'\">'+esc(c.n)+'</a>'+(i?'':' <b>(nearest)</b>')+'</td><td>'+x.d.toFixed(1)+' mi</td><td>'+c.p+'%</td><td>'+c.f+'%</td><td>'+c.m+'%</td><td>'+c.a+'%</td><td>'+(c.s==null?'':c.s+'%')+'</td></tr>';});"
          "h+='</tbody></table></div><p class=\"sol-note mt-2\">A booked test can only be moved to one of the three centres nearest to it, so the three rows under the nearest are roughly your alternatives. DriveSQ covers '+esc(r.l)+': <a href=\"#booking\">book lessons</a>.</p>';out.innerHTML=h;});})();")
    form = ('<form id="dsqFind" class="reveal" style="max-width:820px;display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end" novalidate><div style="flex:1 1 220px"><label for="dsqPc" style="display:block;font-weight:600;margin-bottom:6px">'
            'Your postcode, or just the first half</label><input type="text" id="dsqPc" name="dsqPc" autocomplete="postal-code" placeholder="M14 5 or SK3" required style="width:100%;padding:12px 14px;border:1px solid #cfcfcf;border-radius:10px;font-size:1rem"></div>'
            '<button type="submit" class="dsqx-btn dsqx-btn--red" style="border:0"><i class="bi bi-geo-alt"></i>Find my test centre</button></form><div id="dsqFout" aria-live="polite"></div>'
            '<script src="/dsq-sectors.js" defer></script><script>' + js + "</script>")
    return sec("finder", "Free tool", "Which test centre is nearest to your postcode?", f"Type a postcode to see your nearest Greater Manchester test centre and its {Y} pass rates, manual and automatic. It is worked out in your browser: nothing is sent anywhere.",
               form + note(f"Distances are straight-line from the middle of your postcode sector. Pass rates: {src('data', 'DVSA')}. Postcode points: OS Code-Point Open, © Crown copyright and database right 2026."), alt=alt)


def auto_trend_sec(short=False, alt=False):
    rows = [(m, str(n), str(a), f"<b>{pc(a, n)}</b>") for m, n, a in AUTO_M]
    t = table(["Month", "Greater Manchester enquiries", "Asked for automatic", "Automatic share"], rows,
              "DriveSQ's own booking system. Totals only. December is counted to the 30th. Enquiry numbers grew over the period, so the early months are small samples.")
    n0, s0, _ = nat_auto("2015-16"); n1, s1, _ = nat_auto(Y)
    p = prose(f"<b>Learners are moving to automatic.</b> In September, {pc(AUTO_M[0][2], AUTO_M[0][1])} of the people who asked DriveSQ for lessons in Greater Manchester wanted an automatic. By November it was {pc(AUTO_M[2][2], AUTO_M[2][1])}, "
              f"and December was {pc(AUTO_M[3][2], AUTO_M[3][1])}. Across the whole period it is {pc(ENQ['auto'], ENQ['n'])}.",
              f"DVSA's test figures show the same move nationally: {n1:,} driving tests were taken in an automatic in {Y}, which is {s1:g}% of all car tests. Ten years earlier it was {n0:,}, or {s0:g}%. Source: {src('data', 'DVSA')}."
              + ("" if not short else ' See the full picture in <a href="automatic-driving-lessons-manchester.html">automatic driving lessons in Manchester</a>.'))
    return sec("automatic", "DriveSQ data", "Manchester learners are switching to automatic", "From DriveSQ's own enquiries, month by month, and DVSA's test counts.", t + p, alt=alt)


def cost_sec():
    hr, blk, new = PRICE["hr"], PRICE["block"], PRICE["new"]
    fixed = 34 + 23 + 62
    def row(h, label):
        blocks, rest = divmod(h, 10)
        lessons = (new + (blocks - 1) * blk if blocks else 0) + rest * hr
        return (label, f"{h} hours", f"£{lessons:,}", f"£{fixed}", f"<b>£{lessons + fixed:,}</b>")
    t = table(["Learner", "Lessons", "Lessons at DriveSQ", "GOV.UK fees", "Total to a first test"],
              [row(20, "Already drives a bit, or lots of practice at home"), row(30, "Regular lessons plus private practice"), row(45, "DVSA's average, lessons only")],
              f"Lessons: first 10 hours £{new} (new learner offer), then £{blk} per 10 hours or £{hr} an hour. GOV.UK fees: provisional licence £34 online, theory test £23, weekday car test £62 "
              f"(£75 evenings, weekends and bank holidays). Each extra test is another £62 plus the lesson before it. Sources: {src('g_fees')}; {src('g_prov')}; {src('g_ready')}.")
    return sec("cost", "The real cost", "What it costs to pass in Manchester",
               "Other schools quote an hourly price. This is the whole bill, from provisional licence to your first test, at DriveSQ's published prices.",
               t + prose("DVSA's Ready to Pass? campaign says learners take on average 45 hours of lessons plus 22 hours of private practice. Nobody can promise you a number: it depends on how often you drive and how much you practise between lessons. "
                         'Change the hours and see your own total in the <a href="driving-lesson-cost-calculator.html">driving lesson cost calculator</a>.'), alt=True)


def demand_sec():
    n = ENQ["n"]
    rows = [(f"<b>{d}</b>", e(a), str(c), pc(c, n)) for d, a, c in ENQ["dist"]]
    t = table(["Postcode district", "Areas", "Enquiries", "Share"], rows,
              f"DriveSQ's own booking system: {n} enquiries from Greater Manchester postcodes, {ENQ['from']} to {ENQ['to']}. Totals only. Districts with fewer than 14 enquiries are not listed.")
    split = kpis([(pc(ENQ["manual"], n), f"asked for manual ({ENQ['manual']})"), (pc(ENQ["auto"], n), f"asked for automatic ({ENQ['auto']})"),
                  (pc(ENQ["when"][0][1] + ENQ["when"][1][1], n), "enquired after midday"), (str(n), "enquiries counted")])
    return sec("demand", "Only on this page", "Where Manchester learners are booking from",
               f"Counted from {n} real DriveSQ enquiries, not a survey. No other Manchester school publishes its own numbers.",
               split + t + prose(f"<b>What it shows.</b> South Manchester leads: M14, M19, M20 and M22 together sent {sum(c for d, _, c in ENQ['dist'] if d in ('M14', 'M19', 'M20', 'M22'))} enquiries. "
                                 f"Automatic is close to half of all requests ({pc(ENQ['auto'], n)}), far above the share of automatic tests a few years ago. "
                                 f"And {pc(ENQ['when'][1][1] + ENQ['when'][3][1], n)} of people enquire after 6pm, which is why the form above is answered by a person seven days a week."))


def centres_sec():
    order = sorted(GC, key=lambda k: -SG[k]["p"])
    rrows = []
    for k in order:
        r = RD.get(f"c|{k}")
        if not r: continue
        mj = r["mj"][0] if r.get("mj") else None
        rrows.append((f'<a href="{croad(k)}">{e(SG[k]["short"])}</a>', str(r["roundabouts"]), str(r["mini"]), f'{r["dual"]:g} mi', f'{r["a"]:g} mi',
                      ", ".join(n for n, _ in r["numbered"][:3]), f'{mj[1]} ({mj[0]:g} mi)' if mj else "—"))
    roads = table(["Test centre", "Roundabouts", "Mini-roundabouts", "Dual carriageway", "A roads", "Main roads", "Nearest motorway junction"], rrows,
                  f"Counted within one mile of each test centre from {src('gm_roads', 'OS Open Roads')}. These are counts of what is nearby, not test routes: DVSA does not publish routes.")
    pick = cards([("bi-compass", "North and central Manchester", "Cheetham Hill (M8) is nearest for the city centre, Ancoats, Cheetham, Crumpsall, Blackley, Moston and most of Salford."),
                  ("bi-compass", "South Manchester", "West Didsbury (M21) is nearest for Fallowfield, Withington, Didsbury, Chorlton, Levenshulme, Burnage and Wythenshawe. It is the busiest centre in Greater Manchester."),
                  ("bi-compass", "Trafford and the south-west", "Sale (M33) is nearest for Sale, Stretford, Urmston and Altrincham."),
                  ("bi-compass", "Stockport and the east", "Bredbury (SK6) is nearest for Stockport, Reddish, Denton and Hyde. Chadderton (OL9) is nearest for Oldham, Failsworth and Middleton.")])
    move = prose(f"<b>Moving a test.</b> Since 9 June 2026 a booked test can only be moved to one of the three centres nearest to where it was booked. From Cheetham Hill that means Chadderton, West Didsbury or Sale; "
                 f"from West Didsbury it means Sale, Cheetham Hill or Bredbury. You get 2 changes per booking and need 10 full working days' notice to keep your fee. Sources: {src('g_move')}; {src('g_change')}.",
                 'Not sure which is nearest? Put your postcode into the <a href="driving-test-centre-finder.html">test centre finder</a>, or see <a href="' + GHUB + '">all 9 centres compared</a>.')
    return sec("centres", "DVSA data", "Manchester's driving test centres, with real pass rates",
               f"All nine Greater Manchester centres for April 2025 to March 2026, with first-attempt, manual and automatic rates. Great Britain passed {fmt(NP)} in the same year.",
               compare_table() + '<h3 class="h5 mt-5" style="font-family:Oswald,sans-serif">Which centre for which part of Manchester</h3>' + pick + move +
               '<h3 class="h5 mt-5" style="font-family:Oswald,sans-serif">What is on the roads around each centre</h3>' + roads)


def roads_sec():
    c = cards([("bi-train-lightrail-front", "Metrolink trams", "Trams share the road in the city centre and on routes out of it. The Highway Code says you must not enter a lane reserved for trams (rule 300), must always give way to trams and never pass on the inside (rule 301), "
                "and must not drive between a stopped tram and the left-hand kerb where there is no platform (rule 303). Trams are quiet and cannot steer round you (rule 224)."),
               ("bi-bus-front", "Bus gates", "Manchester City Council enforces city centre bus gates by camera, including on Oxford Road and Portland Street. The council warns that a sat nav may not show them, so read the blue signs, not the screen."),
               ("bi-sign-turn-right", "The motorways around you", "The M60 ring road, M56, M602 and the Mancunian Way, which is a motorway (A57(M)), are all close to where lessons happen. A learner may drive on a motorway only with an approved driving instructor in a dual-controlled car. "
                "Never with family or friends. Motorways are not part of the driving test."),
               ("bi-wind", "No Clean Air Zone charge", "Greater Manchester has no charging Clean Air Zone. The Government backed an investment-led plan instead of daily charges, so you will not pay to drive a car into Manchester."),
               ("bi-signpost-split", "Big multi-lane junctions", "Princess Parkway, Kingsway and the M60 junctions have several lanes and signals. Lessons reach them in stages, after junctions and roundabouts on quieter roads are steady."),
               ("bi-speedometer2", "20 mph streets", "Many residential streets in Manchester are 20 mph. Check the signs on every new road: driving at 30 in a 20 limit is a serious fault on a test.")])
    return sec("roads", "Local knowledge", "What makes driving in Manchester different",
               "Things a learner here meets that a learner in most towns does not. Every rule is linked to its source.",
               c + note(f"Sources: {src('hc_tram')}; {src('g_mway')}; {src('mcc_bus')}; {src('g_air')}."), alt=True)


def plan_sec():
    c = cards([("bi-1-circle", "Hours 1 to 6: quiet streets", "Controls, moving off, stopping, steering and left and right turns on residential roads close to your pick-up point."),
               ("bi-2-circle", "Hours 7 to 16: junctions and roundabouts", "Emerging, crossroads, mini-roundabouts and pedestrian crossings on local main roads, then your first larger roundabouts."),
               ("bi-3-circle", "Hours 17 to 30: busy Manchester", "Multi-lane roads, traffic lights, bus lanes, tram crossings, dual carriageways and the manoeuvres: parallel park, bay park and pulling up on the right."),
               ("bi-4-circle", "Hours 30 on: test standard", "Independent driving with a sat nav, the roads around your test centre and mock tests marked the way an examiner marks.")])
    return sec("plan", "Lesson by lesson", "What your lessons cover, in order",
               "A typical order, not a fixed timetable. Your instructor rates each of the 33 syllabus topics in the DriveSQ Portal app, so you always know what comes next.", c)


def fails_sec():
    top = ["Not making effective observations at junctions", "Not using mirrors correctly when changing direction", "Not moving off safely", "Incorrect positioning when turning right at junctions",
           "Not responding appropriately to traffic lights", "Not having proper control of the steering", "Not responding correctly to road markings", "Not responding correctly to traffic signs",
           "Poor positioning on the road during normal driving", "Not driving at a safe and reasonable speed"]
    ol = '<ol class="reveal" style="max-width:820px;columns:2;column-gap:36px">' + "".join(f"<li>{e(t)}</li>" for t in top) + "</ol>"
    return sec("fails", "Why people fail", "The 10 most common reasons for failing",
               "DVSA's list for Great Britain, April 2024 to March 2025. Lessons are built around these, because they are what examiners mark most.",
               ol + note(f'Source: {src("g_fail")}. See each one explained in <a href="reasons-for-failing-driving-test-manchester.html">why people fail in Manchester</a>.'), alt=True)


def rules_sec():
    c = cards([("bi-person-check", "Only you can book", "Since 12 May 2026 only the learner can book, change, cancel or swap a car test. Instructors cannot book for you, and slot-finding services are not allowed."),
               ("bi-calendar-week", "24 weeks ahead", "Appointments are released 24 weeks in advance, at 6am every Monday, on GOV.UK."),
               ("bi-arrow-left-right", "2 changes only", "Since 31 March 2026 a car test booking can be changed 2 times, down from 6. Changing date and centre together counts as one."),
               ("bi-geo", "3 nearest centres", "Since 9 June 2026 you can only move a test to one of the three centres nearest to where it is booked.")])
    return sec("rules", "New in 2026", "Driving test booking rules changed in 2026",
               "Many driving school pages still describe the old rules. These are the current ones.", c + note(f"Sources: {src('g_rules')}; {src('g_book')}."))


def compare_sec():
    # no other school is named on the page: the names in OTHERS are only our record of where each price was read
    rows = "".join(f'<tr><td>{"A national driving school" if i < 5 else "Another national school"} ({i + 1})</td><td>{e(p)}</td></tr>' for i, (n, p, u) in enumerate(OTHERS))
    return sec("compare", "Compared", "Driving lesson prices in Manchester compared", "What six national driving schools show on their own Manchester pages.",
               f'<div class="sol-wrap reveal"><table class="sol-tbl"><thead><tr><th>School</th><th>Price shown on its Manchester page</th></tr></thead><tbody>'
               f'<tr><td><b>DriveSQ</b></td><td>£{PRICE["hr"]} an hour (2 hours or more), manual or automatic; 10 hours £{PRICE["block"]}; first 10 hours £{PRICE["new"]}</td></tr>{rows}</tbody></table></div>' +
               note(f"Read from each school's own Manchester page on {CHECKED}. We do not name them. Prices change and some depend on postcode, so check any school's own page before you compare."), alt=True)


def areas_sec():
    boro = here([(f"driving-lessons-{b}.html", f"Driving lessons {b.capitalize()}") for b in ("salford", "stockport", "trafford", "oldham", "tameside", "bury", "rochdale", "bolton")])
    hubs = here([("driving-lessons-manchester-every-area.html", "Every Manchester area"), ("driving-lessons-manchester-city-centre.html", "Manchester city centre")] +
                [(f"driving-lessons-{b}-every-area.html", f"Every {b.capitalize()} area") for b in ("salford", "stockport", "trafford", "oldham", "tameside", "bury", "rochdale", "bolton")])
    top = here([(f"driving-lessons-{s}.html", n) for s, n in [("fallowfield", "Fallowfield"), ("rusholme", "Rusholme"), ("levenshulme", "Levenshulme"), ("burnage", "Burnage"), ("wythenshawe", "Wythenshawe"),
                ("didsbury", "Didsbury"), ("withington", "Withington"), ("chorlton", "Chorlton"), ("gorton", "Gorton"), ("moston", "Moston"), ("cheetham-hill", "Cheetham Hill"), ("denton", "Denton"),
                ("eccles", "Eccles"), ("swinton", "Swinton"), ("reddish", "Reddish"), ("cheadle", "Cheadle"), ("sale", "Sale"), ("stretford", "Stretford"), ("prestwich", "Prestwich"), ("middleton", "Middleton")]])
    uni = here([("driving-lessons-near-university-of-manchester.html", "University of Manchester"), ("driving-lessons-near-manchester-metropolitan-university.html", "Manchester Metropolitan University"),
                ("manchester-driving-lessons-for-international-students.html", "International students")])
    h3 = lambda t: f'<h3 class="h6 mt-4" style="font-family:Oswald,sans-serif">{t}</h3>'
    return sec("areas", "Near you", "Driving lessons across Manchester",
               "Pick-up from home, college, university or work. Send your postcode and we confirm an instructor for your area before you pay.",
               h3("Where most enquiries come from") + chips(top) + h3("By borough") + chips(boro) + h3("Every place, listed") + chips(hubs) + (h3("Students") + chips(uni) if uni else ""))


def services_sec():
    items = here([("automatic-driving-lessons-manchester.html", "Automatic lessons"), ("manual-driving-lessons-manchester.html", "Manual lessons"), ("intensive-driving-course-manchester.html", "Intensive courses"),
                  ("female-driving-instructor-manchester.html", "Female instructors"), ("nervous-driver-lessons-manchester.html", "Nervous drivers"), ("refresher-driving-lessons-manchester.html", "Refresher lessons"),
                  ("motorway-driving-lessons-manchester.html", "Motorway lessons"), ("pass-plus-manchester.html", "Pass Plus"), ("evening-driving-lessons-manchester.html", "Evening lessons"),
                  ("weekend-driving-lessons-manchester.html", "Weekend lessons"), ("driving-instructor-manchester.html", "Our instructors"), ("driving-lesson-app-manchester.html", "The DriveSQ app")])
    return sec("services", "Lessons", "Every kind of driving lesson in Manchester", "Manual and automatic cost the same.", chips(items), alt=True)


def who_sec():
    c = cards([("bi-gear-wide-connected", "Dual-controlled cars", "Every lesson car has dual controls. Manual and automatic are available, at the same price."),
               ("bi-lightning-charge", "Automatic on request", f"{pc(ENQ['auto'], ENQ['n'])} of our Greater Manchester enquiries now ask for automatic. Choose Automatic in the form and we match you to an automatic car."),
               ("bi-gender-female", "Female instructors", "Ask for a female instructor in the form. We tell you straight away whether one covers your postcode."),
               ("bi-translate", "English, Urdu and Punjabi", "Lessons can be taught in English, Urdu or Punjabi. The driving test itself is in English or Welsh.")])
    return sec("who", "Who teaches you", "Your instructor and your car", "", c)


def how_sec():
    return sec("how", "How it works", "From first message to test pass", "",
               cards([("bi-chat-left-text", "1. Send your postcode", "Use the form at the top of this page or WhatsApp. A real person replies, and confirms an instructor who covers your area before you pay."),
                      ("bi-car-front", "2. First lesson", "Pick-up from home, college or work. Your instructor checks your licence and eyesight, sees where you are and plans the course."),
                      ("bi-phone", "3. Track it in the app", "Every lesson, topic rating, theory score and test date in the free DriveSQ Portal app."),
                      ("bi-flag", "4. Book your test", "Only you can book it, on GOV.UK. We help you choose the centre and tell you honestly when you are ready.")]), alt=True)


def faqs():
    n = ENQ["n"]
    return [("How much are driving lessons in Manchester?", f"With DriveSQ, £{PRICE['hr']} an hour for lessons of 2 hours or more, manual or automatic, and £{PRICE['block']} for 10 hours. New learners pay £{PRICE['new']} for their first 10 hours; NHS staff and students pay £{PRICE['nhs']}. "
             f"On {CHECKED} other schools' Manchester pages showed prices from £30 to £38 an hour."),
            ("How many driving lessons will I need?", "DVSA's Ready to Pass? campaign says the average is 45 hours of lessons plus 22 hours of private practice. Some people need fewer and some need more. Your instructor rates your progress on 33 topics in the app, so you can see how close you are."),
            ("What does it cost in total to pass in Manchester?", f"At DVSA's average of 45 hours, lessons with DriveSQ come to £{PRICE['new'] + 3 * PRICE['block'] + 5 * PRICE['hr']:,}. Add £34 for a provisional licence, £23 for the theory test and £62 for a weekday car test: £{PRICE['new'] + 3 * PRICE['block'] + 5 * PRICE['hr'] + 119:,} to a first test."),
            ("Which Manchester driving test centre has the highest pass rate?", f"In {Y}, {SG[BEST]['short']} had the highest pass rate of the nine Greater Manchester centres at {fmt(SG[BEST]['p'])}. Cheetham Hill was {fmt(SG['cheetham-hill']['p'])} and West Didsbury {fmt(SG['west-didsbury']['p'])}. Great Britain was {fmt(NP)}. Source: DVSA."),
            ("Should I take my test at the centre with the highest pass rate?", "Usually not. A pass rate reflects who takes tests there as much as the roads. Learners do best on roads they have practised, so the centre nearest your lessons is normally the right one."),
            ("Is automatic more expensive than manual?", f"Not with DriveSQ: the price is the same. {pc(ENQ['auto'], n)} of our {n} Greater Manchester enquiries between {ENQ['from']} and {ENQ['to']} asked for automatic. An automatic licence does not let you drive a manual car."),
            ("Do you cover my part of Manchester?", "Send your postcode in the form at the top of the page. We confirm an instructor who covers your area before you pay anything, and tell you straight away if we can't."),
            ("Can learners drive on the M60 or the Mancunian Way?", "Only with an approved driving instructor in a car with dual controls. Both are motorways (the Mancunian Way is the A57(M)). You cannot practise on a motorway with family or friends, and motorways are not part of the test."),
            ("How do trams change driving in Manchester?", "You must not enter lanes reserved for trams, must give way to trams, and must not drive between a stopped tram and the kerb where there is no platform. These are Highway Code rules 300 to 303. Your instructor covers tram crossings before your test."),
            ("Can my instructor book my driving test for me?", "No. Since 12 May 2026 only the learner can book, change or cancel a car test, on GOV.UK. Tests are released 24 weeks ahead at 6am on Mondays, and each booking can be changed 2 times."),
            ("Can I move my test to another Manchester centre?", "Only to one of the three centres nearest to where it is booked. From Cheetham Hill that is Chadderton, West Didsbury or Sale. From West Didsbury it is Sale, Cheetham Hill or Bredbury. You need 10 full working days' notice to keep your fee."),
            ("Can I practise with my parents between lessons?", "Yes. The supervising driver must be over 21, have held a full licence for 3 years for that type of car, and you must be insured on the car with L plates front and back. They must not be paid, even for fuel."),
            ("Do you offer intensive driving courses in Manchester?", "Yes. Choose Intensive Course in the form and tell us your test date if you have one. We will tell you honestly whether the hours you want are enough."),
            ("What happens on my first driving lesson?", "Your instructor checks your provisional licence and that you can read a number plate from 20 metres, then starts on quiet roads near you: controls, moving off, stopping and steering. You leave with a plan for the next lessons in the app."),
            ("What if I stop part-way through a block of lessons?", f"Unused hours are refunded, with hours already taken counted at £{PRICE['hr']} each. There is a full refund within 14 days if no lessons have been taken.")]


def school_schema():
    return {"@context": "https://schema.org", "@type": "DrivingSchool", "@id": f"{L.SITE}/{F}#school", "name": "DriveSQ — Driving Lessons in Manchester", "url": f"{L.SITE}/{F}",
            "telephone": "+44 7352 932003", "priceRange": "£35–£350", "parentOrganization": {"@id": f"{L.SITE}/#school"}, "sameAs": SAMEAS,
            "areaServed": [{"@type": "City", "name": "Manchester"}, {"@type": "AdministrativeArea", "name": GM}] + [{"@type": "Place", "name": a.split(",")[0]} for _, a, _ in ENQ["dist"]],
            "knowsLanguage": ["en", "ur", "pa"],
            "potentialAction": {"@type": "ReserveAction", "name": "Book driving lessons", "target": {"@type": "EntryPoint", "urlTemplate": f"{L.SITE}/{F}#book"}},
            "makesOffer": [{"@type": "Offer", "name": "Driving lesson (2 hours or more), per hour", "price": str(PRICE["hr"]), "priceCurrency": "GBP"},
                           {"@type": "Offer", "name": "10-hour block", "price": str(PRICE["block"]), "priceCurrency": "GBP"},
                           {"@type": "Offer", "name": "New learner offer: first 10 hours", "price": str(PRICE["new"]), "priceCurrency": "GBP", "description": G.OFFER_TERMS},
                           {"@type": "Offer", "name": "10-hour block for NHS staff and students", "price": str(PRICE["nhs"]), "priceCurrency": "GBP"}]}


def build():
    title = "Driving Lessons Manchester | £35/hr Manual & Auto | DriveSQ"
    desc = f"Driving lessons in Manchester from £35/hr, manual or automatic. 5/5 on Google. Real pass rates for all 9 test centres and the full cost to pass. Book today."
    assert len(title) <= 60 and 70 <= len(desc) <= 160, (len(title), len(desc))
    fq = faqs()
    price = sec("prices", "Prices", "Driving lesson prices in Manchester", "One price for manual and automatic. No booking fee and nothing to pay until an instructor is confirmed.",
                price_cards().replace("(£40 for a single hour)", "").replace(f" (£{PRICE['single']} for a single hour)", ""))
    secs = [kpis([("£35/hr", "manual or automatic, 2 hrs+"), ("£330", "first 10 hours, new learners"), ("5/5", "on Google, 220+ reviews"), (fmt(SG[BEST]["p"]), f"best local pass rate ({SG[BEST]['short']})")]),
            review_banner(), finder_sec(), price, cost_sec(), demand_sec(), auto_trend_sec(short=True, alt=True), centres_sec(), roads_sec(), plan_sec(), services_sec(), areas_sec(), who_sec(), rules_sec(), fails_sec(), compare_sec(), how_sec(),
            passes_sec(4, 0, where="Manchester").replace(" Manchester pass photos go here as our Birmingham learners pass.", ""),
            protect_sec("Manchester"), app_sec(where="Manchester").replace("Most Birmingham driving schools give", "Most driving schools give"),
            sources(["data", "gwaits", "gm_roads", "g_fees", "g_prov", "g_ready", "g_rules", "g_book", "g_move", "g_change", "hc_tram", "g_mway", "mcc_bus", "g_air", "g_fail", "g_practice", "g_eyes", "dsq_enq", "app"]),
            faq_html(fq).replace("Driving lessons in Birmingham: FAQs", "Driving lessons in Manchester: FAQs").replace("bhamFaq", "gmFaq"),
            '<div class="sol-form" id="book">' + G.form("Book driving lessons in Manchester", "Send your postcode: we confirm an instructor who covers your area before you pay anything. A real person replies, usually within the hour.", G.LESSON_OPTS) + "</div>"]
    crumb = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": L.SITE + "/"},
             {"@type": "ListItem", "position": 2, "name": "Driving lessons in Manchester", "item": f"{L.SITE}/{F}"}]}
    svc = {"@context": "https://schema.org", "@type": "Service", "@id": f"{L.SITE}/{F}#service", "serviceType": "Driving lessons", "url": f"{L.SITE}/{F}", "provider": {"@id": f"{L.SITE}/{F}#school"},
           "areaServed": {"@type": "City", "name": "Manchester"}, "offers": {"@type": "Offer", "price": str(PRICE["hr"]), "priceCurrency": "GBP", "description": "Per hour, lessons of 2 hours or more; manual or automatic"}}
    eyebrow, h1, sub, ticks, ctas = hero("Manchester · every area", "Driving lessons", "Manchester.", "£35 an hour, manual or automatic. Book in a minute, pay nothing until your instructor is confirmed.",
                                         [("bi-cash-coin", "£35/hr"), ("bi-star-fill", "5/5 Google"), ("bi-bar-chart", "Real pass rates")], ("#prices", "bi-tag", "See prices"))
    ctas = ctas[:1] + [("ghost", "#centres", "bi-bar-chart", "Test centre pass rates")]
    return shell_page(title, desc, "driving lessons manchester, driving school manchester, driving instructors manchester, automatic driving lessons manchester, driving lessons near me",
                      [L.faq_schema(fq), crumb, svc, school_schema()], (eyebrow, h1, sub, ticks, ctas), secs)


def shell_page(title, desc, kw, schema, hb, secs, fname=None):
    fname = fname or F
    """The homepage was redesigned on 28 December 2026, so the shared shell (head, nav, hero frame, footer) is taken from a page the generators
    already wrote in the dark design (SHELL) instead of from index.html."""
    sh = open(os.path.join(HERE, SHELL), encoding="utf-8").read()
    hs, he, ms, me = sh.index("<header"), sh.index("</header>") + 9, sh.index('<main id="main">'), sh.index("</main>")
    head, nav, mid, tail = sh[:sh.index("</head>")], sh[sh.index("</head>"):hs], sh[he:ms], sh[me:]
    t, d, u = e(title), e(desc), f"{L.SITE}/{fname}"
    head = re.sub(r'<script type="application/ld\+json">.*?</script>\s*', "", head, flags=re.S)
    head = re.sub(r"<title>.*?</title>", f"<title>{t}</title>", head, count=1, flags=re.S)
    for attr, name, val in (("name", "description", d), ("name", "keywords", e(kw)), ("property", "og:title", t), ("property", "og:description", d), ("property", "og:url", u),
                            ("name", "twitter:title", t), ("name", "twitter:description", d)):
        head = re.sub(rf'(<meta {attr}="{re.escape(name)}" content=")[^"]*(")', lambda m: m.group(1) + val + m.group(2), head)
    head = re.sub(r'(<link rel="canonical" href=")[^"]*(")', lambda m: m.group(1) + u + m.group(2), head)
    assert SHELL not in head and "ompared" not in head, "shell head still mentions the page it came from"
    head += ("<style>.dsqx-hero-txt .dsqx-pft{white-space:normal;display:block}.dsqx-hero-txt .dsqx-pft .w{display:inline}.dsq-hero-kpi .sol-kpi{grid-template-columns:repeat(2,1fr);margin:18px 0 0}.dsq-hero-kpi .sol-kpi div{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1)}@media(min-width:992px){.dsqx-hero-txt .dsqx-h1 .dsqx-pft{font-size:clamp(2.6rem,4.7vw,4.3rem);line-height:1}}"
             "@media(max-width:991px){.dsqx-hero-txt .dsqx-hero-ctas{display:none}.hero .dsqx-hero-row{row-gap:8px}}.dsq-book-top .sol-form{margin:0}</style>\n")
    head += "".join(f'<script type="application/ld+json">{json.dumps(x, ensure_ascii=False)}</script>\n' for x in schema)
    L.HERO = sh[hs:he]
    eyebrow, h1, sub, ticks, ctas = hb
    hero_html = L.hero(eyebrow, h1, sub, ticks, ctas)
    bk = [x for x in secs if "DRIVESQ-INLINE-BOOKING-V1" in x]; rest = [x for x in secs if "DRIVESQ-INLINE-BOOKING-V1" not in x]
    assert len(bk) == 1
    form = bk[0].replace("5★ from 180 Google reviews", "5/5 on Google from 220+ reviews").replace("ADI &amp; PDI instructors", "Dual-controlled cars").replace("e.g. B90 4AA", "e.g. M14 5AB")
    # the booking form takes the place of the animated car, so it is the first thing on the page: beside the title on a computer, straight under it on a phone
    a, b = hero_html.index("<!-- DSQX:CAR START"), hero_html.index("<!-- DSQX:CAR END -->") + len("<!-- DSQX:CAR END -->")
    hero_html = hero_html[:a] + '<div class="col-lg-6 order-2 order-lg-1 dsq-book-top" data-dsq-top>' + form + "</div>" + hero_html[b:]
    for x, y in (('<div class="col-lg-6 order-2 dsqx-hero-txt">', '<div class="col-lg-6 order-1 order-lg-2 dsqx-hero-txt">'), ('<div data-dsq-pc-quick class="dsqx-pcq"></div>', ""),
                 ("align-items-center dsqx-hero-row", "align-items-start dsqx-hero-row")):
        assert x in hero_html, x
        hero_html = hero_html.replace(x, y)
    kp = rest[0]; assert "sol-kpi" in kp
    x = '<div class="dsqx-hero-ctas">'; assert x in hero_html
    hero_html = hero_html.replace(x, '<div class="dsq-hero-kpi d-none d-lg-block">' + kp + "</div>" + x, 1)
    rest[0] = '<div class="d-lg-none">' + kp + "</div>"
    h = head + nav + hero_html + mid + '<main id="main">\n' + "\n".join(rest) + "\n" + tail
    assert h.find("dsqInlineBookForm") < h.find('id="prices"'), "booking form must be above the content"
    return h


def main():
    h = build()
    open(os.path.join(HERE, F), "w", encoding="utf-8").write(h)
    os.makedirs(os.path.join(HERE, "assets/dsq"), exist_ok=True)
    for a, body in BB.ASSETS.items():
        p = os.path.join(HERE, a)
        if not os.path.exists(p): open(p, "w", encoding="utf-8").write(body)
    sm = os.path.join(HERE, "sitemap-1.xml"); x = open(sm, encoding="utf-8").read(); loc = f"<loc>{L.SITE}/{F}</loc>"; today = __import__("datetime").date.today().isoformat()
    x = re.sub(re.escape(loc) + r"<lastmod>[^<]*</lastmod>", loc + f"<lastmod>{today}</lastmod>", x) if loc in x else x.replace("</urlset>", f"  <url>{loc}<lastmod>{today}</lastmod></url>\n</urlset>")
    open(sm, "w", encoding="utf-8").write(x)
    words = len(re.sub(r"<script.*?</script>|<style.*?</style>|<[^>]+>", " ", h, flags=re.S).split())
    print("wrote", F, len(h), "bytes,", words, "words")


if __name__ == "__main__":
    main()
