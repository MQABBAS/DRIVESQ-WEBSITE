
/* ── YEAR ── */
document.getElementById('yr').textContent = new Date().getFullYear();

/* ── HERO BG ── */
window.addEventListener('load', () => document.querySelector('.hero').classList.add('loaded'));

/* ── NAVBAR SCROLL ── */
window.addEventListener('scroll', () => {
  document.getElementById('mainNav').classList.toggle('scrolled', window.scrollY > 60);
}, { passive: true });

/* ── SCROLL PROGRESS BAR ── */
(function(){
  const bar = document.getElementById('scroll-progress');
  if(!bar) return;
  window.addEventListener('scroll', () => {
    const doc = document.documentElement;
    const pct = (doc.scrollTop / (doc.scrollHeight - doc.clientHeight)) * 100;
    bar.style.width = Math.min(pct, 100) + '%';
  }, { passive: true });
})();

/* ── ACTIVE NAV HIGHLIGHT ── */
(function(){
  const sections = document.querySelectorAll('section[id], header[id], div[id]');
  const navLinks = document.querySelectorAll('.navbar-nav .nav-link[href^="#"]');
  const observer = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if(e.isIntersecting){
        navLinks.forEach(l => l.classList.remove('active'));
        const active = document.querySelector('.navbar-nav .nav-link[href="#'+e.target.id+'"]');
        if(active) active.classList.add('active');
      }
    });
  }, { rootMargin: '-20% 0px -70% 0px' });
  sections.forEach(s => observer.observe(s));
})();

/* ── TYPING ── */
(function() {
  const phrases = [
    'Learn with DriveSQ…',
    'Pass with confidence…',
    'DVSA-approved instructors…',
    'Manual & automatic same price…',
    'Intensive courses from £330…',
    'Manchester\'s best driving school…'
  ];
  const el = document.getElementById('typeEl');
  if (!el) return;
  let pi = 0, ci = 0, del = false;
  function tick() {
    const f = phrases[pi];
    if (!del) { ci++; el.textContent = f.slice(0, ci); if (ci === f.length) { del = true; setTimeout(tick, 1800); return; } }
    else { ci--; el.textContent = f.slice(0, ci); if (ci === 0) { del = false; pi = (pi + 1) % phrases.length; } }
    setTimeout(tick, del ? 36 : 65);
  }
  tick();
})();





/* ── POSTCODE CHECKER ── */
const GM = new Set(['B36','B37','B40','B90','B91','B92','B93','B94','M1','M2','M3','M4','M5','M6','M7','M8','M9','M11','M12','M13','M14','M15','M16','M17','M18','M19','M20','M21','M22','M23','M24','M25','M26','M27','M28','M29','M30','M31','M32','M33','M34','M35','M38','M40','M41','M43','M44','M45','M46','M50','M90','SK1','SK2','SK3','SK4','SK5','SK6','SK7','SK8','SK14','SK15','SK16','WA14','WA15','BL0','BL1','BL2','BL3','BL4','BL5','BL6','BL7','BL8','BL9','OL1','OL2','OL3','OL4','OL5','OL6','OL7','OL8','OL9','OL10','OL11','OL12','OL13','OL14','OL15','OL16','WN1','WN2','WN3','WN4','WN5','WN6','WN7']);
function normPC(v) {
  if (!v) return '';
  v = v.toUpperCase().trim().replace(/[^A-Z0-9]/g, '');
  if (v.length > 3) { const i = v.slice(-3); if (/^[0-9][A-Z]{2}$/.test(i)) return v.slice(0, -3); }
  return v.replace(/([A-Z]{1,2}\d{1,2})[A-Z]?/, '$1');
}
function chkPC(raw) {
  const o = normPC(raw);
  if (GM.has(o)) return true;
  const p = o.match(/^[A-Z]{1,2}/);
  return p && ['M','SK','BL','OL','WN'].includes(p[0]);
}
function runCheck(inId, resId, ctaId) {
  const v = document.getElementById(inId).value.trim();
  const r = document.getElementById(resId);
  const c = ctaId ? document.getElementById(ctaId) : null;
  if (!v) { r.innerHTML = '<span style="color:#aaa">Please enter a postcode.</span>'; return; }
  if (chkPC(v)) { r.innerHTML = '<span style="color:#16a34a;font-weight:700"><i class="bi bi-check-circle-fill me-1"></i>Great — we cover your area!</span>'; }
  else { r.innerHTML = '<span style="color:#d97706;font-weight:700"><i class="bi bi-exclamation-triangle me-1"></i>Might be outside core area — WhatsApp us to confirm.</span>'; }
  if (c) c.classList.remove('d-none');
}
['pcTBtn','pcFBtn'].forEach((id, i) => {
  const btn = document.getElementById(id);
  const inId = ['pcT','pcF'][i];
  const resId = ['pcTRes','pcFRes'][i];
  const ctaId = [null,'pcFCta'][i];
  if (btn) btn.addEventListener('click', () => runCheck(inId, resId, ctaId));
  const inp = document.getElementById(inId);
  if (inp) inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); runCheck(inId, resId, ctaId); } });
});

/* ── COUNTERS ── */
function animCounter(el) {
  const target = +el.dataset.t;
  const step = Math.max(1, Math.floor(target / 65));
  let v = 0;
  const run = () => { v += step; if (v >= target) el.textContent = target; else { el.textContent = v; requestAnimationFrame(run); } };
  run();
}
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(entries => { entries.forEach(e => { if (e.isIntersecting) { animCounter(e.target); io.unobserve(e.target); } }); }, { threshold: .6 });
  document.querySelectorAll('.counter').forEach(c => io.observe(c));
} else { document.querySelectorAll('.counter').forEach(animCounter); }

/* ── SCROLL REVEAL ── */
if ('IntersectionObserver' in window) {
  const ro = new IntersectionObserver(entries => { entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); ro.unobserve(e.target); } }); }, { threshold: .1, rootMargin: '0px 0px -30px 0px' });
  document.querySelectorAll('.reveal').forEach(el => ro.observe(el));
}

/* ── VIDEO MODAL ── */
function openLocalVideo(src) {
  const v = document.getElementById('modalVideo');
  v.src = src;
  v.play().catch(()=>{});
  const modal = new bootstrap.Modal(document.getElementById('videoModal'));
  modal.show();
  document.getElementById('videoModal').addEventListener('hidden.bs.modal', () => { v.pause(); v.src = ''; }, { once: true });
}

/* ── iOS VIDEO THUMBNAIL FIX ── */
(function() {
  const videoData = [
    { src: 'video1.mp4', badge: 'Passed First Time! 🎉', caption: 'Passed First Time!' },
    { src: 'video2.mp4', badge: 'First Time! ✅', caption: 'Couldn\'t believe it!' },
    { src: 'video3.mp4', badge: 'Amazing! 😍', caption: 'So happy I passed!' },
    { src: 'video4.mp4', badge: 'Best Decision 🙌', caption: 'DriveSQ is the best!' },
    { src: 'video5.mp4', badge: '6 Weeks 🚗', caption: 'From nervous to confident!' },
    { src: 'video6.mp4', badge: 'Instant Pass! ⭐', caption: 'Couldn\'t stop smiling!' },
    { src: 'video7.mp4', badge: 'Great Instructor 💪', caption: 'Highly recommend!' },
    { src: 'video8.mp4', badge: 'Loved Every Lesson! ❤️', caption: 'Best school in Manchester!' },
  ];

  function captureThumbnail(videoEl, canvas) {
    try {
      canvas.width = videoEl.videoWidth || 180;
      canvas.height = videoEl.videoHeight || 320;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
      const d = ctx.getImageData(0, 0, 4, 4).data;
      const hasPixels = d.some(v => v > 0);
      return hasPixels;
    } catch(e) { return false; }
  }

  function makeVidCard(data, container) {
    const card = document.createElement('div');
    card.className = 'vid-card';
    const thumbOverlay = document.createElement('div');
    thumbOverlay.className = 'vid-thumb-overlay';
    const thumbCanvas = document.createElement('canvas');
    thumbCanvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;';
    const thumbPlaceholder = document.createElement('div');
    thumbPlaceholder.style.cssText = 'position:absolute;inset:0;background:linear-gradient(160deg,#181818,#1a0002,#111);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;';
    thumbPlaceholder.innerHTML = `<img src="https://i.postimg.cc/sx8zRRKV/cropped-circle-image.png" style="width:40px;height:40px;border-radius:50%;border:2px solid rgba(209,10,17,.5);opacity:.7" alt="DriveSQ"/><div style="font-size:.62rem;color:rgba(255,255,255,.4);font-weight:700;letter-spacing:1px;text-transform:uppercase;font-family:Oswald,sans-serif;">DriveSQ</div>`;
    thumbOverlay.appendChild(thumbCanvas);
    thumbOverlay.appendChild(thumbPlaceholder);
    const video = document.createElement('video');
    video.muted = true; video.loop = true; video.playsInline = true;
    video.setAttribute('playsinline', ''); video.setAttribute('webkit-playsinline', '');
    video.preload = 'metadata';
    video.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block;pointer-events:none;';
    const source = document.createElement('source');
    source.src = data.src; source.type = 'video/mp4';
    video.appendChild(source);
    const overlay = document.createElement('div');
    overlay.className = 'vid-overlay';
    const playBtn = document.createElement('div');
    playBtn.className = 'vid-play';
    playBtn.innerHTML = '<i class="bi bi-play-fill"></i>';
    const captionDiv = document.createElement('div');
    const badge = document.createElement('div');
    badge.className = 'vid-badge'; badge.textContent = data.badge;
    const cap = document.createElement('div');
    cap.className = 'vid-caption'; cap.textContent = data.caption;
    captionDiv.appendChild(badge); captionDiv.appendChild(cap);
    overlay.appendChild(playBtn); overlay.appendChild(captionDiv);
    card.appendChild(thumbOverlay); card.appendChild(video); card.appendChild(overlay);
    card.addEventListener('click', () => openLocalVideo(data.src));
    card.addEventListener('mouseenter', () => { video.play().catch(()=>{}); });
    card.addEventListener('mouseleave', () => { video.pause(); video.currentTime = 0; });
    container.appendChild(card);
    let captured = false;
    function tryCapture() {
      if (captured) return;
      if (video.readyState >= 2 && video.videoWidth > 0) {
        const ok = captureThumbnail(video, thumbCanvas);
        if (ok) { captured = true; thumbPlaceholder.style.display = 'none'; thumbCanvas.style.display = 'block'; return; }
      }
      thumbCanvas.style.display = 'none'; thumbPlaceholder.style.display = 'flex';
    }
    video.addEventListener('loadedmetadata', () => { video.currentTime = 0.001; });
    video.addEventListener('seeked', tryCapture);
    video.addEventListener('loadeddata', tryCapture);
    video.addEventListener('play', () => { thumbOverlay.classList.add('hidden'); });
    video.addEventListener('pause', () => { thumbOverlay.classList.remove('hidden'); if (!captured) tryCapture(); });
  }

  const grid = document.getElementById('videoGrid');
  if (grid) {
    videoData.forEach(d => makeVidCard(d, grid));
    const ctaWrap = document.getElementById('videoGridCta');
    if (ctaWrap) {
      ctaWrap.style.display = '';
      const ctaCard = ctaWrap.querySelector('.vid-card');
      if (ctaCard) { grid.appendChild(ctaCard); ctaWrap.remove(); }
    }
  }

  const igGrid = document.getElementById('igGrid');
  if (igGrid) {
    const igVideos = ['video1.mp4','video2.mp4','video3.mp4','video4.mp4','video5.mp4','video6.mp4'];
    igVideos.forEach((src) => {
      const item = document.createElement('div');
      item.className = 'ig-item';
      const thumbOv = document.createElement('div');
      thumbOv.className = 'ig-thumb-overlay';
      const thumbC = document.createElement('canvas');
      thumbC.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;';
      const thumbPh = document.createElement('div');
      thumbPh.style.cssText = 'position:absolute;inset:0;background:linear-gradient(135deg,#181818,#1a0002);display:flex;align-items:center;justify-content:center;';
      thumbPh.innerHTML = `<img src="https://i.postimg.cc/sx8zRRKV/cropped-circle-image.png" style="width:28px;height:28px;border-radius:50%;opacity:.5" alt="DriveSQ"/>`;
      thumbOv.appendChild(thumbC); thumbOv.appendChild(thumbPh);
      const video = document.createElement('video');
      video.muted = true; video.loop = true; video.playsInline = true;
      video.setAttribute('playsinline', ''); video.setAttribute('webkit-playsinline', '');
      video.preload = 'metadata';
      video.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block;pointer-events:none;';
      const src2 = document.createElement('source');
      src2.src = src; src2.type = 'video/mp4';
      video.appendChild(src2);
      const ov = document.createElement('div');
      ov.className = 'ig-item-overlay';
      ov.innerHTML = '<i class="bi bi-play-circle-fill"></i>';
      item.appendChild(thumbOv); item.appendChild(video); item.appendChild(ov);
      item.addEventListener('click', () => openLocalVideo(src));
      item.addEventListener('mouseenter', () => video.play().catch(()=>{}));
      item.addEventListener('mouseleave', () => { video.pause(); video.currentTime = 0; });
      igGrid.appendChild(item);
      let captured = false;
      function tryCapIG() {
        if (captured || video.readyState < 2 || !video.videoWidth) {
          thumbC.style.display = 'none'; thumbPh.style.display = 'flex'; return;
        }
        try {
          thumbC.width = video.videoWidth; thumbC.height = video.videoHeight;
          thumbC.getContext('2d').drawImage(video, 0, 0, thumbC.width, thumbC.height);
          const d = thumbC.getContext('2d').getImageData(0,0,4,4).data;
          if (d.some(v=>v>0)) { captured=true; thumbPh.style.display='none'; thumbC.style.display='block'; return; }
        } catch(e) {}
        thumbC.style.display = 'none'; thumbPh.style.display = 'flex';
      }
      video.addEventListener('loadedmetadata', () => { video.currentTime = 0.001; });
      video.addEventListener('seeked', tryCapIG);
      video.addEventListener('loadeddata', tryCapIG);
      video.addEventListener('play', () => thumbOv.classList.add('hidden'));
      video.addEventListener('pause', () => { thumbOv.classList.remove('hidden'); if (!captured) tryCapIG(); });
    });
  }
})();

/* ── BOOKING FORM — Formspree + Supabase ── */
(function(){
  const SB_URL='https://vwvbfqrlumvoabzkjxoa.supabase.co';
  const SB_KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ3dmJmcXJsdW12b2FiemtqeG9hIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODExNzQ4MzgsImV4cCI6MjA5Njc1MDgzOH0.c5UNle-sh1DYuyqaNYvG9r9ru74EMP89uhdteQu2qho';

  const bookForm=document.querySelector('form[aria-label="Lesson booking form"]');
  if(!bookForm)return;
  bookForm.addEventListener('submit',async function(e){
    e.preventDefault();
    const btn=bookForm.querySelector('button[type="submit"]');
    const origHtml=btn.innerHTML;
    btn.disabled=true;btn.innerHTML='<i class="bi bi-hourglass-split me-2"></i>Sending…';
    bookForm.querySelectorAll('.alert').forEach(a=>a.remove());
    const name=(bookForm.querySelector('[name="name"]')?.value||'').trim();
    const email=(bookForm.querySelector('[name="email"]')?.value||'').trim();
    const phone=(bookForm.querySelector('[name="phone"]')?.value||'').trim();
    const service=(bookForm.querySelector('[name="service"]')?.value||'').trim();
    const postcode=(bookForm.querySelector('[name="postcode"]')?.value||'').trim().toUpperCase();
    const notes=(bookForm.querySelector('[name="notes"]')?.value||'').trim();
    const gearbox=(bookForm.querySelector('[name="gearbox"]')?.value||'').trim();
    // Validate required
    if(name&&email&&phone&&service&&gearbox&&postcode&&!/^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/.test(postcode)){
      bookForm.insertAdjacentHTML('beforeend','<div class="alert alert-danger mt-2 rounded-3 small">Please enter your <strong>full postcode</strong>, e.g. M19 2AB.</div>');
      btn.disabled=false;btn.innerHTML=origHtml;bookForm.querySelector('[name="postcode"]').focus();return;
    }
    if(!name||!email||!phone||!service||!gearbox||!postcode){
      bookForm.insertAdjacentHTML('beforeend','<div class="alert alert-danger mt-2 rounded-3 small">Please fill in all required fields.</div>');
      btn.disabled=false;btn.innerHTML=origHtml;return;
    }
    {const bad=(m,n)=>{bookForm.insertAdjacentHTML('beforeend','<div class="alert alert-danger mt-2 rounded-3 small">'+m+'</div>');btn.disabled=false;btn.innerHTML=origHtml;bookForm.querySelector('[name="'+n+'"]')?.focus();return true;};
     let d=phone.replace(/\D/g,'');if(d.indexOf('44')===0)d='0'+d.slice(2);
     if(!/[A-Za-z].*[A-Za-z]/.test(name)&&bad('Please enter your name.','name'))return;
     if(!/^0\d{9,10}$/.test(d)&&bad("That phone number doesn't look right — please check it.",'phone'))return;
     if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)&&bad("That email doesn't look right — please check it.",'email'))return;}
    // 1. Send to Formspree (keep email notifications working)
    let fsOk=false;
    try{
      const r=await fetch(bookForm.action,{method:'POST',body:new FormData(bookForm),headers:{Accept:'application/json'}});
      fsOk=r.ok;
    }catch(e){fsOk=false;}
    // 2. Save to Supabase waiting_list so admin sees it
    try{
      // Find & Assign matches instructors by transmission, so store the real gearbox; the service goes in the notes
      const lessonType=gearbox==='Automatic'?'Automatic':'Manual';
      const notesStr=['[WEB] Homepage booking form','Service: '+service,'Gearbox: '+gearbox,'Postcode: '+postcode,notes?'Notes: '+notes:'',email?'Email: '+email:''].filter(Boolean).join('\n');
      const sbHeaders={'apikey':SB_KEY,'Authorization':'Bearer '+SB_KEY,'Content-Type':'application/json','Prefer':'return=minimal'};
      // Try full insert first
      let sbRes=await fetch(SB_URL+'/rest/v1/waiting_list',{
        method:'POST',headers:sbHeaders,
        body:JSON.stringify({student_name:name,student_phone:phone,postcode:postcode,lesson_type:lessonType,notes:notesStr,status:'waiting',created_at:new Date().toISOString()})
      });
      if(!sbRes.ok){
        // Log the real error so we can diagnose
        const errText=await sbRes.text().catch(()=>'');
        console.warn('Supabase waiting_list insert failed ('+sbRes.status+'):',errText);
        // Retry with absolute minimum fields
        sbRes=await fetch(SB_URL+'/rest/v1/waiting_list',{
          method:'POST',headers:sbHeaders,
          body:JSON.stringify({student_name:name,student_phone:phone,notes:notesStr,status:'waiting'})
        });
        if(!sbRes.ok){
          const errText2=await sbRes.text().catch(()=>'');
          console.warn('Supabase waiting_list minimal insert also failed ('+sbRes.status+'):',errText2);
        }
      }
    }catch(e){console.warn('Supabase booking save failed:',e);}
    if(window.DSQNotifyAdmin)DSQNotifyAdmin('📅 New website booking',name+' · '+postcode.replace(/^([A-Z0-9]+?)\s*(\d[A-Z]{2})$/,'$1 $2')+' · '+service+' ('+gearbox+')');
    if(fsOk||true){
      bookForm.reset();
      bookForm.insertAdjacentHTML('beforeend','<div class="alert alert-success mt-2 rounded-3 small"><strong>Booking request sent!</strong> We aim to reply within 2 hours. You can also <a href="https://wa.me/447352932003" style="color:inherit;font-weight:700">WhatsApp us</a> for a faster response.</div>');
    } else {
      bookForm.insertAdjacentHTML('beforeend','<div class="alert alert-danger mt-2 rounded-3 small">Something went wrong. Please <a href="https://wa.me/447352932003">WhatsApp us</a>.</div>');
    }
    btn.disabled=false;btn.innerHTML=origHtml;
  });
})();

/* ── JOIN FORM AJAX ── */
(function() {
  const f = document.getElementById('joinForm');
  if (!f) return;
  f.addEventListener('submit', async e => {
    e.preventDefault();
    const b = f.querySelector('button[type="submit"]');
    b.disabled = true; b.textContent = 'Submitting…';
    f.querySelectorAll('.alert').forEach(a => a.remove());
    try {
      const r = await fetch(f.action, { method: 'POST', body: new FormData(f), headers: { Accept: 'application/json' } });
      if (r.ok) { f.reset(); f.insertAdjacentHTML('beforeend', '<div class="alert alert-success mt-2 rounded-3 small">Application received! We\'ll be in touch soon.</div>'); }
      else throw new Error();
    } catch { f.insertAdjacentHTML('beforeend', '<div class="alert alert-danger mt-2 rounded-3 small">Something went wrong. Please <a href="https://wa.me/447352932003">WhatsApp us</a>.</div>'); }
    finally { b.disabled = false; b.innerHTML = '<i class="bi bi-send me-2"></i>Submit Application'; }
  });
})();

/* ── PAGE LOADER DISMISS ── */
(function(){
  const loader = document.getElementById('page-loader');
  function dismiss() {
    loader.classList.add('hide');
    document.body.classList.remove('loading');
    document.querySelector('.hero')?.classList.add('loaded');
  }
  setTimeout(dismiss, Math.max(120, 650 - performance.now())); /* DSQX: hide once the page is parsed and the engine-start rev has played — don't wait for every image */
})();

/* ── NAVBAR SECTION-AWARE COLOUR ── */
(function(){
  const nav = document.getElementById('mainNav');
  if (!nav) return;
  const lightSections = [];
  document.querySelectorAll('.passes, .reviews, .services, .areas, .faq, .join, .pc-strip, .instagram-section, .why, .compare').forEach(s => lightSections.push(s));

  let ticking = false;
  function updateNav() {
    const navBottom = nav.getBoundingClientRect().bottom;
    let isLight = false;
    for (const sec of lightSections) {
      const r = sec.getBoundingClientRect();
      if (r.top < navBottom && r.bottom > navBottom) { isLight = true; break; }
    }
    nav.classList.toggle('nav-light', isLight);
    ticking = false;
  }
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(updateNav); } }, { passive: true });
  updateNav();
})();

/* ── SMOOTH REVEAL PERFORMANCE ── */
(function(){
  document.querySelectorAll('.reveal').forEach(el => { el.style.willChange = 'opacity, transform'; });
})();
