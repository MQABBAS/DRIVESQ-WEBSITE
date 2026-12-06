/* DriveSQ after-lesson notes + reflective log.
   Instructor: after each lesson, tick what was covered, rate the lesson, write a note and the focus for next time, share it with the student.
   Student: reads the notes and writes a short reflection (how they felt it went, what went well, what to improve, a goal).
   The instructor sees both ratings side by side: a big gap (a student who thinks they did far better or worse than the instructor did) is flagged to talk through.
   Needs supabase/migrations/20261205_lesson_notes_reflections.sql; if it is missing a clear notice is shown. */
(function () {
  'use strict';
  var C = { sb: null, instr: null, toast: null }, CTX = {}, DRAFT = {};
  var $ = function (id) { return document.getElementById(id); };
  var E = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var JS = function (v) { return String(v == null ? '' : v).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;'); };
  var nk = function (n) { return String(n || '').trim().toLowerCase(); };
  var toast = function (m, t) { try { (C.toast || window.showToast)(m, t || ''); } catch (e) { } };
  var iso = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  var nice = function (d) { try { return new Date(d + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); } catch (e) { return d || ''; } };
  var FACES = ['😟', '😕', '😐', '🙂', '😄'], WORDS = ['Struggled', 'Tricky', 'OK', 'Good', 'Great'];
  var MISSING = /lesson_notes|reflective_logs|relation|does not exist|schema cache/i;
  var NOTICE = '<div style="padding:14px;font-size:.8rem;color:#fbbf24;background:rgba(251,191,36,.08);border:1px solid rgba(251,191,36,.3);border-radius:10px">Lesson notes need a one-off set-up: ask the admin to run <b>supabase/migrations/20261205_lesson_notes_reflections.sql</b> in Supabase.</div>';
  function init(o) { C.sb = o.sb || C.sb; C.instr = o.instr || C.instr; C.toast = o.toast || C.toast; }
  function topicList() { return (window.DSQ_SYLLABUS && DSQ_SYLLABUS.all()) || []; }
  function rating(n, val) { return [1, 2, 3, 4, 5].map(function (i) { return '<button type="button" onclick="' + n + '(' + i + ')" title="' + WORDS[i - 1] + '" style="font-size:1.25rem;background:' + (val === i ? 'rgba(245,197,24,.25)' : 'transparent') + ';border:1px solid ' + (val === i ? 'rgba(245,197,24,.6)' : 'var(--bdr)') + ';border-radius:9px;padding:2px 8px;cursor:pointer">' + FACES[i - 1] + '</button>'; }).join(' '); }
  function chips(list, remove) { return list.map(function (t) { return '<span style="display:inline-flex;align-items:center;gap:4px;background:rgba(96,165,250,.12);border:1px solid rgba(96,165,250,.35);color:#60a5fa;border-radius:20px;padding:1px 9px;font-size:.68rem;margin:2px">' + E(t) + (remove ? '<span style="cursor:pointer;font-weight:700" onclick="DSQNotes._rmTopic(\'' + JS(t) + '\')">×</span>' : '') + '</span>'; }).join(''); }
  function gapNote(n, r) {
    if (!r || !n.instructor_rating || !r.confidence) return '';
    var d = r.confidence - n.instructor_rating; if (Math.abs(d) < 2) return '<div style="font-size:.68rem;color:#22c55e;margin-top:4px">✓ You and the student saw this lesson the same way.</div>';
    return '<div style="font-size:.7rem;color:#f59e0b;margin-top:4px;background:rgba(245,158,11,.08);border-radius:8px;padding:5px 8px">⚠️ The student felt it was <b>' + WORDS[r.confidence - 1].toLowerCase() + '</b> and you rated it <b>' + WORDS[n.instructor_rating - 1].toLowerCase() + '</b>. ' + (d > 0 ? 'They may be overconfident: talk through the evidence next lesson.' : 'They may be underselling themselves: show them what improved.') + '</div>';
  }

  /* ---------- instructor ---------- */
  function renderStudent(host, st) {
    CTX[host] = st; DRAFT[host] = { topics: [], rating: 0 }; var el = $(host); if (!el) return;
    el.innerHTML = '<div style="text-align:center;color:var(--txt4);padding:18px;font-size:.8rem">Loading…</div>';
    if (!st.accId) { el.innerHTML = '<div style="padding:14px;font-size:.8rem;color:var(--txt3)">This student has not registered in the app yet, so notes cannot be shared with them. Ask them to log in first.</div>'; return; }
    Promise.all([C.sb.from('lesson_notes').select('*').eq('student_account_id', st.accId).order('lesson_date', { ascending: false }).limit(60), C.sb.from('reflective_logs').select('*').eq('student_account_id', st.accId).limit(120)]).then(function (a) {
      if (a[0].error) { el.innerHTML = MISSING.test(a[0].error.message || '') ? NOTICE : '<div style="color:#f87171;padding:14px;font-size:.8rem">' + E(a[0].error.message) + '</div>'; return; }
      CTX[host].notes = a[0].data || []; CTX[host].refs = (a[1].data || []); draw(host);
    });
  }
  function draw(host) {
    var el = $(host), st = CTX[host], d = DRAFT[host], inp = 'class="dsq-inp" style="width:100%;font-size:.82rem"', groups = (window.DSQ_SYLLABUS && DSQ_SYLLABUS.groups) || {};
    var picker = '<select id="' + host + '-pick" ' + inp + ' onchange="DSQNotes._addTopic(\'' + host + '\',this)"><option value="">+ Add a topic covered…</option>' + Object.keys(groups).map(function (g) { return '<optgroup label="' + E(g) + '">' + groups[g].map(function (t) { return '<option>' + E(t) + '</option>'; }).join('') + '</optgroup>'; }).join('') + '</select>';
    var form = '<div style="background:var(--dk3);border:1px solid var(--bdr);border-radius:12px;padding:12px;margin-bottom:12px"><div style="font-weight:700;font-size:.85rem;color:var(--txt);margin-bottom:8px">📝 New lesson note</div>' +
      '<label style="font-size:.68rem;color:var(--txt3)">Lesson date<input id="' + host + '-date" type="date" value="' + iso(new Date()) + '" ' + inp + '></label>' +
      '<div style="margin:8px 0 4px;font-size:.68rem;color:var(--txt3)">Covered in this lesson</div><div id="' + host + '-chips">' + chips(d.topics, true) + '</div>' + picker +
      '<div style="margin:10px 0 4px;font-size:.68rem;color:var(--txt3)">How did the lesson go?</div><div id="' + host + '-rate">' + rating('DSQNotes._rate', d.rating) + '</div>' +
      '<label style="font-size:.68rem;color:var(--txt3);display:block;margin-top:8px">What happened / what to remember<textarea id="' + host + '-note" rows="3" ' + inp + ' placeholder="Short and clear. The student will read this."></textarea></label>' +
      '<label style="font-size:.68rem;color:var(--txt3);display:block;margin-top:8px">Focus for next lesson<input id="' + host + '-next" ' + inp + ' placeholder="e.g. Roundabout lane choice"></label>' +
      '<label style="display:flex;gap:6px;align-items:center;font-size:.74rem;color:var(--txt2);margin:8px 0"><input type="checkbox" id="' + host + '-shared" checked> Share with the student</label>' +
      '<button class="btn-p" style="width:100%" onclick="DSQNotes._save(\'' + host + '\')">Save note</button></div>';
    var notes = st.notes || [], refFor = function (n) { return (st.refs || []).filter(function (r) { return String(r.lesson_note_id) === String(n.id); })[0]; };
    var list = notes.map(function (n) {
      var r = refFor(n), wl = waLink(st.phone, summary(n, st));
      return '<div style="background:var(--card-bg);border:1px solid var(--bdr);border-radius:12px;padding:10px 12px;margin-bottom:8px"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b style="color:var(--txt);font-size:.82rem">' + E(nice(n.lesson_date)) + '</b>' + (n.instructor_rating ? '<span title="' + WORDS[n.instructor_rating - 1] + '" style="font-size:1.05rem">' + FACES[n.instructor_rating - 1] + '</span>' : '') + (n.shared === false ? '<span style="font-size:.62rem;color:var(--txt4)">🔒 private</span>' : '') + '<span style="margin-left:auto;display:flex;gap:6px">' + (wl ? '<a href="' + wl + '" target="_blank" rel="noopener" style="font-size:.7rem;color:#25d366;text-decoration:none">💬 WhatsApp</a>' : '') + '<a href="javascript:void(0)" onclick="DSQNotes._del(\'' + host + '\',\'' + JS(n.id) + '\')" style="font-size:.7rem;color:#f87171;text-decoration:none">🗑</a></span></div>' +
        ((n.topics || []).length ? '<div style="margin-top:3px">' + chips(n.topics) + '</div>' : '') + (n.note ? '<div style="font-size:.78rem;color:var(--txt2);margin-top:4px;white-space:pre-wrap">' + E(n.note) + '</div>' : '') + (n.next_focus ? '<div style="font-size:.74rem;color:#60a5fa;margin-top:4px">🎯 Next: ' + E(n.next_focus) + '</div>' : '') +
        (r ? '<div style="background:rgba(34,197,94,.07);border:1px solid rgba(34,197,94,.25);border-radius:9px;padding:7px 9px;margin-top:6px;font-size:.74rem;color:var(--txt2)"><b style="color:#22c55e">Student reflection</b> ' + (r.confidence ? FACES[r.confidence - 1] + ' ' + WORDS[r.confidence - 1] : '') + (r.went_well ? '<div>👍 ' + E(r.went_well) + '</div>' : '') + (r.to_improve ? '<div>🔧 ' + E(r.to_improve) + '</div>' : '') + (r.goal ? '<div>🎯 Goal: ' + E(r.goal) + '</div>' : '') + '</div>' + gapNote(n, r) : (n.shared === false ? '' : '<div style="font-size:.68rem;color:var(--txt4);margin-top:5px">The student has not written a reflection yet.</div>')) + '</div>';
    }).join('');
    el.innerHTML = form + '<div style="font-size:.62rem;color:var(--txt4);text-transform:uppercase;letter-spacing:1px;margin:6px 0">Lesson history</div>' + (list || '<div style="text-align:center;color:var(--txt4);padding:14px;font-size:.8rem">No notes yet.</div>');
  }
  function summary(n, st) {
    var f = String(st.name || '').split(' ')[0] || 'there';
    return 'Hi ' + f + '! 👋 Notes from your lesson on ' + nice(n.lesson_date) + ':\n\n' + ((n.topics || []).length ? '✅ We covered: ' + n.topics.join(', ') + '\n' : '') + (n.note ? '📝 ' + n.note + '\n' : '') + (n.next_focus ? '🎯 Next lesson: ' + n.next_focus + '\n' : '') + '\nYou can also see this in your DriveSQ Student Portal and add your own reflection: https://www.drivesq.co.uk/student.html\n\nDriveSQ';
  }
  function waLink(phone, text) { var d = String(phone || '').replace(/\D/g, ''); if (!d) return ''; if (d[0] === '0') d = '44' + d.slice(1); return 'https://wa.me/' + d + '?text=' + encodeURIComponent(text); }
  function host0() { for (var k in CTX) if ($(k) && $(k).offsetParent !== null) return k; return Object.keys(CTX)[0]; }
  function _addTopic(host, sel) { var v = sel.value; if (v && DRAFT[host].topics.indexOf(v) < 0) DRAFT[host].topics.push(v); $(host + '-chips').innerHTML = chips(DRAFT[host].topics, true); sel.value = ''; }
  function _rmTopic(t) { var h = host0(); DRAFT[h].topics = DRAFT[h].topics.filter(function (x) { return x !== t; }); $(h + '-chips').innerHTML = chips(DRAFT[h].topics, true); }
  function _rate(i) { var h = host0(); DRAFT[h].rating = i; $(h + '-rate').innerHTML = rating('DSQNotes._rate', i); }
  function _save(host) {
    var st = CTX[host], d = DRAFT[host], note = $(host + '-note').value.trim(), next = $(host + '-next').value.trim();
    if (!d.topics.length && !note && !next) { toast('Add what was covered or a short note first.', 'error'); return; }
    var row = { instructor_id: C.instr.id, student_account_id: st.accId, student_profile_id: st.profId || null, student_name: st.name, lesson_date: $(host + '-date').value || iso(new Date()), topics: d.topics, note: note || null, next_focus: next || null, instructor_rating: d.rating || null, shared: $(host + '-shared').checked };
    C.sb.from('lesson_notes').insert([row]).then(function (r) { if (r.error) { toast('Could not save: ' + r.error.message, 'error'); return; } toast('Note saved ✓', 'success'); renderStudent(host, st); });
  }
  function _del(host, id) { if (!confirm('Delete this lesson note?')) return; C.sb.from('lesson_notes').delete().eq('id', id).then(function (r) { if (r.error) { toast(r.error.message, 'error'); return; } renderStudent(host, CTX[host]); }); }

  /* ---------- student ---------- */
  var SV = { sb: null, acc: null, host: null, notes: [], refs: [], conf: {} };
  function renderStudentView(host, sb, acc) {
    var el = $(host); if (!el || !acc || !acc.id) return; SV.sb = sb; SV.acc = acc; SV.host = host; SV.conf = {};
    Promise.all([sb.from('lesson_notes').select('*').eq('student_account_id', acc.id).eq('shared', true).order('lesson_date', { ascending: false }).limit(20), sb.from('reflective_logs').select('*').eq('student_account_id', acc.id).limit(60)]).then(function (a) {
      if (a[0].error) { el.innerHTML = ''; return; }
      SV.notes = a[0].data || []; SV.refs = a[1].data || []; drawStudent();
    });
  }
  function drawStudent() {
    var el = $(SV.host); if (!el) return; if (!SV.notes.length) { el.innerHTML = ''; return; }
    var inp = 'style="width:100%;background:var(--dk3);border:1px solid var(--bdr);border-radius:9px;color:var(--txt);padding:7px 9px;font-size:.8rem"';
    el.innerHTML = '<div style="font-family:Oswald,sans-serif;font-size:1rem;font-weight:700;color:var(--txt);margin:4px 0 8px"><i class="bi bi-journal-text me-2" style="color:var(--red)"></i>Lesson notes from your instructor</div>' + SV.notes.slice(0, 5).map(function (n, idx) {
      var r = SV.refs.filter(function (x) { return String(x.lesson_note_id) === String(n.id); })[0], open = !r && idx < 2;
      return '<div style="background:var(--dk2);border:1px solid var(--bdr);border-radius:13px;padding:11px 13px;margin-bottom:9px"><div style="display:flex;align-items:center;gap:8px"><b style="color:var(--txt);font-size:.85rem">' + E(nice(n.lesson_date)) + '</b>' + (n.instructor_rating ? '<span style="font-size:1.1rem">' + FACES[n.instructor_rating - 1] + '</span>' : '') + '</div>' +
        ((n.topics || []).length ? '<div style="margin-top:3px">' + chips(n.topics) + '</div>' : '') + (n.note ? '<div style="font-size:.8rem;color:var(--txt2);margin-top:5px;white-space:pre-wrap">' + E(n.note) + '</div>' : '') + (n.next_focus ? '<div style="font-size:.76rem;color:#60a5fa;margin-top:5px">🎯 Next lesson: ' + E(n.next_focus) + '</div>' : '') +
        (r ? '<div style="font-size:.74rem;color:var(--txt3);margin-top:7px;border-top:1px solid var(--bdr);padding-top:6px"><b style="color:#22c55e">Your reflection</b> ' + FACES[(r.confidence || 3) - 1] + (r.went_well ? '<div>👍 ' + E(r.went_well) + '</div>' : '') + (r.to_improve ? '<div>🔧 ' + E(r.to_improve) + '</div>' : '') + (r.goal ? '<div>🎯 ' + E(r.goal) + '</div>' : '') + '</div>' :
          '<details' + (open ? ' open' : '') + ' style="margin-top:8px;border-top:1px solid var(--bdr);padding-top:7px"><summary style="cursor:pointer;font-size:.78rem;color:var(--red);font-weight:700">✍️ How did you find this lesson? (your reflective log)</summary><div style="margin-top:8px" id="rf-' + n.id + '"><div style="font-size:.7rem;color:var(--txt3);margin-bottom:4px">How did it feel?</div><div id="rfc-' + n.id + '">' + rating('DSQNotes._conf.bind(null,\'' + JS(n.id) + '\')', SV.conf[n.id] || 0) + '</div>' +
          '<input id="rfw-' + n.id + '" ' + inp + ' placeholder="What went well?" style="margin-top:8px;width:100%;background:var(--dk3);border:1px solid var(--bdr);border-radius:9px;color:var(--txt);padding:7px 9px;font-size:.8rem"><input id="rfi-' + n.id + '" placeholder="What do you want to improve?" style="margin-top:6px;width:100%;background:var(--dk3);border:1px solid var(--bdr);border-radius:9px;color:var(--txt);padding:7px 9px;font-size:.8rem"><input id="rfg-' + n.id + '" placeholder="Your goal for next lesson" style="margin-top:6px;width:100%;background:var(--dk3);border:1px solid var(--bdr);border-radius:9px;color:var(--txt);padding:7px 9px;font-size:.8rem">' +
          '<button onclick="DSQNotes._saveRef(\'' + JS(n.id) + '\')" style="margin-top:8px;width:100%;background:var(--red);border:0;color:#fff;border-radius:10px;padding:9px;font-weight:700;font-size:.82rem">Save my reflection</button></div></details>') + '</div>';
    }).join('');
  }
  function _conf(id, i) { SV.conf[id] = i; var h = $('rfc-' + id); if (h) h.innerHTML = rating('DSQNotes._conf.bind(null,\'' + JS(id) + '\')', i); }
  function _saveRef(id) {
    var n = SV.notes.filter(function (x) { return String(x.id) === String(id); })[0]; if (!n) return;
    if (!SV.conf[id]) { toast('Tap a face to say how the lesson felt.', 'error'); return; }
    var v = function (p) { var e = $(p + id); return e ? e.value.trim() || null : null; };
    SV.sb.from('reflective_logs').insert([{ student_account_id: SV.acc.id, instructor_id: n.instructor_id, lesson_note_id: n.id, lesson_date: n.lesson_date, confidence: SV.conf[id], went_well: v('rfw-'), to_improve: v('rfi-'), goal: v('rfg-') }]).then(function (r) { if (r.error) { toast('Could not save: ' + r.error.message, 'error'); return; } toast('Reflection saved ✓', 'success'); renderStudentView(SV.host, SV.sb, SV.acc); });
  }

  window.DSQNotes = { init: init, renderStudent: renderStudent, renderStudentView: renderStudentView, _addTopic: _addTopic, _rmTopic: _rmTopic, _rate: _rate, _save: _save, _del: _del, _conf: _conf, _saveRef: _saveRef };
})();
