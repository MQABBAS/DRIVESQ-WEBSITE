// Student portal sign-in screens (student.html): redesign. Every field and button keeps working.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};const SHOT=process.env.SHOT||'';
async function open(vp,mobile,rows){const ctx=await b.newContext({viewport:vp,deviceScaleFactor:2,hasTouch:!!mobile,isMobile:!!mobile});const p=await ctx.newPage();p._e=[];p.on('pageerror',e=>p._e.push(e.message));
 const ACC=[{id:'a1',full_name:'Sam Student',phone:'07700900123',email:'s@x.com',status:'active',instructor_id:'i1',student_code:'STU1',created_at:new Date().toISOString()}];
 await p.route('**/*',async r=>{const u=new URL(r.request().url());
  if(u.href.includes('supabase')&&u.href.endsWith('.js'))return r.fulfill({path:'/tmp/claude-0/sbjs/package/dist/umd/supabase.js',contentType:'application/javascript'});
  if(u.pathname.startsWith('/rest/v1/')){const t=u.pathname.split('/')[3];const single=(r.request().headers()['accept']||'').includes('pgrst.object');let out=t==='student_accounts'?(rows===undefined?ACC:rows):[];return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(single?(out[0]||null):out)});}
  if(u.pathname.includes('/functions/')||u.pathname.includes('/auth/'))return r.fulfill({status:200,contentType:'application/json',body:'{}'});
  return u.hostname==='localhost'?r.continue():r.fulfill({status:200,body:''});});
 await p.goto('http://localhost:8765/student.html',{waitUntil:'domcontentloaded'});await p.waitForTimeout(2400);return p;}
let p=await open({width:390,height:844},true);
ok(await p.evaluate(()=>getComputedStyle(document.getElementById('landingView')).display!=='none'),'a signed-out student sees the new landing screen');
ok(await p.evaluate(()=>document.querySelectorAll('.st-tile').length===6),'the six "What\'s inside" tiles are there');
ok(await p.evaluate(()=>/Do Not Share This App/.test(document.getElementById('landingView').innerText)&&/100% free for active DriveSQ students/.test(document.getElementById('landingView').innerText)),'the "do not share" notice keeps its wording');
ok(await p.evaluate(()=>['loginPhone','loginErr','landingView','loginView','registerView','rName','rPhone','regSubmitBtn','regErr'].every(i=>document.getElementById(i))),'every field and screen the student code needs is still there');
if(SHOT)await p.screenshot({path:SHOT+'/s-landing.png',fullPage:false});
if(SHOT)await p.screenshot({path:SHOT+'/s-landing-full.png',fullPage:true});
await p.tap('.st-cta .st-btn');await p.waitForTimeout(900);
ok(await p.evaluate(()=>!document.getElementById('loginView').classList.contains('hidden')&&document.getElementById('landingView').classList.contains('hidden')),'Sign In opens the sign-in screen');
if(SHOT)await p.screenshot({path:SHOT+'/s-login.png'});
await p.tap('#st-loginBtn');await p.waitForTimeout(700);
ok(/enter your phone number/i.test(await p.evaluate(()=>document.getElementById('loginErr').innerText))&&await p.evaluate(()=>!document.getElementById('loginErr').classList.contains('hidden')),'empty number: the message shows');
ok(await p.evaluate(()=>document.getElementById('st-loginCard').classList.contains('shake')),'...and the card shakes');
await p.close();
// not found
p=await open({width:390,height:844},true,[]);await p.tap('.st-cta .st-btn');await p.waitForTimeout(500);await p.fill('#loginPhone','07000000000');await p.tap('#st-loginBtn');await p.waitForTimeout(1200);
ok(!(await p.evaluate(()=>document.getElementById('loginErr').classList.contains('hidden'))),'an unknown number gets an error message');await p.close();
// success (Enter key too)
p=await open({width:390,height:844},true);await p.tap('.st-cta .st-btn');await p.waitForTimeout(500);await p.fill('#loginPhone','07700900123');await p.press('#loginPhone','Enter');await p.waitForTimeout(1800);
ok(await p.evaluate(()=>!!localStorage.getItem('dsq_student')),'a known number signs in exactly as before (Enter key works too)');
const known=/Cannot read properties of null/;ok(!p._e.filter(e=>!known.test(e)).length,'no new page errors '+p._e.filter(e=>!known.test(e)).join('|'));await p.close();
// register screen
p=await open({width:390,height:844},true);await p.tap('.st-cta .st-ghost');await p.waitForTimeout(800);
ok(await p.evaluate(()=>!document.getElementById('registerView').classList.contains('hidden')&&['rName','rPhone','rEmail','rAddr','rCity','rPostcode'].every(i=>document.getElementById(i))),'Create Account opens the register form with all its fields');
if(SHOT)await p.screenshot({path:SHOT+'/s-register.png'});await p.close();
// desktop + reduced motion
p=await open({width:1280,height:800},false);if(SHOT)await p.screenshot({path:SHOT+'/s-desktop.png'});await p.close();
const ctx=await b.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});const q=await ctx.newPage();await q.route('**/*',r=>{const u=new URL(r.request().url());if(u.href.includes('supabase')&&u.href.endsWith('.js'))return r.fulfill({path:'/tmp/claude-0/sbjs/package/dist/umd/supabase.js',contentType:'application/javascript'});return u.hostname==='localhost'?r.continue():r.fulfill({status:200,body:''});});await q.goto('http://localhost:8765/student.html',{waitUntil:'domcontentloaded'});await q.waitForTimeout(800);
ok(await q.evaluate(()=>getComputedStyle(document.querySelector('.st-glow.a')).animationName==='none'),'reduced motion: the background animation stops');await ctx.close();
console.log(f?'FAILED':'ALL PASS');await b.close();})();
