#!/usr/bin/env python3
"""Greater Manchester, every place x every lesson type: automatic, manual, intensive course and female instructor pages for each
of the 763 named places, plus refresher, lesson-price and instructor pages for the towns. A place that already has a page for a
lesson type keeps it (linked, never duplicated or overwritten).
Every page is built from that place's own figures: DVSA results for its nearest test centres (automatic, manual, female, male,
first attempt, waits) and OS Open Roads counts within a mile. Nothing is invented and nothing is copied from page to page except
prices and the law.
Run after generate_gm_places.py and before generate_resources.py:  python3 generate_gm_services.py"""
from generate_gm_places import *          # noqa: F401,F403
import generate_gm_places as GP

MARK, END = "<!-- DSQ-GM-SVC -->", "<!--/ DSQ-GM-SVC -->"
SV = {"auto": ("automatic-driving-lessons", "Automatic driving lessons", "Automatic lessons"), "manual": ("manual-driving-lessons", "Manual driving lessons", "Manual lessons"),
      "intensive": ("intensive-driving-course", "Intensive driving course", "Intensive course"), "female": ("female-driving-instructor", "Female driving instructor", "Female instructor"),
      "refresher": ("refresher-driving-lessons", "Refresher driving lessons", "Refresher lessons"), "cheap": ("cheap-driving-lessons", "Driving lesson prices", "Lesson prices"),
      "instructor": ("driving-instructor", "Driving instructor", "Driving instructors")}
ALL4, TOWN3 = ["auto", "manual", "intensive", "female"], ["refresher", "cheap", "instructor"]
def hubf(s): return f"{SV[s][0]}-greater-manchester-every-area.html"
I.SRC.update({"gm_licence": ("GOV.UK — driving licence codes (code 78: automatic vehicles only)", "https://www.gov.uk/driving-licence-codes"),
              "gm_book": ("GOV.UK — book your driving test (fees, and the theory test pass you need first)", "https://www.gov.uk/book-driving-test"),
              "gm_adi": ("GOV.UK — find driving schools, lessons and instructors (ADI green badge, trainee pink badge)", "https://www.gov.uk/find-driving-schools-and-lessons")})

# ───────────────────────── which file each (lesson type, place) uses ─────────────────────────
FILES, MINE = {}, []
for p in PL:
    for s in ALL4 + (TOWN3 if p["type"] == "Town" else []):
        plain = f"{SV[s][0]}-{p['slug']}.html"; withb = f"{SV[s][0]}-{p['slug']}-{p['boro'].lower()}.html"
        if not p["dup"] and os.path.exists(os.path.join(HERE, plain)) and not ours(plain): FILES[(s, p["slug"], p["boro"])] = plain; continue     # an older page already covers it
        f = withb if p["dup"] else plain
        if os.path.exists(os.path.join(HERE, f)) and not ours(f): FILES[(s, p["slug"], p["boro"])] = f; continue
        FILES[(s, p["slug"], p["boro"])] = f; MINE.append((s, p))
def sfile(s, p): return FILES.get((s, p["slug"], p["boro"]))
def near_same(s, p, k=8):
    out = []
    for _, x, *_ in p["near"]:
        q = next((q for q in PL if q["name"] == x and q["boro"] == p["boro"]), None) or BYNAME.get(x)
        if q and sfile(s, q) and q is not p: out.append((sfile(s, q), f"{SV[s][2]} in {q['name']}"))
    return out[:k]
def others(s, p): return [(sfile(t, p), f"{SV[t][2]} in {p['name']}") for t in SV if t != s and sfile(t, p)] + [(p["file"], f"Driving lessons in {p['name']}")]
def roadmix(n, r):
    return (f"Within a mile of {e(n)} there are {r['junctions']:,} junctions, {r['roundabouts']} full-size roundabout{'' if r['roundabouts'] == 1 else 's'}, {r['mini']} mini-roundabout{'' if r['mini'] == 1 else 's'}, "
            f"{r['a']:g} miles of A road and {r['dual']:g} miles of dual carriageway (OS Open Roads).")
def mway(r): return f" The nearest motorway junction is {mj_name(r['mj'][0][1])}, {miles(r['mj'][0][0])} away." if r["mj"] else ""
def titles(n, b, a, extra="£35/hr"):
    return next((x for x in (f"{a} {n}, {b} | DriveSQ", f"{a} {n} | {extra} | DriveSQ", f"{a} {n} | DriveSQ", f"{a} {n}") if len(x) <= 60), f"{a} {n}"[:60])
def fit(*ds): return next((d for d in ds if 70 <= len(d) <= 160), ds[-1][:160])
COVER = "Send your full postcode in the form. We confirm an instructor for your street before you pay, or tell you straight away if we can't."
PRICE_A = "£35 an hour for lessons of 2 hours or more, £40 for a single hour, £350 for 10 hours. New learners get their first 10 hours for £330; students and NHS staff £320. Manual and automatic cost the same."
def base(p):
    n, b = p["name"], p["boro"]; dist = p["centres"]; by = sorted(GC, key=lambda k: dist[k]); return n, b, dist, by, SG[by[0]], RD[rkey(p)]
def where(p): return f"{e(p['name'])} is in the borough of {e(p['boro'])}, in the {p['district']} postcode district."
def finish(s, p, t, d, kw, h1b, sub, ticks, cta, secs, faqs, src):
    n, b = p["name"], p["boro"]
    secs.append(sec("prices", "Prices", f"Prices in {e(n)}", "Manual and automatic are the same price.", price_cards()))
    secs.append(sec("nearby", "Nearby", f"{SV[s][2]} around {e(n)}", "", chips(near_same(s, p) + others(s, p) + [(hubf(s), f"{SV[s][2]}: every area"), (bhub(b), f"Every {b} area")]), alt=True))
    faqs = faqs + [(f"Do you cover {n} ({p['district']})?", COVER),
                   ("Is there an app?", "Yes: the DriveSQ Portal, free with lessons, to book and move lessons and see your progress. For theory there is the free DriveSQ Theory Pack app, with mock tests and hazard perception clips.")]
    gpage(sfile(s, p), n, t, d, kw, hero(f"{b} · {p['district']}", SV[s][1], f"{e(n)}.", sub, ticks, cta), secs, faqs, ["gm_os", "gm_roads", "data", "gwaits"] + src, pick=near_same(s, p, 6) + others(s, p))


def auto(p):
    n, b, dist, by, s0, r = base(p); share = round(100 * s0["auto_n"] / s0["n"]); gap = round(s0["manual"] - s0["auto"], 1)
    story = (f"<p>{where(p)} {roadmix(n, r)} In an automatic you take every one of those junctions without a clutch or a gear lever, so your attention stays on mirrors, position and speed.</p>"
             f"<p>At {e(s0['name'])}, the nearest test centre ({miles(dist[by[0]])}), {s0['auto_n']:,} of the {s0['n']:,} car tests in {Y} were taken in an automatic: about {share} in every 100. "
             f"{fmt(s0['auto'])} of them passed. Manual tests at the same centre passed at {fmt(s0['manual'])}" + (f", {gap:g} points higher" if gap > 0 else f", {-gap:g} points lower" if gap < 0 else "") + f". Across Great Britain the automatic pass rate was {fmt(NAUTO)}. "
             "A lower automatic pass rate does not mean the test is harder: it is the same test. It reflects who takes it, and it is a reason to prepare properly rather than assume an automatic is a shortcut.</p>")
    tab = table(["Test centre", "Distance", "Automatic tests", "Automatic pass rate", "Manual pass rate", f"Median wait ({WMO})"],
                [(glink(k, SG[k]["short"]), f"{dist[k]} mi", f"{SG[k]['auto_n']:,}", fmt(SG[k]["auto"]), fmt(SG[k]["manual"]), fmt(SG[k]["med"], " wks")) for k in by[:6]],
                f"DVSA via GOV.UK, {Y}. Manual pass rate is worked out by DriveSQ from DVSA's all-tests and automatic figures. Distances are straight lines from {n}.")
    cs = [("bi-card-checklist", "What the licence allows", "Pass in an automatic and your licence carries code 78: you may drive automatics only. Pass in a manual and you may drive both."),
          ("bi-lightning-charge", "Electric and hybrid cars", "Electric cars have no clutch or gears, so an automatic licence covers them."),
          ("bi-arrow-left-right", "Switching from manual", "Had manual lessons and the clutch is holding you back? You can switch. Your road skills carry over."),
          ("bi-cash-coin", "Same price", "Automatic and manual lessons are both £35 an hour for lessons of 2 hours or more.")]
    best = max(by[:4], key=lambda k: SG[k]["auto"])
    secs = [kpis([(fmt(s0["auto"]), f"automatic pass rate, {s0['short']} {Y}"), (f"{s0['auto_n']:,}", f"automatic tests at {s0['short']}"), (f"{dist[by[0]]} mi", f"to {s0['short']} test centre"), ("£35/hr", "same as manual")]),
            sec("local", n, f"Automatic driving lessons in {e(n)}", f"{b} · {p['district']}", story + cards(cs)),
            sec("centres", "DVSA figures", f"Automatic pass rates near {e(n)}", "The six nearest test centres.", tab, alt=True)]
    faqs = [(f"How much are automatic driving lessons in {n}?", PRICE_A),
            (f"What is the automatic pass rate near {n}?", f"{fmt(s0['auto'])} at {s0['name']} in {Y}, from {s0['auto_n']:,} automatic tests (DVSA). The Great Britain automatic figure was {fmt(NAUTO)}."
             + (f" Of the four nearest centres, {SG[best]['short']} had the highest automatic pass rate, {fmt(SG[best]['auto'])}." if best != by[0] else "")),
            ("Can I drive a manual car with an automatic licence?", "No. An automatic pass adds code 78 to your licence, which means automatics only. To drive a manual later you take the driving test again in a manual car. You do not retake the theory test for that."),
            ("Is the automatic driving test easier?", "It is the same test with the same marking. You have no clutch or gears to manage, which many learners find leaves more attention for the road, but DVSA's figures show automatic candidates pass less often than manual candidates.")]
    finish("auto", p, titles(n, b, "Automatic Driving Lessons"), fit(f"Automatic driving lessons in {n}, {b} ({p['district']}): £35/hr, {fmt(s0['auto'])} automatic pass rate at {s0['short']} test centre ({dist[by[0]]} mi), DVSA data.",
           f"Automatic driving lessons in {n} ({p['district']}): £35/hr, {fmt(s0['auto'])} automatic pass rate at {s0['short']} test centre, DVSA data.", f"Automatic driving lessons in {n}: £35/hr, with the automatic pass rate at your nearest test centre."),
           f"automatic driving lessons {n.lower()}, automatic driving instructor {n.lower()}, automatic lessons {p['district'].lower()}, automatic driving lessons {b.lower()}",
           None, f"No clutch, no gears. £35 an hour in {e(n)}", [("bi-geo-alt", p["district"]), ("bi-gear-wide", "Automatic"), ("bi-cash-coin", "£35/hr")], ("#centres", "bi-bar-chart", "Automatic pass rates"), secs, faqs, ["gm_licence"])


def manual(p):
    n, b, dist, by, s0, r = base(p); share = 100 - round(100 * s0["auto_n"] / s0["n"])
    story = (f"<p>{where(p)} {roadmix(n, r)} There are also {r['ends']:,} dead-end roads within a mile: quiet places to learn the biting point, moving off and stopping before you take the clutch into traffic.</p>"
             f"<p>About {share} in every 100 car tests at {e(s0['name'])} ({miles(dist[by[0]])} from {e(n)}) were taken in a manual in {Y}, and {fmt(s0['manual'])} of them passed. "
             f"Automatic tests there passed at {fmt(s0['auto'])}. A manual pass gives you the full category B licence, so you can drive manual and automatic cars, including hire cars and most older or cheaper first cars.</p>")
    tab = table(["Test centre", "Distance", "Manual pass rate", "Automatic pass rate", "First attempt (all cars)", f"Median wait ({WMO})"],
                [(glink(k, SG[k]["short"]), f"{dist[k]} mi", fmt(SG[k]["manual"]), fmt(SG[k]["auto"]), fmt(SG[k]["first"]), fmt(SG[k]["med"], " wks")) for k in by[:6]],
                f"DVSA via GOV.UK, {Y}. Manual pass rate is worked out by DriveSQ from DVSA's all-tests and automatic figures. Distances are straight lines from {n}.")
    steps = [("Clutch control first", f"Biting point, moving off and stopping on quiet roads. {n} has {r['ends']:,} dead-end roads within a mile to choose from."),
             ("Gears and junctions", f"Changing down on approach and picking the right gear to go, at some of the {r['junctions']:,} junctions nearby."),
             ("Roundabouts", (f"Second gear in, plan the exit: {r['roundabouts']} full-size and {r['mini']} mini-roundabouts within a mile." if r["roundabouts"] + r["mini"] else "None within a mile, so lessons travel to the roundabouts on the test centre's roads.")),
             ("Faster roads", (f"Using fourth and fifth on {r['dual']:g} miles of dual carriageway and {r['a']:g} miles of A road." if r["dual"] else f"Higher gears on {r['a']:g} miles of A road nearby; lessons travel further for dual carriageway."))]
    secs = [kpis([(fmt(s0["manual"]), f"manual pass rate, {s0['short']} {Y}"), (f"{share}%", f"of {s0['short']} tests were manual"), (f"{dist[by[0]]} mi", f"to {s0['short']} test centre"), ("£35/hr", "same as automatic")]),
            sec("local", n, f"Manual driving lessons in {e(n)}", f"{b} · {p['district']}", story + "<h3 class='h6 mt-3'>How manual lessons build up here</h3>" + GP.LOC_steps(steps)),
            sec("centres", "DVSA figures", f"Manual pass rates near {e(n)}", "The six nearest test centres.", tab, alt=True)]
    faqs = [(f"How much are manual driving lessons in {n}?", PRICE_A),
            (f"What is the manual pass rate near {n}?", f"About {fmt(s0['manual'])} at {s0['name']} in {Y}, worked out from DVSA's figures for all tests and automatic tests. The pass rate for every car test in Great Britain was {fmt(NP)}."),
            ("Should I learn manual or automatic?", "A manual licence lets you drive both, which keeps more cars open to you. An automatic can be quicker to get comfortable in. If you are unsure, start in a manual: you can switch to automatic later without losing what you have learned."),
            ("I keep stalling. Is that normal?", "Yes. Stalling is part of learning clutch control and fades with practice on quiet roads. Stalling once on the driving test is not an automatic fail if you deal with it safely.")]
    finish("manual", p, titles(n, b, "Manual Driving Lessons"), fit(f"Manual driving lessons in {n}, {b} ({p['district']}): £35/hr, {fmt(s0['manual'])} manual pass rate at {s0['short']} test centre ({dist[by[0]]} mi), DVSA data.",
           f"Manual driving lessons in {n} ({p['district']}): £35/hr, {fmt(s0['manual'])} manual pass rate at {s0['short']} test centre, DVSA data.", f"Manual driving lessons in {n}: £35/hr, with the manual pass rate at your nearest test centre."),
           f"manual driving lessons {n.lower()}, manual driving instructor {n.lower()}, manual lessons {p['district'].lower()}, manual driving lessons {b.lower()}",
           None, f"Full licence: drive manual and automatic. £35 an hour in {e(n)}", [("bi-geo-alt", p["district"]), ("bi-joystick", "Manual"), ("bi-cash-coin", "£35/hr")], ("#centres", "bi-bar-chart", "Manual pass rates"), secs, faqs, ["gm_licence"])


def intensive(p):
    n, b, dist, by, s0, r = base(p); reach = by[:5]; q = min(reach, key=lambda k: SG[k]["med"]); sq = SG[q]; ws = s0["waits"][-6:]
    story = (f"<p>{where(p)} An intensive course packs your lessons into days or weeks instead of months. What decides how fast you can finish is the test date, not the lessons, so start with the waits. "
             f"The median wait at {e(s0['name'])}, {miles(dist[by[0]])} from {e(n)}, was {fmt(s0['med'], ' weeks')} in {WMO}."
             + (f" Of the five centres nearest to {e(n)}, {e(sq['short'])} ({miles(dist[q])}) had the shortest, {fmt(sq['med'], ' weeks')}." if q != by[0] else f" That was the shortest of the five centres nearest to {e(n)}.") + "</p>"
             f"<p>We do not sell guaranteed test dates and nobody honestly can: DVSA releases them. The plan that works is to pass your theory test, book the driving test, then fit your hours in the weeks before it. {roadmix(n, r)} "
             f"That is {r['total']:g} miles of road to learn on without leaving the area.</p>")
    wt = table(["Month", f"Median wait at {s0['short']}"], [(e(w["mo"].replace("-", " ")), fmt(w["med"], " weeks")) for w in ws], "DVSA via GOV.UK (waiting time for a car driving test, by centre).")
    ct = table(["Test centre", "Distance", f"Median wait ({WMO})", f"Pass rate {Y}", "First attempt"], [(glink(k, SG[k]["short"]), f"{dist[k]} mi", fmt(SG[k]["med"], " wks"), fmt(SG[k]["p"]), fmt(SG[k]["first"])) for k in sorted(reach, key=lambda k: SG[k]["med"])],
               f"The five centres nearest to {n}, shortest wait first. DVSA via GOV.UK.")
    plans = table(["Course", "Hours", "Typical shape", "Price"], [("Top-up", "10", "Five 2-hour lessons in one or two weeks", "£350 (£330 new learners)"), ("Semi-intensive", "20", "Three 2-hour lessons a week for about three weeks", "£700 (£680 new learners)"),
                                                                    ("Full course", "30", "Four or five 2-hour lessons a week for three to four weeks", "£1,050 (£1,030 new learners)")],
                  "Blocks are £350 for 10 hours; a new learner's first 10 hours are £330. The driving test fee (£62 weekdays, £75 evenings and weekends) is paid to DVSA and is not included. How many hours you need depends on you: your instructor will tell you honestly after the first lesson.")
    secs = [kpis([(fmt(s0["med"], " wks"), f"median wait, {s0['short']} ({WMO})"), (fmt(sq["med"], " wks"), f"shortest nearby: {sq['short']}"), (fmt(s0["first"]), f"first-attempt pass rate, {s0['short']}"), ("£350", "per 10 hours")]),
            sec("local", n, f"Intensive driving courses in {e(n)}", f"{b} · {p['district']}", story + plans),
            sec("centres", "Waiting times", f"Driving test waits near {e(n)}", "Plan the course around the date.", ct + wt, alt=True)]
    faqs = [(f"How much is an intensive driving course in {n}?", "£350 for every 10 hours, so £700 for 20 hours and £1,050 for 30. New learners get their first 10 hours for £330. The DVSA test fee is extra: £62 on weekdays, £75 on evenings, weekends and bank holidays."),
            (f"How long is the wait for a driving test near {n}?", f"The median wait at {s0['name']} was {fmt(s0['med'], ' weeks')} in {WMO} (DVSA)." + (f" {sq['short']}, {miles(dist[q])} away, was {fmt(sq['med'], ' weeks')}." if q != by[0] else "")),
            ("Do I need to pass my theory test first?", "Yes. You cannot book the driving test until you have passed the theory test, so pass it before you start an intensive course. The free DriveSQ Theory Pack app has mock tests and hazard perception practice."),
            ("Can you guarantee a pass or a test date?", "No. Nobody can guarantee a pass, and test dates are released by DVSA. We plan your hours around the date you have and tell you honestly if you are not ready."),
            ("Are intensive courses a good idea?", "They suit people who can give several full days a week and who learn well under pressure. Many learners do better semi-intensive: two or three 2-hour lessons a week, with time between them to take it in.")]
    finish("intensive", p, titles(n, b, "Intensive Driving Course", "£350/10hrs"), fit(f"Intensive driving courses in {n}, {b} ({p['district']}): £350 per 10 hours, and the driving test wait at {s0['short']} ({fmt(s0['med'], ' weeks')}) to plan around.",
              f"Intensive driving courses in {n} ({p['district']}): £350 per 10 hours, and the {s0['short']} driving test wait to plan around.", f"Intensive driving courses in {n}: £350 per 10 hours, with local driving test waiting times."),
              f"intensive driving course {n.lower()}, crash course driving {n.lower()}, fast pass driving course {n.lower()}, intensive driving lessons {b.lower()}, one week driving course {n.lower()}",
              None, f"Lessons packed into weeks, planned around your test date in {e(n)}", [("bi-geo-alt", p["district"]), ("bi-speedometer2", "10, 20 or 30 hours"), ("bi-cash-coin", "£350 per 10 hrs")], ("#centres", "bi-hourglass-split", "Test waits"), secs, faqs, ["gm_book"])


def female(p):
    n, b, dist, by, s0, r = base(p); y = GCEN[by[0]]["years"][Y]; g = GNAT["years"][Y]; sch = p["schools"]; coll = [x for x in sch if x[2] in ("college", "university")] + [x for x in sch if x[2] == "school"]
    story = (f"<p>{where(p)} Plenty of learners ask for a female driving instructor: some feel calmer, some have had a bad experience, and for some it is a family or faith preference. You do not have to give a reason. "
             f"Write it in the notes box on the form, and we tell you before you pay whether a female instructor covers {e(n)} at the times you need. If none is free we say so, and you decide.</p>"
             f"<p>At {e(s0['name'])}, the nearest test centre ({miles(dist[by[0]])}), women took {y['fn']:,} car tests in {Y} and {fmt(y['f'])} passed; men took {y['mn']:,} and {fmt(y['m'])} passed. "
             f"Across Great Britain the figures were {fmt(g['f'])} and {fmt(g['m'])}. "
             + ("Lessons start and finish wherever suits you" + (f", for example {e(coll[0][1])} ({coll[0][0]} mi)" if coll else "") + (f" or {e(p['stations'][0][1])} station" if p["stations"] else "") + ".</p>"))
    tab = table(["Test centre", "Distance", "Tests taken by women", "Women's pass rate", "Men's pass rate", f"Median wait ({WMO})"],
                [(glink(k, SG[k]["short"]), f"{dist[k]} mi", f"{GCEN[k]['years'][Y]['fn']:,}", fmt(SG[k]["f"]), fmt(SG[k]["m"]), fmt(SG[k]["med"], " wks")) for k in by[:6]], f"DVSA via GOV.UK, car driving tests by gender, {Y}. Distances are straight lines from {n}.")
    cs = [("bi-person-check", "Ask in the form", "Add a note to the booking form. We check who covers your postcode before you pay."),
          ("bi-patch-check", "Checked by DVSA", "Every instructor shows a DVSA badge in the windscreen: green for an approved driving instructor, pink for a trainee. Nobody gets either badge without a criminal record check."),
          ("bi-gear-wide", "Manual or automatic", "Say which you want. Both are £35 an hour for lessons of 2 hours or more."),
          ("bi-geo", "Pick-up where you choose", "Home, school, college or work in " + n + ".")]
    secs = [kpis([(fmt(y["f"]), f"women's pass rate, {s0['short']} {Y}"), (f"{y['fn']:,}", f"tests taken by women at {s0['short']}"), (f"{dist[by[0]]} mi", f"to {s0['short']} test centre"), ("£35/hr", "manual or automatic")]),
            sec("local", n, f"Female driving instructors in {e(n)}", f"{b} · {p['district']}", story + cards(cs)),
            sec("centres", "DVSA figures", f"Pass rates for women near {e(n)}", "The six nearest test centres.", tab, alt=True)]
    faqs = [(f"Can I have a female driving instructor in {n}?", f"Ask in the form. We check whether a female instructor covers {n} ({p['district']}) at your times and tell you before you pay. If none is available we say so, and you can choose another instructor or leave it."),
            ("Does a female instructor cost more?", "No. " + PRICE_A),
            (f"What is the pass rate for women near {n}?", f"{fmt(y['f'])} at {s0['name']} in {Y}, from {y['fn']:,} tests (DVSA). For men it was {fmt(y['m'])}. The Great Britain figures were {fmt(g['f'])} and {fmt(g['m'])}."),
            ("I am a nervous learner. Will that be a problem?", "No. Say so in the form. Lessons start on quiet roads at your pace, and you can stay with the same instructor throughout.")]
    finish("female", p, titles(n, b, "Female Driving Instructor"), fit(f"Female driving instructors in {n}, {b} ({p['district']}): ask in the form and we confirm before you pay. £35/hr, manual or automatic, with DVSA pass rates.",
           f"Female driving instructors in {n} ({p['district']}): ask in the form and we confirm before you pay. £35/hr, manual or automatic.", f"Female driving instructors in {n}: we confirm before you pay. £35/hr, manual or automatic."),
           f"female driving instructor {n.lower()}, lady driving instructor {n.lower()}, female driving instructors {b.lower()}, women driving instructor {p['district'].lower()}",
           None, f"Ask for a female instructor in {e(n)}. We confirm before you pay", [("bi-geo-alt", p["district"]), ("bi-person-check", "Confirmed first"), ("bi-cash-coin", "£35/hr")], ("#centres", "bi-bar-chart", "Pass rates"), secs, faqs, ["gm_adi"])


def refresher(p):
    n, b, dist, by, s0, r = base(p)
    story = (f"<p>{where(p)} Refresher lessons are for people who already hold a full licence: you passed years ago and stopped driving, you have moved here and the roads are new, or there is one thing you avoid, such as motorways, roundabouts or parking. "
             f"There is no test at the end. You choose what to work on.</p><p>{roadmix(n, r)}{mway(r)}"
             + (f" Numbered roads within a mile: {e(', '.join(x for x, _ in r['numbered'][:5]))}." if r["numbered"] else "") + "</p>")
    cs = [("bi-signpost-2", "Motorways", (f"Join, change lanes and leave at {mj_name(r['mj'][0][1])}, {miles(r['mj'][0][0])} from {n}." if r["mj"] else "A session on the nearest motorway, with joining, lane discipline and leaving.")),
          ("bi-arrow-repeat", "Roundabouts", (f"{r['roundabouts']} full-size and {r['mini']} mini-roundabouts within a mile to rebuild your lane choice." if r["roundabouts"] + r["mini"] else "None within a mile, so the lesson goes to the nearest multi-lane roundabouts.")),
          ("bi-p-square", "Parking", "Bay parking, parallel parking and pulling up on the right, in your own car if you prefer."),
          ("bi-moon", "Night and bad weather", "Evening lessons for driving in the dark, rain and glare."),
          ("bi-book", "Rule changes", "The 2022 Highway Code changes: the hierarchy of road users, priority for pedestrians at junctions and passing distances for cyclists.")]
    secs = [kpis([(f"{r['roundabouts'] + r['mini']}", "roundabouts within a mile"), (f"{r['dual']:g} mi", "dual carriageway within a mile"), (f"{r['mj'][0][0]:g} mi" if r["mj"] else "n/a", "to the nearest motorway junction"), ("£35/hr", "2 hours or more")]),
            sec("local", n, f"Refresher driving lessons in {e(n)}", f"{b} · {p['district']}", story + cards(cs)),
            road_sec(rkey(p), n, alt=True)]
    faqs = [(f"How much are refresher lessons in {n}?", "£35 an hour for lessons of 2 hours or more, or £40 for a single hour. Most people book one or two 2-hour sessions."),
            ("Can I use my own car?", "Yes, if it is taxed, insured for you and roadworthy. Or use the instructor's dual-control car, manual or automatic."),
            ("I passed abroad. Can I take refresher lessons?", "Yes. Lessons cover UK roundabouts, road markings, speed limits and driving on the left. Check GOV.UK for how long you can drive on your licence and whether you can exchange it."),
            (f"Where is the nearest motorway to {n} for practice?", (f"{mj_name(r['mj'][0][1])}, {miles(r['mj'][0][0])} away" + (f", then {mj_name(r['mj'][1][1])} at {miles(r['mj'][1][0])}" if len(r["mj"]) > 1 else "") + "." if r["mj"] else "There is no motorway junction within range in our road data, so we plan the route with you."))]
    finish("refresher", p, titles(n, b, "Refresher Driving Lessons"), fit(f"Refresher driving lessons in {n}, {b} ({p['district']}) for full licence holders: motorways, roundabouts, parking and confidence. £35/hr.",
           f"Refresher driving lessons in {n} ({p['district']}) for full licence holders: motorways, roundabouts and parking. £35/hr."),
           f"refresher driving lessons {n.lower()}, motorway lessons {n.lower()}, driving confidence lessons {n.lower()}, refresher lessons {b.lower()}",
           None, f"Already passed? Get your confidence back on {e(n)}'s roads", [("bi-geo-alt", p["district"]), ("bi-card-checklist", "Full licence holders"), ("bi-cash-coin", "£35/hr")], ("#local", "bi-signpost-split", "What we cover"), secs, faqs, [])


def cheap(p):
    n, b, dist, by, s0, r = base(p)
    story = (f"<p>{where(p)} The cheapest hourly rate is not always the cheapest way to a licence. What matters is the total: lessons, the theory test, the driving test, and how many attempts it takes. "
             f"Here is every DriveSQ price and every official fee, so you can add it up before you book.</p>")
    pt = table(["What", "Price", "Works out at"], [("Single 1-hour lesson", "£40", "£40 an hour"), ("Lessons of 2 hours or more", "£35 an hour", "£70 for 2 hours"), ("10-hour block", "£350", "£35 an hour"),
                                                 ("First 10 hours, new learners", "£330", "£33 an hour"), ("First 10 hours, students and NHS staff", "£320", "£32 an hour")], "Manual and automatic are the same price. Prices are the same in every part of Greater Manchester.")
    ft = table(["Official fee", "Cost", "Paid to"], [("Provisional licence, online", "£34", "DVLA"), ("Theory test", "£23", "DVSA"), ("Driving test, weekday", "£62", "DVSA"), ("Driving test, evening, weekend or bank holiday", "£75", "DVSA")], "Fees from GOV.UK.")
    tt = table(["Hours of lessons", "Lessons (new learner)", "With licence, theory and one weekday test"], [(str(h), f"£{330 + 35 * (h - 10):,}", f"£{330 + 35 * (h - 10) + 34 + 23 + 62:,}") for h in (20, 30, 40, 45)],
               "Examples only. Nobody can tell you how many hours you will need before they have seen you drive.")
    cs = [("bi-arrow-repeat", "Retakes cost more than lessons", f"Each extra attempt is another £62 or £75, plus lessons while you wait. The median wait at {s0['short']} was {fmt(s0['med'], ' weeks')} in {WMO}."),
          ("bi-clock", "Check the lesson length", "Compare prices per full 60 minutes behind the wheel."),
          ("bi-shield-check", "Pay after we confirm", "We confirm an instructor for your postcode before you pay anything."),
          ("bi-phone", "Free theory practice", "The DriveSQ Theory Pack app is free: mock tests, hazard perception clips and road signs.")]
    secs = [kpis([("£35", "an hour, 2 hours or more"), ("£330", "first 10 hours, new learners"), ("£320", "students and NHS staff"), (fmt(s0["first"]), f"first-attempt pass rate, {s0['short']}")]),
            sec("local", n, f"Driving lesson prices in {e(n)}", f"{b} · {p['district']}", story + pt + cards(cs)),
            sec("total", "The whole cost", f"What learning to drive costs in {e(n)}", "Lessons plus official fees.", ft + tt, alt=True),
            sec("centres", "Test centres", f"Test centres near {e(n)}", "", choice(n, dist) + centre_rows(dist)[1])]
    faqs = [(f"How much are driving lessons in {n}?", PRICE_A), (f"What is the cheapest way to learn to drive in {n}?", "Book lessons of 2 hours in blocks of 10, practise theory for free, and take the test when your instructor says you are ready. Failing and rebooking costs more than a few extra lessons."),
            ("Are there discounts for students?", "Yes. Students and NHS staff get their first 10 hours for £320. New learners who are neither get them for £330."),
            ("Do I pay before I know who my instructor is?", "No. Send your postcode first. We confirm an instructor who covers your street, then you pay.")]
    finish("cheap", p, titles(n, b, "Cheap Driving Lessons", "From £32/hr"), fit(f"Driving lesson prices in {n}, {b} ({p['district']}): £35/hr, first 10 hours £330 (£320 students and NHS), and the full cost with DVSA fees added up.",
           f"Driving lesson prices in {n} ({p['district']}): £35/hr, first 10 hours £330, and the full cost with DVSA fees added up."),
           f"cheap driving lessons {n.lower()}, driving lesson prices {n.lower()}, affordable driving lessons {n.lower()}, driving lessons deals {b.lower()}, block booking driving lessons {n.lower()}",
           None, f"£35 an hour in {e(n)}. First 10 hours £330 for new learners", [("bi-geo-alt", p["district"]), ("bi-cash-coin", "£35/hr"), ("bi-tag", "10 hrs £330")], ("#total", "bi-calculator", "Full cost"), secs, faqs, ["gm_book"])


def instructor(p):
    n, b, dist, by, s0, r = base(p)
    story = (f"<p>{where(p)} Within half a mile of the centre there are {p['postcodes']:,} postcodes across {len(p['sectors'])} postcode sector{'' if len(p['sectors']) == 1 else 's'}. "
             f"Instructors work by area, so the first thing we do is match your postcode to an instructor who already teaches on your side of {e(n)}. You get their name before you pay.</p>"
             f"<p>{roadmix(n, r)} A local instructor plans lessons around those roads and around {e(s0['name'])}, {miles(dist[by[0]])} away, where most {e(n)} learners take the test.</p>")
    st = table(["Postcode sector", "Postcodes within ½ mile"], [(e(sc), f"{c:,}") for sc, c in p["sectors"]], "Source: OS Code-Point Open.")
    cs = [("bi-patch-check", "Green badge or pink badge", "An approved driving instructor (ADI) shows a green badge in the windscreen. A trainee shows a pink one. Only people on DVSA's register may charge for car lessons. Ask to see the badge."),
          ("bi-person-lines-fill", "One instructor", "You stay with the same instructor, who tracks your progress in the DriveSQ Portal app."),
          ("bi-gear-wide", "Manual or automatic", "Say which you want, and whether you would like a female instructor."),
          ("bi-geo", "Door to door", f"Pick-up from home, school, college or work in {n}.")]
    secs = [kpis([(f"{p['postcodes']:,}", "postcodes within ½ mile"), (f"{dist[by[0]]} mi", f"to {s0['short']} test centre"), (fmt(s0["p"]), f"{s0['short']} pass rate {Y}"), ("£35/hr", "manual or automatic")]),
            sec("local", n, f"Driving instructors in {e(n)}", f"{b} · {p['district']}", story + cards(cs)),
            sec("sectors", "Postcodes", f"Where our instructors pick up around {e(n)}", "Send your full postcode and we confirm before you pay.", st, alt=True),
            sec("centres", "Test centres", f"Which driving test centre for {e(n)}?", "", choice(n, dist) + centre_rows(dist)[1])]
    faqs = [(f"How do I find a driving instructor in {n}?", f"Send your postcode in the form. We match you with an instructor who teaches in {n} ({p['district']}) and tell you who it is before you pay."),
            ("How do I know an instructor is qualified?", "Look for the DVSA badge in the windscreen: green for a fully approved instructor, pink for a trainee who is allowed to teach while finishing the qualification. You can also check GOV.UK's instructor finder."),
            (f"How much does a driving instructor cost in {n}?", PRICE_A),
            ("Can I change instructor?", "Yes. Tell us and we arrange another instructor who covers your postcode.")]
    finish("instructor", p, titles(n, b, "Driving Instructor"), fit(f"Driving instructors in {n}, {b} ({p['district']}): matched to your postcode and confirmed before you pay. £35/hr, manual or automatic, DVSA badge shown.",
           f"Driving instructors in {n} ({p['district']}): matched to your postcode and confirmed before you pay. £35/hr, manual or automatic."),
           f"driving instructor {n.lower()}, driving instructors {n.lower()}, driving school {n.lower()}, local driving instructor {p['district'].lower()}, driving instructors {b.lower()}",
           None, f"Matched to your postcode in {e(n)} and confirmed before you pay", [("bi-geo-alt", p["district"]), ("bi-patch-check", "DVSA badge"), ("bi-cash-coin", "£35/hr")], ("#sectors", "bi-geo", "Postcodes"), secs, faqs, ["gm_adi"])


BUILD = {"auto": auto, "manual": manual, "intensive": intensive, "female": female, "refresher": refresher, "cheap": cheap, "instructor": instructor}


def hub(s):
    """one page per lesson type listing every place, by borough"""
    a = SV[s][1]; n = sum(1 for (t, *_), f in FILES.items() if t == s)
    secs = [kpis([(f"{n:,}", "places covered"), ("10", "boroughs"), ("9", "test centres"), ("£35/hr", "2 hours or more")])]
    for i, b in enumerate(BOROS):
        ps = sorted((q for q in PL if q["boro"] == b and sfile(s, q)), key=lambda q: q["name"])
        if ps: secs.append(sec(b.lower(), b, f"{a}: {b}", f"{len(ps)} places", chips([(sfile(s, q), q["name"]) for q in ps]), alt=bool(i % 2)))
    faqs = [(f"Which parts of Greater Manchester do you cover for {a.lower()}?", "Every borough: Bolton, Bury, Manchester, Oldham, Rochdale, Salford, Stockport, Tameside, Trafford and Wigan. " + COVER),
            ("How much does it cost?", PRICE_A)]
    low = a.lower() if s != "cheap" else "driving lesson prices"
    gpage(hubf(s), a, f"{a}: Greater Manchester | DriveSQ",
          fit(f"{a} in every part of Greater Manchester: {n:,} towns and neighbourhoods across all ten boroughs, each with its own DVSA test centre figures. £35/hr."),
          f"{low} greater manchester, {low} manchester, {low} near me", hero("Greater Manchester", a, "every area.", f"{n:,} towns and neighbourhoods, ten boroughs", [("bi-geo-alt", "All 10 boroughs"), ("bi-cash-coin", "£35/hr"), ("bi-phone", "Free app")], ("#bolton", "bi-list", "Find your area")),
          secs, faqs, ["gm_os", "data"], pick=[(hubf(t), f"{SV[t][2]}: every area") for t in SV if t != s] + [(GHUB2, "Driving lessons: every area")])


def link_places():
    """each place's main page links to its lesson-type pages (idempotent)"""
    cur = re.compile(re.escape(MARK) + ".*?" + re.escape(END) + "\n?", re.S); st = "display:inline-block;margin:0 8px 8px 0;padding:8px 14px;border:1px solid #d9d9df;border-radius:999px;font-size:.9rem;text-decoration:none;background:#fff;color:#141414"; k = 0
    for p in PL:
        f = os.path.join(HERE, p["file"])
        if not os.path.exists(f): continue
        h = open(f, encoding="utf-8").read(); items = [(sfile(s, p), SV[s][1]) for s in SV if sfile(s, p) and sfile(s, p) != p["file"]]
        blk = (MARK + f'<section aria-label="Lesson types in {e(p["name"])}" style="background:#f6f6f8;border-top:1px solid #e4e4ea"><div style="max-width:1100px;margin:0 auto;padding:22px 16px 14px"><h2 style="font-size:1.15rem;margin:0 0 12px">Lesson types in {e(p["name"])}</h2>'
               + "".join(f'<a href="/{a}" style="{st}">{e(t)} in {e(p["name"])}</a>' for a, t in items) + "</div></section>" + END)
        base_h = cur.sub("", h); anchor = "<!-- DSQ-LC -->" if "<!-- DSQ-LC -->" in base_h else "<footer" if "<footer" in base_h else "</body>"
        new = base_h.replace(anchor, blk + "\n" + anchor, 1)
        if new != h: open(f, "w", encoding="utf-8").write(new)
        k += 1
    # the Greater Manchester hub links to the lesson-type hubs
    f = os.path.join(HERE, GHUB2)
    if os.path.exists(f):
        h = open(f, encoding="utf-8").read(); mk, en = "<!-- DSQ-GM-SVCHUB -->", "<!--/ DSQ-GM-SVCHUB -->"
        blk = mk + '<section style="background:#f6f6f8;border-top:1px solid #e4e4ea"><div style="max-width:1100px;margin:0 auto;padding:22px 16px 14px"><h2 style="font-size:1.15rem;margin:0 0 12px">Browse by lesson type</h2>' + "".join(f'<a href="/{hubf(s)}" style="{st}">{SV[s][1]}: every area</a>' for s in SV) + "</div></section>" + en
        b2 = re.sub(re.escape(mk) + ".*?" + re.escape(en) + "\n?", "", h, flags=re.S); anchor = "<!-- DSQ-LC -->" if "<!-- DSQ-LC -->" in b2 else "<footer"
        new = b2.replace(anchor, blk + "\n" + anchor, 1)
        if new != h: open(f, "w", encoding="utf-8").write(new)
    return k


def main():
    for s, p in MINE: BUILD[s](p)
    for s in SV: hub(s)
    for f, h in GPAGES.items(): open(os.path.join(HERE, f), "w", encoding="utf-8").write(h)
    sm = os.path.join(HERE, "sitemap-1.xml"); x = open(sm, encoding="utf-8").read(); add = []
    for f in GPAGES:
        loc = f"<loc>{L.SITE}/{f}</loc>"
        if loc in x: x = re.sub(re.escape(loc) + r"<lastmod>[^<]*</lastmod>", loc + f"<lastmod>{TODAY}</lastmod>", x)
        else: add.append(f"  <url>{loc}<lastmod>{TODAY}</lastmod></url>\n")
    open(sm, "w", encoding="utf-8").write(x.replace("</urlset>", "".join(add) + "</urlset>"))
    from collections import Counter
    print("wrote", len(GPAGES), "pages:", dict(Counter(s for s, _ in MINE)), "+", len(SV), "hubs | linked from", link_places(), "place pages")


if __name__ == "__main__":
    main()
