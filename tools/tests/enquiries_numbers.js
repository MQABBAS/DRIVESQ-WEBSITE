/* Browser test: Enquiries & Bookings, the dashboard and the Referrals tab show the SAME numbers for the same dates.
   Run: python3 -m http.server 8765 (repo root), then node tools/tests/enquiries_numbers.js */
const {chromium}=require('playwright');const assert=require('assert');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1366,height:1400}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
const now=new Date();const day=n=>new Date(now.getFullYear(),now.getMonth(),n,10).toISOString();   // this month, day n (test runs after the 9th)
const prev=n=>new Date(now.getFullYear(),now.getMonth()-1,n,10).toISOString();
const OK='1 Dec 2026 · ✅ Booked — confirmed by admin';
const R=(id,ph,name,at,o={})=>Object.assign({id,instructor_id:'d',student_name:name,student_phone:ph,created_at:at,amount:35,is_paid:false,paid_at:null,is_cancelled:false,is_credit:false,flag_color:null,reply_status:null,admin_notes:''},o);
const W=(id,ph,name,at,src,o={})=>Object.assign({id,student_name:name,student_phone:ph,status:'assigned',notes:'[WEB]\nSource: '+src,created_at:at},o);
const wl=[W('w1','07700000001','Amy',day(2),'Google Ads'),W('w2','07700000002','Ben',day(3),'Google Ads'),W('w3','07700000003','Cat',day(3),'Instagram Ads'),
 W('w4','07700000004','Dan',day(4),'Google search'),W('w5','07700000005','Eve',day(5),'Google Ads',{status:'waiting'}),W('w6','+447700000001','Amy again',day(6),'Google Ads'),
 W('w7','07700000007','Fay',day(6),'Google Ads'),W('w8','07700000008','Gus',prev(20),'Google Ads')];
const refs=[
 R(1,'07700000001','Amy',day(2),{is_paid:true,paid_at:day(8),flag_color:'green',admin_notes:OK}),   // booked + paid
 R(2,'07700000002','Ben',day(3),{flag_color:'green',admin_notes:OK}),                               // ✅ confirmed, not paid yet -> booked
 R(3,'07700000003','Cat',day(4),{flag_color:'green',reply_status:'booked'}),                       // instructor-only green -> NOT booked
 R(4,'07700000004','Dan',day(5),{is_paid:true,paid_at:day(6),is_cancelled:true,admin_notes:'Moved to X on 6/12/2026 (fee was already paid; a new unpaid referral was raised for X)'}), // moved after paying -> booked
 R(5,'07700000004','Dan',day(6),{instructor_id:'e'}),                                               // new referral, same student -> not double counted
 R(6,'07799999999','Walk In',day(7),{flag_color:'green',admin_notes:OK}),                           // booked, no enquiry
 R(7,'07700000007','Fay',day(7),{is_cancelled:true}),                                               // cancelled
 R(8,'07700000009','Credit',day(7),{is_credit:true}),                                               // credit
 R(9,'07700000008','Gus',prev(21),{is_paid:true,paid_at:prev(25),flag_color:'green',admin_notes:OK})]; // last month
const DB={waiting_list:wl,referrals:refs,instructors:[{id:'d',full_name:'Dawood Khan',status:'approved',instructor_model:'referral'},{id:'e',full_name:'Esa Ali',status:'approved',instructor_model:'referral'}]};
const posts=[];
await p.route('**/*',async r=>{const req=r.request(),u=new URL(req.url());
 if(u.href.includes('supabase-js'))return r.fulfill({path:'/tmp/claude-0/sbjs/package/dist/umd/supabase.js',contentType:'application/javascript'});if(u.href.includes('chart.js'))return r.fulfill({path:'/tmp/claude-0/node_modules/chart.js/dist/chart.umd.js',contentType:'application/javascript'});
 if(u.pathname.startsWith('/rest/v1/')){const t=u.pathname.split('/')[3];if(req.method()!=='GET'){posts.push([t,req.postData()]);return r.fulfill({status:201,contentType:'application/json',body:'[]'});}let rows=DB[t]||[];
   const gte=[...u.searchParams.entries()].find(([k,v])=>k==='created_at'&&v.startsWith('gte.'));if(gte)rows=rows.filter(x=>x.created_at>=gte[1].slice(4));
   const off=+(u.searchParams.get('offset')||0),lim=Math.min(+(u.searchParams.get('limit')||1000),1000);return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(rows.slice(off,off+lim))});}
 if(u.href.includes('/functions/v1/growth-ai'))return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({ok:true,answer:'Test answer from the AI'})});
 if(u.href.includes('/functions/'))return r.fulfill({status:200,contentType:'application/json',body:'{}'});return u.hostname==='localhost'?r.continue():r.fulfill({status:200,body:''});});
await p.addInitScript(()=>{localStorage.setItem('dsqm_key',JSON.stringify('k'));localStorage.setItem('dsq_admin_session',JSON.stringify({ok:true,ts:Date.now(),email:'t@t'}));});
await p.goto('http://localhost:8765/admin.html',{waitUntil:'domcontentloaded'});await p.waitForTimeout(8000);
// dashboard
await p.evaluate(()=>switchTab('dashboard'));await p.waitForTimeout(3000);
const dash=await p.evaluate(()=>{const b=document.getElementById('dsqmonToday');return b?b.innerText.replace(/\s+/g,' '):'';});
console.log('DASHBOARD:',dash.slice(0,600));
assert.ok(/Enquiries & Bookings — this month/.test(dash),'dashboard shortcut');
assert.ok(/6 enquiries · 4 students booked · 5 given/.test(dash),'dashboard month numbers: '+dash);
assert.ok(await p.evaluate(()=>[...document.querySelectorAll('button.qa-btn')].some(b=>/Enquiries & Bookings/.test(b.textContent))),'quick action button');
// enquiries page
await p.evaluate(()=>switchTab('enquiries'));await p.waitForTimeout(2500);
const kpi=await p.evaluate(()=>[...document.querySelectorAll('#panel-enquiries .dsqe-kpi')].map(k=>k.querySelector('.l').textContent+'='+k.querySelector('.n').textContent));
console.log('KPI:',kpi.join(' | '));
// 6 unique enquiries this month (Amy twice = once), booked students: Amy, Ben, Dan (moved), Walk In = 4; rate 67%
assert.deepStrictEqual(kpi.slice(0,4),['Enquiries=6','Students booked=4','Booking rate=67%','Given → booked=80%']);assert.ok(kpi.includes('Given to instructors=5'),'given');
await p.evaluate(()=>{document.getElementById('dsqeRecon').open=true;});
const rec=await p.evaluate(()=>document.getElementById('dsqeRecon').innerText.replace(/\s+/g,' '));
console.log('RECON:',rec.slice(0,900));console.log('allInstrs:',await p.evaluate(()=>typeof allInstrs!=='undefined'?allInstrs.length:'none'));
assert.ok(/Referral rows in Referrals for this month\s*8/.test(rec),'rows 8');
assert.ok(/= Students booked\s*4/.test(rec));assert.ok(/1 green in Referrals but not confirmed/.test(rec)&&/Cat/.test(rec));assert.ok(/1 booked with no matching enquiry/.test(rec)&&/Walk In/.test(rec));
const cc=await p.evaluate(()=>document.getElementById('dsqeCCbody').innerText.replace(/\s+/g,' '));console.log('CHART:',cc.slice(0,500));
// ads estimate + spend entry + AI
const ads=await p.evaluate(()=>document.getElementById('dsqeAds').innerText.replace(/\s+/g,' '));console.log('ADS:',ads.slice(0,700));
const m=await p.evaluate(()=>document.querySelector('#dsqeAds input[data-sp]').dataset.sp);
await p.evaluate(m=>{const el=document.querySelector(`#dsqeAds input[data-sp="${m}"][data-k="g"]`);el.value='691.56';el.dispatchEvent(new Event('change'));},m);await p.waitForTimeout(800);
assert.ok(posts.some(([t,b])=>t==='growth_settings'&&/ad_spend_months/.test(b)&&/691.56/.test(b)),'spend saved to growth_settings');
await p.evaluate(()=>document.getElementById('dsqeAiGo').click());await p.waitForTimeout(800);
assert.strictEqual(await p.evaluate(()=>document.getElementById('dsqeAiOut').textContent),'Test answer from the AI');
// last month
await p.evaluate(()=>document.querySelector('.dsqe-chip[data-r="last"]').click());await p.waitForTimeout(800);
const kl=await p.evaluate(()=>[...document.querySelectorAll('#panel-enquiries .dsqe-kpi .n')].slice(0,2).map(n=>n.textContent));assert.deepStrictEqual(kl,['1','1']);
// custom dates
await p.evaluate(()=>document.querySelector('.dsqe-chip[data-r="custom"]').click());await p.waitForTimeout(500);
// referrals tab, same dates via the button
await p.evaluate(()=>document.querySelector('.dsqe-chip[data-r="month"]').click());await p.waitForTimeout(800);
await p.evaluate(()=>{document.getElementById('dsqeRecon').open=true;});await p.evaluate(()=>document.getElementById('dsqeToRefs').click());await p.waitForTimeout(2500);
const rs=await p.evaluate(()=>document.getElementById('refPeriodSummary').innerText.replace(/\s+/g,' '));
console.log('REFERRALS:',await p.evaluate(()=>document.getElementById('refPeriodLabel').innerText),'|',rs.slice(0,400));
assert.ok(/Students given\s*5/.test(rs)&&/Students booked\s*4/.test(rs)&&/Green, not confirmed\s*1/.test(rs)&&/Enquiries\s*6/.test(rs)&&/booking rate 67%/.test(rs),'referrals summary matches');
await p.evaluate(()=>[...document.querySelectorAll('#refPeriodSummary button')].find(b=>/every student/.test(b.textContent)).click());await p.waitForTimeout(500);
const list=await p.evaluate(()=>document.getElementById('refPeriodSummary').innerText);console.log('STUDENTS:\n'+list.split('\n').slice(-12).join('\n'));
assert.ok(/Walk In[\s\S]*no matching enquiry/.test(list));assert.ok(/Booked \(already counted\)|Booked · paid/.test(list));
// referrals custom range input
await p.evaluate(()=>setRefRange('2000-01-01','2100-01-01'));await p.waitForTimeout(800);
const all=await p.evaluate(()=>document.getElementById('refPeriodSummary').innerText.replace(/\s+/g,' '));assert.ok(/Students booked\s*5/.test(all),'all dates: '+all.slice(0,200));
console.log('page errors:',errs.length?errs:'none');assert.strictEqual(errs.length,0);
console.log('enquiries_numbers: all passed');await b.close();})().catch(e=>{console.error(e);process.exit(1);});
