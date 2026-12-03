// Admin lifecycle panel: renders under Email loop, saves switches, previews and sends a test (stubbed Supabase and mail function). Needs the local server on :8771.
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..', '..'), tmp = path.join(root, '_lcpage.html');
fs.writeFileSync(tmp, `<!doctype html><meta charset=utf-8><body><div data-dsq-lc></div>
<script>
window.showToast=function(){};var saved=null;
window.DSQ_ADMIN={sb:function(){return{from:function(){var q={select:function(){return q},in:function(){return Promise.resolve({data:[{key:'lifecycle_config',value:{enabled:false,dailyBudget:25}}]})},upsert:function(r){saved=r;return Promise.resolve({})}};return q}}}};
window.DSQMailSend={ready:function(){return true},call:function(p){window.__call=p;return Promise.resolve(p.test_to?{ok:true,test:true,to:p.test_to}:{ok:true,dry:true,wouldSend:3,due:3,budgetLeft:22,enabled:false,byStep:{booked:1,app1:2},skipped:{usingApp:4},sample:[{who:'a***@x.com',subject:'Hello'}]})}};
</script><script src="/admin-lifecycle.js"></script></body>`);
process.on('exit', () => { try { fs.unlinkSync(tmp); } catch (e) {} });
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8771/_lcpage.html');await p.waitForSelector('#lcPanel');
console.log('budget field',await p.inputValue('[data-lc=dailyBudget]'));
await p.click('[data-lcb=dry]');await p.waitForFunction(()=>/would go now/.test(document.getElementById('lcOut').textContent));console.log(await p.textContent('#lcOut'));
await p.fill('#lcTo','me@x.com');await p.selectOption('#lcStep','app2');await p.click('[data-lcb=test]');await p.waitForFunction(()=>/Test sent/.test(document.getElementById('lcOut').textContent));console.log(JSON.stringify(await p.evaluate(()=>window.__call)));
p.on('dialog',d=>d.accept());await p.check('[data-lc=enabled]');await p.waitForTimeout(300);const on=await p.isChecked('[data-lc=enabled]');console.log(on&&!errs.length?'PASS lifecycle panel':'FAIL lifecycle panel',errs);if(!(on&&!errs.length))process.exitCode=1;await b.close()})()
