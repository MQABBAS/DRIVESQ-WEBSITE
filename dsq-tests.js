/* DriveSQ driving test manager: the instructor records each student's test (type, date, TIME, test centre) and the result;
   the student sees it with a countdown. Used by the instructor dashboard (per-student Tests tab + an all-tests list) and the student portal.
   Needs the table in supabase/migrations/20261205_student_tests.sql. If it is missing, a clear notice is shown instead of an error. */
(function () {
  'use strict';
  (function () { if (document.getElementById('dsq-ui-css')) return; var st = document.createElement('style'); st.id = 'dsq-ui-css'; st.textContent = '.dsq-ghost{display:inline-flex;align-items:center;gap:6px;background:var(--dk3,#1c1c1c);border:1px solid var(--bdr,#2a2a2a);color:var(--txt2,#ccc);border-radius:9px;padding:6px 12px;font-size:.76rem;font-weight:600;cursor:pointer;text-decoration:none;font-family:inherit;line-height:1.2;transition:background .15s,border-color .15s,transform .1s}.dsq-ghost:hover{background:var(--dk2,#222);border-color:var(--red,#e10600);color:var(--txt,#fff)}.dsq-ghost:active{transform:scale(.97)}.dsq-ghost:focus-visible{outline:2px solid var(--red,#e10600);outline-offset:2px}@keyframes dsqRise{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}@keyframes dsqPulse{0%,100%{box-shadow:0 0 0 0 rgba(245,158,11,.35)}50%{box-shadow:0 0 0 6px rgba(245,158,11,0)}}.dsq-rise{animation:dsqRise .35s ease both}.dsq-soon{animation:dsqPulse 2.4s ease-in-out infinite}.dsq-hov{transition:border-color .15s,transform .15s}.dsq-hov:hover{border-color:rgba(96,165,250,.5);transform:translateY(-1px)}@media (prefers-reduced-motion:reduce){.dsq-ghost,.dsq-hov{transition:none}.dsq-rise,.dsq-soon{animation:none}}'; (document.head || document.documentElement).appendChild(st); })();
  var C = { sb: null, instr: null, toast: null, openStudent: null }, S = { rows: [], loaded: false, missing: false, data: null, filter: 'upcoming' };
  var $ = function (id) { return document.getElementById(id); };
  var E = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var JS = function (v) { return String(v == null ? '' : v).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;'); };
  var nk = function (n) { return String(n || '').trim().toLowerCase(); };
  var toast = function (m, t, ms) { try { (C.toast || window.showToast)(m, t || '', ms); } catch (e) { } };
  var iso = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  var today = function () { return iso(new Date()); };
  var TYPES = { practical: 'Practical test', theory: 'Theory test', retest: 'Practical retest' };
  var FAULTS = ['Junctions: observation', 'Mirrors: change direction', 'Junctions: turning right', 'Response to traffic lights', 'Control: steering', 'Move off safely', 'Response to road markings', 'Response to traffic signs', 'Positioning: normal driving', 'Maintain progress: speed', 'Reverse parking', 'Use of speed', 'Roundabouts', 'Pedestrian crossings', 'Awareness and planning'];
  var CENTRES = ['Cheetham Hill', 'West Didsbury', 'Sale', 'Bredbury', 'Bolton', 'Bury', 'Rochdale', 'Atherton'];

  function init(o) { C.sb = o.sb || C.sb; C.instr = o.instr || C.instr; C.toast = o.toast || C.toast; C.openStudent = o.openStudent || C.openStudent; }
  function niceDate(d) { try { return new Date(d + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return d || ''; } }
  function daysTo(d) { if (!d) return null; var a = new Date(today() + 'T12:00:00'), b = new Date(d + 'T12:00:00'); return Math.round((b - a) / 864e5); }
  function when(t) { var s = niceDate(t.test_date); return s + (t.test_time ? ' at ' + t.test_time : ''); }
  function countdown(t) { var n = daysTo(t.test_date); if (n === null) return ''; if (n < 0) return Math.abs(n) + ' day' + (Math.abs(n) === 1 ? '' : 's') + ' ago'; if (n === 0) return 'TODAY'; if (n === 1) return 'tomorrow'; return 'in ' + n + ' days'; }
  function mapsUrl(c) { return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent((c || '') + ' driving test centre'); }
  function badge(t) {
    var m = { booked: ['#60a5fa', 'Booked'], passed: ['#22c55e', '🎉 Passed'], failed: ['#f87171', 'Not passed'], cancelled: ['#94a3b8', 'Cancelled'] }[t.status || 'booked'] || ['#60a5fa', 'Booked'];
    return '<span style="background:' + m[0] + '22;border:1px solid ' + m[0] + '66;color:' + m[0] + ';border-radius:20px;padding:1px 9px;font-size:.66rem;font-weight:700;white-space:nowrap">' + m[1] + '</span>';
  }
  function loadData() {
    if (S.data) return Promise.resolve(S.data);
    return fetch('/academy/data/gm-test-centres.json').then(function (r) { return r.json(); }).then(function (d) { S.data = d; return d; }).catch(function () { S.data = {}; return S.data; });
  }
  function centreInfo(name) {
    var d = S.data || {}, c = d.centres && d.centres[name]; if (!c || !c.years) return '';
    var y = c.years['2025-26'] || c.years['2024-25']; if (!y) return '';
    var nat = d.national && (d.national['2025-26'] || d.national['2024-25']);
    return '<div style="font-size:.7rem;color:var(--txt3);margin-top:4px">📊 ' + E(name) + ': DVSA pass rate ' + y.rate + '%' + (nat ? ' (national ' + nat.rate + '%)' : '') + '. Pass rates are a guide, not a measure of how hard a centre is.</div>';
  }

  /* ---------- data ---------- */
  function load(force) {
    if (S.loaded && !force) return Promise.resolve(S.rows);
    return C.sb.from('student_tests').select('*').eq('instructor_id', C.instr.id).order('test_date', { ascending: true }).limit(1000).then(function (r) {
      if (r.error) { S.missing = /student_tests|relation|does not exist|schema cache/i.test(r.error.message || ''); S.rows = []; S.loaded = true; if (!S.missing) toast('Could not load tests: ' + r.error.message, 'error'); return S.rows; }
      S.missing = false; S.rows = r.data || []; S.loaded = true; return S.rows;
    });
  }
  function mine(st) { return S.rows.filter(function (t) { return (st.accId && t.student_account_id && String(t.student_account_id) === String(st.accId)) || (st.profId && t.student_profile_id && String(t.student_profile_id) === String(st.profId)) || (t.student_name && nk(t.student_name) === nk(st.name)); }); }
  /* keep the older date fields (used by the student countdown cards, including the installed app) in step */
  function syncDates(st) {
    if (!st.accId) return Promise.resolve();
    var up = S.rows.filter(function (t) { return t.status === 'booked' && t.test_date >= today() && ((t.student_account_id && String(t.student_account_id) === String(st.accId)) || nk(t.student_name) === nk(st.name)); }).sort(function (a, b) { return a.test_date.localeCompare(b.test_date); });
    var th = up.filter(function (t) { return t.test_type === 'theory'; })[0], pr = up.filter(function (t) { return t.test_type !== 'theory'; })[0];
    var payload = { student_account_id: st.accId, theory_test_date: th ? th.test_date : null, practical_test_date: pr ? pr.test_date : null };
    return C.sb.from('student_test_dates').select('id').eq('student_account_id', st.accId).maybeSingle().then(function (r) {
      return r.data ? C.sb.from('student_test_dates').update(payload).eq('id', r.data.id) : C.sb.from('student_test_dates').insert([Object.assign({ created_at: new Date().toISOString() }, payload)]);
    }).catch(function () { });
  }
  function reminderText(t, st) {
    var f = String(st.name || t.student_name || '').split(' ')[0] || 'there', ty = (TYPES[t.test_type] || 'driving test').toLowerCase();
    return 'Hi ' + f + '! 👋 A quick reminder from DriveSQ about your ' + ty + ':\n\n📅 ' + when(t) + '\n📍 ' + (t.centre || 'Test centre to be confirmed') + (t.booking_ref ? '\n🎫 Booking ref: ' + t.booking_ref : '') +
      '\n\nPlease arrive 10 minutes early and bring your photocard driving licence' + (t.test_type === 'theory' ? ' (and your provisional licence number)' : ' and your theory pass certificate details') + '. Get a good night\'s sleep, eat something, and you will do great. 🚗\n\nDriveSQ Driving School';
  }
  function waLink(phone, text) { var d = String(phone || '').replace(/\D/g, ''); if (!d) return ''; if (d[0] === '0') d = '44' + d.slice(1); return 'https://wa.me/' + d + '?text=' + encodeURIComponent(text); }

  /* ---------- the form ---------- */
  function formHtml(host, t, st) {
    t = t || {}; var known = CENTRES.indexOf(t.centre) > -1, other = t.centre && !known ? t.centre : '';
    var inp = 'class="dsq-inp" style="width:100%;font-size:.82rem"';
    return '<div style="background:var(--dk3);border:1px solid var(--bdr);border-radius:12px;padding:12px;margin-bottom:12px" id="' + host + '-form">' +
      '<div style="font-weight:700;font-size:.85rem;color:var(--txt);margin-bottom:8px">' + (t.id ? '✏️ Edit test' : '➕ Add a test') + '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
      '<label style="font-size:.68rem;color:var(--txt3)">Type<select id="' + host + '-type" ' + inp + '>' + Object.keys(TYPES).map(function (k) { return '<option value="' + k + '"' + ((t.test_type || 'practical') === k ? ' selected' : '') + '>' + TYPES[k] + '</option>'; }).join('') + '</select></label>' +
      '<label style="font-size:.68rem;color:var(--txt3)">Date<input id="' + host + '-date" type="date" value="' + E(t.test_date || '') + '" ' + inp + '></label>' +
      '<label style="font-size:.68rem;color:var(--txt3)">Time<input id="' + host + '-time" type="time" value="' + E(t.test_time || '') + '" ' + inp + '></label>' +
      '<label style="font-size:.68rem;color:var(--txt3)">Test centre<select id="' + host + '-centre" ' + inp + '><option value="">Choose…</option>' + CENTRES.map(function (c) { return '<option' + (t.centre === c ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '<option value="__other"' + (other ? ' selected' : '') + '>Other (type below)</option></select></label>' +
      '<label style="font-size:.68rem;color:var(--txt3);grid-column:1/-1">Other centre<input id="' + host + '-other" value="' + E(other) + '" placeholder="Centre name if not in the list" ' + inp + '></label>' +
      '<label style="font-size:.68rem;color:var(--txt3)">Booking reference<input id="' + host + '-ref" value="' + E(t.booking_ref || '') + '" ' + inp + '></label>' +
      '<label style="font-size:.68rem;color:var(--txt3)">Car<select id="' + host + '-car" ' + inp + '><option value="instructor"' + (t.car !== 'own' ? ' selected' : '') + '>Instructor\'s car</option><option value="own"' + (t.car === 'own' ? ' selected' : '') + '>Student\'s own car</option></select></label>' +
      '<label style="font-size:.68rem;color:var(--txt3);grid-column:1/-1">Notes<input id="' + host + '-notes" value="' + E(t.notes || '') + '" placeholder="Pre-test lesson, meeting point…" ' + inp + '></label></div>' +
      '<div id="' + host + '-info"></div>' +
      '<div style="display:flex;gap:8px;margin-top:10px"><button class="btn-p" style="flex:1" onclick="DSQTests._save(\'' + host + '\',\'' + JS(t.id || '') + '\')">' + (t.id ? 'Save changes' : 'Save test') + '</button><button class="btn-s" onclick="DSQTests._refresh(\'' + host + '\')">Cancel</button></div></div>';
  }
  function resultForm(host, t) {
    var chip = function (k, list) { return FAULTS.map(function (f) { return '<label style="display:inline-flex;gap:4px;align-items:center;font-size:.68rem;color:var(--txt2);background:var(--dk2);border:1px solid var(--bdr);border-radius:7px;padding:3px 7px;margin:2px"><input type="checkbox" data-k="' + k + '" value="' + E(f) + '"' + ((t[k + '_faults'] || []).indexOf(f) > -1 ? ' checked' : '') + '>' + E(f) + '</label>'; }).join(''); };
    var inp = 'class="dsq-inp" style="width:100%;font-size:.82rem"';
    return '<div style="background:var(--dk3);border:1px solid var(--bdr);border-radius:12px;padding:12px;margin-bottom:12px" id="' + host + '-rform"><div style="font-weight:700;font-size:.85rem;color:var(--txt);margin-bottom:8px">📝 Result: ' + E(TYPES[t.test_type] || 'test') + ', ' + E(niceDate(t.test_date)) + '</div>' +
      '<div style="display:flex;gap:8px;margin-bottom:8px"><label style="flex:1;font-size:.7rem;color:var(--txt3)">Result<select id="' + host + '-res" ' + inp + '><option value="passed"' + (t.status === 'passed' ? ' selected' : '') + '>Passed 🎉</option><option value="failed"' + (t.status === 'failed' ? ' selected' : '') + '>Not passed</option></select></label>' +
      (t.test_type === 'theory' ? '' : '<label style="flex:1;font-size:.7rem;color:var(--txt3)">Driving faults (minors)<input id="' + host + '-minor" type="number" min="0" max="99" value="' + E(t.minor_faults == null ? '' : t.minor_faults) + '" ' + inp + '></label>') + '</div>' +
      (t.test_type === 'theory' ? '<label style="font-size:.7rem;color:var(--txt3)">Score / notes<input id="' + host + '-rnotes" value="' + E(t.result_notes || '') + '" placeholder="e.g. 46/50, hazard perception 62/75" ' + inp + '></label>' :
        '<div style="font-size:.68rem;color:var(--txt3);margin-bottom:2px">Serious faults</div><div id="' + host + '-ser">' + chip('serious') + '</div><div style="font-size:.68rem;color:var(--txt3);margin:6px 0 2px">Dangerous faults</div><div id="' + host + '-dan">' + chip('dangerous') + '</div>' +
        '<label style="display:flex;gap:6px;align-items:center;font-size:.74rem;color:var(--txt2);margin:8px 0"><input type="checkbox" id="' + host + '-act"' + (t.examiner_action ? ' checked' : '') + '> The examiner had to take physical action</label>' +
        '<label style="font-size:.7rem;color:var(--txt3)">Write-up / what to work on<textarea id="' + host + '-rnotes" rows="2" ' + inp + '>' + E(t.result_notes || '') + '</textarea></label>') +
      '<div style="display:flex;gap:8px;margin-top:10px"><button class="btn-p" style="flex:1" onclick="DSQTests._saveResult(\'' + host + '\',\'' + JS(t.id) + '\')">Save result</button><button class="btn-s" onclick="DSQTests._refresh(\'' + host + '\')">Cancel</button></div></div>';
  }

  /* ---------- per-student panel ---------- */
  var CTX = {};   // host -> student
  function renderStudent(host, st) {
    CTX[host] = st; var el = $(host); if (!el) return;
    el.innerHTML = '<div style="text-align:center;color:var(--txt4);padding:18px;font-size:.8rem">Loading…</div>';
    Promise.all([load(true), loadData()]).then(function () {
      if (S.missing) { el.innerHTML = '<div style="padding:14px;font-size:.8rem;color:#fbbf24;background:rgba(251,191,36,.08);border:1px solid rgba(251,191,36,.3);border-radius:10px">The tests table has not been created yet. Ask the admin to run <b>supabase/migrations/20261205_student_tests.sql</b> in Supabase once.</div>'; return; }
      draw(host, st);
    });
  }
  function draw(host, st, form) {
    var el = $(host); if (!el) return; var rows = mine(st).sort(function (a, b) { return String(b.test_date || '').localeCompare(String(a.test_date || '')); });
    var up = rows.filter(function (t) { return t.status === 'booked'; }).reverse(), past = rows.filter(function (t) { return t.status !== 'booked'; });
    var card = function (t) {
      var wl = waLink(st.phone || t.student_phone, reminderText(t, st)), booked = t.status === 'booked', n = daysTo(t.test_date);
      return '<div style="background:var(--card-bg);border:1px solid var(--bdr);border-radius:12px;padding:11px 12px;margin-bottom:8px">' +
        '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b style="color:var(--txt);font-size:.85rem">' + E(TYPES[t.test_type] || 'Test') + '</b>' + badge(t) + (booked ? '<span style="font-size:.7rem;color:' + (n !== null && n <= 2 ? '#f59e0b' : 'var(--txt3)') + ';font-weight:700;margin-left:auto">' + E(countdown(t)) + '</span>' : '') + '</div>' +
        '<div style="font-size:.78rem;color:var(--txt2);margin-top:4px">📅 ' + E(when(t)) + '</div>' +
        '<div style="font-size:.78rem;color:var(--txt2)">📍 ' + (t.centre ? '<a href="' + mapsUrl(t.centre) + '" target="_blank" rel="noopener" style="color:#60a5fa">' + E(t.centre) + '</a>' : 'Centre not set') + (t.car === 'own' ? ' · own car' : '') + (t.booking_ref ? ' · ref ' + E(t.booking_ref) : '') + '</div>' +
        (t.notes ? '<div style="font-size:.72rem;color:var(--txt3);font-style:italic;margin-top:2px">' + E(t.notes) + '</div>' : '') +
        ((t.status === 'passed' || t.status === 'failed') ? '<div style="font-size:.74rem;color:var(--txt2);margin-top:5px">' + (t.test_type === 'theory' ? '' : (t.minor_faults != null ? t.minor_faults + ' minor' + (t.minor_faults === 1 ? '' : 's') : '') + ((t.serious_faults || []).length ? ' · serious: ' + E(t.serious_faults.join(', ')) : '') + ((t.dangerous_faults || []).length ? ' · dangerous: ' + E(t.dangerous_faults.join(', ')) : '') + (t.examiner_action ? ' · examiner action' : '')) + (t.result_notes ? '<div style="color:var(--txt3);font-style:italic">' + E(t.result_notes) + '</div>' : '') + '</div>' : '') +
        '<div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:8px">' +
        (booked ? '<button class="btn-s" style="font-size:.68rem;padding:3px 9px" onclick="DSQTests._edit(\'' + host + '\',\'' + JS(t.id) + '\')">✏️ Edit</button><button class="btn-s" style="font-size:.68rem;padding:3px 9px;color:#22c55e;border-color:rgba(34,197,94,.4)" onclick="DSQTests._result(\'' + host + '\',\'' + JS(t.id) + '\')">📝 Record result</button>' + (wl ? '<a class="btn-s" style="font-size:.68rem;padding:3px 9px;text-decoration:none;color:#25d366;border-color:rgba(37,211,102,.4)" href="' + wl + '" target="_blank" rel="noopener">💬 Send reminder</a>' : '') + '<button class="btn-s" style="font-size:.68rem;padding:3px 9px;color:#f87171;border-color:rgba(248,113,113,.35)" onclick="DSQTests._cancel(\'' + host + '\',\'' + JS(t.id) + '\')">Cancel test</button>'
          : '<button class="btn-s" style="font-size:.68rem;padding:3px 9px" onclick="DSQTests._result(\'' + host + '\',\'' + JS(t.id) + '\')">✏️ Edit result</button>') +
        '<button class="btn-s" style="font-size:.68rem;padding:3px 9px;color:#f87171;border-color:rgba(248,113,113,.35)" onclick="DSQTests._del(\'' + host + '\',\'' + JS(t.id) + '\')">🗑</button></div></div>';
    };
    var nextTest = up[0], tip = nextTest && nextTest.test_type !== 'theory' ? '<div style="background:rgba(96,165,250,.08);border:1px solid rgba(96,165,250,.3);border-radius:10px;padding:8px 10px;font-size:.74rem;color:var(--txt2);margin-bottom:10px">💡 Plan a pre-test lesson and a mock test before ' + E(niceDate(nextTest.test_date)) + '. Tap <b>Send reminder</b> the day before.</div>' : '';
    el.innerHTML = (form === 'add' ? formHtml(host, null, st) : '') + (typeof form === 'object' && form ? form.html : '') +
      (form ? '' : '<button class="btn-p" style="width:100%;margin-bottom:10px" onclick="DSQTests._add(\'' + host + '\')"><i class="bi bi-plus-lg me-1"></i>Add a test date</button>') + tip +
      (up.length ? '<div style="font-size:.62rem;color:var(--txt4);text-transform:uppercase;letter-spacing:1px;margin:6px 0">Upcoming</div>' + up.map(card).join('') : '<div style="text-align:center;color:var(--txt4);padding:14px;font-size:.8rem">No test booked yet.</div>') +
      (past.length ? '<div style="font-size:.62rem;color:var(--txt4);text-transform:uppercase;letter-spacing:1px;margin:10px 0 6px">History</div>' + past.map(card).join('') : '');
    if (form === 'add') wireForm(host);
  }
  function wireForm(host) {
    var sel = $(host + '-centre'), info = $(host + '-info'); if (!sel || !info) return;
    var upd = function () { info.innerHTML = centreInfo(sel.value); }; sel.addEventListener('change', upd); upd();
  }
  function find(id) { return S.rows.filter(function (t) { return String(t.id) === String(id); })[0]; }
  function _add(host) { draw(host, CTX[host], 'add'); }
  function _edit(host, id) { var t = find(id); if (!t) return; var st = CTX[host]; draw(host, st, { html: formHtml(host, t, st) }); wireForm(host); }
  function _result(host, id) { var t = find(id); if (!t) return; draw(host, CTX[host], { html: resultForm(host, t) }); }
  function _refresh(host) { draw(host, CTX[host]); }
  function val(id) { var e = $(id); return e ? e.value : ''; }
  function _save(host, id) {
    var st = CTX[host], date = val(host + '-date'), c = val(host + '-centre'); if (c === '__other') c = val(host + '-other').trim();
    if (!date) { toast('Choose the test date.', 'error'); return; }
    var row = { instructor_id: C.instr.id, student_account_id: st.accId || null, student_profile_id: st.profId || null, student_name: st.name, student_phone: st.phone || null, test_type: val(host + '-type'), test_date: date, test_time: val(host + '-time') || null, centre: c || null, booking_ref: val(host + '-ref').trim() || null, car: val(host + '-car'), notes: val(host + '-notes').trim() || null, updated_at: new Date().toISOString() };
    if (!id) { row.created_by = 'instructor'; row.status = 'booked'; row.attempt = mine(st).filter(function (t) { return t.test_type !== 'theory'; }).length + 1; }
    var q = id ? C.sb.from('student_tests').update(row).eq('id', id) : C.sb.from('student_tests').insert([row]);
    q.then(function (r) {
      if (r.error) { toast('Could not save: ' + r.error.message, 'error'); return; }
      toast('Test saved ✓', 'success'); return load(true).then(function () { return syncDates(st); }).then(function () { draw(host, st); });
    });
  }
  function _saveResult(host, id) {
    var t = find(id), st = CTX[host]; if (!t) return;
    var checked = function (k) { return Array.prototype.map.call(document.querySelectorAll('#' + host + '-rform input[data-k="' + k + '"]:checked'), function (x) { return x.value; }); };
    var res = val(host + '-res'), patch = { status: res, result_notes: val(host + '-rnotes').trim() || null, updated_at: new Date().toISOString() };
    if (t.test_type !== 'theory') { var m = val(host + '-minor'); patch.minor_faults = m === '' ? null : +m; patch.serious_faults = checked('serious'); patch.dangerous_faults = checked('dangerous'); patch.examiner_action = !!($(host + '-act') && $(host + '-act').checked); }
    C.sb.from('student_tests').update(patch).eq('id', id).then(function (r) {
      if (r.error) { toast('Could not save: ' + r.error.message, 'error'); return; }
      toast(res === 'passed' ? 'Congratulations! Result saved 🎉' : 'Result saved', 'success'); return load(true).then(function () { return syncDates(st); }).then(function () { draw(host, st); });
    });
  }
  function _cancel(host, id) { if (!confirm('Cancel this test? The student will no longer see it as upcoming.')) return; C.sb.from('student_tests').update({ status: 'cancelled', updated_at: new Date().toISOString() }).eq('id', id).then(function (r) { if (r.error) { toast(r.error.message, 'error'); return; } var st = CTX[host]; load(true).then(function () { return syncDates(st); }).then(function () { draw(host, st); }); }); }
  function _del(host, id) { if (!confirm('Delete this test entry permanently?')) return; C.sb.from('student_tests').delete().eq('id', id).then(function (r) { if (r.error) { toast(r.error.message, 'error'); return; } var st = CTX[host]; load(true).then(function () { return syncDates(st); }).then(function () { if (host === 'dsqTestsTab') renderTab(host); else draw(host, st); }); }); }

  /* ---------- the all-tests list (instructor tab) ---------- */
  function renderTab(host) {
    var el = $(host); if (!el) return; el.innerHTML = '<div style="text-align:center;color:var(--txt4);padding:24px;font-size:.82rem">Loading…</div>';
    load(true).then(function () {
      if (S.missing) { el.innerHTML = '<div style="padding:14px;font-size:.8rem;color:#fbbf24;background:rgba(251,191,36,.08);border:1px solid rgba(251,191,36,.3);border-radius:10px">The tests table has not been created yet. Ask the admin to run <b>supabase/migrations/20261205_student_tests.sql</b> in Supabase once.</div>'; return; }
      drawTab(host);
    });
  }
  function drawTab(host) {
    var el = $(host), t0 = today(), wk = iso(new Date(Date.now() + 7 * 864e5)), f = S.filter;
    var done = S.rows.filter(function (t) { return t.status === 'passed' || t.status === 'failed'; }), passed = done.filter(function (t) { return t.status === 'passed'; });
    var pr = done.filter(function (t) { return t.test_type !== 'theory'; }), prp = pr.filter(function (t) { return t.status === 'passed'; }), first = pr.filter(function (t) { return (t.attempt || 1) === 1; }), firstP = first.filter(function (t) { return t.status === 'passed'; });
    var pct = function (a, b) { return b ? Math.round(a / b * 100) + '%' : '—'; };
    var list = S.rows.filter(function (t) { return f === 'results' ? (t.status === 'passed' || t.status === 'failed') : f === 'week' ? t.status === 'booked' && t.test_date >= t0 && t.test_date <= wk : f === 'all' ? true : t.status === 'booked' && t.test_date >= t0; });
    if (f === 'results') list = list.slice().reverse();
    var stat = function (n, l, c) { return '<div style="min-width:0;background:var(--card-bg);border:1px solid var(--bdr);border-radius:12px;padding:10px;text-align:center"><div style="font-family:Oswald,sans-serif;font-size:1.3rem;font-weight:700;color:' + c + '">' + n + '</div><div style="font-size:.62rem;color:var(--txt4);text-transform:uppercase">' + l + '</div></div>'; };
    var tab = function (k, l) { return '<button class="dsq-tab' + (f === k ? ' active' : '') + '" style="font-size:.74rem;padding:5px 10px" onclick="DSQTests._filter(\'' + host + '\',\'' + k + '\')">' + l + '</button>'; };
    el.innerHTML = (window.DSQCal ? '<div style="text-align:right;margin-bottom:8px"><button class="dsq-ghost" style="font-size:.74rem;padding:5px 10px" onclick="DSQTests._cal()">📅 Add my lessons and tests to my phone calendar</button></div>' : '') + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin-bottom:12px">' + stat(S.rows.filter(function (t) { return t.status === 'booked' && t.test_date >= t0; }).length, 'Upcoming', '#60a5fa') + stat(done.length, 'Taken', 'var(--txt)') + stat(pct(prp.length, pr.length), 'Practical pass rate', '#22c55e') + stat(pct(firstP.length, first.length), 'First-time pass', '#f5c518') + '</div>' +
      '<div style="display:flex;gap:4px;margin-bottom:10px;flex-wrap:wrap">' + tab('upcoming', 'Upcoming') + tab('week', 'Next 7 days') + tab('results', 'Results') + tab('all', 'All') + '</div>' +
      (list.length ? list.map(function (t) {
        var n = daysTo(t.test_date);
        return '<div class="dsq-rise dsq-hov' + (t.status === 'booked' && n !== null && n >= 0 && n <= 2 ? ' dsq-soon' : '') + '" style="background:var(--card-bg);border:1px solid var(--bdr);border-radius:12px;padding:10px 12px;margin-bottom:8px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:170px"><div style="font-weight:700;color:var(--txt);font-size:.86rem;cursor:pointer;text-decoration:underline;text-decoration-color:rgba(245,197,24,.5)" onclick="DSQTests._open(\'' + JS(t.student_name) + '\')">' + E(t.student_name || 'Student') + '</div><div style="font-size:.74rem;color:var(--txt3)">' + E(TYPES[t.test_type] || 'Test') + ' · ' + E(when(t)) + '</div><div style="font-size:.74rem;color:var(--txt3)">📍 ' + E(t.centre || 'Centre not set') + '</div></div>' + badge(t) +
          (t.status === 'booked' ? '<span style="font-size:.74rem;font-weight:700;color:' + (n !== null && n <= 2 ? '#f59e0b' : 'var(--txt3)') + '">' + E(countdown(t)) + '</span>' : '') + '</div>';
      }).join('') : '<div style="text-align:center;color:var(--txt4);padding:24px;font-size:.82rem">Nothing here yet. Open a student and use their <b>Tests</b> tab to add a test date.</div>');
  }
  function _cal() { try { DSQCal.downloadInstructor(C.sb, C.instr, C.toast); } catch (e) { } }
  function _filter(host, k) { S.filter = k; drawTab(host); }
  function _open(name) { try { (C.openStudent || window.openStudentMgmt)(name, 'tests'); } catch (e) { } }

  /* ---------- student portal: read-only card with countdown ---------- */
  function renderStudentCard(host, sb, accId) {
    var el = $(host); if (!el || !accId) return;
    loadData().then(function () { return sb.from('student_tests').select('*').eq('student_account_id', accId).in('status', ['booked', 'passed']).order('test_date', { ascending: true }); }).then(function (r) {
      if (r.error || !r.data || !r.data.length) { el.innerHTML = ''; return; }
      var t0 = today(), up = r.data.filter(function (t) { return t.status === 'booked' && t.test_date >= t0; }), pass = r.data.filter(function (t) { return t.status === 'passed'; }).pop();
      var next = up[0], html = ''; window.__dsqCardTest = next || null;
      if (pass && !next) html = '<div style="background:linear-gradient(135deg,rgba(34,197,94,.18),rgba(34,197,94,.06));border:1px solid rgba(34,197,94,.45);border-radius:14px;padding:14px;margin-bottom:12px;text-align:center"><div style="font-size:1.6rem">🎉</div><div style="font-weight:800;color:#22c55e;font-size:1rem">You passed your ' + E((TYPES[pass.test_type] || 'test').toLowerCase()) + '!</div><div style="font-size:.78rem;color:var(--txt3)">Congratulations from everyone at DriveSQ.</div></div>';
      if (next) {
        var n = daysTo(next.test_date);
        html += '<div style="background:var(--dk2);border:1px solid rgba(96,165,250,.4);border-radius:14px;padding:14px;margin-bottom:12px"><div style="display:flex;align-items:center;gap:10px"><div style="text-align:center;min-width:64px"><div style="font-family:\'Barlow Condensed\',\'Oswald\',sans-serif;font-size:2.2rem;font-weight:800;line-height:1;color:#60a5fa">' + (n === 0 ? 'TODAY' : n) + '</div><div style="font-size:.6rem;color:var(--txt4);text-transform:uppercase">' + (n === 0 ? '' : n === 1 ? 'day to go' : 'days to go') + '</div></div><div style="flex:1"><div style="font-weight:700;color:var(--txt);font-size:.9rem">' + E(TYPES[next.test_type] || 'Driving test') + '</div><div style="font-size:.78rem;color:var(--txt2)">📅 ' + E(when(next)) + '</div><div style="font-size:.78rem;color:var(--txt2)">📍 ' + (next.centre ? '<a href="' + mapsUrl(next.centre) + '" target="_blank" rel="noopener" style="color:#60a5fa">' + E(next.centre) + '</a>' : 'Centre to be confirmed') + (next.booking_ref ? ' · ref ' + E(next.booking_ref) : '') + '</div></div></div>' +
          '<div style="font-size:.72rem;color:var(--txt3);margin-top:8px;border-top:1px solid var(--bdr);padding-top:8px">Arrive 10 minutes early. Bring your photocard licence' + (next.test_type === 'theory' ? '.' : ' and your theory pass details. Check our <a href="/academy.html#/tools/revision/testday" style="color:#60a5fa">test day checklist</a>.') + '</div></div>';
      }
      if (next && next.test_type !== 'theory') html = html.replace(/<\/div>$/, centreInfo(next.centre) + '</div>');
      if (next && window.DSQCal) html = html.replace(/<\/div>$/, '<div style="margin-top:8px"><button onclick="DSQCal.downloadTest(window.__dsqCardTest)" style="background:none;border:1px solid var(--bdr);color:var(--txt2);border-radius:8px;padding:6px 10px;font-size:.74rem;cursor:pointer">📅 Add to my calendar</button></div></div>');
      el.innerHTML = html;
    });
  }

  window.DSQTests = { _cal: _cal, init: init, renderStudent: renderStudent, renderTab: renderTab, renderStudentCard: renderStudentCard, _add: _add, _edit: _edit, _result: _result, _refresh: _refresh, _save: _save, _saveResult: _saveResult, _cancel: _cancel, _del: _del, _filter: _filter, _open: _open };
})();
