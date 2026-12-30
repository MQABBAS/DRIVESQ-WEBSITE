#!/usr/bin/env python3
"""automatic-driving-lessons-manchester.html: the page built to answer "automatic driving lessons manchester".
Its own material: DriveSQ's enquiry totals showing learners moving to automatic (ML.AUTO_M, ML.ENQ), DVSA's automatic test counts and pass rates
for every Greater Manchester centre and for Great Britain (_data/dvsa_centres_gm.json), the GOV.UK licence rules, and the postcode test centre tool.
Run:  python3 generate_manchester_auto.py     (after generate_manchester_landing.py; before generate_resources.py)"""
import generate_manchester_landing as ML
from generate_manchester_landing import *      # noqa: F401,F403

FA = "automatic-driving-lessons-manchester.html"
FM = ML.F
src, note, prose, pc, ENQ, AUTO_M = ML.src, ML.note, ML.prose, ML.pc, ML.ENQ, ML.AUTO_M


def national_sec():
    rows = []
    for y in ("2012-13", "2015-16", "2019-20", "2022-23", "2024-25", Y):
        n, s, p = ML.nat_auto(y)
        rows.append((y, f"{n:,}", f"<b>{s:g}%</b>", fmt(p)))
    n0, s0, _ = ML.nat_auto("2012-13"); n1, s1, p1 = ML.nat_auto(Y)
    return sec("national", "DVSA data", "Automatic driving tests in Great Britain, year by year",
               f"Automatic tests have gone from {s0:g}% of all car tests to {s1:g}% in thirteen years.",
               table(["Year (April to March)", "Tests taken in an automatic", "Share of all car tests", "Automatic pass rate"], rows,
                     f"Source: {src('data', 'DVSA driving test data (DRT122)')}. Share is automatic tests divided by all car tests in the same year.") +
               prose(f"That is {n1 / n0:.1f} times as many automatic tests as in 2012-13. The automatic pass rate has risen too, from {fmt(ML.nat_auto('2012-13')[2])} to {fmt(p1)}, "
                     f"though it is still below the {fmt(NP)} for all tests."), alt=True)


def centres_auto_sec():
    order = sorted(GC, key=lambda k: -(ML.auto_share(k) or (0, 0, 0))[1])
    rows = []
    for k in order:
        now, old = ML.auto_share(k), ML.auto_share(k, "2015-16")
        if not now: continue
        rows.append((GMOD.glink(k, SG[k]["short"]), f"{now[0]:,}", f"<b>{now[1]}%</b>", f"{old[1]}%" if old else "—", fmt(SG[k]["auto"]), fmt(SG[k]["manual"])))
    top = order[0]; t = ML.auto_share(top)
    return sec("centres", "Only on this page", "Automatic tests at every Manchester test centre",
               f"How many tests each Greater Manchester centre ran in an automatic in {Y}, what share that is, and how automatic and manual pass rates compare.",
               table(["Test centre", f"Automatic tests {Y}", "Share of the centre's tests", "Share in 2015-16", "Automatic pass rate", "Manual pass rate"], rows,
                     f"Source: {src('data', 'DVSA (DRT122)')}, April 2025 to March 2026. Manual pass rates are worked out as all tests minus automatic tests.") +
               prose(f"<b>{SG[top]['short']}</b> has the highest share: {t[1]}% of its tests were in an automatic. At every centre the automatic pass rate is lower than the manual one. "
                     "That does not mean an automatic is harder to pass in. DVSA's figures count who turns up: people who choose automatic often do so because clutch control was holding them back, "
                     "and many take fewer lessons. On the same roads, with the same preparation, an automatic leaves you more attention for junctions, mirrors and speed.",
                     f'See every centre in full: <a href="{GHUB}">all 9 Greater Manchester test centres compared</a>.'))


def rules_auto_sec():
    c = cards([("bi-card-checklist", "An automatic licence is automatic only", "Pass in an automatic and your licence lets you drive automatic cars only. Pass in a manual and you can drive both."),
               ("bi-arrow-up-right-circle", "You can upgrade later", "To add manual later you take the practical test again in a manual car. GOV.UK says you do not need to take another theory test."),
               ("bi-clipboard-check", "The test is the same", "Same test in either car: an eyesight check, 'show me, tell me' questions, about 40 minutes of driving including around 20 minutes of independent driving, and one reversing manoeuvre."),
               ("bi-ev-station", "Electric cars count as automatic", "An electric car has no clutch or gears, so a test passed in one gives an automatic licence. An automatic licence covers electric cars."),
               ("bi-person-check", "Only you can book the test", "Since 12 May 2026 only the learner can book, change or cancel a car test, on GOV.UK. Each booking can be changed 2 times."),
               ("bi-signpost-2", "Motorways", "A learner may drive on a motorway only with an approved driving instructor in a dual-controlled car, in a manual or an automatic.")])
    return sec("rules", "DVSA rules", "The rules for learning in an automatic", "What the licence allows, how the test works and what changed in 2026. Each rule is linked to its source.",
               c + note(f"Sources: {src('g_auto')}; {src('g_test')}; {src('g_rules')}; {src('g_mway')}."), alt=True)


def choose_sec():
    return sec("choose", "Manual or automatic", "Should you learn in an automatic?", "An honest comparison. The price is the same with DriveSQ, so choose on what suits you.",
               table(["", "Automatic", "Manual"],
                     [("<b>Price with DriveSQ</b>", f"£{PRICE['hr']} an hour", f"£{PRICE['hr']} an hour"),
                      ("<b>What you control</b>", "Steering, accelerator, brake", "Steering, accelerator, brake, clutch and gears"),
                      ("<b>Stalling and hill starts</b>", "The car cannot stall", "Part of what you learn"),
                      ("<b>Licence you get</b>", "Automatic cars only", "Manual and automatic"),
                      ("<b>Stop-start traffic</b>", "Easier: no clutch work in queues", "More work in queues"),
                      ("<b>Suits</b>", "Nervous learners, people short of time, anyone who will only drive automatic or electric cars", "People who want the widest choice of cars, including older and cheaper used ones")]) +
               prose("<b>Our honest advice.</b> If you already know you will drive an automatic or electric car, learn in one. If you may need to drive a manual for work, a van or a family car, "
                     "learn manual. If you have tried manual and the clutch is the only thing stopping you, switching is a sensible move, not a failure."))


def faqs():
    n = ENQ["n"]; n1, s1, p1 = ML.nat_auto(Y); wd = ML.auto_share("west-didsbury"); ch = ML.auto_share("cheetham-hill")
    return [("How much are automatic driving lessons in Manchester?", f"With DriveSQ, £{PRICE['hr']} an hour for lessons of 2 hours or more, the same as manual. A 10-hour block is £{PRICE['block']}, and new learners pay £{PRICE['new']} for their first 10 hours."),
            ("Are more people learning in an automatic?", f"Yes. {pc(ENQ['auto'], n)} of DriveSQ's {n} Greater Manchester enquiries between {ENQ['from']} and {ENQ['to']} asked for automatic, up from {pc(AUTO_M[0][2], AUTO_M[0][1])} in September. Nationally, DVSA figures show {s1:g}% of car tests in {Y} were taken in an automatic."),
            ("Is it easier to pass in an automatic?", f"There is less to control, because there is no clutch or gears and the car cannot stall. But DVSA's automatic pass rate for Great Britain in {Y} was {fmt(p1)}, below the {fmt(NP)} for all tests. The figures reflect who takes automatic tests, not how hard the car is."),
            ("Can I drive a manual car with an automatic licence?", "No. An automatic licence covers automatic cars only. To drive a manual you take the practical test again in a manual car. GOV.UK says you do not need to retake the theory test."),
            ("Is the driving test different in an automatic?", "No. It is the same test: an eyesight check, 'show me, tell me' questions, about 40 minutes of driving with around 20 minutes of independent driving, and one reversing manoeuvre."),
            ("How many automatic lessons will I need?", "DVSA's Ready to Pass? campaign gives an average of 45 hours of lessons plus 22 hours of private practice for all learners. Many people need fewer hours in an automatic because there is no clutch control to learn, but nobody can promise a number."),
            ("Which Manchester test centre is best for an automatic test?", f"Use the one nearest your lessons. In {Y}, {wd[1]}% of tests at West Didsbury and {ch[1]}% at Cheetham Hill were in an automatic. Put your postcode in the tool on this page to see the automatic pass rate at your nearest centre."),
            ("Can I switch from manual to automatic part-way through?", "Yes. What you have learned about junctions, mirrors, roundabouts and road positioning carries over. Tell us in the form and we match you to an automatic car."),
            ("Do electric cars need an automatic licence?", "An automatic licence covers electric cars, because they have no clutch or gears. A test passed in an electric car gives an automatic licence."),
            ("Do you have automatic cars near me?", "Send your postcode in the form at the top of the page. We confirm an automatic car and instructor for your area before you pay anything, and tell you straight away if we can't."),
            ("Can I do an intensive course in an automatic?", "Yes. Choose Intensive Course in the form and tell us it is automatic and whether you have a test date. We will tell you honestly whether the hours you want are enough."),
            ("Can I practise in a family car between lessons?", "Yes, if it is an automatic, you are insured on it, it shows L plates, and the person with you is over 21 and has held a full licence for that type of car for 3 years."),
            ("What if I stop part-way through a block?", f"Unused hours are refunded, with hours already taken counted at £{PRICE['hr']} each. There is a full refund within 14 days if no lessons have been taken.")]


def build():
    title = "Automatic Driving Lessons Manchester | £35/hr | DriveSQ"
    desc = f"Automatic driving lessons in Manchester at £35/hr, the same as manual. {pc(ENQ['auto'], ENQ['n'])} of our learners now choose automatic. Automatic pass rates for all 9 test centres."
    assert len(title) <= 60 and 70 <= len(desc) <= 160, (len(title), len(desc))
    fq = faqs(); n1, s1, p1 = ML.nat_auto(Y); u = f"{L.SITE}/{FA}"
    price = sec("prices", "Prices", "Automatic driving lesson prices in Manchester", "Automatic costs the same as manual. No booking fee and nothing to pay until an instructor is confirmed.",
                price_cards().replace("(£40 for a single hour)", "").replace(f" (£{PRICE['single']} for a single hour)", ""))
    areas = ML.areas_sec().replace("Driving lessons across Manchester", "Automatic driving lessons across Manchester")
    more = sec("more", "Related", "More on learning to drive in Manchester", "", chips(ML.here([(FM, "Driving lessons in Manchester"), ("manual-driving-lessons-manchester.html", "Manual lessons"),
               ("intensive-driving-course-manchester.html", "Intensive courses"), ("nervous-driver-lessons-manchester.html", "Nervous drivers"), ("female-driving-instructor-manchester.html", "Female instructors"),
               ("refresher-driving-lessons-manchester.html", "Refresher lessons"), ("driving-test-centre-finder.html", "Test centre finder"), ("driving-lesson-cost-calculator.html", "Cost calculator"),
               ("reasons-for-failing-driving-test-manchester.html", "Why people fail"), (GHUB, "All 9 test centres compared")])), alt=True)
    secs = [kpis([(pc(ENQ["auto"], ENQ["n"]), "of our enquiries ask for automatic"), ("£35/hr", "same price as manual"), (f"{s1:g}%", f"of GB car tests were automatic in {Y}"), ("5/5", "on Google, 220+ reviews")]),
            ML.review_banner(), ML.auto_trend_sec(), national_sec(), centres_auto_sec(), ML.finder_sec(alt=True), choose_sec(), rules_auto_sec(), price, ML.cost_sec(), areas, more, ML.how_sec(),
            passes_sec(4, 0, where="Manchester").replace(" Manchester pass photos go here as our Birmingham learners pass.", ""),
            protect_sec("Manchester"), app_sec(where="Manchester").replace("Most Birmingham driving schools give", "Most driving schools give"),
            sources(["data", "dsq_enq", "g_auto", "g_test", "g_rules", "g_book", "g_mway", "g_fees", "g_prov", "g_ready", "g_practice", "app"]),
            faq_html(fq).replace("Driving lessons in Birmingham: FAQs", "Automatic driving lessons in Manchester: FAQs").replace("bhamFaq", "gmFaq"),
            '<div class="sol-form" id="book">' + G.form("Book automatic driving lessons in Manchester", "Choose Automatic and send your postcode: we confirm an automatic car for your area before you pay anything. A real person replies, usually within the hour.", G.LESSON_OPTS) + "</div>"]
    crumb = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": L.SITE + "/"},
             {"@type": "ListItem", "position": 2, "name": "Driving lessons in Manchester", "item": f"{L.SITE}/{FM}"}, {"@type": "ListItem", "position": 3, "name": "Automatic driving lessons in Manchester", "item": u}]}
    svc = {"@context": "https://schema.org", "@type": "Service", "@id": u + "#service", "name": "Automatic driving lessons in Manchester", "serviceType": "Automatic driving lessons", "url": u,
           "provider": {"@id": f"{L.SITE}/#school"}, "areaServed": [{"@type": "City", "name": "Manchester"}, {"@type": "AdministrativeArea", "name": GM}],
           "offers": [{"@type": "Offer", "name": "Automatic lesson (2 hours or more), per hour", "price": str(PRICE["hr"]), "priceCurrency": "GBP"},
                      {"@type": "Offer", "name": "10-hour automatic block", "price": str(PRICE["block"]), "priceCurrency": "GBP"}]}
    data = {"@context": "https://schema.org", "@type": "Dataset", "name": "Automatic driving lesson demand and automatic test results in Greater Manchester", "url": u + "#automatic",
            "description": f"DriveSQ enquiry totals by month showing the share asking for automatic lessons, with DVSA automatic test counts and pass rates for nine Greater Manchester test centres, {Y}.",
            "creator": {"@id": f"{L.SITE}/#school"}, "license": "https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/", "isBasedOn": I.SRC["data"][1], "temporalCoverage": "2012/2026"}
    eyebrow, h1, sub, ticks, ctas = hero("Manchester · automatic", "Automatic driving lessons", "Manchester.", "£35 an hour, the same as manual. No clutch, no stalling. Pay nothing until your instructor is confirmed.",
                                         [("bi-cash-coin", "£35/hr"), ("bi-star-fill", "5/5 Google"), ("bi-lightning-charge", "No clutch")], ("#prices", "bi-tag", "See prices"))
    ctas = ctas[:1] + [("ghost", "#centres", "bi-bar-chart", "Automatic pass rates")]
    h = ML.shell_page(title, desc, "automatic driving lessons manchester, automatic driving instructor manchester, automatic driving school manchester, automatic driving lessons near me",
                      [L.faq_schema(fq), crumb, svc, data], (eyebrow, h1, sub, ticks, ctas), secs, fname=FA)
    return h.replace('aria-label="DriveSQ — Driving lessons in Greater Manchester"', 'aria-label="DriveSQ — Automatic driving lessons in Manchester"')


def main():
    h = build()
    open(os.path.join(HERE, FA), "w", encoding="utf-8").write(h)
    sm = os.path.join(HERE, "sitemap-1.xml"); x = open(sm, encoding="utf-8").read(); loc = f"<loc>{L.SITE}/{FA}</loc>"; today = __import__("datetime").date.today().isoformat()
    if loc in x: x = re.sub(re.escape(loc) + r"<lastmod>[^<]*</lastmod>", loc + f"<lastmod>{today}</lastmod>", x)
    open(sm, "w", encoding="utf-8").write(x)
    words = len(re.sub(r"<script.*?</script>|<style.*?</style>|<[^>]+>", " ", h, flags=re.S).split())
    print("wrote", FA, len(h), "bytes,", words, "words")


if __name__ == "__main__":
    main()
