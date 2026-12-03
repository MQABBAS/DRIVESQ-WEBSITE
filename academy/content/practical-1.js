/* DriveSQ Academy: Practical driving, modules 1 to 6. General guidance. Your instructor will show you the exact method for your car and local roads. */
(function () {
  var Q = function (q, o, a, w) { return { q: q, o: o, a: a, w: w }; };
  ACAD.add('practical', [
    { id: 'before', t: '1. Before you drive', d: 'Getting in, getting ready and knowing your controls.', pages: [
      { id: 'cockpit', t: 'The cockpit drill: DSSSM', min: 4, b: [
        ['p', 'Before you start the engine, do the **cockpit drill**. Many instructors use **DSSSM**: Doors, Seat, Steering, Seat belt, Mirrors.'],
        ['ol', ['**Doors**: check they are all closed.', '**Seat**: adjust it so you can fully press all pedals and see well. Adjust the **head restraint**.', '**Steering**: adjust the wheel (if you can) for a comfortable, safe hold.', '**Seat belt**: fasten yours and check passengers have theirs.', '**Mirrors**: adjust the interior and door mirrors so you see behind you.']],
        ['tip', 'Sit comfortably but upright. You should be able to see over the dashboard and reach the controls without stretching.'],
        ['q', [Q('What does the S in DSSSM stand for?', ['Seat, Steering, Seat belt', 'Speed, Signal, Stop', 'Start, Steer, Stop', 'Seat, Speed, Signal'], 0, 'Doors, Seat, Steering, Seat belt, Mirrors.')]]
      ] },
      { id: 'controls', t: 'Know your controls and show me, tell me', min: 5, b: [
        ['p', 'You need to be able to use all the controls: **pedals**, **handbrake**, **gear lever**, **indicators**, **lights**, **wipers**, **horn**, **demisters** and **hazard lights**.'],
        ['h', 'Show me, tell me'],
        ['p', 'At the start of your test the examiner asks you **two vehicle safety questions**: one **tell me** (you explain) and one **show me** (you show while driving). A wrong answer is **one driving fault**. A dangerous action during the show me is a serious fault.'],
        ['ul', ['Tell me examples: how to check tyre tread and pressure, where to check oil and coolant levels, how to check brakes, how to check that the head restraint is adjusted.', 'Show me examples: show how to wash and clear the windscreen using the controls, how to switch on the rear demister, how to switch on the headlights and fog lights.']],
        ['tip', 'Practise the questions with your instructor and in your own car until you can do them calmly.'],
        ['q', [Q('How many vehicle safety questions are on the driving test?', ['1', '2', '5', 'None'], 1, 'One tell me and one show me.'), Q('What is the result of getting a show me or tell me wrong?', ['An instant fail', 'One driving fault', 'Nothing', 'A retake of the question'], 1, 'A wrong answer is one driving fault. A dangerous action is a serious fault.')]]
      ] }
    ] },
    { id: 'control', t: '2. Car control', d: 'Clutch, gears, steering, moving off and stopping.', pages: [
      { id: 'clutch', t: 'Clutch control and the biting point', min: 5, b: [
        ['p', 'Clutch control is the foundation of manual driving. The **biting point** is where the clutch plates begin to touch and the car wants to move.'],
        ['ul', ['Press the clutch down, select first gear.', 'Set a little gas (engine noise slightly higher).', 'Raise the clutch slowly until you hear the engine note change and feel the car "bite".', 'Hold the clutch still. The car is ready to move.', 'Release the handbrake and bring the clutch up slowly as you press the gas.']],
        ['warn', 'Releasing the clutch too fast causes stalling. Take it slowly.'],
        ['q', [Q('What is the biting point?', ['Where the clutch begins to engage', 'The speed at which the engine is loudest', 'The top of the hill', 'Where the handbrake grips'], 0, 'It is where the clutch starts to engage and the car wants to move.')]]
      ] },
      { id: 'moving-off', t: 'Moving off and stopping safely', min: 5, b: [
        ['p', 'Use the same routine each time: **Prepare, Observe, Move**.'],
        ['ol', ['**Prepare**: gas, clutch to the biting point, select the gear.', '**Observe**: mirrors, signal if it helps, then look over your shoulder for the blind spot.', '**Move**: release the handbrake (if needed), and bring the clutch up smoothly as you press the accelerator.']],
        ['h', 'Stopping'],
        ['ul', ['Check your mirrors, signal if needed, and brake gently.', 'Press the clutch down just before you stop, to avoid stalling.', 'Stop in a safe place. Apply the handbrake and select neutral.']],
        ['q', [Q('What does the "O" stand for in the routine for moving off?', ['Overtake', 'Observe', 'Open', 'Options'], 1, 'Prepare, Observe, Move.')]]
      ] },
      { id: 'gears-steering', t: 'Gears and steering', min: 4, b: [
        ['ul', ['Change gear **before** you reach the hazard, not at it. Use the gear that matches your speed.', 'Hold the wheel at **9 and 3** or **10 and 2**. Use smooth "pull-push" steering for most turns.', 'Do not rest your hand on the gear lever when driving.']],
        ['q', [Q('When should you change gear?', ['In the hazard', 'Before you reach the hazard', 'After the hazard', 'Never'], 1, 'Select the right gear early so you can concentrate on the road.')]]
      ] },
      { id: 'hill-start', t: 'Hill starts', min: 4, b: [
        ['p', 'On a hill you use the handbrake to stop the car rolling back while you find the biting point.'],
        ['dia', 'hill', 'The five stages of a hill start.'],
        ['ol', ['Handbrake on. Clutch down. First gear.', 'Gas up a little. Find the biting point.', 'Mirrors, then blind spot.', 'Release the handbrake slowly as the car starts to move.', 'Release the clutch smoothly and drive off.']],
        ['q', [Q('Why use the handbrake on a hill start?', ['To prevent the car rolling back while you find the biting point', 'To save fuel', 'To make the engine louder', 'To keep the lights on'], 0, 'It holds the car while you find the biting point.')]]
      ] }
    ] },
    { id: 'position', t: '3. Positioning and observation', d: 'Mirrors, signals and lane discipline.', pages: [
      { id: 'msm', t: 'Mirrors, signal, manoeuvre', min: 4, b: [
        ['p', 'The **MSM routine** is the basis of safe driving. For every change of speed or direction: **Mirrors**, **Signal**, **Manoeuvre**. The manoeuvre has the **P**osition, **S**peed and **L**ook (PSL) phases.'],
        ['ul', ['**Mirrors**: look in your interior mirror and door mirror early.', '**Signal**: a clear, timely signal tells others your plan. Cancel it afterwards.', '**Manoeuvre**: position, speed, look. Move only when it is safe.']],
        ['q', [Q('What does MSM stand for?', ['Mirrors, Signal, Manoeuvre', 'Move, Stop, Move', 'Mirrors, Speed, Move', 'Mirror, Stop, Manoeuvre'], 0, 'It is the routine for every change of speed or direction.')]]
      ] },
      { id: 'lane-discipline', t: 'Lane discipline and positioning', min: 4, b: [
        ['dia', 'lanes', 'Mirrors, signal and blind spot before changing lane.'],
        ['ul', ['Drive in the **centre of your lane** and keep left unless you are overtaking or turning right.', 'Check your blind spot before changing lane.', 'Do not straddle lane lines.']],
        ['q', [Q('Where should you drive in your lane?', ['On the line', 'In the centre of the lane', 'Right at the left edge', 'Anywhere'], 1, 'Stay in the centre of your lane.')]]
      ] }
    ] },
    { id: 'junctions', t: '4. Junctions', d: 'Emerging, turning and traffic lights.', pages: [
      { id: 'tjunction', t: 'T-junctions: left and right turns', min: 6, b: [
        ['dia', 'junction', 'Approach slowly, look both ways, and give way to traffic from both directions before turning right.'],
        ['ol', ['**Mirrors, signal**, slow down early, and use the correct gear.', 'Position correctly. For a left turn, stay left. For a right turn, stay left until the junction unless markings say otherwise.', 'Stop at the line if needed. **Look right, left and right again**.', 'Give way. For a right turn, check for oncoming traffic as well.', 'Turn smoothly. Do not cut the corner.']],
        ['q', [Q('You are turning right at a T-junction. You must give way to...', ['Traffic from the right only', 'Traffic from both directions', 'No-one', 'Pedestrians only'], 1, 'Give way to traffic from both directions on the road you are joining.')]]
      ] },
      { id: 'lights-crossroads', t: 'Crossroads and traffic lights', min: 5, b: [
        ['ul', ['At **crossroads**, be ready for traffic from every direction. Use the rules for priority and watch for oncoming vehicles when turning right.', 'At **traffic lights**, slow down on the approach to green. Be ready to stop at amber if you can do so safely.', 'When waiting to turn right at lights, you may wait in the junction if it is safe, but do not block other traffic.']],
        ['q', [Q('You approach a green light. What should you do?', ['Speed up', 'Be ready to stop, as it may change', 'Ignore it', 'Stop immediately'], 1, 'Approach traffic lights at a speed that lets you stop if the light changes.')]]
      ] }
    ] },
    { id: 'roundabouts', t: '5. Roundabouts', d: 'Approach, lanes and signalling.', pages: [
      { id: 'basic', t: 'Basic roundabouts', min: 5, b: [
        ['dia', 'roundabout', 'Give way to traffic from your right.'],
        ['ol', ['Approach slowly, mirrors, and signal as needed.', 'Position: left lane to turn left or go straight, right lane to turn right.', 'Give way to traffic from your right.', 'Go when safe. Watch for cyclists, motorcyclists and long vehicles.', 'Signal left after the exit before yours, and leave.']],
        ['q', [Q('Which signal do you give for the first exit (turning left)?', ['Right', 'Left', 'None, only on the exit', 'Hazard lights'], 1, 'Signal left on approach for the first exit.')]]
      ] },
      { id: 'multilane', t: 'Multi-lane and mini-roundabouts', min: 5, b: [
        ['ul', ['On **multi-lane roundabouts**, read the lane markings and signs early. Stay in your lane, and watch for traffic changing lanes.', '**Mini-roundabouts**: give way to traffic from your right. Do not drive over the centre unless you have to for a larger vehicle.']],
        ['signs', ['Mini-roundabout', 'Roundabout ahead']],
        ['q', [Q('At a mini-roundabout you must...', ['Always go straight', 'Give way to traffic from your right', 'Stop', 'Overtake'], 1, 'The same priority rules apply.')]]
      ] }
    ] },
    { id: 'speed', t: '6. Speed and progress', d: 'Making safe progress, dual carriageways and overtaking.', pages: [
      { id: 'speed-progress', t: 'Appropriate speed and making progress', min: 4, b: [
        ['ul', ['Drive at a speed that suits the **road, traffic and weather**. Do not drive too slowly, and do not hold up traffic without reason.', 'Make **good progress** where it is safe. Examiners mark both unnecessary hesitation and excessive speed.', 'Keep a safe **following distance** (two seconds in dry conditions).']],
        ['dia', 'twosecond', 'Keep a safe gap.'],
        ['q', [Q('What does making progress mean?', ['Driving as fast as possible', 'Driving at an appropriate speed for the conditions', 'Driving slowly', 'Overtaking everything'], 1, 'Driving at a suitable speed for the road and conditions.')]]
      ] },
      { id: 'dual-overtaking', t: 'Dual carriageways and overtaking', min: 5, b: [
        ['ul', ['On a **dual carriageway**, stay in the left lane and overtake on the right when it is safe.', 'Join and leave carefully, using the slip road.', 'Overtake only when you can see far enough, the road ahead is clear, and you can return safely.']],
        ['q', [Q('When may you overtake?', ['When you can see it is safe and legal, with a clear view', 'At a bend', 'At a junction', 'When approaching a level crossing'], 0, 'Only when it is safe, legal and you have a clear view.')]]
      ] }
    ] }
  ]);
})();
