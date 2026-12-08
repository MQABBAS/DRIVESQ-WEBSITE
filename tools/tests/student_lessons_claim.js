// student.html: lessons with no student_account_id (booked by an instructor before the link existed / after a reassign) must still reach the student.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};
const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
const day=n=>{const d=new Date(Date.now()+n*864e5);return d.toISOString().slice(0,10)};
const L=[
 {id:'l1',instructor_id:'i2',student_name:'Someone Else',student_phone:'07700900123',student_account_id:null,lesson_date:day(2),start_time:'10:00'}, // phone match, other name
 {id:'l2',instructor_id:'i2',student_name:'sam student',student_phone:null,student_account_id:null,lesson_date:day(3),start_time:'11:00'},   // name match under instructor
 {id:'l3',instructor_id:'i2',student_name:'Other Kid',student_phone:'07700911111',student_account_id:null,lesson_date:day(4),start_time:'12:00'}, // not theirs
 {id:'l4',instructor_id:'i9',student_name:'Sam Student',student_phone:'07999999999',student_account_id:null,lesson_date:day(5),start_time:'13:00'}, // same name, other instructor, other phone: not theirs
 {id:'l5',instructor_id:'i2',student_name:'Sam Student',student_phone:'07700900123',student_account_id:'a1',lesson_date:day(6),start_time:'14:00'}];
const ACC=[{id:'a1',full_name:'Sam Student',phone:'07700900123',email:'s@x.com',status:'active',instructor_id:'i2',student_code:'S1',created_at:new Date().toISOString()}];
await p.addInitScript(s=>{localStorage.setItem('dsq_student',s);sessionStorage.setItem('dsq_student',s);},JSON.stringify({id:'a1',name:'Sam Student',phone:'07700900123',instructor_id:'i2'}));
await p.route('**/*',async r=>{const u=new URL(r.request().url());const m=r.request().method();
 if(u.href.includes('supabase')&&u.href.endsWith('.js'))return r.fulfill({path:'/tmp/claude-0/sbjs/package/dist/umd/supabase.js',contentType:'application/javascript'});
 if(u.pathname.startsWith('/rest/v1/')){const t=u.pathname.split('/')[3];const single=(r.request().headers()['accept']||'').includes('pgrst.object');let out=[];
  if(t==='student_accounts')out=ACC;
  if(t==='lessons'){const sp=u.searchParams;
   if(m==='PATCH'){const ids=(sp.get('id')||'').replace(/^in\.\(|\)$/g,'').split(',');const body=JSON.parse(r.request().postData()||'{}');L.forEach(x=>{if(ids.includes(x.id))Object.assign(x,body)});return r.fulfill({status:204,body:''});}
   out=L.filter(x=>{
    const a=sp.get('student_account_id');if(a==='is.null'&&x.student_account_id!==null)return false;if(a&&a.startsWith('eq.')&&x.student_account_id!==a.slice(3))return false;
    const ii=sp.get('instructor_id');if(ii&&ii.startsWith('eq.')&&x.instructor_id!==ii.slice(3))return false;
    const sn=sp.get('student_name');if(sn&&sn.startsWith('ilike.')&&String(x.student_name).toLowerCase()!==sn.slice(6).toLowerCase())return false;
    const ph=sp.get('student_phone');if(ph&&ph.startsWith('ilike.')){const d=String(x.student_phone||'').replace(/\D/g,'');const core=ph.slice(6).replace(/%/g,'');if(!d.includes(core))return false;}
    return true;});}
  return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(single?(out[0]||null):out)});}
 if(u.pathname.includes('/functions/')||u.pathname.includes('/auth/'))return r.fulfill({status:200,contentType:'application/json',body:'{}'});
 return u.hostname==='localhost'?r.continue():r.fulfill({status:200,body:''});});
await p.goto('http://localhost:8765/student.html',{waitUntil:'domcontentloaded'});await p.waitForTimeout(3500);
const ids=await p.evaluate(()=>studentLessons.map(l=>l.id).sort());
ok(ids.includes('l1'),'unlinked lesson with the student\'s phone (different name) is now visible');
ok(ids.includes('l2'),'unlinked lesson under this instructor with the student\'s name is now visible');
ok(ids.includes('l5'),'already-linked lesson still visible');
ok(!ids.includes('l3'),'someone else\'s unlinked lesson is NOT claimed');
ok(!ids.includes('l4'),'same-name lesson of another instructor with another phone is NOT claimed');
ok(L.find(x=>x.id==='l1').student_account_id==='a1'&&L.find(x=>x.id==='l3').student_account_id===null,'link written back to the database only for the student\'s own lessons');
ok(errs.length===0,'no page errors '+JSON.stringify(errs));
console.log(f?'FAILED '+f:'ALL PASS');await b.close();process.exit(f?1:0)})();
