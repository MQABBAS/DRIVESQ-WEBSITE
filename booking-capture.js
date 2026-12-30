/**
 * DriveSQ Booking Capture (v2)
 * Every booking form on the site goes to three places at once:
 *   1. Admin → Website Bookings (Supabase waiting_list, tagged [WEB], same note layout as the homepage
 *      so Find & Assign picks up postcode, gearbox and email automatically)
 *   2. Email (Formspree)
 *   3. An instant push notification to the admin's phone
 * Handles the "Book a Lesson" form on the area pages (#dsqInlineBookForm) and any Formspree form.
 */
(function () {
  if (window.__dsqBookingCapture) return;
  window.__dsqBookingCapture = true;

  var SB_URL = 'https://vwvbfqrlumvoabzkjxoa.supabase.co';
  var SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ3dmJmcXJsdW12b2FiemtqeG9hIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODExNzQ4MzgsImV4cCI6MjA5Njc1MDgzOH0.c5UNle-sh1DYuyqaNYvG9r9ru74EMP89uhdteQu2qho';
  var FORMSPREE = 'https://formspree.io/f/xvgjdapp';
  window.__dsqSb = { u: SB_URL, k: SB_KEY };   // for the WhatsApp ad-reference code further down

  /* ---------- instructor preference (female only / female preferred) ----------
     Remembered for the visit. Set by the "Instructor preference" box in any booking form, by landing on a female-instructor page, or by clicking a link to one.
     Every booking saved to Website Bookings from ANY form on the site then carries the line auto-assign reads:
       👩 FEMALE INSTRUCTOR REQUESTED   (female only)      👩 FEMALE PREFERRED REQUESTED   (female preferred)
     A form that already writes its own line (the female-instructor booking form) is left alone. */
  var PREF_KEY = 'dsq_instr_pref';
  function getPref() { try { return sessionStorage.getItem(PREF_KEY) || ''; } catch (e) { return ''; } }
  function setPref(v) { try { if (v) sessionStorage.setItem(PREF_KEY, v); else sessionStorage.removeItem(PREF_KEY); } catch (e) {} syncPref(); }
  function syncPref() { Array.prototype.forEach.call(document.querySelectorAll('select.dsq-pref-sel'), function (el) { el.value = getPref() || 'none'; }); }
  if (/female-driving-instructor/i.test(location.pathname) && !getPref()) setPref('prefer');
  document.addEventListener('click', function (e) { var a = e.target && e.target.closest && e.target.closest('a[href*="female-driving-instructor"]'); if (a && !getPref()) setPref('prefer'); }, true);
  document.addEventListener('click', function (e) { var bt = e.target && e.target.closest && e.target.closest('[data-note]'); if (bt && /female instructor/i.test(bt.getAttribute('data-note') || '') && !getPref()) setPref('prefer'); }, true);   // the homepage quick chip "Female instructor preferred"
  (function wrapFetch() {
    var orig = window.fetch; if (typeof orig !== 'function' || orig.__dsqPref) return;
    var w = function (u, o) {
      try {
        var url = String((u && u.url) || u || '');
        if (/\/rest\/v1\/waiting_list/.test(url) && o && /^post$/i.test(o.method || '') && typeof o.body === 'string') {
          var pref = getPref();
          if (pref === 'prefer' || pref === 'require') {
            var b = JSON.parse(o.body), line = pref === 'require' ? '👩 FEMALE INSTRUCTOR REQUESTED' : '👩 FEMALE PREFERRED REQUESTED', fix = function (r) { if (r && typeof r.notes === 'string' && !/FEMALE (INSTRUCTOR REQUESTED|PREFERRED)/i.test(r.notes)) r.notes = r.notes + '\n' + line; };
            Array.isArray(b) ? b.forEach(fix) : fix(b); o = Object.assign({}, o, { body: JSON.stringify(b) });
          }
        }
      } catch (e) { /* never block a booking */ }
      return orig.call(this, u, o);
    };
    w.__dsqPref = true; window.fetch = w;
  })();
  function prefBox(form, before) {
    if (form.querySelector('.dsq-pref')) return;
    var d = document.createElement('div'); d.className = 'dsq-pref'; d.style.cssText = 'margin:2px 0 8px;width:100%;font-size:.78rem';
    d.innerHTML = '<label style="display:block;margin-bottom:3px;opacity:.85">Instructor preference</label><select class="dsq-pref-sel form-select" style="width:100%;padding:8px;border-radius:8px" aria-label="Instructor preference"><option value="none">No preference</option><option value="prefer">Female instructor preferred</option><option value="require">Female instructor only</option></select>';
    var sel = d.querySelector('select'); sel.value = getPref() || 'none'; sel.addEventListener('change', function () { setPref(sel.value === 'none' ? 'none' : sel.value); });
    before.parentNode.insertBefore(d, before);
  }
  var ADMIN_ID = '00000000-0000-0000-0000-000000000001';
  var WA = '447352932003';

  function clean(v) { return String(v == null ? '' : v).trim(); }
  function fullPostcode(v) {
    var c = clean(v).toUpperCase().replace(/[^A-Z0-9]/g, '');
    return /^[A-Z]{1,2}[0-9][A-Z0-9]?[0-9][A-Z]{2}$/.test(c) ? c.slice(0, -3) + ' ' + c.slice(-3) : '';
  }
  function phoneOk(v) { var d = clean(v).replace(/\D/g, ''); if (d.indexOf('44') === 0) d = '0' + d.slice(2); return /^0\d{9,10}$/.test(d); }
  function emailOk(v) { v = clean(v); return !v || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }
  function nameOk(v) { return /[A-Za-z\u00C0-\u024F].*[A-Za-z\u00C0-\u024F]/.test(clean(v)); }
  /* inline error under a form; focuses the field at fault */
  function formError(form, html, field) {
    var old = form.querySelector('.dsq-form-err'); if (old) old.remove();
    var d = document.createElement('div'); d.className = 'dsq-form-err'; d.setAttribute('role', 'alert');
    d.style.cssText = 'color:#fca5a5;background:rgba(248,113,113,.08);border:1px solid rgba(248,113,113,.35);border-radius:8px;padding:10px 13px;font-size:.85rem;margin-top:8px';
    d.innerHTML = html; form.appendChild(d);
    if (field && field.focus) { try { field.focus(); } catch (e) {} }
    setTimeout(function () { if (d.parentNode) d.remove(); }, 9000);
  }
  function gearbox(service, extra) { var t = service + ' ' + (extra || ''); return /auto/i.test(t) ? 'Automatic' : /manual/i.test(t) ? 'Manual' : /offer|theory/i.test(service || '') ? 'Not stated — ask' : 'Manual'; }
  function pageLabel() {
    var h1 = document.querySelector('h1');
    var main = h1 && h1.querySelector('.dsqx-pft');
    var t = (main ? main.textContent : h1 ? h1.textContent : document.title || '').replace(/\s+/g, ' ').trim();
    return t.slice(0, 80);
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* 1. Admin → Website Bookings. Full record first; if a column is refused, retry without it. */
  /* instructor-recruitment pages: anything sent from them is a job enquiry, never a learner booking (it must not reach the waiting list / auto-assign) */
  var RECRUIT = /^\/(join-driving-instructor|become-(a-)?driving-instructor|driving-instructor-(jobs|training)|driving-school-franchise|independent-vs-franchise|adi-vs-pdi|adi-part-3|instructor-franchise)/i.test(location.pathname);
  function saveToAdmin(d) {
    if (RECRUIT) return fetch('https://vwvbfqrlumvoabzkjxoa.supabase.co/functions/v1/whatsapp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'adi_enquiry', name: d.name || '', phone: d.phone || '', email: d.email || '', stage: 'Sent through a website form', postcode: d.postcode || '', message: String(d.notes || '').slice(0, 500), consent: true, source: 'join-page:' + location.pathname.slice(1, 60) }) }).then(function (r) { return r.ok; }, function () { return false; });
    var notes = [
      '[WEB] ' + (d.formName || 'Booking form') + ' — ' + d.page,
      d.ref ? 'Ref: ' + d.ref : '',
      'Page: ' + location.pathname,
      d.service ? 'Package: ' + d.service : '',
      'Gearbox: ' + d.gearbox,
      d.postcode ? 'Postcode: ' + d.postcode : '',
      d.email ? 'Email: ' + d.email : '',
      d.start ? 'Start: ' + d.start : '',
      d.experience ? 'Experience: ' + d.experience : '',
      d.testDate ? 'Test date: ' + d.testDate : '',
      d.times ? 'Availability: ' + d.times : '',
      d.pickup ? 'Pick-up: ' + d.pickup : '',
      d.notes ? 'Notes: ' + d.notes : ''
    ].filter(Boolean).join('\n');
    var full = { student_name: d.name || null, student_phone: d.phone || null, postcode: d.postcode || null, lesson_type: /^(Manual|Automatic)$/.test(d.gearbox) ? d.gearbox : null, notes: notes, status: 'waiting', created_at: new Date().toISOString() };
    var base = { student_name: full.student_name, student_phone: full.student_phone, notes: notes, status: 'waiting' };
    var tries = [full,
      Object.assign({}, base, { postcode: full.postcode, lesson_type: full.lesson_type }),
      Object.assign({}, base, { postcode: full.postcode }),
      base];
    var H = { 'Content-Type': 'application/json', apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, Prefer: 'return=minimal' };
    return (function attempt(k) {
      return fetch(SB_URL + '/rest/v1/waiting_list', { method: 'POST', headers: H, body: JSON.stringify(tries[k]) }).then(function (r) {
        if (r.ok) return true;
        if (k + 1 < tries.length && r.status >= 400 && r.status < 500 && r.status !== 401 && r.status !== 403) return attempt(k + 1);
        throw new Error('admin save ' + r.status);
      });
    })(0);
  }

  /* 2. Email */
  function sendEmail(d, fd) {
    if (!fd) {
      fd = new FormData();
      [['name', d.name], ['phone', d.phone], ['email', d.email], ['postcode', d.postcode], ['service', d.service], ['gearbox', d.gearbox], ['ref', d.ref], ['start', d.start], ['experience', d.experience], ['test_date', d.testDate], ['availability', d.times], ['pick_up', d.pickup], ['notes', d.notes]].forEach(function (x) { if (x[1]) fd.append(x[0], x[1]); });
    }
    fd.append('_subject', 'New booking' + (d.ref ? ' ' + d.ref : '') + ' — ' + (d.name || 'website') + ' (' + d.page + ')');
    fd.append('source', 'drivesq.co.uk' + location.pathname);
    return fetch(d.action || FORMSPREE, { method: 'POST', body: fd, headers: { Accept: 'application/json' } }).then(function (r) { if (!r.ok) throw new Error('email ' + r.status); return true; });
  }

  /* 3. Instant push to the admin's phone */
  function notifyAdmin(d) {
    try {
      return fetch(SB_URL + '/functions/v1/send-push', {
        method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + SB_KEY },
        body: JSON.stringify({ instructor_id: ADMIN_ID, title: '📅 New website booking', body: (d.name || 'New learner') + ' · ' + (d.postcode || '') + ' · ' + (d.service || 'Lessons') + ' (' + d.gearbox + ')' + (d.start ? ' · start ' + d.start : '') + (d.experience ? ' · ' + d.experience : '') + (d.testDate ? ' · test ' + d.testDate : ''), url: '/admin.html', tag: 'drivesq-admin-' + Date.now() })
      }).catch(function () {});
    } catch (e) { return Promise.resolve(); }
  }

  /* ---------- small sound + vibration cues (booking forms). Off if the visitor prefers reduced motion or sets localStorage dsq_fx_off=1.
     Vibration works on most Android phones (iPhones ignore it); sound is a short soft tone and only plays after a tap/click. ---------- */
  var FX = (function () {
    var ctx = null;
    function off() { try { return localStorage.getItem('dsq_fx_off') === '1' || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
    function vib(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
    function tones(list) {
      try {
        var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        ctx = ctx || new AC(); if (ctx.state === 'suspended') ctx.resume();
        var t = ctx.currentTime;
        var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200; lp.connect(ctx.destination);
        list.forEach(function (n) {
          [[1, 1], [2, 0.28], [3, 0.1]].forEach(function (pt) {   // soft bell: fundamental + quiet overtones
            var o = ctx.createOscillator(), g = ctx.createGain(), v = (n.v || 0.12) * pt[1];
            o.type = n.type || 'sine'; o.frequency.value = n.f * pt[0];
            g.gain.setValueAtTime(0.0001, t + n.at); g.gain.exponentialRampToValueAtTime(v, t + n.at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + n.at + n.d * (pt[0] === 1 ? 1.6 : 1));
            o.connect(g); g.connect(lp); o.start(t + n.at); o.stop(t + n.at + n.d * 1.6 + 0.03);
          });
        });
      } catch (e) {}
    }
    function isOff() { try { return localStorage.getItem('dsq_fx_off') === '1'; } catch (e) { return false; } }
    function setOff(v) { try { localStorage.setItem('dsq_fx_off', v ? '1' : '0'); } catch (e) {} }
    return {
      isOff: isOff, setOff: setOff,
      tick: function () { if (off()) return; vib(10); tones([{ f: 660, at: 0, d: 0.06, v: 0.06 }]); },                                   // sending…
      success: function () { if (off()) return; vib([40, 60, 40, 60, 120]); tones([{ f: 523, at: 0, d: 0.14 }, { f: 659, at: 0.11, d: 0.14 }, { f: 784, at: 0.22, d: 0.18 }, { f: 1047, at: 0.34, d: 0.3, v: 0.1 }]); },   // booked ✔ (C-E-G)
      error: function () { if (off()) return; vib([120, 70, 120]); tones([{ f: 220, at: 0, d: 0.2, type: 'triangle', v: 0.1 }, { f: 185, at: 0.16, d: 0.28, type: 'triangle', v: 0.1 }]); }   // didn't go through
    };
  })();

  /* 4. PullAway (pilot). A copy of each learner booking goes to the school's PullAway
        account, where it waits in Enquiries → To check. Job enquiries from the instructor
        pages are not sent. Leave PULLAWAY_CONNECTION empty to switch it off. */
  var PULLAWAY_CONNECTION = '11a25fb7-d124-4160-82a5-c0295517eadb';
  if (PULLAWAY_CONNECTION && !RECRUIT) {
    var pa = document.createElement('script');
    pa.src = 'https://app.pullaway.co.uk/connect.js';
    pa.async = true;
    pa.setAttribute('data-connection', PULLAWAY_CONNECTION);
    pa.setAttribute('data-auto', 'off');   // this file sends each checked booking itself, below
    document.head.appendChild(pa);
  }
  function sendToPullAway(d) {
    try {
      if (!PULLAWAY_CONNECTION || RECRUIT || !window.PullAway) return;
      window.PullAway.send({
        name: d.name || '', phone: d.phone || '', email: d.email || '', postcode: d.postcode || '',
        gearbox: /^(Manual|Automatic)$/.test(d.gearbox) ? d.gearbox : '',
        package: d.service || '', start: d.start || '', experience: d.experience || '',
        test_date: d.testDate || '', times: d.times || '', pick_up: d.pickup || '',
        notes: d.notes || '', form: d.formName || 'Booking form', ref: d.ref || '',
        instructor_preference: getPref() === 'require' ? 'Female instructor only' : getPref() === 'prefer' ? 'Female instructor preferred' : ''
      });
    } catch (e) { /* never block a booking */ }
  }

  function send(d, fd) {
    FX.tick();
    sendToPullAway(d);
    return Promise.allSettled([saveToAdmin(d), sendEmail(d, fd)]).then(function (res) {
      var ok = res.some(function (x) { return x.status === 'fulfilled'; });
      if (res[0].status !== 'fulfilled') console.warn('[DriveSQ] booking → admin failed', res[0].reason);
      if (res[1].status !== 'fulfilled') console.warn('[DriveSQ] booking → email failed', res[1].reason);
      if (ok) {
        notifyAdmin(d);
        try { if (window.gtag) gtag('event', 'generate_lead', { method: d.formName || 'booking_form', page: location.pathname }); } catch (e) {}
      }
      if (ok) FX.success(); else FX.error();
      return ok;
    });
  }

  function waLink(d) {
    var msg = "Hi DriveSQ! I'd like to book lessons." + (d.ref ? '\nRef: ' + d.ref : '') + (d.name ? '\nName: ' + d.name : '') + (d.postcode ? '\nPostcode: ' + d.postcode : '') + (d.service ? '\nLessons: ' + d.service : '') + (window.DSQAdRefLine ? window.DSQAdRefLine() : '');
    return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(msg);
  }

  /* ---------- draft autosave (this browser only; cleared after sending) ---------- */
  var DRAFT = 'dsq_book_draft_v1', DKEYS = ['name', 'phone', 'postcode', 'email', 'service', 'notes', 'experience', 'start', 'test_date'];
  function saveDraft(f) {
    try {
      var o = { t: Date.now() };
      DKEYS.forEach(function (k) { var el = f.querySelector('[name="' + k + '"]'); if (el && el.value) o[k] = el.value; });
      o.times = Array.prototype.map.call(f.querySelectorAll('[name="times"]:checked'), function (x) { return x.value; });
      localStorage.setItem(DRAFT, JSON.stringify(o));
    } catch (e) {}
  }
  function restoreDraft(f) {
    try {
      var o = JSON.parse(localStorage.getItem(DRAFT) || 'null');
      if (!o || Date.now() - o.t > 14 * 864e5) return;
      var any = false;
      DKEYS.forEach(function (k) { var el = f.querySelector('[name="' + k + '"]'); if (el && !el.value && o[k]) { el.value = o[k]; any = true; } });
      (o.times || []).forEach(function (v) { var c = f.querySelector('[name="times"][value="' + v + '"]'); if (c) c.checked = true; });
      if (any) { var pc = f.querySelector('[name="postcode"]'); if (pc && pc.value) pc.dispatchEvent(new Event('input', { bubbles: true })); }
    } catch (e) {}
  }
  function clearDraft() { try { localStorage.removeItem(DRAFT); } catch (e) {} }

  /* ---------- floating "Book a lesson" button on phones (hidden while the form is on screen) ---------- */
  function stickyBook() {
    var form0 = document.querySelector('#dsqInlineBookForm');
    var f = (form0 && (form0.closest('[data-dsq-bc]') || form0.closest('#booking'))) || form0;
    if (!f || document.getElementById('dsqStickyBook') || !window.IntersectionObserver) return;
    var b = document.createElement('a');
    b.id = 'dsqStickyBook'; b.href = '#'; b.setAttribute('aria-label', 'Book a driving lesson');
    b.innerHTML = '📅 Book a lesson';
    b.style.cssText = 'position:fixed;left:12px;bottom:16px;z-index:900;background:#D10A11;color:#fff;font-weight:700;font-size:.92rem;border-radius:999px;padding:12px 18px;box-shadow:0 10px 28px rgba(0,0,0,.35);text-decoration:none;transition:opacity .25s,transform .25s;opacity:0;transform:translateY(20px);pointer-events:none';
    b.addEventListener('click', function (e) { e.preventDefault(); if (window.DSQBookCard) DSQBookCard.tab('quick'); f.scrollIntoView({ behavior: 'smooth', block: 'start' }); var n = window.DSQBookCard ? null : f.querySelector('[name="name"]'); setTimeout(function () { if (n && !n.value) try { n.focus({ preventScroll: true }); } catch (x) {} }, 700); });
    document.body.appendChild(b);
    var formOn = false, scrolled = false;
    function upd() { var show = window.innerWidth < 768 && scrolled && !formOn; b.style.opacity = show ? '1' : '0'; b.style.transform = show ? 'none' : 'translateY(20px)'; b.style.pointerEvents = show ? 'auto' : 'none'; }
    new IntersectionObserver(function (es) { formOn = es[0].isIntersecting; upd(); }, { threshold: 0.05 }).observe(f);
    window.addEventListener('scroll', function () { var s2 = window.scrollY > 500; if (s2 !== scrolled) { scrolled = s2; upd(); } }, { passive: true });
    window.addEventListener('resize', upd);
  }

  /* ---------- the area pages' "Book a Lesson" form ---------- */
  function inlineForm(f) {
    if (f.dataset.dsqAttached) return;
    f.dataset.dsqAttached = '1';
    var btn = f.querySelector('[type=submit]'), msg = f.querySelector('#dsqInlineBookMsg') || f.appendChild(document.createElement('div'));
    if (btn) prefBox(f, btn);
    if (btn && !f.querySelector('.dsq-terms-note')) { var tn = document.createElement('div'); tn.className = 'dsq-terms-note'; tn.style.cssText = 'font-size:.72rem;line-height:1.5;opacity:.8;margin:2px 0 8px'; tn.innerHTML = 'By sending this you agree to our <a href="/terms.html" target="_blank" rel="noopener">Terms &amp; Conditions</a>. Free cancellation more than 24 hours before a lesson; with less notice we charge £35 per hour booked for the time reserved. Paying the DriveSQ business account is our responsibility; paying an instructor directly is not.'; btn.parentNode.insertBefore(tn, btn); }
    var label = btn ? btn.innerHTML : '';
    var exp = f.querySelector('[name="experience"]'), tdl = f.querySelector('.dsq-bk-test');
    var syncTest = function () { if (exp && tdl) tdl.style.display = exp.value === 'Test already booked' ? 'block' : 'none'; };
    if (exp) { exp.addEventListener('change', syncTest); syncTest(); }
    restoreDraft(f); syncTest();
    f.addEventListener('input', function () { saveDraft(f); });
    f.addEventListener('change', function () { saveDraft(f); });
    var say = function (html, good) {
      msg.innerHTML = '<div role="' + (good ? 'status' : 'alert') + '" style="font-size:.85rem;margin-top:8px;border-radius:8px;padding:10px 13px;' +
        (good ? 'color:#4ade80;background:rgba(74,222,128,.08);border:1px solid rgba(74,222,128,.25)' : 'color:#fca5a5;background:rgba(248,113,113,.08);border:1px solid rgba(248,113,113,.3)') + '">' + html + '</div>';
    };
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var val = function (n) { var el = f.querySelector('[name="' + n + '"]'); return el ? clean(el.value) : ''; };
      var d = { formName: 'Book a Lesson form', page: pageLabel(), name: val('name'), phone: val('phone'), email: val('email'), service: val('service'), notes: val('notes') };
      d.experience = val('experience');
      d.start = val('start');
      d.ref = 'DSQ-' + Date.now().toString(36).slice(-5).toUpperCase();
      d.testDate = d.experience === 'Test already booked' ? val('test_date') : '';
      if (d.testDate) { var td = new Date(d.testDate + 'T12:00:00'); if (!isNaN(td)) d.testDate = td.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }); }
      d.times = Array.prototype.map.call(f.querySelectorAll('[name="times"]:checked'), function (x) { return x.value; }).join(', ');
      var pu = f.querySelector('[name="pickup_diff"]'); d.pickup = pu && pu.checked ? 'Not home — school, college or work (ask)' : '';
      var pcRaw = val('postcode');
      d.postcode = fullPostcode(pcRaw); d.gearbox = gearbox(d.service);
      if (!d.name || !d.phone || !pcRaw || !d.service) { say('Please fill in your name, phone number, postcode and lesson type.'); return; }
      if (!nameOk(d.name)) { say('Please enter your name.'); return; }
      if (!d.email) { say('Please enter your email — we send your booking confirmation there.'); var emI = f.querySelector('[name="email"]'); if (emI) emI.focus(); return; }
      if (!emailOk(d.email)) { say("That email doesn't look right — please check it."); return; }
      if (!phoneOk(d.phone)) { say("That phone number doesn't look right — please check it."); return; }
      if (!d.postcode) { say('Please enter your full postcode, e.g. M19 2AB.'); return; }
      if (btn) { btn.disabled = true; btn.innerHTML = '<i class="bi bi-hourglass-split"></i> Sending…'; }
      msg.innerHTML = '';
      send(d).then(function (ok) {
        if (btn) { btn.disabled = false; btn.innerHTML = label; }
        if (ok) {
          f.reset(); syncTest(); clearDraft(f);
          say("<strong style=\"font-size:1.02rem\">✅ Booking request sent — your reference is " + esc(d.ref) + "</strong><br>The DriveSQ team will call or text you on " + esc(d.phone) + " shortly to match you with an instructor" + (d.postcode ? " near " + esc(d.postcode) : "") + "." +
            "<div style=\"display:flex;flex-wrap:wrap;gap:8px;margin-top:10px\"><a href=\"" + waLink(d) + "\" target=\"_blank\" rel=\"noopener\" style=\"background:#25D366;color:#06260f;border-radius:8px;padding:8px 12px;font-weight:700;text-decoration:none\">WhatsApp us your reference</a>" +
            "<a href=\"/student.html\" style=\"border:1px solid rgba(74,222,128,.5);color:#4ade80;border-radius:8px;padding:8px 12px;font-weight:700;text-decoration:none\">Explore the free Student Portal</a></div>" + appCard(), true);
          try { if (window.gtag) gtag('event', 'booking_ref', { ref: d.ref }); } catch (e) {}
        } else {
          say("Sorry — we couldn't send that just now. Please <a href=\"" + waLink(d) + "\" target=\"_blank\" rel=\"noopener\" style=\"color:#fca5a5;font-weight:700\">WhatsApp us</a> or call <a href=\"tel:+447352932003\" style=\"color:#fca5a5;font-weight:700\">07352 932003</a>.");
        }
      });
    });
  }

  /* ---------- any Formspree form ---------- */
  /* every learner booking form on the page carries the terms line (once), including forms handled by other scripts */
  function termsNotes() {
    Array.prototype.forEach.call(document.querySelectorAll('form'), function (f) {
      if (f.querySelector('.dsq-terms-note') || /join/i.test(f.id || '') || f.querySelector('[name="areas"]') || !f.querySelector('[name="phone"],[name="tel"]')) return;
      var b = f.querySelector('[type=submit]'); if (!b) return;
      prefBox(f, b);
      var tn = document.createElement('div'); tn.className = 'dsq-terms-note'; tn.style.cssText = 'font-size:.72rem;line-height:1.5;opacity:.8;margin:2px 0 8px;width:100%'; tn.innerHTML = 'By sending this you agree to our <a href="/terms.html" target="_blank" rel="noopener">Terms &amp; Conditions</a>. Free cancellation more than 24 hours before a lesson; with less notice we charge £35 per hour booked for the time reserved. Paying the DriveSQ business account is our responsibility; paying an instructor directly is not.'; b.parentNode.insertBefore(tn, b);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(termsNotes, 400); }); else setTimeout(termsNotes, 400);
  setTimeout(termsNotes, 3000);

  function formspreeForm(form) {
    if (form.dataset.dsqAttached) return;
    // instructor job applications aren't learner bookings — leave them to Formspree (email) only
    if (/join/i.test(form.id || '') || form.querySelector('[name="areas"]')) return;
    form.dataset.dsqAttached = '1';
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = form.querySelector('[type=submit]'), orig = btn ? btn.innerHTML : '';
      var fd = new FormData(form), g = function (k) { return clean(fd.get(k)); };
      var d = { formName: 'Website booking form', page: pageLabel(), action: form.action, name: g('name'), phone: g('phone') || g('tel'), email: g('email'), service: g('service') || g('lesson_type') || g('package'), notes: g('notes') || g('message') };
      d.postcode = fullPostcode(g('postcode')) || g('postcode').toUpperCase(); d.gearbox = gearbox(d.service, g('gearbox') + ' ' + g('transmission'));
      var F = function (n) { return form.querySelector('[name="' + n + '"]'); };
      if (fd.get('_gotcha')) return;   // spam bot filled the hidden trap field
      var phoneEl = F('phone') || F('tel'), pcEl = F('postcode'), emEl = F('email'), svcEl = F('service') || F('lesson_type') || F('package');
      if (!nameOk(d.name)) return formError(form, 'Please enter your name.', F('name'));
      if (phoneEl && !phoneOk(d.phone)) return formError(form, d.phone ? "That phone number doesn't look right — please check it." : 'Please enter your phone number so we can contact you.', phoneEl);
      if (!phoneEl && !d.email) return formError(form, 'Please enter your email so we can reply.', emEl);
      if (emEl && !d.email) return formError(form, 'Please enter your email — we send your booking confirmation there.', emEl);   // email is required on every booking form
      if (!emailOk(d.email)) return formError(form, "That email doesn't look right — please check it.", emEl);
      if (pcEl && !fullPostcode(g('postcode'))) return formError(form, 'Please enter your <strong>full postcode</strong>, e.g. M19 2AB.', pcEl);
      if (svcEl && svcEl.required && !clean(svcEl.value)) return formError(form, 'Please choose a lesson type.', svcEl);
      var oldErr = form.querySelector('.dsq-form-err'); if (oldErr) oldErr.remove();
      if (btn) { btn.disabled = true; btn.innerHTML = '⏳ Sending…'; }
      send(d, fd).then(function (ok) {
        if (ok) {
          var div = document.createElement('div');
          div.setAttribute('role', 'status');
          div.style.cssText = 'background:#0f2e1a;border:1.5px solid #25D366;border-radius:10px;padding:18px 20px;font-family:Inter,sans-serif;font-size:.9rem;color:#4ade80;text-align:center;margin-top:8px';
          div.innerHTML = '<strong style="font-size:1.05rem">✅ Booking request received!</strong><br><span style="color:#a7f3d0;font-size:.82rem">The DriveSQ team will be in touch shortly. For a faster reply, <a href="' + waLink(d) + '" target="_blank" rel="noopener" style="color:#4ade80;font-weight:700">WhatsApp us</a>.</span>';
          form.parentNode.insertBefore(div, form.nextSibling);
          div.insertAdjacentHTML('afterend', appCard());
          form.style.display = 'none';
        } else {
          if (btn) { btn.disabled = false; btn.innerHTML = orig; }
          var err = document.createElement('div');
          err.setAttribute('role', 'alert');
          err.style.cssText = 'color:#f87171;font-size:.82rem;margin-top:8px;text-align:center';
          err.innerHTML = '⚠️ Something went wrong — please <a href="' + waLink(d) + '" target="_blank" rel="noopener" style="color:#f87171;font-weight:700">WhatsApp us</a> or call 07352 932003.';
          form.appendChild(err);
          setTimeout(function () { err.remove(); }, 8000);
        }
      });
    });
  }

  /* small "Sounds on/off" switch under each booking form */
  function fxToggle(form) {
    if (!form || form.getAttribute('data-dsq-fx')) return; form.setAttribute('data-dsq-fx', '1');
    try { if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch (e) {}
    var b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-pressed', FX.isOff() ? 'false' : 'true');
    b.style.cssText = 'display:block;margin:8px auto 0;background:none;border:0;color:inherit;opacity:.65;font:inherit;font-size:.72rem;cursor:pointer;padding:4px 8px';
    var paint = function () { b.textContent = FX.isOff() ? '🔕 Sounds off — tap to turn on' : '🔔 Sounds on — tap to turn off'; b.setAttribute('aria-pressed', FX.isOff() ? 'false' : 'true'); };
    b.addEventListener('click', function () { FX.setOff(!FX.isOff()); paint(); if (!FX.isOff()) FX.tick(); });
    paint(); form.appendChild(b);
  }

  function scan(root) {
    (root.querySelectorAll ? root : document).querySelectorAll('#dsqInlineBookForm').forEach(function (f) { inlineForm(f); fxToggle(f); });
    (root.querySelectorAll ? root : document).querySelectorAll('form[action*="formspree.io"]').forEach(function (f) { formspreeForm(f); fxToggle(f); });
  }
  function init() {
    scan(document);
    if (!window.__dsqAppbar && !document.querySelector('script[src*="dsq-appbar.js"]')) { var ab = document.createElement('script'); ab.src = '/dsq-appbar.js?v=20261205'; ab.async = true; document.head.appendChild(ab); }   // App Store strip at the top of every booking form
    if (!window.__dsqAssist) { var as = document.createElement('script'); as.src = '/dsq-assist.js?v=20261111'; as.defer = true; document.head.appendChild(as); }
    if (document.querySelector('#dsqInlineBookForm') && !document.querySelector('[data-dsqx-bc]') && !window.__dsqBookCard) {
      var bc = document.createElement('script'); bc.src = '/dsq-bookcard.js?v=20261201'; bc.defer = true; bc.onload = function () { stickyBook(); }; document.head.appendChild(bc);
    } else stickyBook();
    if (window.MutationObserver) new MutationObserver(function (ms) { ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1) { if (n.matches && (n.matches('#dsqInlineBookForm') || n.matches('form[action*="formspree.io"]'))) scan(n.parentNode || document); else scan(n); } }); }); }).observe(document.body, { childList: true, subtree: true });
  }
  /* The "get the app" card shown when ANY booking finishes: the 60-second card, the inline form, and the female-instructor and university forms.
     iPhone/iPad and desktop: the App Store link. Android: there is no Android app, so the normal link to the Portal (portal.html). */
  var APP_URL = 'https://apps.apple.com/gb/app/id6840467373';
  function appCard() {
    try {
      var UA = navigator.userAgent || '', ANDROID = /Android/i.test(UA), IOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
      if (!document.getElementById('dsqBkAppCss')) {
        var st = document.createElement('style'); st.id = 'dsqBkAppCss';
        st.textContent = '.dsq-bkapp{margin:16px 0 4px;padding:16px;border-radius:16px;text-align:left;color:#f3f3f3;background:linear-gradient(135deg,#0d0d0d,#1c0b0c);border:1px solid rgba(245,197,24,.42);box-shadow:0 8px 26px rgba(0,0,0,.25);font-family:Inter,system-ui,sans-serif;line-height:1.45;box-sizing:border-box}' +
          '.dsq-bkapp *{box-sizing:border-box}.dsq-bkapp-h{display:flex;align-items:center;gap:12px;margin-bottom:12px}.dsq-bkapp-h img{width:50px;height:50px;border-radius:13px;flex:none;box-shadow:0 0 0 1px rgba(255,255,255,.14)}' +
          '.dsq-bkapp-h b{display:block;font-size:1.02rem;color:#fff;margin:0}.dsq-bkapp-h span{display:block;font-size:.78rem;color:#bdbdbd}' +
          '.dsq-bkapp ul{list-style:none;margin:0 0 14px;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:7px 14px}.dsq-bkapp li{font-size:.83rem;color:#e6e6e6;display:flex;gap:8px;align-items:flex-start;margin:0;padding:0}.dsq-bkapp li i{font-style:normal;flex:none;width:1.2em;text-align:center}' +
          '.dsq-bkapp a.go{display:flex;justify-content:center;align-items:center;gap:7px;background:#F5C518;color:#111!important;font-weight:800;border-radius:12px;padding:13px 14px;text-decoration:none;font-size:.94rem;border:0}.dsq-bkapp a.go:hover{filter:brightness(1.07)}' +
          '.dsq-bkapp .bw{display:flex;flex-direction:column;align-items:center;gap:10px}.dsq-bkapp a.bdg{display:inline-flex;align-items:center;gap:10px;background:#000;color:#fff!important;text-decoration:none;border:1px solid #a6a6a6;border-radius:12px;padding:8px 22px 8px 16px;animation:dsqBkGlow 2.4s infinite}.dsq-bkapp a.bdg svg{width:28px;height:28px;fill:#fff;flex:none}.dsq-bkapp a.bdg i{display:block;font-style:normal;line-height:1.05;text-align:left}.dsq-bkapp a.bdg small{display:block;margin:0;font-size:.62rem;color:#fff;text-align:left}.dsq-bkapp a.bdg strong{display:block;font-size:1.3rem;font-weight:600;letter-spacing:-.2px;font-family:-apple-system,"SF Pro Display","Helvetica Neue",Arial,sans-serif}.dsq-bkapp a.go.alt{background:transparent;color:#F5C518!important;border:1px solid rgba(245,197,24,.5);padding:9px 14px;font-size:.84rem}@keyframes dsqBkGlow{0%,100%{box-shadow:0 0 0 0 rgba(245,197,24,.5)}60%{box-shadow:0 0 0 12px rgba(245,197,24,0)}}.dsq-bkapp small{display:block;margin-top:9px;font-size:.72rem;color:#a8a8a8;text-align:center}@media(max-width:430px){.dsq-bkapp ul{grid-template-columns:1fr}}';
        document.head.appendChild(st);
      }
      var title = 'Download the free DriveSQ app';
      var sub = 'Confirm your lessons and start learning while you wait';
      var APPLE = '<svg viewBox="0 0 384 512" aria-hidden="true"><path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z"/></svg>';
      var badge = '<a class="bdg" href="' + APP_URL + '"' + (IOS ? '' : ' target="_blank"') + ' rel="noopener" aria-label="Download on the App Store">' + APPLE + '<i><small>Download on the</small><strong>App Store</strong></i></a>';
      var btn = ANDROID ? badge + '<a class="go alt" href="/portal.html">Android? Open the free Portal</a>' : badge;
      var note = ANDROID ? 'The App Store is for iPhone. On Android the Portal works in your browser. Log in with the phone number you booked with.' : 'Free. Log in with the phone number you booked with. No password.';
      return '<div class="dsq-bkapp" role="region" aria-label="Get the DriveSQ Portal app"><div class="dsq-bkapp-h"><img src="/icon-192.png" alt="" width="50" height="50"><div><b>' + title + '</b><span>' + sub + '</span></div></div>' +
        '<ul><li><i>✅</i>Confirm your lessons in one tap</li><li><i>📅</i>Request and book lessons</li><li><i>📚</i>Learning resources: 700+ theory questions, 14 mock tests</li><li><i>🚗</i>Practical guides: manoeuvres, routines, routes</li></ul><div class="bw">' + btn + '</div>' + '<small>' + note + '</small></div>';
    } catch (e) { return ''; }
  }
  window.DSQBooking = { send: send, fullPostcode: fullPostcode, fx: FX, appCard: appCard };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

/**
 * DriveSQ postcode coverage (v1)
 * - Every booking form: as soon as a full postcode is typed, confirm we cover it (Solihull sector + nearest
 *   test centre, or Greater Manchester) right under the postcode box.
 * - Any [data-dsq-pc-quick] element becomes a "Check & book" bar: check the postcode, then jump to the
 *   booking form with the postcode filled in.
 * - Any link with data-dsq-book-pc="B90 4AA" does the same jump.
 * Nothing is sent anywhere — the lookup uses /postcode-coverage.json in the browser.
 */
(function () {
  if (window.__dsqCover) return;
  window.__dsqCover = true;
  var WA = '447352932003', data = null;
  var GM = /^(M\d{1,2}|BL\d{1,2}|OL\d{1,2}|SK(?:[1-8]|1[0-6]|22)|WA1[45]|WN\d)$/;
  function load() { if (!data) data = fetch('/postcode-coverage.json').then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); return data; }
  function norm(v) { var c = String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return /^[A-Z]{1,2}[0-9][A-Z0-9]?[0-9][A-Z]{2}$/.test(c) ? c.slice(0, -3) + ' ' + c.slice(-3) : ''; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function mi(a, b, c, d) { var r = Math.PI / 180, x = Math.sin((c - a) * r / 2), y = Math.sin((d - b) * r / 2); return 2 * 3958.8 * Math.asin(Math.sqrt(x * x + Math.cos(a * r) * Math.cos(c * r) * y * y)); }
  function lookup(v) {
    var pc = norm(v);
    if (!pc) return Promise.resolve(null);
    var dist = pc.split(' ')[0], sec = dist + ' ' + pc.split(' ')[1].charAt(0);
    return load().then(function (D) {
      if (D && (D.sec[sec] || Object.prototype.hasOwnProperty.call(D.dist, dist))) {
        var s = D.sec[sec], g = s ? [s.lat, s.lon] : null;
        if (!g) { var ks = Object.keys(D.sec).filter(function (k) { return k.split(' ')[0] === dist; }); if (ks.length) g = [ks.reduce(function (t, k) { return t + D.sec[k].lat; }, 0) / ks.length, ks.reduce(function (t, k) { return t + D.sec[k].lon; }, 0) / ks.length]; }
        var tc = g ? D.tc.map(function (t) { return { t: t, d: mi(g[0], g[1], t.lat, t.lon) }; }).sort(function (a, b) { return a.d - b.d; })[0] : null;
        return { ok: true, pc: pc, kind: 'sol', sec: s ? sec : dist, area: s ? s.a : D.dist[dist], page: s ? s.f : '', tc: tc };
      }
      if (GM.test(dist)) return { ok: true, pc: pc, kind: 'gm', sec: dist };
      return { ok: false, pc: pc, kind: 'other' };
    });
  }
  function message(r) {
    if (!r) return '';
    if (r.kind === 'sol') return '✅ <b>We cover ' + esc(r.pc) + '</b>' + (r.area ? ' — ' + esc(r.area) : '') + '.' +
      (r.tc ? ' Nearest test centre: ' + esc(r.tc.t.n.replace('Birmingham (', '').replace(')', '')) + ', ' + r.tc.d.toFixed(1) + ' mi' + (r.tc.t.r ? ' (' + r.tc.t.r + '% pass rate)' : '') + '.' : '') +
      (r.page ? ' <a href="/' + r.page + '" style="color:inherit;text-decoration:underline">Your local guide</a>' : '');
    if (r.kind === 'gm') return '✅ <b>We cover ' + esc(r.pc) + '</b> — Greater Manchester.';
    return 'ℹ️ We\'ll check which instructor covers <b>' + esc(r.pc) + '</b> — send your request and we\'ll let you know, or <a href="https://wa.me/' + WA + '?text=' + encodeURIComponent('Hi DriveSQ! Do you cover ' + r.pc + '?') + '" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline">ask on WhatsApp</a>.';
  }
  function bookForm() { return document.querySelector('#dsqInlineBookForm') || document.querySelector('form[action*="formspree.io"]:not(#joinForm)'); }
  function goBook(pc) {
    if (window.DSQBookCard) {
      var c = DSQBookCard.card, q = c.querySelector('[name=qpc]');
      DSQBookCard.tab('quick');
      if (q && pc) { q.value = pc; q.dispatchEvent(new Event('input', { bubbles: true })); }
      var ff = bookForm(), el = ff && ff.querySelector('[name="postcode"]');
      if (el && pc && !el.value) { el.value = pc; el.dispatchEvent(new Event('input', { bubbles: true })); }
      c.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    var f = bookForm(); if (!f) { location.href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent("Hi DriveSQ! I'd like to book lessons. My postcode is " + pc + '.' + (window.DSQAdRefLine ? window.DSQAdRefLine() : '')); return; }
    var el = f.querySelector('[name="postcode"]');
    if (el && pc) { el.value = pc; el.dispatchEvent(new Event('input', { bubbles: true })); }
    f.scrollIntoView({ behavior: 'smooth', block: 'start' });
    var nm = f.querySelector('[name="name"]');
    setTimeout(function () { if (nm && !nm.value) { try { nm.focus({ preventScroll: true }); } catch (e) { nm.focus(); } } }, 700);
  }
  window.DSQCover = { lookup: lookup, message: message, goBook: goBook };

  /* live check under the postcode box of every booking form */
  function liveForm(f) {
    var el = f.querySelector('[name="postcode"]');
    if (!el || el.dataset.dsqCover) return;
    el.dataset.dsqCover = '1';
    var out = document.createElement('div');
    out.className = 'dsq-pc-live'; out.setAttribute('aria-live', 'polite');
    out.style.cssText = 'font-size:.8rem;line-height:1.45;margin:-2px 0 2px;display:none';
    el.insertAdjacentElement('afterend', out);
    var t = 0, last = '';
    function check() {
      var v = norm(el.value);
      if (!v) { out.style.display = 'none'; last = ''; return; }
      if (v === last) return; last = v;
      lookup(v).then(function (r) {
        if (!r || norm(el.value) !== r.pc) return;
        out.innerHTML = message(r);
        out.style.color = r.ok ? '#4ade80' : '#fbbf24';
        out.style.display = 'block';
      });
    }
    el.addEventListener('input', function () { clearTimeout(t); t = setTimeout(check, 250); });
    el.addEventListener('blur', check);
    if (el.value) check();
  }

  /* "Check & book" bar */
  function quick(box) {
    if (box.dataset.dsqReady) return;
    box.dataset.dsqReady = '1';
    box.innerHTML = '<form class="dsq-pcq-form" novalidate style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;max-width:460px">' +
      '<input id="dsqPcq' + (++quick.n) + '" aria-label="Your postcode" name="pcq" autocomplete="postal-code" maxlength="8" placeholder="Your postcode, e.g. B90 4AA" style="flex:1 1 180px;min-width:0;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.22);border-radius:10px;padding:11px 14px;color:#fff;font-size:.95rem;text-transform:uppercase;outline:none">' +
      '<button type="submit" style="background:#D10A11;color:#fff;border:0;border-radius:10px;padding:11px 16px;font-weight:700;font-size:.92rem;cursor:pointer;white-space:nowrap"><i class="bi bi-geo-alt-fill"></i> Check &amp; book</button></form>' +
      '<div class="dsq-pcq-out" aria-live="polite" style="margin-top:10px;font-size:.88rem;line-height:1.5;color:#e5e5e5;max-width:520px"></div>';
    var form = box.querySelector('form'), inp = box.querySelector('input'), out = box.querySelector('.dsq-pcq-out');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = norm(inp.value);
      if (!v) { out.innerHTML = '<span style="color:#fbbf24">Please enter your full postcode, e.g. B90 4AA.</span>'; inp.focus(); return; }
      out.textContent = 'Checking…';
      lookup(v).then(function (r) {
        out.innerHTML = '<div style="color:' + (r.ok ? '#4ade80' : '#fbbf24') + '">' + message(r) + '</div>' +
          '<a href="#book" data-dsq-book-pc="' + esc(r.pc) + '" style="display:inline-flex;align-items:center;gap:6px;margin-top:8px;background:#fff;color:#111;border-radius:10px;padding:9px 14px;font-weight:700;text-decoration:none">Book lessons at ' + esc(r.pc) + ' <i class="bi bi-arrow-down"></i></a>';
        try { if (window.gtag) gtag('event', 'postcode_check', { result: r.kind, page: location.pathname }); } catch (x) {}
      });
    });
  }
  quick.n = 0;

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-dsq-book-pc]');
    if (!a) return;
    e.preventDefault();
    goBook(a.getAttribute('data-dsq-book-pc'));
  });
  function scan() {
    document.querySelectorAll('#dsqInlineBookForm, form[action*="formspree.io"]:not(#joinForm)').forEach(liveForm);
    document.querySelectorAll('[data-dsq-pc-quick]').forEach(quick);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scan); else scan();
})();

/**
 * DriveSQ enquiry source tracking (v1)
 * Works out where a visitor came from (Google Ads, Google search, Maps, AI assistant, social, direct…)
 * and adds "Source:" and "Landing:" lines to every enquiry saved to the admin waiting list,
 * whichever form on the site sends it. Admin → Enquiries reads these lines.
 * Rule: the latest non-direct visit within 30 days wins (a later direct visit keeps the earlier source).
 */
(function () {
  if (window.__dsqSource) return;
  window.__dsqSource = true;
  var KEY = 'dsq_src_v1', DAYS = 30;

  function hostOf(u) { try { return new URL(u).hostname.replace(/^www\./, '').toLowerCase(); } catch (e) { return ''; } }
  function detect() {
    var q; try { q = new URLSearchParams(location.search); } catch (e) { q = { get: function () { return null; } }; }
    var med = (q.get('utm_medium') || '').toLowerCase(), src = (q.get('utm_source') || '').toLowerCase();
    var ref = hostOf(document.referrer || ''), self = location.hostname.replace(/^www\./, '').toLowerCase();
    /* Meta (Instagram / Facebook) ads: utm_source ig/fb/instagram/facebook/meta or an fbclid. Checked BEFORE Google Ads
       because Meta links also carry utm_medium=paid, which used to be counted as a Google Ads click. */
    var meta = /^(ig|instagram|fb|facebook|meta|an)$/.test(src) || (q.get('fbclid') && !q.get('gclid'));
    if (meta && !q.get('gclid')) {
      var paidM = /^(paid|cpc|ppc|paid_social|paidsocial|social_paid|ad|ads)$/.test(med) || !!q.get('utm_id') || (!!q.get('fbclid') && !!q.get('utm_campaign'));
      var which = /^(ig|instagram)$/.test(src) ? 'Instagram' : /^(fb|facebook)$/.test(src) ? 'Facebook' : 'Meta';
      return paidM ? which + ' Ads' : 'Social';
    }
    if (q.get('gclid') || q.get('gbraid') || q.get('wbraid') || /^(cpc|ppc|paid|paidsearch|pmax)$/.test(med)) return 'Google Ads';
    if (/^(gbp|google_business|googlemybusiness|gmb)$/.test(src) || /maps\.google|google\.[a-z.]+\/maps/.test(document.referrer || '')) return 'Google Maps';
    if (src) {
      if (/chatgpt|openai|perplexity|copilot|gemini|claude/.test(src)) return 'AI assistant';
      if (/instagram|facebook|fb|tiktok|snapchat|youtube/.test(src)) return 'Social';
      return 'Campaign: ' + src;
    }
    if (!ref || ref === self) return 'Direct';
    if (/(^|\.)google\./.test(ref)) return 'Google search';
    if (/bing\.|duckduckgo\.|yahoo\.|ecosia\./.test(ref)) return 'Other search';
    if (/chatgpt\.com|openai\.com|perplexity\.ai|copilot\.microsoft|gemini\.google|claude\.ai/.test(ref)) return 'AI assistant';
    if (/instagram\.|facebook\.|fb\.|tiktok\.|t\.co$|twitter\.|x\.com|snapchat\.|youtube\.|whatsapp\./.test(ref)) return 'Social';
    return 'Referral: ' + ref;
  }
  function store() {
    var now = Date.now(), found = detect(), prev = null;
    try { prev = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { prev = null; }
    var fresh = prev && prev.t && (now - prev.t) < DAYS * 864e5;
    var rec;
    if (found === 'Direct' && fresh) rec = prev;
    else if (fresh && prev.s === found && prev.l) rec = prev;
    else {
      rec = { s: found, l: location.pathname, t: now };
      try { var uq = new URLSearchParams(location.search), cid = uq.get('utm_campaign') || uq.get('utm_id'); if (cid && / Ads$/.test(found)) rec.c = String(cid).slice(0, 40); } catch (e) {}
    }
    try { localStorage.setItem(KEY, JSON.stringify(rec)); } catch (e) {}
    return rec;
  }
  var current = store();
  window.DSQSource = function () { return current; };

  /* Google Ads click ID (gclid, or gbraid/wbraid on iPhone), kept 90 days, the time Google lets a conversion be
     uploaded against it. Admin → Referrals → "Google Ads upload" sends the ones that became booked learners back
     to Google, so the campaign learns which searches bring learners who actually book. Latest click wins. */
  var GKEY = 'dsq_gclick_v1', GDAYS = 90;
  function clickId() {
    var q; try { q = new URLSearchParams(location.search); } catch (e) { return null; }
    var keys = ['gclid', 'gbraid', 'wbraid'];
    for (var i = 0; i < keys.length; i++) {
      var v = q.get(keys[i]);
      if (v && /^[A-Za-z0-9_\-.]{10,200}$/.test(v)) return { k: keys[i], v: v, t: Date.now() };
    }
    return null;
  }
  /* Only with the visitor's consent (cookie banner "Accept", dsq-analytics.js): Google's rules for UK visitors.
     Before they choose, the click ID still travels page to page in the address (gtag url_passthrough), so a visitor
     who accepts later in the visit is still counted. */
  function consented() { try { return localStorage.getItem('dsq_consent') === 'granted'; } catch (e) { return false; } }
  var seenClick = clickId();
  function currentClick() {
    try {
      if (!consented()) return null;
      if (seenClick) { localStorage.setItem(GKEY, JSON.stringify(seenClick)); return seenClick; }
      var kept = JSON.parse(localStorage.getItem(GKEY) || 'null');
      if (kept && kept.v && kept.t && Date.now() - kept.t < GDAYS * 864e5) return kept;
      if (kept) localStorage.removeItem(GKEY);
    } catch (e) {}
    return null;
  }
  currentClick();

  /* WhatsApp enquiries from a Google ad. A visitor who came from an ad (and accepted cookies) and taps a WhatsApp
     button gets a short code added to the pre-filled message ("Hi. I want to book a driving lesson." then "Ref: G-7K2QXM"). The code is saved with their
     Google click (save_wa_click_ref), so when that chat becomes an enquiry the database gives it the same
     "Google click:" line a website booking has, and Google Ads hears about it once the learner is booked.
     Everyone else's WhatsApp links are left exactly as they are. */
  var WREF = 'dsq_gref_v1', WA_NUM = '447352932003';
  function waRef() {
    var c = currentClick(); if (!c) return null;
    try {
      var k = JSON.parse(localStorage.getItem(WREF) || 'null');
      if (k && k.v === c.v && /^G-[A-HJ-NP-Z2-9]{6}$/.test(k.r)) return k.r;
      var A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', r = 'G-', b = new Uint8Array(6);
      (window.crypto || window.msCrypto).getRandomValues(b);
      for (var i = 0; i < 6; i++) r += A.charAt(b[i] % 32);
      localStorage.setItem(WREF, JSON.stringify({ v: c.v, r: r }));
      return r;
    } catch (e) { return null; }
  }
  var waSaved = {};
  function saveWaRef(r) {
    var c = currentClick(), sb = window.__dsqSb; if (!c || !r || !sb || waSaved[r]) return;
    waSaved[r] = 1;
    try {
      fetch(sb.u + '/rest/v1/rpc/save_wa_click_ref', {
        method: 'POST', keepalive: true,
        headers: { 'Content-Type': 'application/json', apikey: sb.k, Authorization: 'Bearer ' + sb.k },
        body: JSON.stringify({ p_ref: r, p_kind: c.k, p_value: c.v, p_at: new Date(c.t).toISOString() })
      }).catch(function () { waSaved[r] = 0; });
    } catch (e) { waSaved[r] = 0; }
  }
  /* the line to add to a WhatsApp message built in code ('' for visitors with no ad click) */
  /* Everyone else: a code that says how they found DriveSQ ("🟢 Ref: S-7K2Q": letter = source, then 4 random characters).
     The page they first landed on is saved with the code (save_wa_src_ref). Nothing about the visitor is stored.
     Letters must match public.wa_src_label in the database. */
  var SREF = 'dsq_sref_v1';
  function srcLetter(s) {
    s = String(s || '');
    if (/^Google search/.test(s)) return ['S', '\uD83D\uDFE2'];
    if (/^Google Maps/.test(s)) return ['M', '\uD83D\uDFE2'];
    if (/^Other search/.test(s)) return ['O', '\uD83D\uDFE2'];
    if (/^AI assistant/.test(s)) return ['C', '\uD83D\uDFE3'];
    if (/ Ads$/.test(s) && !/^Google/.test(s)) return ['I', '\uD83D\uDFE1'];
    if (/^Social/.test(s)) return ['X', '\uD83D\uDFE1'];
    if (/^Referral: (.*\.)?pullaway\.co\.uk$/.test(s)) return ['P', '\uD83D\uDFE0'];
    if (/^Referral: (.*\.)?sqdrivingschool\.com$/.test(s)) return ['Q', '\uD83D\uDFE0'];
    if (/^(Referral|Campaign): /.test(s)) return ['R', '\u26AA'];
    if (/^Direct/.test(s)) return ['D', '\u26AA'];
    if (/^Google Ads/.test(s)) return ['A', '\uD83D\uDD35'];   /* an ad visit with no saved click (cookies not accepted): the source only, no click ID */
    return null;
  }
  function srcRef() {
    try {
      var L = srcLetter(current && current.s); if (!L) return null;
      var k = JSON.parse(localStorage.getItem(SREF) || 'null');
      if (k && k.t === current.t && k.r && k.r.charAt(0) === L[0] && /^[ASMOCDIXRPQ]-[A-HJ-NP-Z2-9]{4}$/.test(k.r)) return [k.r, L[1]];
      var A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', r = L[0] + '-', b = new Uint8Array(4);
      (window.crypto || window.msCrypto).getRandomValues(b);
      for (var i = 0; i < 4; i++) r += A.charAt(b[i] % 32);
      localStorage.setItem(SREF, JSON.stringify({ t: current.t, r: r }));
      return [r, L[1]];
    } catch (e) { return null; }
  }
  function saveSrcRef(r) {
    var sb = window.__dsqSb; if (!r || !sb || waSaved[r]) return;
    waSaved[r] = 1;
    try {
      var pg = String((current && current.l) || location.pathname || '/'); if (!/^\/[A-Za-z0-9\/_.\-]{0,120}$/.test(pg)) pg = '/';
      fetch(sb.u + '/rest/v1/rpc/save_wa_src_ref', {
        method: 'POST', keepalive: true,
        headers: { 'Content-Type': 'application/json', apikey: sb.k, Authorization: 'Bearer ' + sb.k },
        body: JSON.stringify({ p_ref: r, p_page: pg })
      }).catch(function () { waSaved[r] = 0; });
    } catch (e) { waSaved[r] = 0; }
  }
  /* the line to add to a WhatsApp message: the Google ad code if they clicked an ad, else the source code, else '' */
  function adRefLine() {
    var r = waRef(); if (r) { saveWaRef(r); return '\n\uD83D\uDD35 Ref: ' + r; }
    var s = srcRef(); if (!s) return '';
    saveSrcRef(s[0]); return '\n' + s[1] + ' Ref: ' + s[0];
  }
  window.DSQAdRefLine = function () { try { return adRefLine(); } catch (err) { return ''; } };
  function tagWaUrl(href) {
    try {
      if (!/^https:\/\/(wa\.me\/|api\.whatsapp\.com\/send)/i.test(href) || href.indexOf(WA_NUM) < 0) return href;
      var u = new URL(href), t = u.searchParams.get('text') || '';
      if (/Ref: [A-Z]-[A-Z0-9]{4,6}(?![A-Z0-9])/.test(t)) return href;
      var line = adRefLine(); if (!line) return href;
      u.searchParams.set('text', (t || 'Hi. I want to book a driving lesson.') + line);
      return u.toString();
    } catch (e) { return href; }
  }
  document.addEventListener('click', function (e) {
    try {
      var a = e.target && e.target.closest && e.target.closest('a[href*="wa.me/"],a[href*="api.whatsapp.com/send"]');
      if (!a) return;
      var h = a.getAttribute('href') || '', n = tagWaUrl(h);
      if (n !== h) a.setAttribute('href', n);
    } catch (err) {}
  }, true);

  /* Optional "Google ads" consent tickbox, added under the phone box of every learner booking form.
     Unticked by default. Ticked = the learner agrees DriveSQ may share their name, phone and postcode with Google
     (Customer Match) to show them DriveSQ ads and measure them. Recorded in the enquiry notes; nothing else uses it. */
  var ADS_TXT = 'Optional: use my details to show me DriveSQ offers on Google (you can say no, or change your mind any time)';
  function phoneDigits(v) { var d = String(v || '').replace(/\D/g, ''); if (d.indexOf('44') === 0) d = d.slice(2); return d.replace(/^0+/, '').slice(-10); }
  function addAdsBoxes(root) {
    try {
      var tels = (root || document).querySelectorAll('input[type="tel"]');
      Array.prototype.forEach.call(tels, function (tel) {
        if (tel.__dsqAds || tel.closest('#joinForm,#pfForm,[data-no-ads-consent]') || /admin|portal|instructor/i.test(location.pathname)) return;
        if (tel.id === 'j_p') return;   // instructor recruitment form on the homepage
        tel.__dsqAds = true;
        var lab = document.createElement('label');
        lab.className = 'dsq-adsok-wrap';
        lab.style.cssText = 'display:flex;gap:8px;align-items:flex-start;font-size:.74rem;line-height:1.35;opacity:.85;margin:6px 0 2px;cursor:pointer;text-align:left;font-weight:400;color:inherit';
        var box = document.createElement('input');
        box.type = 'checkbox'; box.className = 'dsq-adsok'; box.style.cssText = 'margin-top:2px;flex:0 0 auto;width:auto';
        box.__tel = tel;
        var sp = document.createElement('span');
        sp.innerHTML = ADS_TXT + '. <a href="/privacy.html#google-ads" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline">How</a>';
        lab.appendChild(box); lab.appendChild(sp);
        var anchor = tel.parentElement && tel.parentElement.tagName !== 'FORM' && tel.parentElement.children.length <= 3 ? tel.parentElement : tel;
        anchor.parentNode.insertBefore(lab, anchor.nextSibling);
      });
    } catch (e) {}
  }
  function adsOkFor(phone) {
    var want = phoneDigits(phone); if (!want) return false;
    var boxes = document.querySelectorAll('input.dsq-adsok:checked');
    for (var i = 0; i < boxes.length; i++) if (boxes[i].__tel && phoneDigits(boxes[i].__tel.value) === want) return true;
    return false;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { addAdsBoxes(); }); else addAdsBoxes();
  var adsT = 0; try { new MutationObserver(function () { if (!adsT) adsT = setTimeout(function () { adsT = 0; addAdsBoxes(); }, 400); }).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {}

  /* add Source/Landing lines to any enquiry posted to the waiting list */
  if (!window.fetch || window.fetch.__dsqSrc) return;
  var orig = window.fetch;
  var wrapped = function (input, init) {
    try {
      var url = typeof input === 'string' ? input : (input && input.url) || '';
      if (/\/rest\/v1\/waiting_list/.test(url) && init && /post/i.test(init.method || '') && typeof init.body === 'string') {
        var body = JSON.parse(init.body), rows = Array.isArray(body) ? body : [body];
        rows.forEach(function (r) {
          if (r && typeof r === 'object' && !/(^|\n)Source: /.test(r.notes || '')) {
            r.notes = (r.notes ? r.notes + '\n' : '') + 'Source: ' + current.s + (current.c ? '\nAd campaign: ' + current.c : '') + '\nLanding: ' + current.l;
          }
          var gclick = currentClick();
          if (gclick && r && typeof r === 'object' && !/(^|\n)Google click: /.test(r.notes || '')) {
            r.notes = (r.notes ? r.notes + '\n' : '') + 'Google click: ' + gclick.k + ':' + gclick.v + ' @ ' + new Date(gclick.t).toISOString();
          }
          if (r && typeof r === 'object' && !/(^|\n)Google ads OK: /.test(r.notes || '') && adsOkFor(r.student_phone)) {
            r.notes = (r.notes ? r.notes + '\n' : '') + 'Google ads OK: yes, ticked on the booking form @ ' + new Date().toISOString();
          }
        });
        init = Object.assign({}, init, { body: JSON.stringify(body) });
      }
    } catch (e) {}
    return orig.call(this, input, init);
  };
  wrapped.__dsqSrc = true;
  window.fetch = wrapped;
})();
