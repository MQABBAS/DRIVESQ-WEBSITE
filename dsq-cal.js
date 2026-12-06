/* DriveSQ calendar export: puts lessons and driving tests into the phone's own calendar (Apple, Google, Outlook) with a .ics file.
   This is a one-way export (the file is a snapshot): changes made later in DriveSQ need a new export. */
(function () {
  'use strict';
  var TZ = 'Europe/London';
  function offsetMin(utc) {
    var p = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(utc);
    var g = function (t) { return Number(p.filter(function (x) { return x.type === t; })[0].value); };
    return Math.round((Date.UTC(g('year'), g('month') - 1, g('day'), g('hour') % 24, g('minute'), g('second')) - utc.getTime()) / 60000);
  }
  /* "2026-12-10" + "09:40" (UK time) -> a real Date */
  function londonToUtc(d, t) {
    var a = d.split('-').map(Number), b = String(t || '09:00').split(':').map(Number), guess = new Date(Date.UTC(a[0], a[1] - 1, a[2], b[0] || 0, b[1] || 0));
    var u = new Date(guess.getTime() - offsetMin(guess) * 60000); return new Date(guess.getTime() - offsetMin(u) * 60000);
  }
  var stamp = function (d) { return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); };
  function fold(line) { var out = [], b = line; while (b.length > 74) { out.push(b.slice(0, 74)); b = ' ' + b.slice(74); } out.push(b); return out.join('\r\n'); }
  /* events: [{uid, date:'YYYY-MM-DD', time:'HH:MM', minutes, summary, location, description, alarmMin}] */
  function build(events) {
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//DriveSQ//Portal//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:DriveSQ'];
    events.forEach(function (e) {
      if (!e || !e.date) return;
      var s = londonToUtc(e.date, e.time), en = new Date(s.getTime() + (e.minutes || 60) * 60000);
      L.push('BEGIN:VEVENT', 'UID:' + (e.uid || (e.date + e.time + e.summary).replace(/\W/g, '')) + '@drivesq.co.uk', 'DTSTAMP:' + stamp(new Date()), 'DTSTART:' + stamp(s), 'DTEND:' + stamp(en), fold('SUMMARY:' + esc(e.summary)));
      if (e.location) L.push(fold('LOCATION:' + esc(e.location)));
      if (e.description) L.push(fold('DESCRIPTION:' + esc(e.description)));
      L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(e.summary), 'TRIGGER:-PT' + (e.alarmMin || 60) + 'M', 'END:VALARM', 'END:VEVENT');
    });
    L.push('END:VCALENDAR'); return L.join('\r\n') + '\r\n';
  }
  function testEvent(t) {
    var theory = t.test_type === 'theory';
    return { uid: 'test-' + t.id, date: t.test_date, time: t.test_time || '09:00', minutes: theory ? 90 : 60, summary: (theory ? 'Theory test' : 'Driving test') + (t.student_name ? ': ' + t.student_name : ''), location: t.centre ? t.centre + ' test centre' : '', description: (t.booking_ref ? 'Booking reference ' + t.booking_ref + '. ' : '') + 'Arrive 10 minutes early. Bring your photocard licence' + (theory ? '.' : ' and theory pass certificate.'), alarmMin: 120 };
  }
  function lessonEvent(l) {
    var mins = Math.round((+l.duration_hours || 1) * 60);
    return { uid: 'lesson-' + l.id, date: l.lesson_date, time: String(l.start_time || '09:00').slice(0, 5), minutes: mins, summary: 'Driving lesson' + (l.student_name ? ': ' + l.student_name : ''), location: l.pickup_address || '', description: l.lesson_type ? String(l.lesson_type) : '', alarmMin: 60 };
  }
  function save(name, text) {
    var blob = new Blob([text], { type: 'text/calendar;charset=utf-8' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function today() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  /* instructor: the next 60 days of lessons plus booked tests */
  function downloadInstructor(sb, instr, toast) {
    var t0 = today(), end = new Date(Date.now() + 60 * 864e5), t1 = end.getFullYear() + '-' + String(end.getMonth() + 1).padStart(2, '0') + '-' + String(end.getDate()).padStart(2, '0');
    Promise.all([sb.from('lessons').select('id,student_name,lesson_date,start_time,duration_hours,pickup_address,lesson_type').eq('instructor_id', instr.id).gte('lesson_date', t0).lte('lesson_date', t1).limit(2000),
      sb.from('student_tests').select('*').eq('instructor_id', instr.id).eq('status', 'booked').gte('test_date', t0).limit(500)]).then(function (a) {
      var ev = ((a[0] && a[0].data) || []).map(lessonEvent).concat(((a[1] && a[1].data) || []).map(testEvent));
      if (!ev.length) { (toast || window.showToast || function () { })('Nothing in the next 60 days to export.', 'warn'); return; }
      save('drivesq-calendar.ics', build(ev)); (toast || window.showToast || function () { })('Calendar file saved: open it to add ' + ev.length + ' events to your phone calendar ✓', 'success');
    });
  }
  function downloadTest(t) { if (t) save('driving-test.ics', build([testEvent(t)])); }
  window.DSQCal = { build: build, londonToUtc: londonToUtc, testEvent: testEvent, lessonEvent: lessonEvent, downloadInstructor: downloadInstructor, downloadTest: downloadTest };
})();
