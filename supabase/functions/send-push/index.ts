import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const VAPID_PUBLIC_KEY = "BIALGVgZar7M3fWFrjTMac8SnuFT7WXgOOuprZ42d1BMUfuSeWYmKnvlDc1EhnRRBynidlZUd5F9u4i5jszRip8";
const VAPID_PRIVATE_KEY = Deno.env.get("VAPID_PRIVATE_KEY") || "";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "https://vwvbfqrlumvoabzkjxoa.supabase.co";
const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

webpush.setVapidDetails("mailto:qaimabbasmohammed@gmail.com", VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);

async function sendToSubscription(sub: { endpoint: string; keys: { p256dh: string; auth: string } }, payload: string, ttl = 86400) {
  try {
    await webpush.sendNotification(sub, payload, { TTL: ttl });
    return { ok: true };
  } catch (e: any) {
    return { ok: false, status: e.statusCode, message: e.message };
  }
}

// ---- APNS-BEGIN (iPhone app notifications via Apple's push service) --------------------------------------------
// Needs four secrets in Supabase (Edge Functions > Secrets): APNS_KEY_ID, APNS_TEAM_ID, APNS_KEY_P8 (the whole .p8 file text),
// and optionally APNS_TOPIC (default uk.co.drivesq.portal) and APNS_ENV ("sandbox" only for phones installed from Xcode).
// If they are not set, iPhone sending is skipped and web push carries on as before.
const APNS_TOPIC_DEFAULT = "uk.co.drivesq.portal";
let apnsJwtCache: { at: number; value: string } | null = null;

function b64url(input: ArrayBuffer | Uint8Array | string): string {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : new Uint8Array(input as ArrayBuffer);
  let bin = ""; for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function apnsConfigured(): boolean {
  return !!(Deno.env.get("APNS_KEY_ID") && Deno.env.get("APNS_TEAM_ID") && Deno.env.get("APNS_KEY_P8"));
}

async function apnsJwt(): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  if (apnsJwtCache && now - apnsJwtCache.at < 40 * 60) return apnsJwtCache.value;   // Apple wants a new token every 20 to 60 minutes
  const pem = (Deno.env.get("APNS_KEY_P8") || "").replace(/\\n/g, "\n").replace(/-----[A-Z ]+-----/g, "").replace(/\s+/g, "");
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", der, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const head = b64url(JSON.stringify({ alg: "ES256", kid: Deno.env.get("APNS_KEY_ID") }));
  const claims = b64url(JSON.stringify({ iss: Deno.env.get("APNS_TEAM_ID"), iat: now }));
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(head + "." + claims));
  const value = head + "." + claims + "." + b64url(sig);
  apnsJwtCache = { at: now, value };
  return value;
}

// Sounds bundled inside the app (apps/portal/ios/App/App/*.wav). Only these names are accepted; iOS falls back to its default sound if one is ever missing.
const APNS_SOUNDS = ["drivesq-alert.wav", "drivesq-reminder.wav"];
function pickSound(name?: string): string { return name && APNS_SOUNDS.includes(name) ? name : "drivesq-alert.wav"; }

async function sendApns(deviceToken: string, msg: { title: string; body: string; url?: string; tab?: string; tag?: string; sound?: string; ttl?: number }) {
  try {
    const host = (Deno.env.get("APNS_ENV") || "production") === "sandbox" ? "api.sandbox.push.apple.com" : "api.push.apple.com";
    const res = await fetch("https://" + host + "/3/device/" + deviceToken, {
      method: "POST",
      headers: {
        authorization: "bearer " + (await apnsJwt()),
        "apns-topic": Deno.env.get("APNS_TOPIC") || APNS_TOPIC_DEFAULT,
        "apns-push-type": "alert",
        "apns-priority": "10",
        "apns-expiration": String(Math.floor(Date.now() / 1000) + (msg.ttl || 86400)),   // Apple drops it after this instant
        "apns-collapse-id": (msg.tag || "drivesq").slice(0, 60),
        "content-type": "application/json",
      },
      body: JSON.stringify({ aps: { alert: { title: msg.title, body: msg.body }, sound: pickSound(msg.sound) }, url: msg.url || "", tab: msg.tab || "" }),
    });
    let reason = "";
    if (res.status !== 200) { try { reason = (await res.json()).reason || ""; } catch (_) { /* no body */ } }
    return { ok: res.status === 200, status: res.status, reason };
  } catch (e: any) {
    return { ok: false, status: 0, reason: String(e && e.message || e) };
  }
}

// a token Apple says is dead (phone wiped, app deleted, signed out elsewhere) is removed so it is never tried again
function apnsTokenIsDead(r: { status: number; reason: string }): boolean {
  return r.status === 410 || (r.status === 400 && r.reason === "BadDeviceToken") || r.reason === "Unregistered" || r.reason === "DeviceTokenNotForTopic";
}
// ---- APNS-END -----------------------------------------------------------------------------------------------------

// How long Apple / the browser may hold an alert for an offline phone. A lesson reminder must not arrive after the lesson has started.
function clampTtl(v: unknown): number { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.min(86400, Math.max(60, Math.floor(n))) : 86400; }

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });

  try {
    const body = await req.json();
    // Key check: asks Apple about a FAKE phone address. Apple checks the key first, so the answer shows whether the Apple key, Key ID and Team ID are right. Nothing is sent to anyone.
    if (body && body.check_apns === true) {
      const configured = apnsConfigured();
      if (!configured) return new Response(JSON.stringify({ configured, verdict: "One or more of APNS_KEY_ID, APNS_TEAM_ID, APNS_KEY_P8 is missing." }), { headers: { ...CORS, "Content-Type": "application/json" } });
      const r = await sendApns("0".repeat(64), { title: "check", body: "check" });
      let verdict = "Unexpected answer from Apple.";
      if (r.status === 400 && (r.reason === "BadDeviceToken" || r.reason === "DeviceTokenNotForTopic" || r.reason === "BadTopic")) verdict = "KEY OK: Apple accepted the key, Key ID and Team ID (it only rejected the fake phone address, as expected)." + (r.reason === "BadTopic" ? " But the app id (topic) is wrong." : "");
      else if (r.status === 403) verdict = "KEY WRONG: Apple refused the key (" + (r.reason || "403") + "). Re-enter APNS_KEY_ID, APNS_TEAM_ID and APNS_KEY_P8 (the whole .p8 file).";
      else if (r.status === 0) verdict = "KEY UNREADABLE: the .p8 text in APNS_KEY_P8 could not be used (" + r.reason + "). Paste the whole file, including the BEGIN and END lines.";
      return new Response(JSON.stringify({ configured, status: r.status, reason: r.reason, verdict }), { headers: { ...CORS, "Content-Type": "application/json" } });
    }
    // Anyone with the public key can call this function (the public booking pages notify instructors), so keep what it can send harmless:
    // short text, and a tap can only open a DriveSQ page, never someone else's site.
    const clip = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : undefined);
    const safeUrl = (v: unknown) => { const u = typeof v === "string" ? v.trim() : ""; return /^\/(?!\/)[^\s]{0,300}$/.test(u) || /^https:\/\/(www\.)?drivesq\.co\.uk(\/[^\s]{0,300})?$/i.test(u) ? u : undefined; };
    const title = clip(body.title, 80), msgBody = clip(body.body, 240), url = safeUrl(body.url), tag = clip(body.tag, 60);
    const ttl = clampTtl(body.ttl);

    const payload = JSON.stringify({
      title: title || "DriveSQ",
      body: msgBody || "You have a new notification",
      url: url || "/dashboard.html",
      icon: "https://i.postimg.cc/sx8zRRKV/cropped-circle-image.png",
      badge: "https://i.postimg.cc/sx8zRRKV/cropped-circle-image.png",
      tag: tag || "drivesq",
    });

    // Mode 1: Send to a specific subscription provided directly
    if (body.endpoint && body.keys) {
      const result = await sendToSubscription({ endpoint: body.endpoint, keys: body.keys }, payload, ttl);
      return new Response(JSON.stringify(result), { headers: { ...CORS, "Content-Type": "application/json" } });
    }

    // Mode 2: Send to a person by id (an instructor id, or a student account id) - every web subscription AND every iPhone token they have
    if (body.instructor_id) {
      const sb = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
      const { data: rows, error } = await sb
        .from("push_subscriptions")
        .select("endpoint, p256dh, auth")
        .eq("instructor_id", body.instructor_id);

      if (error) throw new Error("DB error: " + error.message);

      // iPhone app tokens. If the table does not exist yet this simply returns nothing.
      let devices: any[] = [];
      if (apnsConfigured()) {
        try {
          const r = await sb.from("device_tokens").select("token").eq("owner_id", body.instructor_id);
          devices = r.data || [];
        } catch (_) { devices = []; }
      }

      const webRows = rows || [];
      if (webRows.length === 0 && devices.length === 0) {
        return new Response(JSON.stringify({ ok: false, message: "No subscription found for this instructor" }), {
          headers: { ...CORS, "Content-Type": "application/json" },
        });
      }

      const results = await Promise.all(
        webRows.map((r: any) => sendToSubscription({ endpoint: r.endpoint, keys: { p256dh: r.p256dh, auth: r.auth } }, payload, ttl))
      );

      // Prune expired/invalid subscriptions (410 = gone, 404 = not found)
      const expired = webRows.filter((_: any, i: number) => results[i].status === 410 || results[i].status === 404);
      if (expired.length) {
        await sb.from("push_subscriptions").delete().in("endpoint", expired.map((r: any) => r.endpoint));
      }

      const iosResults = await Promise.all(
        devices.map((d: any) => sendApns(d.token, { title: title || "DriveSQ", body: msgBody || "You have a new notification", url, tab: body.tab, tag, sound: body.sound, ttl }))
      );
      const deadTokens = devices.filter((_: any, i: number) => apnsTokenIsDead(iosResults[i])).map((d: any) => d.token);
      if (deadTokens.length) {
        await sb.from("device_tokens").delete().in("token", deadTokens);
      }

      const webSent = results.filter((r: any) => r.ok).length;
      const iosSent = iosResults.filter((r: any) => r.ok).length;
      return new Response(JSON.stringify({ ok: true, sent: webSent + iosSent, total: webRows.length + devices.length, web: { sent: webSent, total: webRows.length }, ios: { sent: iosSent, total: devices.length, configured: apnsConfigured(), failures: iosResults.filter((r: any) => !r.ok).map((r: any) => ({ status: r.status, reason: r.reason })) } }), {
        headers: { ...CORS, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Provide instructor_id or {endpoint, keys}" }), {
      status: 400,
      headers: { ...CORS, "Content-Type": "application/json" },
    });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message }), {
      status: 500,
      headers: { ...CORS, "Content-Type": "application/json" },
    });
  }
});
