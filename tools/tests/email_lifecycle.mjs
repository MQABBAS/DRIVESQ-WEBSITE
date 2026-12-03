// Lifecycle emails: referral marks drive student emails, the app reminder series, the instructor digest + Academy; never twice, never to unsubscribed / app users.
import fs from "fs";
const dir = "../../supabase/functions/send-email/";
const src = ["nurture", "loop", "lifecycle"].map((f) => fs.readFileSync(new URL(dir + f + ".part.js", import.meta.url), "utf8")).join("\n");
const LONDON = "Europe/London";
const londonParts = (d = new Date()) => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: LONDON, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", weekday: "short", hour12: false }).formatToParts(d).map((x) => [x.type, x.value])); return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour % 24, dow: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday) }; };
const norm = (e) => String(e || "").trim().toLowerCase(), EMAIL_RE = /^[^\s@<>()]+@[^\s@<>()]+\.[^\s@<>()]{2,}$/;
const sent = []; let FAIL_NEXT = false;
const resendBatch = async (m) => m.map((x) => { if (FAIL_NEXT) return { status: "failed", error: "temporary" }; sent.push(x); return { status: "sent" }; });
const names = ["londonParts", "norm", "EMAIL_RE", "unsubUrl", "FROM", "personalise", "build", "text", "resendBatch", "REPLY_TO", "fnUrl", "RESEND_KEY", "STANDING", "FOCUS", "esc"];
const mk = new Function(...names, src + "\nreturn { lifecycle, lcState, niceFirst, lcEmailFromNotes, lcRaw };");
const mods = mk(londonParts, norm, EMAIL_RE, async (e) => "https://u/" + e, "DriveSQ <a@b.c>", (s) => s, (d) => "<h1>" + d.headline + "</h1><p>" + d.body + "</p>" + (d.secondaryText || ""), (d) => d.subject + "\n" + d.body, resendBatch, "", () => "", "k", "STANDING", [["Focus", "text"]], (s) => s);
const { lifecycle, lcState, niceFirst, lcEmailFromNotes, lcRaw } = mods;
const DB = {}; let nid = 1;
const sb = { from: (t) => { DB[t] = DB[t] || []; const st = { f: [], op: "select", patch: null, rows: null, rg: null };
  const match = (r) => st.f.every(([k, o, v]) => o === "eq" ? String(r[k]) === String(v) : o === "in" ? v.includes(r[k]) : o === "gte" ? String(r[k]) >= String(v) : true);
  const run = () => { const T = DB[t];
    if (st.op === "insert") { st.rows.forEach((r) => T.push({ id: "n" + nid++, created_at: new Date().toISOString(), tags: [], status: "subscribed", email_key: r.email ? norm(r.email) : undefined, ...r })); return { data: null, error: null }; }
    if (st.op === "update") { T.filter(match).forEach((r) => Object.assign(r, st.patch)); return { data: null, error: null }; }
    if (st.op === "upsert") { const e = T.find((r) => r.key === st.rows.key); if (e) Object.assign(e, st.rows); else T.push(st.rows); return { data: null, error: null }; }
    let out = T.filter(match); if (st.rg) out = out.slice(st.rg[0], st.rg[1] + 1); return { data: out, error: null }; };
  const o = { select: () => o, eq: (k, v) => (st.f.push([k, "eq", v]), o), in: (k, v) => (st.f.push([k, "in", v]), o), gte: (k, v) => (st.f.push([k, "gte", v]), o), range: (a, b) => (st.rg = [a, b], o), order: () => o, limit: () => o,
    insert: (r) => (st.op = "insert", st.rows = r, o), update: (p) => (st.op = "update", st.patch = p, o), upsert: (r) => (st.op = "upsert", st.rows = r, o),
    maybeSingle: async () => { const r = run(); return { data: r.data[0] || null, error: null }; }, then: (res) => res(run()) }; return o; } };
const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) process.exitCode = 1; };
const ago = (d) => new Date(Date.now() - d * 864e5).toISOString();
const R = (id, name, phone, extra = {}) => ({ id, instructor_id: "i1", student_name: name, student_phone: phone, created_at: ago(2), flag_color: null, reply_status: null, is_paid: false, is_cancelled: false, is_credit: false, admin_notes: "", ...extra });
const reset = () => { for (const k of Object.keys(DB)) DB[k] = []; sent.length = 0; DB.growth_settings = [{ key: "lifecycle_config", value: { enabled: true, start: "2026-01-01", instructorStart: "2026-01-01", dailyBudget: 50 } }]; DB.instructors = [{ id: "i1", full_name: "Dawood Khan", phone: "07700900001", email: "dawood@x.com", status: "paused", created_at: ago(0.1) }]; };
const run = (b = {}) => lifecycle(sb, {}, { force: true, cron: true, ...b });
const to = (e) => sent.filter((m) => m.to[0] === e), subj = (e) => to(e).map((m) => m.subject);

// names and parsing
ok(niceFirst("JOHN SMITH") === "John" && niceFirst("o'brien kelly") === "O'Brien" && niceFirst("sara.k@gmail.com") === "" && niceFirst("07700900123") === "" && niceFirst("Mr Patel") === "Patel" && niceFirst("D'Arcy") === "D'Arcy", "names: CAPS and lower-case fixed, emails/numbers become 'there', apostrophes kept");
ok(lcEmailFromNotes("Notes: hi\nEmail: a@x.com") === "a@x.com" && lcEmailFromNotes("Email: a@x.com\nNotes: x\nEmail: victim@y.com") === "" && lcEmailFromNotes("Notes: please email: mum@x.com") === "", "an email typed into the notes box is never used (two different addresses = none)");

ok(lcRaw("Hi {{first_name}}, {{name}}", "o'brien KELLY", "") === "Hi O'Brien, O'Brien" && lcRaw("Hi {{first_name}}", "07700900123", "") === "Hi there", "subjects and plain text are never HTML-escaped (O'Brien, not O&#39;Brien); a phone number or email becomes 'there'");
// 1. the Referral mark decides the email
reset();
DB.student_accounts = [{ id: "a1", phone: "07800000001", email: "booked@x.com", full_name: "Bella Booked" }, { id: "a2", phone: "07800000002", email: "later@x.com", full_name: "LEO LATER" }, { id: "a3", phone: "07800000003", email: "gone@x.com", full_name: "Gina Gone" }, { id: "a4", phone: "07800000004", email: "unreach@x.com", full_name: "Una Unreach" }];
DB.referrals = [R("r1", "Bella Booked", "07800000001", { flag_color: "green", reply_status: "booked", admin_notes: "2026-12-01 · ✅ Booked — confirmed by instructor" }), R("r2", "Leo Later", "07800000002", { flag_color: "purple", reply_status: "not_yet", created_at: ago(3) }),
  R("r3", "Gina Gone", "07800000003", { flag_color: "red", reply_status: "not_interested" }), R("r4", "Una Unreach", "07800000004", { flag_color: "red", reply_status: "unreachable" })];
let r = await run({ dry: true }); ok(r.wouldSend === 3 && r.byStep.booked === 1 && r.byStep.later === 1 && r.byStep.unreach === 1, "dry run: booked, later and can't-reach each get their email; 'not going ahead' gets none");
r = await run();
ok(subj("booked@x.com").length === 1 && /booked/i.test(subj("booked@x.com")[0]) && /Dawood/.test(to("booked@x.com")[0].html + to("booked@x.com")[0].text), "✅ booked → 'your lessons are booked' naming the instructor (" + subj("booked@x.com") + ")");
ok(/Ask Dawood to book|ask Dawood to book/i.test(to("booked@x.com")[0].text) && /App Store/.test(to("booked@x.com")[0].text) && /online/.test(to("booked@x.com")[0].text) && /learning resources/i.test(to("booked@x.com")[0].text), "it explains the app: ask your instructor to book in it, App Store for iPhone, online for Android, learning resources");
ok(subj("later@x.com").length === 1 && /Leo/.test(subj("later@x.com")[0]) && !/LEO/.test(subj("later@x.com")[0]), "🟣 later → 'no rush', name tidied from LEO to Leo");
ok(subj("unreach@x.com").length === 1 && /couldn't reach/i.test(subj("unreach@x.com")[0]) && to("gone@x.com").length === 0, "📵 can't reach → 'we couldn't reach you'; 🚩 not going ahead → nothing");
const bc = DB.email_contacts.find((c) => c.email === "booked@x.com"); ok(bc && bc.tags.includes("lc-booked") && bc.tags.includes("lc-app1") && /soft opt-in/.test(bc.consent_note), "recorded on the contact (so it never repeats) with the consent basis");
sent.length = 0; await run(); ok(!sent.some((m) => ["booked@x.com", "later@x.com", "unreach@x.com"].includes(m.to[0])), "a second run sends those three nothing more (same day)");

// 2. app reminder series: spaced, stops when they use the app, skips unsubscribed
reset(); DB.student_accounts = [{ id: "b1", phone: "07800000011", email: "s1@x.com", full_name: "Sam One" }, { id: "b2", phone: "07800000012", email: "s2@x.com", full_name: "Sue Two", last_login: ago(2) }, { id: "b3", phone: "07800000013", email: "s3@x.com", full_name: "Stu Three" }];
DB.referrals = [R("q1", "Sam One", "07800000011", { created_at: ago(5), flag_color: "green", reply_status: "booked", admin_notes: "✅ Booked — confirmed by admin" }), R("q2", "Sue Two", "07800000012", { created_at: ago(5), flag_color: "green", reply_status: "booked", admin_notes: "✅ Booked — confirmed by admin" }), R("q3", "Stu Three", "07800000013", { created_at: ago(5) })];
DB.email_contacts = [{ id: "u3", email: "s3@x.com", email_key: "s3@x.com", status: "unsubscribed", tags: [] }];
await run(); ok(to("s1@x.com").length === 1 && to("s2@x.com").length === 1, "booked students get their first email (the app one is built in)");
ok(to("s3@x.com").length === 0, "an unsubscribed student is never emailed");
sent.length = 0; await run(); ok(sent.length === 0, "nothing again the same day");
const c1 = DB.email_contacts.find((c) => c.email === "s1@x.com"); c1.tags = c1.tags.map((t) => t.startsWith("lc-d:") ? "lc-d:2000-01-01" : t);   // pretend a week has passed
sent.length = 0; await run(); ok(to("s1@x.com").length === 1 && /book your lessons in the app/i.test(to("s1@x.com")[0].subject), "a week later: reminder 2, 'ask your instructor to book your lessons in the app'");
ok(to("s2@x.com").length === 0, "a student who is already using the app (logged in recently) gets no reminders");
for (let k = 3; k <= 4; k++) { const c = DB.email_contacts.find((x) => x.email === "s1@x.com"); c.tags = c.tags.map((t) => t.startsWith("lc-d:") ? "lc-d:2000-01-01" : t); DB.referrals[0].created_at = ago(25); sent.length = 0; await run(); ok(to("s1@x.com").length === 1 && (k === 3 ? /learning resources/i : /Last reminder/i).test(to("s1@x.com")[0].subject), "reminder " + k + " goes out (" + subj("s1@x.com") + ")"); }
{ const c = DB.email_contacts.find((x) => x.email === "s1@x.com"); c.tags = c.tags.map((t) => t.startsWith("lc-d:") ? "lc-d:2000-01-01" : t); sent.length = 0; await run(); ok(to("s1@x.com").length === 0, "after 4 reminders: nothing more, ever"); }

// 3. the daily budget caps the run; failures are retried; crash-safe recording
reset(); DB.growth_settings[0].value.dailyBudget = 3; DB.student_accounts = []; DB.referrals = [];
for (let i = 0; i < 8; i++) { DB.student_accounts.push({ id: "z" + i, phone: "0790000000" + i, email: `z${i}@x.com`, full_name: "Zed " + i }); DB.referrals.push(R("zr" + i, "Zed " + i, "0790000000" + i, { flag_color: "green", reply_status: "booked", admin_notes: "✅ Booked — confirmed by admin" })); }
await run(); ok(sent.length === 3, "daily budget 3 → exactly 3 emails (" + sent.length + ")"); sent.length = 0; await run(); ok(sent.length === 0, "the budget is for the whole day, not per run");
reset(); DB.student_accounts = [{ id: "f1", phone: "07800000021", email: "f1@x.com", full_name: "Fay One" }]; DB.referrals = [R("f1", "Fay One", "07800000021", { flag_color: "green", reply_status: "booked", admin_notes: "✅ Booked — confirmed by admin" })];
FAIL_NEXT = true; await run(); FAIL_NEXT = false; ok(sent.length === 0 && !(DB.email_contacts.find((c) => c.email === "f1@x.com") || { tags: [] }).tags.includes("lc-booked"), "a temporary sending failure is NOT recorded, so it is retried next run");
await run(); ok(to("f1@x.com").length === 1, "…and it goes out on the next run");

// 4. instructors: weekly 'students waiting for your update' + the Academy
reset(); DB.referrals = [R("w1", "Wendy Wait", "07800000031", { created_at: ago(5) }), R("w2", "Will Wait", "07800000032", { created_at: ago(4) }), R("w3", "Zoe Fresh", "07800000033", { created_at: ago(1) }), R("w4", "Marked Mo", "07800000034", { created_at: ago(6), flag_color: "purple", reply_status: "not_yet" })];
DB.instructors[0].created_at = ago(100); DB.instructors[0].status = "approved";
r = await run(); const dig = to("dawood@x.com").find((m) => /waiting for your update/.test(m.subject));
ok(dig && /2 students/.test(dig.subject) && /Wendy/.test(dig.text) && /Will/.test(dig.text) && !/Zoe|Mo\b/.test(dig.text), "instructor digest lists only students unmarked for 3+ days (Wendy, Will), not fresh or already-marked ones");
sent.length = 0; await run(); ok(!sent.some((m) => /waiting for your update/.test(m.subject)), "the digest is at most once a week");
ok(to("dawood@x.com").length === 0 || to("dawood@x.com").every((m) => /Welcome to the DriveSQ Portal app|waiting/.test(m.subject)), "the Academy starts with the welcome/app set-up email");
// Academy sequence
reset(); DB.instructors[0].created_at = ago(100); DB.instructors[0].status = "approved"; await run(); ok(to("dawood@x.com").length === 1 && /Portal app/.test(to("dawood@x.com")[0].subject), "Academy 1: set up the portal app (" + subj("dawood@x.com") + ")");
for (let n = 2; n <= 8; n++) { const c = DB.email_contacts.find((x) => x.email === "dawood@x.com"); c.tags = c.tags.map((t) => t.startsWith("lc-d:") ? "lc-d:2000-01-01" : t); sent.length = 0; await run(); ok(to("dawood@x.com").length === 1 && c.tags.includes("lcI-" + n), "Academy " + n + " sent (" + subj("dawood@x.com") + ")"); }
{ const c = DB.email_contacts.find((x) => x.email === "dawood@x.com"); c.tags = c.tags.map((t) => t.startsWith("lc-d:") ? "lc-d:2000-01-01" : t); sent.length = 0; await run(); ok(sent.length === 0, "after 8 Academy emails: nothing more"); }
reset(); DB.instructors[0].created_at = ago(100); DB.instructors[0].status = "approved"; DB.device_tokens = [{ owner_id: "i1", owner_type: "instructor" }]; await run(); ok(to("dawood@x.com").length === 0 && DB.email_contacts.find((c) => c.email === "dawood@x.com").tags.includes("lcI-1"), "an instructor who already has the app skips the 'get the app' email");
reset(); DB.growth_settings[0].value.enabled = false; DB.instructors[0].created_at = ago(100); DB.instructors[0].status = "approved"; r = await run(); ok(r.off && sent.length === 0, "switched off = nothing sent");
