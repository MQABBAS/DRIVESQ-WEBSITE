// A new notification plays the themed chime in both portals; nothing plays when sound is off or when the messages were already there.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};
const AUDIO=()=>{window.__s={n:0,freqs:[]};const node=()=>({connect(){return this},start(){window.__s.n++},stop(){},get frequency(){const o={setValueAtTime(v){window.__s.freqs.push(v)},exponentialRampToValueAtTime(){}};Object.defineProperty(o,'value',{set(v){window.__s.freqs.push(v)},get(){return 0}});return o},gain:{setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){},value:0},Q:{value:0},type:'',buffer:null});const AC=function(){this.currentTime=0;this.sampleRate=8000;this.state='running';this.destination={}};AC.prototype={resume(){},createOscillator:node,createGain:node,createBiquadFilter:node,createDynamicsCompressor:node,createBuffer(){return{getChannelData(){return new Float32Array(10)}}},createBufferSource:node};window.AudioContext=AC;window.webkitAudioContext=AC;};
let msgs=[],pend=[];
async function mk(kind,sound){const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});const p=await ctx.newPage();p._e=[];p.on('pageerror',e=>p._e.push(e.message));
 await p.route('**/*',async r=>{const u=new URL(r.request().url()),m=r.request().method();if(u.href.includes('supabase')&&u.href.endsWith('.js'))return r.fulfill({path:'/tmp/claude-0/sbjs/package/dist/umd/supabase.js',contentType:'application/javascript'});
  if(u.pathname.startsWith('/rest/v1/')){const t=u.pathname.split('/')[3];const single=(r.request().headers()['accept']||'').includes('pgrst.object');if(m!=='GET')return r.fulfill({status:204,body:''});
   let rows=[];if(t==='admin_messages')rows=msgs;if(t==='pending_notifications')rows=pend;if(t==='instructors')rows=[{id:'i1',full_name:'Test Instructor',status:'approved'}];if(t==='student_accounts')rows=[{id:'a1',full_name:'Sam Student',instructor_id:'i1',status:'active'}];
   return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(single?(rows[0]||null):rows)});}
  if(u.pathname.includes('/functions/')||u.pathname.includes('/auth/'))return r.fulfill({status:200,contentType:'application/json',body:'{}'});
  return u.hostname==='localhost'?r.continue():r.fulfill({status:200,body:''});});
 await p.addInitScript(AUDIO);
 await p.addInitScript(([k,s])=>{localStorage.setItem('dsq_cookie_consent','rejected');if(s==='off')localStorage.setItem('dsq_sound','off');if(k==='instr')localStorage.setItem('dsq_instructor',JSON.stringify({id:'i1',name:'Test Instructor',badge:'A12345',type:'ADI',phone:'07700900001',email:'t@x.com',area:'M1'}));else{const x={id:'a1',name:'Sam Student',phone:'07700900123',instructor_id:'i1'};localStorage.setItem('dsq_student',JSON.stringify(x));sessionStorage.setItem('dsq_student',JSON.stringify(x));}},[kind,sound]);
 await p.goto('http://localhost:8765/'+(kind==='instr'?'dashboard':'student')+'.html',{waitUntil:'domcontentloaded'});await p.waitForTimeout(2600);return p;}
// instructor
msgs=[{id:'m1',instructor_id:'i1',subject:'Hello',message_type:'general',body:'x',is_read:false,dismissed:false,created_at:new Date().toISOString()}];
let p=await mk('instr','on');await p.tap('body');await p.waitForTimeout(200);
await p.evaluate(()=>{window.__s.n=0;window.__s.freqs=[]});
await p.evaluate(()=>loadNotifications());await p.waitForTimeout(400);
ok(await p.evaluate(()=>window.__s.n===0),'instructor: the message that was already there makes no sound');
msgs=msgs.concat([{id:'m2',instructor_id:'i1',subject:'New one',message_type:'general',body:'y',is_read:false,dismissed:false,created_at:new Date().toISOString()}]);
await p.evaluate(()=>loadNotifications());await p.waitForTimeout(400);
const fr=await p.evaluate(()=>window.__s.freqs.map(Math.round));
ok(fr.includes(1800)&&fr.includes(1100)&&fr.includes(880)&&fr.includes(1319),'instructor: a NEW message plays the DriveSQ signature: tick-tock then two bells ('+fr.slice(0,5).join(', ')+'...)');
await p.close();
p=await mk('instr','off');msgs=[];await p.evaluate(()=>loadNotifications());msgs=[{id:'m9',instructor_id:'i1',subject:'N',message_type:'general',body:'z',is_read:false,dismissed:false,created_at:new Date().toISOString()}];await p.evaluate(()=>{window.__s.n=0});await p.evaluate(()=>loadNotifications());await p.waitForTimeout(300);
ok(await p.evaluate(()=>window.__s.n===0),'instructor: with sound off nothing plays');await p.close();
// student
pend=[{id:'n1',student_account_id:'a1',title:'New Lesson',body:'b',is_read:false,created_at:new Date().toISOString()}];
p=await mk('student','on');await p.tap('body');await p.evaluate(()=>{window.__s.n=0;window.__s.freqs=[]});await p.evaluate(()=>checkPendingNotifs());await p.waitForTimeout(500);
const fs=await p.evaluate(()=>window.__s.freqs.map(Math.round));
ok(fs.includes(1800)&&fs.includes(1100)&&fs.includes(880)&&fs.includes(1319),'student: a new notification plays the same signature ('+fs.slice(0,4).join(', ')+')');await p.close();
p=await mk('student','off');await p.evaluate(()=>{window.__s.n=0});await p.evaluate(()=>checkPendingNotifs());await p.waitForTimeout(400);
ok(await p.evaluate(()=>window.__s.n===0),'student: with sound off nothing plays');await p.close();
console.log(f?'FAILED':'ALL PASS');await b.close();})();
