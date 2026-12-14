
/* DSQX 3D car — one real 3D model, so the whole body stays the same as it drives, skids, spins and flashes.
   Needs three.js r128 (window.THREE). Returns null if WebGL is unavailable so the SVG car is used instead. */
window.DSQXCar3D = function (stage, hooks) {
  var T = window.THREE; if (!T || !stage) return null;
  var canvas = document.createElement("canvas"), renderer;
  canvas.className = "dsqx-cs-3d"; canvas.setAttribute("aria-hidden", "true");
  try { renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: "high-performance" }); } catch (e) { return null; }
  if (!renderer.getContext()) return null;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = .92;
  renderer.setClearColor(0x000000, 0);
  var sky = stage.querySelector(".dsqx-cs-sky");
  stage.insertBefore(canvas, sky ? sky.nextSibling : stage.firstChild);
  stage.classList.add("is-3d");

  var PI = Math.PI, scene = new T.Scene();
  scene.fog = new T.Fog(0x0b0b0d, 20, 92);
  var cam = new T.PerspectiveCamera(38, 1, 0.1, 300);
  var CAM = new T.Vector3(0, 1.55, 8.2), LOOK = new T.Vector3(0, 0.85, 0);

  /* ---------- helpers ---------- */
  function tex(w, h, draw, srgb) {
    var c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
    var t = new T.CanvasTexture(c); if (srgb !== false) t.encoding = T.sRGBEncoding;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t;
  }
  function radial(inner, outer) {
    return tex(128, 128, function (g, w) { var r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, inner); r.addColorStop(1, outer); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  }
  function ext(shape, depth, bevel) {
    var g = new T.ExtrudeGeometry(shape, { depth: depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 5, curveSegments: 20 });
    g.translate(0, 0, -depth / 2); g.rotateY(-PI / 2); g.computeVertexNormals(); return g; // profile x (length) -> world z (front = +z)
  }
  function box(w, h, d, mat, x, y, z, parent) { var m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); (parent || body).add(m); return m; }
  function plane(w, h, mat, x, y, z, ry, parent) { var m = new T.Mesh(new T.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.y = ry || 0; (parent || body).add(m); return m; }
  function keys(k, u) { // smooth keyframe interpolation [[u,v],...]
    if (u <= k[0][0]) return k[0][1];
    for (var i = 1; i < k.length; i++) if (u <= k[i][0]) { var a = k[i - 1], b = k[i], s = (u - a[0]) / (b[0] - a[0]); s = s * s * (3 - 2 * s); return a[1] + (b[1] - a[1]) * s; }
    return k[k.length - 1][1];
  }
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function easeOut3(u) { return 1 - Math.pow(1 - u, 3); }
  function easeInOut3(u) { return u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }

  /* ---------- reflections for the glossy paint ---------- */
  var pm = new T.PMREMGenerator(renderer), env = new T.Scene();
  env.add(new T.Mesh(new T.SphereGeometry(20, 16, 8), new T.MeshBasicMaterial({ color: 0x121216, side: T.BackSide })));
  function panel(w, h, x, y, z, c, i) { var m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); }
  panel(16, 3, 0, 12, 3, 0xffffff, 1.6); panel(9, 2, -12, 6, 1, 0xffffff, .9); panel(9, 2, 12, 5, -2, 0xffe6d6, .8);
  panel(12, 3, 0, 4, -14, 0xff2a2a, .7); panel(7, 2, 0, 3, 14, 0xffffff, .6);
  scene.environment = pm.fromScene(env, 0.04).texture;

  scene.add(new T.HemisphereLight(0x8a90a0, 0x0a0606, 0.32));
  var key = new T.DirectionalLight(0xffffff, 1.05); key.position.set(4, 8, 7); scene.add(key);
  var rim = new T.DirectionalLight(0xff3434, .55); rim.position.set(-6, 3, -8); scene.add(rim);

  /* ---------- road ---------- */
  var roadTex = tex(256, 512, function (g, w, h) {
    g.fillStyle = "#141416"; g.fillRect(0, 0, w, h);
    for (var i = 0; i < 3000; i++) { g.fillStyle = "rgba(255,255,255," + (Math.random() * .05).toFixed(3) + ")"; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    g.fillStyle = "#D10A11"; g.fillRect(8, 0, 9, h); g.fillRect(w - 17, 0, 9, h);
    g.fillStyle = "#ececec"; g.fillRect(w / 2 - 5, 40, 10, 220);
  });
  roadTex.wrapS = roadTex.wrapT = T.RepeatWrapping; roadTex.repeat.set(1, 30);
  var road = new T.Mesh(new T.PlaneGeometry(7.5, 300), new T.MeshStandardMaterial({ map: roadTex, roughness: .9, color: 0x9a9a9a }));
  road.rotation.x = -PI / 2; road.position.z = -130; scene.add(road);
  var ground = new T.Mesh(new T.PlaneGeometry(500, 500), new T.MeshStandardMaterial({ color: 0x08080a, roughness: 1 }));
  ground.rotation.x = -PI / 2; ground.position.y = -0.01; scene.add(ground);

  /* ---------- the car ---------- */
  var car = new T.Group(), body = new T.Group(); car.add(body); scene.add(car);
  var paint = new T.MeshPhysicalMaterial({ color: 0xb0050b, metalness: .45, roughness: .2, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: .9 });
  var glass = new T.MeshPhysicalMaterial({ color: 0x06070a, metalness: .3, roughness: .04, clearcoat: 1, envMapIntensity: 1.7 });
  var black = new T.MeshStandardMaterial({ color: 0x0d0d0f, roughness: .55 });
  var chrome = new T.MeshStandardMaterial({ color: 0xd5d8de, metalness: 1, roughness: .22 });
  var tyreM = new T.MeshStandardMaterial({ color: 0x111112, roughness: .92 });

  var bs = new T.Shape(); // side profile, x = length (front +), y = height
  bs.moveTo(-2.12, .34); bs.lineTo(-1.78, .34); bs.absarc(-1.36, .34, .42, PI, 0, true);
  bs.lineTo(.94, .34); bs.absarc(1.36, .34, .42, PI, 0, true); bs.lineTo(2.1, .34);
  bs.quadraticCurveTo(2.26, .36, 2.25, .58); bs.quadraticCurveTo(2.22, .8, 1.95, .86);
  bs.lineTo(.95, .98); bs.lineTo(-1.85, 1.02); bs.quadraticCurveTo(-2.2, 1, -2.22, .75); bs.quadraticCurveTo(-2.26, .4, -2.12, .34);
  body.add(new T.Mesh(ext(bs, 1.62, .07), paint));

  var gs = new T.Shape(); // glasshouse
  gs.moveTo(1, .97); gs.lineTo(.2, 1.4); gs.quadraticCurveTo(.06, 1.46, -.2, 1.46); gs.lineTo(-1.42, 1.45);
  gs.quadraticCurveTo(-1.68, 1.44, -1.8, 1.28); gs.lineTo(-1.98, 1.01); gs.lineTo(1, .97);
  body.add(new T.Mesh(ext(gs, 1.36, .06), glass));
  var rs = new T.Shape(); // roof panel
  rs.moveTo(.16, 1.43); rs.quadraticCurveTo(.04, 1.5, -.2, 1.5); rs.lineTo(-1.42, 1.49); rs.quadraticCurveTo(-1.62, 1.48, -1.7, 1.38); rs.lineTo(-1.42, 1.44); rs.lineTo(.16, 1.43);
  body.add(new T.Mesh(ext(rs, 1.3, .07), paint));
  [-1, 1].forEach(function (s) { // pillars + mirrors
    var a = box(.07, .05, .92, paint, s * .74, 1.19, .6); a.rotation.x = .52;
    box(.07, .46, .13, paint, s * .745, 1.22, -.42);
    var c = box(.07, .05, .7, paint, s * .74, 1.24, -1.72); c.rotation.x = -.72;
    box(.2, .1, .12, paint, s * .96, 1.04, .82); box(.02, .08, .1, glass, s * 1.065, 1.04, .82);
  });

  // lights, grille, plates
  var hlMat = new T.MeshStandardMaterial({ color: 0xf2f5fa, emissive: 0xfff4dc, emissiveIntensity: .2, metalness: .1, roughness: .05 });
  var housingMat = new T.MeshPhysicalMaterial({ color: 0x16181c, metalness: 1, roughness: .16, clearcoat: 1, clearcoatRoughness: .05 });
  var coverMat = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0, metalness: 0, transparent: true, opacity: .16, clearcoat: 1, envMapIntensity: 2.2, depthWrite: false });
  var drlMat = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  var amberMat = new T.MeshBasicMaterial({ color: 0xff9a1a, toneMapped: false });
  var tailMat = new T.MeshStandardMaterial({ color: 0x5a0000, emissive: 0xff1010, emissiveIntensity: .9 });
  var glowTex = radial("rgba(255,248,225,1)", "rgba(255,220,140,0)");
  var streakTex = tex(256, 64, function (g, w, h) { g.translate(w / 2, h / 2); g.scale(1, h / w * .7); var r = g.createRadialGradient(0, 0, 0, 0, 0, w / 2); r.addColorStop(0, "rgba(255,252,240,1)"); r.addColorStop(.25, "rgba(255,236,200,.55)"); r.addColorStop(1, "rgba(255,220,160,0)"); g.fillStyle = r; g.fillRect(-w / 2, -w / 2, w, w); });
  var beamTex = tex(64, 256, function (g, w, h) { var r = g.createLinearGradient(0, 0, 0, h); r.addColorStop(0, "rgba(255,246,220,.9)"); r.addColorStop(.35, "rgba(255,240,210,.35)"); r.addColorStop(1, "rgba(255,240,210,0)"); g.fillStyle = r; g.fillRect(0, 0, w, h); });
  var glows = [], spots = [], streaks = [], beams = [];
  var hShape = new T.Shape(); hShape.moveTo(-.25, -.06); hShape.lineTo(.2, -.072); hShape.quadraticCurveTo(.285, -.06, .272, .02); hShape.lineTo(.215, .074); hShape.lineTo(-.2, .068); hShape.quadraticCurveTo(-.272, .05, -.25, -.06);
  var hGeo = new T.ExtrudeGeometry(hShape, { depth: .05, bevelEnabled: true, bevelThickness: .012, bevelSize: .012, bevelSegments: 3, curveSegments: 12 });
  var beamGeo = new T.ConeGeometry(.8, 3.1, 28, 1, true); beamGeo.rotateX(-PI / 2); beamGeo.translate(0, 0, 3.1 / 2);
  [-1, 1].forEach(function (s) {
    var u = new T.Group(); u.position.set(s * .6, .74, 2.19); u.rotation.y = s * .1; u.scale.x = s; body.add(u);
    u.add(new T.Mesh(hGeo, housingMat));
    var cov = new T.Mesh(hGeo, coverMat); cov.position.z = .014; u.add(cov);
    [-.105, .075].forEach(function (lx) { // twin projector lenses with chrome rings
      var ring = new T.Mesh(new T.TorusGeometry(.05, .009, 10, 32), chrome); ring.position.set(lx, .01, .064); u.add(ring);
      var lens = new T.Mesh(new T.SphereGeometry(.045, 24, 12, 0, PI * 2, 0, PI / 2), hlMat); lens.rotation.x = PI / 2; lens.position.set(lx, .01, .05); u.add(lens);
    });
    var crv = new T.CatmullRomCurve3([new T.Vector3(-.235, -.046, .064), new T.Vector3(-.05, -.058, .066), new T.Vector3(.16, -.052, .066), new T.Vector3(.238, .0, .064), new T.Vector3(.198, .058, .062)]);
    u.add(new T.Mesh(new T.TubeGeometry(crv, 48, .0075, 8, false), drlMat)); // LED signature strip
    box(.045, .02, .02, amberMat, .232, .05, .058, u); // indicator
    box(.42, .12, .06, tailMat, s * .6, .84, -2.27);
    var g = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xfff1cf, transparent: true, opacity: .3, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
    g.position.set(-.015, .01, .2); g.scale.set(.5, .5, 1); u.add(g); glows.push(g);
    var st = new T.Sprite(new T.SpriteMaterial({ map: streakTex, color: 0xfff6e4, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
    st.position.set(-.015, .01, .24); u.add(st); streaks.push(st);
    var bm = new T.Mesh(beamGeo, new T.MeshBasicMaterial({ map: beamTex, color: 0xfff1d6, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }));
    bm.position.set(-.015, .01, .08); bm.rotation.x = .09; u.add(bm); beams.push(bm);
    var sp = new T.SpotLight(0xfff1d6, 0, 34, .42, .65, 1.4); sp.position.set(s * .6, .74, 2.5);
    sp.target.position.set(s * .9, 0, 14); body.add(sp); body.add(sp.target); spots.push(sp);
  });
  box(.86, .16, .05, black, 0, .6, 2.27);
  box(1.86, .1, .08, black, 0, .4, 2.26); box(1.86, .1, .08, black, 0, .4, -2.26);
  function plateTex(bg) { return tex(512, 112, function (g, w, h) { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = "#111"; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = "#111"; g.font = "bold 76px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("DR18 VSQ", w / 2, h / 2 + 4); }); }
  plane(.52, .114, new T.MeshStandardMaterial({ map: plateTex("#f6f6f2"), roughness: .4 }), 0, .47, 2.335);
  plane(.52, .114, new T.MeshStandardMaterial({ map: plateTex("#f6c400"), roughness: .4 }), 0, .56, -2.335, PI);
  var lTex = tex(128, 128, function (g, w) { g.fillStyle = "#fff"; g.fillRect(0, 0, w, w); g.fillStyle = "#D10A11"; g.fillRect(34, 18, 26, 92); g.fillRect(34, 84, 62, 26); });
  var lMat = new T.MeshStandardMaterial({ map: lTex, roughness: .5 });
  plane(.18, .18, lMat, -.66, .47, 2.33); plane(.18, .18, lMat, .66, .56, -2.33, PI);

  // DriveSQ door decals (each side reads correctly)
  var decal = tex(512, 128, function (g, w, h) { g.font = "800 92px 'Barlow Condensed', Oswald, Arial Narrow, sans-serif"; g.textBaseline = "middle"; g.textAlign = "left"; var a = g.measureText("Drive").width, b = g.measureText("SQ").width, x = (w - a - b) / 2; g.fillStyle = "#fff"; g.fillText("Drive", x, h / 2 + 4); g.fillStyle = "#111"; g.fillText("SQ", x + a, h / 2 + 4); });
  var decalMat = new T.MeshStandardMaterial({ map: decal, transparent: true, roughness: .35, polygonOffset: true, polygonOffsetFactor: -2 });
  plane(1.3, .325, decalMat, .884, .66, -.15, PI / 2); plane(1.3, .325, decalMat, -.884, .66, -.15, -PI / 2);

  // roof sign
  var signTex = tex(768, 168, function (g, w, h) {
    g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.strokeStyle = "#D10A11"; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14);
    [26, w - 26 - 116].forEach(function (x) { g.fillStyle = "#fff"; g.fillRect(x, 26, 116, 116); g.strokeStyle = "#D10A11"; g.lineWidth = 6; g.strokeRect(x + 3, 29, 110, 110); g.fillStyle = "#D10A11"; g.fillRect(x + 32, 40, 22, 86); g.fillRect(x + 32, 104, 56, 22); });
    g.font = "800 112px 'Barlow Condensed', Oswald, Arial Narrow, sans-serif"; g.textBaseline = "middle"; g.textAlign = "left";
    var a = g.measureText("Drive").width, b = g.measureText("SQ").width, x = (w - a - b) / 2; g.fillStyle = "#111"; g.fillText("Drive", x, h / 2 + 6); g.fillStyle = "#D10A11"; g.fillText("SQ", x + a, h / 2 + 6);
  });
  var signFace = new T.MeshStandardMaterial({ map: signTex, emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: .35, roughness: .4 });
  var signSide = new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0xff2020, emissiveIntensity: .25, roughness: .4 });
  var signL = new T.MeshStandardMaterial({ map: lTex, emissive: 0xffffff, emissiveMap: lTex, emissiveIntensity: .3, roughness: .4 });
  box(.62, .06, .22, black, 0, 1.56, -.62);
  var sign = new T.Mesh(new T.BoxGeometry(1.24, .3, .17), [signL, signL, signSide, signSide, signFace, signFace]);
  sign.position.set(0, 1.74, -.62); body.add(sign);

  // driver (UK right-hand drive: driver's window is on the car's right = -x)
  var skin = new T.MeshStandardMaterial({ color: 0xc98b5e, roughness: .65 });
  var hairM = new T.MeshStandardMaterial({ color: 0x1d130d, roughness: .8 });
  var topM = new T.MeshStandardMaterial({ color: 0x1e222b, roughness: .7 });
  var darkM = new T.MeshBasicMaterial({ color: 0x111111 });
  var driver = new T.Group(); driver.scale.setScalar(1.18); body.add(driver);
  var torso = new T.Mesh(new T.SphereGeometry(.2, 24, 16), topM); torso.scale.set(1, .78, .82); driver.add(torso);
  var neck = new T.Mesh(new T.CylinderGeometry(.05, .055, .12, 14), skin); neck.position.y = .17; driver.add(neck);
  var headG = new T.Group(); headG.position.y = .31; driver.add(headG);
  headG.add(new T.Mesh(new T.SphereGeometry(.135, 32, 24), skin));
  var hair = new T.Mesh(new T.SphereGeometry(.143, 32, 16, 0, PI * 2, 0, PI * .52), hairM); hair.position.set(0, .012, -.012); hair.rotation.x = -.22; headG.add(hair);
  [-1, 1].forEach(function (s) {
    var eye = new T.Mesh(new T.SphereGeometry(.017, 12, 10), darkM); eye.position.set(s * .047, .022, .124); headG.add(eye);
    var shine = new T.Mesh(new T.SphereGeometry(.005, 8, 6), new T.MeshBasicMaterial({ color: 0xffffff })); shine.position.set(s * .047 + .005, .028, .14); headG.add(shine);
    var brow = new T.Mesh(new T.BoxGeometry(.04, .008, .01), hairM); brow.position.set(s * .048, .062, .124); brow.rotation.z = -s * .18; headG.add(brow);
    var ear = new T.Mesh(new T.SphereGeometry(.03, 12, 10), skin); ear.position.set(s * .133, 0, 0); ear.scale.set(.6, 1, 1); headG.add(ear);
  });
  var nose = new T.Mesh(new T.SphereGeometry(.02, 12, 10), skin); nose.position.set(0, -.006, .136); headG.add(nose);
  var smile = new T.Mesh(new T.TorusGeometry(.046, .01, 8, 20, PI), new T.MeshStandardMaterial({ color: 0x7c1d1d, roughness: .6 }));
  smile.rotation.z = PI; smile.position.set(0, -.038, .118); smile.scale.set(1, .75, 1); headG.add(smile);
  var armG = new T.Group(); armG.position.set(-.15, .08, .05); driver.add(armG);
  var upper = new T.Mesh(new T.CylinderGeometry(.045, .05, .26, 14), topM); upper.position.y = .13; armG.add(upper);
  var elbow = new T.Group(); elbow.position.y = .26; armG.add(elbow);
  var fore = new T.Mesh(new T.CylinderGeometry(.038, .044, .24, 14), skin); fore.position.y = .12; elbow.add(fore);
  var hand = new T.Mesh(new T.SphereGeometry(.05, 16, 12), skin); hand.position.y = .25; hand.scale.set(1, 1.1, .8); elbow.add(hand);
  var licTex = tex(512, 324, function (g, w, h) {
    var r = g.createLinearGradient(0, 0, w, h); r.addColorStop(0, "#f7c8d6"); r.addColorStop(.6, "#fde7ee"); r.addColorStop(1, "#d8f0e2"); g.fillStyle = r; g.fillRect(0, 0, w, h);
    g.fillStyle = "#1d3b8b"; g.fillRect(0, 0, w, 62); g.fillStyle = "#fff"; g.font = "800 40px Arial, sans-serif"; g.textBaseline = "middle"; g.fillText("DRIVING LICENCE", 22, 33);
    g.fillStyle = "#cfd5de"; g.fillRect(24, 86, 130, 166); g.fillStyle = "#7c8696"; g.beginPath(); g.arc(89, 148, 34, 0, PI * 2); g.fill(); g.fillRect(45, 196, 88, 56);
    g.fillStyle = "#1c1c1c"; g.font = "700 30px Arial, sans-serif"; g.fillText("1. DRIVESQ", 176, 106); g.fillText("2. LEARNER", 176, 146); g.font = "600 24px Arial, sans-serif"; g.fillText("9. B  AUTO / MANUAL", 176, 186);
    g.save(); g.translate(352, 252); g.rotate(-.12); g.strokeStyle = "#159a3e"; g.lineWidth = 7; g.strokeRect(-130, -36, 260, 72); g.fillStyle = "#159a3e"; g.font = "900 46px Arial, sans-serif"; g.textAlign = "center"; g.fillText("PASSED ✓", 0, 3); g.restore();
    g.strokeStyle = "rgba(0,0,0,.25)"; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4);
  });
  var cardWhite = new T.MeshStandardMaterial({ color: 0xf4f4f4, roughness: .4 });
  var card = new T.Mesh(new T.BoxGeometry(.3, .19, .006), [cardWhite, cardWhite, cardWhite, cardWhite, new T.MeshStandardMaterial({ map: licTex, roughness: .25, metalness: 0, emissive: 0xffffff, emissiveMap: licTex, emissiveIntensity: .25 }), cardWhite]);
  card.position.set(0, .36, .03); card.scale.setScalar(1.25); elbow.add(card);
  var IN = { x: -.42, y: 1.08, z: .32 }, OUT = { x: -.9, y: 1.1, z: .36 };
  function driverPose(out, arm, wave, t) {
    driver.visible = out > 0.001;
    driver.position.set(IN.x + (OUT.x - IN.x) * out, IN.y + (OUT.y - IN.y) * out, IN.z + (OUT.z - IN.z) * out);
    driver.rotation.set(0, 0, .3 * out);
    headG.rotation.set(-.05, .18 * out, -.22 * out + .06 * Math.sin(t * 3.1) * arm);
    armG.rotation.set(.35 * arm, 0, -.4 + 1.05 * arm);
    elbow.rotation.z = wave * Math.sin(t * PI * 2 * 2.1) - .1 * arm;
    card.rotation.set(-.35 * arm, 0, -(armG.rotation.z + elbow.rotation.z) + .12 * Math.sin(t * PI * 2 * 2.1));
  }
  driverPose(0, 0, 0, 0);
  var say = document.createElement("div"); say.className = "dsqx-cs-say"; say.setAttribute("aria-hidden", "true"); say.innerHTML = "I passed first time! <span>🎉</span>"; stage.appendChild(say);
  var sayOn = false, hp = new T.Vector3();

  // wheels
  var wheels = [];
  [[.79, 1.36], [-.79, 1.36], [.79, -1.36], [-.79, -1.36]].forEach(function (p) {
    var w = new T.Group(), spin = new T.Group(); w.add(spin);
    var tyre = new T.Mesh(new T.CylinderGeometry(.36, .36, .26, 32), tyreM); tyre.rotation.z = PI / 2; spin.add(tyre);
    var rimG = new T.Mesh(new T.CylinderGeometry(.24, .24, .27, 24), chrome); rimG.rotation.z = PI / 2; spin.add(rimG);
    for (var k = 0; k < 5; k++) { var sp = new T.Mesh(new T.BoxGeometry(.285, .045, .4), black); sp.rotation.x = k * PI / 5; spin.add(sp); }
    w.position.set(p[0], .36, p[1]); car.add(w); wheels.push({ g: w, s: spin, rear: p[1] < 0 });
  });

  // soft contact shadow
  var sh = new T.Mesh(new T.PlaneGeometry(2.7, 5.2), new T.MeshBasicMaterial({ map: radial("rgba(0,0,0,.85)", "rgba(0,0,0,0)"), transparent: true, depthWrite: false }));
  sh.rotation.x = -PI / 2; sh.position.y = .006; car.add(sh);

  /* ---------- tyre smoke + skid marks ---------- */
  var smokeTex = radial("rgba(235,235,240,.6)", "rgba(200,200,210,0)"), puffs = [];
  for (var i = 0; i < 90; i++) {
    var sm = new T.Sprite(new T.SpriteMaterial({ map: smokeTex, color: 0xa6a6ae, transparent: true, opacity: 0, depthWrite: false }));
    sm.visible = false; scene.add(sm); puffs.push({ s: sm, life: 0, max: 1, v: new T.Vector3() });
  }
  var pi = 0;
  function puff(p, strength) {
    var o = puffs[pi++ % puffs.length]; o.s.position.copy(p); o.s.position.y = .25;
    o.v.set((Math.random() - .5) * 1.6, .5 + Math.random() * .8, (Math.random() - .5) * 1.6);
    o.life = 0; o.max = 1.4 + Math.random() * 1.2; o.k = strength || 1; o.s.visible = true;
  }
  var markMat = new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
  var markGeo = new T.PlaneGeometry(.17, .16); markGeo.rotateX(-PI / 2);
  var marks = [], mi = 0, last = wheels.map(function () { return null; });
  for (i = 0; i < 900; i++) { var m = new T.Mesh(markGeo, markMat); m.visible = false; m.position.y = .004; scene.add(m); marks.push(m); }
  var wp = new T.Vector3();
  function mark(idx) {
    wheels[idx].g.getWorldPosition(wp);
    var L = last[idx]; if (L && L.distanceTo(wp) < .06) return;
    var m = marks[mi++ % marks.length]; m.position.set(wp.x, .004, wp.z); m.visible = true;
    if (L) { var dx = wp.x - L.x, dz = wp.z - L.z; m.rotation.y = Math.atan2(dx, dz); m.scale.z = Math.min(2.2, Math.sqrt(dx * dx + dz * dz) / .16 + .35); } else m.rotation.y = car.rotation.y;
    last[idx] = (last[idx] || new T.Vector3()).copy(wp);
  }

  /* ---------- lights state ---------- */
  var lightOn = 0, lightTarget = 0;
  function setLights(on, flash) { lightTarget = on ? (flash ? 1.35 : 1) : 0; if (hooks && hooks.lights) hooks.lights(on, flash); }

  /* ---------- sizing + loop ---------- */
  function size() { var w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  size(); if (window.ResizeObserver) new ResizeObserver(size).observe(stage); else window.addEventListener("resize", size);

  var t0 = -1, clock = 0, prev = 0, visible = true, raf = 0, shake = 0, events = {}, fov = 38;
  function reset() {
    car.position.set(0, 0, -75); car.rotation.set(0, 0, 0); body.rotation.set(0, 0, 0); body.position.y = 0;
    marks.forEach(function (m) { m.visible = false; }); markMat.opacity = .62; last = wheels.map(function () { return null; });
    puffs.forEach(function (o) { o.s.visible = false; }); lightOn = lightTarget = 0; setLights(false); events = {}; fov = 38;
    driverPose(0, 0, 0, 0); sayOn = false; say.classList.remove("show");
  }
  function once(name, fn) { if (!events[name]) { events[name] = 1; fn(); } }
  function pose(t, dt) {
    var u, wheelSpeed = 0;
    var A = 1.4; if (t >= A) t += 5 - A; // approach time; everything after it keeps its pacing
    if (t < 5) { // far away, driving steadily straight at the customer
      u = t / A; car.position.set(0, 0, -75 + 66 * u); wheelSpeed = 66 / A;
      body.rotation.x = Math.sin(t * 9) * .004; body.position.y = Math.sin(t * 13) * .006;
    } else if (t < 6.5) { // hard braking -> skid: tail kicks out, counter-steer, settle
      u = (t - 5) / 1.5;
      once("skid", function () { shake = .35; if (hooks && hooks.onSkid) hooks.onSkid(); });
      car.position.z = -9 + 9 * easeOut3(u);
      car.position.x = keys([[0, 0], [.35, .38], [.7, -.16], [1, 0]], u);
      car.rotation.y = keys([[0, 0], [.35, -.56], [.7, .22], [.88, -.06], [1, 0]], u);
      body.rotation.z = keys([[0, 0], [.3, .075], [.65, -.05], [1, 0]], u);
      body.rotation.x = keys([[0, 0], [.12, .055], [.6, .03], [.85, -.018], [1, 0]], u);
      if (u < .85) { for (var w = 0; w < 4; w++) mark(w); if (Math.random() < .9) { wheels[2].g.getWorldPosition(wp); puff(wp); wheels[3].g.getWorldPosition(wp); puff(wp); } if (Math.random() < .35) { wheels[0].g.getWorldPosition(wp); puff(wp, .7); } }
    } else if (t < 6.8) { body.rotation.set(0, 0, 0); car.rotation.y = 0; car.position.set(0, 0, 0); last = wheels.map(function () { return null; });
    } else if (t < 8.7) { // 360° donut around the front wheels, smoke pouring off the rears
      u = (t - 6.8) / 1.9; var yaw = -2 * PI * easeInOut3(u), R = .42; fov = 38 + 7 * Math.sin(PI * u);
      car.rotation.y = yaw; car.position.x = -Math.sin(yaw) * R; car.position.z = R - Math.cos(yaw) * R;
      body.rotation.z = .07 * Math.sin(PI * u); body.rotation.x = -.02 * Math.sin(PI * u);
      wheelSpeed = 30 * Math.sin(PI * u) + 2;
      if (u > .04 && u < .96) { mark(2); mark(3); for (var q = 0; q < 2; q++) { wheels[2 + q].g.getWorldPosition(wp); puff(wp, 1.1); } }
    } else if (t < 9.2) { // settle on the suspension
      u = (t - 8.7) / .5; car.rotation.y = 0; car.position.set(0, 0, 0); body.rotation.z = 0;
      body.rotation.x = .025 * Math.sin(u * PI * 3) * (1 - u);
    } else if (t < 10.2) { // roll up closer to the customer
      u = easeInOut3((t - 9.2) / 1); car.position.z = 1.5 * u; wheelSpeed = 2.4 * Math.sin(PI * (t - 9.2)); fov = 38 - 7 * u;
      body.rotation.x = 0;
    } else { // the driver leans out and waves his licence, then the car flashes its headlights at the customer
      car.position.z = 1.5; fov = 31;
      var out = easeOut3(clamp01((t - 10.3) / .7)), arm = easeInOut3(clamp01((t - 10.75) / .45));
      var wave = t < 11.1 ? 0 : t < 14.5 ? .42 : .26;
      driverPose(out, arm, wave * clamp01((t - 11.1) / .3), t);
      sayOn = t > 11.25;
      var f = t - 11.7;
      if (f >= 0) once("f1", function () { setLights(true, true); });
      if (f >= .17) once("f2", function () { setLights(false); });
      if (f >= .32) once("f3", function () { setLights(true, true); });
      if (f >= .49) once("f4", function () { setLights(false); });
      if (f >= .64) once("f5", function () { setLights(true, true); });
      if (f >= 1.0) once("f6", function () { setLights(true); if (hooks && hooks.done) hooks.done(); });
      body.position.y = Math.sin(t * 2.2) * .008; body.rotation.x = Math.sin(t * 2.2 + 1) * .003;
    }
    wheels.forEach(function (w) { w.s.rotation.x += wheelSpeed * dt / .36; });
  }
  var frozen = false;
  function step(now) {
    raf = 0; if (frozen) return; var dt = Math.min(.1, prev ? (now - prev) / 1000 : 0); prev = now;
    update(dt);
    if (visible && !document.hidden) raf = requestAnimationFrame(step);
  }
  function update(dt, noRender) {
    if (t0 >= 0) { var fast = clock < 6.7 ? 1.6 : 1; clock += dt * fast; pose(clock, dt * fast); }
    // lights
    lightOn += (lightTarget - lightOn) * Math.min(1, dt * 28);
    hlMat.emissiveIntensity = .2 + lightOn * 2.4;
    var fl = Math.max(0, lightOn - 1) / .35;
    streaks.forEach(function (st) { st.material.opacity = Math.min(1, lightOn * .22 + fl * .85); st.scale.set(1 + lightOn * 1.4 + fl * 2.6, .16 + fl * .12, 1); });
    beams.forEach(function (bm) { bm.material.opacity = lightOn * .09 + fl * .06; });
    spots.forEach(function (s) { s.intensity = lightOn * 3.2; });
    glows.forEach(function (g) { var k = .25 + lightOn * .55; g.material.opacity = Math.min(.85, k); var sc = .45 + lightOn * .6; g.scale.set(sc, sc, 1); });
    signFace.emissiveIntensity = .35 + lightOn * .25;
    // smoke
    puffs.forEach(function (o) {
      if (!o.s.visible) return; o.life += dt; var a = o.life / o.max;
      if (a >= 1) { o.s.visible = false; return; }
      o.s.position.addScaledVector(o.v, dt); o.v.multiplyScalar(.985); o.v.y += .25 * dt;
      var sc = (.5 + a * 2.6) * (o.k || 1); o.s.scale.set(sc, sc, 1); o.s.material.opacity = .45 * Math.sin(PI * Math.min(1, a * 1.15)) * (o.k || 1);
    });
    if (clock > 12) markMat.opacity = Math.max(.38, markMat.opacity - dt * .03);
    // camera (with a little shake on the skid)
    shake = Math.max(0, shake - dt);
    var sk = shake * .35;
    cam.position.set(CAM.x + (Math.random() - .5) * sk, CAM.y + (Math.random() - .5) * sk * .6, CAM.z);
    if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); }
    cam.lookAt(LOOK);
    if (sayOn !== say.classList.contains("show")) say.classList.toggle("show", sayOn);
    if (sayOn) { headG.getWorldPosition(hp); hp.y += .4; hp.project(cam); say.style.left = ((hp.x + 1) / 2 * 100).toFixed(2) + "%"; say.style.top = ((1 - hp.y) / 2 * 100).toFixed(2) + "%"; }
    if (!noRender) renderer.render(scene, cam);
  }
  function kick() { if (!raf && visible && !document.hidden) { prev = 0; raf = requestAnimationFrame(step); } }
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; kick(); }).observe(stage);
  document.addEventListener("visibilitychange", kick);
  reset(); car.visible = false; kick();

  var api = {
    play: function () { reset(); car.visible = true; t0 = 0; clock = 0; kick(); },
    seek: function (t) { frozen = true; if (t < clock || t0 < 0) { reset(); car.visible = true; t0 = 0; clock = 0; } while (clock < t) update(1 / 60, true); shake = 0; update(0); },
    still: function () { reset(); car.visible = true; car.position.z = 1.5; fov = 31; t0 = -1; driverPose(1, 1, 0, 0); setLights(true); kick(); }
  };
  stage.__dsqx3d = api;
  return api;
};

