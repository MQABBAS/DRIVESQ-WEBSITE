// Unit tests (node, no browser) for the admin fixes around auto-assign decline/reassign.
// Functions are cut out of admin.html / admin-autoassign.js / admin-autohub.js and run against a small in-memory fake of supabase-js.
const fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.join(__dirname,'..','..');const html=fs.readFileSync(path.join(root,'admin.html'),'utf8');
let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};
function grab(src,name){ // function source by name, brace matched
  const re=new RegExp('(?:async\\s+)?function '+name+'\\s*\\(');const m=re.exec(src);if(!m)throw new Error('no function '+name);
  let i=src.indexOf('{',m.index),d=0;for(;i<src.length;i++){const c=src[i];if(c==='{')d++;else if(c==='}'){d--;if(!d)break;}}return src.slice(m.index,i+1);}
function grabConst(src,name){const m=new RegExp('const '+name+'=.*;').exec(src);if(!m)throw new Error('no const '+name);return m[0];}

/* ---------- fake supabase ---------- */
function fakeSb(db,log){
  const q=(t)=>{const st={t,op:'select',f:[],patch:null,rows:null,one:false,sel:false};
    const run=()=>{const tbl=db[t]=db[t]||[];let hit=tbl.filter(r=>st.f.every(fn=>fn(r)));
      if(st.op==='insert'){const add=st.rows.map(x=>Object.assign({id:t+'_'+(tbl.length+1)},x));tbl.push(...add);log.push([t,'insert',add]);return{data:st.sel?add:null,error:db.__err&&db.__err[t+':insert']||null};}
      if(st.op==='update'){const e=db.__err&&db.__err[t+':update'];if(e)return{data:null,error:e};hit.forEach(r=>Object.assign(r,st.patch));log.push([t,'update',st.patch,hit.map(r=>r.id)]);return{data:st.sel?hit.map(r=>({id:r.id,key:r.key})):null,error:null};}
      if(st.op==='delete'){const e=db.__err&&db.__err[t+':delete'];if(e)return{data:null,error:e};db[t]=tbl.filter(r=>!hit.includes(r));log.push([t,'delete',hit.map(r=>r.id)]);return{data:null,error:null};}
      return{data:st.one?(hit[0]||null):hit,error:db.__err&&db.__err[t+':select']||null};};
    const o={select(){if(st.op==='select')st.op='select';else st.sel=true;return o;},insert(r){st.op='insert';st.rows=[].concat(r);return o;},update(p){st.op='update';st.patch=p;return o;},delete(){st.op='delete';return o;},
      upsert(r){st.op='insert';st.rows=[].concat(r);return o;},
      eq(k,v){st.f.push(r=>String(r[k])===String(v));return o;},neq(k,v){st.f.push(r=>String(r[k])!==String(v));return o;},in(k,a){st.f.push(r=>a.map(String).includes(String(r[k])));return o;},
      ilike(k,v){const re=new RegExp('^'+String(v).replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/%/g,'.*')+'$','i');st.f.push(r=>re.test(String(r[k]||'')));return o;},
      order(){return o;},limit(){return o;},maybeSingle(){st.one=true;return Promise.resolve(run());},single(){st.one=true;return Promise.resolve(run());},
      then(a,b){return Promise.resolve(run()).then(a,b);},catch(b){return Promise.resolve(run()).catch(b);}};return o;};
  return{from:q};}
const toasts=[];
const baseCtx=(db,log,extra)=>{const sb=fakeSb(db,log);const ctx=Object.assign({sb,console:{warn(){},log(){}},showToast:(m,t)=>toasts.push([t,m]),_refData:[],allInstrs:[{id:'A',full_name:'Alice A'},{id:'B',full_name:'Bob B'}],confirm:()=>true,_buildUnpaidRefIndex(){},renderReferrals(){},Set,Promise,String,Date,JSON,Array,Object},extra||{});ctx.window=ctx;return vm.createContext(ctx);};
const load=(ctx,names,consts)=>{const code=[...(consts||[]).map(c=>grabConst(html,c)),...names.map(n=>grab(html,n))].join('\n');vm.runInContext(code,ctx);};

(async()=>{
/* 1. waiting-list label: LAST assignment wins, assigned_instructor_id preferred */
{const ctx=baseCtx({},[]);load(ctx,['_aaPickNote']);
 const notes='1 Dec 2026 · 🤖 Auto-assigned to Alice A (2 miles) — Alice A accepted\n2 Dec 2026 · 🤖 Auto-assigned to Bob B (3 miles) — waiting for Bob B to accept';
 const last=vm.runInContext('_aaPickNote',ctx)(notes,null,false);ok(last[1].trim()==='Bob B','no assigned id: the LAST line (Bob B) is used, not the first (Alice A)');
 const pref=vm.runInContext('_aaPickNote',ctx)(notes,'Alice A',true);ok(pref[1].trim()==='Alice A'&&/accepted$/.test(pref[2]),'assigned instructor Alice: her own line is used');
 const none=vm.runInContext('_aaPickNote',ctx)(notes,'Carol C',true);ok(!none.length,'assigned to someone with no auto line: no misleading label');
 ok(vm.runInContext('_aaPickNote',ctx)('',null,false).length===0,'empty notes: no label');}

/* 2. _NOTE_PROCESS */
{const ctx=baseCtx({},[]);vm.runInContext(grabConst(html,'_NOTE_PROCESS'),ctx);const re=vm.runInContext('_NOTE_PROCESS',ctx);
 const hid=['🔧 AUTO-IDS {"acc":"x"}','🤖 Auto-assigned to Bob B (3 miles) — waiting for Bob B to accept','Auto-assigned to Bob B (3 miles) — Bob B accepted','Offered to Alice A (2 miles), waiting for their reply','💬 Student welcomed on WhatsApp (after Alice agreed)','📄 Terms & conditions link sent on WhatsApp','📱 WhatsApp booking acknowledgement sent','details sent directly to Bob B (no Accept needed)'];
 const kept=['📱 Sam messaged on WhatsApp: I was Offered to another school but I am waiting for the instructor to accept my terms','👨‍🏫 Alice replied: I am waiting for Sam to accept the date','Student says details sent straight to my email by mistake','Booked first lesson for Friday'];
 hid.forEach(t=>ok(re.test(t),'hidden (engine line): '+t.slice(0,50)));kept.forEach(t=>ok(!re.test(t),'kept (real text): '+t.slice(0,50)));}

/* 3. waiting-list live referral finder */
{const ctx=baseCtx({},[]);load(ctx,['_wbLiveReferral']);const fn=vm.runInContext('_wbLiveReferral',ctx);
 const refs=[{id:'r1',instructor_id:'A',student_phone:'07700 900123',student_name:'Sam',created_at:'2026-12-01',is_cancelled:true},{id:'r2',instructor_id:'A',student_phone:'07700900123',student_name:'Sam',created_at:'2026-12-02'},{id:'r3',instructor_id:'B',student_phone:'07700900123',student_name:'Sam',created_at:'2026-12-03'}];
 ok(fn({student_phone:'07700 900 123',student_name:'Sam'},refs).id==='r3','newest live referral for the booking found (cancelled ignored)');
 ok(fn({student_phone:'07700900123',student_name:'Sam',assigned_instructor_id:'A'},refs).id==='r2','prefers the assigned instructor\'s referral');
 ok(fn({student_phone:'0999',student_name:'Zed'},refs)===null,'no referral: null (normal assign path)');}

/* 4. _moveStudentLinks */
{const db={student_accounts:[{id:'acc1',instructor_id:'A',phone:'07700900123',full_name:'Sam Student'}],
  student_messages:[{id:'m1',student_account_id:'acc1',instructor_id:'A'},{id:'m2',student_account_id:'zzz',instructor_id:'A'}],
  student_progress:[{id:'p1',student_account_id:'acc1',instructor_id:'A'}],
  lesson_confirmations:[{id:'lc1',student_account_id:'acc1',instructor_id:'A'}],lessons:[{id:'l1',student_account_id:'acc1',instructor_id:'A'}],
  student_followups:[{id:'fu1',referral_id:'r9',instructor_id:'A',student_name:'Sam Student',student_phone:'07700900123',state:'waiting_student'},{id:'fu2',referral_id:'r8',instructor_id:'A',student_name:'Other',student_phone:'0111',state:'waiting_student'}],
  student_requests:[{id:'q1',instructor_id:'A',student_name:'Sam Student',student_phone:'07700900123',status:'approved'},{id:'q2',instructor_id:'A',student_name:'Other',student_phone:'0111',status:'pending'}],
  admin_messages:[{id:'n1',instructor_id:'A',subject:'👤 New Student Assigned: Sam Student',dismissed:false,is_read:false},{id:'n2',instructor_id:'A',subject:'👤 New Student Assigned: Other',dismissed:false}],
  waiting_list:[{id:'w1',student_name:'Sam Student',student_phone:'07700900123',assigned_instructor_id:'A',status:'assigned'}]};
 const log=[];const ctx=baseCtx(db,log);load(ctx,['normalizePhone','_phoneVariants','_moveStudentLinks']);
 const r=await vm.runInContext('_moveStudentLinks',ctx)({oldInstrId:'A',newInstrId:'B',phone:'07700 900123',name:'Sam Student',refId:'r9'});
 ok(!r.errs.length,'no errors '+JSON.stringify(r.errs));
 ok(db.student_accounts.length===1&&db.student_accounts[0].instructor_id==='B','account moved to B, no second account created');
 ok(db.student_messages.find(x=>x.id==='m1').instructor_id==='B'&&db.student_messages.find(x=>x.id==='m2').instructor_id==='A','chat follows the student only (other student untouched)');
 ok(db.student_progress[0].instructor_id==='B','progress follows the student');
 ok(db.lesson_confirmations[0].instructor_id==='A'&&db.lessons[0].instructor_id==='A','lessons and lesson_confirmations stay with the old instructor');
 ok(db.student_followups.find(x=>x.id==='fu1').state==='closed'&&db.student_followups.find(x=>x.id==='fu2').state==='waiting_student','old check-in closed, other student\'s untouched');
 ok(!db.student_requests.find(x=>x.id==='q1')&&!!db.student_requests.find(x=>x.id==='q2'),'old instructor\'s request row for this student removed only');
 ok(db.admin_messages.find(x=>x.id==='n1').dismissed===true&&db.admin_messages.find(x=>x.id==='n2').dismissed===false,'"New Student Assigned" for this student dismissed only');
 ok(db.waiting_list[0].assigned_instructor_id==='B','waiting list points at new instructor');
 // same referral continuing -> followup follows
 db.student_followups.push({id:'fu3',referral_id:'r5',instructor_id:'A',state:'asked_student'});
 await vm.runInContext('_moveStudentLinks',ctx)({oldInstrId:'A',newInstrId:'B',phone:'0000',name:'nobody',refId:'r5',keepRef:true});
 ok(db.student_followups.find(x=>x.id==='fu3').instructor_id==='B'&&db.student_followups.find(x=>x.id==='fu3').state==='asked_student','keepRef: the follow-up for that referral moves to the new instructor');
 // errors surfaced
 const db2=JSON.parse(JSON.stringify(db));db2.__err={'student_messages:update':{message:'rls denied'}};const ctx2=baseCtx(db2,[]);load(ctx2,['normalizePhone','_phoneVariants','_moveStudentLinks']);
 const r2=await vm.runInContext('_moveStudentLinks',ctx2)({oldInstrId:'B',newInstrId:'A',accId:'acc1',phone:'07700900123',name:'Sam Student'});
 ok(r2.errs.some(e=>/rls denied/.test(e)),'a failed write is reported (supabase-js does not throw)');}

/* 5. manual-assign finishing: conditional update, closes job, resolves attention */
{const db={waiting_list:[{id:'w1',status:'waiting'},{id:'w2',status:'assigned',assigned_instructor_id:'A'},{id:'w3',status:'cancelled'}],auto_assign_jobs:[{id:'j1',waiting_id:'w1',state:'pending_accept',instructor_id:'A'}],admin_attention:[{id:'a1',waiting_id:'w1',resolved:false},{id:'a2',waiting_id:'w9',resolved:false}]};
 const log=[];toasts.length=0;const ctx=baseCtx(db,log,{_webBookingsData:[]});load(ctx,['_wlMarkAssigned','_assignPreflight']);
 const pre=await vm.runInContext('_assignPreflight',ctx)('w1',false);
 ok(pre.ok&&pre.wlStatus==='waiting'&&pre.job&&pre.job.state==='pending_accept','preflight re-reads status and the auto-assign job');
 let asked=null;ctx.confirm=m=>{asked=m;return false;};const pre2=await vm.runInContext('_assignPreflight',ctx)('w1',false);
 ok(!pre2.ok&&/Auto-assign is working on this booking/.test(asked),'warns (confirm) when auto-assign has an offer out; "no" aborts');
 ctx.confirm=()=>true;
 const done=await vm.runInContext('_wlMarkAssigned',ctx)('w1','B','waiting');
 ok(done&&db.waiting_list[0].status==='assigned'&&db.waiting_list[0].assigned_instructor_id==='B','waiting row set assigned to B');
 ok(db.auto_assign_jobs[0].state==='closed','auto_assign_jobs row closed');
 ok(db.admin_attention[0].resolved===true&&db.admin_attention[1].resolved===false,'attention rows for that booking resolved, others kept');
 const again=await vm.runInContext('_wlMarkAssigned',ctx)('w1','B','waiting');ok(again===false,'second manual assign on a no-longer-waiting booking is refused (conditional update)');
 ok(await vm.runInContext('_wlMarkAssigned',ctx)('w3','B','waiting')===false&&db.waiting_list[2].status==='cancelled','a booking cancelled meanwhile is not resurrected');
 ok(await vm.runInContext('_wlMarkAssigned',ctx)('w2','B','assigned')&&db.waiting_list[1].assigned_instructor_id==='B','a MOVE of an assigned booking updates assigned_instructor_id');}

/* 3b. Reassign button on an assigned waiting-list booking routes through the move, not a second assignment */
{const calls=[];const db={};const ctx=baseCtx(db,[],{_webBookingsData:[{id:'w1',status:'assigned',student_name:'Sam',student_phone:'07700900123',assigned_instructor_id:'A'},{id:'w2',status:'waiting',student_name:'Zed',student_phone:'0999'}],
   _refData:[{id:'r2',instructor_id:'A',student_phone:'07700900123',student_name:'Sam',created_at:'2026-12-02'}],closeModal(){},switchTab(n){calls.push('switchTab:'+n)},_ensureRefData:async()=>{},refReassignToFind:async id=>{calls.push('move:'+id)},_extractEmailFromNotes(){return''},_wlNormalise(){},_fcCleanNotes(x){return x},setTimeout(){return 1}});
 load(ctx,['_wbLiveReferral','openWbCreateStudent']);
 await vm.runInContext('openWbCreateStudent',ctx)('w1');
 ok(calls.join()==='move:r2'&&ctx.window._waitlistIdToAssign==='w1','assigned booking with a live referral -> refReassignToFind(r2); no fresh Find & Assign (so no second account/referral); booking id kept for the final update');
 calls.length=0;await vm.runInContext('openWbCreateStudent',ctx)('w2');
 ok(calls[0]==='switchTab:find'&&!calls.includes('move:r2'),'a booking that is still waiting takes the normal Find & Assign path');}

/* 3c. confirmAssign: reuses the existing portal account for that phone (moves it) instead of inserting a second one; manual assign closes the job */
{const mkEl=v=>({value:v||'',textContent:'',style:{},innerHTML:'',disabled:false,href:'',classList:{add(){},remove(){}},checked:false});
 const els={'assign-instr-id':mkEl('B'),'assign-instr-name':mkEl('Bob B'),'assign-referral-amount':mkEl('25'),'assign-referral-status':mkEl('unpaid'),'assign-instr-phone':mkEl('07000')};
 const db={student_accounts:[{id:'oldAcc',instructor_id:'A',phone:'07700900123',full_name:'Sam',created_at:'2026-11-01'}],student_profiles:[],student_requests:[],referrals:[],admin_messages:[],
  waiting_list:[{id:'w1',status:'assigned',assigned_instructor_id:'A',notes:''}],auto_assign_jobs:[{id:'j1',waiting_id:'w1',state:'assigned'}],admin_attention:[]};
 const log=[];let finished=null;
 const ctx=baseCtx(db,log,{document:{getElementById:id=>els[id]||null,querySelector:()=>mkEl()},localStorage:{removeItem(){}},fcStudentData:{name:'Sam',phone:'07700900123',addr:'1 High St',postcode:'M1 1AA',type:'Manual'},_reassignContext:{refId:'r2',oldInstrId:'A',name:'Sam'},
  _fullPickup:(a,pc)=>a+' '+pc,_fcCtxFor(){},sendPushToInstructor:async()=>{},instrNewStudentMsg:()=>'msg',closeModal(){},renderNoJobsAlert(){},renderWebBookings(){},loadWebBookingsBadge(){},_fcCleanNotes:x=>x||'',
  _finishReassign:(i,a,st)=>{finished=[i,a,st&&st.phone]},buildWaNum:()=>'',showAssignCard(){},resetFindForm(){},setTimeout(fn){return 1},openCreateAndAssign(){},fmtPostcode:x=>x,esc:x=>x,DSQWA:null});
 ctx.window._waitlistIdToAssign='w1';ctx.window._pendingWbId='w1';ctx.window.allInstrs=ctx.allInstrs;
 load(ctx,['normalizePhone','_phoneVariants','_assignPreflight','_wlMarkAssigned','confirmAssign']);
 try{await vm.runInContext('confirmAssign',ctx)();}catch(e){console.log('confirmAssign threw',e.message);f++;}
 ok(db.student_accounts.length===1,'no second student_accounts row created');
 ok(db.student_accounts[0].instructor_id==='B','the existing account was moved to the new instructor');
 ok(finished&&finished[1]==='oldAcc','_finishReassign receives that account id ('+JSON.stringify(finished)+')');
 ok(db.waiting_list[0].assigned_instructor_id==='B'&&db.waiting_list[0].status==='assigned','waiting list now points at B');
 ok(db.auto_assign_jobs[0].state==='closed','job closed after the manual move');
 ok(db.student_profiles.length===1&&db.referrals.length===1,'one new roster row and one new referral for B');}

/* 3d. getAutoAssign: unknown is not off; toggle does not claim success when no row changed */
{const mk=db=>{const ctx=baseCtx(db,[],{refreshAutoAssignBtn(){}});load(ctx,['getAutoAssign']);return vm.runInContext('getAutoAssign',ctx);};
 ok(await mk({app_settings:[{key:'autopilot_enabled',value:'true'}]})()===true,'row true -> true');
 ok(await mk({app_settings:[{key:'autopilot_enabled',value:'false'}]})()===false,'row false -> false');
 ok(await mk({app_settings:[]})()===null,'no row visible (RLS blocked / missing) -> unknown (null), not OFF');
 ok(await mk({app_settings:[{key:'autopilot_enabled',value:'true'}],__err:{'app_settings:select':{message:'denied'}}})()===null,'read error -> unknown (null), not OFF');}

/* 6. retry keeps `tried` (admin-autoassign.js) and hub retry */
{const src=fs.readFileSync(path.join(root,'admin-autoassign.js'),'utf8'),hub=fs.readFileSync(path.join(root,'admin-autohub.js'),'utf8');
 for(const [label,code,callRetry] of [['autoassign',src,(w)=>w.DSQAA.retry('w1','a1')],['autoassign scratch',src,(w)=>w.DSQAA.retry('w1','a1',true)]]){
  const db={auto_assign_jobs:[{id:'j1',waiting_id:'w1',state:'attention',tried:['A'],attempt:2}],admin_attention:[{id:'a1',waiting_id:'w1',resolved:false}]};const log=[];const sb=fakeSb(db,log);
  const w={DSQ_ADMIN:{sb:()=>sb,refs:()=>[],instrs:()=>[]},showToast(){},addEventListener(){},localStorage:{getItem(){return null},setItem(){}},document:{getElementById(){return null},createElement(){return{style:{}}},head:{appendChild(){}},body:{appendChild(){}}}};w.window=w;
  const ctx=vm.createContext(Object.assign(w,{setInterval(){return 1},clearInterval(){},setTimeout(){return 1},console,JSON,Date,Math,Promise,String,Object,Array,parseFloat,parseInt,isNaN,navigator:{}}));vm.runInContext(code,ctx);
  const res=await callRetry(ctx);const j=db.auto_assign_jobs[0];
  ok(db.auto_assign_jobs.length===1,label+': job row NOT deleted');
  ok(j.state==='retry',label+': state set to retry');
  if(/scratch/.test(label))ok(Array.isArray(j.tried)&&j.tried.length===0,label+': tried cleared only on "from scratch"');else ok(JSON.stringify(j.tried)==='["A"]',label+': tried (who declined) kept');
  ok(db.admin_attention[0].resolved===true,label+': attention row resolved');}
 {const db={auto_assign_jobs:[{id:'j1',waiting_id:'w1',state:'attention',tried:['A']}],admin_attention:[{id:'a1',waiting_id:'w1',resolved:false}]};const sb=fakeSb(db,[]);
  const w={DSQ_ADMIN:{sb:()=>sb},showToast(){},document:{getElementById(){return null},createElement(){return{style:{}}},head:{appendChild(){}},body:{appendChild(){}}},localStorage:{getItem(){return null},setItem(){}},addEventListener(){}};w.window=w;
  const ctx=vm.createContext(Object.assign(w,{setInterval(){return 1},clearInterval(){},setTimeout(){return 1},console,JSON,Date,Math,Promise,String,Object,Array,parseFloat,parseInt,isNaN,navigator:{}}));
  try{vm.runInContext(hub,ctx);}catch(e){console.log('hub load err',e.message);}
  ok(!!(ctx.DSQHub&&ctx.DSQHub.retry),'hub exposes retry');
  if(ctx.DSQHub&&ctx.DSQHub.retry){ctx.refresh=()=>{};await ctx.DSQHub.retry('w1');ok(db.auto_assign_jobs.length===1&&db.auto_assign_jobs[0].state==='retry'&&JSON.stringify(db.auto_assign_jobs[0].tried)==='["A"]','hub Try again: updates to retry and keeps tried');}}
 ok(/!r\.is_cancelled && new Date\(r\.created_at\)\.getTime\(\) >= d0/.test(hub),'hub "Auto-assigned today/this week" excludes cancelled referrals');
 ok(/reas\|roster\|ai-more\|upd/.test(src),'Open in Find & Assign / Try again hidden for reas-/roster-/ai-more-/upd- ids');
 ok(/roster_failed:/.test(src)&&/student_update:/.test(src),'KIND labels for roster_failed and student_update');}

/* 7. settings: failed read must not allow Save; mergeChanged keeps another admin's keys */
{const src=fs.readFileSync(path.join(root,'admin-autoassign.js'),'utf8');
 const mk=(db)=>{const sb=fakeSb(db,[]);const w={DSQ_ADMIN:{sb:()=>sb},showToast(m){toasts.push(['t',m]);},document:{getElementById(){return null},createElement(){return{style:{}}},head:{appendChild(){}},body:{appendChild(){}}},localStorage:{getItem(){return null},setItem(){}},addEventListener(){}};w.window=w;
  const ctx=vm.createContext(Object.assign(w,{setInterval(){return 1},clearInterval(){},setTimeout(){return 1},console,JSON,Date,Math,Promise,String,Object,Array,parseFloat,parseInt,isNaN,navigator:{}}));vm.runInContext(src,ctx);return ctx;};
 const db={growth_settings:[{key:'auto_assign_cfg',value:{enabled:true,refFee:30},updated_at:'2026-12-01T10:00:00.000Z'}],__err:{'growth_settings:select':{message:'permission denied'}}};
 let ctx=mk(db);toasts.length=0;await ctx.DSQAA.load(true);const okSave=await ctx.DSQAA.patchCfg({refFee:99});
 ok(okSave===false&&db.growth_settings[0].value.refFee===30,'read error: patch refused, real settings untouched');
 delete db.__err;ctx=mk(db);const merged=ctx.DSQAA.mergeChanged({enabled:true,refFee:30,a:1,followups:{x:1}},{enabled:true,refFee:25,a:1,followups:{x:2}},{enabled:true,refFee:25,a:5,followups:{x:1}});
 ok(merged.refFee===30&&merged.a===1&&merged.followups.x===2,'mergeChanged: keys the form did not change keep the live value; changed ones are written');
 const g=await ctx.DSQAA.patchCfg({refFee:40});ok(g&&db.growth_settings[0].value.refFee===40&&db.growth_settings[0].value.enabled===true,'patchCfg writes only the patched key onto the live settings');
 db.growth_settings[0].updated_at='2026-12-01T10:05:00.000Z'; // someone else saved after our read
 await ctx.DSQAA.load(true);db.growth_settings[0].updated_at='2026-12-01T10:09:00.000Z';ctx.DSQAA._cfg().refFee=1;
 const refused=await ctx.DSQAA.patchCfg({enabled:false}); // patchCfg force-reloads, so this one succeeds
 ok(refused===true,'patchCfg re-reads right before saving, so a change made between two clicks is not lost');}

console.log(f?'FAILED '+f:'ALL PASS');process.exit(f?1:0);})().catch(e=>{console.error(e);process.exit(1)});
