// DriveSQ Portal app start page: animation, sound, role choice, remembered role, switch role, sign out. Runs against apps/portal/www (python3 -m http.server 8781 in that folder).
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};
const SHOT=process.env.SHOT||'';
async function page(opts={}){const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true,reducedMotion:opts.reduce?'reduce':'no-preference'});const p=await ctx.newPage();p._errs=[];p.on('pageerror',e=>p._errs.push(e.message));
 await p.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname==='localhost'){if(!process.env.REAL&&(u.pathname==='/student.html'||u.pathname==='/dashboard.html'))return r.fulfill({status:200,contentType:'text/html',body:'<html><body style="background:#111;color:#fff">PORTAL '+u.pathname+'</body></html>'});return r.continue();}return r.fulfill({status:200,contentType:'text/css',body:''});});
 await p.addInitScript(()=>{window.__snd={osc:0,noise:0,types:[]};const AC=function(){this.currentTime=0;this.sampleRate=44100;this.state='running';this.destination={};};
  const node=()=>({connect(){return this},start(){},stop(){},disconnect(){},frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){},value:0},gain:{setValueAtTime(){},exponentialRampToValueAtTime(){},value:0},Q:{value:0},threshold:{value:0},ratio:{value:0},type:'',buffer:null});
  AC.prototype={resume(){},createOscillator(){window.__snd.osc++;return node()},createGain(){return node()},createBiquadFilter(){return node()},createDynamicsCompressor(){return node()},createBuffer(){return{getChannelData(){return new Float32Array(10)}}},createBufferSource(){window.__snd.noise++;return node()}};window.AudioContext=AC;window.webkitAudioContext=AC;
  if(window.__preset){}});
 if(opts.init)await p.addInitScript(opts.init);await p.goto((process.env.BASE||'http://localhost:8781')+(process.env.PAGE||'/index.html'),{waitUntil:'domcontentloaded'});return p;}
const snd=p=>p.evaluate(()=>window.__snd.osc+window.__snd.noise);
let p=await page();
await p.waitForTimeout(900);ok(await p.evaluate(()=>!document.querySelector('#splash').classList.contains('hidden')),'splash shows first (logo, DriveSQ letters, loading bar)');
ok(await p.evaluate(()=>document.querySelectorAll('.brand span').length===6),'the DriveSQ name is built letter by letter (animated)');
ok(await p.evaluate(()=>document.querySelectorAll('.streak').length>=10),'moving light streaks and road are drawn');
const s0=await snd(p);ok(s0>0,'the engine-start sound plays by itself when the device allows it ('+s0+' sound parts)');
if(SHOT)await p.screenshot({path:SHOT+'/1-splash.png'});
await p.waitForTimeout(2300);
ok(await p.evaluate(()=>document.querySelector('#chooser').classList.contains('in')),'then the role screen animates in');
const cards=await p.evaluate(()=>[...document.querySelectorAll('.role-card')].map(c=>c.innerText.replace(/\s+/g,' ').trim()));
ok(cards.length===2&&/I'm a student/.test(cards[0])&&/I'm an instructor/.test(cards[1]),'two big buttons: I\'m a student / I\'m an instructor');
await p.waitForTimeout(1400);if(SHOT)await p.screenshot({path:SHOT+'/2-chooser.png'});
const before=await snd(p);await p.tap('.role-card.student');await p.waitForTimeout(500);
ok(await p.evaluate(()=>document.querySelector('#chooser').classList.contains('picking')&&document.querySelector('.role-card.student').classList.contains('go')),'choosing: the card lights up, the car drives across, the other card fades');
ok((await snd(p))>=before+4,'choosing plays tick + engine rev + whoosh sounds');
if(SHOT)await p.screenshot({path:SHOT+'/3-launching.png'});
await p.waitForTimeout(1500);
ok(await p.evaluate(()=>document.querySelector('#portalFrame').getAttribute('src')==='/student.html'),'the student portal opens inside the app');
ok(await p.evaluate(()=>localStorage.getItem('dsq_portal_role')==='student'),'the choice is remembered');
if(SHOT)await p.screenshot({path:SHOT+'/4-portal.png'});
await p.tap('#switchBtn');await p.waitForTimeout(900);
ok(await p.evaluate(()=>!document.querySelector('#app').classList.contains('on')&&!document.querySelector('#chooser').classList.contains('hidden')&&localStorage.getItem('dsq_portal_role')===null),'Switch brings the role screen back and forgets the choice');
await p.tap('.role-card.instructor');await p.waitForTimeout(2200);
ok(await p.evaluate(()=>document.querySelector('#portalFrame').getAttribute('src')==='/dashboard.html'),'the instructor button opens the instructor dashboard');
await p.evaluate(()=>{localStorage.setItem('dsq_instructor','{"id":"x"}');localStorage.setItem('dsq_student','{"id":"y"}')});
await p.tap('#signoutBtn');await p.waitForTimeout(500);ok(await p.evaluate(()=>document.querySelector('#sheet').classList.contains('on')),'Sign out asks first');
await p.tap('#sheetYes');await p.waitForTimeout(400);
ok(await p.evaluate(()=>localStorage.getItem('dsq_instructor')===null&&localStorage.getItem('dsq_student')==='{"id":"y"}'),'signing out clears only that portal\'s login');
ok(!p._errs.length,'no page errors '+p._errs.join('|'));await p.context().close();
// returning user: straight into their portal
p=await page({init:()=>localStorage.setItem('dsq_portal_role','instructor')});await p.waitForTimeout(3200);
ok(await p.evaluate(()=>document.querySelector('#portalFrame').getAttribute('src')==='/dashboard.html'&&document.querySelector('#app').classList.contains('on')),'a returning instructor goes straight into their dashboard (after the splash)');
await p.context().close();
// sound off
p=await page({init:()=>localStorage.setItem('dsq_sound','off')});await p.waitForTimeout(500);
ok(await p.evaluate(()=>document.querySelector('#soundFloat').classList.contains('off')),'the sound button shows it is off');
await p.waitForTimeout(2300);await p.tap('.role-card.student');await p.waitForTimeout(1700);
ok((await snd(p))===0,'with sound off, nothing is played anywhere');await p.context().close();
// sound toggle
p=await page();await p.waitForTimeout(300);await p.tap('#soundFloat');ok(await p.evaluate(()=>localStorage.getItem('dsq_sound')==='off'),'the sound button turns sound off and remembers it');await p.tap('#soundFloat');ok(await p.evaluate(()=>localStorage.getItem('dsq_sound')==='on'),'...and on again');await p.context().close();
// reduced motion
p=await page({reduce:true});await p.waitForTimeout(1000);ok(await p.evaluate(()=>document.querySelector('#chooser').classList.contains('in')),'reduced-motion: the screen appears quickly without long animations');
ok(await p.evaluate(()=>getComputedStyle(document.querySelector('.streak')).animationName==='none'),'reduced-motion: the moving streaks stop');await p.context().close();
console.log(f?'FAILED':'ALL PASS');await b.close();})();
