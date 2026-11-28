(function () {
  var $ = function (s) { return document.querySelector(s); };
  var KEY = 'dsq_portal_role';
  var PORTALS = {
    student: { url: '/student.html', label: 'Student Portal', clear: ['dsq_student'] },
    instructor: { url: '/dashboard.html', label: 'Instructor Dashboard', clear: ['dsq_instructor'] }
  };
  var S = window.DSQSfx, active = '', busy = false;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var saved = function () { try { var r = localStorage.getItem(KEY); return PORTALS[r] ? r : ''; } catch (e) { return ''; } };
  var save = function (r) { try { if (r) localStorage.setItem(KEY, r); else localStorage.removeItem(KEY); } catch (e) { } };

  /* build the animated bits */
  (function build() {
    var b = $('.brand'); 'Drive'.split('').concat(['SQ']).forEach(function (ch, i) { var s = document.createElement('span'); if (ch === 'SQ') s.className = 'sq'; s.textContent = ch; s.style.animationDelay = (0.35 + i * 0.07) + 's'; b.appendChild(s); });
    var st = $('.streaks'), cls = ['', 'r', 'y', '', 'r'];
    for (var i = 0; i < 14; i++) { var d = document.createElement('i'); d.className = 'streak ' + cls[i % cls.length]; d.style.left = (4 + i * 7) + '%'; d.style.animationDelay = (-(i * 0.9) % 3.6) + 's'; d.style.animationDuration = (2.6 + (i % 4) * 0.6) + 's'; d.style.height = (16 + (i % 5) * 7) + 'vh'; st.appendChild(d); }
    syncSound();
  })();

  function syncSound() { var on = S.on(); document.querySelectorAll('.sound').forEach(function (b) { b.classList.toggle('off', !on); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on'); }); }
  document.querySelectorAll('.sound').forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); S.unlock(); var v = !S.on(); S.toggle(v); syncSound(); }); });
  /* the first touch anywhere unlocks audio and, if the intro sound could not play by itself, plays the welcome chime */
  var introPlayed = false;
  function firstTouch() { S.unlock(); if (!introPlayed) { introPlayed = true; S.welcome(); } window.removeEventListener('pointerdown', firstTouch, true); }
  window.addEventListener('pointerdown', firstTouch, true);

  function showChooser() { $('#splash').classList.add('out'); setTimeout(function () { $('#splash').classList.add('hidden'); }, 650); $('#chooser').classList.add('in'); S.whoosh(); }
  function startSplash() {
    if (S.ignition && S.ignition()) introPlayed = true;   // plays by itself where the device allows it
    var r = saved(), hold = reduce ? 300 : 2500;
    setTimeout(function () { if (r) { $('#splash').classList.add('out'); setTimeout(function () { launch(r, true); }, 300); } else showChooser(); }, hold);
  }

  function choose(role, card) {
    if (busy) return; busy = true; S.unlock(); S.tick(); S.rev();
    $('#chooser').classList.add('picking'); card.classList.add('go');
    setTimeout(function () { var f = $('#flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); S.whoosh(); }, reduce ? 0 : 420);
    setTimeout(function () { S.chime(); launch(role, false); }, reduce ? 150 : 900);
  }
  function launch(role, auto) {
    active = role; save(role); var p = PORTALS[role];
    $('#roleLabel').textContent = p.label; var fr = $('#portalFrame'), ld = $('#frameLoader'); ld.classList.remove('done');
    fr.onload = function () { ld.classList.add('done'); };
    if (location.protocol === 'file:') { fr.srcdoc = '<body style="margin:0;background:#0b0b0c;color:#aaa;font:14px Inter,system-ui,sans-serif;display:grid;place-items:center;height:100vh;text-align:center"><div><div style="font-size:30px">' + (role === 'student' ? '\ud83d\ude97' : '\ud83c\udf93') + '</div><p style="margin-top:10px">Preview only<br>the real ' + p.label + ' opens here in the app</p></div></body>'; } else fr.src = p.url; document.body.classList.add('inapp'); $('#app').classList.add('on'); $('#chooser').classList.add('hidden'); $('#splash').classList.add('hidden'); busy = false;
    if (auto) S.welcome();
  }
  function switchRole() {
    S.back(); save(''); active = ''; document.body.classList.remove('inapp'); $('#app').classList.remove('on'); var fr = $('#portalFrame'); setTimeout(function () { fr.removeAttribute('src'); }, 500);
    var ch = $('#chooser'); ch.classList.remove('hidden', 'picking', 'in'); document.querySelectorAll('.role-card').forEach(function (c) { c.classList.remove('go'); c.style.animation = 'none'; void c.offsetWidth; c.style.animation = ''; });
    void ch.offsetWidth; ch.classList.add('in'); busy = false; S.whoosh();
  }
  function openSheet() { S.tick(); $('#sheet').classList.add('on'); }
  function closeSheet() { $('#sheet').classList.remove('on'); }
  function signOut() {
    PORTALS[active] && PORTALS[active].clear.forEach(function (k) { try { localStorage.removeItem(k); } catch (e) { } });
    closeSheet(); S.back(); var fr = $('#portalFrame'), ld = $('#frameLoader'); ld.classList.remove('done'); fr.src = PORTALS[active].url;
  }

  document.querySelectorAll('.role-card').forEach(function (c) {
    c.addEventListener('click', function () { choose(c.dataset.role, c); });
    c.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') S.hover(); });
  });
  $('#switchBtn').addEventListener('click', switchRole);
  $('#signoutBtn').addEventListener('click', openSheet);
  $('#sheetYes').addEventListener('click', signOut); $('#sheetNo').addEventListener('click', function () { S.tick(); closeSheet(); });
  $('#sheet').addEventListener('click', function (e) { if (e.target === this) closeSheet(); });
  window.DSQPortal = { choose: choose, switchRole: switchRole, active: function () { return active; } };
  startSplash();
})();
