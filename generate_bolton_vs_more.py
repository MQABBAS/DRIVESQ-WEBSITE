#!/usr/bin/env python3
"""DriveSQ - four more 'Bolton vs <centre>' pages (Chadderton, Sale, West Didsbury, Bredbury) from the same DVSA data and template as the six in
generate_bolton_topics.py. Run: python3 generate_bolton_vs_more.py"""
import importlib.util, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
_s = importlib.util.spec_from_file_location("tp", os.path.join(HERE, "generate_bolton_topics.py"))
T = importlib.util.module_from_spec(_s); _s.loader.exec_module(T)
_m = importlib.util.spec_from_file_location("mo", os.path.join(HERE, "generate_bolton_more.py"))
M = importlib.util.module_from_spec(_m); _m.loader.exec_module(M)
EXTRA = ["chadderton", "sale", "west-didsbury", "bredbury"]
for k in EXTRA: T.F_VS[k] = f"bolton-vs-{k}-driving-test.html"


def main():
    out = dict(T.vs_page(k) for k in EXTRA)
    for f, h in out.items(): open(os.path.join(HERE, f), "w", encoding="utf-8").write(h)
    sm = os.path.join(HERE, "sitemap-1.xml"); x = open(sm, encoding="utf-8").read()
    for f in out:
        loc = f"<loc>{T.L.SITE}/{f}</loc>"
        x = re.sub(re.escape(loc) + r"<lastmod>[^<]*</lastmod>", loc + f"<lastmod>{M.TODAY}</lastmod>", x) if loc in x else x.replace("</urlset>", f"  <url>{loc}<lastmod>{M.TODAY}</lastmod></url>\n</urlset>")
    open(sm, "w", encoding="utf-8").write(x)
    # link them from the hub table page and the vs siblings via the Bolton-vs chips
    names = {f: f"Bolton vs {T.SHORT[k]}" for k, f in zip(EXTRA, out)}
    hub = os.path.join(HERE, T.F_HUB); h = open(hub, encoding="utf-8").read()
    add = "".join(f'<a href="{f}">{t}</a> · ' for f, t in names.items()) if "More comparisons:" not in h else ""  # the chips already link them, so test for the line itself
    if add: h = h.replace("<p><a href=\"bolton-area-driving-test-centres-compared.html\">", f'<p>More comparisons: {add.rstrip(" · ")}</p><p><a href="bolton-area-driving-test-centres-compared.html">', 1); open(hub, "w", encoding="utf-8").write(h)
    print("wrote", len(out), "pages; hub linked", bool(add))


if __name__ == "__main__":
    main()
