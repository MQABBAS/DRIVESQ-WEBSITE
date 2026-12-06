// Availability + slot filling (dsq-avail.js) with an in-memory fake Supabase. Needs the local server on :8771.
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..', '..'), tmp = path.join(root, '_dapage.html');
fs.writeFileSync(tmp, `<!doctype html><meta charset=utf-8><body style="background:#111;color:#eee"><div id="card"></div><div id="fill"></div>
<script>
var DB={student_availability:[],student_accounts:[{id:'a1',full_name:'Ben Keenan',phone:'07760109521'},{id:'a2',full_name:'Amy Lee',phone:'07700900222'},{id:'a3',full_name:'Cal Roe',phone:''}]},ID=0,MISSING=false;
function Q(t){var f=[],op='select',pay=null,single=false;var q={select:function(){return q},upsert:function(r){op='upsert';pay=r;return q},
 eq:function(k,v){f.push(function(r){return String(r[k])===String(v)});return q},in:function(k,a){f.push(function(r){return a.indexOf(r[k])>-1});return q},maybeSingle:function(){single=true;return q},
 then:function(res,rej){if(MISSING&&t==='student_availability')return Promise.resolve({error:{message:'relation "student_availability" does not exist'}}).then(res,rej);
  var rows=DB[t],m=function(r){return f.every(function(x){return x(r)})},out;
  if(op==='upsert'){var i=rows.findIndex(function(r){return r.student_account_id===pay.student_account_id});if(i>-1)Object.assign(rows[i],pay);else{pay.id='id'+(++ID);rows.push(pay)}out={data:pay}}
  else{var d=rows.filter(m).slice();out={data:single?(d[0]||null):d}}
  return Promise.resolve(out).then(res,rej)}};return q}
window.sb={from:Q};window.TOASTS=[];window.showToast=function(m){TOASTS.push(m)};
</script><script src="/dsq-avail.js"></script>`);
process.on('exit', () => { try { fs.unlinkSync(tmp); } catch (e) { } });
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8771/_dapage.html'); let bad = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
  const pure = await p.evaluate(() => ({ a: DSQAvail.dayOf('2026-12-12'), b: DSQAvail.partOf('09:00'), c: DSQAvail.partOf('12:00'), d: DSQAvail.partOf('16:59'), e: DSQAvail.partOf('17:00'), f: DSQAvail.match([{ days: { sat: ['am'] }, short_notice: true }, { days: { sat: ['am'] }, short_notice: false }, { days: { sun: ['am'] } }], '2026-12-12', '10:00').length, g: DSQAvail.match([{ days: { sat: ['am'] }, short_notice: false }], '2026-12-12', '10:00', { shortNoticeOnly: false }).length }));
  ok(pure.a === 'sat' && pure.b === 'am' && pure.c === 'pm' && pure.d === 'pm' && pure.e === 'eve', 'a date maps to its weekday and a time to morning / afternoon / evening');
  ok(pure.f === 1 && pure.g === 1, 'matching respects the day, part of day and the short-notice choice');
  await p.evaluate(() => DSQAvail.renderStudentCard('card', window.sb, { id: 'a1', instructor_id: 'i1' })); await p.waitForSelector('#card button[aria-pressed]');
  ok((await p.$$('#card button[aria-pressed]')).length === 21, 'the student sees a 7-day by 3-part grid');
  const btns = await p.$$('#card button[aria-pressed]'); await btns[15].click(); await p.waitForSelector('#card button[aria-pressed="true"]');
  await p.click('#card button.btn-p'); await p.waitForFunction(() => DB.student_availability.length === 1);
  const row = await p.evaluate(() => DB.student_availability[0]);
  ok(row.student_account_id === 'a1' && row.instructor_id === 'i1' && JSON.stringify(row.days) === '{"sat":["am"]}' && row.short_notice === true, 'saved against the student and their instructor: Saturday morning, open to short notice');
  await p.evaluate(() => { DB.student_availability.push({ id: 'z', student_account_id: 'a2', instructor_id: 'i1', days: { sat: ['am', 'pm'] }, short_notice: true, note: 'not before 9' }, { id: 'y', student_account_id: 'a3', instructor_id: 'i1', days: { sat: ['am'] }, short_notice: false }, { id: 'x', student_account_id: 'a9', instructor_id: 'i2', days: { sat: ['am'] }, short_notice: true }); DSQAvail.init({ sb: window.sb, instr: { id: 'i1' }, toast: window.showToast }); DSQAvail.renderFiller('fill'); });
  await p.click('#fill summary'); await p.fill('#fs-date', '2026-12-12'); await p.fill('#fs-time', '10:30'); await p.click('#fill button.btn-p'); await p.waitForSelector('#fs-out a[href*="wa.me"]');
  const txt = await p.textContent('#fs-out'), hrefs = await p.$$eval('#fs-out a', a => a.map(x => decodeURIComponent(x.href)));
  ok(/Ben Keenan/.test(txt) && /Amy Lee/.test(txt), 'a Saturday 10:30 slot lists the two students free on Saturday morning');
  ok(!/Cal Roe/.test(txt), 'a student who does not want short-notice messages is left out');
  ok(hrefs.length === 2 && hrefs.every(h => /wa\.me\/44/.test(h) && /Saturday/.test(h) && /10:30/.test(h)), 'each gets a WhatsApp link to their own number with the slot in the message');
  ok(/not before 9/.test(txt), "the student's note is shown");
  await p.fill('#fs-date', '2026-12-13'); await p.click('#fill button.btn-p'); await p.waitForFunction(() => /No student has marked/.test(document.getElementById('fs-out').textContent)); ok(true, 'a slot nobody can take says so');
  await p.evaluate(() => { MISSING = true; }); await p.click('#fill button.btn-p'); await p.waitForFunction(() => /migrations\/20261206_student_availability/.test(document.getElementById('fs-out').textContent)); ok(true, 'a missing table shows the set-up notice');
  ok(!errs.length, 'no page errors ' + errs.join()); await b.close(); process.exit(bad ? 1 : 0);
})();
