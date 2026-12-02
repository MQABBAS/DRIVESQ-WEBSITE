// App Store strip at the very top of every learner booking form (homepage wizard, area-page card + full form, other booking forms); not on ADI pages or in the app.
const {chromium}=require('playwright');
const APP='https://apps.apple.com/gb/app/id6840467373';
(async()=>{const b=await chromium.launch();let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};
const IP='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1',AN='Mozilla/5.0 (Linux; Android 13) Chrome/120 Mobile';
async function open(url,ua,cap){const c=await b.newContext({userAgent:ua,viewport:{width:ua?390:1200,height:900}});const p=await c.newPage();p._e=[];p.on('pageerror',e=>p._e.push(e.message));
 if(cap)await p.addInitScript(()=>{window.Capacitor={isNativePlatform:()=>true}});
 await p.addInitScript(()=>localStorage.setItem('dsq_cookie_consent','rejected'));
 await p.route('**/*',r=>{const u=new URL(r.request().url());return u.hostname==='localhost'?r.continue():r.fulfill({status:200,body:u.hostname.includes('supabase')?'[]':''})});
 await p.goto('http://localhost:8765'+url,{waitUntil:'load'});await p.waitForTimeout(2500);return p}
const info=(p,sel)=>p.evaluate((sel)=>{const t=document.querySelector(sel);if(!t)return null;const a=t.previousElementSibling;const bar=a&&a.hasAttribute&&a.hasAttribute('data-dsq-appbar')?a:null;const n=document.querySelectorAll('[data-dsq-appbar]').length;return{has:!!bar,href:bar&&bar.querySelector('a.bdg').href,n,vis:!!bar&&bar.offsetParent!==null,hs:document.documentElement.scrollWidth<=innerWidth+1,txt:bar&&bar.textContent}},sel);
// 1. homepage wizard
let p=await open('/',IP);let r=await info(p,'[data-dsqx-wiz]');const hero=await info(p,'[data-dsqx-bc]');ok(hero&&hero.has&&hero.href===APP,'homepage: strip also sits above the hero booking card at the top of the page');ok(r&&r.n===2,'homepage: exactly two strips (hero card + wizard), none inside a hidden form ('+(r&&r.n)+')');
ok(r&&r.has&&r.vis&&r.href===APP,'homepage: strip sits directly above the "Book in 60 seconds" wizard, links to the App Store');ok(r&&r.hs,'homepage: no sideways scroll');ok(!p._e.length,'homepage: no JS errors '+p._e.slice(0,1));await p.close();
// 2. area page: 60-second card (+ full form inside it)
p=await open('/driving-lessons-bury.html',IP);r=await info(p,'.dsq-bc');
ok(r&&r.has&&r.vis&&r.href===APP,'area page: strip directly above the booking card');ok(r&&r.n===1,'area page: exactly one strip for the card and its full form ('+(r&&r.n)+')');ok(!p._e.length,'area page: no JS errors '+p._e.slice(0,1));
const tabsOk=await p.evaluate(()=>!!document.querySelector('.dsq-bc [data-bc="quick"]')&&!!document.querySelector('.dsq-bc [data-bc="form"]'));ok(tabsOk,'area page: the card\'s tabs are untouched');await p.close();
// 3. another booking form (formspree)
p=await open('/automatic-driving-lessons-altrincham.html',IP);const k=await p.evaluate(()=>{const fs=[...document.querySelectorAll('form[action*="formspree.io"]')].filter(f=>!f.closest('.dsq-bc,[data-dsqx-wiz]'));return fs.map(f=>{const a=f.previousElementSibling;return !!(a&&a.hasAttribute&&a.hasAttribute('data-dsq-appbar'))})});
console.log('other forms:',JSON.stringify(k));ok(k.every(Boolean),'other booking forms each have the strip on top ('+k.length+' found)');await p.close();
// 4. Android / in-app / ADI
p=await open('/driving-lessons-bury.html',AN);r=await info(p,'.dsq-bc');ok(r&&r.has&&r.href===APP&&/Android: use the Portal/.test(r.txt),'android: badge shown with the Portal note');await p.close();
p=await open('/driving-lessons-bury.html',IP,true);ok((await p.evaluate(()=>document.querySelectorAll('[data-dsq-appbar]').length))===0,'inside the iPhone app: hidden');await p.close();
p=await open('/adi-part-3-training-booking.html',IP);ok((await p.evaluate(()=>document.querySelectorAll('[data-dsq-appbar]').length))===0,'ADI instructor-training page: no strip');await p.close();
await b.close();console.log(f?'FAILED '+f:'ALL PASS');process.exit(f?1:0)})();
