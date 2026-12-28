# ---- keep the page steady: nothing may change size or arrive late and push the page around ----

# 1. The menu bar scrolls away with the page (it never sticks), so shrinking it after 60px of scroll only made
#    the whole page jump by 12px, and jump back when scrolling up to the top. It keeps one size now.
rep(".navbar.scrolled .nav-inner { padding:4px 0; }\n", "")
rep(".navbar.scrolled .nlogo { width:38px; height:38px; transition:width .3s ease,height .3s ease; }\n", "")
rep(".navbar.scrolled .nbrand { font-size:1.45rem; transition:font-size .3s ease; }\n", "")

# 2. The "Get the free DriveSQ app" strip above the booking form used to be added by dsq-appbar.js a moment after
#    the page loaded, which pushed the form and everything under it down by about 130px. It is in the page from the
#    start now; the script sees it (data-dsq-appbar on the element just before the form) and adds nothing.
APPLE_SVG = '<svg viewBox="0 0 384 512" aria-hidden="true"><path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z"/></svg>'
STRIP = ('<div class="dsq-appbar" data-dsq-appbar><img src="/icon-192.png" alt="" width="42" height="42">'
         '<div class="t"><b>Get the free DriveSQ app</b><span>Confirm lessons, request bookings, theory tests and practical guides</span></div>'
         '<a class="bdg" href="https://apps.apple.com/gb/app/id6840467373" target="_blank" rel="noopener" data-app-link="form_strip" aria-label="Download on the App Store">'
         + APPLE_SVG + '<i><small>Download on the</small><strong>App Store</strong></i></a>'
         # same rules as dsq-appbar.js: not inside the iPhone app; Android gets the Portal note; iPhone opens the App Store in place
         '<script>(function(){var b=document.currentScript.parentNode,u=navigator.userAgent||"";'
         'try{var C=window.Capacitor;if(C&&C.isNativePlatform&&C.isNativePlatform()){b.parentNode.removeChild(b);return;}}catch(e){}'
         'if(/Android/i.test(u))b.querySelector(".t span").textContent="On iPhone: confirm lessons, book and learn. Android: use the Portal in your browser.";'
         'if(/iPhone|iPad|iPod/.test(u)||(/Macintosh/.test(u)&&navigator.maxTouchPoints>1))b.querySelector(".bdg").removeAttribute("target");'
         '})();</script></div>\n')
rep('<div class="dsqx-wiz" data-dsqx-wiz id="book-60">', STRIP + '<div class="dsqx-wiz" data-dsqx-wiz id="book-60">')

# 3. The floating "Book in 60 seconds" button (laptops) opened out to full width every time it came back,
#    covering buttons in the bottom-left corner again and again. It opens out once, then stays a small round button.
rep('if (on && !shown) { el.classList.remove("is-mini"); clearTimeout(miniT); miniT = setTimeout(function () { el.classList.add("is-mini"); }, 4500); }',
    'if (on && !shown && !el.__opened) { el.__opened = true; el.classList.remove("is-mini"); clearTimeout(miniT); miniT = setTimeout(function () { el.classList.add("is-mini"); }, 4500); }')
