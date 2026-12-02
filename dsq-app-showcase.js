/* DriveSQ: animated "Get the app" showcase at the very top of the homepage booking section.
   A phone that loops through: Book a lesson -> Confirm your lesson -> Theory practice -> Practical guide.
   iPhone / iPad / desktop: App Store button.  Android: no app, so the normal Portal link.  Hidden inside the iPhone app.
   Pure CSS animation (no libraries); respects "reduce motion". Mount: <div id="dsqAppShow"></div> */
(function () {
  'use strict';
  var APP = 'https://apps.apple.com/gb/app/id6840467373';
  function native() { try { var C = window.Capacitor; return !!(C && C.isNativePlatform && C.isNativePlatform()); } catch (e) { return false; } }
  var UA = navigator.userAgent || '', ANDROID = /Android/i.test(UA), IOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
  var CSS = [
    '.dsq-as{position:relative;margin:0 auto 34px;max-width:940px;border-radius:26px;padding:30px 26px;color:#f3f3f3;overflow:hidden;background:radial-gradient(900px 340px at 85% -10%,rgba(214,40,40,.45),transparent 60%),radial-gradient(600px 300px at 0% 110%,rgba(245,197,24,.18),transparent 60%),linear-gradient(135deg,#0b0b0b,#1b0a0c);border:1px solid rgba(245,197,24,.45);box-shadow:0 24px 60px rgba(0,0,0,.35);display:grid;grid-template-columns:1.1fr .9fr;gap:22px;align-items:center;text-align:left}',
    '.dsq-as *{box-sizing:border-box}',
    '.dsq-as-k{display:inline-flex;align-items:center;gap:7px;font-size:.72rem;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#F5C518;background:rgba(245,197,24,.1);border:1px solid rgba(245,197,24,.35);padding:5px 11px;border-radius:99px}',
    '.dsq-as-k i{width:7px;height:7px;border-radius:50%;background:#F5C518;animation:dsqAsPulse 1.6s infinite}',
    '.dsq-as h3{font-family:"Oswald",system-ui,sans-serif;font-size:clamp(1.55rem,3.6vw,2.35rem);line-height:1.1;margin:12px 0 8px;color:#fff;font-weight:700}',
    '.dsq-as h3 em{font-style:normal;color:#F5C518}',
    '.dsq-as p{margin:0 0 14px;color:#cfcfcf;font-size:.95rem;line-height:1.5;max-width:46ch}',
    '.dsq-as ul{list-style:none;margin:0 0 18px;padding:0;display:grid;gap:9px}',
    '.dsq-as li{display:flex;gap:10px;align-items:flex-start;font-size:.92rem;color:#f0f0f0;opacity:0;transform:translateX(-10px);animation:dsqAsIn .6s ease forwards}',
    '.dsq-as li:nth-child(1){animation-delay:.15s}.dsq-as li:nth-child(2){animation-delay:.3s}.dsq-as li:nth-child(3){animation-delay:.45s}.dsq-as li:nth-child(4){animation-delay:.6s}',
    '.dsq-as li b{color:#fff}.dsq-as li span.ic{flex:none;width:28px;height:28px;border-radius:9px;background:rgba(245,197,24,.14);display:grid;place-items:center;font-size:.95rem}',
    '.dsq-as-cta{display:flex;flex-wrap:wrap;gap:12px;align-items:center}',
    '.dsq-as a.bdg{display:inline-flex;align-items:center;gap:10px;background:#000;color:#fff!important;text-decoration:none;border:1px solid #a6a6a6;border-radius:12px;padding:8px 18px 8px 14px;transition:transform .15s,box-shadow .2s;box-shadow:0 0 0 0 rgba(245,197,24,.5);animation:dsqAsGlow 2.4s infinite}',
    '.dsq-as a.bdg:hover{transform:scale(1.05)}.dsq-as a.bdg svg{width:28px;height:28px;fill:#fff;flex:none}',
    '.dsq-as a.bdg i{display:block;font-style:normal;line-height:1.05;text-align:left}.dsq-as a.bdg small{display:block;font-size:.62rem;letter-spacing:.2px}.dsq-as a.bdg strong{display:block;font-size:1.3rem;font-weight:600;letter-spacing:-.2px;font-family:-apple-system,"SF Pro Display","Helvetica Neue",Arial,sans-serif}',
    '.dsq-as a.alt{color:#F5C518!important;font-weight:700;font-size:.9rem;text-decoration:underline;text-underline-offset:3px}',
    '.dsq-as a.pb{display:inline-flex;align-items:center;background:#F5C518;color:#111!important;font-weight:800;border-radius:12px;padding:13px 20px;text-decoration:none}',
    '.dsq-as-note{margin-top:10px;font-size:.78rem;color:#a9a9a9}',
    /* phone */
    '.dsq-ph-wrap{position:relative;display:grid;place-items:center;align-content:center;gap:16px;padding:6px 0}.dsq-chips{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;max-width:340px}.dsq-chips span{background:#fff;color:#111;border-radius:999px;padding:6px 12px;font-size:.74rem;font-weight:800;line-height:1.2;box-shadow:0 8px 20px rgba(0,0,0,.3)}',
    '.dsq-ph{position:relative;width:224px;height:420px;border-radius:36px;background:#0a0a0a;border:7px solid #1f1f1f;box-shadow:0 0 0 2px #3a3a3a,0 26px 50px rgba(0,0,0,.55),0 0 60px rgba(214,40,40,.35);overflow:hidden;animation:dsqAsFloat 5s ease-in-out infinite}',
    '.dsq-ph:before{content:"";position:absolute;top:7px;left:50%;transform:translateX(-50%);width:70px;height:18px;border-radius:12px;background:#000;z-index:5}',
    '.dsq-sc{position:absolute;inset:0;padding:34px 13px 14px;background:linear-gradient(180deg,#fff,#f6f1ea);color:#1a1a1a;opacity:0;animation:dsqAsScr 16s infinite}',
    '.dsq-sc:nth-child(1){animation-delay:0s}.dsq-sc:nth-child(2){animation-delay:4s}.dsq-sc:nth-child(3){animation-delay:8s}.dsq-sc:nth-child(4){animation-delay:12s}',
    '.dsq-hd{display:flex;align-items:center;gap:7px;margin-bottom:10px}.dsq-hd img{width:22px;height:22px;border-radius:6px}.dsq-hd b{font-size:.78rem;font-weight:800;color:#111}',
    '.dsq-t{font-size:.66rem;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#c8202a;margin-bottom:6px}',
    '.dsq-wk{display:grid;grid-template-columns:repeat(5,1fr);gap:5px;margin-bottom:9px}',
    '.dsq-wk span{border-radius:9px;background:#fff;border:1px solid #e8e0d6;text-align:center;padding:6px 0;font-size:.62rem;font-weight:700}.dsq-wk span b{display:block;font-size:.8rem}',
    '.dsq-wk span.on{background:#c8202a;color:#fff;border-color:#c8202a;animation:dsqAsPick 16s infinite}',
    '.dsq-slot{display:flex;justify-content:space-between;align-items:center;background:#fff;border:1px solid #e8e0d6;border-radius:11px;padding:9px 10px;margin-bottom:7px;font-size:.72rem;font-weight:700}',
    '.dsq-slot em{font-style:normal;font-size:.62rem;color:#888;font-weight:600}',
    '.dsq-slot.hl{border-color:#F5C518;background:#fff8dc;animation:dsqAsSlot 16s infinite}',
    '.dsq-btn{display:block;text-align:center;border-radius:11px;padding:10px;font-size:.74rem;font-weight:800;background:#111;color:#fff;margin-top:8px}',
    '.dsq-btn.g{background:#F5C518;color:#111}',
    '.dsq-sw{position:relative;margin-top:8px}.dsq-sw .dsq-btn{margin-top:0}.dsq-ok{position:absolute;inset:0;border-radius:11px;background:#16a34a;color:#fff;display:grid;place-items:center;text-align:center;padding:0 6px;font-size:.7rem;font-weight:800;opacity:0;transform:scale(.96)}',
    '.dsq-sc:nth-child(1) .dsq-ok{animation:dsqAsOk1 16s infinite}.dsq-sc:nth-child(2) .dsq-ok{animation:dsqAsOk2 16s infinite}.dsq-sc:nth-child(1) .dsq-sw .dsq-btn{animation:dsqAsBt1 16s infinite}.dsq-sc:nth-child(2) .dsq-sw .dsq-btn{animation:dsqAsBt2 16s infinite}',
    '.dsq-card{background:#fff;border:1px solid #e8e0d6;border-radius:13px;padding:11px;margin-bottom:8px}',
    '.dsq-card .big{font-size:.95rem;font-weight:800;color:#111}.dsq-card .sm{font-size:.66rem;color:#777;margin-top:2px}',
    '.dsq-q{font-size:.76rem;font-weight:800;line-height:1.25;margin-bottom:9px;color:#111}',
    '.dsq-op{display:block;border:1.5px solid #e2d9cd;background:#fff;border-radius:10px;padding:8px 9px;font-size:.68rem;font-weight:600;margin-bottom:6px}',
    '.dsq-op.right{animation:dsqAsRight 16s infinite}',
    '.dsq-tiles{display:grid;grid-template-columns:1fr 1fr;gap:7px}',
    '.dsq-tile{background:#fff;border:1px solid #e8e0d6;border-radius:12px;padding:10px 8px;font-size:.66rem;font-weight:800;text-align:center;position:relative}.dsq-tile i{display:block;font-style:normal;font-size:1.25rem;margin-bottom:3px}',
    '.dsq-tile:after{content:"\\2713";position:absolute;top:5px;right:6px;width:15px;height:15px;border-radius:50%;background:#16a34a;color:#fff;font-size:.6rem;display:grid;place-items:center;opacity:0;animation:dsqAsTick 16s infinite}',
    '.dsq-tile:nth-child(1):after{animation-delay:.2s}.dsq-tile:nth-child(2):after{animation-delay:.6s}.dsq-tile:nth-child(3):after{animation-delay:1s}',
    '.dsq-dots{position:absolute;bottom:7px;left:0;right:0;display:flex;justify-content:center;gap:5px;z-index:4}.dsq-dots i{width:6px;height:6px;border-radius:50%;background:rgba(0,0,0,.2)}',
    /* floating chips */
    '.dsq-chip{position:absolute;background:#fff;color:#111;border-radius:12px;padding:8px 11px;font-size:.72rem;font-weight:800;box-shadow:0 10px 26px rgba(0,0,0,.35);display:flex;gap:6px;align-items:center;white-space:nowrap;animation:dsqAsBob 4s ease-in-out infinite}',
    '.dsq-chip.c1{top:38px;left:-6px}.dsq-chip.c2{top:180px;right:-14px;animation-delay:1s}.dsq-chip.c3{bottom:46px;left:-10px;animation-delay:2s}',
    '@keyframes dsqAsScr{0%{opacity:0;transform:translateX(18px)}3%,22%{opacity:1;transform:none}25%,100%{opacity:0;transform:translateX(-18px)}}',
    '@keyframes dsqAsPulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.4;transform:scale(1.5)}}',
    '@keyframes dsqAsIn{to{opacity:1;transform:none}}',
    '@keyframes dsqAsFloat{0%,100%{transform:translateY(0) rotate(-1deg)}50%{transform:translateY(-9px) rotate(1deg)}}',
    '@keyframes dsqAsBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}',
    '@keyframes dsqAsGlow{0%,100%{box-shadow:0 0 0 0 rgba(245,197,24,.5)}60%{box-shadow:0 0 0 12px rgba(245,197,24,0)}}',
    '@keyframes dsqAsPick{0%,6%{background:#fff;color:#1a1a1a;border-color:#e8e0d6}9%,25%,100%{background:#c8202a;color:#fff;border-color:#c8202a}}',
    '@keyframes dsqAsSlot{0%,10%{transform:scale(1)}13%{transform:scale(1.04)}16%,25%,100%{transform:scale(1)}}',
    '@keyframes dsqAsOk1{0%,15%{opacity:0;transform:scale(.96)}18%,23%{opacity:1;transform:none}25%,100%{opacity:0}}@keyframes dsqAsBt1{0%,15%{opacity:1}17%,24%{opacity:0}25%,100%{opacity:1}}',
    '@keyframes dsqAsOk2{0%,40%{opacity:0;transform:scale(.96)}44%,48%{opacity:1;transform:none}50%,100%{opacity:0}}@keyframes dsqAsBt2{0%,40%{opacity:1}42%,49%{opacity:0}50%,100%{opacity:1}}',
    '@keyframes dsqAsRight{0%,60%{border-color:#e2d9cd;background:#fff}64%,72%{border-color:#16a34a;background:#e9f9ee}74%,100%{border-color:#e2d9cd;background:#fff}}',
    '@keyframes dsqAsTick{0%,82%{opacity:0;transform:scale(.4)}86%,97%{opacity:1;transform:none}100%{opacity:0}}',
    '@media(max-width:760px){.dsq-as{grid-template-columns:1fr;padding:24px 18px;gap:10px}.dsq-as>div:first-child{display:contents}.dsq-as-k{order:1;justify-self:start}.dsq-as h3{order:2;margin:4px 0 0}.dsq-as p{order:3;margin:0}.dsq-ph-wrap{order:4}.dsq-as-cta{order:5;justify-content:center}.dsq-as-note{order:6;text-align:center;margin:0}.dsq-as ul{order:7;margin:8px 0 0}.dsq-ph{width:206px;height:388px}}',
    '@media(prefers-reduced-motion:reduce){.dsq-as *{animation:none!important}.dsq-as li{opacity:1;transform:none}.dsq-sc:nth-child(1){opacity:1}}'
  ].join('');
  var APPLE = '<svg viewBox="0 0 384 512" aria-hidden="true"><path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z"/></svg>';
  var hd = '<div class="dsq-hd"><img src="/icon-192.png" alt="" width="22" height="22"><b>DriveSQ</b></div>';
  var dots = '<div class="dsq-dots"><i></i><i></i><i></i><i></i></div>';
  var PHONE = '<div class="dsq-ph" aria-hidden="true">' +
    '<div class="dsq-sc">' + hd + '<div class="dsq-t">Book a lesson</div><div class="dsq-wk"><span>Mon<b>12</b></span><span class="on">Tue<b>13</b></span><span>Wed<b>14</b></span><span>Thu<b>15</b></span><span>Fri<b>16</b></span></div><div class="dsq-slot"><span>09:00 · 2 hrs</span><em>free</em></div><div class="dsq-slot hl"><span>11:00 · 2 hrs</span><em>tap to pick</em></div><div class="dsq-slot"><span>15:00 · 2 hrs</span><em>free</em></div><div class="dsq-sw"><div class="dsq-btn">Request this lesson</div><div class="dsq-ok">✓ Request sent to your instructor</div></div></div>' +
    '<div class="dsq-sc">' + hd + '<div class="dsq-t">Confirm your lesson</div><div class="dsq-card"><div class="big">Tomorrow · 11:00</div><div class="sm">2 hour lesson with your instructor</div></div><div class="dsq-card"><div class="big">🔔 Reminder</div><div class="sm">Bring your provisional licence</div></div><div class="dsq-sw"><div class="dsq-btn g">Confirm lesson</div><div class="dsq-ok">✓ Confirmed. Instructor notified</div></div><div class="dsq-btn">Message instructor</div></div>' +
    '<div class="dsq-sc">' + hd + '<div class="dsq-t">Theory practice</div><div class="dsq-card"><div class="dsq-q">What does this sign mean? Stop and give way to traffic from the right</div><span class="dsq-op">A · Roundabout ahead</span><span class="dsq-op right">B · Give way to traffic on it</span><span class="dsq-op">C · No entry</span></div><div class="dsq-card"><div class="big">700+ questions</div><div class="sm">14 mock tests · progress tracked</div></div></div>' +
    '<div class="dsq-sc">' + hd + '<div class="dsq-t">Practical guide</div><div class="dsq-tiles"><div class="dsq-tile"><i>🅿️</i>Parallel park</div><div class="dsq-tile"><i>🔄</i>Roundabouts</div><div class="dsq-tile"><i>↩️</i>Turn in the road</div><div class="dsq-tile"><i>🛣️</i>Dual carriageway</div></div><div class="dsq-card" style="margin-top:8px"><div class="big">Manoeuvres, routines &amp; routes</div><div class="sm">Step by step, before every lesson</div></div></div>' +
    dots + '</div>';
  /* the booking-finished screen on the homepage reuses the same animated phone */
  window.DSQAppShow = { phone: PHONE, ensureCss: function () { if (!document.getElementById('dsqAsCss')) { var st = document.createElement('style'); st.id = 'dsqAsCss'; st.textContent = CSS; document.head.appendChild(st); } } };
  function mount() {
    var host = document.getElementById('dsqAppShow'); if (!host || host.getAttribute('data-ready')) return; host.setAttribute('data-ready', '1');
    if (native()) return;
    if (!document.getElementById('dsqAsCss')) { var st = document.createElement('style'); st.id = 'dsqAsCss'; st.textContent = CSS; document.head.appendChild(st); }
    var badge = '<a class="bdg" href="' + APP + '"' + (IOS ? '' : ' target="_blank"') + ' rel="noopener" aria-label="Download on the App Store">' + APPLE + '<i><small>Download on the</small><strong>App Store</strong></i></a>';
    var cta = ANDROID ? badge + '<a class="pb" href="/portal.html">Android? Open the free Portal</a>' : badge + '<a class="alt" href="/student.html">or use it online</a>';
    host.innerHTML = '<section class="dsq-as reveal-skip" aria-label="Get the free DriveSQ app"><div><span class="dsq-as-k"><i></i>Free for every learner</span>' +
      '<h3>Book, confirm and learn, <em>all in the DriveSQ app</em></h3>' +
      '<p>Download the free app to request lessons, confirm them in one tap and get ready for your test.</p>' +
      '<ul><li><span class="ic">📅</span><span><b>Book and request lessons</b> with your instructor</span></li><li><span class="ic">✅</span><span><b>Confirm your lessons</b> and get reminders</span></li><li><span class="ic">📚</span><span><b>Learning resources:</b> 700+ theory questions and 14 mock tests</span></li><li><span class="ic">🚗</span><span><b>Practical guides:</b> manoeuvres, routines and test routes</span></li></ul>' +
      '<div class="dsq-as-cta">' + cta + '</div><div class="dsq-as-note">' + (ANDROID ? 'App Store is for iPhone. On Android, the Portal works in your browser.' : 'Log in with the phone number you booked with. No password.') + '</div></div>' +
      '<div class="dsq-ph-wrap">' + PHONE + '<div class="dsq-chips"><span>✅ Lesson confirmed</span><span>📚 700+ questions</span><span>🔔 Reminder sent</span></div></div></section>';
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
