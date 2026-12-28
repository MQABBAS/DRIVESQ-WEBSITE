# ---- stage 3: five things other schools' sites don't have ----
import json as _json
_d = _json.load(open('_data/dvsa_centres_gm.json', encoding='utf-8'))
_Y = '2025-26'; _nat = _d['national']['years'][_Y]
_cs = []
for _k in ['west-didsbury', 'cheetham-hill', 'sale', 'bredbury', 'chadderton', 'rochdale', 'bury', 'bolton', 'atherton']:
    _c = _d['centres'][_k]; _y = _c['years'][_Y]; _w = [w for w in _c['waits'] if w.get('wk10') is not None][-1]
    _cs.append({'k': _k, 'n': _c['name'].replace(' (Manchester)', ''), 'p': _y['p'], 't': _y['n'], 'f': _c['first'][_Y]['p'], 'a': _c['auto'][_Y]['p'], 'z': _c['first'][_Y].get('zero'), 'w': _w['wk10'], 'wm': _w['mo'].replace('-', ' ')})
_opts = ''.join('<option value="%s">%s</option>' % (c['k'], c['n']) for c in _cs)
_rows = ''.join('<tr><th scope="row">%s</th><td>%s%%</td><td>%s%%</td><td>%s%%</td><td>%s</td></tr>' % (c['n'], c['p'], c['f'], c['a'], format(c['t'], ',')) for c in _cs)
UNIQ = '''<section class="hw-plan" id="plan" aria-labelledby="hwPlanT">
  <div class="container">
    <div class="text-center hw-rise"><span class="eye">Only at DriveSQ</span>
      <h2 class="sec-t" id="hwPlanT">Plan your licence, honestly</h2>
      <p class="sec-s">Real costs, official test-centre figures and straight answers. No sign-up, nothing to download.</p></div>
    <div class="hw-tabs hw-rise" role="tablist" aria-label="Planning tools">
      <button role="tab" aria-selected="true" aria-controls="hwp-budget" id="hwt-budget" class="is-on"><i class="bi bi-piggy-bank"></i> Licence budget</button>
      <button role="tab" aria-selected="false" aria-controls="hwp-centre" id="hwt-centre"><i class="bi bi-geo-alt"></i> Your test centre</button>
      <button role="tab" aria-selected="false" aria-controls="hwp-demo" id="hwt-demo"><i class="bi bi-phone"></i> Try the portal</button>
      <button role="tab" aria-selected="false" aria-controls="hwp-parent" id="hwt-parent"><i class="bi bi-people"></i> For parents</button>
      <button role="tab" aria-selected="false" aria-controls="hwp-switch" id="hwt-switch"><i class="bi bi-arrow-left-right"></i> Switching instructor?</button>
    </div>

    <div class="hw-panel is-on" id="hwp-budget" role="tabpanel" aria-labelledby="hwt-budget">
      <div class="row g-4 align-items-start">
        <div class="col-lg-6">
          <h3 class="hw-panel__t">Your licence budget</h3>
          <p class="hw-panel__p">What it really costs from first lesson to full licence, using DriveSQ prices and the official government fees.</p>
          <label class="hw-lab" for="hwbHours">Hours of lessons: <b id="hwbHoursV">45</b></label>
          <input type="range" id="hwbHours" min="10" max="60" step="1" value="45" class="hw-range">
          <p class="hw-note">GOV.UK says most people need around 45 hours of lessons plus 22 hours of private practice. If you've already driven, slide it down.</p>
          <fieldset class="hw-seg"><legend>When will you take your test?</legend>
            <label><input type="radio" name="hwbWhen" value="62" checked><span>Weekday · £62</span></label>
            <label><input type="radio" name="hwbWhen" value="75"><span>Evening or weekend · £75</span></label></fieldset>
          <label class="hw-check"><input type="checkbox" id="hwbProv" checked><span>I still need a provisional licence (£34 online)</span></label>
          <label class="hw-check"><input type="checkbox" id="hwbMock" checked><span>Add a mock test (£35)</span></label>
          <label class="hw-check"><input type="checkbox" id="hwbCar"><span>Hire the DriveSQ car for my test (£120)</span></label>
        </div>
        <div class="col-lg-6">
          <div class="hw-bill" aria-live="polite">
            <div class="hw-bill__row"><span>Lessons <small id="hwbL1">45 hours at £35</small></span><b id="hwbL">£1,575</b></div>
            <div class="hw-bill__row" id="hwbRP"><span>Provisional licence</span><b>£34</b></div>
            <div class="hw-bill__row"><span>Theory test</span><b>£23</b></div>
            <div class="hw-bill__row"><span>Practical test</span><b id="hwbT">£62</b></div>
            <div class="hw-bill__row" id="hwbRM"><span>Mock test</span><b>£35</b></div>
            <div class="hw-bill__row" id="hwbRC" hidden><span>Test-day car hire</span><b>£120</b></div>
            <div class="hw-bill__total"><span>Your estimate</span><b id="hwbTotal">£1,729</b></div>
            <p class="hw-note">Lessons are £35/hr with a 2-hour minimum, manual or automatic. Selected inner Manchester postcodes get the first 10 hours for £330. Fees are the current GOV.UK prices; a retake means paying the test fee again.</p>
            <a class="dsqx-btn dsqx-btn--red" href="#book-60"><i class="bi bi-calendar-check"></i> Book my first lesson</a>
          </div>
        </div>
      </div>
    </div>

    <div class="hw-panel" id="hwp-centre" role="tabpanel" aria-labelledby="hwt-centre" hidden>
      <h3 class="hw-panel__t">Your local test centre, honestly</h3>
      <p class="hw-panel__p">Official DVSA figures for April 2025 to March 2026. The national pass rate was ''' + str(_nat['p']) + '''%. No school can promise a pass; these numbers show what you're walking into.</p>
      <label class="hw-lab" for="hwcSel">Choose a test centre</label>
      <select id="hwcSel" class="hw-select">''' + _opts + '''</select>
      <div class="hw-cgrid" id="hwcOut" aria-live="polite"></div>
      <details class="hw-more"><summary>Compare every centre</summary>
        <div class="table-responsive"><table class="hw-table"><thead><tr><th scope="col">Test centre</th><th scope="col">Pass rate</th><th scope="col">First attempt</th><th scope="col">Automatic</th><th scope="col">Tests taken</th></tr></thead><tbody>''' + _rows + '''</tbody></table></div></details>
      <p class="hw-note">Source: DVSA via GOV.UK, car driving test data by test centre (DRT122) and waiting times, Open Government Licence v3.0. <a href="/driving-test-centre-finder.html">Open the full test centre finder</a>.</p>
    </div>

    <div class="hw-panel" id="hwp-demo" role="tabpanel" aria-labelledby="hwt-demo" hidden>
      <div class="row g-4 align-items-center">
        <div class="col-lg-5">
          <h3 class="hw-panel__t">Try the Student Portal, no sign-up</h3>
          <p class="hw-panel__p">This is a working demo with made-up data, so you can see what every DriveSQ learner gets for free. Tap around.</p>
          <div class="hw-apps"><a class="hw-store" href="https://apps.apple.com/gb/app/id6840467373" target="_blank" rel="noopener" data-app-link="demo"><i class="bi bi-apple"></i><span><small>Download on the</small><b>App Store</b></span></a>
          <a class="hw-store hw-store--alt" href="/student.html" data-app-link="demo-web"><i class="bi bi-phone"></i><span><small>Already a learner?</small><b>Open the Portal</b></span></a></div>
        </div>
        <div class="col-lg-7">
          <div class="hw-demo" id="hwDemo">
            <div class="hw-demo__bar"><b>Sam's portal</b><span>Example data</span></div>
            <div class="hw-demo__tabs"><button class="is-on" data-d="prog">Progress</button><button data-d="less">Next lesson</button><button data-d="theory">Theory</button></div>
            <div class="hw-demo__body" data-dp="prog">
              <div class="hw-skill"><span>Moving off and stopping</span><i style="--v:100%"></i><em>Independent</em></div>
              <div class="hw-skill"><span>Roundabouts</span><i style="--v:66%"></i><em>Developing</em></div>
              <div class="hw-skill"><span>Bay parking</span><i style="--v:66%"></i><em>Developing</em></div>
              <div class="hw-skill"><span>Dual carriageways</span><i style="--v:33%"></i><em>Introduced</em></div>
              <p class="hw-note">Your instructor rates each skill after every lesson, so you always know what's left.</p>
            </div>
            <div class="hw-demo__body" data-dp="less" hidden>
              <div class="hw-lesson"><b>Thursday · 5:00pm · 2 hours</b><span>Pick-up from home · Roundabouts and bay parking</span></div>
              <button class="dsqx-btn dsqx-btn--red" id="hwDemoConfirm"><i class="bi bi-check2-circle"></i> Confirm this lesson</button>
              <p class="hw-note" id="hwDemoMsg">One tap tells your instructor you're coming. You can ask to reschedule here too.</p>
            </div>
            <div class="hw-demo__body" data-dp="theory" hidden>
              <b class="hw-q">What's the legal minimum tread depth for car tyres?</b>
              <div class="hw-ans"><button data-a="0">1 mm</button><button data-a="1">1.6 mm</button><button data-a="0">2 mm</button><button data-a="0">3 mm</button></div>
              <p class="hw-note" id="hwDemoQ">The real portal has 700+ questions and 14 full mock tests.</p>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="hw-panel" id="hwp-parent" role="tabpanel" aria-labelledby="hwt-parent" hidden>
      <h3 class="hw-panel__t">Booking for your son or daughter?</h3>
      <p class="hw-panel__p">The things parents ask us most, answered plainly.</p>
      <ul class="hw-plist">
        <li><i class="bi bi-shield-check"></i><div><b>Who is teaching them</b><span>Our team includes ADIs (DVSA Approved Driving Instructors, green badge) and PDIs (trainee instructors with a DVSA pink-badge licence). We tell you which you're booking.</span></div></li>
        <li><i class="bi bi-car-front"></i><div><b>Dual-controlled cars</b><span>The instructor can brake at any time, and first drives are on calm, quiet roads.</span></div></li>
        <li><i class="bi bi-house-door"></i><div><b>Door-to-door pick-up</b><span>Lessons start and end at home, school, college or work.</span></div></li>
        <li><i class="bi bi-graph-up-arrow"></i><div><b>See the progress</b><span>Every skill is rated after each lesson in the free Student Portal, so you can look at it together.</span></div></li>
        <li><i class="bi bi-cash-coin"></i><div><b>Clear prices</b><span>£35 an hour, manual or automatic, 2-hour minimum (£70). No booking fee.</span></div></li>
        <li><i class="bi bi-heart"></i><div><b>Nervous learners welcome</b><span>They set the pace. Everything is explained before they do it.</span></div></li>
      </ul>
      <a class="dsqx-btn dsqx-btn--red" href="#book-60"><i class="bi bi-calendar-check"></i> Book lessons for them</a>
    </div>

    <div class="hw-panel" id="hwp-switch" role="tabpanel" aria-labelledby="hwt-switch" hidden>
      <h3 class="hw-panel__t">Should you switch instructor?</h3>
      <p class="hw-panel__p">Tick anything that sounds like your lessons right now. You'll get an honest answer, even if it's "stay where you are".</p>
      <div class="hw-quiz" id="hwQuiz">
        <label class="hw-check"><input type="checkbox"><span>Lessons are often cancelled, late or cut short</span></label>
        <label class="hw-check"><input type="checkbox"><span>I don't know what I still need to learn before my test</span></label>
        <label class="hw-check"><input type="checkbox"><span>I usually leave lessons feeling worse about my driving</span></label>
        <label class="hw-check"><input type="checkbox"><span>I feel rushed or shouted at</span></label>
        <label class="hw-check"><input type="checkbox"><span>I've had lots of hours and nobody has talked about a test date</span></label>
      </div>
      <div class="hw-verdict" id="hwVerdict" aria-live="polite"><b>Nothing ticked: sounds like you're in good hands.</b><span>If lessons are going well, staying with an instructor who knows you is usually the quickest route to a pass.</span></div>
      <a class="dsqx-btn dsqx-btn--red" href="#book-60" id="hwSwitchCta" hidden><i class="bi bi-calendar-check"></i> Book a first lesson with DriveSQ</a>
    </div>
  </div>
</section>
<script type="application/json" id="hwCentres">''' + _json.dumps({'nat': _nat['p'], 'c': _cs}, separators=(',', ':')) + '''</script>
'''
_i = s.index('<section', section('tools')[1] - 1) if False else section('tools')[1]
s = s[:_i] + '\n' + UNIQ + s[_i:]
