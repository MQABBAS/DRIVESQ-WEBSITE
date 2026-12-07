// dashboard.html with the instructor-login function deployed: the browser never reads a password or hash, and falls back only while the function is missing.
const {chromium}=require('playwright');const b64u=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const JWT=b64u({alg:'HS256',typ:'JWT'})+'.'+b64u({sub:'u1',role:'authenticated',app_metadata:{role:'instructor',instructor_id:'i1'},exp:Math.floor(Date.now()/1000)+3600,aud:'authenticated'})+'.sig';
(async()=>{const b=await chromium.launch();let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};
async function run(mode){const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));const log={instrRead:0,calls:[]};
 await p.route('**/*',async r=>{const u=new URL(r.request().url());
  if(u.href.includes('supabase')&&u.href.endsWith('.js'))return r.fulfill({path:'/tmp/claude-0/sbjs/package/dist/umd/supabase.js',contentType:'application/javascript'});
  if(u.pathname.endsWith('/functions/v1/instructor-login')){const bd=r.request().postDataJSON();log.calls.push(bd);if(mode==='missing')return r.fulfill({status:404,body:'{}'});
   const A=bd.action||'login';let out;
   if(A==='login'){out=bd.badge==='PEND1'?{ok:false,status:'pending',error:'⏳ Your account is pending admin approval. Usually within 24 hours.'}:bd.password==='right'?{ok:true,instructor:{id:'i1',name:'Test Instructor',badge:bd.badge,type:'ADI',phone:'07700900001',email:'t@x.com',area:'M1'},session:mode==='nosess'?null:{access_token:JWT,refresh_token:'rt',expires_in:3600}}:{ok:false,error:'Incorrect password. Please try again.'};}
   else out={ok:true};
   return r.fulfill({status:out.ok||out.status==='pending'?200:401,contentType:'application/json',body:JSON.stringify(out)});}
  if(u.pathname.includes('/auth/v1/user'))return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({id:'u1',aud:'authenticated',role:'authenticated',app_metadata:{role:'instructor',instructor_id:'i1'}})});
  if(u.pathname.startsWith('/rest/v1/instructors')){if(u.searchParams.get('badge_number'))log.instrRead++;return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify([{id:'i1',full_name:'Test Instructor',badge_number:'A12345',status:'approved',password_hash:Buffer.from('right').toString('base64')}]).replace(/^\[|\]$/g,'')});}
  if(u.pathname.startsWith('/rest/v1/'))return r.fulfill({status:200,contentType:'application/json',body:'[]'});
  if(u.pathname.includes('/functions/'))return r.fulfill({status:200,contentType:'application/json',body:'{}'});
  return u.hostname==='localhost'?r.continue():r.fulfill({status:200,body:''});});
 await p.goto('http://localhost:8765/dashboard.html',{waitUntil:'domcontentloaded'});await p.waitForTimeout(2500);
 await p.fill('#lo-badge','a12345');await p.fill('#lo-pass','nope');await p.click('#lo-loginBtn');await p.waitForTimeout(900);
 const err1=await p.evaluate(()=>document.getElementById('lo-loginMsg').innerText);
 await p.fill('#lo-badge','pend1');await p.fill('#lo-pass','anything');await p.click('#lo-loginBtn');await p.waitForTimeout(900);const pend=await p.evaluate(()=>document.getElementById('lo-loginMsg').innerText);
 const readsBefore=log.instrRead;
 await p.fill('#lo-badge','a12345');await p.fill('#lo-pass','right');await p.click('#lo-loginBtn');await p.waitForTimeout(2500);
 const st=await p.evaluate(()=>({who:localStorage.getItem('dsq_instructor'),flag:localStorage.getItem('dsq_instr_sbsess'),tok:Object.keys(localStorage).some(k=>/sb-.*auth-token/.test(k))}));
 await p.close();return{err1,pend,st,log,readsBefore,errs};}
let r=await run('live');
ok(/Incorrect password/.test(r.err1),'wrong password: the server message is shown');
ok(/pending admin approval/.test(r.pend),'pending account: the server message is shown');
ok(!!r.st.who&&JSON.parse(r.st.who).id==='i1'&&JSON.parse(r.st.who).badge==='A12345','right password signs in with the profile the server returned');
ok(r.readsBefore===0,'the browser never read the instructors table while signing in (wrong password, pending)');
ok(r.st.flag==='1'&&r.st.tok,'a real instructor session is stored');
ok(!/password/i.test(r.st.who||''),'no password or hash is kept in the browser');
ok(r.log.calls.every(c=>c.action==='login'),'only the login action was called');
r=await run('nosess');ok(!!r.st.who&&r.st.flag===null,'works without a session if the function could not make one');
r=await run('missing');ok(!!r.st.who&&r.log.instrRead>0,'falls back to the old check only while the function is not deployed');ok(/Incorrect password/.test(r.err1),'(old-check error message still works)');
console.log(f?'FAILED':'ALL PASS');await b.close();process.exit(f?1:0);})();
