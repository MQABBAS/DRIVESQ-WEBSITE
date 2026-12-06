// DriveSQ lesson reminders for INSTRUCTORS: a heads-up about 3 hours before a lesson and another about 1 hour before,
// sent as a push alert (website web-push AND the iPhone app) even when the portal / app is closed.
// Runs every 10 minutes from a Supabase schedule (see supabase/migrations/20261130_lesson_reminders_cron.sql).
// Safe to run any number of times: each reminder is recorded in lesson_reminders (push3h:<date> <time> / push1h:<date> <time>) and is never sent twice;
// if a lesson is moved, it is reminded again for its new time. An alert expires when the lesson starts, so a late phone never shows a stale reminder.
//
// Send {"dry_run": true} to see what WOULD be sent right now, without sending or recording anything.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "https://vwvbfqrlumvoabzkjxoa.supabase.co";
const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const TZ = "Europe/London";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// ---- PLAN-BEGIN (pure logic: decides WHO gets WHICH reminder; tested in tools/tests/lesson_reminders.mjs) ----------
type Lesson = { id: string; instructor_id: string; lesson_date: string; start_time: string | null; duration_hours?: number | null; student_name?: string | null; full_name?: string | null; pickup_address?: string | null; lesson_type?: string | null; student_account_id?: string | null; instructor_name?: string | null; student_confirmed?: boolean };
type Sent = { lesson_id: string; reminder_type: string; sent_at: string };
type Plan = { lesson_id: string; instructor_id: string; to: string; who: "instructor" | "student"; url: string; type: "push3h" | "push1h"; key: string; title: string; body: string; tag: string; minsUntil: number };

const CONFIRM_FROM = 17 * 60;         // the evening "please confirm tomorrow's lesson" nudge goes out between 17:00 ...
const CONFIRM_TO = 20 * 60 + 30;     // ... and 20:30 UK time
const QUIET_BEFORE = 6 * 60 + 30;      // nothing before 06:30 UK time
const QUIET_FROM = 22 * 60 + 30;       // nothing from 22:30 UK time
const WINDOW_3H = 190;                 // the "about 3 hours" reminder is due once a lesson is within 190 minutes ...
const WINDOW_1H = 65;                  // ... and the "about 1 hour" one within 65 minutes
const MIN_GAP = 75;                    // two reminders for one lesson are never closer together than this

// minutes the UK is ahead of UTC at this instant (0 in winter, 60 in summer)
function londonOffsetMin(utc: Date): number {
  const p = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour12: false, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(utc);
  const g = (t: string) => Number(p.find((x) => x.type === t)!.value);
  const asUtc = Date.UTC(g("year"), g("month") - 1, g("day"), g("hour") % 24, g("minute"), g("second"));
  return Math.round((asUtc - utc.getTime()) / 60000);
}
// a lesson is stored as a UK date + UK clock time; this gives the real instant it starts
function londonToUtc(dateStr: string, timeStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  const [hh, mm] = timeStr.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  const off = londonOffsetMin(new Date(guess));
  let t = guess - off * 60000;
  const off2 = londonOffsetMin(new Date(t));
  if (off2 !== off) t = guess - off2 * 60000;
  return new Date(t);
}
function londonDate(utc: Date): string {
  const l = new Date(utc.getTime() + londonOffsetMin(utc) * 60000);
  return l.getUTCFullYear() + "-" + String(l.getUTCMonth() + 1).padStart(2, "0") + "-" + String(l.getUTCDate()).padStart(2, "0");
}
function londonMinutesOfDay(utc: Date): number {
  const l = new Date(utc.getTime() + londonOffsetMin(utc) * 60000);
  return l.getUTCHours() * 60 + l.getUTCMinutes();
}
// "in 3 hrs", "in 1 hr 15 min", "in 40 min": nearest 5 minutes under an hour, nearest 15 over it, so it reads cleanly.
// The exact start time is always shown in the title as well ("Lesson at 10:00"), so nothing depends on the countdown alone.
function untilText(mins: number): string {
  const r = mins < 60 ? Math.max(5, Math.round(mins / 5) * 5) : Math.round(mins / 15) * 15;
  if (r < 60) return "in " + r + " min";
  const h = Math.floor(r / 60), m = r % 60;
  return "in " + h + (h === 1 ? " hr" : " hrs") + (m ? " " + m + " min" : "");
}
function hoursText(h: number | null | undefined): string {
  const n = Number(h); if (!n || n <= 0) return "";
  return (Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100)) + (n === 1 ? " hr" : " hrs");
}

function planReminders(now: Date, lessons: Lesson[], sent: Sent[]): Plan[] {
  const out: Plan[] = [];
  const nowMin = londonMinutesOfDay(now);
  if (nowMin < QUIET_BEFORE || nowMin >= QUIET_FROM) return out;           // quiet hours: never wake anyone
  const today = londonDate(now);
  for (const l of lessons) {
    if (!l || !l.id || !l.instructor_id || !l.lesson_date || !l.start_time || !/^\d{1,2}:\d{2}/.test(l.start_time)) continue;
    const start = londonToUtc(l.lesson_date, l.start_time.slice(0, 5));
    const minsUntil = (start.getTime() - now.getTime()) / 60000;
    if (minsUntil <= 0) continue;                                           // already started
    if (l.student_account_id && !l.student_confirmed && l.lesson_date !== today && nowMin >= CONFIRM_FROM && nowMin < CONFIRM_TO && minsUntil > WINDOW_3H) {
      // tomorrow's lesson, not yet confirmed by the student: one evening nudge (recorded on its own, never repeated)
      const h = l.start_time.slice(0, 5).padStart(5, "0"), k = "sconfirm:" + l.lesson_date + " " + h;
      if (!sent.some((x) => x.lesson_id === l.id && x.reminder_type === k))
        out.push({ lesson_id: l.id, instructor_id: l.instructor_id, to: l.student_account_id, who: "student", url: "/student.html", type: "push3h", key: k, minsUntil,
          title: "Please confirm your lesson tomorrow at " + h, body: "Open DriveSQ and tap Confirm so your instructor knows you'll be there.", tag: "dsq-sconfirm-" + l.id });
    }
    if (minsUntil > WINDOW_3H) continue;                                    // still too far away for the 3-hour reminder
    const type: Plan["type"] = minsUntil <= WINDOW_1H ? "push1h" : "push3h";
    const hhmm = l.start_time.slice(0, 5).padStart(5, "0");
    const slot = ":" + l.lesson_date + " " + hhmm;                           // the reminder is recorded against this exact start, so a moved lesson is reminded again at its new time
    const when = l.lesson_date === today ? "" : " tomorrow";
    const who = (l.student_name || l.full_name || "Student").trim();
    const bits = [who, hoursText(l.duration_hours), (l.lesson_type || "").trim()].filter(Boolean).join(" · ");
    const addr = (l.pickup_address || "").trim();
    // ---- the instructor's reminder, then the student's (each is recorded and de-duplicated on its own)
    const audiences: { who: "instructor" | "student"; to: string; pre: string }[] = [{ who: "instructor", to: l.instructor_id, pre: "" }];
    if (l.student_account_id) audiences.push({ who: "student", to: l.student_account_id, pre: "s" });
    for (const a of audiences) {
      const mine = sent.filter((x) => x.lesson_id === l.id && x.reminder_type.endsWith(slot) && (a.pre ? x.reminder_type.startsWith(a.pre) : !x.reminder_type.startsWith("s")));
      if (mine.some((x) => x.reminder_type === a.pre + type + slot)) continue;      // this reminder has already gone
      if (mine.some((x) => (now.getTime() - new Date(x.sent_at).getTime()) / 60000 < MIN_GAP)) continue;   // one was sent very recently
      out.push(a.who === "instructor" ? {
        lesson_id: l.id, instructor_id: l.instructor_id, to: a.to, who: a.who, url: "/dashboard.html", type, key: a.pre + type + slot, minsUntil,
        title: "Lesson at " + hhmm + when + " · " + untilText(minsUntil),
        body: bits + "\nPickup: " + (addr || "address not set") + "\nGet ready: car checked, L plates on, ADI/PDI badge displayed. Ask to see their licence.",
        tag: "dsq-lesson-" + l.id,
      } : {
        lesson_id: l.id, instructor_id: l.instructor_id, to: a.to, who: a.who, url: "/student.html", type, key: a.pre + type + slot, minsUntil,
        title: (l.student_confirmed ? "Your lesson is at " : "Please confirm: lesson at ") + hhmm + when + " · " + untilText(minsUntil),
        body: (l.student_confirmed ? "" : "Tap to confirm so your instructor knows you'll be there.\n") + (l.instructor_name ? "With " + l.instructor_name.trim() + " · " : "") + (hoursText(l.duration_hours) || "Driving lesson") + "\nPickup: " + (addr || "ask your instructor") + "\nGet ready: bring your provisional licence, wear comfortable shoes and be ready 5 minutes early.",
        tag: "dsq-slesson-" + l.id,
      });
    }
  }
  return out;
}
// ---- PLAN-END --------------------------------------------------------------------------------------------------

// ---- TESTPLAN-BEGIN (pure logic: which driving-test reminders are due right now; tested in tools/tests/test_reminders.mjs) ----
type TestRow = { id: string; instructor_id?: string | null; student_account_id?: string | null; student_name?: string | null; test_type?: string | null; test_date: string; test_time?: string | null; centre?: string | null; status?: string | null };
type TestPlan = { test_id: string; to: string; who: "student" | "instructor"; key: string; title: string; body: string; url: string; tab?: string; tag: string; ttlMin: number };
function dayDiff(a: string, b: string): number { return Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86400000); }
function niceDate(d: string): string { return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" }).format(new Date(d + "T12:00:00Z")); }
// 7 days before (09:00-20:00), 2 days before (09:00-20:00), the evening before (18:00-21:00), the morning itself (06:30 until an hour before the test, or until 09:30 when there is no time)
function planTestReminders(now: Date, tests: TestRow[], sent: { test_id: string; who: string; reminder_key: string }[]): TestPlan[] {
  const today = londonDate(now), mins = londonMinutesOfDay(now), out: TestPlan[] = [];
  if (mins < 6 * 60 + 30 || mins >= 22 * 60 + 30) return out;
  const done = new Set(sent.map((x) => x.test_id + "|" + x.who + "|" + x.reminder_key));
  for (const t of tests) {
    if (!t || !t.test_date || (t.status && t.status !== "booked")) continue;
    const d = dayDiff(today, t.test_date), time = t.test_time ? String(t.test_time).slice(0, 5) : "", type = t.test_type === "theory" ? "theory test" : "driving test";
    let kind = "", title = "", sBody = "", iBody = "";
    const when = niceDate(t.test_date) + (time ? " at " + time : "") + (t.centre ? ", " + t.centre : "");
    const nm = (t.student_name || "Your student");
    if (d === 7 && mins >= 9 * 60 && mins < 20 * 60) { kind = "t7d"; title = "Your " + type + " is in 1 week"; sBody = when + ". Keep practising and ask your instructor what to work on."; iBody = nm + "'s " + type + " is in 1 week: " + when + "."; }
    else if (d === 2 && mins >= 9 * 60 && mins < 20 * 60) { kind = "t2d"; title = "Your " + type + " is in 2 days"; sBody = when + ". Check your ID, glasses if you need them, and your route plan."; iBody = nm + "'s " + type + " is in 2 days: " + when + "."; }
    else if (d === 1 && mins >= 18 * 60 && mins < 21 * 60) { kind = "t1d"; title = "Your " + type + " is tomorrow"; sBody = when + ". Get an early night. Bring your provisional licence" + (t.test_type === "theory" ? " and your booking confirmation." : " and your theory pass certificate."); iBody = nm + "'s " + type + " is tomorrow: " + when + "."; }
    else if (d === 0) { const testMin = time ? Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5)) : 0, until = time ? testMin - 60 : 9 * 60 + 30; if (mins < until) { kind = "t0d"; title = "Good luck today!"; sBody = "Your " + type + (time ? " is at " + time : " is today") + (t.centre ? ", " + t.centre : "") + ". Stay calm, take your time, and drive the way you have practised."; iBody = nm + "'s " + type + " is today" + (time ? " at " + time : "") + (t.centre ? ", " + t.centre : "") + "."; } }
    if (!kind) continue;
    const key = kind + ":" + t.test_date + " " + time, ttl = 12 * 60;
    if (t.student_account_id && !done.has(t.id + "|student|" + key)) out.push({ test_id: t.id, to: t.student_account_id, who: "student", key, title, body: sBody, url: "/student.html", tag: "test-" + t.id, ttlMin: ttl });
    if (t.instructor_id && !done.has(t.id + "|instructor|" + key)) out.push({ test_id: t.id, to: t.instructor_id, who: "instructor", key, title: "Test reminder", body: iBody, url: "/dashboard.html", tab: "tests", tag: "test-" + t.id, ttlMin: ttl });
  }
  return out;
}
// ---- TESTPLAN-END ------------------------------------------------------------------------------------------------

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json" } });
  try {
    let body: any = {};
    try { body = await req.json(); } catch (_) { body = {}; }
    const dry = body && body.dry_run === true;
    const sb = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

    const now = new Date();
    const today = londonDate(now), tomorrow = londonDate(new Date(now.getTime() + 24 * 3600 * 1000));
    const { data: lessons, error } = await sb.from("lessons").select("id,instructor_id,lesson_date,start_time,duration_hours,student_name,full_name,pickup_address,lesson_type,student_account_id").in("lesson_date", [today, tomorrow]).not("instructor_id", "is", null);
    if (error) throw new Error("lessons: " + error.message);
    const ids = (lessons || []).map((l: any) => l.id);
    let sent: Sent[] = [];
    if (ids.length) {
      const r = await sb.from("lesson_reminders").select("lesson_id,reminder_type,sent_at").in("lesson_id", ids);
      if (r.error) throw new Error("lesson_reminders: " + r.error.message);
      sent = (r.data || []).filter((x: any) => typeof x.reminder_type === "string" && (x.reminder_type.startsWith("push") || x.reminder_type.startsWith("spush") || x.reminder_type.startsWith("sconfirm")));
    }
    // which lessons the student has already confirmed (if this lookup fails, students are simply asked to confirm)
    try {
      if (ids.length) {
        const c = await sb.from("lesson_confirmations").select("lesson_id,student_confirmed").in("lesson_id", ids);
        const done = new Set((c.data || []).filter((x: any) => x.student_confirmed).map((x: any) => x.lesson_id));
        for (const l of (lessons || []) as any[]) l.student_confirmed = done.has(l.id);
      }
    } catch (_) { /* ignore */ }
    const plans = planReminders(now, lessons || [], sent);
    // driving-test reminders due now (needs the student_tests and test_reminders tables; if they do not exist yet this is simply skipped)
    let tp: TestPlan[] = [], testsOk = false;
    try {
      const upTo = londonDate(new Date(now.getTime() + 8 * 86400000));
      const tr = await sb.from("student_tests").select("id,instructor_id,student_account_id,student_name,test_type,test_date,test_time,centre,status").eq("status", "booked").gte("test_date", today).lte("test_date", upTo);
      if (!tr.error && (tr.data || []).length) {
        const sr = await sb.from("test_reminders").select("test_id,who,reminder_key").in("test_id", (tr.data || []).map((x: any) => x.id));
        testsOk = !sr.error;
        tp = planTestReminders(now, tr.data as any[], sr.error ? [] : (sr.data || []) as any[]);
      }
    } catch (e: any) { console.warn("test reminders skipped:", e && e.message); }
    if (dry) return json({ ok: true, dry_run: true, checked: (lessons || []).length, would_send: plans.map((p) => ({ lesson_id: p.lesson_id, instructor_id: p.instructor_id, to: p.to, who: p.who, type: p.type, title: p.title, body: p.body })), test_reminders: tp.map((p) => ({ test_id: p.test_id, who: p.who, key: p.key, title: p.title, body: p.body })) });

    let delivered = 0;
    for (const p of plans) {
      // record FIRST: if recording fails we skip the send, so nobody is ever alerted twice
      const ins = await sb.from("lesson_reminders").insert([{ lesson_id: p.lesson_id, instructor_id: p.instructor_id, reminder_type: p.key, sent_at: new Date().toISOString() }]);
      if (ins.error) { console.warn("reminder not recorded, skipped:", ins.error.message); continue; }
      try {
        const res = await fetch(SUPABASE_URL + "/functions/v1/send-push", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: "Bearer " + SUPABASE_SERVICE_KEY },
          body: JSON.stringify({ instructor_id: p.to, title: p.title, body: p.body, url: p.url, tab: p.who === "instructor" ? "cal" : undefined, tag: p.tag, sound: "drivesq-reminder.wav", ttl: Math.max(60, Math.floor(p.minsUntil * 60)) }),
        });
        const out = await res.json().catch(() => ({}));
        if (out && out.ok) delivered++;
      } catch (e: any) { console.warn("send-push failed:", e && e.message); }
    }
    // driving-test reminders: sent after the lesson reminders (plan made above)
    let testDelivered = 0;
    if (testsOk) for (const p of tp) {
      const ins = await sb.from("test_reminders").insert([{ test_id: p.test_id, who: p.who, reminder_key: p.key, sent_at: new Date().toISOString() }]);
      if (ins.error) continue;   // record first: never alert twice
      try {
        const res = await fetch(SUPABASE_URL + "/functions/v1/send-push", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + SUPABASE_SERVICE_KEY }, body: JSON.stringify({ instructor_id: p.to, title: p.title, body: p.body, url: p.url, tab: p.tab, tag: p.tag, ttl: p.ttlMin * 60 }) });
        const out = await res.json().catch(() => ({})); if (out && out.ok) testDelivered++;
      } catch (e: any) { console.warn("test reminder push failed:", e && e.message); }
    }
    return json({ ok: true, checked: (lessons || []).length, planned: plans.length, delivered, test_reminders: { planned: tp.length, delivered: testDelivered } });
  } catch (e: any) {
    return json({ ok: false, error: String(e && e.message || e) }, 500);
  }
});
