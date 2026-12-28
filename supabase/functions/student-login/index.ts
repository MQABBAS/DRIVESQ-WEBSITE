// @ts-nocheck
/* student-login: signs a learner in to the student app ON THE SERVER and gives them their own secure session,
   so the database can show each learner only their own data (the public website key no longer reads student tables).
   Sign-in is still by phone number only (owner's choice, 28 Dec 2026): the matching below is the same the app used to do in the browser.
   Deploy with "Verify JWT" OFF (the learner is not signed in yet). Needs no extra secrets (service role key is built in).
   Actions:
     login    {phone}                                         → finds (or creates from the instructor's lessons / roster) the account
     register {phone, name, email, addr, city, postcode}      → same, then saves the details the learner typed
     claim    (signed-in learner)                             → links lessons added under their phone or name that are not linked yet */
import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const FN_VERSION = "2026-12-28-student-login";
const env = (k: string) => Deno.env.get(k) || "";
const SUPABASE_URL = env("SUPABASE_URL") || "https://vwvbfqrlumvoabzkjxoa.supabase.co";
const SERVICE_KEY = env("SUPABASE_SERVICE_ROLE_KEY") || env("SERVICE_ROLE_KEY");
const ANON_KEY = env("SUPABASE_ANON_KEY");
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const MAX_TRIES = 40, WINDOW_MIN = 15;

/* ── phone helpers: the same as student.html ── */
function normalizePhone(raw: string) { let p = String(raw || "").replace(/[\s\-\(\)\.]/g, ""); if (p.startsWith("+44")) p = "0" + p.slice(3); if (p.startsWith("0044")) p = "0" + p.slice(4); return p; }
function phoneCore(raw: string) {
  const t = String(raw || "").trim().replace(/\(0\)/g, ""); let d = t.replace(/\D/g, "");
  if (/^\+?\s*44/.test(t) || t.startsWith("0044") || (d.startsWith("44") && d.length >= 11)) d = d.startsWith("0044") ? d.slice(4) : d.slice(2);
  return d.replace(/^0+/, "");
}
const samePhone = (a: string, b: string) => { const x = phoneCore(a), y = phoneCore(b); return x.length >= 7 && x === y; };
const likePat = (core: string) => "%" + String(core).split("").join("%") + "%";
function phoneVariants(phone: string) {
  const norm = normalizePhone(phone), digits = phone.replace(/\D/g, "");
  const core = digits.startsWith("44") && digits.length === 12 ? digits.slice(2) : digits.startsWith("0") && digits.length === 11 ? digits.slice(1) : digits;
  return [...new Set([phone, norm, "0" + core, "07" + core.slice(1), "+44" + core, "+44 " + core, "44" + core, "0044" + core, "+44(0)" + core,
    "0" + core.slice(0, 3) + " " + core.slice(3, 6) + " " + core.slice(6), "0" + core.slice(0, 3) + " " + core.slice(3), "+44" + core.slice(0, 3) + " " + core.slice(3)]
    .filter((p) => p && p.length >= 7))];
}
const nowIso = () => new Date().toISOString();
const code5 = () => Math.random().toString(36).substring(2, 7).toUpperCase();
const PUBLIC = (a: any) => ({ id: a.id, full_name: a.full_name, phone: a.phone, email: a.email, instructor_id: a.instructor_id, profile_photo_url: a.profile_photo_url, status: a.status });

/* find the learner's account the same way the app did: accounts → instructor's lessons → instructor's roster (creating the account from those two) */
async function resolveAccount(sb: any, phone: string) {
  const phones = phoneVariants(phone), pc = phoneCore(phone), norm = normalizePhone(phone), core9 = pc.slice(-9);
  const pickActive = (rows: any[]) => rows.find((r) => r.status !== "suspended") || rows[0] || null;
  const ex = await sb.from("student_accounts").select("*").in("phone", phones).order("last_login", { ascending: false, nullsFirst: false }).order("created_at", { ascending: false }).limit(5);
  if (ex.error) throw new Error(ex.error.message);
  if (ex.data && ex.data.length) return ex.data.find((r: any) => r.status !== "suspended" && r.phone && r.phone.replace(/\D/g, "").endsWith(core9)) || ex.data[0];
  if (pc.length >= 7) {
    const fx = await sb.from("student_accounts").select("*").ilike("phone", likePat(pc)).order("last_login", { ascending: false, nullsFirst: false }).order("created_at", { ascending: false }).limit(60);
    const hits = (fx.data || []).filter((r: any) => samePhone(r.phone, phone)); if (hits.length) return pickActive(hits);
  }
  const fromOwner = async (name: string, instructor_id: string) => {
    if (!name || !instructor_id) return null;
    const { data: accs } = await sb.from("student_accounts").select("*").eq("instructor_id", instructor_id).ilike("full_name", name).limit(1);
    if (accs && accs[0]) { await sb.from("student_accounts").update({ phone: norm }).eq("id", accs[0].id); accs[0].phone = norm; return accs[0]; }
    const { data: made } = await sb.from("student_accounts").insert([{ instructor_id, full_name: name, phone: norm, student_code: code5(), pin: "", password_hash: "", status: "active", created_at: nowIso(), updated_at: nowIso() }]).select("*").single();
    return made || null;
  };
  // the phone the instructor typed when adding lessons
  let l = (await sb.from("lessons").select("student_name,instructor_id").in("student_phone", phones).limit(1)).data?.[0] || null;
  if (!l && pc.length >= 7) l = ((await sb.from("lessons").select("student_name,instructor_id,student_phone").ilike("student_phone", likePat(pc)).limit(60)).data || []).find((r: any) => samePhone(r.student_phone, phone)) || null;
  if (l) { const a = await fromOwner(l.student_name, l.instructor_id); if (a) return a; }
  // the instructor's roster
  let p = (await sb.from("student_profiles").select("name,instructor_id").in("phone", phones).limit(1)).data?.[0] || null;
  if (!p && pc.length >= 7) p = ((await sb.from("student_profiles").select("name,instructor_id,phone").ilike("phone", likePat(pc)).limit(60)).data || []).find((r: any) => samePhone(r.phone, phone)) || null;
  if (p) { const a = await fromOwner(p.name, p.instructor_id); if (a) return a; }
  return null;
}

/* lessons booked before the account was linked (by phone, or by this instructor under this name) */
async function claimLessons(sb: any, acc: any) {
  try {
    const ids = new Set<string>(), pc = phoneCore(acc.phone || "");
    if (pc.length >= 7) ((await sb.from("lessons").select("id,student_phone").is("student_account_id", null).ilike("student_phone", likePat(pc)).limit(200)).data || []).filter((x: any) => samePhone(x.student_phone, acc.phone)).forEach((x: any) => ids.add(x.id));
    const nm = String(acc.full_name || "").trim();
    if (acc.instructor_id && nm) ((await sb.from("lessons").select("id").is("student_account_id", null).eq("instructor_id", acc.instructor_id).ilike("student_name", nm).limit(200)).data || []).forEach((x: any) => ids.add(x.id));
    if (ids.size) await sb.from("lessons").update({ student_account_id: acc.id }).in("id", [...ids]).is("student_account_id", null);
    return ids.size;
  } catch (_) { return 0; }
}

const hex = (u: Uint8Array) => Array.from(u).map((x) => x.toString(16).padStart(2, "0")).join("");
async function hmac(msg: string) { const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(SERVICE_KEY), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]); return hex(new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(msg)))); }
/* a real Supabase session for the learner; role and account id sit in app_metadata, which the learner cannot edit */
async function studentSession(sb: any, id: string) {
  try {
    if (!ANON_KEY) return { error: "SUPABASE_ANON_KEY is not available to the function" };
    const alias = "stu-" + (await hmac("stu-alias:" + id)).slice(0, 24) + "@student.drivesq.co.uk", pass = await hmac("stu-pw:" + id), meta = { role: "student", student_account_id: id };
    const anon = createClient(SUPABASE_URL, ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    let r = await anon.auth.signInWithPassword({ email: alias, password: pass });
    if (r.error) {
      const c = await sb.auth.admin.createUser({ email: alias, password: pass, email_confirm: true, app_metadata: meta });
      if (c.error) {
        let u = null;
        for (let page = 1; page <= 20 && !u; page++) {
          const l = await sb.auth.admin.listUsers({ page, perPage: 1000 }); const users = (l.data && l.data.users) || [];
          u = users.find((x: any) => String(x.email).toLowerCase() === alias) || null; if (users.length < 1000) break;
        }
        if (!u) return { error: "Could not create the student session: " + c.error.message };
        const up = await sb.auth.admin.updateUserById(u.id, { password: pass, email_confirm: true, app_metadata: meta }); if (up.error) return { error: up.error.message };
      }
      r = await anon.auth.signInWithPassword({ email: alias, password: pass }); if (r.error) return { error: r.error.message };
    }
    const s = r.data.session; return { session: { access_token: s.access_token, refresh_token: s.refresh_token, expires_in: s.expires_in } };
  } catch (e) { return { error: String((e && e.message) || e) }; }
}
async function callerStudent(sb: any, req: Request) {
  const tok = String(req.headers.get("authorization") || "").replace(/^Bearer\s+/i, ""); if (!tok || tok.split(".").length !== 3) return null;
  try { const { data } = await sb.auth.getUser(tok); const m = (data && data.user && data.user.app_metadata) || {}; return m.role === "student" && m.student_account_id ? String(m.student_account_id) : null; } catch (_) { return null; }
}

globalThis.__studentLoginHandler = async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ ok: false, error: "POST only" }, 405);
  if (!SERVICE_KEY) return json({ ok: false, error: "Function is missing its service role key" }, 500);
  let b: any = {}; try { b = await req.json(); } catch (_) { }
  if (b.ping) return json({ ok: true, version: FN_VERSION });
  const sb = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });
  const action = String(b.action || "login");

  if (action === "claim") {
    const id = await callerStudent(sb, req); if (!id) return json({ ok: false, error: "Please sign in again." }, 401);
    const { data: acc } = await sb.from("student_accounts").select("id,full_name,phone,instructor_id").eq("id", id).maybeSingle();
    return json({ ok: true, linked: acc ? await claimLessons(sb, acc) : 0 });
  }
  if (action !== "login" && action !== "register") return json({ ok: false, error: "Unknown action" }, 400);

  const rawPhone = String(b.phone || "").trim().slice(0, 40);
  if (!rawPhone || phoneCore(rawPhone).length < 7) return json({ ok: false, error: "Please enter your phone number." }, 400);
  // rate limit per device address: stops someone trying phone number after phone number
  const ip = String(req.headers.get("x-forwarded-for") || req.headers.get("cf-connecting-ip") || "").split(",")[0].trim() || "unknown";
  const since = new Date(Date.now() - WINDOW_MIN * 60000).toISOString();
  const { data: tries, error: te } = await sb.from("student_login_attempts").select("id").eq("ip", ip).gte("at", since);
  if (te) return json({ ok: false, error: "Run the student-login SQL first (student_login_attempts is missing)." }, 500);
  if ((tries || []).length >= MAX_TRIES) return json({ ok: false, locked: true, error: "Too many attempts. Please wait " + WINDOW_MIN + " minutes and try again." }, 429);

  let acc: any = null;
  try { acc = await resolveAccount(sb, rawPhone); } catch (e) { return json({ ok: false, error: "Something went wrong. Please try again." }, 500); }
  if (!acc) {
    await sb.from("student_login_attempts").insert([{ ip }]);
    return json({ ok: false, notFound: true, error: action === "register" ? "Your phone number isn't registered yet. Ask your instructor to add you first." : "No account found with this phone number. Ask your instructor to add you first." }, 404);
  }
  if (acc.status === "suspended") return json({ ok: false, suspended: true, error: "Your account has been suspended. Please contact DriveSQ." }, 403);

  if (action === "register") {
    const name = String(b.name || "").trim().slice(0, 120), email = String(b.email || "").trim().slice(0, 160);
    const address = [b.addr, b.city, b.postcode].map((x: any) => String(x || "").trim()).filter(Boolean).join(", ").slice(0, 300);
    if (!name) return json({ ok: false, error: "Please enter your full name." }, 400);
    const upd = { full_name: name, phone: normalizePhone(rawPhone), email, address: address || null, status: "active", last_login: nowIso(), updated_at: nowIso() };
    const u = await sb.from("student_accounts").update(upd).eq("id", acc.id); if (u.error) return json({ ok: false, error: u.error.message }, 500);
    Object.assign(acc, upd);
    await sb.rpc("seed_student_progress", { p_student_id: acc.id, p_instructor_id: acc.instructor_id, p_target_hours: 20 }).then(() => {}, () => {});
    await sb.rpc("seed_student_topics", { p_student_id: acc.id, p_instructor_id: acc.instructor_id }).then(() => {}, () => {});
  } else {
    await sb.from("student_accounts").update({ last_login: nowIso() }).eq("id", acc.id);
  }
  await claimLessons(sb, acc);
  const ss = await studentSession(sb, String(acc.id));
  return json({ ok: true, account: PUBLIC(acc), session: ss.session || null, sessionError: ss.error || null });
};
serve(globalThis.__studentLoginHandler);
