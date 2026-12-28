# ---- layout: new hero with the booking in it, sections in the new order, long lists folded ----
def take_div(marker):
    """remove a balanced <div ...> that starts at `marker`; return it"""
    global s
    a = s.index(marker); depth = 0
    for t in re.finditer(r'<div\b|</div>', s[a:]):
        depth += 1 if t.group()[1] != '/' else -1
        if depth == 0:
            b = a + t.end(); out = s[a:b]; s = s[:a] + s[b:]; return out
    raise AssertionError(marker)

# the intro script hid the hero text until the old car animation ended: keep only the "js is on" flag
intro_a = s.index('<script>/* DSQX intro:'); intro_b = s.index('</script>', intro_a) + 9
s = s[:intro_a] + '<script>document.documentElement.classList.add("dsqx-js");</script>' + s[intro_b:]

# the old "#book" anchor moves onto the hero's booking column; its settle script is kept
rep('<div id="book" aria-hidden="true" style="position:relative;top:-80px;height:0"></div>\n', '')
bk_a = s.index('<script>(function(){\n  /* "#book" (used by links on other pages)'); bk_b = s.index('</script>', bk_a) + 9
BOOK_SCRIPT = s[bk_a:bk_b]; s = s[:bk_a] + s[bk_b:]
# hero
ha = s.index('<header id="home"'); hb = s.index('</header>', ha) + len('</header>')
old_hero = s[ha:hb]
fh_a = old_hero.index('<a class="dsqx-fh-pill"'); fh_b = old_hero.index('</a>', fh_a) + 4
FH_PILL = old_hero[fh_a:fh_b]
ticks_a = old_hero.index('<ul class="dsqx-hero-ticks">'); ticks_b = old_hero.index('</ul>', ticks_a) + 5
TICKS = old_hero[ticks_a:ticks_b]
WA_HERO = "https://wa.me/447352932003?text=Hi!%20I'd%20like%20to%20book%20a%20driving%20lesson%20with%20DriveSQ%20%F0%9F%9A%97"
assert WA_HERO in old_hero
APP_URL = 'https://apps.apple.com/gb/app/id6840467373'
HERO = '''<header id="home" class="hw-hero" aria-label="DriveSQ driving lessons in Manchester and Stockport">
  <div class="hw-hero__bg" aria-hidden="true"><i></i><i></i><i></i></div>
  <div class="container">
    <div class="row g-4 g-lg-5 align-items-start">
      <div class="col-lg-6 hw-hero__txt">
        <div class="hw-eyebrow hw-in" style="--d:0ms"><i class="bi bi-patch-check-fill"></i>DVSA-approved instructors · Est. 2025 · Greater Manchester</div>
        <h1 class="hw-h1 hw-in" style="--d:80ms">Driving lessons in <span class="hw-red">Manchester</span> and <span class="hw-red">Stockport</span></h1>
        <p class="hw-lead hw-in" style="--d:160ms">Manual or automatic at the same price — <b>£35/hr</b>. Door-to-door pick-up, a free app that tracks every skill, and replies in minutes.</p>
        <div class="type-row hw-in" style="--d:220ms"><span class="type-text" id="typeEl" aria-live="polite">Learn with DriveSQ</span><span class="cursor" aria-hidden="true"></span></div>
        ''' + TICKS.replace('<ul class="dsqx-hero-ticks">', '<ul class="dsqx-hero-ticks hw-in" style="--d:280ms">') + '''
        <a class="hw-rating hw-in" style="--d:340ms" href="#reviews" aria-label="5 out of 5 on Google from more than 220 reviews — read reviews"><span class="hw-stars" aria-hidden="true">★★★★★</span><span><b>5/5 on Google</b> · 220+ reviews</span><i class="bi bi-arrow-right-short"></i></a>
        <div class="hw-apps hw-in" style="--d:400ms">
          <a class="hw-store" href="''' + APP_URL + '''" target="_blank" rel="noopener" data-app-link="hero" aria-label="Download the DriveSQ app on the App Store"><i class="bi bi-apple"></i><span><small>Download on the</small><b>App Store</b></span></a>
          <a class="hw-store hw-store--alt" href="/portal.html" data-app-link="hero-web" aria-label="Open the DriveSQ Portal on any phone"><i class="bi bi-phone"></i><span><small>Any phone — no download</small><b>Open the Portal</b></span></a>
        </div>
        <div class="hw-in" style="--d:460ms">''' + FH_PILL + '''</div>
        <p class="hw-alt hw-in" style="--d:520ms">Prefer to chat? <a href="''' + WA_HERO + '''" target="_blank" rel="nofollow noopener"><i class="bi bi-whatsapp"></i>WhatsApp us</a> or call <a href="tel:+447352932003">07352 932003</a></p>
      </div>
      <div class="col-lg-6 hw-hero__book" id="book">
        <div class="hw-bookhead"><span class="hw-chip"><i class="bi bi-lightning-charge-fill"></i>Book in 60 seconds</span><h2 id="dsqx-wiz-title" class="hw-bookt">Book your lessons</h2><p>A few quick taps. Your local price updates as you go, and your request goes straight to the DriveSQ team.</p></div>
        ''' + WIZARD + '''
        <div class="dsqx-trust hw-trust"><span><i class="bi bi-lightning-charge-fill"></i>Replies in minutes</span><span><i class="bi bi-shield-check"></i>DVSA-approved instructors</span><span><i class="bi bi-cash-coin"></i>No booking fee</span><span><i class="bi bi-phone"></i>Free Student Portal</span></div>
      </div>
    </div>
  </div>
</header>'''
s = s[:ha] + HERO + '\n' + BOOK_SCRIPT + s[hb:]

# announcement bar and brand line: no "number one" claims
rep("<strong>DriveSQ</strong> — Manchester's #1 Driving School", '<strong>DriveSQ</strong> — driving lessons across Greater Manchester')
rep('''<div class="ntag">Manchester's #1 Driving School</div>''', '<div class="ntag">Manchester &amp; Stockport Driving School</div>')

# ---- pull every block out of <main>, then put them back in the new order ----
ma = s.index('<main'); ma_end = s.index('>', ma) + 1
mb = s.index('</main>')
main_open = s[ma:ma_end]
before, inner, after = s[:ma], s[ma_end:mb], s[mb:]
s = inner
S = {}
for sid in ['videos', 'success', 'reviews', 'nervous', 'area-deals', 'services', 'free-hour', 'intensive', 'why', 'instagram', 'compare', 'tools', 'passplus', 'areas', 'stockport', 'manchester', 'faq', 'join', 'app']:
    S[sid] = take(sid)
def take_plain(marker):
    global s
    a = s.index(marker); b = s.index('</section>', a) + len('</section>'); out = s[a:b]; s = s[:a] + s[b:]; return out
S['learn'] = take_plain('<section aria-label="Free DriveSQ Learning Centre"')
S['cta'] = take_plain('<section class="cta-section">')
S['bham'] = take_plain('<section class="sol-sec"')
VIDEO_MODAL = take_div('<div class="modal fade" id="videoModal"')
TEASE = take_div('<div class="dsqx-tease"')
MARQUEE = take_div('<div class="dsqx-marquee"')
roads = []
while '<div class="dsqx-road" data-dsqx-road' in s:
    roads.append(take_div('<div class="dsqx-road" data-dsqx-road'))
assert len(roads) == 3, len(roads)
WA_BAR = take_div('<div class="wa-inline-bar">')
left = re.sub(r'<!--.*?-->', '', s, flags=re.S)
left = re.sub(r'<svg class="dsqx-wave".*?</svg>', '', left, flags=re.S)
left = re.sub(r'<hr class="sec-divider">', '', left)
assert not left.strip(), 'unplaced content in main: ' + left.strip()[:300]

def fold(sid, label, sub, icon):
    return ('<details class="dsq-fold" data-fold="%s"><summary><span class="dsq-fold__ic"><i class="bi %s"></i></span><span class="dsq-fold__t"><b>%s</b><small>%s</small></span><i class="bi bi-chevron-down dsq-fold__ch"></i></summary>%s</details>'
            % (sid, icon, label, sub, S[sid]))

FOLDS = ('<div class="dsq-folds"><div class="container">'
         + fold('stockport', 'Driving lessons in Stockport — SK1 to SK22', 'Every Stockport postcode we cover, with local detail', 'bi-geo-alt-fill')
         + fold('manchester', 'Driving lessons in Manchester — every postcode', 'Every Manchester postcode we cover, with local detail', 'bi-geo-alt-fill')
         + '</div></div>')
JOIN_FOLD = ('<div class="dsq-folds dsq-folds--join"><div class="container">'
             + fold('join', 'Driving instructor? Join the DriveSQ team', 'ADIs and PDIs — see the offer and apply', 'bi-person-badge-fill')
             + '</div></div>')

order = [S['success'], S['reviews'], S['videos'], VIDEO_MODAL, roads[0],
         S['services'], S['area-deals'], S['intensive'], S['passplus'], TEASE,
         S['nervous'], S['tools'], S['free-hour'], roads[1], S['why'], S['learn'],
         MARQUEE, S['areas'], FOLDS, S['compare'], S['faq'], WA_BAR, roads[2], JOIN_FOLD, S['instagram'], S['cta'], S['bham']]
s = before + main_open + '\n' + '\n'.join(order) + '\n' + after

# the app: one block right under the hero (the Student Portal section, then the old "app" section merged in as a fold-free strip)
pa, pb = section('student-portal')
s = s[:pb] + '\n' + APP_SHOW + '\n' + S['app'] + s[pb:]
