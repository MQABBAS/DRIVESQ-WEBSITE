"""Builds driving-lessons-bolton.html: the flagship page for "driving lessons Bolton", in the same frame as the Manchester flagship
(booking form in the hero). Figures: DVSA results for Bolton, Atherton and Bury test centres, and enquiry totals from the DriveSQ booking
system for BL1 to BL7 postcodes (totals only, nothing about any person). No instructor badge talk. Run: python3 generate_bolton_landing.py"""
import os, re
import generate_manchester_landing as ML
from generate_manchester_landing import *        # helpers shared with the Manchester page

F = "driving-lessons-bolton.html"
CHECKED = "30 December 2026"
ENQ_B = {"n": 28, "auto": 14, "from": "12 September", "to": "27 December 2026", "nov_dec": 25, "districts": [("BL1", "Town centre, Halliwell, Heaton, Smithills", 4), ("BL2", "Breightmet, Tonge, Harwood, Bradshaw", 6),
         ("BL3", "Great Lever, Deane, Little Lever, Daubhill", 7), ("BL4", "Farnworth, Kearsley", 7), ("BL5, BL6, BL7", "Westhoughton, Horwich, Lostock, Bromley Cross, Egerton", 4)]}
B, NEAR = SG["bolton"], ["bolton", "atherton", "bury"]
I.SRC.update({"dsq_enq_b": ("DriveSQ booking system: enquiry totals from BL1 to BL7 postcodes, 12 September to 27 December 2026", L.SITE + "/" + F + "#demand"),
              "pmf_b": ("PassMeFast: driving lessons in Bolton (average hourly rate)", "https://passmefast.co.uk/areas/greater-manchester/bolton/driving-lessons-bolton")})
lk = lambda f, t: f'<a href="{f}">{t}</a>' if os.path.exists(os.path.join(ML.HERE, f)) else t


def centre_sec():
    ms = [m for m in B["months"] if m["n"] >= 100]; hi = max(ms, key=lambda m: m["p"]); lo = min(ms, key=lambda m: m["p"])
    k = kpis([(fmt(B["p"]), f"Bolton pass rate {Y} (Great Britain {fmt(NP)})"), (fmt(B["first"]), "first-attempt pass rate"), (f"{B['zero']:,}", "passed first time with zero faults"), (f"{B['med']:g} weeks", f"median test wait, {B['wmo']}")])
    hist = table(["Year", "Pass rate", "Tests taken"], [(y, fmt(p), f"{n:,}") for y, p, n in B["hist"]], f"Bolton driving test centre, Weston Street. {src('data')}.")
    p = prose(f"<b>Above the national rate.</b> {B['n']:,} car tests were taken at Bolton in {Y} and {fmt(B['p'])} were passed, against {fmt(NP)} across Great Britain. Men passed {fmt(B['m'])}, women {fmt(B['f'])}.",
              f"<b>Manual and automatic.</b> Manual tests passed {fmt(B['manual'])}; automatic tests passed {fmt(B['auto'])} from {B['auto_n']:,} tests, which is {round(100 * B['auto_n'] / B['n'])}% of all tests at the centre.",
              f"<b>Best and worst month.</b> {hi['mo']} was highest at {fmt(hi['p'])}; {lo['mo']} was lowest at {fmt(lo['p'])}. Retakes passed {fmt(B['retake'])}.",
              "More detail: " + " · ".join([lk("bolton-driving-test-centre-pass-rate-wait-time.html", "Bolton pass rate and wait time"), lk("bolton-driving-test-routes-guide.html", "Bolton test routes guide"),
                                           lk("bolton-test-centre-roads-guide.html", "roads around the test centre"), lk("bolton-town-centre-driving-guide-bus-lanes.html", "town centre and bus lanes guide")]) + ".")
    return sec("centres", "Bolton test centre", "Bolton driving test centre in numbers", "What DVSA's own figures say about the centre most Bolton learners use.", k + p + hist, alt=True)


def age_sec():
    ages = ["17", "18", "19", "20", "21", "23", "25"]; rows = []
    for c in NEAR:
        a = {x["age"]: x["p"] for x in SG[c]["age"]}; rows.append([f"<b>{SG[c]['short']}</b>"] + [fmt(a[g]) if g in a else "—" for g in ages])
    return sec("ages", "By age", "Pass rate by age at Bolton and the two nearest centres", f"{Y}. The rate falls as age rises at all three, so adult learners gain the most from steady preparation.", table(["Test centre"] + [f"Age {g}" for g in ages], rows, src("data")))


def near_sec():
    rows = [(f"<b>{SG[c]['short']}</b>", fmt(SG[c]["p"]), fmt(SG[c]["first"]), fmt(SG[c]["auto"]), f"{SG[c]['med']:g} weeks", f"{SG[c]['cancel']['total']:,}", f"£{round(100 / SG[c]['p'] * 62)}") for c in NEAR]
    p = prose("<b>Moving a test.</b> Since 9 June 2026 a booked test can only be moved to one of the three centres nearest to where it was booked, and only twice. Choose the centre you will practise around.",
              f"<b>What a fail costs.</b> At Bolton's pass rate the average learner takes {100 / B['p']:.1f} tests for each licence. The last column is the average DVSA fee bill that implies, at £62 a test, before the car and extra lessons.",
              "Compare in detail: " + " · ".join([lk("bolton-vs-atherton-driving-test.html", "Bolton or Atherton"), lk("bolton-vs-bury-driving-test.html", "Bolton or Bury"), lk("bolton-area-driving-test-centres-compared.html", "all Bolton-area centres compared")]) + ".")
    return sec("compare", "Nearby centres", "Bolton, Atherton or Bury: which test centre?", "The three centres Bolton learners can realistically use.",
               table(["Test centre", f"Pass rate {Y}", "First attempt", "Automatic", "Median wait", "Tests DVSA cancelled", "Average DVSA fees per licence"], rows, src("data") + "; waits from " + src("gwaits") + "."), alt=True)


def demand_b_sec():
    rows = [(f"<b>{d}</b>", a, str(n)) for d, a, n in ENQ_B["districts"]]
    p = prose(f"<b>{ENQ_B['auto']} of {ENQ_B['n']} asked for automatic.</b> That is half of our Bolton enquiries between {ENQ_B['from']} and {ENQ_B['to']}, above the 44% we see across Greater Manchester. "
              f"At Bolton test centre automatic tests are {round(100 * B['auto_n'] / B['n'])}% of the total, so the people starting lessons now are choosing automatic faster than the test figures yet show.",
              f"<b>Bolton is new for us, and that helps you.</b> {ENQ_B['nov_dec']} of those {ENQ_B['n']} enquiries came in November and December. Our Bolton instructors had space when this page was written, so a start date is usually quick. Ask in the form.")
    return sec("demand", "Our own numbers", "Where Bolton learners are booking from", "Counted in our own booking system. Totals only.", table(["Postcode district", "Areas", "Enquiries"], rows, src("dsq_enq_b") + ".") + p)


def areas_b_sec():
    items = [("driving-lessons-farnworth.html", "Farnworth"), ("driving-lessons-kearsley-bolton.html", "Kearsley"), ("driving-lessons-little-lever.html", "Little Lever"), ("driving-lessons-westhoughton.html", "Westhoughton"),
             ("driving-lessons-horwich.html", "Horwich"), ("driving-lessons-blackrod.html", "Blackrod"), ("driving-lessons-lostock.html", "Lostock"), ("driving-lessons-heaton-lostock-chew-moor-bolton.html", "Heaton and Chew Moor"),
             ("driving-lessons-halliwell-bolton.html", "Halliwell"), ("driving-lessons-astley-bridge-bolton.html", "Astley Bridge"), ("driving-lessons-bromley-cross-bolton.html", "Bromley Cross"), ("driving-lessons-breightmet-bolton.html", "Breightmet"),
             ("driving-lessons-tonge-moor.html", "Tonge Moor"), ("driving-lessons-great-lever-bolton.html", "Great Lever"), ("driving-lessons-deane.html", "Deane"), ("driving-lessons-hulton-bolton.html", "Hulton")]
    svc = [("automatic-driving-lessons-bolton.html", "Automatic lessons in Bolton"), ("manual-driving-lessons-bolton.html", "Manual lessons"), ("intensive-driving-course-bolton.html", "Intensive courses"), ("female-driving-instructor-bolton.html", "Female instructor"),
           ("refresher-driving-lessons-bolton.html", "Refresher lessons"), ("pass-plus-bolton.html", "Pass Plus"), ("driving-lesson-prices-bolton.html", "Bolton prices"), ("driving-school-bolton.html", "Driving school Bolton"),
           ("bolton-theory-test-pass-rates.html", "Bolton theory test pass rates"), ("driving-lessons-manchester.html", "Driving lessons Manchester")]
    ch = lambda xs: chips([(f, t) for f, t in xs if os.path.exists(os.path.join(ML.HERE, f))])
    return sec("areas", "Areas", "Every part of Bolton, BL1 to BL7", "Pickup from home, work, school or college.", ch(items) + '<h3 class="mt-4" style="font-size:1.1rem">Lessons and guides for Bolton</h3>' + ch(svc))


def faqs_b():
    return [("How much are driving lessons in Bolton?", f"£{PRICE['hr']} an hour with DriveSQ for manual or automatic, in lessons of 2 hours or more. Ten hours is £{PRICE['block']}, or £{PRICE['new']} for a new learner's first ten."),
            ("What is the pass rate at Bolton driving test centre?", f"{fmt(B['p'])} in {Y}, from {B['n']:,} tests. The Great Britain rate was {fmt(NP)}. First attempts passed {fmt(B['first'])}."),
            ("How long is the wait for a driving test in Bolton?", f"The median wait was {B['med']:g} weeks in {B['wmo']}. It changes month to month, so check GOV.UK when you book."),
            ("Is it easier to pass at Bolton, Atherton or Bury?", f"In {Y} Bolton passed {fmt(B['p'])}, Atherton {fmt(SG['atherton']['p'])} and Bury {fmt(SG['bury']['p'])}. You pass more easily on roads you have practised on, so the centre near your lessons is usually the right choice."),
            ("Do you teach automatic in Bolton?", "Yes, at the same price as manual. Half of our Bolton enquiries are now for automatic."),
            ("Which parts of Bolton do you cover?", "All of BL1 to BL7: Bolton town, Farnworth, Kearsley, Little Lever, Westhoughton, Horwich, Blackrod, Lostock, Bromley Cross and the areas between."),
            ("How soon can I start?", "Our Bolton instructors had space when this page was written. Send the form and a real person replies, usually within the hour, with the first date available for your postcode."),
            ("Can I ask for a female instructor?", "Yes. Ask in the form and we tell you whether one is available for your postcode before you pay."),
            ("Do I pay before an instructor is confirmed?", "No. You pay nothing until an instructor who covers your postcode is confirmed."),
            ("Do I get the DriveSQ app?", "Yes. Every learner gets the free DriveSQ Student Portal: lesson notes, progress, theory practice and hazard clips.")]


def build():
    title = "Driving Lessons Bolton | £35/hr Manual & Auto | DriveSQ"
    desc = f"Driving lessons in Bolton from £35/hr, manual or automatic. Bolton test centre pass rate {fmt(B['p'])}, wait times, Atherton and Bury side by side. Book in a minute."
    assert len(title) <= 60 and 70 <= len(desc) <= 160, (len(title), len(desc))
    fq = faqs_b()
    price = sec("prices", "Prices", "Driving lesson prices in Bolton", "One price for manual and automatic. No booking fee and nothing to pay until an instructor is confirmed.",
                price_cards().replace("(£40 for a single hour)", "").replace(f" (£{PRICE['single']} for a single hour)", "") +
                ML.note(f"For comparison, {src('pmf_b', 'PassMeFast')} puts the average Bolton instructor at about £35 an hour. Checked {CHECKED}."))
    secs = [kpis([("£35/hr", "manual or automatic, 2 hrs+"), ("£330", "first 10 hours, new learners"), (fmt(B["p"]), f"Bolton test centre pass rate {Y}"), (f"{B['med']:g} wks", f"median test wait, {B['wmo']}")]),
            ML.review_banner(), price, centre_sec(), demand_b_sec(), near_sec(), age_sec(), areas_b_sec(), ML.rules_sec(), ML.how_sec(),
            protect_sec("Bolton"), app_sec(where="Bolton").replace("Most Birmingham driving schools give", "Most driving schools give"),
            sources(["data", "gwaits", "g_fees", "g_rules", "g_book", "g_move", "g_change", "dsq_enq_b", "pmf_b", "app"]),
            faq_html(fq).replace("Driving lessons in Birmingham: FAQs", "Driving lessons in Bolton: FAQs").replace("bhamFaq", "boltonFaq"),
            '<div class="sol-form" id="book">' + G.form("Book driving lessons in Bolton", "Send your postcode: we confirm an instructor who covers your area before you pay anything. A real person replies, usually within the hour.", G.LESSON_OPTS) + "</div>"]
    u = f"{L.SITE}/{F}"
    crumb = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": L.SITE + "/"}, {"@type": "ListItem", "position": 2, "name": "Driving lessons in Bolton", "item": u}]}
    svc = {"@context": "https://schema.org", "@type": "Service", "@id": u + "#service", "serviceType": "Driving lessons", "url": u, "provider": {"@type": "DrivingSchool", "name": "DriveSQ", "url": L.SITE + "/"},
           "areaServed": {"@type": "City", "name": "Bolton"}, "offers": {"@type": "Offer", "price": str(PRICE["hr"]), "priceCurrency": "GBP", "description": "Per hour, lessons of 2 hours or more; manual or automatic"}}
    data = {"@context": "https://schema.org", "@type": "Dataset", "name": "Bolton driving test centre results and DriveSQ Bolton enquiry totals", "url": u + "#centres",
            "description": f"Pass rates, first-attempt rates, waits and cancellations for Bolton, Atherton and Bury driving test centres ({Y}, DVSA), with DriveSQ enquiry totals by Bolton postcode district.",
            "license": "https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/", "creator": {"@type": "Organization", "name": "DriveSQ"}}
    eyebrow, h1, sub, ticks, ctas = hero("Bolton · BL1 to BL7", "Driving lessons", "Bolton.", "£35 an hour, manual or automatic. Book in a minute, pay nothing until your instructor is confirmed.",
                                         [("bi-cash-coin", "£35/hr"), ("bi-star-fill", "5/5 Google"), ("bi-bar-chart", f"{fmt(B['p'])} local pass rate")], ("#prices", "bi-tag", "See prices"))
    ctas = ctas[:1] + [("ghost", "#centres", "bi-bar-chart", "Bolton test centre figures")]
    h = ML.shell_page(title, desc, "driving lessons bolton, driving school bolton, driving instructors bolton, automatic driving lessons bolton, driving lessons farnworth, driving lessons horwich",
                      [L.faq_schema(fq), crumb, svc, data], (eyebrow, h1, sub, ticks, ctas), secs, fname=F)
    return h.replace("e.g. M14 5AB", "e.g. BL1 4AB")


if __name__ == "__main__":
    h = build(); open(os.path.join(ML.HERE, F), "w", encoding="utf-8").write(h)
    print("wrote", F, len(h), len(re.sub(r"<script.*?</script>|<style.*?</style>|<[^>]+>", " ", h, flags=re.S).split()), "words", h.count("Manchester"))
