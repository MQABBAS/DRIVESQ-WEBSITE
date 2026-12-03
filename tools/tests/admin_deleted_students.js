// Admin: restore deleted students (stubbed supabase). Needs local server on :8771.
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..', '..'), tmp = path.join(root, '_dspage.html');
fs.writeFileSync(tmp, `<!doctype html><meta charset=utf-8><body><div><div id="refInstrList"></div></div>
<script>
window.showToast=function(){};window.confirm=function(){return true};
var DB={growth_settings:[{key:'deleted_students',value:[{sid:'d1',at:'2026-12-01T10:00:00Z',name:'Sam Lee',instructor_name:'Amina',profile:{id:'p1',status:'deleted_by_instructor'},account:{id:'a1'},lessons:[{id:'l1'},{id:'l2'}],progress:[{id:'g1'}]}]}],log:[]};
function tbl(t){var f={};var q={select:function(){return q},eq:function(k,v){f[k]=v;return q},maybeSingle:function(){var r=(DB[t]||[]).filter(function(x){return x.key===f.key})[0];return Promise.resolve({data:r||null})},
update:function(v){DB.log.push(['update',t,v]);return{eq:function(){return Promise.resolve({})}}},
upsert:function(v){DB.log.push(['upsert',t,v]);if(t==='growth_settings'){DB.growth_settings=[v]}return Promise.resolve({})}};return q}
window.DSQ_ADMIN={sb:function(){return{from:tbl}}};
</script><script src="/admin-deleted-students.js"></script></body>`);
process.on('exit', () => { try { fs.unlinkSync(tmp); } catch (e) {} });
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8771/_dspage.html'); await p.waitForSelector('#dsqDelStu'); await p.waitForTimeout(200); await p.click('[data-ds=toggle]'); await p.waitForSelector('[data-ds=restore]');
  let bad = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
  ok(/Sam Lee/.test(await p.textContent('#dsqDelStu')) && /2 lessons/.test(await p.textContent('#dsqDelStu')), 'lists the deleted student with lesson count');
  await p.click('[data-ds=restore]'); await p.waitForTimeout(400); const log = await p.evaluate(() => window.DB.log);
  ok(log.some(l => l[0] === 'update' && l[1] === 'student_profiles' && l[2].status === 'active'), 'profile status set back to active');
  ok(['student_accounts', 'lessons', 'student_progress'].every(t => log.some(l => l[0] === 'upsert' && l[1] === t)), 'account, lessons, progress re-inserted');
  ok(!(await p.evaluate(() => window.DB.growth_settings[0].value.length)), 'removed from the deleted list after restore');
  ok(/restored/.test(await p.textContent('#dsOut')), 'confirms restore'); ok(!errs.length, 'no page errors ' + errs.join()); await b.close(); process.exit(bad ? 1 : 0); })();
