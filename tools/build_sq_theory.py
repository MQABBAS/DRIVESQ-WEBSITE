#!/usr/bin/env python3
"""Builds the data file and icons for the SQ Theory Centre app (sq-theory/).
Run from the repository root:  python3 tools/build_sq_theory.py
Reads _data/hc_images.json, the glossary in generate_learning.py and the theory test centre list in generate_lc_promo.py."""
import ast, hashlib, json, os, re, sys
sys.path.insert(0, os.getcwd())
OUT = "sq-theory"

TOPICS = [["rules", "Rules of the road", "Speed limits, priority, lanes, overtaking and parking"],
          ["signs", "Road and traffic signs", "Warning, order and direction signs, signals and markings"],
          ["hazards", "Hazard awareness", "Spotting risk early, weather, tiredness and anticipation"],
          ["safety", "Safety and your vehicle", "Seat belts, alcohol, drugs, lights and safe following"],
          ["vulnerable", "Vulnerable road users", "Pedestrians, cyclists, riders, children and older people"],
          ["vehicle", "Vehicle handling and loading", "Control, braking, towing, tyres and loads"],
          ["motorway", "Motorway rules", "Joining, lanes, signals, breakdowns and smart motorways"],
          ["documents", "Documents and incidents", "Licence, insurance, MOT, tax and what to do in a crash"]]

# Key numbers. Every figure is from The Highway Code or GOV.UK (checked 20 December 2026).
FACTS = [
 ["The theory test", "GOV.UK: theory test for cars", [
   ["Multiple choice", "50 questions in 57 minutes. Pass mark 43 out of 50."],
   ["Video case study", "3 of the 50 questions are about a short silent video clip."],
   ["Hazard perception", "14 clips with 15 developing hazards. Up to 5 points each. Pass mark 44 out of 75."],
   ["Break", "Up to 3 minutes between the two parts."],
   ["Cost", "£23 for a car theory test."],
   ["What to bring", "Your UK photocard driving licence. Without it the test is cancelled and you lose the fee."],
   ["Result", "Given at the test centre. You must pass both parts in the same sitting."],
   ["Certificate", "Valid for 2 years. Pass your driving test in that time or you take the theory test again."],
   ["If you fail", "You can book again straight away, for a date at least 3 working days later."]]],
 ["Speed limits for cars", "Highway Code rule 124", [
   ["Built-up areas (street lights)", "30 mph in England and Scotland. 20 mph in Wales."],
   ["Single carriageway", "60 mph (50 mph when towing)."],
   ["Dual carriageway", "70 mph (60 mph when towing)."],
   ["Motorway", "70 mph (60 mph when towing)."],
   ["Remember", "A limit is a maximum, not a target. Signs can set a lower limit."]]],
 ["Stopping distances", "Highway Code rule 126", [
   ["20 mph", "12 metres (6 thinking + 6 braking)"], ["30 mph", "23 metres (9 + 14)"], ["40 mph", "36 metres (12 + 24)"],
   ["50 mph", "53 metres (15 + 38)"], ["60 mph", "73 metres (18 + 55)"], ["70 mph", "96 metres (21 + 75)"],
   ["Two-second rule", "Leave at least a two-second gap on faster roads. At least double it on wet roads. Up to ten times on ice."]]],
 ["Passing others safely", "Highway Code rules 163 and 215", [
   ["Cyclists", "At least 1.5 metres at up to 30 mph, and more at higher speeds."],
   ["Horses", "At least 2 metres, at under 10 mph."],
   ["Pedestrians in the road", "At least 2 metres, at low speed."],
   ["Hierarchy of road users", "Those who can do the most harm have the most responsibility to reduce danger to others (rule H1)."],
   ["Junctions", "Give way to pedestrians crossing or waiting to cross a road you are turning into or out of (rule H2)."],
   ["Cyclists going ahead", "Do not cut across cyclists, horse riders or horse-drawn vehicles when you turn (rule H3)."]]],
 ["Lights, weather and horn", "Highway Code rules 112 to 115, 226 to 236", [
   ["Headlights", "At night, and whenever visibility is seriously reduced: generally when you cannot see more than 100 metres."],
   ["Fog lights", "Only when visibility is seriously reduced. Switch them off when it improves."],
   ["Horn", "Not while stationary. Not in a built-up area between 11.30 pm and 7.00 am. The exception is when another road user poses a danger."],
   ["Wet roads", "Stopping distances are at least double."],
   ["Ice and snow", "Stopping distances can be ten times greater."]]],
 ["Parking", "Highway Code rules 238 to 252", [
   ["Junctions", "Do not park opposite or within 10 metres (32 feet) of a junction, except in an authorised space."],
   ["Double yellow lines", "No waiting at any time."],
   ["Zig-zag lines", "No parking or overtaking on the zig-zags at a crossing."],
   ["At night", "Do not park facing against the traffic flow unless in a recognised parking space."],
   ["Pavements", "Must not in London or Scotland. Should not elsewhere unless signs permit it."]]],
 ["You and your car", "Highway Code rules 89 to 102 and annexes", [
   ["Eyesight", "Read a number plate from 20 metres, with glasses or contact lenses if you need them."],
   ["Tyres", "At least 1.6 mm of tread across the central three-quarters of the tyre, around the whole circumference."],
   ["Alcohol limit, England and Wales", "35 micrograms per 100 ml of breath, or 80 mg per 100 ml of blood."],
   ["Alcohol limit, Scotland", "22 micrograms per 100 ml of breath, or 50 mg per 100 ml of blood."],
   ["Mobile phone", "Holding a phone while driving: 6 penalty points and a £200 fine."],
   ["New drivers", "6 or more points within 2 years of passing and you lose your licence."],
   ["Child seats", "Children need the correct child seat until they are 135 cm tall or 12 years old, whichever comes first."],
   ["MOT", "A car needs its first MOT on the third anniversary of registration in Great Britain, then every year."],
   ["Tiredness", "Take a break of at least 15 minutes after every two hours of driving."]]],
 ["Learner drivers", "GOV.UK: learning to drive", [
   ["Supervisor", "Must be over 21 and have held a full licence for that type of car for 3 years."],
   ["L plates", "On the front and back whenever a learner is driving (D plates are allowed in Wales)."],
   ["Motorways", "Learners may use them only with an approved driving instructor in a car with dual controls."],
   ["Fees", "Provisional licence £34 online. Theory test £23. Driving test £62 on weekdays, £75 on evenings, weekends and bank holidays."]]],
 ["Motorways", "Highway Code rules 253 to 274", [
   ["Red X", "The lane is closed. You must not drive in it."],
   ["Speed in a red circle", "A mandatory limit. A speed shown without a red circle is advisory."],
   ["Reflective studs", "Red on the left edge, white between lanes, amber by the central reservation, green at slip roads."],
   ["Lane discipline", "Keep in the left lane unless overtaking."],
   ["Breakdown", "Leave at the next exit or services if you can. Otherwise use an emergency area or the hard shoulder, get out by the left doors and wait behind the barrier."]]],
]

def glossary():
    src = open("generate_learning.py", encoding="utf8").read()
    i = src.index("GL = [") + 5
    depth, j, q = 0, i, None
    while True:
        ch = src[j]
        if q:
            if ch == "\\": j += 1
            elif ch == q: q = None
        elif ch in "\"'": q = ch
        elif ch == "[": depth += 1
        elif ch == "]":
            depth -= 1
            if depth == 0: break
        j += 1
    return [list(x) for x in ast.literal_eval(src[i:j + 1])]

def icons():
    from PIL import Image, ImageDraw, ImageFont
    bold = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
    for size, name, pad in [(512, "icon-512.png", 0), (192, "icon-192.png", 0), (180, "apple-touch-icon.png", 0), (512, "icon-maskable.png", 1), (1024, "../apps/theory/assets/icon.png", 0)]:
        S = size * 2; im = Image.new("RGB", (S, S), "#D10A11"); d = ImageDraw.Draw(im)
        for k in range(S): d.line([(0, k), (S, k)], fill=(int(209 - 70 * k / S), int(10 - 6 * k / S), int(17 - 8 * k / S)))
        sc = 0.8 if pad else 1.0
        f1 = ImageFont.truetype(bold, int(S * 0.40 * sc)); f2 = ImageFont.truetype(bold, int(S * 0.105 * sc))
        w = d.textlength("SQ", font=f1); d.text(((S - w) / 2, S * (0.5 - 0.33 * sc)), "SQ", font=f1, fill="#fff")
        t = "THEORY"; w2 = d.textlength(t, font=f2); d.rounded_rectangle([(S - w2) / 2 - S * 0.05 * sc, S * (0.5 + 0.16 * sc), (S + w2) / 2 + S * 0.05 * sc, S * (0.5 + 0.33 * sc)], radius=S * 0.04, fill="#fff")
        d.text(((S - w2) / 2, S * (0.5 + 0.185 * sc)), t, font=f2, fill="#B00810")
        im.resize((size, size), Image.LANCZOS).save(os.path.join(OUT, name))

def main():
    import generate_lc_promo as P
    imgs = json.load(open("_data/hc_images.json"))
    imgs = [x for x in imgs if os.path.exists("img/hc/" + x["f"])]
    PG = {"traffic-signs": "Traffic signs", "road-markings": "Road markings", "light-signals-controlling-traffic": "Light signals", "signals-to-other-road-users": "Signals to other road users"}
    hc = [{"f": x["f"], "c": x["cap"], "g": (x["sub"] or "Other").replace("Signs with blue circles but no red border mostly give positive instruction.", "Blue circles: positive instructions"), "p": PG.get(x["pg"], x["pg"].replace("-", " ").capitalize())} for x in imgs]
    data = {"topics": TOPICS, "facts": FACTS, "glossary": glossary(), "hc": hc,
            "centres": [{"n": n, "a": a, "pc": pc, "lat": la, "lon": lo} for n, a, pc, la, lo, _ in P.TC], "checked": "20 December 2026"}
    os.makedirs(OUT, exist_ok=True)
    open(os.path.join(OUT, "data.js"), "w", encoding="utf8").write("/* Built by tools/build_sq_theory.py. Do not edit by hand. */\nwindow.SQ_DATA=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n")
    icons()
    manifest = {"name": "SQ Theory Centre", "short_name": "SQ Theory", "description": "Free UK car theory test practice: questions, mock tests, hazard perception and road signs. By DriveSQ.",
                "id": "/sq-theory/", "start_url": "./?source=pwa", "scope": "./", "display": "standalone", "orientation": "portrait", "background_color": "#0b0b0d", "theme_color": "#D10A11", "lang": "en-GB", "categories": ["education"],
                "icons": [{"src": "icon-192.png", "sizes": "192x192", "type": "image/png"}, {"src": "icon-512.png", "sizes": "512x512", "type": "image/png"}, {"src": "icon-maskable.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}],
                "shortcuts": [{"name": "Mock test", "url": "./#mock"}, {"name": "Hazard perception", "url": "./#hazard"}, {"name": "Practice", "url": "./#practice"}]}
    json.dump(manifest, open(os.path.join(OUT, "manifest.webmanifest"), "w"), indent=1)
    # service worker: the cache name changes whenever any app file changes
    shell = ["./", "app.css", "app.js", "app2.js", "hazard.js", "data.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "../theory-questions.js", "../dsq-signs.js", "../dsq-sectors.js"]
    h = hashlib.sha1()
    for f in ["index.html", "app.css", "app.js", "app2.js", "hazard.js", "data.js"]:
        p = os.path.join(OUT, f)
        if os.path.exists(p): h.update(open(p, "rb").read())
    for f in ["theory-questions.js", "dsq-signs.js", "dsq-sectors.js"]: h.update(open(f, "rb").read())
    pics = sorted({"../img/hc/" + x["f"] for x in hc})
    sw = open(os.path.join("tools", "sq_theory_sw.tpl.js"), encoding="utf8").read().replace("__V__", h.hexdigest()[:10]).replace("__SHELL__", json.dumps(shell)).replace("__PICS__", json.dumps(pics))
    open(os.path.join(OUT, "sw.js"), "w", encoding="utf8").write(sw)
    print("sq-theory: data.js", os.path.getsize(os.path.join(OUT, "data.js")), "bytes |", len(hc), "images |", len(data["glossary"]), "glossary terms | cache", h.hexdigest()[:10])

if __name__ == "__main__": main()
