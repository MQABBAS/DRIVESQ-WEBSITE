/* DriveSQ Portal sound effects: all made live with the Web Audio API (no sound files). Same on/off switch as the portals (localStorage dsq_sound). */
(function () {
  var ctx = null, comp = null, unlocked = false;
  var on = function () { try { return localStorage.getItem('dsq_sound') !== 'off'; } catch (e) { return true; } };
  function ac() {
    if (!on()) return null;
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; comp.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    } catch (e) { return null; }
  }
  function out() { return comp || (ctx && ctx.destination); }
  function env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  function osc(c, type, f0, f1, t, dur, peak, dest) { var o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur); env(g, t, 0.012, peak, dur); o.connect(g); g.connect(dest || out()); o.start(t); o.stop(t + dur + 0.1); return o; }
  function noise(c, t, dur, peak, f0, f1, q) {
    var n = c.sampleRate * dur, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    var s = c.createBufferSource(); s.buffer = b; var f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = q || 1.2; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    var g = c.createGain(); env(g, t, dur * 0.25, peak, dur * 0.75); s.connect(f); f.connect(g); g.connect(out()); s.start(t); s.stop(t + dur + 0.05);
  }
  function bell(c, fund, peak, dec, t) { var m = c.createGain(); m.connect(out()); [[1, 1], [2.756, 0.45], [5.404, 0.2]].forEach(function (p) { var o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(fund * p[0], t); g.gain.setValueAtTime(peak * p[1], t); g.gain.exponentialRampToValueAtTime(0.0001, t + dec * (1 / p[0] * 0.7 + 0.3)); o.connect(g); g.connect(m); o.start(t); o.stop(t + dec + 0.05); }); }
  var _hap; function haptics() { if (_hap !== undefined) return _hap; try { var C = window.Capacitor; if (!C) { try { C = window.parent && window.parent.Capacitor; } catch (e) { } } _hap = (C && C.isNativePlatform && C.isNativePlatform()) ? ((C.Plugins && C.Plugins.Haptics) || (C.registerPlugin ? C.registerPlugin('Haptics') : null)) : null; } catch (e) { _hap = null; } return _hap; }
  function buzz(pattern) { try { var H = haptics(); if (H && H.impact) { H.impact({ style: pattern > 20 ? 'MEDIUM' : 'LIGHT' }); return; } if (navigator.vibrate) navigator.vibrate(pattern); } catch (e) { } }
  var S = {
    on: on, count: 0,
    /* the first touch unlocks audio on iPhone */
    unlock: function () { if (unlocked) return; unlocked = true; var c = ac(); if (c) { try { var b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0); } catch (e) { } } },
    hover: function () { var c = ac(); if (!c) return; S.count++; osc(c, 'sine', 780, 940, c.currentTime, 0.07, 0.035); },
    tick: function () { var c = ac(); if (!c) return; S.count++; var t = c.currentTime; osc(c, 'square', 1900, 1500, t, 0.03, 0.05); osc(c, 'sine', 640, 420, t, 0.08, 0.06); buzz(8); },
    /* a starter crank, then the engine catches */
    ignition: function () {
      var c = ac(); if (!c) return false; S.count++; var t = c.currentTime;
      for (var i = 0; i < 3; i++) { var o = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(48 + i * 4, t + i * 0.17); lp.type = 'lowpass'; lp.frequency.value = 320; g.gain.setValueAtTime(0.0001, t + i * 0.17); g.gain.exponentialRampToValueAtTime(0.16, t + i * 0.17 + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.17 + 0.15); o.connect(lp); lp.connect(g); g.connect(out()); o.start(t + i * 0.17); o.stop(t + i * 0.17 + 0.18); }
      var t2 = t + 0.55, o2 = c.createOscillator(), g2 = c.createGain(), f2 = c.createBiquadFilter(); o2.type = 'sawtooth'; o2.frequency.setValueAtTime(52, t2); o2.frequency.exponentialRampToValueAtTime(118, t2 + 0.28); o2.frequency.exponentialRampToValueAtTime(74, t2 + 0.8); f2.type = 'lowpass'; f2.frequency.setValueAtTime(260, t2); f2.frequency.exponentialRampToValueAtTime(900, t2 + 0.3); f2.frequency.exponentialRampToValueAtTime(380, t2 + 0.8);
      g2.gain.setValueAtTime(0.0001, t2); g2.gain.exponentialRampToValueAtTime(0.2, t2 + 0.06); g2.gain.exponentialRampToValueAtTime(0.0001, t2 + 0.9); o2.connect(f2); f2.connect(g2); g2.connect(out()); o2.start(t2); o2.stop(t2 + 0.95);
      noise(c, t2, 0.5, 0.05, 300, 1400, 0.8); buzz([10, 30, 14]); return true;
    },
    /* the engine revs up as you choose */
    rev: function () {
      var c = ac(); if (!c) return; S.count++; var t = c.currentTime, o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
      o.type = 'sawtooth'; o2.type = 'square'; o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(330, t + 0.62); o2.frequency.setValueAtTime(35, t); o2.frequency.exponentialRampToValueAtTime(165, t + 0.62);
      f.type = 'lowpass'; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(2200, t + 0.6); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.17, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
      o.connect(f); o2.connect(f); f.connect(g); g.connect(out()); o.start(t); o2.start(t); o.stop(t + 0.9); o2.stop(t + 0.9); buzz(30);
    },
    whoosh: function () { var c = ac(); if (!c) return; S.count++; noise(c, c.currentTime, 0.6, 0.22, 350, 4200, 0.9); },
    chime: function () { var c = ac(); if (!c) return; S.count++; var t = c.currentTime; bell(c, 1047, 0.16, 0.7, t); bell(c, 1319, 0.14, 0.7, t + 0.11); bell(c, 1568, 0.13, 0.75, t + 0.22); bell(c, 2093, 0.1, 0.9, t + 0.34); },
    welcome: function () { var c = ac(); if (!c) return; S.count++; var t = c.currentTime; [784, 988, 1175, 1568].forEach(function (f, i) { bell(c, f, 0.11, 0.6, t + i * 0.09); }); },
    back: function () { var c = ac(); if (!c) return; S.count++; var t = c.currentTime; bell(c, 880, 0.1, 0.35, t); bell(c, 660, 0.09, 0.4, t + 0.1); },
    toggle: function (v) { try { localStorage.setItem('dsq_sound', v ? 'on' : 'off'); } catch (e) { } if (v) { S.tick(); } }
  };
  window.DSQSfx = S;
})();
