// End to end, as on the phone (portal inside the app's iframe, Capacitor only in the shell): a NEW student and a NEW instructor are asked to turn on alerts;
// tapping "Turn on" asks iPhone, registers with Apple, and the token is saved against THAT person.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};
const SHELL=`<!doctype html><html><body><script>
window.__pn={calls:[],handlers:{},perm:'prompt'};
const PN={checkPermissions:async()=>({receive:window.__pn.perm}),requestPermissions:async()=>{window.__pn.calls.push('requestPermissions');window.__pn.perm='granted';return{receive:'granted'}},register:async()=>{window.__pn.calls.push('register');setTimeout(()=>{const h=window.__pn.handlers.registration;if(h)h({value:'${'a'.repeat(64)}'})},100)},addListener:async(n,h)=>{window.__pn.handlers[n]=h;return{remove(){}}},removeAllListeners:async()=>{}};
window.Capacitor={isNativePlatform:()=>true,registerPlugin:()=>PN,Plugins:{}};
</script><iframe id="f" src="/%PAGE%" style="width:390px;height:800px;border:0"></iframe></body></html>`;
const SID='22222222-2222-2222-2222-222222222222',IID='11111111-1111-1111-1111-111111111111';
for(const [kind,page,id] of [['student','student.html',SID],['instructor','dashboard.html',IID]]){
 const rpcs=[];const ctx=await b.newContext({viewport:{width:420,height:850}});const p=await ctx.newPage();
 await p.route('**/*',async r=>{const u=new URL(r.request().url());
  if(u.pathname==='/_shell.html')return r.fulfill({status:200,contentType:'text/html',body:SHELL.replace('%PAGE%',page)});
  if(u.href.includes('supabase')&&u.href.endsWith('.js'))return r.fulfill({path:'/tmp/claude-0/sbjs/package/dist/umd/supabase.js',contentType:'application/javascript'});
  if(u.pathname.includes('/rest/v1/rpc/register_device_token')){rpcs.push(JSON.parse(r.request().postData()||'{}'));return r.fulfill({status:200,contentType:'application/json',body:'null'})}
  if(u.pathname.startsWith('/rest/v1/')){const t=u.pathname.split('/')[3],one=(r.request().headers()['accept']||'').includes('pgrst.object');const rows=t==='student_accounts'?[{id:SID,full_name:'Sam',status:'active',instructor_id:'i1'}]:[];return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(one?(rows[0]||null):rows)})}
  if(u.pathname.includes('/functions/')||u.pathname.includes('/auth/'))return r.fulfill({status:200,contentType:'application/json',body:'{}'});
  return u.hostname==='localhost'?r.continue():r.fulfill({status:200,body:''});});
 await p.addInitScript(()=>{localStorage.setItem('dsq_cookie_consent','rejected');localStorage.setItem('dsq_sound','off');const s={id:'22222222-2222-2222-2222-222222222222',name:'Sam',phone:'07700900123',instructor_id:'i1'},i={id:'11111111-1111-1111-1111-111111111111',name:'Dana',badge:'A1',type:'ADI',phone:'07700900001',email:'d@x.com',area:'M1'};localStorage.setItem('dsq_student',JSON.stringify(s));sessionStorage.setItem('dsq_student',JSON.stringify(s));localStorage.setItem('dsq_instructor',JSON.stringify(i))});
 await p.goto('http://localhost:8766/_shell.html',{waitUntil:'domcontentloaded'}).catch(()=>{});await p.waitForTimeout(7500);
 const fr=p.frame({url:/(student|dashboard)\.html/});
 const card=await fr.evaluate(()=>{const c=document.getElementById('apCard');return c?c.innerText.replace(/\s+/g,' '):null});
 ok(card&&/Turn on lesson alerts/.test(card),'('+kind+') a new '+kind+' is asked: "'+(card||'').slice(0,70)+'"');
 ok(card&&(kind==='student'?/instructor/i.test(card):/lesson|student|message/i.test(card)),'('+kind+') the wording fits the role');
 await fr.evaluate(()=>document.getElementById('apYes').click());await p.waitForTimeout(1800);
 const calls=await p.evaluate(()=>window.__pn.calls);
 ok(calls.includes('requestPermissions')&&calls.includes('register'),'('+kind+') "Turn on" asks iPhone for permission and registers with Apple ('+calls.join(', ')+')');
 const reg=rpcs.find(x=>x.p_owner_id);
 ok(reg&&reg.p_owner_id===id&&reg.p_owner_type===kind&&reg.p_token==='a'.repeat(64)&&reg.p_platform==='ios','('+kind+') the phone token is saved for THIS '+kind+' ('+JSON.stringify(reg&&{owner:reg.p_owner_type,id:String(reg.p_owner_id).slice(0,8)})+')');
 ok(await fr.evaluate(()=>!document.getElementById('apCard')),'('+kind+') the card goes away');
 await ctx.close();}
console.log(f?'FAILED':'ALL PASS');await b.close();})();
