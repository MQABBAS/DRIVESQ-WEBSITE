/* DriveSQ Academy: shell, router, search, progress, quizzes and tools. Content lives in /academy/content/*.js and registers with ACAD.add(). */
(function () {
  'use strict';
  var CFG = window.ACAD_CONFIG || {};
  var SECTIONS = {
    theory: { t: 'Theory test', i: '📘', d: 'Everything in the car theory test: the 14 topic areas, signs, rules and safety.', groups: [] },
    practical: { t: 'Practical driving', i: '🚗', d: 'Learn to drive step by step: car control, junctions, roundabouts, manoeuvres and test preparation.', groups: [] },
    adi: { t: 'Instructor training (ADI)', i: '🎓', d: 'Resources for trainee and working driving instructors: Parts 1, 2 and 3, teaching skills and running your business.', groups: [] },
    tools: { t: 'Tools and revision', i: '🧰', d: 'Calculators, checklists, flashcards, a glossary and planners.', groups: [] }
  };
  var ORDER = ['theory', 'practical', 'adi', 'tools'];
  window.ACAD = { add: function (sec, groups) { if (SECTIONS[sec]) SECTIONS[sec].groups = SECTIONS[sec].groups.concat(groups); }, sections: SECTIONS };
  var KEY = 'dsq_academy_v2', S = {};
  try { S = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { }
  S.done = S.done || {}; S.chk = S.chk || {};
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }
  var E = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var fmt = function (t) { return E(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'); };
  var $ = function (id) { return document.getElementById(id); };
  var main = $('main'), nav = $('nav');
  var adiOpen = CFG.ADI_PUBLIC !== false;

  /* ---------- helpers ---------- */
  function pageKey(s, g, p) { return s + '/' + g.id + '/' + p.id; }
  function allPages() { var o = []; ORDER.forEach(function (s) { if (s === 'adi' && !adiOpen) return; SECTIONS[s].groups.forEach(function (g) { g.pages.forEach(function (p) { o.push({ s: s, g: g, p: p, k: pageKey(s, g, p) }); }); }); }); return o; }
  function countDone(s) { var n = 0, t = 0; SECTIONS[s].groups.forEach(function (g) { g.pages.forEach(function (p) { t++; if (S.done[pageKey(s, g, p)]) n++; }); }); return { n: n, t: t }; }
  function signHtml(name) { var l = window.DSQ_SIGNS || [], m = l.filter(function (x) { return x.n === name; })[0]; return m ? '<div class="sgn">' + m.s + '<b>' + E(m.n) + '</b></div>' : ''; }

  /* ---------- blocks ---------- */
  function block(b, ctx) {
    var t = b[0];
    if (t === 'h') return '<h2>' + fmt(b[1]) + '</h2>';
    if (t === 'h3') return '<h3>' + fmt(b[1]) + '</h3>';
    if (t === 'p') return '<p>' + fmt(b[1]) + '</p>';
    if (t === 'ul') return '<ul>' + b[1].map(function (x) { return '<li>' + fmt(x) + '</li>'; }).join('') + '</ul>';
    if (t === 'ol') return '<ol>' + b[1].map(function (x) { return '<li>' + fmt(x) + '</li>'; }).join('') + '</ol>';
    if (t === 'tip') return '<div class="tip"><b>Tip</b>' + fmt(b[1]) + '</div>';
    if (t === 'warn') return '<div class="warn"><b>Important</b>' + fmt(b[1]) + '</div>';
    if (t === 'tbl') return '<table><thead><tr>' + b[1].map(function (x) { return '<th>' + fmt(x) + '</th>'; }).join('') + '</tr></thead><tbody>' + b[2].map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + fmt(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
    if (t === 'dia') { var f = window.DSQ_DIA && window.DSQ_DIA[b[1]]; return f ? '<div class="dia">' + f() + '<div class="cap">' + E(b[2] || 'Top-down view. Yellow is you.') + '</div></div>' : ''; }
    if (t === 'signs') return '<div class="grid2">' + b[1].map(signHtml).join('') + '</div>';
    if (t === 'html') return b[1];
    if (t === 'q') return quiz(b[1], ctx);
    return '';
  }
  function quiz(qs, ctx) {
    return '<div class="quiz" data-quiz="' + E(ctx.k) + '"><h3>Check yourself</h3>' + qs.map(function (q, qi) { return '<div class="q" data-q="' + qi + '"><p>' + (qi + 1) + '. ' + fmt(q.q) + '</p>' + q.o.map(function (o, oi) { return '<button class="opt" data-o="' + oi + '">' + fmt(o) + '</button>'; }).join('') + '<div class="why" hidden></div></div>'; }).join('') + '<div class="score" id="qs"></div></div>';
  }
  function bindQuiz(ctx) {
    var qz = main.querySelector('.quiz'); if (!qz) return;
    var block = ctx.p.b.filter(function (b) { return b[0] === 'q'; })[0], qs = block[1], ans = {};
    qz.addEventListener('click', function (e) {
      var b = e.target.closest('.opt'); if (!b) return; var box = b.closest('.q'), qi = +box.dataset.q, oi = +b.dataset.o; if (ans[qi] !== undefined) return; ans[qi] = oi;
      box.querySelectorAll('.opt').forEach(function (x, k) { x.disabled = true; if (k === qs[qi].a) x.classList.add('ok'); else if (k === oi) x.classList.add('no'); });
      var w = box.querySelector('.why'); w.hidden = false; w.textContent = (oi === qs[qi].a ? 'Correct. ' : 'Not quite. ') + (qs[qi].w || '');
      if (Object.keys(ans).length === qs.length) { var sc = qs.filter(function (q, k) { return ans[k] === q.a; }).length; $('qs').textContent = 'Your score: ' + sc + ' out of ' + qs.length; markDone(ctx.k, true); }
    });
  }
  function markDone(k, v) { if (v) S.done[k] = 1; else delete S.done[k]; save(); buildNav(); var b = $('donebtn'); if (b) { b.textContent = S.done[k] ? 'Completed ✓' : 'Mark as complete'; b.classList.toggle('done', !!S.done[k]); } }

  /* ---------- nav ---------- */
  var openSec = {}, openGrp = {};
  function buildNav(cur) {
    var h = '<h4>Learn</h4>';
    ORDER.forEach(function (s) {
      var sec = SECTIONS[s];
      if (s === 'adi' && !adiOpen) { h += '<div class="lock">🔒 ' + E(sec.t) + ' (trainees only)</div>'; return; }
      var c = countDone(s), isOpen = openSec[s] !== undefined ? openSec[s] : (cur && cur.s === s);
      h += '<button class="sec" data-sec="' + s + '"><span>' + sec.i + '</span><span>' + E(sec.t) + '</span><span class="c">' + c.n + '/' + c.t + '</span></button>';
      if (isOpen) sec.groups.forEach(function (g) {
        var go = openGrp[s + g.id] !== undefined ? openGrp[s + g.id] : (cur && cur.g && cur.g.id === g.id && cur.s === s);
        h += '<div class="grp" data-grp="' + s + '|' + g.id + '"><span>' + E(g.t) + '</span><span>' + (go ? '−' : '+') + '</span></div>';
        if (go) h += '<div class="pgs">' + g.pages.map(function (p) { var k = pageKey(s, g, p), on = cur && cur.k === k; return '<a href="#/' + k + '" class="' + (on ? 'on' : '') + '"><span class="t">' + (S.done[k] ? '✓' : '') + '</span><span>' + E(p.t) + '</span></a>'; }).join('') + '</div>';
      });
    });
    nav.innerHTML = h;
  }
  nav.addEventListener('click', function (e) {
    var s = e.target.closest('[data-sec]'), g = e.target.closest('[data-grp]');
    if (s) { var k = s.dataset.sec; openSec[k] = !(openSec[k] !== undefined ? openSec[k] : (curCtx && curCtx.s === k)); buildNav(curCtx); }
    else if (g) { var kk = g.dataset.grp.replace('|', ''); var was = openGrp[kk] !== undefined ? openGrp[kk] : (curCtx && curCtx.g && (curCtx.s + curCtx.g.id) === kk); openGrp[kk] = !was; buildNav(curCtx); }
    else if (e.target.closest('a')) closeMenu();
  });

  /* ---------- views ---------- */
  var curCtx = null;
  function home() {
    curCtx = null; document.title = 'DriveSQ Academy | Driving theory, practical and instructor training resources';
    var all = allPages(), done = all.filter(function (x) { return S.done[x.k]; }).length;
    main.innerHTML = '<div class="hero"><h1>Learn to drive. Learn to teach.</h1><p>Free, detailed driving lessons for UK learners and driving instructors, with animated diagrams, quizzes and tools. Built by DriveSQ in Greater Manchester.</p><a class="btn" href="#/theory">Start with theory</a><a class="btn alt" href="#/practical">Practical lessons</a><a class="btn alt" href="/theory.html">Theory practice tests</a></div>' +
      '<div class="cards">' + ORDER.filter(function (s) { return s !== 'adi' || adiOpen; }).map(function (s) { var sec = SECTIONS[s], c = countDone(s); return '<a class="card" href="#/' + s + '"><span class="ic">' + sec.i + '</span><b>' + E(sec.t) + '</b><small>' + sec.groups.length + ' topics, ' + c.t + ' pages</small><p style="font-size:.88rem;color:#4b5563">' + E(sec.d) + '</p><div class="bar"><i style="width:' + (c.t ? Math.round(c.n / c.t * 100) : 0) + '%"></i></div></a>'; }).join('') + '</div>' +
      '<h2>Your progress</h2><p>' + done + ' of ' + all.length + ' pages completed. Progress is saved on this device.</p><div class="bar"><i style="width:' + (all.length ? Math.round(done / all.length * 100) : 0) + '%"></i></div>' +
      '<h2>Popular tools</h2><div class="cards"><a class="card" href="#/tools/calculators/stopping"><b>Stopping distance calculator</b><small>See thinking and braking distance</small></a><a class="card" href="#/tools/revision/flashcards"><b>Theory flashcards</b><small>700 questions to flip through</small></a><a class="card" href="#/tools/revision/testday"><b>Test day checklist</b><small>Everything to bring and do</small></a><a class="card" href="#/tools/revision/glossary"><b>Driving glossary</b><small>Plain-English meanings</small></a></div>';
    buildNav(null); document.title = 'DriveSQ Academy';
  }
  function sectionView(s) {
    var sec = SECTIONS[s]; curCtx = { s: s };
    if (s === 'adi' && !adiOpen) { main.innerHTML = '<div class="gate"><h1>Instructor training</h1><p>The ADI resources are available to DriveSQ trainees. Please get in touch to request access.</p><a class="btn" href="' + E(CFG.CONTACT_URL || '/') + '">Contact DriveSQ</a></div>'; buildNav(null); return; }
    document.title = sec.t + ' | DriveSQ Academy';
    main.innerHTML = '<div class="crumbs"><a href="#/">Academy</a> / ' + E(sec.t) + '</div><h1>' + sec.i + ' ' + E(sec.t) + '</h1><p>' + E(sec.d) + '</p>' + (sec.groups.length ? sec.groups.map(function (g) { return '<h2>' + E(g.t) + '</h2>' + (g.d ? '<p>' + E(g.d) + '</p>' : '') + '<ul>' + g.pages.map(function (p) { var k = pageKey(s, g, p); return '<li><a href="#/' + k + '">' + E(p.t) + '</a>' + (S.done[k] ? ' ✓' : '') + '</li>'; }).join('') + '</ul>'; }).join('') : '<p>More content is on the way.</p>');
    buildNav(curCtx); openSec[s] = true; buildNav(curCtx);
  }
  function pageView(s, gid, pid) {
    var sec = SECTIONS[s]; if (!sec) return home();
    if (s === 'adi' && !adiOpen) return sectionView('adi');
    var g = sec.groups.filter(function (x) { return x.id === gid; })[0], p = g && g.pages.filter(function (x) { return x.id === pid; })[0];
    if (!p) return sectionView(s);
    var ctx = { s: s, g: g, p: p, k: pageKey(s, g, p) }; curCtx = ctx;
    var list = allPages(), i = list.map(function (x) { return x.k; }).indexOf(ctx.k), prev = list[i - 1], next = list[i + 1];
    document.title = p.t + ' | DriveSQ Academy';
    var body = (p.b || []).map(function (b) { return block(b, ctx); }).join('') + (p.tool ? '<div id="toolbox"></div>' : '');
    main.innerHTML = '<div class="crumbs"><a href="#/">Academy</a> / <a href="#/' + s + '">' + E(sec.t) + '</a> / ' + E(g.t) + '</div><h1>' + E(p.t) + '</h1><div class="meta">' + (p.min ? p.min + ' min read' : 'Tool') + '</div>' + body +
      '<p><button class="btn' + (S.done[ctx.k] ? ' done' : '') + '" id="donebtn">' + (S.done[ctx.k] ? 'Completed ✓' : 'Mark as complete') + '</button> <button class="btn alt" onclick="window.print()">Print this page</button></p>' +
      '<div class="pn">' + (prev ? '<a href="#/' + prev.k + '"><small>← Previous</small>' + E(prev.p.t) + '</a>' : '<span></span>') + (next ? '<a href="#/' + next.k + '"><small>Next →</small>' + E(next.p.t) + '</a>' : '') + '</div>';
    $('donebtn').onclick = function () { markDone(ctx.k, !S.done[ctx.k]); };
    bindQuiz(ctx); if (p.tool && TOOLS[p.tool]) TOOLS[p.tool]($('toolbox'));
    buildNav(ctx);
  }
  function route() {
    var h = (location.hash || '').replace(/^#\/?/, ''), a = h.split('/').filter(Boolean);
    closeMenu(); window.scrollTo(0, 0);
    if (!a.length) home(); else if (a.length === 1) sectionView(a[0]); else if (a.length >= 3) pageView(a[0], a[1], a[2]); else sectionView(a[0]);
    main.focus({ preventScroll: true });
  }

  /* ---------- tools ---------- */
  var TOOLS = {
    stopping: function (el) {
      var HC = { 20: [6, 6], 30: [9, 14], 40: [12, 24], 50: [15, 38], 60: [18, 55], 70: [21, 75] };
      el.innerHTML = '<div class="tool"><label>Speed (mph)</label><input id="sp" type="range" min="10" max="80" step="5" value="30"><div id="spv" style="font-weight:700"></div><label>Road</label><select id="rd"><option value="1">Dry</option><option value="2">Wet (at least double the braking distance)</option><option value="10">Ice (up to ten times)</option></select><div id="out"></div></div><p class="meta">Dry figures at 20 to 70 mph are the Highway Code table for a typical car. Other speeds and conditions are estimates. Real distances depend on your car, tyres, road and reaction time.</p>';
      function go() { var v = +$('sp').value, m = +$('rd').value, th, br; if (HC[v]) { th = HC[v][0]; br = HC[v][1]; } else { th = Math.round(v * 0.3); br = Math.round(v * v / 64); } br = br * m; var tot = th + br;
        $('spv').textContent = v + ' mph'; $('out').innerHTML = '<p>Thinking distance: <b>' + th + ' m</b><br>Braking distance: <b>' + br + ' m</b><br>Total stopping distance: <b>' + tot + ' m</b> (about ' + Math.round(tot / 4) + ' car lengths)</p><div style="display:flex;height:22px;border-radius:6px;overflow:hidden;max-width:100%"><div style="background:#F5C518;width:' + Math.min(100, th / Math.max(tot, 1) * 100) + '%"></div><div style="background:#c8102e;flex:1"></div></div><small>Yellow: thinking. Red: braking.</small>'; }
      $('sp').oninput = go; $('rd').onchange = go; go();
    },
    testday: function (el) {
      var items = ['Photo card driving licence (both parts if you have the paper counterpart)', 'Your theory test pass certificate number, if asked', 'A car that is legal, taxed, insured, MOT-ed (if needed) and safe, with L plates and a rear-view mirror for the examiner', 'Glasses or contact lenses if you need them to drive', 'Arrive 10 minutes early, with a full tank and a clean windscreen', 'Revise your show me, tell me answers', 'Eat and drink something, and use the toilet before you go', 'Wear comfortable shoes you can drive in', 'Have a warm-up lesson booked with your instructor', 'Know your route options and the test centre area', 'Breathe, check mirrors early, and drive as you have practised'];
      var k = 'testday'; S.chk[k] = S.chk[k] || {};
      el.innerHTML = '<div class="tool chk">' + items.map(function (t, i) { return '<label><input type="checkbox" data-i="' + i + '"' + (S.chk[k][i] ? ' checked' : '') + '> <span>' + E(t) + '</span></label>'; }).join('') + '</div><p class="meta">Always check the latest gov.uk rules for what to bring.</p>';
      el.onchange = function (e) { var c = e.target; if (c.dataset.i !== undefined) { S.chk[k][c.dataset.i] = c.checked ? 1 : 0; save(); } };
    },
    glossary: function (el) {
      var G = window.ACAD_GLOSSARY || [];
      el.innerHTML = '<div class="tool"><input id="gq" type="search" placeholder="Search the glossary…"></div><div id="gl"></div>';
      function draw() { var q = ($('gq').value || '').toLowerCase(); $('gl').innerHTML = G.filter(function (x) { return !q || (x[0] + ' ' + x[1]).toLowerCase().indexOf(q) >= 0; }).map(function (x) { return '<p><b>' + E(x[0]) + '</b>: ' + fmt(x[1]) + '</p>'; }).join('') || '<p>No match.</p>'; }
      $('gq').oninput = draw; draw();
    },
    flashcards: function (el) {
      var bank = window.THEORY_BANK || [], cats = {}; bank.forEach(function (q) { cats[q.cat] = 1; });
      el.innerHTML = '<div class="tool"><label>Topic</label><select id="fcat"><option value="">All topics</option>' + Object.keys(cats).map(function (c) { return '<option value="' + c + '">' + E(c) + '</option>'; }).join('') + '</select></div><div class="fc" id="fc"></div><p><button class="btn alt" id="fcn">Next card</button> <span class="meta" id="fcm"></span></p>';
      var cur = null, show = false;
      function pick() { var c = $('fcat').value, pool = bank.filter(function (q) { return !c || q.cat === c; }); cur = pool[Math.floor(Math.random() * pool.length)]; show = false; draw(); }
      function draw() { if (!cur) return; $('fc').innerHTML = show ? '<small>Answer</small><p style="font-size:1.1rem"><b>' + E(cur.opts[cur.ans]) + '</b></p><p style="font-weight:400">' + E(cur.exp || '') + '</p>' : '<small>Question (tap to see the answer)</small><p style="font-size:1.1rem">' + E(cur.q) + '</p>' + cur.opts.map(function (o) { return '<div style="font-weight:400">• ' + E(o) + '</div>'; }).join(''); $('fcm').textContent = show ? '' : 'Think first, then tap.'; }
      $('fc').onclick = function () { show = !show; draw(); }; $('fcn').onclick = pick; $('fcat').onchange = pick; pick();
    },
    planner: function (el) {
      el.innerHTML = '<div class="tool"><label>Theory test date</label><input id="pd" type="date"><label>Hours you can study each week</label><select id="ph"><option>2</option><option selected>4</option><option>6</option><option>8</option></select><button class="btn" id="pg" style="margin-top:12px">Make my plan</button></div><div id="pp"></div>';
      var T = ['Alertness and attitude', 'Safety and your vehicle', 'Safety margins', 'Hazard awareness', 'Vulnerable road users', 'Other types of vehicle', 'Vehicle handling', 'Motorway rules', 'Rules of the road', 'Road and traffic signs', 'Documents', 'Incidents, accidents and emergencies', 'Vehicle loading', 'Mock tests and hazard perception'];
      $('pg').onclick = function () { var d = $('pd').value; if (!d) { $('pp').innerHTML = '<p>Pick your test date first.</p>'; return; } var days = Math.floor((new Date(d) - new Date()) / 864e5); if (days < 7) { $('pp').innerHTML = '<p>That is less than a week away. Focus on mock tests, signs and your weakest topics each day.</p>'; return; } var weeks = Math.max(1, Math.floor(days / 7)), per = Math.ceil(T.length / weeks), h = '<h3>' + weeks + ' weeks to go</h3><ol>'; for (var w = 0; w < weeks; w++) { var part = T.slice(w * per, (w + 1) * per); if (!part.length) { part = ['Mock tests: aim for 46 or more out of 50 three times']; } h += '<li><b>Week ' + (w + 1) + ':</b> ' + E(part.join(', ')) + '</li>'; } $('pp').innerHTML = h + '</ol><p class="meta">Do at least one full mock test a week. Pass mark: 43 out of 50. Read every explanation, including the ones you got right.</p>'; };
    },
    smartrev: function (el) {
      var bank = window.THEORY_BANK || []; S.sr = S.sr || {}; S.srs = S.srs || {};
      var GAP = [0, 0, 1, 3, 7, 14, 30], DAY = 864e5, round = [], i = 0, ok = 0, done = false;
      function pickRound() { var now = Date.now(), due = [], fresh = [];
        bank.forEach(function (q) { var r = S.sr[q.id]; if (!r) fresh.push(q); else if (r.due <= now) due.push(q); });
        due.sort(function (a, b) { return S.sr[a.id].box - S.sr[b.id].box; });
        fresh.sort(function () { return Math.random() - .5; });
        round = due.slice(0, 7).concat(fresh).slice(0, 10); i = 0; ok = 0; }
      function stats() { var rows = Object.keys(S.srs).map(function (c) { var x = S.srs[c], t = x.c + x.w; return { c: c, t: t, p: Math.round(x.c / t * 100) }; }).filter(function (r) { return r.t >= 3; }).sort(function (a, b) { return a.p - b.p; }); return rows; }
      function show() {
        if (!round.length) { el.innerHTML = '<p>No questions loaded.</p>'; return; }
        if (i >= round.length) { var st = stats().slice(0, 3); el.innerHTML = '<div class="tool"><h3>Round finished: ' + ok + ' / ' + round.length + '</h3>' + (st.length ? '<p>Weakest topics so far: ' + st.map(function (r) { return '<b>' + E(r.c) + '</b> (' + r.p + '%)'; }).join(', ') + '</p>' : '') + '<p class="meta">Questions you miss come back sooner. Ones you get right come back after longer gaps. This is spaced repetition.</p><button class="btn" id="again">Next round</button></div>'; $('again').onclick = function () { pickRound(); show(); }; return; }
        var q = round[i]; done = false;
        el.innerHTML = '<div class="tool"><div class="meta">Question ' + (i + 1) + ' of ' + round.length + ' · ' + E(q.cat) + '</div><p><b>' + E(q.q) + '</b></p>' + q.opts.map(function (o, k) { return '<button class="opt" data-o="' + k + '">' + E(o) + '</button>'; }).join('') + '<div class="why" id="srw" hidden></div><p><button class="btn" id="srn" disabled>Next</button></p></div>';
        el.querySelectorAll('.opt').forEach(function (b) { b.onclick = function () { if (done) return; done = true; var k = +b.dataset.o, right = k === q.ans, r = S.sr[q.id] || { box: 1 };
          el.querySelectorAll('.opt').forEach(function (x, j) { x.disabled = true; if (j === q.ans) x.classList.add('ok'); else if (j === k) x.classList.add('no'); });
          r.box = right ? Math.min(6, r.box + 1) : 1; r.due = Date.now() + GAP[r.box] * DAY; S.sr[q.id] = r; var c = S.srs[q.cat] = S.srs[q.cat] || { c: 0, w: 0 }; if (right) { c.c++; ok++; } else c.w++; save();
          var w = $('srw'); w.hidden = false; w.textContent = (right ? 'Correct. ' : 'Not quite. ') + (q.exp || ''); $('srn').disabled = false; }; });
        $('srn').onclick = function () { i++; show(); };
      }
      el.innerHTML = '<div class="tool"><p><b>Smart revision</b> picks 10 questions at a time. Wrong answers come back sooner, right answers come back later. You never need to decide what to revise.</p><button class="btn" id="go">Start a round</button></div>';
      $('go').onclick = function () { pickRound(); show(); };
    },
    readiness: function (el) {
      var th = {}; try { th = JSON.parse(localStorage.getItem('dsq_theory_v1') || '{}') || {}; } catch (e) { }
      var mocks = th.mocks || {}, keys = Object.keys(mocks), tried = keys.length, bests = keys.map(function (k) { return mocks[k].best || 0; }), pass = bests.filter(function (b) { return b >= 43; }).length;
      var avg = tried ? bests.reduce(function (a, b) { return a + b; }, 0) / tried : 0;
      var srs = S.srs || {}, c = 0, w = 0; Object.keys(srs).forEach(function (k) { c += srs[k].c; w += srs[k].w; });
      var acc = (c + w) ? c / (c + w) : 0, seen = Object.keys(S.sr || {}).length, bank = (window.THEORY_BANK || []).length || 1;
      var mockPart = tried ? Math.min(1, avg / 46) : 0, accPart = acc, covPart = Math.min(1, seen / (bank * .6)), passPart = Math.min(1, pass / 3);
      var score = Math.round((mockPart * .4 + accPart * .25 + covPart * .15 + passPart * .2) * 100);
      var tips = []; if (tried < 3) tips.push('Try at least 3 mock tests in DriveSQ Theory.'); if (avg && avg < 46) tips.push('Aim for 46 or more out of 50 in your mock tests. The real pass mark is 43.'); if (pass < 3) tips.push('Pass 3 different mock tests before you book.'); if (seen < bank * .6) tips.push('Use Smart revision to see more of the question bank.'); if (acc && acc < .85) tips.push('Your Smart revision accuracy is ' + Math.round(acc * 100) + '%. Re-read the explanations for the questions you miss.');
      el.innerHTML = '<div class="tool"><p style="font-size:2.2rem;font-weight:800;margin:0">' + score + '%</p><div class="bar"><i style="width:' + score + '%"></i></div><p>Mock tests tried: <b>' + tried + '</b>, passed: <b>' + pass + '</b>' + (tried ? ', average best score: <b>' + avg.toFixed(1) + '/50</b>' : '') + '<br>Smart revision accuracy: <b>' + (c + w ? Math.round(acc * 100) + '%' : 'not started') + '</b><br>Questions seen: <b>' + seen + ' of ' + bank + '</b></p>' + (tips.length ? '<h3>What to do next</h3><ul>' + tips.map(function (t) { return '<li>' + E(t) + '</li>'; }).join('') + '</ul>' : '<p>You are in a strong position. Book your test when you feel ready.</p>') + '<p class="meta">This is a guide from your activity on this device. It is not a prediction of your result. Mock tests are at <a href="/theory.html">DriveSQ Theory</a>.</p></div>';
    },
    signquiz: function (el) {
      var L = window.DSQ_SIGNS || [], score = 0, tot = 0, cur = null;
      function next() { cur = L[Math.floor(Math.random() * L.length)]; var opts = [cur]; while (opts.length < 4) { var o = L[Math.floor(Math.random() * L.length)]; if (opts.indexOf(o) < 0) opts.push(o); } opts.sort(function () { return Math.random() - .5; });
        el.innerHTML = '<div class="tool"><div class="meta">Score: ' + score + ' / ' + tot + '</div><div style="width:120px;height:120px;margin:0 auto">' + cur.s + '</div><p style="text-align:center"><b>What does this sign show?</b></p>' + opts.map(function (o, k) { return '<button class="opt" data-n="' + E(o.n) + '">' + E(o.n) + '</button>'; }).join('') + '<div class="why" id="sqw" hidden></div><p><button class="btn" id="sqn" disabled>Next sign</button></p></div>';
        el.querySelectorAll('.opt').forEach(function (b) { b.onclick = function () { var right = b.dataset.n === cur.n; tot++; if (right) score++; el.querySelectorAll('.opt').forEach(function (x) { x.disabled = true; if (x.dataset.n === cur.n) x.classList.add('ok'); else if (x === b) x.classList.add('no'); }); var w = $('sqw'); w.hidden = false; w.textContent = (right ? 'Correct. ' : 'Not quite. ') + cur.m; $('sqn').disabled = false; }; });
        $('sqn').onclick = next; }
      if (!L.length) { el.innerHTML = '<p>Signs did not load. Please refresh.</p>'; return; } next();
    },
    faultmarker: function (el) {
      var A = ['Controls and moving off', 'Use of mirrors', 'Signals', 'Observation at junctions', 'Roundabouts', 'Positioning and lanes', 'Speed and progress', 'Following distance', 'Pedestrians and crossings', 'Response to signs and signals', 'Awareness and planning', 'Reversing manoeuvre', 'Use of other controls'], st = {};
      A.forEach(function (a) { st[a] = [0, 0, 0]; });
      function draw() { var m = 0, se = 0, d = 0; A.forEach(function (a) { m += st[a][0]; se += st[a][1]; d += st[a][2]; });
        var pass = m <= 15 && se === 0 && d === 0;
        el.innerHTML = '<div class="tool"><p class="meta">Use this during a mock drive. Tap to add a fault. It follows the real rule: up to 15 driving faults (minors) and no serious or dangerous faults. It is a training tool, not the DVSA form.</p>' + A.map(function (a) { return '<div style="display:flex;gap:6px;align-items:center;margin:6px 0;flex-wrap:wrap"><span style="flex:1;min-width:170px;font-size:.9rem">' + E(a) + '</span>' + ['Minor', 'Serious', 'Dangerous'].map(function (n, k) { return '<button class="btn alt" data-a="' + E(a) + '" data-k="' + k + '" style="padding:6px 10px;font-size:.8rem">' + n + (st[a][k] ? ' (' + st[a][k] + ')' : '') + '</button>'; }).join('') + '</div>'; }).join('') +
          '<h3>Result so far</h3><p>Minor: <b>' + m + '</b> · Serious: <b>' + se + '</b> · Dangerous: <b>' + d + '</b><br><b style="color:' + (pass ? '#16a34a' : '#dc2626') + '">' + (pass ? 'Pass standard so far' : 'Fail standard so far') + '</b></p><button class="btn alt" id="fmr">Reset</button> <button class="btn alt" onclick="window.print()">Print</button></div>'; }
      el.onclick = function (e) { var b = e.target.closest('button[data-a]'); if (b) { st[b.dataset.a][+b.dataset.k]++; draw(); } else if (e.target.id === 'fmr') { A.forEach(function (a) { st[a] = [0, 0, 0]; }); draw(); } };
      draw();
    },
    lessonplan: function (el) {
      el.innerHTML = '<div class="tool"><label>Pupil (first name or initials)</label><input id="lp1"><label>Pupil level</label><select id="lp2"><option>Beginner</option><option>Developing</option><option>Intermediate</option><option>Test standard</option></select><label>Main skill or topic</label><input id="lp3" placeholder="e.g. Roundabouts"><label>Pupil\'s goal for today (ask them)</label><input id="lp4"><label>Practice area</label><input id="lp5" placeholder="e.g. Quiet estate then Wilmslow Road roundabout"><label>Teaching style to start with</label><select id="lp6"><option>Instructing and demonstrating</option><option>Prompting</option><option>Coaching</option><option>Self-directed</option></select><label>Key questions to ask</label><textarea id="lp7" rows="3" style="width:100%;padding:9px;border:1px solid #e5e7eb;border-radius:10px;font:inherit" placeholder="One per line"></textarea><label>Likely risks and how you will manage them</label><textarea id="lp8" rows="3" style="width:100%;padding:9px;border:1px solid #e5e7eb;border-radius:10px;font:inherit"></textarea><p><button class="btn" id="lpg">Build my lesson plan</button></p></div><div id="lpo"></div>';
      $('lpg').onclick = function () { var g = function (id) { return ($(id).value || '').trim(); }, qs = g('lp7').split(/\n+/).filter(Boolean);
        $('lpo').innerHTML = '<div class="tool" id="lpbox"><h3>Lesson plan</h3><p><b>Pupil:</b> ' + E(g('lp1') || 'n/a') + ' · <b>Level:</b> ' + E($('lp2').value) + ' · <b>Date:</b> ' + new Date().toLocaleDateString('en-GB') + '</p><p><b>Topic:</b> ' + E(g('lp3') || 'to agree') + '<br><b>Pupil goal:</b> ' + E(g('lp4') || 'to agree at the start') + '<br><b>Practice area:</b> ' + E(g('lp5') || 'to choose') + '</p><h3>Structure</h3><ol><li><b>Start (about 5 min):</b> greet, check the pupil is fit to drive, recap last lesson, agree today\'s goal, and agree who is responsible for risk and when you will step in.</li><li><b>Development (about 35 min):</b> ' + E($('lp6').value) + ' for the first practice, then move towards prompting and coaching as the pupil improves. Adapt if it is too easy or too hard.</li><li><b>Review (about 5 min):</b> ask the pupil how they did, give balanced feedback, summarise, and agree what to practise next.</li></ol><h3>Key questions</h3>' + (qs.length ? '<ul>' + qs.map(function (q) { return '<li>' + E(q) + '</li>'; }).join('') + '</ul>' : '<p>Add some open questions (how, what, why).</p>') + '<h3>Risk plan</h3><p>' + E(g('lp8') || 'Agree how risk is shared. Use a verbal prompt first. Use dual controls if there is danger.') + '</p><p class="meta">Made with DriveSQ Academy. Print or save as PDF from your browser.</p></div><p><button class="btn alt" onclick="window.print()">Print this plan</button></p>'; };
    },
    p3live: function (el) {
      var C = ['LP1 Understood the pupil\'s goals and needs', 'LP2 Lesson structure suited the pupil', 'LP3 Suitable practice areas', 'LP4 Adapted the lesson', 'RM1 Agreed shared responsibility for risk', 'RM2 Clear, timely instructions', 'RM3 Aware of surroundings and pupil', 'RM4 Timely and suitable intervention', 'RM5 Pupil encouraged to analyse risk', 'RM6 Pupil took responsibility for risk', 'TL1 Teaching style suited the pupil', 'TL2 Encouraged problem solving', 'TL3 Used examples to clarify', 'TL4 Accurate technical information', 'TL5 Timely, useful feedback', 'TL6 Answered questions well', 'TL7 Summarised the lesson'], sc = C.map(function () { return 0; }), t0 = 0, tm = null;
      function phase(s) { return s < 300 ? 'Start: goals, risk agreement, recap' : s < 2280 ? 'Development: teach, practise, review' : 'Review: feedback and summary'; }
      function draw() { var tot = sc.reduce(function (a, b) { return a + b; }, 0), rm = sc.slice(4, 10).reduce(function (a, b) { return a + b; }, 0);
        el.innerHTML = '<div class="tool"><p class="meta">A practice companion for a mock lesson with a friend or trainer. Time yourself, then score each area from 0 to 3 straight after. Our own wording, not the DVSA form.</p><p style="font-size:1.6rem;font-weight:800;margin:0" id="clk">00:00</p><div id="ph" class="meta"></div><button class="btn" id="cs">Start the 45 minute timer</button> <button class="btn alt" id="cr">Stop and reset</button><h3>Score each area</h3>' + C.map(function (c, i) { return '<div style="display:flex;gap:6px;align-items:center;margin:6px 0;flex-wrap:wrap"><span style="flex:1;min-width:200px;font-size:.88rem">' + E(c) + '</span>' + [0, 1, 2, 3].map(function (n) { return '<button class="btn alt' + (sc[i] === n ? ' done' : '') + '" data-i="' + i + '" data-n="' + n + '" style="padding:5px 10px;font-size:.8rem">' + n + '</button>'; }).join('') + '</div>'; }).join('') + '<h3>Total: ' + tot + ' / 51</h3><p>' + (tot >= 43 ? 'Grade A range' : tot >= 31 ? 'Grade B range' : 'Fail range') + (rm <= 7 ? '<br><b style="color:#dc2626">Risk management is ' + rm + '/18. A score of 7 or less is an automatic fail on the real test.</b>' : '') + '</p></div>'; }
      el.onclick = function (e) { var b = e.target.closest('button'); if (!b) return;
        if (b.dataset.n !== undefined) { sc[+b.dataset.i] = +b.dataset.n; var y = window.scrollY; draw(); window.scrollTo(0, y); }
        else if (b.id === 'cs') { clearInterval(tm); t0 = Date.now(); tm = setInterval(function () { var s = Math.floor((Date.now() - t0) / 1000), c = $('clk'); if (!c) { clearInterval(tm); return; } c.textContent = ('0' + Math.floor(s / 60)).slice(-2) + ':' + ('0' + (s % 60)).slice(-2); $('ph').textContent = phase(s); }, 1000); }
        else if (b.id === 'cr') { clearInterval(tm); sc = C.map(function () { return 0; }); draw(); } };
      draw();
    },
    gmexplorer: function (el) {
      el.innerHTML = '<p>Loading the latest DVSA data…</p>';
      fetch('/academy/data/gm-test-centres.json?v=20261203').then(function (r) { return r.json(); }).then(function (D) {
        var names = Object.keys(D.centres), y = '2025-26', nat = D.national[y].rate, natF = D.national_first.rate;
        names.sort(function (a, b) { return D.centres[b].years[y].rate - D.centres[a].years[y].rate; });
        var sel = names[0];
        function bar(v, max, col) { return '<div style="background:#e5e7eb;border-radius:6px;height:12px;flex:1;min-width:80px"><div style="height:12px;border-radius:6px;background:' + col + ';width:' + Math.round(v / max * 100) + '%"></div></div>'; }
        function draw() {
          var c = D.centres[sel], cy = c.years[y], diff = (cy.rate - nat).toFixed(1);
          var tbl = '<table><thead><tr><th>Test centre</th><th>Pass rate ' + y.replace('-', '/') + '</th><th>vs Great Britain</th><th>Tests</th></tr></thead><tbody>' + names.map(function (n) { var cc = D.centres[n].years[y], d = cc.rate - nat; return '<tr><td><a href="#" data-c="' + E(n) + '"><b>' + E(n) + '</b></a></td><td><div style="display:flex;gap:8px;align-items:center">' + bar(cc.rate, 70, d >= 0 ? '#16a34a' : '#c8102e') + '<b>' + cc.rate + '%</b></div></td><td>' + (d >= 0 ? '+' : '') + d.toFixed(1) + '</td><td>' + Math.round(cc.tests).toLocaleString('en-GB') + '</td></tr>'; }).join('') + '</tbody></table>';
          var ys = D.years.filter(function (k) { return c.years[k]; }), mx = 70;
          var trend = '<div style="display:flex;gap:6px;align-items:flex-end;height:120px;margin:10px 0">' + ys.map(function (k) { var v = c.years[k].rate, n = D.national[k] ? D.national[k].rate : 0; return '<div style="flex:1;text-align:center;font-size:.72rem"><div style="height:' + Math.round(Math.max(8, (v - 30) / 40 * 90)) + 'px;background:#c8102e;border-radius:4px 4px 0 0"></div><b>' + v + '%</b><br>' + k.replace('-', '/') + '<br><span style="color:#6b7280">GB ' + n + '%</span></div>'; }).join('') + '</div>';
          var ms = c.months || [], best = ms.slice().sort(function (a, b) { return b.rate - a.rate; })[0], worst = ms.slice().sort(function (a, b) { return a.rate - b.rate; })[0];
          var mstrip = '<div style="display:flex;gap:4px;margin:8px 0">' + ms.map(function (m) { var shade = Math.max(0, Math.min(1, (m.rate - 40) / 20)); return '<div title="' + E(m.m) + ' ' + m.rate + '%" style="flex:1;text-align:center;font-size:.65rem;padding:6px 0;border-radius:6px;background:rgba(22,163,74,' + (0.12 + shade * .6).toFixed(2) + ')">' + E(m.m.slice(0, 3)) + '<br><b>' + Math.round(m.rate) + '</b></div>'; }).join('') + '</div>';
          el.innerHTML = '<p class="meta">Real DVSA figures for car driving tests, April 2025 to March 2026 (Great Britain average ' + nat + '%). Click a test centre to see more.</p>' + tbl +
            '<div class="tool"><h3 style="margin-top:0">' + E(sel) + '</h3><p><b>' + cy.rate + '%</b> of ' + Math.round(cy.tests).toLocaleString('en-GB') + ' tests passed, which is <b>' + (diff >= 0 ? diff + ' points above' : Math.abs(diff) + ' points below') + '</b> the GB average.<br>Men: <b>' + cy.male + '%</b> · Women: <b>' + cy.female + '%</b>' + (c.first ? '<br>First-attempt pass rate: <b>' + c.first.rate + '%</b> (GB ' + natF + '%) from ' + Math.round(c.first.attempts).toLocaleString('en-GB') + ' first attempts' : '') + '</p><h3>Pass rate by year</h3>' + trend + '<h3>Pass rate by month (2025/26)</h3>' + mstrip + (best ? '<p class="meta">Highest month: <b>' + E(best.m) + ' (' + best.rate + '%)</b>. Lowest: <b>' + E(worst.m) + ' (' + worst.rate + '%)</b>. Month-to-month changes are small and are not a guarantee.</p>' : '') + '</div>' +
            '<div class="tip"><b>Read this carefully</b>A higher or lower pass rate does not mean one centre is easier. Results depend on the candidates who take the test, how many are first-time, and how well they are prepared. Use this to understand the picture, then prepare for your own test with your instructor.</div><p class="meta">Source: DVSA car driving test data by test centre (DRT122A, DRT122C) on GOV.UK, published under the <a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/">Open Government Licence v3.0</a>. Check <a href="https://www.gov.uk/government/statistical-data-sets/car-driving-test-data-by-test-centre">GOV.UK</a> for updates. Your test centre may be listed under a different name when you book.</p>';
        }
        el.onclick = function (e) { var a = e.target.closest('a[data-c]'); if (a) { e.preventDefault(); sel = a.dataset.c; draw(); } };
        draw();
      }).catch(function () { el.innerHTML = '<p>Could not load the data. Please refresh.</p>'; });
    },
    gmfaults: function (el) {
      var FIX = { 'Junctions - observation': ['practical/junctions/tjunction', 'Look right, left and right again, and creep forward if your view is blocked.'], 'Mirrors - change direction': ['practical/position/msm', 'Check mirrors before signalling or changing direction, every time.'], 'Junctions - turning right': ['practical/junctions/tjunction', 'Position correctly, wait for a safe gap in oncoming traffic, and do not cut the corner.'], 'Response to signs - traffic lights': ['practical/junctions/lights-crossroads', 'Be ready to stop at amber and move only on green when the way is clear.'], 'Control - steering': ['practical/control/gears-steering', 'Use smooth pull-push steering and keep your eyes up.'], 'Move off - safely': ['practical/control/moving-off', 'Prepare, Observe, Move: check mirrors and blind spot every time.'], 'Response to signs - road markings': ['theory/signs/markings-signals', 'Learn lines and markings and read the road ahead.'], 'Response to signs - traffic signs': ['theory/signs/sign-shapes', 'Learn sign shapes and meanings and act on them in good time.'], 'Positioning - normal driving': ['practical/position/lane-discipline', 'Drive in the centre of your lane and position early for turns.'], 'Maintain progess - speed': ['practical/speed/speed-progress', 'Drive at a speed that suits the road, not too slowly, and make safe progress.'] };
      fetch('/academy/data/gm-test-centres.json?v=20261203').then(function (r) { return r.json(); }).then(function (D) {
        el.innerHTML = '<p class="meta">The 10 most common faults on car driving tests in Great Britain, April 2025 to March 2026 (DVSA data). Greater Manchester centres test to the same standard, so this is what examiners see most often.</p><ol>' + D.faults.map(function (f) { var fx = FIX[f.f] || [], name = f.f.replace('progess', 'progress'); return '<li style="margin:12px 0"><b>' + E(name) + '</b>' + (fx[1] ? '<br>' + E(fx[1]) : '') + (fx[0] ? '<br><a href="#/' + fx[0] + '">Learn how in the Academy →</a>' : '') + '</li>'; }).join('') + '</ol><p class="meta">Source: DVSA car driving test top 10 faults (DRT121F), Open Government Licence v3.0.</p>';
      }).catch(function () { el.innerHTML = '<p>Could not load the data. Please refresh.</p>'; });
    },
    p3score: function (el) {
      var C = [['Lesson planning', ['Understood what the pupil wanted and needed', 'Used a lesson structure that suited their experience', 'Chose suitable practice areas', 'Adapted the lesson when needed']], ['Risk management', ['Agreed who is responsible for risk', 'Gave clear instructions at the right time', 'Stayed aware of the surroundings and the pupil', 'Intervened at the right moment', 'Helped the pupil analyse risk', 'Helped the pupil take responsibility for risk']], ['Teaching and learning', ['Used a teaching style that fitted the pupil', 'Encouraged problem solving and ownership', 'Used examples to clarify learning', 'Gave accurate, complete technical information', 'Gave timely, useful feedback', 'Answered questions well', 'Summarised the lesson']]];
      var h = '<div class="tool"><p class="meta">Score each of the 17 areas from 0 to 3 for a practice lesson. This is our own self-assessment, not the DVSA form.</p>';
      C.forEach(function (c, ci) { h += '<h3>' + c[0] + '</h3>'; c[1].forEach(function (t, ti) { h += '<label>' + E(t) + '</label><select data-c="' + ci + '">' + [0, 1, 2, 3].map(function (n) { return '<option>' + n + '</option>'; }).join('') + '</select>'; }); });
      el.innerHTML = h + '<p><button class="btn" id="p3g">Add up</button></p><div id="p3o"></div></div>';
      $('p3g').onclick = function () { var t = [0, 0, 0], all = 0; el.querySelectorAll('select[data-c]').forEach(function (s) { var v = +s.value; t[+s.dataset.c] += v; all += v; }); var g = all >= 43 ? 'Grade A range' : all >= 31 ? 'Grade B range' : 'Fail range (below 31)'; var auto = t[1] <= 7 ? '<p><b>Warning:</b> a risk management score of 7 or less is an automatic fail on the real test.</p>' : ''; $('p3o').innerHTML = '<p>Total: <b>' + all + ' / 51</b> (' + g + ')<br>Lesson planning ' + t[0] + '/12, Risk management ' + t[1] + '/18, Teaching and learning ' + t[2] + '/21</p>' + auto + '<p class="meta">Check the current grade bands on gov.uk.</p>'; };
    }
  };

  /* ---------- search ---------- */
  var INDEX = null;
  function buildIndex() { INDEX = allPages().map(function (x) { var txt = (x.p.b || []).map(function (b) { return typeof b[1] === 'string' ? b[1] : Array.isArray(b[1]) && typeof b[1][0] === 'string' ? b[1].join(' ') : ''; }).join(' '); return { k: x.k, t: x.p.t, g: x.g.t, s: SECTIONS[x.s].t, txt: txt.toLowerCase() }; }); }
  var qi = $('q'), rs = $('results');
  qi.addEventListener('input', function () {
    var q = qi.value.trim().toLowerCase(); if (q.length < 2) { rs.hidden = true; return; } if (!INDEX) buildIndex();
    var terms = q.split(/\s+/), out = INDEX.map(function (x) { var sc = 0, hay = (x.t + ' ' + x.g).toLowerCase(); for (var i = 0; i < terms.length; i++) { var tt = terms[i]; if (hay.indexOf(tt) >= 0) sc += 5; else if (x.txt.indexOf(tt) >= 0) sc += 1; else return null; } return { x: x, sc: sc }; }).filter(Boolean).sort(function (a, b) { return b.sc - a.sc; }).slice(0, 12);
    rs.innerHTML = out.length ? out.map(function (r) { return '<a href="#/' + r.x.k + '">' + E(r.x.t) + '<small>' + E(r.x.s + ' · ' + r.x.g) + '</small></a>'; }).join('') : '<a>No results</a>'; rs.hidden = false;
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('.search')) rs.hidden = true; else if (e.target.closest('#results a[href]')) { rs.hidden = true; qi.value = ''; } });

  /* ---------- mobile menu ---------- */
  function closeMenu() { $('side').classList.remove('open'); $('scrim').classList.remove('show'); $('burger').setAttribute('aria-expanded', 'false'); }
  $('burger').onclick = function () { var o = $('side').classList.toggle('open'); $('scrim').classList.toggle('show', o); $('burger').setAttribute('aria-expanded', o ? 'true' : 'false'); };
  $('scrim').onclick = closeMenu;

  /* ---------- load content, then start ---------- */
  var FILES = ['theory-1', 'theory-2', 'practical-1', 'practical-2', 'tools'];
  if (adiOpen) FILES.push('adi-1', 'adi-2', 'adi-3');
  function load(i) { if (i >= FILES.length) { window.addEventListener('hashchange', route); route(); return; } var s = document.createElement('script'); s.src = '/academy/content/' + FILES[i] + '.js?v=20261203'; s.onload = s.onerror = function () { load(i + 1); }; document.head.appendChild(s); }
  load(0);
})();
