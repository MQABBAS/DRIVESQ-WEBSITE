// Students with no email on file are invited (optional) to add one for a chance to win a £35 voucher; admin sees who did from the app and who opted in.
const {chromium}=require('playwright');
const B='/tmp/claude-0/bs/node_modules/';
const SHOT='/tmp/claude-0/-home-user/a8c8ccfe-9b12-5e9c-89d0-adbeaace9e5e/scratchpad/cal/';
(async()=>{const b=await chromium.launch();let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};
async function student(email,rpcReply){const rpcs=[];const ctx=await b.newContext({viewport:{width:390,height:900},hasTouch:true,isMobile:true});const p=await ctx.newPage();p._e=[];p.on('pageerror',e=>p._e.push(e.message));p._rpcs=rpcs;
 await p.route('**/*',async r=>{const u=new URL(r.request().url()),m=r.request().method();
  if(u.href.includes('supabase')&&u.href.endsWith('.js'))return r.fulfill({path:'/tmp/claude-0/sbjs/package/dist/umd/supabase.js',contentType:'application/javascript'});
  if(/bootstrap@[0-9.]+\/dist\/css\/bootstrap(\.min)?\.css/.test(u.href))return r.fulfill({path:B+'bootstrap/dist/css/bootstrap.min.css',contentType:'text/css'});
  if(/bootstrap-icons[^/]*\/font\/bootstrap-icons(\.min)?\.css/.test(u.href))return r.fulfill({path:B+'bootstrap-icons/font/bootstrap-icons.css',contentType:'text/css'});
  if(/bootstrap-icons\.woff2?/.test(u.href))return r.fulfill({path:B+'bootstrap-icons/font/fonts/'+u.pathname.split('/').pop(),contentType:'font/woff2'});
  if(u.pathname.includes('/rest/v1/rpc/dsq_student_add_email')){rpcs.push(JSON.parse(r.request().postData()||'{}'));return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(rpcReply||{ok:true,opted_in:true})})}
  if(u.pathname.includes('/rest/v1/rpc/'))return r.fulfill({status:200,contentType:'application/json',body:'[]'});
  if(u.pathname.startsWith('/rest/v1/')){const t=u.pathname.split('/')[3];const single=(r.request().headers()['accept']||'').includes('pgrst.object');if(m!=='GET')return r.fulfill({status:204,body:''});
   let rr=[];if(t==='student_accounts')rr=[{id:'a1',full_name:'Sam Student',phone:'07700900123',email:email,instructor_id:'i1',status:'active'}];if(t==='instructors')rr=[{id:'i1',full_name:'Dana',phone:'07700900001',status:'approved'}];
   return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(single?(rr[0]||null):rr)});}
  if(u.pathname.includes('/functions/')||u.pathname.includes('/auth/'))return r.fulfill({status:200,contentType:'application/json',body:'{}'});
  return u.hostname==='localhost'?r.continue():r.fulfill({status:200,body:''});});
 await p.addInitScript(e=>{localStorage.setItem('dsq_cookie_consent','rejected');const x={id:'a1',name:'Sam Student',phone:'07700900123',email:e,instructor_id:'i1'};localStorage.setItem('dsq_student',JSON.stringify(x));sessionStorage.setItem('dsq_student',JSON.stringify(x))},email);
 await p.goto('http://localhost:8765/student.html',{waitUntil:'domcontentloaded'});await p.waitForTimeout(4200);
 await p.evaluate(()=>{const st=document.createElement('style');st.textContent='#dwOv,.dsq-overlay{display:none!important}';document.head.appendChild(st)});return p}
// 1. no email on file: invited
let p=await student(null);
let t=await p.evaluate(()=>document.getElementById('homeEmailCard').innerText.replace(/\s+/g,' '));
ok(/Win a £35 voucher/.test(t)&&/optional/i.test(t)&&/Not now/.test(t),'a student with no email sees the optional invite: "'+t.slice(0,90)+'"');
ok(await p.evaluate(()=>document.getElementById('emOpt').checked===false&&document.getElementById('emGo').disabled===true),'the opt-in box is NOT pre-ticked and the button waits for a valid email');
await p.screenshot({path:SHOT+'email-card.png'});
await p.fill('#emIn','not-an-email');ok(await p.evaluate(()=>document.getElementById('emGo').disabled),'an invalid email cannot be sent');
await p.fill('#emIn','Sam.Student@Example.com');await p.evaluate(()=>{});
ok(await p.evaluate(()=>/Just save my email/.test(document.getElementById('emGo').textContent)),'without the tick the button says "Just save my email" (no draw, no marketing)');
await p.check('#emOpt');ok(await p.evaluate(()=>/Enter the draw/.test(document.getElementById('emGo').textContent)),'with the tick it says "Enter the draw"');
await p.click('#emGo');await p.waitForTimeout(700);
ok(p._rpcs.length===1&&p._rpcs[0].p_student==='a1'&&p._rpcs[0].p_email==='Sam.Student@Example.com'&&p._rpcs[0].p_opt_in===true,'it saves through the secure function with their own id, the email and opt-in = true');
ok(await p.evaluate(()=>/You are in the draw/.test(document.getElementById('homeEmailCard').innerText)),'they see "You are in the draw!"');
ok(await p.evaluate(()=>JSON.parse(localStorage.getItem('dsq_student')).email==='Sam.Student@Example.com'),'the portal remembers the email');
await p.close();
// 2. email only (no tick)
p=await student(null);await p.fill('#emIn','sam@example.com');await p.click('#emGo');await p.waitForTimeout(600);
ok(p._rpcs.length===1&&p._rpcs[0].p_opt_in===false,'ticking nothing saves the email with opt-in = false');await p.close();
// 3. "Not now" hides it for 14 days
p=await student(null);await p.click('#emSkip');await p.waitForTimeout(200);
ok(await p.evaluate(()=>document.getElementById('homeEmailCard').innerHTML.trim()===''),'"Not now" closes it');
await p.reload({waitUntil:'domcontentloaded'});await p.waitForTimeout(3500);
ok(await p.evaluate(()=>document.getElementById('homeEmailCard').innerHTML.trim()===''),'and it does not nag again for 14 days');await p.close();
// 4. already has an email
p=await student('x@example.com');
ok(await p.evaluate(()=>document.getElementById('homeEmailCard').innerHTML.trim()===''),'a student who already has an email is never asked');await p.close();
// 5. server says the email is invalid
p=await student(null,{ok:false,error:'invalid_email'});await p.fill('#emIn','a@b.co');await p.click('#emGo');await p.waitForTimeout(500);
ok(await p.evaluate(()=>/does not look right/.test(document.getElementById('emMsg').innerText)),'a refused email shows a clear message and can be corrected');await p.close();
// ---------- admin: Vouchers tab list + Students badge
const q=await b.newPage({viewport:{width:900,height:900}});q._e=[];q.on('pageerror',e=>q._e.push(e.message));
await q.setContent('<!doctype html><html><body style="background:#111;color:#fff"><div id="h"></div></body></html>');await q.addScriptTag({path:'dsq-vouchers.js'});
await q.evaluate(()=>{window.__toast=[];const rows=[{id:'a1',full_name:'Sam Student',phone:'07700900123',email:'sam@example.com',email_source:'app',email_added_at:'2026-11-30T10:00:00Z',draw_opt_in:true,draw_opt_in_at:'2026-11-30T10:00:00Z'},{id:'a2',full_name:'Priya Shah',phone:'07700900222',email:'priya@example.com',email_source:'app',email_added_at:'2026-11-29T10:00:00Z',draw_opt_in:false,draw_opt_in_at:null}];
 const chain=(res)=>{const c={select:()=>c,or:()=>c,limit:()=>c,order:()=>c,eq:()=>c,then:(a,b)=>Promise.resolve(res).then(a,b)};return c};
 window.fake={from(t){if(t==='student_accounts')return chain({data:rows});if(t==='gift_vouchers')return {select:()=>({order:()=>({limit:()=>Promise.resolve({data:[]})})}),insert:()=>Promise.resolve({})};return {insert:()=>Promise.resolve({})}}};
 DSQVouchers.admin(document.getElementById('h'),{sb:window.fake,toast:(m)=>window.__toast.push(m)});});
await q.waitForTimeout(500);
const ad=await q.evaluate(()=>document.getElementById('gvApp').innerText.replace(/\s+/g,' '));
ok(/Sam Student/.test(ad)&&/sam@example.com/.test(ad)&&/Opted in/.test(ad)&&/Priya Shah/.test(ad)&&/Email only/.test(ad),'admin lists app sign-ups: who opted in to the £35 draw and who only gave an email');
ok(await q.evaluate(()=>/2 from the app · 1 opted in/.test(document.getElementById('gvAppN').innerText)),'with counts (2 from the app, 1 opted in)');
await q.click('#gvDraw');await q.waitForTimeout(200);
ok(await q.evaluate(()=>/Winner: Sam Student/.test(document.getElementById('gvWin').innerText)),'"Pick a random winner" only picks from the opted-in students');
await q.click('#gvGive');await q.waitForTimeout(200);
ok(await q.evaluate(()=>document.getElementById('gvAmt').value==='35'&&document.getElementById('gvHrs').value==='1'&&/Sam Student/.test(document.getElementById('gvPick').innerText)),'"Give £35 voucher" fills the voucher form: Sam Student, £35, 1 hour');
await q.screenshot({path:SHOT+'email-admin.png'});
ok(q._e.length===0,'no page errors '+JSON.stringify(q._e.slice(0,2)));await q.close();
// the Students table badge (the real function, taken from admin.html)
const src=require('fs').readFileSync('admin.html','utf8');const i=src.indexOf('let _appEmailMap={};'),j=src.indexOf('function renderStudentsTable(students){');
const code=src.slice(i,j);
const bd=new Function(code+';_appEmailMap={a1:{draw_opt_in:true,email_added_at:"2026-11-30T10:00:00Z"},a2:{draw_opt_in:false,email_added_at:"2026-11-29T10:00:00Z"}};return[_aeBadge({acctId:"a1"}),_aeBadge({acctId:"a2"}),_aeBadge({acctId:"zz"})]')();
ok(/App email/.test(bd[0])&&/£35 draw/.test(bd[0])&&/Email from app/.test(bd[1])&&bd[2]==='','admin Students table badges: "📧 App email · 🎟️ £35 draw", "📧 Email from app", and none for others');
ok(/\$\{_aeBadge\(s\)\}/.test(src)&&/if\(t==='students'\)\{loadAllStudents\(\);loadAppEmailMap\(\);\}/.test(src),'the badge is wired into the Students table and loads when the tab opens');
console.log(f?'FAILED':'ALL PASS');await b.close();})();
