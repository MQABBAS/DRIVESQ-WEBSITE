// Business books (dsq-books.js) with an in-memory fake Supabase. Needs the local server on :8771.
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..', '..'), tmp = path.join(root, '_dbpage.html');
fs.writeFileSync(tmp, `<!doctype html><meta charset=utf-8><body style="background:#111;color:#eee"><div id="b"></div>
<script>
var Y=(new Date().getMonth()>3||(new Date().getMonth()===3&&new Date().getDate()>=6))?new Date().getFullYear():new Date().getFullYear()-1;
var DB={instructor_books:[],lessons:[{id:'l1',instructor_id:'i1',student_name:'Ben',lesson_date:Y+'-06-01',payment_received:35},{id:'l2',instructor_id:'i1',student_name:'Amy',lesson_date:Y+'-06-02',payment_received:70}]},ID=0;
function Q(t){var f=[],op='select',pay=null;var q={select:function(){return q},insert:function(r){op='insert';pay=r;return q},delete:function(){op='delete';return q},
 eq:function(k,v){f.push(function(r){return String(r[k])===String(v)});return q},gte:function(k,v){f.push(function(r){return String(r[k])>=v});return q},lte:function(k,v){f.push(function(r){return String(r[k])<=v});return q},gt:function(k,v){f.push(function(r){return +r[k]>v});return q},order:function(){return q},limit:function(){return q},
 then:function(res,rej){var rows=DB[t],m=function(r){return f.every(function(x){return x(r)})},out;if(op==='insert'){pay.forEach(function(r){r.id='b'+(++ID);rows.push(r)});out={data:pay}}else if(op==='delete'){DB[t]=rows.filter(function(r){return !m(r)});out={data:null}}else out={data:rows.filter(m)};return Promise.resolve(out).then(res,rej)}};return q}
window.sb={from:Q};window.showToast=function(){};window.confirm=function(){return true};
</script><script src="/dsq-books.js"></script>`);
process.on('exit', () => { try { fs.unlinkSync(tmp); } catch (e) { } });
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8771/_dbpage.html'); let bad = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
  await p.evaluate(() => { DSQBooks.init({ sb: window.sb, instr: { id: 'i1' }, toast: window.showToast }); DSQBooks.render('b'); }); await p.waitForSelector('#bk-amt');
  ok(/£105\.00/.test(await p.textContent('#b')), 'income reads lesson payments from the calendar (£35 + £70)');
  await p.fill('#bk-amt', '60'); await p.selectOption('#bk-cat', 'Fuel'); await p.click('button:has-text("Add")'); await p.waitForFunction(() => DB.instructor_books.length === 1);
  await p.click('button:has-text("Mileage")'); await p.fill('#bk-miles', '12000'); await p.fill('#bk-desc', 'to test centre'); await p.click('button:has-text("Add")'); await p.waitForFunction(() => DB.instructor_books.length === 2);
  const t = await p.evaluate(() => DSQBooks.totals());
  ok(t.exp === 60 && t.income === 105 && t.profit === 45 && t.miles === 12000 && Math.abs(t.mileAllow - (4500 + 500)) < 0.001, 'totals: expenses £60, profit £45, 12,000 miles = £5,000 allowance (45p x 10,000 + 25p x 2,000)');
  await p.click('button:has-text("Extra income")'); await p.fill('#bk-amt', '0'); await p.click('button:has-text("Add")'); ok(await p.evaluate(() => DB.instructor_books.length === 2), 'a zero amount is refused');
  const dl = p.waitForEvent('download'); await p.click('button:has-text("Download CSV")'); const d = await dl; const txt = fs.readFileSync(await d.path(), 'utf8');
  ok(/Date,Type,Category/.test(txt) && /Lesson payment/.test(txt) && /Fuel/.test(txt) && /to test centre/.test(txt), 'CSV has lesson income, the expense and the mileage line');
  await p.evaluate(() => { DSQBooks.render('b'); }); await p.waitForSelector('summary:has-text("Receipts")');
  const html = await p.evaluate(() => { const l = { id: 'l1abc9', lesson_date: '2026-06-01', student_name: 'Ben <b>', payment_received: 35, duration_hours: 2, lesson_type: 'Manual' }; return DSQBooks.receiptHtml(l, 'Dana Khan'); });
  ok(/Receipt/.test(html) && /£35\.00/.test(html) && /Dana Khan/.test(html) && /2 hours/.test(html) && /DSQ-20260601-L1ABC9/.test(html), 'a receipt shows the amount, student, instructor, hours and a receipt number');
  ok(!/Ben <b>/.test(html) && /Ben &lt;b&gt;/.test(html), 'student names are escaped in the receipt');
  await p.click('summary:has-text("Receipts")'); const pop = p.waitForEvent('popup'); await p.click('button:has-text("Receipt")'); const w = await pop; await w.waitForLoadState();
  ok(/Amount paid/.test(await w.textContent('body')) && /£70\.00/.test(await w.textContent('body')) && /Amy/.test(await w.textContent('body')), 'tapping Receipt opens a printable receipt for that payment (newest first)');
  ok(!errs.length, 'no page errors ' + errs.join()); await b.close(); process.exit(bad ? 1 : 0);
})();
