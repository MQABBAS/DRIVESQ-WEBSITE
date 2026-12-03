/* DriveSQ admin: Lifecycle emails panel (shown under Email → Loop). Switches, preview, test sends and the last run for:
   referral-mark emails, app reminders for new students, the instructor "students waiting" digest and the Instructor Academy.
   The emails are sent by the send-email function (action "lifecycle"); this panel only edits growth_settings "lifecycle_config" and calls it. */
(function () {
  'use strict';
  var CFG = { enabled: false, start: '2026-12-01', instructorStart: '', dailyBudget: 40, markEmails: true, appDrip: true, students: true, instructors: true, digest: true, academy: true }, LAST = null, STATE = null, OUT = '', LOADED = false, BUSY = false;
  var E = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var sb = function () { return window.DSQ_ADMIN && DSQ_ADMIN.sb && DSQ_ADMIN.sb(); };
  var toast = function (m, t, ms) { try { window.showToast(m, t || '', ms); } catch (e) { } };
  var today = function () { return new Date().toISOString().slice(0, 10); };
  var STEPS = [['booked', 'Student: ✅ booked'], ['later', 'Student: 🟣 will book later'], ['unreach', "Student: 📵 couldn't reach"], ['app1', 'Student: app reminder 1'], ['app2', 'Student: reminder 2 (ask instructor to book in app)'], ['app3', 'Student: reminder 3 (learning resources)'], ['app4', 'Student: reminder 4 (last)'], ['digest', 'Instructor: students waiting for your update'], ['i1', 'Academy 1: set up the app'], ['i2', 'Academy 2: fast replies'], ['i3', 'Academy 3: your diary'], ['i4', 'Academy 4: students on the app'], ['i5', 'Academy 5: earnings'], ['i6', 'Academy 6: feedback'], ['i7', 'Academy 7: reviews'], ['i8', 'Academy 8: next steps']];
  async function load() {
    LOADED = true; var c = sb(); if (!c) { LOADED = false; return; }
    try { var r = await c.from('growth_settings').select('key,value').in('key', ['lifecycle_config', 'lifecycle_last', 'lifecycle_state']); (r.data || []).forEach(function (x) { if (x.key === 'lifecycle_config') Object.assign(CFG, x.value || {}); if (x.key === 'lifecycle_last') LAST = x.value; if (x.key === 'lifecycle_state') STATE = x.value; }); } catch (e) { }
    if (!CFG.instructorStart) CFG.instructorStart = today(); mount();
  }
  async function save() { var c = sb(); if (!c) return; var r = await c.from('growth_settings').upsert({ key: 'lifecycle_config', value: CFG, updated_at: new Date().toISOString() }, { onConflict: 'key' }); if (r.error) toast("Couldn't save: " + r.error.message, 'error'); else toast('Saved', 'success', 1500); }
  function html() {
    var on = !!CFG.enabled, chk = function (k, label, help) { return '<label style="display:flex;gap:8px;align-items:flex-start;cursor:pointer;margin:6px 0"><input type="checkbox" data-lc="' + k + '"' + (CFG[k] !== false ? ' checked' : '') + ' style="margin-top:3px"><span><b>' + label + '</b><br><small style="color:var(--txt3,#aaa)">' + help + '</small></span></label>'; };
    var last = LAST ? '<div class="dsqm-p" style="margin-top:8px"><b>Last run:</b> ' + E(new Date(LAST.at).toLocaleString('en-GB')) + ' · ' + (LAST.sent || 0) + ' sent' + (LAST.failed ? ', ' + LAST.failed + ' failed' : '') + ' · ' + E(Object.keys(LAST.byStep || {}).map(function (k) { return k + ' ' + LAST.byStep[k]; }).join(', ')) + '</div>' : '';
    var todayN = STATE && STATE.date === today() ? STATE.sent : 0;
    return '<div class="dsqm-card" style="margin-top:14px" id="lcPanel"><h3 style="margin:0 0 6px">🔁 Lifecycle emails <small style="font-weight:400;color:var(--txt3,#aaa)">referral marks · app reminders · Instructor Academy</small></h3>' +
      '<p class="dsqm-p">The <b>Referral mark</b> decides the email: <b>✅ booked</b> → "your lessons are booked"; <b>🟣 will book later</b> → "ready when you are"; <b>📵 can\'t reach</b> → "we couldn\'t reach you". Then new students get a short <b>app reminder series</b> (App Store for iPhone, online for Android; track lessons and feedback, ask your instructor to book in the app, free learning resources), unless they already use the app. Instructors get a weekly "students waiting for your update" email and an 8-email <b>Instructor Academy</b>. Nobody who unsubscribed is emailed, nothing is sent twice, and it only runs 9am–7pm UK.</p>' +
      '<div style="margin:10px 0;padding:12px;border-radius:10px;border:1px solid ' + (on ? '#4ade80' : 'var(--bdr)') + ';background:' + (on ? 'rgba(74,222,128,.08)' : 'var(--dk2)') + '"><label style="display:flex;gap:8px;align-items:center;cursor:pointer;font-weight:700"><input type="checkbox" data-lc="enabled"' + (on ? ' checked' : '') + '> Lifecycle emails are <span style="color:' + (on ? '#4ade80' : '#f59e0b') + '">' + (on ? 'ON' : 'OFF') + '</span></label><div class="dsqm-p" style="margin:6px 0 0">Sent today: <b>' + todayN + '</b> of ' + E(CFG.dailyBudget) + ' (daily limit)</div></div>' +
      '<div class="dsqm-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px">' +
      '<label class="dsqm-f"><span>Students who joined on/after</span><input class="dsq-inp" type="date" data-lc="start" value="' + E(CFG.start) + '"></label>' +
      '<label class="dsqm-f"><span>Instructor Academy starts from</span><input class="dsq-inp" type="date" data-lc="instructorStart" value="' + E(CFG.instructorStart) + '"></label>' +
      '<label class="dsqm-f"><span>Emails per day, all lifecycle types (Resend free plan = 100 a day in total)</span><input class="dsq-inp" type="number" min="1" max="500" data-lc="dailyBudget" value="' + E(CFG.dailyBudget) + '"></label></div>' +
      chk('markEmails', 'Referral-mark emails', 'Booked / will book later / can\'t reach: one email each, triggered by the mark.') +
      chk('appDrip', 'App reminder series for students', '4 reminders over about 3 weeks, skipped for anyone already using the app.') +
      chk('digest', 'Instructor: students waiting for your update', 'Weekly, only when students have had no mark for 3+ days.') +
      chk('academy', 'Instructor Academy', '8 short, professional emails about using the portal app well.') +
      '<div class="dsqm-actions" style="justify-content:flex-start;flex-wrap:wrap;margin-top:10px"><button type="button" class="btn-s" data-lcb="dry"><i class="bi bi-eye"></i> Preview who is due now</button>' +
      '<select class="dsq-inp" id="lcStep" style="width:auto;max-width:280px">' + STEPS.map(function (s) { return '<option value="' + s[0] + '">' + E(s[1]) + '</option>'; }).join('') + '</select>' +
      '<input class="dsq-inp" id="lcTo" type="email" placeholder="your email" style="width:200px"><button type="button" class="btn-s" data-lcb="test"><i class="bi bi-send"></i> Send me a test</button></div>' +
      '<div id="lcOut" class="dsqm-p" style="margin-top:10px">' + OUT + '</div>' + last +
      '<details style="margin-top:10px"><summary style="cursor:pointer;font-weight:700">How to make it run by itself</summary><div class="dsqm-p" style="margin-top:6px">In Supabase → Integrations → Cron → create a job: schedule <code>0 * * * *</code> (hourly), type Supabase Edge Function → <b>send-email</b>, method POST, body <code>{"action":"lifecycle","cron":true}</code> and the same headers as your other email jobs. It only sends between 9am and 7pm UK time.</div></details></div>';
  }
  function mount() { var m = document.querySelector('[data-dsq-lc]'); if (!m) return; if (!LOADED) { load(); return; } m.innerHTML = html(); }
  async function call(extra) {
    if (!window.DSQMailSend || !DSQMailSend.ready()) { OUT = '<span style="color:#f59e0b">Connect email sending first (Setup tab).</span>'; return mount(); }
    if (BUSY) return; BUSY = true; OUT = 'Working…'; mount();
    try {
      var j = await DSQMailSend.call(Object.assign({ action: 'lifecycle' }, extra));
      if (j.test) OUT = '<span style="color:#4ade80">✅ Test sent to ' + E(j.to) + '. Check inbox and spam.</span>';
      else if (j.dry) OUT = '<b>' + j.wouldSend + '</b> email' + (j.wouldSend === 1 ? '' : 's') + ' would go now (' + j.due + ' due, ' + j.budgetLeft + ' left in today\'s limit' + (j.enabled ? '' : ', switched OFF') + '). ' + E(Object.keys(j.byStep || {}).map(function (k) { return k + ': ' + j.byStep[k]; }).join(' · ')) + '<br><small>Skipped: ' + E(Object.keys(j.skipped || {}).map(function (k) { return k + ' ' + j.skipped[k]; }).join(', ')) + '</small>' + ((j.sample || []).length ? '<br><small>' + j.sample.map(function (s) { return E(s.who) + ' → ' + E(s.subject); }).join('<br>') + '</small>' : '');
      else OUT = E(JSON.stringify(j).slice(0, 300));
    } catch (e) { OUT = '<span style="color:#f87171">' + E(e.message || e) + '</span>'; }
    BUSY = false; mount();
  }
  document.addEventListener('change', function (ev) { var el = ev.target, k = el && el.getAttribute && el.getAttribute('data-lc'); if (!k) return; if (el.type === 'checkbox') { if (k === 'enabled' && el.checked && !confirm('Turn lifecycle emails ON?\n\nReal emails will go to real students and instructors (up to ' + CFG.dailyBudget + ' a day), 9am–7pm UK. Preview and send yourself a test first if you have not.')) { el.checked = false; return; } CFG[k] = el.checked; } else if (el.type === 'number') CFG[k] = Math.min(500, Math.max(1, parseInt(el.value, 10) || 40)); else CFG[k] = el.value; save().then(mount); });
  document.addEventListener('click', function (ev) { var b = ev.target.closest && ev.target.closest('[data-lcb]'); if (!b) return; var k = b.getAttribute('data-lcb'); if (k === 'dry') call({ dry: true }); else if (k === 'test') { var to = (document.getElementById('lcTo').value || '').trim(); if (!to) { toast('Enter an email address for the test', 'warn'); return; } call({ test_to: to, step: document.getElementById('lcStep').value }); } });
  new MutationObserver(function () { var m = document.querySelector('[data-dsq-lc]'); if (m && !m.firstChild) mount(); }).observe(document.body, { childList: true, subtree: true });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
