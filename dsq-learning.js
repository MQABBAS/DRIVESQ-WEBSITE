/* DriveSQ Learning Centre tools. Everything runs in the browser; progress is saved on this device only and nothing is sent anywhere. */
(function () {
  'use strict';
  var KEY = 'dsq_lc_v1';
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  window.DSQLC = { load: load, save: save };

  /* ───────── road signs trainer ───────── */
  var ST = $('signs');
  if (ST && window.DSQ_SIGNS) (function () {
    var ALL = window.DSQ_SIGNS, st = load(), rec = st.signs || (st.signs = {}), pool = [], i = 0, right = 0, cur = null, N = 10;
    var box = $('sbox'), grp = $('sgrp'), info = $('sinfo');
    function stats() { var seen = 0, known = 0; ALL.forEach(function (s) { var r = rec[s.f]; if (r) { seen++; if (r[0] > r[1]) known++; } });
      info.textContent = 'On this device: ' + seen + ' of ' + ALL.length + ' signs seen, ' + known + ' answered right more often than wrong.'; }
    function start() { var g = grp.value, c = ALL.filter(function (s) { return g === 'all' || s.g === g; });
      c = shuffle(c).sort(function (a, b) { var x = rec[a.f] || [0, 0], y = rec[b.f] || [0, 0]; return (x[0] - x[1] * 2) - (y[0] - y[1] * 2); });
      pool = shuffle(c.slice(0, N)); i = 0; right = 0; next(); }
    function next() { if (i >= pool.length) { st.signsBest = Math.max(st.signsBest || 0, Math.round(right / pool.length * 100)); save(st); stats();
        box.innerHTML = '<h3>' + right + ' out of ' + pool.length + '</h3><p>' + (right === pool.length ? 'All correct.' : 'The signs you missed will come up first next time.') + '</p><button class="btn" id="sagain">Another 10 signs</button>';
        $('sagain').onclick = start; return; }
      cur = pool[i]; var same = ALL.filter(function (s) { return s.g === cur.g && s.c !== cur.c; }), seen = {}, opts = [cur.c];
      shuffle(same).forEach(function (s) { if (opts.length < 4 && !seen[s.c]) { seen[s.c] = 1; opts.push(s.c); } });
      opts = shuffle(opts);
      box.innerHTML = '<p class="note">Sign ' + (i + 1) + ' of ' + pool.length + '</p><div class="simg"><img src="/img/hc/' + cur.f + '" width="' + cur.w + '" height="' + cur.h + '" alt="Road sign to identify"/></div><p><b>What does this sign mean?</b></p>'
        + opts.map(function (o) { return '<button class="opt" data-c="' + esc(o) + '">' + esc(o) + '</button>'; }).join('') + '<div id="sfb"></div>'; }
    box.addEventListener('click', function (ev) { var b = ev.target.closest('.opt'); if (!b || box.dataset.lock === '1') return; box.dataset.lock = '1';
      var ok = b.dataset.c === cur.c, r = rec[cur.f] || (rec[cur.f] = [0, 0]); r[ok ? 0 : 1]++; if (ok) right++; save(st);
      [].forEach.call(box.querySelectorAll('.opt'), function (x) { x.disabled = true; if (x.dataset.c === cur.c) x.classList.add('ok'); else if (x === b) x.classList.add('no'); });
      $('sfb').innerHTML = '<p>' + (ok ? '<b>Correct.</b> ' : '<b>Not quite.</b> ') + esc(cur.c) + '.</p><button class="btn" id="snext">' + (i + 1 < pool.length ? 'Next sign' : 'See my score') + '</button>';
      $('snext').onclick = function () { box.dataset.lock = ''; i++; next(); }; $('snext').focus(); });
    grp.addEventListener('change', start); stats(); start();
  })();

  /* ───────── flashcards (Leitner boxes) ───────── */
  var FC = $('flash');
  if (FC && window.DSQ_THEORY) (function () {
    var Q = window.DSQ_THEORY, st = load(), bx = st.flash || (st.flash = {}), cur = null, last = null, top = $('ftopic'), card = $('fcard'), info = $('finfo');
    function pick() { var c = Q.filter(function (q) { return (top.value === 'all' || q.cat === top.value) && q.id !== last; }); if (!c.length) return null;
      var w = c.map(function (q) { var b = bx[q.id] || 0; return [1, 16, 8, 4, 2, 1][b] * (b === 0 ? 0.6 : 1) + (b === 1 ? 6 : 0); }), tot = w.reduce(function (a, b) { return a + b; }, 0), r = Math.random() * tot;
      for (var k = 0; k < c.length; k++) { r -= w[k]; if (r <= 0) return c[k]; } return c[c.length - 1]; }
    function stats() { var n = [0, 0, 0, 0, 0, 0]; Q.forEach(function (q) { if (top.value === 'all' || q.cat === top.value) n[bx[q.id] || 0]++; });
      var tot = n.reduce(function (a, b) { return a + b; }, 0); info.innerHTML = '<span>New: <b>' + n[0] + '</b></span><span>Learning: <b>' + (n[1] + n[2]) + '</b></span><span>Nearly there: <b>' + (n[3] + n[4]) + '</b></span><span>Known: <b>' + n[5] + '</b></span>';
      var pb = $('fbar'); if (pb) pb.style.width = (tot ? Math.round((n[3] * 0.5 + n[4] * 0.75 + n[5]) / tot * 100) : 0) + '%'; }
    function show() { cur = pick(); if (!cur) { card.innerHTML = '<p>No cards in this topic.</p>'; return; } last = cur.id;
      card.innerHTML = '<p class="note">' + esc(cur.topic) + '</p><p class="fq">' + esc(cur.q) + '</p><button class="btn" id="fshow">Show answer</button>'; $('fshow').onclick = reveal; stats(); }
    function reveal() { card.innerHTML = '<p class="note">' + esc(cur.topic) + '</p><p class="fq">' + esc(cur.q) + '</p><p class="fa"><b>' + esc(cur.opts[cur.ans]) + '</b></p><p>' + esc(cur.exp) + '</p>'
        + '<div class="btns"><button class="btn" id="fyes">I knew it</button><button class="btn g" id="fno">I did not know it</button></div>';
      $('fyes').onclick = function () { bx[cur.id] = Math.min(5, (bx[cur.id] || 1) + 1); save(st); show(); }; $('fno').onclick = function () { bx[cur.id] = 1; save(st); show(); }; }
    top.addEventListener('change', show); $('freset').addEventListener('click', function () { if (confirm('Clear your flashcard progress on this device?')) { st.flash = bx = {}; save(st); show(); } }); show();
  })();

  /* ───────── stopping distance calculator ───────── */
  var SD = $('stop');
  if (SD) (function () {
    var sp = $('sdspeed'), out = $('sdout'), vis = $('sdvis');
    function calc() { var v = +sp.value, surf = (document.querySelector('input[name=sdsurf]:checked') || {}).value || 'dry', th = v * 0.3048, br = v * v / 20 * 0.3048, tot = Math.round(th) + Math.round(br), mult = surf === 'wet' ? 2 : surf === 'ice' ? 10 : 1, shown = tot * mult;
      $('sdv').textContent = v + ' mph';
      var cars = shown / 4, h = '<div class="kp"><div><b>' + Math.round(th) + ' m</b><span>thinking distance</span></div><div><b>' + Math.round(br) + ' m</b><span>braking distance, dry road</span></div><div><b>' + tot + ' m</b><span>overall, dry road (' + Math.round(tot * 3.281) + ' ft)</span></div>'
        + (mult > 1 ? '<div><b>' + (surf === 'wet' ? 'at least ' : 'up to ') + shown + ' m</b><span>' + (surf === 'wet' ? 'wet road: at least double' : 'ice or snow: can be ten times') + '</span></div>' : '') + '</div>'
        + '<p>That is about <b>' + (cars < 10 ? cars.toFixed(1) : Math.round(cars)) + ' car lengths</b> at 4 metres a car' + (v % 10 ? '. Figures between the Highway Code speeds are worked out with the same formula' : '') + '.</p>';
      out.innerHTML = h; var max = 96 * mult, a = Math.round(th) / max * 100, b = Math.round(br) * mult / max * 100;
      vis.innerHTML = '<div class="sdbar"><i class="t" style="width:' + (surf === 'dry' ? a : Math.round(th) / max * 100) + '%"></i><i class="b" style="width:' + (surf === 'dry' ? b : (shown - Math.round(th)) / max * 100) + '%"></i></div><p class="note"><span class="key t"></span> thinking <span class="key b"></span> braking. The full bar is the distance at 70 mph on the same surface.</p>'; }
    sp.addEventListener('input', calc); [].forEach.call(document.querySelectorAll('input[name=sdsurf]'), function (r) { r.addEventListener('change', calc); }); calc();
  })();

  /* ───────── lesson cost calculator ───────── */
  var CC = $('cost');
  if (CC) (function () {
    function v(id) { return +$(id).value || 0; }
    function calc() { var hrs = v('chrs'), offer = $('coffer').value, blocks = Math.floor(hrs / 10), rest = hrs - blocks * 10, les = 0, lines = [];
      if (blocks > 0 && offer !== 'none') { var first = offer === 'nhs' ? 320 : 330; les += first; lines.push(['First 10 hours (' + (offer === 'nhs' ? 'NHS staff and students' : 'new learner offer') + ')', first]); blocks--; }
      if (blocks > 0) { les += blocks * 350; lines.push([blocks + ' block' + (blocks > 1 ? 's' : '') + ' of 10 hours at £350', blocks * 350]); }
      if (rest > 0) { les += rest * 35; lines.push([rest + ' hour' + (rest > 1 ? 's' : '') + ' at £35 (lessons of 2 hours or more)', rest * 35]); }
      var lic = $('clic').value === 'post' ? 43 : $('clic').value === 'have' ? 0 : 34, th = v('cth') * 23, te = v('ctw') * 62 + v('cte') * 75;
      if (lic) lines.push(['Provisional licence (' + ($('clic').value === 'post' ? 'by post' : 'online') + ')', lic]);
      if (th) lines.push([v('cth') + ' theory test' + (v('cth') > 1 ? 's' : '') + ' at £23', th]);
      if (te) lines.push([(v('ctw') + v('cte')) + ' driving test' + (v('ctw') + v('cte') > 1 ? 's' : '') + ' (£62 weekday, £75 evening, weekend or bank holiday)', te]);
      var tot = les + lic + th + te, wk = Math.max(1, v('cwk')), weeks = Math.ceil(hrs / wk);
      $('chv').textContent = hrs + ' hours'; $('cwv').textContent = wk + ' hour' + (wk > 1 ? 's' : '') + ' a week';
      $('cout').innerHTML = '<div class="kp"><div><b>£' + tot.toLocaleString('en-GB') + '</b><span>total to your test</span></div><div><b>£' + les.toLocaleString('en-GB') + '</b><span>lessons</span></div><div><b>£' + (lic + th + te) + '</b><span>official fees</span></div><div><b>' + weeks + ' weeks</b><span>at ' + wk + ' hour' + (wk > 1 ? 's' : '') + ' a week</span></div></div>'
        + '<div class="tw"><table><tr><th>Item</th><th>Cost</th></tr>' + lines.map(function (l) { return '<tr><td>' + esc(l[0]) + '</td><td>£' + l[1] + '</td></tr>'; }).join('') + '<tr><td><b>Total</b></td><td><b>£' + tot.toLocaleString('en-GB') + '</b></td></tr></table></div>'
        + '<p class="note">About £' + Math.round(les / weeks) + ' a week on lessons over ' + weeks + ' weeks. Lesson prices are DriveSQ prices; fees are the official GOV.UK fees.</p>'; }
    CC.addEventListener('input', calc); CC.addEventListener('change', calc); calc();
  })();

  /* ───────── hazard perception practice ───────── */
  var HP = $('hazard');
  if (HP) (function () {
    var cv = $('hpc'), cx = cv.getContext('2d'), W = 640, H = 400, PX = 9 /* px per metre */, ROAD = [200, 440], MY = { x: 270, y: 330 };
    /* each clip: speed profile [t, m/s], scenery (world metres ahead of the start), actors with [t, xpx, worldY] keyframes, and the scoring window [start, end] in seconds */
    var CLIPS = [
      { name: 'Residential street', dur: 16, spd: [[0, 9], [9.2, 9], [11.4, 0], [16, 0]], parked: [[212, 30], [212, 52], [212, 96], [212, 104.5], [428, 70]], sides: [],
        actors: [{ k: 'ped', p: [[0, 190, 100.3], [7.6, 190, 100.3], [8.4, 226, 100.3], [11.6, 300, 100.3], [14, 400, 100.3], [16, 452, 100.3]] }], win: [7.6, 10.4],
        say: 'A pedestrian walked out from between two parked cars. The hazard started to develop when they stepped off the pavement towards the gap.' },
      { name: 'Side road on the left', dur: 16, spd: [[0, 11], [8.6, 11], [11.2, 3], [13, 9], [16, 11]], parked: [[428, 40]], sides: [[-1, 118]],
        actors: [{ k: 'car', c: '#2563eb', hz: [0, 9.4], p: [[0, 60, 118], [5.5, 60, 118], [7.6, 168, 118], [8.6, 196, 118], [10.2, 270, 121], [11.4, 270, 131], [16, 270, 200]] }], win: [8.6, 11],
        say: 'A car reached the give way line, then pulled out in front of you. It became a developing hazard when it began to edge past the line.' },
      { name: 'Cyclist and parked van', dur: 17, spd: [[0, 10], [8, 10], [10.5, 4.5], [14, 4.5], [17, 9]], parked: [[214, 128, 1]], sides: [],
        actors: [{ k: 'bike', p: [[0, 232, 60], [7.6, 232, 104], [9.6, 282, 116], [12.6, 286, 136], [14.4, 236, 148], [17, 236, 165]] }], win: [7.6, 10.2],
        say: 'The cyclist looked ahead to a parked van and moved out to pass it. It developed when the cyclist started to move away from the kerb.' },
      { name: 'Ball in the road', dur: 15, spd: [[0, 9], [7.8, 9], [9.8, 0], [15, 0]], parked: [[428, 50], [212, 20]], sides: [],
        actors: [{ k: 'ball', p: [[0, 150, 92], [5.6, 150, 92], [7.4, 330, 96], [15, 352, 97]] }, { k: 'ped', small: 1, p: [[0, 150, 91], [6.6, 150, 91], [7.4, 196, 92], [9.6, 300, 95], [11.5, 340, 96.5], [13.5, 190, 93], [15, 170, 93]] }], win: [5.6, 8.6],
        say: 'A ball rolled into the road and a child followed it. A ball on its own is the first sign: expect a child to follow.' },
      { name: 'Oncoming car turning right', dur: 16, spd: [[0, 12], [8.4, 12], [10.8, 3.5], [12.6, 9], [16, 12]], parked: [], sides: [[-1, 126]],
        actors: [{ k: 'car', c: '#0f766e', hz: [9.4, 99], p: [[0, 370, 230], [6.8, 370, 150], [7.8, 366, 140], [8.4, 356, 136], [9.8, 300, 128], [11, 200, 126], [12.2, 60, 126], [16, -60, 126]] }], win: [7.8, 10.4],
        say: 'An oncoming car slowed, positioned to turn right and then cut across your path into the side road. It developed when it began to steer across the centre line.' },
      { name: 'Car pulling away from the kerb', dur: 16, spd: [[0, 10], [8.2, 10], [10.6, 4], [13, 8], [16, 10]], parked: [[212, 44], [428, 96]], sides: [],
        actors: [{ k: 'car', c: '#7c3aed', v: 1, ind: [5.2, 9.4], p: [[0, 212, 112], [6.9, 212, 112], [8.6, 236, 119], [10, 270, 130], [16, 270, 190]] }], win: [6.9, 9.6],
        say: 'A parked car was indicating right, then moved off into your lane. Parked with an indicator on, it was only a potential hazard. It developed when its wheels began to move.' }];
    var idx = 0, t0 = 0, running = false, clicks = [], scores = [], raf = 0, st = load();
    function lerp(p, t, j) { if (t <= p[0][0]) return p[0][j]; for (var i = 1; i < p.length; i++) if (t <= p[i][0]) { var a = p[i - 1], b = p[i]; return a[j] + (b[j] - a[j]) * (t - a[0]) / (b[0] - a[0] || 1); } return p[p.length - 1][j]; }
    function dist(c, t) { var d = 0, s = c.spd; for (var i = 1; i < s.length; i++) { var a = s[i - 1], b = s[i]; if (t <= a[0]) break; var e = Math.min(t, b[0]), dt = e - a[0], v1 = a[1] + (b[1] - a[1]) * (dt / (b[0] - a[0])); d += (a[1] + v1) / 2 * dt; } return d; }
    function rr(x, y, w, h, r, col) { cx.fillStyle = col; cx.beginPath(); if (cx.roundRect) cx.roundRect(x - w / 2, y - h / 2, w, h, r); else cx.rect(x - w / 2, y - h / 2, w, h); cx.fill(); }
    function car(x, y, col, horiz, brake, ind) { var w = horiz ? 38 : 20, h = horiz ? 20 : 38; rr(x, y, w, h, 5, col); cx.fillStyle = 'rgba(255,255,255,.55)'; if (horiz) cx.fillRect(x + 2, y - 7, 9, 14); else cx.fillRect(x - 7, y - 11, 14, 9);
      if (brake) { cx.fillStyle = '#ff2a2a'; cx.fillRect(x - 9, y + 16, 6, 4); cx.fillRect(x + 3, y + 16, 6, 4); } if (ind) { cx.fillStyle = '#ffb000'; cx.beginPath(); cx.arc(x + 11, y - 16, 4, 0, 7); cx.arc(x + 11, y + 16, 4, 0, 7); cx.fill(); } }
    function draw(t) { var c = CLIPS[idx], cam = dist(c, t), sy = function (wy) { return MY.y - (wy - cam) * PX; }, i;
      cx.fillStyle = '#7fb069'; cx.fillRect(0, 0, W, H); cx.fillStyle = '#c9c4b8'; cx.fillRect(ROAD[0] - 26, 0, ROAD[1] - ROAD[0] + 52, H);
      c.sides.forEach(function (s) { var y = sy(s[1]); cx.fillStyle = '#c9c4b8'; if (s[0] < 0) cx.fillRect(0, y - 54, ROAD[0], 108); else cx.fillRect(ROAD[1], y - 54, W - ROAD[1], 108); cx.fillStyle = '#4b4f58'; if (s[0] < 0) cx.fillRect(0, y - 34, ROAD[0], 68); else cx.fillRect(ROAD[1], y - 34, W - ROAD[1], 68);
        cx.strokeStyle = '#fff'; cx.setLineDash([8, 6]); cx.lineWidth = 3; cx.beginPath(); var gx = s[0] < 0 ? ROAD[0] : ROAD[1]; cx.moveTo(gx, y - 34); cx.lineTo(gx, y + 34); cx.stroke(); cx.setLineDash([]); });
      cx.fillStyle = '#4b4f58'; cx.fillRect(ROAD[0], 0, ROAD[1] - ROAD[0], H);
      cx.strokeStyle = '#fff'; cx.lineWidth = 3; cx.setLineDash([22, 26]); cx.lineDashOffset = -(cam * PX) % 48; cx.beginPath(); cx.moveTo(320, 0); cx.lineTo(320, H); cx.stroke(); cx.setLineDash([]);
      for (i = 0; i < 12; i++) { var hy = sy(Math.floor(cam / 22) * 22 + i * 22 - 22); cx.fillStyle = '#a8553a'; cx.fillRect(30 + (i % 3) * 22, hy - 30, 96, 60); cx.fillRect(W - 150 + (i % 2) * 18, hy - 30, 96, 60); cx.fillStyle = '#8a4530'; cx.fillRect(30 + (i % 3) * 22, hy - 2, 96, 4); cx.fillRect(W - 150 + (i % 2) * 18, hy - 2, 96, 4); }
      c.sides.forEach(function (s) { var y = sy(s[1]); cx.fillStyle = '#4b4f58'; if (s[0] < 0) cx.fillRect(0, y - 34, ROAD[0] - 26, 68); else cx.fillRect(ROAD[1] + 26, y - 34, W, 68); });
      c.parked.forEach(function (p) { var y = sy(p[1]); if (p[2]) { rr(p[0] + 2, y, 26, 56, 5, '#e5e7eb'); cx.fillStyle = '#9ca3af'; cx.fillRect(p[0] - 8, y - 26, 20, 10); } else car(p[0], y, '#9aa3ad'); });
      c.actors.forEach(function (a) { var x = lerp(a.p, t, 1), y = sy(lerp(a.p, t, 2));
        if (a.k === 'car') car(x, y, a.c, a.hz && t >= a.hz[0] && t < a.hz[1], false, a.ind && t > a.ind[0] && t < a.ind[1] && Math.floor(t * 3) % 2 === 0);
        else if (a.k === 'ped') { cx.fillStyle = a.small ? '#f59e0b' : '#1d4ed8'; cx.beginPath(); cx.arc(x, y, a.small ? 6 : 8, 0, 7); cx.fill(); cx.fillStyle = '#f3d2b3'; cx.beginPath(); cx.arc(x, y, a.small ? 3 : 4, 0, 7); cx.fill(); }
        else if (a.k === 'bike') { rr(x, y, 7, 26, 3, '#111'); cx.fillStyle = '#facc15'; cx.beginPath(); cx.arc(x, y, 6, 0, 7); cx.fill(); }
        else if (a.k === 'ball') { cx.fillStyle = '#ef4444'; cx.beginPath(); cx.arc(x, y, 5, 0, 7); cx.fill(); } });
      var v = (dist(c, t + 0.05) - dist(c, t - 0.05)) / 0.1, v0 = (dist(c, t - 0.25) - dist(c, t - 0.35)) / 0.1; car(MY.x, MY.y, '#D10A11', false, v < v0 - 0.15 || v < 0.3);
      cx.fillStyle = 'rgba(0,0,0,.55)'; cx.fillRect(0, 0, W, 26); cx.fillStyle = '#fff'; cx.font = '14px system-ui,sans-serif'; cx.fillText('Clip ' + (idx + 1) + ' of ' + CLIPS.length + ': ' + c.name, 10, 18); cx.fillText(Math.round(v * 2.237) + ' mph', W - 70, 18);
      cx.fillStyle = 'rgba(0,0,0,.35)'; cx.fillRect(0, H - 14, W, 14); cx.fillStyle = '#fff'; cx.fillRect(0, H - 14, W * t / c.dur, 3);
      clicks.forEach(function (k) { cx.fillStyle = '#ffd400'; cx.fillRect(W * k / c.dur - 1, H - 14, 3, 14); }); }
    function frame(now) { var t = (now - t0) / 1000, c = CLIPS[idx]; if (t >= c.dur) { draw(c.dur); finish(); return; } draw(t); raf = requestAnimationFrame(frame); }
    function finish() { running = false; var c = CLIPS[idx], sc = 0, why = '';
      var cheat = clicks.length > 10 || (clicks.length >= 6 && (function () { var g = []; for (var i = 1; i < clicks.length; i++) g.push(clicks[i] - clicks[i - 1]); var m = g.reduce(function (a, b) { return a + b; }, 0) / g.length; return g.every(function (x) { return Math.abs(x - m) < 0.25; }); })());
      if (cheat) why = 'You clicked too often or in a pattern, so this clip scores 0, as it would in the real test.';
      else { var hit = clicks.filter(function (k) { return k >= c.win[0] && k < c.win[1]; })[0]; if (hit != null) sc = 5 - Math.floor((hit - c.win[0]) / ((c.win[1] - c.win[0]) / 5)); why = hit != null ? 'Your first click inside the scoring window was ' + (hit - c.win[0]).toFixed(1) + ' seconds after it opened.' : (clicks.length ? 'None of your clicks fell inside the scoring window.' : 'You did not click.'); }
      scores[idx] = sc; var x0 = W * c.win[0] / c.dur, x1 = W * c.win[1] / c.dur, cols = ['#15803d', '#4d9a2a', '#b5a400', '#d97706', '#b91c1c'];
      for (var i = 0; i < 5; i++) { cx.fillStyle = cols[i]; cx.fillRect(x0 + (x1 - x0) * i / 5, H - 30, (x1 - x0) / 5, 14); cx.fillStyle = '#fff'; cx.font = 'bold 11px system-ui'; cx.fillText(5 - i, x0 + (x1 - x0) * (i + 0.35) / 5, H - 19); }
      var last = idx === CLIPS.length - 1, tot = scores.reduce(function (a, b) { return a + (b || 0); }, 0);
      if (last) { st = load(); st.hazardBest = Math.max(st.hazardBest || 0, tot); save(st); }
      $('hpout').innerHTML = '<h3>Clip ' + (idx + 1) + ': ' + sc + ' out of 5</h3><p>' + why + '</p><p>' + esc(c.say) + '</p><p class="note">The coloured band on the timeline is the scoring window (5 down to 1). Yellow marks are your clicks.</p>'
        + (last ? '<p><b>Total: ' + tot + ' out of ' + CLIPS.length * 5 + '.</b> In the real test you need 44 out of 75 across 14 clips, which is the same rate as ' + Math.ceil(44 / 75 * CLIPS.length * 5) + ' out of ' + CLIPS.length * 5 + ' here.</p>' : '')
        + '<div class="btns"><button class="btn" id="hpnext">' + (last ? 'Start again' : 'Next clip') + '</button><button class="btn g" id="hpre">Replay this clip</button></div>';
      $('hpnext').onclick = function () { if (last) { idx = 0; scores = []; } else idx++; play(); }; $('hpre').onclick = play; }
    function play() { cancelAnimationFrame(raf); clicks = []; running = true; $('hpout').innerHTML = '<p class="note">Clip running. Click or tap the picture (or press the space bar) as soon as you see a hazard start to develop.</p>'; t0 = performance.now(); raf = requestAnimationFrame(frame); cv.focus(); }
    function click(ev) { if (ev) ev.preventDefault(); if (!running) return; clicks.push((performance.now() - t0) / 1000); cv.classList.add('flag'); setTimeout(function () { cv.classList.remove('flag'); }, 120); }
    cv.addEventListener('pointerdown', click); cv.addEventListener('keydown', function (ev) { if (ev.key === ' ' || ev.key === 'Enter') click(ev); });
    $('hpstart').addEventListener('click', function () { idx = 0; scores = []; play(); }); draw(0);
  })();

  /* ───────── progress panel on the hub ───────── */
  var PR = $('lcprog');
  if (PR) (function () {
    var st = load(), rows = [], sg = st.signs || {}, fl = st.flash || {}, tp = st.topics || {}, sk = {};
    try { sk = JSON.parse(localStorage.getItem('dsq_skills_v1') || '{}') || {}; } catch (e) {}
    var seen = Object.keys(sg).length, known = Object.keys(fl).filter(function (k) { return fl[k] >= 4; }).length, tr = 0, tn = 0, k;
    for (k in tp) { tr += tp[k][0]; tn += tp[k][1]; }
    if (tn) rows.push(['Topic questions', tr + ' right out of ' + tn + ' answered', 'theory-test-practice-questions.html']);
    if (Object.keys(fl).length) rows.push(['Flashcards', known + ' cards nearly known or known', 'theory-test-flashcards.html']);
    if (seen) rows.push(['Road signs', seen + ' signs seen' + (st.signsBest != null ? ', best round ' + st.signsBest + '%' : ''), 'road-signs-trainer.html']);
    if (st.hazardBest != null) rows.push(['Hazard perception practice', 'best ' + st.hazardBest + ' out of 30', 'hazard-perception-practice.html']);
    var ind = Object.keys(sk).filter(function (x) { return sk[x] >= 4; }).length; if (Object.keys(sk).length) rows.push(['Driving skills', ind + ' of 27 at Independent or Reflection', 'learner-driver-progress-checklist.html']);
    PR.innerHTML = rows.length ? '<div class="tw"><table><tr><th>Activity</th><th>Your progress on this device</th></tr>' + rows.map(function (r) { return '<tr><td><a href="' + r[2] + '">' + r[0] + '</a></td><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</table></div>'
      : '<p class="note">Nothing yet. Your scores appear here once you use the tools below. They stay on this device and are never sent to us.</p>';
  })();
})();
