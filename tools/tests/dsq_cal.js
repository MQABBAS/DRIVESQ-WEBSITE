// Calendar export (dsq-cal.js): builds a valid .ics with UK times and alarms. Needs the local server on :8771.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8771/academy.html'); await p.addScriptTag({ url: '/dsq-cal.js' }); let bad = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
  const r = await p.evaluate(() => {
    const t = { id: 'x1', test_type: 'practical', test_date: '2026-12-10', test_time: '09:40', centre: 'Sale', student_name: 'Ben Keenan', booking_ref: 'ABC123' };
    const s = { id: 'x2', test_type: 'practical', test_date: '2026-06-10', test_time: '09:40', centre: 'Sale' };
    const l = { id: 'l1', lesson_date: '2026-12-11', start_time: '14:00:00', duration_hours: 2, student_name: 'Alex; Taylor', pickup_address: '14 Oak St, Sale', lesson_type: 'Manual' };
    return { win: DSQCal.build([DSQCal.testEvent(t)]), sum: DSQCal.build([DSQCal.testEvent(s)]), les: DSQCal.build([DSQCal.lessonEvent(l)]), none: DSQCal.build([{}]) };
  });
  ok(/BEGIN:VCALENDAR/.test(r.win) && /END:VCALENDAR/.test(r.win) && /BEGIN:VEVENT/.test(r.win), 'a calendar file is produced');
  ok(/DTSTART:20261210T094000Z/.test(r.win) && /DTEND:20261210T104000Z/.test(r.win), 'winter: a 09:40 UK test is 09:40 UTC, one hour long');
  ok(/DTSTART:20260610T084000Z/.test(r.sum), 'summer: a 09:40 UK test is 08:40 UTC (British Summer Time handled)');
  ok(/SUMMARY:Driving test: Ben Keenan/.test(r.win) && /LOCATION:Sale test centre/.test(r.win) && /Booking reference ABC123/.test(r.win), 'title, centre and booking reference are in it');
  ok(/TRIGGER:-PT120M/.test(r.win), 'a test has a 2-hour alarm');
  ok(/DTSTART:20261211T140000Z/.test(r.les) && /DTEND:20261211T160000Z/.test(r.les) && /SUMMARY:Driving lesson: Alex\; Taylor/.test(r.les) && /LOCATION:14 Oak St\\, Sale/.test(r.les), 'a lesson: start, 2-hour length, escaped punctuation, pick-up address');
  ok(!/BEGIN:VEVENT/.test(r.none), 'an empty event is skipped');
  ok(r.win.split('\r\n').every(x => x.length <= 75), 'lines are within the 75-character limit');
  ok(!errs.length, 'no page errors ' + errs.join()); await b.close(); process.exit(bad ? 1 : 0);
})();
