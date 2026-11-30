// The app shows the portal inside an iframe, and only the SHELL page has Capacitor. Push must still switch on inside the iframe.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};
const SHELL=`<!doctype html><html><body><script>
window.__pn={calls:[],handlers:{}};
const PN={checkPermissions:async()=>({receive:'granted'}),requestPermissions:async()=>({receive:'granted'}),register:async()=>{window.__pn.calls.push('register')},addListener:async(n,h)=>{window.__pn.handlers[n]=h;return{remove(){}}},removeAllListeners:async()=>{}};
window.Capacitor={isNativePlatform:()=>true,registerPlugin:()=>PN,Plugins:{}};
</script><iframe id="f" src="/%PAGE%" style="width:390px;height:800px;border:0"></iframe></body></html>`;
for(const [kind,page] of [['student','student.html'],['instructor','dashboard.html']]){
 const ctx=await b.newContext({viewport:{width:420,height:850}});const p=await ctx.newPage();
 await p.route('**/*',async r=>{const u=new URL(r.request().url());
  if(u.pathname==='/_shell.html')return r.fulfill({status:200,contentType:'text/html',body:SHELL.replace('%PAGE%',page)});
  if(u.href.includes('supabase')&&u.href.endsWith('.js'))return r.fulfill({path:'/tmp/claude-0/sbjs/package/dist/umd/supabase.js',contentType:'application/javascript'});
  if(u.pathname.startsWith('/rest/v1/')){const t=u.pathname.split('/')[3],one=(r.request().headers()['accept']||'').includes('pgrst.object');const rows=t==='student_accounts'?[{id:'22222222-2222-2222-2222-222222222222',full_name:'Sam',status:'active',instructor_id:'i1'}]:[];return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(one?(rows[0]||null):rows)})}
  if(u.pathname.includes('/functions/')||u.pathname.includes('/auth/'))return r.fulfill({status:200,contentType:'application/json',body:'{}'});
  return u.hostname==='localhost'?r.continue():r.fulfill({status:200,body:''});});
 await p.addInitScript(()=>{localStorage.setItem('dsq_cookie_consent','rejected');localStorage.setItem('dsq_sound','off');const s={id:'22222222-2222-2222-2222-222222222222',name:'Sam',phone:'07700900123',instructor_id:'i1'},i={id:'11111111-1111-1111-1111-111111111111',name:'Dana',badge:'A1',type:'ADI',phone:'07700900001',email:'d@x.com',area:'M1'};localStorage.setItem('dsq_student',JSON.stringify(s));sessionStorage.setItem('dsq_student',JSON.stringify(s));localStorage.setItem('dsq_instructor',JSON.stringify(i))});
 await p.goto('http://localhost:8766/_shell.html',{waitUntil:'domcontentloaded'}).catch(()=>{});await p.waitForTimeout(7000);
 const fr=p.frame({url:/(student|dashboard)\.html/});
 const r=fr?await fr.evaluate(()=>({test:!!document.getElementById('apTestBtn'),cap:typeof window.Capacitor})):null;
 const reg=await p.evaluate(()=>window.__pn.calls.includes('register'));
 ok(r&&r.cap==='undefined','('+kind+') inside the iframe window.Capacitor really is missing, like on the phone');
 ok(r&&r.test,'('+kind+') yet the "Send me a test alert" box is there, using the shell\'s Capacitor');
 ok(reg,'('+kind+') and it registers for push (an allowed phone registers by itself)');
 await ctx.close();}
console.log(f?'FAILED':'ALL PASS');await b.close();})();
