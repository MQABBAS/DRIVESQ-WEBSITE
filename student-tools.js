/* DriveSQ Student Portal: "pass first time" toolkit + "Ask my instructor" card.
   - dsqToolsExtra(el): adds the readiness checklist, test countdown plan, calm-breathing tool, hazard perception tips and weekly guides
     at the top of the Learn > Tools section.
   - dsqAskCard(el): a card with quick reasons ("update my hours", "add my next lesson", "mock test please" ...) that goes to the instructor
     as a portal message + push notification, or as a ready-written WhatsApp message.
   Uses the page's own globals: sb, currentStudent, instrData, esc, showToast, pushToInstructor, sfxBooking. */
(function () {
  'use strict';
  function CS() { try { return typeof currentStudent !== 'undefined' ? currentStudent : null; } catch (e) { return null; } }
  function IN() { try { return typeof instrData !== 'undefined' ? instrData : null; } catch (e) { return null; } }
  function E(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var LS = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { } } };
  function ding() { try { if (window.sfxBooking) window.sfxBooking(); } catch (e) { } }

  function css() {
    if (document.getElementById('dsqToolsCss')) return;
    var s = document.createElement('style'); s.id = 'dsqToolsCss';
    s.textContent =
      '.tk-card{background:var(--dk2);border:1px solid var(--bdr);border-radius:16px;padding:15px;margin-bottom:12px;animation:tkIn .4s ease both}@keyframes tkIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}' +
      '.tk-h{font-family:Oswald,sans-serif;font-size:.98rem;font-weight:700;color:var(--txt);margin-bottom:4px;display:flex;align-items:center;gap:8px}.tk-sub{font-size:.74rem;color:var(--txt2);line-height:1.45;margin-bottom:10px}' +
      '.tk-bar{height:9px;border-radius:99px;background:rgba(128,128,128,.22);overflow:hidden;margin:8px 0 4px}.tk-bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#f59e0b,#22c55e);transition:width .5s cubic-bezier(.2,.8,.2,1)}' +
      '.tk-grp{font-size:.62rem;text-transform:uppercase;letter-spacing:.09em;color:var(--txt2);font-weight:800;margin:12px 0 5px}' +
      '.tk-it{display:flex;align-items:center;gap:10px;padding:9px 10px;border-radius:11px;background:var(--dk3);border:1px solid var(--bdr);margin-bottom:6px;cursor:pointer;font-size:.8rem;color:var(--txt);transition:border-color .2s,background .2s,transform .12s;user-select:none}.tk-it:active{transform:scale(.985)}' +
      '.tk-it .bx{width:22px;height:22px;border-radius:7px;border:2px solid var(--bdr);display:grid;place-items:center;flex:0 0 auto;color:transparent;font-size:.8rem;transition:all .2s}' +
      '.tk-it.on{border-color:rgba(34,197,94,.5);background:rgba(34,197,94,.08)}.tk-it.on .bx{background:#22c55e;border-color:#22c55e;color:#fff}' +
      '.tk-verdict{font-size:.8rem;font-weight:700;margin-top:6px}' +
      '.tk-stage{display:flex;gap:12px;align-items:flex-start;padding:11px 12px;border-radius:13px;background:linear-gradient(135deg,rgba(209,10,17,.12),rgba(245,197,24,.07));border:1px solid rgba(245,197,24,.3)}' +
      '.tk-stage .d{font-family:Oswald,sans-serif;font-size:1.9rem;font-weight:800;line-height:1;color:var(--gold);min-width:58px;text-align:center}.tk-stage .d small{display:block;font-size:.56rem;letter-spacing:.1em;color:var(--txt2);font-weight:700;margin-top:3px}' +
      '.tk-stage ul{margin:5px 0 0;padding-left:16px;font-size:.78rem;color:var(--txt);line-height:1.5}' +
      '.tk-btn{border:1px solid var(--bdr);background:rgba(128,128,128,.14);color:var(--txt);border-radius:11px;padding:10px 14px;font-weight:800;font-size:.78rem;cursor:pointer;font-family:inherit;transition:transform .15s,border-color .2s}.tk-btn:hover{border-color:var(--gold)}.tk-btn:active{transform:scale(.96)}.tk-btn.p{background:var(--gold);border-color:var(--gold);color:#111}' +
      '.tk-breath{display:flex;flex-direction:column;align-items:center;padding:6px 0 2px}.tk-orb{width:110px;height:110px;border-radius:50%;background:radial-gradient(circle at 35% 30%,rgba(245,197,24,.95),rgba(209,10,17,.75));box-shadow:0 0 34px rgba(245,197,24,.35);display:grid;place-items:center;color:#111;font-weight:800;font-size:.8rem;transform:scale(.62);transition:transform 4s ease-in-out}' +
      '.tk-orb.in,.tk-orb.hold-in{transform:scale(1)}.tk-orb.out,.tk-orb.hold-out{transform:scale(.62)}.tk-orb.hold-in,.tk-orb.hold-out{transition:none}' +
      '.tk-tips{margin:6px 0 0;padding:0;list-style:none}.tk-tips li{display:flex;gap:8px;padding:5px 0;font-size:.8rem;line-height:1.45;color:var(--txt)}.tk-tips li:before{content:"✓";color:#22c55e;font-weight:800}' +
      '.ask-chips{display:flex;flex-wrap:wrap;gap:7px;margin:8px 0}.ask-chip{border:1px solid var(--bdr);background:var(--dk3);color:var(--txt);border-radius:99px;padding:8px 12px;font-size:.74rem;font-weight:700;cursor:pointer;font-family:inherit;transition:all .18s}.ask-chip.on{background:var(--red);border-color:var(--red);color:#fff;box-shadow:0 4px 14px rgba(209,10,17,.3)}' +
      '.ask-in{width:100%;border:1px solid var(--bdr);background:var(--dk3);color:var(--txt);border-radius:11px;padding:10px 12px;font-size:.8rem;font-family:inherit;resize:none;margin-top:2px}' +
      '.ask-acts{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}.ask-send,.ask-wa{border:0;border-radius:12px;padding:12px 8px;font-weight:800;font-size:.8rem;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;text-decoration:none;font-family:inherit;transition:transform .15s,filter .2s}.ask-send{background:var(--gold);color:#111}.ask-wa{background:var(--green);color:#06210f}.ask-send:active,.ask-wa:active{transform:scale(.96)}.ask-send:disabled{opacity:.6}' +
      '@media(prefers-reduced-motion:reduce){.tk-card{animation:none}.tk-orb{transition:none!important}}';
    document.head.appendChild(s);
  }

  /* ---------- readiness checklist ---------- */
  var READY = [
    ['Car control', ['I can do my cockpit drill without being told', 'I move off and stop smoothly, every time', 'I handle hill starts calmly']],
    ['On the road', ['I choose the right lane and give way correctly at roundabouts', 'I deal with junctions and traffic lights confidently', 'I keep to the speed limits and a safe gap', 'I can drive on dual carriageways and faster roads']],
    ['Test skills', ['I can do my reversing manoeuvres well (parallel, bay, pull up on the right)', 'I follow road signs and sat nav on independent driving', 'I can answer my Show me, Tell me questions']],
    ['Ready to book', ['I have passed my theory test', 'I have done a full mock test and scored well', 'My instructor says I am ready']]
  ];
  function readyKey() { return 'dsq_ready_' + ((CS() && CS().id) || ''); }
  function readyState() { try { return JSON.parse(LS.get(readyKey()) || '{}'); } catch (e) { return {}; } }
  function readyCard() {
    var st = readyState(), total = 0, done = 0, html = '';
    READY.forEach(function (g, gi) { html += '<div class="tk-grp">' + E(g[0]) + '</div>'; g[1].forEach(function (t, i) { var k = gi + '_' + i; total++; if (st[k]) done++; html += '<div class="tk-it' + (st[k] ? ' on' : '') + '" data-k="' + k + '" role="checkbox" aria-checked="' + (st[k] ? 'true' : 'false') + '" tabindex="0"><span class="bx">✓</span><span>' + E(t) + '</span></div>'; }); });
    var pct = Math.round(done / total * 100), v = pct === 100 ? ['#22c55e', '🎉 You tick every box. Ask your instructor about booking your test.'] : pct >= 70 ? ['#4ade80', 'Nearly there. Work on the unticked items with your instructor.'] : pct >= 40 ? ['#f59e0b', 'Good progress. Keep practising the unticked items.'] : ['#f87171', 'Early days. Be honest with yourself and tell your instructor what feels hard.'];
    return '<div class="tk-card" id="tkReady"><div class="tk-h">✅ Am I ready for my test?</div><div class="tk-sub">Tick what you can do confidently, without help. Be honest: it is only for you.</div><div style="display:flex;justify-content:space-between;font-size:.72rem;color:var(--txt2)"><span>' + done + ' of ' + total + '</span><b style="color:' + v[0] + '">' + pct + '%</b></div><div class="tk-bar"><i style="width:' + pct + '%"></i></div><div class="tk-verdict" style="color:' + v[0] + '">' + v[1] + '</div>' + html + '</div>';
  }

  /* ---------- test countdown plan ---------- */
  function planCard() {
    var el = document.getElementById('practicalDate'), val = el && el.value, days = null;
    if (val) { var d = new Date(val + 'T12:00:00'), t = new Date(); t.setHours(12, 0, 0, 0); days = Math.round((d - t) / 864e5); }
    var body;
    if (days === null || isNaN(days)) body = '<div class="tk-sub" style="margin:0">Add your practical test date and your plan will adjust week by week.</div><button class="tk-btn p" style="margin-top:8px" onclick="openModal(\'setDatesModal\')">📅 Set my test date</button>';
    else if (days < 0) body = '<div class="tk-sub" style="margin:0">Your test date has passed. Update it in your profile if you have a new one.</div><button class="tk-btn" onclick="openModal(\'setDatesModal\')">Change test date</button>';
    else {
      var stage, tips;
      if (days === 0) { stage = 'Test day'; tips = ['Eat something light and arrive 15 minutes early', 'Bring your photocard licence and theory pass number', 'Do your cockpit drill slowly. Nerves settle once you move']; }
      else if (days === 1) { stage = 'Tomorrow'; tips = ['Go through Show me, Tell me one last time', 'Lay out your licence and comfortable shoes', 'Early night. A calm mind beats extra practice']; }
      else if (days <= 7) { stage = 'Final week'; tips = ['Do one full mock test with your instructor', 'Revise your weakest manoeuvre, then stop. Do not cram', 'Drive around your test centre area']; }
      else if (days <= 21) { stage = 'Polish'; tips = ['Do a mock test and write down every fault', 'Practise test-centre routes and independent driving', 'Learn all Show me, Tell me answers']; }
      else if (days <= 60) { stage = 'Build'; tips = ['Aim to finish every topic at "Independent"', 'Do a mock test each fortnight', 'Practise manoeuvres until they feel boring']; }
      else { stage = 'Foundations'; tips = ['Focus on car control and junctions first', 'Pass your theory test if you have not yet', 'Book lessons regularly: little and often works best']; }
      body = '<div class="tk-stage"><div class="d">' + days + '<small>DAYS TO GO</small></div><div><b style="font-size:.86rem;color:var(--txt)">' + E(stage) + '</b><ul>' + tips.map(function (x) { return '<li>' + E(x) + '</li>'; }).join('') + '</ul></div></div>';
    }
    return '<div class="tk-card"><div class="tk-h">🗓️ My test plan</div>' + body + '</div>';
  }

  /* ---------- calm breathing ---------- */
  var breathTimer = null;
  function breathCard() {
    return '<div class="tk-card"><div class="tk-h">🧘 Calm my nerves</div><div class="tk-sub">Box breathing: in for 4, hold for 4, out for 4, hold for 4. Do it before your lesson or in the test centre waiting room.</div><div class="tk-breath"><div class="tk-orb" id="tkOrb">Ready</div><button class="tk-btn p" id="tkBreathBtn" style="margin-top:12px">Start</button></div></div>';
  }
  function bindBreath(root) {
    var b = root.querySelector('#tkBreathBtn'), orb = root.querySelector('#tkOrb'); if (!b || !orb) return;
    var steps = [['in', 'Breathe in'], ['hold-in', 'Hold'], ['out', 'Breathe out'], ['hold-out', 'Hold']], i = 0, rounds = 0;
    function run() {
      var s = steps[i % 4]; orb.className = 'tk-orb ' + s[0]; orb.textContent = s[1]; i++;
      if (i % 4 === 0) rounds++;
      if (rounds >= 4) { stop(true); return; }
      breathTimer = setTimeout(run, 4000);
    }
    function stop(done) { clearTimeout(breathTimer); breathTimer = null; orb.className = 'tk-orb'; orb.textContent = done ? 'Well done' : 'Ready'; b.textContent = 'Start'; i = 0; rounds = 0; if (done) ding(); }
    b.onclick = function () { if (breathTimer) { stop(false); return; } b.textContent = 'Stop'; run(); };
  }

  function hazardCard() {
    return '<div class="tk-card"><div class="tk-h">⚠️ Hazard perception tips</div><div class="tk-sub">14 video clips. You need 44 out of 75 to pass.</div><ul class="tk-tips">' +
      ['A hazard is something that makes you change speed or direction. Click as it starts to develop, not once it has happened.', 'Do not click constantly. Clicking in a pattern scores zero for that clip.', 'Watch for pedestrians near parked cars, junctions and bends, and for vehicles pulling out.', 'One clip has two hazards. Keep watching after your first click.', 'Practise with the theory test centre in your portal before the day.'].map(function (x) { return '<li><span>' + E(x) + '</span></li>'; }).join('') + '</ul></div>';
  }

  window.dsqToolsExtra = function (el) {
    css(); if (!el || el.querySelector('#tkTop')) return;
    var top = document.createElement('div'); top.id = 'tkTop';
    top.innerHTML = '<div style="font-family:Oswald,sans-serif;font-size:1rem;font-weight:700;color:var(--txt);margin:2px 0 10px">🏆 Pass first time toolkit</div>' + readyCard() + planCard() + breathCard() + hazardCard() +
      '<div class="tk-card"><div class="tk-h">📚 Weekly guides</div><div class="tk-sub">A new short guide every Monday. Read any you missed.</div><button class="tk-btn p" id="tkGuides">Open all weekly guides</button></div><div id="tkAsk"></div>' +
      '<div style="font-family:Oswald,sans-serif;font-size:1rem;font-weight:700;color:var(--txt);margin:18px 0 10px">🔧 Quick tools</div>';
    el.insertBefore(top, el.firstChild);
    top.addEventListener('click', function (e) {
      var it = e.target.closest('#tkReady .tk-it'); if (!it) return;
      var st = readyState(), k = it.getAttribute('data-k'); if (st[k]) delete st[k]; else st[k] = 1; LS.set(readyKey(), JSON.stringify(st));
      var all = READY.reduce(function (n, g) { return n + g[1].length; }, 0), full = Object.keys(st).length === all;
      var cur = top.querySelector('#tkReady'); cur.outerHTML = readyCard(); top.querySelector('#tkReady').style.animation = 'none'; if (full) ding();
    });
    bindBreath(top);
    var g = top.querySelector('#tkGuides'); if (g) g.onclick = function () { try { DSQGuides.openAll(); } catch (e) { } };
    window.dsqAskCard(top.querySelector('#tkAsk'));
  };

  /* ---------- Ask my instructor ---------- */
  var REASONS = [
    ['hours', '⏰ Update my hours', 'update my lesson hours / block balance in the DriveSQ app'],
    ['lesson', '📅 Add my next lesson', 'add my next lesson in the DriveSQ app so I can confirm it there'],
    ['time', '🕐 Confirm my lesson time', 'confirm the time of my next lesson in the DriveSQ app'],
    ['mock', '📝 Mock test please', 'do a mock test with me'],
    ['practise', '🎯 Practise my weakest topic', 'practise my weakest topic in our next lesson'],
    ['progress', '📈 Update my progress', 'update my progress and topic ratings in the DriveSQ app']
  ];
  window.dsqAskCard = function (host) {
    css(); if (!host) return;
    var first = ((IN() && IN().full_name) || 'your instructor').split(' ')[0], sel = 'hours';
    host.innerHTML = '<div class="tk-card"><div class="tk-h">💬 Ask ' + E(first) + '</div><div class="tk-sub">Tap what you need. It goes to your instructor in their portal as a notification, or send it on WhatsApp.</div><div class="ask-chips">' +
      REASONS.map(function (r) { return '<button type="button" class="ask-chip' + (r[0] === sel ? ' on' : '') + '" data-r="' + r[0] + '">' + E(r[1]) + '</button>'; }).join('') + '</div><textarea class="ask-in" rows="2" placeholder="Add a note (optional)"></textarea>' +
      '<div class="ask-acts"><button type="button" class="ask-send"><i class="bi bi-send-fill"></i>Send in the app</button><a class="ask-wa" target="_blank" rel="noopener" href="#"><i class="bi bi-whatsapp"></i>WhatsApp</a></div><div class="ask-msg" style="font-size:.74rem;margin-top:8px;display:none"></div></div>';
    var note = host.querySelector('.ask-in'), wa = host.querySelector('.ask-wa'), out = host.querySelector('.ask-msg');
    function text() { var r = REASONS.filter(function (x) { return x[0] === sel; })[0], n = (note.value || '').trim(); return 'Hi ' + first + ', it\'s ' + ((CS() && CS().name) || 'your student') + '. Could you please ' + r[2] + '?' + (n ? ' ' + n : '') + ' Thank you! 🚗'; }
    function upd() {
      var ph = String((IN() && IN().phone) || '').replace(/[^\d+]/g, ''); if (!ph) { wa.style.display = 'none'; return; }
      ph = ph.charAt(0) === '+' ? ph.slice(1) : (ph.indexOf('44') === 0 ? ph : '44' + ph.replace(/^0/, '')); wa.style.display = 'flex'; wa.href = 'https://wa.me/' + ph + '?text=' + encodeURIComponent(text());
    }
    host.addEventListener('click', function (e) { var c = e.target.closest('.ask-chip'); if (!c) return; sel = c.getAttribute('data-r'); [].forEach.call(host.querySelectorAll('.ask-chip'), function (x) { x.classList.toggle('on', x === c); }); upd(); });
    note.addEventListener('input', upd); upd();
    host.querySelector('.ask-send').onclick = async function () {
      var b = this; if (b.disabled) return; var iid = CS() && CS().instructor_id;
      if (!iid) { showToast('You need an instructor linked to your account.'); return; }
      b.disabled = true;
      try {
        var t = text(), r = await sb.from('student_messages').insert([{ student_account_id: CS().id, instructor_id: iid, sender: 'student', message: '🔔 ' + t, is_read: false, sent_at: new Date().toISOString() }]);
        if (r && r.error) throw r.error;
        try { pushToInstructor(iid, '🔔 ' + ((CS() && CS().name) || 'Student'), t, '/dashboard.html', { tag: 'dsq-ask-' + sel, tab: 'students' }); } catch (e) { }
        ding(); out.style.display = 'block'; out.style.color = '#4ade80'; out.textContent = '✅ Sent to ' + first + '. You can also use WhatsApp.'; note.value = ''; upd();
      } catch (e) { out.style.display = 'block'; out.style.color = '#f87171'; out.textContent = 'Could not send just now. Please use the WhatsApp button.'; }
      b.disabled = false;
    };
  };

  /* ---------- optional email invite: "add your email for a chance to win a £35 voucher" (students with no email on file) ---------- */
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  window.dsqEmailPrompt = function (host) {
    css(); host = host || document.getElementById('homeEmailCard'); var c = CS(); if (!host || !c || !c.id) return;
    if (c.email && String(c.email).trim()) { host.innerHTML = ''; return; }
    var hideKey = 'dsq_email_prompt_hide_' + c.id, until = +(LS.get(hideKey) || 0); if (Date.now() < until) { host.innerHTML = ''; return; }
    host.innerHTML = '<div class="tk-card em-card"><button type="button" class="em-x" aria-label="Not now">&times;</button><div class="tk-h">🎁 Win a £35 voucher</div>' +
      '<div class="tk-sub">Add your email for a chance to win a <b>£35 lesson voucher</b>. This is <b>optional</b>: you can skip it and everything works the same.</div>' +
      '<input class="ask-in" id="emIn" type="email" inputmode="email" autocomplete="email" placeholder="your@email.com" style="margin-top:0">' +
      '<label class="em-ck"><input type="checkbox" id="emOpt"><span>Yes, enter me into the <b>£35 voucher draw</b> and send me occasional DriveSQ news. I can unsubscribe at any time. <a href="/free-hour-draw.html" target="_blank" rel="noopener">Draw details</a> · <a href="/privacy.html" target="_blank" rel="noopener">Privacy</a></span></label>' +
      '<div class="ask-acts"><button type="button" class="ask-send" id="emGo" disabled>Enter</button><button type="button" class="tk-btn" id="emSkip">Not now</button></div><div id="emMsg" style="font-size:.76rem;margin-top:8px;display:none"></div></div>';
    if (!document.getElementById('dsqEmCss')) { var st = document.createElement('style'); st.id = 'dsqEmCss'; st.textContent = '.em-card{position:relative;background:linear-gradient(135deg,rgba(245,197,24,.14),rgba(209,10,17,.08));border-color:rgba(245,197,24,.4)}.em-x{position:absolute;top:8px;right:10px;background:none;border:0;color:var(--txt2);font-size:1.4rem;cursor:pointer;line-height:1}.em-ck{display:flex;gap:9px;align-items:flex-start;font-size:.74rem;color:var(--txt2);line-height:1.45;margin-top:10px;cursor:pointer}.em-ck input{margin-top:2px;width:18px;height:18px;flex:0 0 auto;accent-color:#d10a11}.em-ck a{color:var(--gold)}.em-win{animation:tkIn .5s cubic-bezier(.2,1.4,.4,1) both;text-align:center;padding:6px 0}.em-win b{display:block;font-family:Oswald,sans-serif;font-size:1.15rem;margin:4px 0}'; document.head.appendChild(st); }
    var inp = host.querySelector('#emIn'), opt = host.querySelector('#emOpt'), go = host.querySelector('#emGo'), msg = host.querySelector('#emMsg');
    function upd() { var ok = EMAIL_RE.test(inp.value.trim()); go.disabled = !ok; go.textContent = opt.checked ? '🎁 Enter the draw' : 'Just save my email'; }
    inp.addEventListener('input', upd); opt.addEventListener('change', upd); upd();
    function hide(days) { LS.set(hideKey, String(Date.now() + days * 864e5)); host.innerHTML = ''; }
    host.querySelector('#emSkip').onclick = function () { hide(14); }; host.querySelector('.em-x').onclick = function () { hide(14); };
    go.onclick = async function () {
      if (go.disabled) return; go.disabled = true; var em = inp.value.trim(), wants = !!opt.checked;
      function err(t) { msg.style.display = 'block'; msg.style.color = '#f87171'; msg.textContent = t; go.disabled = false; }
      try {
        var r = await sb.rpc('dsq_student_add_email', { p_student: c.id, p_email: em, p_opt_in: wants });
        if (r && r.error) throw r.error;
        var d = r && r.data; if (typeof d === 'string') { try { d = JSON.parse(d); } catch (e) { } }
        if (d && d.ok === false) { if (d.error === 'already_has_email') { hide(3650); return; } err(d.error === 'invalid_email' ? 'That email does not look right. Please check it.' : 'Could not save just now. Please try again.'); return; }
        try { currentStudent.email = em; localStorage.setItem('dsq_student', JSON.stringify(currentStudent)); sessionStorage.setItem('dsq_student', JSON.stringify(currentStudent)); } catch (e) { }
        ding();
        host.innerHTML = '<div class="tk-card em-card"><div class="em-win"><div style="font-size:2rem">' + (wants ? '🎉' : '✅') + '</div><b>' + (wants ? 'You are in the draw!' : 'Email saved') + '</b><div class="tk-sub" style="margin:0">' + (wants ? 'Good luck! If you win, we will email you your £35 voucher.' : 'Thank you. You can enter the draw any time from your profile.') + '</div></div></div>';
        setTimeout(function () { host.innerHTML = ''; }, 5000);
      } catch (e) { err('Could not save just now. Please try again later.'); }
    };
  };

  /* ---------- "your lessons are not in the app yet": nudge the instructor to use the DriveSQ app ---------- */
  window.dsqNoLessonNudge = function (host) {
    css(); host = host || document.getElementById('homeNoLessonNudge'); var c = CS(); if (!host || !c || !c.id) return;
    var today = new Date().toISOString().slice(0, 10), lessons = [];
    try { lessons = (typeof studentLessons !== 'undefined' ? studentLessons : []) || []; } catch (e) { }
    if (lessons.some(function (l) { return l && l.lesson_date >= today; }) || !c.instructor_id) { host.innerHTML = ''; return; }
    var key = 'dsq_nolesson_nudge_' + c.id, last = +(LS.get(key) || 0), sentRecently = Date.now() - last < 3 * 864e5;
    var first = ((IN() && IN().full_name) || 'your instructor').split(' ')[0];
    var text = 'Hi ' + first + ', it\'s ' + (c.name || 'your student') + '. I can\'t see my next lesson in the DriveSQ app yet. Could you please add my lessons and bookings there, so I can confirm them and get reminders? Thank you! 🚗';
    var ph = String((IN() && IN().phone) || '').replace(/[^\d+]/g, ''); if (ph) ph = ph.charAt(0) === '+' ? ph.slice(1) : (ph.indexOf('44') === 0 ? ph : '44' + ph.replace(/^0/, ''));
    host.innerHTML = '<div class="tk-card" style="border-color:rgba(96,165,250,.4);background:linear-gradient(135deg,rgba(96,165,250,.12),rgba(96,165,250,.04))"><div class="tk-h">📲 Your lessons are not in the app yet</div><div class="tk-sub">Ask <b>' + E(first) + '</b> to add your lessons and bookings in the DriveSQ app. Then you can confirm each lesson in one tap, get reminders and request changes.</div>' +
      '<div class="ask-acts"><button type="button" class="ask-send" id="nlSend"' + (sentRecently ? ' disabled' : '') + '>' + (sentRecently ? '✅ Reminder sent' : '🔔 Remind ' + E(first)) + '</button>' + (ph ? '<a class="ask-wa" target="_blank" rel="noopener" href="https://wa.me/' + ph + '?text=' + encodeURIComponent(text) + '"><i class="bi bi-whatsapp"></i>WhatsApp</a>' : '') + '</div></div>';
    var b = host.querySelector('#nlSend');
    if (b) b.onclick = async function () {
      if (b.disabled) return; b.disabled = true;
      try {
        var r = await sb.from('student_messages').insert([{ student_account_id: c.id, instructor_id: c.instructor_id, sender: 'student', message: '🔔 ' + text, is_read: false, sent_at: new Date().toISOString() }]);
        if (r && r.error) throw r.error;
        try { pushToInstructor(c.instructor_id, '📲 ' + (c.name || 'Student') + ' is waiting for their lessons', text, '/dashboard.html', { tag: 'dsq-nolesson-' + c.id, tab: 'cal' }); } catch (e) { }
        LS.set(key, String(Date.now())); ding(); b.textContent = '✅ Reminder sent'; try { showToast('Reminder sent to ' + first + ' ✓', 'success'); } catch (e) { }
      } catch (e) { b.disabled = false; try { showToast('Could not send just now. Please use WhatsApp.'); } catch (x) { } }
    };
  };
})();
