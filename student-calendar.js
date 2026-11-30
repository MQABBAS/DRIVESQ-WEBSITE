/* DriveSQ Student Portal: "Calendar" tab.
   - A week view (Mon-Sun) with the student's booked, confirmed, past and upcoming lessons.
   - Tap a day to see its lessons and to pick a time to REQUEST a lesson. The request goes to the instructor as a chat message
     with an "Add to my calendar" button (instructor portal) plus a push alert, and can also be sent by WhatsApp.
   Uses the page's own globals: sb, currentStudent, studentLessons, instrData, todayKey, esc, showToast, pushToInstructor. */
(function () {
  'use strict';
  var DAY = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  var DAYFULL = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var FIRST = 7 * 60, LAST = 19 * 60 + 30, STEP = 30;                 // request slots 07:00 to 19:30
  var st = { weekStart: null, sel: null, dur: 2, time: null, busy: {}, conf: {}, loaded: '', dir: 0 };

  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function key(d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  function parse(k) { return new Date(k + 'T12:00:00'); }
  function mondayOf(d) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12); var w = (x.getDay() + 6) % 7; x.setDate(x.getDate() - w); return x; }
  function addDays(d, n) { var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }
  function mins(t) { var m = /^(\d{1,2}):(\d{2})/.exec(t || ''); return m ? (+m[1]) * 60 + (+m[2]) : null; }
  function hhmm(m) { return p2(Math.floor(m / 60)) + ':' + p2(m % 60); }
  function hrs(h) { h = +h || 1; return (h % 1 ? String(Math.round(h * 100) / 100) : String(h)) + (h === 1 ? ' hr' : ' hrs'); }
  function $(id) { return document.getElementById(id); }
  function nowMins() { var n = new Date(); return n.getHours() * 60 + n.getMinutes(); }
  /* the page declares these with let, so they are globals but not window properties */
  function CS() { try { return typeof currentStudent !== 'undefined' ? currentStudent : null; } catch (e) { return null; } }
  function IN() { try { return typeof instrData !== 'undefined' ? instrData : null; } catch (e) { return null; } }
  function SL() { try { return typeof studentLessons !== 'undefined' ? studentLessons : []; } catch (e) { return []; } }
  function reqKey() { return 'dsq_lesson_reqs_' + ((CS() && CS().id) || ''); }
  function reqs() { try { return JSON.parse(localStorage.getItem(reqKey()) || '[]'); } catch (e) { return []; } }
  function saveReqs(a) { try { localStorage.setItem(reqKey(), JSON.stringify(a.slice(-30))); } catch (e) { } }

  function css() {
    if ($('dsqCalCss')) return;
    var s = document.createElement('style'); s.id = 'dsqCalCss';
    s.textContent =
      '.cal-wrap{max-width:760px;margin:0 auto}' +
      '.cal-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:2px 0 12px}' +
      '.cal-title{font-family:Oswald,sans-serif;font-size:1.05rem;font-weight:700;color:var(--txt);line-height:1.15}' +
      '.cal-sub{font-size:.7rem;color:var(--txt2);margin-top:1px}' +
      '.cal-nav{display:flex;gap:6px;align-items:center}' +
      '.cal-btn{background:var(--dk2);border:1px solid var(--bdr);color:var(--txt);border-radius:10px;min-width:40px;height:40px;padding:0 12px;font-size:.78rem;font-weight:700;cursor:pointer;transition:transform .15s,border-color .2s,background .2s;display:inline-flex;align-items:center;justify-content:center;gap:5px}' +
      '.cal-btn:hover{border-color:var(--gold)}.cal-btn:active{transform:scale(.94)}' +
      '.cal-week{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin-bottom:14px}' +
      '.cal-week.go-next{animation:calNext .38s cubic-bezier(.2,.8,.2,1) both}.cal-week.go-prev{animation:calPrev .38s cubic-bezier(.2,.8,.2,1) both}' +
      '@keyframes calNext{from{opacity:0;transform:translateX(26px)}to{opacity:1;transform:none}}@keyframes calPrev{from{opacity:0;transform:translateX(-26px)}to{opacity:1;transform:none}}' +
      '.cal-day{position:relative;background:var(--dk2);border:1px solid var(--bdr);border-radius:14px;padding:9px 2px 8px;text-align:center;cursor:pointer;transition:transform .18s,border-color .2s,background .2s,box-shadow .2s;animation:calIn .45s cubic-bezier(.2,.8,.2,1) both;min-height:84px;display:flex;flex-direction:column;align-items:center;gap:3px;color:var(--txt);font-family:inherit}' +
      '.cal-day:hover{transform:translateY(-2px);border-color:rgba(245,197,24,.45)}.cal-day:active{transform:scale(.96)}' +
      '@keyframes calIn{from{opacity:0;transform:translateY(10px) scale(.96)}to{opacity:1;transform:none}}' +
      '.cal-dn{font-size:.58rem;letter-spacing:.08em;text-transform:uppercase;color:var(--txt2);font-weight:700}' +
      '.cal-dd{font-family:Oswald,sans-serif;font-size:1.15rem;font-weight:700;line-height:1}' +
      '.cal-day.is-past{opacity:.62}' +
      '.cal-day.is-today{border-color:var(--red)}.cal-day.is-today .cal-dd{color:var(--red)}' +
      '.cal-day.is-sel{background:linear-gradient(160deg,rgba(209,10,17,.22),rgba(245,197,24,.08));border-color:var(--gold);box-shadow:0 6px 22px rgba(245,197,24,.14);opacity:1}' +
      '.cal-dots{display:flex;gap:3px;justify-content:center;flex-wrap:wrap;min-height:8px}' +
      '.cal-dot{width:7px;height:7px;border-radius:50%;background:var(--gold)}.cal-dot.done{background:#6b7280}.cal-dot.ok{background:var(--green)}.cal-dot.req{background:transparent;border:1.5px dashed var(--gold)}' +
      '.cal-cnt{font-size:.54rem;color:var(--txt2);font-weight:700}' +
      '.cal-card{background:var(--dk2);border:1px solid var(--bdr);border-radius:16px;padding:14px;margin-bottom:12px;animation:calIn .4s ease both}' +
      '.cal-h{font-family:Oswald,sans-serif;font-size:.92rem;font-weight:700;color:var(--txt);margin-bottom:8px;display:flex;align-items:center;justify-content:space-between;gap:8px}' +
      '.cal-lesson{display:flex;align-items:center;gap:12px;padding:11px 12px;border-radius:12px;background:var(--dk3);border:1px solid var(--bdr);margin-bottom:8px;border-left:4px solid var(--gold);animation:calIn .4s ease both}' +
      '.cal-lesson.past{border-left-color:#6b7280;opacity:.8}.cal-lesson.ok{border-left-color:var(--green)}.cal-lesson.req{border-left-style:dashed}' +
      '.cal-lt{font-family:Oswald,sans-serif;font-size:1rem;font-weight:700;min-width:58px;color:var(--txt)}' +
      '.cal-lm{flex:1;min-width:0;font-size:.76rem;color:var(--txt2);line-height:1.35}.cal-lm b{color:var(--txt);font-weight:700}' +
      '.cal-tag{font-size:.58rem;font-weight:800;padding:3px 8px;border-radius:99px;white-space:nowrap;letter-spacing:.02em}' +
      '.cal-tag.ok{background:rgba(37,211,102,.14);color:#4ade80}.cal-tag.wait{background:rgba(245,197,24,.14);color:var(--gold)}.cal-tag.past{background:rgba(107,114,128,.2);color:var(--txt2)}.cal-tag.req{background:rgba(245,197,24,.08);color:var(--gold);border:1px dashed rgba(245,197,24,.5)}' +
      '.cal-side{display:flex;flex-direction:column;align-items:flex-end;gap:6px}.cal-acts2{display:flex;gap:5px}.cal-mini{border:1px solid var(--bdr);background:transparent;color:var(--txt);border-radius:8px;font-size:.62rem;font-weight:800;padding:5px 9px;cursor:pointer;font-family:inherit;transition:transform .15s,border-color .2s}.cal-mini:hover{border-color:var(--gold)}.cal-mini:active{transform:scale(.94)}.cal-mini.ok{background:var(--green);border-color:var(--green);color:#06210f}' +
      '.cal-block{background:linear-gradient(135deg,rgba(209,10,17,.13),rgba(245,197,24,.07));border:1px solid var(--bdr);border-radius:16px;padding:12px 14px;margin-bottom:12px;animation:calIn .4s ease both}.cal-bk-top{display:flex;justify-content:space-between;align-items:center;font-size:.8rem;margin-bottom:8px;color:var(--txt)}.cal-bk-t{font-weight:700}.cal-bk-bar{height:8px;border-radius:99px;background:rgba(128,128,128,.25);overflow:hidden}.cal-bk-bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#22c55e,#60a5fa);transition:width .6s cubic-bezier(.2,.8,.2,1)}.cal-bk-row{display:flex;gap:12px;flex-wrap:wrap;font-size:.7rem;color:var(--txt2);margin-top:7px}.cal-bk-warn{font-size:.72rem;color:#f59e0b;margin-top:7px}' +
      '.cal-empty{text-align:center;color:var(--txt2);font-size:.8rem;padding:14px 6px}' +
      '.cal-seg{display:inline-flex;background:var(--dk3);border:1px solid var(--bdr);border-radius:11px;padding:3px;gap:2px}' +
      '.cal-seg button{border:0;background:transparent;color:var(--txt2);font-weight:700;font-size:.74rem;padding:7px 12px;border-radius:8px;cursor:pointer;transition:all .18s;font-family:inherit}' +
      '.cal-seg button.on{background:var(--red);color:#fff;box-shadow:0 3px 10px rgba(209,10,17,.35)}' +
      '.cal-slots{display:grid;grid-template-columns:repeat(4,1fr);gap:7px;margin-top:10px}' +
      '@media(min-width:560px){.cal-slots{grid-template-columns:repeat(6,1fr)}}' +
      '.cal-slot{border:1px solid var(--bdr);background:var(--dk3);color:var(--txt);border-radius:10px;padding:10px 0;font-size:.8rem;font-weight:700;cursor:pointer;transition:transform .15s,border-color .2s,background .2s,box-shadow .2s;font-family:inherit;animation:calIn .35s ease both}' +
      '.cal-slot:hover:not(:disabled){border-color:var(--gold);transform:translateY(-1px)}.cal-slot:active:not(:disabled){transform:scale(.94)}' +
      '.cal-slot.on{background:linear-gradient(135deg,var(--red),#8f070c);border-color:var(--red);color:#fff;box-shadow:0 6px 18px rgba(209,10,17,.35)}' +
      '.cal-slot:disabled{opacity:.32;cursor:not-allowed;text-decoration:line-through}' +
      '.cal-sum{margin-top:14px;padding:12px;border-radius:14px;background:linear-gradient(135deg,rgba(209,10,17,.14),rgba(245,197,24,.07));border:1px solid rgba(245,197,24,.35);animation:calIn .35s ease both}' +
      '.cal-sum-t{font-size:.84rem;color:var(--txt);font-weight:700;margin-bottom:10px;display:flex;gap:8px;align-items:center}' +
      '.cal-acts{display:grid;grid-template-columns:1fr 1fr;gap:8px}' +
      '.cal-send,.cal-wa{border:0;border-radius:12px;padding:12px 8px;font-weight:800;font-size:.8rem;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;text-decoration:none;transition:transform .15s,filter .2s;font-family:inherit}' +
      '.cal-send{background:var(--gold);color:#111}.cal-wa{background:var(--green);color:#06210f}' +
      '.cal-send:hover,.cal-wa:hover{filter:brightness(1.07)}.cal-send:active,.cal-wa:active{transform:scale(.96)}.cal-send:disabled{opacity:.6}' +
      '.cal-one{margin-top:8px;font-size:.7rem;color:var(--gold);background:rgba(245,197,24,.08);border:1px dashed rgba(245,197,24,.45);border-radius:10px;padding:7px 10px;line-height:1.4;animation:calIn .3s ease both}.cal-note{font-size:.66rem;color:var(--txt2);margin-top:9px;line-height:1.45;text-align:center}' +
      '.cal-legend{display:flex;gap:12px;flex-wrap:wrap;justify-content:center;font-size:.62rem;color:var(--txt2);margin:4px 0 2px}.cal-legend span{display:inline-flex;align-items:center;gap:5px}' +
      '.cal-ok-pop{animation:calPop .5s cubic-bezier(.2,1.4,.4,1) both}@keyframes calPop{0%{transform:scale(.6);opacity:0}100%{transform:scale(1);opacity:1}}' +
      '@media(max-width:420px){.cal-day{padding:8px 0 7px;min-height:78px;border-radius:12px}.cal-week{gap:4px}.cal-lt{min-width:50px;font-size:.92rem}}' +
      '@media(prefers-reduced-motion:reduce){.cal-week,.cal-day,.cal-card,.cal-lesson,.cal-slot,.cal-sum,.cal-ok-pop{animation:none!important}.cal-day,.cal-slot,.cal-btn{transition:none!important}}';
    document.head.appendChild(s);
  }

  /* ---------- data ---------- */
  function myLessons() { return (SL() || []).filter(function (l) { return l && l.lesson_date; }); }
  function lessonsOn(k) { return myLessons().filter(function (l) { return l.lesson_date === k; }).sort(function (a, b) { return (a.start_time || '').localeCompare(b.start_time || ''); }); }
  function pendingOn(k) {
    var mine = lessonsOn(k), today = key(new Date());
    return reqs().filter(function (r) { return r.date === k && r.date >= today && !mine.some(function (l) { return (l.start_time || '').slice(0, 5) === r.time; }); });
  }
  function lessonState(l) {
    var today = key(new Date());
    var past = l.lesson_date < today || (l.lesson_date === today && mins(l.start_time) !== null && mins(l.start_time) + (+l.duration_hours || 1) * 60 <= nowMins());
    if (past) return 'past';
    return st.conf[l.id] ? 'ok' : 'wait';
  }
  async function loadWeekData() {
    var a = key(st.weekStart), b = key(addDays(st.weekStart, 6)), tag = a;
    if (st.loaded === tag) return;
    try { if (typeof loadLessons === 'function') await loadLessons(); } catch (e) { }
    var ids = myLessons().filter(function (l) { return l.lesson_date >= a && l.lesson_date <= b; }).map(function (l) { return l.id; });
    st.conf = {};
    try {
      if (ids.length) { var c = await sb.from('lesson_confirmations').select('lesson_id,student_confirmed').in('lesson_id', ids); (c.data || []).forEach(function (r) { if (r.student_confirmed) st.conf[r.lesson_id] = true; }); }
    } catch (e) { }
    st.busy = {};
    try {
      if (CS() && CS().instructor_id) {
        var r = await sb.from('lessons').select('lesson_date,start_time,duration_hours').eq('instructor_id', CS().instructor_id).gte('lesson_date', a).lte('lesson_date', b);
        (r.data || []).forEach(function (l) { var s = mins(l.start_time); if (s === null) return; (st.busy[l.lesson_date] = st.busy[l.lesson_date] || []).push([s, s + (+l.duration_hours || 1) * 60]); });
      }
    } catch (e) { }
    st.loaded = tag;
  }

  /* the lesson block (hours bought, done and left): same numbers as the Home card, shown here too so the calendar and the hours sit together */
  function drawBlock() {
    var el = $('calBlock'); if (!el) return; var b = window._dsqBlock;
    if (!b || !(b.bh > 0)) { el.innerHTML = ''; return; }
    function h(v) { v = Math.round((+v || 0) * 100) / 100; return (v % 1 ? v.toFixed(2).replace(/0$/, '') : v) + 'h'; }
    var left = Math.max(0, b.left), col = b.left <= 0 ? '#f87171' : b.left <= 2 ? '#f59e0b' : '#4ade80', pct = Math.max(0, Math.min(100, Math.round((b.uh + b.ah) / b.bh * 100)));
    el.innerHTML = '<div class="cal-block"><div class="cal-bk-top"><span class="cal-bk-t"><i class="bi bi-wallet2 me-1" style="color:var(--gold)"></i>Your lesson block</span><b style="color:' + col + '">' + h(left) + ' left</b></div>' +
      '<div class="cal-bk-bar"><i style="width:' + pct + '%"></i></div><div class="cal-bk-row"><span>🟢 Done ' + h(b.uh) + '</span><span>🔵 Booked ' + h(b.ah) + '</span><span>⚪ Block ' + h(b.bh) + '</span></div>' +
      (b.left <= 2 && b.left > 0 ? '<div class="cal-bk-warn">Nearly used up. Ask your instructor about booking more.</div>' : b.left <= 0 ? '<div class="cal-bk-warn">Block used up. Ask your instructor about booking more.</div>' : '') + '</div>';
  }

  /* ---------- render ---------- */
  function renderShell() {
    var el = $('calRoot'); if (!el || el.getAttribute('data-ready')) return;
    el.setAttribute('data-ready', '1');
    el.innerHTML = '<div class="cal-wrap">' +
      '<div class="cal-head"><div><div class="cal-title"><i class="bi bi-calendar-week me-2" style="color:var(--red)"></i>My Calendar</div><div class="cal-sub" id="calRange"></div></div>' +
      '<div class="cal-nav"><button class="cal-btn" id="calPrev" aria-label="Previous week"><i class="bi bi-chevron-left"></i></button><button class="cal-btn" id="calToday">Today</button><button class="cal-btn" id="calNext" aria-label="Next week"><i class="bi bi-chevron-right"></i></button></div></div>' +
      '<div id="calBlock"></div><div id="calNudge"></div><div class="cal-week" id="calWeek"></div>' +
      '<div class="cal-legend"><span><i class="cal-dot"></i>Booked</span><span><i class="cal-dot ok"></i>Confirmed</span><span><i class="cal-dot done"></i>Past</span><span><i class="cal-dot req"></i>Requested</span></div>' +
      '<div id="calDay"></div><div id="calAsk" style="margin-top:6px"></div></div>';
    try { if (window.dsqAskCard) window.dsqAskCard($('calAsk')); } catch (e) { }
    try { if (window.dsqNoLessonNudge) window.dsqNoLessonNudge($('calNudge')); } catch (e) { }
    drawBlock(); document.addEventListener('dsq-block', drawBlock);
    $('calPrev').onclick = function () { shift(-1); };
    $('calNext').onclick = function () { shift(1); };
    $('calToday').onclick = function () { var t = new Date(); var ws = mondayOf(t), dir = key(ws) === key(st.weekStart) ? 0 : (ws > st.weekStart ? 1 : -1); st.weekStart = ws; st.sel = key(t); st.time = null; st.dir = dir; refresh(); };
  }
  function shift(n) { st.weekStart = addDays(st.weekStart, 7 * n); st.sel = key(st.weekStart); st.time = null; st.dir = n; refresh(); }

  async function refresh() {
    renderShell(); if (!st.weekStart) return;
    var a = st.weekStart, z = addDays(a, 6);
    $('calRange').textContent = a.getDate() + ' ' + MON[a.getMonth()] + (a.getMonth() !== z.getMonth() ? '' : '') + ' to ' + z.getDate() + ' ' + MON[z.getMonth()] + ' ' + z.getFullYear();
    drawWeek();                                   // draw straight away from what we have,
    await loadWeekData();                         // then refine with confirmations and the instructor's busy times
    drawWeek(); drawDay(false);
  }

  function drawWeek() {
    var w = $('calWeek'), today = key(new Date()), html = '';
    for (var i = 0; i < 7; i++) {
      var d = addDays(st.weekStart, i), k = key(d), ls = lessonsOn(k), pr = pendingOn(k);
      var dots = ls.slice(0, 4).map(function (l) { var s = lessonState(l); return '<i class="cal-dot ' + (s === 'past' ? 'done' : s === 'ok' ? 'ok' : '') + '"></i>'; }).join('') + pr.slice(0, 2).map(function () { return '<i class="cal-dot req"></i>'; }).join('');
      var n = ls.length + pr.length;
      html += '<button type="button" class="cal-day' + (k < today ? ' is-past' : '') + (k === today ? ' is-today' : '') + (k === st.sel ? ' is-sel' : '') + '" data-k="' + k + '" style="animation-delay:' + (i * 40) + 'ms" aria-label="' + DAYFULL[i] + ' ' + d.getDate() + ' ' + MON[d.getMonth()] + (n ? ', ' + n + ' lesson' + (n > 1 ? 's' : '') : '') + '">' +
        '<span class="cal-dn">' + DAY[i] + '</span><span class="cal-dd">' + d.getDate() + '</span><span class="cal-dots">' + dots + '</span>' + (n > 1 ? '<span class="cal-cnt">' + n + ' lessons</span>' : '') + '</button>';
    }
    w.className = 'cal-week' + (st.dir > 0 ? ' go-next' : st.dir < 0 ? ' go-prev' : '');
    w.innerHTML = html; st.dir = 0;
    [].forEach.call(w.querySelectorAll('.cal-day'), function (b) { b.onclick = function () { st.sel = b.getAttribute('data-k'); st.time = null; drawWeek(); drawDay(true); }; });
  }

  function busyAt(k, s, e) { return (st.busy[k] || []).some(function (r) { return s < r[1] && e > r[0]; }) || lessonsOn(k).some(function (l) { var a = mins(l.start_time); return a !== null && s < a + (+l.duration_hours || 1) * 60 && e > a; }); }

  function drawDay(animate) {
    var box = $('calDay'); if (!box) return;
    var k = st.sel, d = parse(k), today = key(new Date()), idx = (d.getDay() + 6) % 7;
    var ls = lessonsOn(k), pr = pendingOn(k);
    var h = '<div class="cal-card"' + (animate ? '' : ' style="animation:none"') + '><div class="cal-h"><span>' + DAYFULL[idx] + ' ' + d.getDate() + ' ' + MON[d.getMonth()] + (k === today ? ' <span class="cal-tag wait" style="margin-left:6px">Today</span>' : '') + '</span></div>';
    if (!ls.length && !pr.length) h += '<div class="cal-empty">' + (k < today ? 'No lesson on this day.' : 'No lessons booked this day.') + '</div>';
    ls.forEach(function (l, i) {
      var s = lessonState(l), t = (l.start_time || '').slice(0, 5), m = mins(l.start_time), end = m === null ? '' : ' to ' + hhmm(m + (+l.duration_hours || 1) * 60);
      h += '<div class="cal-lesson ' + s + '" style="animation-delay:' + (i * 60) + 'ms"><div class="cal-lt">' + esc(t || '--:--') + '</div><div class="cal-lm"><b>' + hrs(l.duration_hours) + '</b>' + esc(end) + (l.lesson_type ? ' · ' + esc(l.lesson_type) : '') + (l.pickup_address ? '<br>Pickup: ' + esc(l.pickup_address) : '') + '</div>' +
        '<div class="cal-side"><span class="cal-tag ' + (s === 'past' ? 'past' : s === 'ok' ? 'ok' : 'wait') + '">' + (s === 'past' ? 'Completed' : s === 'ok' ? 'Confirmed' : 'Please confirm') + '</span>' +
        (s !== 'past' ? '<span class="cal-acts2">' + (s === 'wait' ? '<button type="button" class="cal-mini ok" data-conf="' + l.id + '">Confirm</button>' : '') + '<button type="button" class="cal-mini" data-resch="' + l.id + '">Reschedule</button></span>' : '') + '</div></div>';
    });
    pr.forEach(function (r) { h += '<div class="cal-lesson req"><div class="cal-lt">' + esc(r.time) + '</div><div class="cal-lm"><b>' + hrs(r.dur) + '</b> requested<br>Waiting for your instructor to confirm</div><span class="cal-tag req">Requested</span></div>'; });
    h += '</div>';

    if (k >= today) {
      h += '<div class="cal-card"' + (animate ? '' : ' style="animation:none"') + '><div class="cal-h"><span><i class="bi bi-plus-circle-fill me-2" style="color:var(--gold)"></i>Request a lesson</span>' +
        '<span class="cal-seg" role="group" aria-label="Lesson length">' + [1, 2, 2.5, 3].map(function (v) { return '<button type="button" data-d="' + v + '" class="' + (st.dur === v ? 'on' : '') + '">' + hrs(v).replace(' hrs', 'h').replace(' hr', 'h') + '</button>'; }).join('') + '</span></div>' +
        '<div style="font-size:.72rem;color:var(--txt2)">Lessons are normally 2 hours or more. Pick the time you would like to start; greyed times are already taken.</div>' + (st.dur === 1 ? '<div class="cal-one"><i class="bi bi-info-circle me-1"></i>1 hour lessons are only possible if your instructor agrees. They will let you know.</div>' : '') + '<div class="cal-slots" id="calSlots"></div><div id="calSum"></div></div>';
    } else {
      h += '<div class="cal-note">Choose today or a later day to request a lesson.</div>';
    }
    box.innerHTML = h;
    [].forEach.call(box.querySelectorAll('[data-resch]'), function (b) { b.onclick = function () { try { openRescheduleModal(b.getAttribute('data-resch')); } catch (e) { } }; });
    [].forEach.call(box.querySelectorAll('[data-conf]'), function (b) { b.onclick = async function () { try { var id = b.getAttribute('data-conf'); b.disabled = true; await confirmLesson(id); st.conf[id] = true; drawWeek(); drawDay(false); } catch (e) { b.disabled = false; } }; });
    [].forEach.call(box.querySelectorAll('.cal-seg button'), function (b) { b.onclick = function () { st.dur = +b.getAttribute('data-d'); st.time = null; drawDay(false); }; });
    if (k >= today) drawSlots();
  }

  function drawSlots() {
    var k = st.sel, today = key(new Date()), g = $('calSlots'); if (!g) return;
    var html = '', n = 0, nm = nowMins();
    for (var m = FIRST; m <= LAST; m += STEP) {
      var dis = (k === today && m <= nm + 30) || busyAt(k, m, m + st.dur * 60) || (m + st.dur * 60 > 21 * 60);
      html += '<button type="button" class="cal-slot' + (st.time === m ? ' on' : '') + '" data-m="' + m + '"' + (dis ? ' disabled' : '') + ' style="animation-delay:' + Math.min(n * 14, 300) + 'ms">' + hhmm(m) + '</button>'; n++;
    }
    g.innerHTML = html;
    [].forEach.call(g.querySelectorAll('.cal-slot'), function (b) { b.onclick = function () { st.time = +b.getAttribute('data-m'); drawSlots(); }; });
    drawSummary();
  }

  function waLink() {
    var ph = (IN() && IN().phone) || ''; ph = String(ph).replace(/[^\d+]/g, '');
    if (!ph) return '';
    if (ph.charAt(0) === '+') ph = ph.slice(1); else if (ph.indexOf('44') !== 0) ph = '44' + ph.replace(/^0/, '');
    return 'https://wa.me/' + ph;
  }
  function requestText() {
    var d = parse(st.sel), idx = (d.getDay() + 6) % 7, first = ((CS() && CS().name) || 'your student').split(' ')[0];
    return 'Hi ' + (((IN() && IN().full_name) || '').split(' ')[0] || '') + ', it\'s ' + ((CS() && CS().name) || first) + '. Could I book a lesson on ' + DAYFULL[idx] + ' ' + d.getDate() + ' ' + MON[d.getMonth()] + ' at ' + hhmm(st.time) + ' for ' + hrs(st.dur) + (st.dur === 1 ? ' (I know it is normally 2 hours, only if you agree)' : '') + '? Thanks!';
  }
  function drawSummary() {
    var box = $('calSum'); if (!box) return;
    if (st.time === null) { box.innerHTML = ''; return; }
    var d = parse(st.sel), idx = (d.getDay() + 6) % 7, wa = waLink();
    box.innerHTML = '<div class="cal-sum"><div class="cal-sum-t"><i class="bi bi-calendar-check" style="color:var(--gold);font-size:1.1rem"></i><span>' + DAYFULL[idx] + ' ' + d.getDate() + ' ' + MON[d.getMonth()] + ' · ' + hhmm(st.time) + ' to ' + hhmm(st.time + st.dur * 60) + '</span></div>' +
      '<div class="cal-acts"><button type="button" class="cal-send" id="calSend"><i class="bi bi-send-fill"></i>Send request</button>' +
      (wa ? '<a class="cal-wa" id="calWa" target="_blank" rel="noopener" href="' + wa + '?text=' + encodeURIComponent(requestText()) + '"><i class="bi bi-whatsapp"></i>WhatsApp</a>' : '') + '</div>' +
      '<div class="cal-note">Your instructor gets the request in their portal and as a notification. They will confirm the time with you.</div></div>';
    $('calSend').onclick = send;
    var a = $('calWa'); if (a) a.onclick = function () { remember(); };
  }
  function remember() { var a = reqs(); a.push({ date: st.sel, time: hhmm(st.time), dur: st.dur, at: Date.now() }); saveReqs(a); }

  async function send() {
    var b = $('calSend'); if (!b || b.disabled) return; b.disabled = true;
    var d = parse(st.sel), idx = (d.getDay() + 6) % 7, label = DAYFULL[idx] + ' ' + d.getDate() + ' ' + MON[d.getMonth()] + ' at ' + hhmm(st.time);
    var name = (CS() && CS().name) || 'Student', iid = CS() && CS().instructor_id;
    if (!iid) { showToast('You need an instructor linked to your account to send a request.'); b.disabled = false; return; }
    var msg = '📅 Lesson request: ' + name + ' would like a ' + hrs(st.dur) + ' lesson on ' + label + (st.dur === 1 ? ' (1 hour, only if you agree)' : '') + '. Can you fit them in? [req:' + st.sel + '|' + hhmm(st.time) + '|' + st.dur + ']';
    try {
      var r = await sb.from('student_messages').insert([{ student_account_id: CS().id, instructor_id: iid, sender: 'student', message: msg, is_read: false, sent_at: new Date().toISOString() }]);
      if (r && r.error) throw r.error;
      try { pushToInstructor(iid, '📅 Lesson request — ' + name, name + ' would like a lesson on ' + label + ' (' + hrs(st.dur) + ')', '/dashboard.html', { tag: 'dsq-req-' + st.sel + '-' + hhmm(st.time), tab: 'students' }); } catch (e) { }
      remember();
      try { if (window.sfxBooking) sfxBooking(); } catch (e) { }
      var box = $('calSum');
      box.innerHTML = '<div class="cal-sum cal-ok-pop" style="text-align:center"><div style="font-size:1.6rem">✅</div><div class="cal-sum-t" style="justify-content:center;margin:4px 0 2px">Request sent</div><div class="cal-note" style="margin-top:0">' + esc(label) + ' · ' + hrs(st.dur) + '. Your instructor will get back to you. You can also message them on WhatsApp.</div></div>';
      st.time = null; drawWeek(); showToast('Lesson request sent ✓', 'success');
    } catch (e) {
      console.warn('lesson request failed:', e); b.disabled = false; showToast('Could not send the request. Please try again or use WhatsApp.', 'error');
    }
  }

  /* ---------- public ---------- */
  window.dsqOpenCalendar = async function () {
    css();
    if (!st.weekStart) { var t = new Date(); st.weekStart = mondayOf(t); st.sel = key(t); }
    st.loaded = ''; st.dir = 0;
    await refresh();
  };
})();
