/* DriveSQ gift vouchers.
   ADMIN:   DSQVouchers.admin(hostEl, { sb, toast, pushUrl, key })   - give a voucher (default £330 = 10 hours) to a student, see and manage all vouchers.
   STUDENT: DSQVouchers.student(hostEl, { sb, studentId, name, instructorPhone, instructorName, onAsk }) - shows "You have a gift voucher" on the profile.
   Data: table gift_vouchers (admin only) + function dsq_my_vouchers(student id) for the student. See supabase/migrations/20261201_gift_vouchers.sql */
(function () {
  'use strict';
  var E = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var gbp = function (v) { v = +v || 0; return '£' + (Math.abs(v - Math.round(v)) < .005 ? String(Math.round(v)) : v.toFixed(2)); };
  var hrs = function (v) { v = Math.round((+v || 0) * 100) / 100; return (v % 1 ? String(v) : String(v)) + (v === 1 ? ' hour' : ' hours'); };
  var dt = function (d) { try { return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return ''; } };
  function code() { var a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = 'GV-'; var r = new Uint32Array(6); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(r) : r.forEach(function (_, i) { r[i] = Math.random() * 1e9; }); for (var i = 0; i < 6; i++) s += a[r[i] % a.length]; return s; }

  function confetti(x, y) {
    try {
      if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      var cols = ['#f5c518', '#d10a11', '#ffffff', '#22c55e', '#60a5fa', '#f472b6'];
      for (var i = 0; i < 46; i++) {
        var d = document.createElement('span'); d.className = 'gv-conf';
        var a = Math.random() * Math.PI * 2, v = 90 + Math.random() * 190;
        d.style.left = x + 'px'; d.style.top = y + 'px'; d.style.background = cols[i % cols.length];
        d.style.setProperty('--dx', Math.cos(a) * v + 'px'); d.style.setProperty('--dy', (Math.sin(a) * v - 60 + 240 * Math.random()) + 'px'); d.style.setProperty('--rot', (Math.random() * 720 - 360) + 'deg');
        d.style.animationDelay = (Math.random() * 120) + 'ms'; document.body.appendChild(d); setTimeout(function (n) { return function () { n.remove(); }; }(d), 2300);
      }
    } catch (e) { }
  }
  function countUp(el, to) {
    try {
      if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = gbp(to); return; }
      var t0 = null, dur = 1100;
      (function step(ts) { if (!t0) t0 = ts; var k = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = gbp(to * e); if (k < 1) requestAnimationFrame(step); else el.textContent = gbp(to); })(performance.now());
    } catch (e) { el.textContent = gbp(to); }
  }
  function cardHTML(v, o) {
    var today = new Date().toISOString().slice(0, 10), used = v.status === 'used', expired = !used && v.expires_on && v.expires_on < today;
    var first = ((o && o.instructorName) || 'your instructor').split(' ')[0];
    var msg = 'Hi ' + first + ', it\'s ' + ((o && o.name) || 'your student') + '. I have a DriveSQ gift voucher (' + gbp(v.amount) + ' for ' + hrs(v.hours) + ', code ' + v.code + '). Could you please add it to my lessons? Thank you!';
    var ph = String((o && o.instructorPhone) || '').replace(/[^\d+]/g, ''); if (ph) ph = ph.charAt(0) === '+' ? ph.slice(1) : (ph.indexOf('44') === 0 ? ph : '44' + ph.replace(/^0/, ''));
    var live = !used && !expired;
    return '<div class="gv-card' + (live ? '' : ' used') + '" data-code="' + E(v.code) + '">' + (live ? '<span class="gv-gift">🎁</span><span class="gv-spk" style="left:46%;top:14%">✦</span><span class="gv-spk" style="left:70%;top:60%">✦</span><span class="gv-spk" style="left:20%;top:70%">✧</span><span class="gv-spk" style="left:84%;top:34%">✧</span>' : '') +
      '<div class="gv-k">🎁 Gift voucher' + (used ? ' · used' : expired ? ' · expired' : '') + '</div>' +
      '<div class="gv-amt" data-to="' + (+v.amount || 0) + '">' + gbp(v.amount) + '<small>for ' + hrs(v.hours) + '</small></div>' +
      '<div class="gv-sub">' + (used ? 'This voucher has been used' + (v.used_at ? ' on ' + dt(v.used_at) : '') + '. Thank you!' : expired ? 'This voucher expired on ' + dt(v.expires_on) + '. Ask DriveSQ if you need help.' : 'You have a gift voucher of <b>' + gbp(v.amount) + '</b> for <b>' + hrs(v.hours) + '</b> of driving lessons' + (v.from_name ? ', a gift from <b>' + E(v.from_name) + '</b>' : '') + '. Tell your instructor and they will add it to your lessons.') + '</div>' +
      '<div class="gv-perf"></div><div class="gv-meta"><span>Code ' + E(v.code) + '</span>' + (v.expires_on && !used ? '<span>Valid until ' + dt(v.expires_on) + '</span>' : '') + '</div>' +
      (live && o && o.actions !== false ? '<div class="gv-acts"><button type="button" class="gv-btn w" data-gv="ask" data-id="' + E(v.id) + '">🔔 Ask ' + E(first) + ' to add it</button>' + (ph ? '<a class="gv-btn g" target="_blank" rel="noopener" href="https://wa.me/' + ph + '?text=' + encodeURIComponent(msg) + '">WhatsApp</a>' : '') + '</div>' : '') + '</div>';
  }

  function css() {
    if (document.getElementById('gvCss')) return;
    var s = document.createElement('style'); s.id = 'gvCss';
    s.textContent =
      '@keyframes gvIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}@keyframes gvShine{0%{background-position:-200% 0}100%{background-position:200% 0}}' +
      '.gv-card{position:relative;overflow:hidden;border-radius:18px;padding:16px 16px 14px;margin-bottom:12px;color:#fff;background:linear-gradient(135deg,#7a0a0e,#d10a11 55%,#f5c518 130%);box-shadow:0 12px 32px rgba(209,10,17,.28);animation:gvIn .5s cubic-bezier(.2,.8,.2,1) both}' +
      '.gv-card:before{content:"";position:absolute;inset:0;background:linear-gradient(110deg,transparent 30%,rgba(255,255,255,.18) 48%,transparent 66%);background-size:200% 100%;animation:gvShine 3.6s ease-in-out infinite;pointer-events:none}' +
      '.gv-card.used{background:linear-gradient(135deg,#2a2a2a,#3b3b3b);box-shadow:none}.gv-card.used:before{display:none}' +
      '.gv-k{font-size:.62rem;letter-spacing:.12em;text-transform:uppercase;font-weight:800;opacity:.9;display:flex;align-items:center;gap:6px}' +
      '.gv-amt{font-family:Oswald,sans-serif;font-size:2.3rem;font-weight:800;line-height:1.05;margin:4px 0 0}.gv-amt small{font-size:1rem;font-weight:700;opacity:.9;margin-left:6px}' +
      '.gv-sub{font-size:.8rem;opacity:.95;margin-top:3px;line-height:1.45}.gv-meta{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;font-size:.68rem}.gv-meta span{background:rgba(0,0,0,.25);border-radius:99px;padding:3px 10px;font-weight:700}' +
      '.gv-acts{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}.gv-btn{flex:1 1 130px;border:0;border-radius:11px;padding:10px 8px;font-weight:800;font-size:.78rem;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;text-decoration:none;font-family:inherit;transition:transform .15s}.gv-btn:active{transform:scale(.96)}.gv-btn.w{background:#fff;color:#7a0a0e}.gv-btn.g{background:rgba(255,255,255,.18);color:#fff;border:1px solid rgba(255,255,255,.4)}' +
      '.gv-card{border-radius:20px;-webkit-mask:radial-gradient(circle 11px at 0 58%,#0000 98%,#000) left/51% 100% no-repeat,radial-gradient(circle 11px at 100% 58%,#0000 98%,#000) right/51% 100% no-repeat;mask:radial-gradient(circle 11px at 0 58%,#0000 98%,#000) left/51% 100% no-repeat,radial-gradient(circle 11px at 100% 58%,#0000 98%,#000) right/51% 100% no-repeat}' +
      '.gv-gift{position:absolute;right:14px;top:10px;font-size:2.3rem;animation:gvWob 3.2s ease-in-out infinite;transform-origin:50% 90%;filter:drop-shadow(0 4px 8px rgba(0,0,0,.3))}@keyframes gvWob{0%,70%,100%{transform:rotate(0)}76%{transform:rotate(-12deg) scale(1.08)}82%{transform:rotate(10deg) scale(1.08)}88%{transform:rotate(-6deg)}94%{transform:rotate(3deg)}}' +
      '.gv-spk{position:absolute;pointer-events:none;color:#fff7c2;font-size:.9rem;opacity:0;animation:gvSpk 3.4s ease-in-out infinite}.gv-spk:nth-of-type(2){animation-delay:.9s}.gv-spk:nth-of-type(3){animation-delay:1.8s}.gv-spk:nth-of-type(4){animation-delay:2.6s}@keyframes gvSpk{0%,100%{opacity:0;transform:scale(.4) rotate(0)}40%{opacity:1;transform:scale(1) rotate(90deg)}70%{opacity:0;transform:scale(.6) rotate(160deg)}}' +
      '.gv-perf{border-top:2px dashed rgba(255,255,255,.35);margin:12px -4px 0}' +
      '.gv-wrap{position:absolute;inset:0;z-index:3;border-radius:inherit;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;cursor:pointer;background:linear-gradient(135deg,#f5c518,#e8a50c 55%,#d10a11);color:#2a1500;text-align:center;transition:opacity .5s ease,transform .6s cubic-bezier(.5,0,.2,1)}' +
      '.gv-wrap:before,.gv-wrap:after{content:"";position:absolute;background:rgba(255,255,255,.55)}.gv-wrap:before{left:50%;top:0;bottom:0;width:22px;margin-left:-11px}.gv-wrap:after{top:50%;left:0;right:0;height:22px;margin-top:-11px}' +
      '.gv-wrap b{position:relative;z-index:1;font-family:Oswald,sans-serif;font-size:1.15rem;background:#fff;color:#7a0a0e;border-radius:99px;padding:6px 16px;box-shadow:0 6px 16px rgba(0,0,0,.25);animation:gvPulse 1.6s ease-in-out infinite}.gv-wrap i{position:relative;z-index:1;font-style:normal;font-size:2.6rem;animation:gvBounce 1.4s ease-in-out infinite;filter:drop-shadow(0 6px 8px rgba(0,0,0,.3))}' +
      '@keyframes gvPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}@keyframes gvBounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}' +
      '.gv-wrap.open{opacity:0;transform:scale(1.15);pointer-events:none}' +
      '.gv-conf{position:fixed;z-index:100002;width:9px;height:14px;border-radius:2px;pointer-events:none;animation:gvConf 1.9s cubic-bezier(.2,.7,.3,1) forwards}@keyframes gvConf{0%{opacity:1;transform:translate(0,0) rotate(0)}100%{opacity:0;transform:translate(var(--dx),var(--dy)) rotate(var(--rot))}}' +
      /* admin */
      '.gva{max-width:880px}.gva .box{background:var(--dk2,#161616);border:1px solid var(--bdr,#2a2a2a);border-radius:16px;padding:16px;margin-bottom:14px}.gva h6{font-family:Oswald,sans-serif;font-weight:700;margin:0 0 4px}' +
      '.gva label{display:block;font-size:.66rem;text-transform:uppercase;letter-spacing:.06em;color:var(--txt3,#888);font-weight:700;margin:10px 0 4px}.gva input,.gva textarea{width:100%;box-sizing:border-box;border:1px solid var(--bdr,#2a2a2a);background:var(--dk3,#1e1e1e);color:var(--txt,#fff);border-radius:10px;padding:10px 12px;font-size:.86rem;font-family:inherit}' +
      '.gva .row2{display:grid;grid-template-columns:1fr 1fr;gap:10px}.gva .hits{border:1px solid var(--bdr,#2a2a2a);border-radius:10px;margin-top:4px;overflow:hidden}.gva .hit{padding:9px 12px;font-size:.82rem;cursor:pointer;border-bottom:1px solid var(--bdr,#2a2a2a);display:flex;justify-content:space-between;gap:8px}.gva .hit:hover{background:rgba(245,197,24,.12)}.gva .hit small{color:var(--txt3,#888)}' +
      '.gva .chosen{display:inline-flex;gap:8px;align-items:center;background:rgba(34,197,94,.14);border:1px solid rgba(34,197,94,.4);border-radius:99px;padding:5px 12px;font-size:.82rem;font-weight:700;margin-top:6px}.gva .chosen button{background:none;border:0;color:inherit;cursor:pointer;font-size:1rem;line-height:1}' +
      '.gva .prev{margin:12px 0 4px}.gva .prev .gv-card{margin:0;animation:none}.gva .go{margin-top:14px;width:100%;border:0;border-radius:12px;padding:13px;font-weight:800;font-size:.9rem;background:#f5c518;color:#111;cursor:pointer}.gva .go:disabled{opacity:.55}' +
      '.gva table{width:100%;border-collapse:collapse;font-size:.8rem}.gva th{font-size:.62rem;text-transform:uppercase;letter-spacing:.06em;color:var(--txt3,#888);text-align:left;padding:6px 8px}.gva td{padding:9px 8px;border-top:1px solid var(--bdr,#2a2a2a);vertical-align:middle}' +
      '.gva .chip{display:inline-block;border-radius:99px;padding:2px 9px;font-size:.66rem;font-weight:800}.gva .chip.active{background:rgba(34,197,94,.16);color:#4ade80}.gva .chip.used{background:rgba(148,163,184,.2);color:#94a3b8}.gva .chip.cancelled{background:rgba(239,68,68,.16);color:#f87171}' +
      '.gva .mini{border:1px solid var(--bdr,#2a2a2a);background:transparent;color:var(--txt,#fff);border-radius:8px;padding:4px 9px;font-size:.7rem;font-weight:700;cursor:pointer;margin-left:4px}.gva .mini:hover{border-color:#f5c518}' +
      '@media(max-width:560px){.gva .row2{grid-template-columns:1fr}.gva table,.gva thead,.gva tbody,.gva tr,.gva td{display:block}.gva thead{display:none}.gva tr{border:1px solid var(--bdr,#2a2a2a);border-radius:12px;margin-bottom:8px;padding:6px 4px}.gva td{border:0;padding:4px 8px}}' +
      '@media(prefers-reduced-motion:reduce){.gv-card,.gv-card:before,.gv-gift,.gv-spk,.gv-wrap b,.gv-wrap i{animation:none!important}.gv-conf{display:none}}';
    document.head.appendChild(s);
  }

  /* ---------------- student ---------------- */
  function student(host, o) {
    css(); if (!host || !o || !o.sb || !o.studentId) return Promise.resolve();
    return o.sb.rpc('dsq_my_vouchers', { p_student: o.studentId }).then(function (r) {
      var list = (r && r.data) || []; if (typeof list === 'string') { try { list = JSON.parse(list); } catch (e) { list = []; } }
      list = (list || []).filter(Boolean);
      if (!list.length) { host.innerHTML = ''; host.style.display = 'none'; return; }
      host.style.display = 'block';
      var seenKey = function (v) { return 'dsq_voucher_seen_' + v.code; }, seen = function (v) { try { return localStorage.getItem(seenKey(v)) === '1'; } catch (e) { return true; } };
      host.innerHTML = list.map(function (v) { return cardHTML(v, o); }).join('');
      // a brand-new voucher arrives "wrapped": tap to open it (confetti, then the amount counts up). Seen once, it just shows.
      [].forEach.call(host.querySelectorAll('.gv-card:not(.used)'), function (card) {
        var v = list.filter(function (x) { return x.code === card.getAttribute('data-code'); })[0]; if (!v || seen(v)) return;
        var w = document.createElement('div'); w.className = 'gv-wrap'; w.setAttribute('role', 'button'); w.tabIndex = 0; w.innerHTML = '<i>🎁</i><b>Tap to open your gift</b>';
        card.appendChild(w);
        function open() { if (w.classList.contains('open')) return; w.classList.add('open'); try { localStorage.setItem(seenKey(v), '1'); } catch (e) { } var r = card.getBoundingClientRect(); confetti(r.left + r.width / 2, r.top + r.height * .45); var amt = card.querySelector('.gv-amt'); if (amt) { var small = amt.querySelector('small'), num = document.createElement('span'); amt.insertBefore(num, small); amt.firstChild !== num && (amt.firstChild.textContent = ''); countUp(num, +v.amount); } setTimeout(function () { w.remove(); }, 650); try { if (window.sfxBooking) window.sfxBooking(); } catch (e) { } }
        w.addEventListener('click', open); w.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
      });
      host.onclick = function (e) {
        var b = e.target.closest('[data-gv="ask"]'); if (!b || b.disabled) return; b.disabled = true;
        var v = list.filter(function (x) { return String(x.id) === b.getAttribute('data-id'); })[0] || list[0];
        Promise.resolve(o.onAsk && o.onAsk(v)).then(function () { b.textContent = '✅ Sent'; }, function () { b.disabled = false; });
      };
    }, function () { host.innerHTML = ''; host.style.display = 'none'; });
  }

  /* ---------------- admin ---------------- */
  function admin(host, o) {
    css(); if (!host || !o || !o.sb) return;
    var sb = o.sb, toast = o.toast || function () { }, pick = o.student ? { id: o.student.id, name: o.student.name || 'Student' } : null, timer = null, lastRows = [], fixed = !!o.student;
    host.innerHTML = '<div class="gva"><div class="box"><h6>🎁 ' + (fixed ? 'Gift vouchers for ' + E(pick.name) : 'Give a gift voucher') + '</h6><div style="font-size:.78rem;color:var(--txt3,#888)">The student sees it on their Profile, gets a notification, and can ask their instructor to add it to their lessons.</div>' +
      '<div class="prev" id="gvPrev"></div><div' + (fixed ? ' style="display:none"' : '') + '><label>Student</label><input id="gvQ" placeholder="Search by name or phone…" autocomplete="off"><div id="gvHits"></div><div id="gvPick"></div></div>' +
      '<div class="row2"><div><label>Voucher value (£)</label><input id="gvAmt" type="number" min="1" step="0.01" value="330"></div><div><label>Hours it covers</label><input id="gvHrs" type="number" min="0.5" step="0.5" value="10"></div></div>' +
      '<div class="row2"><div><label>From (shown to the student, optional)</label><input id="gvFrom" placeholder="e.g. Mum and Dad"></div><div><label>Valid until (optional)</label><input id="gvExp" type="date"></div></div>' +
      '<label style="display:flex;align-items:center;gap:8px;text-transform:none;letter-spacing:0;font-size:.82rem;color:var(--txt,#fff);margin-top:12px;cursor:pointer"><input id="gvVis" type="checkbox" checked style="width:auto"> Show it to the student now <span style="color:var(--txt3,#888)">(untick to keep it hidden until you are ready)</span></label>' +
      '<label>Admin note (private)</label><input id="gvNote" placeholder="e.g. paid by bank transfer 28 Nov"><button class="go" id="gvGo" type="button">🎁 Give voucher</button></div>' +
      (fixed ? '' : '<div class="box"><h6>📧 App email sign-ups <span id="gvAppN" style="font-size:.7rem;color:var(--txt3,#888);font-family:Inter,sans-serif;font-weight:600"></span></h6><div style="font-size:.78rem;color:var(--txt3,#888)">Students who had no email and added one in the app. Those who ticked the box are opted in to a chance to win a £35 voucher and DriveSQ news.</div><div id="gvApp" style="margin-top:8px"><div style="color:var(--txt3,#888);font-size:.8rem">Loading…</div></div></div>') +
      '<div class="box"><h6>' + (fixed ? 'Vouchers for ' + E(pick.name) : 'All vouchers') + '</h6><div id="gvList" style="margin-top:8px"><div style="color:var(--txt3,#888);font-size:.8rem">Loading…</div></div></div></div>';
    var $ = function (id) { return host.querySelector('#' + id); };
    function preview() {
      var v = { id: 'p', code: 'GV-PREVIEW', amount: parseFloat($('gvAmt').value) || 0, hours: parseFloat($('gvHrs').value) || 0, from_name: $('gvFrom').value.trim(), status: 'active', expires_on: $('gvExp').value || null };
      $('gvPrev').innerHTML = '<div style="font-size:.62rem;text-transform:uppercase;letter-spacing:.08em;color:var(--txt3,#888);font-weight:800;margin-bottom:6px">What ' + E(pick ? pick.name.split(' ')[0] : 'the student') + ' will see</div>' + cardHTML(v, { name: pick ? pick.name : 'Student', instructorName: 'their instructor', actions: false });
    }
    ['gvAmt', 'gvHrs', 'gvFrom', 'gvExp'].forEach(function (id) { $(id).addEventListener('input', preview); }); preview();
    $('gvQ').addEventListener('input', function () {
      clearTimeout(timer); var q = this.value.trim(); if (q.length < 2) { $('gvHits').innerHTML = ''; return; }
      timer = setTimeout(function () {
        var clean = q.replace(/[%_,()]/g, ' ').trim(), digits = q.replace(/\D/g, '');
        var f = digits.length >= 4 ? 'phone.ilike.%' + digits.slice(-7) + '%,full_name.ilike.%' + clean + '%' : 'full_name.ilike.%' + clean + '%';
        sb.from('student_accounts').select('id,full_name,phone').or(f).limit(8).then(function (r) {
          var rows = (r && r.data) || [];
          $('gvHits').innerHTML = rows.length ? '<div class="hits">' + rows.map(function (x) { return '<div class="hit" data-id="' + E(x.id) + '" data-n="' + E(x.full_name) + '"><span>' + E(x.full_name) + '</span><small>' + E(x.phone || '') + '</small></div>'; }).join('') + '</div>' : '<div style="font-size:.76rem;color:var(--txt3,#888);margin-top:6px">No student found. They need a Student Portal account first.</div>';
        });
      }, 250);
    });
    $('gvHits').addEventListener('click', function (e) { var h = e.target.closest('.hit'); if (!h) return; pick = { id: h.getAttribute('data-id'), name: h.getAttribute('data-n') }; $('gvHits').innerHTML = ''; $('gvQ').value = ''; renderPick(); });
    function renderPick() { preview(); if (fixed) return; $('gvPick').innerHTML = pick ? '<span class="chosen">✓ ' + E(pick.name) + ' <button type="button" aria-label="Remove">×</button></span>' : ''; var b = $('gvPick').querySelector('button'); if (b) b.onclick = function () { pick = null; renderPick(); }; }
    /* tell the student: in-app notification + push (best effort) */
    function tellStudent(id, v) {
      var title = '🎁 You have a gift voucher', body = gbp(v.amount) + ' for ' + hrs(v.hours) + ' of lessons. Open your Profile to see it.';
      try { sb.from('pending_notifications').insert([{ student_account_id: id, title: title, body: body, is_read: false, created_at: new Date().toISOString() }]).then(function () { }, function () { }); } catch (e) { }
      try { if (o.pushUrl) fetch(o.pushUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (o.key || '') }, body: JSON.stringify({ instructor_id: id, title: title, body: body, url: '/student.html', tab: 'profile', tag: 'dsq-voucher-' + v.code, sound: 'drivesq-alert.wav' }) }).catch(function () { }); } catch (e) { }
    }
    $('gvGo').onclick = function () {
      var btn = this, amt = parseFloat($('gvAmt').value), h = parseFloat($('gvHrs').value);
      if (!pick) { toast('Choose a student first.', 'error'); return; }
      if (!(amt > 0) || !(h > 0)) { toast('Enter the voucher value and the hours.', 'error'); return; }
      btn.disabled = true;
      var row = { student_account_id: pick.id, student_name: pick.name, code: code(), amount: amt, hours: h, from_name: $('gvFrom').value.trim() || null, note: $('gvNote').value.trim() || null, expires_on: $('gvExp').value || null, status: 'active', visible: $('gvVis').checked, created_by: 'admin' };
      sb.from('gift_vouchers').insert([row]).then(function (r) {
        if (r && r.error) { btn.disabled = false; toast(/relation|does not exist/i.test(r.error.message) ? 'Run the gift voucher SQL first (20261201_gift_vouchers.sql).' : /row-level|permission|policy/i.test(r.error.message) ? 'Not allowed: sign out and in again to start a secure admin session.' : 'Not saved: ' + r.error.message, 'error'); return; }
        if (row.visible) tellStudent(pick.id, row);
        toast(row.visible ? '🎁 Voucher ' + row.code + ' given to ' + pick.name : '🙈 Voucher ' + row.code + ' saved but hidden from ' + pick.name, 'success'); if (!fixed) pick = null; renderPick(); $('gvFrom').value = ''; $('gvNote').value = ''; $('gvExp').value = ''; $('gvVis').checked = true; $('gvAmt').value = '330'; $('gvHrs').value = '10'; btn.disabled = false; load();
      });
    };
    var appRows = [];
    function loadApp() {
      sb.from('student_accounts').select('id,full_name,phone,email,email_source,email_added_at,draw_opt_in,draw_opt_in_at').eq('email_source', 'app').order('email_added_at', { ascending: false }).limit(300).then(function (r) {
        var box = $('gvApp'); if (!box) return;
        if (r && r.error) { box.innerHTML = '<div style="color:var(--txt3,#888);font-size:.8rem">' + (/column|does not exist/i.test(r.error.message) ? 'Run the app email SQL first (20261201_app_email_optin.sql in supabase/migrations).' : 'Could not load: ' + E(r.error.message)) + '</div>'; return; }
        appRows = (r && r.data) || []; var opted = appRows.filter(function (x) { return x.draw_opt_in; });
        if ($('gvAppN')) $('gvAppN').textContent = appRows.length ? '· ' + appRows.length + ' from the app · ' + opted.length + ' opted in to the £35 draw' : '';
        if (!appRows.length) { box.innerHTML = '<div style="color:var(--txt3,#888);font-size:.8rem">No sign-ups yet.</div>'; return; }
        box.innerHTML = '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px"><button class="mini" id="gvCopy" ' + (opted.length ? '' : 'disabled') + '>Copy opted-in emails (' + opted.length + ')</button><button class="mini" id="gvDraw" ' + (opted.length ? '' : 'disabled') + '>🎲 Pick a random winner</button></div><div id="gvWin"></div>' +
          '<table><thead><tr><th>Student</th><th>Email (from app)</th><th>Added</th><th>£35 draw</th></tr></thead><tbody>' + appRows.map(function (x) {
            return '<tr><td><b>' + E(x.full_name || 'Student') + '</b><br><small style="color:var(--txt3,#888)">' + E(x.phone || '') + '</small></td><td>' + E(x.email || '') + '</td><td>' + (x.email_added_at ? dt(x.email_added_at) : '') + '</td><td>' + (x.draw_opt_in ? '<span class="chip active">🎟️ Opted in</span>' + (x.draw_opt_in_at ? '<br><small style="color:var(--txt3,#888)">' + dt(x.draw_opt_in_at) + '</small>' : '') : '<span class="chip used">Email only</span>') + '</td></tr>';
          }).join('') + '</tbody></table>';
        var cp = $('gvCopy'); if (cp) cp.onclick = function () { var t = opted.map(function (x) { return x.email; }).join(', '); try { navigator.clipboard.writeText(t).then(function () { toast('Copied ' + opted.length + ' emails', 'success'); }); } catch (e) { toast('Could not copy', 'error'); } };
        var dr = $('gvDraw'); if (dr) dr.onclick = function () {
          var n = new Uint32Array(1); crypto.getRandomValues(n); var w = opted[n[0] % opted.length];
          $('gvWin').innerHTML = '<div class="chosen" style="margin:4px 0 10px">🎉 Winner: ' + E(w.full_name) + ' · ' + E(w.email) + ' <button type="button" id="gvGive" style="font-size:.75rem;font-weight:800;border:1px solid currentColor;border-radius:8px;padding:3px 9px">Give £35 voucher</button></div>';
          $('gvGive').onclick = function () { pick = { id: w.id, name: w.full_name }; renderPick(); $('gvAmt').value = '35'; $('gvHrs').value = '1'; $('gvFrom').value = 'DriveSQ £35 draw'; preview(); host.scrollIntoView({ behavior: 'smooth' }); toast('Form filled in for ' + w.full_name + ': check it and press Give voucher.', 'success'); };
        };
      });
    }
    function load() {
      var q = sb.from('gift_vouchers').select('*'); if (fixed) q = q.eq('student_account_id', pick.id);
      q.order('created_at', { ascending: false }).limit(200).then(function (r) {
        var box = $('gvList');
        if (r && r.error) { box.innerHTML = '<div style="color:#f87171;font-size:.8rem">' + (/relation|does not exist/i.test(r.error.message) ? 'Run the gift voucher SQL first (20261201_gift_vouchers.sql in supabase/migrations).' : 'Could not load: ' + E(r.error.message)) + '</div>'; return; }
        var rows = (r && r.data) || []; lastRows = rows;
        if (!rows.length) { box.innerHTML = '<div style="color:var(--txt3,#888);font-size:.8rem">No vouchers yet.</div>'; return; }
        box.innerHTML = '<table><thead><tr><th>Student</th><th>Voucher</th><th>Code</th><th>Status</th><th>Student sees it</th><th></th></tr></thead><tbody>' + rows.map(function (v) {
          return '<tr><td><b>' + E(v.student_name || 'Student') + '</b><br><small style="color:var(--txt3,#888)">' + dt(v.created_at) + (v.from_name ? ' · from ' + E(v.from_name) : '') + '</small></td><td>' + gbp(v.amount) + ' · ' + hrs(v.hours) + (v.expires_on ? '<br><small style="color:var(--txt3,#888)">until ' + dt(v.expires_on) + '</small>' : '') + '</td><td>' + E(v.code) + '</td><td><span class="chip ' + E(v.status) + '">' + E(v.status) + '</span></td><td>' + (v.visible === false ? '<span class="chip cancelled">🙈 Hidden</span>' : '<span class="chip active">👁 Visible</span>') + '</td><td style="white-space:nowrap">' +
            '<button class="mini" data-a="' + (v.visible === false ? 'show' : 'hide') + '" data-id="' + E(v.id) + '">' + (v.visible === false ? 'Show' : 'Hide') + '</button>' +
            (v.status === 'active' ? '<button class="mini" data-a="used" data-id="' + E(v.id) + '">Mark used</button><button class="mini" data-a="cancelled" data-id="' + E(v.id) + '">Cancel</button>' : '<button class="mini" data-a="active" data-id="' + E(v.id) + '">Re-activate</button>') +
            '<button class="mini" data-a="delete" data-id="' + E(v.id) + '" style="color:#f87171">Delete</button></td></tr>';
        }).join('') + '</tbody></table>';
      });
    }
    $('gvList').addEventListener('click', function (e) {
      var b = e.target.closest('.mini'); if (!b) return; var a = b.getAttribute('data-a'), id = b.getAttribute('data-id');
      var row = (lastRows || []).filter(function (x) { return String(x.id) === id; })[0] || {};
      function done(r, msg) { if (r && r.error) toast('Not saved: ' + r.error.message, 'error'); else { toast(msg, 'success'); load(); } }
      if (a === 'delete') { if (!confirm('Delete this voucher for ' + (row.student_name || 'the student') + '? This cannot be undone. (Use Hide to keep it but stop the student seeing it.)')) return; sb.from('gift_vouchers').delete().eq('id', id).then(function (r) { done(r, '🗑️ Voucher deleted'); }); return; }
      if (a === 'hide' || a === 'show') { sb.from('gift_vouchers').update({ visible: a === 'show' }).eq('id', id).then(function (r) { if (a === 'show' && !(r && r.error) && row.status === 'active') tellStudent(row.student_account_id, row); done(r, a === 'show' ? '👁 Now visible to the student' : '🙈 Hidden from the student'); }); return; }
      if (a === 'cancelled' && !confirm('Cancel this voucher? The student will no longer see it.')) return;
      sb.from('gift_vouchers').update({ status: a, used_at: a === 'used' ? new Date().toISOString() : null }).eq('id', id).then(function (r) { done(r, 'Voucher ' + (a === 'used' ? 'marked as used' : a === 'cancelled' ? 'cancelled' : 're-activated')); });
    });
    load(); if (!fixed) loadApp();
  }
  window.DSQVouchers = { admin: admin, student: student };
})();
