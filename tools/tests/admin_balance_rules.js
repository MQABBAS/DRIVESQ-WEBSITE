// Admin Referrals: per-instructor balance limits editor (stubbed settings). Needs the local server on :8771.
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..', '..'), tmp = path.join(root, '_brpage.html');
fs.writeFileSync(tmp, `<!doctype html><meta charset=utf-8><body><div><div id="refInstrList"></div></div>
<script>
window.showToast=function(){};var CFGX={unpaidLimit:2,balanceAmount:0,balanceRepeatDays:7,balanceRules:{i2:{amount:50}}};window.__saved=null;
var allInstrs=[{id:'i1',full_name:'Dawood Khan',instructor_model:'referral'},{id:'i2',full_name:'Amina Ali',instructor_model:'referral'},{id:'i3',full_name:'Mo Fran',instructor_model:'franchise'}];
function _unpaidBookedStats(id){return id==='i1'?{n:3,amt:75}:{n:0,amt:0}}
window.DSQAA={load:function(){return Promise.resolve(CFGX)},_cfg:function(){return CFGX},patchCfg:function(p){window.__saved=p;Object.assign(CFGX,p);return Promise.resolve(true)}};
</script><script src="/admin-balance-rules.js"></script></body>`);
process.on('exit', () => { try { fs.unlinkSync(tmp); } catch (e) {} });
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8771/_brpage.html'); await p.waitForSelector('#dsqBalRules'); await p.click('[data-br=toggle]'); await p.waitForSelector('#dsqBalRules tbody tr');
  const rows = await p.$$eval('#dsqBalRules tbody tr', r => r.map(x => x.querySelector('b').textContent)); let bad = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
  ok(rows.join() === 'Amina Ali,Dawood Khan', 'only referral instructors are listed (franchise Mo is not), A-Z');
  ok((await p.inputValue('tr[data-id=i2] [data-k=amount]')) === '50' && (await p.inputValue('tr[data-id=i1] [data-k=limit]')) === '', 'an existing rule is shown, blank = general');
  ok(/owes now: 3 students, £75/.test(await p.textContent('tr[data-id=i1]')), 'shows what each instructor owes now');
  await p.fill('tr[data-id=i1] [data-k=limit]', '4'); await p.fill('tr[data-id=i1] [data-k=amount]', '100'); await p.selectOption('tr[data-id=i1] [data-k=auto]', 'no'); await p.check('tr[data-id=i2] [data-k=off]'); await p.fill('tr[data-id=i2] [data-k=amount]', '');
  await p.click('[data-br=save]'); await p.waitForTimeout(300); const s = await p.evaluate(() => window.__saved);
  const same = (a, b) => JSON.stringify(a, Object.keys(a).sort()) === JSON.stringify(b, Object.keys(b).sort()) && JSON.stringify(a.balanceRules.i1) === JSON.stringify(b.balanceRules.i1) && JSON.stringify(a.balanceRules.i2) === JSON.stringify(b.balanceRules.i2);
  ok(same(s, { balanceRules: { i1: { limit: 4, amount: 100, auto: false }, i2: { off: true } } }), 'saves exactly the changed rules: ' + JSON.stringify(s));
  await p.click('[data-br=toggle]'); await p.click('[data-br=toggle]'); await p.fill('tr[data-id=i1] [data-k=limit]', '-3'); await p.click('[data-br=save]'); await p.waitForTimeout(200);
  ok(/Check the numbers/.test(await p.textContent('#brOut')), 'a bad number is refused'); ok(!errs.length, 'no page errors ' + errs.join()); await b.close(); process.exit(bad ? 1 : 0); })();
