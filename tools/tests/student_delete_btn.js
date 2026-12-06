// Instructor Students list: a delete button sits at the very end of each student's row and runs the normal confirm-then-delete flow.
const {chromium}=require('playwright');
const B='/tmp/claude-0/bs/node_modules/';
const SHOT='/tmp/claude-0/-home-user/a8c8ccfe-9b12-5e9c-89d0-adbeaace9e5e/scratchpad/cal/';
(async()=>{const b=await chromium.launch();let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};
const profs=[{id:'p1',instructor_id:'i1',name:'Alex Taylor',phone:'07700900111',status:'active',lesson_type:'Manual',address:'14 Oak St'},{id:'p2',instructor_id:'i1',name:'Priya Shah',phone:'07700900222',status:'active',lesson_type:'Auto',address:''}];
const patches=[],dialogs=[];
const ctx=await b.newContext({viewport:{width:390,height:900},hasTouch:true,isMobile:true});const p=await ctx.newPage();p._e=[];p.on('pageerror',e=>p._e.push(e.message));
p.on('dialog',d=>{dialogs.push(d.message());d.accept()});
await p.route('**/*',async r=>{const u=new URL(r.request().url()),m=r.request().method();
 if(u.href.includes('supabase')&&u.href.endsWith('.js'))return r.fulfill({path:'/tmp/claude-0/sbjs/package/dist/umd/supabase.js',contentType:'application/javascript'});
 if(/bootstrap@[0-9.]+\/dist\/css\/bootstrap(\.min)?\.css/.test(u.href))return r.fulfill({path:B+'bootstrap/dist/css/bootstrap.min.css',contentType:'text/css'});
 if(/bootstrap-icons[^/]*\/font\/bootstrap-icons(\.min)?\.css/.test(u.href))return r.fulfill({path:B+'bootstrap-icons/font/bootstrap-icons.css',contentType:'text/css'});
 if(/bootstrap-icons\.woff2?/.test(u.href))return r.fulfill({path:B+'bootstrap-icons/font/fonts/'+u.pathname.split('/').pop(),contentType:'font/woff2'});
 if(u.pathname.startsWith('/rest/v1/')){const t=u.pathname.split('/')[3];const single=(r.request().headers()['accept']||'').includes('pgrst.object');
  if(m==='PATCH'){patches.push({t,body:JSON.parse(r.request().postData()||'{}')});if(t==='student_profiles'){const i=profs.findIndex(x=>x.id==='p1');if(i>=0)profs.splice(i,1)}return r.fulfill({status:200,contentType:'application/json',body:'[]'})}
  if(m==='DELETE'||m==='POST')return r.fulfill({status:204,body:''});
  let rr=[];if(t==='student_profiles'){rr=profs;const q=u.searchParams.get('id');if(q&&q.startsWith('eq.'))rr=profs.filter(x=>x.id===q.slice(3))}if(t==='instructors')rr=[{id:'i1',full_name:'Dana',status:'approved',instructor_model:'referral'}];
  return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(single?(rr[0]||null):rr)});}
 if(u.pathname.includes('/functions/')||u.pathname.includes('/auth/'))return r.fulfill({status:200,contentType:'application/json',body:'{}'});
 return u.hostname==='localhost'?r.continue():r.fulfill({status:200,body:''});});
await p.addInitScript(()=>{localStorage.setItem('dsq_cookie_consent','rejected');localStorage.setItem('dsq_instructor',JSON.stringify({id:'i1',name:'Dana',badge:'A1',type:'ADI',phone:'07700900001',email:'d@x.com',area:'M1',instructor_model:'referral'}))});
await p.goto('http://localhost:8765/dashboard.html',{waitUntil:'domcontentloaded'});await p.waitForTimeout(4500);
await p.evaluate(()=>{const st=document.createElement('style');st.textContent='#dwOv{display:none!important}';document.head.appendChild(st);switchTab('students')});await p.waitForTimeout(1800);
const o=await p.evaluate(()=>{const c=[...document.querySelectorAll('.student-card-v2')];const d=c.map(x=>x.querySelector('.sc-del'));const top=c[0].querySelector('.sc-top'),btn=d[0],chev=top.querySelector('.bi-chevron-right').getBoundingClientRect(),br=btn.getBoundingClientRect(),tr=top.getBoundingClientRect();return{cards:c.length,btns:d.filter(Boolean).length,atEnd:br.left>=chev.right-1&&br.right<=tr.right+1,size:[Math.round(br.width),Math.round(br.height)],over:document.documentElement.scrollWidth>innerWidth+1,aria:btn.getAttribute('aria-label')}});
ok(o.cards===2&&o.btns===2,'every student card has a delete button ('+o.btns+' of '+o.cards+')');
ok(o.atEnd&&o.size[0]>=36&&o.size[1]>=36,'the button is at the very end of the name row and large enough to tap ('+o.size+', '+o.aria+')');
await p.screenshot({path:SHOT+'students-delete.png'});
await p.click('.student-card-v2 .sc-del');await p.waitForTimeout(4000);
ok(dialogs.length===1&&/Permanently delete Alex Taylor/.test(dialogs[0]),'tapping it asks for confirmation naming the student');
ok(patches.some(x=>x.t==='student_profiles'&&x.body.status==='deleted_by_instructor'),'after confirming, the student is deleted the usual way');
ok(await p.evaluate(()=>document.querySelectorAll('.student-card-v2').length===1&&!/Alex Taylor/.test(document.getElementById('studentList').innerText)),'and disappears from the list straight away');
ok(!(await p.evaluate(()=>document.getElementById('editStudentModal').classList.contains('open'))),'no edit window is left open');
ok(p._e.length===0,'no page errors '+JSON.stringify(p._e.slice(0,2)));
console.log(f?'FAILED':'ALL PASS');await b.close();})();
