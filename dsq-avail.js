/* DriveSQ availability and slot filling. A student says which days and parts of the day suit them (and whether they want to hear about
   short-notice gaps). An instructor with a free slot (a cancellation, say) picks the date and time and sees which of their students could
   take it, with a ready-made WhatsApp message. Nothing is sent automatically. */
(function () {
  'use strict';
  (function () { if (document.getElementById('dsq-ui-css')) return; var st = document.createElement('style'); st.id = 'dsq-ui-css'; st.textContent = '.dsq-ghost{display:inline-flex;align-items:center;gap:6px;background:var(--dk3,#1c1c1c);border:1px solid var(--bdr,#2a2a2a);color:var(--txt2,#ccc);border-radius:9px;padding:6px 12px;font-size:.76rem;font-weight:600;cursor:pointer;text-decoration:none;font-family:inherit;line-height:1.2;transition:background .15s,border-color .15s,transform .1s}.dsq-ghost:hover{background:var(--dk2,#222);border-color:var(--red,#e10600);color:var(--txt,#fff)}.dsq-ghost:active{transform:scale(.97)}.dsq-ghost:focus-visible{outline:2px solid var(--red,#e10600);outline-offset:2px}@media (prefers-reduced-motion:reduce){.dsq-ghost{transition:none}}'; (document.head || document.documentElement).appendChild(st); })();
  var C = { sb: null, instr: null, toast: null }, DAYS = [['mon', 'Mon'], ['tue', 'Tue'], ['wed', 'Wed'], ['thu', 'Thu'], ['fri', 'Fri'], ['sat', 'Sat'], ['sun', 'Sun']], PARTS = [['am', 'Morning'], ['pm', 'Afternoon'], ['eve', 'Evening']];
  var $ = function (id) { return document.getElementById(id); };
  var E = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var toast = function (m, t) { try { (C.toast || window.showToast)(m, t || ''); } catch (e) { } };
  var MISS = /student_availability|relation|does not exist|schema cache/i;
  function init(o) { C.sb = o.sb || C.sb; C.instr = o.instr || C.instr; C.toast = o.toast || C.toast; }
  /* pure: which part of the day is a time in, and which weekday key is a date */
  function partOf(time) { var h = +String(time || '10:00').split(':')[0]; return h < 12 ? 'am' : h < 17 ? 'pm' : 'eve'; }
  function dayOf(date) { return ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][new Date(date + 'T12:00:00').getDay()]; }
  /* pure: students (rows from student_availability + name/phone) who could take a slot */
  function match(rows, date, time, opts) {
    var d = dayOf(date), p = partOf(time), needNotice = !opts || opts.shortNoticeOnly !== false;
    return (rows || []).filter(function (r) { var ok = r.days && r.days[d] && r.days[d].indexOf(p) > -1; return ok && (!needNotice || r.short_notice !== false); });
  }
  /* ---------- student portal ---------- */
  var ST = { acc: null, days: {}, short: true, note: '', host: null };
  function renderStudentCard(host, sb, acc) {
    var el = $(host); if (!el || !acc || !acc.id) return; ST.host = host; ST.acc = acc; C.sb = sb || C.sb;
    C.sb.from('student_availability').select('*').eq('student_account_id', acc.id).maybeSingle().then(function (r) {
      if (r.error) { el.innerHTML = MISS.test(r.error.message || '') ? '' : ''; return; }
      var row = r.data; ST.days = (row && row.days) || {}; ST.short = row ? row.short_notice !== false : true; ST.note = (row && row.note) || ''; ST.has = !!row; draw();
    });
  }
  function draw() {
    var el = $(ST.host); if (!el) return;
    var grid = '<div style="display:grid;grid-template-columns:auto repeat(3,1fr);gap:4px;align-items:center;font-size:.72rem"><span></span>' + PARTS.map(function (p) { return '<span style="text-align:center;color:var(--txt3);font-size:.64rem">' + p[1] + '</span>'; }).join('') +
      DAYS.map(function (d) { return '<span style="color:var(--txt2);font-weight:700">' + d[1] + '</span>' + PARTS.map(function (p) { var on = ST.days[d[0]] && ST.days[d[0]].indexOf(p[0]) > -1; return '<button type="button" aria-pressed="' + !!on + '" onclick="DSQAvail._tog(\'' + d[0] + '\',\'' + p[0] + '\')" style="border:1px solid ' + (on ? 'rgba(34,197,94,.6)' : 'var(--bdr)') + ';background:' + (on ? 'rgba(34,197,94,.18)' : 'var(--dk3)') + ';color:' + (on ? '#4ade80' : 'var(--txt4)') + ';border-radius:8px;padding:7px 0;font-size:.8rem;cursor:pointer">' + (on ? '✓' : '·') + '</button>'; }).join(''); }).join('') + '</div>';
    el.innerHTML = '<div style="background:var(--dk2);border:1px solid var(--bdr);border-radius:14px;padding:14px;margin-bottom:12px"><div style="font-family:Oswald,sans-serif;font-weight:700;font-size:.95rem;color:var(--txt);margin-bottom:2px">🗓️ When can you have lessons?</div>' +
      '<div style="font-size:.72rem;color:var(--txt3);margin-bottom:10px">Tap the times that usually suit you. Your instructor uses this to find you a lesson quickly.</div>' + grid +
      '<label style="display:flex;gap:8px;align-items:center;margin-top:10px;font-size:.78rem;color:var(--txt2)"><input type="checkbox" id="av-short"' + (ST.short ? ' checked' : '') + '> Tell me if a lesson slot opens up at short notice</label>' +
      '<input id="av-note" class="dsq-inp" maxlength="160" placeholder="Anything else? (e.g. not before 10am on Sundays)" value="' + E(ST.note) + '" style="width:100%;margin-top:8px;font-size:.82rem">' +
      '<button class="btn-p" style="margin-top:10px;font-size:.84rem" onclick="DSQAvail._save()">Save my availability</button></div>';
  }
  function _tog(d, p) { var a = ST.days[d] || (ST.days[d] = []), i = a.indexOf(p); if (i > -1) a.splice(i, 1); else a.push(p); if (!a.length) delete ST.days[d]; var s = $('av-short'), n = $('av-note'); if (s) ST.short = s.checked; if (n) ST.note = n.value; draw(); }
  function _save() {
    var s = $('av-short'), n = $('av-note'); ST.short = s ? s.checked : ST.short; ST.note = n ? n.value.trim() : ST.note;
    var row = { student_account_id: ST.acc.id, instructor_id: ST.acc.instructor_id || null, days: ST.days, short_notice: ST.short, note: ST.note || null, updated_at: new Date().toISOString() };
    C.sb.from('student_availability').upsert(row, { onConflict: 'student_account_id' }).then(function (r) { if (r && r.error) { toast('Could not save: ' + r.error.message, 'error'); return; } toast('Availability saved ✓', 'success'); });
  }
  /* ---------- instructor: fill a free slot ---------- */
  var IN = { host: null, date: '', time: '10:00', res: null };
  function renderFiller(host) {
    var el = $(host); if (!el) return; IN.host = host; if (!IN.date) IN.date = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
    el.innerHTML = '<details style="background:var(--card-bg);border:1px solid var(--bdr);border-radius:12px;padding:10px 12px;margin-bottom:12px"><summary style="cursor:pointer;font-size:.82rem;font-weight:700;color:var(--txt)">⚡ Fill a free slot <span style="font-weight:400;color:var(--txt4);font-size:.72rem">(a cancellation or gap: see who could take it)</span></summary>' +
      '<div style="display:flex;gap:8px;align-items:flex-end;flex-wrap:wrap;margin-top:10px"><label style="font-size:.68rem;color:var(--txt3)">Date<input id="fs-date" type="date" class="dsq-inp" value="' + E(IN.date) + '" style="display:block;font-size:.82rem"></label>' +
      '<label style="font-size:.68rem;color:var(--txt3)">Start time<input id="fs-time" type="time" class="dsq-inp" value="' + E(IN.time) + '" style="display:block;font-size:.82rem"></label>' +
      '<button class="btn-p" style="width:auto;padding:8px 14px;font-size:.82rem" onclick="DSQAvail._find()">Find students</button></div><div id="fs-out" style="margin-top:10px"></div></details>';
  }
  function _find() {
    var out = $('fs-out'); if (!out) return; IN.date = ($('fs-date') || {}).value; IN.time = ($('fs-time') || {}).value || '10:00'; if (!IN.date) { toast('Pick a date.', 'error'); return; }
    out.innerHTML = '<div style="color:var(--txt4);font-size:.78rem">Looking…</div>';
    C.sb.from('student_availability').select('*').eq('instructor_id', C.instr.id).then(function (r) {
      if (r.error) { out.innerHTML = '<div style="font-size:.78rem;color:#fbbf24">' + (MISS.test(r.error.message || '') ? 'The availability table has not been created yet. Ask the admin to run supabase/migrations/20261206_student_availability.sql.' : E(r.error.message)) + '</div>'; return; }
      var hits = match(r.data, IN.date, IN.time), ids = hits.map(function (h) { return h.student_account_id; });
      if (!ids.length) { out.innerHTML = '<div style="font-size:.78rem;color:var(--txt3)">No student has marked ' + E(dayOf(IN.date).toUpperCase()) + ' ' + E(PARTS.filter(function (p) { return p[0] === partOf(IN.time); })[0][1].toLowerCase()) + ' as available (and open to short notice). Students set this in their portal.</div>'; return; }
      C.sb.from('student_accounts').select('id,full_name,phone').in('id', ids).then(function (a) {
        var by = {}; ((a && a.data) || []).forEach(function (x) { by[x.id] = x; });
        var when = new Date(IN.date + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) + ' at ' + IN.time;
        out.innerHTML = hits.map(function (h) {
          var s = by[h.student_account_id] || {}, nm = s.full_name || 'Student', first = nm.split(' ')[0], ph = String(s.phone || '').replace(/\D/g, ''), msg = 'Hi ' + first + ', a lesson slot has come free ' + when + '. Would you like it? Reply YES and I will book you in.';
          var link = ph ? 'https://wa.me/' + (ph.startsWith('44') ? ph : ph.replace(/^0/, '44')) + '?text=' + encodeURIComponent(msg) : '';
          return '<div style="display:flex;gap:8px;align-items:center;padding:6px 0;border-top:1px solid var(--bdr);font-size:.8rem"><div style="flex:1;min-width:0"><b style="color:var(--txt)">' + E(nm) + '</b>' + (h.note ? '<div style="font-size:.68rem;color:var(--txt3)">' + E(h.note) + '</div>' : '') + '</div>' + (link ? '<a href="' + E(link) + '" target="_blank" rel="noopener" class="dsq-ghost" style="font-size:.72rem;padding:5px 10px;text-decoration:none">WhatsApp</a>' : '<span style="font-size:.7rem;color:var(--txt4)">no phone</span>') + '</div>';
        }).join('') + '<div style="font-size:.66rem;color:var(--txt4);margin-top:6px">Nothing is sent for you. Tap WhatsApp to message them.</div>';
      });
    });
  }
  window.DSQAvail = { init: init, partOf: partOf, dayOf: dayOf, match: match, renderStudentCard: renderStudentCard, renderFiller: renderFiller, _tog: _tog, _save: _save, _find: _find };
})();
