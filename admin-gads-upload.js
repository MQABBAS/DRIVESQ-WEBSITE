/* DriveSQ admin — Google Ads upload (offline conversions).
   The website keeps the Google Ads click ID (gclid) of a visitor for 90 days and adds a line to their enquiry:
     Google click: gclid:XXXX @ 2026-12-27T10:00:00.000Z          (booking-capture.js)
   This builds the file Google Ads asks for (Goals › Conversions › Uploads), listing every such enquiry that became
   a learner you confirmed as booked (✅), valued at their referral fee. Google then learns which searches bring
   learners who actually book, not just people who fill in a form.
   One-off setup in Google Ads: create a conversion action named exactly CONVERSION_NAME, source "Import › Other
   data sources or CRMs › Track conversions from clicks". Uploading the same row twice is harmless: Google skips
   duplicates. No database change: it reads waiting_list notes and referrals. */
(function () {
  "use strict";
  if (window.DSQGAds) return;
  const CONVERSION_NAME = "Learner booked (DriveSQ)";
  const DAYS = 90, DAY = 864e5;
  const h = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const db = () => { try { return typeof sb !== "undefined" ? sb : null; } catch (e) { return null; } };
  const toast = (m, t) => { try { window.showToast(m, t || ""); } catch (e) { console.log(m); } };

  /* "07700 900123", "+44 7700 900123", "447700900123" → "7700900123" */
  function phoneKey(p) {
    let d = String(p || "").replace(/\D/g, "");
    if (d.startsWith("44")) d = d.slice(2);
    if (d.startsWith("0")) d = d.slice(1);
    return d.length >= 9 ? d.slice(-10) : "";
  }
  const nameKey = n => String(n || "").toLowerCase().replace(/[^a-z]/g, "");

  /* "Google click: gclid:XXXX @ 2026-…Z" → { kind, id, at } */
  function readClick(notes) {
    const m = /(^|\n)Google click: (gclid|gbraid|wbraid):([A-Za-z0-9_.\-]+)(?: @ (\S+))?/.exec(String(notes || ""));
    if (!m) return null;
    const at = m[4] ? Date.parse(m[4]) : NaN;
    return { kind: m[2], id: m[3], at: isNaN(at) ? null : at };
  }

  /* Google's format: "yyyy-MM-dd HH:mm:ss" in the time zone named at the top of the file. */
  function ukTime(ms) {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(new Date(ms)).map(x => [x.type, x.value]));
    return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}:${p.second}`;
  }

  const booked = r => { try { return typeof _refAdminBooked === "function" ? _refAdminBooked(r) : !!(r && r.is_paid); } catch (e) { return false; } };
  const feeOf = r => {
    let v = 0;
    try { v = typeof _refAmt === "function" ? _refAmt(r) : parseFloat(r.amount) || 0; } catch (e) { v = parseFloat(r && r.amount) || 0; }
    if (v > 0) return v;
    try { return typeof _refFeeDefault === "function" ? _refFeeDefault() : 30; } catch (e) { return 30; }   // franchise: still worth a learner
  };

  /* "27 Dec 2026 · ✅ Booked — confirmed by admin" (the last such line) → time in ms, or null. */
  function confirmedAt(r) {
    if (!r) return null;
    const lines = String(r.admin_notes || "").split("\n").filter(l => /✅ Booked — confirmed by/.test(l));
    const m = lines.length ? /(\d{1,2} [A-Z][a-z]{2,8} \d{4})/.exec(lines[lines.length - 1]) : null;
    const t = m ? Date.parse(m[1] + " 12:00:00 GMT") : NaN;
    return isNaN(t) ? null : t;
  }

  /* Every website enquiry with a Google click in the last 90 days, matched to its referral (same phone, or same name). */
  async function build() {
    const c = db(); if (!c) throw new Error("Not signed in");
    const since = new Date(Date.now() - DAYS * DAY).toISOString();
    const [wl, refs] = await Promise.all([
      c.from("waiting_list").select("id,student_name,student_phone,notes,created_at").gte("created_at", since).ilike("notes", "%Google click: %").limit(2000),
      c.from("referrals").select("id,student_name,student_phone,amount,instructor_id,is_paid,is_cancelled,is_credit,flag_color,admin_notes,reply_status,created_at").gte("created_at", since).limit(5000)
    ]);
    if (wl.error) throw new Error(wl.error.message);
    if (refs.error) throw new Error(refs.error.message);
    const out = [];
    for (const e of wl.data || []) {
      const click = readClick(e.notes); if (!click) continue;
      const pk = phoneKey(e.student_phone), nk = nameKey(e.student_name), from = Date.parse(e.created_at) - DAY;
      const cands = (refs.data || []).filter(r => Date.parse(r.created_at) >= from && ((pk && phoneKey(r.student_phone) === pk) || (!pk && nk && nameKey(r.student_name) === nk)));
      const ref = cands.find(booked) || cands[0] || null;
      let state = "waiting", note = "Not given to an instructor yet";
      if (ref) {
        if (booked(ref)) { state = "ready"; note = "Booked ✅"; }
        else if (ref.is_cancelled || ref.flag_color === "red" || ref.reply_status === "not_interested") { state = "lost"; note = "Not going ahead"; }
        else note = "Given to an instructor, not confirmed booked yet";
      }
      if (state === "ready" && click.kind !== "gclid") { state = "skip"; note = "Booked, but an iPhone click (" + click.kind + "): this file only takes gclid"; }
      const clickAt = click.at || Date.parse(e.created_at);
      if (state === "ready" && Date.now() - clickAt > DAYS * DAY) { state = "skip"; note = "Click older than 90 days: Google won't take it"; }
      // When it became a booking: the day it was marked ✅ (noon UK), else when the instructor was given the learner.
      const at = Math.min(Date.now() - 60e3, Math.max(confirmedAt(ref) || Date.parse(ref ? ref.created_at : e.created_at), clickAt + 60e3));
      out.push({ name: e.student_name || (ref && ref.student_name) || "Learner", click, ref, state, note, at, value: ref ? feeOf(ref) : 0 });
    }
    // One row per click: a learner who sent two enquiries after the same ad click is one learner to Google.
    const seen = new Set();
    out.sort((a, b) => (a.state === "ready" ? 0 : 1) - (b.state === "ready" ? 0 : 1) || a.at - b.at);
    out.forEach(r => { if (r.state === "ready") { if (seen.has(r.click.id)) { r.state = "skip"; r.note = "Same ad click as another booked enquiry: counted once"; } else seen.add(r.click.id); } });
    return out.sort((a, b) => b.at - a.at);
  }

  function csv(rows) {
    const q = v => /[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v);
    const lines = ["Parameters:TimeZone=Europe/London", "Google Click ID,Conversion Name,Conversion Time,Conversion Value,Conversion Currency"];
    rows.forEach(r => lines.push([r.click.id, CONVERSION_NAME, ukTime(r.at), r.value.toFixed(2), "GBP"].map(q).join(",")));
    return lines.join("\n") + "\n";
  }
  function download(rows) {
    const blob = new Blob([csv(rows)], { type: "text/csv" }), a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "google-ads-learners-booked-" + new Date().toISOString().slice(0, 10) + ".csv";
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  function modal(html) {
    let m = document.getElementById("dsqGAdsModal");
    if (!m) {
      m = document.createElement("div"); m.id = "dsqGAdsModal";
      m.style.cssText = "position:fixed;inset:0;z-index:3000;background:rgba(0,0,0,.6);display:flex;align-items:flex-start;justify-content:center;padding:24px 12px;overflow:auto";
      m.addEventListener("click", e => { if (e.target === m) m.remove(); });
      document.body.appendChild(m);
    }
    m.innerHTML = `<div style="background:var(--bg2,#14161b);color:var(--txt,#eee);border:1px solid var(--bdr,#333);border-radius:14px;max-width:760px;width:100%;padding:18px">
      <div class="d-flex align-items-center mb-2"><h5 style="margin:0;font-family:'Oswald',sans-serif">Google Ads upload</h5>
      <button class="btn-s ms-auto" style="font-size:.75rem;padding:4px 10px" onclick="document.getElementById('dsqGAdsModal').remove()">Close</button></div>${html}</div>`;
  }

  async function open() {
    modal('<p style="color:var(--txt3)">Loading enquiries from Google ads…</p>');
    let rows;
    try { rows = await build(); } catch (e) { modal('<p style="color:#f87171">Could not load: ' + h(e.message) + "</p>"); return; }
    const ready = rows.filter(r => r.state === "ready");
    const chip = s => ({ ready: "#22c55e", waiting: "#f59e0b", lost: "#ef4444", skip: "#94a3b8" }[s]);
    const list = rows.length ? `<div style="max-height:46vh;overflow:auto;border:1px solid var(--bdr,#333);border-radius:10px">
      <table style="width:100%;font-size:.78rem;border-collapse:collapse">
      <thead><tr style="text-align:left;color:var(--txt3)"><th style="padding:6px 8px">Learner</th><th>Clicked ad</th><th>Status</th><th style="text-align:right;padding-right:8px">Value</th></tr></thead><tbody>
      ${rows.map(r => `<tr style="border-top:1px solid var(--bdr,#333)"><td style="padding:6px 8px">${h(r.name)}</td><td>${r.click.at ? h(new Date(r.click.at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })) : "–"}</td>
        <td><span style="color:${chip(r.state)}">●</span> ${h(r.note)}</td><td style="text-align:right;padding-right:8px">${r.state === "ready" ? "£" + r.value.toFixed(0) : ""}</td></tr>`).join("")}
      </tbody></table></div>` : '<p style="color:var(--txt3)">No website enquiries with a Google ad click in the last 90 days yet. They appear here from now on, as people book after clicking an ad.</p>';
    modal(`<p style="font-size:.85rem;margin:0 0 10px">Learners who clicked a Google ad, booked through the website and are now confirmed booked (✅). Uploading them tells Google which searches bring real learners, so the campaign finds more like them.</p>
      <p style="font-size:.85rem;margin:0 0 10px"><b>${ready.length}</b> ready to upload${ready.length ? ` (£${ready.reduce((a, r) => a + r.value, 0).toFixed(0)} in referral fees)` : ""} · ${rows.filter(r => r.state === "waiting").length} waiting · ${rows.filter(r => r.state === "lost").length} not going ahead</p>
      ${list}
      <div class="d-flex gap-2 mt-3 flex-wrap"><button class="btn-g" id="dsqGAdsDl" ${ready.length ? "" : "disabled"}><i class="bi bi-download me-1"></i>Download file for Google Ads (${ready.length})</button></div>
      <details style="margin-top:12px;font-size:.8rem"><summary style="cursor:pointer;font-weight:700">How to upload (once a week)</summary>
        <ol style="margin:8px 0 0;padding-left:18px;line-height:1.6">
          <li>First time only: in Google Ads go to <b>Goals › Conversions › + New conversion action › Import › Other data sources or CRMs › Track conversions from clicks</b>. Name it exactly <b>${h(CONVERSION_NAME)}</b>, category <b>Submit lead form</b>, value <b>Use different values</b>, count <b>One</b>. Make it <b>Primary</b>.</li>
          <li>Download the file here.</li>
          <li>In Google Ads go to <b>Goals › Uploads › + (plus)</b>, choose the file and click <b>Upload and preview</b>, then <b>Apply</b>.</li>
          <li>Uploading the same learners again is fine: Google skips ones it already has.</li>
        </ol></details>`);
    const b = document.getElementById("dsqGAdsDl");
    if (b) b.onclick = () => { download(ready); toast("File downloaded: upload it in Google Ads › Goals › Uploads", "success"); };
  }

  window.DSQGAds = { open, build, csv, readClick, phoneKey, ukTime, confirmedAt, CONVERSION_NAME };
  window.openGoogleAdsUpload = open;
})();
