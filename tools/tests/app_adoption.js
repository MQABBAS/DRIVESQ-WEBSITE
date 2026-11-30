// Getting everyone onto the DriveSQ app: the instructor invites students (and sees who has joined); students nudge instructors who have not added their lessons.
const {chromium}=require('playwright');
const B='/tmp/claude-0/bs/node_modules/';
const SHOT='/tmp/claude-0/-home-user/a8c8ccfe-9b12-5e9c-89d0-adbeaace9e5e/scratchpad/cal/';
(async()=>{const b=await chromium.launch();let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};
const route=(posts,pushes,tables)=>async r=>{const u=new URL(r.request().url()),m=r.request().method();
 if(u.href.includes('supabase')&&u.href.endsWith('.js'))return r.fulfill({path:'/tmp/claude-0/sbjs/package/dist/umd/supabase.js',contentType:'application/javascript'});
 if(/bootstrap@[0-9.]+\/dist\/css\/bootstrap(\.min)?\.css/.test(u.href))return r.fulfill({path:B+'bootstrap/dist/css/bootstrap.min.css',contentType:'text/css'});
 if(/bootstrap-icons[^/]*\/font\/bootstrap-icons(\.min)?\.css/.test(u.href))return r.fulfill({path:B+'bootstrap-icons/font/bootstrap-icons.css',contentType:'text/css'});
 if(/bootstrap-icons\.woff2?/.test(u.href))return r.fulfill({path:B+'bootstrap-icons/font/fonts/'+u.pathname.split('/').pop(),contentType:'font/woff2'});
 if(u.pathname.includes('/rest/v1/rpc/'))return r.fulfill({status:200,contentType:'application/json',body:'[]'});
 if(u.pathname.startsWith('/rest/v1/')){const t=u.pathname.split('/')[3];const single=(r.request().headers()['accept']||'').includes('pgrst.object');
  if(m==='POST'){posts.push({t,body:r.request().postData()});return r.fulfill({status:201,contentType:'application/json',body:'[]'})}
  if(m!=='GET')return r.fulfill({status:204,body:''});
  const rr=(tables[t]||[]);return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(single?(rr[0]||null):rr)});}
 if(u.pathname.includes('/functions/')){pushes.push(r.request().postData());return r.fulfill({status:200,contentType:'application/json',body:'{"ok":true}'})}
 if(u.pathname.includes('/auth/'))return r.fulfill({status:200,contentType:'application/json',body:'{}'});
 return u.hostname==='localhost'?r.continue():r.fulfill({status:200,body:''});};
// ---------- A. instructor
{const posts=[],pushes=[];
 const tables={student_profiles:[{id:'p1',instructor_id:'i1',name:'Alex Taylor',phone:'07700900111',status:'active'},{id:'p2',instructor_id:'i1',name:'Priya Shah',phone:'07700900222',status:'active'},{id:'p3',instructor_id:'i1',name:'Sam Joined',phone:'07700900333',status:'active'}],
  student_accounts:[{id:'a3',full_name:'Sam Joined',instructor_id:'i1',last_login:new Date().toISOString(),student_code:'C3'}],instructors:[{id:'i1',full_name:'Dana Instructor',status:'approved'}]};
 const ctx=await b.newContext({viewport:{width:390,height:900},hasTouch:true,isMobile:true});const p=await ctx.newPage();p._e=[];p.on('pageerror',e=>p._e.push(e.message));
 await p.route('**/*',route(posts,pushes,tables));
 await p.addInitScript(()=>{localStorage.setItem('dsq_cookie_consent','rejected');localStorage.setItem('dsq_instructor',JSON.stringify({id:'i1',name:'Dana Instructor',badge:'A1',type:'ADI',phone:'07700900001',email:'d@x.com',area:'M1',instructor_model:'referral'}));window.__opened=[];window.open=function(u){window.__opened.push(u);return null}});
 await p.goto('http://localhost:8765/dashboard.html',{waitUntil:'domcontentloaded'});await p.waitForTimeout(4500);
 await p.evaluate(()=>{const st=document.createElement('style');st.textContent='#dwOv,.dsq-overlay{display:none!important}';document.head.appendChild(st)});
 const t=await p.evaluate(()=>document.getElementById('homeAppCard').innerText.replace(/\s+/g,' '));
 ok(/Get your students on the DriveSQ app/.test(t)&&/2\s*of 3 haven't logged in yet/.test(t)&&/33% of your students are on the app/.test(t)&&/Alex Taylor/.test(t)&&/Priya Shah/.test(t)&&!/Sam Joined/.test(t),'the instructor sees how many students are not on the app yet (2 of 3), and who: "'+t.slice(0,110)+'"');
 await p.screenshot({path:SHOT+'app-instructor.png'});
 await p.click('#homeAppCard .app-inv');await p.waitForTimeout(400);
 const url=await p.evaluate(()=>window.__opened[0]||'');const txt=decodeURIComponent(url.split('?text=')[1]||'');
 ok(/^https:\/\/wa\.me\/447700900111\?text=/.test(url)&&/Hi Alex, it's Dana from DriveSQ/.test(txt)&&/Confirm your attendance in one tap/.test(txt)&&/apps\.apple\.com\/gb\/app\/id6840467373/.test(txt)&&/drivesq\.co\.uk\/student\.html/.test(txt)&&/07700900111/.test(txt),'"Invite" opens WhatsApp with a friendly message: confirm attendance, App Store link, portal link, the number to log in with');
 ok(await p.evaluate(()=>/Invited today/.test(document.getElementById('homeAppCard').innerText)&&/Remind/.test(document.getElementById('homeAppCard').innerText)),'the card then shows "Invited today" and the button becomes "Remind"');
 await p.evaluate(()=>switchTab('students'));await p.waitForTimeout(1800);
 const sc=await p.evaluate(()=>[...document.querySelectorAll('.student-card-v2')].map(c=>({n:c.querySelector('.sc-name').textContent.trim(),inv:[...c.querySelectorAll('.sc-actions button')].map(x=>x.textContent.trim()).filter(x=>/Invite|Remind/.test(x))})));
 ok(sc.find(x=>x.n==='Priya Shah').inv[0]==='Invite to app'&&sc.find(x=>x.n==='Alex Taylor').inv[0]==='Remind'&&sc.find(x=>x.n==='Sam Joined').inv.length===0,'on each student card: "Invite to app" (or "Remind" once invited); nothing for students already on the app');
 ok(p._e.length===0,'no page errors '+JSON.stringify(p._e.slice(0,2)));await p.close();}
// ---------- B. student with no lessons nudges the instructor
async function stu(lessons){const posts=[],pushes=[];const ctx=await b.newContext({viewport:{width:390,height:900},hasTouch:true,isMobile:true});const p=await ctx.newPage();p._e=[];p.on('pageerror',e=>p._e.push(e.message));p._posts=posts;p._pushes=pushes;
 await p.route('**/*',route(posts,pushes,{student_accounts:[{id:'a1',full_name:'Sam Student',phone:'07700900123',email:'s@x.com',instructor_id:'i1',status:'active'}],instructors:[{id:'i1',full_name:'Dana Instructor',phone:'07700900001',status:'approved'}],lessons}));
 await p.addInitScript(()=>{localStorage.setItem('dsq_cookie_consent','rejected');const x={id:'a1',name:'Sam Student',phone:'07700900123',email:'s@x.com',instructor_id:'i1'};localStorage.setItem('dsq_student',JSON.stringify(x));sessionStorage.setItem('dsq_student',JSON.stringify(x))});
 await p.goto('http://localhost:8765/student.html',{waitUntil:'domcontentloaded'});await p.waitForTimeout(4200);
 await p.evaluate(()=>{const st=document.createElement('style');st.textContent='#dwOv,.dsq-overlay{display:none!important}';document.head.appendChild(st)});return p}
let p=await stu([]);
let n=await p.evaluate(()=>document.getElementById('homeNoLessonNudge').innerText.replace(/\s+/g,' '));
ok(/Your lessons are not in the app yet/.test(n)&&/Ask Dana to add your lessons and bookings in the DriveSQ app/.test(n),'a student with no lessons sees: "Your lessons are not in the app yet. Ask Dana to add them in the DriveSQ app"');
await p.screenshot({path:SHOT+'app-student.png'});
await p.click('#nlSend');await p.waitForTimeout(800);
const m=p._posts.find(x=>x.t==='student_messages');
ok(m&&/DriveSQ app/.test(m.body)&&/add my lessons and bookings/.test(m.body)&&/"sender":"student"/.test(m.body)&&p._pushes.some(x=>x&&/"tab":"cal"/.test(x)&&/waiting for their lessons/.test(x)),'"Remind Dana" messages the instructor (portal) and sends a push alert');
ok(await p.evaluate(()=>/Reminder sent/.test(document.getElementById('nlSend').textContent)),'the button then says "Reminder sent"');
ok(await p.evaluate(()=>/wa\.me\/447700900001\?text=/.test(document.querySelector('#homeNoLessonNudge .ask-wa').href)),'WhatsApp option is there too');
await p.reload({waitUntil:'domcontentloaded'});await p.waitForTimeout(3800);
ok(await p.evaluate(()=>{const b=document.getElementById('nlSend');return b&&b.disabled&&/Reminder sent/.test(b.textContent)}),'for 3 days it cannot be sent again (no nagging)');
await p.evaluate(()=>switchTab('calendar'));await p.waitForTimeout(1500);
ok(await p.evaluate(()=>!!document.querySelector('#calNudge .tk-card')),'the same nudge shows on the Calendar tab');
ok(p._e.length===0,'no page errors '+JSON.stringify(p._e.slice(0,2)));await p.close();
const future=new Date(Date.now()+3*864e5).toISOString().slice(0,10);
p=await stu([{id:'L1',lesson_date:future,start_time:'10:00:00',duration_hours:2,instructor_id:'i1',student_account_id:'a1',student_name:'Sam Student'}]);
ok(await p.evaluate(()=>document.getElementById('homeNoLessonNudge').innerHTML.trim()===''),'a student who already has an upcoming lesson is not shown the nudge');
console.log(f?'FAILED':'ALL PASS');await b.close();})();
