/* DriveSQ Academy: ADI Part 3 and instructor skills. Written by DriveSQ in our own words. This is training guidance, not the DVSA marking form. */
(function () {
  var Q = function (q, o, a, w) { return { q: q, o: o, a: a, w: w }; };
  ACAD.add('adi', [
    { id: 'part3', t: 'Part 3: teaching ability', d: 'How the test works and how to teach well.', pages: [
      { id: 'p3-overview', t: 'Part 3 overview, scoring and grades', min: 6, b: [
        ['p', 'In Part 3 you give a **real driving lesson** to a pupil (often your own pupil or a pupil from your training) while a DVSA examiner observes. The lesson is about **45 minutes**.'],
        ['p', 'You are scored on **17 competences**, each from **0 to 3**, giving a maximum of **51**.'],
        ['tbl', ['Total score', 'Result'], [['43 to 51', 'Grade A. A high standard of instruction.'], ['31 to 42', 'Grade B. A sufficient standard of instruction.'], ['30 or below', 'Fail.']]],
        ['warn', 'You will fail if you score **7 or less** in the **risk management** category, or if the examiner has to stop the lesson because of danger. Check the current rules on gov.uk, because grading and pass marks can change.'],
        ['h', 'The three categories'],
        ['ul', ['**Lesson planning** (4 competences): understanding what the pupil needs, structure, practice areas, and adapting.', '**Risk management** (6 competences): sharing responsibility, clear instructions, awareness, timely intervention, and helping the pupil learn about risk.', '**Teaching and learning strategies** (7 competences): teaching style, problem solving, examples, accurate information, feedback, questions and summary.']],
        ['tip', 'Use the **Part 3 self-assessment** tool in this Academy to score practice lessons.'],
        ['q', [Q('How many competences are scored in Part 3?', ['10', '12', '17', '20'], 2, 'There are 17 competences, scored 0 to 3.'), Q('What happens if risk management is 7 or less?', ['Nothing', 'Automatic fail', 'You get a retest', 'You get Grade B'], 1, 'A score of 7 or less in risk management is an automatic fail.')]]
      ] },
      { id: 'p3-client-centred', t: 'Client-centred learning', min: 7, b: [
        ['p', 'In **client-centred learning** the pupil takes an active role. You guide, rather than simply tell. The pupil understands **why** they are learning each skill and takes **responsibility** for their progress.'],
        ['h', 'Principles'],
        ['ul', ['Find out what the pupil **wants** and **needs**, not just what you plan to teach.', 'Agree **goals** together and review progress.', 'Use **questions** and **conversation** to help them think, rather than only instructions.', 'Give **feedback** that helps them see what they did well and what to improve.', 'Share **responsibility for risk** and encourage them to analyse it.']],
        ['h', 'Teaching styles (a spectrum)'],
        ['tbl', ['Style', 'When it fits'], [['**Instructing**: you tell and demonstrate', 'New or difficult skills, or when safety needs clear direction'], ['**Prompting**: you give hints and questions', 'The pupil has some skill and needs a nudge'], ['**Coaching**: you ask, the pupil finds answers', 'The pupil is developing and can reflect'], ['**Self-directed**: the pupil plans and reviews', 'Advanced pupils nearing test standard']]],
        ['q', [Q('Which teaching style fits a brand new skill that needs clear direction?', ['Self-directed', 'Instructing', 'No instruction', 'Coaching only'], 1, 'Instructing and demonstrating works best for a new skill.')]]
      ] },
      { id: 'p3-lesson-plan', t: 'Planning and structuring a lesson', min: 7, b: [
        ['h', 'The structure'],
        ['ol', ['**Start**: greet, check the pupil is fit to drive, recap the last lesson, and agree **goals** for today.', '**Risk**: agree how responsibility for risk is shared (see Risk management).', '**Development**: the main teaching. Introduce the skill, practise it, and review.', '**Review and summary**: ask the pupil how they did, give feedback, and agree what to practise next.']],
        ['h', 'Before the lesson'],
        ['ul', ['Know your pupil: level, goals, past feedback, anxieties and learning style.', 'Choose **suitable practice areas** with the right level of challenge.', 'Have a **plan B** if the plan is too hard or too easy.']],
        ['h', 'Adapting during the lesson'],
        ['p', 'A good instructor changes the plan when the pupil needs it. If they struggle, simplify and go back a step. If they are doing well, move on.'],
        ['tip', 'Write a short **lesson plan** for each pupil, with goals and notes. It helps with Part 3 and with the standards check.'],
        ['q', [Q('What should you do at the start of a lesson?', ['Go straight to driving', 'Recap, agree goals and check the pupil is fit to drive', 'Ask about money', 'Skip risk'], 1, 'Start by recapping and agreeing goals, and make sure the pupil is ready.')]]
      ] },
      { id: 'p3-risk', t: 'Risk management and intervention', min: 7, b: [
        ['p', 'Risk management is the **most important** category. A low score here means failure.'],
        ['h', 'The six areas'],
        ['ol', ['**Share risk responsibility**: agree with the pupil how risk is shared. Tell them when you will intervene.', '**Clear instructions**: give directions clearly and in good time.', '**Awareness**: stay aware of the road around you and of the pupil\'s actions.', '**Intervene** at the right moment, with the right level (verbal, then physical if needed).', '**Help the pupil analyse risk**: ask them what could happen and how to deal with it.', '**Help the pupil take responsibility** for managing risk as they improve.']],
        ['h', 'Intervention'],
        ['ul', ['A calm **verbal prompt** is usually best, such as "check your mirror".', 'If danger is close, use **dual controls** or take control, then explain and reassure afterwards.', 'Do not intervene too early (it takes away learning) or too late (it lets danger develop).']],
        ['warn', 'Safety always comes first. If you or the pupil are in danger, act immediately.'],
        ['q', [Q('What is usually the best first intervention?', ['Grab the wheel', 'A calm verbal prompt', 'Shouting', 'Doing nothing'], 1, 'A calm verbal prompt is usually best unless danger is immediate.')]]
      ] },
      { id: 'p3-feedback-questions', t: 'Feedback, questioning and fault analysis', min: 7, b: [
        ['h', 'Questioning'],
        ['ul', ['**Open questions** (how, what, why) make the pupil think. Closed questions get a yes or no.', 'Ask questions that **link to the pupil\'s experience**, such as "What did you notice when you came to that junction?"', 'Wait. Give the pupil time to answer.']],
        ['h', 'Fault analysis: Identify, Analyse, Remedy'],
        ['ol', ['**Identify** the fault: what happened?', '**Analyse** the cause: why did it happen?', '**Remedy**: how will you fix it? Agree what to do next time.']],
        ['h', 'Good feedback'],
        ['ul', ['**Timely**: soon after the event, in a safe place.', '**Balanced**: start with what went well.', '**Specific**: say what, not just "good" or "bad".', '**Actionable**: say what to do next.']],
        ['q', [Q('What does "analyse" mean in fault analysis?', ['Ignore the fault', 'Find out why the fault happened', 'Blame the pupil', 'Teach again from the start'], 1, 'You look at the cause of the fault.')]]
      ] },
      { id: 'p3-common-faults', t: 'Common reasons trainees lose marks', min: 5, b: [
        ['ul', ['**Instructing too much** and not letting the pupil think or reflect.', 'Not agreeing **goals** or ignoring what the pupil wants.', 'A plan that is **too hard or too easy** for the pupil.', 'Vague or **late instructions**.', 'Intervening late, or not discussing **risk** early.', 'Not **summarising** at the end, or giving only general feedback.', 'Talking while the pupil needs to concentrate.']],
        ['tip', 'Record some practice lessons (with permission) and review them against the 17 competences.'],
        ['q', [Q('Which habit helps avoid losing marks?', ['Talking constantly', 'Agreeing goals and summarising at the end', 'Never asking questions', 'Avoiding feedback'], 1, 'Agreed goals and a clear summary are marked areas.')]]
      ] },
      { id: 'p3-self', t: 'Part 3 self-assessment tool', tool: 'p3score', b: [['p', 'Use this after a practice lesson. Score each area honestly from 0 to 3. It uses our own wording and is not the DVSA form.']] }
    ] },
    { id: 'business', t: 'Running your instructor business', d: 'The practical side of teaching for a living.', pages: [
      { id: 'getting-started', t: 'Franchise, PDI and independent routes', min: 6, b: [
        ['ul', ['**Franchise**: you pay a weekly fee to a driving school that provides a car, branding and pupils. It is a lower-risk way to start.', '**Independent**: you use your own car, set your own prices and find your own pupils. You keep more of the income, but you do all the marketing.', '**Trainee (PDI)**: some schools let trainees teach under a trainee licence while they train for Part 3. Check the current rules and the school\'s terms.']],
        ['h', 'Costs to think about'],
        ['ul', ['Car costs, insurance for instruction, fuel, maintenance and dual controls.', 'Franchise fees if you use one, plus your own tax and accounts.', 'A DBS check, and any required courses.']],
        ['q', [Q('What is a franchise in driving instruction?', ['A government grant', 'You pay a fee to a school that provides a car and pupils', 'A type of licence', 'A test'], 1, 'You pay a fee for a car, brand and pupil support.')]]
      ] },
      { id: 'safeguarding-gdpr', t: 'Safeguarding, data protection and professionalism', min: 6, b: [
        ['ul', ['**Safeguarding**: you may teach young people and vulnerable adults. Know your school\'s safeguarding rules, avoid situations that could be misunderstood, and report concerns.', '**Data protection (UK GDPR)**: keep pupils\' details private and secure, collect only what you need, and do not share them without a good reason.', '**Marketing messages**: follow the rules on emails, texts and calls (PECR). Get consent where needed and always offer a way to opt out.', '**Professionalism**: be punctual, respectful, honest about progress, and clear about prices and cancellation policies.']],
        ['q', [Q('Which rules apply when you send marketing emails to pupils?', ['None', 'PECR and data protection rules, including consent and opt-out', 'Only tax rules', 'Only road rules'], 1, 'Follow PECR and UK GDPR when marketing.')]]
      ] },
      { id: 'teaching-nervous', t: 'Teaching nervous learners and learners with additional needs', min: 6, b: [
        ['ul', ['**Nervous learners**: go slowly, build confidence in a quiet area, explain what will happen, and celebrate small wins.', '**Neurodivergent learners** (for example autism or ADHD): use clear, literal language, predictable routines, and visual aids. Ask what helps them.', '**Learners with a disability**: ask early about needs, and check vehicle adaptations and DVLA requirements.', '**Learners who speak English as a second language**: use simple words, show diagrams, and check understanding.']],
        ['q', [Q('What often helps a nervous learner most?', ['Pushing them to go faster', 'Going slowly in a quiet area and celebrating progress', 'Avoiding practice', 'Not talking'], 1, 'Gradual, supportive practice builds confidence.')]]
      ] }
    ] }
  ]);
})();
