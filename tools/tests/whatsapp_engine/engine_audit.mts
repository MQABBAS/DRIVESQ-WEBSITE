import "/tmp/claude-0/watest/fn2.ts";
const h = globalThis.__h, mk = (body) => new Request("https://f/whatsapp", { method: "POST", headers: { "x-admin-key": "adm" }, body: JSON.stringify(body) });
const call = async (b) => (await (await h(mk(b))).json());
const sigf = async (b) => { const k = await crypto.subtle.importKey("raw", new TextEncoder().encode("sec"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]); return "sha256=" + Array.from(new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(b)))).map((x) => x.toString(16).padStart(2, "0")).join(""); };
const hook = async (payload, text) => { const body = JSON.stringify({ entry: [{ changes: [{ value: { ...(payload.name ? { contacts: [{ wa_id: payload.from, profile: { name: payload.name } }] } : {}), messages: [{ id: "in" + Math.random(), from: payload.from, ...(payload.ctx ? { context: { id: payload.ctx } } : {}), type: payload.p ? "button" : "text", ...(payload.p ? { button: { payload: payload.p, text: "x" } } : { text: { body: text } }) }] } }] }] }); return h(new Request("https://f/whatsapp", { method: "POST", headers: { "x-hub-signature-256": await sigf(body) }, body })); };
const I = (id, name, area, phone, extra = {}) => ({ id, full_name: name, status: "approved", area, phone, car_type: "Both", instructor_model: "referral", coverage_postcodes: area.split(" ")[0], ...extra });
DB.instructors = [I("i1", "Dawood Khan", "M13 0PG", "07700900001"), I("i2", "Sara Female", "M20 0AA", "07700900002"), I("i3", "Mo Sale", "M33 0AA", "07700900003", { instructor_model: "franchise" }), I("i4", "Far Frank", "BL1 0AA", "07700900004")];
DB.growth_settings = [{ key: "instructor_traits", value: { i2: { female: true } } }, { key: "auto_assign_cfg", value: { enabled: true, sendTerms: true, directMiles: 0, franchiseMin: 0, replyMinutes: 60, anytime: false, fairnessMiles: 0, since: new Date(Date.now() - 2 * 864e5).toISOString(), adminPhone: "07700900999", mode: "assign", hours: [0, 24], autoMiles: 5, autoAssignAfterMinutes: 0 } }];
const now = Date.now(), ph = () => "07700" + String(900000 + globalThis.SEQ++).slice(-6);
const W = (name, pc, notes = "", extra = {}) => ({ id: "w" + (globalThis.SEQ++), student_name: name, student_phone: ph(), postcode: pc, lesson_type: "Manual", status: "waiting", created_at: new Date(now - 3600e3).toISOString(), notes: "[WEB] Email: x@x.com\n" + notes, ...extra });
const ok = (c, m) => console.log((c ? "PASS " : "FAIL ") + m);
const sent = (name) => (DB.wa_log || []).filter((l) => l.template === name && l.status === "sent");

// ===== extra fakes for these tests: Meta errors per phone number, a network that throws, a postcode service that is down =====
const baseFetch = globalThis.fetch;
globalThis.fetch = async (url, opts) => {
  const u = String(url);
  if (u.includes("postcodes.io") && globalThis.GEO_DOWN) return { ok: false, status: 503, json: async () => ({}) };
  if (/\/messages$/.test(u) && opts && opts.body) {
    const b = JSON.parse(opts.body);
    if (globalThis.THROW_SEND) throw new Error("network down");
    const code = (globalThis.FAIL_TO || {})[b.to]; if (code) return { ok: false, status: 400, json: async () => ({ error: { code, message: "simulated Meta error " + code } }) };
  }
  return baseFetch(url, opts);
};
const status = async (id, st, errs) => { const body = JSON.stringify({ entry: [{ changes: [{ value: { statuses: [{ id, status: st, ...(errs ? { errors: errs } : {}) }] } }] }] }); return h(new Request("https://f/whatsapp", { method: "POST", headers: { "x-hub-signature-256": await sigf(body) }, body })); };
const TABLES = ["referrals", "auto_assign_jobs", "wa_log", "waiting_list", "admin_attention", "admin_activity_log", "student_followups", "student_profiles", "student_accounts", "student_requests", "admin_messages", "lessons", "student_progress", "student_messages"];
const cfgRow = () => DB.growth_settings.find((x) => x.key === "auto_assign_cfg");
const reset = (patch = {}) => {
  TABLES.forEach((t) => { DB[t] = []; }); CALLS.length = 0; globalThis.FAIL_TO = {}; globalThis.THROW_SEND = false; globalThis.GEO_DOWN = false; globalThis.FAIL_TEMPLATES = new Set(); globalThis.FAIL_DELETE = new Set();
  cfgRow().value = { enabled: true, sendTerms: false, directMiles: 0, franchiseMin: 0, replyMinutes: 60, anytime: false, fairnessMiles: 0, since: new Date(Date.now() - 2 * 864e5).toISOString(), mode: "assign", hours: [0, 24], autoMiles: 0, autoAssignAfterMinutes: 0, dailyLimit: 0, weeklyLimit: 0, unpaidLimit: 0, ...patch };
  DB.growth_settings.find((x) => x.key === "instructor_traits").value = { i2: { female: true } };
};
const setTraits = (o) => { DB.growth_settings.find((x) => x.key === "instructor_traits").value = { i2: { female: true }, ...o }; };
const jobOf = (w) => DB.auto_assign_jobs.find((j) => j.waiting_id === String(w.id));
const offersTo = () => DB.wa_log.filter((l) => l.template === "dsq_student_offer");
const texts = () => CALLS.filter((c) => c.wa && c.wa.type === "text").map((c) => c.wa.text.body);
const attn = (re) => DB.admin_attention.filter((a) => re.test(a.title + " " + (a.detail || "")));
const run = () => call({ action: "auto_assign", cron: true });
const I1 = "447700900001", ago = (min) => new Date(Date.now() - min * 60000).toISOString();


// ================= audit 2026-12: regression tests for the problems found =================
console.log("== A1. No reply after 35 min -> assigned anyway: the instructor must get the message WITH Accept / Can't take, never 'thanks for accepting' ==");
reset({ autoAssignAfterMinutes: 35 }); DB.waiting_list = [W("Silent Sam", "M13 9AA")]; await run();
{ const j = jobOf(DB.waiting_list[0]); ok(j && j.state === "pending_accept" && j.instructor_id === "i1", "offered to Dawood first"); j.expires_at = ago(36); await run();
  ok(j.state === "assigned", "36 min, no reply, covers M13: assigned");
  const det = DB.wa_log.filter((l) => l.template === "dsq_student_details" && l.student_name === "Silent Sam"), nw = DB.wa_log.filter((l) => l.template === "dsq_new_student" && l.student_name === "Silent Sam");
  ok(det.length === 0, "NOT sent the 'thanks for accepting!' details (they never accepted)");
  ok(nw.length === 1, "sent the new-student message that has Accept / Can't take buttons");
  const f = (DB.student_followups || []).find((x) => x.student_name === "Silent Sam" || String(x.referral_id) === String((DB.referrals[0] || {}).id));
  ok(!f || f.state === "waiting_accept", "follow-up waits for the instructor to accept (" + (f && f.state) + ")"); }

console.log("== A2. A tapped Accept still gets the 'thanks for accepting' details (unchanged) ==");
reset(); DB.waiting_list = [W("Keen Kim", "M13 9AA")]; await run();
{ const j = jobOf(DB.waiting_list[0]); await hook({ from: I1, p: "OFFER_ACCEPT:" + j.id }); ok(j.state === "assigned" && DB.wa_log.some((l) => l.template === "dsq_student_details" && l.student_name === "Keen Kim"), "accepted -> details without a second Accept"); }

console.log("== B1. Admin assigns a booking BY HAND while a run is working on it: the engine must not give the student to a second instructor ==");
reset({ directMiles: 6 }); setTraits({ i1: { sendMode: "direct" } });
DB.waiting_list = [W("Race Rita", "M13 9AA")];
{ const f0 = globalThis.fetch; let fired = false;
  globalThis.fetch = async (u, o) => { if (!fired && String(u).includes("osrm")) { fired = true; const w = DB.waiting_list[0]; w.status = "assigned"; w.assigned_instructor_id = "i3"; DB.referrals.push({ id: "manual1", instructor_id: "i3", student_name: "Race Rita", student_phone: w.student_phone, created_at: new Date().toISOString(), is_cancelled: false, is_credit: false }); } return f0(u, o); };
  await run(); globalThis.fetch = f0;
  const w = DB.waiting_list[0], auto = DB.referrals.filter((r) => r.id !== "manual1");
  ok(auto.length === 0, "no second referral was created (" + auto.length + ")");
  ok(w.status === "assigned" && String(w.assigned_instructor_id) === "i3", "the admin's choice (Mo) is kept, not overwritten (" + w.assigned_instructor_id + ")");
  ok(!DB.wa_log.some((l) => /dsq_new_student|dsq_student_details|dsq_student_offer/.test(l.template) && l.student_name === "Race Rita"), "Dawood was never messaged about her");
  const j = jobOf(w); ok(j && j.state === "closed", "the job is closed (" + (j && j.state) + ")"); }

console.log("== B2. Hand-assigned between the offer and the Accept tap: still told 'already dealt with' (unchanged) ==");
reset(); DB.waiting_list = [W("Tap Tom", "M13 9AA")]; await run();
{ const j = jobOf(DB.waiting_list[0]); DB.waiting_list[0].status = "assigned"; await hook({ from: I1, p: "OFFER_ACCEPT:" + j.id }); ok(DB.referrals.length === 0 && j.state === "closed", "no referral, job closed"); }

console.log("== C1. Road distances: if the road service answers for some instructors but not others, everyone is compared on the SAME estimate ==");
reset();
{ const f0 = globalThis.fetch; globalThis.fetch = async (u, o) => { const s = String(u); if (s.includes("osrm")) { if (s.includes("-2.23,53.41")) return { ok: true, status: 200, json: async () => ({ routes: [{ distance: 1609.34 * 9.9 }] }) }; throw new Error("busy"); } return f0(u, o); };
  const r = await call({ action: "simulate", postcode: "M13 9AA" }); globalThis.fetch = f0;
  const sara = (r.list || []).find((x) => x.name === "Sara Female");
  ok(sara && sara.dist < 9, "Sara is NOT given a measured 9.9 road miles while the others are estimated (" + (sara && sara.dist) + ")"); }

console.log("== R. Franchise instructors still owed their minimum TAKE TURNS (fewest given this week first, nearest breaks a tie) ==");
const fr = (ids) => { DB.instructors.forEach((i) => { i.instructor_model = ids.includes(i.id) ? "franchise" : "referral"; }); };
const seq = async (n, patch = {}, perRun = 1) => { reset({ franchiseMin: 3, directMiles: 6, ...patch }); fr(["i1", "i2"]); const out = []; for (let k = 1; k <= n; k += perRun) { for (let q = 0; q < perRun; q++) DB.waiting_list.push(W("Turn " + (k + q), "M13 9AA")); await run(); } for (const w of DB.waiting_list) { const r = DB.referrals.find((x) => x.student_name === w.student_name); out.push(r ? r.instructor_id : "-"); } return out; };
{ const o = await seq(6); ok(o.join() === "i1,i2,i1,i2,i1,i2", "one at a time: Dawood, Sara, Dawood, Sara... (" + o.join() + ")"); }
{ const o = await seq(4, {}, 2); ok(o.join() === "i1,i2,i1,i2", "two arriving in the same run go to two DIFFERENT instructors (" + o.join() + ")"); }
{ const o = await seq(3, { rotateOwed: false }); ok(o.join() === "i1,i1,i1", "Take turns OFF: the nearest owed instructor every time, as before (" + o.join() + ")"); }
{ reset({ franchiseMin: 3, directMiles: 6, confirmMiles: 2 }); fr(["i1", "i2"]); for (let k = 1; k <= 2; k++) { DB.waiting_list.push(W("Close " + k, "M13 9AA")); await run(); }
  ok(DB.referrals.every((r) => r.instructor_id === "i1"), "the distance limit still wins: Sara (3.8 mi) is over a 2 mile limit, so never takes a turn"); }
{ reset({ franchiseMin: 3, directMiles: 0 }); fr(["i1", "i2"]); DB.waiting_list.push(W("Offer A", "M13 9AA")); await run(); DB.waiting_list.push(W("Offer B", "M13 9AA")); await run();
  const a = jobOf(DB.waiting_list[0]), b = jobOf(DB.waiting_list[1]); ok(a.instructor_id === "i1" && b.instructor_id === "i2", "an offer still waiting for a reply counts as their turn (" + a.instructor_id + ", " + b.instructor_id + ")"); }
{ reset({ franchiseMin: 3, directMiles: 6 }); fr(["i2"]); for (let k = 1; k <= 2; k++) { DB.waiting_list.push(W("Ref " + k, "M13 9AA")); await run(); }
  ok(DB.referrals.every((r) => r.instructor_id === "i2"), "a referral instructor never takes a franchise turn: owed franchise Sara gets both (" + DB.referrals.map((r) => r.instructor_id).join() + ")"); }
