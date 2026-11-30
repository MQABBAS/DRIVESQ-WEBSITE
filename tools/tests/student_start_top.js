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

{const p=await open(390);
 await p.evaluate(()=>{window.__x=0});
 const y0=await p.evaluate(()=>scrollY);
 ok(y0===0,'after sign-in the page starts at the very top (scrollY='+y0+')');
 // content loading late and pushing the page down (nobody scrolled): it still ends at the top
 await p.evaluate(()=>{_startAtTop();window.scrollTo(0,document.body.scrollHeight);});
 await p.waitForTimeout(1000);
 ok(await p.evaluate(()=>scrollY===0),'if the page gets pushed down by late content it returns to the top (scrollY='+await p.evaluate(()=>scrollY)+')');
 await p.close();}
console.log(f?'FAILED':'ALL PASS');await b.close();})();
