/* DriveSQ Academy: ADI Part 1 and Part 2. General study guidance written by DriveSQ. Always check gov.uk for the current rules, fees and pass marks. */
(function () {
  var Q = function (q, o, a, w) { return { q: q, o: o, a: a, w: w }; };
  ACAD.add('adi', [
    { id: 'route', t: 'Becoming an ADI: the route', d: 'The three tests, the rules and how to plan your training.', pages: [
      { id: 'overview', t: 'The ADI qualifying route at a glance', min: 6, b: [
        ['p', 'To charge for driving lessons in Great Britain you must be on the **Approved Driving Instructor (ADI) register** kept by the DVSA. There are **three qualifying tests**, taken in order.'],
        ['tbl', ['Part', 'What it tests', 'Key facts (check gov.uk)'], [['Part 1', 'Theory: multiple choice and hazard perception', '100 questions, pass mark 85 with a minimum in each band; hazard perception pass mark 57 out of 75. Both parts must be passed in the same sitting.'], ['Part 2', 'Your own driving ability', 'About one hour of driving, including manoeuvres and show me, tell me. You must have no serious or dangerous faults and few driving faults.'], ['Part 3', 'Your ability to teach', 'About 45 minutes teaching a real lesson, scored on 17 competences out of 51. Grade A is 43 to 51, Grade B 31 to 42.']]],
        ['warn', 'Rules on the number of attempts, time limits, fees and the trainee licence change over time. Always check the official ADI pages on gov.uk before you book.'],
        ['h', 'Eligibility (summary)'],
        ['ul', ['You must have held a **full UK or equivalent licence** for the required time (check the current rule).', 'You must pass a **criminal records check** and be a **fit and proper person**.', 'You must be at least 21 (check gov.uk).']],
        ['h', 'Planning your training'],
        ['ul', ['Study for Part 1 first, then train for Part 2, then Part 3.', 'Many trainees start a **trainee licence** after Part 2 to teach under supervision while they train for Part 3. Check the current terms.', 'Keep a study log and mock test results.']],
        ['q', [Q('What does Part 3 test?', ['Your theory knowledge', 'Your own driving', 'Your ability to teach', 'Your first aid'], 2, 'Part 3 is the instructional ability test.')]]
      ] },
      { id: 'standards-check', t: 'After you qualify: the standards check', min: 4, b: [
        ['p', 'Once you are an ADI, the DVSA may check your teaching with a **standards check**. It uses the same style of assessment as Part 3. You must keep your skills up to date, and you will usually need to reach at least a Grade B to stay on the register.'],
        ['ul', ['Keep your lesson plans and records tidy.', 'Practise client-centred teaching, risk management and clear feedback.', 'Keep up to date with the Highway Code and DVSA publications.']],
        ['q', [Q('What is the purpose of a standards check?', ['To check your teaching remains at a good standard', 'To test your theory', 'To renew your licence', 'To assess pupils'], 0, 'It checks that ADIs keep a good standard of instruction.')]]
      ] }
    ] },
    { id: 'part1', t: 'Part 1: ADI theory', d: 'Knowledge and hazard perception.', pages: [
      { id: 'p1-structure', t: 'Part 1 structure and how to study', min: 6, b: [
        ['p', 'Part 1 has two sections, and **you must pass both in the same sitting**.'],
        ['ul', ['**Multiple choice**: 100 questions in four bands of 25. You need an overall pass of 85 and a minimum in each band.', '**Hazard perception**: 14 video clips, 15 scoring hazards. Pass mark 57 out of 75.']],
        ['h', 'What the questions cover'],
        ['ul', ['Road procedure', 'Traffic signs and signals', 'Car control and road user behaviour', 'Pedestrians, vulnerable road users and disabilities', 'Mechanical knowledge', 'The driving test and legal requirements', 'Publications and instructional techniques (including teaching and learning theory)']],
        ['h', 'How to study'],
        ['ol', ['Learn the **Highway Code**, and **Know Your Traffic Signs**.', 'Learn **vehicle technical knowledge**: tyres, brakes, engines, lights, ABS and ADAS.', 'Study the **DVSA\'s** official publications on the driving test and ADI rules.', 'Do plenty of **mock tests** and read every explanation.', 'Practise **hazard perception** to reach a consistent pass.']],
        ['tip', 'Most trainees need several weeks of steady study. Aim for consistent mock test scores well above the pass mark before you book.'],
        ['q', [Q('Do you need to pass both Part 1 sections in the same sitting?', ['No, either one', 'Yes, both together', 'Only multiple choice', 'Only hazard perception'], 1, 'Both the multiple-choice and hazard perception parts must be passed in the same sitting.')]]
      ] },
      { id: 'p1-knowledge', t: 'Key knowledge areas to master', min: 7, b: [
        ['h', 'Law and regulation'],
        ['ul', ['Driving licences, categories, endorsements and penalty points.', 'The New Drivers Act and totting up.', 'Insurance, MOT, tax and SORN.', 'The legal drink-drive and drug-drive limits.', 'Rules for learners, supervisors, L plates and motorways.']],
        ['h', 'Vehicle knowledge'],
        ['ul', ['Tyres: tread, pressure, wear patterns.', 'Brakes, ABS, steering and suspension.', 'Engine, cooling, lubrication and fuel.', 'Electric and hybrid vehicles.', 'Driver aids and warning lights.']],
        ['h', 'Road user behaviour'],
        ['ul', ['Why drivers make mistakes: attitude, risk-taking, tiredness, distraction.', 'Young and novice drivers.', 'Older drivers and drivers with disabilities.']],
        ['q', [Q('Which topics does Part 1 test?', ['Only the Highway Code', 'Road procedure, signs, car control, vehicle knowledge, law and teaching theory', 'Only mechanical knowledge', 'Only hazard perception'], 1, 'It covers a broad range of subjects.')]]
      ] },
      { id: 'p1-hazard', t: 'Hazard perception technique', min: 4, b: [
        ['ul', ['The test scores you for spotting **developing hazards** early. Click when you first see a hazard that will make you change speed or direction.', 'Click again if it develops further. Do not click continuously. A pattern of constant clicking is detected and scores zero.', 'Practise with a wide range of clips so you recognise common hazards.']],
        ['q', [Q('What is the best way to score on hazard perception?', ['Click as often as possible', 'Click when you see a developing hazard, and again if it develops', 'Never click', 'Click only at the end'], 1, 'Spotting developing hazards early scores highest.')]]
      ] }
    ] },
    { id: 'part2', t: 'Part 2: your own driving', d: 'Driving to a high, consistent standard.', pages: [
      { id: 'p2-structure', t: 'Part 2 structure and standard', min: 6, b: [
        ['p', 'Part 2 tests **your driving** to a high standard. It lasts about one hour and includes an eyesight check, vehicle safety questions, driving on a variety of roads, and reversing manoeuvres.'],
        ['ul', ['You must pass the **eyesight test** (read a number plate from the required distance).', 'You answer **show me, tell me** questions.', 'You drive on varied roads including dual carriageways where possible, with and without directions.', 'You carry out set **manoeuvres**: reversing around a corner, parallel parking, bay parking and an emergency stop.', 'You must drive with **no serious or dangerous faults** and within the limit for driving faults (check gov.uk, it is currently a small number).']],
        ['tip', 'Treat Part 2 as a test of **driving like an instructor**: smooth, planned, observant and always legal.'],
        ['q', [Q('What standard is expected in Part 2?', ['Basic learner standard', 'A consistently high standard of driving', 'Racing standard', 'No standard'], 1, 'Examiners expect consistent, high-standard driving.')]]
      ] },
      { id: 'p2-skills', t: 'Advanced car control and roadcraft', min: 7, b: [
        ['ul', ['**Smooth control**: use gentle, progressive acceleration and braking. Plan ahead so you rarely brake hard.', '**Observation**: scan all around, anticipate hazards, check mirrors regularly, and keep a safe gap.', '**Positioning**: use correct road positions for junctions, bends and lane changes.', '**Gear selection**: use the right gear at the right time. Avoid coasting.', '**Eco-safe driving**: drive economically without compromising safety.']],
        ['dia', 'twosecond', 'A safe and consistent gap is a mark of a skilled driver.'],
        ['h', 'Common Part 2 faults'],
        ['ul', ['Rushing the cockpit drill.', 'Insufficient observation at junctions and when changing lane.', 'Not keeping a safe distance.', 'Poor judgement at roundabouts.', 'Rough clutch control or harsh braking.']],
        ['q', [Q('Which approach shows advanced driving skill?', ['Harsh, sudden braking', 'Planning ahead so braking is smooth and early', 'Tailgating', 'Fast cornering'], 1, 'Good planning gives smooth, controlled driving.')]]
      ] }
    ] }
  ]);
})();
