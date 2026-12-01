// student.html: after an admin moves the student, the open app must show/message the NEW instructor; login picks the newest account.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};
const INS={i1:{id:'i1',full_name:'Old Olive',phone:'07700900001'},i2:{id:'i2',full_name:'New Nina',phone:'07700900002'}};
async function open(seed,acc){const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();p._e=[];p._q=[];p.on('pageerror',e=>p._e.push(e.message));
 if(seed)await p.addInitScript(s=>{localStorage.setItem('dsq_student',s);sessionStorage.setItem('dsq_student',s);},JSON.stringify(seed));
 await p.route('**/*',async r=>{const u=new URL(r.request().url());
  if(u.href.includes('supabase')&&u.href.endsWith('.js'))return r.fulfill({path:'/tmp/claude-0/sbjs/package/dist/umd/supabase.js',contentType:'application/javascript'});
  if(u.pathname.startsWith('/rest/v1/')){const t=u.pathname.split('/')[3];const single=(r.request().headers()['accept']||'').includes('pgrst.object');let out=[];
   if(t==='student_accounts'){p._q.push(u.search);out=acc;}
   if(t==='instructors'){const id=(u.searchParams.get('id')||'').replace('eq.','');out=INS[id]?[INS[id]]:[];}
   return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(single?(out[0]||null):out)});}
  if(u.pathname.includes('/functions/')||u.pathname.includes('/auth/'))return r.fulfill({status:200,contentType:'application/json',body:'{}'});
  return u.hostname==='localhost'?r.continue():r.fulfill({status:200,body:''});});
 await p.goto('http://localhost:8765/student.html',{waitUntil:'domcontentloaded'});await p.waitForTimeout(3000);return p;}
// 1. cached instructor i1, account row now says i2
const ACC=[{id:'a1',full_name:'Sam Student',phone:'07700900123',email:'s@x.com',status:'active',instructor_id:'i2',student_code:'S1',created_at:new Date().toISOString()}];
let p=await open({id:'a1',name:'Sam Student',phone:'07700900123',instructor_id:'i1'},ACC);
ok(await p.evaluate(()=>currentStudent.instructor_id)==='i2','currentStudent.instructor_id refreshed from the account row (i1 -> i2)');
ok(await p.evaluate(()=>JSON.parse(localStorage.getItem('dsq_student')).instructor_id)==='i2','localStorage copy updated');
ok(await p.evaluate(()=>JSON.parse(sessionStorage.getItem('dsq_student')).instructor_id)==='i2','sessionStorage copy updated');
ok(/New Nina/.test(await p.evaluate(()=>document.getElementById('instrName').textContent)),'the instructor card shows the NEW instructor: '+await p.evaluate(()=>document.getElementById('instrName').textContent));
ok(/New Nina/.test(await p.evaluate(()=>document.getElementById('chatInstrName').textContent)),'the chat header shows the NEW instructor');
ok(p._e.length===0,'no page errors '+JSON.stringify(p._e));
// 2. login: ordered newest / most recently used first
p=await open(null,[ACC[0]]);
await p.evaluate(()=>{document.getElementById('loginPhone').value='07700900123';});
await p.evaluate(()=>doLogin());await p.waitForTimeout(1500);
const q=p._q.find(x=>/phone=in/.test(x))||'';
ok(/order=last_login\.desc\.nullslast%2Ccreated_at\.desc|order=last_login\.desc\.nullslast,created_at\.desc/.test(decodeURIComponent(q).replace(/%2C/g,',')||q),'login orders accounts by last_login desc nulls last, then created_at desc: '+decodeURIComponent(q).slice(0,160));
console.log(f?'FAILED '+f:'ALL PASS');await b.close();process.exit(f?1:0)})();
