/* DriveSQ Portal (iPhone app only): push notifications.
   Loaded by the app's copy of student.html and dashboard.html. It does nothing on the website.
   Flow: signed in -> friendly "turn on alerts?" card (once) -> iOS permission -> token from Apple -> saved with
   the database function register_device_token (so a phone only ever receives ITS signed-in person's alerts).
   Signing out removes the token. Nothing here can break the page: every step is guarded. */
(function () {
  'use strict';
  /* The portal runs inside the app's shell page (an iframe). Capacitor's native bridge lives in the SHELL, so look there too. */
  var C = window.Capacitor;
  if (!C) { try { C = window.parent && window.parent.Capacitor; } catch (e) { } }
  if (!C) { try { C = window.top && window.top.Capacitor; } catch (e) { } }
  if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
  var PN = null;
  try { PN = (C.Plugins && C.Plugins.PushNotifications) || (C.registerPlugin ? C.registerPlugin('PushNotifications') : null); } catch (e) { PN = null; }   // the app has no bundler, so the plugin must be registered by name
  if (!PN) return;

  var ls = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var set = function (k, v) { try { localStorage.setItem(k, v); } catch (e) { } };
  var isStudent = /student/i.test(location.pathname);
  var KIND = isStudent ? 'student' : 'instructor';

  function who() {
    try {
      var raw = ls(isStudent ? 'dsq_student' : 'dsq_instructor') || (isStudent ? sessionStorage.getItem('dsq_student') : null);
      var o = raw ? JSON.parse(raw) : null;
      return o && o.id ? String(o.id) : null;
    } catch (e) { return null; }
  }
  var db = function () { try { return (typeof sb !== 'undefined' && sb) ? sb : null; } catch (e) { return null; } };
  var token = ls('dsq_push_token') || null;

  function save(tok) {
    var id = who(), c = db(); if (!id || !c || !tok) return;
    c.rpc('register_device_token', { p_owner_id: id, p_owner_type: KIND, p_token: tok, p_platform: 'ios' })
      .then(function (r) { if (r && !r.error) set('dsq_push_owner', id); }, function () { });
  }

  function register() {
    try {
      PN.removeAllListeners && PN.removeAllListeners();
      PN.addListener('registration', function (t) { token = t && t.value; if (token) { set('dsq_push_token', token); save(token); } });
      PN.addListener('registrationError', function () { });
      PN.addListener('pushNotificationActionPerformed', function (a) {
        try { var d = a && a.notification && a.notification.data; if (d && d.tab && typeof window.switchTab === 'function') window.switchTab(d.tab); } catch (e) { }
      });
      PN.register();
    } catch (e) { }
  }

  function ask() {
    PN.requestPermissions().then(function (r) { if (r && r.receive === 'granted') register(); }, function () { });
  }

  function card() {
    if (document.getElementById('apCard')) return;
    var d = document.createElement('div'); d.id = 'apCard';
    d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:99999;background:#151515;color:#f3f3f3;border:1px solid rgba(245,197,24,.4);border-radius:16px;padding:14px 14px 12px;box-shadow:0 10px 40px rgba(0,0,0,.5);font-family:Inter,system-ui,sans-serif';
    d.innerHTML = '<div style="font-weight:700;font-size:.95rem;margin-bottom:3px">Turn on lesson alerts?</div>' +
      '<div style="font-size:.78rem;opacity:.8;line-height:1.45;margin-bottom:10px">' + (isStudent ? 'We will let you know when your instructor books, moves or cancels a lesson, or sends you a message, even when the app is closed.' : 'We will alert you about new messages, student requests and upcoming lessons, even when the app is closed.') + '</div>' +
      '<div style="display:flex;gap:8px"><button id="apYes" style="flex:1;background:#F5C518;color:#000;border:0;border-radius:10px;padding:10px;font-weight:700">Turn on</button><button id="apNo" style="flex:0 0 auto;background:transparent;color:#bbb;border:1px solid #333;border-radius:10px;padding:10px 14px">Not now</button></div>';
    document.body.appendChild(d);
    d.querySelector('#apYes').onclick = function () { d.remove(); set('dsq_push_asked', '1'); ask(); };
    d.querySelector('#apNo').onclick = function () { d.remove(); set('dsq_push_asked', 'no'); set('dsq_push_no_at', String(Date.now())); };
  }

  function start() {
    var id = who(); if (!id) return false;
    PN.checkPermissions().then(function (p) {
      var st = p && p.receive;
      if (st === 'granted') { register(); }                                   // already allowed: refresh the token and owner every launch
      else if (st === 'prompt' || st === 'prompt-with-rationale') {
        // first time: ask. "Not now" is respected, but we gently ask again after 7 days (alerts are how lessons are not missed)
        var asked = ls('dsq_push_asked'), again = asked === 'no' && (Date.now() - (+ls('dsq_push_no_at') || 0)) > 7 * 864e5;
        if (!asked || again) setTimeout(card, 2500);
      }
    }, function () { });
    return true;
  }

  /* Profile: "Send me a test alert" so anyone can check, in one tap, that alerts reach THIS phone */
  function testCard() {
    var panel = document.getElementById('panel-profile'); if (!panel || document.getElementById('apTest')) return;
    var d = document.createElement('div'); d.id = 'apTest'; d.className = 'profile-section';
    d.style.cssText = 'margin:14px 0;padding:14px;border:1px solid rgba(245,197,24,.3);border-radius:14px';
    d.innerHTML = '<div style="font-weight:700;margin-bottom:4px">Notifications</div><div id="apTestMsg" style="font-size:.78rem;opacity:.8;margin-bottom:10px">Turn on alerts and check they reach this phone.</div><button id="apTestBtn" type="button" style="width:100%;background:#F5C518;color:#000;border:0;border-radius:10px;padding:10px;font-weight:700">Send me a test alert</button>';
    panel.insertBefore(d, panel.firstChild);
    d.querySelector('#apTestBtn').onclick = function () {
      var msg = d.querySelector('#apTestMsg'), id = who(), c = db(); if (!id || !c) return;
      msg.textContent = 'Sending...';
      var go = function () {
        fetch(c.supabaseUrl + '/functions/v1/send-push', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + c.supabaseKey }, body: JSON.stringify({ instructor_id: id, title: 'DriveSQ test alert', body: 'If you can see this and hear the DriveSQ sound, alerts are working on this phone.', url: isStudent ? '/student.html' : '/dashboard.html', tab: isStudent ? 'home' : 'cal', tag: 'drivesq-test', ttl: 300 }) })
          .then(function (r) { return r.json(); })
          .then(function (o) { var n = o && o.ios ? o.ios.sent : 0; var why = o && o.ios && o.ios.failures && o.ios.failures[0] ? o.ios.failures[0] : null; if (why) { msg.textContent = 'Apple refused it (' + (why.reason || why.status) + '). Please tell DriveSQ support.'; return; } msg.textContent = n > 0 ? 'Sent. It should arrive on this phone in a few seconds.' : (o && o.message ? 'This phone is not registered for alerts yet. Allow notifications when asked, then try again.' : 'We could not reach this phone yet. Check Settings > Notifications > DriveSQ Portal, then try again.'); })
          .catch(function () { msg.textContent = 'Could not send. Check your connection and try again.'; });
      };
      PN.checkPermissions().then(function (p) {
        var st = p && p.receive;
        if (st === 'granted') { register(); setTimeout(go, 1500); }
        else if (st === 'prompt' || st === 'prompt-with-rationale') {
          // never asked (or "Not now" on our card): ask now, so nobody has to dig through Settings
          msg.textContent = 'Please tap Allow when iPhone asks...';
          PN.requestPermissions().then(function (r) { if (r && r.receive === 'granted') { set('dsq_push_asked', '1'); register(); setTimeout(go, 2000); } else { msg.textContent = 'Alerts are off for this app. Turn them on in iPhone Settings > Notifications > DriveSQ Portal.'; } }, function () { msg.textContent = 'Could not ask for permission. Check iPhone Settings > Notifications > DriveSQ Portal.'; });
        } else { msg.textContent = 'Alerts are off for this app. Turn them on in iPhone Settings > Notifications > DriveSQ Portal.'; }
      }, go);
    };
  }
  setInterval(testCard, 2000);

  /* wait until someone is signed in (the app opens on the chooser, then the portal) */
  var tries = 0, t = setInterval(function () { tries++; if (start() || tries > 40) clearInterval(t); }, 1500);

  /* if the signed-in person changes, the token must follow them */
  setInterval(function () { var id = who(); if (id && token && ls('dsq_push_owner') !== id) save(token); }, 5000);

  /* signing out: this phone stops receiving that person's alerts */
  function wrap(name) {
    var o = window[name]; if (typeof o !== 'function' || o.__ap) return;
    window[name] = function () {
      try { var tok = token || ls('dsq_push_token'), c = db(); if (tok && c) c.rpc('unregister_device_token', { p_token: tok }).then(function () { }, function () { }); set('dsq_push_owner', ''); } catch (e) { }
      return o.apply(this, arguments);
    };
    window[name].__ap = true;
  }
  document.addEventListener('DOMContentLoaded', function () { wrap('signOut'); wrap('logout'); });
  window.addEventListener('load', function () { wrap('signOut'); wrap('logout'); });
})();
