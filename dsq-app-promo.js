/* DriveSQ: "Get the DriveSQ Portal app" card with the App Store link, shown above the footer of every public page.
   - iPhone / iPad and desktop: "View on the App Store" (nothing else)
   - Android: there is no Android app, so the card just uses the normal link to the Portal (portal.html)
   Hidden on: the admin pages, the student / instructor portals themselves (they have their own prompt), the iPhone app itself,
   and for 14 days after someone closes it.
   Safari's own "Get the app" banner comes from <meta name="apple-itunes-app"> on each page. */
(function () {
  'use strict';
  var APP_URL = 'https://apps.apple.com/gb/app/id6840467373';
  var KEY = 'dsq_app_promo_hide';
  try { if (window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform()) return; } catch (e) { }
  var path = (location.pathname || '/').replace(/\/+$/, '') || '/';
  if (path === '/' || /^\/(admin[a-z0-9-]*|student|dashboard|portal|app|index)(\.html)?$/i.test(path)) return;   // the homepage only mentions the Portal (portal.html)
  var ls = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { } } };
  if (Date.now() < +(ls.get(KEY) || 0)) return;

  var UA = navigator.userAgent || '';
  var IOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
  var ANDROID = /Android/i.test(UA);

  var css = '.dsq-ap{margin:28px auto;max-width:940px;padding:0 16px;font-family:inherit;box-sizing:border-box}' +
    '.dsq-ap *{box-sizing:border-box}' +
    '.dsq-ap-in{position:relative;display:flex;align-items:center;gap:16px;padding:18px 44px 18px 18px;border-radius:18px;color:#f3f3f3;background:linear-gradient(135deg,#0d0d0d,#1c0b0c);border:1px solid rgba(245,197,24,.35);box-shadow:0 10px 34px rgba(0,0,0,.28)}' +
    '.dsq-ap-ic{width:58px;height:58px;border-radius:14px;flex:none;box-shadow:0 0 0 1px rgba(255,255,255,.12)}' +
    '.dsq-ap-tx{flex:1;min-width:0;line-height:1.4}' +
    '.dsq-ap-tx strong{display:block;font-size:1.02rem;color:#fff;margin-bottom:2px}' +
    '.dsq-ap-tx span{display:block;font-size:.84rem;color:#c9c9c9}' +
    '.dsq-ap-btns{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}' +
    '.dsq-ap-go,.dsq-ap-alt{display:inline-flex;align-items:center;gap:6px;text-decoration:none;font-weight:700;font-size:.86rem;border-radius:10px;padding:9px 15px;line-height:1.1}' +
    '.dsq-ap-go{background:#F5C518;color:#111!important}' +
    '.dsq-ap-alt{background:transparent;color:#f3f3f3!important;border:1px solid rgba(255,255,255,.28)}' +
    '.dsq-ap-go:hover{filter:brightness(1.08)}.dsq-ap-alt:hover{border-color:#F5C518}' +
    '.dsq-ap-x{position:absolute;top:8px;right:10px;background:none;border:0;color:#9a9a9a;font-size:1.3rem;line-height:1;cursor:pointer;padding:4px 8px}' +
    '@media(max-width:560px){.dsq-ap-in{align-items:flex-start;padding:16px 38px 16px 14px}.dsq-ap-ic{width:48px;height:48px;border-radius:12px}.dsq-ap-go,.dsq-ap-alt{flex:1 1 auto;justify-content:center}}';

  var title, line, btns;
  if (ANDROID) {
    // there is no Android app, so Android visitors just get the normal link to the Portal
    title = 'DriveSQ Portal: lessons, progress and theory';
    line = 'For DriveSQ students and instructors. Open the Portal in your browser, free.';
    btns = '<a class="dsq-ap-go" href="/portal.html">Open the Portal</a>';
  } else if (IOS) {
    title = 'Get the free DriveSQ Portal app';
    line = 'Your lessons, progress, theory practice and messages in one app. For DriveSQ students and instructors.';
    btns = '<a class="dsq-ap-go" href="' + APP_URL + '" rel="noopener">View on the App Store</a>';
  } else {
    title = 'Get the free DriveSQ Portal app for iPhone';
    line = 'Lessons, progress, theory practice and messages in one app, for DriveSQ students and instructors.';
    btns = '<a class="dsq-ap-go" href="' + APP_URL + '" target="_blank" rel="noopener">View on the App Store</a>';
  }

  function mount() {
    if (document.getElementById('dsqApp')) return;
    var st = document.createElement('style'); st.id = 'dsqApCss'; st.textContent = css; document.head.appendChild(st);
    var s = document.createElement('section'); s.id = 'dsqApp'; s.className = 'dsq-ap'; s.setAttribute('aria-label', 'DriveSQ Portal app');
    s.innerHTML = '<div class="dsq-ap-in"><img class="dsq-ap-ic" src="/icon-192.png" alt="" width="58" height="58"><div class="dsq-ap-tx"><strong>' + title + '</strong><span>' + line + '</span><div class="dsq-ap-btns">' + btns + '</div></div><button class="dsq-ap-x" type="button" aria-label="Hide this">&times;</button></div>';
    s.querySelector('.dsq-ap-x').onclick = function () { ls.set(KEY, String(Date.now() + 14 * 864e5)); s.remove(); };
    var f = document.querySelector('footer');
    if (f && f.parentNode) f.parentNode.insertBefore(s, f); else document.body.appendChild(s);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
