/* DriveSQ Auto-assign CONTROL CENTRE (admin). One screen to see and control everything auto-assign does.
   Tabs: Overview (what is happening right now) · Instructors (who is getting jobs) · Students booked (referral monitor) · Settings · Activity.
   It only READS and drives the pieces that already exist (admin-autoassign.js = settings/attention, admin-whatsapp.js = WhatsApp, the Supabase function = the engine). */
(function () {
  'use strict';
  var WANT_FN = '2026-12-03-referral-reader', TAB = 'overview', IFILT = 'all', ISEARCH = '', TIMER = null, FILTER = 'all', DATA = {};
  var E = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var SBc = function () { return window.DSQ_ADMIN && DSQ_ADMIN.sb && DSQ_ADMIN.sb(); };
  var toast = function (m, t, ms) { try { window.showToast(m, t || '', ms); } catch (e) { } };
  var ago = function (d) { var t = new Date(d).getTime(); if (!d || isNaN(t)) return ''; var m = Math.round((Date.now() - t) / 6e4); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; };
  var money = function (v) { return '£' + (Math.abs(v - Math.round(v)) < .005 ? Math.round(v) : v.toFixed(2)); };
  var londonHour = function () { return +new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: '2-digit', hour12: false }).format(new Date()) % 24; };
  var monday = function () { var m = new Date(); m.setHours(0, 0, 0, 0); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); return m.getTime(); };
  var dayStart = function () { var m = new Date(); m.setHours(0, 0, 0, 0); return m.getTime(); };
  function bookedWhen(r) { var t = 0; String(r.admin_notes || '').split('\n').forEach(function (l) { if (/✅ Booked — confirmed/.test(l)) { var d = Date.parse(l.split(' · ')[0]); if (!isNaN(d)) t = d; } }); return t || new Date(r.paid_at || r.created_at).getTime(); }
  var isBooked = function (r) { try { return !r.is_cancelled && !r.is_credit && DSQ_ADMIN.booked(r); } catch (e) { return false; } };
  var isAuto = function (r) { return /Auto-assigned/i.test(String(r.notes || '')) || /🤖 Auto-assigned/.test(String(r.admin_notes || '')); };

  var CSS = '#aaHub{position:fixed;inset:0;z-index:99990;background:var(--dk,#0b0b0e);color:var(--txt,#eee);overflow:auto;font-family:Inter,system-ui,sans-serif}' +
    '#aaHub .hb{max-width:1180px;margin:0 auto;padding:14px 16px 60px}' +
    '#aaHub .hh{display:flex;align-items:center;gap:12px;flex-wrap:wrap;position:sticky;top:0;z-index:3;background:var(--dk,#0b0b0e);padding:10px 0;border-bottom:1px solid var(--bdr,#2a2a33)}' +
    '#aaHub h1{font-family:Oswald,sans-serif;font-size:1.35rem;margin:0;font-weight:700}' +
    '#aaHub .tabs{display:flex;gap:4px;flex-wrap:wrap;margin:12px 0}' +
    '#aaHub .tab{border:1px solid var(--bdr,#2a2a33);background:transparent;color:var(--txt3,#aaa);border-radius:99px;padding:6px 14px;font-size:.8rem;font-weight:700;cursor:pointer}' +
    '#aaHub .tab.on{background:#dc2626;border-color:#dc2626;color:#fff}' +
    '#aaHub .kp{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:6px 0 14px}' +
    '#aaHub .k{border:1px solid var(--bdr,#2a2a33);border-radius:12px;padding:10px 12px;background:var(--dk2,#14141a)}' +
    '#aaHub .k b{display:block;font-family:Oswald,sans-serif;font-size:1.7rem;line-height:1.1}' +
    '#aaHub .k span{font-size:.7rem;color:var(--txt3,#aaa);text-transform:uppercase;letter-spacing:.04em}' +
    '#aaHub .k small{display:block;font-size:.68rem;color:var(--txt4,#888);margin-top:2px}' +
    '#aaHub .cd{border:1px solid var(--bdr,#2a2a33);border-radius:14px;background:var(--dk2,#14141a);padding:12px 14px;margin-bottom:14px}' +
    '#aaHub .cd h3{margin:0 0 8px;font-size:.92rem;font-weight:800;display:flex;align-items:center;gap:8px;flex-wrap:wrap}' +
    '#aaHub .g2{display:grid;grid-template-columns:1.25fr 1fr;gap:14px}@media(max-width:900px){#aaHub .g2{grid-template-columns:1fr}}' +
    '#aaHub table{width:100%;border-collapse:collapse;font-size:.78rem}#aaHub th{text-align:left;font-size:.66rem;text-transform:uppercase;letter-spacing:.05em;color:var(--txt4,#888);padding:6px 8px;border-bottom:1px solid var(--bdr,#2a2a33)}' +
    '#aaHub td{padding:7px 8px;border-bottom:1px solid var(--bdr,#2a2a33);vertical-align:middle}#aaHub tr:last-child td{border-bottom:0}' +
    '#aaHub .pill{display:inline-block;border-radius:99px;padding:2px 9px;font-size:.68rem;font-weight:800;border:1px solid}' +
    '#aaHub .feed{max-height:430px;overflow:auto}#aaHub .fi{display:flex;gap:9px;padding:7px 0;border-bottom:1px solid var(--bdr,#2a2a33);font-size:.78rem;line-height:1.45}#aaHub .fi:last-child{border:0}' +
    '#aaHub .fi i{font-style:normal;width:20px;text-align:center;flex:none}#aaHub .fi time{color:var(--txt4,#888);font-size:.68rem;white-space:nowrap;margin-left:auto}' +
    '#aaHub .bar{height:7px;border-radius:5px;background:var(--bdr,#2a2a33);overflow:hidden;min-width:70px}#aaHub .bar>div{height:100%;background:#22c55e}' +
    '#aaHub .sw{position:relative;width:54px;height:30px;border-radius:99px;border:0;cursor:pointer;transition:.2s}#aaHub .sw::after{content:"";position:absolute;top:3px;left:3px;width:24px;height:24px;border-radius:50%;background:#fff;transition:.2s}#aaHub .sw.on::after{left:27px}' +
    '#aaHub .empty{padding:18px;text-align:center;color:var(--txt4,#888);font-size:.8rem}' +
    '#aaHub .chips{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 8px}#aaHub .chip{border:1px solid var(--bdr,#2a2a33);background:transparent;color:var(--txt3,#aaa);border-radius:99px;padding:3px 11px;font-size:.72rem;cursor:pointer}#aaHub .chip.on{background:rgba(220,38,38,.18);border-color:#dc2626;color:#fff}' +
    '#aaHub .ibx{display:grid;grid-template-columns:330px 1fr;gap:12px;min-height:540px}#aaHub .ibl{border:1px solid var(--bdr,#2a2a33);border-radius:14px;overflow:hidden;display:flex;flex-direction:column;max-height:640px}#aaHub .ibl .lst{overflow:auto;flex:1}' +
    '#aaHub .cv{display:flex;gap:10px;padding:10px 12px;border-bottom:1px solid var(--bdr,#2a2a33);cursor:pointer;align-items:center}#aaHub .cv:hover{background:rgba(255,255,255,.04)}#aaHub .cv.on{background:rgba(245,197,24,.1);box-shadow:inset 3px 0 0 #F5C518}' +
    '#aaHub .av{flex:none;width:38px;height:38px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:.8rem;color:#fff}#aaHub .cv .mid{flex:1;min-width:0}#aaHub .cv b{font-size:.84rem;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#aaHub .cv small{display:block;color:var(--txt4,#888);font-size:.72rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '#aaHub .cv .tm{font-size:.66rem;color:var(--txt4,#888);white-space:nowrap}#aaHub .dot{display:inline-block;width:9px;height:9px;border-radius:50%;background:#ef4444;margin-left:4px}' +
    '#aaHub .ibr{border:1px solid var(--bdr,#2a2a33);border-radius:14px;display:flex;flex-direction:column;max-height:640px;min-height:540px}#aaHub .ibh{padding:10px 14px;border-bottom:1px solid var(--bdr,#2a2a33);display:flex;gap:8px;align-items:center;flex-wrap:wrap}' +
    '#aaHub .ibm{flex:1;overflow:auto;padding:12px 14px;display:flex;flex-direction:column;gap:6px;background:rgba(255,255,255,.02)}#aaHub .bb{max-width:78%;padding:7px 11px;border-radius:14px;font-size:.82rem;line-height:1.45;white-space:pre-wrap;word-break:break-word}' +
    '#aaHub .bb.in{align-self:flex-start;background:rgba(127,127,127,.16);border-bottom-left-radius:4px}#aaHub .bb.out{align-self:flex-end;background:rgba(209,10,17,.28);border-bottom-right-radius:4px}#aaHub .bb.tp{opacity:.8;font-style:italic}#aaHub .bb small{display:block;font-size:.62rem;opacity:.65;margin-top:2px;text-align:right}' +
    '#aaHub .day{align-self:center;font-size:.64rem;color:var(--txt4,#888);background:rgba(255,255,255,.06);border-radius:99px;padding:2px 10px;margin:6px 0}#aaHub .ibc{border-top:1px solid var(--bdr,#2a2a33);padding:10px 12px}#aaHub .ibc textarea{width:100%;box-sizing:border-box;min-height:58px;resize:vertical;font:inherit;font-size:.84rem;border-radius:10px;border:1px solid var(--bdr,#2a2a33);background:transparent;color:inherit;padding:8px 10px}' +
    '#aaHub .qr{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 7px}#aaHub .qr button{border:1px solid var(--bdr,#2a2a33);background:transparent;color:var(--txt3,#aaa);border-radius:99px;padding:3px 10px;font-size:.68rem;cursor:pointer}#aaHub .qr button:hover{color:#fff;border-color:#F5C518}' +
    '#aaHub .kc{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:0 0 12px}#aaHub .kc div{border:1px solid var(--bdr,#2a2a33);border-radius:12px;padding:10px 12px}#aaHub .kc b{display:block;font-size:1.25rem}#aaHub .kc span{font-size:.7rem;color:var(--txt4,#888);text-transform:uppercase;letter-spacing:.04em}' +
    '#aaHub .ibback{display:none}@media(max-width:820px){#aaHub .ibback{display:inline-block}#aaHub .ibx{grid-template-columns:1fr}#aaHub .ibx.sel .ibl{display:none}#aaHub .ibx:not(.sel) .ibr{display:none}#aaHub .bb{max-width:90%}}' +
    '#aaHub .scroll{overflow-x:auto}';

  /* ---------- data ---------- */
  async function load() {
    var sb = SBc(), cfg = (window.DSQAA && await DSQAA.load(true)) || {}, since3 = new Date(Date.now() - 3 * 864e5).toISOString(), since30 = new Date(Date.now() - 30 * 864e5).toISOString();
    var q = function (p) { return p.then(function (r) { return (r && r.data) || []; }, function () { return []; }); };
    var res = await Promise.all([
      q(sb.from('auto_assign_jobs').select('*').gte('updated_at', since3).order('updated_at', { ascending: false }).limit(80)),
      q(sb.from('waiting_list').select('id,student_name,postcode,notes,status,created_at').eq('status', 'waiting').order('created_at', { ascending: false }).limit(120)),
      q(sb.from('admin_activity_log').select('created_at,summary,action').eq('area', 'auto_assign').order('created_at', { ascending: false }).limit(60)),
      q(sb.from('wa_log').select('created_at,direction,template,status,error,student_name,to_phone,body,payload').order('created_at', { ascending: false }).limit(40)),
      q(sb.from('growth_settings').select('key,value').in('key', ['auto_assign_last_run', 'instructor_traits', 'packages', 'ai_sweep_state'])),
      q(sb.from('wa_log').select('created_at').eq('direction', 'in').order('created_at', { ascending: false }).limit(1)),
      q(sb.from('wa_log').select('created_at,template,error,to_phone').eq('status', 'failed').gte('created_at', new Date(Date.now() - 864e5).toISOString()).order('created_at', { ascending: false }).limit(50))]);
    var fees = []; try { fees = await q(sb.from('instructor_weekly_fees').select('instructor_id,week_start,expected,status').eq('status', 'unpaid')); } catch (e) { }
    var gs = {}; res[4].forEach(function (x) { gs[x.key] = x.value; });
    var jobIds = res[0].map(function (j) { return j.waiting_id; }), names = {};
    if (jobIds.length) { var w = await q(sb.from('waiting_list').select('id,student_name,postcode,created_at').in('id', jobIds)); w.forEach(function (x) { names[String(x.id)] = x; }); }
    var refs = (DSQ_ADMIN.refs() || []); if (!refs.length) { try { await window.loadReferrals(); refs = DSQ_ADMIN.refs() || []; } catch (e) { } }
    var st = null; try { st = window.DSQWA && await DSQWA.status(false); } catch (e) { }
    DATA = { fees: fees, cfg: cfg, jobs: res[0], waiting: res[1], log: res[2], wa: res[3], last: gs.auto_assign_last_run, lastIn: (res[5] || [])[0] || null, failed24: res[6] || [], sweep: gs.ai_sweep_state || {}, traits: gs.instructor_traits || {}, pk: gs.packages || {}, names: names, refs: refs, instrs: (DSQ_ADMIN.instrs() || []), att: (window.DSQAA ? DSQAA._att() : []), wast: st, at: Date.now() };
  }
  /* what is each instructor owed (same rule as the server): package minimum, else the franchise minimum, not before their start date */
  function owed(i) {
    var cfg = DATA.cfg, pk = DATA.pk || {}, p = (pk.by || {})[i.id], tiers = pk.tiers || {}, def = { normal: { noGuarantee: true }, silver: { min: 3 }, gold: { min: 5 }, platinum: { min: 7 } }, t = p && p.tier && p.active !== false ? (tiers[p.tier] || def[p.tier]) : null;
    var start = ((pk.frStart || {})[i.id]) || (p && p.start) || '', started = !start || start <= new Date().toISOString().slice(0, 10), min = 0, src = '';
    if (t && !t.noGuarantee) { min = p.min != null && p.min !== '' ? +p.min : (t.min || 0); src = 'package'; } else if ((!t || t.noGuarantee) && String(i.instructor_model || '').toLowerCase() === 'franchise' && cfg.franchiseMin > 0) { min = cfg.franchiseMin; src = 'franchise'; }
    return { min: min, start: start, started: started, src: src };
  }
  function stats(i) {
    var mon = monday(), d0 = dayStart(), s = { today: 0, week: 0, bookedWeek: 0, last: 0, unconfirmed: 0, unpaid: 0, unpaidAmt: 0, assigned30: 0, booked30: 0 }, t30 = Date.now() - 30 * 864e5;
    DATA.refs.forEach(function (r) {
      if (String(r.instructor_id) !== String(i.id) || r.is_cancelled || r.is_credit) return; var c = new Date(r.created_at).getTime(); if (c > s.last) s.last = c;
      if (c >= mon) s.week++; if (c >= d0) s.today++; var bk = isBooked(r); if (bk && c >= mon) s.bookedWeek++;
      if (c >= t30) { s.assigned30++; if (bk) s.booked30++; }
      if (!bk && !r.flag_color && !r.reply_status && !r.is_paid && (Date.now() - c) / 864e5 >= 3 && (Date.now() - c) / 864e5 < 45) s.unconfirmed++;
      if (bk && !r.is_paid && String(i.instructor_model || '').toLowerCase() === 'referral') { s.unpaid++; s.unpaidAmt += parseFloat(r.amount) || 0; }
    }); return s;
  }
  var JOB = { working: ['⏳', 'Working on it', '#60a5fa'], pending_accept: ['📲', 'Waiting for a reply', '#a78bfa'], assigned: ['✅', 'Assigned', '#22c55e'], attention: ['🚨', 'Needs you', '#ef4444'], retry: ['🔁', 'Trying again', '#60a5fa'], closed: ['•', 'Closed', '#94a3b8'] };

  /* ---------- pieces ---------- */
  function strip() {
    var c = DATA.cfg, on = !!c.enabled, h = londonHour(), open = h >= c.hours[0] && h < c.hours[1], wa = DATA.wast && DATA.wast.ok && DATA.wast.ready && !DATA.wast.error;
    var age = DATA.last && DATA.last.at ? Math.round((Date.now() - new Date(DATA.last.at)) / 6e4) : null, run = age !== null && age <= 15;
    var pill = function (t, col) { return '<span class="pill" style="color:' + col + ';border-color:' + col + '66;background:' + col + '14">' + t + '</span>'; };
    return '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:10px 0 2px">' +
      pill(on ? (c.mode === 'suggest' ? '● ON · suggest only' : '● ON · assigning') : '○ OFF', on ? (c.mode === 'suggest' ? '#a78bfa' : '#22c55e') : '#94a3b8') +
      pill(wa ? '● WhatsApp connected' : '● WhatsApp not connected', wa ? '#22c55e' : '#ef4444') +
      pill(age === null ? '● Cron has not run yet' : run ? '● Running by itself · ' + (age < 1 ? 'just now' : age + ' min ago') : '● Cron stopped · ' + (age < 60 ? age + ' min' : Math.round(age / 60) + ' h') + ' ago', run ? '#22c55e' : (on ? '#f59e0b' : '#94a3b8')) +
      (c.anytime !== false ? pill('● Messaging 24/7', '#22c55e') : pill(open ? '● Offering now (' + c.hours[0] + ':00–' + c.hours[1] + ':00)' : '● Quiet hours until ' + c.hours[0] + ':00', open ? '#22c55e' : '#94a3b8')) + '</div>' +
      (on && !run ? '<div style="border:1px solid #f59e0b;background:rgba(245,158,11,.1);border-radius:10px;padding:8px 12px;font-size:.78rem;margin:8px 0">⚠️ It is switched on but the Cron job is not running, so bookings only move when you press <b>Run now</b>. Settings → "Make it run by itself".</div>' : '') +
      (on && !wa && c.mode === 'assign' ? '<div style="border:1px solid #ef4444;background:rgba(239,68,68,.1);border-radius:10px;padding:8px 12px;font-size:.78rem;margin:8px 0">🚫 WhatsApp is not connected, so assigning would fail. Use <b>Suggest only</b> until it is connected.</div>' : '');
  }
  function kpis() {
    var jobs = DATA.jobs, cfg = DATA.cfg, since = cfg.since ? new Date(cfg.since).getTime() : 0, mon = monday(), d0 = dayStart();
    var waiting = DATA.waiting.filter(function (w) { return /\[WEB\]/i.test(w.notes || '') && new Date(w.created_at).getTime() >= since && !jobs.some(function (j) { return String(j.waiting_id) === String(w.id); }); }).length;
    var offers = jobs.filter(function (j) { return j.state === 'pending_accept'; }).length, auto = DATA.refs.filter(isAuto), aToday = auto.filter(function (r) { return !r.is_cancelled && new Date(r.created_at).getTime() >= d0; }).length, aWeek = auto.filter(function (r) { return !r.is_cancelled && new Date(r.created_at).getTime() >= mon; }).length;   // a declined (cancelled) referral is not an assignment that stands
    var bookedWk = DATA.refs.filter(function (r) { return isBooked(r) && new Date(r.created_at).getTime() >= mon; }).length, old = auto.filter(function (r) { return Date.now() - new Date(r.created_at) > 7 * 864e5 && Date.now() - new Date(r.created_at) < 45 * 864e5 && !r.is_cancelled; }), conv = old.length ? Math.round(old.filter(isBooked).length / old.length * 100) : null;
    var k = function (n, t, s, col) { return '<div class="k"><span>' + t + '</span><b' + (col ? ' style="color:' + col + '"' : '') + '>' + n + '</b>' + (s ? '<small>' + s + '</small>' : '') + '</div>'; };
    return '<div class="kp">' + k(waiting, 'Waiting to be picked up', 'new website bookings', waiting ? '#60a5fa' : '') + k(offers, 'Offers awaiting reply', 'instructors asked', offers ? '#a78bfa' : '') + k(aToday, 'Auto-assigned today', aWeek + ' this week') + k(bookedWk, 'Students booked this week', 'confirmed (admin / instructor / student)', '#22c55e') + k(conv === null ? '–' : conv + '%', 'Turned into bookings', 'auto-assigned students older than a week') + k(DATA.att.length, 'Need your attention', '', DATA.att.length ? '#ef4444' : '#22c55e') + '</div>';
  }
  function queue() {
    var names = DATA.names, ins = {}; DATA.instrs.forEach(function (i) { ins[String(i.id)] = i; }); var rows = DATA.jobs.filter(function (j) { return j.state !== 'closed'; }).slice(0, 12);
    return '<div class="cd"><h3>📋 Bookings being handled <span style="font-weight:500;font-size:.72rem;color:var(--txt4)">last 3 days</span>' + (rows.length ? '<button class="btn-s" style="font-size:.68rem;padding:1px 10px;margin-left:auto" title="Hide every finished or stuck row from this list" onclick="DSQHub.clearList()">🗑 Clear list</button>' : '') + '</h3>' + (rows.length ? '<div class="scroll"><table><thead><tr><th>Student</th><th>Status</th><th>Instructor</th><th>Since</th><th></th></tr></thead><tbody>' + rows.map(function (j) {
      var w = names[String(j.waiting_id)] || {}, st = JOB[j.state] || JOB.closed, i = ins[String(j.instructor_id)] || {}, note = String(j.note || '');
      return '<tr><td><b>' + E(w.student_name || 'Booking') + '</b><div style="font-size:.68rem;color:var(--txt4)">' + E(w.postcode || '') + '</div></td><td><span class="pill" style="color:' + st[2] + ';border-color:' + st[2] + '66">' + st[0] + ' ' + st[1] + '</span>' + (note ? '<div style="font-size:.66rem;color:var(--txt4);max-width:240px">' + E(note.slice(0, 110)) + '</div>' : '') + '</td><td>' + E(i.full_name || (j.instructor_id ? '…' : '–')) + (j.dist ? '<div style="font-size:.66rem;color:var(--txt4)">' + (Math.round(j.dist * 10) / 10) + ' mi</div>' : '') + '</td><td style="white-space:nowrap;color:var(--txt3)">' + ago(j.state === 'pending_accept' && j.expires_at ? j.expires_at : j.updated_at) + '</td><td style="text-align:right">' +
        (j.state === 'attention' ? '<button class="btn-p" style="font-size:.68rem;padding:2px 10px" onclick="DSQHub.openBooking(\'' + j.waiting_id + '\')">Open</button> <button class="btn-s" style="font-size:.68rem;padding:2px 10px" onclick="DSQHub.retry(\'' + j.waiting_id + '\')">Retry</button> <button class="btn-s" style="font-size:.68rem;padding:2px 10px" title="Forget who was already asked and start again from the beginning" onclick="DSQHub.retry(\'' + j.waiting_id + '\',true)">From scratch</button>' : '') + ' <button class="btn-s" style="font-size:.68rem;padding:2px 9px" title="Remove this booking from the list (it will not be picked up again)" onclick="DSQHub.removeJob(\'' + j.id + '\')">✕ Remove</button></td></tr>';
    }).join('') + '</tbody></table></div>' : '<div class="empty">Nothing in the queue. New website bookings appear here the moment they are picked up.</div>') + '</div>';
  }
  var ICON = function (x) { var s = (x.action || '') + ' ' + (x.summary || ''); return /attention|⚠️|failed/i.test(s) ? '🚨' : /assigned/i.test(s) ? '✅' : /offer|asked|WhatsApp/i.test(s) ? '📲' : /settings|turned/i.test(s) ? '⚙️' : '•'; };
  function feedItems() {
    var items = DATA.log.map(function (x) { return { t: x.created_at, i: ICON(x), s: x.summary, k: /attention|⚠️|failed/i.test((x.action || '') + (x.summary || '')) ? 'attention' : /assigned/i.test(x.summary || '') ? 'assigned' : 'other' }; });
    var ip = {}; (DATA.instrs || []).forEach(function (i) { var d = String(i.phone || '').replace(/\D/g, '').slice(-10); if (d) ip[d] = 1; });
    DATA.wa.forEach(function (w) { var out = w.direction === 'out', lab = String(w.template || '').replace(/^dsq_/, '').replace(/_/g, ' '); items.push({ t: w.created_at, i: w.status === 'failed' ? '❌' : out ? '📤' : '📥', s: (out ? 'WhatsApp ' + (w.status === 'failed' ? 'FAILED' : 'sent') + ' · ' + lab + (w.student_name ? ' · ' + w.student_name : '') : 'WhatsApp reply received' + (w.body ? ': ' + String(w.body).slice(0, 60) : '')) + (w.error ? ' (' + w.error + ')' : ''), k: w.status === 'failed' ? 'attention' : 'messages', phone: (!out && w.to_phone && !ip[String(w.to_phone).replace(/\D/g, '').slice(-10)] && w.body && !w.payload && !/^\[/.test(w.body)) ? w.to_phone : '' }); });
    return items.sort(function (a, b) { return new Date(b.t) - new Date(a.t); });
  }
  function feed(n, filter) {
    var it = feedItems().filter(function (x) { return !filter || filter === 'all' || x.k === filter; }).slice(0, n);
    return it.length ? it.map(function (x) { return '<div class="fi"><i>' + x.i + '</i><span>' + E(x.s) + (x.phone ? ' <button class="btn-s" style="font-size:.64rem;padding:1px 8px;margin-left:6px" title="Create a booking from this person\'s WhatsApp chat" onclick="DSQHub.chatBooking(\'' + E(x.phone) + '\')">➕ Booking</button>' : '') + '</span><time>' + ago(x.t) + '</time></div>'; }).join('') : '<div class="empty">Nothing yet. Once auto-assign picks up a booking, every step shows here live.</div>';
  }
  function attn() {
    var a = DATA.att.slice(0, 5); return '<div class="cd"><h3>🚨 Needs you <button class="btn-s" style="font-size:.68rem;padding:1px 10px;margin-left:auto" onclick="DSQAA.openAttention()">Open all (' + DATA.att.length + ')</button></h3>' + (a.length ? a.map(function (x) { return '<div class="fi"><i>⚠️</i><span><b>' + E(x.title) + '</b><br><span style="color:var(--txt3)">' + E((x.detail || '').slice(0, 140)) + '</span></span><time>' + ago(x.created_at) + '</time></div>'; }).join('') : '<div class="empty" style="color:#22c55e">✅ Nothing needs your attention</div>') + '</div>';
  }
  /* everything owed to DriveSQ right now: referral fees (booked, unpaid) and franchise weekly fees (unpaid, week started) */
  function money_() {
    var rows = [], now = Date.now();
    DATA.instrs.filter(function (i) { return i.status === 'approved'; }).forEach(function (i) {
      var s = stats(i), isRef = String(i.instructor_model || '').toLowerCase() === 'referral';
      var fr = (DATA.fees || []).filter(function (f) { return String(f.instructor_id) === String(i.id) && new Date(f.week_start + 'T00:00:00').getTime() <= now && parseFloat(f.expected) > 0; });
      var fa = fr.reduce(function (a, f) { return a + parseFloat(f.expected); }, 0);
      if (isRef && s.unpaidAmt > 0) rows.push({ n: i.full_name, what: s.unpaid + ' referral fee' + (s.unpaid === 1 ? '' : 's'), amt: s.unpaidAmt });
      if (fa > 0) rows.push({ n: i.full_name, what: fr.length + ' franchise week' + (fr.length === 1 ? '' : 's'), amt: fa });
    });
    rows.sort(function (a, b) { return b.amt - a.amt; }); var tot = rows.reduce(function (a, r) { return a + r.amt; }, 0);
    return '<div class="cd"><h3>💷 Money to collect <span style="margin-left:auto;font-weight:800;color:' + (tot ? '#f59e0b' : '#22c55e') + '">' + money(tot) + '</span></h3>' + (rows.length ? rows.slice(0, 8).map(function (r) { return '<div class="fi"><i>💷</i><span><b>' + E(r.n) + '</b> · ' + money(r.amt) + '<br><span style="color:var(--txt3)">' + E(r.what) + ' unpaid</span></span></div>'; }).join('') + (rows.length > 8 ? '<div style="font-size:.72rem;color:var(--txt4);padding:4px 2px">+ ' + (rows.length - 8) + ' more (see Finance / Referrals)</div>' : '') + '<div style="font-size:.7rem;color:var(--txt4);margin-top:6px">Every Monday you also get one summary in Needs you. Nothing is ever marked paid automatically.</div>' : '<div class="empty">Nobody owes anything. ✅</div>') + '</div>';
  }
  function overview() { return strip() + '<div style="height:10px"></div>' + kpis() + '<div class="g2"><div>' + queue() + attn() + money_() + '</div><div class="cd"><h3>🛰️ What is happening now <span style="font-weight:500;font-size:.7rem;color:#22c55e">● live</span></h3><div class="feed">' + feed(30) + '</div></div></div>'; }

  /* ---------- instructors ---------- */
  function instructorsTab() {
    var cfg = DATA.cfg, rows = DATA.instrs.filter(function (i) { return i.status === 'approved'; }).map(function (i) {
      var s = stats(i), o = owed(i), t = DATA.traits[i.id] || {}, idle = s.last ? Math.floor((Date.now() - s.last) / 864e5) : null, flags = [];
      if (!o.started) flags.push(['Starts ' + o.start, '#94a3b8']); else if (o.min && s.bookedWeek < o.min) flags.push(['Owed ' + (o.min - s.bookedWeek) + ' job' + (o.min - s.bookedWeek === 1 ? '' : 's'), '#f59e0b']);
      if (t.coveredOnly) flags.push(['Covered areas only', '#a78bfa']);
      if (t.only) flags.push([t.only === 'female' ? 'Women only' : 'Men only', '#a78bfa']); if (t.pausedUntil && t.pausedUntil >= new Date().toISOString().slice(0, 10)) flags.push(['Paused to ' + t.pausedUntil, '#94a3b8']);
      var own = ['maxMiles', 'maxDay', 'maxWeek', 'maxWeekHard', 'minWeek'].filter(function (k) { return t[k] !== undefined; }).length; if (own) flags.push(['Own limits', '#60a5fa']);
      if (t.noAuto) flags.push(['Ignored' + (t.noAutoNote ? ': ' + t.noAutoNote : ''), '#94a3b8']);
      if (cfg.dailyLimit > 0 && s.today >= cfg.dailyLimit) flags.push(['Over daily limit', '#ef4444']); if (cfg.weeklyLimit > 0 && s.bookedWeek >= cfg.weeklyLimit) flags.push(['Over weekly limit', '#ef4444']);
      if (cfg.unpaidLimit > 0 && s.unpaid >= cfg.unpaidLimit) flags.push(['Fees unpaid', '#ef4444']);
      if (idle === null || idle >= (cfg.droughtDays || 7)) flags.push(['No student ' + (idle === null ? 'yet' : idle + 'd'), '#f59e0b']);
      if (!flags.length) flags.push(['Available', '#22c55e']); if (t.sendMode === 'direct' || (t.sendMode !== 'ask' && String(i.instructor_model || '').toLowerCase() === 'franchise')) flags.push(['Sent straight away (no Accept)', '#60a5fa']); return { i: i, s: s, o: o, t: t, idle: idle, flags: flags, rank: (!o.started ? 9 : o.min && s.bookedWeek < o.min ? 0 : 1) };
    }).sort(function (a, b) { return a.rank - b.rank || String(a.i.full_name).localeCompare(String(b.i.full_name)); });
    var nIgn = rows.filter(function (r) { return r.t.noAuto; }).length;
    var IF = { all: ['All', function () { return true; }], avail: ['Available', function (r) { return !r.t.noAuto && r.flags[0][0] === 'Available'; }], behind: ['Behind minimum', function (r) { return r.o.started && r.o.min && r.s.bookedWeek < r.o.min; }], fees: ['Fees unpaid', function (r) { return r.flags.some(function (f) { return f[0] === 'Fees unpaid'; }); }], ign: ['Ignored (' + nIgn + ')', function (r) { return !!r.t.noAuto; }] };
    var chips = '<div class="chips" style="margin:6px 0">' + Object.keys(IF).map(function (k) { return '<button class="chip' + (IFILT === k ? ' on' : '') + '" onclick="DSQHub.ifilter(\'' + k + '\')">' + E(IF[k][0]) + '</button>'; }).join('') + '<input class="dsq-inp" id="aaISearch" placeholder="Search name…" value="' + E(ISEARCH) + '" oninput="DSQHub.isearch(this.value)" style="width:150px;padding:3px 8px;font-size:.74rem;margin-left:auto"></div>';
    var banner = nIgn ? '<div style="background:rgba(148,163,184,.12);border:1px solid #94a3b8;border-radius:8px;padding:6px 10px;margin:6px 0;font-size:.76rem">🚫 ' + nIgn + ' instructor' + (nIgn === 1 ? ' is' : 's are') + ' being ignored: they get no automatic students until you press ↩ Include again.</div>' : '';
    rows = rows.filter(function (r) { return IF[IFILT][1](r) && (!ISEARCH || String(r.i.full_name).toLowerCase().indexOf(ISEARCH.toLowerCase()) >= 0); });
    var PR = [[2, 'Top'], [1, 'High'], [0, 'Equal'], [-1, 'Low'], [-2, 'Last']];
    return '<div class="cd"><h3>👥 Who is getting jobs <span style="font-weight:500;font-size:.72rem;color:var(--txt4)">franchise instructors below their weekly minimum are offered the next student first</span></h3>' + banner + chips + (rows.length ? '<div class="scroll"><table><thead><tr><th>Instructor</th><th>Booked this week</th><th>Given today / week</th><th>Last student</th><th>Status</th><th>Priority</th><th>Auto-assign</th></tr></thead><tbody>' + rows.map(function (r) {
      var pct = r.o.min ? Math.min(100, Math.round(r.s.bookedWeek / r.o.min * 100)) : 0;
      return '<tr style="' + (r.t.noAuto ? 'opacity:.55' : '') + '"><td><b>' + E(r.i.full_name) + '</b><div style="font-size:.66rem;color:var(--txt4)">' + E(String(r.i.instructor_model || 'referral')) + (r.o.src ? ' · ' + r.o.src + ' min ' + r.o.min : '') + '</div></td><td>' + r.s.bookedWeek + (r.o.min ? ' of ' + r.o.min + '<div class="bar"><div style="width:' + pct + '%;background:' + (pct >= 100 ? '#22c55e' : '#f59e0b') + '"></div></div>' : '') + '</td><td>' + r.s.today + ' / ' + r.s.week + '</td><td style="color:var(--txt3)">' + (r.idle === null ? 'never' : r.idle === 0 ? 'today' : r.idle + ' d ago') + '</td><td>' + r.flags.map(function (f) { return '<span class="pill" style="color:' + f[1] + ';border-color:' + f[1] + '66;margin:1px">' + E(f[0]) + '</span>'; }).join('') + '</td><td><select class="dsq-inp" style="width:auto;padding:2px 6px;font-size:.74rem" onchange="DSQHub.prio(\'' + r.i.id + '\',this.value)">' + PR.map(function (p) { return '<option value="' + p[0] + '"' + ((r.t.priority || 0) === p[0] ? ' selected' : '') + '>' + (p[0] === 0 ? 'Equal (default)' : p[1]) + '</option>'; }).join('') + '</select></td><td>' + (r.t.noAuto ? '<button class="btn-p" style="font-size:.7rem;padding:2px 10px;white-space:nowrap" title="Include this instructor in auto-assign again" onclick="DSQHub.ignore(\'' + r.i.id + '\',false)">↩ Include again</button>' : '<button class="btn-s" style="font-size:.7rem;padding:2px 10px;white-space:nowrap" title="Auto-assign will skip this instructor (you can still assign them by hand) until you include them again" onclick="DSQHub.ignore(\'' + r.i.id + '\',true)">🚫 Ignore</button>') + ' <button class="btn-s" style="font-size:.7rem;padding:2px 10px;white-space:nowrap" title="This instructor\'s own auto-assign settings" onclick="DSQHub.instrSettings(\'' + r.i.id + '\')">⚙ Settings</button></td></tr>';
    }).join('') + '</tbody></table></div>' : '<div class="empty">No approved instructors loaded yet.</div>') + '</div>';
  }

  /* ---------- students booked (referral monitor) ---------- */
  function booked() {
    var mon = monday(), m0 = new Date(); m0.setHours(0, 0, 0, 0); m0.setDate(1); m0 = m0.getTime(); var t30 = Date.now() - 30 * 864e5;
    var all = DATA.refs.filter(function (r) { return !r.is_cancelled && !r.is_credit; }), bk = all.filter(isBooked), n = function (f, t) { return bk.filter(function (r) { return bookedWhen(r) >= f; }).length; };
    var unconf = all.filter(function (r) { var a = (Date.now() - new Date(r.created_at)) / 864e5; return !isBooked(r) && !r.flag_color && !r.reply_status && !r.is_paid && a >= 3 && a < 45; });
    var k = function (v, t, s, c) { return '<div class="k"><span>' + t + '</span><b' + (c ? ' style="color:' + c + '"' : '') + '>' + v + '</b>' + (s ? '<small>' + s + '</small>' : '') + '</div>'; };
    var per = DATA.instrs.filter(function (i) { return i.status === 'approved'; }).map(function (i) { var s = stats(i); return { i: i, s: s }; }).sort(function (a, b) { return b.s.bookedWeek - a.s.bookedWeek || b.s.booked30 - a.s.booked30; });
    return '<div class="kp">' + k(n(mon), 'Booked this week', 'confirmed ✅', '#22c55e') + k(n(m0), 'Booked this month', '') + k(n(t30), 'Booked, last 30 days', '') + k(bk.length, 'Booked, all time', 'counted from Referrals') + k(unconf.length, 'Not confirmed yet', 'given 3+ days ago, nothing marked', unconf.length ? '#f59e0b' : '') + '</div>' +
      '<div class="cd"><h3>📈 By instructor <span style="font-weight:500;font-size:.72rem;color:var(--txt4)">a student counts as booked once admin, the instructor or the student confirmed ✅ (or the fee is paid)</span></h3><div class="scroll"><table><thead><tr><th>Instructor</th><th>Given (30 days)</th><th>Booked (30 days)</th><th>Rate</th><th>Not confirmed</th><th>Unpaid fees</th><th></th></tr></thead><tbody>' + per.map(function (r) {
        var rate = r.s.assigned30 >= 3 ? Math.round(r.s.booked30 / r.s.assigned30 * 100) : null; return '<tr><td><b>' + E(r.i.full_name) + '</b></td><td>' + r.s.assigned30 + '</td><td><b>' + r.s.booked30 + '</b> <span style="color:var(--txt4)">(' + r.s.bookedWeek + ' this week)</span></td><td>' + (rate === null ? '–' : '<span style="color:' + (rate >= 60 ? '#22c55e' : rate >= 35 ? '#f59e0b' : '#ef4444') + '">' + rate + '%</span>') + '</td><td>' + (r.s.unconfirmed ? '<span class="pill" style="color:#f59e0b;border-color:#f59e0b66">' + r.s.unconfirmed + ' to chase</span>' : '–') + '</td><td>' + (r.s.unpaid ? r.s.unpaid + ' · ' + money(r.s.unpaidAmt) : '–') + '</td><td style="text-align:right"><button class="btn-s" style="font-size:.68rem;padding:1px 10px" onclick="try{openRefDetail(\'' + r.i.id + '\')}catch(e){}">Referrals</button></td></tr>';
      }).join('') + '</tbody></table></div></div>' +
      (unconf.length ? '<div class="cd"><h3>🕵️ Students nobody has confirmed <span style="font-weight:500;font-size:.72rem;color:var(--txt4)">the follow-up WhatsApps chase these, or mark them in Referrals</span></h3>' + unconf.sort(function (a, b) { return new Date(a.created_at) - new Date(b.created_at); }).slice(0, 12).map(function (r) { var i = DATA.instrs.filter(function (x) { return String(x.id) === String(r.instructor_id); })[0] || {}; return '<div class="fi"><i>•</i><span><b>' + E(r.student_name || 'Student') + '</b> · ' + E(i.full_name || '') + '</span><time>' + ago(r.created_at) + '</time></div>'; }).join('') + '</div>' : '');
  }

  /* ---------- tabs + shell ---------- */
  function body() {
    if (TAB === 'overview') return overview(); if (TAB === 'instructors') return instructorsTab(); if (TAB === 'booked') return booked();
    if (TAB === 'activity') return '<div class="cd"><h3>📜 Everything auto-assign has done</h3><div class="chips">' + [['all', 'All'], ['assigned', 'Assigned'], ['messages', 'WhatsApp'], ['attention', 'Problems']].map(function (f) { return '<button class="chip' + (FILTER === f[0] ? ' on' : '') + '" onclick="DSQHub.filter(\'' + f[0] + '\')">' + f[1] + '</button>'; }).join('') + '</div><div class="feed" style="max-height:none">' + feed(100, FILTER) + '</div></div>';
    if (TAB === 'ready') return readyTab();
    if (TAB === 'inbox') return '<div id="ibxRoot"><div class="empty">Loading your WhatsApp chats…</div></div>';
    if (TAB === 'usage') return '<div class="cd"><h3>📈 Claude usage <span style="font-weight:500;font-size:.72rem;color:var(--txt4)">every call the WhatsApp assistant makes</span><button class="btn-s" style="font-size:.7rem;padding:1px 10px;margin-left:auto" onclick="DSQHub.loadUsage()">↻ Refresh</button></h3><div id="usageBox"><div class="empty">Loading…</div></div></div>';
    if (TAB === 'adileads') return '<div class="cd"><h3>🎓 ADI Part 3 training enquiries <span style="font-weight:500;font-size:.72rem;color:var(--txt4)">from the booking form on the website</span><button class="btn-s" style="font-size:.7rem;padding:1px 10px;margin-left:auto" onclick="DSQHub.loadAdi()">↻ Refresh</button></h3><div id="adiList"><div class="empty">Loading…</div></div></div>';
    return '<div id="aaHolder"></div>';
  }
  /* ---------- test & readiness ---------- */
  var TPLS = null;
  function readyTab() {
    return '<div class="cd"><h3>✅ Is it ready to run for real? <button class="btn-s" style="font-size:.7rem;padding:1px 10px;margin-left:auto" onclick="DSQHub.recheck()">↻ Check again</button></h3><div id="hubReady"><div class="empty">Checking…</div></div></div>' +
      '<div class="cd"><h3>🔧 WhatsApp templates <span style="font-weight:500;font-size:.72rem;color:var(--txt4)">fixes "Template name does not exist" errors</span></h3><div style="font-size:.78rem;color:var(--txt3);margin-bottom:8px">Finds which WhatsApp account owns your number and which message templates it is missing, then creates them for you in the right account. They still need Meta\'s approval (usually a few hours).</div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn-s" onclick="DSQHub.diagnoseWa()">🔍 Diagnose</button><button class="btn-p" onclick="DSQHub.createTpls()">➕ Create the missing templates in Meta</button><button class="btn-s" onclick="DSQHub.webhookCheck(false)">📥 Check incoming messages</button><button class="btn-p" onclick="DSQHub.webhookCheck(true)">🔗 Connect incoming messages</button><button class="btn-p" onclick="DSQHub.readChats()">📥 Read recent WhatsApp chats now</button></div><div id="waDiag" style="font-size:.78rem;margin-top:10px"></div></div>' +
      '<div class="cd"><h3>🧪 Test a booking <span style="font-weight:500;font-size:.72rem;color:var(--txt4)">nothing is saved or sent: see who it would go to, and why</span></h3>' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;margin-bottom:8px"><label style="font-size:.72rem">Student postcode<input id="simPc" class="dsq-inp" placeholder="e.g. M14 5AB" style="margin-top:2px"></label>' +
      '<label style="font-size:.72rem">Lessons<select id="simType" class="dsq-inp" style="margin-top:2px"><option>Manual</option><option>Automatic</option></select></label>' +
      '<label style="font-size:.72rem">Female instructor<select id="simFem" class="dsq-inp" style="margin-top:2px"><option value="">Not asked</option><option value="require">Required</option><option value="prefer">Preferred</option></select></label>' +
      '<div style="display:flex;align-items:flex-end"><button class="btn-p" onclick="DSQHub.simulate()">Run the test</button></div></div><div id="simOut" style="font-size:.78rem"></div></div>';
  }
  async function readiness() {
    var c = DATA.cfg, items = [], add = function (level, title, detail, fix) { items.push({ level: level, title: title, detail: detail, fix: fix || '' }); };
    var fnv = DATA.wast && DATA.wast.version;
    add(fnv === WANT_FN ? 'ok' : 'bad', 'The WhatsApp function in Supabase is up to date', fnv === WANT_FN ? 'Version ' + fnv : (fnv ? 'Deployed version ' + fnv + ', latest is ' + WANT_FN : 'It has no version number, so it is an OLD copy'), fnv === WANT_FN ? '' : 'Open Supabase → Edge Functions → whatsapp, select all, paste the LATEST whatsapp file I sent, and press Deploy. Until then Diagnose and Create templates show "Unknown action".');
    var wa = DATA.wast && DATA.wast.ok && DATA.wast.ready && !DATA.wast.error;
    add(wa ? 'ok' : 'bad', 'WhatsApp is connected', wa ? ((DATA.wast.phone && (DATA.wast.phone.display_phone_number || '')) + ' ' + ((DATA.wast.phone && DATA.wast.phone.verified_name) || '')).trim() : (DATA.wast && DATA.wast.error) || 'Not connected', wa ? '' : 'Open the WhatsApp settings and follow the set-up steps (token and phone number ID in Supabase secrets).');
    var tp = null; try { tp = await DSQWA.call({ action: 'templates' }); } catch (e) { } TPLS = tp;
    if (!tp || !tp.ok) add('warn', 'Message templates', (tp && tp.error) || 'Could not check', 'Check the WhatsApp token has permission to read templates.');
    else if (tp.needWaba) add('warn', 'Message templates', 'I could not read your WhatsApp accounts with the current token.', 'Press Diagnose below for the reason, or add the optional Supabase secret WHATSAPP_WABA_ID (your WhatsApp Business Account ID).');
    else if (tp.notInAccount) add('bad', 'Message templates', 'Your number is not in any account this token can read.', (tp.advice || [])[0] || 'The token or phone number ID belongs to a different account.');
    else if (tp.needToken) add('bad', 'Message templates', 'No WhatsApp token', 'Add WHATSAPP_TOKEN.');
    else { var need = ['dsq_student_offer', 'dsq_new_student'], OPT = ['dsq_admin_summary', 'dsq_offer_reminder', 'dsq_adi_enquiry_received'], all = tp.templates.filter(function (t) { return t.status !== 'APPROVED'; }), bad = all.filter(function (t) { return OPT.indexOf(t.name) < 0; }), core = bad.filter(function (t) { return need.indexOf(t.name) >= 0; }), opt = tp.templates.filter(function (t) { return OPT.indexOf(t.name) >= 0; }), optWait = opt.filter(function (t) { return t.status !== 'APPROVED'; }), optMiss = OPT.filter(function (n) { return !opt.some(function (t) { return t.name === n; }); }), missCore = (tp.missing || []).filter(function (n) { return OPT.indexOf(n) < 0; });
      add(core.length ? 'bad' : bad.length ? 'warn' : 'ok', 'Message templates approved', bad.length ? bad.map(function (t) { return t.name + ': ' + t.status + (t.reason ? ' (' + t.reason + ')' : ''); }).join(' · ') : 'All ' + (tp.templates.length - opt.length) + ' core templates are Active', bad.length ? ((missCore.length ? missCore.length + ' do not exist in your number\'s account: press "Create the missing templates in Meta" below. ' : '') + 'Templates that are In review cannot send yet. The instructor offer templates must be Active before you use Assign mode.') : '');
      add(optWait.length || optMiss.length ? 'info' : 'ok', 'New optional features (summary, reminder, ADI reply)', optWait.length || optMiss.length ? 'Waiting on Meta: ' + optWait.map(function (t) { return t.name + ' (' + t.status + ')'; }).concat(optMiss.map(function (n) { return n + ' (not created yet)'; })).join(' · ') : 'All three templates are Active, so these features are fully on', optWait.length || optMiss.length ? 'Nothing that works today depends on these, so everything keeps running while Meta reviews them. The morning summary goes out through your existing alert template, the offer reminder only goes to instructors who messaged you in the last 24 hours, and the ADI reply waits. Each one upgrades by itself the moment its template is approved.' + (optMiss.length ? ' Press "Create the missing templates in Meta" to submit the ones not created yet.' : '') : ''); }
    var age = DATA.last && DATA.last.at ? Math.round((Date.now() - new Date(DATA.last.at)) / 6e4) : null;
    add(age !== null && age <= 15 ? 'ok' : (c.enabled ? 'bad' : 'warn'), 'Runs by itself (Cron job)', age === null ? 'It has never run by itself' : 'Last run ' + (age < 1 ? 'just now' : age + ' min ago'), age !== null && age <= 15 ? '' : 'Supabase → Integrations → Cron → every 2 minutes → whatsapp, body {"action":"auto_assign","cron":true}, header x-admin-key. See Settings → "Make it run by itself".');
    var inAge = DATA.lastIn ? Math.round((Date.now() - new Date(DATA.lastIn.created_at)) / 6e4) : null, inTxt = inAge === null ? 'no incoming message yet' : (inAge < 1 ? 'just now' : inAge < 60 ? inAge + ' min ago' : inAge < 1440 ? Math.round(inAge / 60) + ' h ago' : Math.round(inAge / 1440) + ' days ago');
    add(inAge === null ? 'warn' : inAge > 10080 ? 'warn' : 'ok', 'Incoming WhatsApp messages arrive', 'Last one received ' + inTxt, inAge === null || inAge > 10080 ? 'Nothing has arrived for a long time. If people have been messaging you, press "Check incoming messages" below: the Meta app may have lost its link to your WhatsApp account.' : '');
    var fl = DATA.failed24 || [], flBy = {}; fl.forEach(function (x) { var k = (x.template || 'message') + ': ' + String(x.error || 'failed').slice(0, 90); flBy[k] = (flBy[k] || 0) + 1; });
    add(fl.length === 0 ? 'ok' : fl.length >= 5 ? 'bad' : 'warn', 'WhatsApp messages that failed to send', fl.length ? fl.length + ' in the last 24 hours. ' + Object.keys(flBy).slice(0, 3).map(function (k) { return flBy[k] + ' × ' + k; }).join(' · ') : 'None in the last 24 hours', fl.length ? 'Open the Activity tab, or press Diagnose below if the reason mentions a template. Each failed offer or welcome also has an alert in Needs you.' : '');
    var sw = DATA.sweep || {}, swAge = sw.at ? Math.round((Date.now() - sw.at) / 6e4) : null;
    if (!c.aiAssistant) add('warn', 'Claude reads WhatsApp chats', 'Claude is OFF', 'Use the Claude dropdown at the top of the control centre: Read only (Claude reads chats and saves bookings, sends nothing) or Read + send.');
    else if (c.aiSend !== false) add('ok', 'Claude reads WhatsApp chats', 'Claude answers each message as it arrives', '');
    else if (c.aiTestOnly) add('warn', 'Claude reads WhatsApp chats', 'Test mode is ON: only your own phone is read, real students are skipped', 'Settings → WhatsApp booking assistant → untick test mode and Save.');
    else add(swAge !== null && swAge <= 5 ? 'ok' : 'warn', 'Claude reads WhatsApp chats', 'Reads each message as it arrives, and checks for unread chats every minute. ' + (swAge === null ? 'The catch-up has not run yet.' : 'Last check ' + (swAge < 1 ? 'just now' : swAge + ' min ago') + (sw.read ? ', read ' + sw.read + ' chat' + (sw.read === 1 ? '' : 's') + (sw.saved ? ', saved ' + sw.saved + ' booking' + (sw.saved === 1 ? '' : 's') : '') : ', nothing new')), swAge !== null && swAge <= 5 ? '' : 'It runs from the timer (cron). Check the line above says it last ran a minute or two ago.');
    var ins = DATA.instrs.filter(function (i) { return i.status === 'approved'; }), noLoc = ins.filter(function (i) { return !(String(i.postcode || '').trim() || /\b[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}\b/i.test(String(i.area || '') + ' ' + String(i.address || '')) || /\b[A-Z]{1,2}\d{1,2}[A-Z]?\b/i.test(String(i.area || '') + ' ' + String(i.coverage_postcodes || ''))); }), noPh = ins.filter(function (i) { return String(i.phone || '').replace(/\D/g, '').length < 10; }), noCov = ins.filter(function (i) { return !String(i.coverage_postcodes || '').trim(); });
    add(!ins.length ? 'bad' : (noLoc.length || noPh.length) ? 'warn' : 'ok', 'Instructors have a location and mobile number', ins.length ? (ins.length - Math.max(noLoc.length, noPh.length)) + ' of ' + ins.length + ' ready' + (noLoc.length ? ' · no location: ' + noLoc.map(function (i) { return i.full_name; }).join(', ') : '') + (noPh.length ? ' · no mobile: ' + noPh.map(function (i) { return i.full_name; }).join(', ') : '') : 'No approved instructors', (noLoc.length || noPh.length) ? 'Add the missing postcode / mobile number on their profile (Settings → 🩺 Check my data lists them).' : '');
    if (noCov.length) add('warn', 'Covered postcodes', noCov.length + ' instructor(s) have none set: ' + noCov.slice(0, 6).map(function (i) { return i.full_name; }).join(', '), 'They still get offers by distance, but the "no reply after 35 minutes, assign anyway" rule only works for postcodes they cover.');
    var nF = ins.filter(function (i) { return (DATA.traits[i.id] || {}).female; }).length; add(nF ? 'ok' : 'warn', 'Female instructors marked', nF ? nF + ' marked' : 'None marked', nF ? '' : 'Tick "Female instructor" on each female instructor\'s profile, or bookings that ask for one will always come to you.');
    add(c.adminPhone && c.adminAlerts ? 'ok' : 'warn', 'You get alerts on WhatsApp', c.adminPhone ? (c.adminAlerts ? 'To ' + c.adminPhone : 'Alerts are switched off') : 'No number set', 'Settings → Alerts to you → your WhatsApp number.');
    var old = null; try { old = typeof window.getAutoAssign === 'function' ? await window.getAutoAssign() : null; } catch (e) { } add(old ? 'bad' : 'ok', 'Old autopilot is off', old ? 'The old autopilot is still ON and can assign students too' : 'Off', old ? 'Switch it off (Settings shows a button) so the two do not both assign.' : '');
    var wb = DATA.waiting.filter(function (w) { return /\[WEB\]/i.test(w.notes || ''); })[0]; add('info', 'Website bookings arriving', wb ? 'Latest waiting booking: ' + ago(wb.created_at) : 'No waiting website bookings right now', '');
    return items;
  }
  async function fillReady() {
    var el = document.getElementById('hubReady'); if (!el) return; var items = await readiness(); el = document.getElementById('hubReady'); if (!el) return;
    var bad = items.filter(function (x) { return x.level === 'bad'; }).length, warn = items.filter(function (x) { return x.level === 'warn'; }).length, ICO = { ok: ['✅', '#22c55e'], warn: ['⚠️', '#f59e0b'], bad: ['❌', '#ef4444'], info: ['ℹ️', '#60a5fa'] };
    el.innerHTML = '<div style="border:1px solid ' + (bad ? '#ef4444' : warn ? '#f59e0b' : '#22c55e') + '66;background:' + (bad ? 'rgba(239,68,68,.08)' : warn ? 'rgba(245,158,11,.08)' : 'rgba(34,197,94,.08)') + ';border-radius:10px;padding:9px 12px;margin-bottom:8px;font-weight:800">' + (bad ? '❌ Not ready: ' + bad + ' thing' + (bad === 1 ? '' : 's') + ' to fix before using Assign mode' : warn ? '⚠️ Nearly ready: ' + warn + ' thing' + (warn === 1 ? '' : 's') + ' worth checking' : '✅ Everything checks out') + '</div>' +
      items.map(function (x) { var i = ICO[x.level]; return '<div class="fi"><i>' + i[0] + '</i><span><b>' + E(x.title) + '</b><br><span style="color:var(--txt3)">' + E(x.detail) + '</span>' + (x.fix ? '<br><span style="color:' + i[1] + ';font-size:.72rem">' + E(x.fix) + '</span>' : '') + '</span></div>'; }).join('');
    return items;
  }
  function recheck() { fillReady(); }
  async function diagnoseWa() {
    var o = document.getElementById('waDiag'); if (!o) return; o.textContent = 'Looking at your WhatsApp accounts…'; var r = await DSQWA.call({ action: 'diagnose' });
    if (!r.ok) { o.innerHTML = '<span style="color:#f87171">' + E(r.error || 'Failed') + '</span>'; return; }
    o.innerHTML = (r.advice || []).map(function (a) { return '<div class="fi"><i>' + (/not exist|not in any|another account|mismatch|could not read/i.test(a) ? '⚠️' : /All templates exist/.test(a) ? '✅' : 'ℹ️') + '</i><span>' + E(a) + '</span></div>'; }).join('') +
      (r.templates ? '<div class="scroll" style="margin-top:6px"><table><thead><tr><th>Template</th><th>Status in your number\'s account</th></tr></thead><tbody>' + r.templates.map(function (t) { var col = t.status === 'APPROVED' ? '#22c55e' : t.status === 'MISSING' ? '#ef4444' : '#f59e0b'; return '<tr><td>' + E(t.name) + '</td><td><span class="pill" style="color:' + col + ';border-color:' + col + '66">' + E(t.status) + '</span></td></tr>'; }).join('') + '</tbody></table></div>' : '');
  }
  /* are Meta's incoming messages (replies, button taps, new chats) reaching this system? fix = subscribe the app to your WhatsApp account */
  async function webhookCheck(fix) {
    var o = document.getElementById('waDiag'); if (!o) return; o.textContent = 'Asking Meta…'; var r = await DSQWA.call({ action: 'webhook_check', fix: !!fix });
    if (!r.ok) { o.innerHTML = '<span style="color:#f87171">' + E(r.error || 'Failed') + '</span>'; return; }
    o.innerHTML = (r.advice || []).map(function (a) { return '<div class="fi"><i>' + (/^✅/.test(a) ? '✅' : '⚠️') + '</i><span>' + E(a.replace(/^[✅❌⚠️]+\s*/, '')) + '</span></div>'; }).join('') + '<div style="font-size:.72rem;color:var(--txt4);margin-top:6px">Also check in Meta (Use cases → Customize → Production setup) that the callback URL ends in /functions/v1/whatsapp and that <b>messages</b> is Subscribed.</div>';
  }
  async function readChats() {
    var o = document.getElementById('waDiag'); if (!o) return; o.textContent = 'Claude is reading the last 24 hours of WhatsApp chats… (about a minute)'; var r = await DSQWA.call({ action: 'read_chats' });
    if (!r.ok) { o.innerHTML = '<span style="color:#f87171">' + E(r.error || 'Failed') + '</span>'; return; }
    var T = { saved: '✅ booking saved', updated: '📎 details added to their booking', duplicate: 'already had their booking', incomplete: '⚠️ still missing something', none: 'nothing to read', error: '❌ Claude could not read it' };
    o.innerHTML = '<div class="fi"><i>📥</i><span><b>' + r.chats + ' chat(s) read, ' + r.saved + ' booking(s) saved.</b> Nothing was sent to anyone.</span></div>' + (r.results || []).map(function (x) { return '<div class="fi"><i>•</i><span>' + E(x.number) + ': ' + E(T[x.result] || x.result) + (x.missing && x.missing.length ? ' (missing ' + E(x.missing.join(', ')) + ')' : '') + '</span></div>'; }).join('');
  }
  /* create a booking by hand from a person's WhatsApp chat: Claude fills the boxes from what they wrote, you check or change anything, then save */
  async function chatBooking(phone) {
    var old = document.getElementById('aaChatDlg'); if (old) old.remove();
    var d = document.createElement('div'); d.id = 'aaChatDlg'; d.style.cssText = 'position:fixed;inset:0;z-index:100002;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:12px';
    d.innerHTML = '<div style="background:var(--dk2,#16161c);border:1px solid var(--bdr,#2a2a33);border-radius:14px;max-width:640px;width:100%;max-height:92vh;overflow:auto;padding:16px"><div class="empty">Claude is reading the chat…</div></div>'; document.body.appendChild(d);
    var r = await DSQWA.call({ action: 'chat_details', phone: phone }), box = d.firstChild;
    if (!r.ok) { box.innerHTML = '<div style="color:#f87171">' + E(r.error || 'Failed') + '</div><button class="btn-s" style="margin-top:10px" onclick="document.getElementById(\'aaChatDlg\').remove()">Close</button>'; return; }
    var p = r.proposed || {}, fld = function (k, label, v, ph) { return '<label style="font-size:.72rem;display:block"><span style="color:var(--txt3)">' + label + '</span><input type="text" data-c="' + k + '" class="dsq-inp" value="' + E(v || '') + '" placeholder="' + E(ph || '') + '" style="margin-top:2px;width:100%"></label>'; };
    var sel = function (k, label, opts, v) { return '<label style="font-size:.72rem;display:block"><span style="color:var(--txt3)">' + label + '</span><select data-c="' + k + '" class="dsq-inp" style="margin-top:2px;width:100%">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === (v || '') ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>'; };
    box.innerHTML = '<div style="display:flex;align-items:center"><b>➕ Create a booking from this chat</b><button class="btn-s" style="margin-left:auto" onclick="document.getElementById(\'aaChatDlg\').remove()">✕</button></div>' +
      '<div style="font-size:.72rem;color:var(--txt4);margin:4px 0 8px">Number: ' + E(r.phone) + '. Claude filled in what the person clearly wrote. Check or change anything, then save. Nothing is sent to them.</div>' +
      (r.existing ? '<div style="background:rgba(245,197,24,.1);border:1px solid rgba(245,197,24,.4);border-radius:8px;padding:6px 9px;font-size:.74rem;margin-bottom:8px">⚠️ This number already has a booking (' + E(r.existing.name) + ', ' + E(r.existing.status) + ') in the last 14 days. If it is still waiting, edit that one on the waiting list instead.</div>' : '') +
      (r.note ? '<div style="font-size:.74rem;color:#fbbf24;margin-bottom:8px">' + E(r.note) + '</div>' : '') +
      '<div style="background:rgba(255,255,255,.04);border-radius:8px;padding:7px 9px;font-size:.74rem;max-height:130px;overflow:auto;margin-bottom:10px"><b style="font-size:.7rem;color:var(--txt3)">What they wrote</b>' + ((r.messages || []).length ? r.messages.map(function (m) { return '<div>• ' + E(m.text) + '</div>'; }).join('') : '<div>(no text messages in the last 3 days)</div>') + '</div>' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:9px">' + fld('name', 'Full name *', p.name) + fld('postcode', 'Postcode *', p.postcode, 'e.g. M14 5AA') +
      sel('gearbox', 'Gearbox *', [['', 'Choose…'], ['manual', 'Manual'], ['automatic', 'Automatic']], String(p.gearbox || '').toLowerCase()) + sel('lesson_type', 'Lesson type', [['standard', 'Standard'], ['intensive', 'Intensive'], ['refresher', 'Refresher'], ['mock_test', 'Mock test']], p.lesson_type || 'standard') +
      fld('availability', 'Availability', p.availability, 'days / times') + fld('address', 'Address / pick-up', p.address) + fld('experience', 'Experience', p.experience) + fld('test_date', 'Test date / time', p.test_date) + fld('test_centre', 'Test centre', p.test_centre) + fld('licence', 'Provisional licence', p.licence, 'yes / no / applying') +
      sel('instructor_gender', 'Instructor', [['', 'No preference'], ['female_required', 'Female only'], ['female_preferred', 'Female preferred'], ['male', 'Male']], p.instructor_gender) + '</div>' +
      '<label style="font-size:.72rem;display:block;margin-top:9px"><span style="color:var(--txt3)">Notes</span><input type="text" data-c="notes" class="dsq-inp" value="' + E(p.notes || '') + '" style="margin-top:2px;width:100%"></label>' +
      '<div id="aaChatMsg" style="font-size:.78rem;margin-top:8px"></div><div style="display:flex;gap:8px;margin-top:12px"><button class="btn-p" onclick="DSQHub.saveChatBooking(\'' + E(r.phone) + '\')">💾 Create booking</button><button class="btn-s" onclick="document.getElementById(\'aaChatDlg\').remove()">Cancel</button></div>';
  }
  async function saveChatBooking(phone) {
    var d = document.getElementById('aaChatDlg'); if (!d) return; var o = { action: 'create_booking', phone: phone }, m = document.getElementById('aaChatMsg');
    d.querySelectorAll('[data-c]').forEach(function (el) { o[el.getAttribute('data-c')] = el.value; });
    if (!String(o.name || '').trim() || !String(o.postcode || '').trim() || !o.gearbox) { m.innerHTML = '<span style="color:#f87171">Name, postcode and gearbox are needed.</span>'; return; }
    m.textContent = 'Saving…'; var r = await DSQWA.call(o);
    if (!r.ok) { m.innerHTML = '<span style="color:#f87171">' + E(r.error || 'Failed') + '</span>'; return; }
    m.innerHTML = '<span style="color:#4ade80">✅ Booking created for ' + E(r.name) + ' (' + E(r.pc) + ', ' + E(r.gear) + '). Auto-assign will pick it up.</span>'; setTimeout(function () { var x = document.getElementById('aaChatDlg'); if (x) x.remove(); refresh(true); }, 1400);
  }
  /* ---------- ADI Part 3 enquiries (private: read through the function with the admin key) ---------- */
  var ADI = [], AFILT = 'new', INBOX_N = 0, TICK = 0;
  async function loadAdi() {
    var o = document.getElementById('adiList'); if (!o) return; var r = await DSQWA.call({ action: 'adi_leads' });
    if (!r.ok) { o.innerHTML = '<span style="color:#f87171">' + E(r.error || 'Could not load the enquiries. Deploy the latest whatsapp function and run the adi_enquiries SQL.') + '</span>'; return; }
    ADI = r.leads || []; drawAdi();
  }
  function drawAdi() {
    var o = document.getElementById('adiList'); if (!o) return; var cnt = function (st) { return ADI.filter(function (x) { return st === 'all' || x.status === st; }).length; };
    var chips = [['new', 'New'], ['contacted', 'Contacted'], ['booked', 'Booked'], ['closed', 'Closed'], ['all', 'All']].map(function (f) { return '<button class="chip' + (AFILT === f[0] ? ' on' : '') + '" onclick="DSQHub.adiFilter(\'' + f[0] + '\')">' + f[1] + ' (' + cnt(f[0]) + ')</button>'; }).join('');
    var list = ADI.filter(function (x) { return AFILT === 'all' || x.status === AFILT; });
    var kv = function (k, v) { return v ? '<div><span style="color:var(--txt4)">' + k + '</span> ' + E(v) + '</div>' : ''; };
    o.innerHTML = '<div class="chips" style="margin-bottom:8px">' + chips + '</div>' + (list.length ? list.map(function (x) {
      var num = String(x.phone || '').replace(/\D/g, ''), msg = 'Hi ' + String(x.name || '').split(' ')[0] + ', it is DriveSQ about your ADI Part 3 training enquiry. ';
      var help = (x.help || []).join(', '), dl = x.test_date ? new Date(x.test_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
      return '<div style="border:1px solid var(--bdr,#2a2a33);border-radius:12px;padding:10px 12px;margin-bottom:9px;' + (x.status === 'new' ? 'border-left:4px solid #F5C518' : '') + '">' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><b style="font-size:.95rem">' + E(x.name) + '</b><span style="color:var(--txt4);font-size:.7rem">' + ago(x.created_at) + '</span>' +
        '<a class="btn-s" style="font-size:.7rem;padding:2px 9px;margin-left:auto;text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/' + num + '?text=' + encodeURIComponent(msg) + '">💬 WhatsApp</a><a class="btn-s" style="font-size:.7rem;padding:2px 9px;text-decoration:none" href="tel:+' + num + '">📞 Call</a>' + (x.email ? '<a class="btn-s" style="font-size:.7rem;padding:2px 9px;text-decoration:none" href="mailto:' + E(x.email) + '">✉️ Email</a>' : '') + '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:2px 14px;font-size:.76rem;margin-top:6px">' + kv('Phone', x.phone) + kv('Stage', x.stage) + kv('Part 1 passed', x.part1_pass) + kv('Trainee licence', x.trainee_licence + (x.licence_start ? ' (from ' + x.licence_start + ')' : '')) + kv('Test', [dl, x.test_centre].filter(Boolean).join(' · ')) + kv('Part 3 attempts so far', x.attempts ? String(x.attempts) : '') + kv('Car', x.car) + kv('Wants help with', help) + kv('Free', x.availability) + kv('When', x.urgency) + kv('Postcode', x.postcode) + kv('Contact by', x.contact_pref) + '</div>' +
        (x.message ? '<div style="font-size:.76rem;margin-top:5px;padding:6px 9px;border-radius:8px;background:rgba(255,255,255,.04)">“' + E(x.message) + '”</div>' : '') +
        '<div style="display:flex;gap:7px;flex-wrap:wrap;margin-top:8px;align-items:center"><select class="dsq-inp" id="adiSt' + E(x.id) + '" style="font-size:.74rem">' + [['new', 'New'], ['contacted', 'Contacted'], ['booked', 'Booked'], ['closed', 'Closed']].map(function (o2) { return '<option value="' + o2[0] + '"' + (x.status === o2[0] ? ' selected' : '') + '>' + o2[1] + '</option>'; }).join('') + '</select>' +
        '<input class="dsq-inp" id="adiNote' + E(x.id) + '" type="text" maxlength="600" placeholder="Your note (only you see it)" value="' + E(x.admin_notes || '') + '" style="flex:1;min-width:160px;font-size:.74rem"><button class="btn-p" style="font-size:.72rem;padding:3px 12px" onclick="DSQHub.adiSave(\'' + E(x.id) + '\')">💾 Save</button></div></div>';
    }).join('') : '<div class="empty">No enquiries here yet. They appear the moment someone sends the form.</div>');
  }
  async function adiSave(id) {
    var st = document.getElementById('adiSt' + id), nt = document.getElementById('adiNote' + id); if (!st) return;
    var r = await DSQWA.call({ action: 'adi_lead_update', id: id, status: st.value, note: nt ? nt.value : '' });
    if (!r.ok) { alert(r.error || 'Not saved'); return; } ADI.forEach(function (x) { if (String(x.id) === String(id)) { x.status = st.value; x.admin_notes = nt ? nt.value : ''; } }); drawAdi();
  }
  /* ---------- WhatsApp inbox ---------- */
  var IBX = { list: [], filter: 'need', q: '', sel: '', thread: null, busy: false };
  var QUICK = ['Thanks for your message! We\'ll get back to you shortly.', 'Could you send me your full postcode, please?', 'Do you prefer manual or automatic?', 'What days and times suit you?', 'Thanks, I\'ve passed that to your instructor.', 'No problem at all, thanks for letting us know.'];
  var ROLE = { instructor: ['Instructor', '#2563eb'], student: ['Student', '#16a34a'], adi: ['ADI enquiry', '#9333ea'], new: ['New contact', '#64748b'] };
  var initials = function (n, ph) { var w = String(n || '').trim().split(/\s+/).filter(Boolean); return w.length ? (w[0][0] + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase() : String(ph || '?').slice(-2); };
  var nice = function (ph) { var d = String(ph || '').replace(/\D/g, ''); return d.length === 12 && d.indexOf('44') === 0 ? '0' + d.slice(2, 6) + ' ' + d.slice(6) : '+' + d; };
  async function pollInbox() { try { var r = await DSQWA.call({ action: 'inbox_list' }); if (r && r.ok) { INBOX_N = r.needsReply || 0; IBX.list = r.conversations || []; var b = document.getElementById('hubInboxBadge'); if (b) { b.textContent = INBOX_N || ''; b.style.cssText = INBOX_N ? 'background:#ef4444;color:#fff;border-radius:99px;padding:0 7px;font-size:.66rem;font-weight:800;margin-left:5px' : ''; } } } catch (e) { } }
  async function loadInbox() { var o = document.getElementById('ibxRoot'); if (!o) return; var r = await DSQWA.call({ action: 'inbox_list' }); if (!r.ok) { o.innerHTML = '<div class="cd"><span style="color:#f87171">' + E(r.error || 'Could not load the chats. Deploy the latest whatsapp function.') + '</span></div>'; return; } IBX.list = r.conversations || []; INBOX_N = r.needsReply || 0; drawInbox(true); }
  function inboxTick() { if (!document.getElementById('ibxRoot')) return; DSQWA.call({ action: 'inbox_list' }).then(function (r) { if (r && r.ok) { IBX.list = r.conversations || []; INBOX_N = r.needsReply || 0; drawList(); } }); if (IBX.sel) refreshThread(true); }
  function filtered() { var q = IBX.q.toLowerCase(); return IBX.list.filter(function (c) { if (IBX.filter === 'need' && !c.needsReply) return false; if (IBX.filter === 'student' && c.role !== 'student') return false; if (IBX.filter === 'instructor' && c.role !== 'instructor') return false; if (IBX.filter === 'adi' && c.role !== 'adi' && !c.adi) return false; if (q && (c.name + ' ' + c.phone + ' ' + c.lastText).toLowerCase().indexOf(q) < 0) return false; return true; }); }
  function drawList() {
    var o = document.getElementById('ibList'); if (!o) return; var list = filtered(), cnt = function (f) { return IBX.list.filter(function (c) { return f === 'all' ? true : f === 'need' ? c.needsReply : f === 'adi' ? (c.role === 'adi' || c.adi) : c.role === f; }).length; };
    var chips = document.getElementById('ibChips'); if (chips) chips.innerHTML = [['need', 'Needs reply'], ['all', 'All'], ['student', 'Students'], ['instructor', 'Instructors'], ['adi', 'ADI']].map(function (f) { return '<button class="chip' + (IBX.filter === f[0] ? ' on' : '') + '" onclick="DSQHub.ibFilter(\'' + f[0] + '\')">' + f[1] + ' (' + cnt(f[0]) + ')</button>'; }).join('');
    o.innerHTML = list.length ? list.map(function (c) { var r = ROLE[c.role] || ROLE['new'], tick = c.lastDir === 'out' ? ({ read: '✓✓ ', delivered: '✓✓ ', sent: '✓ ', failed: '❌ ' }[c.lastStatus] || '') : '';
      return '<div class="cv' + (IBX.sel === c.key ? ' on' : '') + '" onclick="DSQHub.ibOpen(\'' + E(c.key) + '\')"><div class="av" style="background:' + r[1] + '">' + E(initials(c.name, c.phone)) + '</div><div class="mid"><b>' + E(c.name || nice(c.phone)) + (c.needsReply ? '<span class="dot"></span>' : '') + '</b><small>' + (c.optedOut ? '🔕 ' : '') + tick + E(c.lastText) + '</small></div><div class="tm">' + ago(c.lastAt) + '</div></div>'; }).join('') : '<div class="empty">' + (IBX.filter === 'need' ? '🎉 Nothing waiting for your reply.' : 'No chats here.') + '</div>';
  }
  function drawInbox(full) {
    var o = document.getElementById('ibxRoot'); if (!o) return;
    if (full) o.innerHTML = '<div class="ibx' + (IBX.sel ? ' sel' : '') + '" id="ibxGrid"><div class="ibl"><div style="padding:10px 12px;border-bottom:1px solid var(--bdr,#2a2a33)"><input class="dsq-inp" id="ibSearch" placeholder="Search name, number or message…" value="' + E(IBX.q) + '" oninput="DSQHub.ibSearch(this.value)" style="width:100%;box-sizing:border-box"><div class="chips" id="ibChips" style="margin:8px 0 0"></div></div><div class="lst" id="ibList"></div></div><div class="ibr" id="ibThread"><div class="empty" style="margin:auto">Choose a chat to read it and reply.<br><span style="font-size:.7rem">Showing the last 30 days of messages.</span></div></div></div>';
    drawList(); if (IBX.sel) drawThread();
  }
  async function ibOpen(key) { IBX.sel = key; var g = document.getElementById('ibxGrid'); if (g) g.classList.add('sel'); drawList(); await refreshThread(false); }
  async function refreshThread(quiet) { if (!IBX.sel) return; var c = IBX.list.filter(function (x) { return x.key === IBX.sel; })[0]; var r = await DSQWA.call({ action: 'inbox_thread', phone: c ? c.phone : IBX.sel }); if (!r.ok) { if (!quiet) { var t = document.getElementById('ibThread'); if (t) t.innerHTML = '<div class="empty" style="margin:auto;color:#f87171">' + E(r.error || 'Could not open that chat') + '</div>'; } return; } var keep = IBX.thread && IBX.thread.phone === r.phone && quiet; IBX.thread = r; if (keep && document.getElementById('ibMsgs')) { fillMsgs(true); fillHead(); } else drawThread(); }
  function drawThread() {
    var t = document.getElementById('ibThread'), d = IBX.thread; if (!t || !d) return;
    t.innerHTML = '<div class="ibh" id="ibHead"></div><div class="ibm" id="ibMsgs"></div><div class="ibc"><div class="qr" id="ibQuick">' + QUICK.map(function (q, i) { return '<button type="button" onclick="DSQHub.ibQuick(' + i + ')">' + E(q.length > 34 ? q.slice(0, 32) + '…' : q) + '</button>'; }).join('') + '</div><textarea id="ibText" maxlength="1000" placeholder="Type your reply… (Enter to send, Shift+Enter for a new line)" onkeydown="if(event.key===\'Enter\'&&!event.shiftKey){event.preventDefault();DSQHub.ibSend()}"></textarea><div style="display:flex;gap:8px;align-items:center;margin-top:7px"><span id="ibNote" style="font-size:.7rem;flex:1"></span><button class="btn-p" id="ibSendBtn" onclick="DSQHub.ibSend()">Send</button></div></div>';
    fillHead(); fillMsgs(false);
  }
  function fillHead() {
    var d = IBX.thread, h = document.getElementById('ibHead'); if (!h || !d) return; var r = ROLE[d.role] || ROLE['new'], wa = String(d.phone).replace(/\D/g, ''), win = d.windowEnds ? new Date(d.windowEnds).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '';
    h.innerHTML = '<button class="btn-s ibback" style="font-size:.74rem;padding:2px 9px" onclick="DSQHub.ibBack()">← Chats</button><div class="av" style="background:' + r[1] + '">' + E(initials(d.name, d.phone)) + '</div><div style="flex:1;min-width:140px"><b style="font-size:.95rem">' + E(d.name || nice(d.phone)) + '</b> <span class="pill" style="color:' + r[1] + ';border-color:' + r[1] + '66;margin-left:4px">' + r[0] + '</span><div style="font-size:.72rem;color:var(--txt4)">' + E(nice(d.phone)) + (d.optedOut ? ' · 🔕 asked us to stop' : '') + '</div></div>' +
      '<span style="font-size:.7rem;color:' + (d.windowOpen ? '#22c55e' : '#f59e0b') + '">' + (d.windowOpen ? '🟢 You can reply until ' + win : '🟡 24-hour window closed') + '</span>' +
      '<a class="btn-s" style="font-size:.72rem;padding:2px 9px;text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/' + wa + '">Open in WhatsApp</a><a class="btn-s" style="font-size:.72rem;padding:2px 9px;text-decoration:none" href="tel:+' + wa + '">📞</a><button class="btn-s" style="font-size:.72rem;padding:2px 9px" onclick="DSQHub.ibDone()">✓ Mark done</button>';
    var n = document.getElementById('ibNote'), b = document.getElementById('ibSendBtn'), tx = document.getElementById('ibText'); var blocked = d.optedOut || !d.windowOpen;
    if (n) n.innerHTML = d.optedOut ? '<span style="color:#f87171">They sent STOP, so we cannot message them.</span>' : !d.windowOpen ? '<span style="color:#f59e0b">WhatsApp only allows free text within 24 hours of their last message. Message them from your phone, or wait until they write again.</span>' : '<span style="color:var(--txt4)">Sent from the DriveSQ business number.</span>'; if (b) b.disabled = blocked; if (tx) tx.disabled = blocked;
  }
  function fillMsgs(keepScroll) {
    var d = IBX.thread, m = document.getElementById('ibMsgs'); if (!m || !d) return; var atBottom = !keepScroll || m.scrollHeight - m.scrollTop - m.clientHeight < 80, last = '', html = '';
    d.messages.forEach(function (x) { var day = new Date(x.at).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); if (day !== last) { html += '<div class="day">' + day + '</div>'; last = day; } var tm = new Date(x.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }), tick = x.dir === 'out' ? ({ read: ' ✓✓', delivered: ' ✓✓', sent: ' ✓', failed: ' ❌' }[x.status] || '') : '';
      html += '<div class="bb ' + x.dir + (x.tpl && /^dsq_/.test(x.tpl) ? ' tp' : '') + '">' + (x.button ? '🔘 ' : '') + E(x.text) + (x.error ? '<br><span style="color:#f87171">' + E(x.error) + '</span>' : '') + '<small>' + tm + tick + '</small></div>'; });
    m.innerHTML = html || '<div class="empty">No messages yet.</div>'; if (atBottom) m.scrollTop = m.scrollHeight;
  }
  function ibQuick(i) { var t = document.getElementById('ibText'); if (t && !t.disabled) { t.value = (t.value ? t.value + ' ' : '') + QUICK[i]; t.focus(); } }
  async function ibSend() {
    if (IBX.busy || !IBX.thread) return; var t = document.getElementById('ibText'), b = document.getElementById('ibSendBtn'), n = document.getElementById('ibNote'); var txt = (t.value || '').trim(); if (!txt) { n.innerHTML = '<span style="color:#f59e0b">Type a message first.</span>'; return; }
    IBX.busy = true; b.disabled = true; b.textContent = 'Sending…'; var r = await DSQWA.call({ action: 'inbox_send', phone: IBX.thread.phone, text: txt }); IBX.busy = false; b.textContent = 'Send'; b.disabled = false;
    if (!r.ok) { n.innerHTML = '<span style="color:#f87171">' + E(r.error || 'Not sent') + '</span>'; if (r.closed) { IBX.thread.windowOpen = false; fillHead(); } return; }
    t.value = ''; n.innerHTML = '<span style="color:#22c55e">✅ Sent</span>'; await refreshThread(true); inboxTick();
  }
  async function ibDone() { if (!IBX.thread) return; await DSQWA.call({ action: 'inbox_mark', phone: IBX.thread.phone, done: true }); var c = IBX.list.filter(function (x) { return x.key === IBX.sel; })[0]; if (c) { c.needsReply = false; INBOX_N = IBX.list.filter(function (x) { return x.needsReply; }).length; } drawList(); pollInbox(); }
  function ibBack() { var g = document.getElementById('ibxGrid'); if (g) g.classList.remove('sel'); IBX.sel = ''; drawList(); }

  /* ---------- WhatsApp chat pop-up (referrals, instructor + student profiles) ---------- */
  var WC = { phone: '', name: '', d: null, busy: false, timer: null, keepNote: false, all: false };
  function wcCss() {
    if (document.getElementById('wcStyle')) return; var st = document.createElement('style'); st.id = 'wcStyle';
    st.textContent = '#wcModal{position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.65);display:flex;align-items:center;justify-content:center;padding:12px;font-family:Inter,system-ui,sans-serif}' +
      '#wcModal .wcb{background:var(--dk,#0b0b0e);color:var(--txt,#eee);border:1px solid var(--bdr,#2a2a33);border-radius:16px;width:100%;max-width:560px;height:min(82vh,680px);display:flex;flex-direction:column;overflow:hidden}' +
      '#wcModal .wch{padding:10px 14px;border-bottom:1px solid var(--bdr,#2a2a33);display:flex;gap:8px;align-items:center;flex-wrap:wrap}' +
      '#wcModal .wcm{flex:1;overflow:auto;padding:12px 14px;display:flex;flex-direction:column;gap:6px;background:rgba(255,255,255,.02)}' +
      '#wcModal .bb{max-width:82%;padding:7px 11px;border-radius:14px;font-size:.82rem;line-height:1.45;white-space:pre-wrap;word-break:break-word}' +
      '#wcModal .bb.in{align-self:flex-start;background:rgba(127,127,127,.2);border-bottom-left-radius:4px}#wcModal .bb.out{align-self:flex-end;background:rgba(209,10,17,.32);border-bottom-right-radius:4px}#wcModal .bb.tp{opacity:.8;font-style:italic}#wcModal .bb small{display:block;font-size:.62rem;opacity:.7;margin-top:2px;text-align:right}' +
      '#wcModal .day{align-self:center;font-size:.64rem;color:#999;background:rgba(255,255,255,.06);border-radius:99px;padding:2px 10px;margin:6px 0}' +
      '#wcModal .wcc{border-top:1px solid var(--bdr,#2a2a33);padding:10px 12px}#wcModal textarea{width:100%;box-sizing:border-box;min-height:54px;border-radius:10px;border:1px solid var(--bdr,#2a2a33);background:transparent;color:inherit;padding:8px;font:inherit;font-size:.84rem;resize:vertical}' +
      '#wcModal .wcbtn{border:1px solid var(--bdr,#2a2a33);background:transparent;color:inherit;border-radius:8px;padding:3px 10px;font-size:.74rem;cursor:pointer;text-decoration:none}#wcModal .wcp{background:#dc2626;border-color:#dc2626;color:#fff;font-weight:700;padding:6px 16px;font-size:.82rem}#wcModal .wcp:disabled{opacity:.45;cursor:not-allowed}';
    document.head.appendChild(st);
  }
  function wcClose() { var m = document.getElementById('wcModal'); if (m) m.remove(); if (WC.timer) { clearInterval(WC.timer); WC.timer = null; } WC.d = null; }
  function wcHead() {
    var d = WC.d, h = document.getElementById('wcHead'); if (!h || !d) return; var r = ROLE[d.role] || ROLE['new'], wa = String(d.phone).replace(/\D/g, ''), win = d.windowEnds ? new Date(d.windowEnds).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '';
    h.innerHTML = '<div style="flex:1;min-width:150px"><b style="font-size:.98rem">' + E(WC.name || d.name || nice(d.phone)) + '</b> <span style="font-size:.68rem;color:' + r[1] + ';border:1px solid ' + r[1] + '66;border-radius:99px;padding:0 7px;margin-left:4px">' + r[0] + '</span><div style="font-size:.72rem;opacity:.6">' + E(nice(d.phone)) + (d.optedOut ? ' · 🔕 asked us to stop' : '') + '</div></div>' +
      '<span style="font-size:.7rem;color:' + (d.windowOpen ? '#22c55e' : '#f59e0b') + '">' + (d.windowOpen ? '🟢 Can reply until ' + win : '🟡 24-hour window closed') + '</span>' +
      '<a class="wcbtn" target="_blank" rel="noopener" href="https://wa.me/' + wa + '">Open in WhatsApp</a><button type="button" class="wcbtn" onclick="DSQHub.chatClose()">✕ Close</button>';
    var n = document.getElementById('wcNote'), b = document.getElementById('wcSendBtn'), tx = document.getElementById('wcText'), blocked = d.optedOut || !d.windowOpen;
    if (n && !WC.keepNote) n.innerHTML = d.optedOut ? '<span style="color:#f87171">They sent STOP, so we cannot message them.</span>' : !d.windowOpen ? '<span style="color:#f59e0b">WhatsApp only allows free text within 24 hours of their last message. Message them from your phone, or wait until they write again.</span>' : '<span style="opacity:.6">Sent from the DriveSQ business number.</span>';
    if (b) b.disabled = blocked; if (tx) tx.disabled = blocked;
  }
  function wcMsgs(keep) {
    var d = WC.d, m = document.getElementById('wcMsgs'); if (!m || !d) return; var atBottom = !keep || m.scrollHeight - m.scrollTop - m.clientHeight < 80, last = '', html = '';
    (d.messages || []).forEach(function (x) { var day = new Date(x.at).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); if (day !== last) { html += '<div class="day">' + day + '</div>'; last = day; } var tm = new Date(x.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }), tick = x.dir === 'out' ? ({ read: ' ✓✓', delivered: ' ✓✓', sent: ' ✓', failed: ' ❌' }[x.status] || '') : '';
      html += '<div class="bb ' + x.dir + (x.tpl && /^dsq_/.test(x.tpl) ? ' tp' : '') + '">' + (x.button ? '🔘 ' : '') + E(x.text) + (x.error ? '<br><span style="color:#f87171">' + E(x.error) + '</span>' : '') + '<small>' + tm + tick + '</small></div>'; });
    var top = d.hasMore && !WC.all ? '<div style="text-align:center;margin:2px 0 6px"><button type="button" class="wcbtn" onclick="DSQHub.chatFull()">⬆ Load the full history (older messages)</button></div>' : (WC.all ? '<div class="day">Full history · ' + (d.messages || []).length + ' messages</div>' : '');
    m.innerHTML = (html ? top + html : '<div style="margin:auto;opacity:.6;font-size:.82rem;text-align:center">No WhatsApp messages with this number yet.</div>'); if (atBottom) m.scrollTop = m.scrollHeight;
  }
  async function chatFull() { WC.all = true; var m = document.getElementById('wcMsgs'); if (m) m.insertAdjacentHTML('afterbegin', '<div class="day">Loading the full history…</div>'); await wcLoad(false); }
  async function wcLoad(quiet) {
    var r = await DSQWA.call({ action: 'inbox_thread', phone: WC.phone, all: WC.all }); if (!document.getElementById('wcModal')) return;
    if (!r.ok) { if (!quiet) { var lt = document.getElementById('wcLoadTx'); if (lt) lt.textContent = ''; var m = document.getElementById('wcMsgs'); if (m) m.innerHTML = '<div style="margin:auto;color:#f87171;font-size:.82rem;text-align:center">' + E(r.error || 'Could not load the messages. Deploy the latest whatsapp function.') + '</div>'; } return; }
    WC.d = r; wcHead(); wcMsgs(quiet);
  }
  function chat(phone, name) {
    var ph = String(phone || '').replace(/\D/g, ''); if (!ph) { alert('There is no phone number saved for this person.'); return; }
    wcClose(); wcCss(); WC.phone = ph; WC.name = name || ''; WC.keepNote = false; WC.all = false;
    var m = document.createElement('div'); m.id = 'wcModal'; m.onclick = function (e) { if (e.target === m) wcClose(); };
    m.innerHTML = '<div class="wcb"><div class="wch" id="wcHead"><b style="flex:1">' + E(name || nice(ph)) + '</b><span id="wcLoadTx" style="opacity:.6;font-size:.76rem">Loading WhatsApp messages…</span><button type="button" class="wcbtn" onclick="DSQHub.chatClose()">✕ Close</button></div><div class="wcm" id="wcMsgs"><div style="margin:auto;opacity:.6;font-size:.82rem">Loading…</div></div><div class="wcc"><textarea id="wcText" maxlength="1000" placeholder="Type a reply… (Enter to send, Shift+Enter for a new line)" onkeydown="if(event.key===\'Enter\'&&!event.shiftKey){event.preventDefault();DSQHub.chatSend()}"></textarea><div style="display:flex;gap:8px;align-items:center;margin-top:7px"><span id="wcNote" style="font-size:.7rem;flex:1"></span><button type="button" class="wcbtn wcp" id="wcSendBtn" onclick="DSQHub.chatSend()">Send</button></div></div></div>';
    document.body.appendChild(m); wcLoad(false); WC.timer = setInterval(function () { if (document.getElementById('wcModal')) wcLoad(true); else wcClose(); }, 12000);
  }
  async function chatSend() {
    if (WC.busy || !WC.d) return; var t = document.getElementById('wcText'), b = document.getElementById('wcSendBtn'), n = document.getElementById('wcNote'), txt = (t.value || '').trim(); if (!txt) { n.innerHTML = '<span style="color:#f59e0b">Type a message first.</span>'; return; }
    WC.busy = true; b.disabled = true; b.textContent = 'Sending…'; var r = await DSQWA.call({ action: 'inbox_send', phone: WC.d.phone, text: txt }); WC.busy = false; b.textContent = 'Send'; b.disabled = false;
    if (!r.ok) { n.innerHTML = '<span style="color:#f87171">' + E(r.error || 'Not sent') + '</span>'; WC.keepNote = true; if (r.closed) { WC.d.windowOpen = false; WC.keepNote = false; wcHead(); } return; }
    t.value = ''; n.innerHTML = '<span style="color:#22c55e">✅ Sent</span>'; WC.keepNote = true; await wcLoad(true); setTimeout(function () { WC.keepNote = false; }, 4000);
  }
  /* ---------- Claude usage ---------- */
  async function loadUsage() {
    var o = document.getElementById('usageBox'); if (!o) return; var r = await DSQWA.call({ action: 'claude_usage' }); if (!r.ok) { o.innerHTML = '<span style="color:#f87171">' + E(r.error || 'Could not load usage. Deploy the latest whatsapp function.') + '</span>'; return; }
    var days = r.days || {}, keys = Object.keys(days).sort(), pin = parseFloat(r.inPrice), pout = parseFloat(r.outPrice), priced = !isNaN(pin) && !isNaN(pout), num = function (n) { return Math.round(n).toLocaleString('en-GB'); };
    var sum = function (n) { var from = new Date(Date.now() - (n - 1) * 864e5).toISOString().slice(0, 10), t = { calls: 0, in: 0, out: 0, kinds: {} }; keys.forEach(function (k) { if (k >= from) { var d = days[k]; t.calls += d.calls; t.in += d.in; t.out += d.out; Object.keys(d.kinds || {}).forEach(function (kk) { var z = t.kinds[kk] = t.kinds[kk] || { calls: 0, in: 0, out: 0 }; z.calls += d.kinds[kk].calls; z.in += d.kinds[kk].in; z.out += d.kinds[kk].out; }); } }); t.cost = priced ? t.in / 1e6 * pin + t.out / 1e6 * pout : null; return t; };
    var t1 = sum(1), t7 = sum(7), t30 = sum(30), card = function (t, l) { return '<div><span>' + l + '</span><b>' + num(t.calls) + ' calls</b><span style="text-transform:none;letter-spacing:0">' + num(t.in) + ' in · ' + num(t.out) + ' out' + (t.cost !== null ? '<br>≈ ' + t.cost.toFixed(2) : '') + '</span></div>'; };
    var mx = Math.max.apply(null, keys.slice(-14).map(function (k) { return days[k].calls; }).concat([1])), KN = { classify: 'Understanding messages', extract: 'Reading chats for bookings', chat: 'Replying to students', other: 'Other' };
    o.innerHTML = '<div class="kc">' + card(t1, 'Today') + card(t7, 'Last 7 days') + card(t30, 'Last 30 days') + '</div>' +
      (priced ? '' : '<div class="fi"><i>ℹ️</i><span>Add what you pay Anthropic per million tokens under <b>Settings → Claude cost estimate</b> to see an estimated cost. Until then this page shows tokens only.</span></div>') +
      '<h3 style="font-size:.86rem;margin:12px 0 6px">What the calls were for (last 30 days)</h3>' + (Object.keys(t30.kinds).length ? '<div class="scroll"><table><thead><tr><th>Purpose</th><th>Calls</th><th>Input tokens</th><th>Output tokens</th></tr></thead><tbody>' + Object.keys(t30.kinds).map(function (k) { var z = t30.kinds[k]; return '<tr><td>' + E(KN[k] || k) + '</td><td>' + num(z.calls) + '</td><td>' + num(z.in) + '</td><td>' + num(z.out) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="empty">No Claude calls recorded yet.</div>') +
      '<h3 style="font-size:.86rem;margin:12px 0 6px">Day by day</h3>' + (keys.length ? '<div class="scroll"><table><thead><tr><th>Day</th><th>Calls</th><th></th><th>Tokens in / out</th>' + (priced ? '<th>Est. cost</th>' : '') + '</tr></thead><tbody>' + keys.slice(-14).reverse().map(function (k) { var d = days[k]; return '<tr><td>' + E(k) + '</td><td>' + num(d.calls) + '</td><td style="min-width:90px"><div class="bar"><div style="width:' + Math.round(d.calls / mx * 100) + '%"></div></div></td><td>' + num(d.in) + ' / ' + num(d.out) + '</td>' + (priced ? '<td>' + (d.in / 1e6 * pin + d.out / 1e6 * pout).toFixed(3) + '</td>' : '') + '</tr>'; }).join('') + '</tbody></table></div>' : '') +
      '<div style="font-size:.7rem;color:var(--txt4);margin-top:10px;line-height:1.5">Tokens are the numbers Anthropic reports for each call. The cost is an estimate from the prices you entered: your Anthropic billing page has the exact charge. Check your Anthropic credit balance there too, because the assistant stops answering when it runs out (you get an alert).</div>';
  }
  async function sendSummary() { var o = document.getElementById('aaSumOut'); if (o) o.textContent = 'Sending…'; var r = await DSQWA.call({ action: 'morning_summary' }); if (o) o.innerHTML = r.ok ? '<span style="color:#22c55e">✅ Sent (' + E(r.how || '') + ')</span>' : '<span style="color:#f87171">' + E(r.error || 'Not sent') + '</span>'; }
  async function createTpls() {
    var o = document.getElementById('waDiag'); if (!o) return;
    if (!confirm('Create the missing WhatsApp message templates in the account that owns your number?\n\nThey are submitted to Meta for review (usually a few hours). Templates that already exist are left alone.')) return;
    o.textContent = 'Submitting to Meta…'; var r = await DSQWA.call({ action: 'create_templates' });
    if (!r.ok) { o.innerHTML = '<span style="color:#f87171">' + E(r.error || 'Failed') + '</span>' + ((r.advice || []).map(function (a) { return '<div class="fi"><i>⚠️</i><span>' + E(a) + '</span></div>'; }).join('')); return; }
    o.innerHTML = '<div style="border:1px solid #22c55e66;background:rgba(34,197,94,.08);border-radius:10px;padding:8px 12px;margin-bottom:6px"><b>' + r.created + ' submitted</b>' + (r.failed ? ', <b style="color:#f87171">' + r.failed + ' refused</b>' : '') + '. ' + E(r.note || '') + '</div>' +
      (r.results || []).map(function (x) { return '<div class="fi"><i>' + (x.ok ? '✅' : '❌') + '</i><span><b>' + E(x.name) + '</b> · ' + (x.ok ? E(x.status || 'submitted') : '<span style="color:#f87171">' + E(x.error || 'refused') + '</span>') + '</span></div>'; }).join('');
    fillReady();
  }
  async function simulate() {
    var pc = (document.getElementById('simPc') || {}).value || '', o = document.getElementById('simOut'); if (!o) return; if (!pc.trim()) { o.innerHTML = '<span style="color:#f59e0b">Enter a postcode first.</span>'; return; } o.textContent = 'Working it out…';
    var r = await DSQWA.call({ action: 'simulate', postcode: pc, type: document.getElementById('simType').value, female: document.getElementById('simFem').value });
    if (!r.ok) { o.innerHTML = '<span style="color:#f87171">' + E(r.error || 'Failed') + '</span>'; return; } if (r.error) { o.innerHTML = '<span style="color:#f87171">' + E(r.error) + '</span>'; return; }
    var head = r.best ? '<div style="border:1px solid #22c55e66;background:rgba(34,197,94,.08);border-radius:10px;padding:9px 12px;margin-bottom:8px">➡️ <b>' + E(r.best.name) + '</b> (' + r.best.dist + ' mi) would be ' + (r.best.direct ? 'assigned straight away' : 'asked to accept') + (r.best.covered ? ' · covers this postcode' : '') + '<br><span style="color:var(--txt3)">' + E(r.best.why || '') + '</span></div>' : '<div style="border:1px solid #f59e0b66;background:rgba(245,158,11,.08);border-radius:10px;padding:9px 12px;margin-bottom:8px">⚠️ Nobody within ' + r.limit + ' miles: this would come to <b>you</b>' + (r.nearestOver ? ' (nearest: ' + E(r.nearestOver.name) + ', ' + r.nearestOver.dist + ' mi)' : '') + '</div>';
    o.innerHTML = head + '<div class="scroll"><table><thead><tr><th>#</th><th>Instructor</th><th>Miles</th><th>Given today / booked this week</th><th>Notes</th></tr></thead><tbody>' + r.list.map(function (x) { var n = []; if (x.owed) n.push('owed ' + x.short + ' this week (min ' + x.min + ')'); if (x.prio) n.push('priority ' + (x.prio > 0 ? '+' : '') + x.prio); if (x.boost) n.push('idle ' + x.idle + ' d → −' + x.boost + ' mi'); (x.over || []).forEach(function (v) { n.push('asked last: ' + v); }); if (!x.within) n.push('over your ' + r.limit + ' mile limit'); return '<tr style="' + (x.within ? '' : 'opacity:.5') + '"><td>' + x.order + '</td><td><b>' + E(x.name) + '</b></td><td>' + x.dist + '</td><td>' + x.today + ' / ' + x.bookedWeek + '</td><td style="font-size:.72rem;color:var(--txt3)">' + E(n.join(' · ')) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      (r.skipped.length ? '<div style="margin-top:8px;font-weight:800;font-size:.76rem">Left out</div>' + r.skipped.map(function (x) { return '<div class="fi"><i>🚫</i><span><b>' + E(x.name) + '</b> · ' + E(x.why) + '</span></div>'; }).join('') : '');
  }
  function shell() {
    var c = DATA.cfg || {}, on = !!c.enabled, h = document.getElementById('aaHub'); if (!h) return;
    var tabs = [['overview', '📊 Overview'], ['inbox', '💬 Inbox' + (INBOX_N ? ' <span id="hubInboxBadge" style="background:#ef4444;color:#fff;border-radius:99px;padding:0 7px;font-size:.66rem;font-weight:800">' + INBOX_N + '</span>' : '<span id="hubInboxBadge"></span>')], ['instructors', '👥 Instructors'], ['booked', '🎯 Students booked'], ['adileads', '🎓 ADI leads'], ['usage', '📈 Claude usage'], ['ready', '🧪 Test & readiness'], ['settings', '⚙️ Settings'], ['activity', '📜 Activity']];
    h.innerHTML = '<style>' + CSS + '</style><div class="hb"><div class="hh"><h1>🤖 Auto-assign control centre</h1><div style="margin-left:auto;display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
      '<span style="font-size:.78rem;font-weight:700">' + (on ? 'ON' : 'OFF') + '</span><button class="sw' + (on ? ' on' : '') + '" style="background:' + (on ? '#22c55e' : '#475569') + '" title="Turn auto-assign ' + (on ? 'off' : 'on') + '" onclick="DSQHub.toggle()"></button>' +
      '<select class="dsq-inp" id="hubMode" style="width:auto;padding:4px 8px;font-size:.76rem" onchange="DSQHub.mode(this.value)"><option value="suggest"' + (c.mode === 'suggest' ? ' selected' : '') + '>Suggest only (safe)</option><option value="assign"' + (c.mode === 'assign' ? ' selected' : '') + '>Assign + WhatsApp</option></select>' +
      '<select class="dsq-inp" id="hubAi" title="WhatsApp booking assistant (Claude)" style="width:auto;padding:4px 8px;font-size:.76rem" onchange="DSQHub.aiMode(this.value)"><option value="off"' + (!c.aiAssistant ? ' selected' : '') + '>🤖 Claude: off</option><option value="read"' + (c.aiAssistant && c.aiSend === false ? ' selected' : '') + '>🤖 Claude: read only</option><option value="reply"' + (c.aiAssistant && c.aiSend !== false ? ' selected' : '') + '>🤖 Claude: read + send</option></select>' +
      '<button class="btn-s" onclick="DSQHub.preview()">👀 Preview</button><button class="btn-p" onclick="DSQHub.run()">▶ Run now</button><button class="btn-s" onclick="DSQHub.close()">✕ Close</button></div></div>' +
      '<div class="tabs">' + tabs.map(function (t) { return '<button class="tab' + (TAB === t[0] ? ' on' : '') + '" onclick="DSQHub.tab(\'' + t[0] + '\')">' + t[1] + (t[0] === 'overview' && DATA.att && DATA.att.length ? ' <span style="background:#fff;color:#dc2626;border-radius:99px;padding:0 6px;font-size:.66rem">' + DATA.att.length + '</span>' : '') + '</button>'; }).join('') + '</div>' +
      '<div id="hubOut" style="font-size:.78rem;margin:0 0 10px"></div><div id="hubBody">' + body() + '</div></div>';
    if (TAB === 'settings' && window.DSQAA) DSQAA.mount(); if (TAB === 'ready') fillReady(); if (TAB === 'adileads') loadAdi(); if (TAB === 'inbox') loadInbox(); if (TAB === 'usage') loadUsage();
  }
  async function refresh(full) {
    var h = document.getElementById('aaHub'); if (!h) return;
    if ((TAB === 'settings' || TAB === 'ready' || TAB === 'adileads' || TAB === 'inbox' || TAB === 'usage') && !full) return;   // do not redraw the form while you are typing in it
    try { await load(); } catch (e) { var o = document.getElementById('hubOut'); if (o) o.innerHTML = '<span style="color:#f87171">Could not load: ' + E(e.message || e) + '</span>'; return; }
    var scrollY = h.scrollTop, keep = (document.getElementById('hubOut') || {}).innerHTML || ''; shell(); var ho = document.getElementById('hubOut'); if (ho && keep) ho.innerHTML = keep; h.scrollTop = scrollY;
  }
  async function open(tab) {
    if (tab) TAB = tab; var h = document.getElementById('aaHub'); if (h) h.remove(); h = document.createElement('div'); h.id = 'aaHub'; h.innerHTML = '<div class="hb"><div class="empty">Loading…</div></div>'; document.body.appendChild(h); document.body.style.overflow = 'hidden';
    await refresh(true); clearInterval(TIMER); TIMER = setInterval(function () { if (document.getElementById('aaHub') && !document.hidden) { refresh(false); TICK++; if (TICK % 4 === 0) pollInbox(); if (TAB === 'inbox' && TICK % 2 === 0) inboxTick(); } else if (!document.getElementById('aaHub')) clearInterval(TIMER); }, 15000); pollInbox();
    document.addEventListener('keydown', esc);
  }
  function esc(e) { if (e.key === 'Escape') close(); }
  function close() { var h = document.getElementById('aaHub'); if (h) h.remove(); document.body.style.overflow = ''; clearInterval(TIMER); document.removeEventListener('keydown', esc); try { window.refreshAutoAssignBtn(); } catch (e) { } }
  async function saveCfg(patch, msg) {
    var ok = await DSQAA.patchCfg(patch);   // fresh read, refuses if the read failed, conditional save (does not overwrite another admin's change)
    if (!ok) return false; try { DSQLog.add(SBc(), { area: 'auto_assign', action: 'settings', summary: msg, role: 'admin', actor: 'Admin' }); } catch (e) { } return true;
  }
  async function toggle() {
    var c = DATA.cfg, turningOn = !c.enabled, warn = '';
    if (turningOn && c.mode === 'assign') { try { var its = await readiness(); var bad = its.filter(function (x) { return x.level === 'bad'; }); if (bad.length) warn = '\n\n❌ NOT READY:\n' + bad.map(function (x) { return '• ' + x.title + ': ' + x.detail; }).join('\n') + '\n\nSwitching on now may fail or send nothing. Use "Suggest only" until these are fixed.'; } catch (e) { } }
    if (turningOn && !confirm('Turn auto-assign ON in "' + (c.mode === 'suggest' ? 'suggest only' : 'assign + WhatsApp') + '" mode?\n\nOnly website bookings from now on are handled.' + (c.mode === 'assign' ? '\nInstructors and students will be messaged for real.' : '\nNothing is sent or assigned in suggest mode.') + warn)) return;
    if (await saveCfg({ enabled: turningOn, since: turningOn && !c.enabled ? new Date().toISOString() : c.since }, 'Auto-assign turned ' + (turningOn ? 'ON (' + c.mode + ')' : 'OFF'))) { toast(turningOn ? '🤖 Auto-assign is ON' : 'Auto-assign is OFF', 'success', 2500); refresh(true); }
  }
  /* Claude on WhatsApp: off / read only (reads chats, extracts and saves bookings, sends NOTHING) / read + send (also replies to students) */
  async function aiMode(v) {
    var c = DATA.cfg || {};
    if (v === 'reply' && !confirm('Let Claude SEND messages?\n\nIt will reply to ' + (c.aiTestOnly !== false ? 'your own phone only (Test mode is on)' : 'real students who WhatsApp the number') + ': ask for their details and confirm bookings. Make sure the Meta AI is not also answering.')) { refresh(true); return; }
    if (v === 'read' && !confirm('Read only: Claude will read WhatsApp chats and save bookings it finds, but will NEVER send a message.\n\nContinue?')) { refresh(true); return; }
    var patch = v === 'off' ? { aiAssistant: false } : { aiAssistant: true, aiSend: v === 'reply' };
    if (await saveCfg(patch, 'WhatsApp assistant set to: ' + (v === 'off' ? 'off' : v === 'read' ? 'read only (sends nothing)' : 'read + send messages'))) { toast(v === 'off' ? 'Claude is off' : v === 'read' ? 'Claude can only read and extract' : 'Claude can read and send messages', 'success', 3000); }
    refresh(true);
  }
  async function mode(v) { if (v === 'assign' && !confirm('Switch to ASSIGN + WhatsApp?\n\nStudents will be assigned and real WhatsApp messages sent. Use Preview first if unsure.')) { refresh(true); return; } if (await saveCfg({ mode: v }, 'Auto-assign mode set to ' + v)) { toast('Mode: ' + (v === 'suggest' ? 'suggest only' : 'assign + WhatsApp'), 'success', 2500); refresh(true); } }
  async function preview() { var o = document.getElementById('hubOut'); if (!o) return; o.textContent = 'Working it out…'; var r = await DSQWA.call({ action: 'auto_assign', dry: true }); if (!r.ok) { o.innerHTML = '<span style="color:#f87171">' + E(r.error || 'Failed') + '</span>'; return; }
    o.innerHTML = '<div class="cd"><h3>👀 Preview <span style="font-weight:500;font-size:.72rem;color:var(--txt4)">nothing has been sent or changed</span></h3>' + (r.results.length ? r.results.map(function (x) { var col = { assign: '#22c55e', offer: '#60a5fa', suggest: '#a78bfa', duplicate: '#94a3b8' }[x.action] || '#f59e0b', lab = { assign: 'Assign now', offer: 'Ask to accept', suggest: 'Suggest', duplicate: 'Duplicate (held)', attention: 'Needs you' }[x.action] || x.action; return '<div class="fi"><i>•</i><span><b>' + E(x.student) + '</b> ' + E(x.postcode || '') + ' → <span style="color:' + col + ';font-weight:700">' + lab + '</span>' + (x.instructor ? ' · ' + E(x.instructor) + (x.dist != null ? ' (' + x.dist + ' mi)' : '') : '') + (x.why ? '<br><span style="color:var(--txt3)">' + E(x.why) + '</span>' : '') + (x.reason ? '<br><span style="color:var(--txt3)">' + E(x.reason) + '</span>' : '') + '</span></div>'; }).join('') : '<div class="empty">No waiting website bookings to handle.</div>') + '</div>'; }
  async function run() { var c = DATA.cfg; if (!c.enabled) { toast('Switch auto-assign ON first.', 'warn', 3500); return; } if (!confirm('Run auto-assign now? It will ' + (c.mode === 'suggest' ? 'only add suggestions to the attention list.' : 'assign and WhatsApp for real.'))) return; var o = document.getElementById('hubOut'); if (o) o.textContent = 'Running…'; var r = await DSQWA.call({ action: 'auto_assign' });
    if (o) o.innerHTML = r.ok ? (r.off ? 'It is switched off.' : r.waiting ? E(r.waiting) : '✅ Done: ' + (r.summary.assigned || 0) + ' assigned, ' + (r.summary.offered || 0) + ' asked to accept, ' + (r.summary.attention || 0) + ' need attention.') : '<span style="color:#f87171">' + E(r.error || 'Failed') + '</span>'; setTimeout(function () { refresh(true); }, 800); }
  /* Ignore = the "Never auto-assign" mark: auto-assign skips this instructor (offers, direct assigns, follow-ups) until you include them again. You can still assign them by hand in Find & Assign. */
  async function ignore(id, on) {
    var i = DATA.instrs.filter(function (x) { return String(x.id) === String(id); })[0] || {};
    if (on && !confirm('Ignore ' + (i.full_name || 'this instructor') + ' for auto-assign?\n\nThey will not be offered any new students automatically. You can still assign them by hand, and you can include them again at any time.')) return;
    var note = ''; if (on) { note = (prompt('Reason (optional, only you see it), e.g. holiday until 5 Dec:', '') || '').trim(); }
    if (window.DSQAA) { await DSQAA.setTrait(id, 'noAuto', !!on); if (DSQAA.setTraitVal) await DSQAA.setTraitVal(id, 'noAutoNote', on ? note : ''); refresh(true); }
  }
  /* one instructor's own auto-assign settings: leave a box empty to use the general setting */
  async function instrSettings(id) {
    if (!window.DSQAA) return; await DSQAA.loadTraits();
    var i = DATA.instrs.filter(function (x) { return String(x.id) === String(id); })[0] || {}, t = DSQAA.getTraits(id), old = document.getElementById('aaInstrDlg'); if (old) old.remove();
    var inp = function (k, label, hint, step) { return '<label style="font-size:.72rem;display:block"><span style="color:var(--txt3)">' + label + '</span><input type="number" min="0" step="' + (step || 1) + '" data-k="' + k + '" class="dsq-inp" value="' + E(t[k] === undefined ? '' : t[k]) + '" placeholder="general" style="margin-top:2px;width:100%"><span style="color:var(--txt4);font-size:.64rem">' + hint + '</span></label>'; };
    var d = document.createElement('div'); d.id = 'aaInstrDlg'; d.style.cssText = 'position:fixed;inset:0;z-index:100001;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:12px';
    d.innerHTML = '<div style="background:var(--dk2,#16161c);border:1px solid var(--bdr,#2a2a33);border-radius:14px;max-width:560px;width:100%;max-height:92vh;overflow:auto;padding:16px">' +
      '<div style="display:flex;align-items:center"><b style="font-size:1rem">⚙️ Auto-assign settings · ' + E(i.full_name || '') + '</b><button class="btn-s" style="margin-left:auto" onclick="document.getElementById(\'aaInstrDlg\').remove()">✕</button></div>' +
      '<div style="font-size:.72rem;color:var(--txt4);margin:4px 0 10px">Only for this instructor. Empty boxes use the general settings. Every change is recorded in Activity.</div>' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px">' +
      '<label style="font-size:.72rem;display:block"><span style="color:var(--txt3)">Which students</span><select data-k="only" class="dsq-inp" style="margin-top:2px;width:100%"><option value="">Anyone</option><option value="female"' + (t.only === 'female' ? ' selected' : '') + '>Women only</option><option value="male"' + (t.only === 'male' ? ' selected' : '') + '>Men only</option></select><span style="color:var(--txt4);font-size:.64rem">Judged from the student name, title or what they wrote. If it is unclear they are not offered, and you get the usual alert</span></label>' +
      '<label style="font-size:.72rem;display:block"><span style="color:var(--txt3)">Priority for jobs</span><select data-k="priority" class="dsq-inp" style="margin-top:2px;width:100%">' + [[2, 'Top'], [1, 'High'], [0, 'Equal (default)'], [-1, 'Low'], [-2, 'Last']].map(function (p) { return '<option value="' + p[0] + '"' + ((t.priority || 0) === p[0] ? ' selected' : '') + '>' + p[1] + '</option>'; }).join('') + '</select></label>' +
      '<label style="font-size:.72rem;display:block"><span style="color:var(--txt3)">How new students reach them</span><select data-k="sendMode" class="dsq-inp" style="margin-top:2px;width:100%"><option value="">Default (franchise: details straight away; referral: asked first)</option><option value="direct"' + (t.sendMode === 'direct' ? ' selected' : '') + '>Send details straight away (no Accept needed)</option><option value="ask"' + (t.sendMode === 'ask' ? ' selected' : '') + '>Ask first (they must Accept)</option></select><span style="color:var(--txt4);font-size:.64rem">Straight away only when the student is within the "send straight away" distance (Settings). The Accept / Can\'t take buttons stay on the message. If they decline, the student is told and goes to the next instructor.</span></label>' +
      inp('maxMiles', 'Furthest they will travel (miles)', 'Over the general limit is allowed', 0.5) + inp('maxDay', 'Most students given in a day', 'Over this they are asked last') + inp('maxWeek', 'Most booked in a week', 'Over this they are asked last') + inp('maxWeekHard', 'Hard cap: new students a week', 'Never more than this') + inp('minWeek', 'Weekly minimum owed', 'Offered first until reached') +
      '<label style="font-size:.72rem;display:block"><span style="color:var(--txt3)">Pause until (date)</span><input type="date" data-k="pausedUntil" class="dsq-inp" value="' + E(t.pausedUntil || '') + '" style="margin-top:2px;width:100%"><span style="color:var(--txt4);font-size:.64rem">Holiday: nothing automatic until this day, then back by itself</span></label></div>' +
      '<label style="display:flex;gap:7px;align-items:flex-start;font-size:.78rem;margin-top:10px"><input type="checkbox" data-k="coveredOnly"' + (t.coveredOnly ? ' checked' : '') + ' style="margin-top:3px"> <span><b>📍 Only students in the postcodes they cover</b>: nobody is offered to them unless the student\'s postcode is in their list.<br><span style="color:var(--txt4)">Their covered postcodes: <b>' + E(i.coverage_postcodes || 'none set yet') + '</b> (change them on their profile)</span></span></label>' +
      '<label style="display:flex;gap:7px;align-items:center;font-size:.78rem;margin-top:6px"><input type="checkbox" data-k="female"' + (t.female ? ' checked' : '') + '> Female instructor (for students who ask for a woman)</label>' +
      '<label style="display:flex;gap:7px;align-items:center;font-size:.78rem;margin-top:6px"><input type="checkbox" data-k="noAuto"' + (t.noAuto ? ' checked' : '') + '> 🚫 Ignore: give them no students until I change this back</label>' +
      '<label style="font-size:.72rem;display:block;margin-top:4px"><span style="color:var(--txt3)">Reason (only you see it)</span><input type="text" data-k="noAutoNote" class="dsq-inp" maxlength="60" value="' + E(t.noAutoNote || '') + '" style="margin-top:2px;width:100%"></label>' +
      '<div style="display:flex;gap:8px;margin-top:14px"><button class="btn-p" onclick="DSQHub.saveInstr(\'' + E(String(id)) + '\')">💾 Save</button><button class="btn-s" onclick="document.getElementById(\'aaInstrDlg\').remove()">Cancel</button></div></div>';
    document.body.appendChild(d);
  }
  async function saveInstr(id) {
    var d = document.getElementById('aaInstrDlg'); if (!d) return; var o = {};
    d.querySelectorAll('[data-k]').forEach(function (el) { var k = el.getAttribute('data-k'), v = el.type === 'checkbox' ? el.checked : el.value; if (el.type === 'number') { if (v === '') return; v = +v; if (isNaN(v) || v < 0) return; } if (k === 'priority') { v = parseInt(v, 10) || 0; if (!v) return; } o[k] = v; });
    if (o.noAutoNote && !o.noAuto) delete o.noAutoNote;
    if (await DSQAA.saveInstr(id, o)) { d.remove(); refresh(true); }
  }
  async function prio(id, v) { if (window.DSQAA) { await DSQAA.setPrio(id, v); refresh(true); } }
  /* take a booking off the list: its job is CLOSED (not deleted), so auto-assign never picks it up again and a late Accept gets "already dealt with". Any alert about it is cleared too. */
  async function closeJob(j, why) {
    await SBc().from('auto_assign_jobs').update({ state: 'closed', note: why, updated_at: new Date().toISOString() }).eq('id', j.id);
    try { await SBc().from('admin_attention').update({ resolved: true, resolved_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq('waiting_id', String(j.waiting_id)).eq('resolved', false); } catch (e) { }
  }
  async function removeJob(id) {
    var j = DATA.jobs.filter(function (x) { return String(x.id) === String(id); })[0]; if (!j) return;
    if (j.state === 'pending_accept' && !confirm('This offer is still waiting for the instructor\'s reply. Remove it anyway? The instructor will be told it has already been dealt with if they tap Accept.')) return;
    await closeJob(j, 'removed by admin'); try { DSQLog.add(SBc(), { area: 'auto_assign', action: 'removed', summary: 'Booking removed from the auto-assign list by admin', role: 'admin', actor: 'Admin' }); } catch (e) { }
    toast('Removed from the list', 'success', 1800); refresh(true);
  }
  async function clearList() {
    var rows = DATA.jobs.filter(function (j) { return j.state !== 'closed'; }), live = rows.filter(function (j) { return j.state === 'pending_accept' || j.state === 'working'; }), done = rows.filter(function (j) { return j.state !== 'pending_accept' && j.state !== 'working'; });
    if (!rows.length) return;
    var all = live.length && confirm(done.length + ' finished or needs-you row' + (done.length === 1 ? '' : 's') + ' will be cleared.\n\n' + live.length + ' booking' + (live.length === 1 ? ' is' : 's are') + ' still waiting for an instructor to reply.\n\nOK = clear those too (the offers are abandoned)\nCancel = keep the waiting ones');
    if (!live.length && !confirm('Clear ' + done.length + ' row' + (done.length === 1 ? '' : 's') + ' from the list? They will not be picked up again.')) return;
    var target = done.concat(all ? live : []); for (var k = 0; k < target.length; k++) await closeJob(target[k], 'removed by admin');
    try { DSQLog.add(SBc(), { area: 'auto_assign', action: 'removed', summary: target.length + ' booking(s) cleared from the auto-assign list by admin', role: 'admin', actor: 'Admin' }); } catch (e) { }
    toast('Cleared ' + target.length + ' row' + (target.length === 1 ? '' : 's'), 'success', 2200); refresh(true);
  }
  /* keep the job (and its `tried` list) and ask the server to re-run it: deleting the row forgot who had declined and re-offered the same student to them. fresh=true also clears `tried`. */
  async function retry(wid, fresh) {
    var upd = { state: 'retry', updated_at: new Date().toISOString() }; if (fresh) { upd.tried = []; upd.attempt = 1; }
    try {
      var r = await SBc().from('auto_assign_jobs').update(upd).eq('waiting_id', String(wid)).select('id');
      if (r.error) { toast('Could not retry: ' + r.error.message, 'error', 6000); return false; }
      await SBc().from('admin_attention').update({ resolved: true, resolved_at: new Date().toISOString() }).eq('waiting_id', String(wid)).eq('resolved', false);
    } catch (e) { toast('Could not retry: ' + (e && e.message), 'error', 6000); return false; }
    toast(fresh ? 'It will start this booking again from scratch on the next run.' : 'It will try this booking again on the next run (anyone who already said no is skipped).', 'success', 3500); refresh(true); return true;
  }
  function openBooking(wid) { close(); if (window.DSQAA) DSQAA.openBooking(wid, ''); }
  function tab(t) { TAB = t; refresh(true); }
  function ifilter(f) { IFILT = f; refresh(true); }
  function isearch(v) { ISEARCH = v; refresh(true); setTimeout(function () { var n = document.getElementById('aaISearch'); if (n) { n.focus(); n.setSelectionRange(v.length, v.length); } }, 0); }
  function filter(f) { FILTER = f; refresh(true); }

  /* the old Auto-assign button and the top-bar button now open this screen */
  function takeOver() { window.toggleAutoAssign = function () { open('overview'); }; }
  /* a button in the top bar, next to the WhatsApp button */
  function topBtn() { var host = document.getElementById('waApiBtn'); if (!host || document.getElementById('hubBtn')) return; var b = document.createElement('button'); b.id = 'hubBtn'; b.type = 'button'; b.onclick = function () { open('overview'); }; b.title = 'Auto-assign control centre'; b.style.cssText = 'display:inline-flex;align-items:center;gap:6px;background:rgba(124,58,237,.18);color:#c4b5fd;border:1px solid rgba(124,58,237,.5);border-radius:99px;padding:4px 12px;font-size:.78rem;font-weight:700;cursor:pointer;margin-left:6px'; b.innerHTML = '🤖 <span>Auto-assign</span>'; host.insertAdjacentElement('afterend', b); }
  takeOver(); window.addEventListener('load', function () { takeOver(); topBtn(); setTimeout(function () { takeOver(); topBtn(); }, 1800); }); setInterval(topBtn, 3000);
  window.DSQHub = { chatFull: chatFull, chat: chat, chatSend: chatSend, chatClose: wcClose, aiMode: aiMode, instrSettings: instrSettings, saveInstr: saveInstr, diagnoseWa: diagnoseWa, webhookCheck: webhookCheck, readChats: readChats, ibOpen: ibOpen, ibSend: ibSend, ibDone: ibDone, ibBack: ibBack, ibQuick: ibQuick, ibFilter: function (f) { IBX.filter = f; drawList(); }, ibSearch: function (q) { IBX.q = q; drawList(); }, loadUsage: loadUsage, sendSummary: sendSummary, loadAdi: loadAdi, adiSave: adiSave, adiFilter: function (f) { AFILT = f; drawAdi(); }, chatBooking: chatBooking, saveChatBooking: saveChatBooking, createTpls: createTpls, ignore: ignore, removeJob: removeJob, clearList: clearList, recheck: recheck, simulate: simulate, open: open, close: close, tab: tab, toggle: toggle, mode: mode, preview: preview, run: run, prio: prio, retry: retry, openBooking: openBooking, filter: filter, ifilter: ifilter, isearch: isearch, refresh: refresh, _data: function () { return DATA; } };
})();
