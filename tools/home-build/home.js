/* DriveSQ homepage (Dec 2026): old links keep working, folded sections open when linked to, sections rise in on scroll. */
(function () {
  "use strict";
  var reduce = false; try { reduce = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  /* links on other pages point at parts of the homepage that were renamed or never existed: send them somewhere useful */
  var ALIAS = { contact: "book-60", pricing: "services", "summer-offer": "area-deals", automatic: "book-60", "book-form": "book-60" };
  function openFor(el) {
    var d = el && el.closest ? el.closest("details.dsq-fold") : null;
    if (d && !d.open) d.open = true;
    return d;
  }
  function go(hash, smooth) {
    var id = decodeURIComponent(String(hash || "").replace(/^#/, "")); if (!id) return;
    if (ALIAS[id]) id = ALIAS[id];
    var el = document.getElementById(id); if (!el) return;
    var d = openFor(el);
    var t = d && el.tagName === "SECTION" ? d : el;
    var jump = function () { try { t.scrollIntoView({ block: "start", behavior: smooth && !reduce ? "smooth" : "auto" }); } catch (e) { t.scrollIntoView(); } };
    jump();
    if (!smooth) [300, 900, 1800].forEach(function (ms) { setTimeout(function () { var r = t.getBoundingClientRect().top; if (Math.abs(r - 84) > 60) jump(); }, ms); });
  }
  function fromHash() { var h = location.hash; if (!h || h === "#book" || h === "#book-60") return; var id = h.slice(1); if (ALIAS[id] || document.querySelector("details.dsq-fold #" + (window.CSS && CSS.escape ? CSS.escape(id) : id))) go(h, false); }
  window.addEventListener("load", fromHash); window.addEventListener("hashchange", fromHash);
  if (document.readyState !== "loading") fromHash(); else document.addEventListener("DOMContentLoaded", fromHash);
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"], a[href^="/#"]'); if (!a) return;
    var h = a.getAttribute("href").replace(/^\//, ""), id = h.slice(1);
    if (!id) return;
    if (ALIAS[id] || document.querySelector("details.dsq-fold #" + (window.CSS && CSS.escape ? CSS.escape(id) : id))) { e.preventDefault(); go(h, true); try { history.replaceState(null, "", "#" + (ALIAS[id] || id)); } catch (er) {} }
  });
  /* anything revealed by the older scroll animation must not stay hidden inside a fold */
  document.addEventListener("toggle", function (e) { var d = e.target; if (d && d.matches && d.matches("details.dsq-fold") && d.open) { Array.prototype.forEach.call(d.querySelectorAll(".reveal,.dsqx-up"), function (x) { x.classList.add("visible", "dsqx-in"); }); } }, true);
  /* rise-in on scroll */
  var rise = Array.prototype.slice.call(document.querySelectorAll(".hw-rise"));
  if (rise.length) {
    if (reduce || !("IntersectionObserver" in window)) rise.forEach(function (x) { x.classList.add("is-in"); });
    else { var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } }); }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }); rise.forEach(function (x) { io.observe(x); }); }
  }
  /* "More inside the DriveSQ app": tick the list in as it comes into view. The older code waits for the whole page
     (every image and outside script) to finish loading, so on a slow connection the card could sit empty. */
  var feats = Array.prototype.slice.call(document.querySelectorAll(".app-feat-item"));
  if (feats.length) {
    var tick = function () { feats.forEach(function (x, i) { setTimeout(function () { x.classList.add("is-shown", "ticked"); }, reduce ? 0 : 120 * i); }); };
    var card = feats[0].closest(".dsqx-more") || feats[0].parentNode;
    if (reduce || !("IntersectionObserver" in window)) tick();
    else { var fo = new IntersectionObserver(function (es) { if (es.some(function (en) { return en.isIntersecting; })) { fo.disconnect(); tick(); } }, { threshold: 0.15 }); fo.observe(card); }
  }
  /* app links: count taps so the App Store button can be judged */
  document.addEventListener("click", function (e) { var a = e.target.closest && e.target.closest("[data-app-link]"); if (!a) return; try { if (window.gtag) gtag("event", "app_link_click", { location: a.getAttribute("data-app-link") }); } catch (er) {} });
})();
/* Plan your licence: tabs, budget, test centre, portal demo, switching quiz */
(function () {
  "use strict";
  var root = document.getElementById("plan"); if (!root) return;
  function $(s, c) { return (c || root).querySelector(s); } function $$(s, c) { return Array.prototype.slice.call((c || root).querySelectorAll(s)); }
  function ev(n, p) { try { if (window.gtag) gtag("event", n, p || {}); } catch (e) {} }
  var tabs = $$(".hw-tabs [role=tab]");
  function show(t) { tabs.forEach(function (b) { var on = b === t; b.classList.toggle("is-on", on); b.setAttribute("aria-selected", on ? "true" : "false"); var p = document.getElementById(b.getAttribute("aria-controls")); p.hidden = !on; p.classList.toggle("is-on", on); }); }
  tabs.forEach(function (b) { b.addEventListener("click", function () { show(b); ev("plan_tab", { tab: b.id.replace("hwt-", "") }); }); });
  var hm = { "#budget": "hwt-budget", "#test-centre": "hwt-centre", "#portal-demo": "hwt-demo", "#parents": "hwt-parent", "#switch": "hwt-switch" };
  function fromHash() { var id = hm[location.hash]; if (id) { show(document.getElementById(id)); root.scrollIntoView(); } }
  window.addEventListener("hashchange", fromHash); fromHash();
  /* budget */
  var gbp = function (n) { return "£" + n.toLocaleString("en-GB"); };
  function budget() {
    var h = +$("#hwbHours").value, t = +($("input[name=hwbWhen]:checked").value), prov = $("#hwbProv").checked, mock = $("#hwbMock").checked, car = $("#hwbCar").checked;
    $("#hwbHoursV").textContent = h; $("#hwbL1").textContent = h + " hours at £35"; $("#hwbL").textContent = gbp(h * 35); $("#hwbT").textContent = gbp(t);
    $("#hwbRP").hidden = !prov; $("#hwbRM").hidden = !mock; $("#hwbRC").hidden = !car;
    $("#hwbTotal").textContent = gbp(h * 35 + 23 + t + (prov ? 34 : 0) + (mock ? 35 : 0) + (car ? 120 : 0));
  }
  $$("#hwp-budget input").forEach(function (i) { i.addEventListener("input", budget); i.addEventListener("change", budget); }); budget();
  /* test centre */
  var data = {}; try { data = JSON.parse(document.getElementById("hwCentres").textContent); } catch (e) {}
  function centre() {
    var c = (data.c || []).filter(function (x) { return x.k === $("#hwcSel").value; })[0]; if (!c) return;
    var diff = Math.round((c.p - data.nat) * 10) / 10, cmp = diff === 0 ? "the same as the national rate" : Math.abs(diff) + " points " + (diff > 0 ? "above" : "below") + " the national rate";
    $("#hwcOut").innerHTML =
      '<div class="hw-cstat hw-cstat--big"><b>' + c.p + '%</b><span>pass rate at ' + c.n + '<small>' + cmp + ' (' + data.nat + '%)</small></span><i style="--v:' + c.p + '%"></i></div>' +
      '<div class="hw-cstat"><b>' + c.f + '%</b><span>pass on the first attempt</span></div>' +
      '<div class="hw-cstat"><b>' + c.a + '%</b><span>pass rate in automatic cars</span></div>' +
      '<div class="hw-cstat"><b>' + c.t.toLocaleString("en-GB") + '</b><span>tests taken in the year</span></div>' +
      '<div class="hw-cstat"><b>' + c.w + ' wks</b><span>waiting time, ' + c.wm + '</span></div>' +
      (c.z != null ? '<div class="hw-cstat"><b>' + c.z.toLocaleString("en-GB") + '</b><span>first-time passes with zero faults</span></div>' : "");
  }
  if ($("#hwcSel")) { $("#hwcSel").addEventListener("change", function () { centre(); ev("test_centre_view", { centre: $("#hwcSel").value }); }); centre(); }
  /* portal demo */
  var demo = $("#hwDemo");
  if (demo) {
    $$(".hw-demo__tabs button", demo).forEach(function (b) { b.addEventListener("click", function () { $$(".hw-demo__tabs button", demo).forEach(function (x) { x.classList.toggle("is-on", x === b); }); $$("[data-dp]", demo).forEach(function (p) { p.hidden = p.getAttribute("data-dp") !== b.getAttribute("data-d"); }); ev("portal_demo", { view: b.getAttribute("data-d") }); }); });
    $("#hwDemoConfirm").addEventListener("click", function () { this.innerHTML = '<i class="bi bi-check-circle-fill"></i> Confirmed'; this.disabled = true; $("#hwDemoMsg").textContent = "That's it. In the real portal your instructor is told straight away. (Demo only: nothing was sent.)"; });
    $$(".hw-ans button", demo).forEach(function (b) { b.addEventListener("click", function () { $$(".hw-ans button", demo).forEach(function (x) { x.disabled = true; if (x.getAttribute("data-a") === "1") x.classList.add("ok"); }); if (b.getAttribute("data-a") !== "1") b.classList.add("no"); $("#hwDemoQ").textContent = (b.getAttribute("data-a") === "1" ? "Correct. " : "Not quite. ") + "It's 1.6 mm across the central three-quarters of the tread. The real portal has 700+ questions and 14 full mock tests."; }); });
  }
  /* switching quiz */
  var quiz = $("#hwQuiz");
  if (quiz) quiz.addEventListener("change", function () {
    var n = $$("input:checked", quiz).length, v = $("#hwVerdict"), c = $("#hwSwitchCta");
    var m = n === 0 ? ["Nothing ticked: sounds like you're in good hands.", "If lessons are going well, staying with an instructor who knows you is usually the quickest route to a pass."]
      : n <= 2 ? ["Worth a conversation first.", "Tell your instructor what's bothering you and ask for a clear plan of what's left before your test. If nothing changes after a couple of lessons, a fresh start is reasonable."]
      : ["A fresh start would probably help.", "Several of these together usually mean the lessons aren't working for you. Your first DriveSQ lesson is a normal 2-hour lesson (£70) where your instructor checks where you are and tells you honestly what's left."];
    v.innerHTML = "<b>" + m[0] + "</b><span>" + m[1] + "</span>"; v.className = "hw-verdict hw-verdict--" + (n === 0 ? "a" : n <= 2 ? "b" : "c"); c.hidden = n < 3;
  });
})();
