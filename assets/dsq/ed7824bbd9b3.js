
/* DSQX motion — scroll car on the progress bar, cars driving across the road dividers, card tilt */
(function () {
  "use strict";
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* side-view DriveSQ car (shared by the scroll car and the road dividers) */
  var uid = 0;
  function carSVG(cls) {
    var u = "dsqm" + (++uid);
    return ('<svg class="' + cls + '" viewBox="0 18 400 262" aria-hidden="true">' +
      '<defs><linearGradient id="dsqmB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff2d35"/><stop offset=".55" stop-color="#D10A11"/><stop offset="1" stop-color="#8f0007"/></linearGradient>' +
      '<linearGradient id="dsqmG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3f4a"/><stop offset="1" stop-color="#0d0f13"/></linearGradient>' +
      '<radialGradient id="dsqmL" cx="0" cy=".5" r="1"><stop offset="0" stop-color="#fff6c8" stop-opacity=".85"/><stop offset="1" stop-color="#fff6c8" stop-opacity="0"/></radialGradient></defs>' +
      '<path class="beam" d="M380 200 L560 168 L560 236 Z" fill="url(#dsqmL)"/>' +
      '<ellipse cx="205" cy="268" rx="182" ry="12" fill="#000" opacity=".45"/>' +
      '<g><rect x="132" y="38" width="146" height="36" rx="8" fill="#fff" stroke="#D10A11" stroke-width="4"/>' +
      '<rect x="138" y="44" width="24" height="24" rx="3" fill="#fff" stroke="#D10A11" stroke-width="2.5"/><path d="M146 48 v15 h10" stroke="#D10A11" stroke-width="4" fill="none"/>' +
      '<rect x="248" y="44" width="24" height="24" rx="3" fill="#fff" stroke="#D10A11" stroke-width="2.5"/><path d="M256 48 v15 h10" stroke="#D10A11" stroke-width="4" fill="none"/>' +
      '<text x="205" y="63" font-family="Barlow Condensed,Oswald,Arial Narrow,sans-serif" font-weight="800" font-size="21" text-anchor="middle" fill="#111">Drive<tspan fill="#D10A11">SQ</tspan></text><rect x="180" y="74" width="50" height="8" rx="3" fill="#222"/></g>' +
      '<path d="M24 214 Q24 190 50 186 L96 182 L140 128 Q150 116 168 116 L262 116 Q280 116 292 128 L332 178 L364 184 Q384 188 384 210 L384 238 L24 238 Z" fill="url(#dsqmB)"/>' +
      '<path d="M118 178 L152 134 Q158 126 168 126 L206 126 L206 178 Z M216 178 L216 126 L258 126 Q270 126 278 136 L312 178 Z" fill="url(#dsqmG)"/>' +
      '<text x="236" y="216" font-family="Barlow Condensed,Oswald,Arial Narrow,sans-serif" font-weight="800" font-size="25" text-anchor="middle" fill="#fff">Drive<tspan fill="#111">SQ</tspan></text>' +
      '<rect x="30" y="200" width="20" height="20" rx="2" fill="#fff"/><path d="M36 203 v13 h9" stroke="#D10A11" stroke-width="3.5" fill="none"/>' +
      '<rect x="370" y="194" width="14" height="12" rx="3" fill="#fffbe0"/><rect x="24" y="196" width="8" height="12" rx="2" fill="#ff3b3b"/>' +
      [100, 306].map(function (x) {
        return '<g class="wh" style="transform-origin:' + x + 'px 240px"><circle cx="' + x + '" cy="240" r="30" fill="#0b0b0d"/><circle cx="' + x + '" cy="240" r="17" fill="#9aa0a8"/>' +
          '<path d="M' + x + ' 224 V256 M' + (x - 16) + ' 240 H' + (x + 16) + ' M' + (x - 11) + ' 229 L' + (x + 11) + ' 251 M' + (x + 11) + ' 229 L' + (x - 11) + ' 251" stroke="#4a4f57" stroke-width="3"/><circle cx="' + x + '" cy="240" r="5" fill="#2a2d33"/></g>';
      }).join("") + "</svg>").replace(/dsqm([BGL])/g, u + "$1");
  }

  window.DSQX_carSVG = carSVG; /* shared with the Free Hour Draw section */

  /* ---------- the car that rides the scroll-progress bar ---------- */
  function scrollCar() {
    var el = document.createElement("div"); el.className = "dsqx-pcar"; el.innerHTML = carSVG("dsqx-pcar__svg"); document.body.appendChild(el);
    var lastY = window.scrollY, dir = 1, spin = 0, ticking = false, idle = 0;
    function draw() {
      ticking = false;
      var h = document.documentElement.scrollHeight - innerHeight, y = window.scrollY, p = h > 0 ? Math.min(1, Math.max(0, y / h)) : 0, dy = y - lastY;
      if (Math.abs(dy) > .5) dir = dy > 0 ? 1 : -1;
      spin += dy * 1.4; lastY = y;
      el.style.transform = "translate3d(calc(" + (p * 100).toFixed(3) + "vw - " + (p * 66).toFixed(1) + "px),0,0)";
      el.classList.toggle("is-back", dir < 0); el.classList.toggle("is-on", y > 40);
      el.classList.add("is-moving"); clearTimeout(idle); idle = setTimeout(function () { el.classList.remove("is-moving"); }, 160);
      $$(".wh", el).forEach(function (w) { w.style.transform = "rotate(" + spin.toFixed(1) + "deg)"; });
    }
    addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(draw); } }, { passive: true });
    addEventListener("resize", draw); draw();
  }

  /* ---------- cars that drive across the road dividers as you scroll ---------- */
  function roads() {
    var bands = $$("[data-dsqx-road]"); if (!bands.length) return;
    bands.forEach(function (b) { var c = b.querySelector(".dsqx-road__car"); if (c && !c.firstChild) c.innerHTML = carSVG("dsqx-road__svg"); });
    var visible = [], ticking = false;
    function draw() {
      ticking = false;
      visible.forEach(function (b) {
        var r = b.getBoundingClientRect(), vh = innerHeight, p = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
        var car = b.querySelector(".dsqx-road__car"), cw = car.offsetWidth, W = b.clientWidth, x = -cw + p * (W + cw);
        car.style.transform = "translate3d(" + x.toFixed(1) + "px,0,0)";
        $$(".wh", car).forEach(function (w) { w.style.transform = "rotate(" + (x * 1.1).toFixed(1) + "deg)"; });
        b.classList.toggle("is-near", p > .25 && p < .8);
      });
    }
    var kick = function () { if (!ticking) { ticking = true; requestAnimationFrame(draw); } };
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { var i = visible.indexOf(e.target); if (e.isIntersecting && i < 0) visible.push(e.target); if (!e.isIntersecting && i > -1) visible.splice(i, 1); }); kick(); });
      bands.forEach(function (b) { io.observe(b); });
    } else visible = bands;
    addEventListener("scroll", kick, { passive: true }); addEventListener("resize", kick);
  }

  /* ---------- gentle 3D tilt + light on cards (mouse only) ---------- */
  function tilt() {
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    $$(".why-card, .svc-card, .offer-card, .cmp-card, .dsqx-card, .dsqx-step").forEach(function (c) {
      c.classList.add("dsqx-tilt");
      c.addEventListener("pointermove", function (e) {
        var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        c.style.transform = "perspective(900px) rotateX(" + (-y * 6).toFixed(2) + "deg) rotateY(" + (x * 7).toFixed(2) + "deg) translateY(-4px)";
        c.style.setProperty("--tx", (x * 100 + 50).toFixed(1) + "%"); c.style.setProperty("--ty", (y * 100 + 50).toFixed(1) + "%");
      });
      c.addEventListener("pointerleave", function () { c.style.transform = ""; });
    });
  }

  function init() { if (reduce) { roads(); return; } scrollCar(); roads(); tilt(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();

