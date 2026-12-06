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

console.log("== D1. A 'failed' receipt from Meta (payment problem 131042) for an OFFER: attention once, job to attention, nobody else asked ==");
reset(); DB.waiting_list = [W("Pay Pat", "M13 9AA")]; await run();
let wP = DB.waiting_list[0], jP = jobOf(wP); ok(jP && jP.state === "pending_accept" && jP.instructor_id === "i1" && offersTo().length === 1, "offered to the closest instructor (Dawood)");
const rowP = offersTo()[0]; await status(rowP.wa_message_id, "failed", [{ code: 131042, title: "Business eligibility payment issue" }]);
ok(rowP.status === "failed" && /payment/i.test(rowP.error || ""), "wa_log row marked failed with Meta's reason");
ok(jP.state === "attention" && /not delivered/.test(jP.note || "") && offersTo().length === 1, "global error: job set to attention and NO other instructor was asked (" + jP.state + ")");
ok(attn(/could not be delivered to Dawood/).length === 1, "attention raised: 'WhatsApp could not be delivered to Dawood Khan'");
const nA = DB.admin_attention.length, nL = DB.admin_activity_log.length; await status(rowP.wa_message_id, "failed", [{ code: 131042, title: "again" }]); await status(rowP.wa_message_id, "failed", [{ code: 131042, title: "again" }]);
ok(DB.admin_attention.length === nA && DB.admin_activity_log.length === nL && offersTo().length === 1, "a repeated receipt does nothing a second time (idempotent)");

console.log("== D2. 'failed' receipt for ONE person (131026 not on WhatsApp): move to the next instructor ==");
reset(); DB.waiting_list = [W("Gone Gus", "M13 9AA")]; await run(); let wG = DB.waiting_list[0], jG = jobOf(wG);
const rowG = offersTo()[0]; await status(rowG.wa_message_id, "failed", [{ code: 131026, title: "Message undeliverable" }]);
ok(jG.state === "pending_accept" && jG.instructor_id !== "i1" && (jG.tried || []).includes("i1") && offersTo().length === 2, "next instructor now has the offer (" + jG.instructor_id + "), Dawood is in 'tried'");
ok(attn(/could not be delivered to Dawood/).length === 1, "admin told once about Dawood's number");
await status(rowG.wa_message_id, "failed", [{ code: 131026, title: "Message undeliverable" }]); ok(offersTo().length === 2 && jG.instructor_id !== "i1", "repeat receipt: no third offer");
ok(/did not arrive on WhatsApp/.test(DB.waiting_list[0].notes), "waiting-list note says the offer did not arrive");
console.log("== D3. A failed receipt for an ordinary message (assignment details): attention only, the job is untouched ==");
reset({ autoMiles: 5 }); DB.waiting_list = [W("Detail Dee", "M13 9AA")]; await run(); const rowD = DB.wa_log.find((l) => l.template === "dsq_new_student"), jD = jobOf(DB.waiting_list[0]);
await status(rowD.wa_message_id, "failed", [{ code: 131042, title: "payment" }]); ok(jD.state === "assigned" && attn(/could not be delivered to Dawood/).length === 1, "attention raised, assigned job left alone");

console.log("== D4. Offer fails straight away: a problem with THIS person -> next instructor; a WhatsApp-wide problem -> attention, no looping ==");
reset(); globalThis.FAIL_TO = { "447700900001": 131026 }; DB.waiting_list = [W("Sync Sam", "M13 9AA")]; await run(); let jS = jobOf(DB.waiting_list[0]);
ok(jS.state === "pending_accept" && jS.instructor_id !== "i1" && (jS.tried || []).includes("i1") && sent("dsq_student_offer").length === 1, "recipient error: Dawood marked tried, next instructor offered (" + jS.instructor_id + ")");
reset(); globalThis.FAIL_TEMPLATES = new Set(["dsq_student_offer"]); DB.waiting_list = [W("Tpl Tom", "M13 9AA")]; await run(); jS = jobOf(DB.waiting_list[0]);
ok(jS.state === "attention" && offersTo().length === 1 && attn(/Could not message Dawood/).length === 1, "template missing: job attention, only ONE attempt, one alert");
reset(); globalThis.THROW_SEND = true; DB.waiting_list = [W("Net Nat", "M13 9AA")]; let thrown = ""; try { await run(); } catch (e) { thrown = String(e); }
jS = jobOf(DB.waiting_list[0]); ok(!thrown && jS && jS.state === "attention" && /network down/.test(jS.note || ""), "a network failure does not throw: job attention with the reason (" + (jS && jS.note) + ")");
reset(); DB.waiting_list = [W("Order Ola", "M13 9AA")]; await run(); jS = jobOf(DB.waiting_list[0]);
ok(jS.state === "pending_accept" && DB.auto_assign_jobs.length === 1, "(normal offer still works; pending_accept only after the send)");

console.log("== E. The 35-minute 'no reply -> assign anyway' rule ==");
const offered35 = async (traits) => { reset({ autoAssignAfterMinutes: 35 }); DB.waiting_list = [W("Thirty Thea", "M13 9AA")]; await run(); if (traits) setTraits(traits); const j = jobOf(DB.waiting_list[0]); j.expires_at = ago(36); return j; };
let j35 = await offered35(); DB.wa_log.find((l) => l.template === "dsq_student_offer").status = "failed"; await run();
ok(j35.state === "pending_accept" && DB.referrals.length === 0, "offer message failed -> NOT assigned 'because they did not reply'");
j35 = await offered35({ i1: { noAuto: true } }); await run();
ok(!DB.referrals.some((r) => r.instructor_id === "i1") && j35.instructor_id !== "i1", "instructor now ignored (noAuto) -> not assigned, the offer moves on (" + j35.instructor_id + ")");
j35 = await offered35({ i1: { pausedUntil: "2099-01-01" } }); await run();
ok(DB.referrals.length === 0 && j35.state === "pending_accept" && j35.instructor_id === "i1", "instructor now paused -> not assigned, job left for the normal move-on");
j35 = await offered35(); DB.instructors.find((i) => i.id === "i1").status = "pending"; await run(); DB.instructors.find((i) => i.id === "i1").status = "approved";
ok(!DB.referrals.some((r) => r.instructor_id === "i1"), "instructor no longer approved -> not assigned");
j35 = await offered35(); await run(); const r35 = DB.referrals[0];
ok(j35.state === "assigned" && r35 && /no reply after 35 minutes/.test(r35.admin_notes), "normal case still assigns after 35 min");
ok(!/ accepted/.test(DB.waiting_list[0].notes) && /assigned after no reply/.test(DB.waiting_list[0].notes) && /^assigned after no reply/.test(j35.note) && !/after Dawood Khan agreed/.test(r35.admin_notes), "wording never claims the instructor 'accepted'");
ok(/AUTO-IDS/.test(r35.admin_notes), "the 🔧 AUTO-IDS line is on the referral");

console.log("== F. Decline after a MANUAL assignment cleans up (auto-assign on, then off) ==");
for (const on of [true, false]) {
  reset(); cfgRow().value.enabled = on; const phn = "07700911111", t0 = new Date().toISOString();
  DB.referrals = [{ id: "mref1", instructor_id: "i1", student_name: "Manual Mo", student_phone: phn, amount: 0, is_paid: false, is_cancelled: false, created_at: t0, admin_notes: "", flag_color: null }];
  DB.student_profiles = [{ id: "sp1", instructor_id: "i1", name: "Manual Mo", phone: phn, created_at: t0 }, { id: "sp_other", instructor_id: "i1", name: "Other Person", phone: "07700922222", created_at: t0 }, { id: "sp_old", instructor_id: "i1", name: "Manual Mo", phone: phn, created_at: ago(30 * 1440) }, { id: "sp_i2", instructor_id: "i2", name: "Manual Mo", phone: phn, created_at: t0 }];
  DB.student_accounts = [{ id: "sa1", instructor_id: "i1", full_name: "Manual Mo", phone: phn, created_at: t0 }]; DB.student_requests = [{ id: "sq1", instructor_id: "i1", student_name: "Manual Mo", student_phone: phn, created_at: t0 }];
  DB.admin_messages = [{ id: "am1", instructor_id: "i1", subject: "👤 New Student Assigned: Manual Mo", dismissed: false, created_at: t0 }]; DB.student_followups = [{ id: "f1", referral_id: "mref1", state: "waiting_accept" }];
  DB.waiting_list = [W("Manual Mo", "M13 9AA", "Assigned by admin", { student_phone: phn, status: "assigned", assigned_instructor_id: "i1" })];
  await hook({ from: I1, p: "DECLINE:mref1" }); const L = on ? "auto-assign ON" : "auto-assign OFF";
  ok(DB.referrals[0].is_cancelled === true, L + ": referral cancelled");
  ok(!DB.student_profiles.some((x) => x.id === "sp1") && DB.student_profiles.some((x) => x.id === "sp_other") && DB.student_profiles.some((x) => x.id === "sp_old") && DB.student_profiles.some((x) => x.id === "sp_i2"), L + ": only the right roster row removed (not another student, an older row, or another instructor's)");
  ok(DB.student_accounts.length === 0 && DB.student_requests.length === 0, L + ": account and request removed");
  ok(DB.admin_messages[0].dismissed === true && DB.student_followups[0].state === "closed", L + ": 'New Student Assigned' message dismissed, follow-up closed");
  ok(DB.waiting_list[0].status === "waiting" && attn(/can't take Manual Mo: reassign/).length === 1 && offersTo().length === 0, L + ": back on the waiting list + admin asked to reassign (manual: no automatic offer)");
  const t1 = texts().length; await hook({ from: I1, p: "DECLINE:mref1" }); ok(texts().length === t1 + 1 && /already been dealt with/.test(texts().pop()) && DB.admin_attention.length === 1, L + ": a second tap only gets 'already dealt with' (nothing done twice)");
}
console.log("== G. Decline after AUTO-assign: removed by id, next instructor, student told only if welcomed ==");
reset({ autoMiles: 5 }); { const w = W("Auto Ava", "M13 9AA"); DB.waiting_list = [w];
  DB.student_profiles.push({ id: "decoyp", instructor_id: "i1", name: "Auto Ava", phone: w.student_phone, created_at: ago(30 * 1440) }); DB.student_accounts.push({ id: "decoya", instructor_id: "i1", full_name: "Auto Ava", phone: w.student_phone, created_at: ago(30 * 1440) });
  await run(); const ref = DB.referrals.find((r) => r.student_name === "Auto Ava"), ids = JSON.parse((ref.admin_notes.match(/🔧 AUTO-IDS (\{.*\})/) || [])[1] || "{}"), job = jobOf(w);
  ok(ref && job.state === "assigned" && job.referral_id === String(ref.id) && ids.p && ids.q && ids.m && !ids.a, "ids recorded: profile, request, message (no account id: one already existed)");
  const profRows = DB.student_profiles.filter((x) => x.name === "Auto Ava").length; await hook({ from: I1, p: "DECLINE:" + ref.id });
  ok(ref.is_cancelled && !DB.student_profiles.some((x) => x.id === ids.p) && DB.student_profiles.some((x) => x.id === "decoyp") && profRows === 2, "the profile made at assignment is gone, the older same-name profile stays");
  ok(DB.student_accounts.some((x) => x.id === "decoya") && !DB.student_requests.some((x) => x.id === ids.q) && DB.admin_messages.find((m) => m.id === ids.m).dismissed === true, "pre-existing account kept; request removed; in-app message dismissed");
  ok(sent("dsq_student_reassign").length === 1, "student told another instructor will be in touch (they had been told who their instructor was)");
  ok(job.instructor_id !== "i1" && (job.tried || []).includes("i1") && ["assigned", "pending_accept"].includes(job.state) && DB.referrals.some((r) => r.student_name === "Auto Ava" && r.instructor_id !== "i1" && !r.is_cancelled), "next instructor now has the student (" + job.instructor_id + ", " + job.state + ")");
  ok(DB.waiting_list[0].status === "assigned" && /declined/.test(DB.waiting_list[0].notes), "waiting list updated and notes the decline");
}
reset({ autoMiles: 5 }); { const w = W("Welcomed Wen", "M13 9AA"); DB.waiting_list = [w]; await run(); const ref = DB.referrals.find((r) => r.student_name === "Welcomed Wen");
  await hook({ from: I1, p: "ACCEPT:" + ref.id }); ok(/Student welcomed/.test(DB.referrals.find((r) => r.id === ref.id).admin_notes) && sent("dsq_student_welcome_2").length === 1, "instructor accepted: student welcomed");
  await hook({ from: I1, p: "DECLINE:" + ref.id }); ok(DB.referrals.find((r) => r.id === ref.id).is_cancelled && sent("dsq_student_reassign").length === 1, "they then change their mind: the (welcomed) student IS told they are being reassigned");
}
console.log("== H. Safety: paid / booked / has lessons / old referral -> nothing is deleted, admin told ==");
for (const [what, tweak] of [["paid", (ref) => { ref.is_paid = true; }], ["booked", (ref) => { ref.flag_color = "green"; ref.reply_status = "booked"; ref.admin_notes += "\n" + today0() + " · ✅ Booked — confirmed by admin"; }], ["has lessons", () => { DB.lessons.push({ id: "l1", instructor_id: "i1", student_name: "Safe Sue", student_phone: DB.waiting_list[0].student_phone }); }], ["has messages", (ref) => { DB.student_messages.push({ id: "m1", instructor_id: "i1", student_account_id: DB.student_accounts[0].id }); }], ["old referral", (ref) => { ref.created_at = ago(20 * 1440); }]]) {
  reset({ autoMiles: 5 }); DB.waiting_list = [W("Safe Sue", "M13 9AA")]; await run(); const ref = DB.referrals[0]; tweak(ref); const before = { p: DB.student_profiles.length, a: DB.student_accounts.length, q: DB.student_requests.length };
  await hook({ from: I1, p: "DECLINE:" + ref.id });
  ok(!ref.is_cancelled && DB.student_profiles.length === before.p && DB.student_accounts.length === before.a && DB.student_requests.length === before.q && DB.waiting_list[0].status === "assigned" && attn(/Sue/).some((a) => a.kind === "declined_after"), what + ": nothing deleted, not cancelled, not reassigned, admin told");
}
function today0() { return new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/London" }); }
console.log("== I. Decline of an OFFER: note + trail; 'already assigned' route; replies instead of silence ==");
reset(); DB.waiting_list = [W("Offer Olly", "M13 9AA")]; await run(); { const j = jobOf(DB.waiting_list[0]); await hook({ from: I1, p: "OFFER_DECLINE:" + j.id });
  ok(/Dawood Khan declined the offer/.test(DB.waiting_list[0].notes) && DB.admin_activity_log.some((x) => x.action === "declined" && /Dawood/.test(x.summary)), "decline writes a waiting-list note and an activity-log entry");
  const tr = (j.tried || []).length, of = offersTo().length; await hook({ from: I1, p: "OFFER_DECLINE:" + j.id }); ok((j.tried || []).length === tr && offersTo().length === of && /already been dealt with/.test(texts().pop()), "a repeated decline tap: nothing happens twice, and the instructor gets a reply");
  await hook({ from: I1, p: "OFFER_ACCEPT:no-such-job" }); ok(/already been dealt with/.test(texts().pop()), "unknown job -> reply, not silence");
}
reset({ autoAssignAfterMinutes: 35 }); DB.waiting_list = [W("Late Lena", "M13 9AA")]; await run(); { const j = jobOf(DB.waiting_list[0]); j.expires_at = ago(36); await run(); const ref = DB.referrals[0];
  ok(j.state === "assigned" && ref && ref.instructor_id === "i1", "setup: assigned after no reply");
  await hook({ from: "447700900002", p: "OFFER_DECLINE:" + j.id }); ok(!ref.is_cancelled && /already been dealt with/.test(texts().pop()), "a tap from a DIFFERENT instructor on the old offer is not acted on");
  await hook({ from: I1, p: "OFFER_DECLINE:" + j.id }); ok(ref.is_cancelled === true && !DB.student_profiles.some((x) => x.name === "Late Lena" && x.instructor_id === "i1") && j.instructor_id !== "i1", "the assigned instructor declining the old OFFER button goes through the same decline clean-up and reassigns");
}
reset(); DB.waiting_list = [W("Gone Gail", "M13 9AA")]; await run(); { const j = jobOf(DB.waiting_list[0]); DB.instructors.find((i) => i.id === "i1").status = "pending"; await hook({ from: I1, p: "OFFER_ACCEPT:" + j.id }); DB.instructors.find((i) => i.id === "i1").status = "approved"; ok(texts().length > 0 && /office will pick it up/.test(texts().pop()), "instructor no longer approved -> they get a reply, not silence"); }

console.log("== J. A postcode-lookup glitch keeps the job (and who was already asked) instead of deleting it ==");
reset(); globalThis.GEO_DOWN = true; DB.waiting_list = [W("Glitch Gina", "M22 0AA")]; { const r1 = await run(); const j = jobOf(DB.waiting_list[0]);
  ok(j && j.state === "retry" && DB.auto_assign_jobs.length === 1 && r1.results.some((x) => x.action === "retry"), "job kept in state 'retry' (not deleted)");
  j.tried = ["i1"]; j.attempt = 2; globalThis.GEO_DOWN = false; await run();
  ok(j.state === "pending_accept" && j.instructor_id !== "i1" && (j.tried || []).includes("i1") && j.attempt === 2, "next run retries it: the instructor who declined is NOT asked again (" + j.instructor_id + "), tried kept");
}
console.log("== K. assign() twice for the same booking creates nothing twice; instructor WhatsApp failing is visible ==");
reset({ autoAssignAfterMinutes: 35 }); DB.waiting_list = [W("Twice Tess", "M13 9AA")]; await run(); { const w = DB.waiting_list[0], j = jobOf(w); j.expires_at = ago(36); await run();
  const nR = DB.referrals.length, nP = DB.student_profiles.length, nA = DB.student_accounts.length, nQ = DB.student_requests.length, nM = DB.admin_messages.length, nW = DB.wa_log.filter((l) => /^dsq_(new_student|student_details)$/.test(l.template)).length;
  w.status = "waiting"; j.state = "pending_accept"; j.expires_at = ago(36); await run();   // pretend the first run died before it wrote its last two updates
  ok(nR === 1 && DB.referrals.length === 1 && DB.student_profiles.length === nP && DB.student_accounts.length === nA && DB.student_requests.length === nQ && DB.admin_messages.length === nM, "second run: still one referral, one roster row, one account, one request, one message");
  ok(DB.wa_log.filter((l) => /^dsq_(new_student|student_details)$/.test(l.template)).length === nW && j.state === "assigned", "the instructor was not messaged twice");
}
reset({ autoMiles: 5 }); globalThis.FAIL_TO = { "447700900001": 131042 }; DB.waiting_list = [W("Fail Fiona", "M13 9AA")]; await run(); { const j = jobOf(DB.waiting_list[0]);
  ok(DB.referrals.length === 1 && DB.admin_messages.length === 1 && /FAILED/.test(j.note || "") && /FAILED/.test(DB.waiting_list[0].notes) && attn(/WhatsApp to Dawood Khan did not send/).length === 1, "instructor WhatsApp fails: the in-app message exists, job note + waiting-list note say FAILED, attention raised");
}
console.log("== L. An instructor Meta will not deliver to (131049 healthy ecosystem) is skipped: the student goes to the next instructor ==");
reset({ autoMiles: 5 }); globalThis.FAIL_TO = { "447700900001": 131049 }; DB.waiting_list = [W("Eco Ella", "M13 9AA")]; await run(); globalThis.FAIL_TO = {}; { const j = jobOf(DB.waiting_list[0]), r1 = DB.referrals.find((r) => r.instructor_id === "i1");
  ok(r1 && r1.is_cancelled === true && !DB.student_profiles.some((x) => x.name === "Eco Ella" && x.instructor_id === "i1"), "sent straight away: the first instructor's referral is cancelled and the student is taken off their list");
  ok(j && j.instructor_id && j.instructor_id !== "i1" && (j.tried || []).includes("i1"), "the next instructor was asked / given the student (" + (j && j.instructor_id) + ")");
  ok(!DB.wa_log.some((l) => /student_welcome/.test(l.template) && l.instructor_id === "i1"), "the student was not welcomed with the instructor who was never told");
}
console.log("== M. The same refusal arriving later as a delivery receipt ==");
reset({ autoMiles: 5 }); DB.waiting_list = [W("Eco Evie", "M13 9AA")]; await run(); { const row = DB.wa_log.find((l) => /^dsq_(new_student|student_details)$/.test(l.template) && l.instructor_id === "i1");
  ok(!!row, "details were sent to the first instructor"); if (row) { await status(row.wa_message_id, "failed", [{ code: 131049, title: "This message was not delivered to maintain healthy ecosystem engagement." }]);
    const r1 = DB.referrals.find((r) => r.instructor_id === "i1" && r.student_name === "Eco Evie");
    ok(r1 && r1.is_cancelled === true, "receipt says Meta refused: the first referral is cancelled");
    ok(DB.auto_assign_jobs.some((j) => (j.tried || []).includes("i1")) || DB.referrals.some((r) => r.student_name === "Eco Evie" && r.instructor_id !== "i1" && !r.is_cancelled), "the student was moved on to another instructor"); }
}
const fails = 0; console.log("== done ==");
