/* DriveSQ instructor business books: income (lesson payments from the calendar + extra income), expenses and mileage for the tax year,
   with a summary and a CSV for your accountant. This is a record-keeping aid, not tax advice: the mileage rates below are the HMRC
   simplified rates for cars (check gov.uk for the current figures) and the profit shown is an estimate. */
(function () {
  'use strict';
  (function () { if (document.getElementById('dsq-ui-css')) return; var st = document.createElement('style'); st.id = 'dsq-ui-css'; st.textContent = '.dsq-ghost{display:inline-flex;align-items:center;gap:6px;background:var(--dk3,#1c1c1c);border:1px solid var(--bdr,#2a2a2a);color:var(--txt2,#ccc);border-radius:9px;padding:6px 12px;font-size:.76rem;font-weight:600;cursor:pointer;text-decoration:none;font-family:inherit;line-height:1.2;transition:background .15s,border-color .15s,transform .1s}.dsq-ghost:hover{background:var(--dk2,#222);border-color:var(--red,#e10600);color:var(--txt,#fff)}.dsq-ghost:active{transform:scale(.97)}.dsq-ghost:focus-visible{outline:2px solid var(--red,#e10600);outline-offset:2px}@media (prefers-reduced-motion:reduce){.dsq-ghost{transition:none}}'; (document.head || document.documentElement).appendChild(st); })();
  var C = { sb: null, instr: null, toast: null }, S = { rows: [], lessons: [], missing: false, year: null, kind: 'expense' };
  var $ = function (id) { return document.getElementById(id); };
  var E = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var JS = function (v) { return String(v == null ? '' : v).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;'); };
  var toast = function (m, t) { try { (C.toast || window.showToast)(m, t || ''); } catch (e) { } };
  var iso = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  var money = function (v) { v = +v || 0; return (v < 0 ? '−' : '') + '£' + Math.abs(v).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  var CATS = ['Fuel', 'Car insurance', 'Car repairs and servicing', 'Franchise or DriveSQ fees', 'Phone and software', 'Training and ADI fees', 'Cleaning and valeting', 'Accountant', 'Marketing', 'Other'];
  var INC = ['Lessons (cash/bank, not in calendar)', 'Block booking', 'Other income'];
  var MISS = /instructor_books|relation|does not exist|schema cache/i;
  function init(o) { C.sb = o.sb || C.sb; C.instr = o.instr || C.instr; C.toast = o.toast || C.toast; }
  function taxYears() { var n = new Date(), y = n.getMonth() > 3 || (n.getMonth() === 3 && n.getDate() >= 6) ? n.getFullYear() : n.getFullYear() - 1; return [y, y - 1, y - 2]; }
  function range(y) { return [y + '-04-06', (y + 1) + '-04-05']; }
  function label(y) { return y + '/' + String(y + 1).slice(2); }
  function render(host) {
    var el = $(host); if (!el) return; if (S.year == null) S.year = taxYears()[0]; S.host = host;
    el.innerHTML = '<div style="text-align:center;color:var(--txt4);padding:24px;font-size:.82rem">Loading…</div>';
    var r = range(S.year);
    Promise.all([C.sb.from('instructor_books').select('*').eq('instructor_id', C.instr.id).gte('entry_date', r[0]).lte('entry_date', r[1]).order('entry_date', { ascending: false }).limit(2000),
      C.sb.from('lessons').select('id,student_name,lesson_date,payment_received,duration_hours,lesson_type').eq('instructor_id', C.instr.id).gte('lesson_date', r[0]).lte('lesson_date', r[1]).gt('payment_received', 0).limit(5000)]).then(function (a) {
      if (a[0].error) { S.missing = MISS.test(a[0].error.message || ''); el.innerHTML = S.missing ? '<div style="padding:14px;font-size:.8rem;color:#fbbf24;background:rgba(251,191,36,.08);border:1px solid rgba(251,191,36,.3);border-radius:10px">Business books need a one-off set-up: ask the admin to run <b>supabase/migrations/20261205_instructor_books.sql</b> in Supabase.</div>' : '<div style="color:#f87171;padding:14px;font-size:.8rem">' + E(a[0].error.message) + '</div>'; return; }
      S.rows = a[0].data || []; S.lessons = (a[1] && a[1].data) || []; draw();
    });
  }
  function totals() {
    var t = { lessonInc: 0, extraInc: 0, exp: 0, miles: 0, byCat: {} };
    S.lessons.forEach(function (l) { t.lessonInc += +l.payment_received || 0; });
    S.rows.forEach(function (r) { if (r.kind === 'income') t.extraInc += +r.amount || 0; else if (r.kind === 'expense') { t.exp += +r.amount || 0; t.byCat[r.category || 'Other'] = (t.byCat[r.category || 'Other'] || 0) + (+r.amount || 0); } else if (r.kind === 'mileage') t.miles += +r.miles || 0; });
    t.mileAllow = Math.min(t.miles, 10000) * 0.45 + Math.max(0, t.miles - 10000) * 0.25;
    t.income = t.lessonInc + t.extraInc; t.profit = t.income - t.exp; return t;
  }
  function draw() {
    var el = $(S.host), t = totals(), inp = 'class="dsq-inp" style="width:100%;font-size:.82rem"', k = S.kind;
    var stat = function (n, l, c) { return '<div style="min-width:0;background:var(--card-bg);border:1px solid var(--bdr);border-radius:12px;padding:10px;text-align:center"><div style="font-family:Oswald,sans-serif;font-size:1.15rem;font-weight:700;color:' + c + '">' + n + '</div><div style="font-size:.62rem;color:var(--txt4);text-transform:uppercase">' + l + '</div></div>'; };
    var yrs = taxYears().map(function (y) { return '<option value="' + y + '"' + (y === S.year ? ' selected' : '') + '>' + label(y) + '</option>'; }).join('');
    var tabs = ['expense', 'income', 'mileage'].map(function (x) { return '<button class="dsq-tab' + (k === x ? ' active' : '') + '" style="font-size:.74rem;padding:5px 10px" onclick="DSQBooks._kind(\'' + x + '\')">' + { expense: 'Expense', income: 'Extra income', mileage: 'Mileage' }[x] + '</button>'; }).join('');
    var cats = (k === 'income' ? INC : CATS).map(function (c) { return '<option>' + E(c) + '</option>'; }).join('');
    var form = '<div style="background:var(--dk3);border:1px solid var(--bdr);border-radius:12px;padding:12px;margin-bottom:12px"><div style="display:flex;gap:4px;margin-bottom:8px">' + tabs + '</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
      '<label style="font-size:.68rem;color:var(--txt3)">Date<input id="bk-date" type="date" value="' + iso(new Date()) + '" ' + inp + '></label>' +
      (k === 'mileage' ? '<label style="font-size:.68rem;color:var(--txt3)">Miles<input id="bk-miles" type="number" min="0" step="0.1" ' + inp + '></label>' : '<label style="font-size:.68rem;color:var(--txt3)">Amount (£)<input id="bk-amt" type="number" min="0" step="0.01" ' + inp + '></label>') +
      (k === 'mileage' ? '' : '<label style="font-size:.68rem;color:var(--txt3);grid-column:1/-1">Category<select id="bk-cat" ' + inp + '>' + cats + '</select></label>') +
      '<label style="font-size:.68rem;color:var(--txt3);grid-column:1/-1">' + (k === 'mileage' ? 'From, to and why (e.g. to test centre with a student)' : 'Note') + '<input id="bk-desc" ' + inp + '></label></div><button class="btn-p" style="width:100%;margin-top:10px" onclick="DSQBooks._add()">Add</button></div>';
    var list = S.rows.map(function (r) { var v = r.kind === 'mileage' ? (+r.miles || 0) + ' miles' : (r.kind === 'income' ? '+' : '−') + money(r.amount); return '<div style="display:flex;gap:8px;align-items:center;border-top:1px solid var(--bdr);padding:7px 0;font-size:.78rem"><span style="color:var(--txt3);min-width:74px">' + E(r.entry_date) + '</span><span style="flex:1;color:var(--txt2)">' + E(r.category || (r.kind === 'mileage' ? 'Mileage' : '')) + (r.description ? ' · <span style="color:var(--txt3)">' + E(r.description) + '</span>' : '') + '</span><b style="color:' + (r.kind === 'income' ? '#22c55e' : 'var(--txt)') + '">' + v + '</b><a href="javascript:void(0)" onclick="DSQBooks._del(\'' + JS(r.id) + '\')" style="color:#f87171;text-decoration:none">🗑</a></div>'; }).join('');
    var cat = Object.keys(t.byCat).sort(function (a, b) { return t.byCat[b] - t.byCat[a]; }).map(function (c) { return '<div style="display:flex;justify-content:space-between;font-size:.76rem;color:var(--txt2);padding:2px 0"><span>' + E(c) + '</span><b>' + money(t.byCat[c]) + '</b></div>'; }).join('');
    el.innerHTML = '<div style="display:flex;gap:8px;align-items:center;margin-bottom:10px;flex-wrap:wrap"><label style="font-size:.72rem;color:var(--txt3)">Tax year <select onchange="DSQBooks._year(this.value)" class="dsq-inp" style="width:auto;display:inline-block;font-size:.8rem">' + yrs + '</select></label><button class="btn-s" style="margin-left:auto;font-size:.74rem" onclick="DSQBooks._csv()">⬇️ Download CSV for your accountant</button></div>' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin-bottom:12px">' + stat(money(t.income), 'Income', '#22c55e') + stat(money(t.exp), 'Expenses', '#f87171') + stat(money(t.profit), 'Estimated profit', '#f5c518') + stat(Math.round(t.miles).toLocaleString('en-GB') + ' mi', 'Business miles', '#60a5fa') + '</div>' +
      '<div style="background:var(--card-bg);border:1px solid var(--bdr);border-radius:12px;padding:10px 12px;margin-bottom:12px;font-size:.76rem;color:var(--txt2)"><div style="display:flex;justify-content:space-between;gap:12px;padding:2px 0"><span>Lesson payments recorded in your calendar</span><b style="white-space:nowrap">' + money(t.lessonInc) + '</b></div><div style="display:flex;justify-content:space-between;gap:12px;padding:2px 0"><span>Extra income you added</span><b style="white-space:nowrap">' + money(t.extraInc) + '</b></div><div style="display:flex;justify-content:space-between;gap:12px;padding:2px 0"><span>Mileage allowance <span style="color:var(--txt4)">(45p a mile to 10,000, then 25p)</span></span><b style="white-space:nowrap">' + money(t.mileAllow) + '</b></div>' + (cat ? '<div style="border-top:1px solid var(--bdr);margin-top:6px;padding-top:6px"><div style="font-size:.62rem;color:var(--txt4);text-transform:uppercase;margin-bottom:3px">Expenses by category</div>' + cat + '</div>' : '') + '<div style="font-size:.66rem;color:var(--txt4);margin-top:6px">A record-keeping aid, not tax advice. If you claim mileage allowance you normally cannot also claim fuel and car running costs for the same car: ask your accountant. Check gov.uk for current rates.</div></div>' +
      rcpt() + form + (list ? '<div style="font-size:.62rem;color:var(--txt4);text-transform:uppercase;letter-spacing:1px;margin-bottom:2px">Entries</div>' + list : '<div style="text-align:center;color:var(--txt4);padding:14px;font-size:.8rem">No entries for this tax year yet.</div>');
  }
  /* receipts: a printable receipt for a lesson payment the student asks for */
  function rcpt() {
    var ls = S.lessons.slice().sort(function (a, b) { return String(b.lesson_date).localeCompare(String(a.lesson_date)); }).slice(0, 12); if (!ls.length) return '';
    return '<details style="background:var(--card-bg);border:1px solid var(--bdr);border-radius:12px;padding:8px 12px;margin-bottom:12px"><summary style="cursor:pointer;font-size:.8rem;font-weight:700;color:var(--txt)">🧾 Receipts for lesson payments</summary><div style="margin-top:8px">' +
      ls.map(function (l) { return '<div style="display:flex;gap:8px;align-items:center;font-size:.76rem;color:var(--txt2);padding:4px 0;border-top:1px solid var(--bdr)"><span style="flex:1;min-width:0">' + E(l.lesson_date) + ' · ' + E(l.student_name || 'Student') + '</span><b>' + money(l.payment_received) + '</b><button class="dsq-ghost" style="font-size:.7rem;padding:3px 9px" onclick="DSQBooks._receipt(\'' + JS(l.id) + '\')">Receipt</button></div>'; }).join('') + '</div></details>';
  }
  function receiptHtml(l, name) {
    var no = 'DSQ-' + String(l.lesson_date || '').replace(/-/g, '') + '-' + String(l.id || '').replace(/\W/g, '').slice(0, 6).toUpperCase();
    var hrs = +l.duration_hours || 0, d = new Date(l.lesson_date + 'T12:00:00');
    return '<!doctype html><meta charset="utf-8"><title>Receipt ' + E(no) + '</title><body style="font-family:Arial,sans-serif;max-width:560px;margin:30px auto;padding:0 18px;color:#111"><h1 style="margin:0 0 4px;font-size:1.5rem">Receipt</h1><div style="color:#666;font-size:.9rem;margin-bottom:20px">' + E(no) + '</div>' +
      '<table style="width:100%;border-collapse:collapse;font-size:.95rem"><tr><td style="padding:8px 0;color:#666">Received from</td><td style="text-align:right"><b>' + E(l.student_name || 'Student') + '</b></td></tr>' +
      '<tr><td style="padding:8px 0;color:#666">For</td><td style="text-align:right">' + E(l.lesson_type || 'Driving lesson') + (hrs ? ' (' + hrs + ' hour' + (hrs === 1 ? '' : 's') + ')' : '') + '</td></tr>' +
      '<tr><td style="padding:8px 0;color:#666">Lesson date</td><td style="text-align:right">' + E(d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })) + '</td></tr>' +
      '<tr><td style="padding:12px 0;border-top:2px solid #111;font-size:1.1rem"><b>Amount paid</b></td><td style="text-align:right;border-top:2px solid #111;font-size:1.2rem"><b>' + money(l.payment_received) + '</b></td></tr></table>' +
      '<div style="margin-top:28px;font-size:.9rem">Paid to <b>' + E(name || 'your instructor') + '</b>, DriveSQ driving instructor.</div><div style="margin-top:24px;color:#888;font-size:.78rem">Thank you. DriveSQ Driving School, drivesq.co.uk</div>' +
      '<div style="margin-top:20px"><button onclick="window.print()" style="padding:8px 16px;font-size:.9rem">Print or save as PDF</button></div></body>';
  }
  function _receipt(id) {
    var l = S.lessons.filter(function (x) { return String(x.id) === String(id); })[0]; if (!l) return;
    var w = window.open('', '_blank'); if (!w) { toast('Allow pop-ups to see the receipt.', 'error'); return; }
    w.document.write(receiptHtml(l, C.instr && (C.instr.full_name || C.instr.name))); w.document.close();
  }
  function _kind(k) { S.kind = k; draw(); }
  function _year(y) { S.year = +y; render(S.host); }
  function v(id) { var e = $(id); return e ? e.value : ''; }
  function _add() {
    var k = S.kind, row = { instructor_id: C.instr.id, kind: k, entry_date: v('bk-date') || iso(new Date()), description: v('bk-desc').trim() || null };
    if (k === 'mileage') { row.miles = +v('bk-miles'); row.category = 'Mileage'; if (!(row.miles > 0)) { toast('Enter the miles.', 'error'); return; } } else { row.amount = +v('bk-amt'); row.category = v('bk-cat'); if (!(row.amount > 0)) { toast('Enter an amount.', 'error'); return; } }
    C.sb.from('instructor_books').insert([row]).then(function (r) { if (r.error) { toast('Could not save: ' + r.error.message, 'error'); return; } toast('Added ✓', 'success'); render(S.host); });
  }
  function _del(id) { if (!confirm('Delete this entry?')) return; C.sb.from('instructor_books').delete().eq('id', id).then(function (r) { if (r.error) { toast(r.error.message, 'error'); return; } render(S.host); }); }
  function _csv() {
    var q = function (x) { x = String(x == null ? '' : x); return /[",\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }, out = [['Date', 'Type', 'Category', 'Amount (GBP)', 'Miles', 'Note']];
    S.lessons.forEach(function (l) { out.push([l.lesson_date, 'Income', 'Lesson payment', (+l.payment_received || 0).toFixed(2), '', l.student_name || '']); });
    S.rows.slice().reverse().forEach(function (r) { out.push([r.entry_date, r.kind === 'income' ? 'Income' : r.kind === 'expense' ? 'Expense' : 'Mileage', r.category || '', r.kind === 'mileage' ? '' : (+r.amount || 0).toFixed(2), r.kind === 'mileage' ? r.miles : '', r.description || '']); });
    var blob = new Blob([out.map(function (r) { return r.map(q).join(','); }).join('\n')], { type: 'text/csv' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'drivesq-books-' + label(S.year).replace('/', '-') + '.csv'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  window.DSQBooks = { receiptHtml: receiptHtml, _receipt: _receipt, init: init, render: render, totals: totals, _kind: _kind, _year: _year, _add: _add, _del: _del, _csv: _csv };
})();
