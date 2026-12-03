// Academy unique tools. Needs local server on :8771.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1100,height:900}}),errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
let bad=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)bad++};
const go=async h=>{await p.goto('http://localhost:8771/academy.html#/'+h);await p.waitForSelector('#toolbox')};
await go('tools/smart/smartrev');await p.click('#go');await p.waitForSelector('.opt');for(let i=0;i<10;i++){await p.click('.opt[data-o="0"]');await p.click('#srn')}ok(/Round finished/.test(await p.textContent('#toolbox')),'smart revision runs a 10 question round');
const sr=await p.evaluate(()=>Object.keys(JSON.parse(localStorage.getItem('dsq_academy_v2')).sr).length);ok(sr===10,'progress saved for 10 questions');
await go('tools/smart/readiness');ok(/Mock tests tried/.test(await p.textContent('#toolbox')),'readiness score shows');
await go('tools/smart/signquiz');await p.click('.opt');ok(/Correct|Not quite/.test(await p.textContent('#sqw')),'sign trainer gives feedback');
await go('tools/smart/faultmarker');for(let i=0;i<3;i++)await p.click('button[data-k="0"]');ok(/Pass standard/.test(await p.textContent('#toolbox')),'3 minors is still pass');await p.click('button[data-k="1"]');ok(/Fail standard/.test(await p.textContent('#toolbox')),'one serious fault fails');
await go('adi/instructor-tools/lessonplan');await p.fill('#lp3','Roundabouts');await p.click('#lpg');ok(/Roundabouts/.test(await p.textContent('#lpbox')),'lesson plan builds');
await go('adi/instructor-tools/p3live');await p.click('button[data-i="4"][data-n="1"]');ok(/automatic fail/.test(await p.textContent('#toolbox')),'p3live warns about risk management');
await go('tools/gm/gmcentres');await p.waitForSelector('table');ok((await p.textContent('#toolbox')).includes('Bredbury')&&/Greater|Great Britain/.test(await p.textContent('#toolbox')),'GM explorer lists centres with real data');await p.click('a[data-c="Sale"]');ok(/Sale/.test(await p.textContent('.tool h3')),'centre detail opens');
await go('tools/gm/gmfaults');await p.waitForSelector('ol li');ok((await p.$$eval('ol li',e=>e.length))===10,'top 10 faults listed');
await p.goto('http://localhost:8771/academy.html#/tools/gm/metrolink');await p.waitForSelector('.dia svg');ok(true,'metrolink lesson renders');
ok(!errs.length,'no page errors '+errs.join());await b.close();process.exit(bad?1:0)})();
