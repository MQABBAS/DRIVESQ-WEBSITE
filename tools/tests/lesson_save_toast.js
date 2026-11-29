// Adding a lesson for a student who has a student-app account must show "Lesson saved", never "Could not save lesson".
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};
for(const [hasAcc,breakRefresh] of [[true,false],[false,false],[true,true]]){
const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));let posted=0;
await p.route('**/*',async r=>{const u=new URL(r.request().url()),m=r.request().method();if(u.href.includes('supabase')&&u.href.endsWith('.js'))return r.fulfill({path:'/tmp/claude-0/sbjs/package/dist/umd/supabase.js',contentType:'application/javascript'});
 if(u.pathname.startsWith('/rest/v1/')){const t=u.pathname.split('/')[3];const single=(r.request().headers()['accept']||'').includes('pgrst.object');
  if(m==='POST'){if(t==='lessons')posted++;return r.fulfill({status:201,contentType:'application/json',body:'[]'});}
  if(m!=='GET')return r.fulfill({status:204,body:''});
  const rows=t==='student_accounts'&&hasAcc?[{id:'a1',full_name:'Sam Student',phone:'07700900123',instructor_id:'i1',status:'active'}]:[];return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(single?(rows[0]||null):rows)});}
 if(u.pathname.includes('/functions/')||u.pathname.includes('/auth/'))return r.fulfill({status:200,contentType:'application/json',body:'{}'});
 return u.hostname==='localhost'?r.continue():r.fulfill({status:200,body:''});});
await p.addInitScript(()=>{localStorage.setItem('dsq_instructor',JSON.stringify({id:'i1',name:'Test Instructor',badge:'A12345',type:'ADI',phone:'07700900001',email:'t@x.com',area:'M1'}));localStorage.setItem('dsq_cookie_consent','rejected');});
await p.goto('http://localhost:8765/dashboard.html',{waitUntil:'domcontentloaded'});await p.waitForTimeout(2500);
const toasts=[];await p.exposeFunction('__t',t=>toasts.push(t));await p.evaluate(()=>{const o=window.showToast;window.showToast=function(m,...a){window.__t(String(m));return o.apply(this,[m,...a])}});
if(breakRefresh)await p.evaluate(()=>{window.renderStudents=()=>{throw new Error("Cannot read properties of null (reading 'id')")};window.loadWeek=async()=>{throw new Error('refresh broke')}});
await p.evaluate(()=>{openAddModal('2026-12-01','Tuesday',1);setPickerMode('new')});await p.waitForTimeout(300);
await p.evaluate(()=>{document.getElementById('lStudent').value='Sam Student';document.getElementById('lPhone').value='07700900123';document.getElementById('saveToRoster').checked=false;document.getElementById('lPayment')&&(document.getElementById('lPayment').value='')});
await p.evaluate(()=>saveLesson({preventDefault(){}}));await p.waitForTimeout(1500);
const label=(hasAcc?'student WITH an app account':'student without an app account')+(breakRefresh?' (and the list refresh crashes)':'');
ok(posted>=1,label+': the lesson is saved');
ok(toasts.some(t=>/Lesson saved/.test(t)),label+': "Lesson saved" is shown ('+JSON.stringify(toasts)+')');
ok(!toasts.some(t=>/Could not save/i.test(t)),label+': no "Could not save" message');
await p.close();}
console.log(f?'FAILED':'ALL PASS');await b.close();})();
