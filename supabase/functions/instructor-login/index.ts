// @ts-nocheck
/* instructor-login: checks instructor passwords on the SERVER (the browser and the public website key never see a stored password or hash).
   Deploy: Supabase → Edge Functions → Deploy a new function → name it exactly  instructor-login  → paste this file → turn OFF "Verify JWT" (the instructor is not signed in yet) → Deploy.
   Needs no extra secrets (uses the project's built-in service role key). Run supabase/migrations/20261207_instructor_credentials.sql first.
   Passwords are stored as PBKDF2-SHA256 (210,000 rounds, random salt) in instructor_credentials. The first successful login with an OLD (readable) password upgrades the account.
   Actions: login · register · reset (badge + phone) · set_password (a signed-in admin, or the instructor for themselves) · migrate_all (a signed-in admin). */
import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const FN_VERSION = "2026-12-07-instructor-login";
const env = (k: string) => Deno.env.get(k) || "";
const SUPABASE_URL = env("SUPABASE_URL") || "https://vwvbfqrlumvoabzkjxoa.supabase.co";
const SERVICE_KEY = env("SUPABASE_SERVICE_ROLE_KEY") || env("SERVICE_ROLE_KEY");
const ANON_KEY = env("SUPABASE_ANON_KEY");
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const ITER = 210000, MAX_FAILS = 8, WINDOW_MIN = 15;

const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
function same(a: Uint8Array, b: Uint8Array) { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a[i] ^ b[i]; return r === 0; }
async function derive(pw: string, salt: Uint8Array, iter: number) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: iter }, k, 256));
}
export async function hashPassword(pw: string) { const salt = crypto.getRandomValues(new Uint8Array(16)); return "pbkdf2$" + ITER + "$" + b64(salt) + "$" + b64(await derive(pw, salt, ITER)); }
export async function checkPassword(pw: string, stored: string) {
  const p = String(stored || "").split("$"); if (p[0] !== "pbkdf2" || p.length !== 4) return false;
  try { return same(await derive(pw, unb64(p[2]), parseInt(p[1], 10)), unb64(p[3])); } catch (_) { return false; }
}
const eq = (a: string, b: string) => same(new TextEncoder().encode(String(a)), new TextEncoder().encode(String(b)));
/* the OLD readable copies: Base64 of the password (password_hash) and the password itself (password). Used only to let an existing instructor in once and upgrade them. */
export function legacyMatch(pw: string, row: any) {
  try {
    const h = String(row.password_hash || ""), p = String(row.password || "");
    if (h && h !== "migrated" && (eq(h, btoa(pw)) || eq(h, btoa(unescape(encodeURIComponent(pw)))))) return true;
    if (p && eq(p, pw)) return true;
  } catch (_) { /* no match */ }
  return false;
}
export function legacyPlain(row: any): string {
  try { const p = String(row.password || ""); if (p) return p; const h = String(row.password_hash || ""); if (h && h !== "migrated") return atob(h); } catch (_) { /* unreadable */ }
  return "";
}
const last10 = (s: string) => String(s || "").replace(/\D/g, "").slice(-10);
const PUBLIC = (i: any) => ({ id: i.id, name: i.full_name, badge: i.badge_number, type: i.badge_type, phone: i.phone, email: i.email, area: i.area, profile_photo_url: i.profile_photo_url });

const hex = (u: Uint8Array) => Array.from(u).map((x) => x.toString(16).padStart(2, "0")).join("");
async function hmac(msg: string) { const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(SERVICE_KEY), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]); return hex(new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(msg)))); }
/* A real Supabase session for the instructor, carrying a role and id the user cannot edit (app_metadata). Later steps use it to close the database to anyone else.
   If anything here fails, sign-in still works (just without the session). */
async function instructorSession(sb: any, id: string) {
  try {
    if (!ANON_KEY) return { error: "SUPABASE_ANON_KEY is not available to the function" };
    const alias = "ins-" + (await hmac("alias:" + id)).slice(0, 24) + "@instructor.drivesq.co.uk", pass = await hmac("pw:" + id), meta = { role: "instructor", instructor_id: id };
    const anon = createClient(SUPABASE_URL, ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    let r = await anon.auth.signInWithPassword({ email: alias, password: pass });
    if (r.error) {
      const c = await sb.auth.admin.createUser({ email: alias, password: pass, email_confirm: true, app_metadata: meta });
      if (c.error) {
        const l = await sb.auth.admin.listUsers({ page: 1, perPage: 1000 }), u = ((l.data && l.data.users) || []).find((x: any) => String(x.email).toLowerCase() === alias);
        if (!u) return { error: "Could not create the instructor session: " + c.error.message };
        const up = await sb.auth.admin.updateUserById(u.id, { password: pass, email_confirm: true, app_metadata: meta });
        if (up.error) return { error: up.error.message };
      }
      r = await anon.auth.signInWithPassword({ email: alias, password: pass });
      if (r.error) return { error: r.error.message };
    }
    const s = r.data.session; return { session: { access_token: s.access_token, refresh_token: s.refresh_token, expires_in: s.expires_in } };
  } catch (e) { return { error: String((e && e.message) || e) }; }
}

/* who is calling? the signed-in user behind the Authorization header (role and instructor_id come from app_metadata, which a user cannot edit) */
async function caller(sb: any, req: Request) {
  const tok = String(req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!tok || tok.split(".").length !== 3) return null;
  try { const { data, error } = await sb.auth.getUser(tok); if (error || !data || !data.user) return null; const m = data.user.app_metadata || {}; return { role: String(m.role || ""), instructor_id: String(m.instructor_id || "") }; } catch (_) { return null; }
}

/* write the new password everywhere it belongs. While the old readable columns still hold a password they are kept in step, so an instructor still on the OLD iPhone app can sign in;
   once step 2 (the wipe SQL) has run they stay empty. */
async function setPassword(sb: any, id: string, pw: string) {
  const h = await hashPassword(pw), now = new Date().toISOString();
  const c = await sb.from("instructor_credentials").upsert([{ instructor_id: id, pw_hash: h, updated_at: now }], { onConflict: "instructor_id" }); if (c.error) return c.error.message;
  await sb.from("instructor_secrets").upsert([{ instructor_id: id, password: pw, updated_at: now }], { onConflict: "instructor_id" });   // the admin's own copy; best effort
  const { data: cur } = await sb.from("instructors").select("password,password_hash").eq("id", id).maybeSingle();
  if (cur && (String(cur.password || "") || (cur.password_hash && cur.password_hash !== "migrated"))) await sb.from("instructors").update({ password: pw, password_hash: btoa(unescape(encodeURIComponent(pw))) }).eq("id", id);
  return "";
}

globalThis.__instructorLoginHandler = async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ ok: false, error: "POST only" }, 405);
  if (!SERVICE_KEY) return json({ ok: false, error: "Function is missing its service role key" }, 500);
  let b: any = {}; try { b = await req.json(); } catch (_) { }
  if (b.ping) return json({ ok: true, version: FN_VERSION });
  const sb = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });
  const action = String(b.action || "login");
  const badge = String(b.badge || "").trim().toUpperCase();
  const pw = String(b.password || "");

  if (action === "set_password") {
    const who = await caller(sb, req), id = String(b.instructor_id || "");
    if (!who || !id) return json({ ok: false, error: "Please sign in again." }, 401);
    if (!(who.role === "admin" || (who.role === "instructor" && who.instructor_id === id))) return json({ ok: false, error: "Not allowed." }, 403);
    if (pw.length < 6 || pw.length > 200) return json({ ok: false, error: "Password must be at least 6 characters." }, 400);
    const e = await setPassword(sb, id, pw); return e ? json({ ok: false, error: e }, 500) : json({ ok: true });
  }

  if (action === "migrate_all") {
    const who = await caller(sb, req); if (!who || who.role !== "admin") return json({ ok: false, error: "Admin only." }, 403);
    const { data: rows } = await sb.from("instructors").select("id,password,password_hash"), { data: have } = await sb.from("instructor_credentials").select("instructor_id");
    const done = new Set((have || []).map((x: any) => String(x.instructor_id))); let moved = 0, skipped = 0;
    for (const r of rows || []) {
      if (done.has(String(r.id))) { const plain0 = legacyPlain(r); if (plain0) await sb.from("instructor_secrets").upsert([{ instructor_id: r.id, password: plain0 }], { onConflict: "instructor_id" }); continue; }
      const plain = legacyPlain(r); if (!plain) { skipped++; continue; }
      const e = await setPassword(sb, String(r.id), plain); if (e) return json({ ok: false, error: e, moved }, 500); moved++;
    }
    return json({ ok: true, moved, already: done.size, skipped });
  }

  if (action === "register") {
    const f = b.fields || {}, name = String(f.full_name || "").trim(), email = String(f.email || "").trim().toLowerCase(), phone = String(f.phone || "").trim();
    if (!name || !badge || !phone || pw.length < 6 || pw.length > 200) return json({ ok: false, error: "Please fill in all the details (password at least 6 characters)." }, 400);
    const { data: dup } = await sb.from("instructors").select("id").eq("badge_number", badge).maybeSingle();
    if (dup) return json({ ok: false, error: "This badge number is already registered." }, 409);
    const row = { full_name: name.slice(0, 120), badge_number: badge, badge_type: String(f.badge_type || "").slice(0, 20), car_type: String(f.car_type || "").slice(0, 40), phone: phone.slice(0, 30), email: email.slice(0, 160), area: String(f.area || "").slice(0, 160), password_hash: "migrated", status: "pending", created_at: new Date().toISOString() };
    const { data: ins, error } = await sb.from("instructors").insert([row]).select("id").maybeSingle(); if (error || !ins) return json({ ok: false, error: "Could not register: " + ((error && error.message) || "unknown") }, 500);
    const e = await setPassword(sb, String(ins.id), pw); if (e) return json({ ok: false, error: e }, 500);
    return json({ ok: true });
  }

  /* the two actions below look an instructor up by badge, so both are rate limited */
  if (!badge || !pw || pw.length > 200) return json({ ok: false, error: "Please enter your badge number and password." }, 400);
  const since = new Date(Date.now() - WINDOW_MIN * 60000).toISOString();
  const { data: fails, error: fe } = await sb.from("instructor_login_attempts").select("id").eq("badge", badge).gte("at", since);
  if (fe) return json({ ok: false, error: "Run the instructor-login SQL first (table instructor_login_attempts is missing)." }, 500);
  if ((fails || []).length >= MAX_FAILS) return json({ ok: false, locked: true, error: "Too many wrong attempts. Wait " + WINDOW_MIN + " minutes and try again." }, 429);
  const { data: a } = await sb.from("instructors").select("*").eq("badge_number", badge).maybeSingle();

  if (action === "reset") {
    // badge + the phone number on the account must both match (the same check the forgot-password screen already makes)
    const ok = !!a && last10(a.phone) && last10(a.phone) === last10(String(b.phone || ""));
    if (!ok) { await sb.from("instructor_login_attempts").insert([{ badge }]); return json({ ok: false, error: "Badge number and phone number do not match." }, 401); }
    if (pw.length < 6) return json({ ok: false, error: "Password must be at least 6 characters." }, 400);
    const e = await setPassword(sb, String(a.id), pw); return e ? json({ ok: false, error: e }, 500) : json({ ok: true });
  }

  // login
  let ok = false;
  if (a) {
    const { data: cr } = await sb.from("instructor_credentials").select("pw_hash").eq("instructor_id", a.id).maybeSingle();
    if (cr && cr.pw_hash) ok = await checkPassword(pw, cr.pw_hash);
    if (!ok && legacyMatch(pw, a)) { ok = true; await setPassword(sb, String(a.id), pw); }   // an old readable password (or one changed by an old app): accept once and upgrade
  } else { await derive(pw, new Uint8Array(16), ITER); }   // same delay whether or not the badge exists
  if (!ok) { await sb.from("instructor_login_attempts").insert([{ badge }]); return json({ ok: false, error: a ? "Incorrect password. Please try again." : "Badge number not found." }, 401); }
  await sb.from("instructor_login_attempts").delete().eq("badge", badge);
  if (a.status === "pending") return json({ ok: false, status: "pending", error: "⏳ Your account is pending admin approval. Usually within 24 hours." });
  if (a.status === "rejected") return json({ ok: false, status: "rejected", error: "Your application was not approved. Please WhatsApp DriveSQ." });
  const ss = await instructorSession(sb, String(a.id));   // a blocked ('suspended') instructor can still sign in: the portal shows them only their balance
  return json({ ok: true, instructor: PUBLIC(a), session: ss.session || null, sessionError: ss.error || null });
};
serve(globalThis.__instructorLoginHandler);
