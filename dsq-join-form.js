/* DriveSQ: "Join us" enquiry form for the instructor-recruitment pages.
   These pages used to carry the learner booking form, so instructors who wanted to join were saved as students and could be given to another instructor.
   This form posts to the private ADI-enquiry list instead (never the waiting list), so it can never be assigned. */
(function () {
  'use strict';
  if (window.__dsqJoinForm) return; window.__dsqJoinForm = true;
  var FN = 'https://vwvbfqrlumvoabzkjxoa.supabase.co/functions/v1/whatsapp';
  var WA = 'https://wa.me/447352932003';
  var css = '.dsqj{padding:32px 16px;max-width:560px;margin:0 auto;font-family:Inter,system-ui,sans-serif}.dsqj-c{background:linear-gradient(135deg,rgba(209,10,17,.08),rgba(209,10,17,.03));border:1px solid rgba(209,10,17,.2);border-radius:16px;padding:26px}.dsqj h3{font-family:Oswald,sans-serif;font-size:1.3rem;font-weight:700;color:#f0f0f0;margin:0 0 6px}.dsqj p.s{color:#aaa;font-size:.85rem;margin:0 0 16px}.dsqj form{display:flex;flex-direction:column;gap:10px}.dsqj input:not([type=checkbox]),.dsqj select,.dsqj textarea{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);border-radius:8px;padding:10px 13px;color:#f0f0f0;font:inherit;font-size:.9rem;width:100%;box-sizing:border-box}.dsqj select{background:rgba(30,30,30,.95)}.dsqj label.k{display:flex;gap:8px;color:#bbb;font-size:.8rem;line-height:1.4}.dsqj button{background:#D10A11;color:#fff;border:0;border-radius:9px;font:700 1rem Oswald,sans-serif;padding:12px;cursor:pointer}.dsqj button[disabled]{opacity:.6}.dsqj .m{font-size:.86rem;line-height:1.5}.dsqj .m.e{color:#ff8a8a}.dsqj .m.o{color:#7ee2a8}.dsqj a{color:#4ade80;font-weight:700}.dsqj .hp{position:absolute;left:-9999px;opacity:0;height:0;width:0}';
  var slug = (location.pathname.replace(/^\/|\.html$/g, '') || 'home').slice(0, 60);
  function mount() {
    var m = document.getElementById('dsqJoinMount'); if (!m || m.dataset.done) return; m.dataset.done = '1';
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    m.innerHTML = '<section id="booking" class="dsqj"><div class="dsqj-c"><h3>Join DriveSQ as an instructor</h3><p class="s">Tell us a little about you and we will call or message you personally. This goes to our recruitment team only.</p>' +
      '<form id="dsqJoinForm" novalidate>' +
      '<input name="name" placeholder="Full name *" autocomplete="name" required>' +
      '<input name="phone" type="tel" placeholder="Mobile number *" autocomplete="tel" required>' +
      '<input name="email" type="email" placeholder="Email" autocomplete="email">' +
      '<select name="stage" aria-label="Where are you now?"><option value="">Where are you now?</option><option>Thinking about becoming an instructor</option><option>Training for my ADI Part 1 / 2</option><option>PDI (trainee licence)</option><option>Qualified ADI looking to join a school</option><option>Instructor with a franchise looking to switch</option></select>' +
      '<input name="postcode" placeholder="Postcode (where you want to teach)" autocomplete="postal-code">' +
      '<textarea name="message" rows="2" placeholder="Anything we should know? (optional)"></textarea>' +
      '<input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<label class="k"><input type="checkbox" name="consent"> <span>I am happy for DriveSQ to contact me about becoming an instructor. <a href="/privacy.html" style="font-weight:400;color:#999">Privacy</a></span></label>' +
      '<button type="submit">Send my enquiry</button><div class="m" role="status" aria-live="polite"></div></form>' +
      '<p class="s" style="margin:14px 0 0">Prefer to chat? <a href="' + WA + '?text=' + encodeURIComponent("Hi DriveSQ, I'm an instructor (or training to be one) and I'd like to join you.") + '" target="_blank" rel="noopener">WhatsApp us</a> or call <a href="tel:+447352932003">07352 932003</a>. This is for instructors only; to book driving lessons, use our <a href="/">lesson booking</a>.</p></div></section>';
    var f = m.querySelector('form'), msg = f.querySelector('.m'), btn = f.querySelector('button'), busy = false;
    function say(t, c) { msg.className = 'm ' + (c || ''); msg.textContent = t; }
    f.addEventListener('submit', function (e) {
      e.preventDefault(); if (busy) return;
      var v = function (n) { return (f.elements[n].value || '').trim(); };
      if (v('name').length < 2) return say('Please enter your name.', 'e');
      if (v('phone').replace(/\D/g, '').length < 10) return say('Please enter a valid mobile number.', 'e');
      if (v('email') && !/^\S+@\S+\.\S+$/.test(v('email'))) return say('That email address does not look right.', 'e');
      if (!f.elements.consent.checked) return say('Please tick the box so we can contact you.', 'e');
      busy = true; btn.disabled = true; btn.textContent = 'Sending…'; say('');
      var body = { action: 'adi_enquiry', name: v('name'), phone: v('phone'), email: v('email'), stage: v('stage') || 'Wants to join DriveSQ', postcode: v('postcode'), message: v('message'), consent: true, website: v('website'), contact_pref: 'Phone or WhatsApp', source: 'join-form:' + slug, help: ['Joining DriveSQ'] };
      fetch(FN, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
        .then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
        .then(function (j) { if (!j || !j.ok) throw new Error((j && j.error) || 'x'); f.reset(); btn.textContent = 'Sent ✓'; say('Thank you, we have your details and will be in touch very soon. You do not need to do anything else.', 'o'); })
        .catch(function (er) { busy = false; btn.disabled = false; btn.textContent = 'Send my enquiry'; var t = String(er && er.message || ''); say(t && t !== 'x' && t.length < 140 ? t : 'Sorry, that did not go through. Please WhatsApp us on 07352 932003 and we will sort it.', 'e'); });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
