// Google Ads offline conversions: the website keeps the ad click ID only with consent, and the admin file
// sends Google exactly the learners who clicked an ad and are confirmed booked, once each, with the right value and time.
const fs=require('fs'),vm=require('vm'),{chromium}=require('playwright');
let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};

(async()=>{
  // ---------- website ----------
  const js=fs.readFileSync('booking-capture.js','utf8');
  const b=await chromium.launch();
  async function visit(consent,firstUrl,laterUrl){
    const p=await b.newPage(),bodies=[];
    await p.route('https://www.drivesq.co.uk/**',r=>r.fulfill({contentType:'text/html',body:'<html><body>x</body></html>'}));
    await p.route('**/rest/v1/waiting_list**',r=>{bodies.push(r.request().postData());r.fulfill({status:201,body:''});});
    await p.goto(firstUrl);
    if(consent)await p.evaluate(v=>localStorage.setItem('dsq_consent',v),consent);else await p.evaluate(()=>localStorage.removeItem('dsq_consent'));
    await p.addScriptTag({content:js});
    if(laterUrl){await p.goto(laterUrl);await p.addScriptTag({content:js});}
    await p.evaluate(()=>fetch('https://vwvbfqrlumvoabzkjxoa.supabase.co/rest/v1/waiting_list',{method:'POST',body:JSON.stringify([{student_name:'T',notes:'hi'}])}));
    const n=JSON.parse(bodies[0])[0].notes;await p.close();return n;
  }
  const G='https://www.drivesq.co.uk/automatic-driving-lessons-manchester.html?gclid=Cj0KCQ_test-1.a';
  let n=await visit(null,G);
  ok(/Source: Google Ads/.test(n)&&!/Google click:/.test(n),'no cookie choice yet: source noted, click ID NOT kept');
  n=await visit('denied',G);
  ok(!/Google click:/.test(n),'cookies rejected: click ID not kept');
  n=await visit('granted',G);
  ok(/\nGoogle click: gclid:Cj0KCQ_test-1\.a @ \d{4}-\d\d-\d\dT/.test(n),'cookies accepted: click ID and click time added to the enquiry');
  n=await visit('granted',G,'https://www.drivesq.co.uk/contact.html');
  ok(/Google click: gclid:Cj0KCQ_test-1\.a/.test(n),'accepted: still kept when they book on a later page');
  n=await visit('granted','https://www.drivesq.co.uk/x.html?gclid=bad id<script>');
  ok(!/Google click:/.test(n),'a malformed click ID is ignored');
  await b.close();

  // ---------- admin ----------
  const admin=fs.readFileSync('admin.html','utf8');
  const marks=/const REF_CONFIRM_MK=[^\n]*/.exec(admin)[0];
  const rule=/function _refAdminBooked\(r\)\{[\s\S]*?\n\}/.exec(admin)[0];
  const now=Date.now(),D=864e5,iso=t=>new Date(t).toISOString();
  const wl=[
    {id:1,student_name:'Ali Khan',student_phone:'07700 900111',created_at:iso(now-20*D),notes:'Source: Google Ads\nGoogle click: gclid:AAA111 @ '+iso(now-20*D-3600e3)},
    {id:2,student_name:'Ali Khan',student_phone:'+447700900111',created_at:iso(now-19*D),notes:'Google click: gclid:AAA111 @ '+iso(now-20*D-3600e3)},  // same click, second enquiry
    {id:3,student_name:'Sara Ali',student_phone:'07700 900222',created_at:iso(now-10*D),notes:'Google click: gclid:BBB222 @ '+iso(now-10*D)},
    {id:4,student_name:'Tom Hughes',student_phone:'07700 900333',created_at:iso(now-5*D),notes:'Google click: gclid:CCC333 @ '+iso(now-5*D)},
    {id:5,student_name:'Maya Patel',student_phone:'07700 900444',created_at:iso(now-5*D),notes:'Google click: gbraid:DDD444 @ '+iso(now-5*D)},
    {id:6,student_name:'Leo Evans',student_phone:'07700 900555',created_at:iso(now-3*D),notes:'Google click: gclid:EEE555 @ '+iso(now-3*D)}
  ];
  const confirmDay=new Date(now-15*D).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
  const refs=[
    {id:'r1',student_name:'Ali Khan',student_phone:'447700900111',amount:30,instructor_id:'i1',flag_color:'green',admin_notes:confirmDay+' · ✅ Booked — confirmed by admin',created_at:iso(now-19*D)},
    {id:'r3',student_name:'Sara Ali',student_phone:'07700900222',amount:25,instructor_id:'i2',flag_color:null,admin_notes:'',created_at:iso(now-9*D)},
    {id:'r4',student_name:'Tom Hughes',student_phone:'07700900333',amount:30,instructor_id:'i3',is_paid:true,created_at:iso(now-4*D)},
    {id:'r5',student_name:'Maya Patel',student_phone:'07700900444',amount:30,instructor_id:'i1',is_paid:true,created_at:iso(now-4*D)},
    {id:'r6',student_name:'Leo Evans',student_phone:'07700900555',amount:30,instructor_id:'i2',flag_color:'red',created_at:iso(now-2*D)},
    {id:'rX',student_name:'Someone Else',student_phone:'07700900999',amount:30,instructor_id:'i2',is_paid:true,created_at:iso(now-2*D)}
  ];
  const q=rows=>{const o={select:()=>o,gte:()=>o,ilike:()=>o,limit:()=>Promise.resolve({data:rows,error:null})};return o;};
  const ctx={window:{},console,URL,Blob:function(){},document:{},Intl,Date,Promise,Set,Math,Number,String,Object,Array,JSON,parseFloat,isNaN,
    sb:{from:t=>q(t==='waiting_list'?wl:refs)},_refAmt:r=>parseFloat(r.amount)||0,_refFeeDefault:()=>30};
  vm.createContext(ctx);vm.runInContext(marks+'\n'+rule+'\nthis._refAdminBooked=_refAdminBooked;',ctx);
  vm.runInContext(fs.readFileSync('admin-gads-upload.js','utf8'),ctx);
  const A=ctx.window.DSQGAds;
  const rows=await A.build(),by=n=>rows.filter(r=>r.name===n);
  const ready=rows.filter(r=>r.state==='ready');
  ok(ready.map(r=>r.click.id).sort().join()==='AAA111,CCC333','only confirmed-booked learners with a gclid are sent ('+ready.map(r=>r.name).join(', ')+')');
  ok(by('Ali Khan').filter(r=>r.state==='ready').length===1,'same click from two enquiries is sent once');
  ok(by('Sara Ali')[0].state==='waiting','given to an instructor but not confirmed: not sent yet');
  ok(by('Leo Evans')[0].state==='lost','not going ahead (red flag): never sent');
  ok(by('Maya Patel')[0].state==='skip','iPhone click (gbraid): listed but not put in the gclid file');
  ok(!rows.some(r=>r.ref&&r.ref.id==='rX'),'a booked learner who never clicked an ad is not sent');
  const ali=ready.find(r=>r.click.id==='AAA111');
  ok(ali.value===30&&ready.find(r=>r.click.id==='CCC333').value===30,'value is the referral fee');
  ok(Math.abs(ali.at-Date.parse(new Date(now-15*D).toISOString().slice(0,10)+'T12:00:00Z'))<36e5*2,'conversion time is the day it was confirmed booked');
  ok(ready.every(r=>r.at>r.click.at&&r.at<now),'every conversion is after its click and not in the future');
  const csv=A.csv(ready).split('\n');
  ok(csv[0]==='Parameters:TimeZone=Europe/London'&&csv[1]==='Google Click ID,Conversion Name,Conversion Time,Conversion Value,Conversion Currency','file has Google\'s header lines');
  ok(csv.slice(2).filter(Boolean).every(l=>/^[A-Za-z0-9_.\-]+,Learner booked \(DriveSQ\),\d{4}-\d\d-\d\d \d\d:\d\d:\d\d,\d+\.\d\d,GBP$/.test(l)),'every row: click ID, exact conversion name, UK time, value, GBP');
  ok(A.ukTime(Date.parse('2027-07-01T11:00:00Z'))==='2027-07-01 12:00:00'&&A.ukTime(Date.parse('2027-01-10T11:00:00Z'))==='2027-01-10 11:00:00','times are UK time, summer and winter');
  console.log(f?f+' FAILED':'ALL PASS');process.exit(f?1:0);
})();
