/* Instructor portal: "ADI Part 3 & Knowledge" hub. Facts about the test, marking, the trainee licence, fees and deadlines come from GOV.UK and the DVSA report form (checked 25 Nov 2026, the same figures used on the DriveSQ website guides).
   Teaching advice is labelled as DriveSQ guidance. Ticks, practice scores and dates are saved on the instructor's own device. */
(function () {
  'use strict';
  var CHECKED = '25 November 2026', WA = 'https://wa.me/447352932003?text=' + encodeURIComponent('Hi DriveSQ, I would like to ask about ADI Part 3 training.');
  var G = 'https://www.gov.uk/';
  var COMP = [
    ['Lesson planning', 12, ["Identified the pupil's learning goals and needs", "Agreed a lesson structure that suited the pupil's experience and ability", 'Chose suitable practice areas', "Adapted the lesson plan, when appropriate, to help the pupil work towards their goals"]],
    ['Risk management', 15, ['Made sure the pupil fully understood how responsibility for risk would be shared', 'Gave clear directions and instructions in good time', "Showed awareness of the surroundings and the pupil's actions", 'Intervened verbally or physically in a timely and appropriate way', 'Gave enough feedback to help the pupil understand any potential safety-critical incident']],
    ['Teaching and learning strategies', 24, ["Used a teaching and learning style that suited the pupil's learning style and current ability", 'Encouraged the pupil to analyse problems and take responsibility for their learning', 'Used opportunities and examples to clarify learning outcomes', 'Gave comprehensive, appropriate and accurate technical information', 'Gave the pupil appropriate and timely feedback during the session', "Followed up and answered the pupil's queries", 'Kept an appropriate, non-discriminatory manner throughout', 'At the end, encouraged the pupil to reflect on their own performance']]
  ];
  var CENTRES = [['Rochdale', 30.9], ['Bolton', 28.1, 139], ['West Didsbury', 26.0, 231], ['Atherton', 18.0], ['Bredbury', 20.0], ['Bury', 20.0], ['Cheetham Hill', 14.9], ['Sale', 15.6]];
  var GB = [['2018-19', 37.1], ['2019-20', 35.1], ['2020-21', 38.5], ['2021-22', 35.3], ['2022-23', 36.3], ['2023-24', 34.2], ['2024-25', 28.9], ['2025-26', 27.8]];
  var CHECK = [
    ['The week before', ['Pupil booked, and they know the date, time and where to meet', 'Pupil checked: they are not an ADI and not preparing for the Part 3', 'Pupil can drive for about 40 minutes without frequently stopping (if a partly trained learner)', 'Two full 45-minute practice lessons done and scored with an observer', 'Risk management scored above 7 out of 15 in every practice lesson', 'Car checked against the GOV.UK car rules for the Part 3', 'Insurance checked: the form includes a declaration that the car is covered by a valid insurance policy for the test', 'Journey to the test centre planned, with extra time']],
    ['What to bring', ['Your pupil', 'A suitable car', 'Your trainee instructor licence (or your UK driving licence or passport if you do not have one)', "Your pupil's licence or photocard details, if they are a learner or licence holder"]],
    ['Before you start the lesson', ['Meet your pupil and put them at ease', 'Know your plan to open: goals and risk, in no more than 3 minutes', 'Plan how you will agree who is responsible for what', 'Know how you will give feedback and when you could stop safely', 'Plan the last 3 minutes: the pupil reflecting on their own performance']],
    ['During the lesson', ['Keep to about 45 minutes in total, with the pupil driving for about 40', 'Do not spend the whole lesson on one manoeuvre', "Stay aware of the surroundings and the pupil's actions", 'Intervene early and clearly if you need to', 'Ask questions that make the pupil think, and answer theirs']],
    ['After the test', ['Check your email for your grade and the completed report', 'Read the report: total, risk management score, any area scored 0 or 1', "Read the examiner's feedback and any advice to seek further development", 'If you passed: apply for your first ADI badge within 12 months', 'If you failed: plan your next attempt, keeping the 2-year Part 1 window in mind']]
  ];
  var KNOW = [
    ['Client-centred learning', '<p>The pupil decides what the lesson is for and takes responsibility for their own learning. You guide, question and support. The opposite is arriving with a fixed route and set of topics and delivering them whatever the pupil says.</p><p>Build the plan out of a short conversation: where are they now, what do they want from today, and who is responsible for what.</p>', 'Open your next lesson with "What would you like to get out of today?" and shape the plan from the answer.'],
    ['Questioning toolkit', '<ul><li><strong>Open questions</strong> start the pupil thinking: "What did you notice before you moved out?"</li><li><strong>Closed questions</strong> check a fact: "Was the road clear?" Use them sparingly.</li><li><strong>Probing questions</strong> go deeper: "What made you choose that gap?"</li><li><strong>Scaling questions</strong> measure confidence: "On a scale of 1 to 10, how confident were you on that junction?"</li></ul><p>Give the pupil time to answer. Silence is not a gap you have to fill.</p>', 'Swap "Do you understand?" for "How would you explain what you just did?" for a whole lesson.'],
    ['Feedback that helps', '<ul><li>Ask for the pupil\'s view first.</li><li>Be specific: "You checked your mirror and signalled in good time, then moved a little late" beats "good".</li><li>Give one thing to keep and one thing to change.</li><li>Link it back to the goal you agreed at the start.</li></ul>', 'After each task, ask "What went well and what would you change?" before you say anything.'],
    ['Fault identification, analysis and remedy', '<p>A simple three-step way to handle a driving fault:</p><ol><li><strong>Identify</strong>: what happened? (Let the pupil describe it first.)</li><li><strong>Analyse</strong>: why did it happen? Look for the cause, not just the symptom.</li><li><strong>Remedy</strong>: what will you both do differently? Choose the next practice task to match.</li></ol>', 'Write the cause, not the symptom, in your lesson notes after each fault.'],
    ['Risk management and shared responsibility', '<p>Risk management is a whole category on the Part 3 form, with its own automatic-fail rule (a score of 7 or less out of 15).</p><ul><li>Agree early, in the pupil\'s own words, how responsibility for risk is shared.</li><li>Give directions clearly and in good time.</li><li>Stay aware of the surroundings and what the pupil is about to do.</li><li>Intervene early and clearly, verbally or physically. Late intervention is a risk in itself.</li><li>After any safety-critical moment, give enough feedback for the pupil to understand what happened.</li></ul>', 'Practise saying the risk conversation aloud in under a minute without sounding like a list of rules.'],
    ['Structuring a lesson', '<p>A reliable shape: <strong>goal</strong>, <strong>brief</strong>, <strong>practise</strong>, <strong>feedback</strong>, <strong>review</strong>. Treat the plan as a starting point: if the task is too easy, step it up; if the pupil struggles, break the skill into parts and try again. Noticing and responding matters more than sticking to the plan.</p><p>You cannot spend the whole test lesson teaching one manoeuvre, although a short recap is allowed.</p>', 'Plan two backup tasks for every lesson: one easier, one harder.'],
    ['Teaching a manoeuvre', '<ol><li>Explain what the manoeuvre is for and what a good result looks like.</li><li>Demonstrate it, talking through your decisions.</li><li>Let the pupil try with support, then with less.</li><li>Review: what worked, what to change, what to practise next.</li></ol><p>Reference points can help, but different cars and pupils need different ones. Help the pupil find reference points that work for them.</p>', 'Ask the pupil to talk you through the manoeuvre before they try it.'],
    ['Adapting to different pupils', '<ul><li><strong>Partly trained learner</strong>: short focused practice, clear demonstration, questions that make them explain the sequence back.</li><li><strong>Fully trained learner</strong>: independent driving, let them navigate, question their decisions afterwards.</li><li><strong>Full licence holder</strong>: ask what worries them, set a small challenge, compare their self-rating with yours.</li><li>Keep a non-discriminatory manner with everyone: it is one of the 17 areas.</li></ul>', 'Before each lesson, write one sentence on how this pupil learns best.'],
    ['Reflective practice', '<p>The best instructors get better by reviewing their own lessons. After every lesson, score yourself on the 17 areas (use the scorer in this guide), note one strength and one gap, and choose what to practise next. Ask an observer to score some lessons too, because your own view and an observer\'s often differ.</p>', 'Keep the practice log in this guide and look at your trend every week.']
  ];
  var GLOSS = [['ADI', 'Approved Driving Instructor: a fully qualified, registered instructor (green badge).'], ['PDI', 'Potential Driving Instructor: a trainee instructor on a trainee licence (pink badge).'], ['ADI Part 1', 'The theory test, including hazard perception.'], ['ADI Part 2', 'The test of driving ability.'], ['ADI Part 3', 'The test of instructional ability: a lesson of about 45 minutes with your pupil, marked on 17 areas.'], ['DVSA', 'Driver and Vehicle Standards Agency, who run the tests and the register.'], ['PRN', 'Personal reference number: your DVSA reference, recorded on the report form.'], ['ORDIT', 'Official Register of Driving Instructor Training: a trainer registration the DVSA form asks about.'], ['FLH', 'Full licence holder: one of the pupil types on the report form.'], ['ADI 21T / ADI 21S', 'Forms used with the trainee licence: 21T records your training hours, 21S is the supervision record for option 1.'], ['Standards Check', 'A separate assessment for qualified ADIs, taken after you qualify.'], ['Client-centred learning', 'Teaching where the pupil shapes the goals and takes responsibility for their learning.']];
  var FAQ = [
    ['How is the ADI Part 3 scored?', 'The examiner scores 17 areas from 0 to 3, so the maximum is 51. 0 to 30 is a fail, 31 to 42 is Grade B and 43 to 51 is Grade A. A score of 7 or less on risk management is an automatic fail, whatever your total.'],
    ['How long is the test and how long does the pupil drive?', 'About 45 minutes, with the pupil driving for about 40. You have no more than 3 minutes at the start for goals and risk, and the pupil has no more than 3 minutes at the end to reflect.'],
    ['Who can I bring as a pupil?', 'A partly trained learner, a fully trained learner or a full licence holder. They cannot be an ADI or someone preparing for the ADI Part 3. A partly trained learner should be able to drive for 40 minutes without frequently stopping.'],
    ['Can I teach one manoeuvre for the whole lesson?', 'No. GOV.UK says you cannot spend the whole lesson teaching a manoeuvre, although a short recap is allowed.'],
    ['What happens if I fail three times?', 'You must stop giving paid lessons immediately, your trainee licence becomes invalid, you must retake and pass Part 1 and Part 2 again, and you must wait 2 years from your original Part 1 pass before you can retake Part 1.'],
    ['How long does a trainee licence last and what does it cost?', 'Six months, and £140 (checked on GOV.UK on ' + CHECKED + ').'],
    ['When do I get my result?', 'You get your grade and the completed report by email at the end of the test.'],
    ['What if I bring the wrong things?', 'The test can be cancelled and you do not get a refund.']
  ];

  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var E = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function key() { var id = 'x'; try { id = (instr && instr.id) || 'x'; } catch (e) { } return 'dsq_adi_v1_' + id; }
  function load() { try { var v = JSON.parse(localStorage.getItem(key()) || 'null'); if (v) return v; } catch (e) { } return { checks: {}, know: {}, log: [], draft: {}, p1: '', lic: '' }; }
  function save(s) { try { localStorage.setItem(key(), JSON.stringify(s)); } catch (e) { } }
  var S = null, openId = null;

  /* ---------- sections ---------- */
  function sec(id, icon, title, sub, body, open) { return '<details class="ah-sec" id="ah-' + id + '"' + (open ? ' open' : '') + '><summary><span class="ah-ico"><i class="bi ' + icon + '"></i></span><b>' + title + '<small>' + sub + '</small></b><i class="bi bi-chevron-down chev"></i></summary><div class="ah-body">' + body + '</div></details>'; }
  function src(label, path) { return '<a class="ln" href="' + G + path + '" target="_blank" rel="noopener"><i class="bi bi-box-arrow-up-right"></i>' + label + '</a>'; }

  function roadmap() {
    return '<p>To become an ADI you pass three qualifying tests in order, then register. If you want to teach for money while you train for Part 3, you can apply for a trainee licence (the pink badge) after Part 2.</p>' +
      '<div class="ah-steps"><div class="ah-step"><span class="n">1</span><div><b>ADI Part 1: theory</b>Multiple-choice questions and hazard perception. Your pass is valid for 2 years, and your Part 3 attempts must fall within that window.</div></div>' +
      '<div class="ah-step"><span class="n">2</span><div><b>ADI Part 2: driving ability</b>A test of your own driving to a high standard. Passing it lets you apply for a trainee licence.</div></div>' +
      '<div class="ah-step"><span class="n">3</span><div><b>ADI Part 3: instructional ability</b>You teach a real pupil for about 45 minutes. An examiner scores 17 areas from 0 to 3.</div></div>' +
      '<div class="ah-step"><span class="n">4</span><div><b>Apply for your first ADI badge</b>You must apply within 12 months of passing Part 3, or you will have to pass all three qualifying tests again.</div></div></div>' +
      '<div class="ah-box warn"><b>Why Part 3 needs planning:</b> the third fail ends paid teaching on a trainee licence and takes you back to Part 1. Book when you are consistently above the pass mark, not when you hope to scrape through.</div>' +
      '<h4>Official guidance</h4><div class="ah-cta">' + src('ADI Part 3 test', 'adi-part-3-test') + src('Trainee licence rules', 'trainee-driving-instructor-licence-the-rules') + src('Fees', 'approved-driving-instructor-adi-fees') + '</div>';
  }
  function theTest() {
    return '<p>The ADI Part 3 lasts about 45 minutes and you are in control of most of it. This is the test as GOV.UK describes it:</p>' +
      '<div class="ah-clock"><div><em>0:00 to 3:00</em><span>You and the pupil agree goals and discuss how risk will be managed. No more than 3 minutes.</span></div><div><em>3:00 to about 43:00</em><span>The pupil drives while you teach, for about 40 minutes. You may stop safely at any time to give feedback.</span></div><div><em>Last minutes</em><span>You give the pupil time to reflect on their own performance. No more than 3 minutes.</span></div></div>' +
      '<h4>What you bring</h4><ul><li>A pupil: a partly trained learner, a fully trained learner or a full licence holder. Not an ADI and not someone preparing for the Part 3.</li><li>A suitable car (GOV.UK has separate car rules).</li><li>Your trainee licence, or your UK driving licence or passport if you do not have one.</li></ul>' +
      '<div class="ah-box warn">If you bring the wrong things, the test can be cancelled and you do not get a refund.</div>' +
      '<div class="ah-box tip"><b>The first three minutes matter most.</b> You are not delivering a lesson you prepared at home. You are having a short conversation, then building a plan from what the pupil says.</div>' +
      '<h4>Two rules to know in advance</h4><ul><li>You cannot spend the whole lesson teaching a manoeuvre. A short recap of one the pupil has met before is fine.</li><li>If you need to give feedback, you may stop safely. Stopping is not a fault. Doing it badly or dangerously is.</li></ul>' +
      '<h4>Afterwards</h4><p>You get your grade and the completed report by email at the end of the test. Read the report line by line: it is the most specific advice you will get.</p><div class="ah-cta">' + src('What happens during the test', 'adi-part-3-test/what-happens-during-test') + src('What to take', 'adi-part-3-test/what-to-take') + '</div>';
  }
  function marking() {
    var rows = COMP.map(function (c) { return '<tr><td>' + E(c[0]) + '</td><td>' + c[2].length + '</td><td>' + c[1] + '</td></tr>'; }).join('');
    return '<p>The examiner scores each of the 17 areas from 0 to 3, so the most you can score is 51.</p>' +
      '<table class="ah-tbl"><tr><th>Total score</th><th>Result</th></tr><tr><td>0 to 30</td><td>Fail: you will not join the ADI register</td></tr><tr><td>31 to 42</td><td>Grade B: you can join the register</td></tr><tr><td>43 to 51</td><td>Grade A: a high standard of instruction; you can join the register</td></tr></table>' +
      '<div class="ah-box warn"><b>Two ways to fail whatever your total:</b> scoring 7 or less out of 15 in risk management, or the examiner stopping the lesson because you put yourself or someone else in danger.</div>' +
      '<h4>What each score means</h4><table class="ah-tbl"><tr><th>0</th><td>No evidence</td></tr><tr><th>1</th><td>Demonstrated in a few elements</td></tr><tr><th>2</th><td>Demonstrated in most elements</td></tr><tr><th>3</th><td>Demonstrated in all elements</td></tr></table>' +
      '<h4>The three categories</h4><table class="ah-tbl"><tr><th>Category</th><th>Areas</th><th>Most you can score</th></tr>' + rows + '<tr><td><strong>Total</strong></td><td><strong>17</strong></td><td><strong>51</strong></td></tr></table>' +
      '<p>Put simply, you need to average a little under 2 out of 3 in every area to pass, and a little over 2.5 for a Grade A (our own planning maths, not official DVSA advice).</p>' +
      '<h4>The 17 areas</h4>' + COMP.map(function (c) { return '<p><strong>' + E(c[0]) + '</strong></p><ol>' + c[2].map(function (x) { return '<li>' + E(x) + '</li>'; }).join('') + '</ol>'; }).join('') +
      '<p style="font-size:.7rem;color:var(--txt3)">Wording is a short paraphrase of the DVSA ADI Part 3 report form (version dated September 2022). Check the current form on GOV.UK.</p>' +
      '<h4>How to read your own report in ten minutes</h4><ol><li>Check the total against the bands.</li><li>Check the risk management total: 7 or less out of 15 is a fail on its own.</li><li>List every area scored 0 or 1. Those are your gaps.</li><li>Group the gaps by category: a cluster is your training plan.</li><li>Read the examiner\'s feedback and any advice to seek further development.</li></ol>';
  }
  function scorer() {
    var h = '<p>Score a practice lesson the way the examiner would. Tap 0 to 3 for each area. Your total, grade and risk-management check update as you go. Save the lesson to build your own record.</p><div class="ah-score" id="ahScore">';
    var n = 0;
    COMP.forEach(function (c, ci) {
      h += '<div class="ah-cat"><span>' + E(c[0]) + '</span><span id="ahcat' + ci + '">0 / ' + c[1] + '</span></div>';
      c[2].forEach(function (t, i) { var id = ci + '_' + i; n++; h += '<div class="ah-row"><p>' + n + '. ' + E(t) + '</p><div class="ah-btns" data-id="' + id + '">' + [0, 1, 2, 3].map(function (v) { return '<button type="button" data-v="' + v + '" aria-label="Score ' + v + '">' + v + '</button>'; }).join('') + '</div></div>'; });
    });
    h += '</div><label style="display:flex;gap:9px;align-items:center;margin:12px 0 4px;font-size:.76rem;color:var(--txt)"><input type="checkbox" id="ahStop"> The lesson had to be stopped because of immediate danger</label>' +
      '<div class="ah-total" id="ahTotal"></div><div class="ah-in"><input id="ahNote" placeholder="Pupil and theme (optional)" maxlength="80" style="flex:1;min-width:160px"><button class="ah-b" type="button" id="ahSave"><i class="bi bi-save me-1"></i>Save this lesson</button><button class="ah-b ghost" type="button" id="ahClear">Clear</button></div>' +
      '<h4>Your practice log</h4><div id="ahLog"></div>';
    return h;
  }
  function calc() {
    var sc = S.draft || {}, tot = 0, cat = [0, 0, 0], low = [];
    COMP.forEach(function (c, ci) { c[2].forEach(function (t, i) { var v = parseInt(sc[ci + '_' + i], 10); if (v >= 0) { tot += v; cat[ci] += v; if (v <= 1 && sc[ci + '_' + i] !== undefined) low.push(t); } }); });
    var stop = !!S.stop, rmFail = cat[1] <= 7, answered = Object.keys(sc).length, grade = tot <= 30 || rmFail || stop ? 'Fail' : tot >= 43 ? 'Grade A' : 'Grade B';
    return { tot: tot, cat: cat, grade: grade, rmFail: rmFail, stop: stop, answered: answered, low: low };
  }
  function paintScore() {
    var r = calc(), box = $('#ahTotal'); if (!box) return;
    $$('#ahScore .ah-btns').forEach(function (b) { var v = (S.draft || {})[b.dataset.id]; $$('button', b).forEach(function (x) { x.classList.toggle('on', String(v) === x.dataset.v); }); });
    COMP.forEach(function (c, ci) { var e = $('#ahcat' + ci); if (e) e.textContent = r.cat[ci] + ' / ' + c[1]; });
    var col = r.grade === 'Fail' ? '#ef4444' : r.grade === 'Grade A' ? '#22c55e' : '#f59e0b', why = r.stop ? 'Lesson stopped for danger: automatic fail' : r.rmFail && r.answered >= 5 ? 'Risk management is 7 or less: automatic fail' : r.grade === 'Fail' ? (31 - r.tot > 0 ? (31 - r.tot) + ' more marks for Grade B' : '') : r.grade === 'Grade B' ? Math.max(0, 43 - r.tot) + ' more marks for Grade A' : 'Top band';
    box.innerHTML = '<div><div class="big">' + r.tot + '<span style="font-size:1rem;color:var(--txt3)"> / 51</span></div><div class="ah-meter"><i style="width:' + Math.round(r.tot / 51 * 100) + '%;background:' + col + '"></i></div></div><div class="ah-grade" style="color:' + col + '">' + (r.answered ? r.grade : 'Not started') + '<div style="font-weight:500;font-size:.66rem;color:var(--txt3)">' + (r.answered ? why : 'Score the areas above') + '</div></div>';
    paintLog();
  }
  function paintLog() {
    var el = $('#ahLog'); if (!el) return; var L = S.log || [];
    if (!L.length) { el.innerHTML = '<p style="font-size:.74rem;color:var(--txt3)">No lessons saved yet. Score a lesson and press Save.</p>'; return; }
    var last = L.slice(0, 10).reverse();
    el.innerHTML = '<div class="ah-bars" title="Your last lessons">' + last.map(function (l) { return '<i class="' + (l.grade === 'Fail' ? 'lo' : l.grade === 'Grade A' ? 'hi' : '') + '" style="height:' + Math.max(6, Math.round(l.tot / 51 * 100)) + '%" title="' + l.tot + '/51"></i>'; }).join('') + '</div><div class="ah-log">' + L.slice(0, 8).map(function (l, i) { return '<div><b>' + l.tot + '</b><span style="flex:1">' + E(l.grade) + ' · RM ' + l.rm + '/15 · ' + new Date(l.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + (l.note ? '<br><span style="color:var(--txt3)">' + E(l.note) + '</span>' : '') + '</span><button type="button" class="ah-b ghost" data-del="' + i + '" style="padding:4px 9px" aria-label="Delete">✕</button></div>'; }).join('') + '</div>';
  }
  function deadlines() {
    return '<p>Enter your dates to see the deadlines that apply. These use the rules on GOV.UK (checked ' + CHECKED + '): book your Part 3 attempts within 2 years of passing Part 1, a trainee licence lasts 6 months, and you must apply for your first badge within 12 months of passing Part 3.</p>' +
      '<div class="ah-in"><label style="font-size:.74rem;color:var(--txt)">Part 1 pass date<br><input type="date" id="ahP1"></label><label style="font-size:.74rem;color:var(--txt)">Trainee licence start (optional)<br><input type="date" id="ahLic"></label><label style="font-size:.74rem;color:var(--txt)">Part 3 pass date (optional)<br><input type="date" id="ahP3"></label></div><div id="ahDates"></div>' +
      '<div class="ah-box tip">Planning tip (our own, not a DVSA rule): write the date two years after your Part 1 pass and work backwards. Booking early just to have a go uses up an attempt.</div>';
  }
  function paintDates() {
    var out = $('#ahDates'); if (!out) return; var p1 = $('#ahP1').value, lic = $('#ahLic').value, p3 = $('#ahP3').value; S.p1 = p1; S.lic = lic; S.p3 = p3; save(S);
    var add = function (d, y, m) { var x = new Date(d + 'T12:00:00'); x.setFullYear(x.getFullYear() + y); x.setMonth(x.getMonth() + m); return x; }, f = function (d) { return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }); }, left = function (d) { var n = Math.ceil((d - new Date()) / 864e5); return n < 0 ? '<b style="color:#ef4444">passed ' + (-n) + ' days ago</b>' : n + ' days left'; };
    var h = '';
    if (p1) { var d1 = add(p1, 2, 0); h += '<div class="ah-step"><span class="n">1</span><div><b>Take your Part 3 attempts by ' + f(d1) + '</b>' + left(d1) + '. This is 2 years from your Part 1 pass; a third fail also means waiting 2 years from your original Part 1 pass before retaking Part 1.</div></div>'; }
    if (lic) { var d2 = add(lic, 0, 6); h += '<div class="ah-step"><span class="n">2</span><div><b>Your trainee licence runs to ' + f(d2) + '</b>' + left(d2) + '. If you chose the extra-training option, complete your 20 hours within 3 months (by ' + f(add(lic, 0, 3)) + ') and before you book the Part 3.</div></div>'; }
    if (p3) { var d3 = add(p3, 1, 0); h += '<div class="ah-step"><span class="n">3</span><div><b>Apply for your first ADI badge by ' + f(d3) + '</b>' + left(d3) + '. After that you would have to pass all three qualifying tests again.</div></div>'; }
    out.innerHTML = h ? '<div class="ah-steps">' + h + '</div>' : '<p style="font-size:.74rem;color:var(--txt3)">Enter at least your Part 1 pass date.</p>';
  }
  function licence() {
    return '<p>A trainee driving instructor licence (the pink badge) lets you give paid lessons while you work towards the ADI Part 3.</p>' +
      '<h4>Who can apply</h4><ul><li>You passed ADI Part 1 in the last 2 years.</li><li>You passed ADI Part 2.</li><li>You have had at least 40 hours of training from a qualified ADI, with at least 10 of those hours in a car (recorded on form ADI 21T).</li><li>You are eligible to take the ADI Part 3.</li></ul>' +
      '<table class="ah-tbl"><tr><th>Item</th><th>Detail</th></tr><tr><td>Fee</td><td>£140</td></tr><tr><td>Length</td><td>6 months</td></tr></table>' +
      '<h4>You must choose one option (you cannot change it later)</h4><table class="ah-tbl"><tr><th></th><th>Option 1: supervision</th><th>Option 2: extra training</th></tr><tr><td>What you do</td><td>Your sponsoring ADI supervises you for 20% of all the lessons you give</td><td>At least 20 hours of extra training</td></tr><tr><td>When</td><td>Throughout the licence</td><td>Within 3 months of getting the licence, and before you book the Part 3</td></tr><tr><td>Mix</td><td>n/a</td><td>At least 25% practical, in the car</td></tr><tr><td>Records</td><td>Hours record and a supervision record (ADI 21S) signed by you and the ADI</td><td>Record it on the instructor training declaration form and send it to the DVSA when done</td></tr><tr><td>If you fail Part 3</td><td>Normal retake rules</td><td>5 hours of extra training before you retake</td></tr></table>' +
      '<div class="ah-box warn"><b>Moving schools:</b> you must apply for a new trainee licence if you leave one driving school and join another.</div>' +
      '<h4>A sample six-month plan <span style="font-weight:400;color:var(--txt3)">(DriveSQ illustration, not a DVSA schedule)</span></h4><table class="ah-tbl"><tr><td>Month 1</td><td>Settle in with your sponsor or training programme; teach a small number of pupils; get watched early</td></tr><tr><td>Month 2</td><td>Practise opening conversations: goals and risk agreed in about three minutes</td></tr><tr><td>Month 3</td><td>Score yourself on all 17 areas after every lesson; find your weakest category</td></tr><tr><td>Month 4</td><td>Targeted training for that category; two full 45-minute practice lessons observed</td></tr><tr><td>Month 5</td><td>Book your Part 3 only if your observed scores are comfortably above the pass mark</td></tr><tr><td>Month 6</td><td>Take the test; if you need a retake, check the 2-year Part 1 clock and your licence</td></tr></table>' +
      '<div class="ah-cta">' + src('Trainee licence rules', 'trainee-driving-instructor-licence-the-rules') + src('Options when you apply', 'trainee-driving-instructor-licence-the-rules/options-when-you-apply-for-a-trainee-licence') + '</div>';
  }
  function lessonPlanning() {
    return '<p>The ADI Part 3 rewards a lesson built around the pupil, not a lesson you prepared in advance. This is teaching advice from DriveSQ, not an official DVSA script.</p>' +
      '<h4>The three-minute opening</h4><div class="ah-steps"><div class="ah-step"><span class="n">1</span><div><b>Find out where they are (about 1 minute)</b>"What have you been working on recently?" "What feels most comfortable? What doesn\'t?"</div></div><div class="ah-step"><span class="n">2</span><div><b>Agree the goal (about 1 minute)</b>"What would you like to get out of today?" Then shape the plan: "So we\'ll look at X, and use Y to practise it. Does that sound right?"</div></div><div class="ah-step"><span class="n">3</span><div><b>Agree who is responsible for what (about 1 minute)</b>The pupil is driving and you are teaching, you have the dual controls, and how you will tell them if something needs to stop. Check they understand in their own words.</div></div></div>' +
      '<p>Keep the language natural. If it sounds like a script, you have rehearsed too much.</p>' +
      '<h4>Three pupils, three plans</h4><table class="ah-tbl"><tr><th>Pupil</th><th>Likely goal</th><th>How you might teach it</th></tr><tr><td>Partly trained learner</td><td>Smoother junctions, or moving off and stopping on a hill</td><td>Short focused practice runs; clear demonstration; questions so they explain the sequence back</td></tr><tr><td>Fully trained learner</td><td>Test-standard independent driving</td><td>Let them navigate; ask about decisions after, not during</td></tr><tr><td>Full licence holder</td><td>Confidence in a situation such as a dual carriageway or parking</td><td>Ask what worries them; set a small challenge; compare self-ratings</td></tr></table>' +
      '<h4>Choosing your pupil and theme</h4><ul><li>You are not marked on which theme you pick, but on how you plan and teach it.</li><li>The form lists these themes: junctions; town and city driving; interaction with other road users; dual carriageway and faster-moving roads; defensive driving; effective use of mirrors; rural roads; motorways; eco-safe driving; recap of a manoeuvre; commentary; recap of an emergency stop; independent driving; other.</li><li>The form records four pupil types: partly trained, trained, full licence holder (new) and full licence holder (experienced).</li></ul>' +
      '<div class="ah-box tip"><b>Five questions before you pick a pupil:</b> Will they give me real goals? Can they drive for 40 minutes? Do they cope with a stranger watching? Are they reliable on the day? Are they allowed (not an ADI, not preparing for Part 3)?</div>' +
      '<h4>Common mistakes</h4><ul><li>Spending the opening talking instead of asking.</li><li>A risk talk that is a list of rules rather than a conversation.</li><li>Teaching a manoeuvre for the whole lesson.</li><li>Giving answers too quickly, so the pupil never has to think.</li><li>Not stopping to give feedback when stopping safely would help.</li></ul>' +
      '<h4>The closing three minutes</h4><p>Ask what went well and what they would work on next, check it against the goal you agreed, and let them leave knowing what happens next.</p>';
  }
  function retake() {
    return '<table class="ah-tbl"><tr><th>Result</th><th>What happens next</th></tr><tr><td>Pass</td><td>Apply for your first ADI badge within 12 months of passing, or you must pass all three qualifying tests again</td></tr><tr><td>First fail</td><td>You can retake. Book your next attempt within 2 years of passing your ADI Part 1</td></tr><tr><td>Second fail</td><td>You can retake, under the same 2-year limit</td></tr><tr><td>Third fail</td><td>You must stop giving paid lessons immediately</td></tr></table>' +
      '<div class="ah-box warn"><b>The third fail:</b> you must stop giving paid lessons immediately (it is illegal to give paid lessons after that); your trainee licence becomes invalid; you must retake and pass Part 1 and Part 2 again; and you must wait 2 years from your original Part 1 pass before you can retake Part 1.</div>' +
      '<p>If you chose the extra-training option on your trainee licence, you must do 5 hours of extra training before you retake the Part 3.</p>' +
      '<h4>A way to plan your attempts <span style="font-weight:400;color:var(--txt3)">(DriveSQ approach, not a DVSA rule)</span></h4><ol><li>Read the report line by line. Highlight everything scored 0 or 1.</li><li>Group the low scores by category. That is where your next training goes.</li><li>Set an evidence target: for example three practice lessons in a row, scored by someone watching, comfortably over 31 with risk management well above 7.</li><li>Keep the 2-year clock in view and work backwards.</li><li>Only then book.</li></ol>' +
      '<p>Each attempt costs £111 in test fees, plus the cost of any extra training and the time you cannot earn if your licence is affected. A retake is never just £111.</p>' +
      '<div class="ah-cta">' + src('Test results and retakes', 'adi-part-3-test/test-result') + '</div>';
  }
  function costs() {
    return '<table class="ah-tbl"><tr><th>Stage</th><th>Fee</th></tr><tr><td>ADI Part 1 (theory)</td><td>£81</td></tr><tr><td>ADI Part 2 (driving ability)</td><td>£111</td></tr><tr><td>Trainee driving instructor licence</td><td>£140</td></tr><tr><td>ADI Part 3 (instructional ability)</td><td>£111</td></tr><tr><td>First ADI badge</td><td>£300</td></tr><tr><td><strong>Total at first attempts, with a trainee licence</strong></td><td><strong>£743</strong></td></tr></table>' +
      '<p>You pay the full fee again every time you retake a test. These are the official DVSA fees, checked on GOV.UK on ' + CHECKED + '. Fees can change, so confirm on GOV.UK before you book.</p><div class="ah-cta">' + src('Official fees', 'approved-driving-instructor-adi-fees') + '</div>';
  }
  function centres() {
    var mx = 40;
    return '<p>Pass rate in the 2025-26 year at Greater Manchester ADI Part 3 test centres. Small centres can swing a lot from year to year, so treat these as a guide, not a prediction.</p>' +
      '<div class="ah-cat"><span>Centre</span><span>Pass rate</span></div>' + CENTRES.map(function (c) { return '<div class="ah-q" style="display:flex;align-items:center;gap:10px"><span style="width:104px;flex:none;color:var(--txt);font-size:.76rem">' + E(c[0]) + '</span><div class="ah-meter" style="flex:1;margin:0"><i style="width:' + Math.round(c[1] / mx * 100) + '%;background:#3b82f6"></i></div><b style="width:44px;text-align:right;color:var(--txt)">' + c[1].toFixed(1) + '%</b></div>'; }).join('') +
      '<p style="margin-top:6px;font-size:.7rem;color:var(--txt3)">Great Britain overall in 2025-26: about 27.8% (13,606 tests). Source: DVSA table DRT522B, updated 25 June 2026, data to March 2026. Test counts for small centres are not published.</p>' +
      '<h4>Great Britain pass rate by year</h4><div class="ah-bars" style="height:90px">' + GB.map(function (g) { return '<i style="height:' + Math.round(g[1] / 40 * 100) + '%" title="' + g[0] + ': ' + g[1] + '%"></i>'; }).join('') + '</div><div style="display:flex;justify-content:space-between;font-size:.62rem;color:var(--txt3)"><span>' + GB[0][0] + '</span><span>' + GB[GB.length - 1][0] + '</span></div>' +
      '<p style="margin-top:8px">The national rate was around 35 to 38% between 2018 and 2023, then fell to about 28% in 2024-25 and 2025-26. This is why preparation and evidence matter more than hoping to scrape through.</p>';
  }
  function checklist() {
    var total = 0, done = 0; CHECK.forEach(function (g) { g[1].forEach(function (t, i) { total++; if (S.checks[g[0] + '|' + i]) done++; }); });
    var h = '<p>Tick it on your phone. It is built from what GOV.UK says you must bring and what the DVSA report form records.</p><div class="ah-prog"><i id="ahChkBar" style="width:' + Math.round(done / total * 100) + '%"></i></div><p id="ahChkTxt" style="font-size:.72rem;color:var(--txt3)">' + done + ' of ' + total + ' ticked</p>';
    CHECK.forEach(function (g) { h += '<h4>' + E(g[0]) + '</h4>' + g[1].map(function (t, i) { var k = g[0] + '|' + i, on = !!S.checks[k]; return '<div class="ah-check' + (on ? ' on' : '') + '" role="checkbox" aria-checked="' + on + '" tabindex="0" data-ck="' + E(k) + '"><span class="b">✓</span><span>' + E(t) + '</span></div>'; }).join(''); });
    return h + '<div class="ah-in"><button class="ah-b ghost" type="button" id="ahChkReset">Reset checklist</button></div>';
  }
  function knowledge() {
    var total = KNOW.length, done = KNOW.filter(function (k, i) { return S.know[i]; }).length;
    return '<p>Core teaching skills every instructor builds on. This is DriveSQ teaching guidance, not official DVSA advice. Tick each topic when you have tried it with a real pupil.</p><div class="ah-prog"><i id="ahKBar" style="width:' + Math.round(done / total * 100) + '%"></i></div><p id="ahKTxt" style="font-size:.72rem;color:var(--txt3)">' + done + ' of ' + total + ' tried</p><div class="ah-know">' +
      KNOW.map(function (k, i) { return '<details class="ah-k"><summary><span class="ah-check' + (S.know[i] ? ' on' : '') + '" role="checkbox" tabindex="0" aria-checked="' + !!S.know[i] + '" data-kn="' + i + '" style="margin:0;padding:0;border:0;background:none"><span class="b">✓</span></span>' + E(k[0]) + '</summary><div>' + k[1] + '<div class="try"><b>Try this:</b> ' + E(k[2]) + '</div></div></details>'; }).join('') + '</div>';
  }
  function standards() {
    return '<p>The Standards Check is a separate assessment for qualified ADIs, taken after you qualify. DVSA contacts you when yours is due. Check GOV.UK for the current rules, how it is marked and what happens if you do not pass.</p><div class="ah-box tip">The habits that get you through the Part 3 (client-centred planning, shared responsibility for risk, specific feedback, asking questions) are the same habits that serve you in every lesson you give afterwards.</div><div class="ah-cta"><a class="ln" href="https://www.gov.uk/search/all?keywords=ADI+standards+check" target="_blank" rel="noopener"><i class="bi bi-box-arrow-up-right"></i>Search GOV.UK: ADI standards check</a></div>';
  }
  function glossary() { return '<dl class="ah-gl">' + GLOSS.map(function (g) { return '<dt>' + E(g[0]) + '</dt><dd>' + E(g[1]) + '</dd>'; }).join('') + '</dl>'; }
  function faq() { return FAQ.map(function (q) { return '<details class="ah-q"><summary>' + E(q[0]) + '</summary><p style="margin-top:6px">' + E(q[1]) + '</p></details>'; }).join(''); }

  var GUIDES = [
    ['Start with these', [['The test, minute by minute', 'adi-part-3-test-what-happens-minute-by-minute', 'bi-stopwatch'], ['Marking: 17 competencies, 51 marks', 'adi-part-3-marking-grades-17-competencies-explained', 'bi-list-check'], ['The report form, box by box', 'adi-part-3-report-form-explained', 'bi-file-earmark-text'], ['Planning a client-centred lesson', 'adi-part-3-lesson-planning-client-centred-learning-guide', 'bi-clipboard2-pulse'], ['Choosing your pupil and lesson theme', 'adi-part-3-pupil-and-lesson-theme-guide', 'bi-person-check'], ['Trainee licence (pink badge) explained', 'trainee-driving-instructor-licence-pink-badge-explained', 'bi-person-badge'], ['Becoming an instructor in Manchester', 'become-driving-instructor-manchester', 'bi-signpost-split']]],
    ['Tools and calculators', [['Score calculator', 'adi-part-3-score-calculator', 'bi-ui-checks-grid'], ['Deadline calculator', 'adi-part-3-deadline-calculator', 'bi-calendar-check'], ['Cost calculator', 'adi-part-3-cost-calculator', 'bi-cash-stack'], ['Test-day checklist (printable)', 'adi-part-3-test-day-checklist', 'bi-card-checklist']]],
    ['Retakes and results', [['Failed? Retake and third-attempt rules', 'adi-part-3-fail-retake-third-attempt-rules', 'bi-arrow-repeat'], ['Pass rate in Great Britain since 2018', 'adi-part-3-pass-rate-great-britain-trend', 'bi-graph-up']]],
    ['Test centres', [['All Manchester centres: pass rates', 'adi-part-3-test-centres-manchester-pass-rates', 'bi-geo-alt'], ['Atherton', 'adi-part-3-test-centre-atherton-manchester', 'bi-pin-map'], ['Bolton', 'adi-part-3-test-centre-bolton-manchester', 'bi-pin-map'], ['Bredbury', 'adi-part-3-test-centre-bredbury-manchester', 'bi-pin-map'], ['Bury', 'adi-part-3-test-centre-bury-manchester', 'bi-pin-map'], ['Cheetham Hill', 'adi-part-3-test-centre-cheetham-hill-manchester', 'bi-pin-map'], ['Rochdale', 'adi-part-3-test-centre-rochdale-manchester', 'bi-pin-map'], ['Sale', 'adi-part-3-test-centre-sale-manchester', 'bi-pin-map'], ['West Didsbury', 'adi-part-3-test-centre-west-didsbury-manchester', 'bi-pin-map']]],
    ['Train with DriveSQ', [['ADI Part 3 training in Manchester', 'adi-part-3-training-manchester', 'bi-mortarboard'], ['Book your training', 'adi-part-3-training-booking', 'bi-calendar2-check']]]
  ];
  function guides() {
    return '<p>Our full set of DriveSQ ADI Part 3 guides and calculators. They open in a new tab.</p>' + GUIDES.map(function (g) { return '<h4>' + E(g[0]) + '</h4><div class="ah-guides">' + g[1].map(function (x) { return '<a href="/' + x[1] + '.html" target="_blank" rel="noopener"><i class="bi ' + x[2] + '"></i><span>' + E(x[0]) + '</span><i class="bi bi-box-arrow-up-right o"></i></a>'; }).join('') + '</div>'; }).join('');
  }
  function noteHtml() {
    var gone = false; try { gone = localStorage.getItem('dsq_adi_note') === '1'; } catch (e) { }
    return gone ? '' : '<div class="ah-pop" id="ahPop"><i class="bi bi-megaphone-fill"></i><div><b>Booking ADI Part 3 training with DriveSQ</b><span>Lesson-by-lesson coaching for your Part 3, with the same marking you will be assessed on.</span><div class="r"><a href="/adi-part-3-training-booking.html" target="_blank" rel="noopener">Book training</a><a href="' + WA + '" target="_blank" rel="noopener">WhatsApp us</a></div></div><button type="button" id="ahPopX" aria-label="Dismiss">&times;</button></div>';
  }

  var SECTIONS = [
    ['roadmap', 'Start here', 'bi-signpost-split', 'The route from Part 1 to your badge', roadmap, true],
    ['test', 'The test', 'bi-stopwatch', 'The 45 minutes, minute by minute', theTest],
    ['marking', 'Marking', 'bi-list-check', '17 areas, 51 marks, grades A and B', marking],
    ['scorer', 'Practice scorer', 'bi-ui-checks-grid', 'Score a lesson and track your progress', scorer],
    ['planning', 'Lesson planning', 'bi-clipboard2-pulse', 'Client-centred lessons and choosing your pupil', lessonPlanning],
    ['licence', 'Trainee licence', 'bi-person-badge', 'The pink badge: rules, options and a plan', licence],
    ['retake', 'Retakes', 'bi-arrow-repeat', 'What happens after each result', retake],
    ['dates', 'Deadlines', 'bi-calendar-check', 'Your personal dates', deadlines],
    ['costs', 'Costs', 'bi-cash-stack', 'Every fee, from Part 1 to your badge', costs],
    ['centres', 'Test centres', 'bi-geo-alt', 'Pass rates in Greater Manchester', centres],
    ['checklist', 'Test-day checklist', 'bi-card-checklist', 'Tick it off before the big day', checklist],
    ['know', 'Knowledge', 'bi-mortarboard', 'Teaching skills every instructor needs', knowledge],
    ['sc', 'Standards Check', 'bi-patch-check', 'After you qualify', standards],
    ['guides', 'DriveSQ guides', 'bi-journal-richtext', 'Our full ADI Part 3 guides and calculators', guides],
    ['gloss', 'Glossary', 'bi-book', 'The terms you will hear', glossary],
    ['faq', 'FAQ', 'bi-question-circle', 'Quick answers', faq]
  ];

  function render() {
    var host = document.getElementById('panel-adi'); if (!host) return; if (!S) S = load();
    var h = noteHtml() + '<div class="ah-hero"><h2><i class="bi bi-mortarboard-fill" style="color:var(--gold,#F5C518)"></i>ADI Part 3 &amp; Knowledge</h2><p>Everything you need for the ADI Part 3 and for teaching well: the test, the marking, your trainee licence, deadlines, practice tools and the core skills of a great instructor.</p>' +
      '<div class="ah-note"><i class="bi bi-patch-check-fill"></i><span>Rules and fees checked on GOV.UK on ' + CHECKED + '. DriveSQ teaching advice is labelled as such. Always confirm the latest rules on GOV.UK before you book or pay.</span></div>' +
      '<div class="ah-cta"><a class="wa" href="' + WA + '" target="_blank" rel="noopener"><i class="bi bi-whatsapp"></i>Ask DriveSQ about Part 3 training</a><a class="bk" href="/adi-part-3-training-booking.html" target="_blank" rel="noopener"><i class="bi bi-calendar2-check"></i>Book training</a></div></div>' +
      '<nav class="ah-nav" id="ahNav" aria-label="ADI Part 3 sections">' + SECTIONS.map(function (s) { return '<button type="button" data-go="' + s[0] + '">' + s[1] + '</button>'; }).join('') + '</nav>' +
      SECTIONS.map(function (s) { return sec(s[0], s[2], s[1] === 'Start here' ? 'Start here' : s[1], s[3], s[4](), s[5] || openId === s[0]); }).join('');
    host.innerHTML = h; wire(); paintScore();
    var d = S; if (d.p1) $('#ahP1').value = d.p1; if (d.lic) $('#ahLic').value = d.lic; if (d.p3) $('#ahP3').value = d.p3; paintDates();
  }
  function wire() {
    var host = document.getElementById('panel-adi');
    $$('#ahNav button').forEach(function (b) { b.onclick = function () { var d = document.getElementById('ah-' + b.dataset.go); if (!d) return; d.open = true; openId = b.dataset.go; d.scrollIntoView({ behavior: 'smooth', block: 'start' }); $$('#ahNav button').forEach(function (x) { x.classList.toggle('on', x === b); }); }; });
    $$('.ah-btns button', host).forEach(function (b) { b.onclick = function () { var id = b.parentElement.dataset.id; S.draft = S.draft || {}; S.draft[id] = parseInt(b.dataset.v, 10); save(S); paintScore(); }; });
    var px = $('#ahPopX'); if (px) px.onclick = function () { try { localStorage.setItem('dsq_adi_note', '1'); } catch (e) { } var b = $('#ahPop'); if (b) b.remove(); dot(); };
    var stop = $('#ahStop'); if (stop) { stop.checked = !!S.stop; stop.onchange = function () { S.stop = stop.checked; save(S); paintScore(); }; }
    var sv = $('#ahSave'); if (sv) sv.onclick = function () { var r = calc(); if (r.answered < 17) { if (!confirm('You have scored ' + r.answered + ' of 17 areas. Save anyway?')) return; } S.log = S.log || []; S.log.unshift({ at: new Date().toISOString(), tot: r.tot, rm: r.cat[1], grade: r.grade, note: ($('#ahNote').value || '').trim() }); S.log = S.log.slice(0, 40); S.draft = {}; S.stop = false; if ($('#ahNote')) $('#ahNote').value = ''; save(S); if (stop) stop.checked = false; paintScore(); };
    var cl = $('#ahClear'); if (cl) cl.onclick = function () { S.draft = {}; S.stop = false; if (stop) stop.checked = false; save(S); paintScore(); };
    var lg = $('#ahLog'); if (lg) lg.onclick = function (e) { var d = e.target.closest('[data-del]'); if (d) { S.log.splice(parseInt(d.dataset.del, 10), 1); save(S); paintLog(); } };
    ['ahP1', 'ahLic', 'ahP3'].forEach(function (id) { var e = $('#' + id); if (e) e.onchange = paintDates; });
    $$('.ah-check[data-ck]', host).forEach(function (c) { var tg = function () { var k = c.dataset.ck; if (S.checks[k]) delete S.checks[k]; else S.checks[k] = 1; save(S); c.classList.toggle('on', !!S.checks[k]); c.setAttribute('aria-checked', !!S.checks[k]); var t = 0, dn = 0; CHECK.forEach(function (g) { g[1].forEach(function (x, i) { t++; if (S.checks[g[0] + '|' + i]) dn++; }); }); $('#ahChkBar').style.width = Math.round(dn / t * 100) + '%'; $('#ahChkTxt').textContent = dn + ' of ' + t + ' ticked'; }; c.onclick = tg; c.onkeydown = function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); tg(); } }; });
    var rs = $('#ahChkReset'); if (rs) rs.onclick = function () { S.checks = {}; save(S); render(); };
    $$('.ah-check[data-kn]', host).forEach(function (c) { c.onclick = function (e) { e.preventDefault(); e.stopPropagation(); var i = c.dataset.kn; if (S.know[i]) delete S.know[i]; else S.know[i] = 1; save(S); c.classList.toggle('on', !!S.know[i]); c.setAttribute('aria-checked', !!S.know[i]); var dn = KNOW.filter(function (k, j) { return S.know[j]; }).length; $('#ahKBar').style.width = Math.round(dn / KNOW.length * 100) + '%'; $('#ahKTxt').textContent = dn + ' of ' + KNOW.length + ' tried'; }; });
    $$('.ah-sec', host).forEach(function (d) { d.addEventListener('toggle', function () { if (d.open) openId = d.id.replace('ah-', ''); }); });
  }
  function dot() { var seen = false; try { seen = localStorage.getItem('dsq_adi_note') === '1'; } catch (e) { } ['tab-adi', 'mob-adi'].forEach(function (id) { var b = document.getElementById(id); if (!b) return; var d = b.querySelector('.ah-dot'); if (seen) { if (d) d.remove(); } else if (!d) { d = document.createElement('i'); d.className = 'ah-dot'; d.title = 'New: ADI Part 3 training'; b.appendChild(d); } }); }
  if (document.readyState !== 'loading') dot(); else document.addEventListener('DOMContentLoaded', dot);
  window.DSQAdi = { render: render, calc: function () { return calc(); }, _state: function () { return S; } };
})();
