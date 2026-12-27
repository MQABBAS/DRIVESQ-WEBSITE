
/* ==========================================================
   DSQX — DriveSQ enhancement layer
   ========================================================== */
(function () {
  "use strict";
  var doc = document.documentElement;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  doc.classList.add("dsqx");

  /* ---- Hero: canvas light streaks + particles ---- */
  function heroFx() {
    var hero = $("header#home");
    if (!hero || reduce) return;
    var c = document.createElement("canvas");
    c.className = "dsqx-fx"; c.setAttribute("aria-hidden", "true");
    hero.insertBefore(c, hero.querySelector(".hero-content"));
    ["l", "r"].forEach(function (s) { var b = document.createElement("div"); b.className = "dsqx-beam dsqx-beam--" + s; b.setAttribute("aria-hidden", "true"); hero.insertBefore(b, c); });
    var ctx = c.getContext("2d"), dpr = Math.min(2, window.devicePixelRatio || 1), w, h, parts = [], streaks = [], visible = true, onScreen = true;
    function size() {
      var r = hero.getBoundingClientRect();
      w = c.width = r.width * dpr; h = c.height = r.height * dpr;
      parts = [];
      var n = Math.min(60, Math.floor(r.width / 26));
      for (var i = 0; i < n; i++) parts.push({ x: Math.random() * w, y: Math.random() * h, r: (Math.random() * 1.6 + .4) * dpr, vy: -(Math.random() * .3 + .05) * dpr, a: Math.random() * .5 + .15 });
    }
    size(); window.addEventListener("resize", size);
    document.addEventListener("visibilitychange", function () { visible = !document.hidden; });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { onScreen = e[0].isIntersecting; }).observe(hero);
    var mx = -9999, my = -9999;
    hero.addEventListener("pointermove", function (e) { var r = hero.getBoundingClientRect(); mx = (e.clientX - r.left) * dpr; my = (e.clientY - r.top) * dpr; });
    (function frame() {
      requestAnimationFrame(frame);
      if (!visible || !onScreen) return;
      ctx.clearRect(0, 0, w, h);
      if (Math.random() < .03 && streaks.length < 5) streaks.push({ x: -300 * dpr, y: h * (.15 + Math.random() * .75), len: (Math.random() * 260 + 140) * dpr, v: (Math.random() * 12 + 9) * dpr, a: Math.random() * .4 + .2 });
      streaks = streaks.filter(function (s) {
        s.x += s.v;
        var g = ctx.createLinearGradient(s.x - s.len, s.y, s.x, s.y);
        g.addColorStop(0, "rgba(209,10,17,0)"); g.addColorStop(1, "rgba(255,70,70," + s.a + ")");
        ctx.strokeStyle = g; ctx.lineWidth = 1.6 * dpr; ctx.beginPath(); ctx.moveTo(s.x - s.len, s.y); ctx.lineTo(s.x, s.y); ctx.stroke();
        return s.x - s.len < w;
      });
      ctx.shadowColor = "rgba(209,10,17,.9)"; ctx.shadowBlur = 10 * dpr;
      parts.forEach(function (p) {
        var dx = p.x - mx, dy = p.y - my, d = Math.sqrt(dx * dx + dy * dy);
        if (d < 110 * dpr) { p.x += dx / d * 1.4; p.y += dy / d * 1.4; }
        p.y += p.vy; if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
        ctx.beginPath(); ctx.fillStyle = "rgba(255,50,50," + p.a + ")"; ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
      });
      ctx.shadowBlur = 0;
    })();
  }


  /* ---- Hero car: drive forward → 360° spin → flash headlights ---- */
  function carStage() {
    var stage = $("[data-dsqx-car]"); if (!stage) return;
    var root = document.documentElement, wrap = $(".dsqx-hero-car"), h1 = $(".dsqx-h1");
    var car = $(".dsqx-cs-car", stage), spin = $(".dsqx-cs-spin", stage);
    var views = { front: $(".dsqx-view--front", stage), side: $(".dsqx-view--side", stage), rear: $(".dsqx-view--rear", stage) };
    var running = false, played = false;
    function reveal() { root.classList.remove("dsqx-intro"); }
    function show(v, flip) { Object.keys(views).forEach(function (k) { views[k].classList.toggle("is-on", k === v); }); views.side.classList.toggle("is-flip", !!flip); }
    function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    function anim(el, frames, opts) { return el.animate(frames, opts).finished.catch(function () {}); }
    function lights(on, flash) { stage.classList.toggle("lights", on); stage.classList.toggle("flash", !!flash); if (h1) { h1.classList.toggle("lit", on); h1.classList.toggle("flash", !!flash); } }
    function finalState() { show("front"); stage.classList.add("is-played", "is-parked"); lights(true); reveal(); }
    function settle(el) { if (el.getAnimations) el.getAnimations().forEach(function (x) { x.cancel(); }); }
    async function turn(v, flip, ms) {
      ms = ms || 180;
      await anim(spin, [{ transform: "scaleX(1)" }, { transform: "scaleX(.04)" }], { duration: ms * .47, easing: "ease-in", fill: "forwards" });
      show(v, flip);
      await anim(spin, [{ transform: "scaleX(.04)" }, { transform: "scaleX(1)" }], { duration: ms * .53, easing: "ease-out", fill: "forwards" });
    }
    function restart(cls) { stage.classList.remove(cls); void stage.offsetWidth; stage.classList.add(cls); }
    var T = "translateX(-50%) ";
    async function playSvg() {
      if (running) return; running = true; played = true;
      settle(car); settle(spin);
      stage.classList.remove("is-parked", "skid", "spinning"); lights(false);
      stage.classList.add("is-played");
      show("front");
      if (reduce || !car.animate) { finalState(); running = false; return; }
      var intro = root.classList.contains("dsqx-intro") && wrap && window.innerWidth >= 992;
      // 1) far away on the horizon, then a slow, steady drive straight towards the customer
      stage.classList.add("is-driving");
      await anim(car, [
        { transform: T + "translateY(-60%) scale(.04)", opacity: 0 },
        { offset: .1, transform: T + "translateY(-56%) scale(.08)", opacity: 1 },
        { transform: T + "translateY(-8%) scale(.82)", opacity: 1 }],
        { duration: 900, easing: "cubic-bezier(.45,.05,.55,.95)", fill: "forwards" });
      // 2) brake hard and skid: the tail kicks out, tyres smoke, skid marks on the road, camera shakes
      stage.classList.remove("is-driving"); stage.classList.add("is-parked"); restart("skid");
      var skid = anim(car, [
        { transform: T + "translateY(-8%) scale(.82) rotate(0deg)" },
        { offset: .22, transform: T + "translateY(-3%) scale(.9) translateX(-7%) rotate(-17deg)" },
        { offset: .55, transform: T + "translateY(1%) scale(.98) translateX(5%) rotate(9deg)" },
        { offset: .8, transform: T + "translateY(2px) scale(1) translateX(-1%) rotate(-3deg)" },
        { transform: T + "translateY(0) scale(1) rotate(0deg)" }],
        { duration: 1300, easing: "cubic-bezier(.2,.75,.3,1)", fill: "forwards" });
      anim(stage, [{ transform: "none" }, { transform: "translate(-5px,2px)" }, { transform: "translate(5px,-2px)" }, { transform: "translate(-3px,1px)" }, { transform: "translate(2px,0)" }, { transform: "none" }], { duration: 420, easing: "linear" });
      if (intro) {
        var from = getComputedStyle(wrap).transform;
        anim(wrap, [{ transform: from }, { transform: "translateX(0)" }], { duration: 1300, easing: "cubic-bezier(.2,.75,.3,1)", fill: "forwards" });
        setTimeout(reveal, 300);
      } else reveal();
      await skid;
      await anim(spin, [{ transform: "scaleY(1)" }, { transform: "scaleY(.96) translateY(6px)" }, { transform: "scaleY(1)" }], { duration: 280, easing: "ease-out" });
      await wait(200);
      // 3) a full 360° spin in a cloud of smoke — fast in the middle, easing out to face the customer
      restart("spinning");
      var seq = [["side", false, 230], ["rear", false, 170], ["side", true, 170], ["front", false, 260]];
      for (var i = 0; i < seq.length; i++) await turn(seq[i][0], seq[i][1], seq[i][2]);
      await anim(car, [{ transform: T + "translateY(0)" }, { transform: T + "translateY(-10px)" }, { transform: T + "translateY(0)" }], { duration: 320, easing: "cubic-bezier(.3,1.6,.6,1)" });
      await wait(300);
      // 4) flash the headlights at the customer
      for (var f = 0; f < 2; f++) { lights(true, true); await wait(160); lights(false); await wait(140); }
      lights(true, true); await wait(320); lights(true);
      settle(car); settle(spin);
      running = false;
    }
    /* 3D car (three.js) — same body from every angle; SVG car is the fallback */
    var c3 = null, c3state = "off", pending = false;
    function webgl() { try { var c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl") || c.getContext("experimental-webgl"))); } catch (e) { return false; } }
    if (!reduce && webgl()) {
      c3state = "loading";
      var sc = document.createElement("script");
      sc.src = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"; sc.async = true;
      sc.onload = function () {
        if (c3state !== "loading") return;
        try {
          c3 = window.DSQXCar3D && window.DSQXCar3D(stage, {
            onSkid: function () { glide(); },
            lights: function (on, flash) { lights(on, flash); },
            done: function () { stage.classList.add("is-parked"); running = false; }
          });
        } catch (e) { c3 = null; }
        c3state = c3 ? "ready" : "off";
        if (!c3) stage.classList.remove("is-3d");
        if (pending) { pending = false; play(); }
      };
      sc.onerror = function () { c3state = "off"; if (pending) { pending = false; play(); } };
      document.head.appendChild(sc);
    }
    function glide() {
      var intro = root.classList.contains("dsqx-intro") && wrap && window.innerWidth >= 992;
      if (intro) {
        var from = getComputedStyle(wrap).transform;
        anim(wrap, [{ transform: from }, { transform: "translateX(0)" }], { duration: 1400, easing: "cubic-bezier(.2,.75,.3,1)", fill: "forwards" });
        setTimeout(reveal, 300);
      } else reveal();
    }
    function play() {
      if (c3state === "loading") {
        if (!pending) { pending = true; setTimeout(function () { if (pending && c3state === "loading") { c3state = "off"; pending = false; play(); } }, 3500); }
        return;
      }
      if (c3) { played = true; running = true; stage.classList.add("is-played"); stage.classList.remove("is-parked"); c3.play(); return; }
      playSvg();
    }
    stage.addEventListener("click", function () { play(); });
    var go = function () { if (!played) play(); };
    if (reduce) { finalState(); return; }
    if ("IntersectionObserver" in window) {
      var loader = document.getElementById("page-loader");
      var ready = !loader || loader.classList.contains("hide");
      var vis = false;
      var maybe = function () { if (ready && vis) go(); };
      new IntersectionObserver(function (es) { vis = es[0].isIntersecting; maybe(); }, { threshold: .35 }).observe(stage);
      if (!ready) { var mo = new MutationObserver(function () { if (loader.classList.contains("hide")) { ready = true; mo.disconnect(); maybe(); } }); mo.observe(loader, { attributes: true, attributeFilter: ["class"] }); setTimeout(function () { ready = true; maybe(); }, 4000); }
    } else go();
  }

  /* ---- Book in 60 seconds (DriveSQ area pricing) ---- */
  var DEAL = ["M12","M13","M14","M16","M18","M19","M20","M21","M22","M23","M33","SK3","SK4","SK5","SK8"];
  var MACC = ["SK10","SK11"];
  function outward(v) { var s = String(v || "").toUpperCase().replace(/[^A-Z0-9]/g, ""); if (s.length >= 5) s = s.slice(0, -3); return /^[A-Z]{1,2}\d[A-Z\d]?$/.test(s) ? s : ""; }
  function tierFor(pc) { return DEAL.indexOf(pc) > -1 ? "deal" : MACC.indexOf(pc) > -1 ? "macc" : "std"; }
  function priceFor(pc, pkg) { // returns [label, amount]
    var tier = tierFor(pc);
    switch (pkg) {
      case "10-hour block": return tier === "deal" ? ["£330 · inner Manchester deal", 330] : tier === "macc" ? ["£330 · new learner offer (first 10 hours; then £350)", 330] : ["£330 · new learner offer (first 10 hours; then £350)", 330];
      case "2-hour lessons": return tier === "macc" ? ["£70 per 2-hour lesson (£35/hr, 2-hour minimum)", 70] : ["£70 per 2-hour lesson (£35/hr, 2-hour minimum)", 70];
      case "1-hour session": return ["£40 · 1-hour session only", 40];
      case "Intensive 10 hrs": return ["£350", 350];
      case "Intensive 20 hrs": return ["£700", 700];
      case "Intensive 30 hrs": return ["£1,050", 1050];
      case "Mock test": return ["£35 per session", 35];
      case "Test car hire": return ["£120 · driving test car hire", 120];
      case "Pass Plus": return ["£190", 190];
    }
    return ["", 0];
  }
  function wizard() {
    var root = $("[data-dsqx-wiz]"); if (!root) return;
    var steps = $$(".dsqx-wiz__step", root), bar = $(".dsqx-wiz__bar span", root), n = $(".js-n", root), back = $(".js-back", root), next = $(".js-next", root);
    var dots = $$(".dsqx-wiz__dots button", root), quote = $(".js-quote", root);
    var pcIn = $("#dq_pc", root), note = $("#dq_pcnote", root), err = $("#dq_err", root), status = $("#dq_status", root);
    var nameIn = $("#dq_name", root), telIn = $("#dq_tel", root), emailIn = $("#dq_email", root), addrIn = $("#dq_addr", root), sendBtn = $("#dq_send", root);
    /* optional "Anything we should know?" note: one-tap starters + live character count; stored as one tidy line */
    var notesIn = $("#dq_notes", root), noteCount = $(".js-notecount", root);
    function noteText() { return notesIn ? notesIn.value.replace(/\s*\n+\s*/g, " · ").replace(/\s{2,}/g, " ").trim().slice(0, 500) : ""; }
    if (notesIn) {
      var countNote = function () { if (noteCount) noteCount.textContent = notesIn.value.length; };
      notesIn.addEventListener("input", countNote);
      $$("[data-note]", root).forEach(function (c) {
        c.addEventListener("click", function () {
          var add = c.getAttribute("data-note"), cur = notesIn.value.replace(/\s+$/, "");
          if (cur.indexOf(add.trim()) > -1) { notesIn.focus(); return; }
          notesIn.value = ((cur ? cur + (/[.!?:]$/.test(cur) ? " " : ". ") : "") + add).slice(0, 500);
          c.classList.add("is-on"); countNote(); notesIn.focus();
          try { notesIn.setSelectionRange(notesIn.value.length, notesIn.value.length); } catch (e) {}
        });
      });
    }
    function fullPc(v) { var m = String(v || "").toUpperCase().replace(/[^A-Z0-9]/g, "").match(/^([A-Z]{1,2}\d[A-Z\d]?)(\d[A-Z]{2})$/); return m ? m[1] + " " + m[2] : ""; }
    function emailOk(v) { v = String(v || "").trim(); return !v || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }
    var i = 0, reached = 0, picked = [];
    function val(nm) { var e = $("[name='" + nm + "']:checked", root); return e ? e.value : ""; }
    function vals(nm) { return $$("[name='" + nm + "']:checked", root).map(function (c) { return c.value; }); }
    function telOk(v) { var d = String(v || "").replace(/[^\d+]/g, ""); return /^(07\d{9}|\+447\d{9}|447\d{9}|0[1-3]\d{8,9})$/.test(d); }
    // date strip: next 14 days
    var dates = $("#dq_dates", root);
    if (dates) {
      var DN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], MN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      for (var d = 1; d <= 14; d++) {
        var dt = new Date(); dt.setDate(dt.getDate() + d);
        var b = document.createElement("button"); b.type = "button"; b.className = "dsqx-date"; b.setAttribute("aria-pressed", "false");
        var lab = DN[dt.getDay()] + " " + dt.getDate() + " " + MN[dt.getMonth()];
        b.dataset.v = lab; b.innerHTML = "<small>" + DN[dt.getDay()] + "</small><b>" + dt.getDate() + "</b><small>" + MN[dt.getMonth()] + "</small>";
        b.addEventListener("click", function () {
          var v = this.dataset.v, k = picked.indexOf(v);
          if (k > -1) picked.splice(k, 1); else { if (picked.length >= 3) { var old = picked.shift(); var ob = $(".dsqx-date[data-v='" + old + "']", dates); if (ob) { ob.classList.remove("is-on"); ob.setAttribute("aria-pressed", "false"); } } picked.push(v); }
          this.classList.toggle("is-on", picked.indexOf(v) > -1); this.setAttribute("aria-pressed", String(picked.indexOf(v) > -1));
        });
        dates.appendChild(b);
      }
    }
    function updateQuote() {
      var p = priceFor(outward(pcIn.value), val("pkg"));
      var txt = p[1] ? "£" + p[1].toLocaleString("en-GB") : "—";
      if (quote.textContent !== txt) { quote.textContent = txt; quote.classList.remove("bump"); void quote.offsetWidth; quote.classList.add("bump"); }
    }
    function show(k, dir) {
      steps.forEach(function (s, x) { s.classList.toggle("is-on", x === k); s.classList.toggle("back", dir < 0); });
      reached = Math.max(reached, k);
      dots.forEach(function (b, x) { b.disabled = x > reached; b.parentNode.classList.toggle("is-done", x < k); b.parentNode.classList.toggle("is-on", x === k); });
      bar.style.width = ((k + 1) / steps.length) * 100 + "%"; n.textContent = "Step " + (k + 1) + " of " + steps.length;
      back.style.visibility = k ? "visible" : "hidden"; next.style.display = k === steps.length - 1 ? "none" : "";
      next.textContent = k === steps.length - 2 ? "Send booking request →" : "Next →";
      if (k === steps.length - 1) dots.forEach(function (b) { b.disabled = true; });
      if (k === steps.length - 1) summary();
    }
    function ok() {
      var s = steps[i];
      if ($("#dq_pc", s) && !fullPc(pcIn.value)) { note.innerHTML = "<span style='color:#D10A11'>Please enter your <b>full postcode</b>, e.g. M19 2AB — it lets us match your nearest instructor.</span>"; pcIn.focus(); return false; }
      if ($("#dq_name", s)) {
        if (nameIn.value.trim().length < 2) { err.textContent = "Please add your name."; nameIn.focus(); return false; }
        if (!telOk(telIn.value)) { err.textContent = telIn.value.trim() ? "That mobile number doesn't look right — please check it." : "Please add your mobile number so your instructor can contact you."; telIn.focus(); return false; }
        if (!emailIn.value.trim()) { err.textContent = "Please enter your email — we send your booking confirmation there."; emailIn.focus(); return false; }
        if (!emailOk(emailIn.value)) { err.textContent = "That email doesn't look right — please check it."; emailIn.focus(); return false; }
        err.textContent = "";
      }
      var r = $$("input[type='radio']", s);
      if (r.length && !r.some(function (x) { return x.checked; })) { s.classList.remove("shake"); void s.offsetWidth; s.classList.add("shake"); return false; }
      return true;
    }
    pcIn.addEventListener("input", function () {
      var pc = outward(pcIn.value), more = pc && !fullPc(pcIn.value) ? " <span style='color:#8a7f78'>Add the rest of your postcode (e.g. 2AB) to continue.</span>" : "";
      note.innerHTML = (!pc ? "" : DEAL.indexOf(pc) > -1 ? "🎉 <b>" + pc + "</b> gets our inner Manchester deal: <b>10 hours for £330</b>." :
        MACC.indexOf(pc) > -1 ? "📍 <b>" + pc + "</b> (Macclesfield): £35/hr · 10 hours £350." : "✅ <b>" + pc + "</b>: £35/hr · 10 hours £350. We'll confirm cover on WhatsApp.") + more;
      updateQuote();
    });
    $$("[name='pkg']", root).forEach(function (r) { r.addEventListener("change", updateQuote); });
    var rows = [];
    function summary() {
      var pc = outward(pcIn.value), times = vals("time"), pr = priceFor(pc, val("pkg"));
      var em = emailIn.value.trim(), ad = addrIn.value.trim();
      rows = [["Name", nameIn.value.trim()], ["Mobile", telIn.value.trim()]].concat(em ? [["Email", em]] : []).concat([["Gearbox", val("trans")], ["Pick-up", (ad ? ad + ", " : "") + (fullPc(pcIn.value) || pc)], ["Experience", val("exp")], ["Package", val("pkg")],
        ["Price", pr[0]], ["Start days", picked.join(", ") || "Flexible"], ["Times", times.join(", ") || "Flexible"], ["Nervous?", $("#dq_nerv", root).checked ? "Yes — please take it slow" : "No"]]).concat(noteText() ? [["Your note", noteText()]] : []);
      var sum = $("#dq_sum", root); sum.innerHTML = "";
      rows.forEach(function (r, x) { var dv = document.createElement("div"); dv.style.setProperty("--d", x * 45 + "ms"); var a = document.createElement("span"); a.textContent = r[0]; var b = document.createElement("b"); b.textContent = r[1] || "—"; dv.appendChild(a); dv.appendChild(b); sum.appendChild(dv); });
      sendBtn.href = "https://wa.me/447352932003?text=" + encodeURIComponent("Hi DriveSQ! I'd like to book lessons:\n" + rows.map(function (r) { return "• " + r[0] + ": " + (r[1] || "—"); }).join("\n"));
    }
    /* send the booking straight to DriveSQ: admin web bookings (Supabase waiting_list, tagged [WEB]) + email (Formspree) */
    var SB_URL = "https://vwvbfqrlumvoabzkjxoa.supabase.co", SB_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ3dmJmcXJsdW12b2FiemtqeG9hIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODExNzQ4MzgsImV4cCI6MjA5Njc1MDgzOH0.c5UNle-sh1DYuyqaNYvG9r9ru74EMP89uhdteQu2qho";
    var sentSig = "", sending = false;
    function lessonType() {
      // Find & Assign matches instructors by transmission: Automatic → automatic instructors; anything else → manual.
      // Always store the real gearbox; the package (intensive, mock test, Pass Plus…) is kept in the notes.
      return val("trans") === "Automatic" ? "Automatic" : "Manual";
    }
    function submitBooking() {
      summary();
      var get = function (k) { for (var x = 0; x < rows.length; x++) if (rows[x][0] === k) return rows[x][1]; return ""; };
      var tel = telIn.value.trim(), sig = rows.map(function (r) { return r[1]; }).join("|");
      if (sig === sentSig) return Promise.resolve(true);
      var updated = !!sentSig;
      var em = emailIn.value.trim(), ad = addrIn.value.trim(), pcFull = fullPc(pcIn.value);
      var avail = [get("Start days") !== "Flexible" ? "Start " + get("Start days") : "", get("Times") !== "Flexible" ? get("Times") : ""].filter(Boolean).join(" · ") || "Flexible";
      // same layout the admin uses: [WEB] tag, "Availability:" and "Email:" lines (Find & Assign reads these)
      var notes = ["[WEB] Book in 60 seconds (homepage)" + (updated ? " — UPDATED request" : ""),
        "Package: " + get("Package") + " — " + get("Price"), "Gearbox: " + get("Gearbox"), "Experience: " + get("Experience"),
        "Nervous learner: " + ($("#dq_nerv", root).checked ? "yes — please take it slow" : "no"),
        "Availability: " + avail, "Postcode: " + (pcFull || ""), ad ? "Address: " + ad : "", em ? "Email: " + em : "", noteText() ? "Message from learner: " + noteText() : "",
        (!window.DSQX_FH || window.DSQX_FH.cfg.enabled !== false) ? "🎟️ Free Hour Draw: ticket reserved — click Lesson booked once their first lesson is booked" : ""].filter(Boolean).join("\n");
      var payload = { student_name: nameIn.value.trim() || null, student_phone: tel || null,
        postcode: pcFull || null, area: ad || null, lesson_type: lessonType(), notes: notes, status: "waiting", created_at: new Date().toISOString() };
      var H = { "Content-Type": "application/json", apikey: SB_KEY, Authorization: "Bearer " + SB_KEY, Prefer: "return=minimal" };
      var post = function (body) { return fetch(SB_URL + "/rest/v1/waiting_list", { method: "POST", headers: H, body: JSON.stringify(body) }); };
      // Try the full record first; if the database refuses a column, retry without just that column,
      // so postcode and transmission are kept whenever the table has them (notes always carry a copy too).
      var base = { student_name: payload.student_name, student_phone: payload.student_phone, notes: payload.notes, status: "waiting" };
      var tries = [payload,
        Object.assign({}, base, { postcode: payload.postcode, lesson_type: payload.lesson_type, created_at: payload.created_at }),
        Object.assign({}, base, { postcode: payload.postcode, lesson_type: payload.lesson_type }),
        Object.assign({}, base, { postcode: payload.postcode }),
        base];
      var codes = [];
      var sb = (function attempt(k) {
        return post(tries[k]).then(function (r) {
          if (r.ok) return true;
          codes.push(r.status);
          if (k + 1 < tries.length && r.status >= 400 && r.status < 500 && r.status !== 401 && r.status !== 403) return attempt(k + 1);
          throw new Error("supabase " + codes.join("/"));
        });
      })(0);
      var fd = new FormData(); rows.forEach(function (r) { fd.append(r[0], r[1] || "—"); });
      fd.append("_subject", (updated ? "UPDATED booking" : "New booking") + " — Book in 60 seconds (" + (nameIn.value.trim() || "web") + ")"); fd.append("Source", "drivesq.co.uk — Book in 60 seconds");
      var fs = fetch("https://formspree.io/f/xvgjdapp", { method: "POST", body: fd, headers: { Accept: "application/json" } }).then(function (r) { if (!r.ok) throw new Error("formspree " + r.status); return true; });
      return Promise.allSettled([sb, fs]).then(function (res) {
        var okAny = res.some(function (x) { return x.status === "fulfilled"; });
        if (res[0].status !== "fulfilled") console.warn("[DriveSQ] wizard → admin bookings failed", res[0].reason);
        if (okAny) {
          sentSig = sig; try { if (window.gtag) gtag("event", "generate_lead", { method: "booking_wizard" }); } catch (e) {}
          if (window.DSQNotifyAdmin) DSQNotifyAdmin((updated ? "🔄 Updated" : "📅 New") + " website booking", (nameIn.value.trim() || "New learner") + " · " + (payload.postcode || "") + " · " + get("Package") + " (" + get("Gearbox") + ")");
        }
        return okAny;
      });
    }
    next.addEventListener("click", function () {
      if (sending || !ok()) return;
      if (i === steps.length - 2) {
        sending = true; next.disabled = true; next.textContent = "Sending…";
        submitBooking().then(function (okAny) {
          sending = false; next.disabled = false;
          i = steps.length - 1; show(i, 1);
          var tel = telIn.value.trim().replace(/[<>&]/g, "");
          if (okAny) { status.innerHTML = "✅ <b>Sent to the DriveSQ team.</b> " + (tel ? "We'll call or text you on " + tel + " shortly." : "We'll be in touch shortly."); if (window.DSQX_boost) document.dispatchEvent(new CustomEvent("dsqx:booked", { detail: { name: nameIn.value.trim() } })); else if (window.SQA && SQA.confetti) SQA.confetti(); }
          else status.innerHTML = "⚠️ We couldn't send that just now — please tap <b>WhatsApp</b> below or call <a href='tel:+447352932003'>07352 932003</a> so we get your booking.";
          status.classList.toggle("is-err", !okAny);
          var last = steps[steps.length - 1], qh = $(".dsqx-wiz__q", last), qp = $(".dsqx-wiz__q + p", last);
          qh.textContent = okAny ? "Booking received! 🎉" : "Almost there — one more tap";
          qp.textContent = okAny ? "DriveSQ has your request and will be in touch shortly." : "Our booking system didn't respond, so please send your booking on WhatsApp.";
          // booking finished: show the "get the DriveSQ Portal app" card (shared with the other booking forms, from booking-capture.js)
          if (okAny && window.DSQBooking && window.DSQBooking.appCard && !$(".dsq-bkapp", last)) last.insertAdjacentHTML("beforeend", window.DSQBooking.appCard());
        });
        return;
      }
      i = Math.min(steps.length - 1, i + 1); show(i, 1);
    });
    back.addEventListener("click", function () { i = Math.max(0, i - 1); show(i, -1); });
    dots.forEach(function (b) { b.addEventListener("click", function () { var k = +b.dataset.go; if (k <= reached && k !== i) { var dir = k < i ? -1 : 1; i = k; show(i, dir); } }); });
    $$("input[type='radio']", root).forEach(function (r) { r.addEventListener("change", function () { if (!$("input[type='checkbox'], input[type='text']", steps[i])) setTimeout(function () { next.click(); }, 260); }); });
    root.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.tagName === "INPUT" && /text|tel/.test(e.target.type)) { e.preventDefault(); next.click(); } });
    sendBtn.addEventListener("click", function () { try { if (window.gtag) gtag("event", "whatsapp_click", { location: "booking_wizard" }); } catch (e) {} });
    show(0, 1);
  }

  /* ---- Tools: lesson calculator + manual/auto quiz ---- */
  function tools() {
    var calc = $("[data-dsqx-calc]");
    if (calc) $(".js-calc", calc).addEventListener("click", function () {
      var g = function (n) { return parseFloat(($("[name='" + n + "']:checked", calc) || {}).value || 1); };
      var hrs = Math.max(6, Math.round(g("cx") * g("cc") * g("cg") / 2) * 2);
      var blocks = Math.floor(hrs / 10), rest = hrs - blocks * 10;
      var std = blocks * 350 + rest * 35, deal = blocks * 330 + rest * 35;
      var out = $(".dsqx-result", calc); out.classList.add("show");
      out.innerHTML = "<div class='big'>" + Math.max(4, hrs - 6) + "–" + (hrs + 6) + " hours</div><p class='mb-1 mt-2'>Most likely about <b>" + hrs + " hours</b>.</p><p class='mb-1'>Standard: <b>£" + std.toLocaleString("en-GB") + "</b> · inner Manchester deal: <b>£" + deal.toLocaleString("en-GB") + "</b></p><p class='mb-2' style='font-size:.82rem'>An estimate only. The DVSA says learners typically need around 45 hours of lessons plus 22 hours of private practice.</p><a class='dsqx-btn dsqx-btn--red' href='#book-60'>Book this plan</a>";
    });
    var quiz = $("[data-dsqx-quiz]");
    if (quiz) $(".js-quiz", quiz).addEventListener("click", function () {
      var names = ["q1", "q2", "q3", "q4"], sc = 0, miss = false;
      names.forEach(function (n) { var e = $("[name='" + n + "']:checked", quiz); if (!e) miss = true; else sc += parseInt(e.value, 10); });
      var out = $(".dsqx-result", quiz); out.classList.add("show");
      if (miss) { out.innerHTML = "Answer all four questions to see your recommendation."; return; }
      var pick = sc >= 2 ? "Manual" : sc <= -2 ? "Automatic" : "Either";
      var why = { Manual: "A manual licence covers manual and automatic cars — ideal for the cars you'll drive.", Automatic: "No clutch, no stalling and ready for electric cars — a great fit for how you want to learn.", Either: "Both would suit you. Automatic is quicker to pick up; manual gives you a licence for both." }[pick];
      out.innerHTML = "<div class='big'>" + pick + "</div><p class='mt-2'>" + why + " Same price with DriveSQ: £35/hr.</p><a class='dsqx-btn dsqx-btn--red' href='#book-60'>Book " + (pick === "Either" ? "lessons" : pick.toLowerCase() + " lessons") + "</a>";
    });
  }

  /* ---- Accessibility panel ---- */
  function a11y() {
    var btn = document.createElement("button");
    btn.type = "button"; btn.className = "dsqx-a11y-btn"; btn.setAttribute("aria-label", "Accessibility options"); btn.setAttribute("aria-expanded", "false");
    btn.innerHTML = '<i class="bi bi-universal-access" style="font-size:1.4rem"></i>';
    var p = document.createElement("div"); p.className = "dsqx-a11y"; p.setAttribute("role", "dialog"); p.setAttribute("aria-label", "Accessibility options");
    var OPTS = [["big", "Bigger text"], ["bigger", "Biggest text"], ["readable", "Readable font"], ["links", "Underline links"], ["still", "Pause animations"]];
    p.innerHTML = "<h3>Accessibility <button type='button' class='btn-close' aria-label='Close'></button></h3><div class='dsqx-a11y-grid'>" + OPTS.map(function (o) { return "<button type='button' data-o='" + o[0] + "' aria-pressed='false'>" + o[1] + "</button>"; }).join("") + "<button type='button' data-o='reset'>Reset</button></div>";
    document.body.appendChild(btn); document.body.appendChild(p);
    var st = {}; try { st = JSON.parse(localStorage.getItem("dsqx-a11y") || "{}"); } catch (e) {}
    function apply() {
      OPTS.forEach(function (o) { doc.classList.toggle("dsqx-" + o[0], !!st[o[0]]); var b = $("[data-o='" + o[0] + "']", p); if (b) b.setAttribute("aria-pressed", String(!!st[o[0]])); });
      try { localStorage.setItem("dsqx-a11y", JSON.stringify(st)); } catch (e) {}
    }
    $$("[data-o]", p).forEach(function (b) { b.addEventListener("click", function () { var k = b.getAttribute("data-o"); if (k === "reset") st = {}; else { st[k] = !st[k]; if (k === "big" && st.big) st.bigger = false; if (k === "bigger" && st.bigger) st.big = false; } apply(); }); });
    function tog(o) { p.classList.toggle("open", o); btn.setAttribute("aria-expanded", String(o)); }
    btn.addEventListener("click", function () { tog(!p.classList.contains("open")); });
    $(".btn-close", p).addEventListener("click", function () { tog(false); btn.focus(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") tog(false); });
    apply();
  }

  /* ---- Parallax on the hero background ---- */
  function parallax() {
    var bg = $(".hero-bg"); if (!bg || reduce) return;
    var tick = false;
    window.addEventListener("scroll", function () {
      if (tick) return; tick = true;
      requestAnimationFrame(function () { var y = Math.min(window.scrollY, 1200); bg.style.transform = "translate3d(0," + y * .25 + "px,0) scale(1.06)"; tick = false; });
    }, { passive: true });
  }

  /* ---- Staggered reveal for card grids that don't already use .reveal ---- */
  function stagger() {
    if (!("IntersectionObserver" in window)) return;
    var sel = ".svc-card, .why-card, .offer-card, .cmp-card, .referral-card, .vid-card, .feat, .app-feat, .ig-item, .cd-box, .postcode-box, .dsqx-step";
    var items = $$(sel).filter(function (el) { return !el.closest(".reveal") && !el.classList.contains("reveal") && !el.closest("header#home"); });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("dsqx-in"); io.unobserve(e.target); } });
    }, { threshold: .12, rootMargin: "0px 0px -30px 0px" });
    items.forEach(function (el) {
      var sibs = el.parentElement ? $$(sel, el.parentElement.parentElement || el.parentElement) : [];
      var i = Math.max(0, sibs.indexOf(el));
      el.classList.add("dsqx-up");
      el.style.transitionDelay = Math.min(i, 8) * 0.07 + "s";
      io.observe(el);
    });
    $$("#student-portal .dsqx-tab, #student-portal .dsqx-stat").forEach(function (el, i) { el.classList.add("dsqx-up"); el.style.transitionDelay = (i % 4) * 0.08 + "s"; io.observe(el); });
  }

  /* ---- Tilt + spotlight ---- */
  function cards() {
    var spot = $$(".svc-card, .why-card, .offer-card, .cmp-card, .referral-card, .vid-card, .app-card, .dsqx-tab, .dsqx-stat");
    spot.forEach(function (el) {
      el.classList.add("dsqx-spot");
      el.addEventListener("pointermove", function (e) { var r = el.getBoundingClientRect(); el.style.setProperty("--mx", e.clientX - r.left + "px"); el.style.setProperty("--my", e.clientY - r.top + "px"); });
    });
    if (!fine || reduce) return;
    $$(".svc-card, .why-card, .offer-card, .cmp-card, .referral-card").forEach(function (el) {
      el.classList.add("dsqx-tilt");
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        el.style.transform = "perspective(900px) rotateY(" + x * 7 + "deg) rotateX(" + (-y * 7) + "deg) translateY(-4px)";
      });
      el.addEventListener("pointerleave", function () { el.style.transform = ""; });
    });
    var phone = $("[data-dsqx-tilt-phone]");
    if (phone) {
      var stage = phone.parentElement;
      stage.addEventListener("pointermove", function (e) {
        var r = stage.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        phone.style.transform = "rotateY(" + (-14 + x * 22) + "deg) rotateX(" + (6 - y * 14) + "deg)";
      });
      stage.addEventListener("pointerleave", function () { phone.style.transform = ""; });
    }
  }

  /* ---- Buttons: ripple + gentle magnetic pull ---- */
  function buttons() {
    var sel = ".dsqx-btn, .btn-wa-full, .btn-submit, .app-cta-btn, .btn";
    document.addEventListener("click", function (e) {
      var b = e.target.closest(sel); if (!b || reduce) return;
      var r = b.getBoundingClientRect(), s = document.createElement("span"), size = Math.max(r.width, r.height);
      if (getComputedStyle(b).position === "static") b.style.position = "relative";
      b.style.overflow = "hidden";
      s.className = "dsqx-ripple"; s.style.width = s.style.height = size + "px";
      s.style.left = e.clientX - r.left - size / 2 + "px"; s.style.top = e.clientY - r.top - size / 2 + "px";
      b.appendChild(s); setTimeout(function () { s.remove(); }, 700);
    });
    if (!fine || reduce) return;
    $$(".dsqx-btn, .btn-wa-full, .app-cta-btn").forEach(function (b) {
      b.addEventListener("pointermove", function (e) { var r = b.getBoundingClientRect(); b.style.transform = "translate(" + (e.clientX - r.left - r.width / 2) * .1 + "px," + (e.clientY - r.top - r.height / 2) * .18 + "px)"; });
      b.addEventListener("pointerleave", function () { b.style.transform = ""; });
    });
  }

  /* ---- Cursor glow ---- */
  function glow() {
    if (!fine || reduce) return;
    var g = document.createElement("div"); g.className = "dsqx-glow"; g.setAttribute("aria-hidden", "true"); document.body.appendChild(g);
    var tx = -999, ty = -999, x = -999, y = -999;
    window.addEventListener("pointermove", function (e) { tx = e.clientX; ty = e.clientY; }, { passive: true });
    (function loop() { x += (tx - x) * .12; y += (ty - y) * .12; g.style.transform = "translate(" + (x - 220) + "px," + (y - 220) + "px)"; requestAnimationFrame(loop); })();
  }

  /* ---- Count-up numbers ---- */
  function counters() {
    var els = $$("[data-dsqx-count]");
    if (!els.length) return;
    function run(el) {
      var t = parseFloat(el.getAttribute("data-dsqx-count"));
      if (reduce || !t) { el.textContent = t; return; }
      var s = null;
      (function step(ts) { if (!s) s = ts; var p = Math.min(1, (ts - s) / 1800), e = 1 - Math.pow(1 - p, 4); el.textContent = Math.round(t * e); if (p < 1) requestAnimationFrame(step); })(performance.now());
    }
    if (!("IntersectionObserver" in window)) return els.forEach(run);
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { run(e.target); io.unobserve(e.target); } }); }, { threshold: .4 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---- Student Portal: auto-cycling tabs ---- */
  function portal() {
    var root = $("#student-portal"); if (!root) return;
    var tabs = $$(".dsqx-tab", root), scrs = $$(".dsqx-scr", root), i = 0, timer = null, DUR = 5200, inView = false;
    root.style.setProperty("--dsqx-dur", DUR + "ms");
    function show(n, user) {
      i = n;
      tabs.forEach(function (t, k) { var on = k === n; t.classList.toggle("is-on", on); t.setAttribute("aria-selected", String(on)); var bar = $(".bar", t); if (bar) { bar.style.animation = "none"; void bar.offsetWidth; bar.style.animation = ""; } });
      scrs.forEach(function (s, k) { s.classList.toggle("is-on", k === n); });
      clearTimeout(timer);
      if (!reduce && inView && !user) timer = setTimeout(function () { show((i + 1) % tabs.length); }, DUR);
      if (user) { clearTimeout(timer); timer = setTimeout(function () { show((i + 1) % tabs.length); }, DUR * 2); }
    }
    tabs.forEach(function (t, k) {
      t.addEventListener("click", function () { show(k, true); });
      t.addEventListener("keydown", function (e) {
        if (e.key === "ArrowDown" || e.key === "ArrowRight") { e.preventDefault(); tabs[(k + 1) % tabs.length].focus(); show((k + 1) % tabs.length, true); }
        if (e.key === "ArrowUp" || e.key === "ArrowLeft") { e.preventDefault(); var p = (k - 1 + tabs.length) % tabs.length; tabs[p].focus(); show(p, true); }
      });
    });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { inView = es[0].isIntersecting; if (inView) show(i); else clearTimeout(timer); }, { threshold: .3 }).observe(root);
  }

  function init() { heroFx(); carStage(); wizard(); tools(); a11y(); parallax(); stagger(); cards(); buttons(); glow(); counters(); portal(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();

