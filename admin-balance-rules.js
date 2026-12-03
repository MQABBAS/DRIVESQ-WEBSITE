/* DriveSQ admin → Referrals: "Balance messages: set the limit for each instructor".
   Each referral instructor can have their own number of unpaid booked students and/or £ amount at which the balance WhatsApp + your alert go out,
   their own repeat days, auto-message on/off, or alerts switched off. Blank = use the general numbers (Auto-assign settings).
   Saved in auto_assign_cfg.balanceRules (read by the whatsapp function). */
(function () {
  'use strict';
  var E = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var toast = function (m, t, ms) { try { window.showToast(m, t || '', ms); } catch (e) { } };
  var OPEN = false, BUSY = false;
  function cfg() { try { return (window.DSQAA && DSQAA._cfg && DSQAA._cfg()) || {}; } catch (e) { return {}; } }
  function instrs() { try { return (typeof allInstrs !== 'undefined' && allInstrs) || []; } catch (e) { return []; } }
  function owed(id) { try { return (typeof _unpaidBookedStats === 'function' && _unpaidBookedStats(id)) || { n: 0, amt: 0 }; } catch (e) { return { n: 0, amt: 0 }; } }
  var money = function (v) { return '£' + (Math.abs(v - Math.round(v)) < .005 ? Math.round(v) : (+v).toFixed(2)); };
  function html() {
    var c = cfg(), rules = c.balanceRules || {}, list = instrs().filter(function (i) { return String(i.instructor_model || '').toLowerCase() === 'referral'; }).sort(function (a, b) { return String(a.full_name).localeCompare(String(b.full_name)); });
    var gl = c.unpaidLimit > 0 ? c.unpaidLimit + ' students' : 'no student limit', ga = c.balanceAmount > 0 ? money(c.balanceAmount) : 'no £ limit';
    var custom = list.filter(function (i) { return rules[String(i.id)] && Object.keys(rules[String(i.id)]).length; }).length;
    var head = '<div id="dsqBalRules" style="margin:0 0 14px;border:1px solid var(--bdr);border-radius:12px;background:var(--dk2)"><button type="button" data-br="toggle" style="all:unset;cursor:pointer;display:flex;gap:8px;align-items:center;width:100%;padding:11px 14px;box-sizing:border-box;font-weight:700"><i class="bi bi-cash-coin" style="color:#f5c518"></i> Balance messages: set the limit for each instructor <span style="margin-left:auto;font-weight:400;font-size:.74rem;color:var(--txt3)">' + (custom ? custom + ' with their own limit' : 'all use the general limit') + ' · ' + (OPEN ? 'hide' : 'show') + '</span></button>';
    if (!OPEN) return head + '</div>';
    var rows = list.map(function (i) {
      var id = String(i.id), r = rules[id] || {}, o = owed(id), v = function (k) { return r[k] === undefined || r[k] === null ? '' : E(r[k]); };
      return '<tr data-id="' + E(id) + '"><td style="padding:6px 8px"><b>' + E(i.full_name) + '</b><br><small style="color:var(--txt3)">owes now: ' + o.n + ' student' + (o.n === 1 ? '' : 's') + ', ' + money(o.amt) + '</small></td>' +
        '<td style="padding:6px 4px"><input class="dsq-inp" type="number" min="0" step="1" data-k="limit" value="' + v('limit') + '" placeholder="' + (c.unpaidLimit > 0 ? c.unpaidLimit : 'off') + '" style="width:84px"></td>' +
        '<td style="padding:6px 4px"><input class="dsq-inp" type="number" min="0" step="1" data-k="amount" value="' + v('amount') + '" placeholder="' + (c.balanceAmount > 0 ? c.balanceAmount : 'off') + '" style="width:84px"></td>' +
        '<td style="padding:6px 4px"><input class="dsq-inp" type="number" min="1" step="1" data-k="repeat" value="' + v('repeat') + '" placeholder="' + (c.balanceRepeatDays || 7) + '" style="width:72px"></td>' +
        '<td style="padding:6px 4px"><select class="dsq-inp" data-k="auto" style="width:auto"><option value="">General</option><option value="no"' + (r.auto === false ? ' selected' : '') + '>No WhatsApp (alert only)</option></select></td>' +
        '<td style="padding:6px 4px;text-align:center"><input type="checkbox" data-k="off"' + (r.off ? ' checked' : '') + ' title="No balance alerts for this instructor"></td></tr>';
    }).join('');
    return head + '<div style="padding:0 14px 14px"><p style="font-size:.78rem;color:var(--txt3);margin:4px 0 10px">When an instructor\'s unpaid, admin-confirmed bookings reach <b>either</b> number, you get an alert and (if auto-messaging is on) they get the balance WhatsApp. <b>Leave a box blank to use the general limit</b> (' + E(gl) + ' or ' + E(ga) + '; change it in Auto-assign settings). The student limit also decides when that instructor is asked last for new students.</p>' +
      (list.length ? '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:.8rem"><thead><tr style="text-align:left;color:var(--txt3);font-size:.7rem;text-transform:uppercase"><th style="padding:4px 8px">Instructor</th><th>Message at students</th><th>or at £ owed</th><th>Repeat (days)</th><th>Auto WhatsApp</th><th>Off</th></tr></thead><tbody>' + rows + '</tbody></table></div><div style="margin-top:10px"><button type="button" class="btn-p" data-br="save"><i class="bi bi-check2"></i> Save limits</button> <span id="brOut" style="font-size:.78rem;margin-left:8px"></span></div>' : '<div style="color:var(--txt3);font-size:.8rem">No referral-model instructors yet.</div>') + '</div></div>';
  }
  function mount() {
    var list = document.getElementById('refInstrList'); if (!list || !list.parentNode) return;
    var box = document.getElementById('dsqBalRulesBox');
    if (!box) { box = document.createElement('div'); box.id = 'dsqBalRulesBox'; list.parentNode.insertBefore(box, list); }
    if (window.DSQAA && DSQAA.load) DSQAA.load().then(function () { box.innerHTML = html(); }); else box.innerHTML = html();
  }
  async function save() {
    if (BUSY) return; BUSY = true; var out = document.getElementById('brOut');
    var rules = {}, bad = '';
    document.querySelectorAll('#dsqBalRules tbody tr').forEach(function (tr) {
      var r = {}, id = tr.getAttribute('data-id');
      ['limit', 'amount', 'repeat'].forEach(function (k) { var el = tr.querySelector('[data-k="' + k + '"]'), t = (el.value || '').trim(); if (t === '') return; var n = Number(t); if (!isFinite(n) || n < 0 || (k === 'repeat' && n < 1)) { bad = 'Check the numbers for ' + tr.querySelector('b').textContent; return; } r[k] = k === 'amount' ? Math.round(n * 100) / 100 : Math.round(n); });
      if (tr.querySelector('[data-k="auto"]').value === 'no') r.auto = false;
      if (tr.querySelector('[data-k="off"]').checked) r.off = true;
      if (Object.keys(r).length) rules[id] = r;
    });
    if (bad) { if (out) out.innerHTML = '<span style="color:#f87171">' + E(bad) + '</span>'; BUSY = false; return; }
    var ok = false; try { ok = await DSQAA.patchCfg({ balanceRules: rules }); } catch (e) { }
    BUSY = false;
    if (ok) { toast('Balance limits saved', 'success', 2500); mount(); } else if (out) out.innerHTML = '<span style="color:#f87171">Not saved: see the message above.</span>';
  }
  document.addEventListener('click', function (ev) { var b = ev.target.closest && ev.target.closest('[data-br]'); if (!b) return; var k = b.getAttribute('data-br'); if (k === 'toggle') { OPEN = !OPEN; mount(); } else if (k === 'save') save(); });
  new MutationObserver(function () { var l = document.getElementById('refInstrList'); if (l && !document.getElementById('dsqBalRulesBox')) mount(); }).observe(document.body, { childList: true, subtree: true });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
