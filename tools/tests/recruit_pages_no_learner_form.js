// Instructor-recruitment pages must never carry the learner booking form (applicants were being assigned to instructors as students).
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..');
const RE = /^(join-driving-instructor|become-(a-)?driving-instructor|driving-instructor-(jobs|training)|driving-school-franchise|independent-vs-franchise|adi-vs-pdi)/;
let bad = 0, n = 0;
for (const f of fs.readdirSync(root).filter((x) => x.endsWith('.html') && RE.test(x))) {
  const t = fs.readFileSync(path.join(root, f), 'utf8'); n++;
  if (/dsqInlineBookForm|DRIVESQ-INLINE-BOOKING-V1/.test(t)) { console.log('FAIL learner form on recruitment page:', f); bad++; }
  if (!/dsqJoinMount|joinForm|adi_enquiry/.test(t)) { console.log('FAIL no join form on', f); bad++; }
}
const bc = fs.readFileSync(path.join(root, 'booking-capture.js'), 'utf8');
if (!/RECRUIT/.test(bc)) { console.log('FAIL booking-capture has no recruitment guard'); bad++; }
const jf = fs.readFileSync(path.join(root, 'dsq-join-form.js'), 'utf8');
if (/waiting_list/.test(jf) || !/adi_enquiry/.test(jf)) { console.log('FAIL join form must post adi_enquiry, not waiting_list'); bad++; }
console.log(n + ' recruitment pages checked');
if (bad) process.exit(1); console.log('PASS');
