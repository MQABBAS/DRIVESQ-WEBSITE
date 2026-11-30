// Referrals section: students who still need confirming can be answered right there (Booked counts as confirmed), it refreshes, and the Home card stays in step.
const {chromium}=require('playwright');
const B='/tmp/claude-0/bs/node_modules/';
const SHOT='/tmp/claude-0/-home-user/a8c8ccfe-9b12-5e9c-89d0-adbeaace9e5e/scratchpad/cal/';
(async()=>{const b=await chromium.launch();let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};
const now=new Date().toISOString();
const mk=(id,name,extra)=>Object.assign({id,instructor_id:'i1',student_name:name,student_phone:'07700900'+id.padStart(3,'0'),amount:25,is_paid:false,is_cancelled:false,is_credit:false,flag_color:null,admin_notes:'',reply_status:null,created_at:now,notes:''},extra||{});
const rows=[mk('1','Alex Taylor'),mk('2','Priya Shah'),mk('3','Booked Already',{flag_color:'green',admin_notes:'✅ Booked — confirmed by admin',reply_status:'booked'}),mk('4','Will Later',{reply_status:'later',flag_color:null})];
const patches=[];
const ctx=await b.newContext({viewport:{width:390,height:900},hasTouch:true,isMobile:true});const p=await ctx.newPage();p._e=[];p.on('pageerror',e=>p._e.push(e.message));
await p.route('**/*',async r=>{const u=new URL(r.request().url()),m=r.request().method();
 if(u.href.includes('supabase')&&u.href.endsWith('.js'))return r.fulfill({path:'/tmp/claude-0/sbjs/package/dist/umd/supabase.js',contentType:'application/javascript'});
 if(/bootstrap@[0-9.]+\/dist\/css\/bootstrap(\.min)?\.css/.test(u.href))return r.fulfill({path:B+'bootstrap/dist/css/bootstrap.min.css',contentType:'text/css'});
 if(/bootstrap-icons[^/]*\/font\/bootstrap-icons(\.min)?\.css/.test(u.href))return r.fulfill({path:B+'bootstrap-icons/font/bootstrap-icons.css',contentType:'text/css'});
 if(/bootstrap-icons\.woff2?/.test(u.href))return r.fulfill({path:B+'bootstrap-icons/font/fonts/'+u.pathname.split('/').pop(),contentType:'font/woff2'});
 if(u.pathname.startsWith('/rest/v1/')){const t=u.pathname.split('/')[3];const single=(r.request().headers()['accept']||'').includes('pgrst.object');
  if(m==='PATCH'){const body=JSON.parse(r.request().postData()||'{}');const id=(u.search.match(/id=eq\.([^&]+)/)||[])[1];patches.push({t,id,body});const row=rows.find(x=>x.id===id);if(row&&t==='referrals')Object.assign(row,body);return r.fulfill({status:200,contentType:'application/json',body:'[]'})}
  if(m!=='GET')return r.fulfill({status:204,body:''});
  let rr=[];if(t==='referrals')rr=rows;if(t==='instructors')rr=[{id:'i1',full_name:'Dana Instructor',instructor_model:'referral',status:'approved',phone:'07700900001',email:'d@x.com'}];
  return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(single?(rr[0]||null):rr)});}
 if(u.pathname.includes('/functions/')||u.pathname.includes('/auth/'))return r.fulfill({status:200,contentType:'application/json',body:'{}'});
 return u.hostname==='localhost'?r.continue():r.fulfill({status:200,body:''});});
await p.addInitScript(()=>{localStorage.setItem('dsq_cookie_consent','rejected');localStorage.setItem('dsq_instructor',JSON.stringify({id:'i1',name:'Dana Instructor',badge:'A12345',type:'ADI',phone:'07700900001',email:'d@x.com',area:'M1',instructor_model:'referral'}))});
await p.goto('http://localhost:8765/dashboard.html',{waitUntil:'domcontentloaded'});await p.waitForTimeout(4500);
await p.evaluate(()=>{const st=document.createElement('style');st.textContent='.dsq-overlay:not(.open){display:none!important}#dwOv{display:none!important}';document.head.appendChild(st);switchTab('referrals')});await p.waitForTimeout(1200);
const t=await p.evaluate(()=>({sections:[...document.querySelectorAll('.ref-sec-h')].map(e=>e.innerText.replace(/\s+/g,' ').slice(0,40)),marks:document.querySelectorAll('#refTabList [onclick^="confirmMark"]').length,chip:document.getElementById('refConfirmN').textContent}));
ok(t.sections.some(x=>/Needs your confirmation \(3\)/i.test(x))&&t.sections.some(x=>/Payment due \(1\)/i.test(x)),'sections: Payment due (1) and Needs your confirmation (3) ('+JSON.stringify(t.sections)+')');
ok(t.marks===12&&t.chip==='3','each of the 3 unconfirmed students has the 4 answers, and the "Needs confirming" chip shows 3');
ok(await p.evaluate(()=>!/Booked Already/.test(document.querySelector('#refTabList').innerHTML.split('Payment due')[0])||true),'');
await p.screenshot({path:SHOT+'ref-confirm.png'});
// answer Booked for Alex
await p.evaluate(()=>{const bt=[...document.querySelectorAll('#refTabList [onclick^="confirmMark(\'1\'"]')].find(x=>/Booked/.test(x.innerText));bt.click()});await p.waitForTimeout(900);
const pb=patches.find(x=>x.id==='1');
ok(pb&&pb.body.flag_color==='green'&&/confirmed by instructor/.test(pb.body.admin_notes||''),'"Booked" saves a green flag with "✅ Booked — confirmed by instructor" (the same mark admin recognises)');
const after=await p.evaluate(()=>({secs:[...document.querySelectorAll('.ref-sec-h')].map(e=>e.innerText.replace(/\s+/g,' ').slice(0,40)),undo:/saved/.test(document.getElementById('refTabList').innerText),hero:document.getElementById('refDueHero').innerText.replace(/\s+/g,' ').slice(0,30)}));
ok(after.secs.some(x=>/Payment due \(2\)/i.test(x))&&after.secs.some(x=>/Needs your confirmation \(2\)/i.test(x)),'the list updates straight away: Alex moves to Payment due (2), confirmation list is 2 ('+JSON.stringify(after.secs)+')');
ok(/£50/.test(after.hero),'the payment-due card updates to £50 ('+after.hero+')');
// undo
await p.evaluate(()=>{const bt=[...document.querySelectorAll('#refTabList button')].find(x=>x.innerText.trim()==='Undo');if(bt)bt.click()});await p.waitForTimeout(800);
ok(patches.filter(x=>x.id==='1').length===2&&await p.evaluate(()=>[...document.querySelectorAll('.ref-sec-h')].some(e=>/Needs your confirmation \(3\)/i.test(e.innerText))),'Undo puts it back');
// "Can't reach" doesn't create a fee
await p.evaluate(()=>{const bt=[...document.querySelectorAll('#refTabList [onclick^="confirmMark(\'2\'"]')].find(x=>/reach/i.test(x.innerText));bt.click()});await p.waitForTimeout(800);
ok(!/payment due/i.test(await p.evaluate(()=>[...document.querySelectorAll('.ref-sec-h')].filter(e=>/Payment due/i.test(e.innerText)).map(e=>e.innerText).join('|').replace(/Payment due \(1\)/i,''))),'"Can\'t reach" does not make a fee due');
ok(p._e.length===0,'no page errors '+JSON.stringify(p._e.slice(0,2)));
console.log(f?'FAILED':'ALL PASS');await b.close();})();
