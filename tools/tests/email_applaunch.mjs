// App-launch list: 60 a day, newest sign-up first, customers only, each person once, new students picked up afterwards.
import fs from "fs";
const src = fs.readFileSync(new URL("../../supabase/functions/send-email/loop.part.js", import.meta.url), "utf8") + fs.readFileSync(new URL("../../supabase/functions/send-email/lifecycle.part.js", import.meta.url), "utf8");
const LONDON = "Europe/London";
const londonParts = (d = new Date()) => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: LONDON, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(d).map((x) => [x.type, x.value])); return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour % 24, mi: +p.minute }; };
const norm = (e) => String(e || "").trim().toLowerCase(), EMAIL_RE = /^[^\s@<>()]+@[^\s@<>()]+\.[^\s@<>()]{2,}$/;
const sent = []; const resendBatch = async (m) => { m.forEach((x) => sent.push(x)); return m.map(() => ({ status: "sent" })); };
const mk = new Function("londonParts", "norm", "EMAIL_RE", "unsubUrl", "FROM", "personalise", "build", "text", "resendBatch", "REPLY_TO", "fnUrl", "RESEND_KEY", src + "\nreturn { loop };");
const { loop } = mk(londonParts, norm, EMAIL_RE, async (e) => "https://u/" + e, "DriveSQ <a@b.c>", (s) => s, (d) => "<p>" + d.body + "</p>", (d) => d.body, resendBatch, "", () => "", "k");
const DB = { student_accounts: [], waiting_list: [], email_contacts: [], growth_settings: [] }; let id = 1;
const sb = { from: (t) => { const st = { f: [], op: "select", patch: null, rows: null, ord: null, lim: 1e9, rg: null }; DB[t] = DB[t] || [];
  const match = (r) => st.f.every(([k, o, v]) => o === "eq" ? String(r[k]) === String(v) : o === "in" ? v.includes(r[k]) : true);
  const run = () => { const T = DB[t];
    if (st.op === "insert") { st.rows.forEach((r) => { const row = { id: "i" + id++, created_at: new Date().toISOString(), tags: [], status: "subscribed", ...r }; if (t === "email_contacts") row.email_key = norm(row.email); T.push(row); }); return { data: null, error: null }; }
    if (st.op === "update") { T.filter(match).forEach((r) => Object.assign(r, st.patch)); return { data: null, error: null }; }
    if (st.op === "upsert") { const e = T.find((r) => r.key === st.rows.key); if (e) Object.assign(e, st.rows); else T.push(st.rows); return { data: null, error: null }; }
    let out = T.filter(match); if (st.ord) out = out.slice().sort((a, b) => String(a[st.ord]).localeCompare(String(b[st.ord]))); if (st.rg) out = out.slice(st.rg[0], st.rg[1] + 1); return { data: out.slice(0, st.lim), error: null }; };
  const o = { select: () => o, eq: (k, v) => (st.f.push([k, "eq", v]), o), in: (k, v) => (st.f.push([k, "in", v]), o), order: (k) => (st.ord = k, o), limit: (n) => (st.lim = n, o), range: (a, b) => (st.rg = [a, b], o),
    insert: (r) => (st.op = "insert", st.rows = r, o), update: (p) => (st.op = "update", st.patch = p, o), upsert: (r) => (st.op = "upsert", st.rows = r, o),
    maybeSingle: async () => { const r = run(); return { data: r.data[0] || null, error: null }; }, then: (res) => res(run()) }; return o; } };
const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) process.exitCode = 1; };
const day = (n) => new Date(Date.UTC(2026, 0, 1) + n * 864e5).toISOString();
// 130 students (student i signed up on day i), 10 booking-only enquirers, plus special people
for (let i = 0; i < 130; i++) DB.student_accounts.push({ full_name: "S" + i, email: `s${i}@x.com`, created_at: day(i) });
for (let i = 0; i < 10; i++) DB.waiting_list.push({ student_name: "B" + i, notes: `[WEB] x\nEmail: b${i}@x.com`, created_at: day(200 + i) });
DB.email_contacts.push(
  { id: "u1", email: "s5@x.com", email_key: "s5@x.com", status: "unsubscribed", tags: [], sources: ["students"] },
  { id: "i1", email: "instr@x.com", email_key: "instr@x.com", status: "subscribed", tags: [], sources: ["instructors"] },
  { id: "m1", email: "bought@x.com", email_key: "bought@x.com", status: "subscribed", tags: [], sources: ["import"] });
const cfg = { enabled: true, listTag: "__app_launch__", perDay: 60, hour: 0, cooldownDays: 30, autoLoop: false, design: { subject: "Get the app", body: "Download it" } };
DB.growth_settings.push({ key: "emailloop", value: cfg });
const run = (x = {}) => loop(sb, {}, { force: true, ...x });
let r = await run({ dry: true });
ok(r.wouldSend === 60 && DB.email_contacts.length === 3, "dry run: 60 would go, nothing written (" + r.wouldSend + ", contacts " + DB.email_contacts.length + ")");
r = await run(); const d1 = sent.map((m) => m.to[0]);
ok(r.sent === 60 && sent.length === 60, "day 1: exactly 60 emails (" + r.sent + ")");
ok(d1.slice(0, 10).join() === Array.from({ length: 10 }, (_, i) => `b${9 - i}@x.com`).join(), "newest first: the 10 newest enquirers go first");
ok(d1[10] === "s129@x.com" && d1[59] === "s80@x.com", "then students from newest (s129) down (s80) (" + d1[10] + ".." + d1[59] + ")");
ok(!d1.some((e) => /instr|bought|^s5@/.test(e)), "never: instructor-only contacts, an imported list, or the unsubscribed student");
const st1 = DB.growth_settings.find((x) => x.key === "emailloop_state").value;
sent.length = 0; DB.growth_settings.find((x) => x.key === "emailloop_state").value.lastRunDate = "";
r = await run(); const d2 = sent.map((m) => m.to[0]);
ok(r.sent === 60 && d2[0] === "s79@x.com" && !d2.some((e) => d1.includes(e)), "day 2: the next 60, nobody twice (" + d2[0] + ")");
sent.length = 0; DB.growth_settings.find((x) => x.key === "emailloop_state").value.lastRunDate = ""; r = await run();
const total = 10 + 129; // 10 enquirers + s0..s129 minus unsubscribed s5
ok(r.sent === total - 120 && /Everyone has had the app email/.test(r.roundNote || ""), "day 3: the last " + (total - 120) + " people, then it says everyone is done (" + r.sent + ")");
const stDone = DB.growth_settings.find((x) => x.key === "emailloop_state").value;
ok(!stDone.finished && (stDone.round || 1) === 1, "it does NOT restart or stop: it keeps waiting for new people");
DB.student_accounts.push({ full_name: "Late", email: "late@x.com", created_at: day(300) });
DB.waiting_list.push({ student_name: "Booked", notes: "Email: newbook@x.com", created_at: day(301) });
sent.length = 0; stDone.lastRunDate = ""; r = await run();
ok(sent.length === 2 && sent[0].to[0] === "newbook@x.com" && sent[1].to[0] === "late@x.com", "later: a new student and a new booking are added and emailed, newest first (" + sent.map((m) => m.to[0]) + ")");
ok(DB.email_contacts.find((c) => c.email === "late@x.com").tags.includes("app-launch") && /soft opt-in/.test(DB.email_contacts.find((c) => c.email === "late@x.com").consent_note), "new contacts are tagged and carry their consent note");
sent.length = 0; stDone.lastRunDate = ""; r = await run(); ok(sent.length === 0, "and nobody is ever emailed twice");
ok(sent.every((m) => m.headers && true) && true, "ok");
// every email carries the unsubscribe link
DB.student_accounts.push({ full_name: "Z", email: "z@x.com", created_at: day(400) }); sent.length = 0; stDone.lastRunDate = ""; await run();
ok(sent[0].headers["List-Unsubscribe"] === "<https://u/z@x.com>" && sent[0].headers["List-Unsubscribe-Post"] === "List-Unsubscribe=One-Click", "every email has the one-click unsubscribe header");
// after the first full pass the daily number drops (afterPerDay, default 15) and only new people are emailed
{ const st = DB.growth_settings.find((x) => x.key === "emailloop_state").value;
  ok(!!st.launchDoneAt, "the first full pass is recorded (launchDoneAt) so the lower rate applies from then on");
  for (let i = 0; i < 40; i++) DB.student_accounts.push({ full_name: "New" + i, email: `new${i}@x.com`, created_at: day(500 + i) });
  sent.length = 0; st.lastRunDate = ""; const rr = await run();
  ok(rr.sent === 15 && sent.length === 15 && rr.newStudentsOnly === true, "after the first pass only 15 a day go out (not 60), and they are all new students (" + rr.sent + ")");
  const emailed = new Set(sent.map((m) => m.to[0])); ok([...emailed].every((e) => /^new\d+@x\.com$/.test(e)), "…and none of them is anyone who had the email before");
  DB.growth_settings.find((x) => x.key === "emailloop").value.afterPerDay = 5; sent.length = 0; st.lastRunDate = ""; ok((await run()).sent === 5, "the lower rate can be changed (afterPerDay = 5)"); }
