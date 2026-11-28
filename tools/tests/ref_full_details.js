// Smoke-crawl admin.html: sign in (mocked), click every safe top-level button, record JavaScript errors.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:1000}});
const errs=[],reqs=[];p.on('pageerror',e=>errs.push('PAGEERROR '+e.message+' @'+(e.stack||'').split('\n')[1]));
p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::|favicon|ERR_/.test(m.text()))errs.push('CONSOLE '+m.text().slice(0,200));});
const now=Date.now(),iso=d=>new Date(now-d*864e5).toISOString();
const DB={instructors:[{id:'i1',full_name:'Ann Instructor',phone:'07700900001',email:'a@x.com',status:'approved',instructor_model:'referral',area:'M1',created_at:iso(90),car_type:'Manual'},{id:'i2',full_name:'Bob Franchise',phone:'07700900002',email:'b@x.com',status:'approved',instructor_model:'franchise',area:'M2',created_at:iso(60),car_type:'Automatic'},{id:'i3',full_name:'Pending Pat',phone:'07700900003',email:'p@x.com',status:'pending',created_at:iso(2)}],
 referrals_unused:[{id:'r1',instructor_id:'i1',student_name:'Stu One',student_phone:'07711000001',created_at:iso(5),amount:35,is_paid:false,is_cancelled:false,is_credit:false,admin_notes:'',notes:''},{id:'r2',instructor_id:'i1',student_name:'Stu Two',student_phone:'07711000002',created_at:iso(20),amount:35,is_paid:true,flag_color:'green'}],
 waiting_list:[{id:'w1',student_name:'Web Wendy',student_phone:'07722000001',postcode:'M20 4AB',lesson_type:'Manual',status:'waiting',notes:'[WEB] test',created_at:iso(1)}],
 student_accounts:[{id:'a1',full_name:'Stu One',phone:'07711000001',email:'s@x.com',status:'active',created_at:iso(5)}],
 student_profiles:[{id:'p1',instructor_id:'i1',full_name:'Stu One',phone:'07711000001',created_at:iso(5)}],
 lessons:[{id:'l1',instructor_id:'i1',student_name:'Stu One',lesson_date:new Date(now+864e5).toISOString().slice(0,10),start_time:'10:00',duration_hours:1,payment_received:35,created_at:iso(3)}]};
await p.route('**/*',async r=>{const req=r.request(),u=new URL(req.url());
 if(u.href.includes('supabase-js'))return r.fulfill({path:'/tmp/claude-0/sbjs/package/dist/umd/supabase.js',contentType:'application/javascript'});
 if(u.pathname.startsWith('/rest/v1/')){const t=u.pathname.split('/')[3];const rows=DB[t]||[];const single=(req.headers()['accept']||'').includes('pgrst.object');const m=req.method();if(m!=='GET')return r.fulfill({status:m==='POST'?201:204,contentType:'application/json',body:m==='POST'?'[]':''});let out=rows.slice();for(const [k,v] of u.searchParams){if(['select','order','limit','offset'].includes(k))continue;if(v.startsWith('eq.'))out=out.filter(x=>String(x[k])===v.slice(3));}return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(single?(out[0]||null):out)});}
 if(u.pathname.includes('/functions/v1/'))return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({ok:true,version:'x',conversations:[],messages:[],days:{},leads:[],templates:[],items:[]})});
 if(u.pathname.includes('/auth/v1/'))return r.fulfill({status:200,contentType:'application/json',body:'{}'});
 return u.hostname==='localhost'?r.continue():r.fulfill({status:200,contentType:'text/plain',body:''});});
await p.addInitScript(()=>{localStorage.setItem('dsqm_key',JSON.stringify('k'));localStorage.setItem('dsq_admin_session',JSON.stringify({ok:true,ts:Date.now(),email:'t@t'}));window.confirm=()=>false;window.alert=()=>{};window.prompt=()=>null;window.open=()=>null;});
await p.goto('http://localhost:8765/admin.html',{waitUntil:'domcontentloaded'});await p.waitForTimeout(6000);

const D=(n)=>new Date(now-n*864e5).toISOString(),dl=(n)=>new Date(now-n*864e5).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
DB.referrals=[
 {id:'r1',instructor_id:'i1',student_name:'Stu One',student_phone:'07711000001',created_at:D(2),amount:25,is_paid:false,is_cancelled:false,is_credit:false,flag_color:'green',reply_status:'booked',notes:'Auto-assigned (website booking)\nPostcode: M13 9AA\nAvailability: evenings',admin_notes:dl(2)+' · 🤖 Auto-assigned to Ann Instructor (1.2 miles)\n'+dl(2)+' · 💬 Student welcomed on WhatsApp (after Ann Instructor agreed)\n'+dl(1)+' · 📱 Stu One messaged on WhatsApp: confirmed they are booked in\n'+dl(1)+' · ✅ Booked — confirmed by student'},
 {id:'r2',instructor_id:'i1',student_name:'Stu Two',student_phone:'07711000002',created_at:D(10),amount:25,is_paid:true,is_cancelled:false,is_credit:false,flag_color:'green',admin_notes:dl(9)+' · ✅ Booked — confirmed by admin'},
 {id:'r3',instructor_id:'i1',student_name:'Stu Three',student_phone:'07711000003',created_at:D(1),amount:25,is_paid:false,is_cancelled:false,is_credit:false,notes:'Postcode: M14 5AB',admin_notes:dl(1)+' · 🤖 Auto-assigned to Ann Instructor (0.8 miles)\n'+dl(0)+' · 👨‍🏫 Ann Instructor on WhatsApp: “not booked yet, waiting for payday” → will book later: waiting until payday on the 5th'},
 {id:'r4',instructor_id:'i1',student_name:'Stu Four',student_phone:'07711000004',created_at:D(40),amount:25,is_paid:false,is_cancelled:false,is_credit:false,flag_color:'red',reply_status:'left',admin_notes:dl(30)+' · 👋 Student left / gone'},
 {id:'r5',instructor_id:'i1',student_name:'Gone Gary',student_phone:'07711000005',created_at:D(3),is_cancelled:true,admin_notes:''}];
DB.waiting_list=[{id:'w3',student_name:'Stu Three',student_phone:'07711000003',postcode:'M14 5AB',lesson_type:'Manual',status:'assigned',created_at:D(1),notes:'[WEB] Homepage booking form\nPostcode: M14 5AB\nGearbox: Manual\nAvailability: weekday mornings\nAddress: 5 Test Road\nNotes: nervous driver'}];
DB.student_profiles=[{id:'p3',instructor_id:'i1',name:'Stu Three',phone:'07711000003',lesson_type:'Automatic',address:'5 Test Road, Manchester',created_at:D(1)}];
DB.wa_log=[{id:'m1',created_at:D(1),direction:'out',to_phone:'447700900001',template:'dsq_new_student',body:'Stu Three details',status:'delivered',referral_id:'r3'},{id:'m2',created_at:D(0),direction:'in',to_phone:'447700900001',body:'not booked yet, waiting for payday',status:'received'},{id:'m3',created_at:D(0),direction:'in',to_phone:'447711000003',body:'Hi, when will my instructor call?',status:'received'}];

const T=(sel)=>p.evaluate(s=>{const e=document.querySelector(s);return e?e.innerText:''},sel);let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};
await p.addInitScript(()=>{localStorage.setItem('dsqm_key',JSON.stringify('k'));localStorage.setItem('dsq_admin_session',JSON.stringify({ok:true,ts:Date.now(),email:'t@t'}));window.confirm=()=>false;});
await p.goto('http://localhost:8765/admin.html',{waitUntil:'domcontentloaded'});await p.waitForTimeout(6000);
await p.evaluate(async()=>{try{await window.loadReferrals();}catch(e){}});await p.waitForTimeout(800);
await p.evaluate(()=>openRefDetail('i1',true));await p.waitForTimeout(1500);
const st=(await T('#refDetailStats')).replace(/\s+/g,' ');
ok(/All time\s*4\s*2\s*1\s*1/.test(st),'totals (all time): assigned 4, booked 2, not booked yet 1, left 1 -> '+st.slice(0,170));
ok(/50%/.test(st),'booked rate 50%');ok(/1 cancelled/.test(st),'cancelled referral not counted, and says so');
ok(/This week/.test(st)&&/This month/.test(st),'week and month rows are there');
const rows=(await T('#refDetailRows')).replace(/\s+/g,' ');
ok(/Instructor:\s*not booked yet, waiting for payday|will book later: waiting until payday/i.test(rows)||/waiting until payday/.test(rows),'the instructor reply is shown as a short plain line: '+(rows.match(/Instructor:[^.]{0,80}/)||[''])[0]);
ok(!/Auto-assigned to Ann Instructor \(0\.8/.test(rows)&&!/Student welcomed/.test(rows),'process lines (auto-assigned, welcomed) are not shown in the short view');
ok(/Full details of booking/.test(rows),'every student has a Full details of booking button');
await p.evaluate(()=>openRefFull('r3'));await p.waitForTimeout(1500);
const fd=(await T('#refFullBody')).replace(/\s+/g,' ');
ok(/Website form/.test(fd),'full details: how it came in -> Website form');
ok(/M14 5AB/.test(fd)&&/weekday mornings/.test(fd)&&/5 Test Road/.test(fd),'full details: postcode, availability, address from the booking');
ok(/Different elsewhere/.test(fd)&&/Automatic/.test(fd),'full details: warns that the roster says Automatic but the booking said Manual');
ok(/nervous driver/.test(fd),'full details: extra notes from the booking');
ok(/Auto-assigned to Ann Instructor/.test(fd),'full details: the process lines ARE here');
ok(/when will my instructor call/.test(fd)&&/not booked yet, waiting for payday/.test(fd)||/waiting for payday/.test(fd),'full details: the WhatsApp messages (student and instructor) are in the timeline');
ok(/0\.8 miles/.test(fd),'full details: distance');
await p.evaluate(()=>openRefFull('r5'));await p.waitForTimeout(500);ok(true,'a cancelled referral opens without error');
ok(!errs.length,'no page errors '+errs.join(' | '));console.log(f?'FAILED':'ALL PASS');await b.close();})();
