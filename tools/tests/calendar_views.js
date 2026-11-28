// Instructor portal calendar: Day / Week / Month must each show ONLY their own view, and lessons + saving must keep working.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};const SHOT=process.env.SHOT||'';
const B='/tmp/claude-0/bs/node_modules/';
const dk=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
async function open(vp,mobile){const ctx=await b.newContext({viewport:vp,deviceScaleFactor:2,hasTouch:!!mobile,isMobile:!!mobile});const p=await ctx.newPage();p._e=[];p.on('pageerror',e=>p._e.push(e.message));p._saved=[];
 const today=new Date(),LS=[{id:'L1',instructor_id:'i1',lesson_date:dk(today),start_time:'10:00',duration_hours:1,student_name:'Today Tom',lesson_type:'Manual',payment_received:35},{id:'L2',instructor_id:'i1',lesson_date:dk(new Date(+today+864e5)),start_time:'14:00',duration_hours:2,student_name:'Tomorrow Tina',lesson_type:'Automatic',payment_received:70}];
 await p.route('**/*',async r=>{const u=new URL(r.request().url()),req=r.request();
  if(u.href.includes('supabase')&&u.href.endsWith('.js'))return r.fulfill({path:'/tmp/claude-0/sbjs/package/dist/umd/supabase.js',contentType:'application/javascript'});
  if(/bootstrap@5\.3\.3\/dist\/css\/bootstrap\.min\.css/.test(u.href))return r.fulfill({path:B+'bootstrap/dist/css/bootstrap.min.css',contentType:'text/css'});
  if(/bootstrap-icons@1\.11\.3\/font\/bootstrap-icons\.css/.test(u.href))return r.fulfill({path:B+'bootstrap-icons/font/bootstrap-icons.css',contentType:'text/css'});
  if(u.pathname.startsWith('/rest/v1/')){const t=u.pathname.split('/')[3],m=req.method();const single=(req.headers()['accept']||'').includes('pgrst.object');
   if(m==='POST'&&t==='lessons'){p._saved.push(req.postDataJSON());return r.fulfill({status:201,contentType:'application/json',body:'[]'});}
   if(m!=='GET')return r.fulfill({status:m==='POST'?201:204,contentType:'application/json',body:m==='POST'?'[]':''});
   let rows=t==='lessons'?LS:t==='instructors'?[{id:'i1',full_name:'Test Instructor',badge_number:'A12345',status:'approved'}]:[];
   const out=rows.filter(x=>{for(const [k,v] of u.searchParams){if(['select','order','limit','offset'].includes(k))continue;if(v.startsWith('eq.')&&x[k]!==undefined&&String(x[k])!==v.slice(3))return false;if(v.startsWith('gte.')&&x[k]!==undefined&&String(x[k])<v.slice(4))return false;if(v.startsWith('lte.')&&x[k]!==undefined&&String(x[k])>v.slice(4))return false;}return true;});
   return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(single?(out[0]||null):out)});}
  if(u.pathname.includes('/functions/')||u.pathname.includes('/auth/'))return r.fulfill({status:200,contentType:'application/json',body:'{}'});return u.hostname==='localhost'?r.continue():r.fulfill({status:200,body:''});});
 await p.addInitScript(()=>{localStorage.setItem('dsq_instructor',JSON.stringify({id:'i1',name:'Test Instructor',badge:'A12345',type:'ADI',phone:'07700900001',email:'t@x.com',area:'M1'}));localStorage.setItem('dsq_cookie_consent','rejected');});
 await p.goto('http://localhost:8765/dashboard.html',{waitUntil:'domcontentloaded'});await p.waitForTimeout(3000);return p;}
const press=(p,sel,mobile)=>mobile?p.tap(sel):p.click(sel);
const shown=(p,sel)=>p.evaluate(s=>{const e=document.querySelector(s);if(!e)return false;const r=e.getBoundingClientRect(),cs=getComputedStyle(e);return cs.display!=='none'&&r.height>0&&r.width>0},sel);
for(const [name,vp,mobile] of [['PHONE',{width:390,height:844},true],['LAPTOP',{width:1280,height:800},false]]){
 const p=await open(vp,mobile);const weekSel=mobile?'#mobCal':'#desktopCal';
 ok(await shown(p,weekSel),name+': Week is the starting view and shows '+(mobile?'the Monday–Sunday list':'the week table'));
 ok(!(await shown(p,mobile?'#desktopCal':'#mobCal')),name+': ...and NOT the other layout ('+(mobile?'the table is for laptops':'the phone list is hidden on a laptop')+')');
 await press(p,'#vbtn-day',mobile);await p.waitForTimeout(700);
 ok(await shown(p,'#dayViewWrap'),name+': Day shows the day view');
 ok(!(await shown(p,'#mobCal'))&&!(await shown(p,'#desktopCal'))&&!(await shown(p,'#monthViewWrap')),name+': ...and nothing else (the Monday–Sunday list is gone)');
 ok(/Today Tom/.test(await p.evaluate(()=>document.getElementById('dayViewWrap').innerText)),name+': the day view shows today\'s lesson');
 if(SHOT)await p.screenshot({path:SHOT+'/'+name+'-day.png'});
 await press(p,'#vbtn-month',mobile);await p.waitForTimeout(800);
 ok(await shown(p,'#monthViewWrap'),name+': Month shows the month table');
 ok(!(await shown(p,'#mobCal'))&&!(await shown(p,'#desktopCal'))&&!(await shown(p,'#dayViewWrap')),name+': ...and nothing else');
 ok(/10:00 Today/.test(await p.evaluate(()=>document.getElementById('monthViewWrap').innerText)),name+': the month shows the lessons');
 if(SHOT)await p.screenshot({path:SHOT+'/'+name+'-month.png'});
 await press(p,'#vbtn-week',mobile);await p.waitForTimeout(800);
 ok(await shown(p,weekSel)&&!(await shown(p,'#dayViewWrap'))&&!(await shown(p,'#monthViewWrap')),name+': Week brings the week back and hides day and month');
 ok(/Today Tom/.test(await p.evaluate(s=>document.querySelector(s).innerText,weekSel)),name+': the week shows the lesson data');
 if(SHOT)await p.screenshot({path:SHOT+'/'+name+'-week.png'});
 // adding a lesson still saves, from the Day view
 await press(p,'#vbtn-day',mobile);await p.waitForTimeout(500);
 await p.evaluate(()=>{const k=currentDayKey;openAddModal(k,currentDayName,currentDayIdx)});await p.waitForTimeout(500);
 await p.evaluate(()=>{document.getElementById('lStudent').value='New Nina';const t=document.getElementById('lTime');if(!t.value)t.value='09:00';const d=document.getElementById('lDur');if(d&&!d.value)d.value='1';saveLesson({preventDefault(){}})});await p.waitForTimeout(1800);
 ok(p._saved.length>=1&&p._saved.some(x=>(Array.isArray(x)?x[0]:x).student_name==='New Nina'),name+': adding a lesson from the Day view still saves it');
 ok(await shown(p,'#dayViewWrap')&&!(await shown(p,'#mobCal')),name+': ...and the Day view stays on screen afterwards');
 ok(!p._e.filter(e=>!/Cannot read properties of null \(reading 'id'\)/.test(e)).length,name+': no new page errors '+p._e.join('|').slice(0,120));await p.context().close();}
console.log(f?'FAILED':'ALL PASS');await b.close();})();
