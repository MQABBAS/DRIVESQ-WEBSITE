# ---- search: title, description, images on our own domain, heading order, a plain-facts summary ----
import re as _re2
rep('<title>Driving Lessons Manchester | DriveSQ — £35/hr | DVSA Approved</title>', '<title>Driving Lessons Manchester | £35/hr Manual &amp; Automatic | DriveSQ</title>')
_d_old = _re2.search(r'<meta name="description" content="[^"]*"/>', s).group(0)
s = s.replace(_d_old, '<meta name="description" content="Driving lessons in Manchester from £35/hr, manual or automatic at the same price. DVSA-approved instructors, 5/5 from 220+ Google reviews and a free learner app. Book in 60 seconds."/>', 1)
_og = _re2.search(r'<meta property="og:description" content="[^"]*"/>', s).group(0)
s = s.replace(_og, '<meta property="og:description" content="Manchester driving lessons from £35/hr, manual or automatic at the same price. DVSA-approved instructors, 5/5 from 220+ Google reviews, free learner app."/>', 1)
s = s.replace('from £35/hr.  Manual', 'from £35/hr. Manual')
_IMG = {'sx8zRRKV/cropped-circle-image.png': 'drivesq-logo.webp', 'PqvTw19J/mock.jpg': 'mock-test.webp', '4dhkYZKF/PASS.jpg': 'pass.webp', 'pLtNygxL/DRIVE-SQ-PASS.jpg': 'drivesq-pass.webp',
        '5tBLmH25/drivesq1.jpg': 'drivesq-lesson.webp', '9QVWs44z/pic10000.jpg': 'learner-pass-1.webp', '157krfpW/istockphoto-1462539852-612x612.jpg': 'pass-plus.webp', 'ht8kmpPN/pic15.jpg': 'learner-pass-2.webp'}
# tags that other sites read need a full address and a widely supported format
s = s.replace('<meta property="og:image" content="https://i.postimg.cc/pLtNygxL/DRIVE-SQ-PASS.jpg"/>', '<meta property="og:image" content="https://www.drivesq.co.uk/img/home/drivesq-pass.jpg"/>')
s = _re2.sub(r'(<meta name="twitter:image" content=")https://i\.postimg\.cc/pLtNygxL/DRIVE-SQ-PASS\.jpg', r'\1https://www.drivesq.co.uk/img/home/drivesq-pass.jpg', s)
s = s.replace('"logo": "https://i.postimg.cc/sx8zRRKV/cropped-circle-image.png"', '"logo": "https://www.drivesq.co.uk/img/home/drivesq-logo.png",\n  "image": "https://www.drivesq.co.uk/img/home/drivesq-pass.jpg"')
for _k, _v in _IMG.items():
    s = s.replace('"https://i.postimg.cc/' + _k + '"', '"/img/home/' + _v + '"').replace("'https://i.postimg.cc/" + _k + "'", "'/img/home/" + _v + "'").replace('url(https://i.postimg.cc/' + _k + ')', 'url(/img/home/' + _v + ')')
print('postimg left:', s.count('i.postimg.cc'))
# FAQ questions are sub-headings of the FAQ section
_c = s.count('<h2 class="accordion-header">')
s = _re2.sub(r'<h2 class="accordion-header">(.*?)</h2>', r'<h3 class="accordion-header">\1</h3>', s, flags=_re2.S)
assert _c >= 7 and '<h2 class="accordion-header">' not in s
# libraries for the removed 3D hero car
s = s.replace('<link rel="preload" href="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js" as="script">\n', '')
ABOUT = '''<section class="hw-about" id="manchester-driving-lessons" aria-labelledby="hwAboutT">
  <div class="container">
    <div class="row g-4 align-items-center">
      <div class="col-lg-6 hw-rise">
        <span class="eye">Manchester driving lessons</span>
        <h2 class="sec-t" id="hwAboutT">Driving lessons in Manchester, rated 5/5 by 220+ learners</h2>
        <p class="hw-about__p">DriveSQ is a DVSA-approved driving school teaching learners across Manchester, Stockport and Greater Manchester. Lessons are <strong>£35 an hour, manual or automatic at the same price</strong>, with door-to-door pick-up in a dual-controlled car. The usual lesson is two hours (£70); a single hour on its own is £40.</p>
        <p class="hw-about__p">Every learner gets the free <a href="#student-portal">DriveSQ app and Student Portal</a> to confirm lessons, follow their progress and practise theory. You can <a href="#book-60">book in about a minute</a>, see <a href="#services">lesson prices</a>, compare <a href="#intensive">intensive courses</a> or check <a href="#areas">the areas we cover</a>.</p>
      </div>
      <div class="col-lg-6">
        <ul class="hw-facts">
          <li class="hw-rise"><b>£35<small>/hr</small></b><span>Manual or automatic, same price</span></li>
          <li class="hw-rise"><b>£330</b><span>10 hours in selected inner Manchester postcodes</span></li>
          <li class="hw-rise"><b>£350</b><span>10-hour intensive course (20 hours £700, 30 hours £1,050)</span></li>
          <li class="hw-rise"><b>£35</b><span>Mock test with examiner-style feedback</span></li>
          <li class="hw-rise"><b>£120</b><span>Car hire for your driving test</span></li>
          <li class="hw-rise"><b>£190</b><span>Pass Plus, six hours after you pass</span></li>
        </ul>
      </div>
    </div>
  </div>
</section>
'''
_i = s.index('<section id="services"'); s = s[:_i] + ABOUT + s[_i:]
