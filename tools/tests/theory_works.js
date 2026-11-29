// Theory: the 700-question bank, 14 mock tests, practice, scoring and saving, on the website AND on the iPhone app's own copy.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};
for(const [label,base] of [['WEBSITE','http://localhost:8765'],['IPHONE APP COPY','http://localhost:8766']]){
 const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));const posts=[];var window_bodies=[];
 await p.route('**/*',async r=>{const u=new URL(r.request().url()),m=r.request().method();if(u.hostname==='localhost')return r.continue();
  if(u.href.includes('supabase')&&u.href.endsWith('.js'))return r.fulfill({path:'/tmp/claude-0/sbjs/package/dist/umd/supabase.js',contentType:'application/javascript'});
  if(u.pathname.startsWith('/rest/v1/')){const t=u.pathname.split('/')[3];if(m!=='GET'){posts.push(t+' '+m);if(t==='student_theory_mock_results')(window_bodies||(window_bodies=[])).push(JSON.parse(r.request().postData()||'[]'));return r.fulfill({status:201,contentType:'application/json',body:'[]'});}const single=(r.request().headers()['accept']||'').includes('pgrst.object');const rows=t==='student_accounts'?[{id:'a1',full_name:'Sam Student',phone:'07700900123',instructor_id:'i1',status:'active'}]:[];return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(single?(rows[0]||null):rows)});}
  if(u.pathname.includes('/functions/')||u.pathname.includes('/auth/'))return r.fulfill({status:200,contentType:'application/json',body:'{}'});
  return r.fulfill({status:200,body:''});});
 await p.addInitScript(()=>{localStorage.setItem('dsq_cookie_consent','rejected');localStorage.setItem('dsq_sound','off');const s={id:'a1',name:'Sam Student',phone:'07700900123',instructor_id:'i1'};localStorage.setItem('dsq_student',JSON.stringify(s));sessionStorage.setItem('dsq_student',JSON.stringify(s));});
 await p.goto(base+'/student.html',{waitUntil:'domcontentloaded'});await p.waitForTimeout(2500);
 const bank=await p.evaluate(()=>{const B=window.THEORY_BANK||[];const ids=new Set(B.map(q=>q.id));return{n:B.length,uniq:ids.size,badOpts:B.filter(q=>!Array.isArray(q.opts)||q.opts.length!==4||q.opts.some(o=>!o)).length,badAns:B.filter(q=>!(q.ans>=0&&q.ans<4)).length,cats:[...new Set(B.map(q=>q.cat))].length}});
 ok(bank.n===700&&bank.uniq===700,label+': 700 unique questions load ('+bank.n+'/'+bank.uniq+')');
 ok(bank.badOpts===0&&bank.badAns===0,label+': every question has 4 options and a valid answer');
 ok(bank.cats===8,label+': 8 categories');
 const tests=await p.evaluate(()=>{const r=[];for(let i=1;i<=14;i++){const q=getTestQuestions(i);r.push(q.length)}return r});
 ok(tests.length===14&&tests.every(n=>n===50),label+': all 14 mock tests have 50 questions ('+tests.join(',')+')');
 // full mock test: answer everything correctly
 await p.evaluate(()=>{openMockTest();startMockTest(1)});await p.waitForTimeout(300);
 ok(await p.evaluate(()=>mockMode==='test'&&mockQuestions.length===50&&!!document.querySelector('#mockTestInner .q-opt')),label+': mock test 1 starts and shows a question');
 for(let i=0;i<50;i++){await p.evaluate(()=>{selectAnswer(mockQuestions[mockCurrent].ans);nextQuestion()});}
 await p.waitForTimeout(500);
 const res=await p.evaluate(()=>document.getElementById('mockTestInner').textContent.replace(/\s+/g,' '));
 ok(/PASS/.test(res)&&/50\/50/.test(res),label+': all correct -> PASS 50/50');
 ok(posts.some(x=>/student_theory|student_progress|mock/i.test(x)),label+': the result is saved to the database ('+posts.filter(x=>/theory|progress|mock/i.test(x)).join(', ')+')');
 {const LIVE=['student_account_id','test_number','score','total_questions','passed','completed_at'];const keys=[...new Set(window_bodies.flatMap(a=>a.flatMap(o=>Object.keys(o))))];ok(keys.length>0&&keys.every(k=>LIVE.includes(k)),label+': the saved result only uses columns that exist in the live table ('+keys.join(',')+')');}
 // all wrong -> fail
 await p.evaluate(()=>{startMockTest(2)});for(let i=0;i<50;i++){await p.evaluate(()=>{selectAnswer((mockQuestions[mockCurrent].ans+1)%4);nextQuestion()});}await p.waitForTimeout(400);
 ok(/FAIL/.test(await p.evaluate(()=>document.getElementById('mockTestInner').textContent)),label+': all wrong -> FAIL');
 // practice with feedback
 await p.evaluate(()=>{startPractice('mixed',5)});await p.waitForTimeout(200);
 await p.evaluate(()=>{selectAnswer(mockQuestions[mockCurrent].ans);submitPracticeAnswer()});await p.waitForTimeout(200);
 ok(await p.evaluate(()=>practiceStats.correct===1&&!document.getElementById('answerFeedback').classList.contains('hidden')),label+': practice shows instant feedback and counts it');
 // learn hub
 await p.evaluate(()=>switchTab('learn'));await p.waitForTimeout(600);
 ok(await p.evaluate(()=>document.querySelector('#panel-learn').textContent.length>200&&!document.getElementById('panel-learn').classList.contains('hidden')),label+': the Learn tab opens with content');
 const real=errs.filter(e=>!/reading 'id'/.test(e));ok(real.length===0,label+': no page errors '+JSON.stringify(real));
 await p.close();}
console.log(f?'FAILED':'ALL PASS');await b.close();})();
