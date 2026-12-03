/* DriveSQ Academy: Theory, topics 8 to 14. General guidance written by DriveSQ. Check the latest Highway Code and gov.uk. */
(function () {
  var Q = function (q, o, a, w) { return { q: q, o: o, a: a, w: w }; };
  ACAD.add('theory', [
    { id: 'handling', t: '8. Vehicle handling', d: 'Controlling your car in all kinds of conditions.', pages: [
      { id: 'controls', t: 'Steering, clutch, gears and braking', min: 5, b: [
        ['ul', ['**Steering:** hold the wheel firmly with both hands. Use smooth, gradual movements, and do not cross hands when turning at speed.', '**Clutch and gears:** press the clutch fully down to change gear. Use the right gear for your speed and the road. Do not coast with the clutch down or in neutral.', '**Braking:** brake early and gently. Use the engine (a lower gear) to slow down on long descents.', '**Automatics:** use the right foot only for accelerator and brake. Select P (park) or apply the handbrake when stopped.']],
        ['h', 'Braking technique'],
        ['p', 'Look ahead, ease off the accelerator, then brake progressively. Finish braking before a bend so you can steer smoothly through it.'],
        ['tip', 'Smooth control is the key skill. Aim for gentle, progressive use of every control.'],
        ['q', [Q('Why should you not coast with the clutch pressed down?', ['It wastes fuel', 'You have less control and braking', 'It damages the tyres', 'It is quieter'], 1, 'You lose engine braking and control.'), Q('What is the best way to slow on a long downhill?', ['Brake continuously', 'Use a lower gear', 'Coast in neutral', 'Switch the engine off'], 1, 'A lower gear gives engine braking and stops the brakes overheating.')]]
      ] },
      { id: 'hills-parking', t: 'Hills, parking and reversing', min: 4, b: [
        ['ul', ['When **parking uphill** next to a kerb, turn the wheels **away** from the kerb. When **parking downhill**, turn the wheels **towards** the kerb. Use the handbrake and leave the car in gear.', '**Reversing:** go slowly, look all round, and check for pedestrians. Use a reversing assistant carefully, but still look.']],
        ['dia', 'parallel', 'Reverse slowly and look all round.'],
        ['q', [Q('You park downhill next to a kerb. Which way should you turn the wheels?', ['Away from the kerb', 'Towards the kerb', 'Straight ahead', 'It does not matter'], 1, 'Turn the wheels towards the kerb so the car stops against it if it rolls.')]]
      ] },
      { id: 'ev-hybrid', t: 'Electric and hybrid cars', min: 4, b: [
        ['ul', ['**Regenerative braking** slows the car when you lift off the accelerator and recovers energy. It can feel different from normal engine braking.', 'Electric cars are **very quiet**. Pedestrians and cyclists may not hear you, so take extra care at low speeds.', 'Charge safely, use the correct cable and do not block charging bays.', 'Plan long journeys around charging stops.']],
        ['q', [Q('Why should you take extra care in an electric car at low speeds?', ['They are fast', 'They are quiet and others may not hear you', 'They have no brakes', 'They are heavier'], 1, 'The quiet motor means pedestrians may not hear you coming.')]]
      ] }
    ] },
    { id: 'motorway', t: '9. Motorway rules', d: 'Joining, driving on and leaving motorways safely.', pages: [
      { id: 'joining-lanes', t: 'Joining, lanes and overtaking', min: 5, b: [
        ['ul', ['Learner drivers may use motorways only with an **approved driving instructor** in a car with dual controls. Check the current rules.', 'On the slip road, **build up speed** to match the traffic, check your mirrors and signal, then merge when there is a gap.', 'Keep in the **left lane** unless you are overtaking. Overtake on the **right**. Return to the left lane when safe.', 'The national speed limit for cars is **70 mph**. Keep a safe gap.']],
        ['dia', 'motorwayjoin', 'Match the speed on the slip road and merge into a gap.'],
        ['q', [Q('Which lane do you use on a motorway when not overtaking?', ['The right lane', 'The left lane', 'Any lane', 'The hard shoulder'], 1, 'Keep left unless overtaking.'), Q('On a slip road you should...', ['Stop and wait', 'Build up speed to match the traffic and merge', 'Reverse', 'Drive on the hard shoulder'], 1, 'Match the speed of traffic and merge smoothly.')]]
      ] },
      { id: 'breakdown-smart', t: 'Breakdowns, smart motorways and signs', min: 5, b: [
        ['ul', ['The **hard shoulder** is for emergencies only. If you break down, signal left, pull on to it, and stop as far to the left as you can.', 'Leave the vehicle by the **left-hand side**, with passengers, and wait behind the barrier. Call **National Highways** or the emergency services.', 'On **smart motorways**, if you cannot reach an emergency area, use hazard lights and, if safe, get out on the left and behind the barrier.', 'A **red X** over a lane means it is closed. Never drive in a lane under a red X.', 'Do not reverse, make a U-turn or drive against the traffic.']],
        ['warn', 'A red X above a lane means it is closed to traffic. Do not use it, and move out of it as soon as it is safe.'],
        ['q', [Q('A red X is shown above your lane on a motorway. What should you do?', ['Continue in that lane', 'Move out of the lane when it is safe', 'Stop in the lane', 'Speed up'], 1, 'A red X means the lane is closed. Move out as soon as it is safe.')]]
      ] }
    ] },
    { id: 'rules', t: '10. Rules of the road', d: 'Speed limits, priority, junctions, parking and traffic lights.', pages: [
      { id: 'speed-limits', t: 'Speed limits', min: 4, b: [
        ['tbl', ['Road', 'Cars and motorcycles'], [['Built-up areas with street lights', '30 mph (unless signs show otherwise)'], ['Single carriageway', '60 mph'], ['Dual carriageway', '70 mph'], ['Motorway', '70 mph']]],
        ['p', 'These are **maximum** limits. Cars towing trailers are limited to 50 mph on single carriageways and 60 mph on dual carriageways and motorways.'],
        ['signs', ['20 mph speed limit', '30 mph speed limit', '40 mph speed limit', '50 mph speed limit', '60 mph speed limit', 'National speed limit']],
        ['q', [Q('What is the speed limit for a car on a single carriageway?', ['50 mph', '60 mph', '70 mph', '40 mph'], 1, 'The national speed limit is 60 mph on single carriageways.')]]
      ] },
      { id: 'priority-overtaking', t: 'Priority, junctions and overtaking', min: 5, b: [
        ['ul', ['Give way when you see a **give way** sign or line. Stop at a **stop** sign.', 'At **roundabouts**, give way to traffic from your right.', 'Do not **overtake** at junctions, bends, the brow of a hill, level crossings or where you cannot see far enough.', 'Overtake only when it is **safe, legal and necessary**, and you have a clear view.']],
        ['dia', 'roundabout', 'Give way to traffic from your right at a roundabout.'],
        ['q', [Q('At a roundabout, you give way to...', ['Traffic from the left', 'Traffic from the right', 'The fastest vehicle', 'No-one'], 1, 'Give way to traffic from your right, already on the roundabout.')]]
      ] },
      { id: 'lights-parking', t: 'Traffic lights, parking and special areas', min: 5, b: [
        ['ul', ['**Red** means stop. **Red and amber** means stop (get ready). **Green** means go if the way is clear. **Amber** means stop, unless you are so close that stopping might cause an accident.', 'Traffic lights that are not working should be treated as an **unmarked junction**.', 'Do not park within **10 metres (32 feet)** of a junction, on zig-zag lines, or where you block drives or dropped kerbs.', '**Yellow box junctions**: do not enter unless your exit is clear. You may wait in the box to turn right if you are only blocked by oncoming traffic.', '**Bus lanes**: do not drive in a bus lane during its hours of operation.']],
        ['q', [Q('The traffic lights are out of order. What should you treat the junction as?', ['A stop', 'An unmarked junction', 'A roundabout', 'A one-way road'], 1, 'Take great care and treat it as an unmarked junction.')]]
      ] }
    ] },
    { id: 'signs', t: '11. Road and traffic signs', d: 'Signs, signals and road markings.', pages: [
      { id: 'sign-shapes', t: 'Sign shapes, colours and meanings', min: 4, b: [
        ['p', 'You can tell a lot from a sign\'s **shape and colour** before you read it. **Circles give orders**, **triangles warn**, and **rectangles give information**.'],
        ['tbl', ['Shape / colour', 'Meaning'], [['Red circle', 'Prohibition. Something you must not do.'], ['Blue circle', 'A positive instruction. Something you must do.'], ['Red triangle', 'Warning of a hazard ahead.'], ['Blue rectangle', 'Information.'], ['Green or white (with blue/white)', 'Direction or road information.']]],
        ['signs', ['Stop', 'Give way', 'No entry', 'Ahead only', 'Turn left ahead', 'Keep left']],
        ['tip', 'See all signs with their meanings in **DriveSQ Theory > Road signs**.'],
        ['q', [Q('What shape are warning signs?', ['Circles', 'Triangles', 'Octagons', 'Squares'], 1, 'Triangles warn of hazards ahead.')]]
      ] },
      { id: 'markings-signals', t: 'Road markings and signals', min: 4, b: [
        ['ul', ['A **broken white line** along the road shows the centre or lane edge. A **solid white line** means do not cross it unless necessary.', '**Double white lines**: if the line nearest you is solid, you must not cross it to overtake.', '**Yellow lines** show waiting restrictions. **Double yellow** means no waiting at any time.', '**Zig-zag lines** at crossings mean no parking and no overtaking.', '**Police and traffic officer signals** must be obeyed.']],
        ['q', [Q('A double yellow line at the road edge means...', ['No waiting at any time, unless signs say otherwise', 'Waiting allowed at weekends', 'Parking for disabled drivers', 'Taxi rank'], 0, 'No waiting at any time unless a sign says otherwise.')]]
      ] }
    ] },
    { id: 'documents', t: '12. Essential documents', d: 'Licences, insurance, MOT and legal requirements.', pages: [
      { id: 'licence', t: 'Provisional and full licences, L plates and penalty points', min: 5, b: [
        ['ul', ['You can apply for a **provisional licence** from **15 years and 9 months**, and drive a car from age **17** (or 16 if you get certain disability payments).', 'As a learner, you must display **L plates** (or D plates in Wales) and be supervised by someone aged **21 or over** who has held a full licence for at least **3 years** for that type of vehicle.', 'After you pass your test, the **New Drivers Act** means your licence is revoked if you get **6 or more penalty points within two years**.', 'You can be disqualified if you reach **12 points within 3 years**.', 'You must be able to read a number plate from **20 metres**.']],
        ['q', [Q('How many penalty points within two years will see a new driver lose their licence?', ['3', '6', '9', '12'], 1, 'New drivers who reach 6 points within two years of passing lose their licence.'), Q('From what age can you drive a car as a learner (usually)?', ['16', '17', '18', '21'], 1, 'Usually 17, or 16 if you receive certain disability payments.')]]
      ] },
      { id: 'insurance-mot-tax', t: 'Insurance, MOT, tax and logbook', min: 4, b: [
        ['ul', ['**Insurance**: you must have at least third-party cover. Driving without it can mean a fine, points and the vehicle being seized.', '**MOT**: needed every year once a car is 3 years old, to show it meets minimum safety and emission standards.', '**Vehicle tax (VED)**: must be paid, or the vehicle declared off the road (**SORN**).', '**V5C logbook**: tells you who the registered keeper is. Update it when you move or sell.', 'Tell the **DVLA** about medical conditions that may affect your driving.']],
        ['q', [Q('What does SORN mean?', ['Safe off-road notification: the vehicle is not on the road', 'Special on-road number', 'Statutory owner record', 'Speed over road number'], 0, 'A Statutory Off Road Notification shows the vehicle is kept off the road.')]]
      ] }
    ] },
    { id: 'incidents', t: '13. Incidents, accidents and emergencies', d: 'What to do if something goes wrong.', pages: [
      { id: 'accidents-first-aid', t: 'Accidents, first aid and breakdowns', min: 6, b: [
        ['h', 'At the scene of an accident'],
        ['ol', ['**Stop** and switch on your hazard lights. Switch off the engines.', 'Warn other traffic and keep everyone **away from danger**.', 'Call **999** if anyone is injured or there is danger.', 'Give **first aid** if you are trained and it is safe. Do not move injured people unless they are in immediate danger. Do not remove a motorcyclist\'s helmet unless it is essential.', 'Exchange **details**: name, address, vehicle registration and insurer. Report to the police if you cannot, within 24 hours.']],
        ['h', 'Breakdowns'],
        ['ul', ['Pull over as far to the left as possible, with hazard lights on. Use a **warning triangle** at least 45 metres behind (not on a motorway).', 'On a **motorway**, use the emergency phone and follow the rules for breakdowns.']],
        ['h', 'Fire and tunnels'],
        ['ul', ['If your car is on fire, get everyone out and away, then call 999.', 'In a **tunnel**, switch on dipped headlights, follow signs, and do not reverse or stop except in an emergency.']],
        ['q', [Q('What is the first thing to do at an accident scene?', ['Move the injured', 'Switch on hazard lights and stop safely', 'Take photographs', 'Drive on'], 1, 'Make the scene safe first: hazard lights and engine off.'), Q('How far behind a broken-down car on an ordinary road should a warning triangle be placed?', ['5 metres', 'At least 45 metres', '200 metres', 'No distance'], 1, 'At least 45 metres behind, except on motorways.')]]
      ] }
    ] },
    { id: 'loading', t: '14. Vehicle loading', d: 'Carrying loads, passengers and towing safely.', pages: [
      { id: 'loads-towing', t: 'Loads, roof racks, passengers and towing', min: 5, b: [
        ['ul', ['Loads must be **secure**, stable and not stick out dangerously. Heavy items go low and close to the car\'s centre.', 'A heavy load can make the car **harder to steer and stop**. Adjust your **tyre pressures** and headlights as the handbook says.', 'A **roof rack or box** affects handling and fuel use. Remove it when you are not using it.', '**Passengers** must be in seats with seat belts.', 'When **towing**, keep to the lower speed limits, use mirrors that show the trailer, and allow more room. Cars towing must not use the right-hand lane of a motorway with three or more lanes.']],
        ['q', [Q('Where should heavy items be placed in the car?', ['High on the roof', 'Low and close to the centre of the car', 'Loose on the back seat', 'Hanging out of the window'], 1, 'Low and central helps keep the car stable.')]]
      ] }
    ] }
  ]);
})();
