// Gift vouchers: admin gives a £330 / 10 hour voucher; the student sees it on their profile (and a note on Home) and can ask the instructor to add it.
const {chromium}=require('playwright');
const B='/tmp/claude-0/bs/node_modules/';
const SHOT='/tmp/claude-0/-home-user/a8c8ccfe-9b12-5e9c-89d0-adbeaace9e5e/scratchpad/cal/';
(async()=>{const b=await chromium.launch();let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};
// ---------- A. the student's profile
const posts=[],pushes=[];let vouchers=[{id:'v1',code:'GV-ABC234',amount:330,hours:10,from_name:'Mum and Dad',status:'active',expires_on:null,created_at:new Date().toISOString(),used_at:null}];
const ctx=await b.newContext({viewport:{width:390,height:900},hasTouch:true,isMobile:true});const p=await ctx.newPage();p._e=[];p.on('pageerror',e=>p._e.push(e.message));
await p.route('**/*',async r=>{const u=new URL(r.request().url()),m=r.request().method();
 if(u.href.includes('supabase')&&u.href.endsWith('.js'))return r.fulfill({path:'/tmp/claude-0/sbjs/package/dist/umd/supabase.js',contentType:'application/javascript'});
 if(/bootstrap@[0-9.]+\/dist\/css\/bootstrap(\.min)?\.css/.test(u.href))return r.fulfill({path:B+'bootstrap/dist/css/bootstrap.min.css',contentType:'text/css'});
 if(/bootstrap-icons[^/]*\/font\/bootstrap-icons(\.min)?\.css/.test(u.href))return r.fulfill({path:B+'bootstrap-icons/font/bootstrap-icons.css',contentType:'text/css'});
 if(/bootstrap-icons\.woff2?/.test(u.href))return r.fulfill({path:B+'bootstrap-icons/font/fonts/'+u.pathname.split('/').pop(),contentType:'font/woff2'});
 if(u.pathname.includes('/rest/v1/rpc/dsq_my_vouchers'))return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(vouchers)});
 if(u.pathname.startsWith('/rest/v1/')){const t=u.pathname.split('/')[3];const single=(r.request().headers()['accept']||'').includes('pgrst.object');
  if(m==='POST'){posts.push({t,body:r.request().postData()});return r.fulfill({status:201,contentType:'application/json',body:'[]'})}
  if(m!=='GET')return r.fulfill({status:204,body:''});
  let rr=[];if(t==='student_accounts')rr=[{id:'a1',full_name:'Sam Student',phone:'07700900123',instructor_id:'i1',status:'active'}];if(t==='instructors')rr=[{id:'i1',full_name:'Dana Instructor',phone:'07700900001',status:'approved'}];
  return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(single?(rr[0]||null):rr)});}
 if(u.pathname.includes('/functions/')){pushes.push(r.request().postData());return r.fulfill({status:200,contentType:'application/json',body:'{"ok":true}'})}
 if(u.pathname.includes('/auth/'))return r.fulfill({status:200,contentType:'application/json',body:'{}'});
 return u.hostname==='localhost'?r.continue():r.fulfill({status:200,body:''});});
await p.addInitScript(()=>{localStorage.setItem('dsq_cookie_consent','rejected');const x={id:'a1',name:'Sam Student',phone:'07700900123',instructor_id:'i1'};localStorage.setItem('dsq_student',JSON.stringify(x));sessionStorage.setItem('dsq_student',JSON.stringify(x))});
await p.goto('http://localhost:8765/student.html',{waitUntil:'domcontentloaded'});await p.waitForTimeout(4200);
await p.evaluate(()=>{const st=document.createElement('style');st.textContent='#dwOv,.dsq-overlay{display:none!important}';document.head.appendChild(st)});
const home=await p.evaluate(()=>(document.getElementById('homeVoucherNote').innerText||'').replace(/\s+/g,' '));
ok(/You have a gift voucher/.test(home)&&/£330/.test(home)&&/10 hours/.test(home),'Home shows a small notice: "'+home.slice(0,70)+'"');
await p.evaluate(()=>switchTab('profile'));await p.waitForTimeout(900);
ok(await p.evaluate(()=>!!document.querySelector('#profVoucher .gv-wrap')),'a new voucher arrives wrapped: "Tap to open your gift"');
await p.screenshot({path:SHOT+'voucher-wrapped.png'});
await p.click('#profVoucher .gv-wrap');await p.waitForTimeout(250);
ok(await p.evaluate(()=>document.querySelectorAll('.gv-conf').length>10),'opening it throws confetti');
await p.waitForTimeout(1500);
ok(await p.evaluate(()=>!document.querySelector('#profVoucher .gv-wrap')&&/£330/.test(document.querySelector('#profVoucher .gv-amt').innerText)),'the wrapping goes away and the amount counts up to £330');
ok(await p.evaluate(()=>localStorage.getItem('dsq_voucher_seen_GV-ABC234')==='1'),'it is wrapped only the first time');
const prof=await p.evaluate(()=>({t:document.getElementById('profVoucher').innerText.replace(/\s+/g,' '),vis:getComputedStyle(document.getElementById('profVoucher')).display!=='none'}));
ok(prof.vis&&/You have a gift voucher of £330 for 10 hours of driving lessons/.test(prof.t)&&/a gift from Mum and Dad/.test(prof.t)&&/GV-ABC234/.test(prof.t),'the profile says "You have a gift voucher of £330 for 10 hours" with who it is from and the code');
await p.screenshot({path:SHOT+'voucher-profile.png'});
posts.length=0;pushes.length=0;
await p.click('#profVoucher [data-gv="ask"]');await p.waitForTimeout(900);
ok(posts.some(x=>x.t==='student_messages'&&/Gift voucher/.test(x.body)&&/GV-ABC234/.test(x.body))&&pushes.some(x=>x&&/"tab":"students"/.test(x)),'"Ask my instructor to add it" messages the instructor and sends a push alert');
ok(await p.evaluate(()=>/wa\.me\/447700900001\?text=/.test(document.querySelector('#profVoucher .gv-btn.g').href)),'the WhatsApp button has the message ready');
// used voucher
vouchers=[Object.assign({},vouchers[0],{status:'used',used_at:new Date().toISOString()})];
await p.evaluate(()=>loadVouchers());await p.waitForTimeout(700);
ok(await p.evaluate(()=>/used/i.test(document.getElementById('profVoucher').innerText)&&!document.querySelector('#profVoucher [data-gv="ask"]')&&document.getElementById('homeVoucherNote').innerHTML===''),'a used voucher shows as used, with no ask button and no Home notice');
// none
vouchers=[];await p.evaluate(()=>loadVouchers());await p.waitForTimeout(500);
ok(await p.evaluate(()=>getComputedStyle(document.getElementById('profVoucher')).display==='none'),'no voucher: nothing is shown');
ok(p._e.length===0,'no page errors '+JSON.stringify(p._e.slice(0,2)));
await p.close();
// ---------- B. the admin panel (the real module with a fake database)
const q=await b.newPage({viewport:{width:900,height:900}});q.on('dialog',d=>d.accept());q._e=[];q.on('pageerror',e=>q._e.push(e.message));
await q.setContent('<!doctype html><html><body style="background:#111;color:#fff"><div id="h"></div></body></html>');
await q.addScriptTag({path:'dsq-vouchers.js'});
await q.evaluate(()=>{window.__ins=[];window.__upd=[];window.__push=[];window.__toast=[];window.__rows=[];
 const chain=(res)=>{const c={select:()=>c,or:()=>c,limit:()=>c,order:()=>c,eq:()=>c,insert:()=>c,update:()=>c,then:(a,b)=>Promise.resolve(res).then(a,b)};return c};
 window.fake={from(t){
  if(t==='student_accounts')return chain({data:[{id:'a1',full_name:'Sam Student',phone:'07700900123'}]});
  if(t==='pending_notifications')return {insert:(x)=>{window.__ins.push(['pn',x]);return Promise.resolve({})}};
  if(t==='gift_vouchers')return {select:()=>({order:()=>({limit:()=>Promise.resolve({data:window.__rows})})}),insert:(x)=>{window.__ins.push(['gv',x]);window.__rows.unshift(Object.assign({id:'n'+(window.__rows.length+1)+Math.random().toString(36).slice(2,5),created_at:new Date().toISOString()},x[0]));return Promise.resolve({})},update:(x)=>({eq:(c,id)=>{window.__upd.push([id,x]);window.__rows.forEach(r=>{if(r.id===id)Object.assign(r,x)});return Promise.resolve({})}}),delete:()=>({eq:(c,id)=>{window.__del=(window.__del||[]).concat(id);window.__rows=window.__rows.filter(r=>r.id!==id);return Promise.resolve({})}})};
 }};
 window.fetch=(u,o)=>{window.__push.push([u,o&&o.body]);return Promise.resolve({})};
 DSQVouchers.admin(document.getElementById('h'),{sb:window.fake,toast:(m,t)=>window.__toast.push(m),pushUrl:'https://x/functions/v1/send-push',key:'k'});});
await q.waitForTimeout(300);
ok(await q.evaluate(()=>/£330/.test(document.getElementById('gvPrev').innerText)&&/10 hours/.test(document.getElementById('gvPrev').innerText)),'the admin form shows a live preview of the voucher');
await q.fill('#gvAmt','175');await q.fill('#gvHrs','5');ok(await q.evaluate(()=>/£175/.test(document.getElementById('gvPrev').innerText)&&/5 hours/.test(document.getElementById('gvPrev').innerText)),'the preview updates as you type');await q.fill('#gvAmt','330');await q.fill('#gvHrs','10');
ok(await q.evaluate(()=>document.getElementById('gvAmt').value==='330'&&document.getElementById('gvHrs').value==='10'),'admin form defaults to £330 and 10 hours');
await q.fill('#gvQ','sam');await q.waitForTimeout(600);await q.click('.hit');
await q.fill('#gvFrom','Mum and Dad');await q.click('#gvGo');await q.waitForTimeout(500);
const g=await q.evaluate(()=>({gv:window.__ins.find(x=>x[0]==='gv'),pn:window.__ins.find(x=>x[0]==='pn'),push:window.__push[0],toast:window.__toast.join('|')}));
ok(g.gv&&g.gv[1][0].student_account_id==='a1'&&g.gv[1][0].amount===330&&g.gv[1][0].hours===10&&/^GV-[A-Z2-9]{6}$/.test(g.gv[1][0].code)&&g.gv[1][0].from_name==='Mum and Dad'&&g.gv[1][0].status==='active','giving the voucher saves £330 / 10 hours / code / from to the right student');
ok(g.pn&&/gift voucher/.test(g.pn[1][0].title)&&/£330 for 10 hours/.test(g.pn[1][0].body)&&g.push&&/"tab":"profile"/.test(g.push[1]),'the student gets an in-app notification and a push alert that opens their profile');
ok(await q.evaluate(()=>/Sam Student/.test(document.getElementById('gvList').innerText)&&/active/.test(document.getElementById('gvList').innerText)),'it appears in the list as active');
await q.screenshot({path:SHOT+'voucher-admin.png'});
await q.click('.mini[data-a="used"]');await q.waitForTimeout(400);
ok(await q.evaluate(()=>window.__upd[0][1].status==='used'&&!!window.__upd[0][1].used_at&&/used/.test(document.getElementById('gvList').innerText)),'"Mark used" updates the voucher');
// ---- hide / show / delete
await q.evaluate(()=>{window.__ins=[];window.__push=[];window.__upd=[]});
await q.click('.mini[data-a="hide"]');await q.waitForTimeout(400);
ok(await q.evaluate(()=>window.__upd[0][1].visible===false&&/Hidden/.test(document.getElementById('gvList').innerText)),'Hide: the voucher is hidden from the student (and the list says so)');
await q.click('.mini[data-a="show"]');await q.waitForTimeout(400);
ok(await q.evaluate(()=>window.__upd[1][1].visible===true&&/Visible/.test(document.getElementById('gvList').innerText)),'Show: it is visible again');
await q.click('.mini[data-a="used"]').catch(()=>{});
// a voucher saved hidden: no notification
await q.evaluate(()=>{window.__ins=[];window.__push=[]});
await q.fill('#gvQ','sam');await q.waitForTimeout(600);await q.click('.hit');await q.uncheck('#gvVis');await q.click('#gvGo');await q.waitForTimeout(500);
ok(await q.evaluate(()=>{const g=window.__ins.find(x=>x[0]==='gv');return g&&g[1][0].visible===false&&!window.__ins.some(x=>x[0]==='pn')&&window.__push.length===0}),'saved with "show now" unticked: created hidden and the student is NOT notified');
await q.click('.mini[data-a="show"]');await q.waitForTimeout(400);
ok(await q.evaluate(()=>window.__ins.some(x=>x[0]==='pn')),'showing a hidden active voucher notifies the student');
const before=await q.evaluate(()=>window.__rows.length);
await q.click('.mini[data-a="delete"]');await q.waitForTimeout(400);
ok(await q.evaluate((n)=>window.__del&&window.__del.length===1&&window.__rows.length===n-1,before),'Delete (after confirming) removes the voucher');
ok(q._e.length===0,'no page errors '+JSON.stringify(q._e.slice(0,2)));
// ---------- C. from the student's profile in admin (student already known)
const w=await b.newPage({viewport:{width:900,height:900}});w.on('dialog',d=>d.accept());w._e=[];w.on('pageerror',e=>w._e.push(e.message));
await w.setContent('<!doctype html><html><body style="background:#111;color:#fff"><div id="h"></div></body></html>');await w.addScriptTag({path:'dsq-vouchers.js'});
await w.evaluate(()=>{window.__ins=[];window.__eq=[];window.__rows=[{id:'x1',student_account_id:'a1',student_name:'Sam Student',code:'GV-AAAAAA',amount:330,hours:10,status:'active',visible:true,created_at:new Date().toISOString()}];
 window.fake={from(t){if(t==='gift_vouchers')return {select:()=>{const c={eq:(k,v)=>{window.__eq.push([k,v]);return c},order:()=>({limit:()=>Promise.resolve({data:window.__rows.filter(r=>r.student_account_id==='a1')})})};return c},insert:(x)=>{window.__ins.push(x[0]);window.__rows.unshift(Object.assign({id:'n9',created_at:new Date().toISOString()},x[0]));return Promise.resolve({})},update:()=>({eq:()=>Promise.resolve({})}),delete:()=>({eq:()=>Promise.resolve({})})};return {insert:()=>Promise.resolve({})}}};
 DSQVouchers.admin(document.getElementById('h'),{sb:window.fake,toast:()=>{},student:{id:'a1',name:'Sam Student'}});});
await w.waitForTimeout(300);
ok(await w.evaluate(()=>/Gift vouchers for Sam Student/.test(document.getElementById('h').innerText)&&getComputedStyle(document.getElementById('gvQ').parentElement).display==='none'&&!document.getElementById('gvApp')),'on a student profile: "Gift vouchers for Sam Student", no student search, no sign-ups box');
ok(await w.evaluate(()=>window.__eq.some(x=>x[0]==='student_account_id'&&x[1]==='a1')&&/GV-AAAAAA/.test(document.getElementById('gvList').innerText)),'it lists only THIS student\'s vouchers');
ok(await w.evaluate(()=>/£330/.test(document.getElementById('gvPrev').innerText)&&/Sam/i.test(document.getElementById('gvPrev').innerText)),'the preview is for Sam, defaulting to £330 / 10 hours');
await w.click('#gvGo');await w.waitForTimeout(400);
ok(await w.evaluate(()=>window.__ins.length===1&&window.__ins[0].student_account_id==='a1'&&window.__ins[0].student_name==='Sam Student'&&window.__ins[0].amount===330),'giving a voucher from the profile saves it for that student without choosing anyone');
ok(await w.evaluate(()=>document.querySelectorAll('#gvList tbody tr').length===2),'and it appears in the list straight away, ready for a second voucher');
ok(w._e.length===0,'no page errors '+JSON.stringify(w._e.slice(0,2)));
const adm=require('fs').readFileSync('admin.html','utf8');
ok(/function _mountStudentVoucher\(s\)/.test(adm)&&/_mountStudentVoucher\(s\);\s*const waNum=buildWaNum/.test(adm)&&/id="sdVoucher"/.test(adm)&&/student:\{id:s\.acctId,name:s\.name\}/.test(adm),'admin.html: the student profile has a "Gift vouchers" button wired to this');
console.log(f?'FAILED':'ALL PASS');await b.close();})();
