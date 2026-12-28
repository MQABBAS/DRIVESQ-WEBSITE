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
await p.addInitScript(()=>{window.DSQ_WA_ASSUME_UNTIL='';localStorage.setItem('dsqm_key',JSON.stringify('k'));localStorage.setItem('dsq_admin_session',JSON.stringify({ok:true,ts:Date.now(),email:'t@t'}));});
await p.goto('http://localhost:8765/admin.html',{waitUntil:'domcontentloaded'});await p.waitForTimeout(8000);
await p.evaluate(()=>switchTab('enquiries'));await p.waitForTimeout(3500);
// the graph, the figures above it and the channel table all follow the dates picked at the top
const tot=()=>p.evaluate(()=>+document.getElementById('dsqeCCbody').textContent.match(/Enquiries(\d+)all channels/)[1]);
const monthN=await tot();await p.evaluate(()=>document.querySelector('#panel-enquiries .dsqe-chip[data-r="since"]').click());await p.waitForTimeout(1200);
const sinceN=await tot();console.log('enquiries: this month',monthN,'since Sep',sinceN);assert.ok(sinceN>monthN,'figures follow the date range');assert.strictEqual(sinceN,170);
for(const [v,min] of [['day',60],['week',10],['month',3]]){await p.evaluate(v=>document.querySelector('#dsqeCC [data-v="'+v+'"]').click(),v);await p.waitForTimeout(400);
 const n=await p.evaluate(()=>Chart.getChart('dsqeCCcv').data.labels.length);assert.ok(n>=min,v+' view has '+n+' groups');assert.strictEqual(await tot(),170,'grouping does not change the totals');}
await p.evaluate(()=>document.querySelector('#dsqeCC [data-v="week"]').click());await p.waitForTimeout(400);
const txt=await p.evaluate(()=>document.getElementById('panel-enquiries').textContent.replace(/\s+/g,' '));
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
assert.ok(await p.evaluate(()=>!document.getElementById('dsqeTRcv')&&/Choose Week or Month/.test(document.getElementById('dsqeCCbody').textContent)),'totals view explains');
await p.evaluate(()=>document.querySelector('#dsqeCC [data-v="week"]').click());await p.waitForTimeout(700);
if(process.env.SHOT){const bx=await p.evaluate(()=>{const e=document.getElementById('dsqeCC');const hid=[];for(let x=e;x&&x!==document.body;x=x.parentElement){if(x.tagName==='DETAILS')x.open=true;if(getComputedStyle(x).display==='none'){hid.push(x.id||x.className);x.style.setProperty('display','block','important');x.classList.remove('hidden');}}console.log('hidden ancestors',hid.join(','));e.scrollIntoView();const r=e.getBoundingClientRect();return{x:r.x,y:r.y+scrollY,w:r.width,h:r.height};});console.log('box',JSON.stringify(bx));await p.waitForTimeout(500);const el=await p.$('#dsqeCC');await el.screenshot({path:process.env.SHOT});}
// typing this month's spend remembers the day it covers
await p.evaluate(m=>{const el=document.querySelector(`#dsqeAds input[data-sp="${m}"][data-k="g"]`);el.value='1100';el.dispatchEvent(new Event('change'));},mk);await p.waitForTimeout(800);
assert.ok(posts.some(([t,b])=>t==='growth_settings'&&b.includes('"asof":"'+td+'"')&&/1100/.test(b)),'this month saved with the day it covers');
// changing Google £/day updates the newest days' spend straight away, on the tiles and the headline figure
const spendTxt=()=>p.evaluate(()=>document.getElementById('dsqeCCbody').textContent.match(/Ad spend£([\d.]+)/)[1]);
await p.evaluate(()=>document.querySelector('#dsqeCC [data-v="week"]').click());const sp0=+(await spendTxt());
await p.evaluate(()=>{const el=document.getElementById('dsqeCCg');el.value='150';el.dispatchEvent(new Event('change'));});await p.waitForTimeout(700);
const sp1=+(await spendTxt());console.log('spend',sp0,'->',sp1);assert.ok(sp1>sp0,'£/day change moves the spend');assert.ok(posts.some(([t,b])=>t==='growth_settings'&&/ad_daily/.test(b)&&/150/.test(b)),'£/day saved');
assert.strictEqual(await p.evaluate(()=>document.getElementById('dsqeCCg').value),'150');
// tabs: each one shows its own content, and graphs draw once their tab is open
await p.evaluate(()=>{document.getElementById('mainPage').style.setProperty('display','block','important');});
const vis=()=>p.evaluate(()=>[...document.querySelectorAll('#panel-enquiries .dsqe-pane')].filter(x=>x.offsetParent!==null).map(x=>x.dataset.pane).join(','));
for(const t of ['sources','gads','money','list','overview']){await p.evaluate(t=>document.querySelector('#panel-enquiries .dsqe-tab[data-tab="'+t+'"]').click(),t);await p.waitForTimeout(500);assert.strictEqual(await vis(),t,'tab '+t);
 if(process.env.SHOT){await p.evaluate(()=>{document.getElementById('mainPage').style.setProperty('display','block','important');});await (await p.$('#panel-enquiries')).screenshot({path:process.env.SHOT.replace('.png','-'+t+'.png')});}
 if(t==='gads')assert.ok(await p.evaluate(()=>{const c=document.getElementById('dsqeGDcv');return c&&c.width>100;}),'daily Google Ads graph is drawn');
 if(t==='sources')assert.ok(await p.evaluate(()=>/WhatsApp \(source not known\)/.test(document.getElementById('dsqeSRCbody').textContent)&&/\d+ enquir(y has|ies have) no known source/.test(document.querySelector('[data-pane="sources"]').textContent)),'sources tab');
 if(t==='sources'){const c=await p.evaluate(()=>document.getElementById('dsqeSRCbody').textContent.replace(/\s+/g,' '));console.log('COMPARE:',c.slice(0,900));assert.ok(/Paid ads against free routes/i.test(c)&&/Result: of \d+ students booked/.test(c)&&/came free/.test(c)&&/Google search/.test(c),'ads against free comparison');}
 if(t==='money')assert.ok(await p.evaluate(()=>/Left after ads/i.test(document.getElementById('dsqeMoney').textContent)),'money table');}
assert.strictEqual(await p.evaluate(()=>document.querySelectorAll('#panel-enquiries .dsqe-tab').length),5,'five tabs');assert.ok(await p.evaluate(()=>TABS.includes('enquiries')),'the admin still knows the Enquiries screen');
// enquiry list: filter to unknown sources, search, and label one with a tap
await p.evaluate(()=>document.getElementById('dsqeLabelGo')&&0);await p.evaluate(()=>document.querySelector('#panel-enquiries .dsqe-tab[data-tab="sources"]').click());await p.evaluate(()=>document.getElementById('dsqeLabelGo').click());await p.waitForTimeout(500);
assert.strictEqual(await vis(),'list');assert.strictEqual(await p.evaluate(()=>document.getElementById('dsqeFch').value),'unknown');
const before=await p.evaluate(()=>window.DSQE_enquiries().filter(e=>e._ch==='wa').length);
assert.ok(await p.evaluate(()=>document.querySelectorAll('#dsqeList .dsqe-item.unk').length>0&&document.querySelectorAll('#dsqeList .dsqe-item:not(.unk)').length===0),'only unknown sources listed');
const pid=await p.evaluate(()=>{const el=document.querySelector('#dsqeList .dsqe-pick');el.value='Google search';el.dispatchEvent(new Event('change'));return el.dataset.id;});await p.waitForTimeout(900);
const up=posts.find(([t,b])=>t==='waiting_list'&&/Source: Google search \(set by admin\)/.test(b));assert.ok(up,'source saved on the enquiry');assert.ok(/Source before: WhatsApp chat/.test(up[1]),'old source kept');
assert.strictEqual(await p.evaluate(()=>window.DSQE_enquiries().filter(e=>e._ch==='wa').length),before-1,'enquiry moved out of WhatsApp-unknown');
assert.strictEqual(await p.evaluate(id=>window.DSQE_enquiries().find(e=>e.id===id)._ch,pid),'seo');
await p.evaluate(()=>{document.getElementById('dsqeFch').value='';document.getElementById('dsqeFch').dispatchEvent(new Event('change'));const q=document.getElementById('dsqeQ');q.value='S12';q.dispatchEvent(new Event('input'));});await p.waitForTimeout(300);
assert.ok(await p.evaluate(()=>{const n=document.querySelectorAll('#dsqeList .dsqe-item').length;return n>0&&n<30;}),'search narrows the list');
// website bookings show where each one came from, at the top of the card
const wb=await p.evaluate(()=>{let el=document.getElementById('wbList');if(!el){el=document.createElement('div');el.id='wbList';document.body.appendChild(el);}
 _webBookingsData=[{id:'x1',student_name:'T One',student_phone:'07700000111',postcode:'BL1 1AA',status:'waiting',created_at:new Date().toISOString(),notes:'[WEB]\nSource: Google search\nGoogle click: gclid:zz @ t'},{id:'x3',student_name:'T Three',student_phone:'07700000113',postcode:'BL1 1AC',status:'waiting',created_at:new Date().toISOString(),notes:'[WEB][PULLAWAY] Booking form\nSource: PullAway SEO page\nFound via: Google search'},{id:'x2',student_name:'T Two',student_phone:'07700000112',postcode:'BL1 1AB',status:'waiting',created_at:new Date().toISOString(),notes:'[WEB]\nSource: Google Maps'}];renderWebBookings();return el.textContent.replace(/\s+/g,' ');});
assert.ok(/Came from: PullAway SEO page/.test(wb)&&/PULLAWAY/.test(wb),'PullAway booking labelled: '+wb.slice(0,300));
assert.ok(/Came from: Google Ads \(ad click saved\)/.test(wb)&&/Came from: Google Maps/.test(wb),'website bookings show the source: '+wb.slice(0,200));
// the 2026 rule: with it switched on, WhatsApp enquiries with no source count as Google Ads
assert.strictEqual(await p.evaluate(()=>{window.DSQ_WA_ASSUME_UNTIL='2999-01-01';const r=window.DSQE_enquiries().filter(e=>window.DSQNumbers.channelOf(e)==='wa').length;window.DSQ_WA_ASSUME_UNTIL='';return r;}),0);
assert.ok(await p.evaluate(()=>/Referral fee£\d+/.test(document.getElementById('dsqeCCbody').textContent)&&/Left per booked student/.test(document.getElementById('dsqeCCbody').textContent)),'referral fee shown beside ad cost');
// phone width: no sideways page scroll
await p.setViewportSize({width:390,height:800});await p.waitForTimeout(500);
assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2),'no sideways scroll on a phone');
if(process.env.SHOT){await p.evaluate(()=>{const q=document.getElementById('dsqeQ');q.value='';q.dispatchEvent(new Event('input'));});await (await p.$('#panel-enquiries')).screenshot({path:process.env.SHOT.replace('.png','-phone.png')});}
console.log('page errors:',errs.length?errs:'none');assert.strictEqual(errs.length,0);
console.log('enquiries_trend: all passed');await b.close();})().catch(e=>{console.error(e);process.exit(1);});
