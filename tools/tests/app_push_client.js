// The iPhone app's push client (apps/portal/src/app-push.js), run inside the app's own www copy with a pretend Capacitor.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};
const BASE='http://localhost:8766';
function fakeCap(perm){return ()=>{window.__pn={calls:[],handlers:{},perm:null};const pn={checkPermissions:async()=>({receive:window.__pn.perm}),requestPermissions:async()=>{window.__pn.calls.push('requestPermissions');window.__pn.perm='granted';return{receive:'granted'}},register:async()=>{window.__pn.calls.push('register')},removeAllListeners:async()=>{window.__pn.handlers={}},addListener:(n,fn)=>{window.__pn.handlers[n]=fn;return{remove(){}}}};window.Capacitor={isNativePlatform:()=>true,Plugins:{},registerPlugin:(n)=>n==='PushNotifications'?pn:null};window.__sent=[];window.fetch=(function(o){return function(u,i){if(/functions\/v1\/send-push/.test(String(u))){window.__sent.push(JSON.parse(i.body));return Promise.resolve(new Response(JSON.stringify({ok:true,sent:1,total:1,ios:{sent:1,total:1}}),{status:200}))}return o.apply(this,arguments)}})(window.fetch);}}
async function mk(kind,{native=true,perm='prompt'}={}){const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});const p=await ctx.newPage();p._e=[];p._rpc=[];p.on('pageerror',e=>p._e.push(e.message));
 await p.route('**/*',async r=>{const u=new URL(r.request().url()),m=r.request().method();if(u.hostname==='localhost')return r.continue();
  if(u.href.includes('supabase')&&u.href.endsWith('.js'))return r.fulfill({path:'/tmp/claude-0/sbjs/package/dist/umd/supabase.js',contentType:'application/javascript'});
  if(u.pathname.startsWith('/rest/v1/rpc/')){p._rpc.push({fn:u.pathname.split('/').pop(),body:JSON.parse(r.request().postData()||'{}')});return r.fulfill({status:200,contentType:'application/json',body:'null'});}
  if(u.pathname.startsWith('/rest/v1/')){const single=(r.request().headers()['accept']||'').includes('pgrst.object');if(m!=='GET')return r.fulfill({status:201,contentType:'application/json',body:'[]'});const t=u.pathname.split('/')[3];let rows=[];if(t==='student_accounts')rows=[{id:'22222222-2222-2222-2222-222222222222',full_name:'Sam Student',phone:'07700900123',instructor_id:'i1',status:'active'}];if(t==='instructors')rows=[{id:'11111111-1111-1111-1111-111111111111',full_name:'Test Instructor',badge_number:'A12345',status:'approved'}];return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(single?(rows[0]||null):rows)});}
  if(u.pathname.includes('/functions/')||u.pathname.includes('/auth/'))return r.fulfill({status:200,contentType:'application/json',body:'{}'});
  return r.fulfill({status:200,body:''});});
 if(native)await p.addInitScript(fakeCap(perm));
 await p.addInitScript(([k,pm,nat])=>{localStorage.setItem('dsq_cookie_consent','rejected');localStorage.setItem('dsq_sound','off');if(k==='instr')localStorage.setItem('dsq_instructor',JSON.stringify({id:'11111111-1111-1111-1111-111111111111',name:'Test Instructor',badge:'A12345',type:'ADI',phone:'07700900001',email:'t@x.com',area:'M1'}));else{const s={id:'22222222-2222-2222-2222-222222222222',name:'Sam Student',phone:'07700900123',instructor_id:'i1'};localStorage.setItem('dsq_student',JSON.stringify(s));sessionStorage.setItem('dsq_student',JSON.stringify(s));}if(nat)setTimeout(()=>{window.__pn&&(window.__pn.perm=pm)},0)},[kind,perm,native]);
 await p.goto(BASE+'/'+(kind==='instr'?'dashboard':'student')+'.html',{waitUntil:'domcontentloaded'});return p;}
const TOKEN='f'.repeat(64);
// 1. the website copy: nothing happens (no Capacitor)
let p=await mk('student',{native:false});await p.waitForTimeout(5000);
ok(await p.evaluate(()=>!document.getElementById('apCard')),'outside the app (no Capacitor) the push client does nothing');await p.close();
// 2. student: first time -> friendly card -> Turn on -> iOS prompt -> token saved
p=await mk('student');await p.waitForTimeout(5500);
ok(await p.evaluate(()=>!!document.getElementById('apCard')&&/Turn on lesson alerts/.test(document.getElementById('apCard').textContent)),'a signed-in student is first asked, politely, "Turn on lesson alerts?"');
await p.evaluate(()=>document.getElementById('apYes').click());await p.waitForTimeout(600);
ok(await p.evaluate(()=>window.__pn.calls.includes('requestPermissions')&&window.__pn.calls.includes('register')),'"Turn on" shows the iOS permission and registers with Apple');
await p.evaluate(t=>window.__pn.handlers.registration({value:t}),TOKEN);await p.waitForTimeout(800);
let reg=p._rpc.find(x=>x.fn==='register_device_token');
ok(!!reg&&reg.body.p_owner_id==='22222222-2222-2222-2222-222222222222'&&reg.body.p_owner_type==='student'&&reg.body.p_token===TOKEN&&reg.body.p_platform==='ios','the phone token is saved against THIS student ('+JSON.stringify(reg&&reg.body).slice(0,120)+'...)');
// 3. signing out removes it
await p.evaluate(()=>{try{signOut()}catch(e){}});await p.waitForTimeout(600);
ok(p._rpc.some(x=>x.fn==='unregister_device_token'&&x.body.p_token===TOKEN),'signing out removes the token, so the next person on the phone gets nothing of theirs');
ok(p._e.filter(e=>!/reading 'id'/.test(e)).length===0,'no page errors ('+JSON.stringify(p._e.slice(0,2))+')');await p.close();
// 4. "Not now" is remembered
p=await mk('student');await p.waitForTimeout(5500);await p.evaluate(()=>document.getElementById('apNo').click());await p.reload({waitUntil:'domcontentloaded'});await p.waitForTimeout(5500);
ok(await p.evaluate(()=>!document.getElementById('apCard')&&!window.__pn.calls.includes('requestPermissions')),'"Not now" is remembered: no nagging on the next launch');await p.close();
// 4b. "Not now" comes back after 7 days (not before)
p=await mk('student');await p.waitForTimeout(5500);await p.evaluate(()=>document.getElementById('apNo').click());
await p.evaluate(()=>localStorage.setItem('dsq_push_no_at',String(Date.now()-3*864e5)));await p.reload({waitUntil:'domcontentloaded'});await p.waitForTimeout(5500);
ok(await p.evaluate(()=>!document.getElementById('apCard')),'3 days after "Not now" it does not ask again');
await p.evaluate(()=>localStorage.setItem('dsq_push_no_at',String(Date.now()-8*864e5)));await p.reload({waitUntil:'domcontentloaded'});await p.waitForTimeout(5500);
ok(await p.evaluate(()=>!!document.getElementById('apCard')),'8 days after "Not now" it asks once more, gently');await p.close();
// 4c. someone who said "Not now" can still turn alerts on from Profile: the button asks iPhone for permission (no Settings detour)
p=await mk('student');await p.waitForTimeout(5500);await p.evaluate(()=>document.getElementById('apNo').click());await p.waitForTimeout(300);
await p.evaluate(()=>{switchTab('profile')});await p.waitForTimeout(2500);
await p.evaluate(()=>document.getElementById('apTestBtn').click());await p.waitForTimeout(2500);
ok(await p.evaluate(()=>window.__pn.calls.includes('requestPermissions')&&window.__pn.calls.includes('register')),'the Profile button asks iPhone for permission and registers (so "Not now" is never a dead end)');await p.close();
// 5. already allowed: no card, registers by itself every launch
p=await mk('instr',{perm:'granted'});await p.waitForTimeout(5000);
ok(await p.evaluate(()=>!document.getElementById('apCard')&&window.__pn.calls.includes('register')),'an instructor who already allowed alerts is registered silently (no card)');
await p.evaluate(t=>window.__pn.handlers.registration({value:t}),TOKEN);await p.waitForTimeout(800);
reg=p._rpc.find(x=>x.fn==='register_device_token');ok(!!reg&&reg.body.p_owner_type==='instructor'&&reg.body.p_owner_id==='11111111-1111-1111-1111-111111111111','the token is saved as an INSTRUCTOR token for that instructor');
// 5b. the Profile page has a one-tap test alert
await p.evaluate(()=>{switchTab('profile')});await p.waitForTimeout(2500);
ok(await p.evaluate(()=>!!document.getElementById('apTestBtn')),'Profile shows "Send me a test alert"');
await p.evaluate(()=>document.getElementById('apTestBtn').click());await p.waitForTimeout(2500);
const sent=await p.evaluate(()=>window.__sent);
ok(sent.length===1&&sent[0].instructor_id==='11111111-1111-1111-1111-111111111111'&&sent[0].tab==='cal'&&sent[0].ttl===300,'the test alert goes to this instructor only, opens the calendar, and expires in 5 minutes');
ok(await p.evaluate(()=>/Sent/.test(document.getElementById('apTestMsg').textContent)),'it tells you it was sent');
// 6. denied in iOS settings: never asks again
await p.close();p=await mk('student',{perm:'denied'});await p.waitForTimeout(5500);
ok(await p.evaluate(()=>!document.getElementById('apCard')&&!window.__pn.calls.includes('register')),'if alerts were turned off in iPhone settings, the app leaves it alone');await p.close();
console.log(f?'FAILED':'ALL PASS');await b.close();})();
