#!/usr/bin/env python3
"""Builds the new DriveSQ homepage from the saved original (index.before.html).
Run from the repo root:  python3 <scratchpad>/home/build_home.py
Every transformation asserts that the text it expects is present, so a silent miss is impossible."""
import re, sys, os, html
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'index.before.html')
OUT = 'index.html'
s = open(SRC, encoding='utf-8').read()

def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, 'expected %d of %r, found %d' % (count, old[:70], n)
    s = s.replace(old, new)

def cut(start, end, incl_end=True):
    """remove from the first `start` to the next `end` after it; return the removed text"""
    global s
    a = s.index(start); b = s.index(end, a) + (len(end) if incl_end else 0)
    out = s[a:b]; s = s[:a] + s[b:]
    return out

def section(sid):
    """return (start, end) of <section id=sid> ... matching </section>"""
    m = re.search(r'<section\b[^>]*\bid="%s"' % re.escape(sid), s)
    assert m, sid
    depth = 0
    for t in re.finditer(r'<section\b|</section>', s[m.start():]):
        depth += 1 if t.group()[1] != '/' else -1
        if depth == 0:
            return m.start(), m.start() + t.end()
    raise AssertionError(sid)

def take(sid):
    global s
    a, b = section(sid)
    out = s[a:b]; s = s[:a] + s[b:]
    return out

exec(open(os.path.join(HERE, 'parts_wizard.py'), encoding='utf-8').read())
exec(open(os.path.join(HERE, 'parts_layout.py'), encoding='utf-8').read())
exec(open(os.path.join(HERE, 'parts_text.py'), encoding='utf-8').read())
exec(open(os.path.join(HERE, 'parts_seo.py'), encoding='utf-8').read())
exec(open(os.path.join(HERE, 'parts_app.py'), encoding='utf-8').read())
exec(open(os.path.join(HERE, 'parts_unique.py'), encoding='utf-8').read())
exec(open(os.path.join(HERE, 'parts_inline.py'), encoding='utf-8').read())
exec(open(os.path.join(HERE, 'parts_steady.py'), encoding='utf-8').read())

css = open(os.path.join(HERE, 'white.css'), encoding='utf-8').read()
js = open(os.path.join(HERE, 'home.js'), encoding='utf-8').read()
rep('</head>', '<style id="dsq-white">\n' + css + '\n</style>\n</head>')
a = s.rindex('</body>')
s = s[:a] + '<script id="dsq-home">\n' + js + '\n</script>\n' + s[a:]

# Intensive course prices (owner's price list): the same rules the rest of the site uses.
import sys
sys.path.insert(0, os.path.join(HERE, '..'))
import intensive_prices
s, _n = intensive_prices.apply(s, 'index.html')

open(OUT, 'w', encoding='utf-8').write(s)
print('wrote', OUT, len(s), 'bytes')
