// End to end: the REAL send-push and lesson-reminders handlers, run against pretend Supabase / Apple / browser push. Nothing leaves this computer.
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { webcrypto as crypto } from "node:crypto";

let fails = 0;
const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fails++; };
const read = (f) => readFileSync(new URL("../../supabase/functions/" + f + "/index.ts", import.meta.url), "utf8");

// ---- a tiny in-memory Supabase: just the calls the two functions make
function makeDb(tables, opts = {}) {
  const log = [];
  const client = {
    from(name) {
      const q = { name, mode: "select", filters: [], rows: null };
      const b = {
        select() { q.mode = "select"; return b; },
        delete() { q.mode = "delete"; return b; },
        insert(rows) { q.mode = "insert"; q.rows = rows; return b; },
        eq(c, v) { q.filters.push((r) => String(r[c]) === String(v)); return b; },
        in(c, vs) { q.filters.push((r) => vs.map(String).includes(String(r[c]))); return b; },
        not(c, op, v) { q.filters.push((r) => !(op === "is" && v === null ? r[c] == null : false)); return b; },
        then(res, rej) {
          try {
            if (opts.failTable === name) return res({ data: null, error: { message: "relation does not exist" } });
            if (opts.failInsert && q.mode === "insert") return res({ data: null, error: { message: "insert failed" } });
            const t = tables[name] || (tables[name] = []);
            if (q.mode === "insert") { q.rows.forEach((r) => t.push({ ...r })); log.push(["insert", name, q.rows]); return res({ data: null, error: null }); }
            const hit = t.filter((r) => q.filters.every((f) => f(r)));
            if (q.mode === "delete") { tables[name] = t.filter((r) => !hit.includes(r)); log.push(["delete", name, hit.length]); return res({ data: null, error: null }); }
            return res({ data: hit.map((r) => ({ ...r })), error: null });
          } catch (e) { return rej ? rej(e) : res({ data: null, error: { message: String(e) } }); }
        },
      };
      return b;
    },
  };
  return { client, log };
}

// ---- load a function file as a module with fake imports
function load(file, { db, env, webpush, Date: D }) {
  const code = stripTypeScriptTypes(read(file).replace(/^import .*$/gm, ""));
  let handler = null;
  const serve = (h) => { handler = h; };
  const Deno = { env: { get: (k) => env[k] } };
  new Function("serve", "createClient", "webpush", "Deno", "Date", code)(serve, () => db.client, webpush, Deno, D || Date);
  return handler;
}
const req = (body) => new Request("http://x/", { method: "POST", body: JSON.stringify(body) });

// ---- a throw-away Apple key + fake APNs
const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
const pem = "-----BEGIN PRIVATE KEY-----\n" + Buffer.from(await crypto.subtle.exportKey("pkcs8", kp.privateKey)).toString("base64").match(/.{1,64}/g).join("\n") + "\n-----END PRIVATE KEY-----";
const APPLE = { APNS_KEY_ID: "KEY1234567", APNS_TEAM_ID: "RYAD5SJSD7", APNS_KEY_P8: pem, VAPID_PRIVATE_KEY: "x" };
let apnsCalls = [];
globalThis.fetch = async (url, init) => {
  const u = String(url);
  if (u.startsWith("https://api.push.apple.com/3/device/")) {
    const token = u.split("/").pop(); apnsCalls.push({ token, h: init.headers, body: JSON.parse(init.body) });
    if (token === "0".repeat(64)) return new Response(JSON.stringify({ reason: globalThis.__fakeAnswer || "BadDeviceToken" }), { status: globalThis.__fakeStatus || 400 });
    if (token.startsWith("badkey")) return new Response(JSON.stringify({ reason: "InvalidProviderToken" }), { status: 403 });
    if (token.startsWith("dead")) return new Response(JSON.stringify({ reason: "Unregistered" }), { status: 410 });
    return new Response("", { status: 200 });
  }
  throw new Error("unexpected fetch " + u);
};
const web = () => { const sent = []; return { sent, setVapidDetails() {}, async sendNotification(sub, payload, opts) { sent.push({ sub, payload: JSON.parse(payload), opts }); if (sub.endpoint.includes("gone")) { const e = new Error("gone"); e.statusCode = 410; throw e; } } }; };

// =========================================================== send-push
{
  const tables = {
    push_subscriptions: [{ instructor_id: "i1", endpoint: "https://push/ok", p256dh: "k", auth: "a" }, { instructor_id: "i1", endpoint: "https://push/gone", p256dh: "k", auth: "a" }],
    device_tokens: [{ owner_id: "i1", owner_type: "instructor", token: "a".repeat(64) }, { owner_id: "i1", owner_type: "instructor", token: "dead" + "b".repeat(60) }, { owner_id: "other", owner_type: "student", token: "c".repeat(64) }],
  };
  const wp = web(); const db = makeDb(tables);
  const h = load("send-push", { db, env: { ...APPLE }, webpush: wp });
  apnsCalls = [];
  const r = await (await h(req({ instructor_id: "i1", title: "Lesson at 10:00 · in 1 hr", body: "Alex Taylor · 2 hrs", url: "/dashboard.html", tab: "cal", tag: "t1", sound: "drivesq-reminder.wav", ttl: 1800 }))).json();
  ok(r.ok === true && r.web.sent === 1 && r.web.total === 2 && r.ios.sent === 1 && r.ios.total === 2 && r.sent === 2, "one person, two kinds of device: the web alert and the iPhone alert both go out (" + JSON.stringify({ web: r.web, ios: r.ios }) + ")");
  ok(apnsCalls.length === 2 && apnsCalls.every((c) => c.token !== "c".repeat(64)), "only THIS person's phones are alerted, never someone else's");
  const c0 = apnsCalls.find((c) => c.token === "a".repeat(64));
  ok(c0.body.aps.alert.title === "Lesson at 10:00 · in 1 hr" && c0.body.aps.sound === "drivesq-reminder.wav" && c0.body.tab === "cal" && c0.h["apns-collapse-id"] === "t1", "the iPhone gets the exact title, the reminder sound, the screen to open and a tag");
  ok(Number(c0.h["apns-expiration"]) - Math.floor(Date.now() / 1000) <= 1805, "the iPhone alert expires in 30 minutes");
  ok(wp.sent.every((s) => s.opts.TTL === 1800) && wp.sent[0].payload.title === "Lesson at 10:00 · in 1 hr", "the web alert carries the same wording and the same 30-minute life");
  ok(tables.push_subscriptions.length === 1 && tables.push_subscriptions[0].endpoint === "https://push/ok", "a web subscription the browser says is gone is cleaned up");
  ok(tables.device_tokens.some((t) => t.token === "a".repeat(64)) && !tables.device_tokens.some((t) => t.token.startsWith("dead")), "a phone token Apple says is dead is cleaned up, a good one is kept");
}
{ // nobody registered
  const h = load("send-push", { db: makeDb({ push_subscriptions: [], device_tokens: [] }), env: { ...APPLE }, webpush: web() });
  const r = await (await h(req({ instructor_id: "nobody", title: "x", body: "y" }))).json();
  ok(r.ok === false && /No subscription/.test(r.message), "no web subscription and no phone: a clear \"No subscription found\", nothing crashes");
}
{ // Apple secrets not set yet: web push works exactly as before, the phone table is not even read
  const tables = { push_subscriptions: [{ instructor_id: "i1", endpoint: "https://push/ok", p256dh: "k", auth: "a" }], device_tokens: [{ owner_id: "i1", owner_type: "instructor", token: "a".repeat(64) }] };
  const wp = web(); apnsCalls = [];
  const h = load("send-push", { db: makeDb(tables), env: { VAPID_PRIVATE_KEY: "x" }, webpush: wp });
  const r = await (await h(req({ instructor_id: "i1", title: "x", body: "y" }))).json();
  ok(r.ok === true && r.web.sent === 1 && r.ios.total === 0 && apnsCalls.length === 0, "before the Apple key is added: web push works exactly as it does today, iPhone sending stays off");
}
{ // Apple refuses (wrong key / team / key id): the answer now says WHY, so a mistyped secret is easy to find
  const tables = { push_subscriptions: [], device_tokens: [{ owner_id: "k1", owner_type: "instructor", token: "badkey" + "e".repeat(58) }] };
  const h = load("send-push", { db: makeDb(tables), env: { ...APPLE }, webpush: web() });
  const r = await (await h(req({ instructor_id: "k1", title: "x", body: "y" }))).json();
  ok(r.ios.sent === 0 && r.ios.total === 1 && r.ios.configured === true && r.ios.failures[0].status === 403 && r.ios.failures[0].reason === "InvalidProviderToken", "when Apple refuses, the reply shows the reason (" + JSON.stringify(r.ios.failures) + ")");
  ok(tables.device_tokens.length === 1, "a phone is NOT removed just because the key was wrong");
  const h2 = load("send-push", { db: makeDb({ push_subscriptions: [{ instructor_id: "i1", endpoint: "https://push/ok", p256dh: "k", auth: "a" }], device_tokens: [] }), env: { VAPID_PRIVATE_KEY: "x" }, webpush: web() });
  const r2 = await (await h2(req({ instructor_id: "i1", title: "x", body: "y" }))).json();
  ok(r2.ios.configured === false, "and it says plainly when the Apple secrets are not set at all");
}
{ // the key check: no phone needed
  const run = async (env, status, reason) => { globalThis.__fakeStatus = status; globalThis.__fakeAnswer = reason; const h = load("send-push", { db: makeDb({ push_subscriptions: [], device_tokens: [] }), env, webpush: web() }); return (await (await h(req({ check_apns: true }))).json()); };
  let r = await run({ ...APPLE }, 400, "BadDeviceToken");
  ok(r.configured === true && /^KEY OK/.test(r.verdict), "key check: Apple only rejects the fake phone -> \"" + r.verdict.slice(0, 40) + "…\"");
  r = await run({ ...APPLE }, 403, "InvalidProviderToken");
  ok(/^KEY WRONG/.test(r.verdict) && r.reason === "InvalidProviderToken", "key check: Apple refuses the key -> KEY WRONG");
  r = await run({ VAPID_PRIVATE_KEY: "x" }, 400, "BadDeviceToken");
  ok(r.configured === false && /missing/.test(r.verdict), "key check: secrets missing -> says so");
  r = await run({ ...APPLE, APNS_KEY_P8: "not a key" }, 400, "BadDeviceToken");
  ok(/^KEY UNREADABLE/.test(r.verdict), "key check: a mangled .p8 -> KEY UNREADABLE (" + r.verdict.slice(0, 60) + ")");
  globalThis.__fakeStatus = undefined; globalThis.__fakeAnswer = undefined;
}
{ // device table missing (SQL not run yet): still fine
  const tables = { push_subscriptions: [{ instructor_id: "i1", endpoint: "https://push/ok", p256dh: "k", auth: "a" }] };
  const h = load("send-push", { db: makeDb(tables, { failTable: "device_tokens" }), env: { ...APPLE }, webpush: web() });
  const r = await (await h(req({ instructor_id: "i1", title: "x", body: "y" }))).json();
  ok(r.ok === true && r.web.sent === 1, "if the phone-token table does not exist yet, web push still goes out");
}
{ // an iPhone-only person (no web subscription)
  const tables = { push_subscriptions: [], device_tokens: [{ owner_id: "s1", owner_type: "student", token: "d".repeat(64) }] };
  apnsCalls = [];
  const h = load("send-push", { db: makeDb(tables), env: { ...APPLE }, webpush: web() });
  const r = await (await h(req({ instructor_id: "s1", title: "New message from your instructor", body: "hi", tab: "messages" }))).json();
  ok(r.ok === true && r.ios.sent === 1 && apnsCalls[0].body.tab === "messages" && apnsCalls[0].body.aps.sound === "drivesq-alert.wav", "a student with only the iPhone app is reached, with the general DriveSQ alert sound, opening Messages");
}

// =========================================================== lesson-reminders
const NOW = new Date("2026-11-30T06:55:00Z");   // 06:55 UK, winter
class FixedDate extends Date { constructor(...a) { if (a.length === 0) super(NOW.getTime()); else super(...a); } static now() { return NOW.getTime(); } }
const lesson = (id, time, extra = {}) => ({ id, instructor_id: "i1", lesson_date: "2026-11-30", start_time: time, duration_hours: 2, student_name: "Alex Taylor", pickup_address: "14 Oak Street, M20 1AA", lesson_type: "Manual", ...extra });
async function runReminders(tables, body = {}, opts = {}) {
  const pushCalls = [];
  const db = makeDb(tables, opts);
  const real = globalThis.fetch;
  globalThis.fetch = async (url, init) => { if (String(url).endsWith("/functions/v1/send-push")) { pushCalls.push(JSON.parse(init.body)); return new Response(JSON.stringify({ ok: true, sent: 1 }), { status: 200 }); } return real(url, init); };
  const h = load("lesson-reminders", { db, env: { SUPABASE_SERVICE_ROLE_KEY: "svc" }, webpush: web(), Date: FixedDate });
  const r = await (await h(req(body))).json();
  globalThis.fetch = real;
  return { r, pushCalls, db };
}
{
  const tables = { lessons: [lesson("a", "10:00:00"), lesson("far", "16:00:00"), lesson("tmrw", "10:00:00", { lesson_date: "2026-12-05" })], lesson_reminders: [] };
  const { r, pushCalls } = await runReminders(tables);
  ok(r.ok && r.planned === 1 && r.delivered === 1 && pushCalls.length === 1, "06:55: one lesson is 3 hours away, so one alert goes out (the 16:00 lesson and a lesson days away are left alone)");
  ok(pushCalls[0].instructor_id === "i1" && pushCalls[0].title === "Lesson at 10:00 · in 3 hrs" && pushCalls[0].body === "Alex Taylor · 2 hrs · Manual\nPickup: 14 Oak Street, M20 1AA\nGet ready: car checked, L plates on, ADI/PDI badge displayed. Ask to see their licence.", "it goes to the right instructor with the exact wording");
  ok(pushCalls[0].sound === "drivesq-reminder.wav" && pushCalls[0].tab === "cal" && pushCalls[0].ttl === 185 * 60, "it uses the reminder sound, opens the calendar, and expires when the lesson starts (ttl " + pushCalls[0].ttl + "s)");
  ok(tables.lesson_reminders.length === 1 && tables.lesson_reminders[0].reminder_type === "push3h:2026-11-30 10:00", "the reminder is recorded: " + tables.lesson_reminders[0].reminder_type);
  const again = await runReminders(tables);
  ok(again.r.planned === 0 && again.pushCalls.length === 0, "running again ten minutes later sends nothing: never twice");
}
{
  const tables = { lessons: [lesson("a", "10:00:00")], lesson_reminders: [] };
  const { r, pushCalls } = await runReminders(tables, { dry_run: true });
  ok(r.dry_run === true && r.would_send.length === 1 && pushCalls.length === 0 && tables.lesson_reminders.length === 0, "dry run: shows what WOULD be sent, sends nothing, records nothing");
}
{
  const tables = { lessons: [lesson("a", "10:00:00")], lesson_reminders: [] };
  const { pushCalls } = await runReminders(tables, {}, { failInsert: true });
  ok(pushCalls.length === 0, "if the reminder cannot be recorded, nothing is sent (so nobody is ever alerted twice)");
}
{ // a moved lesson: reminded at 10:00, then the instructor moves it to 09:30 (earlier, so it is inside the window right now)
  const tables = { lessons: [lesson("a", "10:00:00")], lesson_reminders: [] };
  const first = await runReminders(tables);
  ok(first.pushCalls.length === 1 && first.pushCalls[0].title.startsWith("Lesson at 10:00"), "first the 10:00 lesson is announced");
  tables.lessons = [lesson("a", "09:30:00")];
  const moved = await runReminders(tables);
  ok(moved.pushCalls.length === 1 && moved.pushCalls[0].title === "Lesson at 09:30 · in 2 hrs 30 min", "moved to 09:30: a new, correct alert goes out for the new time: \"" + (moved.pushCalls[0] && moved.pushCalls[0].title) + "\"");
  ok(tables.lesson_reminders.map((x) => x.reminder_type).sort().join("|") === "push3h:2026-11-30 09:30|push3h:2026-11-30 10:00", "both times are recorded separately, so neither is repeated");
  const third = await runReminders(tables);
  ok(third.pushCalls.length === 0, "and then nothing more is sent for it");
}
console.log(fails ? "FAILED" : "ALL PASS");
process.exit(fails ? 1 : 0);
