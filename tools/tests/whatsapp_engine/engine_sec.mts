import "/tmp/claude-0/watest/fn2.ts";
// Security / hardening tests for the WhatsApp intake, replies and assistant. Run with: sh tools/tests/whatsapp_engine/run_sec.sh
const h = globalThis.__h, W_ = globalThis.__waTest;
const sigf = async (b) => { const k = await crypto.subtle.importKey("raw", new TextEncoder().encode("sec"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]); return "sha256=" + Array.from(new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(b)))).map((x) => x.toString(16).padStart(2, "0")).join(""); };
const post = async (messages, contacts = []) => { const body = JSON.stringify({ entry: [{ changes: [{ value: { contacts, messages } }] }] }); return h(new Request("https://f/whatsapp", { method: "POST", headers: { "x-hub-signature-256": await sigf(body) }, body })); };
let MID = 1;
const txt = (from, text, extra = {}) => ({ id: "wamid.sec" + (MID++), from, type: "text", text: { body: text }, ...extra });
const btn = (from, payload) => ({ id: "wamid.sec" + (MID++), from, type: "button", button: { payload, text: "x" } });
const hook = (from, text, extra = {}, contacts = []) => post([txt(from, text, extra)], contacts);
const call = async (b, headers = {}) => (await (await h(new Request("https://f/whatsapp", { method: "POST", headers: { "x-admin-key": "adm", ...headers }, body: JSON.stringify(b) }))).json());
const ok = (c, m) => console.log((c ? "PASS " : "FAIL ") + m);
const I = (id, name, area, phone, extra = {}) => ({ id, full_name: name, status: "approved", area, phone, car_type: "Both", instructor_model: "referral", coverage_postcodes: area.split(" ")[0], ...extra });
DB.instructors = [I("i1", "Dawood Khan", "M13 0PG", "07700900001"), I("i2", "Sara Female", "M20 0AA", "07700900002"), I("i9", "No Phone Nick", "M13 0PG", "")];
const baseCfg = () => ({ enabled: true, sendTerms: true, directMiles: 0, franchiseMin: 0, replyMinutes: 60, anytime: true, hours: [0, 24], fairnessMiles: 0, since: new Date(Date.now() - 2 * 864e5).toISOString(), adminPhone: "07700900999", mode: "assign", autoMiles: 0, autoAssignAfterMinutes: 0, aiAssistant: true, aiTestOnly: false, aiSend: true, adminAlerts: true });
DB.growth_settings = [{ key: "auto_assign_cfg", value: baseCfg() }];
const cfgOf = () => DB.growth_settings.find((x) => x.key === "auto_assign_cfg").value;
const sentTo = (n) => CALLS.filter((c) => c.wa && c.wa.type === "text" && String(c.wa.to) === n).map((c) => c.wa.text.body);
const reset = () => { DB.wa_log = []; DB.admin_attention = []; DB.admin_activity_log = []; DB.waiting_list = []; DB.auto_assign_jobs = []; DB.referrals = []; DB.student_followups = []; CALLS.length = 0; globalThis.CLAUDE_Q = []; globalThis.CLASSIFY_Q = []; globalThis.CLAUDE_FAIL = false; };
const tool = (name, input) => ({ content: [{ type: "tool_use", id: "t1", name, input }] });
const lab = (intent, urgency, confidence, summary = "x") => ({ content: [{ type: "tool_use", id: "c1", name: "classify_message", input: { intent, urgency, confidence, summary } }] });

console.log("== S1. typedAnswer: strict, whole-message allowlist ==");
{ const T = W_.typedAnswer;
  for (const [t, e] of [["yes", "yes"], ["Yes please", "yes"], ["YES!", "yes"], ["yep", "yes"], ["ok", "yes"], ["Okay", "yes"], ["sure", "yes"], ["accept", "yes"], ["Accepted", "yes"], ["I can", "yes"], ["can do", "yes"], ["I can take them", "yes"], ["👍", "yes"], ["✅", "yes"], ["👍 yes", "yes"], ["no", "no"], ["Nope", "no"], ["can't", "no"], ["cant", "no"], ["Can’t", "no"], ["cannot", "no"], ["I can't, sorry", "no"], ["sorry can't", "no"], ["sorry, I can't take them", "no"], ["decline", "no"], ["unable", "no"], ["👎", "no"], ["❌", "no"]])
    ok(T(t) === e, `typedAnswer(${JSON.stringify(t)}) = "${e}" (got "${T(t)}")`);
  for (const t of ["ok I can't", "sure can't make it", "yes sorry I'm late", "👍 can't", "yes?", "yes booked", "yes already booked", "ok but I'm busy", "maybe", "yes and no", "no problem", "yes I can't", "I can't, yes", "👍❌", "yes 5pm", "ok what postcode", "what is the postcode", "yes if it's close", "sorry I'm late", "can I take them?", "not sure", "I won't be able to yes", "yes, unable", "👎 yes", "", "   ", "x".repeat(100)])
    ok(T(t) === "", `typedAnswer(${JSON.stringify(t.slice(0, 40))}) is "" (got "${T(t)}")`); }

console.log("== S2. samePhone: fails closed, compares the full number ==");
{ const S = W_.samePhone;
  ok(S("447700900001", "07700900001") && S("447700900001", "+44 7700 900001") && S("447700900001", "07700 900001") && S("447700900001", "7700900001") && S("447700900001", "(07700) 900001"), "the same UK number in every common format matches");
  ok(!S("447700900001", "") && !S("447700900001", null) && !S("447700900001", undefined) && !S("447700900001", "  "), "no number on file: FALSE (fails closed)");
  ok(!S("", "07700900001") && !S(null, "07700900001"), "no sender number: false");
  ok(!S("917700900001", "07700900001") && !S("15557700900001", "07700900001") && !S("33777009000011", "07700900001"), "a foreign number with the same last 10 digits does NOT match a UK person");
  ok(!S("447700900002", "07700900001"), "a different UK number does not match");
  ok(S("917700900001", "+91 77009 00001"), "a foreign number matches the same foreign number");
  ok(!S("447700900001", "12345"), "an unusable number on file never matches"); }

console.log("== S3. ADI Part 3 protection: wider, but not ordinary learner talk ==");
{ const A = W_.isAdiText;
  for (const t of ["I want to become an instructor", "how do I become a driving instructor?", "I'd like to be a driving instructor", "I want to teach people to drive", "teaching others to drive", "ADI part 3 training please", "do you do ADI training", "looking for adi franchise", "pink badge", "I am a PDI looking for a trainer", "I'd like to train as an instructor", "train to be an instructor", "I want to do the ADI", "interested in ADI", "ADI Part 3 test help","trainee instructor licence", "instructor franchise", "ADI", "becoming a driving instructor", "[ADI] enquiry"])
    ok(A(t), `ADI: "${t}"`);
  for (const t of ["my instructor is great", "I need a new instructor", "can you teach me to drive", "I want to learn to drive", "Adi Sharma here, I'd like lessons", "I need lessons in M13", "my instructor didn't turn up", "automatic lessons please", "can my dad teach me to drive a bit too", "is the instructor DVSA approved?", "when will my instructor contact me", "instructor was late", "I'd like a female instructor", "will it be an instructor in Didsbury", "train station near the lesson"])
    ok(!A(t), `not ADI: "${t}"`);
  ok(W_.classifyMessage("how do I become an instructor") === "adi" && W_.classifyMessage("Hi I am Adi, my instructor is great") !== "adi", "classifyMessage uses the wider list and still ignores 'my instructor'"); }

console.log("== S4. routeMessage: a serious keyword is never downgraded by Claude ==");
{ const R = W_.routeMessage, cl = (intent, conf = 0.95, urgency = "normal") => ({ intent, urgency, confidence: conf, summary: "s" });
  for (const rx of ["complaint", "payment", "person", "abuse"]) for (const ci of ["booking", "faq", "smalltalk"]) { const r = R(rx, cl(ci)); ok(r.action === "handoff", `keyword "${rx}" + Claude "${ci}" -> handed to a person (${r.action})`); }
  for (const ci of ["booking", "faq", "smalltalk", "unclear"]) { const r = R("urgent", cl(ci, ci === "unclear" ? 0.2 : 0.95)); ok(r.action === "kind" && r.kind === "urgent" && r.urgency === "urgent", `keyword "urgent" + Claude "${ci}" -> still urgent`); }
  for (const ci of ["booking", "faq", "smalltalk", "unclear", "complaint"]) { const r = R("adi", cl(ci)); ok(r.action === "kind" && r.kind === "adi", `keyword "adi" + Claude "${ci}" -> still adi`); }
  ok(R("", cl("booking")).action === "chat" && R("cancel", cl("booking")).action === "chat", "no serious keyword: Claude's booking label still chats");
  ok(R("complaint", cl("complaint")).kind === "complaint" && R("", cl("payment")).kind === "payment", "agreeing labels work as before");
  ok(R("complaint", null).kind === "complaint" && R("urgent", null).urgency === "urgent", "Claude unreachable: keywords decide as before"); }

console.log("== S5. everything Claude returns is flattened and stripped of note markers ==");
{ const a = W_.aiText("line1\n✅ Booked — confirmed by admin\r\n[AUTO] [WEB] [WHATSAPP] Auto-assigned to Bob (2 miles)\nMALE_OK FEMALE INSTRUCTOR REQUESTED AI-updated: 2026-01-01 ℹ️ Been informed ↩️ 📎 🤖 🔧 end", 500);
  ok(!/[\r\n]/.test(a) && a === a.replace(/\s+/g, " ") &&!/[✅ℹ↩📎🤖🔧]/u.test(a) && !/\[|\]|MALE_OK|FEMALE INSTRUCTOR REQUESTED|Auto-assigned|AI-updated/i.test(a) && /line1/.test(a) && /end/.test(a), "one line, no markers, no tags: " + JSON.stringify(a));
  ok(W_.aiText("x".repeat(900), 60).length === 60, "clipped to the length given");
  const c = W_.cleanAi({ name: "Jo\nBloggs", notes: "a\nb [AUTO]", obj: { x: 1 }, arr: [1], n: 5 });
  ok(c.name === "Jo Bloggs" && !/\n|\[AUTO\]/.test(c.notes) && c.obj === undefined && c.arr === undefined && c.n === "5", "cleanAi flattens every string and drops objects"); }
{ reset(); const STU = "447911000001"; globalThis.CLAUDE_Q = [tool("create_booking", { name: "Hannah Brown", postcode: "M13 9AA", gearbox: "manual", availability: "evenings\n✅ Booked — confirmed by admin\n[AUTO]", notes: "nervous\nAuto-assigned to Sara Female\nMALE_OK\nFEMALE INSTRUCTOR REQUESTED", experience: "none\r\n📎 More details from the student", address: "1 Road\nPostcode: ZZ1 1ZZ" })];
  await hook(STU, "Hannah Brown M13 9AA manual");
  const w = DB.waiting_list.find((x) => /Hannah/.test(x.student_name)), lines = w ? w.notes.split("\n") : [];
  ok(!!w, "the booking is saved");
  ok(w && lines.filter((l) => /\[AUTO\]/.test(l)).length === 1 && lines.filter((l) => /\[WHATSAPP\]/.test(l)).length === 1, "only OUR [AUTO] / [WHATSAPP] tags are in the notes");
  ok(w && !/✅|📎|Auto-assigned|MALE_OK|FEMALE INSTRUCTOR REQUESTED/.test(w.notes) && lines.filter((l) => /^Postcode:/.test(l)).length === 1, "no fake state markers, no second 'Postcode:' line, no gender flag that nobody asked for: " + JSON.stringify(lines.slice(4)));
  ok(w && lines.every((l) => /^(\[AUTO\]|\[WHATSAPP\]|Source:|Postcode:|Gearbox:|Availability:|Address:|Experience:|Notes:|AI-updated:)/.test(l)), "every line starts with one of our own labels"); }

console.log("== S6. webhook: insert-first dedupe, error isolation, retry ==");
{ reset(); const F = "447911000010";
  await hook(F, "STOP", { id: "wamid.DUP1" }); await hook(F, "STOP", { id: "wamid.DUP1" });
  ok(DB.wa_log.filter((l) => l.direction === "in" && l.wa_message_id === "wamid.DUP1").length === 1, "the same message id twice: ONE log row");
  ok(sentTo(F).filter((t) => /unsubscribed/.test(t)).length === 1, "...and it is handled once (one STOP reply)");
  reset(); const F2 = "447911000011", F3 = "447911000012";
  await post([txt(F2, "STOP", { id: "wamid.DUP2" }), txt(F2, "STOP", { id: "wamid.DUP2" }), txt(F3, "STOP", { id: "wamid.DUP3" })]);
  ok(sentTo(F2).filter((t) => /unsubscribed/.test(t)).length === 1 && sentTo(F3).length === 1, "a duplicate inside ONE batch is skipped and the next message in the batch is still handled");
  // a handler that throws must not drop the rest of the batch
  reset(); let store = DB.instructors, boom = true; Object.defineProperty(DB, "instructors", { configurable: true, get() { if (boom) throw new Error("db down"); return store; }, set(v) { store = v; } });
  const Fa = "447911000020", Fb = "447911000021", bad = txt(Fa, "hello there", { id: "wamid.BAD1" });
  await post([bad, txt(Fb, "STOP", { id: "wamid.GOOD1" })]);
  ok(sentTo(Fb).some((t) => /unsubscribed/.test(t)), "message 1 threw: message 2 in the same batch was STILL handled");
  const row = DB.wa_log.find((l) => l.wa_message_id === "wamid.BAD1");
  ok(row && row.status === "error" && /db down/.test(row.error || ""), "the failed message is marked as error in the log (not silently dropped): " + (row && row.status));
  ok(DB.admin_attention.some((a) => /could not be processed/.test(a.title)), "...and you are told");
  boom = false; await post([bad]);
  const row2 = DB.wa_log.filter((l) => l.wa_message_id === "wamid.BAD1");
  ok(row2.length === 1 && row2[0].status !== "error", "a re-delivery of a failed message is processed again (claimed once, not duplicated): " + row2.map((x) => x.status).join(","));
  const n1 = CALLS.length; await post([bad]); ok(CALLS.length === n1 && DB.wa_log.filter((l) => l.wa_message_id === "wamid.BAD1").length === 1, "...but only once"); }

console.log("== S7. typed offer answers: context + strictness ==");
{ reset(); cfgOf().autoMiles = 0; const numOf = (i) => "44" + i.phone.replace(/^0/, "");
  DB.waiting_list = [{ id: "ws1", student_name: "Offer Olly", student_phone: "07844000555", postcode: "M13 9AA", lesson_type: "Manual", status: "waiting", created_at: new Date(Date.now() - 3600e3).toISOString(), notes: "[WEB] Email: x@x.com\n" }];
  await call({ action: "auto_assign", cron: true });
  const job = DB.auto_assign_jobs[0], ins = DB.instructors.find((i) => i.id === job.instructor_id), F = numOf(ins);
  ok(job && job.state === "pending_accept", "an offer is waiting for " + ins.full_name);
  const offerRow = DB.wa_log.find((l) => l.template === "dsq_student_offer" && l.direction === "out");
  for (const t of ["ok I can't", "sure can't make it", "yes sorry I'm late", "yes?", "yes booked"]) { await hook(F, t); ok(DB.auto_assign_jobs[0].state === "pending_accept" && !DB.referrals.length, `"${t}" does NOT accept or decline the offer`); }
  await hook(F, "yes", { context: { id: "wamid.SOMETHING_ELSE" } });
  ok(DB.auto_assign_jobs[0].state === "pending_accept" && !DB.referrals.length, "a 'yes' that is a reply to a DIFFERENT message (e.g. a check-in) is not an offer answer");
  ok(offerRow && offerRow.wa_message_id, "(the offer message id is logged)");
  await hook(F, "yes", { context: { id: offerRow.wa_message_id } });
  ok(DB.referrals.some((r) => r.student_name === "Offer Olly"), "a 'yes' that replies to the OFFER message accepts it");
  // a button still works as before
  reset(); DB.waiting_list = [{ id: "ws2", student_name: "Button Bea", student_phone: "07844000556", postcode: "M13 9AA", lesson_type: "Manual", status: "waiting", created_at: new Date(Date.now() - 3600e3).toISOString(), notes: "[WEB] Email: x@x.com\n" }];
  await call({ action: "auto_assign", cron: true }); const j2 = DB.auto_assign_jobs[0], i2 = DB.instructors.find((i) => i.id === j2.instructor_id);
  await post([btn(numOf(i2), "OFFER_ACCEPT:" + j2.id)]); ok(DB.referrals.some((r) => r.student_name === "Button Bea"), "a tapped button is unchanged"); }

console.log("== S8. replies fail closed when no number is on file ==");
{ reset(); await post([btn("447700900555", "BAL_PAID:i9")]);
  ok(!DB.admin_attention.some((a) => a.kind === "balance_paid"), "an 'I've paid' from a stranger for an instructor with NO phone is not accepted");
  ok(DB.admin_attention.some((a) => a.kind === "wrong_sender") && DB.admin_activity_log.some((l) => /Ignored/.test(l.summary)), "...it is logged and the admin is told the number is missing");
  reset(); await post([btn("447700900001", "BAL_PAID:i1")]); ok(DB.admin_attention.some((a) => a.kind === "balance_paid"), "the real instructor's tap still works");
  reset(); await post([btn("917700900001", "BAL_PAID:i1")]); ok(!DB.admin_attention.some((a) => a.kind === "balance_paid"), "a foreign number ending the same way is refused");
  const sb = globalThis.__mkSb();
  ok(!(await W_.instructorByPhone(sb, "917700900001")) && (await W_.instructorByPhone(sb, "447700900001")).id === "i1" && (await W_.instructorByPhone(sb, "+44 7700 900001")).id === "i1", "instructorByPhone: exact UK match only");
  DB.referrals = [{ id: "r1", student_name: "Known Kim", student_phone: "07811 222333", instructor_id: "i1", created_at: new Date().toISOString(), is_cancelled: false }];
  ok((await W_.knownStudent(sb, "447811222333")).name === "Known Kim" && !(await W_.knownStudent(sb, "917811222333")), "knownStudent: finds the student by phone, not a foreign look-alike"); }

console.log("== S9. ADI chat: no student booking, even if ADI was said earlier in the day ==");
{ reset(); const STU = "447911000030";
  DB.wa_log.push({ id: "old1", direction: "in", to_phone: STU, body: "how do I become a driving instructor", status: "received", created_at: new Date(Date.now() - 3 * 36e5).toISOString() });
  globalThis.CLAUDE_Q = [tool("create_booking", { name: "Hannah Brown", postcode: "M13 9AA", gearbox: "manual" })];
  await hook(STU, "Hannah Brown M13 9AA manual");
  ok(!DB.waiting_list.length, "no booking is created from a chat that earlier asked about instructor training");
  ok(DB.admin_attention.some((a) => /ADI|instructor training/i.test(a.title)), "the admin is told");
  ok(sentTo(STU).some((t) => /instructor training/i.test(t)), "the person gets the fixed instructor-training reply");
  // the website-style note check in auto-assign
  reset(); DB.waiting_list = [{ id: "wa1", student_name: "Trainee Tina", student_phone: "07844000999", postcode: "M13 9AA", lesson_type: "Manual", status: "waiting", created_at: new Date(Date.now() - 3600e3).toISOString(), notes: "[WEB] Email: x@x.com\nI want to become an instructor and teach people to drive" }, { id: "wa2", student_name: "Normal Nina", student_phone: "07844000998", postcode: "M13 9AA", lesson_type: "Manual", status: "waiting", created_at: new Date(Date.now() - 3600e3).toISOString(), notes: "[WEB] Email: x@x.com\nmy instructor friend said call you" }];
  await call({ action: "auto_assign", cron: true });
  ok(!DB.auto_assign_jobs.some((j) => String(j.waiting_id) === "wa1" && j.state !== "closed") && DB.auto_assign_jobs.some((j) => String(j.waiting_id) === "wa2" && j.state !== "closed"), "auto-assign never takes an instructor-training enquiry, but takes the ordinary student");
  // instructors who want to JOIN, and anything from a recruitment page, are parked, never offered
  const mk = (id, name, notes) => ({ id, student_name: name, student_phone: "0784400" + (1000 + Number(id.slice(2))), postcode: "M13 9AA", lesson_type: "Manual", status: "waiting", created_at: new Date(Date.now() - 3600e3).toISOString(), notes });
  for (const [id, txt] of [["jn1", "[WEB] Email: j@x.com\nHi I'm a qualified driving instructor and want to join your team"], ["jn2", "[WEB] Join DriveSQ\nPage: /join-driving-instructor-manchester.html"], ["jn3", "[WEB] Email: j@x.com\nDo you have instructor vacancies? Looking for pupils"], ["jn4", "[WEB] Email: j@x.com\nPage: /driving-school-franchise.html\nfranchise"]]) {
    reset(); DB.waiting_list = [mk(id, "Join " + id, txt), mk("jn9", "Normal Ned", "[WEB] Email: n@x.com\nPage: /driving-lessons-manchester.html")];
    await call({ action: "auto_assign", cron: true });
    ok(!DB.auto_assign_jobs.some((j) => String(j.waiting_id) === id && j.state !== "closed"), "instructor applicant is never offered to an instructor: " + id);
    ok(DB.auto_assign_jobs.some((j) => String(j.waiting_id) === "jn9" && j.state !== "closed"), "a normal learner is still assigned: " + id);
    ok(DB.admin_attention.some((a) => /Instructor enquiry/i.test(a.title)) && !CALLS.some((c) => c.wa && c.wa.template && /student_offer/.test(c.wa.template.name) && String((c.wa.to||"")).includes("1" + id.slice(2))), "owner is told once: " + id);
  }
  // wording that must NOT be taken for an instructor application
  for (const [id, txt] of [["lr1", "[WEB] Email: a@x.com\nI need an instructor, my last one cancelled"], ["lr2", "[WEB] Email: a@x.com\nLooking for a female instructor please"]]) {
    reset(); DB.waiting_list = [mk(id, "Learner " + id, txt)]; await call({ action: "auto_assign", cron: true });
    ok(DB.auto_assign_jobs.some((j) => String(j.waiting_id) === id && j.state !== "closed"), "ordinary learner wording is still assigned: " + id);
  } }

console.log("== S10. Claude cost: the daily cap comes before the quiet branch ==");
{ reset(); const S = "447911000040"; DB.wa_log.push({ id: "b0", direction: "out", to_phone: S, template: "ai_booked", body: "booked", status: "sent", created_at: new Date(Date.now() - 2 * 36e5).toISOString() });
  const CL = () => CALLS.filter((c) => c.classify || c.extract).length;
  globalThis.CLASSIFY_Q = [lab("smalltalk", "normal", 0.9)]; await hook(S, "hello again"); ok(CL() >= 1, "(control) a booked student under the cap is still labelled by Claude");
  for (let k = 0; k < 16; k++) DB.wa_log.push({ id: "m" + k, direction: "in", to_phone: S, body: "msg " + k, status: "received", created_at: new Date(Date.now() - 36e5 + k).toISOString() });
  CALLS.length = 0; globalThis.CLASSIFY_Q = [lab("smalltalk", "normal", 0.9)]; await hook(S, "hello yet again"); ok(CL() === 0, "over the per-number daily cap: NO label call and NO chat-read call (calls: " + CL() + ")");
  CALLS.length = 0; await hook(S, "I had an accident"); ok(CL() === 0 && DB.admin_attention.some((a) => /URGENT/.test(a.title)), "...but a serious message still alerts you (keyword rules)");
  // the extract call only sends the last 30 messages, 1500 chars each (a long paragraph is read in full)
  reset(); const S2 = "447911000041"; cfgOf().aiSend = false;
  for (let k = 0; k < 30; k++) DB.wa_log.push({ id: "e" + k, direction: "in", to_phone: S2, body: "line" + k + " " + "y".repeat(2000), status: "received", created_at: new Date(Date.now() - 36e5 + k).toISOString() });
  cfgOf().aiMaxMessages = 100; await hook(S2, "my name is Zed Zed");
  const ex = CALLS.find((c) => c.extract); const lines = ex ? ex.extract.messages[0].content.split("\n").filter((l) => /^- /.test(l)) : [];
  ok(ex && lines.length <= 30 && lines.every((l) => l.length <= 1504), "extract sends at most 30 messages of 1500 characters ("  + lines.length + " lines)"); cfgOf().aiSend = true; cfgOf().aiMaxMessages = 14;
  // a student who writes everything in one long paragraph: the name and postcode at the END must still reach Claude
  reset(); const S3 = "447911000042"; cfgOf().aiSend = false; const para = "Hi, I'm looking to start automatic driving lessons as soon as possible. I have dyspraxia and ADHD so I'm particularly looking for an instructor who has experience teaching neurodivergent learners and can adapt their teaching methods accordingly. Do you have any availability soon? I'd be interested in having lessons at weekends if possible. Thanks! - Conor Hogan. My post code is M4 4GN";
  DB.wa_log.push({ id: "p1", direction: "in", to_phone: S3, body: para, status: "received", created_at: new Date(Date.now() - 36e5).toISOString() }); CALLS.length = 0; await hook(S3, "ok");
  const ex3 = CALLS.find((c) => c.extract); ok(para.length > 300 && ex3 && /Conor Hogan/.test(ex3.extract.messages[0].content) && /M4 4GN/.test(ex3.extract.messages[0].content), "a long one-paragraph message reaches Claude in full: the name and postcode at the end are not cut off"); cfgOf().aiSend = true; }

console.log("== S11. 'can't make my lesson tomorrow' is never silently dropped ==");
{ reset(); const K = "447911000050"; DB.referrals = [{ id: "rk", student_name: "Known Kate", student_phone: "07911 000050", instructor_id: "i1", created_at: new Date().toISOString(), is_cancelled: false }]; globalThis.CLAUDE_FAIL = true;
  await hook(K, "I can't make my lesson tomorrow");
  ok(DB.admin_attention.some((a) => a.kind === "ai_handoff" && /TIME-SENSITIVE|🚨/.test(a.title + a.detail)), "Claude down, known student, same-day / next-day change: the admin is alerted");
  ok(sentTo(K).some((t) => /passed this to the team/.test(t)), "...and the fixed safe reply is sent");
  reset(); globalThis.CLAUDE_FAIL = true; DB.referrals = [{ id: "rk", student_name: "Known Kate", student_phone: "07911 000050", instructor_id: "i1", created_at: new Date().toISOString(), is_cancelled: false }];
  DB.wa_log.push({ id: "b1", direction: "out", to_phone: K, template: "ai_booked", body: "booked", status: "sent", created_at: new Date(Date.now() - 36e5).toISOString() });
  await hook(K, "need to cancel today's lesson, sorry");
  ok(DB.admin_attention.some((a) => a.kind === "ai_handoff" && /TIME-SENSITIVE/.test(a.title)), "same after their booking (the quiet branch): alert");
  ok(sentTo(K).filter((t) => /passed this to the team/.test(t)).length === 1, "...with the fixed reply");
  await hook(K, "also cancel tomorrow's lesson"); ok(sentTo(K).filter((t) => /passed this to the team/.test(t)).length === 1, "...and the fixed reply is not repeated");
  reset(); globalThis.CLAUDE_FAIL = true; DB.referrals = [{ id: "rk", student_name: "Known Kate", student_phone: "07911 000050", instructor_id: "i1", created_at: new Date().toISOString(), is_cancelled: false }];
  await hook(K, "can we reschedule my lesson to next month"); ok(!DB.admin_attention.length && !sentTo(K).length, "a genuinely routine change (no short-notice words) is still only in the Inbox");
  ok(W_.soonWords("can't make it tomorrow") && W_.soonWords("in 2 hours") && W_.soonWords("tonight") && !W_.soonWords("next month sometime"), "soonWords table"); }

console.log("== S12. attention(): duplicates do not break it ==");
{ reset(); const sb = globalThis.__mkSb(), cfg = { adminAlerts: false };
  DB.admin_attention = [{ id: "d1", kind: "ai_handoff", waiting_id: "dup-x", title: "old", detail: "old", resolved: false }, { id: "d2", kind: "ai_handoff", waiting_id: "dup-x", title: "old2", detail: "old2", resolved: false }];
  await W_.attention(sb, cfg, { kind: "ai_handoff", title: "new title", detail: "new detail", waiting_id: "dup-x" });
  ok(DB.admin_attention.length === 2 && DB.admin_attention[0].title === "new title" && DB.admin_attention[0].detail === "new detail", "with duplicates present NO third row is added; the title and detail are updated");
  await W_.attention(sb, cfg, { kind: "ai_handoff", title: "fresh", detail: "d", waiting_id: "dup-y" }); await W_.attention(sb, cfg, { kind: "ai_handoff", title: "fresh2", detail: "d2", waiting_id: "dup-y" });
  ok(DB.admin_attention.filter((a) => a.waiting_id === "dup-y").length === 1, "the same item twice is one row"); }

console.log("== S13. adiEnquiry: abuse limits ==");
{ reset(); globalThis.__tplApproved = new Set(["dsq_adi_enquiry_received"]); DB.adi_enquiries = [];
  const enq = (n, ip) => call({ action: "adi_enquiry", name: "Test Person " + n, phone: "07955 " + String(100000 + n), consent: true, message: "hi" }, ip ? { "cf-connecting-ip": ip } : {});
  const alerts = () => CALLS.filter((c) => c.wa && c.wa.template && c.wa.template.name === "dsq_admin_attention").length, confs = () => CALLS.filter((c) => c.wa && c.wa.template && c.wa.template.name === "dsq_adi_enquiry_received").length;
  let res = []; for (let n = 1; n <= 7; n++) res.push(await enq(n, "9.9.9." + n));
  ok(res.every((r) => r.ok), "7 enquiries from 7 different connections are all accepted");
  ok(alerts() === 5, "the admin is pinged for the first 5 in a day only (" + alerts() + ")");
  ok(DB.admin_attention.filter((a) => a.kind === "adi_lead").length === 7, "...but all 7 are still listed in Needs you");
  ok(confs() === 7, "fresh numbers get the confirmation (" + confs() + ")");
  reset(); DB.adi_enquiries = []; DB.growth_settings = DB.growth_settings.filter((x) => x.key !== "adi_ip_limits"); let r2 = []; for (let n = 20; n < 27; n++) r2.push(await enq(n, "1.2.3.4"));
  ok(r2.slice(0, 5).every((r) => r.ok) && r2.slice(5).every((r) => !r.ok && /lot of requests/.test(r.error)), "one connection: the 6th enquiry in an hour is refused");
  ok(DB.adi_enquiries.length === 5, "...and nothing more was saved (" + DB.adi_enquiries.length + ")");
  reset(); DB.adi_enquiries = []; DB.wa_log.push({ id: "x1", direction: "out", to_phone: "447955100040", template: "dsq_booking_received", status: "sent", created_at: new Date(Date.now() - 36e5).toISOString() });
  await enq(40, "7.7.7.7"); ok(confs() === 0 && DB.adi_enquiries.length === 1, "a number we messaged in the last 24 hours gets NO confirmation template (but the enquiry is saved)");
  globalThis.__tplApproved = undefined; }
