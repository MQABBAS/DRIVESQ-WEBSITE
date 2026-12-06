/* DriveSQ driving syllabus: the topic list an instructor rates (0 not started, 1 introduced, 2 developing, 3 independent) and the student sees,
   a link from each topic to its DriveSQ Academy lesson, and a test-readiness score. Shared by the instructor dashboard and the student portal.
   The first 22 topic names are the ones already saved for students: never rename them. */
(function () {
  var A = '/academy.html#/practical/';
  var groups = {
    'Routines & Procedures': ['Cockpit drill', 'POM routine', 'MSPSL routine', 'Meeting and passing traffic', 'Controls and instruments'],
    'Car Control': ['Clutch control and biting point', 'Moving off and stopping', 'Gears and steering', 'Hill starts'],
    'Junctions & Positioning': ['Road positioning', 'Turning left and right', 'Emerging from junctions', 'Crossroads', 'Roundabouts', 'Dual carriageway', 'Lane discipline', 'Traffic lights'],
    'Observation & Judgement': ['Mirrors, signal, manoeuvre', 'Anticipation and planning', 'Speed and making progress', 'Safe following distance'],
    'Manoeuvres': ['Parallel parking', 'Forward bay parking', 'Reverse bay parking', 'Pull up on the right', 'Emergency stop', 'Turn in the road'],
    'Other Road Users': ['Pedestrian crossings', 'Cyclists and motorcyclists', 'Large vehicles', 'Trams and buses (Metrolink, Bee Network)'],
    'Conditions': ['Rain, fog and ice', 'Rural lanes and narrow roads', 'Eco-safe driving'],
    'Independent Driving': ['Following road signs', 'Following sat-nav', 'Motorway awareness', 'Night driving', 'Test routes for your centre'],
    'Theory & Awareness': ['Highway Code', 'Hazard perception', 'Show Me Tell Me checks']
  };
  var learn = {
    'Cockpit drill': A + 'before/cockpit', 'Controls and instruments': A + 'before/controls', 'Show Me Tell Me checks': A + 'before/controls',
    'Clutch control and biting point': A + 'control/clutch', 'Moving off and stopping': A + 'control/moving-off', 'Gears and steering': A + 'control/gears-steering', 'Hill starts': A + 'control/hill-start',
    'MSPSL routine': A + 'position/msm', 'POM routine': A + 'position/msm', 'Mirrors, signal, manoeuvre': A + 'position/msm', 'Lane discipline': A + 'position/lane-discipline', 'Road positioning': A + 'position/lane-discipline',
    'Turning left and right': A + 'junctions/tjunction', 'Emerging from junctions': A + 'junctions/tjunction', 'Crossroads': A + 'junctions/lights-crossroads', 'Traffic lights': A + 'junctions/lights-crossroads',
    'Roundabouts': A + 'roundabouts/basic', 'Speed and making progress': A + 'speed/speed-progress', 'Dual carriageway': A + 'speed/dual-overtaking', 'Safe following distance': A + 'speed/speed-progress',
    'Turn in the road': A + 'manoeuvres/turn-in-road', 'Parallel parking': A + 'manoeuvres/parallel', 'Forward bay parking': A + 'manoeuvres/bay', 'Reverse bay parking': A + 'manoeuvres/bay', 'Pull up on the right': A + 'manoeuvres/pull-up-emergency', 'Emergency stop': A + 'manoeuvres/pull-up-emergency',
    'Pedestrian crossings': A + 'others/crossings', 'Cyclists and motorcyclists': A + 'others/cyclists-motorbikes', 'Large vehicles': A + 'others/cyclists-motorbikes', 'Meeting and passing traffic': A + 'others/cyclists-motorbikes',
    'Trams and buses (Metrolink, Bee Network)': '/academy.html#/tools/gm/metrolink',
    'Rain, fog and ice': A + 'conditions/weather-night', 'Night driving': A + 'conditions/weather-night', 'Rural lanes and narrow roads': A + 'conditions/rural-narrow', 'Eco-safe driving': A + 'speed/speed-progress',
    'Motorway awareness': A + 'motorways/motorway-driving', 'Following road signs': A + 'test-prep/independent', 'Following sat-nav': A + 'test-prep/independent', 'Test routes for your centre': '/academy.html#/tools/gm/gmcentres',
    'Highway Code': '/theory.html', 'Hazard perception': '/theory.html'
  };
  var LEVELS = ['Not started', 'Introduced', 'Developing', 'Independent'];
  function all() { return Object.keys(groups).reduce(function (a, g) { return a.concat(groups[g]); }, []); }
  /* ratings: { topicName: 0..3 }. Returns the score and what to work on next. Topics never rated count as 0. */
  function readiness(ratings) {
    var names = all(), sum = 0, ind = 0, rated = 0, list = [];
    names.forEach(function (n) { var r = Math.max(0, Math.min(3, +(ratings && ratings[n]) || 0)); sum += r; if (r === 3) ind++; if (r > 0) rated++; list.push({ n: n, r: r }); });
    var pct = names.length ? Math.round(sum / (names.length * 3) * 100) : 0;
    var label = pct >= 90 ? 'Test ready' : pct >= 70 ? 'Nearly ready' : pct >= 40 ? 'Developing well' : 'Building the basics';
    var weak = list.filter(function (x) { return x.r < 3; }).sort(function (a, b) { return a.r - b.r; }).slice(0, 3).map(function (x) { return x.n; });
    return { pct: pct, label: label, independent: ind, total: names.length, rated: rated, weakest: weak };
  }
  function colour(pct) { return pct >= 90 ? '#22c55e' : pct >= 70 ? '#84cc16' : pct >= 40 ? '#f59e0b' : '#60a5fa'; }
  window.DSQ_SYLLABUS = { groups: groups, learn: learn, levels: LEVELS, all: all, readiness: readiness, colour: colour };
})();
