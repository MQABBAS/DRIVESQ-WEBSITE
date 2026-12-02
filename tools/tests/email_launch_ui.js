// Admin -> Email -> Daily loop: "Set up the app launch" fills in the email, the list and 60 a day, and leaves the loop OFF.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1300,height:1500}});const errs=[];p.on('pageerror',e=>errs.push(e.message));let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};
const DB={growth_settings:[{key:'emailloop',value:{enabled:false,listTag:'',perDay:100,hour:10,cooldownDays:30,autoLoop:true,design:null}}],email_contacts:[
 {id:'1',email:'a@x.com',status:'subscribed',sources:['students'],tags:[]},{id:'2',email:'b@x.com',status:'subscribed',sources:['bookings'],tags:[]},{id:'3',email:'i@x.com',status:'subscribed',sources:['instructors'],tags:[]},{id:'4',email:'u@x.com',status:'unsubscribed',sources:['students'],tags:[]}]};
const saved=[];
await p.route('**/*',async r=>{const req=r.request(),u=new URL(req.url());
 if(u.href.includes('supabase-js'))return r.fulfill({path:'/tmp/claude-0/sbjs/package/dist/umd/supabase.js',contentType:'application/javascript'});
 if(u.pathname.startsWith('/rest/v1/')){const t=u.pathname.split('/')[3];const rows=DB[t]=DB[t]||[];const single=(req.headers()['accept']||'').includes('pgrst.object');
  if(req.method()!=='GET'){if(t==='growth_settings'&&req.postData()){try{const j=JSON.parse(req.postData());saved.push(j)}catch(e){}}return r.fulfill({status:t==='growth_settings'?201:204,contentType:'application/json',body:t==='growth_settings'?'[]':''})}
  let out=rows.slice();for(const [k,v] of u.searchParams){if(k==='key'&&v.startsWith('in.')){const ks=v.slice(4,-1).split(',').map(x=>x.replace(/"/g,''));out=out.filter(x=>ks.includes(x.key));}else if(v.startsWith('eq.'))out=out.filter(x=>String(x[k])===v.slice(3));}
  return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(single?(out[0]||null):out)});}
 return u.hostname==='localhost'?r.continue():r.fulfill({status:200,body:''});});
await p.addInitScript(()=>{localStorage.setItem('dsqm_key',JSON.stringify('k'));localStorage.setItem('dsq_admin_session',JSON.stringify({ok:true,ts:Date.now(),email:'t@t'}));});
await p.goto('http://localhost:8765/admin.html',{waitUntil:'domcontentloaded'});await p.waitForTimeout(7000);
await p.evaluate(()=>{window.switchTab('email');});await p.waitForTimeout(2500);
await p.evaluate(()=>{const t=[...document.querySelectorAll('.dsqm-tabs [role=tab],.dsqm-tabs button')].find(x=>/loop/i.test(x.innerText)||/loop/.test(x.dataset.tab||''));if(t)t.click();});await p.waitForTimeout(2000);
const opt=await p.evaluate(()=>{const o=[...document.querySelectorAll('#lp-list option')].find(x=>x.value==='__app_launch__');return o&&o.textContent});
ok(/App launch/.test(opt||'')&&/\(2\)/.test(opt||''),'list option shows 2 customers (students + bookings; not the instructor, not the unsubscribed): '+opt);
await p.evaluate(()=>{document.querySelector('[data-lp="launch"]').click()});await p.waitForTimeout(1500);
const cfg=(saved.filter(x=>x.key==='emailloop').pop()||{}).value||{};
ok(cfg.listTag==='__app_launch__'&&cfg.perDay===60&&cfg.autoLoop===false&&cfg.enabled===false,'saved: app-launch list, 60 a day, no auto-loop, still OFF ('+JSON.stringify({l:cfg.listTag,n:cfg.perDay,a:cfg.autoLoop,e:cfg.enabled})+')');
ok(cfg.design&&/DriveSQ app/.test(cfg.design.subject)&&/App Store/.test(cfg.design.buttonText)&&cfg.design.buttonUrl==='https://apps.apple.com/gb/app/id6840467373','email chosen: app-launch email with the App Store button ('+(cfg.design&&cfg.design.subject)+')');
ok(/£35/.test(cfg.design&&cfg.design.body||'')&&/Learning resources/.test(cfg.design&&cfg.design.body||'')&&/phone number/.test(cfg.design&&cfg.design.body||''),'email mentions the £35 draw, learning resources and phone-number login');
const txt=await p.evaluate(()=>document.body.innerText);ok(/App launch\.\s*Emails every student/.test(txt),'explanation box is shown');
ok(!errs.length,'no JS errors '+errs.slice(0,1));
await b.close();console.log(f?'FAILED '+f:'ALL PASS');process.exit(f?1:0)})();
