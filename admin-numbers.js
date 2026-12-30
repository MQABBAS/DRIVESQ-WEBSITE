/* DriveSQ admin — one set of rules for enquiries, bookings and referrals.
   Used by the Enquiries & Bookings page, its channel chart, the dashboard card and
   the Referrals tab, so every screen shows the same numbers for the same dates.

   Rules (the Referrals tab is the source of truth, because bookings are confirmed there):
   - An ENQUIRY is a row in waiting_list. The same phone number within 90 days is the same
     person, so it counts once (on the day they first got in touch). Cancelled rows still count
     as an enquiry, because the person did get in touch.
   - A STUDENT GIVEN is a referral that isn't cancelled and isn't a replacement credit.
   - A BOOKING is a referral that _refAdminBooked() says is booked (paid, or ✅ confirmed),
     counted on the day the referral was created — exactly like the Referrals tab.
   - BOOKING RATE = bookings ÷ enquiries for the same dates.
   - Each booking is LINKED to the enquiry with the same phone number (or, only when the
     referral has no phone saved, the same name) from up to 120 days before. Linked bookings get
     the enquiry's channel; the rest are listed as "not linked to an enquiry" so nothing is lost.
   - Dates are UK calendar days (Europe/London), whatever the computer's own clock is set to. */
(function (root) {
  "use strict";
  const DAY = 864e5, SAME_PERSON_DAYS = 90, LINK_DAYS = 120;

  /* ---------- UK dates ---------- */
  const ukParts = (d) => {
    const f = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date(d));
    const g = (t) => f.find((p) => p.type === t).value;
    return { y: +g("year"), m: +g("month"), d: +g("day") };
  };
  const pad = (n) => (n < 10 ? "0" : "") + n;
  /** "YYYY-MM-DD" for the UK calendar day of a timestamp. */
  const ukDay = (d) => { const p = ukParts(d); return p.y + "-" + pad(p.m) + "-" + pad(p.d); };
  const addDays = (day, n) => { const t = new Date(day + "T12:00:00Z"); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
  const weekday = (day) => (new Date(day + "T12:00:00Z").getUTCDay() + 6) % 7; // Monday = 0

  /** A date range as UK days, both ends included: { from, to, label }. */
  function range(key, opts) {
    opts = opts || {};
    const today = ukDay(opts.now || Date.now());
    const y = +today.slice(0, 4), m = +today.slice(5, 7);
    const monthStart = (yy, mm) => { while (mm < 1) { mm += 12; yy--; } while (mm > 12) { mm -= 12; yy++; } return yy + "-" + pad(mm) + "-01"; };
    const monthEnd = (yy, mm) => addDays(monthStart(yy, mm + 1), -1);
    const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    switch (key) {
      case "today": return { from: today, to: today, label: "Today" };
      case "week": { const s = addDays(today, -weekday(today)); return { from: s, to: today, label: "This week" }; }
      case "lastweek": { const s = addDays(today, -weekday(today) - 7); return { from: s, to: addDays(s, 6), label: "Last week" }; }
      case "7": return { from: addDays(today, -6), to: today, label: "Last 7 days" };
      case "30": return { from: addDays(today, -29), to: today, label: "Last 30 days" };
      case "month": return { from: monthStart(y, m), to: today, label: "This month" };
      case "last": return { from: monthStart(y, m - 1), to: monthEnd(y, m - 1), label: "Last month (" + MONTHS[(m + 10) % 12] + ")" };
      case "since": { const f = opts.since || "2026-09-01"; return { from: f, to: today, label: "Since " + niceDay(f) }; }
      case "pick": { const v = String(opts.month || ""); if (!/^\d{4}-\d{2}$/.test(v)) break; const yy = +v.slice(0, 4), mm = +v.slice(5); return { from: monthStart(yy, mm), to: monthEnd(yy, mm), label: MONTHS[mm - 1] + " " + yy }; }
      case "custom": {
        let f = opts.from, t = opts.to;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(f || "") || !/^\d{4}-\d{2}-\d{2}$/.test(t || "")) break;
        if (f > t) { const x = f; f = t; t = x; }
        return { from: f, to: t, label: niceDay(f) + " – " + niceDay(t) };
      }
    }
    return { from: "2000-01-01", to: today, label: "All time" };
  }
  const niceDay = (day) => new Date(day + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  const inRange = (ts, r) => { if (!ts) return false; const d = ukDay(ts); return d >= r.from && d <= r.to; };
  const daysIn = (r) => Math.round((new Date(r.to + "T12:00:00Z") - new Date(r.from + "T12:00:00Z")) / DAY) + 1;

  /* ---------- people ---------- */
  const normPhone = (p) => { let d = String(p || "").replace(/\D/g, ""); if (d.indexOf("44") === 0) d = "0" + d.slice(2); if (d.length === 10 && d[0] === "7") d = "0" + d; return d.length >= 10 ? d : ""; };
  const normName = (n) => String(n || "").toLowerCase().replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim();

  /* ---------- where an enquiry came from ---------- */
  const line = (n, k) => { const m = String(n || "").match(new RegExp("(?:^|\\n)\\s*" + k + ":\\s*([^\\n]+)", "i")); return m ? m[1].trim() : ""; };
  const waAssumeUntil = () => { try { if (typeof window !== "undefined" && window.DSQ_WA_ASSUME_UNTIL != null) return String(window.DSQ_WA_ASSUME_UNTIL); } catch (e) {} return "2027-01-01"; };
  /** Where an enquiry came from. A Google ad is recognised even when it is not the first "Source:" line:
      a WhatsApp enquiry that later gets "Source: Google Ads (…WhatsApp button…)" or a saved "Google click:" is a Google Ads enquiry. */
  function sourceOf(r) {
    const n = String((r && r.notes) || ""), all = [];
    n.replace(/(?:^|\n)\s*Source:\s*([^\n]+)/gi, (m, v) => { all.push(v.trim()); return m; });
    const ga = all.find((v) => /^google ads/i.test(v));
    if (ga) return ga;
    if (/(?:^|\n)\s*Google click:\s*\S/i.test(n)) return "Google Ads (ad click saved)";
    /* a WhatsApp enquiry whose message carried a website code ("🟢 Ref: S-7K2Q"): the database adds "Source: Google search (website WhatsApp button)" */
    const tagged = all.find((v) => /\(website WhatsApp button/i.test(v));
    if (tagged) return tagged;
    /* Owner's rule for 2026: a WhatsApp enquiry where nobody recorded how they found DriveSQ is counted as Google Ads.
       From 1 January 2027 these are counted separately again, so the figures are exact from then on. */
    if (all[0] && /^whatsapp/i.test(all[0]) && r && r.created_at) { const until = waAssumeUntil(); if (until && ukDay(r.created_at) < until) return "Google Ads (assumed: came by WhatsApp, source not asked)"; }
    if (all[0]) return all[0].replace(/^Referral: /, "Website link: ");
    if (/\[WEB\]/i.test(n)) return "Website (before tracking)";
    return "Not recorded";
  }
  /** Channel group used for spend: g = Google Ads, ig = Instagram & Facebook Ads, seo = free search,
      wa = came in on WhatsApp and nobody recorded how they found DriveSQ (so it may be an ad, search or a friend), other. */
  /** Which free route: used to break the free group down. */
  function freeKindOf(r) {
    const s = sourceOf(r);
    if (/^pullaway seo|pullaway\.co\.uk/i.test(s)) return "PullAway SEO pages";
    if (/^google search/i.test(s)) return "Google search";
    if (/^google maps/i.test(s)) return "Google Maps";
    if (/^other search/i.test(s)) return "Other search engines";
    if (/^ai assistant/i.test(s)) return "AI assistants (ChatGPT etc.)";
    if (/^direct/i.test(s)) return "Direct (typed the address or a saved link)";
    return "SQ Driving School website (other)";
  }
  /** One emoji per source, the same ones the website puts in the WhatsApp message. Used everywhere a source is shown. */
  const SOURCE_KEYS = [["ads", "🔵", "Google Ads"], ["search", "🟢", "Google and other search (free)"], ["ai", "🟣", "AI assistant"], ["insta", "🟡", "Instagram and Facebook"], ["sister", "🟠", "PullAway or SQ Driving School (counts as SEO)"],
    ["direct", "⚪", "Direct, friend or other"], ["unknown", "⚫", "Unknown"]];
  function sourceKeyOf(r) {
    const s = sourceOf(r), n = String((r && r.notes) || "");
    if (/^google ads/i.test(s)) return "ads";
    if (/instagram|facebook|meta ads|^social/i.test(s)) return "insta";
    if (/^ai assistant/i.test(s)) return "ai";
    if (/^(google search|other search|google maps)/i.test(s)) return "search";
    if (/^pullaway|sq driving school|pullaway\.co\.uk|sqdrivingschool\.com/i.test(s) || /\[SQ DRIVING SCHOOL\]/i.test(n)) return "sister";
    if (/^(whatsapp|not recorded|website \(before tracking\))/i.test(s)) return "unknown";
    return "direct";
  }
  const sourceEmoji = (r) => { const k = sourceKeyOf(r), x = SOURCE_KEYS.find((y) => y[0] === k); return x ? x[1] : "⚫"; };
  function channelOf(r) {
    const s = sourceOf(r);
    if (/(instagram|facebook|meta) ads/i.test(s)) return "ig";
    if (/^google ads/i.test(s)) return "g";
    /* free (no ad cost): search, Maps, AI assistants, people who came direct, and anyone from the SQ Driving School website */
    /* owner's rule: anything that came from SQ Driving School or PullAway counts as SEO (free), whatever button they used */
    if (/^(google search|other search|google maps|ai assistant|direct|pullaway seo|sq driving school)/i.test(s) || /pullaway\.co\.uk|sqdrivingschool\.com/i.test(s) || /\[SQ DRIVING SCHOOL\]/i.test((r && r.notes) || "")) return "seo";
    if (/^whatsapp/i.test(s)) return "wa";
    return "other";
  }
  const CHANNELS = [["g", "Google Ads"], ["ig", "Instagram & Facebook Ads"], ["seo", "Free: search, Maps, AI, direct, SQ site"], ["wa", "WhatsApp (how they found us not known)"], ["other", "Other (calls, friends, direct…)"], ["none", "Not linked to an enquiry"]];

  /* ---------- the rules ---------- */
  /** A paid referral that was cancelled because the student moved to another instructor: the student did book. */
  const wasMovedPaid = (f) => !!f && !!f.is_cancelled && !f.is_credit && !!f.is_paid && /(Moved to|Reassigned to) /.test(String(f.admin_notes || ""));
  const isGiven = (f) => !!f && !f.is_credit && (!f.is_cancelled || wasMovedPaid(f));
  function isBooked(f) {
    if (!isGiven(f)) return false;
    if (wasMovedPaid(f)) return true;
    const fn = root && typeof root._refAdminBooked === "function" ? root._refAdminBooked : null;
    return fn ? !!fn(f) : !!f.is_paid || f.flag_color === "green";
  }
  /** Marked green but not confirmed (for example only the instructor pressed it): shown so you can confirm. */
  const isUnconfirmedGreen = (f) => isGiven(f) && !f.is_cancelled && f.flag_color === "green" && !isBooked(f);
  /** One key per student: their phone, or their name if no phone was saved. */
  const studentKey = (f) => normPhone(f.student_phone) || ("n:" + normName(f.student_name));
  /** Each student once: the date they were first given to an instructor and (if they booked) the first booked referral. */
  function students(refs) {
    const m = {};
    (refs || []).filter(isGiven).sort((a, b) => new Date(a.created_at) - new Date(b.created_at)).forEach((f) => {
      const k = studentKey(f); if (k === "n:") return;
      const s = m[k] || (m[k] = { key: k, name: f.student_name, refs: [], given: f, booked: null });
      s.refs.push(f);
      if (!s.booked && isBooked(f)) s.booked = f;
    });
    return Object.values(m);
  }

  /** Same phone within 90 days = one enquiry. Returns the first contact of each person, newest first,
      with ._repeats = later contacts and ._all = every row for that person. */
  function uniqueEnquiries(rows) {
    const last = {}, out = [];
    (rows || []).slice().sort((a, b) => new Date(a.created_at) - new Date(b.created_at)).forEach((r) => {
      const p = normPhone(r.student_phone), t = new Date(r.created_at).getTime();
      const prev = p && last[p];
      if (prev && t - new Date(prev.created_at).getTime() <= SAME_PERSON_DAYS * DAY) {
        prev._repeats = (prev._repeats || 0) + 1; prev._all.push(r);
        if (r.status === "assigned" && prev.status === "waiting") prev.status = "assigned";
        return;
      }
      const e = Object.assign({}, r, { _repeats: 0, _all: [r] });
      if (p) last[p] = e;
      out.push(e);
    });
    return out.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }

  /** Links every referral to its enquiry (same phone, or same name when the referral has no phone),
      made up to 120 days before (and at most 1 day after) the referral. Sets f._enq and e._refs. */
  function link(enquiries, refs) {
    const byPhone = {}, byName = {};
    enquiries.forEach((e) => {
      e._refs = [];
      e._all.forEach((r) => { const p = normPhone(r.student_phone), n = normName(r.student_name); if (p) (byPhone[p] = byPhone[p] || []).push(e); if (n) (byName[n] = byName[n] || []).push(e); });
    });
    (refs || []).forEach((f) => {
      const p = normPhone(f.student_phone), n = normName(f.student_name), t = new Date(f.created_at).getTime();
      const pool = p ? (byPhone[p] || []) : (byName[n] || []);
      const ok = pool.filter((e) => { const te = new Date(e.created_at).getTime(); return te <= t + DAY && te >= t - LINK_DAYS * DAY; });
      ok.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));   // the latest enquiry before the referral
      f._enq = ok[0] || null;
      f._how = f._enq ? (p ? "phone" : "name") : "";
      if (f._enq && f._enq._refs.indexOf(f) < 0) f._enq._refs.push(f);
    });
  }

  /** Everything the screens need for one date range.
      Students are counted once: given on the day of their first referral, booked on the day of their first booked referral. */
  function summarise(opts) {
    const r = opts.range, enquiries = opts.enquiries, refs = opts.refs || [];
    const enq = enquiries.filter((e) => inRange(e.created_at, r));
    const all = students(refs);
    const givenS = all.filter((s) => inRange(s.given.created_at, r));
    const bookedS = all.filter((s) => s.booked && inRange(s.booked.created_at, r));
    const notYetS = givenS.filter((s) => !s.booked && !s.refs.some((f) => f.flag_color === "red"));
    const leftS = givenS.filter((s) => !s.booked && s.refs.some((f) => f.flag_color === "red"));
    const by = {}; CHANNELS.forEach(([k]) => (by[k] = { enquiries: 0, booked: 0, given: 0 }));
    enq.forEach((e) => by[channelOf(e)].enquiries++);
    givenS.forEach((s) => { const e = s.given._enq; by[e ? channelOf(e) : "none"].given++; });
    bookedS.forEach((s) => { const e = s.booked._enq || s.given._enq; by[e ? channelOf(e) : "none"].booked++; });
    /* the same dates counted the way the Referrals tab lists them (one row per referral) — to explain any difference */
    const rows = refs.filter((f) => inRange(f.created_at, r));
    const tab = {
      rows: rows.length,
      cancelled: rows.filter((f) => f.is_cancelled && !wasMovedPaid(f)).length,
      credits: rows.filter((f) => f.is_credit).length,
      greenRows: rows.filter((f) => !f.is_cancelled && !f.is_credit && (f.flag_color === "green" || f.is_paid)).length,
      unconfirmedGreen: rows.filter(isUnconfirmedGreen),
      moved: rows.filter(wasMovedPaid).length
    };
    /* booked rows → students: remove the same student twice, and students whose first booking was before these dates */
    const bookedRows = rows.filter(isBooked), keys = Array.from(new Set(bookedRows.map(studentKey)));
    const firstBooked = {}; all.forEach((s) => { if (s.booked) firstBooked[s.key] = s.booked; });
    tab.bookedRows = bookedRows.length;
    tab.duplicateStudents = bookedRows.length - keys.length;
    tab.earlier = keys.filter((k) => firstBooked[k] && !inRange(firstBooked[k].created_at, r)).length;
    return {
      range: r, days: daysIn(r),
      enquiries: enq.length,
      waiting: enq.filter((e) => e.status === "waiting" && !(e._refs || []).length).length,
      given: givenS.length, booked: bookedS.length, notYet: notYetS.length, left: leftS.length,
      rate: enq.length ? bookedS.length / enq.length : 0,
      enquiriesThatBooked: enq.filter((e) => (e._refs || []).some(isBooked)).length,
      linked: bookedS.filter((s) => s.booked._enq || s.given._enq).length,
      unlinked: bookedS.filter((s) => !(s.booked._enq || s.given._enq)).map((s) => s.booked),
      byChannel: by, tab,
      lists: { enquiries: enq, given: givenS, booked: bookedS, notYet: notYetS }
    };
  }

  /* ---------- ad spend: real monthly figures where entered, otherwise the daily budget ---------- */
  /** spend = { months: { "2026-09": { g: 691.56, ig: 0 }, "2026-12": { g: 1369.78, asof: "2026-12-27" } }, daily: { g: 53, ig: 6 } } */
  function spendFor(r, spend) {
    spend = spend || {}; const months = spend.months || {}, daily0 = spend.daily || {};
    /* your £/day figures count only from the day you say they started (daily.start); earlier days use that month's own figures or nothing */
    const dStart = /^\d{4}-\d{2}-\d{2}$/.test(daily0.start || "") ? daily0.start : "";
    const out = { g: 0, ig: 0, estimated: false };
    for (let d = r.from; d <= r.to; d = addDays(d, 1)) {
      const mk = d.slice(0, 7), mo = months[mk];
      const dim = daysIn({ from: mk + "-01", to: addDays((+mk.slice(5, 7) === 12 ? (+mk.slice(0, 4) + 1) + "-01" : mk.slice(0, 5) + pad(+mk.slice(5, 7) + 1)) + "-01", -1) });
      /* a figure typed part-way through a month carries the day it covers up to (asof): later days use the same daily rate and are marked estimated */
      const asof = mo && /^\d{4}-\d{2}-\d{2}$/.test(mo.asof || "") && mo.asof.slice(0, 7) === mk && +mo.asof.slice(8, 10) < dim ? mo.asof : "";
      /* real Google Ads spend for that exact day (spend.days, loaded from the Google Ads account) beats any typed or estimated figure */
      const gd = spend.days && spend.days[d];
      const daily = dStart && d < dStart ? {} : daily0;
      ["g", "ig"].forEach((k) => {
        if (k === "g" && gd) { out.g += +(Array.isArray(gd) ? gd[0] : gd) || 0; return; }
        /* days after the last figure you have (asof): your current £/day if you set one, else the month's own daily rate; both are estimates */
        if (mo && mo[k] != null && mo[k] !== "" && asof && d > asof) { out[k] += +daily[k] > 0 ? +daily[k] : (+mo[k] || 0) / +asof.slice(8, 10); out.estimated = true; }
        else if (mo && mo[k] != null && mo[k] !== "") { out[k] += (+mo[k] || 0) / (asof ? +asof.slice(8, 10) : mo.days ? +mo.days : dim); }
        else { out[k] += +daily[k] || 0; if (+daily[k]) out.estimated = true; }
      });
    }
    out.g = Math.round(out.g * 100) / 100; out.ig = Math.round(out.ig * 100) / 100; out.total = Math.round((out.g + out.ig) * 100) / 100;
    return out;
  }

  /* ---------- the estimate: learns cost per booking from past months ---------- */
  /** history = [{ month, spend, enquiries, booked }] oldest first (whole months only).
      Returns cost per booking (recent months count more), and a plan for each daily budget.
      Assumption, stated on screen: each extra £1 brings a little less than the last (bookings ∝ spend^0.8). */
  function forecast(history, o) {
    const hist = (history || []).filter((h) => h.spend > 0 && h.booked > 0);
    if (!hist.length) return null;
    let w = 0, cpb = 0, cpe = 0, rate = 0;
    const cpbs = hist.map((h) => h.spend / h.booked), cpbMin = Math.min.apply(null, cpbs), cpbMax = Math.max.apply(null, cpbs);
    hist.forEach((h, i) => { const wt = i + 1; w += wt; cpb += wt * (h.spend / h.booked); cpe += wt * (h.enquiries ? h.spend / h.enquiries : 0); rate += wt * (h.enquiries ? h.booked / h.enquiries : 0); });
    cpb /= w; cpe /= w; rate /= w;
    const base = hist[hist.length - 1], baseDaily = base.spend / (base.days || 30);
    const days = o.days || 31, fee = +o.fee || 35, payShare = o.payShare == null ? 1 : +o.payShare, fixed = +o.fixedIncome || 0;
    const plans = (o.budgets || [40, 53, 60, 70, 80, 100]).map((b) => {
      const spend = b * days;
      const damp = baseDaily > 0 ? Math.pow(b / baseDaily, -0.2) : 1;
      const bookings = (spend / cpb) * damp;
      const low = (spend / cpbMax) * damp, high = (spend / cpbMin) * damp;
      const paying = bookings * payShare;
      const income = paying * fee;
      return { daily: b, spend: Math.round(spend), bookings: Math.round(bookings), low: Math.round(low), high: Math.round(high), profitLow: Math.round(low * payShare * fee + fixed - spend), profitHigh: Math.round(high * payShare * fee + fixed - spend), paying: Math.round(paying), income: Math.round(income), profit: Math.round(income + fixed - spend), adProfit: Math.round(income - spend), costPerBooking: bookings ? Math.round((spend / bookings) * 100) / 100 : null };
    });
    const best = plans.reduce((a, p) => (p.adProfit > a.adProfit ? p : a), plans[0]);
    plans.forEach((p) => { p.breakEven = fee * payShare > 0 ? Math.ceil(p.spend / (fee * payShare)) : null; });
    return { costPerBooking: Math.round(cpb * 100) / 100, costPerEnquiry: Math.round(cpe * 100) / 100, bookingRate: rate, months: hist.length, cpbMin: Math.round(cpbMin * 100) / 100, cpbMax: Math.round(cpbMax * 100) / 100, baseDaily: Math.round(baseDaily * 100) / 100, plans, best };
  }

  const api = { range, ukDay, addDays, inRange, daysIn, niceDay, normPhone, normName, sourceOf, sourceKeyOf, sourceEmoji, SOURCE_KEYS, channelOf, freeKindOf, CHANNELS, isGiven, isBooked, isUnconfirmedGreen, wasMovedPaid, studentKey, students, uniqueEnquiries, link, summarise, spendFor, forecast };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.DSQNumbers = api;
})(typeof window !== "undefined" ? window : null);
