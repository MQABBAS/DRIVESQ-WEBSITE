await import('__FN__');
const h=globalThis.__instructorLoginHandler;let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};
const call=async(b,tok)=>{const r=await h(new Request('http://x',{method:'POST',headers:tok?{authorization:'Bearer '+tok}:{},body:JSON.stringify(b)}));return{s:r.status,j:await r.json()}};
const row=()=>DB.instructors[0];
DB.instructors.push({id:'i1',full_name:'Adil K',badge_number:'ADI1234',badge_type:'ADI',phone:'07908 418610',email:'a@x.com',area:'Sale',status:'approved',password:'OldPass1!',password_hash:btoa('OldPass1!')});
DB.instructors.push({id:'i2',full_name:'Pat P',badge_number:'ADI2222',phone:'07700 900111',status:'pending',password:null,password_hash:btoa('Pend1ng!')});
let r=await call({badge:'ADI1234',password:'wrong'});ok(r.s===401&&!r.j.ok,'wrong password refused');
r=await call({badge:'NOPE99',password:'x'});ok(r.s===401&&/not found/.test(r.j.error),'unknown badge refused');
r=await call({badge:' adi1234 ',password:'OldPass1!'});ok(r.j.ok&&r.j.instructor.id==='i1'&&r.j.instructor.badge==='ADI1234','old password works once (badge case/space ignored)');
ok(!JSON.stringify(r.j).includes('OldPass1!')&&!JSON.stringify(r.j).includes(btoa('OldPass1!')),'the reply never contains a password or hash');
ok(DB.instructor_credentials.length===1&&/^pbkdf2\$210000\$/.test(DB.instructor_credentials[0].pw_hash),'account upgraded to PBKDF2 in the locked table');
ok(DB.instructor_secrets[0].password==='OldPass1!','admin copy saved in the admin-only table');
r=await call({badge:'ADI1234',password:'OldPass1!'});ok(r.j.ok,'new hash accepts the password');
r=await call({badge:'ADI1234',password:'oldpass1!'});ok(!r.j.ok,'case-sensitive');
r=await call({badge:'ADI2222',password:'Pend1ng!'});ok(!r.j.ok&&r.j.status==='pending','pending instructor: right password, told it is pending (not signed in)');
r=await call({badge:'ADI2222',password:'nope'});ok(!r.j.status,'pending status is not revealed without the password');
// after the wipe SQL, the readable copies are gone and still work through the hash
row().password=null;row().password_hash='migrated';
r=await call({badge:'ADI1234',password:'OldPass1!'});ok(r.j.ok,'still signs in after the readable copies are wiped');
r=await call({badge:'ADI1234',password:'migrated'});ok(!r.j.ok,'marker "migrated" is not a password');
r=await call({badge:'ADI1234',password:btoa('OldPass1!')});ok(!r.j.ok,'the old Base64 string no longer logs in');
// lockout
for(let i=0;i<8;i++)await call({badge:'ADI1234',password:'bad'+i});
r=await call({badge:'ADI1234',password:'OldPass1!'});ok(r.s===429&&r.j.locked,'locked after too many wrong attempts, even with the right password');
DB.instructor_login_attempts.forEach(x=>x.at=new Date(Date.now()-20*60000).toISOString());
r=await call({badge:'ADI1234',password:'OldPass1!'});ok(r.j.ok,'lock lifts after the window');
r=await call({badge:'',password:''});ok(r.s===400,'empty input rejected');
r=await call({ping:1});ok(r.j.version,'ping works');
// sessions
r=await call({badge:'ADI1234',password:'OldPass1!'});ok(r.j.session&&r.j.session.access_token,'login returns a real session');
ok(USERS.length===1&&USERS[0].app_metadata.role==='instructor'&&USERS[0].app_metadata.instructor_id==='i1'&&/^ins-[0-9a-f]{24}@instructor\.drivesq\.co\.uk$/.test(USERS[0].email),'auth user has a locked role and instructor id, alias email');
r=await call({badge:'ADI1234',password:'OldPass1!'});ok(USERS.length===1,'second login reuses the same auth user');
AUTHFAIL=true;USERS.length=0;r=await call({badge:'ADI1234',password:'OldPass1!'});ok(r.j.ok&&!r.j.session&&r.j.sessionError,'if the session cannot be made, sign-in still works');AUTHFAIL=false;
// set_password
TOKENS['a.b.c']={role:'admin'};TOKENS['i.1.x']={role:'instructor',instructor_id:'i1'};TOKENS['i.2.x']={role:'instructor',instructor_id:'i2'};TOKENS['u.s.r']={role:''};
r=await call({action:'set_password',instructor_id:'i1',password:'Newer123'});ok(r.s===401,'set_password with no sign-in refused');
r=await call({action:'set_password',instructor_id:'i1',password:'Newer123'},'u.s.r');ok(r.s===403,'a user with no role is refused');
r=await call({action:'set_password',instructor_id:'i1',password:'Newer123'},'i.2.x');ok(r.s===403,'an instructor cannot set someone else\'s password');
r=await call({action:'set_password',instructor_id:'i1',password:'Newer123'},'i.1.x');ok(r.j.ok,'an instructor can set their own');
r=await call({badge:'ADI1234',password:'Newer123'});ok(r.j.ok,'the new password signs in');r=await call({badge:'ADI1234',password:'OldPass1!'});ok(!r.j.ok,'the old one no longer does');
ok(DB.instructor_secrets.find(x=>x.instructor_id==='i1').password==='Newer123'&&row().password===null,'admin copy updated; readable column still empty after the wipe');
r=await call({action:'set_password',instructor_id:'i1',password:'abc'},'a.b.c');ok(r.s===400,'short password refused');
r=await call({action:'set_password',instructor_id:'i1',password:'AdminSet9'},'a.b.c');ok(r.j.ok,'admin can set any instructor\'s password');
// while old copies still exist they stay in step (so the old iPhone app keeps working)
DB.instructors.push({id:'i3',full_name:'Old App',badge_number:'ADI3333',phone:'07700 900333',status:'approved',password:'First111',password_hash:btoa('First111')});
r=await call({action:'set_password',instructor_id:'i3',password:'Second222'},'a.b.c');ok(DB.instructors[2].password==='Second222'&&DB.instructors[2].password_hash===btoa('Second222'),'old readable copies are kept in step until the wipe SQL runs');
// reset
r=await call({action:'reset',badge:'ADI1234',phone:'07123 456789',password:'Reset999'});ok(r.s===401,'reset with the wrong phone refused');
r=await call({action:'reset',badge:'ADI1234',phone:'+44 7908 418610',password:'Reset999'});ok(r.j.ok,'reset with the right phone works (format ignored)');
r=await call({badge:'ADI1234',password:'Reset999'});ok(r.j.ok,'the reset password signs in');
// register
r=await call({action:'register',badge:'ADI5555',password:'Reg12345',fields:{full_name:'New Person',phone:'07700 900555',email:'N@X.com',badge_type:'ADI',car_type:'Manual',area:'Bolton'}});ok(r.j.ok,'register works');
const nr=DB.instructors.find(x=>x.badge_number==='ADI5555');ok(nr&&nr.status==='pending'&&nr.email==='n@x.com'&&nr.password_hash==='migrated'&&!nr.password,'registered as pending with no readable password');
ok(DB.instructor_credentials.some(c=>c.instructor_id===nr.id),'registered password is hashed in the locked table');
r=await call({action:'register',badge:'ADI5555',password:'Reg12345',fields:{full_name:'Dup',phone:'1'}});ok(r.s===409,'duplicate badge refused');
r=await call({action:'register',badge:'ADI6666',password:'12',fields:{full_name:'Short',phone:'1'}});ok(r.s===400,'short password refused on register');
// migrate_all
DB.instructors.push({id:'i4',full_name:'Legacy A',badge_number:'ADI4444',status:'approved',password:'LegacyA11',password_hash:btoa('LegacyA11')},{id:'i5',full_name:'Legacy B',badge_number:'ADI4545',status:'approved',password:null,password_hash:btoa('LegacyB22')},{id:'i6',full_name:'Empty',badge_number:'ADI4646',status:'approved',password:null,password_hash:'migrated'});
r=await call({action:'migrate_all'});ok(r.s===403,'migrate_all needs an admin');r=await call({action:'migrate_all'},'i.1.x');ok(r.s===403,'an instructor cannot run migrate_all');
r=await call({action:'migrate_all'},'a.b.c');ok(r.j.ok&&r.j.moved>=2,'migrate_all hashes every readable password: '+JSON.stringify(r.j));
ok(DB.instructor_secrets.some(x=>x.instructor_id==='i5'&&x.password==='LegacyB22'),'password recovered from the Base64 copy for the admin');
r=await call({badge:'ADI4545',password:'LegacyB22'});ok(r.j.ok,'a migrated instructor signs in');
console.log(f?'FAILED':'ALL PASS');
