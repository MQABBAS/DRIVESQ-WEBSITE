#!/usr/bin/env python3
"""DriveSQ - Bolton search-term pages, batch 8 (moving a test, retakes, town centre, lanes, eco, evenings, NHS, mature learners).
Reuses the builders in generate_bolton_terms.py. Run: python3 generate_bolton_terms2.py"""
import importlib.util, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
_s = importlib.util.spec_from_file_location("t1", os.path.join(HERE, "generate_bolton_terms.py"))
T = importlib.util.module_from_spec(_s); _s.loader.exec_module(T)
M, B, L, e, C, Y, SHORT, lastwait, CARD, pg = T.M, T.B, T.L, T.e, T.C, T.Y, T.B.SHORT, T.lastwait, T.CARD, T.pg
bp, W, AD, FP = T.bp, T.W, T.AD, T.FP
b = C["bolton"]; f1 = b["first"][Y]
rn = bp["n"] - f1["n"]; rp = bp["pass"] - round(f1["n"] * f1["p"] / 100); RP = round(100 * rp / rn, 1)


def pages():
    out = []
    # move test
    mv = "".join(f'<tr><td><b>{e(SHORT[k])}</b></td><td>about {mi} mi</td><td>{C[k]["years"][Y]["p"]}%</td><td>{lastwait(k)["med"]} wks</td></tr>' for k, mi in B.MOVE)
    out.append(pg("move-your-driving-test-from-bolton.html", "Move your driving test from Bolton", "Move Your Driving Test from Bolton | DriveSQ",
        "Can you move your driving test from Bolton? The 2026 rules, the three centres you can move to, their pass rates and waits, and how many changes you get.",
        "move driving test bolton, change driving test centre bolton, change test centre, move driving test to another centre, driving test rules 2026",
        '<span class="w">Move Your Test</span> <span class="w w--red">From Bolton.</span>', "the three centres you can move to, with DVSA pass rates and waits",
        [("bi-arrow-left-right", "3 centres"), ("bi-2-circle", "2 changes"), ("bi-hourglass-split", f"{W} wk Bolton wait")],
        [("table", "Where you can move to", "Atherton, Bury or Cheetham Hill", f"DVSA {Y} pass rates and the latest median waits. Bolton: {bp['p']}% and {W} weeks.",
          f'<div class="sol-wrap reveal"><table class="sol-tbl"><thead><tr><th>Centre</th><th>Distance</th><th>Pass rate</th><th>Median wait</th></tr></thead><tbody>{mv}</tbody></table></div>'),
         ("rules", "Rules", "The 2026 rules in short", "", CARD(("bi-arrow-left-right", "Only the nearest three", "A Bolton booking can only be moved to those three."), ("bi-2-circle", "Two changes", "Per booking since 31 March 2026."),
               ("bi-person-lock", "Only you", "Only the learner can book or manage a test on GOV.UK."), ("bi-cash-coin", "Refund", "Cancel at least 10 full working days before for a full refund."))),
         ("next", "Decide", "Is it worth it?", "", CARD(("bi-bar-chart", "Compare", f'<a href="bolton-vs-nearby-driving-test-centres.html">Bolton vs nearby centres</a> · <a href="{M.F_GM}">all 11 centres</a>'),
               ("bi-signpost-split", "Know the roads", '<a href="bolton-driving-test-routes-guide.html">Bolton test routes</a>. Your instructor practises the roads near your centre.')))],
        [("Can I move my driving test from Bolton to another centre?", "Yes, but only to one of Bolton's three nearest centres: Atherton, Bury or Cheetham Hill."),
         ("How many times can I change my test?", "Two changes per booking since 31 March 2026."),
         ("Should I move my test to get a shorter wait?", f"Compare the latest waits on this page first. Bolton's median was {W} weeks.")],
        ("move", "rules", "dvsa"), (1, 4, 7)))
    # retake
    out.append(pg("failed-driving-test-retake-bolton.html", "Failed driving test retake Bolton", "Failed Your Driving Test? Retake in Bolton | DriveSQ",
        f"Failed your driving test at Bolton? Retake pass rate {RP}% vs {f1['p']}% first time (DVSA), what to do next and how to book a retake.",
        "failed driving test bolton, retake driving test bolton, driving test retake rules, failed driving test what next, how soon can i retake driving test",
        '<span class="w">Failed Your</span> <span class="w w--red">Driving Test?</span>', "Bolton's retake pass rate, and what to do next",
        [("bi-arrow-repeat", f"Retakes: {RP}%"), ("bi-graph-up", f"First time: {f1['p']}%"), ("bi-chat-dots", "Free mock test review")],
        [("data", "The numbers", "Retakes at Bolton, DVSA " + Y, f"Derived from DVSA totals: {rn:,} of the {bp['n']:,} tests at Bolton were retakes.",
          CARD(("bi-arrow-repeat", f"{RP}% of retakes passed", f"{rp:,} retakes passed."), ("bi-1-circle", f"{f1['p']}% first time", f"{f1['n']:,} first attempts."),
               ("bi-info-circle", "What it means", "Failing once is common, and a retake is often a fair shot. A plan helps."))),
         ("next", "Next steps", "What to do now", "", CARD(("bi-clipboard-check", "Read the feedback", "The examiner's sheet shows exactly where faults were marked."),
               ("bi-calendar-check", "Book again", f'Bolton\'s median wait is {W} weeks. <a href="driving-test-waiting-times-bolton.html">Plan your date</a>. There is a minimum waiting period before a retake, so check GOV.UK.'),
               ("bi-car-front", "Targeted lessons", "Practise the faults, then do a mock test with your instructor."), ("bi-phone", "Free app", '<a href="driving-lesson-app-bolton.html">DriveSQ Portal</a> for theory and progress.')))],
        [("What percentage of people pass the driving test on a retake in Bolton?", f"{RP}% in {Y}, against {f1['p']}% for first attempts (DVSA totals)."),
         ("How soon can I retake my driving test?", "There is a minimum wait set by DVSA. Check GOV.UK for the current rule when you book."),
         ("Should I change instructor after failing?", "Not necessarily. Review the feedback with your instructor and focus on what was marked.")],
        ("dvsa", "g_test"), (2, 5, 8)))
    # town centre
    lanes = "".join(f"<li><b>{e(r)}</b>, {e(w)}: {'all day' if h == 'all' else 'Mon–Fri 7–10am and 4–7pm'}</li>" for r, w, h in B.LANES[9:])
    out.append(pg("driving-lessons-bolton-town-centre.html", "Driving lessons Bolton town centre", "Driving Lessons in Bolton Town Centre | DriveSQ",
        "Driving lessons in Bolton town centre: all-day bus lanes, bus gates and box junctions to know about, plus how we teach town driving. £35/hr.",
        "driving lessons bolton town centre, learn to drive bolton centre, bolton town centre bus lanes, city centre driving lessons bolton",
        '<span class="w">Town Centre</span> <span class="w w--red">Driving Lessons</span> <span class="w">Bolton.</span>', "bus lanes, bus gates and busy junctions explained",
        [("bi-sign-turn-right", "14 bus lanes in Bolton"), ("bi-grid-3x3", "Box junctions"), ("bi-cash", "£35/hr")],
        [("lanes", "Bus lanes", "Town centre bus lanes that apply all day", "From Bolton Council's list. Cameras issue £70 penalty charges.",
          f'<ul style="font-size:.95rem">{lanes}</ul><p class="mt-2"><a href="{B.F_TOWN}">Full guide to Bolton bus lanes and hours</a></p>'),
         ("skills", "What you practise", "Town driving skills", "", CARD(("bi-eye", "Hazard awareness", "Pedestrians, buses pulling out, buses stopping."), ("bi-grid-3x3", "Box junctions", "Enter only when your exit is clear."),
               ("bi-signpost-split", "Lane choice", "Reading signs and road markings in good time."), ("bi-p-square", "Parking", "Parallel, bay and pull-up-on-the-right practice in town-style streets.")))],
        [("Are there bus lanes in Bolton town centre?", "Yes. Several run all day, including on Knowsley Street, Bridge Street and St George's Road, and Deansgate is a bus gate."),
         ("Do you teach town centre driving?", "Yes. Lessons cover busy roads, bus lanes and junctions as well as quiet streets.")],
        ("bl_list", "finder"), (0, 3, 6)))
    # lanes & roundabouts
    out.append(pg("lane-discipline-roundabouts-bolton.html", "Lane discipline and roundabouts Bolton", "Roundabouts & Lane Discipline: Learn in Bolton | DriveSQ",
        "How to handle roundabouts and lane discipline on the test and on Bolton's main roads: signals, lane choice, observation and common faults.",
        "roundabouts driving lessons bolton, lane discipline, multi lane roundabout tips, driving test roundabout, roadcraft bolton",
        '<span class="w">Roundabouts &amp;</span> <span class="w w--red">Lane Discipline</span> <span class="w">Bolton.</span>', "the skills that cost most learners faults",
        [("bi-arrow-repeat", "Roundabouts"), ("bi-signpost-split", "Lane choice"), ("bi-eye", "Observation")],
        [("round", "Roundabouts", "Approach, position, signal, go", "", CARD(("bi-1-circle", "Approach", "Read the signs and road markings early to choose your lane."), ("bi-2-circle", "Position", "Left lane for left turns, right lane for right turns or going right round."),
               ("bi-3-circle", "Signal", "Signal your intention in good time and cancel it."), ("bi-4-circle", "Go", "Give way to traffic from the right and look for safe gaps."))),
         ("lanes", "Lane discipline", "Keep to your lane", "", CARD(("bi-signpost", "Follow markings", "Lane arrows tell you where each lane goes."), ("bi-sign-turn-right", "Bus lanes", f'Know where not to drive. <a href="{B.F_TOWN}">Bolton bus lanes</a>.'),
               ("bi-car-front", "Mirrors", "Check mirrors and blind spots before moving over.")))],
        [("What is the right lane for a roundabout?", "Generally the left lane for turning left, the left lane for going ahead unless signs say otherwise, and the right lane for turning right or going full circle. Follow markings."),
         ("Do I need to signal on roundabouts?", "Yes, signal as you approach and when leaving, if it helps others.")],
        ("g_test",), (4, 7, 9)))
    # eco
    out.append(pg("eco-driving-lessons-bolton.html", "Eco driving lessons Bolton", "Eco & Smooth Driving Lessons in Bolton | DriveSQ",
        "Smooth, fuel-saving driving: anticipation, gear use and speed control. Learn eco habits with your Bolton instructor and save on running costs.",
        "eco driving lessons bolton, smooth driving, fuel efficient driving tips, save fuel driving, driving lessons bolton",
        '<span class="w">Eco &amp; Smooth</span> <span class="w w--red">Driving</span> <span class="w">Bolton.</span>', "habits that save fuel, brakes and nerves",
        [("bi-fuel-pump", "Fuel saving"), ("bi-speedometer2", "Smooth control"), ("bi-cash", "£35/hr")],
        [("habits", "Habits", "Six smooth-driving habits", "", CARD(("bi-eye", "Look far ahead", "Spot hazards early so you do not brake hard."), ("bi-speedometer", "Smooth acceleration", "Squeeze, do not stamp."),
               ("bi-gear", "Right gear", "Use the highest sensible gear at the right speed."), ("bi-stopwatch", "Coast to slow", "Lift off early instead of braking late."),
               ("bi-circle", "Tyre pressure", "Correct pressure saves fuel and is safer."), ("bi-wind", "Do not idle", "Switch off if stopped for a long time where safe.")))],
        [("Does smooth driving help on the driving test?", "Yes. Good anticipation and control reduce faults and examiners notice smooth, safe driving."),
         ("Do eco habits save money?", "Smoother driving generally uses less fuel and wears brakes and tyres more slowly.")],
        ("g_test",), (3, 5, 8)))
    # evening
    out.append(pg("evening-driving-lessons-bolton.html", "Evening driving lessons Bolton", "Evening Driving Lessons in Bolton | DriveSQ",
        "Evening driving lessons in Bolton after work or school, from £35 an hour. Check sunset times and whether your slot will be in the dark.",
        "evening driving lessons bolton, after work driving lessons bolton, driving lessons after school, night driving lessons, late driving lessons bolton",
        '<span class="w">Evening</span> <span class="w w--red">Driving Lessons</span> <span class="w">Bolton.</span>', "after school, after work, with sunset times for Bolton",
        [("bi-moon-stars", "Evenings available"), ("bi-cash", "£35/hr"), ("bi-clock", "Check sunset")],
        [("book", "Book", "Evenings, weekends and weekdays", "Choose Evenings on the booking form below and we match you with an instructor.",
          CARD(("bi-moon-stars", "Dark in winter", f'See <a href="{M.F_DARK}">sunrise and sunset in Bolton</a> and check your slot.'), ("bi-sun", "Light in summer", "Evening lessons in summer are mostly in daylight."),
               ("bi-journal-check", "Night practice", '<a href="96477-night-driving-lessons-bolton.html">Night driving lessons Bolton</a>'), ("bi-calendar-event", "Weekends", '<a href="96191-weekend-driving-lessons-bolton.html">Weekend lessons</a>')))],
        [("Do you offer evening driving lessons in Bolton?", "Yes, choose evenings on the booking form and we will match you with an available instructor."),
         ("Will my evening lesson be in the dark?", "In winter often yes. Use the sunset checker on our Bolton daylight page.")],
        ("finder",), (0, 2, 6)))
    # NHS
    out.append(pg("nhs-driving-lessons-bolton.html", "NHS driving lessons Bolton", "NHS Staff Driving Lessons Bolton: 10 Hours £320 | DriveSQ",
        "Driving lessons for NHS staff in Bolton: 10 hours for £320 instead of £350, manual or automatic, with pick-up from home or work.",
        "nhs driving lessons bolton, nhs discount driving lessons, royal bolton hospital driving lessons, nurse driving lessons bolton, nhs staff discount",
        '<span class="w">NHS Staff</span> <span class="w w--red">Driving Lessons</span> <span class="w">Bolton.</span>', "10 hours for £320, manual or automatic",
        [("bi-heart-pulse", "NHS price"), ("bi-cash", "10 hrs £320"), ("bi-geo-alt", "Pick-up from home or work")],
        [("offer", "The offer", "10 hours for £320", "Students and NHS staff get 10 hours of lessons for £320 (normally £350). Choose the NHS/student package when you book.",
          CARD(("bi-clock", "Fits shifts", "Choose weekdays, evenings or weekends when you book."), ("bi-geo-alt", "Pick-up from work", "Your instructor can collect you from home or work."),
               ("bi-phone", "Free app", '<a href="driving-lesson-app-bolton.html">Theory practice and lesson reminders</a>.'), ("bi-calculator", "Plan", f'<a href="{M.F_HOW}">How many lessons do I need?</a>')))],
        [("Is there an NHS discount on driving lessons in Bolton?", "Yes, 10 hours for £320 instead of £350, manual or automatic."),
         ("Can I take lessons around shifts?", "Yes, choose the times that suit you when you book.")],
        ("finder",), (1, 4, 6)))
    # mature
    out.append(pg("driving-lessons-mature-learners-bolton.html", "Driving lessons mature learners Bolton", "Driving Lessons for Adults & Over 40s in Bolton | DriveSQ",
        "Learning to drive as an adult in Bolton: patient instructors, manual or automatic, and a plan that fits work and family. From £35 an hour.",
        "driving lessons over 40 bolton, adult driving lessons bolton, learn to drive at 30, learn to drive later in life, mature student driving lessons",
        '<span class="w">Adult</span> <span class="w w--red">Learners</span> <span class="w">Bolton.</span>', "it is never too late, and you are not alone",
        [("bi-person-heart", "Adults welcome"), ("bi-cash", "£35/hr"), ("bi-gear", "Manual or auto")],
        [("why", "Why adults learn", "Common reasons and what helps", "",
          CARD(("bi-heart", "Patient teaching", "We go at your pace. Many adult learners are nervous at first."), ("bi-gear", "Consider automatic", f'Automatic pass rate at Bolton: {B.C["bolton"]["auto"][Y]["p"]}%. <a href="automatic-driving-lessons-bolton.html">Automatic lessons</a>.'),
               ("bi-calendar-check", "Fits your week", "Evenings, weekends and daytime options."), ("bi-mortarboard", "A plan", f'<a href="{M.F_HOW}">Estimate lessons and cost</a>.')))],
        [("Is it too late to learn to drive at 40 or older?", "No. There is no upper age limit, and many adults pass."),
         ("Should an adult learner choose automatic?", "It is easier for many people. If you pass in an automatic you get an automatic-only licence, so choose based on the car you expect to drive.")],
        ("finder",), (2, 6, 9)))
    return out


def main():
    out = dict(pages())
    for f, h in out.items(): open(os.path.join(HERE, f), "w", encoding="utf-8").write(h)
    sm = os.path.join(HERE, "sitemap-1.xml"); x = open(sm, encoding="utf-8").read()
    for f in out:
        loc = f"<loc>{L.SITE}/{f}</loc>"
        x = re.sub(re.escape(loc) + r"<lastmod>[^<]*</lastmod>", loc + f"<lastmod>{M.TODAY}</lastmod>", x) if loc in x else x.replace("</urlset>", f"  <url>{loc}<lastmod>{M.TODAY}</lastmod></url>\n</urlset>")
    open(sm, "w", encoding="utf-8").write(x)
    print("wrote", len(out), "pages | linked from", M.link_existing(), "pages | hubs", M.link_hubs())


if __name__ == "__main__":
    main()
