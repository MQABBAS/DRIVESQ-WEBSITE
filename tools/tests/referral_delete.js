// Referrals: "Delete" removes a student from the instructor's referral history, but never while a fee is still to be settled.
const {chromium}=require('playwright');
const B='/tmp/claude-0/bs/node_modules/';
(async()=>{const b=await chromium.launch();let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};
const now=new Date().toISOString();
const mk=(id,name,extra)=>Object.assign({id,instructor_id:'i1',student_name:name,student_phone:'07700900'+id.padStart(3,'0'),amount:25,is_paid:false,is_cancelled:false,is_credit:false,flag_color:null,admin_notes:'',reply_status:null,created_at:now,notes:''},extra||{});
const rows=[mk('1','Paid Student',{is_paid:true,paid_at:now,flag_color:'green',admin_notes:'✅ Booked — confirmed by admin',reply_status:'booked'}),mk('2','Owes Fee',{flag_color:'green',admin_notes:'✅ Booked — confirmed by admin',reply_status:'booked'}),mk('3','Not Booked',{flag_color:'red',reply_status:'not_interested'}),mk('4','Will Later',{flag_color:'purple',reply_status:'not_yet'}),mk('5','Already Hidden',{is_paid:true,admin_notes:'1 Dec 2026 · 🗑️ Removed from instructor list'})];
const patches=[],dialogs=[];const hidePatches=()=>patches.filter(x=>x.t==='referrals'&&/Removed from instructor list/.test(x.body.admin_notes||''));
const ctx=await b.newContext({viewport:{width:390,height:900},hasTouch:true,isMobile:true});const p=await ctx.newPage();p._e=[];p.on('pageerror',e=>p._e.push(e.message));p.on('dialog',d=>{dialogs.push(d.message());d.accept()});
await p.route('**/*',async r=>{const u=new URL(r.request().url()),m=r.request().method();
 if(u.href.includes('supabase')&&u.href.endsWith('.js'))return r.fulfill({path:'/tmp/claude-0/sbjs/package/dist/umd/supabase.js',contentType:'application/javascript'});
 if(/bootstrap@[0-9.]+\/dist\/css\/bootstrap(\.min)?\.css/.test(u.href))return r.fulfill({path:B+'bootstrap/dist/css/bootstrap.min.css',contentType:'text/css'});
 if(/bootstrap-icons[^/]*\/font\/bootstrap-icons(\.min)?\.css/.test(u.href))return r.fulfill({path:B+'bootstrap-icons/font/bootstrap-icons.css',contentType:'text/css'});
 if(/bootstrap-icons\.woff2?/.test(u.href))return r.fulfill({path:B+'bootstrap-icons/font/fonts/'+u.pathname.split('/').pop(),contentType:'font/woff2'});
 if(u.pathname.startsWith('/rest/v1/')){const t=u.pathname.split('/')[3];const single=(r.request().headers()['accept']||'').includes('pgrst.object');
  if(m==='PATCH'){const body=JSON.parse(r.request().postData()||'{}');const id=(u.search.match(/id=eq\.([^&]+)/)||[])[1];patches.push({t,id,body});const row=rows.find(x=>x.id===id);if(row&&t==='referrals')Object.assign(row,body);return r.fulfill({status:200,contentType:'application/json',body:'[]'})}
  if(m!=='GET')return r.fulfill({status:204,body:''});
  let rr=[];if(t==='referrals')rr=rows;if(t==='instructors')rr=[{id:'i1',full_name:'Dana',instructor_model:'referral',status:'approved',phone:'07700900001',email:'d@x.com'}];
  return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(single?(rr[0]||null):rr)});}
 if(u.pathname.includes('/functions/')||u.pathname.includes('/auth/'))return r.fulfill({status:200,contentType:'application/json',body:'{}'});
 return u.hostname==='localhost'?r.continue():r.fulfill({status:200,body:''});});
await p.addInitScript(()=>{localStorage.setItem('dsq_cookie_consent','rejected');localStorage.setItem('dsq_instructor',JSON.stringify({id:'i1',name:'Dana',badge:'A1',type:'ADI',phone:'07700900001',email:'d@x.com',area:'M1',instructor_model:'referral'}))});
await p.goto('http://localhost:8765/dashboard.html',{waitUntil:'domcontentloaded'});await p.waitForTimeout(4500);
await p.evaluate(()=>{const st=document.createElement('style');st.textContent='#dwOv,.dsq-overlay:not(.open){display:none!important}';document.head.appendChild(st);switchTab('referrals')});await p.waitForTimeout(1200);
const names=()=>p.evaluate(()=>[...document.querySelectorAll('#refTabList .ref-card')].map(c=>c.innerText.replace(/\s+/g,' ')));
let n=await names();
ok(!n.some(x=>/Already Hidden/.test(x))&&n.length===4,'a student already deleted does not show ('+n.length+' cards)');
ok(await p.evaluate(()=>document.querySelectorAll('#refTabList .ref-card button[onclick^="refDeleteHistory"]').length===4),'every card has a Delete button at the end');
// booked and owes a fee: blocked
await p.evaluate(()=>refDeleteHistory('2'));await p.waitForTimeout(400);
ok(hidePatches().length===0&&dialogs.length===0&&(await names()).some(x=>/Owes Fee/.test(x)),'a booked student whose fee is unpaid cannot be deleted (nothing changes, no deletion)');
await p.evaluate(()=>refDeleteHistory('4'));await p.waitForTimeout(400);
ok(hidePatches().length===0&&dialogs.length===0&&(await names()).some(x=>/Will Later/.test(x)),'"Will book later" cannot be deleted either (a fee may still come)');
// paid: deletable
await p.evaluate(()=>refDeleteHistory('1'));await p.waitForTimeout(700);
ok(dialogs.length===1&&/Delete Paid Student from your referral history/.test(dialogs[0]),'deleting asks for confirmation naming the student');
const pt=patches.find(x=>x.id==='1');
ok(pt&&/Removed from instructor list/.test(pt.body.admin_notes)&&/Booked — confirmed by admin/.test(pt.body.admin_notes)&&!('is_cancelled' in pt.body)&&!('is_paid' in pt.body),'it only adds a "removed" note: the admin record, payment and booking marks are untouched');
ok(!(await names()).some(x=>/Paid Student/.test(x)),'the student disappears from the list straight away');
// not booked: deletable
await p.evaluate(()=>refDeleteHistory('3'));await p.waitForTimeout(600);
ok(patches.some(x=>x.id==='3')&&!(await names()).some(x=>/Not Booked/.test(x)),'a student marked Not booked can be deleted');
ok(p._e.length===0,'no page errors '+JSON.stringify(p._e.slice(0,2)));
// after a reload the deleted ones stay gone
await p.reload({waitUntil:'domcontentloaded'});await p.waitForTimeout(4500);
await p.evaluate(()=>{const st=document.createElement('style');st.textContent='#dwOv{display:none!important}';document.head.appendChild(st);switchTab('referrals')});await p.waitForTimeout(1200);
n=await names();ok(n.length===2&&n.every(x=>/Owes Fee|Will Later/.test(x)),'after reopening they are still gone ('+n.length+' left)');
console.log(f?'FAILED':'ALL PASS');await b.close();})();
