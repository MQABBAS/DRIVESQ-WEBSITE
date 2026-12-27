// The automatic Google Ads file (supabase/functions/google-ads-feed) gives Google the same rows as the admin button.
import * as F from "../../supabase/functions/google-ads-feed/feed.mjs";
import fs from "fs"; import vm from "vm";
let f = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) f++; };
const D = 864e5, now = Date.parse("2027-01-11T09:00:00Z"), iso = t => new Date(t).toISOString();
const wl = [
  { student_name: "Ali Khan", student_phone: "+447700900111", created_at: iso(now - 10 * D), notes: "Source: Google Ads\nGoogle click: gclid:AAA111 @ " + iso(now - 10 * D) },
  { student_name: "Sara Ali", student_phone: "07700900222", created_at: iso(now - 9 * D), notes: "Google click: gclid:BBB222 @ " + iso(now - 9 * D) },
  { student_name: "Tom H", student_phone: "07700900333", created_at: iso(now - 8 * D), notes: "Google click: gbraid:CCC333 @ " + iso(now - 8 * D) },
  { student_name: "Old One", student_phone: "07700900444", created_at: iso(now - 95 * D), notes: "Google click: gclid:DDD444 @ " + iso(now - 95 * D) },
  { student_name: "Ali Khan", student_phone: "07700 900111", created_at: iso(now - 9 * D), notes: "Google click: gclid:AAA111 @ " + iso(now - 10 * D) },
  { student_name: "Franchise Learner", student_phone: "07700900555", created_at: iso(now - 7 * D), notes: "Google click: gclid:EEE555 @ " + iso(now - 7 * D) },
  { student_name: "Undone", student_phone: "07700900666", created_at: iso(now - 7 * D), notes: "Google click: gclid:FFF666 @ " + iso(now - 7 * D) }];
const refs = [
  { student_name: "Ali Khan", student_phone: "07700900111", amount: 30, instructor_id: 1, flag_color: "green", admin_notes: "5 Jan 2027 · ✅ Booked — confirmed by admin", created_at: iso(now - 9 * D) },
  { student_name: "Sara Ali", student_phone: "07700900222", amount: 30, instructor_id: 1, flag_color: "red", admin_notes: "", created_at: iso(now - 8 * D) },
  { student_name: "Tom H", student_phone: "07700900333", amount: 30, instructor_id: 1, is_paid: true, created_at: iso(now - 7 * D) },
  { student_name: "Franchise Learner", student_phone: "07700900555", amount: 25, instructor_id: 9, flag_color: "green", admin_notes: "8 Jan 2027 · ✅ Booked — confirmed by instructor", created_at: iso(now - 6 * D) },
  { student_name: "Undone", student_phone: "07700900666", amount: 30, instructor_id: 1, flag_color: "green", admin_notes: "8 Jan 2027 · ✅ Booked — confirmed by admin\n9 Jan 2027 · ↩️ Booked mark removed by admin", created_at: iso(now - 6 * D) }];
const r = F.rows(wl, refs, { now, franchise: new Set(["9"]), fee: 30 });
ok(r.map(x => x.gclid).join() === "AAA111,EEE555", "only booked learners with a gclid, each click once: " + r.map(x => x.gclid).join());
ok(F.ukTime(r[0].at) === "2027-01-05 12:00:00", "time = the day it was confirmed ✅, noon UK");
ok(r[0].value === 30 && r[1].value === 30, "value = referral fee; franchise learner still worth the default fee");
const c = F.csv(r).trim().split("\n");
ok(c[0] === "Parameters:TimeZone=Europe/London" && c[1] === "Google Click ID,Conversion Name,Conversion Time,Conversion Value,Conversion Currency", "Google's header");
ok(c[2] === "AAA111,Learner booked (DriveSQ),2027-01-05 12:00:00,30.00,GBP", "row: " + c[2]);
ok(!/07700|Ali|Khan/.test(F.csv(r)), "no names or phone numbers in the file");
ok(F.csv([]).trim().split("\n").length === 2, "nothing booked: header only (Google accepts it)");
// same booked rule as admin.html
const html = fs.readFileSync("admin.html", "utf8");
const src = html.match(/const REF_CONFIRM_MK=[^\n]*\n/)[0] + html.match(/function _refAdminBooked\(r\)\{[\s\S]*?\n\}/)[0];
const ctx = {}; vm.createContext(ctx); vm.runInContext(src + ";this.b=_refAdminBooked", ctx);
ok(refs.every(x => ctx.b(x) === F.booked(x)) && [{ flag_color: "green", reply_status: "booked" }, { flag_color: "green" }, { is_credit: true, is_paid: true }].every(x => ctx.b(x) === F.booked(x)), "booked rule matches admin.html exactly");
const dm = F.csvDataManager(r).trim().split("\n");
ok(dm[0] === "Google Click ID,Conversion Time,Conversion Value,Conversion Currency" && dm[1] === "AAA111,2027-01-05 12:00:00+00:00,30.00,GBP", "Data Manager file: column names first, time with offset: " + dm[1]);
ok(F.ukTimeOffset(Date.parse("2027-07-05T11:00:00Z")) === "2027-07-05 12:00:00+01:00", "summer time shows +01:00");
const twice = F.rows([wl[0], { student_name: "", student_phone: wl[0].student_phone, created_at: wl[0].created_at, notes: "Google click: gclid:AAA111 @ " + iso(now - 10 * D) }], refs, { now });
ok(twice.length === 1, "a click in both the waiting list and the kept copy is counted once");
ok(F.rows([{ student_name: "Ali Khan", student_phone: "07700900111", created_at: iso(now - 10 * D), notes: "Google click: gclid:AAA111 @ " + iso(now - 10 * D) }], refs, { now }).length === 1, "booking removed from the list: the kept click still matches");
const idx = fs.readFileSync("supabase/functions/google-ads-feed/index.ts", "utf8");
ok(/same\(given\(req\), KEY\)/.test(idx) && /KEY\.length < 20/.test(idx), "the link needs the secret password");
console.log(f ? f + " FAILED" : "ALL PASS"); process.exit(f ? 1 : 0);
