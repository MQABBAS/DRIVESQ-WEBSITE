#!/usr/bin/env python3
"""Shared rendering for the OS Open Roads measurements (built by build_gm_roads.py and build_birmingham_roads.py):
the 'What you'll meet on the road' table and the advice that follows from a place's own numbers."""
import re
from generate_birmingham_base import e, sec, table


def miles(d): return f"{d:g} mile" + ("" if d == 1 else "s")
def mj_name(x): return re.sub(r"^(\S+) J", r"\1 junction ", x)


def road_advice(r, n):
    """plain advice that follows from the numbers, so no two places read the same"""
    out = []
    if r["roundabouts"] == 0 and r["mini"] == 0: out.append(f"There is no roundabout within a mile of {e(n)}, so roundabout lessons mean a short drive out. Ask your instructor to plan it in early.")
    elif r["roundabouts"] == 0: out.append(f"There are {r['mini']} small roundabouts within a mile but no full-size one, so larger roundabouts are practised a short drive away.")
    elif r["roundabouts"] >= 5: out.append(f"With {r['roundabouts']} full-size roundabouts within a mile, lane choice and signalling on roundabouts can be practised close to home.")
    if r["dual"] < 0.3: out.append("There is almost no dual carriageway nearby, so joining and leaving faster roads is practised further out.")
    elif r["dual"] >= 3: out.append(f"{r['dual']:g} miles of dual carriageway within a mile gives plenty of practice at lane changes and higher speeds.")
    if r["ends"] >= 300: out.append(f"{r['ends']} dead-end roads nearby give quiet places for a first lesson, turning in the road and parking.")
    elif r["ends"] < 150: out.append("Fewer quiet dead-end roads than most places, so early lessons may start on a nearby estate.")
    if r["mj"] and r["mj"][0][0] <= 1.5: out.append(f"{mj_name(r['mj'][0][1])} is {miles(r['mj'][0][0])} away. Learners can drive on motorways only with an approved instructor in a dual-control car.")
    return out


def road_rows(r):
    rows = [("Full-size roundabouts", str(r["roundabouts"]), ("On " + e("; ".join(r["rb_on"][:4]))) if r["rb_on"] else ("None within a mile" if not r["roundabouts"] else "")),
            ("Small roundabouts (mostly mini)", str(r["mini"]), ""),
            ("Dual carriageway", f"{r['dual']:g} mi", ""),
            ("A roads", f"{r['a']:g} mi", e(", ".join(f"{x} ({m:g} mi)" for x, m in r["numbered"] if x[0] == "A")[:160])),
            ("B roads", f"{r['b']:g} mi", e(", ".join(f"{x} ({m:g} mi)" for x, m in r["numbered"] if x[0] == "B")[:160])),
            ("Slip roads", str(r["slips"]), "Joining and leaving faster roads"),
            ("Dead-end roads", str(r["ends"]), "Quiet places for first lessons and manoeuvres"),
            ("Junctions", f"{r['junctions']:,}", "Every point where roads meet"),
            ("All roads", f"{r['total']:g} mi", f"{r['local']:g} miles of it are local streets")]
    if r["mway"]: rows.insert(3, ("Motorway", f"{r['mway']:g} mi", "Learners may drive on it only with an approved instructor in a dual-control car"))
    if r["mj"]: rows.append(("Nearest motorway junctions", "", e("; ".join(f"{mj_name(x)} ({miles(d)})" for d, x in r["mj"]))))
    if r["tunnel"]: rows.append(("Road tunnel", "Yes", "At least one road within a mile runs through a tunnel"))
    return rows


def road_sec(r, n, P, region, compare, alt=False, prep="in"):
    """r: this place's numbers; P: every place measured in the region (for the comparison line); compare: file of the comparison page"""
    if not r: return None
    more = lambda f: sum(1 for v in P if v[f] > r[f])
    adv = road_advice(r, n)
    return sec("onroad", "Measured", f"What you'll meet on the road {prep} {e(n)}", "Counted within one mile, from Ordnance Survey road data.",
               table(["Within 1 mile", "How much", "Detail"], road_rows(r), f"Source: OS Open Roads. Of the {len(P)} {region} places we measured, {more('roundabouts')} have more full-size roundabouts within a mile than {e(n)} and {more('dual')} have more dual carriageway. "
                     f'<a href="{compare}">Compare every place</a>.') + ("<ul>" + "".join(f"<li>{a}</li>" for a in adv) + "</ul>" if adv else ""), alt)
