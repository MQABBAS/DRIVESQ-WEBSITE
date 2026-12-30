// The newer ways of choosing an instructor (algo + weekly shares). Run with tools/tests/whatsapp_engine/run_algo.sh
import "__FN2__";
const h = globalThis.__h, mk = (body) => new Request("https://f/whatsapp", { method: "POST", headers: { "x-admin-key": "adm" }, body: JSON.stringify(body) });
const call = async (b) => (await (await h(mk(b))).json());
const ok = (c, m) => console.log((c ? "PASS " : "FAIL ") + m);
const I = (id, name, pc, extra = {}) => ({ id, full_name: name, status: "approved", postcode: pc, area: pc, phone: "07700" + String(900000 + globalThis.SEQ++).slice(-6), car_type: "Both", instructor_model: "referral", coverage_postcodes: "M13", ...extra });
const mon = () => globalThis.__waTest.mondayLondon().getTime();
const dstr = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/London" });
const ref = (iid, at, booked, tag) => ({ id: tag + iid + Math.random(), instructor_id: iid, student_name: "S", created_at: new Date(at).toISOString(), ...(booked ? { flag_color: "green", reply_status: "booked", admin_notes: dstr + " · ✅ Booked — confirmed by admin" } : {}), is_cancelled: false, is_credit: false, is_paid: false, amount: 25 });
const many = (iid, n, at, booked, tag) => Array.from({ length: n }, (_, k) => ref(iid, at + k * 1000, booked, tag + k));
const thisWeek = () => mon() + 60000, lastWeek = () => mon() - 3 * 864e5, old = () => Date.now() - 30 * 864e5;
const baseCfg = { enabled: true, mode: "assign", anytime: true, directMiles: 0, franchiseMin: 0, fairnessMiles: 0, autoMiles: 0, autoAssignAfterMinutes: 0, priorityMiles: 3, shortfallMiles: 2, since: "2020-01-01", confirmMiles: 8, dailyLimit: 0, weeklyLimit: 0, unpaidLimit: 0, rateFrom: "2020-01-01" };
const setKv = (k, v) => { DB.growth_settings = DB.growth_settings.filter((g) => g.key !== k); if (v) DB.growth_settings.push({ key: k, value: v }); };
const setCfg = (x = {}) => setKv("auto_assign_cfg", { ...baseCfg, ...x });
DB.growth_settings = []; DB.referrals = []; DB.auto_assign_jobs = []; DB.waiting_list = [];
const sim = async (extra = {}) => call({ action: "simulate", postcode: "M13 9AA", type: "Manual", ...extra });
const names = (r) => (r.list || []).map((x) => x.name).join(", ");
// student at M13 9AA: A ~0.4 mi (M13 0PG), B ~1.5 mi (M14 0AA), C ~6.8 road miles (M33 0AA)
const A = I("a", "Ann Near", "M13 0PG"), B = I("b", "Bob Mid", "M14 0AA"), C = I("c", "Cy Far", "M33 0AA");
const F = I("f", "Fay Franchise", "M14 0AA", { instructor_model: "franchise" }), F2 = I("f2", "Fox Franchise", "M33 0AA", { instructor_model: "franchise" });

console.log("== 1. classic is the default and is not changed by the new settings ==");
DB.instructors = [A, B, C]; DB.referrals = [...many("b", 6, old(), true, "x"), ...many("a", 6, old(), false, "y")]; setCfg();
let c0 = await sim(); setCfg({ shares: { on: true }, weights: { dist: 0, rate: 100, hier: 0, idle: 0 } }); let c1 = await sim();
ok(c0.algo === "classic" && names(c0) === "Ann Near, Bob Mid, Cy Far", "no algo set = classic, nearest first: " + names(c0));
ok(names(c1) === names(c0) && c1.best.why === c0.best.why, "shares and weights are ignored while the option is classic");
setCfg({ algo: "rubbish" }); ok((await sim()).algo === "classic", "an unknown option falls back to classic");

console.log("== 2. each option ==");
setCfg({ algo: "nearest" }); let r = await sim(); ok(r.algo === "nearest" && names(r) === "Ann Near, Bob Mid, Cy Far" && /closest/.test(r.best.why), "nearest: " + names(r) + " | " + r.best.why);
setCfg({ algo: "converters" }); r = await sim(); ok(r.list[0].name === "Bob Mid" && r.list[r.list.length - 1].name === "Ann Near" && /books 100%/.test(r.best.why), "converters: best booked rate first, 0% last: " + names(r) + " | " + r.best.why);
ok(r.list.find((x) => x.name === "Cy Far").rateKnown === false, "an instructor with fewer than 5 students uses the school average, not 0%");
DB.referrals.push(...many("a", 2, thisWeek(), false, "w"), ...many("b", 1, thisWeek(), false, "w")); setCfg({ algo: "fair" }); r = await sim();
ok(names(r) === "Cy Far, Bob Mid, Ann Near" && /fewest/.test(r.best.why), "fair: fewest given this week first: " + names(r));
DB.referrals = [...many("b", 6, old(), true, "x"), ...many("a", 6, old(), false, "y")];
setCfg({ algo: "balanced" }); r = await sim(); const sA = r.list.find((x) => x.name === "Ann Near").score, sB = r.list.find((x) => x.name === "Bob Mid").score;
ok(r.list[0].name === "Bob Mid" && sB > sA, `balanced: Bob (1.5 mi, books 100%) scores ${sB}, ahead of Ann (0.4 mi, books 0%) on ${sA}`);
setCfg({ algo: "balanced", weights: { dist: 100, rate: 0, hier: 0, idle: 0 } }); r = await sim(); ok(r.list[0].name === "Ann Near", "balanced with distance-only weights = nearest: " + names(r));
setKv("aa_hierarchy", { order: ["c", "b", "a"], off: {} }); setCfg({ algo: "balanced", weights: { dist: 0, rate: 0, hier: 100, idle: 0 } }); r = await sim();
ok(names(r) === "Cy Far, Bob Mid, Ann Near", "balanced with hierarchy-only weights follows your saved order: " + names(r));
setKv("instructor_traits", { a: { priority: 2 } }); r = await sim(); ok(r.list[0].name === "Ann Near", "a Top priority mark outweighs position in the order: " + names(r)); setKv("instructor_traits", {}); setKv("aa_hierarchy", null);

console.log("== 3. hard rules still win in every option ==");
setKv("instructor_traits", { b: { noAuto: true } });
for (const a of ["balanced", "nearest", "converters", "fair"]) { setCfg({ algo: a, shares: { on: true } }); r = await sim(); ok(!r.list.some((x) => x.name === "Bob Mid") && r.skipped.some((x) => x.name === "Bob Mid"), a + ": an excluded instructor is never in the list"); }
setKv("instructor_traits", {}); setCfg({ algo: "converters", confirmMiles: 3 }); DB.referrals = many("c", 6, old(), true, "z"); r = await sim();
ok(r.best && r.best.name !== "Cy Far", "the best converter is not chosen when they are outside the distance limit (chosen: " + (r.best && r.best.name) + ")");

console.log("== 4. weekly shares ==");
DB.instructors = [A, B, F]; DB.referrals = []; setCfg({ algo: "nearest", shares: { on: true, franchiseGiven: 4, franchiseBooked: 2, catchupMax: 2, referralFloor: 1 } });
r = await sim(); ok(r.list[0].name === "Fay Franchise" && /0 of 4/.test(r.best.why), "franchise with 0 of 4 given goes first even though Ann is closer: " + r.best.why);
DB.referrals = many("f", 3, thisWeek(), false, "g"); r = await sim(); ok(r.list[0].name === "Fay Franchise" && /3 of 4/.test(r.best.why), "still first at 3 of 4");
DB.referrals = many("f", 4, thisWeek(), false, "g"); r = await sim(); ok(r.list[0].name === "Ann Near" && /referral instructor/.test(r.best.why), "at 4 of 4 the franchise priority stops and a referral instructor under their floor is next: " + r.best.why);
DB.referrals = [...many("f", 4, thisWeek(), false, "g"), ...many("a", 1, thisWeek(), false, "g")]; r = await sim(); ok(r.list[0].name === "Bob Mid", "Ann has had her 1, so Bob (0 this week) is next: " + names(r));
DB.referrals.push(...many("b", 1, thisWeek(), false, "g")); r = await sim(); ok(r.list[0].name === "Ann Near" && /closest/.test(r.best.why), "everyone has their share, so the chosen option decides (nearest): " + names(r));
console.log("-- catch-up --");
DB.referrals = [...many("f", 4, thisWeek(), false, "g"), ...many("f", 4, lastWeek(), false, "l")]; r = await sim();
ok(r.list[0].name === "Fay Franchise" && /4 of 6/.test(r.best.why) && /2 extra/.test(r.best.why), "0 booked last week = 2 extra this week (target 6): " + r.best.why);
DB.referrals = [...many("f", 6, thisWeek(), false, "g"), ...many("f", 4, lastWeek(), false, "l")]; r = await sim(); ok(r.list[0].name !== "Fay Franchise", "never more than 6: at 6 given the catch-up stops");
DB.referrals = [...many("f", 4, thisWeek(), false, "g"), ...many("f", 3, lastWeek(), false, "l"), ...many("f", 1, lastWeek(), true, "lb")]; r = await sim(); const ff = r.list.find((x) => x.name === "Fay Franchise");
ok(ff.target === 5 && ff.catchup === 1, "1 booked last week (target 2) = 1 extra: target " + ff.target);
DB.referrals = [...many("f", 4, thisWeek(), false, "g"), ...many("f", 2, lastWeek(), true, "lb")]; r = await sim(); ok(r.list.find((x) => x.name === "Fay Franchise").catchup === 0, "2 booked last week = no catch-up");
DB.referrals = many("f", 4, thisWeek(), false, "g"); r = await sim(); ok(r.list.find((x) => x.name === "Fay Franchise").catchup === 0, "a franchise instructor given nothing last week gets no catch-up (new or away)");
console.log("-- limits on shares --");
DB.instructors = [A, F2]; DB.referrals = []; setCfg({ algo: "nearest", confirmMiles: 3, shares: { on: true } }); r = await sim();
ok(r.best && r.best.name === "Ann Near", "a franchise instructor outside the distance limit is not sent a student just to hit their number");
DB.instructors = [A, B]; setCfg({ algo: "nearest", unpaidLimit: 2, shares: { on: true } }); DB.referrals = many("b", 2, old(), true, "u"); r = await sim();
ok(r.list[0].name === "Ann Near" && r.list.find((x) => x.name === "Bob Mid").share === 2, "a referral instructor over the unpaid limit loses their weekly floor");
DB.instructors = [A, F]; DB.referrals = many("f", 2, thisWeek(), false, "g"); setCfg({ algo: "nearest", dailyLimit: 2, shares: { on: true } }); r = await sim();
ok(r.list[0].name === "Fay Franchise", "a franchise instructor under their share is not held back by the daily soft limit");
setCfg({ algo: "nearest", dailyLimit: 2, shares: { on: false } }); r = await sim(); ok(r.list[0].name === "Ann Near", "shares off: no franchise priority, the option alone decides");

console.log("== 5. the simulator can try an option without saving it ==");
DB.instructors = [A, B, C]; DB.referrals = [...many("b", 6, old(), true, "x"), ...many("a", 6, old(), false, "y")]; setCfg();
r = await sim({ algo: "converters" }); const saved = DB.growth_settings.find((g) => g.key === "auto_assign_cfg").value;
ok(r.algo === "converters" && r.list[0].name === "Bob Mid" && saved.algo === undefined, "simulate with algo=converters picks Bob and the saved setting is still classic");
r = await sim(); ok(r.algo === "classic" && r.list[0].name === "Ann Near", "the next plain simulate is classic again");
