// Instructor reminders (about 3 hours and about 1 hour before a lesson) and the student's "lesson booked" message (found by name OR phone).
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};
const AUDIO=()=>{window.__s={n:0};const node=()=>({connect(){return this},start(){window.__s.n++},stop(){},frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){},value:0},gain:{setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){},value:0},Q:{value:0},type:''});const AC=function(){this.currentTime=0;this.sampleRate=8000;this.state='running';this.destination={}};AC.prototype={resume(){},createOscillator:node,createGain:node,createBiquadFilter:node,createDynamicsCompressor:node,createBuffer(){return{getChannelData(){return new Float32Array(10)}}},createBufferSource:node};window.AudioContext=AC;window.webkitAudioContext=AC;};
function hhmm(minsAhead){const d=new Date(Date.now()+minsAhead*60000);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')+':00'}
const now=new Date();const today=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');
async function mk(lessons,accounts,store){const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});const p=await ctx.newPage();p._e=[];p.on('pageerror',e=>p._e.push(e.message));
 await p.route('**/*',async r=>{const u=new URL(r.request().url()),m=r.request().method();if(u.href.includes('supabase')&&u.href.endsWith('.js'))return r.fulfill({path:'/tmp/claude-0/sbjs/package/dist/umd/supabase.js',contentType:'application/javascript'});
  if(u.pathname.startsWith('/rest/v1/')){const t=u.pathname.split('/')[3];const single=(r.request().headers()['accept']||'').includes('pgrst.object');
   if(m==='POST'){const body=JSON.parse(r.request().postData()||'[]');store.push([t,body]);return r.fulfill({status:201,contentType:'application/json',body:'[]'});}
   if(m!=='GET')return r.fulfill({status:204,body:''});
   let rows=[];if(t==='lessons')rows=lessons;if(t==='student_accounts'){const q=u.search;rows=accounts.filter(a=>/phone=in/.test(q)?q.includes(a.phone.replace(/^0/,'')) :/ilike/i.test(q)?q.toLowerCase().includes(encodeURIComponent(a.full_name.toLowerCase()).toLowerCase()):true);}
   return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(single?(rows[0]||null):rows)});}
  if(u.pathname.includes('/functions/')){store.push(['EDGE',r.request().postData()]);return r.fulfill({status:200,contentType:'application/json',body:'{}'});}if(u.pathname.includes('/auth/'))return r.fulfill({status:200,contentType:'application/json',body:'{}'});
  return u.hostname==='localhost'?r.continue():r.fulfill({status:200,body:''});});
 await p.addInitScript(AUDIO);await p.addInitScript(()=>{localStorage.setItem('dsq_cookie_consent','rejected');localStorage.setItem('dsq_instructor',JSON.stringify({id:'i1',name:'Test Instructor',badge:'A12345',type:'ADI',phone:'07700900001',email:'t@x.com',area:'M1'}));});
 await p.goto('http://localhost:8765/dashboard.html',{waitUntil:'domcontentloaded'});await p.waitForTimeout(2600);return p;}
const L=(id,mins,name)=>({id,instructor_id:'i1',lesson_date:today,start_time:hhmm(mins),duration_hours:1,student_name:name,student_phone:'07700900123',pickup_address:'14 Oak Street',lesson_type:'Manual'});
// reminders
let store=[];let p=await mk([L('l3',150,'Three Hours'),L('l1',40,'One Hour'),L('lfar',400,'Far Away'),L('lpast',-30,'Past One')],[],store);
await p.tap('body');await p.evaluate(()=>{document.getElementById('reminderArea').innerHTML='';shownReminders.clear();window.__s.n=0});
await p.evaluate(()=>checkReminders());await p.waitForTimeout(800);
const txt=await p.evaluate(()=>document.getElementById('reminderArea').textContent.replace(/\s+/g,' '));
ok(/Lesson in about \d hours/.test(txt)&&/Three Hours/.test(txt),'a lesson about 2.5 hours away gets an "in about N hours" heads-up');
ok(/Lesson in ~\d+ minutes/.test(txt)&&/One Hour/.test(txt),'a lesson 40 minutes away gets the "in ~N minutes" reminder');
ok(!/Far Away/.test(txt)&&!/Past One/.test(txt),'no reminder for a lesson 6+ hours away or one that has already started');
ok(await p.evaluate(()=>window.__s.n>0),'the themed chime plays with the reminder');
const rem=[...new Set(store.filter(x=>x[0]==='lesson_reminders').map(x=>x[1][0].reminder_type))].sort();ok(JSON.stringify(rem)==='["1hour","3hour"]','the two reminder types are recorded separately ('+rem+')');
await p.evaluate(()=>checkReminders());await p.waitForTimeout(500);ok((await p.evaluate(()=>document.querySelectorAll('.reminder-banner').length))===2,'running it again does not repeat the reminders');
ok(p._e.filter(e=>!/reading 'id'/.test(e)).length===0,'no page errors');await p.close();
// student booking message: by name, then by phone
for(const [label,accounts,name] of [['by name',[{id:'a1',full_name:'Sam Student',phone:'07700900123',instructor_id:'i1'}],'Sam Student'],['by phone when the name differs',[{id:'a1',full_name:'Samuel Student',phone:'07700900123',instructor_id:'i1'}],'Sam S']]){
 store=[];p=await mk([],accounts,store);
 await p.evaluate(()=>{openAddModal('2026-12-01','Tuesday',1);setPickerMode('new')});await p.waitForTimeout(300);
 await p.evaluate(n=>{document.getElementById('lStudent').value=n;document.getElementById('lPhone').value='07700 900123';document.getElementById('lAddr').value='14 Oak Street';document.getElementById('saveToRoster').checked=false},name);
 await p.evaluate(()=>saveLesson({preventDefault(){}}));await p.waitForTimeout(1500);
 const n=store.filter(x=>x[0]==='pending_notifications');ok(n.length===1&&n[0][1][0].student_account_id==='a1'&&/New Lesson Booked/.test(n[0][1][0].title),'the student is told about a new lesson ('+label+')');
 ok(store.some(x=>x[0]==='EDGE'&&/New Lesson Booked/.test(x[1]||'')),'...and a push is sent too ('+label+')');await p.close();}
console.log(f?'FAILED':'ALL PASS');await b.close();})();
