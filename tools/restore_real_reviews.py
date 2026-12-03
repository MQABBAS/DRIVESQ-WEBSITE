#!/usr/bin/env python3
"""Restores the six real Google reviews (copied from index.html) wherever a page shows one of those learners with changed words,
e.g. "instructor knew every test route in Levenshulme" where the real review says "knew every test route".
Only blocks whose NAME is one of the six real reviewers are touched; their text and the area they live in are put back exactly as written on the homepage.
Reviews under any other name are never changed (they cannot be checked here). Safe to re-run."""
import glob, html, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
home = open("index.html", encoding="utf-8").read(); i = home.index('id="reviews"')
REAL = {}
for m in re.finditer(r'<div class="rv-name">([^<]+)</div><div class="rv-area">(?:<i[^>]*></i>)?([^<]+)</div><p class="rv-text">([^<]+)</p>', home[i:i + 14000]):
    REAL[html.unescape(m.group(1)).strip()] = (m.group(2).strip(), m.group(3).strip())   # raw (as written in the page), not unescaped
assert len(REAL) == 6, REAL.keys()
BLOCK = re.compile(r'(<div class="rv-name">)([^<]*)(</div>\s*<div class="rv-area">)((?:📍\s*)?(?:<i[^>]*></i>\s*)?)([^<]*)(</div>\s*<p class="rv-text">)([^<]*)(</p>)')
dry = "--dry" in sys.argv
files = changed = blocks = 0
for f in sorted(glob.glob("*.html")):
    s = open(f, encoding="utf-8", errors="surrogateescape").read()
    if "rv-text" not in s: continue
    n = 0
    def fix(m):
        global n
        name = html.unescape(m.group(2)).strip()
        if name not in REAL: return m.group(0)
        area, text = REAL[name]
        if m.group(5).strip() == area and m.group(7).strip() == text: return m.group(0)
        n += 1
        return m.group(1) + m.group(2) + m.group(3) + m.group(4) + area + m.group(6) + text + m.group(8)
    out = BLOCK.sub(fix, s)
    files += 1
    if n:
        changed += 1; blocks += n
        if not dry: open(f, "w", encoding="utf-8", errors="surrogateescape").write(out)
print(("DRY RUN: " if dry else "") + f"{blocks} review blocks restored on {changed} pages ({files} pages with reviews checked)")
