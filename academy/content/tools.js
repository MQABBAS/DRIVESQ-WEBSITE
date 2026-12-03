/* DriveSQ Academy: tools, glossary. */
window.ACAD_GLOSSARY = [
  ['ABS', 'Anti-lock braking system. It stops the wheels locking so you can keep steering when braking hard.'],
  ['ADI', 'Approved Driving Instructor. A person on the DVSA register who can charge for driving lessons.'],
  ['Aquaplaning', 'When tyres ride on a layer of water and lose grip. Ease off the accelerator.'],
  ['Biting point', 'The point where the clutch begins to engage and the car wants to move.'],
  ['Blind spot', 'The area beside and behind you that you cannot see in the mirrors.'],
  ['Braking distance', 'How far the car travels while you are braking.'],
  ['Carriageway', 'The part of the road used by vehicles. A dual carriageway has a central reservation.'],
  ['Clearway', 'A road where you must not stop at all, except in an emergency.'],
  ['Clutch', 'The pedal that connects and disconnects the engine from the gearbox.'],
  ['Cockpit drill', 'The checks you make before driving: doors, seat, steering, seat belt and mirrors.'],
  ['DVLA', 'Driver and Vehicle Licensing Agency. It issues licences and registers vehicles.'],
  ['DVSA', 'Driver and Vehicle Standards Agency. It runs the driving test and theory test.'],
  ['Dual carriageway', 'A road with two or more lanes each way, separated by a central reservation.'],
  ['Hazard', 'Anything that may require you to change speed or direction.'],
  ['MOT', 'An annual test to show a car meets minimum safety and emission standards once it is three years old.'],
  ['MSM', 'Mirrors, Signal, Manoeuvre. The routine for every change of speed or direction.'],
  ['New Drivers Act', 'Your licence is revoked if you get 6 or more penalty points within two years of passing.'],
  ['PSL', 'Position, Speed, Look. The three parts of the manoeuvre phase.'],
  ['Provisional licence', 'The licence you hold as a learner before you pass your test.'],
  ['SORN', 'Statutory Off Road Notification. You declare a vehicle is not being used on the road.'],
  ['Stopping distance', 'Thinking distance plus braking distance.'],
  ['Thinking distance', 'How far the car travels while you react, before you start braking.'],
  ['Tailgating', 'Driving too close to the vehicle in front.'],
  ['Undertaking', 'Overtaking on the left. Only acceptable in slow-moving queues where the right lane is moving slower.'],
  ['VED', 'Vehicle Excise Duty, usually called road tax.'],
  ['Yellow box junction', 'A box of yellow criss-cross lines. Do not enter unless your exit is clear.']
];
var Q = function (q, o, a, w) { return { q: q, o: o, a: a, w: w }; };
ACAD.add('tools', [
  { id: 'calculators', t: 'Calculators', d: 'Quick tools to help you understand distances and plan your revision.', pages: [
    { id: 'stopping', t: 'Stopping distance calculator', tool: 'stopping', b: [['p', 'Choose a speed and road condition to see your thinking, braking and total stopping distance.']] },
    { id: 'planner', t: 'Theory revision planner', tool: 'planner', b: [['p', 'Enter your test date and we will spread the 14 topics across the weeks you have.']] }
  ] },
  { id: 'smart', t: 'Smart learning tools (DriveSQ exclusives)', d: 'Tools that adapt to you.', pages: [
    { id: 'smartrev', t: 'Smart revision (spaced repetition)', tool: 'smartrev', b: [['p', 'We choose your next 10 questions for you. Questions you miss return sooner, and the ones you know come back later, so you spend your time where it helps most.']] },
    { id: 'readiness', t: 'Theory readiness score', tool: 'readiness', b: [['p', 'See how ready you are, based on your mock tests and Smart revision on this device, with a clear list of what to do next.']] },
    { id: 'signquiz', t: 'Road sign trainer', tool: 'signquiz', b: [['p', 'Name the sign from its picture. Quick, repeatable practice with the meaning shown after each answer.']] },
    { id: 'faultmarker', t: 'Mock driving test fault marker', tool: 'faultmarker', b: [['p', 'For learners and instructors: log minor, serious and dangerous faults during a mock drive and see the test result straight away.']] }
  ] },
  { id: 'gm', t: 'Greater Manchester (local to you)', d: 'Real local data and guides for learners around Manchester.', pages: [
    { id: 'gmcentres', t: 'Greater Manchester test centre explorer', tool: 'gmexplorer', b: [['p', 'Compare the 8 Greater Manchester driving test centres using real DVSA pass-rate data: by year, by month, men and women, and first attempts.']] },
    { id: 'gmfaults', t: 'Top 10 reasons people fail, and how to fix each', tool: 'gmfaults', b: [['p', 'Use the real DVSA list of the most common faults and jump straight to the lesson that fixes each one.']] },
    { id: 'metrolink', t: 'Driving around Metrolink trams and Bee Network buses', min: 5, b: [
      ['p', 'Greater Manchester has the **Metrolink** tram network and the **Bee Network** bus system, so learners here meet trams and buses far more than in many parts of the UK.'],
      ['dia', 'tram', 'A tram stops at its stop. Stay behind and never stop on the tracks.'],
      ['h', 'Trams'],
      ['ul', ['Trams run on **fixed tracks** and cannot swerve to avoid you. They are heavy and take a long distance to stop.', 'Do not **park or stop on tram tracks**, and do not drive on tram-only lanes.', 'Obey **traffic lights and signs**. Tram signals are for trams only, not for cars.', 'Look out for **pedestrians** crossing the tracks at tram stops, and give way when it is your turn to.', 'Be careful when **turning across** tram tracks, and take extra care in wet weather when tracks can be slippery, especially for cyclists and motorcyclists.']],
      ['h', 'Buses'],
      ['ul', ['Give way to a **bus** signalling to pull out from a bus stop, if it is safe to do so.', 'Do not drive in a **bus lane** during its hours of operation, unless signs allow you.', 'Watch for pedestrians stepping out from around a stopped bus.']],
      ['warn', 'Always follow the local signs and signals. They may change, and they are the final word.'],
      ['q', [Q('Why should you never stop on tram tracks?', ['Trams cannot swerve and need a long distance to stop', 'It damages the tyres', 'It is quicker', 'There is no reason'], 0, 'Trams run on fixed tracks and cannot avoid a vehicle in the way.'), Q('A bus is signalling to pull out from a stop. What should you do if it is safe?', ['Speed up past it', 'Give way to let it out', 'Sound the horn', 'Stop in the road'], 1, 'Give way to a bus pulling out from a bus stop when it is safe to do so.')]]
    ] }
  ] },
  { id: 'revision', t: 'Revision tools', d: 'Flashcards, checklists and a glossary.', pages: [
    { id: 'flashcards', t: 'Theory flashcards', tool: 'flashcards', b: [['p', 'Flip through questions by topic. Think about the answer first, then tap the card.']] },
    { id: 'testday', t: 'Driving test day checklist', tool: 'testday', b: [['p', 'Tick things off as you do them. Your ticks are saved on this device.']] },
    { id: 'glossary', t: 'Driving glossary', tool: 'glossary', b: [['p', 'Plain-English meanings of common driving terms.']] }
  ] }
]);
