// Instructor portal login screen (dashboard.html): redesign, tabs, error + success, no stray yellow note.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};const SHOT=process.env.SHOT||'';
async function open(vp,mobile){const ctx=await b.newContext({viewport:vp,deviceScaleFactor:2,hasTouch:!!mobile,isMobile:!!mobile});const p=await ctx.newPage();p._e=[];p.on('pageerror',e=>p._e.push(e.message));
 const INSTR=[{id:'i1',full_name:'Test Instructor',badge_number:'A12345',badge_type:'ADI',status:'approved',phone:'07700900001',email:'t@x.com',area:'M1',password_hash:Buffer.from('rightpass').toString('base64')},{id:'i2',full_name:'Pending Pat',badge_number:'P11111',status:'pending',password_hash:Buffer.from('x').toString('base64')}];
 await p.route('**/*',async r=>{const u=new URL(r.request().url());
  if(u.href.includes('supabase')&&u.href.endsWith('.js'))return r.fulfill({path:'/tmp/claude-0/sbjs/package/dist/umd/supabase.js',contentType:'application/javascript'});
  if(u.pathname.startsWith('/rest/v1/')){const t=u.pathname.split('/')[3];let rows=t==='instructors'?INSTR:[];const bn=u.searchParams.get('badge_number');if(bn)rows=rows.filter(x=>'eq.'+x.badge_number===bn);const single=(r.request().headers()['accept']||'').includes('pgrst.object');return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(single?(rows[0]||null):rows)});}
  if(u.pathname.includes('/functions/')||u.pathname.includes('/auth/'))return r.fulfill({status:200,contentType:'application/json',body:'{}'});
  return u.hostname==='localhost'?r.continue():r.fulfill({status:200,body:''});});
 await p.goto('http://localhost:8765/dashboard.html',{waitUntil:'domcontentloaded'});await p.waitForTimeout(2600);return p;}
let p=await open({width:390,height:844},true);
const vis=await p.evaluate(()=>getComputedStyle(document.querySelector('#loginOverlay')).display);ok(vis!=='none','the login screen is shown to a signed-out instructor');
ok(await p.evaluate(()=>!/Ashton-under-Lyne|DVSA car test centre/.test(document.querySelector('#loginOverlay').innerText)),'the yellow Ashton note is gone from the login screen');
ok(await p.evaluate(()=>!document.querySelector('#loginOverlay [role=note]')),'...and there is no yellow note box at all');
ok(await p.evaluate(()=>['lo-badge','lo-pass','lo-loginBtn','lo-loginMsg','lo-tabLogin','lo-tabReg','lo-loginCard','lo-regCard'].every(i=>document.getElementById(i))),'every field, button and card the login code needs is still there');
if(SHOT)await p.screenshot({path:SHOT+'/m-login.png'});
// show/hide password
await p.fill('#lo-pass','secret');await p.tap('.lo-eye');ok(await p.evaluate(()=>document.getElementById('lo-pass').type==='text'),'the eye button shows the password');await p.tap('.lo-eye');ok(await p.evaluate(()=>document.getElementById('lo-pass').type==='password'),'...and hides it again');
// wrong badge
await p.fill('#lo-badge','z99999');await p.fill('#lo-pass','nope');await p.tap('#lo-loginBtn');await p.waitForTimeout(900);
ok(/Badge number not found/.test(await p.evaluate(()=>document.getElementById('lo-loginMsg').innerText)),'unknown badge: clear message');ok(await p.evaluate(()=>document.getElementById('lo-loginCard').classList.contains('shake')),'...and the card shakes');
ok(await p.evaluate(()=>!document.getElementById('lo-loginBtn').disabled&&/Sign In to Portal/.test(document.getElementById('lo-loginBtn').innerText)),'the button is usable again');
// wrong password
await p.fill('#lo-badge','a12345');await p.fill('#lo-pass','wrong');await p.tap('#lo-loginBtn');await p.waitForTimeout(800);ok(/Incorrect password/.test(await p.evaluate(()=>document.getElementById('lo-loginMsg').innerText)),'right badge, wrong password: refused');
// pending
await p.fill('#lo-badge','p11111');await p.fill('#lo-pass','x');await p.tap('#lo-loginBtn');await p.waitForTimeout(800);ok(/pending admin approval/.test(await p.evaluate(()=>document.getElementById('lo-loginMsg').innerText)),'a pending account is told to wait for approval');
// tabs
await p.tap('#lo-tabReg');await p.waitForTimeout(600);ok(await p.evaluate(()=>getComputedStyle(document.getElementById('lo-regCard')).display!=='none'&&getComputedStyle(document.getElementById('lo-loginCard')).display==='none'&&document.getElementById('lo-seg').dataset.tab==='register'),'Register tab: the register card shows and the thumb slides across');
if(SHOT)await p.screenshot({path:SHOT+'/m-register.png'});
await p.tap('#lo-tabLogin');await p.waitForTimeout(500);ok(await p.evaluate(()=>getComputedStyle(document.getElementById('lo-loginCard')).display!=='none'&&document.getElementById('lo-seg').dataset.tab==='login'),'Sign In tab brings the login back');
// success
await p.fill('#lo-badge','a12345');await p.fill('#lo-pass','rightpass');await p.tap('#lo-loginBtn');await p.waitForTimeout(700);
ok(await p.evaluate(()=>{const v=localStorage.getItem('dsq_instructor');return !!v&&JSON.parse(v).badge==='A12345'}),'the right badge and password sign in exactly as before (session saved)');
const known=/Cannot read properties of null \(reading 'id'\)/;ok(!p._e.filter(e=>!known.test(e)).length,'no new page errors '+p._e.filter(e=>!known.test(e)).join('|')+(p._e.some(e=>known.test(e))?' (one older dashboard error with empty test data is ignored)':''));await p.context().close();
// desktop look
p=await open({width:1280,height:800},false);if(SHOT)await p.screenshot({path:SHOT+'/d-login.png'});ok(await p.evaluate(()=>document.querySelector('.lo-card').getBoundingClientRect().width<=460),'on a laptop the card stays neatly centred and narrow');await p.context().close();
// reduced motion
const ctx=await b.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});const q=await ctx.newPage();await q.route('**/*',r=>{const u=new URL(r.request().url());if(u.href.includes('supabase')&&u.href.endsWith('.js'))return r.fulfill({path:'/tmp/claude-0/sbjs/package/dist/umd/supabase.js',contentType:'application/javascript'});return u.hostname==='localhost'?r.continue():r.fulfill({status:200,body:''});});await q.goto('http://localhost:8765/dashboard.html',{waitUntil:'domcontentloaded'});await q.waitForTimeout(800);
ok(await q.evaluate(()=>getComputedStyle(document.querySelector('.lo-glow.a')).animationName==='none'),'reduced motion: the background animation stops');await ctx.close();
console.log(f?'FAILED':'ALL PASS');await b.close();})();
