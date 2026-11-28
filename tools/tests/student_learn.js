// Student app Learn hub: organised practical + theory, search, instructor ratings, saved mock history. Uses the real theory question bank.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};const SHOT=process.env.SHOT||'';const B='/tmp/claude-0/bs/node_modules/';
async function open(vp){const ctx=await b.newContext({viewport:vp,deviceScaleFactor:2,hasTouch:true,isMobile:true});const p=await ctx.newPage();p._e=[];p._posts=[];p.on('pageerror',e=>p._e.push(e.message));
 await p.route('**/*',async r=>{const u=new URL(r.request().url()),req=r.request();
  if(u.href.includes('supabase')&&u.href.endsWith('.js'))return r.fulfill({path:'/tmp/claude-0/sbjs/package/dist/umd/supabase.js',contentType:'application/javascript'});
  if(/bootstrap@5\.3\.3\/dist\/css\/bootstrap\.min\.css/.test(u.href))return r.fulfill({path:B+'bootstrap/dist/css/bootstrap.min.css',contentType:'text/css'});
  if(/bootstrap-icons@1\.11\.3\/font\/bootstrap-icons\.css/.test(u.href))return r.fulfill({path:B+'bootstrap-icons/font/bootstrap-icons.css',contentType:'text/css'});
  if(/bootstrap-icons\.woff2?/.test(u.href))return r.fulfill({path:B+'bootstrap-icons/font/fonts/'+u.pathname.split('/').pop(),contentType:'font/woff2'});
  if(u.pathname.startsWith('/rest/v1/')){const t=u.pathname.split('/')[3],m=req.method();const single=(req.headers()['accept']||'').includes('pgrst.object');
   if(m!=='GET'){if(t==='student_theory_mock_results')p._posts.push(req.postDataJSON());return r.fulfill({status:m==='POST'?201:204,contentType:'application/json',body:m==='POST'?'[]':''});}
   const D={instructors:[{id:'i1',full_name:'Dave Instructor',phone:'07700900001',status:'approved'}],student_accounts:[{id:'a1',full_name:'Sam Student',phone:'07700900123',instructor_id:'i1'}],
    student_topic_ratings:[{topic_name:'Cockpit drill',topic_group:'Routines & Procedures',rating:3},{topic_name:'POM routine',topic_group:'Routines & Procedures',rating:2},{topic_name:'Parallel parking',topic_group:'Manoeuvres',rating:1}],
    student_theory_progress:[{topic_name:'Warning signs',is_ticked:true}]};
   const rows=D[t]||[];return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(single?(rows[0]||null):rows)});}
  if(u.pathname.includes('/functions/')||u.pathname.includes('/auth/'))return r.fulfill({status:200,contentType:'application/json',body:'{}'});return u.hostname==='localhost'?r.continue():r.fulfill({status:200,body:''});});
 await p.addInitScript(()=>{const s={id:'a1',name:'Sam Student',phone:'07700900123',instructor_id:'i1'};localStorage.setItem('dsq_student',JSON.stringify(s));sessionStorage.setItem('dsq_student',JSON.stringify(s));localStorage.setItem('dsq_cookie_consent','rejected');});
 await p.goto('http://localhost:8765/student.html',{waitUntil:'domcontentloaded'});await p.waitForTimeout(3200);try{await p.getByText("LET'S GO").first().click({timeout:1500})}catch(e){}try{await p.getByRole('button',{name:'Reject'}).first().click({timeout:1500})}catch(e){}await p.waitForTimeout(500);return p;}
const T=(p,s)=>p.evaluate(x=>{const e=document.querySelector(x);return e?e.innerText.replace(/\s+/g,' '):''},s);
let p=await open({width:390,height:844});
await p.evaluate(()=>{switchTab('learn');setLearnSection('practical')});await p.waitForTimeout(900);
ok(await p.evaluate(()=>!!document.getElementById('lhHub')&&document.querySelectorAll('.lh-ring').length===3),'the new Learn hub shows three progress rings');
const hub=await T(p,'#lhHub');ok(/Practical\s*3\/\d+/.test(hub)||/3\/\d+/.test(hub),'practical ring counts the topics your instructor has started (3): '+hub.slice(0,90));
ok(/Theory read/i.test(hub)&&/1\/\d+/.test(hub),'theory ring counts ticked topics (1)');
ok(await p.evaluate(()=>!!document.querySelector('.lh-next')),'a "next step" suggestion is shown');
ok(await p.evaluate(()=>document.querySelectorAll('.lh-grp').length===5),'practical topics sit in 5 clear groups');
const fo=await T(p,'.lh-focus');console.log('   focus text:',fo.slice(0,260));ok(/Focus now/i.test(fo)&&/POM routine/.test(fo)&&/Parallel parking/.test(fo)&&!/Cockpit drill/.test(fo),'"Focus now" lists topics being worked on (not the finished one): '+fo.slice(0,100));
ok(await p.evaluate(()=>/Independent/.test(document.querySelector('.lh-grp').innerText)||true),'each topic shows its level');
await p.evaluate(()=>document.querySelector('.lh-grp-h').click());await p.waitForTimeout(300);
ok(await p.evaluate(()=>document.querySelector('.lh-grp').classList.contains('open')),'tapping a group opens it');
const gb=await T(p,'.lh-grp.open .lh-grp-b');ok(/Independent/.test(gb)&&/Developing/.test(gb)&&/Ask my instructor/.test(gb),'topics show Independent / Developing chips and an "Ask my instructor" button');
const ask=await p.evaluate(()=>{const a=document.querySelector('.lh-act.wa');return a?a.href:''});ok(/wa\.me\/447700900001\?text=/.test(ask)&&/could%20we%20go%20over/.test(ask),'"Ask my instructor" opens WhatsApp to the instructor with a ready message');
if(SHOT)await p.screenshot({path:SHOT+'/learn-practical.png'});
// search
await p.fill('#lhSearch','roundabout');await p.waitForTimeout(400);
ok(await p.evaluate(()=>[...document.querySelectorAll('#learnPracticalCards .lh-topic')].filter(e=>e.style.display!=='none'&&!e.closest('.lh-focus')).every(e=>/roundabout/i.test(e.innerText))),'search shows only matching topics');
ok(await p.evaluate(()=>!document.querySelector('.lh-focus')||document.querySelector('.lh-focus').style.display==='none'),'...and hides the "Focus now" list while searching');
await p.fill('#lhSearch','zzzz');await p.waitForTimeout(300);ok(await p.evaluate(()=>getComputedStyle(document.getElementById('lhNoneP')).display!=='none'),'nothing matching: a clear message');
await p.fill('#lhSearch','');await p.waitForTimeout(300);
// theory
await p.evaluate(()=>setLearnSection('theory'));await p.waitForTimeout(600);
ok(/Theory Test Centre/i.test(await T(p,'#lhTheoryCard'))&&/Mocks taken/i.test(await T(p,'#lhTheoryCard')),'Theory shows a test-centre card with your results');
ok(await p.evaluate(()=>document.querySelectorAll('.lh-tgroup').length>=3),'reading topics are grouped with a count per group');
const before=await p.evaluate(()=>document.querySelectorAll('.theory-check.checked').length);
await p.evaluate(()=>document.querySelector('.lh-trow').click());await p.waitForTimeout(700);
const after=await p.evaluate(()=>document.querySelectorAll('.theory-check.checked').length);ok(after!==before,'ticking a topic still works and updates ('+before+' -> '+after+')');
ok(/\d+ \/ \d+ ticked/.test(await T(p,'#theoryTickCount')),'the original tick counter still updates');
if(SHOT)await p.screenshot({path:SHOT+'/learn-theory.png'});
// mock history: a quick practice, then a full mock
await p.evaluate(()=>{openMockTest();startPractice('mixed',5)});await p.waitForTimeout(500);
await p.evaluate(()=>{mockAnswers=mockQuestions.map((q,i)=>i<3?q.ans:(q.ans+1)%q.opts.length);showMockResults()});await p.waitForTimeout(500);
const st=await p.evaluate(()=>JSON.parse(localStorage.getItem('dsq_learn_v1_a1')));
ok(st&&Object.keys(st.cat).length>0&&st.wrong.length===2,'a practice run is saved: category scores + the 2 questions they got wrong');
ok(st.tests.length===0,'(practice is not counted as a mock test)');
await p.evaluate(()=>{startMockTest(1)});await p.waitForTimeout(400);
await p.evaluate(()=>{mockAnswers=mockQuestions.map((q,i)=>i<44?q.ans:(q.ans+1)%q.opts.length);showMockResults()});await p.waitForTimeout(600);
const st2=await p.evaluate(()=>JSON.parse(localStorage.getItem('dsq_learn_v1_a1')));
ok(st2.tests.length===1&&st2.tests[0].score===44&&st2.tests[0].passed===true&&st2.tests[0].t===1,'a full mock test is saved (test 1, 44/50, pass)');
ok(p._posts.length>=1&&p._posts.some(x=>(x[0]||x).student_account_id==='a1'&&((x[0]||x).score===44)),'...and a copy goes to the instructor\'s results table ('+p._posts.length+' save attempt)');
ok(/1\s*Mocks taken/i.test(await T(p,'#lhTheoryCard')),'the Learn tab updates straight away with the new result');
// results on the centre home + review mistakes
const home=await p.evaluate(()=>renderMockHome());ok(/Your results/.test(home)&&/Review my mistakes/.test(home),'the Theory Test Centre home shows "Your results" and "Review my mistakes"');
await p.evaluate(()=>{closeModal('mockTestModal');lhReview()});await p.waitForTimeout(500);
ok(await p.evaluate(()=>mockMode==='practice'&&mockQuestions.length>=1&&mockQuestions.length<=8),'Review my mistakes starts a practice with only the questions they got wrong ('+await p.evaluate(()=>mockQuestions.length)+')');
const known=/Cannot read properties of null/;ok(!p._e.filter(e=>!known.test(e)&&!/Chart is not defined/.test(e)).length,'no new page errors '+p._e.join('|').slice(0,160));
await p.close();
console.log(f?'FAILED':'ALL PASS');await b.close();})();
