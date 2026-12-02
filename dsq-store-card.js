/* DriveSQ: "Download on the App Store" card for the Student Portal (home + profile tabs).
   DSQStoreCard.mount('#el', {key:'home', dismissible:true})
   - iPhone / iPad / desktop: app icon + the black "Download on the App Store" badge button.
   - Android: shows the same badge (for iPhone users and sharing) with a note that Android uses the browser Portal.
   - Never shown inside the iPhone app itself (they already have it).
   - A student who closes it does not see it again for 30 days. */
(function () {
  'use strict';
  var APP_URL = 'https://apps.apple.com/gb/app/id6840467373';
  var UA = navigator.userAgent || '';
  var ANDROID = /Android/i.test(UA);
  function native() { try { var C = window.Capacitor || (window.parent && window.parent.Capacitor) || (window.top && window.top.Capacitor); return !!(C && C.isNativePlatform && C.isNativePlatform()); } catch (e) { return false; } }
  var ls = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { } } };
  var CSS = '.dsq-sc{position:relative;display:flex;align-items:center;gap:14px;padding:14px 38px 14px 14px;margin-bottom:12px;border-radius:16px;color:#f3f3f3;background:linear-gradient(135deg,#0d0d0d,#1c0b0c);border:1px solid rgba(245,197,24,.4);box-shadow:0 8px 26px rgba(0,0,0,.35);animation:dscIn .5s ease backwards}' +
    '@keyframes dscIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}' +
    '.dsq-sc img.ic{width:56px;height:56px;border-radius:13px;flex:none;box-shadow:0 0 0 1px rgba(255,255,255,.14)}' +
    '.dsq-sc .tx{flex:1;min-width:0;line-height:1.35}.dsq-sc .tx b{display:block;font-size:1rem;color:#fff}.dsq-sc .tx span{display:block;font-size:.8rem;color:#c9c9c9;margin:2px 0 9px}' +
    '.dsq-sc a.bdg{display:inline-flex;align-items:center;gap:9px;background:#000;color:#fff!important;text-decoration:none;border:1px solid #a6a6a6;border-radius:10px;padding:6px 14px 6px 11px;transition:transform .15s}' +
    '.dsq-sc a.bdg:hover{transform:scale(1.04)}.dsq-sc a.bdg:active{transform:scale(.98)}' +
    '.dsq-sc a.bdg svg{width:24px;height:24px;flex:none;fill:#fff}' +
    '.dsq-sc a.bdg i{display:block;font-style:normal;line-height:1.05;text-align:left}.dsq-sc a.bdg i small{display:block;font-size:.58rem;letter-spacing:.2px}.dsq-sc a.bdg i strong{display:block;font-size:1.12rem;font-weight:600;letter-spacing:-.2px;font-family:-apple-system,"SF Pro Display","Helvetica Neue",Arial,sans-serif}' +
    '.dsq-sc .x{position:absolute;top:6px;right:8px;background:none;border:0;color:#9a9a9a;font-size:1.25rem;line-height:1;cursor:pointer;padding:4px 7px}' +
    '@media(max-width:420px){.dsq-sc{padding:12px 34px 12px 12px;gap:11px}.dsq-sc img.ic{width:46px;height:46px;border-radius:11px}}';
  var APPLE = '<svg viewBox="0 0 384 512" aria-hidden="true"><path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z"/></svg>';
  function mount(sel, o) {
    o = o || {};
    try {
      var host = typeof sel === 'string' ? document.querySelector(sel) : sel; if (!host) return;
      host.innerHTML = '';
      if (native()) return;
      var key = 'dsq_store_card_' + (o.key || 'x'); if (Date.now() < +(ls.get(key) || 0)) return;
      if (!document.getElementById('dsqScCss')) { var st = document.createElement('style'); st.id = 'dsqScCss'; st.textContent = CSS; document.head.appendChild(st); }
      var d = document.createElement('div'); d.className = 'dsq-sc'; d.setAttribute('aria-label', 'DriveSQ Portal app on the App Store');
      d.innerHTML = '<img class="ic" src="/icon-192.png" alt="" width="56" height="56"><div class="tx"><b>Get the free DriveSQ app</b><span>' + (ANDROID ? 'Free on the App Store for iPhone. On Android, use the Portal in your browser.' : 'See and confirm your lessons, practise theory and message your instructor.') + '</span>' +
        '<a class="bdg" href="' + APP_URL + '" target="_blank" rel="noopener" aria-label="Download on the App Store">' + APPLE + '<i><small>Download on the</small><strong>App Store</strong></i></a></div>' +
        (o.dismissible ? '<button class="x" type="button" aria-label="Hide this">×</button>' : '');
      var x = d.querySelector('.x'); if (x) x.onclick = function () { ls.set(key, String(Date.now() + 30 * 864e5)); d.remove(); };
      host.appendChild(d);
    } catch (e) { }
  }
  window.DSQStoreCard = { mount: mount, url: APP_URL };
})();
