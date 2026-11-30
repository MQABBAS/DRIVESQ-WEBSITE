// lesson-reminders: who gets which reminder, when, and exactly what it says. Pure logic, nothing is sent.
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { stripTypeScriptTypes } from "node:module";
import { execFileSync } from "node:child_process";

let fails = 0;
const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fails++; };
const src = readFileSync(new URL("../../supabase/functions/lesson-reminders/index.ts", import.meta.url), "utf8");
const dir = mkdtempSync(join(tmpdir(), "rem-"));

const whole = stripTypeScriptTypes(src.replace(/^import .*$/gm, ""));
writeFileSync(join(dir, "whole.mjs"), whole);
try { execFileSync(process.execPath, ["--check", join(dir, "whole.mjs")]); ok(true, "the whole function file has no syntax errors"); } catch (e) { ok(false, "syntax: " + e.message.slice(0, 200)); }

const block = src.slice(src.indexOf("// ---- PLAN-BEGIN"), src.indexOf("// ---- PLAN-END"));
writeFileSync(join(dir, "plan.mts"), stripTypeScriptTypes('const TZ = "Europe/London";\n' + block + "\nexport { planReminders, londonToUtc, londonDate, untilText, londonMinutesOfDay };"));
const m = await import(join(dir, "plan.mts"));

const L = (id, date, time, extra = {}) => ({ id, instructor_id: "i1", lesson_date: date, start_time: time, duration_hours: 2, student_name: "Alex Taylor", pickup_address: "14 Oak Street, M20 1AA", lesson_type: "Manual", ...extra });
const at = (iso) => new Date(iso);
const plan = (now, lessons, sent = []) => m.planReminders(at(now), lessons, sent);

// --- UK time handling
ok(m.londonToUtc("2026-11-30", "10:00").toISOString() === "2026-11-30T10:00:00.000Z", "winter: a 10:00 lesson starts at 10:00 UTC");
ok(m.londonToUtc("2027-07-01", "10:00").toISOString() === "2027-07-01T09:00:00.000Z", "summer: a 10:00 lesson starts at 09:00 UTC (BST)");
ok(m.londonToUtc("2027-03-29", "08:00").toISOString() === "2027-03-29T07:00:00.000Z", "the day after clocks go forward: 08:00 is 07:00 UTC");
ok(m.londonToUtc("2026-10-25", "08:00").toISOString() === "2026-10-25T08:00:00.000Z", "the day clocks go back: 08:00 is 08:00 UTC");
ok(m.londonDate(at("2026-11-30T23:30:00Z")) === "2026-11-30" && m.londonDate(at("2027-07-01T23:30:00Z")) === "2027-07-02", "the UK date is right near midnight in winter and summer");

// --- the 3-hour reminder
let p = plan("2026-11-30T06:55:00Z", [L("a", "2026-11-30", "10:00:00")]);
ok(p.length === 1 && p[0].type === "push3h", "about 3 hours before: one reminder, type 3h");
ok(p[0].title === "Lesson at 10:00 · in 3 hrs", "title is exact: \"" + p[0].title + "\"");
ok(p[0].body === "Alex Taylor · 2 hrs · Manual\nPickup: 14 Oak Street, M20 1AA\nGet ready: car checked, L plates on, ADI/PDI badge displayed. Ask to see their licence.", "body is exact: \"" + p[0].body.split("\n").slice(0, 2).join(" / ") + "\"");
ok(plan("2026-11-30T06:45:00Z", [L("a", "2026-11-30", "10:00:00")]).length === 0, "more than 190 minutes away: nothing yet");
// --- the 1-hour reminder
p = plan("2026-11-30T09:02:00Z", [L("a", "2026-11-30", "10:00:00")]);
ok(p.length === 1 && p[0].type === "push1h" && p[0].title === "Lesson at 10:00 · in 1 hr", "about 1 hour before: type 1h, \"" + (p[0] && p[0].title) + "\"");
p = plan("2026-11-30T09:20:00Z", [L("a", "2026-11-30", "10:00:00")]);
ok(p[0].title === "Lesson at 10:00 · in 40 min", "40 minutes away reads \"in 40 min\"");
// --- accuracy of the countdown
ok(["in 5 min", "in 5 min"].includes(m.untilText(2)) && m.untilText(63) === "in 1 hr" && m.untilText(75) === "in 1 hr 15 min" && m.untilText(47) === "in 45 min" && m.untilText(90) === "in 1 hr 30 min" && m.untilText(120) === "in 2 hrs" && m.untilText(185) === "in 3 hrs", "countdown wording: 63 -> 1 hr, 75 -> 1 hr 15 min, 47 -> 45 min, 90 -> 1 hr 30 min, 120 -> 2 hrs, 185 -> 3 hrs");

// --- never twice
const sentAt = (type, iso, slot = ":2026-11-30 10:00") => [{ lesson_id: "a", reminder_type: type + slot, sent_at: iso }];
ok(plan("2026-11-30T07:05:00Z", [L("a", "2026-11-30", "10:00:00")], sentAt("push3h", "2026-11-30T06:55:00Z")).length === 0, "a reminder already sent is never sent again");
ok(plan("2026-11-30T09:02:00Z", [L("a", "2026-11-30", "10:00:00")], sentAt("push3h", "2026-11-30T06:55:00Z")).length === 1, "the 1-hour reminder still goes after the 3-hour one was sent earlier");
ok(plan("2026-11-30T09:02:00Z", [L("a", "2026-11-30", "10:00:00")], [...sentAt("push3h", "2026-11-30T06:55:00Z"), ...sentAt("push1h", "2026-11-30T09:00:00Z")]).length === 0, "both sent: nothing more");
ok(plan("2026-11-30T09:02:00Z", [L("a", "2026-11-30", "10:00:00")], sentAt("push3h", "2026-11-30T08:30:00Z")).length === 0, "two alerts are never closer than 75 minutes");

// --- a MOVED lesson is reminded again for its new time (the old reminders belong to the old time)
ok(plan("2026-11-30T11:55:00Z", [L("a", "2026-11-30", "15:00:00")], sentAt("push3h", "2026-11-30T06:55:00Z")).length === 1, "a lesson moved from 10:00 to 15:00 gets fresh reminders for 15:00")
ok(plan("2026-11-30T07:10:00Z", [L("a", "2026-11-30", "10:00:00")], sentAt("push3h", "2026-11-30T06:55:00Z")).length === 0, "...while an unmoved lesson is not reminded again")
p = plan("2026-11-30T06:55:00Z", [L("a", "2026-11-30", "10:00:00")]);
ok(p[0].key === "push3h:2026-11-30 10:00", "the record is kept against the start time: " + p[0].key);

// --- not for lessons that already started or are far away
ok(plan("2026-11-30T10:05:00Z", [L("a", "2026-11-30", "10:00:00")]).length === 0, "no reminder once the lesson has started");
ok(plan("2026-11-30T06:55:00Z", [L("a", "2026-11-30", "15:00:00")]).length === 0, "no reminder 8 hours ahead");

// --- quiet hours
ok(plan("2026-11-30T05:00:00Z", [L("a", "2026-11-30", "07:30:00")]).length === 0, "nothing before 06:30 (a 07:30 lesson is not announced at 05:00)");
p = plan("2026-11-30T06:30:00Z", [L("a", "2026-11-30", "07:30:00")]);
ok(p.length === 1 && p[0].title === "Lesson at 07:30 · in 1 hr", "an early lesson is announced at 06:30, with the true time left: \"" + (p[0] && p[0].title) + "\"");
ok(plan("2026-11-30T22:40:00Z", [L("a", "2026-11-30", "23:30:00")]).length === 0, "nothing after 22:30");
p = plan("2026-11-30T22:00:00Z", [L("a", "2026-12-01", "00:30:00")]);
ok(p.length === 1 && p[0].title === "Lesson at 00:30 tomorrow · in 2 hrs 30 min", "a just-after-midnight lesson says \"tomorrow\": \"" + (p[0] && p[0].title) + "\"");

// --- summer clocks: same lesson, true countdown
p = plan("2027-07-01T05:55:00Z", [L("a", "2027-07-01", "10:00:00")]);
ok(p.length === 1 && p[0].title === "Lesson at 10:00 · in 3 hrs", "summer (BST): a 10:00 lesson is still announced 3 hrs ahead, not 4");

// --- missing details never produce a broken alert
p = plan("2026-11-30T09:02:00Z", [L("a", "2026-11-30", "10:00:00", { pickup_address: "", student_name: null, full_name: "Sam Lee", duration_hours: 1, lesson_type: null })]);
ok(p[0].body === "Sam Lee · 1 hr\nPickup: address not set\nGet ready: car checked, L plates on, ADI/PDI badge displayed. Ask to see their licence.", "missing address / name / type are handled: \"" + p[0].body.split("\n").slice(0, 2).join(" / ") + "\"");
ok(plan("2026-11-30T09:02:00Z", [L("a", "2026-11-30", null), L("b", "2026-11-30", "garbage"), L("c", "2026-11-30", "10:00:00", { instructor_id: null })]).length === 0, "lessons with no time, a bad time or no instructor are skipped quietly");

// --- several lessons: each is told separately, to its own instructor
p = plan("2026-11-30T09:02:00Z", [L("a", "2026-11-30", "10:00:00"), L("b", "2026-11-30", "10:00:00", { instructor_id: "i2", student_name: "Priya Shah" })]);
ok(p.length === 2 && p[0].instructor_id === "i1" && p[1].instructor_id === "i2" && p[0].tag !== p[1].tag, "two instructors, two alerts, separate tags (one never replaces the other)");

// --- students get a reminder too (only when the lesson is linked to a student account)
{
  const S = (extra = {}) => L("s1", "2026-11-30", "10:00:00", { student_account_id: "acc-1", student_confirmed: true, ...extra });
  let q = plan("2026-11-30T07:00:00Z", [S()]);
  ok(q.length === 2 && q.some((x) => x.who === "instructor" && x.to === "i1") && q.some((x) => x.who === "student" && x.to === "acc-1" && x.url === "/student.html"), "a linked lesson gives one reminder to the instructor and one to the student");
  const st = q.find((x) => x.who === "student");
  ok(/provisional licence/.test(st.body) && /5 minutes early/.test(st.body), "the student reminder says to bring their provisional licence and be ready early");
  ok(/^Your lesson is at 10:00 · in 3 hrs/.test(st.title) && /Pickup: 14 Oak Street/.test(st.body) && st.key === "spush3h:2026-11-30 10:00", "the student's wording and its own record key: " + JSON.stringify(st.title));
  q = plan("2026-11-30T07:00:00Z", [S({ student_account_id: null })]);
  ok(q.length === 1 && q[0].who === "instructor", "no student account linked: only the instructor is reminded");
  // the instructor's reminder having gone must not stop the student's (and the other way round)
  q = plan("2026-11-30T07:01:00Z", [S()], [{ lesson_id: "s1", reminder_type: "push3h:2026-11-30 10:00", sent_at: "2026-11-30T07:00:00Z" }]);
  ok(q.length === 1 && q[0].who === "student", "instructor already reminded: the student's still goes");
  q = plan("2026-11-30T07:01:00Z", [S()], [{ lesson_id: "s1", reminder_type: "push3h:2026-11-30 10:00", sent_at: "2026-11-30T07:00:00Z" }, { lesson_id: "s1", reminder_type: "spush3h:2026-11-30 10:00", sent_at: "2026-11-30T07:00:00Z" }]);
  ok(q.length === 0, "both already reminded: nothing is sent twice");
  q = plan("2026-11-30T08:55:00Z", [S()], [{ lesson_id: "s1", reminder_type: "push3h:2026-11-30 10:00", sent_at: "2026-11-30T07:00:00Z" }, { lesson_id: "s1", reminder_type: "spush3h:2026-11-30 10:00", sent_at: "2026-11-30T07:00:00Z" }]);
  ok(q.length === 2 && q.every((x) => x.type === "push1h"), "an hour before, both get the 1-hour reminder");
  q = plan("2026-11-30T05:00:00Z", [S({ start_time: "07:30:00" })]);
  ok(q.length === 0, "quiet hours (before 06:30) still apply to students");
}

// --- confirm nudges
{
  const S = (extra = {}) => L("c1", "2026-12-01", "10:00:00", { student_account_id: "acc-1", ...extra });
  let q = plan("2026-11-30T18:00:00Z", [S()]);
  ok(q.length === 1 && q[0].who === "student" && q[0].key === "sconfirm:2026-12-01 10:00" && /^Please confirm your lesson tomorrow at 10:00/.test(q[0].title), "evening before, unconfirmed: the student is asked to confirm (" + (q[0] && q[0].title) + ")");
  q = plan("2026-11-30T18:00:00Z", [S({ student_confirmed: true })]);
  ok(q.length === 0, "already confirmed: no nudge");
  q = plan("2026-11-30T18:00:00Z", [S()], [{ lesson_id: "c1", reminder_type: "sconfirm:2026-12-01 10:00", sent_at: "2026-11-30T17:30:00Z" }]);
  ok(q.length === 0, "the nudge is sent once only");
  q = plan("2026-11-30T14:00:00Z", [S()]);
  ok(q.length === 0, "not before 17:00");
  q = plan("2026-12-01T07:00:00Z", [S()]);
  const st = q.find((x) => x.who === "student");
  ok(st && /^Please confirm: lesson at 10:00 · in 3 hrs/.test(st.title) && /Tap to confirm/.test(st.body), "on the day, still unconfirmed: the 3-hour reminder asks them to confirm");
  q = plan("2026-12-01T07:00:00Z", [S({ student_confirmed: true })]);
  ok(/^Your lesson is at 10:00/.test(q.find((x) => x.who === "student").title), "confirmed: the normal reminder wording");
}

console.log(fails ? "FAILED" : "ALL PASS");
process.exit(fails ? 1 : 0);
