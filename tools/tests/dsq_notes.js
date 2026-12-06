// After-lesson notes + reflective log + syllabus readiness (dsq-notes.js, dsq-syllabus.js) with an in-memory fake Supabase. Needs the local server on :8771.
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..', '..'), tmp = path.join(root, '_dnpage.html');
fs.writeFileSync(tmp, `<!doctype html><meta charset=utf-8><body style="background:#111;color:#eee"><div id="stu"></div><div id="sv"></div>
<script>
var DB={lesson_notes:[],reflective_logs:[]},ID=0;
function Q(t){var f=[],op='select',pay=null,ord=null;var q={select:function(){return q},insert:function(r){op='insert';pay=r;return q},delete:function(){op='delete';return q},
 eq:function(k,v){f.push(function(r){return String(r[k])===String(v)});return q},order:function(k){ord=k;return q},limit:function(){return q},
 then:function(res,rej){var rows=DB[t],m=function(r){return f.every(function(x){return x(r)})},out;
  if(op==='insert'){pay.forEach(function(r){r.id='n'+(++ID);rows.push(r)});out={data:pay}}else if(op==='delete'){DB[t]=rows.filter(function(r){return !m(r)});out={data:null}}
  else{var d=rows.filter(m).slice();if(ord)d.sort(function(a,b){return String(b[ord]).localeCompare(String(a[ord]))});out={data:d}}return Promise.resolve(out).then(res,rej)}};return q}
window.sb={from:Q};window.TOASTS=[];window.showToast=function(m){TOASTS.push(m)};window.confirm=function(){return true};
</script><script src="/dsq-syllabus.js"></script><script src="/dsq-notes.js"></script>`);
process.on('exit', () => { try { fs.unlinkSync(tmp); } catch (e) { } });
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8771/_dnpage.html'); let bad = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
  const S = await p.evaluate(() => { const s = DSQ_SYLLABUS; return { n: s.all().length, r: s.readiness({ 'Cockpit drill': 3, Roundabouts: 3 }), none: s.readiness({}).pct, full: s.readiness(Object.fromEntries(s.all().map(t => [t, 3]))) }; });
  ok(S.n >= 40 && S.none === 0 && S.full.pct === 100 && S.full.label === 'Test ready' && S.r.independent === 2, 'syllabus has ' + S.n + ' topics and a readiness score (0% none, 100% all independent)');
  await p.evaluate(() => { DSQNotes.init({ sb: window.sb, instr: { id: 'i1' }, toast: window.showToast }); DSQNotes.renderStudent('stu', { name: 'Ben Keenan', accId: 'a1', profId: 'p1', phone: '07760109521' }); });
  await p.waitForSelector('#stu-pick'); ok(/No notes yet/.test(await p.textContent('#stu')), 'no notes yet');
  await p.selectOption('#stu-pick', 'Roundabouts'); await p.selectOption('#stu-pick', 'Hill starts'); await p.click('#stu-rate button:nth-child(4)');
  await p.fill('#stu-note', 'Good observation, hesitated on the exit.'); await p.fill('#stu-next', 'Lane choice at roundabouts'); await p.click('button:has-text("Save note")');
  await p.waitForFunction(() => DB.lesson_notes.length === 1); const n = await p.evaluate(() => DB.lesson_notes[0]);
  ok(n.student_account_id === 'a1' && n.topics.join() === 'Roundabouts,Hill starts' && n.instructor_rating === 4 && n.shared === true && /exit/.test(n.note) && n.next_focus === 'Lane choice at roundabouts', 'note saved with topics, rating, text, next focus, shared');
  await p.waitForFunction(() => /Lane choice/.test(document.getElementById('stu').textContent)); ok(/wa\.me\/447760109521/.test(await p.getAttribute('#stu a[href*="wa.me"]', 'href')), 'WhatsApp summary link to the student');
  await p.evaluate(() => DSQNotes.renderStudentView('sv', window.sb, { id: 'a1' })); await p.waitForSelector('#sv summary');
  ok(/Lesson notes from your instructor/.test(await p.textContent('#sv')) && /Lane choice/.test(await p.textContent('#sv')), 'the student sees the shared note');
  await p.click('#sv button:has-text("Save my reflection")'); ok(await p.evaluate(() => DB.reflective_logs.length === 0), 'a reflection needs a face tapped first');
  await p.click('#sv [id^=rfc-] button:nth-child(1)'); await p.fill('[id^=rfw-]', 'I stayed calm'); await p.fill('[id^=rfi-]', 'Exits'); await p.click('#sv button:has-text("Save my reflection")');
  await p.waitForFunction(() => DB.reflective_logs.length === 1); const r = await p.evaluate(() => DB.reflective_logs[0]);
  ok(r.confidence === 1 && r.went_well === 'I stayed calm' && r.lesson_note_id === n.id, 'reflection saved against the lesson note');
  await p.evaluate(() => DSQNotes.renderStudent('stu', { name: 'Ben Keenan', accId: 'a1', profId: 'p1', phone: '07760109521' })); await p.waitForFunction(() => /Student reflection/.test(document.getElementById('stu').textContent));
  ok(/overconfident|underselling/.test(await p.textContent('#stu')), 'the instructor sees the gap flag when ratings differ by 2+ (student 1 vs instructor 4: underselling)');
  await p.evaluate(() => { DB.lesson_notes[0].shared = false; DSQNotes.renderStudentView('sv', window.sb, { id: 'a1' }); }); await p.waitForTimeout(300); ok(await p.evaluate(() => document.getElementById('sv').innerHTML === ''), 'a private note is not shown to the student');
  ok(!errs.length, 'no page errors ' + errs.join()); await b.close(); process.exit(bad ? 1 : 0);
})();
