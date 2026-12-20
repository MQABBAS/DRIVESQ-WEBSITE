#!/usr/bin/env python3
"""DriveSQ Learning Centre pages (called from generate_resources.py, which owns the page shell and writes the files):
  road-signs-trainer.html, uk-road-signs-and-meanings.html, road-markings-explained.html, traffic-lights-and-motorway-signals.html
  stopping-distance-calculator.html, hazard-perception-practice.html, theory-test-flashcards.html, driving-lesson-cost-calculator.html
  types-of-pedestrian-crossing.html, uk-speed-limits-by-vehicle.html, driving-glossary.html, theory-test-day-guide.html
  theory-test-centres-greater-manchester.html, theory-test-centres-birmingham.html
Sign, marking and signal images and their meanings are from The Highway Code on GOV.UK (Crown copyright, Open Government Licence v3.0),
saved to img/hc/ with the list in _data/hc_images.json. Facts checked on GOV.UK on 20 December 2026. Tools run from dsq-learning.js."""
import json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
SIGNS, SIGNREF, MARK, LIGHTS, STOP, HAZ, FLASH, COST, CROSS, SPEED, GLOSS, TDAY, TCGM, TCB = (
    "road-signs-trainer.html", "uk-road-signs-and-meanings.html", "road-markings-explained.html", "traffic-lights-and-motorway-signals.html", "stopping-distance-calculator.html",
    "hazard-perception-practice.html", "theory-test-flashcards.html", "driving-lesson-cost-calculator.html", "types-of-pedestrian-crossing.html", "uk-speed-limits-by-vehicle.html",
    "driving-glossary.html", "theory-test-day-guide.html", "theory-test-centres-greater-manchester.html", "theory-test-centres-birmingham.html")
OGL = ('<p class="note">Sign, signal and road marking images and their meanings are from <a href="https://www.gov.uk/guidance/the-highway-code" rel="nofollow noopener">The Highway Code</a> on GOV.UK. '
       '© Crown copyright, used under the <a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/" rel="nofollow noopener">Open Government Licence v3.0</a>.</p>')
CSS = """.simg{background:#fff;border:1px solid var(--line);border-radius:14px;padding:14px;text-align:center;margin:8px 0}.simg img{max-width:100%;height:auto;max-height:240px;width:auto}
.opt{display:block;width:100%;text-align:left;background:#fff;border:1px solid #cfcfcf;border-radius:10px;padding:10px 12px;margin:6px 0;font:inherit;font-size:.95rem;cursor:pointer}.opt.ok{background:#e7f6ec;border-color:var(--ok)}.opt.no{background:#fdecec;border-color:var(--bad)}
.tool select,.tool input[type=number]{font:inherit;padding:8px 10px;border:1px solid #999;border-radius:10px;max-width:100%}.tool input[type=range]{width:100%}.row{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px;margin:10px 0}
.fq{font-size:1.15rem;font-weight:700;margin:6px 0 14px}.fa{border-left:4px solid var(--ok);padding-left:12px}#finfo{display:flex;gap:14px;flex-wrap:wrap;font-size:.88rem;color:var(--mut);margin:10px 0 4px}#fcard{min-height:150px}
.sdbar{display:flex;height:26px;border-radius:8px;background:#e9e9e9;overflow:hidden;margin:12px 0 4px}.sdbar i{display:block;height:100%}.sdbar .t,.key.t{background:#f59e0b}.sdbar .b,.key.b{background:var(--red)}.key{display:inline-block;width:12px;height:12px;border-radius:3px;vertical-align:-1px;margin-left:6px}
#hpc{width:100%;height:auto;border-radius:12px;display:block;background:#4b4f58;touch-action:manipulation;cursor:pointer;outline-offset:3px}#hpc.flag{box-shadow:0 0 0 4px #ffd400}
.gal{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin:12px 0}.gal figure{margin:0;border:1px solid var(--line);border-radius:12px;padding:10px;text-align:center;background:#fff}
.gal img{max-width:100%;height:auto;max-height:120px;width:auto}.gal figcaption{font-size:.82rem;margin-top:6px;line-height:1.35}.gal.wide{grid-template-columns:repeat(auto-fill,minmax(220px,1fr))}.gal.wide img{max-height:200px}
dl.gl dt{font-weight:700;margin-top:14px}dl.gl dd{margin:2px 0 0}.az{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0}.az a{border:1px solid var(--line);border-radius:8px;padding:4px 9px;text-decoration:none;font-weight:700}
.lcband{background:#fff7e6;border:1px solid #f1d9a6;border-radius:14px;padding:14px 16px;margin:18px 0}
"""


def build(R):
    e, page, cards, kp, tbl, GOV, src = R.e, R.page, R.cards, R.kp, R.tbl, R.GOV, R.src
    GOV.update({"signs": ("GOV.UK: The Highway Code, traffic signs", "https://www.gov.uk/guidance/the-highway-code/traffic-signs"), "marks": ("GOV.UK: The Highway Code, road markings", "https://www.gov.uk/guidance/the-highway-code/road-markings"),
                "lights": ("GOV.UK: The Highway Code, light signals controlling traffic", "https://www.gov.uk/guidance/the-highway-code/light-signals-controlling-traffic"),
                "sig": ("GOV.UK: The Highway Code, signals to other road users", "https://www.gov.uk/guidance/the-highway-code/signals-to-other-road-users"),
                "r103": ("GOV.UK: The Highway Code, general rules for drivers (rules 103 to 158: speed limits, stopping distances)", "https://www.gov.uk/guidance/the-highway-code/general-rules-techniques-and-advice-for-all-drivers-and-riders-103-to-158"),
                "r159": ("GOV.UK: The Highway Code, using the road (rules 159 to 203: pedestrian crossings)", "https://www.gov.uk/guidance/the-highway-code/using-the-road-159-to-203"),
                "r226": ("GOV.UK: The Highway Code, driving in adverse weather (rules 226 to 237)", "https://www.gov.uk/guidance/the-highway-code/driving-in-adverse-weather-conditions-226-to-237"),
                "hp": ("GOV.UK: Theory test, hazard perception test", "https://www.gov.uk/theory-test/hazard-perception-test"), "take": ("GOV.UK: Theory test, what to take", "https://www.gov.uk/theory-test/what-to-take"),
                "tcf": ("GOV.UK: Find a theory test centre", "https://www.gov.uk/find-theory-test-centre"), "book": ("GOV.UK: Book your theory test", "https://www.gov.uk/book-theory-test"),
                "rev": ("GOV.UK: Theory test revision and practice", "https://www.gov.uk/theory-test/revision-and-practice")})
    R.CSS += CSS
    lr = lambda name, typ="LearningResource": {"@context": "https://schema.org", "@type": typ, "name": name, "educationalLevel": "Learner driver", "isAccessibleForFree": True, "inLanguage": "en-GB",
                                                "about": {"@type": "Thing", "name": "Learning to drive in the UK"}, "provider": {"@type": "Organization", "name": "DriveSQ", "url": R.SITE}}
    IM = [o for o in json.load(open(os.path.join(HERE, "_data", "hc_images.json"))) if "w" in o]
    def fig(o, cap=None): return f'<figure><img src="/img/hc/{o["f"]}" width="{o["w"]}" height="{o["h"]}" loading="lazy" alt="{e(cap or o["cap"])}"/><figcaption>{e(cap or o["cap"])}</figcaption></figure>'
    def gal(items, wide=False): return f'<div class="gal{" wide" if wide else ""}">' + "".join(fig(*i) if isinstance(i, tuple) else fig(i) for i in items) + "</div>"
    also = lambda *fs: '<h2>More in the Learning Centre</h2><div class="chips">' + "".join(f'<a href="{f}">{e(n)}</a>' for f, n in fs) + f'<a href="{R.HUB}">All free resources</a></div>'

    # ───────── road signs ─────────
    grp = lambda s: ("Signs giving orders" if s.startswith("Signs giving") or s.startswith("Signs with blue") else "Warning signs" if s.startswith("Mostly tri") else "Information signs" if s.startswith("All rect") else "Road works signs" if s.startswith("Road work") else "Direction signs")
    TS = [dict(o, g=grp(o["sub"])) for o in IM if o["pg"] == "traffic-signs" and o["cap"]]
    cnt = {}
    for o in TS: cnt[o["cap"]] = cnt.get(o["cap"], 0) + 1
    def short(c):
        c = re.sub(r"\s*\((?:note|some signs|the number|junction number)[^)]*\)", "", c); c = c.split(". ")[0].split(" The ")[0].strip().rstrip(".")
        return c
    quiz = [{"f": o["f"], "c": short(o["cap"]), "g": o["g"], "w": o["w"], "h": o["h"]} for o in TS if cnt[o["cap"]] == 1 and o["cap"] not in ("Plate below some signs", "Worded warning sign")
            and not (o["g"] == "Direction signs" and o["sub"] != "Other direction signs")]
    open(os.path.join(HERE, "dsq-signs.js"), "w", encoding="utf-8").write("window.DSQ_SIGNS=" + json.dumps(quiz, ensure_ascii=False, separators=(",", ":")) + ";")
    groups = ["Signs giving orders", "Warning signs", "Direction signs", "Information signs", "Road works signs"]
    gq = [g for g in groups if sum(1 for q in quiz if q["g"] == g) >= 8]
    shapes = tbl(["Shape and colour", "What it tells you", "Example"], [("Circle with a red border", "An order, mostly something you must not do", "Maximum speed, no entry, no overtaking"), ("Blue circle, no red border", "A positive instruction: something you must do", "Ahead only, keep left, mini-roundabout"),
                                                                           ("Triangle with a red border", "A warning of a hazard ahead", "Roundabout, bend, slippery road"), ("Rectangle", "Information or directions", "Blue on motorways, green on primary routes, white on local routes"),
                                                                           ("Octagon", "Stop. The only eight-sided sign, so it can be recognised from behind or under snow", "Stop and give way"), ("Upside-down triangle", "Give way", "Give way to traffic on major road")])
    body = (f'<p>Learn the {len(quiz)} signs from The Highway Code with the official pictures. Each round shows 10 signs; the ones you get wrong come back first. Your progress is saved on this device.</p>'
            f'<div class="tool" id="signs"><label for="sgrp">Which signs?</label><select id="sgrp"><option value="all">All {len(quiz)} signs</option>' + "".join(f'<option value="{e(g)}">{e(g)} ({sum(1 for q in quiz if q["g"] == g)})</option>' for g in gq)
            + '</select><p class="note" id="sinfo" aria-live="polite"></p><div id="sbox" aria-live="polite"></div></div>' + OGL
            + "<h2>Read the shape before the picture</h2><p>You can tell what kind of sign it is from its shape and colour, long before you can read the symbol.</p>" + shapes
            + f'<p>See every sign with its meaning on one page: <a href="{SIGNREF}">UK road signs and their meanings</a>.</p>' + also((SIGNREF, "All road signs and meanings"), (MARK, "Road markings"), (LIGHTS, "Traffic lights and motorway signals"), (R.tfile("road-signs"), "Road sign theory questions")) + src(["signs", "theory"]))
    page(SIGNS, "Road Signs Trainer: Free UK Road Signs Quiz | DriveSQ", f"Free UK road signs quiz with {len(quiz)} official Highway Code signs. Ten signs a round, missed signs come back first, progress saved. No sign-up.",
         "Road signs trainer", "Road signs trainer", f"Test yourself on {len(quiz)} official UK road signs. Free, no sign-up.", body,
         [("How many road signs do I need to know for the theory test?", "DVSA does not publish a number. Questions on road and traffic signs are drawn from The Highway Code and Know Your Traffic Signs, so learn the common signs in every group."),
          ("What do the shapes of road signs mean?", "Circles give orders, triangles warn and rectangles inform. A red border on a circle means do not; a blue circle means you must."),
          ("Are these the official sign pictures?", "Yes. The images and meanings are from The Highway Code on GOV.UK, used under the Open Government Licence.")],
         extra=[lr("Road signs trainer", "Quiz")], scripts=("dsq-signs.js?v=" + R.TODAY.replace("-", ""), "dsq-learning.js?v=" + R.TODAY.replace("-", "")), parent=("Theory test practice", R.THUB))

    body = (f'<p>All {len(TS)} signs shown in The Highway Code, grouped the way the Code groups them. Use the <a href="{SIGNS}">road signs trainer</a> to test yourself.</p><div class="chips">' + "".join(f'<a href="#g{i}">{e(g)}</a>' for i, g in enumerate(groups)) + "</div>" + shapes
            + "".join(f'<h2 id="g{i}">{e(g)}</h2>' + {"Signs giving orders": "<p>Signs with red circles are mostly prohibitive. Plates below signs qualify their message. Blue circles without a red border mostly give a positive instruction.</p>", "Warning signs": "<p>Mostly triangular.</p>",
                                                         "Direction signs": "<p>Mostly rectangular. Blue backgrounds are used on motorways, green on primary routes and white with a black border on non-primary and local routes.</p>",
                                                         "Information signs": "<p>All rectangular.</p>", "Road works signs": "<p>Temporary signs at road works. Speed limits shown in a red circle are mandatory.</p>"}[g]
                      + gal([o for o in TS if o["g"] == g], wide=g in ("Direction signs",)) for i, g in enumerate(groups)) + OGL
            + also((SIGNS, "Road signs trainer"), (MARK, "Road markings"), (LIGHTS, "Traffic lights and motorway signals")) + src(["signs"]))
    page(SIGNREF, "UK Road Signs and Their Meanings: Full Picture List", f"All {len(TS)} UK road signs from The Highway Code with pictures and meanings: signs giving orders, warning, direction, information and road works signs.",
         "Road signs and meanings", "UK road signs and their meanings", f"{len(TS)} official signs with pictures, in five groups.", body,
         [("What does a red circle road sign mean?", "Signs with red circles are mostly prohibitive: they tell you what you must not do."), ("What does a blue circle road sign mean?", "Blue circles with no red border mostly give a positive instruction, such as ahead only or keep left."),
          ("What does a triangle road sign mean?", "Triangular signs with a red border warn of a hazard ahead.")], extra=[lr("UK road signs and their meanings")], parent=("Theory test practice", R.THUB))

    # ───────── road markings ─────────
    RM = [o for o in IM if o["pg"] == "road-markings"]; fill = {"along-carriageway-centre-line": "Centre line (see rule 127)", "along-carriageway-hazard-warn-line": "Hazard warning line (see rule 127)", "along-carriageway-double-white-broken-line": "Double white lines, broken line nearest you (rules 128 and 129)",
                                                                 "along-carriageway-double-white-line": "Double white lines, both solid (rules 128 and 129)", "along-carriageway-diagonal-line": "Diagonal hatching (see rule 130)", "along-carriageway-lane-line": "Lane line (see rule 131)",
                                                                 "other-road-markings-bus-stop-road": "Bus stop (see rule 243)", "other-road-markings-bus-lane-road": "Bus lane (see rule 141)", "other-road-markings-box-junction": "Box junction (see rule 174)"}
    rm = [(o, o["cap"] or fill.get(o["f"][:-5])) for o in RM]; sec = lambda s: gal([(o, c) for o, c in rm if c and o["sub"].startswith(s)], wide=True)
    body = ("<p>Road markings are tested in the theory test and you meet them from your first lesson. These are the markings shown in The Highway Code, with the official pictures.</p>"
            "<h2>Lines across the road</h2>" + sec("Across") + "<h2>Lines along the road</h2><p>The more paint, the more danger. A centre line becomes a longer hazard warning line where you need extra care, and double white lines where you must not cross.</p>" + sec("Along the carriageway")
            + tbl(["Marking", "What it means for you"], [("Centre line", "Short lines with long gaps. Divides the two directions of traffic."), ("Hazard warning line", "Long lines with short gaps. A hazard is ahead: do not cross unless you can see the road is clear."),
                                                         ("Double white lines, broken nearest you", "You may cross to overtake if it is safe and you can finish before the line nearest you becomes solid."),
                                                         ("Double white lines, solid nearest you", "You must not cross or straddle it unless it is safe and you need to enter a side road or premises, pass a stationary vehicle, or overtake a cycle, horse or road maintenance vehicle travelling at 10 mph or less."),
                                                         ("Diagonal hatching", "Separates traffic or protects traffic turning right. If the edge is a broken line, enter only if necessary and safe. If the edge is solid, do not enter except in an emergency."),
                                                         ("Lane line", "Short lines dividing lanes. Keep between them.")], "Rules 127 to 131 of The Highway Code.")
            + "<h2>Yellow lines: waiting</h2><p>Yellow lines apply to the carriageway, pavement and verge. Double yellow lines mean no waiting at any time unless signs show seasonal restrictions. A single yellow line means no waiting at the times on the nearby plate or zone entry sign. You may usually stop to load or unload, or while passengers get in or out, unless loading is also restricted.</p>" + sec("Waiting")
            + "<h2>Red routes</h2><p>Red lines are used on some roads instead of yellow. Double red lines mean no stopping at any time; a single red line means no stopping at the times shown.</p>" + sec("Red Route")
            + "<h2>Kerb marks: loading</h2>" + sec("Loading") + "<h2>Other markings</h2>" + sec("Other") + OGL + also((SIGNREF, "Road signs and meanings"), (SIGNS, "Road signs trainer"), (LIGHTS, "Traffic lights and motorway signals"), (CROSS, "Pedestrian crossings")) + src(["marks", "r103"]))
    page(MARK, "Road Markings Explained: UK Lines and What They Mean", "UK road markings with official pictures: centre lines, hazard lines, double white lines, hatching, yellow and red lines, kerb marks and box junctions.",
         "Road markings", "Road markings explained", "White, yellow and red lines, with the official Highway Code pictures.", body,
         [("Can you cross double white lines?", "If the line nearest you is broken you may cross to overtake when it is safe. If the line nearest you is solid you must not cross or straddle it, except to enter a side road or premises, pass a stationary vehicle, or overtake a cycle, horse or road maintenance vehicle travelling at 10 mph or less."),
          ("What do double yellow lines mean?", "No waiting at any time, unless signs show seasonal restrictions."), ("What does a long white line in the middle of the road mean?", "It is a hazard warning line. Do not cross it unless you can see the road is clear and wish to overtake or turn off.")],
         extra=[lr("Road markings explained")], parent=("Theory test practice", R.THUB))

    # ───────── lights and signals ─────────
    LS = [o for o in IM if o["pg"] == "light-signals-controlling-traffic" and o["cap"]]; SG = [o for o in IM if o["pg"] == "signals-to-other-road-users" and o["cap"]]
    clean = lambda c: re.sub(r"\*\*", "", c)
    body = ("<p>Traffic lights, motorway signals and the signals drivers give each other, with the official Highway Code pictures and wording.</p><h2>The traffic light sequence</h2><p>The order is red, red and amber together, green, amber, then red again.</p>"
            + gal([(o, clean(o["cap"])) for o in LS if o["sub"].startswith("Traffic light")], wide=True)
            + tbl(["Light", "What you do"], [("Red", "Stop. Wait behind the stop line."), ("Red and amber", "Still stop. Do not pass or start until green shows."), ("Green", "Go on if the way is clear. Take special care if you intend to turn left or right, and give way to pedestrians who are crossing."),
                                             ("Amber", "Stop at the stop line. You may go on only if amber appears after you have crossed the line, or you are so close that stopping might cause a collision.")])
            + "<h2>Flashing red lights</h2><p>Alternately flashing red lights mean you must stop. You will see them at level crossings, lifting bridges, airfields and fire stations.</p>" + gal([(o, clean(o["cap"])) for o in LS if o["sub"].startswith("Flashing")], wide=True)
            + "<h2>Motorway signals</h2><p>A red X means the lane is closed and you must not drive in it. Speed limits shown inside a red circle are mandatory. Amber flashing lights warn of a hazard ahead.</p>" + gal([(o, clean(o["cap"])) for o in LS if o["sub"].startswith("Motorway")], wide=True)
            + "<h2>Signals to other road users</h2><p>Signal clearly and in good time, and cancel the signal afterwards. Arm signals are still tested in theory and are used by cyclists and horse riders.</p>" + gal(SG, wide=True) + OGL
            + also((SIGNREF, "Road signs and meanings"), (MARK, "Road markings"), (CROSS, "Pedestrian crossings"), (R.tfile("motorway-rules"), "Motorway theory questions")) + src(["lights", "sig"]))
    page(LIGHTS, "Traffic Light Sequence and Motorway Signals Explained", "The UK traffic light sequence, flashing red lights, motorway signals including the red X, and signals to other road users, with official pictures.",
         "Traffic lights and signals", "Traffic lights and motorway signals", "The light sequence, the red X and driver signals, with official pictures.", body,
         [("What is the UK traffic light sequence?", "Red, then red and amber together, then green, then amber, then red."), ("What does amber mean at traffic lights?", "Stop at the stop line. You may go on only if amber appears after you have crossed the line or you are so close that stopping might cause a collision."),
          ("What does a red X on a motorway mean?", "The lane is closed. You must not proceed further in that lane.")], extra=[lr("Traffic lights and motorway signals")], parent=("Theory test practice", R.THUB))

    # ───────── stopping distances ─────────
    SDT = [(20, 6, 6, 12, 40, 3), (30, 9, 14, 23, 75, 6), (40, 12, 24, 36, 118, 9), (50, 15, 38, 53, 175, 13), (60, 18, 55, 73, 240, 18), (70, 21, 75, 96, 315, 24)]
    body = ('<p>Move the slider to see the typical stopping distance from The Highway Code, split into thinking and braking. Then change the road surface.</p>'
            '<div class="tool" id="stop"><label for="sdspeed">Speed: <span id="sdv">30 mph</span></label><input type="range" id="sdspeed" min="20" max="70" step="5" value="30"/>'
            '<p style="margin:12px 0 0"><b>Road surface</b></p><div class="lv"><label><input type="radio" name="sdsurf" value="dry" checked/><span>Dry</span></label><label><input type="radio" name="sdsurf" value="wet"/><span>Wet</span></label><label><input type="radio" name="sdsurf" value="ice"/><span>Ice or snow</span></label></div>'
            '<div id="sdvis"></div><div id="sdout" aria-live="polite"></div></div>'
            "<h2>The Highway Code table</h2>" + tbl(["Speed", "Thinking distance", "Braking distance", "Overall stopping distance", "Car lengths"], [(f"{s} mph", f"{t} m", f"{b} m", f"<b>{o} m</b> ({f} ft)", n) for s, t, b, o, f, n in SDT],
                                                     "Typical distances on a dry road with good brakes and tyres and an alert driver. An average car length is 4 metres.")
            + "<h2>How to remember them</h2><ul><li><b>Thinking distance</b> in feet is the same number as the speed in mph: 30 mph is 30 feet, about 9 metres.</li><li><b>Braking distance</b> in feet is the speed squared, divided by 20: at 30 mph that is 45 feet, about 14 metres.</li>"
              "<li><b>Double the speed, four times the braking distance.</b> Braking from 60 mph takes about four times as far as from 30 mph.</li><li>For the overall distance in feet, multiply the speed by 2, 2.5, 3, 3.5, 4 and 4.5 for 20 to 70 mph: 30 × 2.5 is 75 feet.</li></ul>"
              "<h2>Wet roads and ice</h2><p>The Highway Code says stopping distances will be <b>at least double</b> in wet weather (rule 227) and can be <b>ten times greater</b> on ice or snow (rule 230).</p>"
              "<h2>The two-second rule</h2><p>On faster roads, leave at least a two-second gap to the vehicle in front. Pick a fixed point such as a sign: when the vehicle ahead passes it, you should be able to say \"only a fool breaks the two-second rule\" before you reach it. "
              "The gap should be at least doubled on wet roads and up to ten times greater on icy roads (rule 126).</p><h2>What makes your stopping distance longer</h2><ul><li>Tiredness, distraction, alcohol or drugs lengthen thinking distance.</li><li>Worn tyres or brakes, a heavy load, a downhill slope and a wet, icy or loose surface lengthen braking distance.</li></ul>"
            + also((R.tfile("safety-and-attitude"), "Safety theory questions"), (SPEED, "UK speed limits"), (HAZ, "Hazard perception practice"), (FLASH, "Theory flashcards")) + src(["r103", "r226"]))
    page(STOP, "Stopping Distance Calculator: Highway Code Distances", "Free stopping distance calculator using Highway Code figures: thinking, braking and overall distance from 20 to 70 mph, on dry, wet and icy roads.",
         "Stopping distance calculator", "Stopping distance calculator", "Thinking, braking and overall distances from The Highway Code, 20 to 70 mph.", body,
         [("What is the stopping distance at 30 mph?", "23 metres (75 feet): 9 metres thinking distance and 14 metres braking distance, on a dry road."), ("What is the stopping distance at 70 mph?", "96 metres (315 feet): 21 metres thinking distance and 75 metres braking distance, on a dry road. That is 24 car lengths."),
          ("How much longer is the stopping distance in the wet?", "The Highway Code says at least double the dry distance."), ("How much longer is the stopping distance on ice?", "The Highway Code says it can be ten times greater than on a dry road."),
          ("What is the stopping distance at 50 mph?", "53 metres (175 feet): 15 metres thinking distance and 38 metres braking distance.")], extra=[lr("Stopping distance calculator")], scripts=("dsq-learning.js?v=" + R.TODAY.replace("-", ""),), parent=("Theory test practice", R.THUB))

    # ───────── hazard perception ─────────
    body = ('<p>Six short animated clips seen from above. Your car is the red one. Click or tap the picture as soon as you see a hazard <b>start to develop</b>, the same way you click in the real test. After each clip you see your score, the scoring window and why.</p>'
            '<div class="tool" id="hazard"><canvas id="hpc" width="640" height="400" tabindex="0" role="img" aria-label="Animated road scene. Press space when you see a hazard developing."></canvas>'
            '<div class="btns"><button class="btn" id="hpstart">Start the 6 clips</button></div><div id="hpout" aria-live="polite"><p class="note">Each clip lasts about 16 seconds and has one developing hazard.</p></div></div>'
            '<p class="note">These are simple animations made by DriveSQ to practise the timing and the scoring. They are not DVSA clips: the real test uses computer-generated video from the driver\'s seat. To see official clips, use the DVSA hazard perception guide or app listed on GOV.UK.</p>'
            "<h2>How the real hazard perception test works</h2>" + kp([("14", "video clips"), ("15", "developing hazards"), ("5", "points for each"), ("75", "points available"), ("44", "to pass")])
            + "<ul><li>Each clip shows an everyday road scene with at least one developing hazard. One clip has two.</li><li>You score up to 5 points for each developing hazard. The sooner you click after it starts to develop, the more you score.</li>"
              "<li>You do not lose points for clicking at something that turns out not to be a hazard.</li><li>You score nothing for a clip if you click continuously or in a pattern.</li><li>You get one attempt at each clip and cannot go back.</li></ul>"
              "<h2>What counts as a developing hazard</h2><p>GOV.UK defines it as something that would cause you to take action, like changing speed or direction. Its example: a car parked at the side of the road is not a developing hazard. When its right-hand indicator starts to flash and it begins to move away, you would need to slow down, so it has become one.</p>"
            + tbl(["Potential hazard (keep watching)", "Developing hazard (click)"], [("A pedestrian standing at the kerb", "The pedestrian steps into the road"), ("A car waiting at a side road", "The car begins to pull out"), ("A cyclist ahead, riding straight", "The cyclist looks over their shoulder and moves out"),
                                                                                    ("A ball rolling near the road", "A child runs after it"), ("A parked car with someone inside", "Its indicator comes on and the wheels turn")])
            + "<h2>How to score well</h2><ol><li>Click when you first think something might develop, then click again a second later as it clearly develops. Two or three considered clicks per hazard is safe.</li><li>Do not click in a rhythm or more than a few times per hazard.</li>"
              "<li>Scan far ahead, then the middle distance, then close, the same as when driving.</li><li>Look hardest where you cannot see: junctions, gaps between parked cars, bends and brows.</li></ol>"
            + also((R.tfile("hazard-awareness"), "Hazard awareness theory questions"), (STOP, "Stopping distance calculator"), (TDAY, "Theory test day guide"), (FLASH, "Theory flashcards")) + src(["hp", "theory", "rev"]))
    page(HAZ, "Hazard Perception Practice: Free Click Timing Trainer", "Free hazard perception practice: six animated clips scored 5 to 0 like the real test, with the scoring window shown after each. Plus how the test works.",
         "Hazard perception practice", "Hazard perception practice", "Six animated clips scored like the real test, and how the 44 out of 75 pass mark works.", body,
         [("What is the hazard perception pass mark?", "44 out of 75 for car drivers. There are 14 clips with 15 developing hazards, each worth up to 5 points."), ("How many times should I click in the hazard perception test?", "Click when you first see a hazard start to develop and again as it clearly develops. You score nothing for a clip if you click continuously or in a pattern."),
          ("Do you lose points for clicking too early?", "No. GOV.UK says you do not lose points if you click and get it wrong, but a click before the hazard starts to develop does not score."),
          ("Are these real DVSA hazard perception clips?", "No. They are simple animations by DriveSQ for practising click timing. Official clips are in the DVSA hazard perception guide and app.")],
         extra=[lr("Hazard perception practice")], scripts=("dsq-learning.js?v=" + R.TODAY.replace("-", ""),), parent=("Theory test practice", R.THUB))

    # ───────── flashcards ─────────
    tname = {c: n for c, s, n, a in R.TOPICS}; pick = []
    for c, s, n, a in R.TOPICS:
        qs = [q for q in R.BANK if q["cat"] == c]; step = len(qs) / R.NQ; pick += [dict(qs[int(i * step)], topic=n) for i in range(R.NQ)]
    open(os.path.join(HERE, "dsq-theory-cards.js"), "w", encoding="utf-8").write("window.DSQ_THEORY=" + json.dumps(pick, ensure_ascii=False, separators=(",", ":")) + ";")
    body = (f'<p>{len(pick)} theory questions as flashcards. Read the question, say the answer in your head, then check. Cards you do not know come back soon; cards you know come back less often. Progress is saved on this device.</p>'
            '<div class="tool" id="flash"><label for="ftopic">Topic</label><select id="ftopic"><option value="all">All topics</option>' + "".join(f'<option value="{c}">{e(n)}</option>' for c, s, n, a in R.TOPICS)
            + '</select><div id="finfo" aria-live="polite"></div><div class="bar"><i id="fbar"></i></div><div id="fcard" aria-live="polite"></div><p class="note np"><button class="btn g" id="freset" type="button">Reset my progress</button></p></div>'
            f'<p class="note">{R.DISC}</p><h2>Why flashcards work</h2><p>Recalling an answer from memory fixes it better than reading it again, and spacing the repeats means you spend your time on the cards you find hard. Ten minutes a day beats an hour once a week.</p>'
            "<h2>A simple revision plan</h2><ol><li>Do 20 cards a day until every card has left the New pile.</li><li>Take one topic quiz a day and note your weakest topic.</li><li>In the last week, do a timed mock test every day and aim for 46 or more out of 50, to leave a margin over the 43 pass mark.</li>"
            f'<li>Practise hazard perception click timing separately: it is half of the test.</li></ol>' + also((R.THUB, "Questions by topic"), ("theory.html", "Timed mock tests"), (HAZ, "Hazard perception practice"), (SIGNS, "Road signs trainer"), (TDAY, "Theory test day guide")) + src(["theory", "rev"]))
    page(FLASH, "Theory Test Flashcards: Free Spaced Repetition Practice", f"Free theory test flashcards: {len(pick)} questions in 8 topics with answers and reasons. Cards you miss come back sooner. Saved on your device, no sign-up.",
         "Theory flashcards", "Theory test flashcards", f"{len(pick)} cards in 8 topics. The ones you miss come back sooner.", body,
         [("Are flashcards a good way to revise for the theory test?", "Yes. Recalling answers and repeating the cards you find hard is an efficient way to learn facts such as stopping distances, speed limits and sign meanings."),
          ("Do I need an account?", "No. Progress is saved in your browser on this device and is not sent to us.")], extra=[lr("Theory test flashcards", "Quiz")],
         scripts=("dsq-theory-cards.js?v=" + R.TODAY.replace("-", ""), "dsq-learning.js?v=" + R.TODAY.replace("-", "")), parent=("Theory test practice", R.THUB))

    # ───────── cost calculator ─────────
    body = ('<p>Work out the full cost of getting your licence: lessons at DriveSQ prices plus the official fees. Change the hours and see the total and how long it takes.</p>'
            '<div class="tool" id="cost"><div class="row"><div><label for="chrs">Hours of lessons: <span id="chv">40 hours</span></label><input type="range" id="chrs" min="10" max="80" step="2" value="40"/></div>'
            '<div><label for="cwk">Lessons per week: <span id="cwv">2 hours a week</span></label><input type="range" id="cwk" min="1" max="10" step="1" value="2"/></div></div>'
            '<div class="row"><div><label for="coffer">First 10 hours</label><select id="coffer"><option value="new">New learner offer: £330</option><option value="nhs">NHS staff or student: £320</option><option value="none">No offer: £350</option></select></div>'
            '<div><label for="clic">Provisional licence</label><select id="clic"><option value="online">Apply online: £34</option><option value="post">Apply by post: £43</option><option value="have">I already have one</option></select></div></div>'
            '<div class="row"><div><label for="cth">Theory tests (£23 each)</label><input type="number" id="cth" min="0" max="9" value="1"/></div><div><label for="ctw">Weekday driving tests (£62)</label><input type="number" id="ctw" min="0" max="9" value="1"/></div>'
            '<div><label for="cte">Evening or weekend tests (£75)</label><input type="number" id="cte" min="0" max="9" value="0"/></div></div><div id="cout" aria-live="polite"></div></div>'
            "<h2>What the prices are based on</h2>" + tbl(["Item", "Price", "Source"], [("Lesson, 2 hours or more", "£35 an hour", "DriveSQ"), ("Single 1-hour lesson", "£40", "DriveSQ"), ("Block of 10 hours", "£350", "DriveSQ"), ("First 10 hours, new learners", "£330", "DriveSQ"),
                                                                                         ("First 10 hours, NHS staff and students", "£320", "DriveSQ"), ("Provisional licence", "£34 online, £43 by post", "GOV.UK"), ("Car theory test", "£23", "GOV.UK"),
                                                                                         ("Car driving test", "£62 weekdays, £75 evenings, weekends and bank holidays", "GOV.UK")])
            + "<h2>How many hours will I need?</h2><p>GOV.UK says there is no minimum number of lessons you must have or hours you must practise. It depends on how quickly you learn, how often you drive and how much private practice you get. "
              "Your instructor should tell you when you are ready: a good sign is being able to drive a full lesson without prompts. Use the slider to see how the total changes with different numbers of hours.</p>"
              "<h2>Ways to spend less</h2><ul><li>Book 2-hour lessons: you spend less of each lesson warming up, and the hourly price is lower.</li><li>Practise privately between lessons with someone over 21 who has held a full licence for 3 years.</li>"
              "<li>Pass the theory test early so you are not paying for lessons while you wait.</li><li>Only book the driving test when your instructor agrees you are ready: each extra test is £62 or £75, plus the lesson time around it.</li></ul>"
            + also((R.GUIDE, "Learning to drive at 17"), (R.CHECK, "Progress checklist"), (R.FINDER, "Test centre finder"), ("learner-driver-age-checker.html", "When can I start?")) + src(["cost", "prov", "lessons", "theory"]))
    page(COST, "Driving Lesson Cost Calculator: Total Cost to Pass", "Free calculator for the full cost of learning to drive: lessons at £35 an hour, provisional licence, theory test and driving test fees, week by week.",
         "Lesson cost calculator", "Driving lesson cost calculator", "Lessons plus official fees, with the total and how many weeks it takes.", body,
         [("How much does it cost to learn to drive?", "It depends on how many hours you need. With DriveSQ, 40 hours costs £1,380 with the new learner offer, plus £34 for a provisional licence, £23 for the theory test and £62 for a weekday driving test: £1,499 in total."),
          ("How much is a driving test?", "£62 on weekdays and £75 on evenings, weekends and bank holidays."), ("How much is a provisional licence?", "£34 if you apply online and £43 by post."),
          ("Is there a minimum number of driving lessons?", "No. GOV.UK says there is no minimum number of lessons you must have or hours you must practise.")], extra=[lr("Driving lesson cost calculator")], scripts=("dsq-learning.js?v=" + R.TODAY.replace("-", ""),))

    # ───────── crossings ─────────
    body = ("<p>Six kinds of crossing are described in The Highway Code. They are a common theory test topic and you will meet most of them in your first few lessons.</p>"
            + tbl(["Crossing", "Who it is for", "How it is controlled", "What a driver must do"], [
                ("Zebra", "Pedestrians", "Black and white stripes with flashing amber beacons. No traffic lights.", "Give way to pedestrians waiting to cross. You <b>must</b> give way once someone has moved onto the crossing."),
                ("Parallel", "Pedestrians and cyclists", "A zebra crossing with a cycle route alongside the stripes.", "As a zebra, for cyclists as well as pedestrians."),
                ("Pelican", "Pedestrians", "Traffic lights with a <b>flashing amber</b> phase after red.", "Stop on red. On flashing amber, give way to anyone on the crossing; if it is clear you may go."),
                ("Puffin", "Pedestrians", "Traffic lights with sensors that hold the red until people have crossed. No flashing amber.", "The sequence is the same as ordinary traffic lights."),
                ("Toucan", "Pedestrians and cyclists (\"two can\" cross)", "Traffic lights. Cyclists may ride across. No flashing amber.", "The sequence is the same as ordinary traffic lights."),
                ("Equestrian (Pegasus)", "Horse riders, often beside a toucan or puffin", "Traffic lights with a second, higher push button for riders. No flashing amber.", "The sequence is the same as ordinary traffic lights. Do not rev or sound the horn.")])
            + "<h2>Rules that apply at every crossing</h2><ul><li>You <b>must not</b> park on a crossing or in the area covered by the zig-zag lines.</li><li>You <b>must not</b> overtake the moving vehicle nearest the crossing, or the vehicle nearest the crossing that has stopped to give way.</li>"
              "<li>In queuing traffic, keep the crossing completely clear. Do not enter it if you cannot clear it.</li><li>Allow people plenty of time to cross. Do not rev the engine or edge forward.</li>"
              "<li>Give way to anyone still crossing after your light has turned green.</li><li>Do not wave people across, flash your lights or use the horn to invite them: another vehicle may be approaching.</li></ul>"
              "<h2>Central islands</h2><p>A zebra or parallel crossing with a central island is two separate crossings. A pelican crossing that goes straight across the road is one crossing even with an island, and you must wait for people crossing from the far side. A staggered signal crossing is two separate crossings.</p>"
              "<h2>School crossing patrols</h2><p>You must stop when a school crossing patrol shows the stop sign.</p><h2>How to approach a crossing on your driving test</h2><ol><li>Spot it early from the beacons, zig-zags or lights.</li><li>Check your mirrors and ease off.</li>"
              "<li>Look for people on both pavements walking towards it.</li><li>Be ready to stop at the line, not on the zig-zags or the crossing.</li><li>Wait until the crossing is clear before moving off.</li></ol>"
            + also((R.tfile("vulnerable-road-users"), "Vulnerable road users questions"), (LIGHTS, "Traffic lights and signals"), (MARK, "Road markings"), (GLOSS, "Driving glossary")) + src(["r159", "hc"]))
    page(CROSS, "Types of Pedestrian Crossing: Zebra, Pelican, Puffin", "The six UK pedestrian crossings explained: zebra, parallel, pelican, puffin, toucan and equestrian. How each is controlled and what drivers must do.",
         "Pedestrian crossings", "Types of pedestrian crossing", "Zebra, parallel, pelican, puffin, toucan and equestrian crossings compared.", body,
         [("What is the difference between a pelican and a puffin crossing?", "A pelican crossing has a flashing amber phase after red, when you give way to anyone still crossing. A puffin crossing has sensors and no flashing amber: its lights follow the normal traffic light sequence."),
          ("Who can use a toucan crossing?", "Pedestrians and cyclists. Cyclists are allowed to ride across."), ("Do you have to stop at a zebra crossing?", "You should give way to pedestrians waiting to cross, and you must give way when a pedestrian has moved onto the crossing."),
          ("Can you park on zig-zag lines?", "No. You must not park on a crossing or in the area covered by the zig-zag lines.")], extra=[lr("Types of pedestrian crossing")], parent=("Theory test practice", R.THUB))

    # ───────── speed limits ─────────
    SL = [("Cars and motorcycles (including car-derived vans up to 2 tonnes maximum laden weight)", 30, 20, 60, 70, "70"), ("Cars towing caravans or trailers", 30, 20, 50, 60, "60"), ("Motorhomes up to 3.05 tonnes maximum unladen weight", 30, 20, 60, 70, "70"),
          ("Motorhomes over 3.05 tonnes maximum unladen weight", 30, 20, 50, 60, "70"), ("Buses, coaches and minibuses up to 12 metres long", 30, 20, 50, 60, "70 (60 if over 12 metres)"), ("Goods vehicles up to 7.5 tonnes maximum laden weight", 30, 20, 50, 60, "70 (60 if articulated or towing)"),
          ("Goods vehicles over 7.5 tonnes, England and Wales", 30, 20, 50, 60, "60"), ("Goods vehicles over 7.5 tonnes, Scotland", 30, 20, 40, 50, "60")]
    body = ("<p>The national speed limits from rule 124 of The Highway Code. These are maximums, not targets: drive at a speed that lets you stop well within the distance you can see to be clear.</p>" + kp([("30 mph", "built-up areas, England and Scotland"), ("20 mph", "built-up areas, Wales"), ("60 mph", "single carriageways, cars"), ("70 mph", "dual carriageways and motorways, cars")])
            + "<h2>Speed limits by vehicle (mph)</h2>" + tbl(["Vehicle", "Built-up, England and Scotland", "Built-up, Wales", "Single carriageway", "Dual carriageway", "Motorway"], [(a, b, c, d, f, g) for a, b, c, d, f, g in SL],
                                                              "A limit of 30 mph (20 mph in Wales) generally applies to all roads with street lights, except motorways, unless signs show otherwise.")
            + "<h2>What the national speed limit sign means</h2><p>A white circle with a black diagonal stripe means the national limit for your vehicle and the type of road applies. In a car that is 60 mph on a single carriageway and 70 mph on a dual carriageway or motorway.</p>"
              "<h2>Local limits</h2><ul><li>20 mph in some built-up areas in England and Scotland.</li><li>30 mph in some built-up areas in Wales.</li><li>50 mph on some single carriageways with known hazards.</li><li>Variable limits on some motorways and dual carriageways. A limit shown in a red circle is mandatory.</li></ul>"
              "<h2>Learner drivers</h2><p>In England, Scotland and Wales, learners follow the same speed limits as other drivers. Learners may drive on a motorway only with an approved driving instructor in a car with dual controls.</p>"
              "<h2>Single or dual carriageway?</h2><p>A dual carriageway has a central reservation separating the two directions. The number of lanes does not decide it: a road with two lanes each way and only paint between them is a single carriageway.</p>"
            + also((STOP, "Stopping distance calculator"), (SIGNREF, "Road signs and meanings"), (R.tfile("rules-of-the-road"), "Rules of the road questions"), (R.tfile("motorway-rules"), "Motorway questions")) + src(["r103", "lessons"]))
    page(SPEED, "UK Speed Limits by Vehicle and Road Type: Full Table", "UK national speed limits from The Highway Code: cars, towing, motorhomes, buses and goods vehicles on built-up roads, single and dual carriageways.",
         "UK speed limits", "UK speed limits by vehicle and road", "The Highway Code table, with Wales and Scotland differences.", body,
         [("What is the national speed limit for a car?", "60 mph on a single carriageway and 70 mph on a dual carriageway or motorway."), ("What is the speed limit in a built-up area?", "30 mph in England and Scotland and 20 mph in Wales, on roads with street lights, unless signs show otherwise."),
          ("What is the speed limit when towing a caravan?", "50 mph on single carriageways and 60 mph on dual carriageways and motorways."), ("Do learner drivers have a lower speed limit?", "Not in England, Scotland or Wales. Learners follow the same limits as other drivers.")],
         extra=[lr("UK speed limits by vehicle and road type")], parent=("Theory test practice", R.THUB))

    # ───────── glossary ─────────
    GL = [("ADI", "Approved Driving Instructor. Someone on DVSA's register who can charge for car driving lessons. An ADI displays a green badge in the windscreen."), ("ABS", "Anti-lock braking system. It stops the wheels locking under hard braking so you can still steer. Press the brake firmly and keep it pressed."),
          ("Aquaplaning", "When a layer of water builds up between the tyres and the road so the tyres lose grip. Ease off the accelerator and do not brake harshly."), ("Biting point", "The point as you raise the clutch pedal where the engine starts to drive the wheels. You feel the car want to move."),
          ("Blind spot", "An area you cannot see in your mirrors. Check it by looking over your shoulder before moving off or changing lanes."), ("Box junction", "Yellow criss-cross lines at a junction. Do not enter unless your exit is clear, except when turning right and only stopped by oncoming traffic."),
          ("Bay parking", "Parking in a marked bay, driving in and reversing out or reversing in and driving out. One of the driving test manoeuvres."), ("Clutch control", "Holding the clutch around the biting point to move the car very slowly, for example when manoeuvring."),
          ("Coasting", "Travelling with the clutch down or in neutral. It reduces your control and is marked as a fault."), ("Cockpit drill", "The checks before starting: doors, seat, steering, seat belt and mirrors (DSSSM)."),
          ("Controlled stop", "The emergency stop exercise: stopping quickly and under control when the examiner signals. It is carried out on about one in three driving tests."), ("Crawler lane", "An extra lane on a steep uphill stretch for slow vehicles."),
          ("Dual carriageway", "A road where the two directions are separated by a central reservation."), ("Dual controls", "A second brake (and usually clutch) on the instructor's side."), ("DVSA", "Driver and Vehicle Standards Agency. It sets and runs theory and driving tests and approves instructors."),
          ("DVLA", "Driver and Vehicle Licensing Agency. It issues driving licences and keeps vehicle records."), ("Driving fault", "A fault on the driving test that is not potentially dangerous, often called a minor. You can make up to 15 and still pass."),
          ("Serious fault", "A fault that is potentially dangerous. One serious fault fails the test."), ("Dangerous fault", "A fault involving actual danger to you, the examiner, the public or property. One dangerous fault fails the test."),
          ("Eyesight check", "At the start of the driving test you read a number plate from 20 metres (20.5 metres for old-style plates). If you cannot, the test does not go ahead."), ("Emergency area", "A lay-by with an orange surface and an SOS phone on motorways without a hard shoulder."),
          ("Engine braking", "Slowing the car by easing off the accelerator, and by using a lower gear on a long downhill."), ("Forward bay park", "Driving forwards into a bay and reversing out."), ("Give way", "Let traffic on the road you are joining go first. Shown by an upside-down triangle sign and double broken lines."),
          ("Hard shoulder", "The lane at the left edge of some motorways, for emergencies only."), ("Hazard", "Anything that could make you change speed, direction or stop."), ("Developing hazard", "A hazard that has started to happen and would make you take action. This is what you click for in the hazard perception test."),
          ("Hazard perception test", "The second part of the theory test: 14 video clips, pass mark 44 out of 75."), ("Hazard warning lights", "All four indicators flashing. Use them when your vehicle is stopped and obstructing traffic, or briefly on a motorway or dual carriageway to warn of a hazard ahead."),
          ("Independent driving", "About 20 minutes of the driving test where you follow a sat nav or traffic signs without turn-by-turn directions."), ("L plates", "Red L on a white background, shown front and rear whenever a learner is driving. D plates may be used in Wales."),
          ("Lane discipline", "Keeping to the correct lane and in the middle of it, and returning to the left when not overtaking."), ("MSM", "Mirrors, signal, manoeuvre. The routine before any change of speed or direction."), ("MSPSL", "Mirrors, signal, position, speed, look. The approach routine for junctions and roundabouts."),
          ("Mini-roundabout", "A roundabout with a painted white circle in the middle. Give way to traffic from the right and pass round the marking if you can."), ("Mock test", "A practice driving test with your instructor, marked like the real one."),
          ("MOT", "The annual test of roadworthiness for most vehicles over 3 years old."), ("National speed limit", "60 mph on single carriageways and 70 mph on dual carriageways and motorways for cars. Shown by a white circle with a black diagonal stripe."),
          ("Parallel park", "Reversing into a space at the side of the road behind another vehicle. One of the driving test manoeuvres."), ("PDI", "Potential Driving Instructor. A trainee instructor with a pink badge who can give paid lessons while training."),
          ("Peep and creep", "Edging forward slowly at a junction where your view is blocked, looking both ways as more of the road comes into view."), ("POM", "Prepare, observe, move. The routine for moving off."),
          ("Provisional licence", "The licence you need before you can learn to drive. Apply from 15 years and 9 months; you can drive a car from 17."), ("Pull up on the right", "A test manoeuvre: pull up on the right-hand side of the road, reverse two car lengths and rejoin the traffic."),
          ("Red route", "A road with red lines where stopping is restricted or banned."), ("Reference point", "A point on your car that lines up with something outside, such as the kerb, to help you position."), ("Right of way", "The Highway Code does not give anyone the right of way. It says when you should give way."),
          ("Show me, tell me", "Two vehicle safety questions on the driving test: one \"tell me\" before you drive and one \"show me\" while driving."), ("Slip road", "The road used to join or leave a motorway or dual carriageway."),
          ("Smart motorway", "A motorway that uses variable speed limits and lane signals to manage traffic. Some have no hard shoulder."), ("SORN", "Statutory Off Road Notification. Tells DVLA a vehicle is kept off the road and not taxed."),
          ("Stopping distance", "Thinking distance plus braking distance. 23 metres at 30 mph on a dry road."), ("Thinking distance", "How far the car travels between you seeing a hazard and pressing the brake."), ("Braking distance", "How far the car travels from pressing the brake to stopping."),
          ("Tailgating", "Driving too close to the vehicle in front to stop safely."), ("Theory test", "A computer test in two parts, multiple choice and hazard perception. You must pass it before you can book a driving test."), ("Two-second rule", "Leave at least two seconds between you and the vehicle in front on a dry road, and at least double that in the wet."),
          ("Tyre tread depth", "The legal minimum for cars is 1.6 mm across the central three-quarters of the tread, around the whole tyre."), ("Undertaking", "Overtaking on the left. Only acceptable in slow queues where your lane is moving faster, or when the vehicle ahead is turning right."),
          ("V5C", "The vehicle registration certificate, or log book. It shows the registered keeper."), ("Vulnerable road users", "People most at risk in a collision: pedestrians, cyclists, motorcyclists and horse riders."), ("Zebra crossing", "A crossing with black and white stripes and flashing amber beacons, with no traffic lights."),
          ("Zig-zag lines", "White lines either side of a pedestrian crossing. You must not park or overtake there.")]
    GL.sort(key=lambda x: x[0].lower()); letters = sorted({t[0][0].upper() for t in GL}); seen = set(); dl = ""
    for t, d in GL:
        L = t[0].upper(); idn = f' id="l{L}"' if L not in seen else ""; seen.add(L); dl += f"<dt{idn}>{e(t)}</dt><dd>{e(d)}</dd>"
    body = (f'<p>{len(GL)} words and abbreviations you will hear in driving lessons, the theory test and the driving test, in plain English.</p><div class="az">' + "".join(f'<a href="#l{L}">{L}</a>' for L in letters) + f'</div><dl class="gl">{dl}</dl>'
            + also((R.CHECK, "Progress checklist"), ("show-me-tell-me-questions-trainer.html", "Show me, tell me trainer"), ("driving-test-fault-counter.html", "Driving test fault counter"), (STOP, "Stopping distance calculator"), (CROSS, "Pedestrian crossings")) + src(["hc", "lessons", "theory"]))
    page(GLOSS, "Driving Glossary: Learner Driver Terms Explained A to Z", f"Plain-English glossary of {len(GL)} learner driver terms: ADI, biting point, MSM, MSPSL, driving faults, developing hazard, show me tell me and more.",
         "Driving glossary", "Driving glossary for learners", f"{len(GL)} terms from lessons, the theory test and the driving test.", body,
         [("What does MSM stand for in driving?", "Mirrors, signal, manoeuvre: the routine before any change of speed or direction."), ("What does MSPSL stand for?", "Mirrors, signal, position, speed, look: the approach routine for junctions and roundabouts."),
          ("What is the biting point?", "The point as you raise the clutch pedal where the engine starts to drive the wheels."), ("What is the difference between an ADI and a PDI?", "An ADI is a fully qualified approved driving instructor with a green badge. A PDI is a trainee instructor with a pink badge.")],
         extra=[{"@context": "https://schema.org", "@type": "DefinedTermSet", "name": "DriveSQ driving glossary", "hasDefinedTerm": [{"@type": "DefinedTerm", "name": t, "description": d} for t, d in GL]}])

    # ───────── theory test day ─────────
    body = (R.TFACTS + "<h2>Before the day</h2><ol class=\"steps\"><li><b>Book on GOV.UK</b>The car theory test costs £23. Book only through GOV.UK: other sites may charge extra. You need your provisional licence number.</li>"
            "<li><b>Revise from the three source books</b>The questions are based on The Highway Code, Know Your Traffic Signs and Driving: The Essential Skills.</li>"
            f'<li><b>Practise until you have a margin</b>Aim for 46 or more out of 50 in mock tests, and practise hazard perception separately. Use the <a href="{FLASH}">flashcards</a>, <a href="{R.THUB}">topic questions</a> and <a href="{HAZ}">hazard perception practice</a>.</li>'
            f'<li><b>Check where the centre is</b>See <a href="{TCGM}">theory test centres in Greater Manchester</a> or <a href="{TCB}">Birmingham</a>, and plan to arrive early.</li></ol>'
            "<h2>What to take</h2><p>You must take your <b>UK photocard driving licence</b>. If you have an old paper licence, bring a valid passport as well. GOV.UK says your test will be cancelled and you will not get your money back if you do not bring the right things. "
            "If you lose your licence, a replacement can take up to 15 days, so rearrange the test if it will not arrive in time.</p>"
            "<h2>What happens at the centre</h2>" + tbl(["Stage", "What happens"], [("Arrive", "Your licence is checked and your belongings go in a locker. You cannot take a phone, watch or notes into the test room."), ("Instructions", "You get instructions on screen and can try a practice question to get used to the controls."),
                                                                                 ("Multiple choice", "50 questions in 57 minutes. Three are about a short silent video, which you can replay. You can flag questions and change answers until you finish."), ("Break", "You can take a break of up to 3 minutes."),
                                                                                 ("Hazard perception", "A short video explains how it works, then 14 clips. One attempt at each; you cannot go back."), ("Result", "You get the result at the test centre. You must pass both parts.")])
            + "<h2>If you pass</h2><p>You get a letter with a pass certificate number. You need it to book your driving test, and it lasts 2 years.</p><h2>If you fail</h2><p>The letter shows which parts you did not score enough on. You must take the whole test again, even if you passed one part, and wait at least 3 working days.</p>"
              "<h2>If you need extra support</h2><p>If you have a reading difficulty, disability or health condition, say so when you book. GOV.UK lists the support available, such as an English or Welsh voiceover through headphones and extra time for the multiple-choice part.</p>"
              "<h2>Tips for the day</h2><ul><li>Read each question twice. Watch for words such as \"not\", \"must\" and \"should\".</li><li>Flag anything you are unsure of and come back to it: you have over a minute per question.</li>"
              "<li>In hazard perception, click when a hazard starts to develop and again as it develops. Never click in a rhythm.</li><li>Use the 3-minute break to reset before the clips.</li></ul>"
            + also((R.THUB, "Questions by topic"), (FLASH, "Flashcards"), (HAZ, "Hazard perception practice"), (SIGNS, "Road signs trainer"), (TCGM, "Greater Manchester theory centres"), (TCB, "Birmingham theory centres")) + src(["theory", "take", "book", "rev"]))
    page(TDAY, "Theory Test Day Guide: What to Bring and What Happens", "What to take to your theory test, what happens at the centre, the two parts, the 3-minute break, results, and what to do if you fail. From GOV.UK.",
         "Theory test day guide", "Theory test day guide", "What to bring, what happens in the room, and what comes next.", body,
         [("What do I need to bring to my theory test?", "Your UK photocard driving licence. If you have a paper licence, bring a valid passport as well. Without the right documents the test is cancelled and the fee is not refunded."),
          ("How long is the theory test?", "57 minutes for the 50 multiple-choice questions, an optional break of up to 3 minutes, then 14 hazard perception clips."), ("When do you get theory test results?", "At the test centre, straight after the test."),
          ("How soon can I retake the theory test?", "You have to wait at least 3 working days."), ("How much is the theory test?", "£23 for a car theory test, booked on GOV.UK.")], extra=[lr("Theory test day guide")], parent=("Theory test practice", R.THUB))

    # ───────── theory test centres ─────────
    def tc(f, region, title, desc, inreg, near, by_area, lessons, tests):
        body = (f"<p>These are the theory test centres GOV.UK lists for {region}, checked on 20 December 2026. Theory tests are taken at these centres, not at driving test centres. You can book at any centre in the country; choose the one that is easiest to reach.</p>"
                + tbl(["Theory test centre", "Address"], [(f"<b>{e(n)}</b>", e(a)) for n, a in inreg]) + "<h2>Nearest centre by area</h2>" + tbl(["If you live in", "Nearest theory test centres (in order, from GOV.UK)"], by_area, "Order as returned by GOV.UK's centre finder for a postcode in each district.")
                + "<h2>Centres just outside the area</h2>" + tbl(["Theory test centre", "Address"], [(e(n), e(a)) for n, a in near])
                + '<h2>Booking</h2><p>Book on GOV.UK. The car theory test costs £23 and you need your provisional licence number. Centres and addresses can change, so check your booking confirmation for the address before you travel. '
                  f'Take your UK photocard driving licence: see the <a href="{TDAY}">theory test day guide</a>.</p><h2>Get ready with free practice</h2>'
                + cards([(R.THUB, "Theory", "Questions by topic", "240 questions with answers and reasons."), (FLASH, "Theory", "Flashcards", "Missed cards come back sooner."), (HAZ, "Theory", "Hazard perception practice", "Six clips scored 5 to 0."), (SIGNS, "Theory", "Road signs trainer", "Official Highway Code signs.")])
                + f'<h2>After the theory test</h2><p>Your pass lasts 2 years. {tests}</p><p>{lessons}</p>' + src(["tcf", "book", "theory", "take"]))
        page(f, title, desc, f"Theory test centres, {region}", f"Theory test centres in {region}", "Addresses from GOV.UK, the nearest centre by area, and free practice.", body,
             [(f"Where can I take my theory test in {region}?", "At " + "; ".join(f"{n} ({a.split(', ')[-1]})" for n, a in inreg) + "."), ("Can I take my theory test at any centre?", "Yes. You can book at any theory test centre, whichever is easiest for you to reach."),
              ("Is the theory test at the same place as the driving test?", "No. Theory tests are taken at separate theory test centres."), ("How much is the theory test?", "£23 for a car theory test, booked on GOV.UK.")], extra=[lr(f"Theory test centres in {region}")], parent=("Theory test practice", R.THUB))
    T = {"Manchester": "Suite 2, Ground Floor, Red Block 5, Universal Square, Devonshire Street North, Ardwick, Manchester, M12 6JH", "Stockport": "Ground Floor, 1 St Peters Square, Stockport, SK1 1NZ", "Bolton": "Suite 2A, Second Floor, Knowsley House, 4-6 Knowsley Street, Bolton, BL1 2AH",
         "Glossop": "First Floor, Glossop Business Centre, The Old Co-Op Building, 10 Railway Street, Glossop, SK13 7AG", "Burnley": "The CVS Centre, 62-64 Yorkshire Street, Burnley, BB11 3BT", "Preston": "Sixth Floor, Marshall House, Ring Way, Preston, PR1 2QD",
         "Liverpool": "Suite 1, Ground Floor, 10 Duke Street, Liverpool, L1 5AS", "Huddersfield": "Seventh Floor, Kirklees House, 30 Market Street, Huddersfield, HD1 2HG", "Birmingham": "First Floor and Ground Floor, 155 Great Charles Street, Queensway, Birmingham, B3 3LP",
         "Sutton Coldfield": "Ground Floor, 31-33 Birmingham Road, Sutton Coldfield, B72 1QE", "Dudley": "Lower Ground Floor, Trafalgar House, 47-49 Kings Street, Dudley, DY2 8PS", "Redditch": "Second Floor, Grosvenor House, Prospect Hill, Redditch, B97 4DL",
         "Wolverhampton": "Second Floor, Derwent House, 42-46 Waterloo Road, Wolverhampton, WV1 4XB"}
    g = lambda *n: [(x, T[x]) for x in n]
    tc(TCGM, "Greater Manchester", "Theory Test Centres in Greater Manchester: Addresses", "The three theory test centres in Greater Manchester (Manchester, Stockport, Bolton) with addresses from GOV.UK, the nearest by area, and free practice.",
       g("Manchester", "Stockport", "Bolton"), g("Glossop", "Burnley", "Preston", "Liverpool", "Huddersfield"),
       [("Central Manchester (M1)", "Manchester, Stockport, Bolton"), ("Altrincham (WA14)", "Stockport, Manchester, Bolton"), ("Bury (BL9)", "Bolton, Manchester"), ("Wigan (WN1)", "Bolton, Preston, Liverpool, Manchester"),
        ("Oldham (OL1)", "Manchester, Glossop, Stockport, Bolton")],
       'DriveSQ gives lessons across Greater Manchester at £35 an hour (2 hours or more). <a href="driving-lessons-manchester.html">Driving lessons in Manchester</a> · <a href="driving-lessons-greater-manchester-every-area.html">every area we cover</a>.',
       f'Use it to book a driving test: compare the Greater Manchester centres by pass rate and waiting time with the <a href="{R.FINDER}">test centre finder</a>.')
    tc(TCB, "Birmingham", "Theory Test Centres in Birmingham: Addresses and Booking", "Theory test centres in Birmingham and Sutton Coldfield with addresses from GOV.UK, nearby centres in Dudley, Redditch and Wolverhampton, and free practice.",
       g("Birmingham", "Sutton Coldfield"), g("Dudley", "Redditch", "Wolverhampton"),
       [("Birmingham city centre (B1)", "Birmingham, Sutton Coldfield, Dudley"), ("Shirley and Solihull (B90)", "Birmingham, Redditch, Sutton Coldfield"), ("Four Oaks, Sutton Coldfield (B74)", "Sutton Coldfield, Birmingham"), ("Walsall (WS1)", "Wolverhampton, Sutton Coldfield, Dudley, Birmingham")],
       'DriveSQ gives lessons across Birmingham at £35 an hour (2 hours or more). <a href="driving-lessons-birmingham.html">Driving lessons in Birmingham</a>.',
       f'Use it to book a driving test: compare the Birmingham centres by pass rate and waiting time with the <a href="{R.FINDER}">test centre finder</a>.')

    return {"tools": [(R.THUB, "Theory", "Theory questions by topic", f"{len(pick)} questions in 8 topics, each with the answer and the reason."), ("theory.html", "Theory", "Timed mock tests", "50 questions in 57 minutes, pass mark 43, in the free practice app."),
                      (FLASH, "Theory", "Flashcards", "Spaced repetition: the cards you miss come back sooner."), (HAZ, "Theory", "Hazard perception practice", "Six animated clips scored 5 to 0, with the scoring window shown."),
                      (SIGNS, "Theory", "Road signs trainer", f"{len(quiz)} official Highway Code signs, ten a round."), (STOP, "Theory", "Stopping distance calculator", "Thinking and braking distance, dry, wet and ice.")],
            "ref": [(SIGNREF, "Reference", "Road signs and meanings", f"All {len(TS)} signs with pictures."), (MARK, "Reference", "Road markings explained", "White, yellow and red lines."), (LIGHTS, "Reference", "Traffic lights and signals", "The light sequence and the red X."),
                    (CROSS, "Reference", "Pedestrian crossings", "Zebra, pelican, puffin, toucan."), (SPEED, "Reference", "UK speed limits", "By vehicle and road type."), (GLOSS, "Reference", "Driving glossary", f"{len(GL)} terms in plain English.")],
            "plan": [(TDAY, "Test day", "Theory test day guide", "What to bring and what happens."), (TCGM, "Test day", "Theory centres: Greater Manchester", "Manchester, Stockport and Bolton."), (TCB, "Test day", "Theory centres: Birmingham", "Birmingham and Sutton Coldfield."),
                     (COST, "Planning", "Lesson cost calculator", "Lessons plus official fees.")], "nsigns": len(quiz)}
