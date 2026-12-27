// Customer list for Google: the booking forms ask (optional, unticked), and only learners who said yes are in the file.
const fs=require('fs'),vm=require('vm'),{chromium}=require('playwright');
let f=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)f++};
(async()=>{
  const js=fs.readFileSync('booking-capture.js','utf8');
  const page=fs.readFileSync('driving-lessons-manchester.html','utf8');
  const b=await chromium.launch();
  async function book(tick){
    const p=await b.newPage(),bodies=[];
    await p.route('https://www.drivesq.co.uk/**',r=>r.fulfill({contentType:'text/html',body:'<html><body><form id="f"><input name="phone" type="tel"><button type="submit">Book</button></form><form id="joinForm"><input type="tel"></form></body></html>'}));
    await p.route('**/rest/v1/waiting_list**',r=>{bodies.push(r.request().postData());r.fulfill({status:201,body:''});});
    await p.goto('https://www.drivesq.co.uk/x.html');await p.addScriptTag({content:js});
    const n=await p.evaluate(()=>({learner:document.querySelectorAll('#f input.dsq-adsok').length,join:document.querySelectorAll('#joinForm input.dsq-adsok').length,checked:document.querySelector('#f input.dsq-adsok').checked}));
    await p.fill('#f input[type=tel]','07700 900123');
    if(tick)await p.check('#f input.dsq-adsok');
    await p.evaluate(()=>fetch('https://x.supabase.co/rest/v1/waiting_list',{method:'POST',body:JSON.stringify({student_name:'A',student_phone:'+447700900123',notes:''})}));
    await p.close();return {n,notes:JSON.parse(bodies[0]).notes};
  }
  let r=await book(false);
  ok(r.n.learner===1&&r.n.join===0,'one tickbox on the learner form, none on the instructor recruitment form');
  ok(r.n.checked===false,'the box starts unticked');
  ok(!/Google ads OK/.test(r.notes),'not ticked: nothing recorded');
  r=await book(true);
  ok(/\nGoogle ads OK: yes, ticked on the booking form @ \d{4}-/.test(r.notes),'ticked: consent recorded with the date');
  // on a real page the box appears under the phone box
  const p=await b.newPage();await p.route('https://www.drivesq.co.uk/**',x=>x.fulfill({contentType:'text/html',body:page.replace(/<script[^>]*src="[^"]*"[^>]*><\/script>/g,'')}));
  await p.goto('https://www.drivesq.co.uk/driving-lessons-manchester.html');await p.addScriptTag({content:js});
  ok(await p.evaluate(()=>!!document.querySelector('#dsqInlineBookForm input.dsq-adsok')),'real page: the box is on the inline booking form');
  await b.close();

  const D=864e5,now=Date.now(),iso=t=>new Date(t).toISOString();
  const refs=[
    {id:1,student_name:'Ali Khan',student_phone:'07700900111',created_at:iso(now-50*D),admin_notes:'1 Dec 2026 · 📣 Google ads OK (said yes on WhatsApp)'},
    {id:2,student_name:'Sara Ali',student_phone:'07700900222',created_at:iso(now-40*D),admin_notes:'1 Dec 2026 · 📣 Google ads OK (said yes on WhatsApp)\n5 Dec 2026 · 📣 Google ads OK withdrawn'},
    {id:3,student_name:'Tom Hughes',student_phone:'07700900333',created_at:iso(now-30*D),admin_notes:''},
    {id:4,student_name:'Maya Patel',student_phone:'07700900444',created_at:iso(now-20*D),admin_notes:'',postcode:'m14 5ab'}];
  const wl=[{id:9,student_name:'Maya Patel',student_phone:'+447700900444',postcode:'M14 5AB',notes:'Source: Google Ads\nGoogle ads OK: yes, ticked on the booking form @ x',created_at:iso(now-20*D)},
            {id:8,student_name:'New Lead',student_phone:'07700900555',postcode:'',notes:'Google ads OK: yes, ticked on the booking form @ x',created_at:iso(now-2*D)}];
  const q=(t)=>{let pat=null;const o={select:()=>o,order:()=>o,range:()=>o,ilike:(c,p)=>{pat=p.replace(/%/g,'');return o;},then:(res,rej)=>Promise.resolve({data:t==='referrals'?refs:wl.filter(w=>!pat||w.notes.includes(pat)),error:null}).then(res,rej)};return o;};
  const ctx={window:{},console,URL,Blob:function(){},document:{},Date,Promise,Set,Map,Math,String,Number,Object,Array,JSON,parseFloat,isNaN,sb:{from:q}};
  vm.createContext(ctx);vm.runInContext(fs.readFileSync('admin-gads-customers.js','utf8'),ctx);
  const C=ctx.window.DSQCustomers,rows=await C.build(),yes=rows.filter(x=>x.yes).map(x=>x.name).sort();
  ok(yes.join()==='Ali Khan,Maya Patel,New Lead','only people who said yes: '+yes.join(', '));
  ok(!rows.find(x=>x.name==='Sara Ali').yes,'a withdrawn yes is not on the list');
  ok(!rows.find(x=>x.name==='Tom Hughes').yes,'never asked: not on the list');
  ok(rows.find(x=>x.name==='Maya Patel').google,'marks who came from Google');
  const lines=C.csv(rows).trim().split('\n');
  ok(lines[0]==='Phone,First Name,Last Name,Country,Zip','Google Customer Match header');
  ok(lines.length===4&&lines.includes('+447700900444,Maya,Patel,GB,M14 5AB')&&lines.includes('+447700900111,Ali,Khan,GB,'),'rows: +44 phone, first and last name, GB, postcode');
  ok(!C.csv(rows).includes('900222')&&!C.csv(rows).includes('900333'),'no one who said no or was never asked is in the file');
  ok(/optional/i.test(C.askText('Ali Khan'))&&/privacy\.html#google-ads/.test(C.askText('Ali Khan'))&&/^Hi Ali,/.test(C.askText('Ali Khan')),'WhatsApp question is optional, personal and links the privacy policy');
  ok(fs.readFileSync('privacy.html','utf8').includes('id="google-ads"'),'privacy policy explains it');
  console.log(f?f+' FAILED':'ALL PASS');process.exit(f?1:0);
})();
