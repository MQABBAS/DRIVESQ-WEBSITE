// admin.html: instructor passwords go through the instructor-login function; the admin keeps seeing/sending them from the admin-only copy.
const {chromium}=require('playwright');const b64u=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const exp=Math.floor(Date.now()/1000)+3600,JWT=b64u({alg:'HS256',typ:'JWT'})+'.'+b64u({sub:'a1',role:'authenticated',app_metadata:{role:'admin'},exp,aud:'authenticated'})+'.sig';
(async()=>{const b=await chromium.launch();let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};
const p=await b.newPage(),errs=[],calls=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/*',async r=>{const u=new URL(r.request().url());
 if(u.href.includes('supabase')&&u.href.endsWith('.js'))return r.fulfill({path:'/tmp/claude-0/sbjs/package/dist/umd/supabase.js',contentType:'application/javascript'});
 if(u.pathname.endsWith('/functions/v1/instructor-login')){const bd=r.request().postDataJSON();calls.push({bd,auth:r.request().headers()['authorization']});return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(bd.action==='migrate_all'?{ok:true,moved:3,already:1,skipped:0}:{ok:true})});}
 if(u.pathname.includes('/rest/v1/rpc/dsq_is_admin'))return r.fulfill({status:200,contentType:'application/json',body:'true'});
 if(u.pathname.startsWith('/rest/v1/instructors')){const bn=u.searchParams.get('badge_number');const rows=[{id:'11111111-1111-1111-1111-111111111111',full_name:'Adil K',badge_number:'ADI1',status:'approved',password:null,password_hash:'migrated',created_at:'2026-01-01'}];
  const single=(r.request().headers()['accept']||'').includes('pgrst.object');return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(single?rows[0]:rows)});}
 if(u.pathname.startsWith('/rest/v1/instructor_secrets'))return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify([{instructor_id:'11111111-1111-1111-1111-111111111111',password:'SecretPw9'}])});
 if(u.pathname.startsWith('/rest/v1/'))return r.fulfill({status:200,contentType:'application/json',body:'[]'});
 if(u.pathname.includes('/functions/')||u.pathname.includes('/auth/'))return r.fulfill({status:200,contentType:'application/json',body:'{}'});
 return u.hostname==='localhost'?r.continue():r.fulfill({status:200,body:''});});
await p.addInitScript(([jwt,exp])=>{localStorage.setItem('dsqm_key',JSON.stringify('k'));localStorage.setItem('dsq_admin_session',JSON.stringify({ok:true,ts:Date.now(),email:'a@a'}));localStorage.setItem('dsq_admin_sbsess','1');
 localStorage.setItem('sb-vwvbfqrlumvoabzkjxoa-auth-token',JSON.stringify({access_token:jwt,refresh_token:'rt',expires_at:exp,expires_in:3600,token_type:'bearer',user:{id:'a1',aud:'authenticated',role:'authenticated',app_metadata:{role:'admin'}}}));},[JWT,exp]);
await p.goto('http://localhost:8765/admin.html',{waitUntil:'domcontentloaded'});await p.waitForTimeout(3500);
ok(calls.some(c=>c.bd.action==='migrate_all'&&/^Bearer eyJ/.test(c.auth||'')&&c.auth!=='Bearer '+'x'),'with a real admin session the existing passwords are copied to the locked tables (once)');
await p.waitForTimeout(500);ok(calls.filter(c=>c.bd.action==='migrate_all').length===1,'...and only once per browser session');
await p.evaluate(()=>loadInstrs());await p.waitForTimeout(800);
ok(await p.evaluate(()=>(allInstrs.find(i=>i.badge_number==='ADI1')||{}).password)==='SecretPw9','the admin sees the password from the admin-only copy even though the readable column is empty');
const saved=await p.evaluate(()=>dsqAdminInstrPw('ADI1','NewPass77'));ok(saved===true,'setting a password through the function reports success');
const sp=calls.find(c=>c.bd.action==='set_password');ok(sp&&sp.bd.instructor_id==='11111111-1111-1111-1111-111111111111'&&sp.bd.password==='NewPass77'&&/^Bearer eyJ/.test(sp.auth),'it looks the instructor up by badge and sends the admin session');
ok(errs.length===0,'no page errors '+errs.join());
console.log(f?'FAILED':'ALL PASS');await b.close();process.exit(f?1:0);})();
