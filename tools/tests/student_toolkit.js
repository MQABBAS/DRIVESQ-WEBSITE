// Student portal: short weekly guide that disappears on "Got it" with a sound, the pass-first-time toolkit, the block shown on the calendar, "Ask my instructor" (portal + WhatsApp).
const {chromium}=require('playwright');
const B='/tmp/claude-0/bs/node_modules/';
const SHOT='/tmp/claude-0/-home-user/a8c8ccfe-9b12-5e9c-89d0-adbeaace9e5e/scratchpad/cal/';
(async()=>{const b=await chromium.launch();let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};
const posts=[],pushes=[];
const today=new Date().toISOString().slice(0,10);
const ledger=[{kind:'purchase',hours:10,amount:330,entry_date:'2026-11-01',created_at:'2026-11-01T10:00:00Z',excluded:false},{kind:'lesson',hours:-2,amount:0,entry_date:'2026-11-10',lesson_date:'2026-11-10',created_at:'2026-11-10T10:00:00Z',excluded:false},{kind:'lesson',hours:-2,amount:0,entry_date:'2026-11-17',lesson_date:'2026-11-17',created_at:'2026-11-17T10:00:00Z',excluded:false}];
const ctx=await b.newContext({viewport:{width:390,height:900},hasTouch:true,isMobile:true});const p=await ctx.newPage();p._e=[];p.on('pageerror',e=>p._e.push(e.message));
await p.route('**/*',async r=>{const u=new URL(r.request().url()),m=r.request().method();
 if(u.href.includes('supabase')&&u.href.endsWith('.js'))return r.fulfill({path:'/tmp/claude-0/sbjs/package/dist/umd/supabase.js',contentType:'application/javascript'});
 if(/bootstrap@[0-9.]+\/dist\/css\/bootstrap(\.min)?\.css/.test(u.href))return r.fulfill({path:B+'bootstrap/dist/css/bootstrap.min.css',contentType:'text/css'});
 if(/bootstrap-icons[^/]*\/font\/bootstrap-icons(\.min)?\.css/.test(u.href))return r.fulfill({path:B+'bootstrap-icons/font/bootstrap-icons.css',contentType:'text/css'});
 if(/bootstrap-icons\.woff2?/.test(u.href))return r.fulfill({path:B+'bootstrap-icons/font/fonts/'+u.pathname.split('/').pop(),contentType:'font/woff2'});
 if(u.pathname.startsWith('/rest/v1/')){const t=u.pathname.split('/')[3];const single=(r.request().headers()['accept']||'').includes('pgrst.object');
  if(m==='POST'){posts.push({t,body:r.request().postData()});return r.fulfill({status:201,contentType:'application/json',body:'[]'})}
  if(m!=='GET')return r.fulfill({status:204,body:''});
  let rr=[];
  if(t==='student_accounts')rr=[{id:'a1',full_name:'Sam Student',phone:'07700900123',instructor_id:'i1',status:'active'}];
  if(t==='instructors')rr=[{id:'i1',full_name:'Dana Instructor',phone:'07700900001',status:'approved'}];
  if(t==='student_credit_settings')rr=[{show_on_portal:true}];
  if(t==='student_credit_ledger')rr=ledger;
  if(t==='student_test_dates')rr=[{theory_test_date:null,practical_test_date:new Date(Date.now()+10*864e5).toISOString().slice(0,10)}];
  return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(single?(rr[0]||null):rr)});}
 if(u.pathname.includes('/functions/')){pushes.push(r.request().postData());return r.fulfill({status:200,contentType:'application/json',body:'{"ok":true}'})}
 if(u.pathname.includes('/auth/'))return r.fulfill({status:200,contentType:'application/json',body:'{}'});
 return u.hostname==='localhost'?r.continue():r.fulfill({status:200,body:''});});
await p.addInitScript(()=>{localStorage.setItem('dsq_cookie_consent','rejected');const x={id:'a1',name:'Sam Student',phone:'07700900123',instructor_id:'i1'};localStorage.setItem('dsq_student',JSON.stringify(x));sessionStorage.setItem('dsq_student',JSON.stringify(x));
 window.__dings=0;});
await p.goto('http://localhost:8765/student.html',{waitUntil:'domcontentloaded'});await p.waitForTimeout(4000);
await p.evaluate(()=>{const st=document.createElement('style');st.textContent='#dwOv,.dsq-overlay{display:none!important}';document.head.appendChild(st);window.sfxBooking=function(){window.__dings++}});
// ---- 1. the weekly guide
const g=await p.evaluate(()=>{const c=document.querySelector('#homeGuideCard .dg-card');if(!c)return null;const more=c.querySelector('.dg-more');return{text:c.innerText.replace(/\s+/g,' '),moreHidden:getComputedStyle(more).display==='none',len:c.innerText.length,btns:[...c.querySelectorAll('.dg-btn')].map(x=>x.textContent.trim())}});
ok(g&&g.moreHidden&&g.len<420&&/This week:/.test(g.text)&&/Try this/.test(g.text),'the weekly guide on Home is short: goal + one tip, the notes are hidden ('+(g&&g.len)+' characters)');
ok(g&&g.btns.join('|')==='👍 Got it|Read more|📚 All guides','buttons: Got it / Read more / All guides');
await p.screenshot({path:SHOT+'guide-short.png'});
await p.click('#homeGuideCard [data-g="more"]');await p.waitForTimeout(250);
ok(await p.evaluate(()=>getComputedStyle(document.querySelector('#homeGuideCard .dg-more')).display!=='none'&&/Source:/.test(document.querySelector('#homeGuideCard').innerText)),'"Read more" shows the full notes');
await p.evaluate(()=>{window.__dings=0});
await p.click('#homeGuideCard [data-g="read"]');await p.waitForTimeout(900);
ok(await p.evaluate(()=>window.__dings>=1),'"Got it" plays a sound');
ok(await p.evaluate(()=>!document.querySelector('#homeGuideCard .dg-card')&&document.getElementById('homeGuideCard').innerHTML.trim()===''),'and the guide card is removed from the page');
await p.reload({waitUntil:'domcontentloaded'});await p.waitForTimeout(3500);
ok(await p.evaluate(()=>!document.querySelector('#homeGuideCard .dg-card')),'it stays gone after reopening (until next Monday\'s guide)');
await p.evaluate(()=>{const st=document.createElement('style');st.textContent='#dwOv,.dsq-overlay{display:none!important}';document.head.appendChild(st);window.sfxBooking=function(){window.__dings++}});
// ---- 2. calendar: block + ask
await p.evaluate(()=>switchTab('calendar'));await p.waitForTimeout(2200);
const bk=await p.evaluate(()=>{const c=document.querySelector('.cal-block');return c?c.innerText.replace(/\s+/g,' '):null});
ok(bk&&/Your lesson block/.test(bk)&&/6h left/.test(bk)&&/Done 4h/.test(bk)&&/Block 10h/.test(bk),'the calendar shows the lesson block with hours done, left and total ('+bk+')');
ok(await p.evaluate(()=>!!document.querySelector('#calAsk .ask-chip')&&document.querySelectorAll('#calAsk .ask-chip').length===6),'the calendar has "Ask my instructor" with 6 quick reasons');
await p.click('#calAsk .ask-chip[data-r="hours"]');
const wa=await p.evaluate(()=>document.querySelector('#calAsk .ask-wa').href);
ok(/^https:\/\/wa\.me\/447700900001\?text=/.test(wa)&&/update%20my%20lesson%20hours/.test(wa),'WhatsApp button has the message ready');
posts.length=0;pushes.length=0;
await p.fill('#calAsk .ask-in','I have 6 hours left.');await p.click('#calAsk .ask-send');await p.waitForTimeout(900);
const m=posts.find(x=>x.t==='student_messages');
ok(m&&/update my lesson hours/.test(m.body)&&/6 hours left/.test(m.body)&&/"sender":"student"/.test(m.body)&&pushes.some(x=>x&&/"tab":"students"/.test(x)),'"Send in the app" messages the instructor and sends a push alert');
await p.screenshot({path:SHOT+'calendar-block.png',fullPage:false});
// ---- 3. toolkit
await p.evaluate(()=>{switchTab('learn');setLearnSection('tools')});await p.waitForTimeout(1200);
const tk=await p.evaluate(()=>({top:!!document.getElementById('tkTop'),items:document.querySelectorAll('#tkReady .tk-it').length,plan:(document.querySelector('.tk-stage')||{}).innerText,breath:!!document.getElementById('tkOrb'),hazard:/Hazard perception tips/.test(document.getElementById('toolsContent').innerText),ask:!!document.querySelector('#tkAsk .ask-chip')}));
ok(tk.top&&tk.items===13&&tk.breath&&tk.hazard&&tk.ask,'Tools has the pass-first-time toolkit: readiness checklist (13), plan, breathing, hazard tips, ask card');
ok(/DAYS TO GO/i.test(tk.plan||'')&&/(10)/.test((tk.plan||'').replace(/\s+/g,' ')),'the plan counts down to the test date ('+(tk.plan||'').replace(/\s+/g,' ').slice(0,60)+')');
await p.click('#tkReady .tk-it');await p.click('#tkReady .tk-it:nth-of-type(2)').catch(()=>{});
const pct=await p.evaluate(()=>document.querySelector('#tkReady b').textContent);
ok(parseInt(pct)>0,'ticking a readiness item moves the percentage ('+pct+')');
await p.reload({waitUntil:'domcontentloaded'});await p.waitForTimeout(3500);
await p.evaluate(()=>{const st=document.createElement('style');st.textContent='#dwOv,.dsq-overlay{display:none!important}';document.head.appendChild(st);switchTab('learn');setLearnSection('tools')});await p.waitForTimeout(1000);
ok(await p.evaluate(()=>parseInt(document.querySelector('#tkReady b').textContent)>0),'the ticks are remembered');
await p.click('#tkBreathBtn');await p.waitForTimeout(400);
ok(await p.evaluate(()=>/Breathe in/.test(document.getElementById('tkOrb').textContent)&&document.getElementById('tkBreathBtn').textContent==='Stop'),'the breathing tool starts ("Breathe in")');
await p.click('#tkBreathBtn');
await p.click('#tkGuides');await p.waitForTimeout(400);
ok(await p.evaluate(()=>document.querySelectorAll('.dg-row').length>=12),'"Open all weekly guides" lists every guide');
await p.screenshot({path:SHOT+'toolkit.png'});
ok(p._e.length===0,'no page errors '+JSON.stringify(p._e.slice(0,2)));
console.log(f?'FAILED':'ALL PASS');await b.close();})();
