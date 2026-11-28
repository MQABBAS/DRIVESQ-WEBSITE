/* DriveSQ polish layer (instructor portal + student app): entrance animations, number count-ups and quiet interface sounds.
   Everything is added from the outside, nothing in the portals' own code is touched.
   Off switches:  localStorage dsq_fx = "off"  (all motion)   ·   localStorage dsq_sound = "off"  (sound; same switch as the portals' own)   ·   phones set to "reduce motion" get no motion. */
(function () {
  if (window.DSQFx) return;
  var D = document.documentElement, store = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var motionOff = function () { return reduce || store('dsq_fx') === 'off'; };
  if (motionOff()) D.classList.add('fx-off');
  var soundOn = function () { return store('dsq_sound') !== 'off'; };
  var started = Date.now(), gesture = false, FX = { sounds: 0, rises: 0, counts: 0 };

  /* ---------- sound (made live with the Web Audio API; no files) ---------- */
  var ctx = null, comp = null;
  function ac() {
    if (!gesture || !soundOn()) return null;
    try { if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 6; comp.connect(ctx.destination); } if (ctx.state === 'suspended') ctx.resume(); return ctx; } catch (e) { return null; }
  }
  function osc(c, type, f0, f1, t, dur, peak) { var o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(comp); o.start(t); o.stop(t + dur + 0.05); }
  function air(c, t, dur, peak, f0, f1) { var n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; var s = c.createBufferSource(); s.buffer = b; var f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.9; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); var g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(comp); s.start(t); s.stop(t + dur + 0.05); }
  /* the instructor portal already has its own click / tab / pop-up sounds: there this layer adds motion only */
  var own = function () { return typeof window._dsfx === 'function'; };
  var last = {};
  function gate(k, ms) { var n = Date.now(); if (last[k] && n - last[k] < ms) return false; last[k] = n; return true; }
  var snd = {
    tap: function () { if (own() || !gate('tap', 70)) return; var c = ac(); if (!c) return; FX.sounds++; var t = c.currentTime; osc(c, 'sine', 920, 700, t, 0.05, 0.035); },
    tab: function () { if (own() || !gate('tab', 160)) return; var c = ac(); if (!c) return; FX.sounds++; var t = c.currentTime; osc(c, 'sine', 523, 523, t, 0.11, 0.05); osc(c, 'sine', 784, 784, t + 0.06, 0.14, 0.04); },
    open: function () { if (own() || !gate('open', 200)) return; var c = ac(); if (!c) return; FX.sounds++; var t = c.currentTime; air(c, t, 0.28, 0.06, 500, 2600); osc(c, 'sine', 660, 880, t + 0.04, 0.16, 0.03); },
    close: function () { if (own() || !gate('close', 200)) return; var c = ac(); if (!c) return; FX.sounds++; var t = c.currentTime; air(c, t, 0.22, 0.045, 2200, 450); osc(c, 'sine', 740, 520, t, 0.12, 0.025); },
    on: function () { var c = ac(); if (!c) return; FX.sounds++; var t = c.currentTime; osc(c, 'sine', 659, 659, t, 0.12, 0.05); osc(c, 'sine', 988, 988, t + 0.07, 0.16, 0.045); }
  };
  var unlock = function () { gesture = true; window.removeEventListener('pointerdown', unlock, true); window.removeEventListener('keydown', unlock, true); };
  window.addEventListener('pointerdown', unlock, true); window.addEventListener('keydown', unlock, true);
  var TAPS = '.btn,.btn-p,.btn-s,.btn-g,.btn-r-sm,.btn-gold-sm,.btn-wa,.btn-wa-sm,.btn-blue,.nav-btn,button';
  var NOTAP = '.desk-tab,.dsq-tab,.mob-nb,#fxSoundBtn,.modal-x,.nav-logo,[data-fx-quiet]';
  document.addEventListener('pointerdown', function (e) { var t = e.target && e.target.closest && e.target.closest(TAPS); if (t && !t.closest(NOTAP) && !t.disabled) snd.tap(); }, true);

  /* ---------- panels: tabs fade in and the cards inside rise one by one ---------- */
  var RISE_TAGS = { DIV: 1, LI: 1, ARTICLE: 1, SECTION: 1 };
  function rise(list, startAt) { if (motionOff()) return; var i = 0; list.forEach(function (el) { if (!el || el.nodeType !== 1 || !RISE_TAGS[el.tagName] || el.classList.contains('hidden') || el.classList.contains('fx-rise') || i >= 14) return; el.style.setProperty('--fx-i', String((startAt || 0) + i++)); el.classList.add('fx-rise'); FX.rises++; el.addEventListener('animationend', function done() { el.classList.remove('fx-rise'); el.style.removeProperty('--fx-i'); el.removeEventListener('animationend', done); }); }); }
  function enter(panel, quiet) {
    if (!panel) return; panel._fxUntil = Date.now() + 1800;
    if (!motionOff() && !panel.classList.contains('panel-anim')) { panel.classList.remove('fx-in'); void panel.offsetWidth; panel.classList.add('fx-in'); panel.addEventListener('animationend', function done(e) { if (e.target === panel) { panel.classList.remove('fx-in'); panel.removeEventListener('animationend', done); } }); }
    var first = Array.prototype.slice.call(panel.children), kids = []; first.forEach(function (c) { kids.push(c); if (c.children && c.children.length && c.children.length <= 12 && !c.matches('table,ul,ol,form,select')) Array.prototype.push.apply(kids, Array.prototype.slice.call(c.children)); });
    rise(kids.slice(0, 18), 0);
    if (!quiet && gesture) snd.tab();
    panel.querySelectorAll('.stat-num').forEach(function (n) { countUp(n, true); });
  }
  var panelObs = new MutationObserver(function (ms) { ms.forEach(function (m) { var el = m.target, was = (m.oldValue || '').split(/\s+/).indexOf('hidden') > -1; if (was && !el.classList.contains('hidden')) enter(el, !gesture || Date.now() - started < 900); }); });
  /* cards that arrive a moment later (data loads) join the entrance, but only for the first couple of seconds after a tab opens, so a refresh never re-animates a list */
  var addObs = new MutationObserver(function (ms) { ms.forEach(function (m) { var host = m.target.closest && m.target.closest('[id^="panel-"]'); if (!host || host.classList.contains('hidden') || !(host._fxUntil && Date.now() < host._fxUntil)) return; var add = Array.prototype.filter.call(m.addedNodes || [], function (n) { return n.nodeType === 1 && RISE_TAGS[n.tagName]; }); if (add.length) rise(add, 1); }); });

  /* ---------- modals ---------- */
  var modalObs = new MutationObserver(function (ms) { ms.forEach(function (m) { var el = m.target, was = (m.oldValue || '').split(/\s+/).indexOf('open') > -1, now = el.classList.contains('open'); if (!was && now) snd.open(); else if (was && !now) snd.close(); }); });

  /* ---------- numbers count up to their value ---------- */
  function fmt(v, dec, comma) { var s = v.toFixed(dec); if (comma) { var p = s.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ','); s = p.join('.'); } return s; }
  function countUp(el, entrance) {
    if (motionOff() || el._fxBusy || !el.offsetParent) return; var txt = el.textContent, m = txt.match(/^(\D*?)(-?\d[\d,]*\.?\d*)(.*)$/); if (!m) return;
    var raw = m[2].replace(/,/g, ''), end = parseFloat(raw); if (!isFinite(end)) return; var dec = (raw.split('.')[1] || '').length, comma = m[2].indexOf(',') > -1;
    var from = el._fxVal === undefined ? (entrance ? 0 : end) : el._fxVal; if (from === end) { el._fxVal = end; return; }
    el._fxBusy = true; FX.counts++; var t0 = performance.now(), dur = Math.min(900, 380 + Math.abs(end - from) * 6), wrote = null;
    (function frame(now) {
      if (wrote !== null && el.textContent !== wrote) { el._fxBusy = false; el._fxVal = undefined; return; }   // the portal changed it meanwhile: leave it alone
      var p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3), v = from + (end - from) * e;
      if (p < 1) { wrote = m[1] + fmt(v, dec, comma) + m[3]; el.textContent = wrote; requestAnimationFrame(frame); } else { el.textContent = txt; el._fxBusy = false; el._fxVal = end; }
    })(t0);
  }
  var numObs = new MutationObserver(function (ms) { ms.forEach(function (m) { var el = m.target.nodeType === 3 ? m.target.parentElement : m.target; if (el && el.classList && el.classList.contains('stat-num') && !el._fxBusy) { var host = el.closest('[id^="panel-"]'); countUp(el, !!(host && host._fxUntil && Date.now() < host._fxUntil)); } }); });

  /* ---------- the sound button in the top bar ---------- */
  function addSoundBtn() {
    if (document.getElementById('fxSoundBtn')) return; var ref = document.getElementById('notifBtn') || document.getElementById('themeWrap'); if (!ref) return;
    var host = ref.id === 'notifBtn' ? ref.parentElement : ref, b = document.createElement('button'); b.id = 'fxSoundBtn'; b.type = 'button'; b.className = 'nav-btn';
    b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4z"/><g class="waves"><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></g><path class="slash" d="m16 9 5 6m0-6-5 6"/></svg>';
    var sync = function () { var on = soundOn(); b.classList.toggle('off', !on); b.setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on'); b.title = on ? 'Sound on' : 'Sound off'; };
    b.addEventListener('click', function () { gesture = true; var on = !soundOn(); try { localStorage.setItem('dsq_sound', on ? 'on' : 'off'); } catch (e) { } sync(); if (on) snd.on(); });
    host.parentElement.insertBefore(b, host); sync();
  }

  function start() {
    document.querySelectorAll('[id^="panel-"]').forEach(function (p) { panelObs.observe(p, { attributes: true, attributeFilter: ['class'], attributeOldValue: true }); addObs.observe(p, { childList: true, subtree: true }); });
    document.querySelectorAll('.dsq-overlay').forEach(function (o) { modalObs.observe(o, { attributes: true, attributeFilter: ['class'], attributeOldValue: true }); });
    document.querySelectorAll('.stat-num').forEach(function (n) { numObs.observe(n, { childList: true, characterData: true, subtree: true }); });
    addSoundBtn();
    setTimeout(function () { var vis = Array.prototype.filter.call(document.querySelectorAll('[id^="panel-"]'), function (p) { return !p.classList.contains('hidden') && p.offsetParent; }); vis.forEach(function (p) { enter(p, true); }); addSoundBtn(); }, 700);
  }
  window.DSQFx = { snd: snd, stats: FX, enter: enter, countUp: countUp, motionOff: motionOff };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
