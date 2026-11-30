// Instructor: referral fees due show a hero card, a banner on every tab, a badge, and open the Referrals section (also from a notification link).
const {chromium}=require('playwright');
const B='/tmp/claude-0/bs/node_modules/';
const SHOT='/tmp/claude-0/-home-user/a8c8ccfe-9b12-5e9c-89d0-adbeaace9e5e/scratchpad/cal/';
(async()=>{const b=await chromium.launch();let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};
const mk=(id,name,amt,paid)=>({id,instructor_id:'i1',student_name:name,student_phone:'07700900'+id.padStart(3,'0'),amount:amt,is_paid:paid,is_cancelled:false,is_credit:false,flag_color:'green',admin_notes:'✅ Booked — confirmed by admin',reply_status:'booked',created_at:new Date().toISOString(),notes:''});
async function open(model,url,rows){const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});const p=await ctx.newPage();p._e=[];p.on('pageerror',e=>p._e.push(e.message));
 await p.route('**/*',async r=>{const u=new URL(r.request().url()),m=r.request().method();
  if(u.href.includes('supabase')&&u.href.endsWith('.js'))return r.fulfill({path:'/tmp/claude-0/sbjs/package/dist/umd/supabase.js',contentType:'application/javascript'});
  if(/bootstrap@[0-9.]+\/dist\/css\/bootstrap(\.min)?\.css/.test(u.href))return r.fulfill({path:B+'bootstrap/dist/css/bootstrap.min.css',contentType:'text/css'});
  if(/bootstrap-icons[^/]*\/font\/bootstrap-icons(\.min)?\.css/.test(u.href))return r.fulfill({path:B+'bootstrap-icons/font/bootstrap-icons.css',contentType:'text/css'});
  if(/bootstrap-icons\.woff2?/.test(u.href))return r.fulfill({path:B+'bootstrap-icons/font/fonts/'+u.pathname.split('/').pop(),contentType:'font/woff2'});
  if(u.pathname.startsWith('/rest/v1/')){const t=u.pathname.split('/')[3];const single=(r.request().headers()['accept']||'').includes('pgrst.object');if(m!=='GET')return r.fulfill({status:204,body:''});
   let rr=[];if(t==='referrals')rr=rows;if(t==='instructors')rr=[{id:'i1',full_name:'Dana Instructor',instructor_model:model,status:'approved',phone:'07700900001',email:'d@x.com'}];
   return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(single?(rr[0]||null):rr)});}
  if(u.pathname.includes('/functions/')||u.pathname.includes('/auth/'))return r.fulfill({status:200,contentType:'application/json',body:'{}'});
  return u.hostname==='localhost'?r.continue():r.fulfill({status:200,body:''});});
 await p.addInitScript(m=>{localStorage.setItem('dsq_cookie_consent','rejected');localStorage.setItem('dsq_instructor',JSON.stringify({id:'i1',name:'Dana Instructor',badge:'A12345',type:'ADI',phone:'07700900001',email:'d@x.com',area:'M1',instructor_model:m}))},model);
 await p.goto('http://localhost:8765/dashboard.html'+url,{waitUntil:'domcontentloaded'});await p.waitForTimeout(4500);
 await p.evaluate(()=>{const st=document.createElement('style');st.textContent='.dsq-overlay:not(.keep){display:none!important}';document.head.appendChild(st)});return p}
// 1. referral instructor with two fees due
let p=await open('referral','',[mk('1','Alex Taylor',25,false),mk('2','Priya Shah',25,false),mk('3','Old Student',25,true)]);
const h=await p.evaluate(()=>({hero:document.getElementById('refDueHero').style.display,heroText:document.getElementById('refDueHero').innerText.replace(/\s+/g,' '),banner:(document.getElementById('ref-due-banner')||{}).innerText,badge:document.getElementById('refBadge').textContent,badgeHidden:document.getElementById('refBadge').classList.contains('hidden')}));
ok(h.hero==='block'&&/£50/.test(h.heroText)&&/2 students/.test(h.heroText),'hero card shows the amount due and the number of students ('+h.heroText.slice(0,80)+')');
ok(/Referral payment due · £50/.test((h.banner||'').replace(/\s+/g,' '))&&/Tap to open/.test(h.banner||''),'a banner on the main screen says the payment is due and to tap to open Referrals');
ok(!h.badgeHidden&&h.badge==='2','the Referrals tab badge shows 2');
await p.click('#ref-due-banner');await p.waitForTimeout(600);
ok(await p.evaluate(()=>!document.getElementById('panel-referrals').classList.contains('hidden')),'tapping the banner opens the Referrals section');
ok(await p.evaluate(()=>/I.ve paid/.test(document.querySelector('.ref-hero-acts').innerText)&&/wa\.me\/447352932003/.test(document.querySelector('.rh-wa').href)),'the hero has "Payment details" and an "I\'ve paid" WhatsApp button');
await p.screenshot({path:SHOT+'referrals.png'});
await p.close();
// 2. opened from a notification link
p=await open('referral','#referrals',[mk('1','Alex Taylor',25,false)]);
ok(await p.evaluate(()=>!document.getElementById('panel-referrals').classList.contains('hidden')),'a notification link (#referrals) opens the Referrals section');await p.close();
// 3. nothing due
p=await open('referral','',[mk('3','Old Student',25,true)]);
ok(await p.evaluate(()=>document.getElementById('refDueHero').style.display==='none'&&!document.getElementById('ref-due-banner')),'nothing due: no hero card and no banner');await p.close();
// 4. franchise: never any fee notice
p=await open('franchise','',[mk('1','Alex Taylor',25,false)]);
ok(await p.evaluate(()=>document.getElementById('refDueHero').style.display==='none'&&!document.getElementById('ref-due-banner')),'franchise instructor: no referral fee notice');await p.close();
console.log(f?'FAILED':'ALL PASS');await b.close();})();
