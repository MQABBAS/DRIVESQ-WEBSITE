/* DriveSQ admin → Referrals: "Deleted students". When an instructor deletes a student, the portal first saves a full copy
   (profile, account/login, lessons, confirmations, reminders, progress, messages, reschedule requests) in growth_settings key deleted_students.
   Restore puts it all back under the same instructor with the original ids. */
(function () {
  'use strict';
  var E = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var toast = function (m, t, ms) { try { window.showToast(m, t || '', ms); } catch (e) { } };
  var SB = function () { return window.DSQ_ADMIN && DSQ_ADMIN.sb && DSQ_ADMIN.sb(); };
  var OPEN = false, BUSY = false, LIST = null, MSG = '';
  var KEYMAP = { account: 'student_accounts', lessons: 'lessons', confirmations: 'lesson_confirmations', reminders: 'lesson_reminders', progress: 'student_progress', messages: 'student_messages', reschedules: 'reschedule_requests' };
  async function load() {
    var r = await SB().from('growth_settings').select('value').eq('key', 'deleted_students').maybeSingle();
    LIST = (r && r.data && Array.isArray(r.data.value)) ? r.data.value : [];
  }
  function when(iso) { try { return new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } }
  function html() {
    var n = (LIST || []).length;
    var head = '<div id="dsqDelStu" style="margin:0 0 14px;border:1px solid var(--bdr);border-radius:12px;background:var(--dk2)"><button type="button" data-ds="toggle" style="all:unset;cursor:pointer;display:block;width:100%;box-sizing:border-box;padding:12px 14px;font-weight:700;font-size:.85rem">🗑️ Deleted students (restore) <span style="font-weight:400;color:var(--txt3)">' + (LIST ? n + ' saved' : '') + '</span> <span style="float:right">' + (OPEN ? '▲' : '▼') + '</span></button>';
    if (!OPEN) return head + '</div>';
    var rows = (LIST || []).map(function (s) {
      return '<tr data-sid="' + E(s.sid) + '"><td style="padding:6px 8px"><b>' + E(s.name) + '</b><br><small style="color:var(--txt3)">' + E(s.instructor_name || '') + '</small></td><td style="padding:6px 8px;font-size:.75rem">' + E(when(s.at)) + '</td><td style="padding:6px 8px;font-size:.75rem">' + (s.lessons || []).length + ' lessons' + (s.account ? ', had app login' : '') + '</td><td style="padding:6px 8px"><button type="button" class="btn btn-sm" data-ds="restore" data-sid="' + E(s.sid) + '">Restore</button></td></tr>';
    }).join('');
    return head + '<div style="padding:0 14px 14px"><p style="font-size:.78rem;color:var(--txt3);margin:4px 0 10px">Every student an instructor deletes is saved here first (last 80). Restore puts the student back on that instructor\'s portal with their lessons, login, progress and messages.</p>' +
      (n ? '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:.8rem"><tbody>' + rows + '</tbody></table></div>' : '<p style="font-size:.8rem;color:var(--txt3)">Nothing deleted yet.</p>') +
      '<div id="dsOut" style="font-size:.78rem;margin-top:8px">' + E(MSG) + '</div></div></div>';
  }
  async function restore(sid) {
    if (BUSY) return; var s = (LIST || []).filter(function (x) { return x.sid === sid; })[0]; if (!s) return;
    if (!confirm('Restore ' + s.name + ' to ' + (s.instructor_name || 'their instructor') + '\'s portal?')) return;
    BUSY = true; MSG = 'Restoring…'; render(); var sb = SB(), problems = [];
    try {
      var p = s.profile || {}, st = (p.status && p.status !== 'deleted_by_instructor') ? p.status : 'active';
      var u = await sb.from('student_profiles').update({ status: st }).eq('id', p.id); if (u && u.error) throw new Error('profile: ' + u.error.message);
      for (var k in KEYMAP) {
        var rows = k === 'account' ? (s.account ? [s.account] : []) : (s[k] || []); if (!rows.length) continue;
        var r = await sb.from(KEYMAP[k]).upsert(rows, { onConflict: 'id' }); if (r && r.error) problems.push(KEYMAP[k] + ': ' + r.error.message);
      }
      if (problems.length) { MSG = 'Profile restored, but some parts failed: ' + problems.join('; ') + '. The saved copy is kept so you can retry.'; }
      else {
        var cur = await sb.from('growth_settings').select('value').eq('key', 'deleted_students').maybeSingle();
        var keep = ((cur && cur.data && cur.data.value) || []).filter(function (x) { return x.sid !== sid; });
        await sb.from('growth_settings').upsert({ key: 'deleted_students', value: keep, updated_at: new Date().toISOString() }, { onConflict: 'key' });
        LIST = keep; MSG = s.name + ' restored. They will appear on the instructor\'s portal next time it refreshes.'; toast(s.name + ' restored', 'success', 3000);
      }
    } catch (e) { MSG = 'Restore failed: ' + ((e && e.message) || e); }
    BUSY = false; render();
  }
  function render() { var b = document.getElementById('dsqDelStuBox'); if (b) b.innerHTML = html(); }
  function mount() {
    var list = document.getElementById('refInstrList'); if (!list || !list.parentNode) return;
    var box = document.getElementById('dsqDelStuBox');
    if (!box) { box = document.createElement('div'); box.id = 'dsqDelStuBox'; list.parentNode.insertBefore(box, list); }
    box.innerHTML = html(); if (SB()) load().then(render).catch(function () { LIST = LIST || []; render(); });
  }
  document.addEventListener('click', function (ev) { var b = ev.target.closest && ev.target.closest('[data-ds]'); if (!b) return; var k = b.getAttribute('data-ds'); if (k === 'toggle') { OPEN = !OPEN; render(); } else if (k === 'restore') restore(b.getAttribute('data-sid')); });
  new MutationObserver(function () { var l = document.getElementById('refInstrList'); if (l && !document.getElementById('dsqDelStuBox')) mount(); }).observe(document.body, { childList: true, subtree: true });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
