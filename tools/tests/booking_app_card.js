// When a booking finishes (60-second card, full form, female-instructor form, university form), the "Get the DriveSQ Portal app" card appears.
const {chromium}=require('playwright');
const APP='https://apps.apple.com/gb/app/id6840467373';
(async()=>{const b=await chromium.launch();let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};
const UAS={iphone:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',android:'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36',desktop:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'};
async function open(kind,url){const ctx=await b.newContext({userAgent:UAS[kind],viewport:{width:kind==='desktop'?1280:390,height:900},hasTouch:kind!=='desktop'});const p=await ctx.newPage();p._e=[];p._posts=[];p.on('pageerror',e=>p._e.push(e.message));
 await p.route('**/*',r=>{const q=r.request(),u=new URL(q.url());if(u.hostname.includes('supabase.co')||u.hostname.includes('formspree')){if(q.method()==='POST')p._posts.push(u.pathname);return r.fulfill({status:201,contentType:'application/json',body:'[]'})}if(u.hostname==='localhost')return r.continue();return r.fulfill({status:200,body:''})});
 await p.addInitScript(()=>localStorage.setItem('dsq_cookie_consent','rejected'));
 await p.goto('http://localhost:8765'+url,{waitUntil:'domcontentloaded'});await p.waitForTimeout(2500);return p}
const card=p=>p.evaluate(()=>{const c=document.querySelector('.dsq-bkapp');if(!c)return null;const a=[...c.querySelectorAll('a')].map(x=>({href:x.getAttribute('href'),target:x.getAttribute('target'),text:x.textContent.trim()}));return{text:c.textContent.replace(/\s+/g,' '),links:a,items:c.querySelectorAll('li').length,visible:c.offsetParent!==null&&c.getBoundingClientRect().width>200,over:document.documentElement.scrollWidth>window.innerWidth+1}});
const goodCard=(c,kind)=>c&&c.visible&&c.items===4&&/Confirm your lessons in one tap/.test(c.text)&&/Request and book lessons/.test(c.text)&&/Learning resources: 700\+ theory questions, 14 mock tests/.test(c.text)&&/Practical guides/.test(c.text)&&/Download the free DriveSQ app/.test(c.text)&&c.links.some(l=>l.href===APP&&/Download on theApp Store/.test(l.text.replace(/\s+/g,'')===''?'':l.text.replace(/Download on the\s*/,'Download on the')+''))&&(kind==='android'?c.links.some(l=>l.href==='/portal.html'):c.links.length===1);

// ---------- 1a. "Book in 60 seconds" on the HOMEPAGE (its own six-step wizard)
for(const kind of ['iphone','desktop','android']){
 const p=await open(kind,'/');
 // the wizard auto-advances on radio-only steps, so drive it by looking at which step is showing
 for(let k=0;k<12;k++){
  const s=await p.evaluate(()=>{const st=document.querySelector('[data-dsqx-wiz] .dsqx-wiz__step.is-on');if(!st)return{kind:'none'};const has=n=>!!st.querySelector('[name="'+n+'"],#dq_'+n);if(st.querySelector('#dq_name'))return{kind:'details'};if(st.querySelector('#dq_pc'))return{kind:'pc'};if(/Booking received|Almost there/.test(st.textContent)&&!st.querySelector('input'))return{kind:'done'};const r=st.querySelector('input[type=radio]');const multi=!!st.querySelector('input[type=checkbox],input[type=text]');return{kind:r?(multi?'radio+next':'radio'):'other'}});
  if(s.kind==='done'||s.kind==='none')break;
  if(s.kind==='details')break;
  if(s.kind==='pc'){await p.fill('#dq_pc','M13 0PG');await p.waitForTimeout(1200);await p.click('.js-next');await p.waitForTimeout(500);continue}
  if(s.kind==='radio'){await p.evaluate(()=>{const r=document.querySelector('[data-dsqx-wiz] .dsqx-wiz__step.is-on input[type=radio]');r.checked=true;r.dispatchEvent(new Event('change',{bubbles:true}))});await p.waitForTimeout(900);continue}
  if(s.kind==='radio+next'){await p.evaluate(()=>{const r=document.querySelector('[data-dsqx-wiz] .dsqx-wiz__step.is-on input[type=radio]');r.checked=true;r.dispatchEvent(new Event('change',{bubbles:true}))});await p.click('.js-next');await p.waitForTimeout(500);continue}
  await p.click('.js-next');await p.waitForTimeout(500)}
 await p.fill('#dq_name','Sara Khan');await p.fill('#dq_tel','07700 900123');await p.fill('#dq_email','sara@example.com');
 await p.click('.js-next');await p.waitForTimeout(3500);
 const txt=await p.evaluate(()=>{const w=document.querySelector('[data-dsqx-wiz]');return w?w.innerText.replace(/\s+/g,' '):''});
 const c=await p.evaluate(()=>{const c=document.querySelector('[data-dsqx-wiz] .dsq-bkapp');if(!c)return null;const a=[...c.querySelectorAll('a')].map(x=>({href:x.getAttribute('href'),target:x.getAttribute('target'),text:x.textContent.trim()}));return{text:c.textContent.replace(/\s+/g,' '),links:a,items:c.querySelectorAll('li').length,visible:c.offsetParent!==null&&c.getBoundingClientRect().width>200,over:document.documentElement.scrollWidth>window.innerWidth+1}});
 ok(/Booking received|chance to win|booked in/i.test(txt),'homepage "Book in 60 seconds" on '+kind+': completes (the booking-confirmed screen shows)');
 ok(goodCard(c,kind),'homepage "Book in 60 seconds" on '+kind+': the app card appears with the 4 things you can do and the App Store badge'+(kind==='android'?' (plus the Portal link)':''));
 ok(c&&!c.over,'homepage booking on '+kind+': nothing spills sideways');
 { const pos=await p.evaluate(()=>{const w=document.querySelector('[data-dsqx-wiz]');const cel=w.querySelector('.dsqx-cel');const cards=w.querySelectorAll('.dsq-bkapp');const card=cel&&cel.querySelector('.dsq-bkapp');const btns=cel&&cel.querySelector('.dsqx-cel__btns');return{gift:!!(cel&&cel.querySelector('.dsq-ph')),win:!!(cel&&/Booking received/.test(cel.textContent)&&!/chance to win|ticket/i.test(cel.textContent)),inCel:!!card,n:cards.length,before:!!(card&&btns&&(card.compareDocumentPosition(btns)&Node.DOCUMENT_POSITION_FOLLOWING)),steps:!!(card&&cel.querySelector('.dsqx-cel__steps')&&(cel.querySelector('.dsqx-cel__steps').compareDocumentPosition(card)&Node.DOCUMENT_POSITION_FOLLOWING))}});
  { const st=await p.evaluate(()=>{const l=[...document.querySelectorAll('[data-dsqx-wiz] .dsqx-cel__steps li')];const a=l[0]&&l[0].querySelector('a');return{n:l.length,first:l[0]&&l[0].textContent.replace(/\s+/g,' ').trim(),href:a&&a.getAttribute('href'),texts:l.map(x=>x.querySelector('b').textContent.trim())}});
    ok(st.n===4&&/^1\s*Download the DriveSQ app/.test(st.first)&&(kind==='android'?st.href==='/portal.html':st.href===APP)&&/call or text/.test(st.texts[1])&&/Learn while you wait/.test(st.texts[2])&&/Track your progress/.test(st.texts[3]),'homepage on '+kind+': step 1 of the 4 steps is "Download the DriveSQ app" and links to '+(kind==='android'?'the Portal':'the App Store')+' ('+JSON.stringify(st.texts)+')'); }
  if(pos.gift) ok(pos.win&&pos.inCel&&pos.n===1&&pos.before&&pos.steps,'homepage on '+kind+': the app-themed finish screen (animated phone, "Booking received", no prize wording) has ONE app card, right under the 4 steps and above "Tell a friend" ('+JSON.stringify(pos)+')'); }
 if(kind==='iphone'||kind==='desktop'){try{await p.locator('[data-dsqx-wiz] .dsq-bkapp').screenshot({path:'/tmp/claude-0/-home-user/a8c8ccfe-9b12-5e9c-89d0-adbeaace9e5e/scratchpad/promo/booking-done-'+kind+'.png'})}catch(e){}}
 ok(p._posts.length>=1,'homepage booking on '+kind+': the booking itself was still sent ('+p._posts.length+' request)');
 await p.close();}

// ---------- 1b. "Book in 60 seconds" on the other pages (the shared card)
{const p=await open('iphone','/driving-lessons-altrincham.html');
 await p.click('[data-gb="Manual"]');await p.waitForTimeout(300);await p.fill('[name=qpc]','M13 0PG');await p.waitForTimeout(900);
 await p.evaluate(()=>{const r=document.querySelector('.dsq-bc__pk [role=radio],.dsq-bc__pk button,.dsq-bc__pk label,.dsq-bc__pk input');if(r)r.click()});
 await p.click('[data-nav="3"]');await p.waitForTimeout(400);
 await p.fill('[name=qname]','Sara Khan');await p.fill('[name=qphone]','07700 900123');await p.fill('[name=qemail]','sara@example.com');
 await p.click('[data-send]');await p.waitForTimeout(3000);
 const done=await p.evaluate(()=>{const d=document.querySelector('[data-step="4"]');return d?d.textContent.replace(/\s+/g,' '):''});const c=await card(p);
 ok(/Booking request sent/i.test(done),'60-second card on a location page: completes ("Booking request sent")');
 ok(goodCard(c,'iphone'),'60-second card on a location page: the app card appears with the App Store link');await p.close();}

// ---------- 2. the full form (inline form, "Full form" tab)
{const p=await open('iphone','/driving-lessons-altrincham.html');
 await p.click('[data-bc="form"]');await p.waitForTimeout(700);
 await p.fill('#dsqInlineBookForm [name=name]','Sara Khan');await p.fill('#dsqInlineBookForm [name=phone]','07700 900123');await p.fill('#dsqInlineBookForm [name=postcode]','M13 0PG');await p.fill('#dsqInlineBookForm [name=email]','sara@example.com');
 await p.selectOption('#dsqInlineBookForm [name=service]',{index:1});
 await p.click('#dsqInlineBookForm [type=submit]');await p.waitForTimeout(3500);
 const txt=await p.evaluate(()=>document.body.innerText);const c=await card(p);
 ok(/Booking request (sent|received)/i.test(txt),'full form: completes ("Booking request sent")');ok(goodCard(c,'iphone'),'full form: the app card appears with the App Store link');await p.close();}

// ---------- 3. the female-instructor form
{const p=await open('iphone','/female-driving-instructors-longsight-m12.html');
 await p.fill('[name=name]','Sara Khan');await p.fill('[name=phone]','07700 900123');await p.fill('[name=email]','sara@example.com');await p.click('[data-go="2"]');
 await p.click('[data-gear="Automatic"]');await p.click('[data-pref="Female preferred"]');await p.selectOption('[name=exp]','Nervous driver, want a gentle start');await p.selectOption('[name=start]','Within 2 weeks');await p.click('[data-go="3"]');
 await p.fill('[name=pc]','m13 0pg');await p.check('[name=ok]');await p.click('[data-send]');await p.waitForTimeout(3000);
 const txt=await p.evaluate(()=>document.getElementById('dsqFemBook').innerText);const c=await card(p);
 ok(/Booking request sent/i.test(txt),'female-instructor form: completes');ok(goodCard(c,'iphone'),'female-instructor form: the app card appears with the App Store link');await p.close();}

// ---------- 4. the university form
{const p=await open('desktop','/driving-lessons-bolton-college-students.html');
 await p.fill('[name=name]','Sara Khan');await p.fill('[name=phone]','07700 900123');await p.fill('[name=email]','sara@example.com');await p.selectOption('[name=level]',{index:1});await p.click('[data-go="2"]');
 await p.click('[data-gear="Manual"]');await p.evaluate(()=>{const e=document.querySelector('[name=exp]');if(e&&e.options.length>1){e.selectedIndex=1;e.dispatchEvent(new Event('change',{bubbles:true}))}const s=document.querySelector('[name=start]');if(s&&s.options.length>1){s.selectedIndex=1;s.dispatchEvent(new Event('change',{bubbles:true}))}});await p.click('[data-go="3"]');
 await p.fill('[name=pc]','m13 0pg');await p.check('[name=ok]');await p.click('[data-send]');await p.waitForTimeout(3000);
 const txt=await p.evaluate(()=>document.body.innerText);const c=await card(p);
 ok(/Booking request sent/i.test(txt),'university form: completes');ok(goodCard(c,'desktop'),'university form: the app card appears with the App Store link');await p.close();}

console.log(f?'FAILED':'ALL PASS');await b.close();})();
