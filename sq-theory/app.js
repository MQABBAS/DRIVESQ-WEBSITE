/* DriveSQ Theory Pack: core, home, practice and mock test. Everything is stored on the device (localStorage). No account, no tracking. */
(function () {
  'use strict';
  var D = window.SQ_DATA, BANK = window.THEORY_BANK || [], BASE = window.SQ_BASE || '../', KEY = 'sqtc_v1';
  var view = document.getElementById('view'), byId = {}, TOPIC = {};
  BANK.forEach(function (q) { byId[q.id] = q; }); D.topics.forEach(function (t) { TOPIC[t[0]] = t; });

  /* ───────── state ───────── */
  function def() { return { q: {}, bm: {}, mocks: [], hz: { best: 0, runs: [], clip: {} }, sg: {}, xp: 0, days: {}, streak: { n: 0, best: 0, last: 0 }, goal: 20, test: '', set: { snd: 1, eng: 1, hap: 1, read: 0, theme: 'auto', size: 0 }, ach: {}, chk: {}, best: { combo: 0 } }; }
  function load() { var s = def(), o, k, j; try { o = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { o = {}; }
    function same(a, b) { return typeof a === typeof b && (a === null) === (b === null) && Array.isArray(a) === Array.isArray(b); }
    if (!o || typeof o !== 'object' || Array.isArray(o)) o = {};
    for (k in o) { var dv = s[k], ov = o[k]; if (k in s && !same(dv, ov)) continue;
      if (k === 'set' || k === 'hz' || k === 'streak' || k === 'best') { for (j in ov) if (!(j in dv) || same(dv[j], ov[j])) dv[j] = ov[j]; } else s[k] = ov; }
    for (k in s.q) { var r = s.q[k]; if (!Array.isArray(r) || r.length < 4 || r.some(function (x) { return typeof x !== 'number' || x !== x; })) delete s.q[k]; }
    s.mocks = s.mocks.filter(function (m) { return m && typeof m.s === 'number' && typeof m.n === 'number' && m.n > 0; });
    s.hz.runs = s.hz.runs.filter(function (r) { return r && typeof r.s === 'number'; });
    return s; }
  var S = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function today() { return Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5); }
  function h(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function $(id) { return document.getElementById(id); }
  function pct(a, b) { return b ? Math.round(a / b * 100) : 0; }
  function mmss(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  var ICON = { chev: 'M9 5l7 7-7 7', star: 'M12 3l2.8 5.9 6.2.8-4.5 4.4 1.1 6.3L12 17.4 6.4 20.4l1.1-6.3L3 9.7l6.2-.8z', spk: 'M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 010 7', flag: 'M5 21V4h11l-1.5 4L16 12H5', book: 'M5 4h14v16H5zM9 9h6M9 13h6', clock: 'M12 7v5l3 2M12 21a9 9 0 100-18 9 9 0 000 18z', warn: 'M12 3l10 18H2zM12 10v5M12 18v.5', sign: 'M12 2l9 9-9 9-9-9zM12 8v5', num: 'M5 9h14M5 15h14M10 4L8 20M16 4l-2 16', chart: 'M4 20V10M10 20V4M16 20v-8M22 20H2', gear: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19 12l2-1-2-4-2 1-2-1-.5-2h-4L10 7 8 8 6 7l-2 4 2 1v2l-2 1 2 4 2-1 2 1 .5 2h4l.5-2 2-1 2 1 2-4-2-1z', search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4', pin: 'M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11zM12 12a2 2 0 100-4 2 2 0 000 4z', car: 'M4 16v-3l2-5h12l2 5v3M4 16h16M6 16v2M18 16v2M7 13h.5M16.5 13h.5', check: 'M5 12l5 5 9-10', bolt: 'M13 2L5 14h6l-1 8 8-12h-6z', info: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 11v6M12 7v.5', share: 'M12 15V3M8 7l4-4 4 4M5 12v8h14v-8', abc: 'M4 18l4-12 4 12M5.5 14h5M15 6v12M15 12a3 3 0 110 6' };
  function ic(n) { return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="' + ICON[n] + '"/></svg>'; }

  /* ───────── sound, vibration, speech ───────── */
  var AC = null, eng = null;
  function ctx() { if (!S.set.snd) return null; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state !== 'running') AC.resume().catch(function () {}); } catch (e) { return null; } return AC; }
  function tone(f, at, d, type, vol, f2) { var a = ctx(); if (!a) return; var o = a.createOscillator(), g = a.createGain(), t = a.currentTime + (at || 0); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + d + 0.03); }
  var sfx = {
    tap: function () { tone(540, 0, 0.05, 'triangle', 0.05); },
    ok: function (c) { var b = 523.25 * Math.pow(2, Math.min(c || 0, 7) / 12); tone(b, 0, 0.13, 'triangle', 0.17); tone(b * 1.5, 0.09, 0.22, 'triangle', 0.17); },
    no: function () { tone(196, 0, 0.2, 'sawtooth', 0.08, 140); tone(147, 0.13, 0.28, 'sawtooth', 0.07, 104); },
    done: function () { [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { tone(f, i * 0.11, 0.3, 'triangle', 0.16); }); tone(1318.5, 0.5, 0.5, 'sine', 0.12); },
    fail: function () { [392, 349.2, 293.7].forEach(function (f, i) { tone(f, i * 0.16, 0.3, 'triangle', 0.12); }); },
    level: function () { [392, 523.25, 659.25, 783.99, 1046.5, 1318.5].forEach(function (f, i) { tone(f, i * 0.08, 0.26, 'square', 0.06); }); },
    ach: function () { tone(880, 0, 0.12, 'sine', 0.14); tone(1174.7, 0.1, 0.14, 'sine', 0.14); tone(1760, 0.22, 0.35, 'sine', 0.12); },
    tick: function () { tone(1200, 0, 0.03, 'square', 0.04); },
    warn: function () { tone(660, 0, 0.15, 'sine', 0.14); tone(660, 0.25, 0.15, 'sine', 0.14); },
    flag: function () { tone(980, 0, 0.06, 'square', 0.06); },
    count: function () { tone(440, 0, 0.12, 'sine', 0.13); },
    go: function () { tone(880, 0, 0.3, 'sine', 0.15); },
    flip: function () { tone(300, 0, 0.07, 'triangle', 0.06, 600); }
  };
  /* soft engine note for the hazard clips: pitch follows the speed of the car */
  function engine(v) { if (v == null || !S.set.snd || !S.set.eng) { if (eng) { try { eng.g.gain.setTargetAtTime(0.0001, AC.currentTime, 0.08); eng.o.stop(AC.currentTime + 0.4); } catch (e) {} eng = null; } return; }
    var a = ctx(); if (!a) return; if (!eng) { var o = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain(); o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 260; g.gain.value = 0.0001; o.connect(f); f.connect(g); g.connect(a.destination); o.start(); eng = { o: o, g: g }; }
    eng.o.frequency.setTargetAtTime(42 + v * 6.5, a.currentTime, 0.1); eng.g.gain.setTargetAtTime(0.03 + Math.min(v, 14) * 0.0015, a.currentTime, 0.2); }
  function vib(p) { if (S.set.hap && navigator.vibrate) { try { navigator.vibrate(p); } catch (e) {} } }
  function speak(t) { if (!window.speechSynthesis) return toast('Read aloud is not available on this device.'); speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(t); u.lang = 'en-GB'; u.rate = 0.98; speechSynthesis.speak(u); }
  var toastT = 0;
  function toast(m) { var t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, 2600); }
  function confetti() { if (window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches) return; var cv = $('fx'), cx = cv.getContext('2d'), W = cv.width = innerWidth, H = cv.height = innerHeight, P = [], t0 = performance.now(), cols = ['#D10A11', '#facc15', '#16a34a', '#2563eb', '#fff', '#f97316'];
    for (var i = 0; i < 130; i++) P.push({ x: W / 2, y: H * 0.35, vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 13 - 3, r: Math.random() * 6 + 3, c: cols[i % cols.length], a: Math.random() * 6 });
    (function f(now) { var t = (now - t0) / 1000; cx.clearRect(0, 0, W, H); if (t > 2.4) return; P.forEach(function (p) { p.x += p.vx; p.y += p.vy; p.vy += 0.38; p.a += 0.2; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.globalAlpha = Math.max(0, 1 - t / 2.4); cx.fillStyle = p.c; cx.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * 0.6); cx.restore(); }); requestAnimationFrame(f); })(t0); }
  function applySet() { var r = document.documentElement; if (S.set.theme === 'auto') r.removeAttribute('data-theme'); else r.setAttribute('data-theme', S.set.theme); r.style.setProperty('--fs', [16, 18, 20][S.set.size || 0] + 'px');
    try { var C = window.Capacitor, SB = C && C.isNativePlatform && C.isNativePlatform() && (C.Plugins && C.Plugins.StatusBar || C.registerPlugin && C.registerPlugin('StatusBar')); if (SB) SB.setStyle({ style: { dark: 'DARK', light: 'LIGHT' }[S.set.theme] || 'DEFAULT' }).catch(function () {}); } catch (e) {}
    $('snd').innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/>' + (S.set.snd ? '<path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/>' : '<path d="M17 9l5 6M22 9l-5 6"/>') + '</svg>'; $('snd').setAttribute('aria-pressed', S.set.snd ? 'true' : 'false'); }

  /* ───────── progress model ───────── */
  var GAP = [0, 1, 2, 4, 8, 16];
  function level(xp) { return 1 + Math.floor(Math.sqrt((xp == null ? S.xp : xp) / 150)); }
  function addXP(n) { var a = level(); S.xp += n; if (level() > a) { setTimeout(function () { sfx.level(); toast('Level ' + level() + ' reached'); confetti(); }, 500); } }
  function touch(n) { var t = today(), k; S.days[t] = (S.days[t] || 0) + n; if (S.streak.last !== t) { S.streak.n = S.streak.last === t - 1 ? S.streak.n + 1 : 1; S.streak.last = t; S.streak.best = Math.max(S.streak.best, S.streak.n); } for (k in S.days) if (+k < t - 90) delete S.days[k]; }
  /* r = [box 0-5, due day, right, wrong] */
  function record(id, ok, xp) { var r = S.q[id] || [0, 0, 0, 0], t = today(); if (ok) { if (!S.q[id] || r[1] <= t) { r[0] = r[0] === 0 ? 2 : Math.min(5, r[0] + 1); r[1] = t + GAP[r[0]]; } r[2]++; } else { r[0] = 1; r[1] = t; r[3]++; } S.q[id] = r; touch(1); addXP(xp == null ? (ok ? 10 : 2) : xp); }
  function streakNow() { var t = today(); return S.streak.last >= t - 1 ? S.streak.n : 0; }
  function tstat(cat) { var o = { n: 0, seen: 0, known: 0, right: 0, wrong: 0, due: 0, unseen: 0 }, t = today(); BANK.forEach(function (q) { if (cat && q.cat !== cat) return; o.n++; var r = S.q[q.id]; if (!r) { o.unseen++; return; } o.seen++; if (r[0] >= 3) o.known++; o.right += r[2]; o.wrong += r[3]; if (r[1] <= t) o.due++; }); return o; }
  function readiness() { var m = 0; BANK.forEach(function (q) { var r = S.q[q.id]; if (r) m += Math.min(1, r[0] / 4); }); var Q = BANK.length ? m / BANK.length : 0;
    var last = S.mocks.slice(-3), M = last.length ? last.reduce(function (a, x) { return a + x.s / x.n; }, 0) / last.length : 0, Hh = Math.min(1, (S.hz.best || 0) / 60);
    return { q: Q, m: M, h: Hh, all: Math.round(100 * (0.45 * Q + 0.35 * Math.min(1, M / 0.92) + 0.2 * Hh)) }; }
  var ACH = [
    ['first', 'First answer', 'Answer your first question', function () { return Object.keys(S.q).length >= 1; }],
    ['q50', 'Warming up', 'See 50 different questions', function () { return Object.keys(S.q).length >= 50; }],
    ['q250', 'Getting serious', 'See 250 different questions', function () { return Object.keys(S.q).length >= 250; }],
    ['qall', 'Seen it all', 'See every question in the bank', function () { return Object.keys(S.q).length >= BANK.length; }],
    ['known300', 'Solid knowledge', 'Master 300 questions', function () { return tstat().known >= 300; }],
    ['topic', 'Topic master', 'Master every question in one topic', function () { return D.topics.some(function (t) { var s = tstat(t[0]); return s.known === s.n; }); }],
    ['combo10', 'Ten in a row', 'Answer 10 questions correctly in a row', function () { return S.best.combo >= 10; }],
    ['combo25', 'Unstoppable', 'Answer 25 questions correctly in a row', function () { return S.best.combo >= 25; }],
    ['s3', 'Three-day streak', 'Practise three days running', function () { return S.streak.best >= 3; }],
    ['s7', 'One-week streak', 'Practise seven days running', function () { return S.streak.best >= 7; }],
    ['s30', 'Thirty-day streak', 'Practise thirty days running', function () { return S.streak.best >= 30; }],
    ['mock1', 'Mock test passed', 'Score 43 or more in a full mock test', function () { return S.mocks.some(function (m) { return m.n === 50 && m.s >= 43; }); }],
    ['mock3', 'Consistent', 'Pass three full mock tests in a row', function () { var f = S.mocks.filter(function (m) { return m.n === 50; }).slice(-3); return f.length === 3 && f.every(function (m) { return m.s >= 43; }); }],
    ['mock48', 'Nearly perfect', 'Score 48 or more in a full mock test', function () { return S.mocks.some(function (m) { return m.n === 50 && m.s >= 48; }); }],
    ['hz44', 'Hazard spotter', 'Score 44 or more in a full hazard test', function () { return S.hz.best >= 44; }],
    ['hz60', 'Eagle eyes', 'Score 60 or more in a full hazard test', function () { return S.hz.best >= 60; }],
    ['signs', 'Sign reader', 'Get 60 different road signs right', function () { var n = 0; for (var k in S.sg) if (S.sg[k][0] > S.sg[k][1]) n++; return n >= 60; }],
    ['lvl10', 'Level 10', 'Reach level 10', function () { return level() >= 10; }],
    ['ready', 'Test ready', 'Reach a readiness score of 80', function () { return readiness().all >= 80; }]
  ];
  function checkAch() { var got = []; ACH.forEach(function (a) { if (!S.ach[a[0]] && a[3]()) { S.ach[a[0]] = Date.now(); got.push(a[1]); } }); if (got.length) { save(); setTimeout(function () { sfx.ach(); vib([30, 40, 30]); toast('Achievement unlocked: ' + got.join(', ')); }, 900); } }

  /* ───────── router ───────── */
  var R = {}, A = {}, leave = null, cur = '';
  function reg(name, o) { R[name] = o; }
  function go(r) { if (location.hash === '#' + r) render(); else location.hash = r; }
  function render() { var p = (location.hash || '#home').slice(1).split('/'), o = R[p[0]] || R.home; if (leave) { try { leave(); } catch (e) {} leave = null; }
    if (window.speechSynthesis) speechSynthesis.cancel(); cur = p[0]; document.body.classList.toggle('focus', !!o.focus);
    $('title').textContent = o.title || 'Theory Pack'; $('back').hidden = !o.back; $('back').dataset.to = o.back || 'home';
    [].forEach.call(document.querySelectorAll('#tabs a'), function (a) { var on = a.dataset.t === (o.tab || p[0]); a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    view.innerHTML = ''; o.render(p.slice(1).join('/')); window.scrollTo(0, 0); }
  window.addEventListener('hashchange', render);
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-a]'); if (!b) return; var f = A[b.dataset.a]; if (f) { e.preventDefault(); f(b, e); } });
  A.back = function (b) { sfx.tap(); go(b.dataset.to || 'home'); };
  A.sound = function () { S.set.snd = S.set.snd ? 0 : 1; if (!S.set.snd) engine(null); save(); applySet(); if (S.set.snd) sfx.ok(0); toast(S.set.snd ? 'Sound on' : 'Sound off'); };
  A.go = function (b) { sfx.tap(); go(b.dataset.to); };

  /* ───────── home ───────── */
  function ring(p, size, label, sub) { var r = size / 2 - 7, c = 2 * Math.PI * r; return '<div class="ring" style="width:' + size + 'px;height:' + size + 'px"><svg width="' + size + '" height="' + size + '"><circle class="bg" cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '"/><circle class="fg" cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" stroke-dasharray="' + c + '" stroke-dashoffset="' + c * (1 - Math.min(1, p)) + '"/></svg><div class="mid"><div><b>' + label + '</b><span>' + sub + '</span></div></div></div>'; }
  function nextStep() { var s = tstat(); if (s.due >= 5) return ['smart', 'Review ' + s.due + ' questions due today', 'Spaced repetition brings back the ones you are about to forget.'];
    if (s.unseen > 0) return ['quick', 'Learn 10 new questions', s.unseen + ' of ' + s.n + ' questions still unseen.']; return ['mock', 'Take a mock test', 'You have seen every question. Prove it against the clock.']; }
  reg('home', { title: 'Theory Pack', render: function () {
    var rd = readiness(), s = tstat(), t = today(), dn = S.days[t] || 0, nx = nextStep(), lv = level(), lo = 150 * (lv - 1) * (lv - 1), hi = 150 * lv * lv, hr = new Date().getHours(), plan = '';
    if (S.test) { var tp = S.test.split('-'), dl = Math.round((new Date(+tp[0], tp[1] - 1, +tp[2]) - new Date(new Date().toDateString())) / 864e5), left = s.n - s.known;
      plan = dl < 0 ? '<div class="card"><h3>Your test date has passed</h3><p class="mute small">How did it go? Set a new date in Settings, or clear it.</p><a class="btn" href="#settings">Open Settings</a></div>'
        : '<div class="card"><div class="row"><div class="grow"><h3>' + (dl === 0 ? 'Your theory test is today. Good luck.' : dl + (dl === 1 ? ' day' : ' days') + ' to your theory test') + '</h3><p class="mute small">' + (left ? left + ' questions still to master: about <b>' + Math.ceil(left / Math.max(1, dl)) + ' a day</b>. ' : 'Every question mastered. ') + 'Aim to pass two full mock tests and one full hazard test before the day.</p></div></div><a class="btn" href="#testday">Test day checklist</a></div>'; }
    else plan = '<div class="card"><h3>Booked your theory test?</h3><p class="mute small">Add the date and the app works out how many questions to do each day.</p><a class="btn" href="#settings">Set my test date</a></div>';
    view.innerHTML = '<h1>' + (hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening') + '</h1><p class="mute">Free theory test practice from DriveSQ. No account needed.</p>'
      + '<div class="card hero">' + ring(rd.all / 100, 124, rd.all + '%', 'READINESS') + '<div class="grow"><h3>' + (rd.all >= 80 ? 'You look ready' : rd.all >= 50 ? 'Good progress' : rd.all > 0 ? 'Building up' : 'Let us get started') + '</h3><p class="mute small">An estimate from your practice in this app: questions mastered, recent mock tests and hazard perception. It is not a prediction of your result.</p></div></div>'
      + '<div class="stats3"><div class="stat"><b>' + streakNow() + '</b><span>day streak</span></div><div class="stat"><b>' + Math.min(dn, 999) + '/' + S.goal + '</b><span>today\'s goal</span></div><div class="stat"><b>Lv ' + lv + '</b><span>' + (S.xp - lo) + '/' + (hi - lo) + ' XP</span></div></div>'
      + '<div class="card"><h3>' + h(nx[1]) + '</h3><p class="mute small">' + h(nx[2]) + '</p><button class="btn pri block" data-a="' + (nx[0] === 'mock' ? 'go' : 'start') + '" data-to="mock" data-kind="' + nx[0] + '">Start</button></div>'
      + plan
      + '<div class="grid">'
      + [['practice', 'book', 'Practice', s.known + ' of ' + s.n + ' mastered'], ['mock', 'clock', 'Mock test', S.mocks.length ? 'Last: ' + S.mocks[S.mocks.length - 1].s + '/' + S.mocks[S.mocks.length - 1].n : '50 questions, 57 minutes'], ['hazard', 'warn', 'Hazard perception', S.hz.best ? 'Best: ' + S.hz.best + '/75' : '14 clips, 15 hazards'], ['signs', 'sign', 'Road signs', D.hc.length + ' official images'], ['facts', 'num', 'Key numbers', 'Limits, distances, fees'], ['stats', 'chart', 'My progress', Object.keys(S.ach).length + ' of ' + ACH.length + ' achievements']]
        .map(function (x) { return '<a class="tile" href="#' + x[0] + '">' + ic(x[1]) + '<b>' + x[2] + '</b><span>' + h(x[3]) + '</span></a>'; }).join('') + '</div>'
      + '<div class="card dsq" style="margin-top:.8rem"><h3>Ready for the driving part?</h3><p class="small">DriveSQ lessons are £35 an hour when you book 2 hours or more, and new learners get their first 10 hours for £330. Send your postcode and we confirm an instructor before you pay.</p><a class="btn" href="https://www.drivesq.co.uk/?utm_source=sq-theory-app&utm_medium=app&utm_campaign=sq-theory-centre" target="_blank" rel="noopener">Book lessons with DriveSQ</a></div>'
      + '<div id="inst"></div>';
    installCard(); } });
  var deferred = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; if (cur === 'home') installCard(); });
  function installCard() { var el = $('inst'); if (!el) return; var standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone || window.Capacitor; if (standalone) return;
    var ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    if (deferred) el.innerHTML = '<div class="card"><h3>Install the app</h3><p class="mute small">Add DriveSQ Theory Pack to your home screen. It opens full screen and works offline.</p><button class="btn" data-a="install">Install</button></div>';
    else if (ios) el.innerHTML = '<div class="card"><h3>Add to your home screen</h3><p class="mute small">In Safari, tap the Share button, then "Add to Home Screen". The app then opens full screen and works offline.</p></div>'; }
  A.install = function () { if (!deferred) return; deferred.prompt(); deferred = null; $('inst').innerHTML = ''; };

  /* ───────── practice hub ───────── */
  function pool(kind, cat, n) { var t = today(), qs = BANK.filter(function (q) { return !cat || q.cat === cat; }), due = [], unseen = [], rest = [];
    if (kind === 'bm') return shuffle(qs.filter(function (q) { return S.bm[q.id]; })).slice(0, n).map(function (q) { return q.id; });
    if (kind === 'mistakes') return shuffle(qs.filter(function (q) { var r = S.q[q.id]; return r && r[3] > 0 && r[0] < 3; })).slice(0, n).map(function (q) { return q.id; });
    shuffle(qs).forEach(function (q) { var r = S.q[q.id]; if (!r) unseen.push(q); else if (r[1] <= t) due.push(q); else rest.push(q); });
    due.sort(function (a, b) { return S.q[a.id][0] - S.q[b.id][0]; }); rest.sort(function (a, b) { return S.q[a.id][0] - S.q[b.id][0]; });
    if (kind === 'smart') return due.concat(unseen).slice(0, n).map(function (q) { return q.id; });
    if (kind === 'quick') return shuffle(unseen.slice(0, n).concat(due).slice(0, n).concat(unseen.length + due.length < n ? rest.slice(0, n - unseen.length - due.length) : [])).slice(0, n).map(function (q) { return q.id; });
    return due.slice(0, Math.ceil(n / 2)).concat(unseen).concat(due.slice(Math.ceil(n / 2))).concat(rest).slice(0, n).map(function (q) { return q.id; }); }
  reg('practice', { title: 'Practice', render: function () {
    var all = tstat(), bm = Object.keys(S.bm).length, mis = BANK.filter(function (q) { var r = S.q[q.id]; return r && r[3] > 0 && r[0] < 3; }).length;
    view.innerHTML = '<h1>Practice</h1><p class="mute">' + BANK.length + ' questions with explanations. Written by DriveSQ and checked against The Highway Code. They are not the official DVSA questions.</p>'
      + '<div class="list">'
      + item('start', 'smart', '', 'bolt', 'Smart review', all.due ? all.due + ' due today, weakest first' : 'Nothing due. Starts new questions instead.')
      + item('start', 'quick', '', 'book', 'Quick 10', 'A mixed set of ten, new questions first')
      + item('start', 'mistakes', '', 'warn', 'My mistakes', mis ? mis + ' questions you got wrong and have not yet mastered' : 'No outstanding mistakes', !mis)
      + item('start', 'bm', '', 'star', 'Bookmarked', bm ? bm + ' saved questions' : 'Tap the star on any question to save it', !bm)
      + '</div><h2>Topics</h2><div class="list">'
      + D.topics.map(function (t) { var s = tstat(t[0]); return '<button class="item" data-a="start" data-kind="topic" data-cat="' + t[0] + '"><span class="grow"><b>' + h(t[1]) + '</b><small>' + h(t[2]) + '</small><span class="bar ok" style="margin-top:.45rem"><i style="width:' + pct(s.known, s.n) + '%"></i></span><small>' + s.known + ' of ' + s.n + ' mastered' + (s.right + s.wrong ? ' · ' + pct(s.right, s.right + s.wrong) + '% correct' : '') + '</small></span><span class="chev">' + ic('chev') + '</span></button>'; }).join('')
      + '</div><p class="small mute">A question counts as mastered when you have answered it correctly on spaced-out occasions. Get one wrong and it comes back sooner.</p>'; } });
  function item(a, kind, cat, icn, t, sub, dis) { return '<button class="item" data-a="' + a + '" data-kind="' + kind + '" data-cat="' + cat + '"' + (dis ? ' disabled style="opacity:.55"' : '') + '><span style="color:var(--brandink)">' + ic(icn) + '</span><span class="grow"><b>' + t + '</b><small>' + h(sub) + '</small></span><span class="chev">' + ic('chev') + '</span></button>'; }
  var QZ = null;
  A.start = function (b) { var kind = b.dataset.kind, cat = b.dataset.cat || '', ids = pool(kind, cat, kind === 'smart' ? 15 : 10);
    if (!ids.length) return toast('Nothing to practise here yet.'); sfx.tap();
    QZ = { title: kind === 'topic' ? TOPIC[cat][1] : { smart: 'Smart review', quick: 'Quick 10', mistakes: 'My mistakes', bm: 'Bookmarked' }[kind], ids: ids, i: 0, right: 0, wrong: [], combo: 0, xp0: S.xp, kind: kind, cat: cat }; go('quiz'); };

  /* ───────── question runner ───────── */
  function optsHTML(q, ord) { return ord.map(function (oi, k) { return '<button class="opt" data-a="ans" data-i="' + oi + '"><span class="k">' + 'ABCD'[k] + '</span><span>' + h(q.opts[oi]) + '</span></button>'; }).join(''); }
  function qtext(q, ord) { return q.q + ' ' + ord.map(function (oi, k) { return 'ABCD'[k] + ': ' + q.opts[oi] + '.'; }).join(' '); }
  function showQ() { var z = QZ, q = byId[z.ids[z.i]]; z.ord = shuffle([0, 1, 2, 3]); z.done = false;
    view.innerHTML = '<div class="qhead"><span class="qcount">' + (z.i + 1) + ' / ' + z.ids.length + '</span><div class="bar"><i style="width:' + pct(z.i, z.ids.length) + '%"></i></div><button class="iconbtn" data-a="read" aria-label="Read the question aloud">' + ic('spk') + '</button><button class="iconbtn' + (S.bm[q.id] ? ' on' : '') + '" data-a="bm" aria-label="Bookmark this question" aria-pressed="' + (S.bm[q.id] ? 'true' : 'false') + '">' + ic('star') + '</button></div>'
      + '<span class="pill">' + h(TOPIC[q.cat][1]) + '</span> <span id="combo"></span><p class="qtext" id="qt">' + h(q.q) + '</p><div id="opts">' + optsHTML(q, z.ord) + '</div><div id="fb" aria-live="polite"></div>';
    if (S.set.read) speak(qtext(q, z.ord)); }
  reg('quiz', { title: 'Practice', focus: 1, back: 'practice', tab: 'practice', render: function () { if (!QZ) return go('practice'); $('title').textContent = QZ.title; if (QZ.i >= QZ.ids.length) return endQuiz(); showQ(); } });
  A.read = function () { var q = byId[QZ.ids[QZ.i]]; speak(qtext(q, QZ.ord)); };
  A.bm = function (b) { var id = QZ.ids[QZ.i]; if (S.bm[id]) delete S.bm[id]; else S.bm[id] = 1; save(); b.classList.toggle('on', !!S.bm[id]); b.setAttribute('aria-pressed', S.bm[id] ? 'true' : 'false'); sfx.tap(); toast(S.bm[id] ? 'Bookmarked' : 'Bookmark removed'); };
  A.ans = function (b) { var z = QZ; if (!z || z.done) return; z.done = true; var q = byId[z.ids[z.i]], pick = +b.dataset.i, ok = pick === q.ans; z.ansd = z.ansd || {}; var again = z.ansd[z.i]; z.ansd[z.i] = 1;
    [].forEach.call(document.querySelectorAll('#opts .opt'), function (x) { x.disabled = true; if (+x.dataset.i === q.ans) x.classList.add('ok'); else if (x === b) x.classList.add('no'); });
    if (ok) { if (!again) { z.right++; z.combo++; S.best.combo = Math.max(S.best.combo, z.combo); } sfx.ok(z.combo - 1); vib(20); } else { if (!again) { z.wrong.push(q.id); z.combo = 0; } sfx.no(); vib([60, 40, 60]); }
    if (!again) { record(q.id, ok, ok ? 10 + Math.min(z.combo - 1, 5) * 2 : 2); save(); checkAch(); }
    if (z.combo >= 3) $('combo').innerHTML = '<span class="pill am combo">' + z.combo + ' in a row</span>';
    $('fb').innerHTML = '<div class="fb ' + (ok ? 'ok' : 'no') + '"><b>' + (ok ? 'Correct' : 'Not quite. The answer is: ' + h(q.opts[q.ans])) + '</b>' + h(q.exp) + '</div><div class="sticky"><button class="btn pri block" id="nx" data-a="next">' + (z.i + 1 >= z.ids.length ? 'See results' : 'Next question') + '</button></div>';
    $('nx').focus({ preventScroll: true }); $('nx').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
  A.next = function () { if (!QZ || !QZ.done) return; QZ.i++; if (QZ.i >= QZ.ids.length) endQuiz(); else showQ(); window.scrollTo(0, 0); };
  function endQuiz() { var z = QZ, p = pct(z.right, z.ids.length), good = p >= 86; if (!z.ended) { z.ended = true; if (good) { sfx.done(); confetti(); } else sfx.fail(); }
    document.body.classList.remove('focus');
    view.innerHTML = '<div class="card result"><p class="mute">' + h(z.title) + '</p><div class="big">' + z.right + '/' + z.ids.length + '</div><p><span class="pill ' + (good ? 'ok' : 'am') + '">' + p + '% correct</span> <span class="pill">+' + (S.xp - z.xp0) + ' XP</span></p><p class="mute small">' + (good ? 'That is above the 86% you need in the real test.' : 'The real test needs 43 out of 50, which is 86%.') + '</p></div>'
      + (z.wrong.length ? '<h2>To look at again</h2><div class="card">' + z.wrong.map(function (id) { var q = byId[id]; return '<div class="rev"><p><b>' + h(q.q) + '</b></p><p><span class="pill ok">' + h(q.opts[q.ans]) + '</span></p><p class="mute small">' + h(q.exp) + '</p></div>'; }).join('') + '</div>' : '')
      + '<div class="row">' + (z.wrong.length ? '<button class="btn grow" data-a="retry">Retry the ones I missed</button>' : '') + '<button class="btn pri grow" data-a="again">Another set</button></div><p class="center"><a href="#practice">Back to Practice</a></p>'; }
  A.retry = function () { var z = QZ; QZ = { title: 'Retry', ids: shuffle(z.wrong), i: 0, right: 0, wrong: [], combo: 0, xp0: S.xp, kind: z.kind, cat: z.cat }; document.body.classList.add('focus'); showQ(); };
  A.again = function () { var z = QZ, b = document.createElement('b'); b.dataset.kind = z.kind === 'mistakes' || z.kind === 'bm' ? 'quick' : z.kind; b.dataset.cat = z.cat; QZ = null; A.start(b); if (!QZ) QZ = z; };
  document.addEventListener('keydown', function (e) { if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if (e.ctrlKey || e.metaKey || e.altKey) return; var ae = document.activeElement, idle = !ae || ae === document.body || ae === view || ae === $('nx'); var k = e.key.toLowerCase(), i = '1234'.indexOf(k); if (i < 0) i = 'abcd'.indexOf(k);
    if (cur === 'quiz' || cur === 'mockrun') { var os = document.querySelectorAll('#opts .opt'); if (i >= 0 && os[i] && !os[i].disabled) os[i].click(); else if (k === 'enter' && idle && $('nx') && ae !== $('nx')) $('nx').click(); } });

  /* ───────── mock test ───────── */
  var MKEY = 'sqtc_mock', MK = null, MR = null;
  function mload() { try { return JSON.parse(localStorage.getItem(MKEY) || 'null'); } catch (e) { return null; } }
  function msave() { try { if (MK) localStorage.setItem(MKEY, JSON.stringify(MK)); else localStorage.removeItem(MKEY); } catch (e) {} }
  function compose(n) { var out = [], left = n, cats = D.topics.map(function (t) { return t[0]; }); cats.forEach(function (c, i) { var qs = BANK.filter(function (q) { return q.cat === c; }), k = i === cats.length - 1 ? left : Math.round(n * qs.length / BANK.length); k = Math.min(k, left); left -= k; out = out.concat(shuffle(qs).slice(0, k).map(function (q) { return q.id; })); }); return shuffle(out); }
  reg('mock', { title: 'Mock test', render: function () { var sv = mload(); if (sv && sv.end <= Date.now() && sv.ids) { MK = sv; return mfinish(); } var f = S.mocks.filter(function (m) { return m.n === 50; }), passes = f.filter(function (m) { return m.s >= 43; }).length;
    view.innerHTML = '<h1>Mock test</h1><p class="mute">Set out like the multiple-choice part of the real test: 50 questions, 57 minutes, pass mark 43. You get no feedback until the end.</p>'
      + (sv && sv.end > Date.now() ? '<div class="card"><h3>You have a test in progress</h3><p class="mute small">' + Object.keys(sv.ans).length + ' of ' + sv.ids.length + ' answered, ' + mmss((sv.end - Date.now()) / 1000) + ' left. The clock has kept running.</p><div class="row"><button class="btn pri grow" data-a="mresume">Resume</button><button class="btn" data-a="mdrop">Discard</button></div></div>' : '')
      + '<div class="list">' + item('mstart', '50', '', 'clock', 'Full mock test', '50 questions · 57 minutes · pass mark 43') + item('mstart', '25', '', 'bolt', 'Half mock', '25 questions · 28 minutes · pass mark 22') + '</div>'
      + '<div class="card"><h3>How the real test differs</h3><p class="mute small">In the real test, 3 of the 50 questions are about a short silent video clip. After the questions you can take a break of up to 3 minutes, then you do the hazard perception part. You must pass both parts at the same sitting.</p><a class="btn" href="#hazard">Practise hazard perception</a></div>'
      + (S.mocks.length ? '<h2>Your results</h2><p class="mute small">' + f.length + ' full mock tests taken, ' + passes + ' passed.</p><div class="card tw"><table><tr><th>Date</th><th>Score</th><th>Time</th><th>Result</th></tr>' + S.mocks.slice(-12).reverse().map(function (m) { var ok = m.s >= Math.ceil(m.n * 0.86); return '<tr><td>' + new Date(m.d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + '</td><td>' + m.s + '/' + m.n + '</td><td>' + mmss(m.t) + '</td><td><span class="pill ' + (ok ? 'ok' : 'no') + '">' + (ok ? 'Pass' : 'Fail') + '</span></td></tr>'; }).join('') + '</table></div>' : ''); } });
  A.mstart = function (b) { var sv = mload(); if (sv && sv.end > Date.now() && !confirm('Start a new test? Your test in progress will be discarded.')) return; var n = +b.dataset.kind, secs = n === 50 ? 57 * 60 : 28 * 60; MK = { ids: compose(n), ord: {}, ans: {}, flag: {}, i: 0, end: Date.now() + secs * 1000, secs: secs }; MK.ids.forEach(function (id) { MK.ord[id] = shuffle([0, 1, 2, 3]); }); msave(); sfx.go(); go('mockrun'); };
  A.mresume = function () { MK = mload(); go('mockrun'); };
  A.mdrop = function () { if (confirm('Discard the test in progress?')) { MK = null; msave(); render(); } };
  var mtick = 0;
  reg('mockrun', { title: 'Mock test', focus: 1, back: 'mock', tab: 'mock', render: function (arg) { if (!MK) { MK = mload(); if (!MK) return go('mock'); }
    var warned = (MK.end - Date.now()) / 1000 < 300; clearInterval(mtick);
    mtick = setInterval(function () { var left = (MK.end - Date.now()) / 1000, el = $('mt'); if (el) { el.textContent = mmss(left); el.classList.toggle('low', left < 300); }
      if (left < 300 && !warned) { warned = true; sfx.warn(); toast('5 minutes left'); } if (left <= 10 && left > 0) sfx.tick(); if (left <= 0) { clearInterval(mtick); toast('Time is up'); mfinish(); } }, 1000);
    leave = function () { clearInterval(mtick); }; if ((MK.end - Date.now()) <= 0) return mfinish(); if (arg === 'grid') mgrid(); else mq(); } });
  function mq() { var z = MK, id = z.ids[z.i], q = byId[id], n = z.ids.length;
    view.innerHTML = '<div class="qhead"><span class="qcount">' + (z.i + 1) + ' / ' + n + '</span><div class="bar"><i style="width:' + pct(Object.keys(z.ans).length, n) + '%"></i></div><span class="timer" id="mt" aria-label="Time left">' + mmss((z.end - Date.now()) / 1000) + '</span></div>'
      + '<p class="qtext">' + h(q.q) + '</p><div id="opts">' + z.ord[id].map(function (oi, k) { return '<button class="opt' + (z.ans[id] === oi ? ' sel' : '') + '" data-a="mans" data-i="' + oi + '" aria-pressed="' + (z.ans[id] === oi ? 'true' : 'false') + '"><span class="k">' + 'ABCD'[k] + '</span><span>' + h(q.opts[oi]) + '</span></button>'; }).join('') + '</div>'
      + '<div class="row" style="margin-top:.4rem"><button class="btn" data-a="mprev"' + (z.i ? '' : ' disabled') + '>Back</button><button class="btn' + (z.flag[id] ? ' pri' : '') + '" data-a="mflag" aria-pressed="' + (z.flag[id] ? 'true' : 'false') + '">' + ic('flag') + (z.flag[id] ? 'Flagged' : 'Flag') + '</button><button class="btn pri grow" id="nx" data-a="mnext">' + (z.i + 1 >= n ? 'Review answers' : 'Next') + '</button></div>'
      + '<p class="center" style="margin-top:1rem"><a href="#mockrun/grid">All questions and finish</a></p>'; }
  function mgrid() { var z = MK, n = z.ids.length, done = Object.keys(z.ans).length;
    view.innerHTML = '<div class="qhead"><span class="qcount">' + done + ' of ' + n + ' answered</span><div class="bar"><i style="width:' + pct(done, n) + '%"></i></div><span class="timer" id="mt">' + mmss((z.end - Date.now()) / 1000) + '</span></div><h2 style="margin-top:.4rem">Review before you finish</h2><p class="mute small">Grey means answered. An amber dot means flagged. Tap a number to go back to it.</p>'
      + '<div class="navgrid">' + z.ids.map(function (id, i) { return '<button data-a="mjump" data-i="' + i + '" class="' + (z.ans[id] != null ? 'done' : '') + (z.flag[id] ? ' flag' : '') + '" aria-label="Question ' + (i + 1) + (z.ans[id] != null ? ', answered' : ', not answered') + (z.flag[id] ? ', flagged' : '') + '">' + (i + 1) + '</button>'; }).join('') + '</div>'
      + '<div class="sticky"><button class="btn pri block" data-a="mend">Finish the test</button></div>'; }
  A.mans = function (b) { if (!MK) return; var id = MK.ids[MK.i]; MK.ans[id] = +b.dataset.i; msave(); sfx.tap(); vib(10); [].forEach.call(document.querySelectorAll('#opts .opt'), function (x) { var on = x === b; x.classList.toggle('sel', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); }); };
  A.mprev = function () { if (MK && MK.i) { MK.i--; msave(); mq(); window.scrollTo(0, 0); } };
  A.mnext = function () { if (!MK) return; if (MK.i + 1 >= MK.ids.length) return go('mockrun/grid'); MK.i++; msave(); mq(); window.scrollTo(0, 0); };
  A.mflag = function () { if (!MK) return; var id = MK.ids[MK.i]; if (MK.flag[id]) delete MK.flag[id]; else MK.flag[id] = 1; msave(); sfx.flag(); mq(); };
  A.mjump = function (b) { if (!MK) return; MK.i = +b.dataset.i; msave(); go('mockrun'); };
  A.mend = function () { if (!MK) return; var un = MK.ids.length - Object.keys(MK.ans).length; if (un && !confirm(un + ' question' + (un === 1 ? ' is' : 's are') + ' not answered. Finish anyway?')) return; mfinish(); };
  function mfinish() { if (!MK) return; var z = MK, n = z.ids.length, s = 0, c = {}, used = Math.min(z.secs, Math.round(z.secs - (z.end - Date.now()) / 1000)); clearInterval(mtick);
    z.ids.forEach(function (id) { var q = byId[id], ok = z.ans[id] === q.ans; c[q.cat] = c[q.cat] || [0, 0]; c[q.cat][1]++; if (ok) { s++; c[q.cat][0]++; } if (z.ans[id] != null) record(id, ok, ok ? 6 : 1); });
    var pass = s >= Math.ceil(n * 0.86); if (pass) addXP(n === 50 ? 100 : 40); S.mocks.push({ d: Date.now(), s: s, n: n, t: used, c: c }); if (S.mocks.length > 40) S.mocks = S.mocks.slice(-40);
    MR = { ids: z.ids, ans: z.ans, s: s, n: n, t: used, c: c, pass: pass }; try { localStorage.setItem(MKEY + '_last', JSON.stringify(MR)); } catch (e) {} MK = null; msave(); save(); checkAch();
    if (pass) { sfx.done(); confetti(); vib([40, 60, 40, 60, 120]); } else sfx.fail(); go('mockres'); }
  reg('mockres', { title: 'Mock test result', back: 'mock', tab: 'mock', render: function (arg) { if (!MR) { try { MR = JSON.parse(localStorage.getItem(MKEY + '_last') || 'null'); } catch (e) {} } if (!MR) return go('mock'); var m = MR, need = Math.ceil(m.n * 0.86), wrongOnly = arg !== 'all';
    var weak = D.topics.map(function (t) { var x = m.c[t[0]] || [0, 0]; return [t, x]; }).filter(function (x) { return x[1][1]; });
    view.innerHTML = '<div class="card result"><span class="pill ' + (m.pass ? 'ok' : 'no') + '">' + (m.pass ? 'PASS' : 'NOT YET') + '</span><div class="big" style="margin:.5rem 0">' + m.s + '/' + m.n + '</div><p class="mute">Pass mark ' + need + ' · time used ' + mmss(m.t) + '</p><p class="small mute">' + (m.pass ? 'Well done. Pass a few of these in a row and you are in good shape for the question part.' : 'You were ' + (need - m.s) + ' short. Work on the weakest topics below, then try again.') + '</p><button class="btn" data-a="share" data-text="I scored ' + m.s + ' out of ' + m.n + ' on a DriveSQ Theory Pack mock theory test.">' + ic('share') + 'Share</button></div>'
      + '<h2>By topic</h2><div class="card">' + weak.map(function (x) { var p = pct(x[1][0], x[1][1]); return '<div class="tbar"><span>' + h(x[0][1]) + '</span><b>' + x[1][0] + '/' + x[1][1] + '</b><div class="bar' + (p >= 86 ? ' ok' : '') + '"><i style="width:' + p + '%"></i></div></div>'; }).join('') + '</div>'
      + '<h2>Your answers</h2><div class="seg"><button class="' + (wrongOnly ? 'on' : '') + '" data-a="go" data-to="mockres">Wrong or skipped (' + (m.n - m.s) + ')</button><button class="' + (wrongOnly ? '' : 'on') + '" data-a="go" data-to="mockres/all">All ' + m.n + '</button></div><div class="card">'
      + (m.ids.filter(function (id) { return !wrongOnly || m.ans[id] !== byId[id].ans; }).map(function (id) { var q = byId[id], a = m.ans[id], ok = a === q.ans; return '<div class="rev"><p><b>' + (m.ids.indexOf(id) + 1) + '. ' + h(q.q) + '</b></p>' + (ok ? '' : '<p><span class="pill no">' + (a == null ? 'Not answered' : 'You: ' + h(q.opts[a])) + '</span></p>') + '<p><span class="pill ok">' + h(q.opts[q.ans]) + '</span></p><p class="mute small">' + h(q.exp) + '</p></div>'; }).join('') || '<p>Nothing to show here. A clean sheet.</p>') + '</div>'
      + '<div class="row"><a class="btn grow" href="#practice">Practise topics</a><a class="btn pri grow" href="#mock">Mock tests</a></div>'; } });
  A.share = function (b) { var text = b.dataset.text + ' Free theory practice from DriveSQ:', url = 'https://www.drivesq.co.uk/sq-theory/'; sfx.tap();
    if (navigator.share) navigator.share({ title: 'DriveSQ Theory Pack', text: text, url: url }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(text + ' ' + url).then(function () { toast('Copied. Paste it anywhere.'); }, function () { toast('Sharing is not available on this device.'); }); else toast('Sharing is not available on this device.'); };

  window.SQ = { S: S, D: D, BANK: BANK, BASE: BASE, byId: byId, TOPIC: TOPIC, ACH: ACH, KEY: KEY, def: def, save: save, h: h, $: $, ic: ic, pct: pct, mmss: mmss, shuffle: shuffle, today: today, sfx: sfx, engine: engine, vib: vib, speak: speak, toast: toast, confetti: confetti, applySet: applySet,
    level: level, addXP: addXP, touch: touch, tstat: tstat, readiness: readiness, streakNow: streakNow, checkAch: checkAch, reg: reg, go: go, render: render, A: A, view: view, cur: function () { return cur; }, ring: ring, item: item, onLeave: function (f) { leave = f; } };
  applySet();
})();
