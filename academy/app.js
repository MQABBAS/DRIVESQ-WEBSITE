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
  if (adiOpen) FILES.push('adi-1', 'adi-2');
  function load(i) { if (i >= FILES.length) { window.addEventListener('hashchange', route); route(); return; } var s = document.createElement('script'); s.src = '/academy/content/' + FILES[i] + '.js?v=20261203'; s.onload = s.onerror = function () { load(i + 1); }; document.head.appendChild(s); }
  load(0);
})();
