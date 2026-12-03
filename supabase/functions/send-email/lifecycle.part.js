
// ===================== LIFECYCLE EMAILS: referral marks, the app, and the Instructor Academy =====================
// POST { action: "lifecycle", dry: true }                          — preview who is due what (sends nothing, records nothing)
// POST { action: "lifecycle", test_to: "me@x.com", step: "app2" }  — ONE sample to that address (step: booked | later | unreach | app1-4 | digest | i1-i8)
// POST { action: "lifecycle", cron: true }                         — hourly from Supabase Cron (sends 9am-7pm UK only)
// OFF until switched on (growth_settings "lifecycle_config" → enabled). Nothing is sent to anyone who unsubscribed; every email has an unsubscribe link.
// STUDENTS (only people who joined on/after config.start):
//   • the Referral mark decides the email:  ✅ booked → "your lessons are booked" · 🟣 will book later → "ready when you are" · 📵 can't reach → "we couldn't reach you"
//   • then a short app reminder series (iPhone App Store, Android/computer online): track lessons and feedback, ask your instructor to book in the app, free learning
//     resources. Anyone who is already using the app is skipped. Never to students who left / are not going ahead.
// INSTRUCTORS:
//   • a weekly "students waiting for your update" email when students have had no Booked / Later / Not booked mark for 3+ days
//   • the Instructor Academy: 8 short, professional emails over about 8 weeks on getting the most from the app (each only once)
// Progress is kept as tags on the person's email contact (lc-booked, lc-app1..4, lcI-1..8, lc-d:DATE), so nothing is ever sent twice.
const LC_APP = { store: "https://apps.apple.com/gb/app/id6840467373", web: "https://www.drivesq.co.uk/student.html", smart: "https://www.drivesq.co.uk/get-app.html", portal: "https://www.drivesq.co.uk/dashboard.html", wa: "https://wa.me/447352932003" };
const LC_APP_AGES = { app2: [4, 3], app3: [9, 4], app4: [18, 7] };            // [days since they joined, days since our last app email]
const LC_ACADEMY = [0, 4, 9, 15, 22, 30, 40, 55];                              // days after an instructor's start that each Academy email is due
const lcUtm = (u, c) => u + (u.includes("?") ? "&" : "?") + "utm_source=email&utm_medium=lifecycle&utm_campaign=" + c;
function niceFirst(n) {                                                         // a safe first name, or "" (then the email says "there")
  let w = String(n || "").trim(); if (!w || w.includes("@")) return "";
  w = w.replace(/^(mr|mrs|ms|miss|dr|mx)\.?\s+/i, "").split(/\s+/)[0].replace(/[^A-Za-z\u00C0-\u024F'’-]/g, "");
  if (w.replace(/[^A-Za-z\u00C0-\u024F]/g, "").length < 2) return "";
  if (w === w.toUpperCase() || w === w.toLowerCase()) w = w.toLowerCase().replace(/(^|[-'’])([a-z\u00e0-\u024f])/g, (m, a, b) => a + b.toUpperCase());
  return w;
}
const lcYMD = (d) => { const p = londonParts(d); return `${p.y}-${String(p.m).padStart(2, "0")}-${String(p.d).padStart(2, "0")}`; };
/* values for plain text and subjects must NOT be HTML-escaped (O'Brien, not O&#39;Brien); the HTML part still is */
const lcRaw = (s, name, email) => String(s).split("{{first_name}}").join(niceFirst(name) || "there").split("{{name}}").join(niceFirst(name) || "there").split("{{email}}").join(email || "");
const lcP10 = (p) => String(p || "").replace(/\D/g, "").slice(-10);
function lcEmailFromNotes(notes) {                                              // the ONE clean "Email:" line in a booking's notes; if two different addresses appear, none (can't be sure)
  const set = new Set(); String(notes || "").replace(/^\s*Email:\s*(\S+@\S+)\s*$/gim, (m, e) => { const x = norm(e); if (EMAIL_RE.test(x)) set.add(x); return m; });
  return set.size === 1 ? Array.from(set)[0] : "";
}
function lcBooked(r) { if (r.is_paid) return true; if (r.flag_color !== "green") return false; const n = String(r.admin_notes || ""), a = Math.max(n.lastIndexOf("✅ Booked — confirmed by admin"), n.lastIndexOf("✅ Booked — confirmed by instructor"), n.lastIndexOf("✅ Booked — confirmed by student")), b = n.lastIndexOf("↩️ Booked mark removed by admin"); return a > b || (a < 0 && r.reply_status !== "booked"); }
function lcState(r) {                                                           // booked | later | unreach | closed | open
  if (r.is_cancelled || r.is_credit) return "closed";
  if (lcBooked(r)) return "booked";
  const rs = String(r.reply_status || "");
  if (rs === "unreachable") return "unreach";
  if (r.flag_color === "red" || rs === "left" || rs === "not_interested") return "closed";
  if (r.flag_color === "purple" || rs === "not_yet") return "later";
  return "open";
}
async function lcPull(sb, table, cols, filt) {
  const out = [];
  for (let from = 0; from < 30000; from += 1000) { let q = sb.from(table).select(cols); if (filt) q = filt(q); const { data, error } = await q.range(from, from + 999); if (error || !data) break; out.push(...data); if (data.length < 1000) break; }
  return out;
}
const lcAppBlock = (who, camp) => `**Get the free DriveSQ app**\n- iPhone: [download from the App Store](${lcUtm(LC_APP.store, camp)})\n- Android or computer: [use it online](${lcUtm(LC_APP.web, camp)}), nothing to install\n- Log in with the mobile number you booked with. No password needed.`;
const lcNight = (o) => Object.assign({ theme: "night", banner: "drive", signoff: "Best wishes,\nThe DriveSQ team", footerNote: "You're getting this because you're learning with DriveSQ.", buttonUrl: LC_APP.smart }, o);

function lcStudentDesign(step, first, insFirst, insPhone) {
  const hi = `Hi ${first || "there"},`, ask = insFirst || "your instructor", wa = insPhone ? "https://wa.me/" + ukWa(insPhone) : LC_APP.wa;
  const sec = `[iPhone: App Store](${lcUtm(LC_APP.store, "lc-" + step)}) · [Android or computer: use it online](${lcUtm(LC_APP.web, "lc-" + step)})`;
  if (step === "booked") return lcNight({ banner: "booked", subject: `Your DriveSQ lessons are booked${first ? ", " + first : ""}`, preheader: "Here's how to get the most from them, in the free DriveSQ app.", headline: "You're **booked in**", greeting: hi,
    body: `Great news: your driving lessons with ${insFirst ? "**" + insFirst + "**" : "your DriveSQ instructor"} are booked. We're pleased to have you.\n\n**Make the most of them with the free DriveSQ app**\n- Track every lesson and see your progress\n- Read your instructor's feedback after each lesson\n- Confirm lessons in one tap and message ${ask}\n- Free learning resources: theory practice and mock tests, any time\n\n**Tip:** ask ${ask} to book your next lessons in the app, so your lessons, reminders and progress are all in one place.\n\n${lcAppBlock(0, "lc-booked")}`,
    buttonText: "Get the free app", secondaryText: "Questions? Reply to this email or [WhatsApp us](" + LC_APP.wa + ")." });
  if (step === "later") return lcNight({ banner: "ready", subject: `No rush${first ? ", " + first : ""}: we're here when you're ready`, preheader: `${ask} is ready when you are.`, headline: "Ready when **you** are", greeting: hi,
    body: `Thanks for letting us know that you're not quite ready to book yet. That's completely fine.\n\nWhen you are, ${insFirst ? "**" + insFirst + "** is" : "your instructor is"} ready to arrange your first lesson. You can message ${ask} directly, or just reply to this email.\n\n**While you wait, the free DriveSQ app has free learning resources**: theory practice, mock tests and the Highway Code, so you're ahead when you start.\n\n${lcAppBlock(0, "lc-later")}`,
    buttonText: insFirst ? `Message ${insFirst} on WhatsApp` : "Message us on WhatsApp", buttonUrl: wa, secondaryText: sec });
  if (step === "unreach") return lcNight({ banner: "none", subject: `We couldn't reach you${first ? ", " + first : ""}`, preheader: "Tell us the best way to reach you and we'll sort your lessons.", headline: "We **couldn't reach** you", greeting: hi,
    body: `Your instructor has tried to get hold of you about your driving lessons and hasn't been able to.\n\nIf you still want to learn with DriveSQ, just message us and tell us the best times and number to reach you. If you'd like a different instructor, tell us and we'll arrange it.\n\nIf you've already started lessons, or you've changed your mind, no problem, and you don't need to do anything.`,
    buttonText: "Message us on WhatsApp", buttonUrl: LC_APP.wa, secondaryText: "Prefer email? Just reply to this message." });
  if (step === "app1") return lcNight({ subject: `${first ? first + ", get" : "Get"} your lessons in the free DriveSQ app`, preheader: "Track lessons, see feedback, and revise for your theory test.", headline: "Your lessons, in **your pocket**", greeting: hi,
    body: `Learning with DriveSQ comes with a free app.\n\n- **Track your lessons** and see your progress at a glance\n- **See your instructor's feedback** after each lesson\n- **Confirm lessons** in one tap and message ${ask}\n- **Free learning resources**: theory practice and mock tests\n\n${lcAppBlock(0, "lc-app1")}`, buttonText: "Get the free app", secondaryText: sec });
  if (step === "app2") return lcNight({ subject: `Ask ${insFirst || "your instructor"} to book your lessons in the app`, preheader: "One place for your lessons, reminders and progress.", headline: "Book lessons **in the app**", greeting: hi,
    body: `A quick tip from us: **ask ${ask} to book your lessons in the DriveSQ app.**\n\nThen you'll get a reminder before every lesson, you can confirm in one tap, and your progress and your instructor's feedback build up after each lesson, so you can see how far you've come.\n\n${lcAppBlock(0, "lc-app2")}`, buttonText: "Open the app", secondaryText: sec });
  if (step === "app3") return lcNight({ subject: `Free learning resources in your DriveSQ app${first ? ", " + first : ""}`, preheader: "Theory practice, mock tests and more. Free for DriveSQ students.", headline: "Learn **between lessons**", greeting: hi,
    body: `Practising between lessons is the quickest way to feel confident behind the wheel.\n\nThe DriveSQ app has **free learning resources** for you: theory test practice questions and mock tests, plus guides to help you prepare.\n\nIt takes a few minutes a day, and it all sits next to your lessons and your instructor's feedback.\n\n${lcAppBlock(0, "lc-app3")}`, buttonText: "Start learning free", secondaryText: sec });
  return lcNight({ subject: `Last reminder: your free DriveSQ app${first ? ", " + first : ""}`, preheader: "This is the last time we'll remind you.", headline: "Your **free app** is waiting", greeting: hi,
    body: `This is our last reminder, so we won't keep filling your inbox.\n\nThe free DriveSQ app is there whenever you want it: track your lessons, read your instructor's feedback and use the free learning resources.\n\n${lcAppBlock(0, "lc-app4")}`, buttonText: "Get the free app", secondaryText: sec });
}

function lcInstructorDesign(step, first, extra) {
  const hi = `Hi ${first || "there"},`, J = (c) => lcUtm(LC_APP.portal, c), base = { theme: "clean", banner: "weekly", greeting: hi, signoff: "Thanks for all you do,\nThe DriveSQ team", footerNote: "You're getting this because you're a DriveSQ instructor.", buttonUrl: LC_APP.portal };
  const get = `**Get the DriveSQ Portal app**\n- iPhone: [App Store](${lcUtm(LC_APP.store, "lcI-" + step)})\n- Android or computer: [open the portal online](${J("lcI-" + step)})\n- Sign in with your usual badge number and password.`;
  if (step === "digest") { const n = (extra && extra.items) || [], list = n.map((x) => `- **${x.name}**: waiting ${x.days} days`).join("\n");
    return Object.assign(base, { transactional: true, banner: "none", subject: `${n.length} student${n.length === 1 ? " is" : "s are"} waiting for your update`, preheader: "A quick mark in the portal keeps everyone informed.", headline: `${n.length} student${n.length === 1 ? "" : "s"} **waiting for your update**`,
      body: `These students were given to you but have no update yet:\n\n${list}\n\n**It takes seconds.** Open the portal's Referrals tab and mark each student **Booked**, **Later** or **Not booked**. You can also reply to our WhatsApp messages in plain words (for example "Sara is booked for Thursday"). We read them and update the record for you.\n\nUp-to-date marks mean students aren't chased unnecessarily, and your records stay accurate.`, buttonText: "Update my students" }); }
  const T = {
    i1: ["Welcome to the DriveSQ Portal app: set it up in 3 minutes", "Alerts, availability and your students in one place.", "Set up your **portal app**", `Here's the quickest way to get set up as a DriveSQ instructor.\n\n1. Install the app (or open the portal online)\n2. Turn on **lesson alerts**, so new students reach you instantly\n3. Add your **weekly availability**\n4. Check your **profile and phone number**\n\n${get}`, "Open my portal"],
    i2: ["Never miss a new student: alerts and quick replies", "Fast replies are what students remember.", "Reply **fast**, win students", `New students usually decide quickly, so the first reply matters.\n\n- Keep **alerts on** so a new student never waits\n- Message the student **as soon as you're offered them**\n- Then mark the **Referral**: Booked, Later or Not booked\n\nA clear mark means the student isn't chased again and your records stay clean.`, "Open my referrals"],
    i3: ["Run your diary in the app: lessons, confirmations and progress", "Less admin, fewer no-shows.", "Your **diary** works for you", `The portal does the admin for you.\n\n- Add lessons once; students are **reminded automatically**\n- Students **confirm in one tap**, so you see who's coming\n- After each lesson, update their **progress and feedback**\n\nStudents who can see their progress tend to stay motivated and keep booking.`, "Open my diary"],
    i4: ["Getting your students onto the app: a 30-second script", "Students on the app confirm more and cancel less.", "Get students **on the app**", `Students who use the app get reminders and confirm lessons, so you get fewer last-minute cancellations.\n\nTry this at the first lesson:\n\n"I use the DriveSQ app for your lessons. It sends you reminders, shows your progress and has free theory practice. Can I help you install it now?"\n\nThen **book their next lesson in the app** while they're there.`, "Open my portal"],
    i5: ["Earnings and statements: keep your records tidy", "Know what you're owed and what's confirmed.", "Keep your **records** tidy", `Good records save time every month.\n\n- Mark each student's **Referral** as soon as you know\n- Check your **earnings** and statements in the portal\n- Query anything straight away, rather than at the end of the month\n\nIf something looks wrong, message the team and we'll look into it.`, "Open my earnings"],
    i6: ["Feedback that keeps students: what good looks like", "Short, specific, encouraging.", "Feedback that **sticks**", `After a lesson, a few specific words go a long way.\n\n- Say what went **well** first\n- Name **one thing** to work on next time\n- Point them to a **learning resource** in the app for it\n\nStudents who feel progress book more lessons and recommend you.`, "Open the portal"],
    i7: ["Reviews: asking the right way", "Honest reviews help every DriveSQ instructor.", "Ask for **honest reviews**", `A happy student's review helps everyone.\n\n- Ask **everyone**, not only students who passed\n- Don't offer rewards for reviews, as it breaks Google's rules\n- Make it easy: after a good lesson, "would you mind leaving a short Google review?"\n\nYou can also share the DriveSQ review link from the portal.`, "Open the portal"],
    i8: ["Your first two months: what to do next", "A short checklist to keep you on track.", "Keep **building**", `You've had a couple of months with DriveSQ. A quick checklist:\n\n- Alerts **on**, availability **up to date**\n- Every referral **marked**\n- Students **on the app**, with next lessons booked in it\n- Feedback after **every** lesson\n\nTell us what would make the portal better. Just reply to this email.`, "Open the portal"] };
  const t = T[step]; return Object.assign(base, { subject: t[0], preheader: t[1], headline: t[2], body: t[3], buttonText: t[4], buttonUrl: J("lcI-" + step), secondaryText: step === "i1" ? "Need help? [WhatsApp us](" + LC_APP.wa + ")" : undefined });
}

async function lifecycle(sb, req, body) {
  const now = new Date(), lp = londonParts(now), today = `${lp.y}-${String(lp.m).padStart(2, "0")}-${String(lp.d).padStart(2, "0")}`;
  if (body.cron && !body.force && (lp.h < 9 || lp.h > 19)) return { ok: true, waiting: "Runs between 9am and 7pm UK time", london: lp };
  if (!RESEND_KEY && !body.dry) return { ok: false, error: "RESEND_API_KEY is not set" };
  const base = fnUrl(req, String(body.fn_name || ""));
  const cfgRow = await sb.from("growth_settings").select("value").eq("key", "lifecycle_config").maybeSingle();
  const cfg = Object.assign({ enabled: false, start: "2026-12-01", instructorStart: today, dailyBudget: 40, students: true, markEmails: true, appDrip: true, instructors: true, digest: true, academy: true, maxAgeDays: 60 }, (cfgRow.data && cfgRow.data.value) || {});

  if (body.test_to) {                                                           // one sample, nothing recorded
    const to = norm(String(body.test_to)); if (!EMAIL_RE.test(to)) return { ok: false, error: "That test email address doesn't look right" };
    const step = String(body.step || "app1"), isI = /^i[1-8]$/.test(step) || step === "digest";
    const d = isI ? lcInstructorDesign(step, "Dawood", { items: [{ name: "Sara", days: 4 }, { name: "Tom", days: 6 }] }) : lcStudentDesign(step, "Sara", "Dawood", "07700900001");
    const u = await unsubUrl(to, base), c = { name: "Sara", email: to };
    const res = await resendBatch([{ from: FROM, to: [to], subject: "[TEST] " + d.subject, html: personalise(build(d), c).split("{{unsubscribe_url}}").join(u), text: personalise(text(d), c).split("{{unsubscribe_url}}").join(u), headers: { "List-Unsubscribe": `<${u}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" }, tags: [{ name: "campaign", value: "lifecycle_test" }], ...(REPLY_TO ? { reply_to: REPLY_TO } : {}) }]);
    return { ok: res[0].status === "sent", test: true, step, to, status: res[0].status, error: res[0].error || null };
  }
  if (!cfg.enabled && !body.dry) return { ok: true, off: true, message: "Lifecycle emails are switched off in admin" };

  const stRow = await sb.from("growth_settings").select("value").eq("key", "lifecycle_state").maybeSingle();
  const st = Object.assign({ date: today, sent: 0 }, (stRow.data && stRow.data.value) || {}); if (st.date !== today) { st.date = today; st.sent = 0; }
  let budget = Math.max(0, Math.min(500, parseInt(cfg.dailyBudget, 10) || 40) - st.sent);
  const startMs = new Date(String(cfg.start) + "T00:00:00Z").getTime(), nowMs = now.getTime(), DAY = 864e5, jobs = [], skipped = { noEmail: 0, unsubscribed: 0, usingApp: 0, closed: 0, notDue: 0 };

  // ---- everyone we might email, and what each already had ----
  const [refs, accts, wl, inst, tokens] = await Promise.all([
    lcPull(sb, "referrals", "id,instructor_id,student_name,student_phone,created_at,flag_color,reply_status,is_paid,is_cancelled,is_credit,admin_notes", (q) => q.gte("created_at", new Date(Math.max(startMs, nowMs - 120 * DAY)).toISOString())),
    lcPull(sb, "student_accounts", "*"),
    lcPull(sb, "waiting_list", "student_phone,notes,created_at", (q) => q.gte("created_at", new Date(startMs - 30 * DAY).toISOString())),
    lcPull(sb, "instructors", "*"),
    lcPull(sb, "device_tokens", "owner_id,owner_type").catch(() => [])]);
  const tokenIds = new Set((tokens || []).map((t) => String(t.owner_id)));
  const acctBy = new Map(); (accts || []).forEach((a) => { const k = lcP10(a.phone); if (k) acctBy.set(k, a); });
  const wlEmail = new Map(); (wl || []).sort((a, b) => String(a.created_at).localeCompare(String(b.created_at))).forEach((w) => { const k = lcP10(w.student_phone), e = lcEmailFromNotes(w.notes); if (k && e) wlEmail.set(k, e); });
  const insBy = new Map((inst || []).map((i) => [String(i.id), i]));
  const recentLogin = (x, days) => x && x.last_login && nowMs - new Date(x.last_login).getTime() < days * DAY;

  const people = new Map();                                                     // email -> { email, name, kind, ... }
  const byPhone = new Map();                                                    // newest referral per student phone
  for (const r of (refs || [])) { const k = lcP10(r.student_phone); if (!k) continue; const o = byPhone.get(k); if (!o || String(r.created_at) > String(o.created_at)) byPhone.set(k, r); }
  if (cfg.students) for (const [k, r] of byPhone) {
    if (new Date(r.created_at).getTime() < startMs) continue;
    const ageD = (nowMs - new Date(r.created_at).getTime()) / DAY, state = lcState(r), a = acctBy.get(k);
    if (state === "closed") { skipped.closed++; continue; }
    const e = norm((a && a.email) || "") || wlEmail.get(k) || ""; if (!EMAIL_RE.test(e)) { skipped.noEmail++; continue; }
    if (people.has(e)) continue;
    const ins = insBy.get(String(r.instructor_id)) || null;
    const usingApp = !!(a && (recentLogin(a, 30) || tokenIds.has(String(a.id))));
    people.set(e, { email: e, name: (a && a.full_name) || r.student_name, kind: "student", state, ageD, usingApp, ins });
  }
  if (cfg.instructors) for (const i of (inst || [])) {
    if (String(i.status) !== "approved") continue; const e = norm(i.email); if (!EMAIL_RE.test(e) || people.has(e)) continue;
    const startI = Math.max(new Date(i.created_at || 0).getTime(), new Date(String(cfg.instructorStart) + "T00:00:00Z").getTime());
    people.set(e, { email: e, name: i.full_name, kind: "instructor", ins: i, ageD: (nowMs - startI) / DAY, usingApp: tokenIds.has(String(i.id)) || recentLogin(i, 14) });
  }
  // "students waiting for your update" per instructor: unmarked referrals older than 3 days
  const waiting = new Map();
  if (cfg.instructors && cfg.digest) for (const r of (refs || [])) {
    const nt = String(r.admin_notes || ""), informed = nt.lastIndexOf("ℹ️ Been informed") > nt.lastIndexOf("↩️ Informed mark removed");
    if (lcState(r) !== "open" || r.flag_color || informed) continue;
    const days = Math.floor((nowMs - new Date(r.created_at).getTime()) / DAY); if (days < 3 || days > 45) continue;
    const l = waiting.get(String(r.instructor_id)) || []; l.push({ name: niceFirst(r.student_name) || "A student", days }); waiting.set(String(r.instructor_id), l);
  }

  // ---- what each person already had (tags on their contact) ----
  const emails = Array.from(people.keys()), contacts = new Map();
  for (let i = 0; i < emails.length; i += 150) { const { data } = await sb.from("email_contacts").select("id,email_key,status,tags").in("email_key", emails.slice(i, i + 150)); (data || []).forEach((c) => contacts.set(c.email_key, c)); }
  const tagsOf = (e) => new Set(((contacts.get(e) || {}).tags) || []);
  const lastDate = (T) => { const t = Array.from(T).find((x) => /^lc-d:/.test(x)); return t ? new Date(t.slice(5) + "T12:00:00Z").getTime() : 0; };
  for (const p of people.values()) {
    const c = contacts.get(p.email), T = tagsOf(p.email); if (c && ((c.status && c.status !== "subscribed") || T.has("opt_out_all"))) { skipped.unsubscribed++; continue; }
    const first = niceFirst(p.name), sinceLast = (nowMs - lastDate(T)) / DAY;
    if (p.kind === "student") {
      const insFirst = niceFirst(p.ins && p.ins.full_name), insPhone = p.ins && p.ins.phone;
      let step = "";
      if (cfg.markEmails && p.state === "booked" && !T.has("lc-booked")) step = "booked";
      else if (cfg.markEmails && p.state === "later" && !T.has("lc-later") && p.ageD >= 1) step = "later";
      else if (cfg.markEmails && p.state === "unreach" && !T.has("lc-unreach")) step = "unreach";
      else if (cfg.appDrip && p.state !== "unreach" && p.ageD <= (parseInt(cfg.maxAgeDays, 10) || 60)) {
        if (p.usingApp) { skipped.usingApp++; continue; }
        if (!T.has("lc-app1") && p.ageD >= (p.state === "open" ? 3 : 1)) step = "app1";
        else for (const s of ["app2", "app3", "app4"]) { const prev = "lc-app" + (+s.slice(3) - 1); if (!T.has("lc-" + s) && T.has(prev) && p.ageD >= LC_APP_AGES[s][0] && sinceLast >= LC_APP_AGES[s][1]) { step = s; break; } if (!T.has("lc-" + s)) break; }
      }
      if (!step) { skipped.notDue++; continue; }
      const appTags = step === "booked" ? ["lc-booked", "lc-app1"] : step === "later" ? ["lc-later", "lc-app1"] : ["lc-" + step];   // the booked and later emails already carry the app message
      jobs.push({ p, e: p.email, step, prio: step === "booked" || step === "unreach" || step === "later" ? 0 : 2, d: lcStudentDesign(step, first, insFirst, insPhone), add: appTags });
    } else {
      const waitingList = waiting.get(String(p.ins.id)) || [];
      const lastW = Math.max(0, ...Array.from(T).filter((x) => /^lc-w:/.test(x)).map((x) => new Date(x.slice(5) + "T12:00:00Z").getTime()));
      if (cfg.digest && waitingList.length && nowMs - lastW >= 7 * DAY) { jobs.push({ p, e: p.email, step: "digest", prio: 1, d: lcInstructorDesign("digest", first, { items: waitingList.slice(0, 12) }), add: ["lc-w:" + today] }); continue; }
      if (!cfg.academy) { skipped.notDue++; continue; }
      let done = 0; for (let n = 1; n <= 8; n++) if (T.has("lcI-" + n)) done = n;
      const n = done + 1; if (n > 8) { skipped.notDue++; continue; }
      if (n === 1 && p.usingApp) { jobs.push({ p, e: p.email, step: "i1", prio: 3, skipSend: true, add: ["lcI-1", "lc-d:" + today], }); continue; }   // already on the app: step 1 is done
      if (p.ageD < LC_ACADEMY[n - 1] || (done && sinceLast < 3)) { skipped.notDue++; continue; }
      jobs.push({ p, e: p.email, step: "i" + n, prio: 3, d: lcInstructorDesign("i" + n, first), add: ["lcI-" + n, "lc-d:" + today], });
    }
  }
  jobs.sort((a, b) => a.prio - b.prio);
  const send = jobs.filter((j) => !j.skipSend).slice(0, budget), byStep = {}; jobs.forEach((j) => { byStep[j.step] = (byStep[j.step] || 0) + 1; });
  if (body.dry) return { ok: true, dry: true, enabled: !!cfg.enabled, budgetLeft: budget, due: jobs.length, wouldSend: send.length, byStep, skipped, sample: send.slice(0, 8).map((j) => ({ who: String(j.e).replace(/^(.).*(@.*)$/, "$1***$2"), step: j.step, subject: j.d.subject })) };

  // ---- send, record after every chunk (a crash can never cause a repeat) ----
  const out = [];
  for (let i = 0; i < send.length; i += 25) {
    const chunk = send.slice(i, i + 25), mails = [];
    for (const j of chunk) {
      const u = await unsubUrl(j.e, base), c = { name: j.p.name, email: j.e };
      mails.push({ from: FROM, to: [j.e], subject: j.d.subject, html: personalise(build(j.d), c).split("{{unsubscribe_url}}").join(u), text: personalise(text(j.d), c).split("{{unsubscribe_url}}").join(u),
        headers: Object.assign({}, j.d.transactional ? {} : { "List-Unsubscribe": `<${u}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" }), tags: [{ name: "campaign", value: "lc_" + j.step }], ...(REPLY_TO ? { reply_to: REPLY_TO } : {}) });
    }
    let rs; try { rs = await resendBatch(mails); } catch (e) { rs = mails.map(() => ({ status: "failed", error: String((e && e.message) || e) })); }
    for (let k = 0; k < chunk.length; k++) {
      const j = chunk[k], r = rs[k] || { status: "failed" }; out.push({ who: j.e, step: j.step, status: r.status, error: r.error || null });
      if (r.status !== "sent" && !/invalid|422|not a valid|suppress/i.test(String(r.error || ""))) continue;   // a temporary problem is retried next run; an invalid address is not
      await lcMark(sb, contacts.get(j.e), j, now, r.status === "sent" ? j.add : ["lc-x-" + j.step]);
    }
    st.sent += rs.filter((r) => r && r.status === "sent").length;
    await sb.from("growth_settings").upsert({ key: "lifecycle_state", value: st, updated_at: now.toISOString() }, { onConflict: "key" });
  }
  for (const j of jobs.filter((x) => x.skipSend)) await lcMark(sb, contacts.get(j.e), j, now, j.add);
  const sent = out.filter((r) => r.status === "sent").length, failed = out.length - sent;
  const summary = { at: now.toISOString(), sent, failed, due: jobs.length, byStep, skipped, budgetLeft: Math.max(0, budget - sent) };
  if (out.length || body.cron) await sb.from("growth_settings").upsert({ key: "lifecycle_last", value: summary, updated_at: now.toISOString() }, { onConflict: "key" });
  return { ok: true, ...summary, results: out.slice(0, 60) };
}
async function lcMark(sb, contact, j, now, add) {                               // record on the person's contact (creating it if they have none)
  const day = lcYMD(now), wk = add.some((x) => /^lc-w:/.test(x)), drop = (x) => /^lc-d:/.test(x) && !wk || /^lc-w:/.test(x) && wk;
  const tags = Array.from(new Set(((contact && contact.tags) || []).filter((x) => !drop(x)).concat(add, wk ? [] : ["lc-d:" + day])));
  if (contact && contact.id) { await sb.from("email_contacts").update({ tags, updated_at: now.toISOString() }).eq("id", contact.id); contact.tags = tags; return; }
  await sb.from("email_contacts").insert([{ email: j.e, name: j.p.name || null, sources: [j.p.kind === "instructor" ? "instructors" : "students"], tags: tags.concat([j.p.kind === "instructor" ? "instructor" : "student"]), status: "subscribed", consent_note: j.p.kind === "instructor" ? "DriveSQ instructor (working relationship)" : "DriveSQ student (soft opt-in: existing customer, similar service)" }]);
}
