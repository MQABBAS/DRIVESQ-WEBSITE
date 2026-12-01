// Student portal: App Store card on Home + Profile (iPhone/desktop yes, Android no, inside the app no)
const {chromium}=require('playwright');
const B='/tmp/claude-0/bs/node_modules/';
(async()=>{const b=await chromium.launch();let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};
for(const [name,ua,cap] of [['iphone','Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1',false],['android','Mozilla/5.0 (Linux; Android 13) Chrome/120 Mobile',false],['desktop',undefined,false],['native-app','Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15',true]]){
 const ctx=await b.newContext({userAgent:ua,viewport:{width:390,height:844},deviceScaleFactor:2});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 if(cap)await p.addInitScript(()=>{window.Capacitor={isNativePlatform:()=>true}});
 await p.route('**/*',async r=>{const u=new URL(r.request().url());
  if(u.href.includes('supabase')&&u.href.endsWith('.js'))return r.fulfill({path:'/tmp/claude-0/sbjs/package/dist/umd/supabase.js',contentType:'application/javascript'});
  if(/bootstrap@[0-9.]+\/dist\/css\/bootstrap(\.min)?\.css/.test(u.href))return r.fulfill({path:B+'bootstrap/dist/css/bootstrap.min.css',contentType:'text/css'});
  if(/bootstrap-icons[^/]*\/font\/bootstrap-icons(\.min)?\.css/.test(u.href))return r.fulfill({path:B+'bootstrap-icons/font/bootstrap-icons.css',contentType:'text/css'});
  if(u.hostname.includes('supabase.co'))return r.fulfill({status:200,contentType:'application/json',body:'[]'});
  if(u.hostname!=='localhost')return r.abort();
  return r.continue();});
 await p.goto('http://localhost:8765/student.html',{waitUntil:'domcontentloaded'});await p.waitForTimeout(1500);
 const r=await p.evaluate(()=>{const a=document.querySelector('#homeStoreCard .bdg');return{home:!!document.querySelector('#homeStoreCard .dsq-sc'),prof:!!document.querySelector('#profileStoreCard .dsq-sc'),href:a&&a.href,txt:a&&a.textContent.replace(/\s+/g,' ').trim()}});
 const want=(name==='iphone'||name==='desktop');
 ok(r.home===want&&r.prof===want,name+': cards '+(want?'shown':'hidden')+' '+JSON.stringify(r));
 if(want)ok(r.href==='https://apps.apple.com/gb/app/id6840467373'&&/Download on the\s*App Store/.test(r.txt),name+': badge links to the App Store');
 ok(!errs.some(e=>/StoreCard/.test(e)),name+': no card errors');
 if(name==='iphone'){await p.evaluate(()=>{const h=document.getElementById('homeStoreCard');h.style.cssText='position:fixed;left:10px;right:10px;top:40px;z-index:99999'});await p.screenshot({path:'/tmp/claude-0/sc.png',clip:{x:0,y:0,width:390,height:200}});
  await p.evaluate(()=>document.querySelector("#homeStoreCard .x").click());ok(!(await p.$('#homeStoreCard .dsq-sc')),'close button hides it');await p.reload({waitUntil:'domcontentloaded'});await p.waitForTimeout(800);ok(!(await p.$('#homeStoreCard .dsq-sc')),'stays hidden after reload')}
 await ctx.close();}
await b.close();console.log(f?'FAILED '+f:'ALL PASS');process.exit(f?1:0)})();
