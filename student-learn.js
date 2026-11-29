/* DriveSQ Student app: the organised Learn hub (practical + theory) and saved mock-test history.
   Loaded after the main page script: it REPLACES renderLearnTab() and adds to the Theory Test Centre. All the app's own data (instructor ratings, ticked topics, questions) is used as it is. */
(function () {
  'use strict';
  var PCOLORS = { 'Routines & Procedures': '#D10A11', 'Junctions & Positioning': '#3b82f6', 'Manoeuvres': '#f59e0b', 'Independent Driving': '#22c55e', 'Theory & Awareness': '#a855f7' };
  var PICONS = { 'Routines & Procedures': 'bi-car-front', 'Junctions & Positioning': 'bi-signpost-split', 'Manoeuvres': 'bi-p-circle', 'Independent Driving': 'bi-compass', 'Theory & Awareness': 'bi-book' };
  var LEVELS = ['Not started', 'Introduced', 'Developing', 'Independent'], LCOL = ['#7d7d87', '#f87171', '#f5c518', '#4ade80'];
  var $ = function (id) { return document.getElementById(id); };
  var openGroups = {}, query = '', recorded = null;

  /* ---------- saved history (this device, per student) + a best-effort copy for the instructor ---------- */
  function key() { try { return 'dsq_learn_v1_' + (currentStudent && currentStudent.id || 'x'); } catch (e) { return 'dsq_learn_v1_x'; } }
  function load() { try { var v = JSON.parse(localStorage.getItem(key()) || 'null'); if (v && v.tests) return v; } catch (e) { } return { tests: [], cat: {}, wrong: [] }; }
  function save(s) { try { localStorage.setItem(key(), JSON.stringify(s)); } catch (e) { } }
  function record() {
    if (!window.mockQuestions || !mockQuestions.length || mockQuestions === recorded) return; recorded = mockQuestions;
    var s = load(), answered = 0, correct = 0, isTest = mockMode === 'test';
    mockQuestions.forEach(function (q, i) {
      var a = mockAnswers[i]; if (!isTest && (a === -1 || a === undefined)) return;   // practice: only questions they actually answered
      answered++; var c = (a === q.ans); if (c) correct++;
      var k = q.cat || 'other'; s.cat[k] = s.cat[k] || { c: 0, t: 0 }; s.cat[k].t++; if (c) s.cat[k].c++;
      var at = s.wrong.indexOf(q.id); if (c && at > -1) s.wrong.splice(at, 1); else if (!c && at < 0) s.wrong.unshift(q.id);
    });
    s.wrong = s.wrong.slice(0, 80);
    if (isTest && answered) {
      var testNo = null; try { var first = mockQuestions[0] && mockQuestions[0].id; testNo = first ? Math.floor((first - 1) / QUESTIONS_PER_TEST) + 1 : null; } catch (e) { }
      s.tests.unshift({ t: testNo, at: new Date().toISOString(), score: correct, total: mockQuestions.length, passed: correct >= PASS_MARK }); s.tests = s.tests.slice(0, 40);
      cloud(testNo, correct, mockQuestions.length, correct >= PASS_MARK);
    }
    save(s);
  }
  /* the instructor and admin screens read student_theory_mock_results; live columns: student_account_id, test_number, score, total_questions, passed, completed_at; a failure never reaches the student */
  function cloud(testNo, score, total, passed) {
    try {
      if (!currentStudent || !currentStudent.id || typeof sb === 'undefined') return;
      var a = { student_account_id: currentStudent.id, test_number: testNo, score: score, total_questions: total, passed: passed, completed_at: new Date().toISOString() }, b = { student_account_id: currentStudent.id, score: score, total_questions: total, passed: passed };
      sb.from('student_theory_mock_results').insert([a]).then(function (r) { if (r && r.error) return sb.from('student_theory_mock_results').insert([b]); }).then(function () { }, function () { });
    } catch (e) { }
  }
  var origShow = window.showMockResults;
  if (typeof origShow === 'function') window.showMockResults = function () { try { record(); } catch (e) { console.warn('learn history', e); } var r = origShow.apply(this, arguments); try { renderLearnTab(); } catch (e) { } return r; };

  /* ---------- pieces ---------- */
  function ring(pct, color, label, text) {
    var r = 27, c = 2 * Math.PI * r, off = c * (1 - Math.max(0, Math.min(1, pct)));
    return '<div class="lh-ring"><svg viewBox="0 0 64 64"><circle class="bg" cx="32" cy="32" r="' + r + '"/><circle class="fg" cx="32" cy="32" r="' + r + '" stroke="' + color + '" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '"/></svg><div class="num">' + text + '</div><small>' + label + '</small></div>';
  }
  function ratings() { var m = {}; (typeof studentTopics !== 'undefined' ? studentTopics : []).forEach(function (t) { m[t.topic_name] = t.rating || 0; }); return m; }
  function firstName(n) { return String(n || '').trim().split(/\s+/)[0] || ''; }
  function waAsk(topic) {
    var ph = ''; try { ph = (instrData && instrData.phone) || ''; } catch (e) { } if (!ph) return '';
    var msg = 'Hi ' + firstName(instrData.full_name) + ', could we go over "' + topic + '" in my next lesson? Thanks! ' + firstName(currentStudent && currentStudent.name);
    return 'https://wa.me/44' + String(ph).replace(/\s/g, '').replace(/^0/, '') + '?text=' + encodeURIComponent(msg);
  }
  function weakestCat(s) { var w = null; Object.keys(CAT_NAMES).forEach(function (k) { var c = s.cat[k]; if (c && c.t >= 3) { var p = c.c / c.t; if (!w || p < w.p) w = { k: k, p: p }; } }); return w; }
  function theoryTotals() { var total = 0, ticked = 0; THEORY_SECTIONS.forEach(function (g) { g.topics.forEach(function (t) { total++; if (theoryTicks[t.name]) ticked++; }); }); return { total: total, ticked: ticked }; }

  /* ---------- the hub at the top of the Learn tab ---------- */
  function hub() {
    var rm = ratings(), P = PRACTICAL_TOPICS_WITH_URLS, started = P.filter(function (t) { return rm[t.name] >= 1; }).length, indep = P.filter(function (t) { return rm[t.name] >= 3; }).length;
    var T = theoryTotals(), s = load(), taken = s.tests.length, passed = s.tests.filter(function (t) { return t.passed; }).length, best = s.tests.reduce(function (m, t) { return Math.max(m, t.score); }, 0);
    var next = null;
    var unread = null; THEORY_SECTIONS.some(function (g) { return g.topics.some(function (t) { if (!theoryTicks[t.name]) { unread = t; return true; } }); });
    if (unread) next = { icon: 'bi-book', t: 'Read next: ' + unread.name, sub: 'Theory reading · tap to open the guide', href: unread.url };
    else if (!taken) next = { icon: 'bi-lightning-charge', t: 'Try a Quick 5 practice', sub: 'Five questions with instant feedback', js: 'startQuickPractice()' };
    else { var w = weakestCat(s); next = w ? { icon: 'bi-bullseye', t: 'Practise your weakest topic: ' + CAT_NAMES[w.k], sub: Math.round(w.p * 100) + '% correct so far', js: "openMockTest();startPractice('" + w.k + "',10)" } : { icon: 'bi-clipboard-check', t: 'Take a full mock test', sub: '50 questions · 57 minutes', js: 'openMockTest()' }; }
    var nextHtml = next.href ? '<a class="lh-next" href="' + esc(next.href) + '" target="_blank" rel="noopener">' : '<div class="lh-next" role="button" tabindex="0" onclick="' + next.js + '">';
    nextHtml += '<i class="bi ' + next.icon + '"></i><div style="flex:1"><b>' + esc(next.t) + '</b><small>' + esc(next.sub) + '</small></div><i class="bi bi-chevron-right" style="font-size:.9rem;color:var(--txt3)"></i>' + (next.href ? '</a>' : '</div>');
    return '<div class="lh-card lh-hero"><h3><i class="bi bi-stars" style="color:var(--gold)"></i>Your learning</h3><div class="lh-rings">' +
      ring(P.length ? started / P.length : 0, '#D10A11', 'Practical', started + '/' + P.length) +
      ring(T.total ? T.ticked / T.total : 0, '#3b82f6', 'Theory read', T.ticked + '/' + T.total) +
      ring(taken ? Math.min(1, best / QUESTIONS_PER_TEST) : 0, passed ? '#4ade80' : '#f5c518', 'Best mock', taken ? best + '/' + QUESTIONS_PER_TEST : '–') + '</div>' + nextHtml + '</div>' +
      '<div class="lh-search"><i class="bi bi-search"></i><input id="lhSearch" type="search" placeholder="Search a topic, e.g. roundabouts" aria-label="Search topics" autocomplete="off" value="' + esc(query) + '"/></div>';
  }

  /* ---------- practical ---------- */
  function practical() {
    var rm = ratings(), groups = {}; PRACTICAL_TOPICS_WITH_URLS.forEach(function (t) { (groups[t.group] = groups[t.group] || []).push(t); });
    var focus = PRACTICAL_TOPICS_WITH_URLS.filter(function (t) { return rm[t.name] === 1 || rm[t.name] === 2; }).slice(0, 3), focusTitle = 'Focus now';
    if (!focus.length) { focus = PRACTICAL_TOPICS_WITH_URLS.filter(function (t) { return !rm[t.name]; }).slice(0, 3); focusTitle = 'Good places to start'; }
    var h = '<div class="lh-tools"><button type="button" id="lhExpand"><i class="bi bi-arrows-expand me-1"></i>Open all</button><button type="button" id="lhCollapse"><i class="bi bi-arrows-collapse me-1"></i>Close all</button></div>';
    if (focus.length) h += '<div class="lh-focus"><h4><i class="bi bi-bullseye" style="color:var(--red)"></i>' + focusTitle + '</h4><div class="lh-chips">' + focus.map(function (t) { return topicCard(t, rm[t.name] || 0, true); }).join('') + '</div></div>';
    h += Object.keys(groups).map(function (g) {
      var list = groups[g], st = list.filter(function (t) { return rm[t.name] >= 1; }).length, pct = list.length ? Math.round(st / list.length * 100) : 0, col = PCOLORS[g] || '#D10A11', open = openGroups[g] || !!query;
      return '<div class="lh-grp' + (open ? ' open' : '') + '" data-g="' + esc(g) + '"><div class="lh-grp-h" role="button" tabindex="0" aria-expanded="' + open + '"><div class="lh-grp-ico" style="background:' + col + '22;color:' + col + '"><i class="bi ' + (PICONS[g] || 'bi-book') + '"></i></div><div class="lh-grp-t"><b>' + esc(g) + '</b><div class="lh-bar"><i style="width:' + pct + '%;background:' + col + '"></i></div><small>' + st + ' of ' + list.length + ' started with your instructor</small></div><i class="bi bi-chevron-down lh-chev"></i></div><div class="lh-grp-b">' + list.map(function (t) { return topicCard(t, rm[t.name] || 0, false); }).join('') + '</div></div>';
    }).join('') + '<div class="lh-none" id="lhNoneP">No practical topics match your search.</div>';
    return h;
  }
  function topicCard(t, r, compact) {
    var ask = waAsk(t.name);
    return '<div class="lh-topic" data-name="' + esc(t.name.toLowerCase()) + '"><div class="row1"><b>' + esc(t.name) + '</b><span class="lh-chip" style="color:' + LCOL[r] + ';border-color:' + LCOL[r] + '66">' + LEVELS[r] + '</span></div>' +
      (t.tip && !compact ? '<p>' + esc(t.tip) + '</p>' : '') + '<div class="lh-acts"><a class="lh-act" href="' + esc(t.url) + '" target="_blank" rel="noopener"><i class="bi bi-book"></i>Read the guide</a>' + (ask ? '<a class="lh-act wa" href="' + ask + '" target="_blank" rel="noopener"><i class="bi bi-whatsapp"></i>Ask my instructor</a>' : '') + '</div></div>';
  }

  /* ---------- theory ---------- */
  function theoryCard() {
    var s = load(), taken = s.tests.length, passed = s.tests.filter(function (t) { return t.passed; }).length, best = s.tests.reduce(function (m, t) { return Math.max(m, t.score); }, 0), wrong = s.wrong.length;
    var last = s.tests.slice(0, 8).reverse(), trend = last.length ? '<div class="lh-trend" title="Your last mock tests">' + last.map(function (t) { return '<i style="height:' + Math.max(8, Math.round(t.score / QUESTIONS_PER_TEST * 100)) + '%;background:' + (t.passed ? '#4ade80' : '#f87171') + '" title="' + t.score + '/' + t.total + '"></i>'; }).join('') + '</div>' : '';
    var w = weakestCat(s);
    return '<div class="lh-card lh-tc"><h3 style="font-family:Oswald,sans-serif;font-size:1rem;margin:0;display:flex;align-items:center;gap:8px"><i class="bi bi-journal-check" style="color:var(--red)"></i>Theory Test Centre</h3>' +
      '<div class="lh-stats"><div class="lh-stat"><b>' + taken + '</b><small>Mocks taken</small></div><div class="lh-stat"><b>' + passed + '</b><small>Passed</small></div><div class="lh-stat"><b>' + (taken ? best + '/' + QUESTIONS_PER_TEST : '–') + '</b><small>Best score</small></div></div>' + trend +
      '<div class="lh-btns"><button class="primary" type="button" onclick="startQuickPractice()"><i class="bi bi-lightning-charge"></i>Quick 5</button><button type="button" onclick="openMockTest()"><i class="bi bi-clipboard-check"></i>Mock tests</button>' +
      '<button type="button" onclick="lhReview()"' + (wrong ? '' : ' disabled') + '><i class="bi bi-arrow-repeat"></i>Review mistakes' + (wrong ? ' (' + wrong + ')' : '') + '</button><button type="button" onclick="' + (w ? "openMockTest();startPractice('" + w.k + "',10)" : 'openMockTest()') + '"><i class="bi bi-bullseye"></i>' + (w ? 'Weakest topic' : 'Practise by topic') + '</button></div></div>';
  }
  function theoryList() {
    var h = '';
    THEORY_SECTIONS.forEach(function (g) {
      var done = g.topics.filter(function (t) { return theoryTicks[t.name]; }).length;
      h += '<div class="lh-tgroup"><div class="gh"><span style="width:10px;height:10px;border-radius:50%;background:' + g.color + ';flex:none"></span>' + esc(g.group) + '<em>' + done + ' / ' + g.topics.length + ' read</em></div>';
      g.topics.forEach(function (t) {
        var ck = !!theoryTicks[t.name];
        h += '<div class="theory-row lh-trow" data-name="' + esc(t.name.toLowerCase()) + '" onclick="toggleTheoryTick(\'' + jsEsc(t.name) + '\',this)"><div class="theory-check ' + (ck ? 'checked' : '') + '" id="tc-' + t.name.replace(/\s/g, '-').replace(/[^a-zA-Z0-9-]/g, '') + '">' + (ck ? '<i class="bi bi-check-lg"></i>' : '') + '</div><a href="' + esc(t.url) + '" target="_blank" rel="noopener" onclick="event.stopPropagation()" style="flex:1;font-size:.82rem;color:var(--txt2);text-decoration:none">' + esc(t.name) + '</a><a href="' + esc(t.url) + '" target="_blank" rel="noopener" onclick="event.stopPropagation()" style="font-size:.65rem;color:var(--red);white-space:nowrap;flex-shrink:0">Read →</a></div>';
      });
      h += '</div>';
    });
    return h + '<div class="lh-none" id="lhNoneT">No theory topics match your search.</div>';
  }

  /* ---------- search ---------- */
  function filter() {
    var q = query.trim().toLowerCase(), any = { p: false, t: false };
    document.querySelectorAll('#learnPracticalCards .lh-topic').forEach(function (e) { var hit = !q || e.dataset.name.indexOf(q) > -1; e.style.display = hit ? '' : 'none'; if (hit && !e.closest('.lh-focus')) any.p = true; });
    document.querySelectorAll('#learnPracticalCards .lh-grp').forEach(function (g) { var has = Array.prototype.some.call(g.querySelectorAll('.lh-topic'), function (e) { return e.style.display !== 'none'; }); g.style.display = has ? '' : 'none'; if (q && has) g.classList.add('open'); });
    var f = document.querySelector('#learnPracticalCards .lh-focus'); if (f) f.style.display = q ? 'none' : '';
    document.querySelectorAll('#theoryTopics .lh-trow').forEach(function (e) { var hit = !q || e.dataset.name.indexOf(q) > -1; e.style.display = hit ? '' : 'none'; if (hit) any.t = true; });
    document.querySelectorAll('#theoryTopics .lh-tgroup').forEach(function (g) { var has = Array.prototype.some.call(g.querySelectorAll('.lh-trow'), function (e) { return e.style.display !== 'none'; }); g.style.display = has ? '' : 'none'; });
    var np = $('lhNoneP'), nt = $('lhNoneT'); if (np) np.style.display = q && !any.p ? 'block' : 'none'; if (nt) nt.style.display = q && !any.t ? 'block' : 'none';
  }

  /* ---------- the new renderLearnTab (same containers and same data as before) ---------- */
  window.renderLearnTab = function () {
    var host = $('panel-learn'); if (!host) return;
    var hubEl = $('lhHub'); if (!hubEl) { hubEl = document.createElement('div'); hubEl.id = 'lhHub'; hubEl.className = 'lh-hub'; var pills = host.querySelector('.learn-pills'); host.insertBefore(hubEl, pills); }
    document.querySelectorAll('#learnPracticalCards .lh-grp.open').forEach(function (g) { openGroups[g.dataset.g] = true; });
    document.querySelectorAll('#learnPracticalCards .lh-grp:not(.open)').forEach(function (g) { delete openGroups[g.dataset.g]; });
    var keepSearch = document.activeElement && document.activeElement.id === 'lhSearch';
    hubEl.innerHTML = hub();
    $('learnPracticalCards').innerHTML = practical();
    $('theoryTopics').innerHTML = theoryList();
    var tc = $('lhTheoryCard'); if (!tc) { tc = document.createElement('div'); tc.id = 'lhTheoryCard'; tc.style.marginBottom = '12px'; $('learnTheory').insertBefore(tc, $('learnTheory').firstChild); }
    tc.innerHTML = theoryCard();
    /* the old "Open Theory Test Centre" box is replaced by the card above */
    document.querySelectorAll('#learnTheory button[onclick="openMockTest()"]').forEach(function (bt) { if (!bt.closest('#lhTheoryCard')) { var box = bt.parentElement; if (box && box !== $('learnTheory')) box.style.display = 'none'; } });
    var T = theoryTotals(); if ($('theoryTickCount')) $('theoryTickCount').textContent = T.ticked + ' / ' + T.total + ' ticked'; if ($('theoryProgFill')) $('theoryProgFill').style.width = (T.total ? Math.round(T.ticked / T.total * 100) : 0) + '%';
    var si = $('lhSearch'); if (si) { si.addEventListener('input', function () { query = si.value; filter(); }); if (keepSearch) { si.focus(); try { si.setSelectionRange(si.value.length, si.value.length); } catch (e) { } } }
    var ex = $('lhExpand'), co = $('lhCollapse'); if (ex) ex.onclick = function () { document.querySelectorAll('#learnPracticalCards .lh-grp').forEach(function (g) { g.classList.add('open'); }); }; if (co) co.onclick = function () { document.querySelectorAll('#learnPracticalCards .lh-grp').forEach(function (g) { g.classList.remove('open'); }); };
    document.querySelectorAll('#learnPracticalCards .lh-grp-h').forEach(function (hd) { var tg = function () { var g = hd.parentElement; g.classList.toggle('open'); hd.setAttribute('aria-expanded', g.classList.contains('open')); }; hd.addEventListener('click', tg); hd.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tg(); } }); });
    if (query) filter();
  };

  /* ---------- review my mistakes: practise the questions they got wrong ---------- */
  window.lhReview = function () {
    var s = load(), bank = window.THEORY_BANK || [], qs = bank.filter(function (q) { return s.wrong.indexOf(q.id) > -1; }); if (!qs.length) { showToast('No mistakes to review yet. Do a practice or a mock test first.'); return; }
    mockMode = 'practice'; mockQuestions = shuffleArr(qs.slice()); mockAnswers = new Array(mockQuestions.length).fill(-1); mockCurrent = 0; mockTimeLeft = TEST_TIME; practiceStats = { correct: 0, wrong: 0 };
    document.getElementById('mockTestInner').innerHTML = ''; openModal('mockTestModal'); renderMockQuestion();
  };

  /* ---------- the Theory Test Centre home: add "your results" on top ---------- */
  var origHome = window.renderMockHome;
  if (typeof origHome === 'function') window.renderMockHome = function () {
    var base = origHome.apply(this, arguments), s = load(), tot = 0; Object.keys(s.cat).forEach(function (k) { tot += s.cat[k].t; });
    if (!tot && !s.tests.length) return base;
    var bars = Object.keys(CAT_NAMES).map(function (k) { var c = s.cat[k]; if (!c || !c.t) return ''; var p = Math.round(c.c / c.t * 100); return '<div class="lh-cat"><span class="n">' + esc(CAT_NAMES[k]) + '</span><div class="lh-bar"><i style="width:' + p + '%;background:' + (CAT_COLORS[k] || '#888') + '"></i></div><em style="color:' + (p >= 80 ? '#4ade80' : p >= 60 ? '#f5c518' : '#f87171') + '">' + p + '%</em></div>'; }).join('');
    var card = '<div class="lh-card" style="margin:0 0 16px"><div class="lh-h"><i class="bi bi-graph-up" style="color:var(--red)"></i>Your results</div><div class="lh-cats">' + bars + '</div>' + (s.wrong.length ? '<div class="lh-btns" style="margin-top:12px;grid-template-columns:1fr"><button type="button" class="primary" onclick="lhReview()"><i class="bi bi-arrow-repeat"></i>Review my mistakes (' + s.wrong.length + ')</button></div>' : '') + '</div>';
    return base.replace('<div style="display:flex;gap:12px;margin-bottom:20px;flex-wrap:wrap">', card + '<div style="display:flex;gap:12px;margin-bottom:20px;flex-wrap:wrap">');
  };

  /* the app may already have drawn the old version before this file ran */
  try { if ($('panel-learn') && typeof studentTopics !== 'undefined') renderLearnTab(); } catch (e) { console.warn('learn hub', e); }
})();
