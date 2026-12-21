/* DriveSQ Theory Pack: hazard perception engine. 14 animated clips, 15 developing hazards, scored 5 to 0 like the real test.
   These are DriveSQ's own animations. They are not DVSA video clips. */
(function () {
  'use strict';
  var W = 640, H = 400, PX = 9 /* px per metre */, ROAD = [200, 440], MY = { x: 270, y: 330 };
  /* each clip: speed profile [t, m/s]; scenery in world metres ahead of the start; actors with [t, xpx, worldY] keyframes;
     wins = scoring windows [start, end] in seconds, one per developing hazard */
  var CLIPS = [
    { name: 'Residential street', dur: 16, spd: [[0, 9], [9.2, 9], [11.4, 0], [16, 0]], parked: [[212, 30], [212, 52], [212, 96], [212, 104.5], [428, 70]], sides: [],
      actors: [{ k: 'ped', p: [[0, 190, 100.3], [7.6, 190, 100.3], [8.4, 226, 100.3], [11.6, 300, 100.3], [14, 400, 100.3], [16, 452, 100.3]] }], wins: [[7.6, 10.4]],
      say: ['A pedestrian walked out from between two parked cars. The hazard started to develop when they stepped off the pavement towards the gap.'],
      tip: 'Parked cars hide people. Watch for feet under cars, heads above roofs and doors opening.' },
    { name: 'Side road on the left', dur: 16, spd: [[0, 11], [8.6, 11], [11.2, 3], [13, 9], [16, 11]], parked: [[428, 40]], sides: [[-1, 118]],
      actors: [{ k: 'car', c: '#2563eb', hz: [0, 9.4], p: [[0, 60, 118], [5.5, 60, 118], [7.6, 168, 118], [8.6, 196, 118], [10.2, 270, 121], [11.4, 270, 131], [16, 270, 200]] }], wins: [[8.6, 11]],
      say: ['A car reached the give way line, then pulled out in front of you. It became a developing hazard when it began to edge past the line.'],
      tip: 'A car waiting at a junction is a potential hazard. Watch its front wheels: movement there is your first clue.' },
    { name: 'Cyclist and parked van', dur: 17, spd: [[0, 10], [8, 10], [10.5, 4.5], [14, 4.5], [17, 9]], parked: [[214, 128, 1]], sides: [],
      actors: [{ k: 'bike', p: [[0, 232, 60], [7.6, 232, 104], [9.6, 282, 116], [12.6, 286, 136], [14.4, 236, 148], [17, 236, 165]] }], wins: [[7.6, 10.2]],
      say: ['The cyclist looked ahead to a parked van and moved out to pass it. It developed when the cyclist started to move away from the kerb.'],
      tip: 'Look past the cyclist. If something blocks their path, expect them to move out.' },
    { name: 'Ball in the road', dur: 15, spd: [[0, 9], [7.8, 9], [9.8, 0], [15, 0]], parked: [[428, 50], [212, 20]], sides: [],
      actors: [{ k: 'ball', p: [[0, 150, 92], [5.6, 150, 92], [7.4, 330, 96], [15, 352, 97]] }, { k: 'ped', small: 1, p: [[0, 150, 91], [6.6, 150, 91], [7.4, 196, 92], [9.6, 300, 95], [11.5, 340, 96.5], [13.5, 190, 93], [15, 170, 93]] }], wins: [[5.6, 8.6]],
      say: ['A ball rolled into the road and a child followed it. A ball on its own is the first sign: expect a child to follow.'],
      tip: 'Near houses, parks and schools, anything rolling into the road usually has a child behind it.' },
    { name: 'Oncoming car turning right', dur: 16, spd: [[0, 12], [8.4, 12], [10.8, 3.5], [12.6, 9], [16, 12]], parked: [], sides: [[-1, 126]],
      actors: [{ k: 'car', c: '#0f766e', hz: [9.4, 99], p: [[0, 370, 230], [6.8, 370, 150], [7.8, 366, 140], [8.4, 356, 136], [9.8, 300, 128], [11, 200, 126], [12.2, 60, 126], [16, -60, 126]] }], wins: [[7.8, 10.4]],
      say: ['An oncoming car slowed, positioned to turn right and then cut across your path into the side road. It developed when it began to steer across the centre line.'],
      tip: 'An oncoming car slowing near a side road on your left may turn across you, signal or not.' },
    { name: 'Car pulling away from the kerb', dur: 16, spd: [[0, 10], [8.2, 10], [10.6, 4], [13, 8], [16, 10]], parked: [[212, 44], [428, 96]], sides: [],
      actors: [{ k: 'car', c: '#7c3aed', ind: [5.2, 9.4], p: [[0, 212, 112], [6.9, 212, 112], [8.6, 236, 119], [10, 270, 130], [16, 270, 190]] }], wins: [[6.9, 9.6]],
      say: ['A parked car was indicating right, then moved off into your lane. Parked with an indicator on, it was only a potential hazard. It developed when its wheels began to move.'],
      tip: 'Indicators, brake lights, exhaust and a driver in the seat all tell you a parked car may move.' },
    { name: 'Zebra crossing', dur: 16, spd: [[0, 10], [7.5, 10], [10.5, 0], [13.5, 0], [16, 7]], parked: [[428, 40]], sides: [], zebra: 96,
      actors: [{ k: 'ped', p: [[0, 186, 90.4], [3, 186, 90.4], [7, 186, 96], [7.8, 200, 96], [10.5, 270, 96], [13, 380, 96], [14.5, 452, 96], [16, 456, 99]] }], wins: [[7, 9.8]],
      say: ['A pedestrian walked along the pavement, turned towards the zebra crossing and stepped onto it. It developed when they turned to face the crossing.'],
      tip: 'You should give way to people waiting to cross at a zebra crossing, and you must give way once they are on it.' },
    { name: 'Roadworks on the other side', dur: 17, spd: [[0, 11], [7, 11], [10, 2], [12.5, 2], [15, 9], [17, 10]], parked: [], sides: [], works: [336, 440, 108, 118],
      actors: [{ k: 'car', c: '#b45309', down: 1, p: [[0, 370, 218], [7.5, 370, 136], [8.6, 368, 124], [9.6, 306, 114], [10.6, 306, 106], [11.6, 336, 98], [12.4, 370, 90], [17, 370, 40]] }], wins: [[8.6, 11.2]],
      say: ['Roadworks blocked the oncoming lane. An oncoming car did not wait and swung onto your side of the road to get past. It developed when the car began to steer out.'],
      tip: 'An obstruction on the other side still affects you. Ask: where will the oncoming driver go?' },
    { name: 'Car door opening', dur: 16, spd: [[0, 10], [7.8, 10], [9.8, 3], [12, 3], [14, 9], [16, 10]], parked: [[212, 40], [212, 100], [428, 120]], sides: [],
      actors: [{ k: 'door', on: [7.6, 11.6], p: [[0, 231, 100]] }, { k: 'ped', on: [8.6, 99], p: [[0, 236, 100], [8.6, 236, 100], [9.8, 236, 104], [11.2, 190, 105], [16, 186, 112]] }], wins: [[7.6, 10.2]],
      say: ['The driver of a parked car opened the door into the road and got out. It developed the moment the door began to open.'],
      tip: 'Leave a door\'s width when you pass parked cars where you can, and look for people sitting inside.' },
    { name: 'Queue ahead in the rain', dur: 16, fx: 'rain', spd: [[0, 11], [7.6, 11], [10.6, 0], [16, 0]], parked: [[428, 60]], sides: [],
      actors: [{ k: 'car', c: '#334155', brake: [0, 99], p: [[0, 270, 119.5]] }, { k: 'car', c: '#0369a1', brake: [7, 99], p: [[0, 270, 22], [7, 270, 99], [9.5, 270, 113], [16, 270, 113]] }], wins: [[7, 9.8]],
      say: ['The car ahead braked hard for a queue of stopped traffic. It developed when its brake lights came on. On a wet road your stopping distance is at least double.'],
      tip: 'Look beyond the car in front. Brake lights two or three cars ahead give you extra seconds.' },
    { name: 'Side road on the right', dur: 16, spd: [[0, 11], [8.4, 11], [11, 3], [12.6, 8], [16, 11]], parked: [[212, 50]], sides: [[1, 120]],
      actors: [{ k: 'car', c: '#be185d', hz: [0, 10.6], flip: 1, p: [[0, 600, 120], [5.5, 600, 120], [7.4, 470, 120], [8.2, 452, 120], [9.6, 370, 121], [10.6, 290, 124], [11.4, 270, 132], [16, 270, 190]] }], wins: [[8.2, 10.8]],
      say: ['A car came out of the side road on the right, crossed the other lane and turned into your lane ahead of you. It developed when it crossed the give way line.'],
      tip: 'A driver turning right out of a side road is watching for gaps both ways and may misjudge your speed.' },
    { name: 'Dog off the lead', dur: 15, spd: [[0, 9], [7.6, 9], [9.6, 0], [12, 0], [15, 8]], parked: [[212, 30], [428, 120]], sides: [],
      actors: [{ k: 'dog', p: [[0, 452, 88], [6.8, 452, 88], [7.2, 440, 88], [8.6, 300, 90], [9.4, 250, 91], [10.4, 190, 91], [15, 170, 91]] }, { k: 'ped', p: [[0, 458, 86], [7.4, 458, 86], [8.4, 446, 88], [15, 446, 88]] }], wins: [[6.8, 9.4]],
      say: ['A dog that was not on a lead ran across the road, with its owner following to the kerb. It developed when the dog moved towards the road.'],
      tip: 'Animals are unpredictable. A loose dog near the kerb is a reason to ease off before it moves.' },
    { name: 'Cyclist without lights at night', dur: 16, fx: 'night', spd: [[0, 10], [8.4, 10], [10.6, 3.5], [13, 5], [16, 6.3]], parked: [[428, 70]], sides: [[-1, 112]],
      actors: [{ k: 'bike', hz: [0, 9.2], p: [[0, 40, 112], [6.4, 40, 112], [8, 150, 112], [8.8, 200, 112], [9.6, 240, 115], [10.4, 246, 121], [16, 240, 158]] }], wins: [[8, 10.6]],
      say: ['A cyclist with no lights rode out of the side road on the left without stopping. It developed when the cyclist came towards the give way line with no sign of slowing.'],
      tip: 'At night, search the edges of your headlight beam. Unlit cyclists and pedestrians appear late.' },
    { name: 'High street', dur: 24, spd: [[0, 9], [6.6, 9], [8.8, 2.5], [10.5, 2.5], [12.5, 9], [16.2, 9], [18.6, 0], [21.5, 0], [24, 7]], parked: [[428, 76], [428, 86], [212, 40]], sides: [], drives: [[-1, 140]],
      actors: [{ k: 'ped', p: [[0, 452, 81], [5.8, 452, 81], [6.6, 420, 81], [8.4, 340, 81], [9.6, 270, 82], [10.8, 200, 82], [12, 180, 82], [24, 180, 70]] },
        { k: 'van', hz: [0, 19.8], rev: [15.4, 18.6], p: [[0, 140, 140], [15.4, 140, 140], [17, 215, 140], [18.6, 262, 140], [19.6, 262, 140], [20.6, 268, 146], [24, 270, 185]] }], wins: [[5.8, 8.6], [15.4, 18.2]],
      say: ['First hazard: a pedestrian crossed from the right between parked cars. It developed when they stepped off the pavement.', 'Second hazard: a van reversed out of a driveway on the left into your lane. It developed when the van began to move backwards.'],
      tip: 'One clip in the real test has two developing hazards. Keep scanning after the first one has passed.' }
  ];

  function lerp(p, t, j) { if (t <= p[0][0]) return p[0][j]; for (var i = 1; i < p.length; i++) if (t <= p[i][0]) { var a = p[i - 1], b = p[i]; return a[j] + (b[j] - a[j]) * (t - a[0]) / (b[0] - a[0] || 1); } return p[p.length - 1][j]; }
  function dist(c, t) { var d = 0, s = c.spd; if (t < 0) t = 0; for (var i = 1; i < s.length; i++) { var a = s[i - 1], b = s[i]; if (t <= a[0]) break; var e = Math.min(t, b[0]), dt = e - a[0], v1 = a[1] + (b[1] - a[1]) * (dt / (b[0] - a[0])); d += (a[1] + v1) / 2 * dt; } return d; }
  function speed(c, t) { return (dist(c, t + 0.05) - dist(c, t - 0.05)) / 0.1; }

  function draw(cv, idx, t, o) {
    o = o || {}; var dpr = Math.min(3, Math.max(1, (cv.clientWidth || W) * (window.devicePixelRatio || 1) / W)), pw = Math.round(W * dpr);
    if (cv.width !== pw) { cv.width = pw; cv.height = Math.round(H * dpr); }
    var cx = cv.getContext('2d'), c = CLIPS[idx], cam = dist(c, t), i; cx.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
    function sy(wy) { return MY.y - (wy - cam) * PX; }
    function rr(x, y, w, h, r, col) { cx.fillStyle = col; cx.beginPath(); if (cx.roundRect) cx.roundRect(x - w / 2, y - h / 2, w, h, r); else cx.rect(x - w / 2, y - h / 2, w, h); cx.fill(); }
    function car(x, y, col, horiz, brake, ind, down, flip) {
      var w = horiz ? 38 : 20, h = horiz ? 20 : 38; rr(x, y, w, h, 5, col); cx.fillStyle = 'rgba(255,255,255,.55)';
      if (horiz) cx.fillRect(flip ? x - 11 : x + 2, y - 7, 9, 14); else cx.fillRect(x - 7, down ? y + 2 : y - 11, 14, 9);
      if (brake) { cx.fillStyle = '#ff2a2a'; cx.fillRect(x - 9, y + 16, 6, 4); cx.fillRect(x + 3, y + 16, 6, 4); }
      if (ind) { cx.fillStyle = '#ffb000'; cx.beginPath(); cx.arc(x + 11, y - 16, 4, 0, 7); cx.arc(x + 11, y + 16, 4, 0, 7); cx.fill(); }
    }
    cx.fillStyle = '#7fb069'; cx.fillRect(0, 0, W, H); cx.fillStyle = '#c9c4b8'; cx.fillRect(ROAD[0] - 26, 0, ROAD[1] - ROAD[0] + 52, H);
    c.sides.forEach(function (s) { var y = sy(s[1]); cx.fillStyle = '#c9c4b8'; if (s[0] < 0) cx.fillRect(0, y - 54, ROAD[0], 108); else cx.fillRect(ROAD[1], y - 54, W - ROAD[1], 108); cx.fillStyle = '#4b4f58'; if (s[0] < 0) cx.fillRect(0, y - 34, ROAD[0], 68); else cx.fillRect(ROAD[1], y - 34, W - ROAD[1], 68);
      cx.strokeStyle = '#fff'; cx.setLineDash([8, 6]); cx.lineWidth = 3; cx.beginPath(); var gx = s[0] < 0 ? ROAD[0] : ROAD[1]; cx.moveTo(gx, y - 34); cx.lineTo(gx, y + 34); cx.stroke(); cx.setLineDash([]); });
    cx.fillStyle = '#4b4f58'; cx.fillRect(ROAD[0], 0, ROAD[1] - ROAD[0], H);
    cx.strokeStyle = '#fff'; cx.lineWidth = 3; cx.setLineDash([22, 26]); cx.lineDashOffset = -(cam * PX) % 48; cx.beginPath(); cx.moveTo(320, 0); cx.lineTo(320, H); cx.stroke(); cx.setLineDash([]);
    for (i = 0; i < 12; i++) { var hy = sy(Math.floor(cam / 22) * 22 + i * 22 - 22); cx.fillStyle = '#a8553a'; cx.fillRect(30 + (i % 3) * 22, hy - 30, 96, 60); cx.fillRect(W - 150 + (i % 2) * 18, hy - 30, 96, 60); cx.fillStyle = '#8a4530'; cx.fillRect(30 + (i % 3) * 22, hy - 2, 96, 4); cx.fillRect(W - 150 + (i % 2) * 18, hy - 2, 96, 4); }
    c.sides.forEach(function (s) { var y = sy(s[1]); cx.fillStyle = '#4b4f58'; if (s[0] < 0) cx.fillRect(0, y - 34, ROAD[0] - 26, 68); else cx.fillRect(ROAD[1] + 26, y - 34, W, 68); });
    (c.drives || []).forEach(function (d) { var y = sy(d[1]); cx.fillStyle = '#8d8f96'; if (d[0] < 0) cx.fillRect(96, y - 22, ROAD[0] - 96, 44); else cx.fillRect(ROAD[1], y - 22, 104, 44); });
    if (c.zebra != null) { var zy = sy(c.zebra); cx.fillStyle = '#fff'; for (i = 0; i < 8; i++) cx.fillRect(ROAD[0] + 6 + i * 30, zy - 16, 18, 32);
      cx.strokeStyle = '#fff'; cx.lineWidth = 2; cx.setLineDash([6, 6]); cx.beginPath(); cx.moveTo(ROAD[0], zy + 28); cx.lineTo(ROAD[1], zy + 28); cx.stroke(); cx.setLineDash([]);
      [ROAD[0] - 12, ROAD[1] + 12].forEach(function (bx) { cx.fillStyle = '#111'; cx.fillRect(bx - 2, zy - 4, 4, 22); cx.fillStyle = Math.floor(t * 2) % 2 ? '#ffb000' : '#ffd666'; cx.beginPath(); cx.arc(bx, zy - 8, 7, 0, 7); cx.fill(); }); }
    if (c.works) { var wk = c.works, y1 = sy(wk[3]), y0 = sy(wk[2]); cx.fillStyle = '#3b3f47'; cx.fillRect(wk[0], y1, wk[1] - wk[0], y0 - y1); cx.strokeStyle = '#f97316'; cx.lineWidth = 4; cx.strokeRect(wk[0], y1, wk[1] - wk[0], y0 - y1);
      cx.fillStyle = '#f97316'; for (i = 0; i < 5; i++) { cx.beginPath(); cx.arc(wk[0] - 2, y1 + (y0 - y1) * i / 4, 5, 0, 7); cx.fill(); } cx.fillStyle = '#facc15'; cx.fillRect(wk[0] + 30, (y0 + y1) / 2 - 12, 44, 24); }
    c.parked.forEach(function (p) { var y = sy(p[1]); if (p[2]) { rr(p[0] + 2, y, 26, 56, 5, '#e5e7eb'); cx.fillStyle = '#9ca3af'; cx.fillRect(p[0] - 8, y - 26, 20, 10); } else car(p[0], y, '#9aa3ad'); });
    c.actors.forEach(function (a) { if (a.on && (t < a.on[0] || t >= a.on[1])) return; var x = lerp(a.p, t, 1), y = sy(lerp(a.p, t, 2)), hz = a.hz && t >= a.hz[0] && t < a.hz[1];
      if (a.k === 'car') car(x, y, a.c, hz, a.brake && t >= a.brake[0] && t < a.brake[1], a.ind && t > a.ind[0] && t < a.ind[1] && Math.floor(t * 3) % 2 === 0, a.down, a.flip);
      else if (a.k === 'van') { if (hz) { rr(x, y, 56, 26, 5, '#f1f5f9'); cx.fillStyle = '#94a3b8'; cx.fillRect(x - 26, y - 10, 10, 20); if (a.rev && t >= a.rev[0] && t < a.rev[1]) { cx.fillStyle = '#fff'; cx.fillRect(x + 25, y - 11, 4, 6); cx.fillRect(x + 25, y + 5, 4, 6); } } else { rr(x, y, 26, 56, 5, '#f1f5f9'); cx.fillStyle = '#94a3b8'; cx.fillRect(x - 10, y - 26, 20, 10); } }
      else if (a.k === 'ped') { cx.fillStyle = a.small ? '#f59e0b' : '#1d4ed8'; cx.beginPath(); cx.arc(x, y, a.small ? 6 : 8, 0, 7); cx.fill(); cx.fillStyle = '#f3d2b3'; cx.beginPath(); cx.arc(x, y, a.small ? 3 : 4, 0, 7); cx.fill(); }
      else if (a.k === 'bike') { var bc = c.fx === 'night' ? '#6b7280' : '#111'; if (hz) rr(x, y, 26, 7, 3, bc); else rr(x, y, 7, 26, 3, bc); cx.fillStyle = c.fx === 'night' ? '#9ca3af' : '#facc15'; cx.beginPath(); cx.arc(x, y, 6, 0, 7); cx.fill(); }
      else if (a.k === 'ball') { cx.fillStyle = '#ef4444'; cx.beginPath(); cx.arc(x, y, 5, 0, 7); cx.fill(); }
      else if (a.k === 'dog') { rr(x, y, 20, 10, 5, '#8b5a2b'); cx.fillStyle = '#5b3413'; cx.beginPath(); cx.arc(x - 11, y, 5, 0, 7); cx.fill(); }
      else if (a.k === 'door') { var op = Math.min(1, (t - a.on[0]) / 0.7); cx.save(); cx.translate(222, y - 6); cx.rotate(-op * 1.1); cx.fillStyle = '#cbd5e1'; cx.fillRect(0, 0, 5, 21); cx.restore(); }
    });
    var v = speed(c, t), v0 = speed(c, t - 0.3); car(MY.x, MY.y, '#D10A11', false, v < v0 - 0.15 || v < 0.3);
    if (c.fx === 'rain') { cx.fillStyle = 'rgba(40,60,90,.28)'; cx.fillRect(0, 0, W, H); cx.strokeStyle = 'rgba(220,235,255,.45)'; cx.lineWidth = 1; cx.beginPath(); for (i = 0; i < 70; i++) { var rx = (i * 97 + t * 60) % W, ry = (i * 53 + t * 620) % H; cx.moveTo(rx, ry); cx.lineTo(rx - 3, ry + 12); } cx.stroke(); }
    if (c.fx === 'night') { var g = cx.createRadialGradient(MY.x, MY.y - 120, 30, MY.x, MY.y - 110, 250); g.addColorStop(0, 'rgba(5,8,20,0)'); g.addColorStop(0.55, 'rgba(5,8,20,.55)'); g.addColorStop(1, 'rgba(5,8,20,.9)'); cx.fillStyle = g; cx.fillRect(0, 0, W, H); }
    if (!o.bare) { cx.fillStyle = 'rgba(0,0,0,.6)'; cx.fillRect(0, 0, W, 28); cx.fillStyle = '#fff'; cx.font = '600 14px system-ui,sans-serif'; cx.textBaseline = 'middle'; cx.fillText(o.label || c.name, 10, 15); cx.textAlign = 'right'; cx.fillText(Math.round(v * 2.237) + ' mph', W - 10, 15); cx.textAlign = 'left'; }
    cx.fillStyle = 'rgba(0,0,0,.45)'; cx.fillRect(0, H - 16, W, 16);
    if (o.review) c.wins.forEach(function (w) { var cols = ['#16a34a', '#65a30d', '#ca8a04', '#ea580c', '#dc2626'], seg = (w[1] - w[0]) / 5; for (var k = 0; k < 5; k++) { cx.fillStyle = cols[k]; cx.fillRect(W * (w[0] + seg * k) / c.dur, H - 16, W * seg / c.dur + 1, 16); cx.fillStyle = '#fff'; cx.font = '700 10px system-ui,sans-serif'; cx.fillText(String(5 - k), W * (w[0] + seg * k) / c.dur + 3, H - 8); } });
    cx.fillStyle = '#fff'; cx.fillRect(0, H - 16, W * t / c.dur, 3);
    (o.clicks || []).forEach(function (k) { cx.fillStyle = '#ffd400'; cx.fillRect(W * k / c.dur - 1, H - 16, 3, 16); cx.beginPath(); cx.moveTo(W * k / c.dur - 5, H - 16); cx.lineTo(W * k / c.dur + 6, H - 16); cx.lineTo(W * k / c.dur + 0.5, H - 9); cx.fill(); });
  }

  function score(idx, clicks) {
    var c = CLIPS[idx], g = [], i;
    for (i = 1; i < clicks.length; i++) g.push(clicks[i] - clicks[i - 1]);
    var mean = g.length ? g.reduce(function (a, b) { return a + b; }, 0) / g.length : 0;
    var cheat = clicks.length > 10 * c.wins.length || (clicks.length >= 6 && g.every(function (x) { return Math.abs(x - mean) < 0.25; }));
    var parts = c.wins.map(function (w) { var hit = null; clicks.forEach(function (k) { if (hit == null && k >= w[0] && k < w[1]) hit = k; });
      return { score: cheat || hit == null ? 0 : 5 - Math.floor((hit - w[0]) / ((w[1] - w[0]) / 5)), delay: hit == null ? null : hit - w[0] }; });
    return { cheat: cheat, parts: parts, total: parts.reduce(function (a, p) { return a + p.score; }, 0), max: c.wins.length * 5 };
  }

  var raf = 0, live = null;
  function stop() { cancelAnimationFrame(raf); live = null; }
  /* play(canvas, idx, {label, onFrame(v, t), onEnd(clicks)}) returns {click()} */
  function play(cv, idx, o) {
    stop(); o = o || {}; var c = CLIPS[idx], t = 0, last = null, clicks = [], me = live = {};
    /* the clip clock only moves while frames are drawn, so a call or app switch cannot run the clip on in the background */
    function clock() { return t + (last == null ? 0 : Math.min(performance.now() - last, 100) / 1000); }
    function frame(now) { if (live !== me) return; if (last != null) t += Math.min(now - last, 100) / 1000; last = now; if (t >= c.dur) { draw(cv, idx, c.dur, { label: o.label, clicks: clicks }); live = null; if (o.onFrame) o.onFrame(0, c.dur); if (o.onEnd) o.onEnd(clicks); return; }
      draw(cv, idx, t, { label: o.label, clicks: clicks }); if (o.onFrame) o.onFrame(speed(c, t), t); raf = requestAnimationFrame(frame); }
    raf = requestAnimationFrame(frame);
    return { click: function () { if (live !== me) return false; clicks.push(clock()); return true; } };
  }
  /* replay with the scoring windows and the learner's clicks drawn on the timeline */
  function review(cv, idx, clicks, o) {
    stop(); o = o || {}; var c = CLIPS[idx], t = 0, last = null, me = live = {};
    function frame(now) { if (live !== me) return; if (last != null) t += Math.min(now - last, 100) / 1000; last = now; if (t >= c.dur) { draw(cv, idx, c.dur, { label: o.label, clicks: clicks, review: 1 }); live = null; if (o.onEnd) o.onEnd(); return; }
      draw(cv, idx, t, { label: o.label, clicks: clicks, review: 1 }); raf = requestAnimationFrame(frame); }
    raf = requestAnimationFrame(frame);
  }
  window.SQHZ = { W: W, H: H, clips: CLIPS, draw: draw, play: play, review: review, score: score, stop: stop, dist: dist, hazards: CLIPS.reduce(function (a, c) { return a + c.wins.length; }, 0) };
})();
