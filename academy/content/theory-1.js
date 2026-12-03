/* DriveSQ Academy: Theory, topics 1 to 7. Written by DriveSQ as general guidance. Check the latest Highway Code and gov.uk. */
(function () {
  var Q = function (q, o, a, w) { return { q: q, o: o, a: a, w: w }; };
  ACAD.add('theory', [
    { id: 'alertness', t: '1. Alertness', d: 'Seeing, concentrating and staying fit to drive.', pages: [
      { id: 'observation', t: 'Observation and awareness', min: 4, b: [
        ['p', 'Good drivers look **all around**, not just ahead. Observation means using your eyes and mirrors to build a picture of what is happening around you so you can plan early.'],
        ['h', 'Mirrors and blind spots'],
        ['ul', ['Check your **interior and door mirrors** regularly, and always before you signal, change speed or change direction.', 'Mirrors do not show everything. The **blind spot** is the area beside and behind you that you cannot see in the mirrors, so look over your shoulder before moving off or changing lane.', 'Look well ahead, around **12 seconds** down the road in towns and further on faster roads, so hazards do not surprise you.']],
        ['dia', 'lanes', 'Check mirrors, signal and look over your shoulder before moving across.'],
        ['h', 'Common mistakes'],
        ['ul', ['Looking only at the car in front.', 'Relying on mirrors alone and missing a motorcyclist or cyclist in the blind spot.', 'Staring at one thing and missing what is happening elsewhere.']],
        ['tip', 'A good habit is **mirror, signal, manoeuvre**. Check, signal if it helps others, then move when it is safe.'],
        ['q', [Q('What is a blind spot?', ['The area you cannot see in your mirrors', 'A dirty part of the windscreen', 'The area under the bonnet', 'A part of the road with no markings'], 0, 'It is the area beside and behind the car that the mirrors do not show, so you must look over your shoulder.'), Q('When should you check your mirrors?', ['Only when reversing', 'Regularly, and before signalling or changing speed or direction', 'Only on motorways', 'Only when another car hoots'], 1, 'Check often and before any change of speed or direction.')]]
      ] },
      { id: 'distractions', t: 'Distractions and mobile phones', min: 4, b: [
        ['p', 'Anything that takes your attention from the road is a risk. Taking your eyes off the road for just a few seconds at 30 mph means you travel a long way without looking.'],
        ['h', 'The law on phones'],
        ['ul', ['It is illegal to **hold and use** a phone or similar device while driving, including when stopped at traffic lights or in queuing traffic.', 'The penalty is **6 penalty points and a fine**. New drivers who reach 6 points within two years of passing lose their licence.', 'You may use a hands-free system if it is set up safely, but any call can still distract you. Do not use it if it affects your concentration.']],
        ['h', 'Other distractions'],
        ['ul', ['Sat navs and screens: set them **before you drive**, and only follow audio directions if you can without distraction.', 'Eating, drinking, smoking, music, loud passengers and pets.', 'Looking at accidents or roadside scenes.']],
        ['warn', 'Never read, write or text while driving. If you need to use a phone, find a safe place to stop first. Not on the hard shoulder of a motorway, unless it is an emergency.'],
        ['q', [Q('You are stopped at traffic lights. Can you hold and use your phone?', ['Yes, you are not moving', 'No, it is still illegal to hold and use it', 'Yes, if you are in a queue', 'Yes, if you are alone'], 1, 'The law applies even when stationary at lights or in a queue.'), Q('When should you set up your sat nav?', ['While driving at low speed', 'Before you start your journey', 'At the first junction', 'When you are lost'], 1, 'Set it up before you set off so you are not distracted.')]]
      ] },
      { id: 'fatigue-alcohol-drugs', t: 'Tiredness, alcohol, drugs and medicine', min: 5, b: [
        ['p', 'Your driving is only as good as your condition. Tiredness, alcohol, drugs and some medicines slow your reactions and affect your judgement.'],
        ['h', 'Tiredness'],
        ['ul', ['Plan to take a **break of at least 15 minutes every two hours** on long journeys.', 'Warning signs: yawning, heavy eyes, difficulty concentrating, drifting in your lane.', 'If you feel sleepy, find a safe place and stop. Fresh air and caffeine are only a very short-term help. A short nap, ideally about 15 minutes, is more effective.']],
        ['h', 'Alcohol'],
        ['ul', ['The drink-drive limit is **80 mg of alcohol per 100 ml of blood** in England, Wales and Northern Ireland, and lower in Scotland.', 'Alcohol affects everyone differently, and you cannot tell how many units put you over the limit. The safest rule is **none**.', 'A drink-drive conviction can mean at least a **12-month ban**, a large fine and possibly prison.']],
        ['h', 'Drugs and medicines'],
        ['ul', ['It is an offence to drive with certain **illegal drugs** above the legal limit, and also if a drug makes you unfit to drive.', 'Many prescribed and over-the-counter medicines cause drowsiness. Read the label and ask your doctor or pharmacist.']],
        ['q', [Q('How often should you plan a break on a long journey?', ['Every 5 hours', 'At least every two hours', 'Only when you feel tired', 'Never, if you drink coffee'], 1, 'Take a break of at least 15 minutes every two hours.'), Q('What is the safest advice about alcohol and driving?', ['Have one drink only', 'Wait an hour after drinking', 'Do not drink any alcohol if you are driving', 'Drink coffee afterwards'], 2, 'Alcohol affects everyone differently. The safest advice is not to drink at all if you are driving.')]]
      ] }
    ] },
    { id: 'attitude', t: '2. Attitude', d: 'Consideration, patience and sharing the road safely.', pages: [
      { id: 'consideration', t: 'Being considerate and patient', min: 4, b: [
        ['p', 'Your attitude affects everyone. Calm, patient and courteous driving reduces accidents and stress for you and others.'],
        ['ul', ['**Be patient.** Do not rush slow drivers, learners or large vehicles. Do not tailgate or flash your lights to intimidate.', '**Give way** when it helps traffic flow, for example letting someone out at a narrow gap, but only when it is safe and clear.', 'Use your **horn** only to warn others of your presence. Do not use it aggressively, or when stationary, and not in built-up areas between **11:30 pm and 7:00 am** (unless another vehicle poses a danger).', 'Do not **react to road rage**. If someone is aggressive, stay calm, do not retaliate, and keep a safe distance.']],
        ['h', 'Speed and attitude'],
        ['p', 'Choose a speed that suits the **conditions**, not only the speed limit. The limit is a maximum, not a target.'],
        ['q', [Q('When may you use your horn?', ['To show you are annoyed', 'To warn other road users of your presence', 'To greet someone', 'When stopped in traffic'], 1, 'Use the horn only to warn others of your presence, not to show anger.'), Q('What should you do if another driver acts aggressively?', ['Drive faster to get away', 'Stay calm, keep your distance and do not retaliate', 'Brake suddenly in front of them', 'Flash your lights back'], 1, 'Do not retaliate. Stay calm and keep away.')]]
      ] },
      { id: 'sharing', t: 'Sharing the road: following distance and priority', min: 4, b: [
        ['p', 'Roads are shared by many different users. Good attitude includes leaving space, giving way properly and not forcing your way through.'],
        ['ul', ['Keep a safe **gap** behind the vehicle in front. The two-second rule is a good guide in dry weather.', 'On **narrow roads**, if there is an obstacle on your side, give way to oncoming traffic. If you are going uphill, the vehicle going downhill usually has priority, but be sensible and make way where you can.', 'Do not **undertake** unless the traffic in the lane on your right is moving slower than you, such as in queues.', 'Give **way to emergency vehicles** with blue lights and sirens when it is safe to do so, but do not break the law or mount a kerb to do it.']],
        ['dia', 'twosecond', 'Keep a safe gap so you have time to react.'],
        ['q', [Q('Which gap is a good guide in good conditions?', ['One second', 'Two seconds', 'Half a second', 'Ten seconds'], 1, 'Use the two-second rule on dry roads and double it in the wet.'), Q('An ambulance with blue lights is behind you. What should you do?', ['Speed up', 'Pull over safely and let it pass, without breaking the law', 'Stop suddenly where you are', 'Ignore it'], 1, 'Move over safely when you can, without committing an offence or endangering others.')]]
      ] }
    ] },
    { id: 'vehicle', t: '3. Safety and your vehicle', d: 'Keeping your car safe, legal and economical.', pages: [
      { id: 'daily-checks', t: 'Daily checks: tyres, oil, coolant, lights', min: 5, b: [
        ['p', 'Before a long journey and regularly, check your vehicle is safe. The examiner also asks you **show me, tell me** questions on your driving test.'],
        ['tbl', ['Check', 'What to look for'], [['Tyres', 'Legal minimum tread is **1.6 mm** across the central three-quarters. No cuts, bulges or objects. Correct pressure, including the spare if you carry one.'], ['Oil', 'Level between the minimum and maximum marks on the dipstick, with the car on level ground.'], ['Coolant', 'Level between the min and max marks when cold. Never open the cap when the engine is hot.'], ['Brake fluid', 'Level between the marks. A drop may mean a leak.'], ['Screenwash', 'Topped up, and wipers in good condition.'], ['Lights and indicators', 'All working: headlights, brake lights, indicators, fog lights, hazard lights.'], ['Horn', 'Works.'], ['Steering and brakes', 'Steering is not stiff or loose. Brakes feel firm and the car does not pull to one side.']]],
        ['warn', 'Driving with illegal or defective tyres can mean a fine of up to **£2,500 and 3 penalty points for each tyre**.'],
        ['tip', 'Tyre pressures are in your handbook. Check them when the tyres are **cold**, and adjust for heavy loads.'],
        ['q', [Q('What is the legal minimum tyre tread depth for a car?', ['1 mm', '1.6 mm', '3 mm', '5 mm'], 1, 'The legal minimum is 1.6 mm across the central three-quarters of the tyre.'), Q('When should you check tyre pressures?', ['When the tyres are hot', 'When the tyres are cold', 'Only at the MOT', 'Never, the garage does it'], 1, 'Check when cold for an accurate reading.')]]
      ] },
      { id: 'restraints-legal', t: 'Seat belts, child restraints and legal checks', min: 5, b: [
        ['h', 'Seat belts'],
        ['ul', ['The **driver** must make sure that all passengers **under 14** wear a seat belt or use a suitable child restraint.', 'Passengers aged 14 and over are responsible for wearing their own seat belts.', 'Adjust your **head restraint** so the centre is level with your eyes or the top of your ears to help prevent whiplash.']],
        ['h', 'Children'],
        ['ul', ['Children must use the correct child car seat until they are **12 years old or 135 cm tall**, whichever comes first.', 'Never use a rear-facing baby seat in the front seat if the airbag is active.']],
        ['h', 'MOT, tax and insurance'],
        ['ul', ['Cars need an **MOT** every year once they are three years old.', 'You must have at least **third-party insurance**.', 'You must have **vehicle tax**, or have made a SORN declaration if the vehicle is off the road.']],
        ['q', [Q('Who is responsible for passengers under 14 wearing seat belts?', ['The passengers themselves', 'The driver', 'The front seat passenger', 'Nobody'], 1, 'The driver is legally responsible for passengers under 14.'), Q('When does a car usually need its first MOT?', ['After 1 year', 'After 3 years', 'After 5 years', 'It never does'], 1, 'Cars need an MOT every year once they are three years old.')]]
      ] },
      { id: 'warning-lights-eco', t: 'Warning lights, ADAS and eco-driving', min: 5, b: [
        ['h', 'Dashboard warning lights'],
        ['ul', ['**Red** lights usually mean stop safely as soon as you can, for example oil pressure, brake system or overheating engine.', '**Amber** or **yellow** lights mean something needs attention soon, for example engine management or ABS.', '**Green or blue** lights are usually information, for example headlights or cruise control on.']],
        ['h', 'Driver-assistance systems (ADAS)'],
        ['p', 'Cruise control, lane-keeping assist and automatic emergency braking help you, but **you are always responsible** for the vehicle. Learn how they work from the handbook, and do not rely on them completely.'],
        ['h', 'Eco-driving'],
        ['ul', ['Drive smoothly. Accelerate gently and anticipate to avoid harsh braking.', 'Keep tyres at the correct pressure.', 'Remove roof racks and heavy items you do not need.', 'Turn the engine off if stopped for a long time, where it is safe.', 'Use the highest suitable gear.']],
        ['q', [Q('A red warning light comes on while you are driving. What is the safest action?', ['Ignore it until the end of your journey', 'Stop safely as soon as you can and check', 'Drive faster', 'Switch off the dashboard'], 1, 'Red lights usually mean a serious problem. Stop safely and check.'), Q('Which habit helps you save fuel?', ['Harsh braking and acceleration', 'Smooth, gentle driving', 'Underinflated tyres', 'Keeping a roof rack on'], 1, 'Smooth driving and correct tyre pressures save fuel.')]]
      ] }
    ] },
    { id: 'margins', t: '4. Safety margins', d: 'Stopping distances and driving safely in all conditions.', pages: [
      { id: 'stopping-distances', t: 'Stopping distances and the two-second rule', min: 5, b: [
        ['p', 'Your **stopping distance** is your **thinking distance** (how far you travel while you react) plus your **braking distance** (how far you travel while braking).'],
        ['dia', 'stopping', 'Highway Code stopping distances for a typical car in good dry conditions.'],
        ['tbl', ['Speed', 'Thinking', 'Braking', 'Total'], [['20 mph', '6 m', '6 m', '12 m'], ['30 mph', '9 m', '14 m', '23 m'], ['40 mph', '12 m', '24 m', '36 m'], ['50 mph', '15 m', '38 m', '53 m'], ['60 mph', '18 m', '55 m', '73 m'], ['70 mph', '21 m', '75 m', '96 m']]],
        ['ul', ['In the **wet** your braking distance is at least **double**, and on **ice** it can be up to **ten times** longer.', 'Use the **two-second rule** in good conditions, and **four seconds** (or more) in the wet.']],
        ['dia', 'twosecond', 'Pick a fixed point, and count when the car in front passes it.'],
        ['tip', 'Try the **Stopping distance calculator** in the Tools section.'],
        ['q', [Q('What is the stopping distance at 30 mph in good conditions?', ['9 metres', '14 metres', '23 metres', '36 metres'], 2, 'Thinking distance 9 m plus braking distance 14 m is 23 m.'), Q('In wet conditions, your braking distance is...', ['The same', 'At least double', 'Half', 'Ten times shorter'], 1, 'In the wet, stopping distances are at least double.')]]
      ] },
      { id: 'weather', t: 'Rain, fog, ice, snow, wind and glare', min: 6, b: [
        ['h', 'Rain and aquaplaning'],
        ['ul', ['Slow down and increase your gap. Use dipped headlights if visibility is poor.', '**Aquaplaning** is when the tyres ride up on a layer of water and lose grip. Ease off the accelerator and let the car slow down. Do not brake hard.']],
        ['h', 'Fog'],
        ['ul', ['Use dipped headlights. Use **fog lights** only when visibility is seriously reduced, generally less than **100 metres**, and turn them off when it improves.', 'Do not tailgate. Slow down and be ready to stop.']],
        ['h', 'Ice and snow'],
        ['ul', ['Clear all snow and ice from the windows, lights and roof before you set off.', 'Drive in the highest gear that is suitable. Use gentle steering, braking and acceleration.', 'Leave at least **ten times** the normal gap on ice.']],
        ['h', 'Wind and glare'],
        ['ul', ['Be careful on open roads, bridges and when passing large vehicles in strong winds. Give cyclists and motorcyclists extra room.', 'In bright sun, use the **sun visor** and sunglasses. Slow down if you cannot see.']],
        ['q', [Q('When should you use fog lights?', ['Whenever it is cloudy', 'When visibility is seriously reduced, generally under 100 metres', 'At night only', 'When it rains'], 1, 'Use them in seriously reduced visibility and turn them off when it improves.'), Q('If your car aquaplanes, what should you do?', ['Brake hard', 'Ease off the accelerator and let the speed drop', 'Accelerate', 'Turn the wheel sharply'], 1, 'Ease off smoothly to let the tyres regain grip.')]]
      ] },
      { id: 'skids-braking', t: 'Skids, ABS and braking safely', min: 4, b: [
        ['ul', ['Skids are usually caused by **driver error**: braking too hard, speeding or harsh steering.', 'If the rear of the car skids, ease off the accelerator, and steer **into the skid** (the direction the rear is sliding) to straighten up.', 'If your car has **ABS**, brake firmly and keep the pedal pressed. The pedal pulsing is normal. Do not pump the brakes.', 'Without ABS, brake early and gently, and release if the wheels lock.']],
        ['tip', 'Brake earlier on wet and slippery surfaces so you do not need to brake hard.'],
        ['q', [Q('What should you do in a skid?', ['Brake harder', 'Ease off and steer into the skid', 'Accelerate', 'Turn the wheel the other way'], 1, 'Ease off the accelerator and steer in the direction of the skid.'), Q('Your ABS pedal pulses when braking hard. What does this mean?', ['The brakes have failed', 'The ABS is working. Keep braking firmly', 'You should pump the pedal', 'The tyres are flat'], 1, 'Pulsing is normal when ABS is working.')]]
      ] }
    ] },
    { id: 'hazards', t: '5. Hazard awareness', d: 'Spotting and planning for hazards early.', pages: [
      { id: 'hazard-basics', t: 'What is a hazard? Anticipation and planning', min: 4, b: [
        ['p', 'A **hazard** is anything that might require you to change speed or direction. A **developing hazard** is one that will. Look for clues early, such as a ball rolling into the road (a child may follow), or a car signalling and slowing.'],
        ['ul', ['**Static hazards**: parked cars, road works, bends, junctions.', '**Moving hazards**: pedestrians, cyclists, other vehicles pulling out.', 'Slow down early and give yourself options.']],
        ['h', 'Hazard perception test'],
        ['p', 'The hazard perception part of the theory test has **14 video clips** and **15 scoring hazards**. You click when you see a developing hazard. The pass mark is **44 out of 75**. Do not click repeatedly. Click once, then again if the hazard develops.'],
        ['q', [Q('What is a developing hazard?', ['Something that might make you change speed or direction', 'A parked car', 'A road sign', 'Any red vehicle'], 0, 'A developing hazard is one that will require you to act.'), Q('What is the hazard perception pass mark?', ['40 out of 75', '44 out of 75', '50 out of 75', '57 out of 75'], 1, 'For the car test the pass mark is 44 out of 75.')]]
      ] },
      { id: 'junctions-bends', t: 'Junctions, bends and parked cars', min: 4, b: [
        ['ul', ['Approach **junctions** slowly. Look right, left and right again, and take extra care at junctions with restricted visibility.', 'On **bends**, slow down before the bend, not in it. Do not cut the corner.', 'Beware of **parked cars**. Doors may open, and pedestrians may step out. Leave enough room.', 'Slow down for **road works**, follow signs and be patient.']],
        ['dia', 'junction', 'Approach slowly, look both ways, and give way to traffic from both directions.'],
        ['q', [Q('When should you slow down for a bend?', ['In the bend', 'Before the bend', 'After the bend', 'Never'], 1, 'Slow down on the approach, before the bend.')]]
      ] },
      { id: 'night-crossings', t: 'Night driving, level crossings and trams', min: 5, b: [
        ['h', 'Night driving'],
        ['ul', ['Use dipped headlights from sunset to sunrise. Dip them for oncoming traffic and when following another vehicle.', 'Reduce speed. You should be able to stop within the distance you can see to be clear.']],
        ['h', 'Level crossings'],
        ['ul', ['Stop at red lights and when the barriers are down. Never zigzag around barriers.', 'Do not stop on a crossing. If you break down on one, get everyone out and away, and call the railway signal operator using the phone on the crossing.']],
        ['h', 'Trams'],
        ['ul', ['Trams cannot swerve and take a long time to stop. Do not drive on or block the tram tracks. Give way to trams.']],
        ['q', [Q('What should you do if your vehicle breaks down on a level crossing?', ['Wait in the car', 'Get everyone out and away and phone the signal operator', 'Try to push the car off', 'Open the barrier'], 1, 'Get everyone out and clear, then call the railway signal operator.'), Q('When should you use dipped headlights?', ['Only in fog', 'From sunset to sunrise and in poor visibility', 'Never in towns', 'Only on motorways'], 1, 'Use them in the dark and when visibility is poor.')]]
      ] }
    ] },
    { id: 'vulnerable', t: '6. Vulnerable road users', d: 'Pedestrians, cyclists, motorcyclists, horse riders and more.', pages: [
      { id: 'pedestrians', t: 'Pedestrians and crossings', min: 5, b: [
        ['p', 'The Highway Code puts those who can cause the **greatest harm** at the top of the responsibility ladder, so drivers have a duty of care to pedestrians and cyclists.'],
        ['ul', ['When turning into or out of a junction, **give way** to pedestrians who are crossing or waiting to cross.', 'Give way to pedestrians **waiting to cross at a zebra crossing**.', 'Take extra care near **schools, bus stops, shops and parked ice-cream vans**, where children may run out.', 'Look out for older people and people with disabilities who may take longer to cross. Red and white canes mean a deaf and blind pedestrian.']],
        ['h', 'Types of crossing'],
        ['tbl', ['Crossing', 'What to do'], [['Zebra', 'Slow down and stop for anyone waiting or crossing. No overtaking in the zig-zag area.'], ['Pelican', 'Stop on red. On flashing amber you must give way to pedestrians on the crossing, and go if it is clear.'], ['Puffin', 'Sensors detect people. Stop on red. Wait for the green.'], ['Toucan', 'Cyclists and pedestrians cross together. Treat as a pelican/puffin.'], ['Pegasus', 'For horse riders. Stop on red.']]],
        ['dia', 'zebra', 'Slow down and be ready to stop.'],
        ['q', [Q('At a zebra crossing, a pedestrian is waiting. What should you do?', ['Carry on', 'Slow down and stop to let them cross', 'Sound your horn', 'Flash your lights'], 1, 'Give way to pedestrians waiting to cross.'), Q('At a pelican crossing the amber light is flashing. What do you do?', ['Stop whatever happens', 'Give way to pedestrians on the crossing, then go if clear', 'Speed up', 'Sound the horn'], 1, 'You must give way to pedestrians still on the crossing.')]]
      ] },
      { id: 'cyclists-motorcyclists', t: 'Cyclists, motorcyclists and horse riders', min: 5, b: [
        ['h', 'Cyclists'],
        ['ul', ['When overtaking, leave at least **1.5 metres** at speeds up to 30 mph, and more at higher speeds.', 'Do not cut across a cyclist when turning left. Check your mirror and blind spot first.', 'Open car doors with your **far hand** (the "Dutch reach") so you look over your shoulder and see cyclists.']],
        ['h', 'Motorcyclists'],
        ['ul', ['They are small and can be hidden in your blind spot. Look twice at junctions.', 'Be careful on wet roads and gravel where they can skid more easily.']],
        ['h', 'Horse riders'],
        ['ul', ['Pass at **no more than 10 mph**, leave at least **2 metres**, and do not rev or sound your horn.']],
        ['q', [Q('How much room should you give a cyclist when overtaking at up to 30 mph?', ['At least 0.5 metres', 'At least 1.5 metres', 'At least 5 metres', 'None'], 1, 'Leave at least 1.5 metres, and more at higher speeds.'), Q('How should you pass a horse?', ['Quickly and loudly', 'Slowly, at no more than 10 mph, leaving at least 2 metres', 'By sounding your horn', 'Without slowing'], 1, 'Slow down, give plenty of room and do not startle the horse.')]]
      ] },
      { id: 'children-elderly-animals', t: 'Children, older people, disabled people and animals', min: 4, b: [
        ['ul', ['**Children** are hard to predict. Slow down near schools, parks and play areas. School crossing patrols (lollipop signs) mean you must stop.', '**Older people** may have poor hearing or sight, and may need more time to cross.', '**Disabled pedestrians** may use mobility scooters or wheelchairs on the road. Allow extra space and time.', '**Animals**: slow down for animals on the road, and stop if necessary. Do not sound your horn or rev your engine. Pass with great care.']],
        ['q', [Q('A school crossing patrol shows a "stop children" sign. What must you do?', ['Slow down', 'Stop', 'Carry on if clear', 'Sound your horn'], 1, 'You must stop and wait until the sign is lowered and the children are clear.')]]
      ] }
    ] },
    { id: 'other-vehicles', t: '7. Other types of vehicle', d: 'Sharing the road with buses, lorries, trams and emergency vehicles.', pages: [
      { id: 'large-vehicles', t: 'Large vehicles, buses and trams', min: 4, b: [
        ['ul', ['Large vehicles need **more room** to turn. They may move to the right before turning left. Do not move into the gap on their left.', 'Stay well back. If you cannot see the driver\'s mirrors, they cannot see you.', 'Give way to a **bus** pulling out from a bus stop if you can do so safely.', 'Do not overtake a large vehicle at a junction.']],
        ['q', [Q('A lorry signals left but pulls out to the right. What should you do?', ['Squeeze past on the left', 'Hang back. It needs room to swing', 'Overtake on the right', 'Sound your horn'], 1, 'Large vehicles may need to move out before turning. Do not move into the gap.')]]
      ] },
      { id: 'emergency-slow', t: 'Emergency vehicles and slow-moving vehicles', min: 4, b: [
        ['ul', ['When an **emergency vehicle** with flashing blue lights approaches, stay calm, check your mirrors and pull over safely. Do not mount a kerb or run a red light unless directed by police.', 'Be patient behind **slow-moving vehicles** such as farm vehicles. Do not overtake unless it is safe.', 'Take care around **motorcycles, mobility scooters and electric vehicles**. Electric cars are quiet, so pedestrians may not hear them.']],
        ['q', [Q('An emergency vehicle is approaching with blue lights. You are at a red traffic light. What do you do?', ['Run the red light', 'Stay put, unless a police officer directs you', 'Reverse', 'Mount the kerb'], 1, 'Do not break the law. Move over only if it is safe and legal.')]]
      ] }
    ] }
  ]);
})();
