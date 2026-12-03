/* DriveSQ Academy: Practical driving, modules 7 to 12. General guidance. Your instructor will show you the exact method for your car and local roads. */
(function () {
  var Q = function (q, o, a, w) { return { q: q, o: o, a: a, w: w }; };
  ACAD.add('practical', [
    { id: 'manoeuvres', t: '7. Manoeuvres', d: 'Reversing, parking and turning in the road.', pages: [
      { id: 'turn-in-road', t: 'Turn in the road (three-point turn)', min: 5, b: [
        ['dia', 'turnroad', 'Three moves: forward, reverse, forward.'],
        ['ol', ['Check mirrors and signal if helpful. Pull up on the left, ready to turn.', 'Check all round, then move forward slowly and steer **fully right** towards the opposite kerb.', 'Stop before the kerb. Check all round, select reverse, then reverse slowly while steering **fully left**.', 'Stop. Check all round, select first gear, and move off, steering to the left of the road.']],
        ['warn', 'Look all around, especially over your shoulder, before and during each move. Stop if someone is approaching.'],
        ['q', [Q('During a turn in the road, you should...', ['Go as fast as possible', 'Move slowly and look all round', 'Look only in the mirror', 'Use the horn'], 1, 'Slow control and all-round observation keep it safe.')]]
      ] },
      { id: 'parallel', t: 'Parallel parking', min: 6, b: [
        ['dia', 'parallel', 'Reverse in slowly and look all round.'],
        ['ol', ['Choose a space about **1.5 times** your car length. Signal and stop alongside the car in front, a little way out.', 'Select reverse and look all round.', 'Reverse slowly and steer so the back of the car heads towards the kerb.', 'When your reference point shows, steer the other way to bring the front in.', 'Straighten up and finish close to the kerb and parallel.']],
        ['tip', 'Your instructor will give you **reference points** for your car. Learn them. They make the manoeuvre easy.'],
        ['q', [Q('How much space do you need for parallel parking?', ['Exactly your car length', 'About one and a half car lengths', 'Half a car length', 'Any gap'], 1, 'About one and a half car lengths.')]]
      ] },
      { id: 'bay', t: 'Bay parking: forward and reverse', min: 5, b: [
        ['dia', 'bay', 'Reversing into a bay lets you drive out forwards.'],
        ['ol', ['Check mirrors and observe the car park. Choose a bay with room.', 'Position the car and check all round.', 'Reverse slowly and steer into the bay, so the car is straight and central.', 'Straighten the wheels and finish centred in the bay.']],
        ['q', [Q('Why is reversing into a bay often safer?', ['It is quicker', 'You can drive out forwards with a better view', 'It uses less fuel', 'It looks neat'], 1, 'You leave facing the road with a clear view.')]]
      ] },
      { id: 'pull-up-emergency', t: 'Pull up on the right and the emergency stop', min: 5, b: [
        ['h', 'Pull up on the right and reverse'],
        ['p', 'Stop safely on the right-hand side of the road, then reverse about two car lengths, and re-join. Signal, check all round, and be careful of oncoming traffic.'],
        ['h', 'Emergency stop'],
        ['ul', ['Examiners ask for this on about **one in three** tests.', 'When the examiner says "stop", brake promptly and firmly, keep the steering straight, and press the clutch down just before the car stops.', 'Apply the handbrake and select neutral.', 'Check mirrors and look over your shoulder before moving off.']],
        ['q', [Q('When do you press the clutch in an emergency stop?', ['At the start', 'Just before the car stops', 'Never', 'After stopping'], 1, 'Press it just before the car stops to avoid stalling.')]]
      ] }
    ] },
    { id: 'others', t: '8. Other road users', d: 'Pedestrians, cyclists, motorcyclists and large vehicles.', pages: [
      { id: 'crossings', t: 'Pedestrian crossings in practice', min: 4, b: [
        ['dia', 'zebra', 'Slow down and stop for pedestrians.'],
        ['ul', ['Approach every crossing at a speed that lets you stop. Look for people waiting at the side.', 'Do not overtake in the zig-zag area.', 'Be patient. Wait for pedestrians to clear the crossing before you move on.']],
        ['q', [Q('You approach a zebra crossing with a pedestrian waiting. What do you do?', ['Slow and stop', 'Speed up', 'Hoot', 'Overtake'], 0, 'Stop and give way.')]]
      ] },
      { id: 'cyclists-motorbikes', t: 'Cyclists, motorcyclists and large vehicles', min: 4, b: [
        ['ul', ['Leave at least **1.5 metres** when overtaking cyclists at up to 30 mph, and more at higher speeds.', 'Check blind spots for motorcyclists, especially at junctions.', 'Keep back from large vehicles. If you cannot see the mirrors, they cannot see you.']],
        ['q', [Q('How much room do you give a cyclist when overtaking at up to 30 mph?', ['At least 0.5 m', 'At least 1.5 m', 'None', 'At least 5 m'], 1, 'At least 1.5 metres.')]]
      ] }
    ] },
    { id: 'conditions', t: '9. Different conditions', d: 'Night, weather and different roads.', pages: [
      { id: 'weather-night', t: 'Driving in rain, fog, ice and at night', min: 5, b: [
        ['ul', ['Slow down and increase your following distance in wet, icy or foggy conditions.', 'Use your dipped headlights in poor visibility and at night.', 'Use your windscreen wipers and demister. Keep windows clear.', 'Drive more smoothly on slippery roads. Avoid harsh braking.']],
        ['q', [Q('In rain, you should...', ['Drive as normal', 'Slow down and increase your gap', 'Use full beam', 'Brake hard'], 1, 'Increase your gap and slow down.')]]
      ] },
      { id: 'rural-narrow', t: 'Rural lanes, narrow roads and passing places', min: 4, b: [
        ['ul', ['Be ready for bends, animals, farm vehicles, cyclists and horses.', 'On **single-track roads**, use **passing places** to let others pass. Pull into a passing place on your left, or stop opposite one on your right.', 'Look far ahead. Slow down for bends and brows.']],
        ['q', [Q('On a single-track road, where should you stop to let a vehicle pass?', ['In the middle', 'At a passing place', 'On a bend', 'On a hill crest'], 1, 'Use a passing place on your left, or stop opposite one on your right.')]]
      ] }
    ] },
    { id: 'motorways', t: '10. Dual carriageways and motorways', d: 'Beyond the basics. Often learned after you pass.', pages: [
      { id: 'motorway-driving', t: 'Joining, driving and leaving a motorway', min: 5, b: [
        ['dia', 'motorwayjoin', 'Build up speed on the slip road and merge into a gap.'],
        ['ul', ['Learners may use motorways with an **approved driving instructor** in a dual-controlled car.', 'Keep left unless overtaking. Leave a safe gap. Watch the signs for smart motorway rules.', 'To leave, move into the left lane early and use the slip road, slowing on the slip road, not the motorway.']],
        ['q', [Q('Where should you slow down when leaving a motorway?', ['On the motorway', 'On the slip road', 'In the right lane', 'On the hard shoulder'], 1, 'Move into the left lane early and slow on the slip road.')]]
      ] }
    ] },
    { id: 'test-prep', t: '11. Independent driving and test preparation', d: 'What happens on test day and what examiners mark.', pages: [
      { id: 'the-test', t: 'The practical driving test: what happens', min: 6, b: [
        ['ul', ['The test lasts about **40 minutes**.', 'You start with an **eyesight check** (read a number plate from 20 metres), then **show me, tell me** questions.', 'You drive for about **20 minutes** of **independent driving**, following signs or sat nav directions.', 'You do **one reversing manoeuvre** (parallel park, bay park, or pull up on the right and reverse). One test in three also includes an **emergency stop**.', 'You pass with **15 or fewer driving faults (minors)** and **no serious or dangerous faults**.']],
        ['tbl', ['Fault type', 'Meaning'], [['Driving fault (minor)', 'Not dangerous, but a mistake. Up to 15 are allowed.'], ['Serious fault', 'Potentially dangerous. One means you fail.'], ['Dangerous fault', 'Actually dangerous. One means you fail.']]],
        ['q', [Q('How many driving faults can you have and still pass?', ['0', 'Up to 15 minors, and no serious or dangerous', 'Up to 30', 'Any number if you make progress'], 1, 'Up to 15 minor faults and no serious or dangerous fault.')]]
      ] },
      { id: 'independent', t: 'Independent driving and sat nav', min: 4, b: [
        ['ul', ['For about 20 minutes you drive without turn-by-turn instruction from the examiner.', 'You may follow **road signs** or a **sat nav** the examiner sets up.', 'If you go the wrong way, do not panic. It is not a fault by itself. Just carry on safely.']],
        ['q', [Q('If you take a wrong turn on independent driving, you should...', ['Stop in the road', 'Carry on safely and do not panic', 'Do a U-turn straight away', 'Fail the test'], 1, 'A wrong turn is not a fault in itself.')]]
      ] }
    ] },
    { id: 'after-pass', t: '12. After you pass', d: 'Insurance, driving alone and building experience.', pages: [
      { id: 'after-test', t: 'After you pass: insurance, P plates, Pass Plus', min: 4, b: [
        ['ul', ['Update your **insurance** for a full licence.', 'You may display **P plates** for up to a year or two, though it is not compulsory. They help others be patient with you.', 'Consider **Pass Plus**: extra training in night, motorway and bad-weather driving.', 'Build experience gradually: short journeys, then longer, then motorways.', 'Remember the **New Drivers Act**: 6 points in two years loses your licence.']],
        ['q', [Q('Do you have to display P plates after passing?', ['Yes, forever', 'No, they are optional', 'Yes, for 5 years', 'Only on motorways'], 1, 'P plates are optional but can help.')]]
      ] }
    ] }
  ]);
})();
