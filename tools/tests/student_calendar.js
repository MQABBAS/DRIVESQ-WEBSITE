// Student calendar tab: week view, past/future lessons, tap a day, pick a time, send the request (portal message + push) or WhatsApp it.
const {chromium}=require('playwright');
const B='/tmp/claude-0/bs/node_modules/';
const SHOT='/tmp/claude-0/-home-user/a8c8ccfe-9b12-5e9c-89d0-adbeaace9e5e/scratchpad/cal/';
require('fs').mkdirSync(SHOT,{recursive:true});
(async()=>{const b=await chromium.launch();let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};
const d0=new Date(),k=(d)=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const add=(n)=>{const x=new Date(d0.getFullYear(),d0.getMonth(),d0.getDate(),12);x.setDate(x.getDate()+n);return x};
const dow=(d0.getDay()+6)%7;                       // 0 = Monday
const lessons=[{id:'L1',lesson_date:k(add(-dow)),start_time:'10:00:00',duration_hours:2,instructor_id:'i1',student_account_id:'a1',student_name:'Sam Student',lesson_type:'Manual',pickup_address:'14 Oak Street'},
 {id:'L2',lesson_date:k(add(1)),start_time:'15:00:00',duration_hours:1,instructor_id:'i1',student_account_id:'a1',student_name:'Sam Student',lesson_type:'Manual',pickup_address:'14 Oak Street'},
 {id:'L3',lesson_date:k(add(-9)),start_time:'09:00:00',duration_hours:1,instructor_id:'i1',student_account_id:'a1',student_name:'Sam Student',lesson_type:'Manual'}];
const other=[{lesson_date:k(add(3)),start_time:'11:00:00',duration_hours:2,instructor_id:'i1',student_account_id:null}];
const posts=[],pushes=[];
async function open(w){const ctx=await b.newContext({viewport:{width:w,height:w<500?844:900},hasTouch:w<500,deviceScaleFactor:1});const p=await ctx.newPage();p._e=[];p.on('pageerror',e=>p._e.push(e.message));
 await p.route('**/*',async r=>{const u=new URL(r.request().url()),m=r.request().method();
  if(u.href.includes('supabase')&&u.href.endsWith('.js'))return r.fulfill({path:'/tmp/claude-0/sbjs/package/dist/umd/supabase.js',contentType:'application/javascript'});
  if(/bootstrap@[0-9.]+\/dist\/css\/bootstrap(\.min)?\.css/.test(u.href))return r.fulfill({path:B+'bootstrap/dist/css/bootstrap.min.css',contentType:'text/css'});
  if(/bootstrap-icons[^/]*\/font\/bootstrap-icons(\.min)?\.css/.test(u.href))return r.fulfill({path:B+'bootstrap-icons/font/bootstrap-icons.css',contentType:'text/css'});
  if(/bootstrap-icons\.woff2?/.test(u.href))return r.fulfill({path:B+'bootstrap-icons/font/fonts/'+u.pathname.split('/').pop(),contentType:'font/woff2'});
  if(u.pathname.startsWith('/rest/v1/')){const t=u.pathname.split('/')[3];const single=(r.request().headers()['accept']||'').includes('pgrst.object');
   if(m==='POST'){posts.push({t,body:r.request().postData()});return r.fulfill({status:201,contentType:'application/json',body:'[]'})}
   if(m!=='GET')return r.fulfill({status:204,body:''});
   let rows=[];const q=u.search;
   if(t==='student_accounts')rows=[{id:'a1',full_name:'Sam Student',phone:'07700900123',instructor_id:'i1',status:'active'}];
   if(t==='instructors')rows=[{id:'i1',full_name:'Dana Instructor',phone:'07700900001',status:'approved'}];
   if(t==='lessons')rows=q.includes('student_account_id')?lessons:lessons.concat(other);
   if(t==='lesson_confirmations')rows=[{lesson_id:'L1',student_confirmed:true}];
   return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(single?(rows[0]||null):rows)});}
  if(u.pathname.includes('/functions/')){pushes.push(r.request().postData());return r.fulfill({status:200,contentType:'application/json',body:'{"ok":true}'})}
  if(u.pathname.includes('/auth/'))return r.fulfill({status:200,contentType:'application/json',body:'{}'});
  return u.hostname==='localhost'?r.continue():r.fulfill({status:200,body:''});});
 await p.addInitScript(()=>{localStorage.setItem('dsq_cookie_consent','rejected');const x={id:'a1',name:'Sam Student',phone:'07700900123',instructor_id:'i1'};localStorage.setItem('dsq_student',JSON.stringify(x));sessionStorage.setItem('dsq_student',JSON.stringify(x))});
 await p.goto('http://localhost:8765/student.html',{waitUntil:'domcontentloaded'});await p.waitForTimeout(3500);await p.evaluate(()=>{const st=document.createElement('style');st.textContent='#dwOv,.dsq-overlay{display:none!important}';document.head.appendChild(st)});return p}
for(const w of [390,1280]){
 const p=await open(w);posts.length=0;pushes.length=0;
 await p.evaluate(()=>switchTab('calendar'));await p.waitForTimeout(1500);
 const o=await p.evaluate(()=>({days:document.querySelectorAll('.cal-day').length,dots:document.querySelectorAll('.cal-dot').length,sel:document.querySelectorAll('.cal-day.is-sel').length,today:document.querySelectorAll('.cal-day.is-today').length,over:[...document.querySelectorAll('#panel-calendar *')].some(e=>e.getBoundingClientRect().right>innerWidth+1),range:(document.getElementById('calRange')||{}).textContent}));
 ok(o.days===7&&o.today===1&&o.sel===1&&!o.over,w+'px: a 7-day week with today marked and nothing spilling sideways ('+o.range+')');
 await p.screenshot({path:SHOT+'week-'+w+'.png'});
 // tap tomorrow: shows the booked lesson, requires confirm
 const tomorrow=k(add(1));const tomorrowInWeek=await p.evaluate(t=>!!document.querySelector('.cal-day[data-k="'+t+'"]'),tomorrow);
 if(tomorrowInWeek){await p.click('.cal-day[data-k="'+tomorrow+'"]');await p.waitForTimeout(500);
  const t=await p.evaluate(()=>document.getElementById('calDay').innerText.replace(/\s+/g,' '));
  ok(/15:00/.test(t)&&/Please confirm/.test(t),w+'px: a booked lesson shows its time and "Please confirm"');}
 // monday lesson was confirmed & past
 const mon=k(add(-dow));await p.click('.cal-day[data-k="'+mon+'"]');await p.waitForTimeout(400);
 const tm=await p.evaluate(()=>document.getElementById('calDay').innerText.replace(/\s+/g,' '));
 ok(dow===0?/10:00/.test(tm):/Completed/.test(tm)&&/10:00/.test(tm),w+'px: a past lesson shows as Completed');
 if(dow>0)ok(!(await p.evaluate(()=>!!document.getElementById('calSlots'))),w+'px: no "request" slots on a past day');
 // day 3 days ahead: instructor busy 11:00-13:00 must be disabled
 const d3=k(add(3));const in3=await p.evaluate(t=>!!document.querySelector('.cal-day[data-k="'+t+'"]'),d3);
 let target=in3?d3:null;
 if(!target){await p.click('#calNext');await p.waitForTimeout(900);target=k(add(7-dow));}
 await p.click('.cal-day[data-k="'+target+'"]');await p.waitForTimeout(700);
 const slots=await p.evaluate(()=>[...document.querySelectorAll('.cal-slot')].map(b=>[b.textContent,b.disabled]));
 ok(slots.length>=20&&slots.some(s=>s[0]==='09:00'&&!s[1]),w+'px: tapping a day shows time slots ('+slots.length+')');
 if(in3){ok(slots.filter(s=>['11:00','11:30','12:00','12:30'].includes(s[0])).every(s=>s[1])&&slots.find(s=>s[0]==='10:30')[1]===true,w+'px: times the instructor is already busy are greyed out (incl. a 2h lesson that would overlap)');}
 ok(await p.evaluate(()=>[...document.querySelectorAll('.cal-seg button')].map(b=>b.dataset.d).join()==='1,2,2.5,3'&&document.querySelector('.cal-seg button.on').dataset.d==='2'),w+'px: lessons are 2h is the default; 1h is offered too (1h, 2h, 2.5h, 3h)');
 await p.click('.cal-seg button[data-d="1"]');await p.waitForTimeout(250);ok(await p.evaluate(()=>/only possible if your instructor agrees/.test(document.getElementById('calDay').innerText)),w+'px: choosing 1h says it is only possible if the instructor agrees');await p.click('.cal-seg button[data-d="2"]');await p.waitForTimeout(250);
 await p.click('.cal-slot:not([disabled])');await p.waitForTimeout(500);
 const sum=await p.evaluate(()=>({t:document.querySelector('.cal-sum-t').innerText,wa:(document.getElementById('calWa')||{}).href}));
 ok(/to/.test(sum.t)&&/^https:\/\/wa\.me\/447700900001\?text=/.test(sum.wa||''),w+'px: a summary appears with Send and WhatsApp (' + sum.t.replace(/\s+/g,' ') + ')');
 ok(/Could%20I%20book%20a%20lesson/.test(sum.wa)&&/2%20hrs/.test(sum.wa),w+'px: the WhatsApp message names the day, time and length');
 await p.screenshot({path:SHOT+'request-'+w+'.png',fullPage:false});
 await p.click('#calSend');await p.waitForTimeout(900);
 const msg=posts.find(x=>x.t==='student_messages');
 ok(msg&&/Lesson request: Sam Student/.test(msg.body)&&/\[req:\d{4}-\d{2}-\d{2}\|\d{2}:\d{2}\|2\]/.test(msg.body)&&/"sender":"student"/.test(msg.body)&&/"instructor_id":"i1"/.test(msg.body),w+'px: the request is saved as a message to the instructor with the add-to-calendar tag');
 ok(pushes.some(x=>x&&/Lesson request/.test(x)&&/"tab":"students"/.test(x)),w+'px: the instructor is sent a push alert');
 ok(await p.evaluate(()=>/Request sent/.test(document.getElementById('calSum').innerText)),w+'px: the student sees "Request sent"');
 ok(await p.evaluate(()=>document.querySelectorAll('.cal-dot.req').length>=1),w+'px: the pending request shows on the week as a dashed "Requested" marker');
 await p.screenshot({path:SHOT+'sent-'+w+'.png'});
 // ---- reschedule + confirm from the calendar, notifications to the instructor, WhatsApp
 posts.length=0;pushes.length=0;
 if(tomorrowInWeek||true){const tk=k(add(1));
  await p.evaluate(()=>{const b=document.querySelector('#panel-calendar');});
  if(!await p.evaluate(t=>!!document.querySelector('.cal-day[data-k="'+t+'"]'),tk)){await p.click('#calToday');await p.waitForTimeout(800)}
  await p.click('.cal-day[data-k="'+tk+'"]');await p.waitForTimeout(500);
  ok(await p.evaluate(()=>!!document.querySelector('[data-resch]')&&!!document.querySelector('[data-conf]')),w+'px: an upcoming lesson has Confirm and Reschedule buttons');
  await p.click('[data-conf]');await p.waitForTimeout(1200);
  const cm=posts.find(x=>x.t==='lesson_confirmations'||x.t==='student_messages'&&/confirmed their lesson/.test(x.body));
  ok(!!cm&&pushes.some(x=>x&&/Lesson Confirmed/.test(x)),w+'px: Confirm from the calendar records it and alerts the instructor');
  ok(await p.evaluate(()=>!document.querySelector('[data-conf]')&&/Confirmed/.test(document.getElementById('calDay').innerText)),w+'px: the lesson then shows as Confirmed');
  posts.length=0;pushes.length=0;
  await p.click('[data-resch]');await p.waitForTimeout(500);
  ok(await p.evaluate(()=>document.getElementById('rescheduleModal').classList.contains('open')&&/at 15:00/.test(document.getElementById('reschCurrentLesson').textContent)),w+'px: Reschedule opens with that lesson');
  await p.evaluate(()=>{const d=document.getElementById('reschDate');d.value='2027-01-05';d.dispatchEvent(new Event('input',{bubbles:true}));const t=document.getElementById('reschTime');t.value='11:00';t.dispatchEvent(new Event('input',{bubbles:true}));const r=document.getElementById('reschReason');r.value='Work shift';r.dispatchEvent(new Event('input',{bubbles:true}))});
  const wa=await p.evaluate(()=>document.getElementById('reschWa').href);
  ok(/^https:\/\/wa\.me\/447700900001\?text=/.test(wa)&&/reschedule/i.test(decodeURIComponent(wa))&&/Work%20shift/.test(wa),w+'px: the WhatsApp button has the reschedule message ready');
  await p.evaluate(()=>submitReschedule());await p.waitForTimeout(900);
  ok(posts.some(x=>x.t==='reschedule_requests'&&/"preferred_date":"2027-01-05"/.test(x.body)),w+'px: the reschedule request is saved for the instructor portal');
  ok(posts.some(x=>x.t==='student_messages'&&/Reschedule request/.test(x.body))&&pushes.some(x=>x&&/Reschedule request/.test(x)&&/"tab":"cal"/.test(x)),w+'px: the instructor is messaged and sent a push alert');
 }
 ok(p._e.length===0,w+'px: no page errors '+JSON.stringify(p._e.slice(0,2)));
 await p.close();}
console.log(f?'FAILED':'ALL PASS');await b.close();})();
