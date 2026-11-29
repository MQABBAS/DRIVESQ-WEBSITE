// Student rates the instructor -> it is saved (the live table has NO student_name column) -> the instructor sees it in the portal.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};
const store=[];
async function mk(kind){const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();p._e=[];p.on('pageerror',e=>p._e.push(e.message));
 await p.route('**/*',async r=>{const u=new URL(r.request().url()),m=r.request().method();if(u.href.includes('supabase')&&u.href.endsWith('.js'))return r.fulfill({path:'/tmp/claude-0/sbjs/package/dist/umd/supabase.js',contentType:'application/javascript'});
  if(u.pathname.startsWith('/rest/v1/')){const t=u.pathname.split('/')[3];const single=(r.request().headers()['accept']||'').includes('pgrst.object');
   if(m==='POST'){const body=JSON.parse(r.request().postData()||'[]');if(t==='student_lesson_feedback'){if(body.some(x=>'student_name' in x||'created_at' in x))return r.fulfill({status:400,contentType:'application/json',body:JSON.stringify({code:'42703',message:'column student_lesson_feedback.student_name does not exist'})});body.forEach(x=>store.push({...x,id:'f'+store.length}));}return r.fulfill({status:201,contentType:'application/json',body:'[]'});}
   if(m!=='GET')return r.fulfill({status:204,body:''});
   let rows=[];if(t==='student_lesson_feedback')rows=store;if(t==='instructors')rows=[{id:'i1',full_name:'Test Instructor',badge_number:'A12345',status:'approved'}];if(t==='student_accounts')rows=[{id:'a1',full_name:'Sam Student',phone:'07700900123',instructor_id:'i1',status:'active'}];
   return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(single?(rows[0]||null):rows)});}
  if(u.pathname.includes('/functions/')||u.pathname.includes('/auth/'))return r.fulfill({status:200,contentType:'application/json',body:'{}'});
  return u.hostname==='localhost'?r.continue():r.fulfill({status:200,body:''});});
 await p.addInitScript(k=>{localStorage.setItem('dsq_cookie_consent','rejected');if(k==='instr')localStorage.setItem('dsq_instructor',JSON.stringify({id:'i1',name:'Test Instructor',badge:'A12345',type:'ADI',phone:'07700900001',email:'t@x.com',area:'M1'}));else{const s={id:'a1',name:'Sam Student',phone:'07700900123',instructor_id:'i1'};localStorage.setItem('dsq_student',JSON.stringify(s));sessionStorage.setItem('dsq_student',JSON.stringify(s));}},kind);
 await p.goto('http://localhost:8765/'+(kind==='instr'?'dashboard':'student')+'.html',{waitUntil:'domcontentloaded'});await p.waitForTimeout(2500);return p;}
// student side
let p=await mk('student');
ok(await p.evaluate(()=>/g\.page\/r\/Cf5Ww977kUeEEBM\/review/.test([...document.querySelectorAll('a')].map(a=>a.href).join(' '))),'the student app "Review Us" button opens the DriveSQ Google review page');
ok(await p.evaluate(()=>![...document.querySelectorAll('a')].some(a=>/google\.com\/search\?sca_esv/.test(a.href))),'the old broken Google search link is gone');
await p.evaluate(()=>{setInstrRating(5);document.getElementById('rateComment').value='Brilliant, very patient';});
await p.evaluate(()=>submitInstrRating());await p.waitForTimeout(800);
ok(await p.evaluate(()=>/Thank you/.test(document.getElementById('rateMsg').textContent)),'rating a student\'s instructor shows "Thank you" (not "Could not submit")');
ok(store.length===1&&store[0].rating===5&&store[0].instructor_id==='i1'&&store[0].comment==='Brilliant, very patient','the rating is stored against the right instructor ('+JSON.stringify(store.map(x=>[x.rating,x.instructor_id]))+')');
await p.close();
// instructor side
p=await mk('instr');
await p.evaluate(()=>switchTab('profile'));await p.waitForTimeout(1200);
const txt=await p.evaluate(()=>document.getElementById('myFeedbackSection').textContent);
ok(/5\.0 \/ 5/.test(txt)&&/Brilliant, very patient/.test(txt)&&/1 review/.test(txt),'the instructor portal shows the new feedback ('+txt.replace(/\s+/g,' ').slice(0,90)+')');
await p.close();
console.log(f?'FAILED':'ALL PASS');await b.close();})();
