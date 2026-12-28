# ---- inline colours written for the dark theme -> readable on white (main content only) ----
import re as _re
_TXT = {'#fff': '#15151a', '#ffffff': '#15151a', '#f0f0f0': '#15151a', '#eee': '#15151a', '#ddd': '#33333b', '#ccc': '#4a4a55', '#bbb': '#5d5d66', '#aaa': '#5d5d66',
        '#999': '#5d5d66', '#888': '#5d5d66', '#777': '#5d5d66', '#666': '#5d5d66', '#555': '#5d5d66', '#444': '#5d5d66', '#93c5fd': '#1d4ed8', '#fca5a5': '#b91c1c',
        '#c084fc': '#7e22ce', '#f9a825': '#b45309', '#f5c518': '#a16207', 'var(--gold)': '#a16207', 'var(--txt)': '#15151a', '#3b82f6': '#1d4ed8', '#14b8a6': '#0f766e',
        '#a855f7': '#7e22ce', 'var(--green)': '#15803d', '#25d366': '#15803d', '#ff6b6b': '#D10A11', '#8a8a8a': '#5d5d66'}
_DARKBG = _re.compile(r'background(?:-color)?:\s*(#111\b|#111111|#0e0e12|#0b0b0b|#080808|#000\b|var\(--dk\d?\)|var\(--blk\))', _re.I)
_COLBG = _re.compile(r'background(?:-color)?:\s*(var\(--red\)|var\(--green\)|#d10a11|#0062a3|#16a34a|#25d366|linear-gradient\([^;]*#d10a11|#[0-9a-f]{6}\b(?<!#ffffff)|#[0-9a-f]{3}\b(?<!#fff))', _re.I)
_n = [0]
def _fix(m):
    st = m.group(1); low = st.lower()
    if 'max-height:75vh' in low: return m.group(0)                      # the video player stays black
    if _DARKBG.search(st):
        st = _DARKBG.sub('background:#f6f6f8', st)
        st = _re.sub(r'border(-top|-bottom|-left|-right)?:\s*1px solid (#2a2a2a|#252530|#333|rgba\(255,\s*255,\s*255,[^)]*\))', lambda b: 'border%s:1px solid #e7e7ec' % (b.group(1) or ''), st)
    elif _COLBG.search(st):
        return m.group(0)                                               # coloured chip or button: its text colour is right already
    def col(c):
        v = c.group(2).strip(); k = v.lower()
        if k in _TXT: _n[0] += 1; return c.group(1) + _TXT[k]
        return c.group(0)
    st = _re.sub(r'((?<![-\w])color:\s*)([^;"]+)', col, st)
    st = _re.sub(r'rgba\(255,\s*255,\s*255,\s*\.0\d+\)', 'rgba(20,20,40,.035)', st)
    st = _re.sub(r'(border[^:;]*:\s*[^;]*?)rgba\(255,\s*255,\s*255,\s*[.\d]+\)', r'\1#e7e7ec', st)
    st = _re.sub(r'(border[^:;]*:\s*1px solid )(#2a2a2a|#252530|#222|#333)\b', r'\1#e7e7ec', st)
    st = _re.sub(r'box-shadow:0 12px 40px rgba\(0,0,0,\.6\)', 'box-shadow:0 18px 44px -18px rgba(20,20,40,.3)', st)
    return 'style="' + st + '"'
for _sid in ['student-portal', 'app', None]:
    if _sid:
        _ma, _mb = section(_sid)
        if s.index('<main') < _ma < s.index('</main>'): continue
    else:
        _ma = s.index('<main'); _mb = s.index('</main>')
    s = s[:_ma] + _re.sub(r'style="([^"]*)"', _fix, s[_ma:_mb]) + s[_mb:]
assert _n[0] > 60, _n[0]
print('inline colours rewritten:', _n[0])
