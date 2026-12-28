/* Browser test: Enquiries & Bookings trend graph, the two cost-per-booked figures, the WhatsApp channel and part-month spend.
   Run: python3 -m http.server 8765 (repo root), then node tools/tests/enquiries_trend.js */
const {chromium}=require('playwright');const assert=require('assert');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1366,height:1400}});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(/hidden ancestors/.test(m.text()))console.log(m.text());});
/* 10 weeks of made-up enquiries: Google Ads, free search, WhatsApp with no source, and WhatsApp enquiries later traced to a Google ad */
const DAY=864e5,now=Date.now(),at=d=>new Date(now-d*DAY).toISOString();
const OK='✅ Booked — confirmed by admin';let id=0;const wl=[],refs=[];
const add=(daysAgo,notes,booked)=>{id++;const ph='0770000'+String(1000+id);wl.push({id:'w'+id,student_name:'S'+id,student_phone:ph,status:'assigned',notes,created_at:at(daysAgo)});
 if(booked!==null)refs.push({id,instructor_id:'d',student_name:'S'+id,student_phone:ph,created_at:at(daysAgo-0.2),amount:25,is_paid:!!booked,paid_at:booked?at(daysAgo-1):null,is_cancelled:false,is_credit:false,flag_color:booked?'green':null,admin_notes:booked?OK:''});};
for(let w=0;w<10;w++){const d=w*7+3;
 for(let k=0;k<8;k++)add(d,'[WEB]\nSource: Google Ads',k<2?true:k<5?false:null);
 for(let k=0;k<3;k++)add(d,'[WEB]\nSource: Google search',k<1?true:false);
 for(let k=0;k<4;k++)add(d,'[WHATSAPP]\nSource: WhatsApp chat (details read by Claude)',k<2?true:false);
 add(d,'[WHATSAPP]\nSource: WhatsApp chat (details read by Claude)\nGoogle click: gclid:abc'+w+' @ 2026-12-01T10:00:00Z\nSource: Google Ads (website WhatsApp button)',true);
 add(d,'[WHATSAPP]\nSource: WhatsApp chat (details read by Claude)\nSource: Google Ads (WhatsApp button on the ad)',false);}
const td=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London'}).format(new Date()),mk=td.slice(0,7),pm=new Date(Date.UTC(+mk.slice(0,4),+mk.slice(5)-2,15)).toISOString().slice(0,7);
const DB={waiting_list:wl,referrals:refs,instructors:[{id:'d',full_name:'Dawood Khan',status:'approved',instructor_model:'referral'}],
 growth_settings:[{key:'ad_spend_months',value:{[pm]:{g:1500},[mk]:{g:1000,asof:td}}},{key:'ad_daily',value:{g:50,ig:0,start:at(75).slice(0,10)}},{key:'gads_daily',value:{asof:at(40).slice(0,10),days:{[at(41).slice(0,10)]:[30,20,400,2],[at(40).slice(0,10)]:[70,30,600,3]}}}]};
const posts=[];
await p.route('**/*',async r=>{const req=r.request(),u=new URL(req.url());
 if(u.href.includes('supabase-js'))return r.fulfill({path:'/tmp/claude-0/sbjs/package/dist/umd/supabase.js',contentType:'application/javascript'});if(u.href.includes('chart.js'))return r.fulfill({path:'/tmp/claude-0/node_modules/chart.js/dist/chart.umd.js',contentType:'application/javascript'});
 if(u.pathname.startsWith('/rest/v1/')){const t=u.pathname.split('/')[3];if(req.method()!=='GET'){posts.push([t,req.postData()]);return r.fulfill({status:201,contentType:'application/json',body:'[]'});}let rows=DB[t]||[];
   const gte=[...u.searchParams.entries()].find(([k,v])=>k==='created_at'&&v.startsWith('gte.'));if(gte)rows=rows.filter(x=>x.created_at>=gte[1].slice(4));
   const ke=u.searchParams.get('key');if(ke&&ke.startsWith('eq.'))rows=rows.filter(x=>x.key===ke.slice(3));
   if((req.headers()['accept']||'').includes('vnd.pgrst.object'))return rows.length?r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(rows[0])}):r.fulfill({status:406,contentType:'application/json',body:JSON.stringify({code:'PGRST116',message:'0 rows',details:'The result contains 0 rows'})});
   const off=+(u.searchParams.get('offset')||0),lim=Math.min(+(u.searchParams.get('limit')||1000),1000);return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(rows.slice(off,off+lim))});}
 if(u.href.includes('/functions/v1/growth-ai'))return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({ok:true,answer:'Test answer from the AI'})});
 if(u.href.includes('/functions/'))return r.fulfill({status:200,contentType:'application/json',body:'{}'});return u.hostname==='localhost'?r.continue():r.fulfill({status:200,body:''});});
await p.addInitScript(()=>{localStorage.setItem('dsqm_key',JSON.stringify('k'));localStorage.setItem('dsq_admin_session',JSON.stringify({ok:true,ts:Date.now(),email:'t@t'}));});
await p.goto('http://localhost:8765/admin.html',{waitUntil:'domcontentloaded'});await p.waitForTimeout(8000);
await p.evaluate(()=>switchTab('enquiries'));await p.waitForTimeout(3500);
const txt=await p.evaluate(()=>document.getElementById('dsqeCCbody').innerText.replace(/\s+/g,' '));
console.log('CHART:',txt.slice(0,900));
assert.ok(/Google Ads: cost per booked/i.test(txt),'Google Ads cost tile');assert.ok(/Ad spend ÷ all bookings/i.test(txt),'blended tile');
assert.ok(/WhatsApp \(source not known\)/.test(txt),'WhatsApp has its own row');
// per week: 8 web + 2 WhatsApp traced to an ad = 10 Google Ads enquiries, 3 booked; 4 WhatsApp unknown, 2 booked
const row=k=>txt.match(new RegExp(k+'[^£–]*?(\\d+) (\\d+) (\\d+)%'));
const N=await p.evaluate(()=>{const S=window.DSQE_enquiries();const c={};S.forEach(e=>{c[e._ch]=(c[e._ch]||0)+1;});return c;});
console.log('channels',JSON.stringify(N));
assert.strictEqual(N.g,100,'WhatsApp enquiries traced to an ad count as Google Ads');assert.strictEqual(N.wa,40);assert.strictEqual(N.seo,30);
assert.ok(await p.evaluate(()=>!!document.getElementById('dsqeTRcv')),'trend chart is drawn in Week view');
const tr=await p.evaluate(()=>[...document.querySelectorAll('#dsqeCCbody table')][0].innerText.replace(/[ \t]+/g,' '));console.log('TREND:\n'+tr.slice(0,1200));
assert.ok(/Ads £\/booked/i.test(tr)&&/so far/.test(tr)&&/3 booked of 10/.test(tr),'trend table');
assert.ok(/Google Ads, month by month/.test(txt)&&/£100\.00/.test(txt)&&/1,000/.test(txt),'Google Ads monthly table uses the real daily figures');
assert.ok(await p.evaluate(()=>document.body.classList.contains('day-mode')),'light by default');
await p.evaluate(()=>document.querySelector('#panel-enquiries [data-theme-set="night"]').click());await p.waitForTimeout(400);assert.ok(await p.evaluate(()=>!document.body.classList.contains('day-mode')&&localStorage.getItem('dsq_admin_theme')==='night'),'dark switch');
await p.evaluate(()=>document.querySelector('#panel-enquiries [data-theme-set="day"]').click());await p.waitForTimeout(400);assert.ok(await p.evaluate(()=>document.body.classList.contains('day-mode')),'light switch');
const top=await p.evaluate(()=>document.getElementById('panel-enquiries').innerText);assert.ok(/Given → booked/i.test(top),'given to booked rate shown');
await p.evaluate(()=>document.querySelector('#dsqeCC [data-v="month"]').click());await p.waitForTimeout(600);
assert.ok(await p.evaluate(()=>!!document.getElementById('dsqeTRcv')),'trend chart in Month view');
const trm=await p.evaluate(()=>[...document.querySelectorAll('#dsqeCCbody table')][0].innerText.replace(/[ \t]+/g,' '));console.log('MONTHS:\n'+trm);
assert.ok(/£1500/.test(trm),'last month uses the bill');
await p.evaluate(()=>document.querySelector('#dsqeCC [data-v="all"]').click());await p.waitForTimeout(400);
assert.ok(await p.evaluate(()=>!document.getElementById('dsqeTRcv')&&/Choose Week or Month/.test(document.getElementById('dsqeCCbody').innerText)),'all-time view explains');
await p.evaluate(()=>document.querySelector('#dsqeCC [data-v="week"]').click());await p.waitForTimeout(700);
if(process.env.SHOT){const bx=await p.evaluate(()=>{const e=document.getElementById('dsqeCC');const hid=[];for(let x=e;x&&x!==document.body;x=x.parentElement){if(x.tagName==='DETAILS')x.open=true;if(getComputedStyle(x).display==='none'){hid.push(x.id||x.className);x.style.setProperty('display','block','important');x.classList.remove('hidden');}}console.log('hidden ancestors',hid.join(','));e.scrollIntoView();const r=e.getBoundingClientRect();return{x:r.x,y:r.y+scrollY,w:r.width,h:r.height};});console.log('box',JSON.stringify(bx));await p.waitForTimeout(500);const el=await p.$('#dsqeCC');await el.screenshot({path:process.env.SHOT});}
// typing this month's spend remembers the day it covers
await p.evaluate(m=>{const el=document.querySelector(`#dsqeAds input[data-sp="${m}"][data-k="g"]`);el.value='1100';el.dispatchEvent(new Event('change'));},mk);await p.waitForTimeout(800);
assert.ok(posts.some(([t,b])=>t==='growth_settings'&&b.includes('"asof":"'+td+'"')&&/1100/.test(b)),'this month saved with the day it covers');
console.log('page errors:',errs.length?errs:'none');assert.strictEqual(errs.length,0);
console.log('enquiries_trend: all passed');await b.close();})().catch(e=>{console.error(e);process.exit(1);});
