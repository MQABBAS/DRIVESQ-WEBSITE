// Homepage booking section: animated app showcase at the top (iPhone/desktop: App Store button; Android: Portal link; not inside the app)
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};
const cases=[['iphone','Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1',false],['desktop',undefined,false],['android','Mozilla/5.0 (Linux; Android 13) Chrome/120 Mobile',false],['in-app','Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15',true]];
for(const [n,ua,cap] of cases){const c=await b.newContext({userAgent:ua,viewport:{width:n==='desktop'?1280:390,height:900}});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 if(cap)await p.addInitScript(()=>{window.Capacitor={isNativePlatform:()=>true}});
 await p.addInitScript(()=>localStorage.setItem('dsq_cookie_consent','rejected'));
 await p.route('**/*',r=>{const u=new URL(r.request().url());return u.hostname==='localhost'?r.continue():r.abort()});
 await p.goto('http://localhost:8765/',{waitUntil:'domcontentloaded'});await p.waitForTimeout(1800);
 const r=await p.evaluate(()=>{const s=document.querySelector('#book-60 .dsq-as');const first=document.querySelector('#book-60 .container').firstElementChild;return{has:!!s,first:first&&first.id,bdg:(document.querySelector('.dsq-as a.bdg')||{}).href||'',pb:(document.querySelector('.dsq-as a.pb')||{}).getAttribute&&(document.querySelector('.dsq-as a.pb')||{getAttribute(){}}).getAttribute('href'),screens:document.querySelectorAll('.dsq-as .dsq-sc').length,txt:(s||{}).textContent||'',hs:document.documentElement.scrollWidth<=innerWidth+1}});
 if(n==='android'){ok(r.has&&r.pb==='/portal.html'&&r.bdg==='https://apps.apple.com/gb/app/id6840467373',n+': App Store badge AND the Portal link')}
 else if(n==='in-app'){ok(!r.has,n+': hidden inside the app')}
 else{ok(r.has&&r.first==='dsqAppShow'&&r.bdg==='https://apps.apple.com/gb/app/id6840467373',n+': first thing in the booking section, App Store link');ok(r.screens===4,n+': 4 animated screens');ok(/Confirm your lessons/.test(r.txt)&&/Learning resources/.test(r.txt)&&/Practical guides/.test(r.txt)&&/Book and request lessons/.test(r.txt),n+': booking, confirmation, learning, practical');}
 if(n!=='in-app'){const ov=await p.evaluate(()=>{const R=e=>e.getBoundingClientRect();const ph=document.querySelector('.dsq-as .dsq-ph'),ch=document.querySelectorAll('.dsq-as .dsq-chips span'),cta=document.querySelector('.dsq-as .dsq-as-cta'),h=document.querySelector('.dsq-as h3');if(!ph||!ch.length)return null;const p=R(ph);let bad=0;ch.forEach(c=>{const r=R(c);if(r.top<p.bottom-10&&r.bottom>p.top+10&&r.left<p.right&&r.right>p.left)bad++});return{bad,chips:ch.length}});ok(ov&&ov.chips===3&&ov.bad===0,n+': the 3 chips sit clear of the phone (overlapping: '+(ov&&ov.bad)+')')}
 ok(r.hs,n+': no sideways scroll');ok(!errs.length,n+': no JS errors '+errs.slice(0,1));
 await c.close()}
await b.close();console.log(f?'FAILED '+f:'ALL PASS');process.exit(f?1:0)})();
