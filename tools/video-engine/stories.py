"""Writes the "rewind" stories into stories/<slug>.json:  python3 stories.py
Each story is a list of spoken lines. A line says which world seconds play under it (w), and can change the camera (shot) and add overlays (ov).
In overlays, "@" is this line: "@+0.2" is 0.2 s into it, "@e" its end, "@2e" the end of the line two further on.

Tone (learned from the reference the owner chose): second person, present tense, very short sentences with a beat between them, the learner's own
thought as a question ("Perfect, right?"), the examiner's pen as the twist, "Let's rewind", questions put to the viewer ("See that sign?"),
the fault named plainly, the fix as two or three commands, then a loop back to the start. An instructor should check each rule before posting."""
import json, re, os

POV = {"type": "pov"}
def TOP(on="you", close=False, wide=False, **k):
    o = [5, 26, 11] if close else [8, 46, 22] if wide else [6, 36, 15]; o2 = [4, 22, 9] if close else [7, 42, 20] if wide else [5, 31, 13]
    return {"type": "top", "on": on, "off": o, "off2": o2, "dz": 0, "fov": 44, "len": 4, **k}
def FIX(pos, look, pos2=None, fov=44, ln=6):
    d = {"type": "fixed", "pos": pos, "look": look, "fov": fov, "len": ln}
    if pos2: d["pos2"] = pos2
    return d
def sub(v, i):
    if isinstance(v, str) and v.startswith("@"): m = re.match(r"@(\d+)?(.*)$", v); return f"{i + int(m.group(1) or 0)}{m.group(2)}"
    if isinstance(v, list): return [sub(x, i) for x in v]
    if isinstance(v, dict): return {k: sub(x, i) for k, x in v.items()}
    return v
def L(text, caps, w, shot=None, ov=(), gap=None): return dict(text=text, caps=caps, w=w, shot=shot, ov=list(ov), gap=gap)
def pen(rows, w): return L("Your examiner just picked up the pen.", ["Your examiner", "just picked up", "*the pen.*"], w, POV, gap=0.45,
    ov=[{"type": "clip", "t0": "@+0.15", "t1": "@1e+0.05", "rows": [{"label": rows[0], "s": "tick"}, {"label": rows[1], "s": "tick"}, {"label": rows[2], "ch": [["@1+0.3", "q"]]}]}])
def rewind(w, shot): return L("Let's rewind.", ["Let's", "*rewind.*"], w, shot, ov=[{"type": "rew", "t0": "@", "t1": "@e+0.28"}])
def fault(text, caps, rows, w, stamp="SERIOUS FAULT"): return L(text, caps, w, POV, ov=[{"type": "clip", "t0": "@+0.1", "t1": "@e+0.22", "rows": [{"label": rows[0], "s": "tick"}, {"label": rows[1], "s": "tick"}, {"label": rows[2], "s": "q", "ch": [["@+0.5", "cross"]]}], "stamp": {"t": "@e-1.0", "text": stamp, "bad": True}}])
def steps(labels, on, last): return {"type": "steps", "t0": "@", "t1": f"@{last}e+0.5", "labels": labels, "on": on}

def story(slug, title, caption, tags, world, actors, lines, again, cta_w, loop_w):
    lines = lines + [L("Follow Drive S Q for more driving test tips.", [""], cta_w, None, [{"type": "cta", "t0": "@-0.1", "t1": "@e+0.15"}], gap=0.5),
                     L(again, ["Now...", "+" + again.split(". ", 1)[1].rstrip(".") + ".+"], loop_w, POV, gap=0.4)]
    tm, shots, ov, prev = [], [], [], None
    for i, l in enumerate(lines):
        if prev is not None: tm.append([str(i), prev])
        if prev is None or abs(prev - l["w"][0]) > 1e-6: tm.append([str(i) if i else 0, l["w"][0]])
        prev = l["w"][1]
        if l["shot"]: shots.append({**l["shot"], "t": str(i) if i else 0})
        ov += [sub(o, i) for o in l["ov"]]
    tm.append([f"{len(lines) - 1}e+0.9", prev]); tm.append([999, prev])
    out = dict(slug=slug, voice="bm_george", title=title, caption=caption, tags=tags, world=world, actors=actors,
               lines=[{k: v for k, v in dict(text=l["text"], caps=l["caps"], gap=l["gap"]).items() if v is not None} for l in lines], timeMap=tm, shots=shots, overlays=ov)
    json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "stories", slug + ".json"), "w"), indent=1)

TAGS = ["drivingtest", "learnerdriver", "drivinglessons", "drivingtips", "manchester", "drivesq"]
car = lambda id, col, path, **k: dict(id=id, kind="car", col=col, path=path, **k)
you = lambda path: dict(id="you", kind="car", col="1f6fe0", L=True, path=path)

# 1. Rolling through a stop sign
R = ["Mirrors", "Signals", "Junctions"]
story("rolling-stop", "You slowed right down at the stop sign. So why did you fail?",
  "You slowed right down. Nothing was coming. So why did the examiner pick up the pen? At a stop sign the wheels have to stop. Every time.", TAGS + ["stopsign"],
  {"type": "tjunction", "stop": True},
  [you([[0, -1.6, 44], [3.4, -1.6, 16], [5, -1.6, 9.5], [7.6, -1.6, 5.6], [9.2, -3.2, 2.6], [10.2, -7, 2], [13, -26, 2], [99, -1.6, 40], [100, -1.6, 34], [102.4, -1.6, 14], [104, -1.6, 6.9], [109.6, -1.6, 6.9], [111.2, -3.2, 2.6], [112.2, -7, 2], [115, -26, 2]]),
   dict(id="bike", kind="bike", path=[[0, 80, 3], [99.6, 40, 3], [112.4, -30, 3]]),
   car("cross", "e2b93b", [[0.6, -45, -2], [4.4, 40, -2], [98, 60, -2], [99, -60, -2], [100.5, -50, -2], [105, 46, -2]]),
   car("parked", "27304f", [[0, 2.45, 27], [1, 2.45, 27]]), car("parked2", "c9473c", [[0, -22, -2.9], [1, -22, -2.9]], h=90)],
  [L("You're on your driving test.", ["You're on your", "*DRIVING TEST.*"], (0.4, 2.4), POV),
   L("Quiet road. Junction ahead.", ["Quiet road.", "Junction ahead."], (2.4, 4.4)),
   L("You slow right down.", ["You slow", "right down."], (4.4, 6.0)),
   L("Nothing's coming. So you roll out.", ["Nothing's coming.", "So you roll out."], (6.0, 9.8), TOP()),
   L("Smooth. Careful. Perfect, right?", ["Smooth.", "Careful.", "*Perfect, right?*"], (9.8, 11.4)),
   pen(R, (11.4, 12.2)), L("Wait. What did you do wrong?", ["*Wait...*", "What did you", "!do wrong?!"], (12.2, 12.6)),
   rewind((12.6, 3.9), FIX([12, 44, 40], [-1, 0, 8])),
   L("See that sign?", ["See that sign?"], (3.9, 4.1), FIX([2.5, 8, 23], [-2.6, 1.7, 5], [1.5, 7, 20.5], ln=7), [{"type": "pill", "t0": "@+0.2", "t1": "@2e", "n": "01", "text": "STOP SIGN", "col": "r", "at": [-4.2, 3.2, 6.2], "dx": 150, "dy": -70}, {"type": "ring", "t0": "@+0.2", "t1": "@2e", "at": [-4.2, 6.22], "up": 3.2, "r": 1.35, "col": "r"}], gap=0.4),
   L("And that solid white line?", ["And that solid", "white line?"], (4.1, 4.3), None, [{"type": "pill", "t0": "@+0.3", "t1": "@1e", "n": "02", "text": "SOLID LINE", "col": "y", "at": [-1.75, 0, 4.6], "dx": 150, "dy": 30}]),
   L("That doesn't mean slow down. It means stop.", ["That doesn't mean", "slow down.", "It means", "!STOP.!"], (4.3, 4.9)),
   L("You got down to three miles an hour. Nice and slow.", ["You got down to", "*3 miles an hour.*", "Nice and slow."], (4.9, 6.6), TOP(close=True, dz=0.5), [{"type": "mph", "t0": "@", "t1": "@1e+0.2", "on": "you", "col": "r", "dx": 150, "dy": 0}]),
   L("But your wheels never stopped.", ["But your wheels", "!never stopped.!"], (6.6, 7.6), None, [{"type": "pill", "t0": "@+0.3", "t1": "@e+0.2", "text": "STILL ROLLING", "col": "r", "screen": [360, 1010]}]),
   fault("That's a rolling stop. And yes, it can fail your test.", ["That's a", "!rolling stop.!", "And yes,", "it can fail", "your test."], R, (7.6, 7.8)),
   L("So stop. Fully. Behind the line.", ["So stop.", "Fully.", "+Behind the line.+"], (100.6, 104.6), FIX([6, 44, 41], [4.5, 0, 7], [5.5, 40, 38], fov=46, ln=9), [steps(["STOP", "LOOK", "GO"], ["@+0.2", "@1", "@3"], 3), {"type": "mph", "t0": "@+0.8", "t1": "@1", "on": "you", "col": "y", "dx": -150, "dy": 10}], gap=0.45),
   L("Look right. Left. Right again.", ["Look right.", "Left.", "Right again."], (104.6, 106.0), None, [{"type": "arrow", "t0": "@+0.1", "t1": "@e", "from": [-1.2, 4.2], "to": [7.5, 2.8], "col": "g"}, {"type": "arrow", "t0": "@+0.7", "t1": "@e", "from": [-2, 4.2], "to": [-9.5, 2.8], "col": "g"}]),
   L("See what that wall was hiding?", ["See what that wall", "*was hiding?*"], (106.0, 109.4), None, [{"type": "ring", "t0": "@+0.1", "t1": "@e+0.3", "on": "bike", "r": 2.2, "col": "y"}, {"type": "pill", "t0": "@+0.1", "t1": "@e+0.3", "text": "CYCLIST", "col": "y", "on": "bike", "dy": -80}]),
   L("Now go.", ["+Now go.+"], (109.4, 112.4), TOP(dx=-2))],
  "Now. Let's try that junction again.", (112.4, 114), (0.4, 2.6))

# 2. Moving off without the blind-spot check
R = ["Controls", "Signals", "Moving off"]
story("blind-spot", "Mirror. Signal. Go. So why did the examiner pick up the pen?",
  "You checked your mirrors and signalled. But your mirrors can't see everything. One look over your right shoulder before you move off.", TAGS + ["blindspot"],
  {"type": "straight"},
  [you([[0, -2.5, 20], [5, -2.5, 20], [6.5, -1.6, 14], [9, -1.6, 0], [13, -1.6, -30], [99, -2.5, 20], [106.2, -2.5, 20], [107.8, -1.6, 14], [112, -1.6, -12], [116, -1.6, -40]]),
   dict(id="bike", kind="bike", path=[[0, -0.4, 58.65], [5.75, -0.4, 23], [6.8, 0.9, 17.5], [9, 0.9, 8], [13, 0.3, -8], [99, -0.4, 56.8], [100, -0.4, 50], [110, -0.4, -18], [116, -0.4, -58]]),
   car("p1", "27304f", [[0, 2.5, -8], [1, 2.5, -8]], h=180), car("p2", "c9473c", [[0, -2.5, 40], [1, -2.5, 40]])],
  [L("You're on your driving test.", ["You're on your", "*DRIVING TEST.*"], (0.3, 1.5), POV),
   L("You've pulled up on the left.", ["You've pulled up", "on the left."], (1.5, 2.8)),
   L("The examiner says: move off when you're ready.", ["\"Move off", "when you're ready.\""], (2.8, 4.4)),
   L("Mirror. Signal. Go.", ["Mirror.", "Signal.", "Go."], (4.4, 7.0)),
   L("Nice and smooth. Nailed it, right?", ["Nice and smooth.", "*Nailed it, right?*"], (7.0, 9.0)),
   pen(R, (9.0, 9.8)), L("Wait. What did you miss?", ["*Wait...*", "What did you", "!miss?!"], (9.8, 10.2)),
   rewind((10.2, 5.3), FIX([9, 40, 44], [-1, 0, 22])),
   L("Centre mirror? Clear.", ["Centre mirror?", "+Clear.+"], (5.3, 5.3), FIX([4, 22, 29], [-1.5, 0, 17], [3.5, 20, 27.5]), [{"type": "pill", "t0": "@+0.2", "t1": "@1e", "n": "01", "text": "CENTRE MIRROR", "col": "g", "on": "you", "dx": 120, "dy": -170}], gap=0.4),
   L("Door mirror? Looks clear.", ["Door mirror?", "+Looks clear.+"], (5.3, 5.3), None, [{"type": "pill", "t0": "@+0.2", "t1": "@e", "n": "02", "text": "DOOR MIRROR", "col": "g", "on": "you", "dx": 120, "dy": -100}]),
   L("But look here.", ["But look", "!here.!"], (5.3, 5.75), FIX([6, 30, 40], [-1, 0, 23], [5.5, 27, 38]), [{"type": "wedge", "t0": "@+0.1", "t1": "@2e", "on": "you", "a0": 112, "a1": 165, "r": 7.5, "col": "r"}]),
   L("A cyclist. Right beside you. And your mirrors can't see them.", ["A cyclist.", "Right beside you.", "And your mirrors", "!can't see them.!"], (5.75, 5.75), None, [{"type": "ring", "t0": "@", "t1": "@1e", "on": "bike", "r": 1.9, "col": "y"}, {"type": "pill", "t0": "@", "t1": "@e", "text": "CYCLIST", "col": "y", "on": "bike", "dx": 130, "dy": 40}]),
   L("That's your blind spot.", ["That's your", "!BLIND SPOT.!"], (5.75, 5.75), None, [{"type": "pill", "t0": "@", "t1": "@e", "text": "BLIND SPOT", "col": "r", "screen": [360, 1040]}]),
   L("Pull out now, and the cyclist has to swerve.", ["Pull out now...", "and the cyclist", "!has to swerve.!"], (5.75, 8.6), TOP(dz=3)),
   fault("And that can fail your test.", ["And that", "can fail", "!your test.!"], R, (8.6, 8.8)),
   L("So before you move:", ["So before", "you move:"], (100, 101.5), FIX([7, 34, 44], [-1, 0, 22], [6.5, 31, 42], ln=8), [steps(["MIRRORS", "SHOULDER", "GO"], ["@+0.1", "@1+1.0", "@3"], 3)], gap=0.45),
   L("Mirrors. Then one look over your right shoulder.", ["Mirrors.", "Then one look", "+over your+", "+right shoulder.+"], (101.5, 104), None, [{"type": "wedge", "t0": "@+1.0", "t1": "@1e", "on": "you", "a0": 112, "a1": 165, "r": 7.5, "col": "g"}]),
   L("Let the cyclist pass.", ["Let the cyclist", "pass."], (104, 106.2), None, [{"type": "ring", "t0": "@", "t1": "@e", "on": "bike", "r": 1.9, "col": "y"}]),
   L("Now go.", ["+Now go.+"], (106.2, 110), TOP())],
  "Now. Let's try moving off again.", (110, 112), (0.3, 2.2))

# 3. Parked cars on your side, a van coming
R = ["Mirrors", "Signals", "Judgement"]
story("parked-cars-priority", "You squeezed past the parked cars. So why did you fail?",
  "Parked cars on your side of the road and a van coming the other way. Who goes first? If the obstruction is on your side, you give way.", TAGS + ["meetingtraffic"],
  {"type": "straight"},
  [you([[0, -1.6, 60], [4, -1.6, 24], [5.2, 0.5, 14], [7.8, 0.5, -4], [9, -1.6, -12], [13, -1.6, -44], [99, -1.6, 66], [100, -1.6, 56], [103.4, -1.6, 24], [104.4, -1.6, 20.5], [108.4, -1.6, 20.5], [109.8, 0.5, 12], [112.4, 0.5, -4], [113.6, -1.6, -12], [117, -1.6, -36]]),
   dict(id="van", kind="van", col="f2f2f2", path=[[0, 1.7, -80], [5.5, 1.7, -22], [7.2, 2.4, -12], [8.6, 2.4, -10], [9.5, 2.4, -10], [13, 1.7, 12], [98.9, 1.7, -71], [100, 1.7, -60], [107.8, 1.7, 22], [112, 1.7, 66], [118, 1.7, 120]]),
   car("p1", "27304f", [[0, -2.5, 10], [1, -2.5, 10]]), car("p2", "c9473c", [[0, -2.5, 4], [1, -2.5, 4]]), car("p3", "e2b93b", [[0, -2.5, -2], [1, -2.5, -2]])],
  [L("You're on your driving test.", ["You're on your", "*DRIVING TEST.*"], (0.3, 1.6), POV),
   L("Parked cars on your side.", ["Parked cars", "on your side."], (1.6, 3.0)),
   L("A van coming the other way.", ["A van coming", "the other way."], (3.0, 4.2)),
   L("You're closer. So you go for it.", ["You're closer.", "So you go for it."], (4.2, 7.4), TOP(dz=-4)),
   L("Squeezed through. No harm done, right?", ["Squeezed through.", "*No harm done, right?*"], (7.4, 10)),
   pen(R, (10, 10.8)), L("Wait. What was wrong with that?", ["*Wait...*", "What was wrong", "!with that?!"], (10.8, 11.2)),
   rewind((11.2, 3.9), FIX([10, 46, 34], [0, 0, 6])),
   L("Whose side are the parked cars on?", ["Whose side", "are the parked cars on?"], (3.9, 4.0), FIX([10, 44, 32], [0, 0, 5], [9, 40, 29], ln=7), [{"type": "ring", "t0": "@+0.2", "t1": "@1e", "at": [-2.5, 4], "r": 8.6, "col": "y"}], gap=0.4),
   L("Yours. So the van has priority.", ["*Yours.*", "So the van", "+has priority.+"], (4.0, 4.2), None, [{"type": "pill", "t0": "@", "t1": "@e", "text": "YOUR SIDE", "col": "y", "at": [-2.5, 0, 4], "dx": -20, "dy": 150}, {"type": "pill", "t0": "@+0.7", "t1": "@e", "text": "PRIORITY", "col": "g", "on": "van", "dx": 20, "dy": -80}, {"type": "ring", "t0": "@+0.7", "t1": "@e", "on": "van", "r": 4, "col": "g"}]),
   L("You pulled out anyway. And the van had to brake.", ["You pulled out", "anyway.", "And the van", "!had to brake.!"], (4.2, 8.4), FIX([9, 38, 8], [0.5, 0, -9], [8, 35, 5]), [{"type": "pill", "t0": "@+1.7", "t1": "@e+0.2", "text": "VAN BRAKES", "col": "r", "on": "van", "dx": 40, "dy": -90}]),
   fault("Make someone slow down or stop for you, and that's a serious fault.", ["Make someone", "slow down or stop", "for you...", "!that's a serious fault.!"], R, (8.4, 8.6)),
   L("So hold back. And leave room to see past.", ["So hold back.", "And leave room", "+to see past.+"], (100, 104.6), FIX([10, 46, 38], [0, 0, 10], [9.5, 42, 35], fov=46, ln=9), [steps(["HOLD BACK", "GIVE WAY", "GO"], ["@+0.1", "@1", "@2+0.7"], 2)], gap=0.45),
   L("Let the van through.", ["Let the van", "through."], (104.6, 108.4)),
   L("Road clear? Now go.", ["Road clear?", "+Now go.+"], (108.4, 112.6), TOP(dz=-3))],
  "Now. Let's try that road again.", (112.6, 114.2), (0.3, 2.4))

# 4. Turning left across someone waiting to cross
R = ["Mirrors", "Signals", "Awareness"]
story("pedestrian-side-road", "They weren't even in the road. So why did the examiner mark it?",
  "Turning into a side road? Since 2022 the Highway Code says give way to people waiting to cross it, not only people already crossing.", TAGS + ["highwaycode"],
  {"type": "tjunction", "stop": False, "wall": False},
  [you([[0, 40, 2], [4, 12, 2], [5.4, 4.6, 2.2], [6.8, 1.8, 5.4], [8, 1.6, 12], [12, 1.6, 38], [99, 41, 2], [100, 34, 2], [104, 9, 2], [105, 6.2, 2], [109.6, 6.2, 2], [111, 1.9, 5.4], [112.2, 1.6, 12], [116, 1.6, 34]]),
   dict(id="ped", kind="ped", col="e2b93b", h=90, path=[[0, 4.4, 5.7], [8.6, 4.4, 5.7], [13, -4.6, 5.7], [14, -6, 5.6], [99, 4.4, 5.7], [104.8, 4.4, 5.7], [109.2, -4.4, 5.7], [112, -9, 5.6], [116, -16, 5.6]]),
   car("cross", "c9473c", [[0, -60, -2], [9, 40, -2], [98, 60, -2], [99, -70, -2], [108, 40, -2]]), car("parked", "27304f", [[0, -2.45, 30], [1, -2.45, 30]])],
  [L("You're on your driving test.", ["You're on your", "*DRIVING TEST.*"], (0.3, 1.4), POV),
   L("Next left, please.", ["\"Next left,", "please.\""], (1.4, 2.6)),
   L("Mirror. Signal. Slow down.", ["Mirror.", "Signal.", "Slow down."], (2.6, 4.2)),
   L("Someone's at the corner. But they haven't stepped out.", ["Someone's", "at the corner.", "But they haven't", "stepped out."], (4.2, 5.3)),
   L("So you turn in. Easy, right?", ["So you turn in.", "*Easy, right?*"], (5.3, 8.4), TOP(dz=2)),
   pen(R, (8.4, 9.2)), L("Wait. They weren't even in the road.", ["*Wait...*", "They weren't even", "!in the road.!"], (9.2, 9.6)),
   rewind((9.6, 4.6), FIX([12, 44, 36], [3, 0, 5])),
   L("See them? Waiting to cross.", ["See them?", "*Waiting to cross.*"], (4.6, 4.7), FIX([9, 26, 24], [3.5, 0, 5], [8, 23, 22], ln=8), [{"type": "ring", "t0": "@+0.1", "t1": "@2e", "on": "ped", "r": 1.5, "col": "y", "y": 0.2}, {"type": "pill", "t0": "@+0.1", "t1": "@e", "n": "01", "text": "WAITING", "col": "y", "on": "ped", "dx": 110, "dy": -70}], gap=0.4),
   L("Since twenty twenty-two, the Highway Code is clear.", ["Since 2022,", "the Highway Code", "is clear."], (4.7, 4.8), None, [{"type": "pill", "t0": "@", "t1": "@1e", "text": "HIGHWAY CODE · RULE H2", "col": "w", "screen": [360, 1050]}]),
   L("Turning into a road? Give way to people waiting to cross it.", ["Turning into a road?", "+Give way+", "to people waiting", "to cross it."], (4.8, 5.0), None, [{"type": "arrow", "t0": "@+0.9", "t1": "@e", "from": [3.6, 5.7], "to": [-4.2, 5.7], "col": "g"}]),
   L("You drove straight across their path.", ["You drove", "straight across", "!their path.!"], (5.0, 7.6), TOP(close=True, dz=1)),
   fault("On your test, that can be a serious fault.", ["On your test...", "that can be", "!a serious fault.!"], R, (7.6, 7.8), "FAULT MARKED"),
   L("So slow down early. And look into the road.", ["So slow down early.", "And look", "+into the road.+"], (100.5, 104.6), FIX([11, 40, 32], [3.5, 0, 4], [10, 36, 29], fov=46, ln=9), [steps(["LOOK IN", "GIVE WAY", "TURN"], ["@+0.1", "@1", "@2"], 2)], gap=0.45),
   L("Someone waiting? Let them cross.", ["Someone waiting?", "+Let them cross.+"], (104.6, 109.6)),
   L("Then turn.", ["+Then turn.+"], (109.6, 113), TOP(dz=2))],
  "Now. Let's try that left turn again.", (113, 114.5), (0.3, 2.2))

# 5. Zebra crossing with someone waiting
R = ["Mirrors", "Speed", "Crossings"]
story("zebra-kerb", "Nobody was on the crossing. So why did you fail?",
  "Someone standing at a zebra crossing is your cue to slow down and stop. Give way to people waiting to cross, not only people already on it.", TAGS + ["zebracrossing"],
  {"type": "straight", "zebra": 0},
  [you([[0, -1.6, 60], [12, -1.6, -24], [99, -1.6, 57], [100, -1.6, 50], [104, -1.6, 22], [106, -1.6, 6.4], [111.2, -1.6, 6.4], [113, -1.6, -2], [116, -1.6, -24]]),
   dict(id="ped", kind="ped", col="c9473c", h=-90, path=[[0, -4.3, 0], [9.6, -4.3, 0], [14, 4.3, 0], [99, -4.3, 0], [106.4, -4.3, 0], [110.6, 4.3, 0], [113, 4.6, -5], [118, 4.6, -16]]),
   car("p1", "27304f", [[0, 2.5, 34], [1, 2.5, 34]], h=180)],
  [L("You're on your driving test.", ["You're on your", "*DRIVING TEST.*"], (0.3, 1.6), POV),
   L("Zebra crossing ahead.", ["Zebra crossing", "ahead."], (1.6, 3.0)),
   L("Someone's standing at the kerb.", ["Someone's standing", "at the kerb."], (3.0, 4.6)),
   L("They're not crossing. So you keep going.", ["They're not crossing.", "So you keep going."], (4.6, 8.2)),
   L("Nobody stepped out. All good, right?", ["Nobody stepped out.", "*All good, right?*"], (8.2, 10.2), TOP()),
   pen(R, (10.2, 11)), L("Wait. Nobody was on the crossing.", ["*Wait...*", "Nobody was", "!on the crossing.!"], (11, 11.4)),
   rewind((11.4, 6.4), FIX([10, 44, 30], [0, 0, 6])),
   L("See them? Waiting at the kerb.", ["See them?", "*Waiting at the kerb.*"], (6.4, 6.5), FIX([7, 24, 18], [-2, 0, 2], [6, 21, 16], ln=8), [{"type": "ring", "t0": "@+0.1", "t1": "@2e", "on": "ped", "r": 1.5, "col": "y", "y": 0.2}, {"type": "pill", "t0": "@+0.1", "t1": "@e", "n": "01", "text": "WAITING", "col": "y", "on": "ped", "dx": 60, "dy": -90}], gap=0.4),
   L("At a zebra crossing, that's your cue.", ["At a zebra crossing...", "*that's your cue.*"], (6.5, 6.6)),
   L("Give way to people waiting to cross. Not only people already on it.", ["+Give way+", "to people waiting.", "Not only people", "already on it."], (6.6, 6.8), None, [{"type": "arrow", "t0": "@+0.3", "t1": "@e", "from": [-3.6, 0], "to": [4, 0], "col": "g"}]),
   L("You drove straight past.", ["You drove", "!straight past.!"], (6.8, 9.6), TOP(close=True, dz=-2)),
   fault("On your test, that can be a serious fault.", ["On your test...", "that can be", "!a serious fault.!"], R, (9.6, 9.8), "FAULT MARKED"),
   L("So spot the crossing early. Mirror. Ease off.", ["So spot the", "crossing early.", "Mirror.", "+Ease off.+"], (100.4, 104.6), FIX([10, 42, 34], [0, 0, 8], [9, 38, 31], fov=46, ln=9), [steps(["MIRROR", "STOP", "GO"], ["@+1.4", "@1", "@2+1.0"], 2)], gap=0.45),
   L("Someone waiting? Stop at the line.", ["Someone waiting?", "+Stop at the line.+"], (104.6, 107.2)),
   L("Let them cross. Then go.", ["Let them cross.", "+Then go.+"], (107.2, 113.4))],
  "Now. Let's try that crossing again.", (113.4, 115), (0.3, 2.4))

# 6. Speeding up for an amber light
R = ["Mirrors", "Steering", "Traffic lights"]
story("amber-rush", "It wasn't even red. So why did the examiner pick up the pen?",
  "Amber doesn't mean hurry. It means stop, unless you've already crossed the line or you're too close to stop safely.", TAGS + ["trafficlights"],
  {"type": "straight", "lights": {"z": 0, "phases": [[0, "g"], [5.2, "a"], [8.2, "r"], [99, "g"], [105.2, "a"], [108.2, "r"], [110.2, "ra"], [111.2, "g"]]}},
  [you([[0, -1.6, 62], [5.2, -1.6, 26], [8, -1.6, -4], [12, -1.6, -46], [99, -1.6, 69], [100, -1.6, 62], [105.2, -1.6, 26], [107.6, -1.6, 4.1], [111.4, -1.6, 4.1], [114.5, -1.6, -18], [118, -1.6, -50]]),
   car("p1", "27304f", [[0, 2.5, 44], [1, 2.5, 44]], h=180)],
  [L("You're on your driving test.", ["You're on your", "*DRIVING TEST.*"], (0.3, 1.6), POV),
   L("Green light ahead. Nice and steady.", ["Green light ahead.", "Nice and steady."], (1.6, 3.8)),
   L("Then it changes. Amber.", ["Then it changes.", "*Amber.*"], (3.8, 5.7)),
   L("You're so close. So you put your foot down.", ["You're so close.", "So you put", "your foot down."], (5.7, 7.6)),
   L("Made it. Just in time, right?", ["Made it.", "*Just in time, right?*"], (7.6, 10), TOP(dz=-2)),
   pen(R, (10, 10.8)), L("Wait. It wasn't even red.", ["*Wait...*", "It wasn't", "!even red.!"], (10.8, 11.2)),
   rewind((11.2, 5.25), FIX([10, 46, 40], [0, 0, 14])),
   L("Here's where the light changed.", ["Here's where", "the light changed."], (5.25, 5.3), FIX([9, 54, 46], [-0.5, 0, 15], [8.5, 50, 43], fov=46, ln=10), [{"type": "ring", "t0": "@+0.1", "t1": "@3e", "on": "you", "r": 3.6, "col": "y"}, {"type": "pill", "t0": "@+0.1", "t1": "@3e", "text": "AMBER", "col": "y", "at": [-4.15, 4.2, 1], "dx": -110, "dy": 10}], gap=0.4),
   L("Look how much road you had.", ["Look how much", "road you had."], (5.3, 5.35), None, [{"type": "arrow", "t0": "@+0.1", "t1": "@2e", "from": [-1.6, 21.5], "to": [-1.6, 2.4], "col": "g"}, {"type": "pill", "t0": "@+0.5", "t1": "@2e", "text": "ROOM TO STOP", "col": "g", "at": [-1.6, 0, 12], "dx": 170, "dy": 0}]),
   L("Amber doesn't mean hurry. It means stop.", ["Amber doesn't", "mean hurry.", "It means", "!STOP.!"], (5.35, 5.4)),
   L("Unless you've crossed the line. Or you're too close to stop safely.", ["Unless you've", "crossed the line.", "Or you're too close", "to stop safely."], (5.4, 5.5)),
   L("You sped up instead.", ["You", "!sped up!", "instead."], (5.5, 8.0), TOP(close=True, dz=-3), [{"type": "mph", "t0": "@", "t1": "@e+0.2", "on": "you", "col": "r", "dx": 150, "dy": 0}]),
   fault("And that can fail your test.", ["And that", "can fail", "!your test.!"], R, (8.0, 8.2), "FAULT MARKED"),
   L("So on the approach, ask yourself: if it changes now, can I stop?", ["So on the approach,", "ask yourself:", "*If it changes now...*", "*can I stop?*"], (100, 105.2), FIX([10, 46, 44], [0, 0, 16], [9.5, 42, 40], fov=46, ln=12), [steps(["PLAN", "BRAKE", "WAIT"], ["@+0.1", "@1", "@2"], 2)], gap=0.45),
   L("Amber. Mirror. Brake smoothly.", ["Amber.", "Mirror.", "+Brake smoothly.+"], (105.2, 107.6)),
   L("Stop at the line. And wait for green.", ["Stop at the line.", "And wait", "+for green.+"], (107.6, 111.3)),
   L("Now go.", ["+Now go.+"], (111.3, 114.4), TOP(dz=-3))],
  "Now. Let's try those lights again.", (114.4, 116), (0.3, 2.4))

# 7. Driving too slowly on a clear road
R = ["Mirrors", "Steering", "Progress"]
story("too-slow", "You drove slowly to be safe. So why did you fail?",
  "Thirty is a limit, not a target. But crawling along a clear road holds everyone up, and examiners mark it as not making progress.", TAGS + ["speedlimit"],
  {"type": "straight", "limit": {"z": 30, "n": 30}},
  [you([[0, -1.6, 70], [14, -1.6, -36.4], [99, -1.6, 82.5], [100, -1.6, 70], [110, -1.6, -55], [114, -1.6, -105]]),
   car("f1", "27304f", [[0, -1.6, 108], [4.5, -1.6, 50], [6, -1.6, 32.4], [14, -1.6, -28.4], [99, -1.6, 108.5], [100, -1.6, 96], [110, -1.6, -29], [114, -1.6, -79]]),
   car("f2", "c9473c", [[0, -1.6, 128], [8.5, -1.6, 21.5], [14, -1.6, -20.3], [99, -1.6, 134.5], [100, -1.6, 122], [110, -1.6, -3], [114, -1.6, -53]])],
  [L("You're on your driving test.", ["You're on your", "*DRIVING TEST.*"], (0.3, 1.6), POV),
   L("Clear road. Thirty limit.", ["Clear road.", "Thirty limit."], (1.6, 3.2)),
   L("You hold it at seventeen. Just to be safe.", ["You hold it", "at seventeen.", "Just to be safe."], (3.2, 5.6)),
   L("Slow is safe. And safe is a pass, right?", ["Slow is safe.", "And safe is", "*a pass, right?*"], (5.6, 7.6)),
   pen(R, (7.6, 8.4)), L("Wait. Since when is careful a fault?", ["*Wait...*", "Since when is", "!careful a fault?!"], (8.4, 8.8)),
   rewind((8.8, 3.0), TOP(wide=True, dz=6)),
   L("The limit here? Thirty.", ["The limit here?", "*Thirty.*"], (3.0, 3.1), FIX([2, 7.5, 46], [-3.6, 2.9, 30], [1.5, 7, 44], ln=5), [{"type": "ring", "t0": "@+0.1", "t1": "@e", "at": [-4.2, 30.12], "up": 3.3, "r": 1.3, "col": "y"}, {"type": "pill", "t0": "@+0.1", "t1": "@e", "n": "01", "text": "30 LIMIT", "col": "y", "at": [-4.2, 3.3, 30], "dx": 170, "dy": -80}], gap=0.4),
   L("The road? Dry. Clear. Wide open.", ["The road?", "Dry. Clear.", "Wide open."], (3.1, 4.2), TOP(dz=-14), [{"type": "pill", "t0": "@+0.4", "t1": "@e", "n": "02", "text": "CLEAR ROAD", "col": "g", "screen": [360, 560]}, {"type": "arrow", "t0": "@+0.4", "t1": "@e", "from": [-1.6, 30], "to": [-1.6, 8], "col": "g"}]),
   L("Your speed? Seventeen.", ["Your speed?", "!Seventeen.!"], (4.2, 5.4), TOP(close=True, dz=-1), [{"type": "mph", "t0": "@", "t1": "@e+0.2", "on": "you", "col": "r", "dx": 150, "dy": 0}]),
   L("And look behind you.", ["And look", "!behind you.!"], (8.6, 10.4), TOP(wide=True, dz=9), [{"type": "ring", "t0": "@+0.2", "t1": "@e+0.2", "on": "f1", "r": 3.4, "col": "r"}, {"type": "ring", "t0": "@+0.5", "t1": "@e+0.2", "on": "f2", "r": 3.4, "col": "r"}, {"type": "pill", "t0": "@+0.5", "t1": "@e+0.2", "text": "QUEUE BUILDING", "col": "r", "on": "f2", "dx": 170, "dy": 30}]),
   fault("That's called not making progress. And yes, it can fail your test.", ["That's called", "!not making progress.!", "And yes,", "it can fail", "your test."], R, (10.4, 10.6), "FAULT MARKED"),
   L("Thirty is a limit. Not a target.", ["Thirty is a limit.", "Not a target."], (100, 102.5), TOP(dz=2), [steps(["MIRRORS", "SPEED UP", "KEEP GAP"], ["@+0.1", "@1+0.3", "@2+1.6"], 2), {"type": "mph", "t0": "@1", "t1": "@2e", "on": "you", "col": "g", "dx": 150, "dy": 0}], gap=0.45),
   L("But when it's safe, drive at a speed that fits the road.", ["But when it's safe...", "drive at a speed", "+that fits the road.+"], (102.5, 105.5)),
   L("Mirrors. Smoothly up to speed. And keep your gap.", ["Mirrors.", "Smoothly up to speed.", "+And keep your gap.+"], (105.5, 108.5))],
  "Now. Let's try that road again.", (108.5, 110), (0.3, 2.2))
# titles, captions and hashtags for upload.js
D = os.path.dirname(os.path.abspath(__file__)); man = []
for f in sorted(os.listdir(os.path.join(D, "stories"))):
    j = json.load(open(os.path.join(D, "stories", f))); man.append(dict(slug=j["slug"], title=j["title"], caption=j["caption"] + "\n\nDriving lessons across Greater Manchester: drivesq.co.uk", hashtags=" ".join("#" + t for t in j["tags"])))
json.dump(man, open(os.path.join(D, "story-manifest.json"), "w"), indent=1)
print("wrote", len(os.listdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), "stories"))), "stories")
