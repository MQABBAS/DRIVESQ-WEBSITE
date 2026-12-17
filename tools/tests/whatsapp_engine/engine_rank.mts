// Ranking / priority tests. Run with tools/tests/whatsapp_engine/run_rank.sh (uses its own temp dir).
import "__FN2__";
import fs from "node:fs";
import vm from "node:vm";
const h = globalThis.__h, mk = (body) => new Request("https://f/whatsapp", { method: "POST", headers: { "x-admin-key": "adm" }, body: JSON.stringify(body) });
const call = async (b) => (await (await h(mk(b))).json());
const ok = (c, m) => console.log((c ? "PASS " : "FAIL ") + m);
const I = (id, name, pc, extra = {}) => ({ id, full_name: name, status: "approved", postcode: pc, area: pc, phone: "07700" + String(900000 + globalThis.SEQ++).slice(-6), car_type: "Both", instructor_model: "referral", coverage_postcodes: "M13", ...extra });
const mon = () => globalThis.__waTest.mondayLondon().getTime();
const dstr = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/London" });
const bookedRefs = (iid, n, tag = "b") => Array.from({ length: n }, (_, k) => ({ id: tag + iid + k, instructor_id: iid, student_name: "B" + k, created_at: new Date(mon() + 60000).toISOString(), flag_color: "green", reply_status: "booked", admin_notes: dstr + " · ✅ Booked — confirmed by admin", is_cancelled: false, is_credit: false }));
const baseCfg = { enabled: true, mode: "assign", anytime: true, directMiles: 0, franchiseMin: 0, fairnessMiles: 0, autoMiles: 0, autoAssignAfterMinutes: 0, priorityMiles: 3, shortfallMiles: 2, since: new Date(Date.now() - 2 * 864e5).toISOString(), adminPhone: "07700900999" };
const setCfg = (x = {}) => { DB.growth_settings = DB.growth_settings.filter((g) => g.key !== "auto_assign_cfg"); DB.growth_settings.push({ key: "auto_assign_cfg", value: { ...baseCfg, ...x } }); };
const setPk = (v) => { DB.growth_settings = DB.growth_settings.filter((g) => g.key !== "packages"); if (v) DB.growth_settings.push({ key: "packages", value: v }); };
const setTraits = (v) => { DB.growth_settings = DB.growth_settings.filter((g) => g.key !== "instructor_traits"); DB.growth_settings.push({ key: "instructor_traits", value: v }); };
DB.growth_settings = []; DB.referrals = []; DB.auto_assign_jobs = []; DB.waiting_list = [];
const sim = async (pc = "M13 9AA", extra = {}) => call({ action: "simulate", postcode: pc, type: "Manual", ...extra });
const names = (r) => (r.list || []).map((x) => x.name);
const ph = () => "07700" + String(900000 + globalThis.SEQ++).slice(-6);
const W = (name, pc, extra = {}) => ({ id: "w" + (globalThis.SEQ++), student_name: name, student_phone: ph(), postcode: pc, lesson_type: "Manual", status: "waiting", created_at: new Date(Date.now() - 3600e3).toISOString(), notes: "[WEB] Email: x@x.com\n", ...extra });

// Students at M13 9AA. Near = M13 0PG (~0.4 mi), Plat = M14 0AA (~1.5 mi), PlatFar = M33 0AA (~6.8 road miles: inside the 8 mile limit, outside Platinum's 5)
const NEAR = I("n1", "Near Normal", "M13 0PG"), PLAT = I("p1", "Plat Penny", "M14 0AA"), PLATFAR = I("p2", "Far Platinum", "M33 0AA");

console.log("== 1. owed Platinum with 4 booked is NOT pushed last by the weekly limit (4) ==");
setCfg(); setPk({ by: { p1: { tier: "platinum", active: true } }, tiers: {} }); setTraits({});
DB.instructors = [NEAR, PLAT]; DB.referrals = bookedRefs("p1", 4);
let r = await sim(); let pl = r.list.find((x) => x.name === "Plat Penny");
ok(r.list[0].name === "Plat Penny" && pl.owed && !(pl.over || []).length, "Platinum (min 7, 4 booked) is owed, not over the weekly limit, and first: " + names(r).join(", "));
DB.referrals = bookedRefs("n1", 4); setPk(null);
r = await sim(); ok(r.list.at(-1).name === "Near Normal" && /given 4 this week/.test((r.list.at(-1).over || []).join()), "(control) a normal instructor given 4 this week IS still asked last");

console.log("== 2. Platinum within 5 miles is offered before a closer Normal instructor (neither over a limit, min 0) ==");
DB.referrals = []; setPk({ by: { p1: { tier: "platinum", active: true, min: 0 } }, tiers: {} });
r = await sim(); ok(names(r)[0] === "Plat Penny" && r.list[0].pkgPrio === true && r.best.name === "Plat Penny", "Platinum 1.5 mi ahead of Normal 0.4 mi: " + names(r).join(", ") + " | " + r.best.why);
setPk(null); r = await sim(); ok(names(r)[0] === "Near Normal", "(control) without the package the closer one is first");
setPk({ by: { p1: { tier: "gold", active: true, min: 0 } }, tiers: {} }); r = await sim(); ok(names(r)[0] === "Near Normal", "Gold has no priority: closest first");

console.log("== 3. priority never goes past the distance limit or the package radius ==");
DB.instructors = [NEAR, PLATFAR]; setPk({ by: { p2: { tier: "platinum", active: true, min: 0 } }, tiers: {} });
r = await sim(); const pf = r.list.find((x) => x.name === "Far Platinum");
ok(pf.dist > 5 && pf.dist <= 8 && !pf.pkgPrio && names(r)[0] === "Near Normal", "Platinum at " + pf.dist + " mi (beyond 5) gets no priority: " + names(r).join(", "));
setCfg({ confirmMiles: 6 }); r = await sim(); ok(r.best.name === "Near Normal" && !r.list.find((x) => x.name === "Far Platinum").within, "Platinum beyond the distance limit is never the pick");
setCfg(); DB.instructors = [NEAR, PLAT];
setTraits({ p1: { maxMiles: 1 } }); setPk({ by: { p1: { tier: "platinum", active: true, min: 0 } }, tiers: {} }); r = await sim(); ok(names(r)[0] === "Near Normal" && !r.list.find((x) => x.name === "Plat Penny").pkgPrio, "Platinum's own max-distance setting (1 mile) beats the priority"); setTraits({});

console.log("== 4. Platinum over a soft limit is still behind ==");
setPk({ by: { p1: { tier: "platinum", active: true, min: 0 } }, tiers: {} }); DB.referrals = bookedRefs("p1", 4);   // min 0: nothing owed, 4 booked = at the weekly limit
r = await sim(); ok(names(r)[0] === "Near Normal" && !r.list.find((x) => x.name === "Plat Penny").pkgPrio && r.list.find((x) => x.name === "Plat Penny").over.length > 0, "over-limit Platinum goes last: " + names(r).join(", "));
DB.referrals = [];

console.log("== 5. ties are deterministic (name, then id), not database order ==");
const T1 = I("t9", "Zed", "M13 0PG"), T2 = I("t1", "Abe", "M13 0PG"), T3 = I("t0", "Abe", "M13 0PG");
setPk(null); DB.instructors = [T1, T2, T3]; let a = names(await sim()).join(); const ids = async () => (await sim()).list.map((x) => x.name);
DB.instructors = [T3, T1, T2]; let b2 = names(await sim()).join(); DB.instructors = [T2, T3, T1]; let c2 = names(await sim()).join();
ok(a === "Abe,Abe,Zed" && a === b2 && a === c2, "same order whatever the database order: " + a + " / " + b2 + " / " + c2);
DB.instructors = [T1, T2, T3]; const rr = await sim(); ok(rr.list[0].name === "Abe" && rr.list[1].name === "Abe", "(names equal: the id settles it)");

console.log("== 6. postcode service hiccups give 'retry', not a silent drop or 'postcode not found' ==");
const realFetch = globalThis.fetch; globalThis.PCMODE = {};
globalThis.fetch = async (url, opts) => {
  const u = String(url);
  if (u.includes("postcodes.io")) { const c = decodeURIComponent(u.split("/").pop()).toUpperCase(), m = globalThis.PCMODE[c]; if (m === 429) return { ok: false, status: 429, json: async () => ({ error: "rate limited" }) }; if (m === 503) return { ok: false, status: 503, json: async () => ({}) }; if (m === "ok") return { ok: true, status: 200, json: async () => ({ result: { latitude: 53.4655, longitude: -2.2145 } }) }; }
  return realFetch(url, opts);
};
setCfg(); DB.instructors = [NEAR]; DB.waiting_list = [W("Rate Limited Rae", "ZZ1 1AA")]; DB.auto_assign_jobs = []; DB.admin_attention = [];
PCMODE.ZZ11AA = 429; let res = (await call({ action: "auto_assign", dry: true })).results[0];
ok(res.action === "retry", "student postcode answered 429 -> retry (" + res.action + ")");
let live = await call({ action: "auto_assign", cron: true }); res = live.results[0];
ok(res.action === "retry" && !DB.auto_assign_jobs.some((j) => j.state === "attention") && !(DB.admin_attention || []).some((x) => x.kind === "postcode"), "real run: retry, the booking is not parked as a bad postcode and the admin is not alerted about it");
DB.auto_assign_jobs = [];
PCMODE.ZZ11AA = "ok"; res = (await call({ action: "auto_assign", dry: true })).results[0];
ok(res.action !== "retry" && res.action !== "attention", "the 429 was not cached: next run finds the postcode (" + res.action + ")");
const FLAKY = I("f1", "Flaky Postcode", "ZZ2 2AA"); DB.instructors = [NEAR, FLAKY]; DB.waiting_list = [W("Instr Hiccup Ian", "M13 9AA")]; DB.auto_assign_jobs = [];
PCMODE.ZZ22AA = 503; res = (await call({ action: "auto_assign", dry: true })).results[0];
ok(res.action === "retry", "an INSTRUCTOR's postcode lookup failing -> whole booking retried, instructor not silently dropped (" + res.action + ")");
const s503 = await sim(); ok(s503.error && !(s503.skipped || []).some((x) => x.name === "Flaky Postcode"), "simulate reports the hiccup instead of listing them as 'could not be found'");
PCMODE.ZZ22AA = "ok"; res = (await call({ action: "auto_assign", dry: true })).results[0]; ok(res.action === "offer" || res.action === "assign", "recovered: the booking is ranked normally (" + res.action + ")");
PCMODE = globalThis.PCMODE = {}; globalThis.fetch = realFetch;

console.log("== 7. autoMiles 0 never assigns straight away (even at 0.0 miles) ==");
DB.instructors = [I("s1", "Same Postcode", "M13 9AA")]; DB.waiting_list = [W("Doorstep Dan", "M13 9AA")]; DB.auto_assign_jobs = []; DB.referrals = [];
setCfg({ autoMiles: 0 }); res = (await call({ action: "auto_assign", dry: true })).results[0]; ok(res.dist === 0 && res.action === "offer", "autoMiles 0, student at 0.0 miles -> offer, not assign (" + res.action + ")");
let sm = await sim(); ok(sm.best && sm.best.dist === 0 && sm.best.direct === false, "simulate agrees: not direct");
setCfg({ autoMiles: 0, mode: "suggest" }); res = (await call({ action: "auto_assign", dry: true })).results[0]; ok(/would offer to/.test(JSON.stringify(res) + (res.reason || "")) || res.action === "suggest" || res.action === "offer", "suggest mode never says 'assign' at autoMiles 0 (" + res.action + ")");
setCfg({ autoMiles: 0 }); DB.auto_assign_jobs = []; live = await call({ action: "auto_assign", cron: true }); ok(live.results[0].action === "offered" && !DB.referrals.length, "real run: offered, no referral created without asking");
setCfg({ autoMiles: 3 }); DB.auto_assign_jobs = []; DB.waiting_list = [W("Doorstep Dee", "M13 9AA")]; res = (await call({ action: "auto_assign", dry: true })).results[0]; ok(res.action === "assign", "autoMiles 3 still assigns straight away within 3 miles (" + res.action + ")");

console.log("== 8. dates use the UK day, not the UTC day ==");
const realNow = Date.now; Date.now = () => Date.parse("2026-06-30T23:30:00Z");   // 00:30 on 1 July in London, still 30 June in UTC
setCfg(); DB.instructors = [I("d1", "Holiday Hal", "M13 0PG")]; DB.referrals = [];
setTraits({ d1: { pausedUntil: "2026-06-30" } }); let sk = await sim(); ok(!(sk.skipped || []).some((x) => /paused/.test(x.why)) && names(sk).includes("Holiday Hal"), "paused until 30 June is over at 00:30 on 1 July (UK)");
setTraits({ d1: { pausedUntil: "2026-07-01" } }); sk = await sim(); ok((sk.skipped || []).some((x) => /paused until 2026-07-01/.test(x.why)), "paused until 1 July is still paused on 1 July (UK)");
setTraits({}); setPk({ by: { d1: { tier: "silver", active: true, start: "2026-07-01" } }, tiers: {} }); sk = await sim(); ok(names(sk).includes("Holiday Hal"), "a package starting on the UK date today has started");
setPk({ by: { d1: { tier: "silver", active: true, start: "2026-07-02" } }, tiers: {} }); sk = await sim(); ok((sk.skipped || []).some((x) => /has not started|starts 2026-07-02/.test(x.why)), "a package starting tomorrow (UK) has not started");
Date.now = realNow;

console.log("== 9. a future package start is not overridden by an earlier franchise start (frStart) ==");
const fut = new Date(Date.now() + 20 * 864e5).toISOString().slice(0, 10), past = new Date(Date.now() - 60 * 864e5).toISOString().slice(0, 10);
setCfg(); DB.instructors = [I("d1", "Holiday Hal", "M13 0PG")]; setPk({ by: { d1: { tier: "gold", active: true, start: fut } }, tiers: {}, frStart: { d1: past } });
sk = await sim(); ok((sk.skipped || []).some((x) => x.name === "Holiday Hal" && /starts/.test(x.why)), "package start in the future + frStart in the past -> not started: " + JSON.stringify(sk.skipped));
setPk({ by: { d1: { tier: "gold", active: true, start: past } }, tiers: {}, frStart: { d1: past } }); sk = await sim(); ok(names(sk).includes("Holiday Hal"), "both dates passed -> started");

console.log("== 10. rebook: a paused or wrong-gearbox previous instructor falls back to normal ranking ==");
const OLD = I("o1", "Old Instructor", "M13 0PG"), ALT = I("o2", "Alt Instructor", "M14 0AA");
DB.instructors = [OLD, ALT]; setPk(null); setCfg({ since: new Date(Date.now() - 5 * 864e5).toISOString() });
const phn = "07911222333"; DB.referrals = [{ id: "ro1", instructor_id: "o1", student_name: "Again Annie", student_phone: phn, created_at: new Date(Date.now() - 2 * 864e5).toISOString(), is_cancelled: false, is_credit: false, flag_color: null }];
DB.waiting_list = [W("Again Annie", "M13 9AA", { student_phone: phn })]; DB.auto_assign_jobs = []; setTraits({ o1: { pausedUntil: "2099-01-01" } });
let rb = await call({ action: "auto_assign", cron: true }); res = rb.results[0];
ok(res.instructor === "Alt Instructor" && res.action === "offered", "paused previous instructor -> offered to the next best (" + res.action + " " + res.instructor + ")");
setTraits({}); DB.instructors = [{ ...OLD, car_type: "Manual" }, ALT]; DB.auto_assign_jobs = []; DB.waiting_list = [W("Again Auto", "M13 9AA", { student_phone: phn, lesson_type: "Automatic", notes: "[WEB] Email: x@x.com\nGearbox: Automatic" })];
rb = await call({ action: "auto_assign", cron: true }); res = rb.results[0]; ok(res.instructor === "Alt Instructor", "previous instructor teaches manual only, student wants automatic -> normal ranking (" + res.instructor + ")");
DB.instructors = [OLD, ALT]; DB.auto_assign_jobs = []; DB.waiting_list = [W("Again Annie", "M13 9AA", { student_phone: phn })]; rb = await call({ action: "auto_assign", cron: true }); ok(rb.results[0].instructor === "Old Instructor", "(control) an eligible previous instructor still gets their student back");

console.log("== 11. road-distance fallback is straight line x 1.3 for everyone ==");
setCfg(); DB.instructors = [NEAR]; DB.referrals = []; r = await sim();
const crowM13 = (() => { const R = 3958.8, d = (x) => x * Math.PI / 180, [a1, o1, a2, o2] = [53.4650, -2.2150, 53.4600, -2.2200], dA = d(a2 - a1), dO = d(o2 - o1), a = Math.sin(dA / 2) ** 2 + Math.cos(d(a1)) * Math.cos(d(a2)) * Math.sin(dO / 2) ** 2; return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)); })();
ok(Math.abs(r.list[0].dist - Math.round(crowM13 * 1.3 * 10) / 10) < 0.11, "OSRM down: " + r.list[0].dist + " mi = straight line " + crowM13.toFixed(2) + " x 1.3");

console.log("== 12. admin settings: a blank '(0 = off)' box saves 0, never 5 or 35 ==");
const src = fs.readFileSync("__ROOT__/admin-autoassign.js", "utf8");
ok(!/n\('aaAuto', 5\)/.test(src) && !/n\('aaAuto35', 35\)/.test(src), "the hidden 5 mile / 35 minute fallbacks are gone from the save code");
const els = {}; const el = (id) => els[id] || (els[id] = { id, value: "", checked: false, validity: {}, style: {}, innerHTML: "", textContent: "", addEventListener() {} });
const win: any = { addEventListener() {}, DSQ_ADMIN: null }; const doc: any = { getElementById: (id) => el(id), addEventListener() {}, createElement: () => ({ style: {}, appendChild() {} }), querySelectorAll: () => [], body: { appendChild() {} } };
const ctx = vm.createContext({ window: win, document: doc, console, setInterval: () => 0, clearInterval() {}, setTimeout: () => 0, JSON, Date, Math, parseFloat, isNaN, String, Number, Array, Object, Promise, RegExp, localStorage: { getItem: () => null, setItem() {} } });
try { vm.runInContext(src, ctx); } catch (e) { console.log("   (loading note: " + String(e).slice(0, 120) + ")"); }
const AA = win.DSQAA;
ok(!!AA && typeof AA.nz === "function", "admin script loaded in a stub page");
if (AA) {
  for (const id of ["aaAuto", "aaAuto35", "aaDirect", "aaFrMin", "aaFair", "aaDrought", "aaChase"]) { els[id] = { value: "", validity: {} }; }
  ok(["aaAuto", "aaAuto35", "aaDirect", "aaFrMin", "aaFair", "aaDrought", "aaChase"].every((id) => AA.nz(id) === 0), "blank boxes -> 0 (assign-within, 35-minute rule, direct miles, franchise minimum, fairness, drought, reminder)");
  els.aaAuto.value = "-4"; ok(AA.nz("aaAuto") === 0, "a negative number is clamped to 0"); els.aaAuto.value = "abc"; ok(AA.nz("aaAuto") === 0, "text is 0"); els.aaAuto.value = "3.5"; ok(AA.nz("aaAuto") === 3.5, "a real value is kept");
  els.aaPerDay = { value: "", validity: {} }; ok(AA.nz("aaPerDay", 40) === 40, "safety caps keep their stored value when blank (not 0 = no cap)");
  els.aaAuto.value = ""; ok(AA.problems().length === 0, "blank boxes are not a problem: " + AA.problems().join("|"));
  els.aaAuto.value = ""; els.aaAuto.validity = { badInput: true }; ok(AA.problems().some((m) => /not a number/.test(m)), "a non-number is rejected by problems()"); els.aaAuto.validity = {};
  els.aaChase.value = "-5"; ok(AA.problems().some((m) => /negative/.test(m)), "a negative number is rejected by problems()"); els.aaChase.value = "";
  el("aaAuto35").value = ""; el("aaReply").value = "90"; ok(!AA.problems().some((m) => /LESS than/.test(m)), "blank 35-minute rule does not trigger the 'must be less than' error");
}
