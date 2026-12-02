/* DriveSQ: compact "Download on the App Store" strip shown at the very TOP of every learner booking form
   (the homepage "Book in 60 seconds" wizard, the 60-second card + full form on area pages, and the other booking forms).
   Loaded by booking-capture.js, so it reaches every page that has a booking form. Never shown on instructor-training (ADI) pages,
   in the portals, or inside the iPhone app. Android: same badge plus a note that the Portal works in the browser. */
(function () {
  'use strict';
  if (window.__dsqAppbar) return; window.__dsqAppbar = true;
  var APP = 'https://apps.apple.com/gb/app/id6840467373';
  var path = (location.pathname || '/').toLowerCase();
  if (/adi-part-3|^\/(admin|student|dashboard|portal|app)/.test(path)) return;
  try { var C = window.Capacitor; if (C && C.isNativePlatform && C.isNativePlatform()) return; } catch (e) { }
  var UA = navigator.userAgent || '', ANDROID = /Android/i.test(UA), IOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
  var APPLE = '<svg viewBox="0 0 384 512" aria-hidden="true"><path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z"/></svg>';
  var CSS = '.dsq-appbar{box-sizing:border-box;display:flex;align-items:center;gap:12px;margin:0 0 12px;padding:11px 14px;border-radius:14px;text-align:left;color:#f3f3f3;background:linear-gradient(135deg,#0b0b0b,#1c0b0d);border:1px solid rgba(245,197,24,.45);box-shadow:0 8px 22px rgba(0,0,0,.25);font-family:inherit;animation:dsqAbIn .45s ease backwards}' +
    '.dsq-appbar *{box-sizing:border-box}@keyframes dsqAbIn{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}' +
    '.dsq-appbar img{width:42px;height:42px;border-radius:11px;flex:none;box-shadow:0 0 0 1px rgba(255,255,255,.14)}' +
    '.dsq-appbar .t{flex:1;min-width:0;line-height:1.3}.dsq-appbar .t b{display:block;font-size:.9rem;color:#fff;font-weight:700;margin:0}.dsq-appbar .t span{display:block;font-size:.74rem;color:#c4c4c4;margin-top:1px}' +
    '.dsq-appbar a.bdg{flex:none;display:inline-flex;align-items:center;gap:7px;background:#000;color:#fff!important;text-decoration:none;border:1px solid #a6a6a6;border-radius:10px;padding:5px 12px 5px 9px;transition:transform .15s}' +
    '.dsq-appbar a.bdg:hover{transform:scale(1.05)}.dsq-appbar a.bdg svg{width:20px;height:20px;fill:#fff;flex:none}' +
    '.dsq-appbar a.bdg i{display:block;font-style:normal;line-height:1.05;text-align:left}.dsq-appbar a.bdg small{display:block;font-size:.52rem}.dsq-appbar a.bdg strong{display:block;font-size:1rem;font-weight:600;letter-spacing:-.2px;font-family:-apple-system,"SF Pro Display","Helvetica Neue",Arial,sans-serif}' +
    '@media(max-width:520px){.dsq-appbar{flex-wrap:wrap;padding:10px 12px}.dsq-appbar .t{flex:1 1 calc(100% - 56px)}.dsq-appbar a.bdg{margin-left:54px}}' +
    '@media(prefers-reduced-motion:reduce){.dsq-appbar{animation:none}}';
  function strip() {
    var d = document.createElement('div'); d.className = 'dsq-appbar'; d.setAttribute('data-dsq-appbar', '');
    d.innerHTML = '<img src="/icon-192.png" alt="" width="42" height="42"><div class="t"><b>Get the free DriveSQ app</b><span>' + (ANDROID ? 'On iPhone: confirm lessons, book and learn. Android: use the Portal in your browser.' : 'Confirm lessons, request bookings, theory tests and practical guides') + '</span></div>' +
      '<a class="bdg" href="' + APP + '"' + (IOS ? '' : ' target="_blank"') + ' rel="noopener" aria-label="Download on the App Store">' + APPLE + '<i><small>Download on the</small><strong>App Store</strong></i></a>';
    return d;
  }
  function put(before) {
    if (!before || !before.parentNode || before.__dsqAb) return; before.__dsqAb = 1;
    var p = before.previousElementSibling; if (p && p.hasAttribute && p.hasAttribute('data-dsq-appbar')) return;
    if (!document.getElementById('dsqAbCss')) { var st = document.createElement('style'); st.id = 'dsqAbCss'; st.textContent = CSS; document.head.appendChild(st); }
    before.parentNode.insertBefore(strip(), before);
  }
  var INSIDE = '.dsq-bc,[data-dsqx-wiz],[data-dsqx-bc],.bc-form';
  function learnerForm(f) {
    if (f.closest(INSIDE)) return false;   // those get one strip for the whole card
    if (/join/i.test(f.id || '') || f.querySelector('[name="areas"]')) return false;   // instructor applications
    return !!f.querySelector('[name="postcode"],[name="service"],[name="lesson_type"],[name="package"]');
  }
  function scan() {
    document.querySelectorAll(INSIDE.split(',').map(function (x) { return x + ' [data-dsq-appbar]'; }).join(',')).forEach(function (x) { x.remove(); });   // a form that was moved into a card after we saw it: the card has its own strip
    document.querySelectorAll('[data-dsqx-bc]').forEach(put);                       // homepage hero booking card
    document.querySelectorAll('[data-dsqx-wiz]').forEach(put);                       // homepage "Book in 60 seconds"
    document.querySelectorAll('.dsq-bc').forEach(put);                               // area pages: 60-second card + full form
    document.querySelectorAll('form[action*="formspree.io"]').forEach(function (f) { if (learnerForm(f) && f.style.display !== 'none') put(f); });
    document.querySelectorAll('#dsqInlineBookForm').forEach(function (f) { if (!f.closest(INSIDE)) put(f); });
  }
  var t = 0, again = function () { clearTimeout(t); t = setTimeout(scan, 250); };
  function init() { scan(); if (window.MutationObserver) new MutationObserver(again).observe(document.body, { childList: true, subtree: true }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
