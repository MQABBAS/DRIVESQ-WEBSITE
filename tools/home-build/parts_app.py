# ---- stage 2: the app, promoted properly ----
APPURL = 'https://apps.apple.com/gb/app/id6840467373'
rep('<link rel="canonical"', '<meta name="apple-itunes-app" content="app-id=6840467373"/>\n<link rel="canonical"')
# menu
_bk = '<a class="btn-nav-book" href="#book-60">'
_li = s.rfind('<li', 0, s.index(_bk))
s = s[:_li] + '<li class="nav-item"><a class="nav-link hw-navapp" href="' + APPURL + '" target="_blank" rel="noopener" data-app-link="menu"><i class="bi bi-apple"></i> Get the app</a></li>\n        ' + s[_li:]
# QR for people on a computer, straight after the app showcase
QR = open(os.path.join(HERE, 'qr.svg'), encoding='utf-8').read()
APPQR = '''<div class="hw-qr hw-rise" aria-label="Get the DriveSQ app">
  <div class="hw-qr__code">''' + QR + '''</div>
  <div class="hw-qr__txt"><b>On a computer? Scan to get the app</b><span>Point your iPhone camera at the code. On Android, use the <a href="/portal.html" data-app-link="qr-web">web portal</a>: same features, nothing to install.</span>
  <a class="hw-store" href="''' + APPURL + '''" target="_blank" rel="noopener" data-app-link="qr"><i class="bi bi-apple"></i><span><small>Download on the</small><b>App Store</b></span></a></div>
</div>'''
rep(APP_SHOW, APP_SHOW + '\n<div class="container">' + APPQR + '</div>')
# phone bottom bar: the existing bar gains a "Get the app" button; Call becomes an icon so all four fit
rep("""class='sqa-bar__call'><i class='bi bi-telephone-fill'></i><span>Call</span></a>";""",
    """class='sqa-bar__call' aria-label='Call DriveSQ'><i class='bi bi-telephone-fill'></i></a>" +
      "<a href='""" + APPURL + """' target='_blank' rel='noopener' class='sqa-bar__app' data-app-link='mobile_bar'><i class='bi bi-apple'></i><span>App</span></a>";""")
# tell Google about the app
APPLD = '''<script type="application/ld+json">
{"@context":"https://schema.org","@type":"MobileApplication","name":"DriveSQ","operatingSystem":"iOS","applicationCategory":"EducationalApplication","url":"''' + APPURL + '''","installUrl":"''' + APPURL + '''","description":"Free app for DriveSQ learners: request and confirm lessons, follow your progress, practise theory questions and mock tests, and message your instructor.","offers":{"@type":"Offer","price":"0","priceCurrency":"GBP"},"publisher":{"@id":"https://www.drivesq.co.uk/#school"}}
</script>
<script type="application/ld+json">
{"@context":"https://schema.org","@type":"WebSite","@id":"https://www.drivesq.co.uk/#website","url":"https://www.drivesq.co.uk/","name":"DriveSQ Driving School","inLanguage":"en-GB","publisher":{"@id":"https://www.drivesq.co.uk/#school"}}
</script>
'''
rep('</head>', APPLD + '</head>')
