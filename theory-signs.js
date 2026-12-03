/* DriveSQ Theory: road signs and road markings, drawn as SVG by DriveSQ (our own illustrations, simplified for learning).
   window.DSQ_SIGNS = [{n:name, g:group, m:meaning, s:svgString}], window.DSQ_MARKINGS = [{n, m, s}] */
(function () {
  'use strict';
  var RED = '#d4101f', BLUE = '#1d5fb4', INK = '#111';
  function sv(inner) { return '<svg viewBox="0 0 100 100" role="img" aria-hidden="true">' + inner + '</svg>'; }
  function ringWhite(inner) { return sv('<circle cx="50" cy="50" r="45" fill="#fff" stroke="' + RED + '" stroke-width="9"/>' + inner); }
  function ringBlue(inner) { return sv('<circle cx="50" cy="50" r="45" fill="' + BLUE + '" stroke="' + RED + '" stroke-width="9"/>' + inner); }
  function disc(inner) { return sv('<circle cx="50" cy="50" r="47" fill="' + BLUE + '" stroke="#fff" stroke-width="3"/>' + inner); }
  function tri(inner) { return sv('<polygon points="50,7 94,86 6,86" fill="#fff" stroke="' + RED + '" stroke-width="9" stroke-linejoin="round"/>' + inner); }
  function num(t, sz) { return '<text x="50" y="' + (sz > 30 ? 64 : 61) + '" font-size="' + (sz || 36) + '" font-weight="800" fill="' + INK + '" text-anchor="middle" font-family="Arial,Helvetica,sans-serif">' + t + '</text>'; }
  function arrowUp(c, tx, ty, rot, sc) { return '<g transform="translate(' + (tx || 0) + ',' + (ty || 0) + ') rotate(' + (rot || 0) + ' 50 50) scale(' + (sc || 1) + ')" style="transform-origin:50px 50px"><path d="M50 22 L68 44 H57 V76 H43 V44 H32 Z" fill="' + c + '"/></g>'; }
  function roundGlyph(c, r, sw, hs, dy) {
    var out = '<g transform="translate(0,' + (dy || 0) + ')"><circle cx="50" cy="50" r="' + r + '" fill="none" stroke="' + c + '" stroke-width="' + sw + '"/>';
    for (var i = 0; i < 3; i++) out += '<g transform="rotate(' + (i * 120) + ' 50 50)"><polygon points="' + (50 - hs) + ',' + (50 - r) + ' ' + (50 + hs) + ',' + (50 - r) + ' 50,' + (50 - r - hs * 1.6) + '" fill="' + c + '"/></g>';
    return out + '</g>';
  }
  var S = [];
  function add(n, g, m, s) { S.push({ n: n, g: g, m: m, s: s }); }

  /* Orders: circles */
  add('Stop', 'Orders', 'You must stop at the line, look both ways, and only go when it is safe. This is the only octagonal sign.',
    sv('<polygon points="30,4 70,4 96,30 96,70 70,96 30,96 4,70 4,30" fill="' + RED + '" stroke="#fff" stroke-width="4"/><text x="50" y="60" font-size="27" font-weight="800" fill="#fff" text-anchor="middle" font-family="Arial,Helvetica,sans-serif">STOP</text>'));
  add('Give way', 'Orders', 'Slow down and be ready to stop. Give way to traffic on the main road.',
    sv('<polygon points="50,94 3,10 97,10" fill="#fff" stroke="' + RED + '" stroke-width="9" stroke-linejoin="round"/>'));
  add('No entry', 'Orders', 'Vehicles may not go in this direction. Often used at the exit of a one-way street.',
    sv('<circle cx="50" cy="50" r="47" fill="' + RED + '" stroke="#fff" stroke-width="3"/><rect x="18" y="42" width="64" height="16" fill="#fff"/>'));
  [20, 30, 40, 50, 60].forEach(function (v) { add(v + ' mph speed limit', 'Orders', 'The maximum speed you may drive at, unless road conditions make a lower speed safer.', ringWhite(num(v, 36))); });
  add('National speed limit', 'Orders', 'The national limit applies: 60 mph on single carriageways, 70 mph on dual carriageways and motorways, for cars.',
    sv('<circle cx="50" cy="50" r="47" fill="#fff" stroke="' + INK + '" stroke-width="4"/><line x1="22" y1="78" x2="78" y2="22" stroke="' + INK + '" stroke-width="7"/>'));
  add('Maximum height', 'Orders', 'The maximum height of vehicle allowed, for example at a low bridge. Check your vehicle if you are unsure.', ringWhite(num('3.0m', 24)));
  add('Maximum weight', 'Orders', 'The maximum weight of vehicle allowed, shown in tonnes.', ringWhite(num('7.5t', 26)));
  add('No waiting', 'Orders', 'You must not wait (park) in the times shown on the plates. You may stop briefly to pick up or set down.',
    ringBlue('<line x1="22" y1="78" x2="78" y2="22" stroke="' + RED + '" stroke-width="9"/>'));
  add('No stopping (clearway)', 'Orders', 'You must not stop for any reason, other than a genuine emergency or breakdown.',
    ringBlue('<line x1="22" y1="22" x2="78" y2="78" stroke="' + RED + '" stroke-width="9"/><line x1="78" y1="22" x2="22" y2="78" stroke="' + RED + '" stroke-width="9"/>'));
  add('Ahead only', 'Orders', 'You must go straight ahead. You may not turn left or right.', disc(arrowUp('#fff', 0, 0, 0, 1.15)));
  add('Turn left ahead', 'Orders', 'You must turn left at the junction ahead.', disc('<path d="M62 76 V50 H44 V60 L26 44 L44 28 V38 H72 V76 Z" fill="#fff"/>'));
  add('Keep left', 'Orders', 'Keep to the left of the obstacle or island. Pass on the side the arrow points.', disc('<g transform="rotate(-35 50 50)"><path d="M50 20 L72 46 H58 V80 H42 V46 H28 Z" fill="#fff"/></g>'));
  add('Mini-roundabout', 'Orders', 'Give way to traffic from the right and go clockwise around the centre. Vehicles may need to drive over it if it is too tight.', disc(roundGlyph('#fff', 18, 5, 7, 4)));
  add('Parking place', 'Information', 'A place where parking is allowed. Read any plates for times, charges or permits.', sv('<rect x="5" y="5" width="90" height="90" rx="8" fill="' + BLUE + '" stroke="#fff" stroke-width="3"/><text x="50" y="72" font-size="64" font-weight="800" fill="#fff" text-anchor="middle" font-family="Arial,Helvetica,sans-serif">P</text>'));

  /* Warnings: triangles */
  add('Roundabout ahead', 'Warnings', 'A roundabout is coming up. Slow down, check mirrors and get into the right lane early.', tri(roundGlyph(INK, 13, 4, 5, 8)));
  add('Traffic lights ahead', 'Warnings', 'Traffic lights are coming up. Be ready to stop, especially if the lights are about to change.',
    tri('<rect x="39" y="30" width="22" height="48" rx="4" fill="' + INK + '"/><circle cx="50" cy="40" r="6" fill="#e11d2e"/><circle cx="50" cy="54" r="6" fill="#f5a623"/><circle cx="50" cy="68" r="6" fill="#22c55e"/>'));
  add('Crossroads', 'Warnings', 'A crossroads ahead. Slow down and be ready to give way or stop.', tri('<rect x="46" y="40" width="8" height="40" fill="' + INK + '"/><rect x="32" y="56" width="36" height="8" fill="' + INK + '"/>'));
  add('T-junction', 'Warnings', 'You are coming to a T-junction. The road ahead does not continue.', tri('<rect x="46" y="48" width="8" height="32" fill="' + INK + '"/><rect x="32" y="48" width="36" height="8" fill="' + INK + '"/>'));
  add('Road narrows on both sides', 'Warnings', 'The road ahead gets narrower. Be ready to give way to oncoming traffic.', tri('<path d="M36 78 C36 60 44 52 44 40 V32 M64 78 C64 60 56 52 56 40 V32" stroke="' + INK + '" stroke-width="7" fill="none"/>'));
  add('Slippery road', 'Warnings', 'The surface may be slippery when wet or icy. Slow down, and avoid sudden braking or steering.', tri('<rect x="36" y="38" width="28" height="12" rx="4" fill="' + INK + '"/><path d="M38 62 q6 -8 12 0 t12 0 M38 72 q6 -8 12 0 t12 0" stroke="' + INK + '" stroke-width="3.5" fill="none"/>'));
  add('Hazard warning', 'Warnings', 'A triangle with an exclamation mark warns of other dangers. Read the plate beneath it.', tri('<rect x="46" y="32" width="8" height="26" rx="2" fill="' + INK + '"/><circle cx="50" cy="68" r="5" fill="' + INK + '"/>'));

  window.DSQ_SIGNS = S;

  /* Road markings: little top-down road strips */
  function strip(w, h, inner) { return '<svg viewBox="0 0 160 100" role="img" aria-hidden="true"><rect width="160" height="100" fill="#3a3f45"/>' + inner + '</svg>'; }
  window.DSQ_MARKINGS = [
    { n: 'Single broken white line down the middle', m: 'The normal centre line. You may cross it to overtake, if it is safe and you have a clear view.', s: strip(0, 0, '<line x1="80" y1="0" x2="80" y2="100" stroke="#eee" stroke-width="3" stroke-dasharray="14 10"/>') },
    { n: 'Double white lines: solid line nearest you', m: 'You must not cross or straddle the line to overtake. You may cross only to enter or leave a side road or property, or if told by a police officer.', s: strip(0, 0, '<line x1="74" y1="0" x2="74" y2="100" stroke="#eee" stroke-width="3"/><line x1="86" y1="0" x2="86" y2="100" stroke="#eee" stroke-width="3" stroke-dasharray="14 10"/><text x="40" y="54" font-size="9" fill="#F5C518" text-anchor="middle" font-family="Arial">you</text><path d="M40 90 V66 M34 72 L40 64 L46 72" stroke="#F5C518" stroke-width="3" fill="none"/>') },
    { n: 'Double white lines: broken line nearest you', m: 'You may cross the line to overtake if it is safe, as long as you can complete the move before reaching a solid line on your side.', s: strip(0, 0, '<line x1="74" y1="0" x2="74" y2="100" stroke="#eee" stroke-width="3" stroke-dasharray="14 10"/><line x1="86" y1="0" x2="86" y2="100" stroke="#eee" stroke-width="3"/><text x="40" y="54" font-size="9" fill="#F5C518" text-anchor="middle" font-family="Arial">you</text><path d="M40 90 V66 M34 72 L40 64 L46 72" stroke="#F5C518" stroke-width="3" fill="none"/>') },
    { n: 'Single yellow line at the edge of the road', m: 'Waiting restrictions apply at some times. Look for the nearby sign for the days and hours.', s: strip(0, 0, '<rect x="0" y="0" width="160" height="24" fill="#555b62"/><line x1="0" y1="26" x2="160" y2="26" stroke="#F5C518" stroke-width="3"/>') },
    { n: 'Double yellow lines at the edge of the road', m: 'No waiting at any time, unless a sign says otherwise. You may stop briefly to pick up or set down passengers.', s: strip(0, 0, '<rect x="0" y="0" width="160" height="24" fill="#555b62"/><line x1="0" y1="25" x2="160" y2="25" stroke="#F5C518" stroke-width="3"/><line x1="0" y1="31" x2="160" y2="31" stroke="#F5C518" stroke-width="3"/>') },
    { n: 'Yellow box junction', m: 'Do not enter the box unless your exit is clear. The one exception: you may wait in the box to turn right if you are only stopped by oncoming traffic or other vehicles waiting to turn right.', s: strip(0, 0, '<rect x="30" y="20" width="100" height="60" fill="none" stroke="#F5C518" stroke-width="3"/><path d="M30 20 L130 80 M130 20 L30 80 M30 50 L80 20 M30 50 L80 80 M80 20 L130 50 M80 80 L130 50" stroke="#F5C518" stroke-width="2"/>') },
    { n: 'Zig-zag lines at a crossing', m: 'No parking, and no overtaking the moving vehicle nearest the crossing, within the zig-zag area. This keeps the crossing clear and visible.', s: strip(0, 0, '<path d="M60 0 L100 14 L60 28 L100 42 L60 56 L100 70 L60 84 L100 98" fill="none" stroke="#eee" stroke-width="4"/>') }
  ];
})();
