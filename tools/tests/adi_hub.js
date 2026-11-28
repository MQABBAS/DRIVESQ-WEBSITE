// Instructor portal: ADI Part 3 & Knowledge hub.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};const SHOT=process.env.SHOT||'';
const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*',async r=>{const u=new URL(r.request().url());if(u.href.includes('supabase')&&u.href.endsWith('.js'))return r.fulfill({path:'/tmp/claude-0/sbjs/package/dist/umd/supabase.js',contentType:'application/javascript'});
 if(u.pathname.startsWith('/rest/v1/')){const single=(r.request().headers()['accept']||'').includes('pgrst.object');return r.fulfill({status:200,contentType:'application/json',body:single?'null':'[]'});}
 if(u.pathname.includes('/functions/')||u.pathname.includes('/auth/'))return r.fulfill({status:200,contentType:'application/json',body:'{}'});
 const B='/tmp/claude-0/bs/node_modules/';if(/bootstrap@5\.3\.3\/dist\/css\/bootstrap\.min\.css/.test(u.href))return r.fulfill({path:B+'bootstrap/dist/css/bootstrap.min.css',contentType:'text/css'});if(/bootstrap-icons@1\.11\.3\/font\/bootstrap-icons\.css/.test(u.href))return r.fulfill({path:B+'bootstrap-icons/font/bootstrap-icons.css',contentType:'text/css'});if(/bootstrap-icons\.woff2?/.test(u.href))return r.fulfill({path:B+'bootstrap-icons/font/fonts/'+u.pathname.split('/').pop(),contentType:'font/woff2'});
 return u.hostname==='localhost'?r.continue():r.fulfill({status:200,body:''});});
await p.addInitScript(()=>{localStorage.setItem('dsq_instructor',JSON.stringify({id:'i1',name:'Test Instructor',badge:'A12345',type:'ADI',phone:'07700900001',email:'t@x.com',area:'M1'}));localStorage.setItem('dsq_cookie_consent','rejected');});
await p.goto('http://localhost:8765/dashboard.html',{waitUntil:'domcontentloaded'});await p.waitForTimeout(2500);
const base=errs.slice();
ok(await p.evaluate(()=>!!document.getElementById('tab-adi')&&!!document.getElementById('mob-adi')),'tab buttons exist (desktop + phone)');
await p.evaluate(()=>switchTab('adi'));await p.waitForTimeout(400);
ok(await p.evaluate(()=>!document.getElementById('panel-adi').classList.contains('hidden')&&document.querySelectorAll('.ah-sec').length===16),'the tab opens with 16 sections');
ok(await p.evaluate(()=>document.getElementById('panel-cal').classList.contains('hidden')),'other panels hide');
ok(await p.evaluate(()=>!!document.getElementById('ahPop')&&/Booking ADI Part 3 training/.test(document.getElementById('ahPop').textContent)&&!!document.querySelector('#tab-adi .ah-dot')),'a small training notification shows, plus a dot on the tab');
ok(await p.evaluate(()=>{const a=[...document.querySelectorAll('#ah-guides .ah-guides a')];return a.length>=20&&a.every(x=>x.getAttribute('href').endsWith('.html'))}),'the DriveSQ guides list links to 20+ guide pages');
const hrefs=await p.evaluate(()=>[...document.querySelectorAll('#ah-guides .ah-guides a')].map(a=>a.getAttribute('href')));const fs=require('fs');const bad=hrefs.filter(h=>!fs.existsSync('.'+h));ok(bad.length===0,'every guide link points at a real page '+JSON.stringify(bad));
// scorer maths
const score=async arr=>{await p.evaluate(a=>{document.getElementById('ah-scorer').open=true;const bs=[...document.querySelectorAll('#ahScore .ah-btns')];bs.forEach((g,i)=>g.querySelector('[data-v="'+a[i]+'"]').click());},arr)};
await score([2,2,2,2, 2,2,2,2,2, 2,2,2,2,2,2,2,2]);let r=await p.evaluate(()=>DSQAdi.calc());ok(r.tot===34&&r.grade==='Grade B','34 marks -> Grade B ('+r.tot+' '+r.grade+')');
await score([3,3,3,3, 3,3,3,3,3, 2,2,2,2,2,2,2,2]);r=await p.evaluate(()=>DSQAdi.calc());ok(r.tot===43+ (r.tot-43)&&r.tot>=43&&r.grade==='Grade A','high marks -> Grade A ('+r.tot+')');
await score([3,3,3,3, 1,1,1,1,1, 3,3,3,3,3,3,3,3]);r=await p.evaluate(()=>DSQAdi.calc());ok(r.cat[1]===5&&r.grade==='Fail'&&r.tot>=31,'risk management 5/15 forces a Fail even with total '+r.tot);
await score([2,2,2,2, 2,2,2,2,2, 2,2,2,2,2,2,2,2]);await p.evaluate(()=>{const c=document.getElementById('ahStop');c.checked=true;c.dispatchEvent(new Event('change'))});r=await p.evaluate(()=>DSQAdi.calc());ok(r.grade==='Fail','stopped for danger -> Fail');
await p.evaluate(()=>{const c=document.getElementById('ahStop');c.checked=false;c.dispatchEvent(new Event('change'))});
// save + persistence
await p.evaluate(()=>{document.getElementById('ahNote').value='Test pupil';document.getElementById('ahSave').click()});
ok(await p.evaluate(()=>document.querySelectorAll('#ahLog .ah-log > div').length===1),'a saved lesson appears in the log');
// checklist
await p.evaluate(()=>{document.getElementById('ah-checklist').open=true;document.querySelector('.ah-check[data-ck]').click()});
ok(await p.evaluate(()=>/^1 of/.test(document.getElementById('ahChkTxt').textContent)),'checklist tick counts');
// deadlines
await p.evaluate(()=>{const e=document.getElementById('ahP1');e.value='2026-01-15';e.dispatchEvent(new Event('change'))});
ok(await p.evaluate(()=>/15 January 2028/.test(document.getElementById('ahDates').textContent)),'Part 1 + 2 years = 15 January 2028');
await p.evaluate(()=>document.getElementById('ahPopX').click());ok(await p.evaluate(()=>!document.getElementById('ahPop')&&!document.querySelector('#tab-adi .ah-dot')),'dismissing removes the notice and the dot');
// reload persistence
await p.reload({waitUntil:'domcontentloaded'});await p.waitForTimeout(2200);await p.evaluate(()=>switchTab('adi'));await p.waitForTimeout(300);
ok(await p.evaluate(()=>document.querySelectorAll('#ahLog .ah-log > div').length===1&&document.getElementById('ahP1').value==='2026-01-15'&&/^1 of/.test(document.getElementById('ahChkTxt').textContent)),'log, date and ticks survive a reload');
// nav chip
await p.evaluate(()=>document.querySelector('#ahNav [data-go="costs"]').click());await p.waitForTimeout(300);
ok(await p.evaluate(()=>document.getElementById('ah-costs').open&&/£743/.test(document.getElementById('ah-costs').textContent)),'nav chip opens Costs and shows £743');
ok(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),'no sideways scroll on a phone');
const nw=errs.filter(e=>!base.includes(e));ok(nw.length===0,'no new page errors '+JSON.stringify(nw));
if(SHOT){const sh=async(n,id)=>{await p.evaluate(i=>{document.getElementById('panel-adi').scrollIntoView();if(i){const d=document.getElementById('ah-'+i);d.open=true;d.scrollIntoView()}},id);await p.waitForTimeout(500);await p.screenshot({path:SHOT+'/adi-'+n+'.png'})};
 await p.evaluate(()=>{switchTab('adi')});await p.waitForTimeout(500);await p.screenshot({path:SHOT+'/adi-top.png'});await sh('marking','marking');await sh('scorer','scorer');await sh('licence','licence');await sh('know','know');}
console.log(f?'FAILED':'ALL PASS');await b.close();})();
