// admin.html: "Add to Roster" puts a removed/missing student back on the instructor's roster (stubbed supabase, function extracted from the page).
const fs=require('fs'),path=require('path');const src=fs.readFileSync(path.join(__dirname,'..','..','admin.html'),'utf8');
const a=src.indexOf('async function adminAddToRoster()'),e=src.indexOf('window.adminAddToRoster=adminAddToRoster;');const fn=src.slice(a,e);
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch(),p=await b.newPage(),errs=[];p.on('pageerror',x=>errs.push(x.message));let bad=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)bad++};
await p.setContent('<body></body>');
async function run(profiles,ctx){return p.evaluate(async([fn,profiles,ctx])=>{
 const log=[],toasts=[];window.showToast=(m,t)=>toasts.push(m);window.confirm=()=>true;
 window.allInstrs=[{id:'i1',full_name:'Olive Instructor'}];window.allStudentsCache=[];window.viewingId=null;window.filterAllStudents=()=>{};
 window._sdCurrentStudent={name:'Sam Student',phone:'07700900123',address:'1 High St'};window._adminStudentCtx=ctx;
 window.sb={from:t=>{const q={select:()=>q,eq:()=>q,ilike:()=>q,limit:()=>Promise.resolve({data:t==='student_profiles'?profiles:[],error:null}),maybeSingle:()=>Promise.resolve({data:t==='student_accounts'?{id:'a1',phone:'07700900123',instructor_id:'i1'}:null}),
  update:v=>{log.push(['update',t,v]);return{eq:()=>Promise.resolve({error:null})}},insert:v=>{log.push(['insert',t,v]);return Promise.resolve({error:null})}};return q}};
 eval(fn+';window.__f=adminAddToRoster');await window.__f();return{log,toasts};},[fn,profiles,ctx]);}
let r=await run([{id:'p1',status:'deleted_by_instructor'}],{accId:'a1',instrId:'i1',name:'Sam Student'});
ok(r.log.some(l=>l[0]==='update'&&l[1]==='student_profiles'&&l[2].status==='active'),'removed profile set back to active');
ok(r.log.some(l=>l[0]==='update'&&l[1]==='student_accounts'&&l[2].status==='active'),'portal account reactivated');
ok(r.log.some(l=>l[0]==='insert'&&l[1]==='admin_messages'),'instructor notified');
r=await run([],{accId:'a1',instrId:'i1',name:'Sam Student'});
const ins=r.log.find(l=>l[0]==='insert'&&l[1]==='student_profiles');
ok(ins&&ins[2][0].instructor_id==='i1'&&ins[2][0].phone==='07700900123'&&ins[2][0].status==='active','missing profile created with phone, active');
r=await run([{id:'p1',status:'active'}],{accId:'a1',instrId:'i1',name:'Sam Student'});
ok(!r.log.some(l=>l[1]==='student_profiles')&&/already/.test(r.toasts.join()),'already on roster: no duplicate, says so');
r=await run([],{accId:null,instrId:null,name:'Sam Student'});
ok(r.log.length===0,'no instructor: nothing written');
ok(!errs.length,'no page errors '+errs.join());console.log(bad?'FAILED':'ALL PASS');await b.close();process.exit(bad?1:0)})();
