/* Customer list for Google Ads (Customer Match), consent only.
   A learner is on the list only if they said yes: the optional box on a booking form
   ("Google ads OK: yes" in the enquiry notes) or a yes on WhatsApp that the admin ticks here
   (a "📣 Google ads OK" line in the referral's admin notes; the latest line wins, so it can be withdrawn).
   The download is the file Google Ads asks for: Phone, First Name, Last Name, Country, Zip. */
(function () {
  "use strict";
  const MK_YES = "📣 Google ads OK (said yes on WhatsApp)", MK_NO = "📣 Google ads OK withdrawn";
  const H = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const key = v => { let d = String(v || "").replace(/\D/g, ""); if (d.startsWith("44")) d = d.slice(2); return d.replace(/^0+/, "").slice(-10); };
  const e164 = v => { const k = key(v); return /^7\d{9}$/.test(k) ? "+44" + k : ""; };
  const today = () => new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/London" });
  const csvCell = v => { const s = String(v == null ? "" : v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const pc = v => { const s = String(v || "").toUpperCase().replace(/\s+/g, " ").trim(); return /^[A-Z]{1,2}\d[A-Z\d]?( \d[A-Z]{2})?$/.test(s) ? s : ""; };

  /* the latest Google-ads line in some notes: true (yes), false (withdrawn) or null (never asked) */
  function adminSaid(notes) {
    let v = null;
    String(notes || "").split("\n").forEach(l => { if (l.includes(MK_NO)) v = false; else if (l.includes(MK_YES)) v = true; });
    return v;
  }

  async function all(table, cols, filter) {
    const out = [];
    for (let from = 0; from < 20000; from += 1000) {
      let q = sb.from(table).select(cols).order("created_at", { ascending: true }).range(from, from + 999);
      if (filter) q = filter(q);
      const { data, error } = await q;
      if (error) throw error;
      out.push(...(data || []));
      if (!data || data.length < 1000) break;
    }
    return out;
  }

  /* one row per learner (by mobile number) */
  async function build() {
    const [refs, ticked, sources] = await Promise.all([
      all("referrals", "*"),
      all("waiting_list", "id,student_name,student_phone,postcode,notes,created_at", q => q.ilike("notes", "%Google ads OK: yes%")),
      all("waiting_list", "student_phone,notes,created_at", q => q.ilike("notes", "%Source: Google%"))
    ]);
    const fromGoogle = new Set(sources.map(w => key(w.student_phone)).filter(Boolean));
    const by = new Map();
    const get = (phone, name) => {
      const k = key(phone); if (!k) return null;
      if (!by.has(k)) by.set(k, { k, phone, name: name || "", postcode: "", refs: [], form: false, admin: null, adminAt: 0, google: fromGoogle.has(k) });
      const p = by.get(k); if (name && !p.name) p.name = name; return p;
    };
    refs.forEach(r => {
      const p = get(r.student_phone, r.student_name); if (!p) return;
      p.refs.push(r);
      if (!p.postcode) p.postcode = pc(r.postcode || r.student_postcode || "");
      const said = adminSaid(r.admin_notes), t = Date.parse(r.created_at) || 0;
      if (said !== null && t >= p.adminAt) { p.admin = said; p.adminAt = t; }
    });
    ticked.forEach(w => { const p = get(w.student_phone, w.student_name); if (!p) return; p.form = true; if (!p.postcode) p.postcode = pc(w.postcode); });
    const rows = [...by.values()].map(p => Object.assign(p, { yes: p.admin === false ? false : (p.admin === true || p.form), e164: e164(p.phone) }));
    rows.sort((a, b) => (b.yes - a.yes) || a.name.localeCompare(b.name));
    return rows;
  }

  function csv(rows) {
    const lines = ["Phone,First Name,Last Name,Country,Zip"];
    rows.filter(r => r.yes && r.e164).forEach(r => {
      const parts = r.name.trim().split(/\s+/), first = parts.shift() || "", last = parts.join(" ");
      lines.push([r.e164, first, last, "GB", r.postcode].map(csvCell).join(","));
    });
    return lines.join("\n") + "\n";
  }

  function askText(name) {
    const first = String(name || "").trim().split(/\s+/)[0] || "there";
    return "Hi " + first + ", it's DriveSQ 👋 Quick, optional question: are you happy for us to use your name, mobile number and postcode to show you DriveSQ offers on Google? " +
      "Reply YES if that's OK. If not, just ignore this, nothing changes. You can change your mind any time by messaging us. Details: https://www.drivesq.co.uk/privacy.html#google-ads";
  }

  async function setSaid(row, yes) {
    const ref = row.refs.slice().sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))[0];
    if (!ref) throw new Error("No referral for this learner");
    const line = today() + " · " + (yes ? MK_YES : MK_NO);
    const notes = (ref.admin_notes ? ref.admin_notes + "\n" : "") + line;
    const { error } = await sb.from("referrals").update({ admin_notes: notes }).eq("id", ref.id);
    if (error) throw error;
    ref.admin_notes = notes; row.admin = yes; row.yes = yes ? true : false;
  }

  let rows = [], filter = "";
  function draw() {
    const box = document.getElementById("gcmBody"); if (!box) return;
    const yes = rows.filter(r => r.yes && r.e164), g = yes.filter(r => r.google).length;
    document.getElementById("gcmCount").innerHTML = "<b>" + yes.length + "</b> said yes (" + g + " came from Google) · " + rows.length + " learners in total" +
      (yes.length < 100 ? ' · <span style="color:#fbbf24">Google needs at least 100 before it uses the list</span>' : "");
    const dl = document.getElementById("gcmDl"); dl.disabled = !yes.length; dl.textContent = "Download customer list (" + yes.length + ")";
    const f = filter.toLowerCase();
    const show = rows.filter(r => !f || r.name.toLowerCase().includes(f) || r.k.includes(f.replace(/\D/g, "") || "~")).slice(0, 300);
    box.innerHTML = show.map((r, i) => {
      const how = r.admin === false ? "withdrawn" : r.admin === true ? "said yes on WhatsApp" : r.form ? "ticked the box on the booking form" : "not asked yet";
      const wa = r.e164 ? "https://wa.me/" + r.e164.slice(1) + "?text=" + encodeURIComponent(askText(r.name)) : "";
      return '<tr><td>' + H(r.name || "(no name)") + (r.google ? ' <span title="Their enquiry came from Google" style="color:#8ab4f8;font-size:.72rem">G</span>' : "") +
        '<div style="font-size:.72rem;color:var(--txt3)">' + H(r.phone) + (r.postcode ? " · " + H(r.postcode) : "") + "</div></td>" +
        '<td style="font-size:.78rem;color:' + (r.yes ? "#34d399" : "var(--txt3)") + '">' + how + "</td>" +
        '<td style="white-space:nowrap">' + (wa ? '<a class="btn-s" style="font-size:.72rem;padding:3px 8px" target="_blank" rel="noopener" href="' + H(wa) + '">Ask on WhatsApp</a> ' : "") +
        (r.refs.length ? '<label style="font-size:.76rem;cursor:pointer"><input type="checkbox" data-gcm="' + H(r.k) + '"' + (r.admin === true ? " checked" : "") + "> said yes</label>" : "") + "</td></tr>";
    }).join("") || '<tr><td colspan="3" style="color:var(--txt3)">No learners match.</td></tr>';
    box.querySelectorAll("input[data-gcm]").forEach(cb => cb.addEventListener("change", async () => {
      const row = rows.find(r => r.k === cb.dataset.gcm); cb.disabled = true;
      try { await setSaid(row, cb.checked); draw(); if (window.showToast) showToast(cb.checked ? "Saved: said yes" : "Saved: withdrawn", "success"); }
      catch (e) { cb.checked = !cb.checked; cb.disabled = false; if (window.showToast) showToast("Couldn't save: " + (e.message || e), "error"); }
    }));
  }

  async function open() {
    let m = document.getElementById("gcmModal");
    if (!m) {
      m = document.createElement("div"); m.id = "gcmModal";
      m.style.cssText = "position:fixed;inset:0;z-index:10050;background:rgba(0,0,0,.65);display:flex;align-items:flex-start;justify-content:center;padding:4vh 12px;overflow:auto";
      m.innerHTML = '<div style="background:var(--bg2,#14161a);color:var(--txt,#eee);border:1px solid var(--bdr,#333);border-radius:14px;max-width:860px;width:100%;padding:20px 22px">' +
        '<div style="display:flex;justify-content:space-between;gap:10px;align-items:center"><h4 style="font-family:Oswald,sans-serif;margin:0">Customer list for Google</h4><button class="btn-s" id="gcmClose">Close</button></div>' +
        '<p style="font-size:.86rem;margin:10px 0">Only learners who said yes go in the file: they ticked the optional box on the booking form, or said yes on WhatsApp and you ticked <b>said yes</b> below. Optional: <b>Ask on WhatsApp</b> only opens WhatsApp with the question typed in for you. Nothing is sent unless you press send yourself, and nothing is ever sent automatically.</p>' +
        '<div id="gcmCount" style="font-size:.86rem;margin-bottom:8px">Loading…</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px"><input id="gcmFind" class="form-control form-control-sm" style="max-width:260px" placeholder="Find a name or number"><button class="btn-s" id="gcmDl" disabled>Download customer list</button></div>' +
        '<div style="max-height:52vh;overflow:auto;border:1px solid var(--bdr,#333);border-radius:10px"><table class="table table-sm" style="margin:0;color:inherit"><tbody id="gcmBody"></tbody></table></div>' +
        '<details style="margin-top:12px;font-size:.84rem"><summary><b>How to use it in Google Ads</b></summary><ol style="margin-top:8px">' +
        '<li>Google Ads › <b>Tools › Shared library › Audience manager › + › Customer list</b>.</li>' +
        '<li>Choose <b>Upload Emails, Phones and/or Mailing Addresses</b>, upload the file, tick that the data was collected and shared in line with Google\'s policies (it was: only people who said yes).</li>' +
        '<li>Name it <b>DriveSQ learners (said yes)</b>. Membership: 540 days.</li>' +
        '<li>In each Performance Max asset group: <b>Audience signal › add DriveSQ learners (said yes)</b>.</li>' +
        '<li>Download and upload a fresh file every month, so anyone who withdrew is removed.</li></ol></details></div>';
      document.body.appendChild(m);
      m.addEventListener("click", e => { if (e.target === m) m.remove(); });
      m.querySelector("#gcmClose").onclick = () => m.remove();
      m.querySelector("#gcmFind").oninput = e => { filter = e.target.value; draw(); };
      m.querySelector("#gcmDl").onclick = () => {
        const b = new Blob([csv(rows)], { type: "text/csv" }), a = document.createElement("a");
        a.href = URL.createObjectURL(b); a.download = "drivesq-customer-list-" + new Date().toISOString().slice(0, 10) + ".csv"; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      };
    }
    try { rows = await build(); draw(); }
    catch (e) { document.getElementById("gcmCount").textContent = "Couldn't load: " + (e.message || e); }
  }

  window.DSQCustomers = { build, csv, adminSaid, askText, e164, MK_YES, MK_NO };
  window.openGoogleCustomerList = open;
})();
