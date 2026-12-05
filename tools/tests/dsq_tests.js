// Driving test manager (dsq-tests.js) with an in-memory fake Supabase. Needs the local server on :8771.
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..', '..'), tmp = path.join(root, '_dtpage.html');
fs.writeFileSync(tmp, `<!doctype html><meta charset=utf-8><body style="background:#111;color:#eee"><div id="stu"></div><div id="tab"></div><div id="card"></div>
<script>
var DB={student_tests:[],student_test_dates:[]},ID=0,MISSING=false;
function Q(t){var f=[],op='select',pay=null,ord=null,inn=null;var q={select:function(){return q},insert:function(r){op='insert';pay=r;return q},update:function(p){op='update';pay=p;return q},delete:function(){op='delete';return q},
 eq:function(k,v){f.push(function(r){return String(r[k])===String(v)});return q},in:function(k,a){f.push(function(r){return a.indexOf(r[k])>-1});return q},order:function(k){ord=k;return q},limit:function(){return q},maybeSingle:function(){q._single=1;return q},
 then:function(res,rej){try{if(MISSING&&t==='student_tests')return Promise.resolve({error:{message:'relation "student_tests" does not exist'}}).then(res,rej);
  var rows=DB[t],m=function(r){return f.every(function(x){return x(r)})};var out;
  if(op==='insert'){pay.forEach(function(r){r.id='id'+(++ID);rows.push(r)});out={data:pay}}
  else if(op==='update'){rows.filter(m).forEach(function(r){Object.assign(r,pay)});out={data:null}}
  else if(op==='delete'){DB[t]=rows.filter(function(r){return !m(r)});out={data:null}}
  else{var d=rows.filter(m).slice();if(ord)d.sort(function(a,b){return String(a[ord]).localeCompare(String(b[ord]))});out={data:q._single?(d[0]||null):d}}
  return Promise.resolve(out).then(res,rej)}catch(e){return Promise.reject(e)}}};return q}
window.sb={from:Q};window.TOASTS=[];window.showToast=function(m){TOASTS.push(m)};window.confirm=function(){return true};
</script><script src="/dsq-tests.js"></script>`);
process.on('exit', () => { try { fs.unlinkSync(tmp); } catch (e) { } });
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8771/_dtpage.html'); let bad = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
  await p.evaluate(() => { DSQTests.init({ sb: window.sb, instr: { id: 'i1', full_name: 'Dawood Khan' }, toast: window.showToast }); DSQTests.renderStudent('stu', { name: 'Ben Keenan', profId: 'p1', accId: 'a1', phone: '07760109521' }); });
  await p.waitForSelector('#stu button.btn-p'); ok(/No test booked yet/.test(await p.textContent('#stu')), 'a student with no tests says so');
  await p.click('#stu button.btn-p'); await p.waitForSelector('#stu-date');
  const d = new Date(Date.now() + 5 * 864e5), iso = d.toISOString().slice(0, 10);
  await p.fill('#stu-date', iso); await p.fill('#stu-time', '09:40'); await p.selectOption('#stu-centre', 'Sale'); await p.fill('#stu-ref', 'ABC123');
  await p.waitForFunction(() => /DVSA pass rate/.test(document.getElementById('stu-info').textContent), null, { timeout: 4000 }).catch(() => {}); ok(/Sale: DVSA pass rate \d/.test(await p.textContent('#stu-info')), 'choosing a Greater Manchester centre shows its real DVSA pass rate');
  await p.click('#stu-form button.btn-p'); await p.waitForFunction(() => /Sale/.test(document.getElementById('stu').textContent) && /09:40/.test(document.getElementById('stu').textContent));
  const t = await p.evaluate(() => DB.student_tests[0]);
  ok(t.instructor_id === 'i1' && t.student_account_id === 'a1' && t.test_time === '09:40' && t.centre === 'Sale' && t.booking_ref === 'ABC123' && t.status === 'booked' && t.test_type === 'practical', 'saved with instructor, student, date, time, centre and reference');
  ok((await p.evaluate(() => DB.student_test_dates[0])).practical_test_date === iso, 'the older test-date row (used by the countdown cards and the installed app) is kept in step');
  ok(/in 5 days/.test(await p.textContent('#stu')), 'countdown shows "in 5 days"');
  ok(/wa\.me\/447760109521/.test(await p.getAttribute('#stu a[href*="wa.me"]', 'href')) && decodeURIComponent(await p.getAttribute('#stu a[href*="wa.me"]', 'href')).includes('09:40'), 'Send reminder opens WhatsApp to the student with the time in it');
  await p.evaluate(() => DSQTests.renderTab('tab')); await p.waitForFunction(() => /Ben Keenan/.test(document.getElementById('tab').textContent));
  ok(/Upcoming/.test(await p.textContent('#tab')) && /Sale/.test(await p.textContent('#tab')), 'the all-tests list shows the test');
  await p.evaluate(() => DSQTests.renderStudent('stu', { name: 'Ben Keenan', profId: 'p1', accId: 'a1', phone: '07760109521' })); await p.waitForSelector('#stu button:has-text("Record result")'); await p.click('#stu button:has-text("Record result")'); await p.waitForSelector('#stu-res');
  await p.selectOption('#stu-res', 'failed'); await p.fill('#stu-minor', '9'); await p.check('#stu-ser input[value="Junctions: observation"]'); await p.check('#stu-act'); await p.fill('#stu-rnotes', 'Work on roundabout observation'); await p.click('#stu-rform button.btn-p');
  await p.waitForFunction(() => DB.student_tests[0].status === 'failed');
  const r = await p.evaluate(() => DB.student_tests[0]);
  ok(r.minor_faults === 9 && r.serious_faults.join() === 'Junctions: observation' && r.examiner_action === true && /roundabout/.test(r.result_notes), 'result saved with faults, examiner action and write-up');
  ok((await p.evaluate(() => DB.student_test_dates[0])).practical_test_date === null, 'once taken, it no longer counts as an upcoming date');
  await p.evaluate(() => DSQTests.renderTab('tab')); await p.waitForFunction(() => /Practical pass rate/.test(document.getElementById('tab').textContent)); ok(/0%/.test(await p.textContent('#tab')), 'pass-rate stats update (0% after one fail)');
  await p.evaluate(() => { DB.student_tests.push({ id: 'x9', student_account_id: 'a1', student_name: 'Ben Keenan', test_type: 'theory', test_date: new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 10), test_time: '14:00', centre: 'Bolton', status: 'booked' }); DSQTests.renderStudentCard('card', window.sb, 'a1'); });
  await p.waitForFunction(() => /Theory test/.test(document.getElementById('card').textContent)); ok(/2/.test(await p.textContent('#card')) && /Bolton/.test(await p.textContent('#card')) && /14:00/.test(await p.textContent('#card')), 'the student sees the upcoming test with countdown, time and centre');
  await p.evaluate(() => { MISSING = true; DSQTests.renderStudent('stu', { name: 'Ben Keenan', accId: 'a1' }); }); await p.waitForFunction(() => /migrations\/20261205_student_tests/.test(document.getElementById('stu').textContent)); ok(true, 'a missing table shows the set-up notice, not an error');
  ok(!errs.length, 'no page errors ' + errs.join()); await b.close(); process.exit(bad ? 1 : 0);
})();
