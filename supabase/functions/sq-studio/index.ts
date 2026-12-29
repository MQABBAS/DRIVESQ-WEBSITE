// @ts-nocheck
/* SQ Studio: posts the queued short videos to YouTube, Instagram and TikTok.
   Deploy with "Verify JWT" OFF (the scheduler calls it without a user). Every action checks the caller itself:
   the page must send a signed-in admin's session, the scheduler must send its own key.

   Secrets to add in Supabase → Edge Functions → Secrets (only for the platforms you use):
     YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET      Google Cloud → OAuth client (Web application)
     INSTAGRAM_APP_ID, INSTAGRAM_APP_SECRET        Meta developer app. With INSTAGRAM_CONFIG_ID set these are the app's own ID and secret (App settings → Basic)
     INSTAGRAM_CONFIG_ID                           Meta's "API setup with Unified login" configuration ID. Newer Meta apps must use this; without it the older Instagram login is used
     TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET       TikTok for Developers app → Content Posting API (Direct Post)
     ANTHROPIC_API_KEY                             only for the "Write with AI" caption button (shared with growth-ai)
   The redirect link to register with each platform is REDIRECT below.
   One set of app keys serves every channel: each channel signs in to its own YouTube, Instagram and TikTok accounts through the same apps. */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import Anthropic from "npm:@anthropic-ai/sdk";

const env = (k: string) => (Deno.env.get(k) || "").trim();   // trimmed: a key pasted with a stray space or line break is rejected by the platforms
const SUPABASE_URL = env("SUPABASE_URL") || "https://vwvbfqrlumvoabzkjxoa.supabase.co";
const SERVICE_KEY = env("SUPABASE_SERVICE_ROLE_KEY") || env("SERVICE_ROLE_KEY");
const REDIRECT = env("SQ_STUDIO_REDIRECT") || "https://www.drivesq.co.uk/sq-studio.html";
const BUCKET = "sq-videos";
const PLATFORMS = ["youtube", "instagram", "tiktok"];
const APP = {
  youtube: { id: env("YOUTUBE_CLIENT_ID"), secret: env("YOUTUBE_CLIENT_SECRET") },
  instagram: { id: env("INSTAGRAM_APP_ID"), secret: env("INSTAGRAM_APP_SECRET") },
  tiktok: { id: env("TIKTOK_CLIENT_KEY"), secret: env("TIKTOK_CLIENT_SECRET") },
};
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-cron-key", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const sb = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });
const same = (a: string, b: string) => { if (!a || a.length !== b.length) return false; let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i); return x === 0; };
const short = (e: unknown) => String((e && (e as any).message) || e).slice(0, 400);
const form = (o: Record<string, string>) => new URLSearchParams(o).toString();
const IG_CONFIG = env("INSTAGRAM_CONFIG_ID"), IG = IG_CONFIG ? "https://graph.facebook.com/" : "https://graph.instagram.com/";
const FORM = { "Content-Type": "application/x-www-form-urlencoded" };
const inSecs = (s: unknown) => new Date(Date.now() + (Number(s) || 0) * 1000).toISOString();
const fileUrl = (path: string) => SUPABASE_URL + "/storage/v1/object/public/" + BUCKET + "/" + path.split("/").map(encodeURIComponent).join("/");
async function call(url: string, init: RequestInit = {}) {
  const r = await fetch(url, init), t = await r.text(); let d: any = null; try { d = JSON.parse(t); } catch (_) { /* not JSON */ }
  return { ok: r.ok, status: r.status, d: d || {}, text: t, headers: r.headers };
}
const why = (r: any) => { const d = r.d || {}, e = d.error; return String((e && (e.message || e.error_user_msg || e.code)) || d.error_description || d.error_message || d.message || (typeof e === "string" ? e : "") || r.text || "HTTP " + r.status).slice(0, 300); };
/* A short fingerprint of this file as deployed, so a deploy can be checked against the copy in the repository. */
const SRC = (async () => { try { const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(await Deno.readTextFile(new URL(import.meta.url)))); return [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, "0")).join("").slice(0, 16); } catch (_) { return "unknown"; } })();
function fullCaption(v: any) { return [String(v.caption || "").trim(), String(v.hashtags || "").trim()].filter(Boolean).join("\n\n"); }

/* ---------- sign-in to each platform ---------- */
function authUrl(p: string, state: string) {
  const a = APP[p];
  if (p === "youtube") return "https://accounts.google.com/o/oauth2/v2/auth?" + form({ client_id: a.id, redirect_uri: REDIRECT, response_type: "code", access_type: "offline", prompt: "consent", include_granted_scopes: "true", scope: "https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly", state });
  if (p === "instagram" && IG_CONFIG) return "https://www.facebook.com/dialog/oauth?" + form({ client_id: a.id, config_id: IG_CONFIG, redirect_uri: REDIRECT, response_type: "code", override_default_response_type: "true", state });
  if (p === "instagram") return "https://www.instagram.com/oauth/authorize?" + form({ client_id: a.id, redirect_uri: REDIRECT, response_type: "code", scope: "instagram_business_basic,instagram_business_content_publish", state });
  return "https://www.tiktok.com/v2/auth/authorize/?" + form({ client_key: a.id, redirect_uri: REDIRECT, response_type: "code", scope: "user.info.basic,video.publish", state });
}
/* Every channel has its own connected accounts, so every key is stored against a channel. */
async function saveTokens(ch: string, p: string, t: any) { const { error } = await sb.from("sq_tokens").upsert({ channel_id: ch, platform: p, ...t }, { onConflict: "channel_id,platform" }); if (error) throw new Error(error.message); }
async function exchange(ch: string, p: string, code: string) {
  const a = APP[p];
  if (p === "youtube") {
    const r = await call("https://oauth2.googleapis.com/token", { method: "POST", headers: FORM, body: form({ code, client_id: a.id, client_secret: a.secret, redirect_uri: REDIRECT, grant_type: "authorization_code" }) });
    if (!r.ok || !r.d.access_token) throw new Error("YouTube sign-in failed: " + why(r));
    if (!r.d.refresh_token) throw new Error("Google did not return a long-term key. Remove SQ Studio at myaccount.google.com/permissions, then connect again.");
    await saveTokens(ch, p, { access_token: r.d.access_token, refresh_token: r.d.refresh_token, access_expires: inSecs(r.d.expires_in), refresh_expires: null });
    const c = await call("https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true", { headers: { Authorization: "Bearer " + r.d.access_token } }), yt = (c.d.items || [])[0];
    if (!yt) throw new Error("This Google account has no YouTube channel.");
    return { account_name: yt.snippet.title, account_id: yt.id };
  }
  if (p === "instagram" && IG_CONFIG) {
    // Unified login: the code becomes a business token on graph.facebook.com. Meta's pages disagree on whether the redirect link is sent again, so both are tried.
    let r = await call(IG + "oauth/access_token?" + form({ client_id: a.id, client_secret: a.secret, redirect_uri: REDIRECT, code }));
    if (!r.ok || !r.d.access_token) { const r2 = await call(IG + "oauth/access_token?" + form({ client_id: a.id, client_secret: a.secret, code })); if (r2.ok && r2.d.access_token) r = r2; }
    if (!r.ok || !r.d.access_token) throw new Error("Instagram sign-in failed: " + why(r));
    const tk = r.d.access_token; let me = await call(IG + "me/assigned_instagram_accounts?" + form({ fields: "id,username", access_token: tk })), ig = (me.d.data || [])[0];
    if (!ig) { const pg = await call(IG + "me/accounts?" + form({ fields: "instagram_business_account{id,username}", access_token: tk })); ig = ((pg.d.data || []).find((x: any) => x.instagram_business_account) || {}).instagram_business_account; if (!ig) me = me.ok ? pg : me; }
    if (!ig || !ig.id) throw new Error("No Instagram account came with that sign-in. Choose your Instagram account on Meta's screen. " + (me.ok ? "" : why(me)));
    await saveTokens(ch, p, { access_token: tk, refresh_token: null, access_expires: r.d.expires_in ? inSecs(r.d.expires_in) : null, refresh_expires: null });
    return { account_name: ig.username ? "@" + ig.username : "Instagram account", account_id: String(ig.id) };
  }
  if (p === "instagram") {
    const r = await call("https://api.instagram.com/oauth/access_token", { method: "POST", headers: FORM, body: form({ client_id: a.id, client_secret: a.secret, grant_type: "authorization_code", redirect_uri: REDIRECT, code: code.replace(/#_$/, "") }) });
    const first = Array.isArray(r.d.data) ? r.d.data[0] : r.d;
    if (!r.ok || !first.access_token) throw new Error("Instagram sign-in failed: " + why(r));
    const l = await call("https://graph.instagram.com/access_token?" + form({ grant_type: "ig_exchange_token", client_secret: a.secret, access_token: first.access_token }));
    if (!l.ok || !l.d.access_token) throw new Error("Instagram would not give a long-term key: " + why(l));
    await saveTokens(ch, p, { access_token: l.d.access_token, refresh_token: null, access_expires: inSecs(l.d.expires_in || 5184000), refresh_expires: null });
    const me = await call("https://graph.instagram.com/me?" + form({ fields: "user_id,username", access_token: l.d.access_token }));
    if (!me.ok) throw new Error("Could not read the Instagram account: " + why(me));
    return { account_name: "@" + me.d.username, account_id: String(me.d.user_id || me.d.id || first.user_id) };
  }
  const r = await call("https://open.tiktokapis.com/v2/oauth/token/", { method: "POST", headers: FORM, body: form({ client_key: a.id, client_secret: a.secret, code, grant_type: "authorization_code", redirect_uri: REDIRECT }) });
  if (!r.ok || !r.d.access_token) throw new Error("TikTok sign-in failed: " + why(r));
  await saveTokens(ch, p, { access_token: r.d.access_token, refresh_token: r.d.refresh_token, access_expires: inSecs(r.d.expires_in), refresh_expires: inSecs(r.d.refresh_expires_in) });
  const me = await call("https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name", { headers: { Authorization: "Bearer " + r.d.access_token } }), u = (me.d.data && me.d.data.user) || {};
  return { account_name: u.display_name || "TikTok account", account_id: r.d.open_id || u.open_id || "" };
}
/* A working key for the platform, renewing it first when it is about to run out. */
async function token(ch: string, p: string) {
  const { data: t } = await sb.from("sq_tokens").select("*").eq("channel_id", ch).eq("platform", p).maybeSingle();
  if (!t || !t.access_token) throw new Error("Not connected. Connect the account again in SQ Studio.");
  const a = APP[p], left = t.access_expires ? new Date(t.access_expires).getTime() - Date.now() : Infinity;
  if (p === "instagram") {
    if (IG_CONFIG) { if (left <= 0) throw new Error("The Instagram connection ran out. Connect the account again in SQ Studio."); return t.access_token; }
    if (left > 10 * 86400000) return t.access_token;
    if (left <= 0) throw new Error("The Instagram connection ran out. Connect the account again in SQ Studio.");
    const r = await call("https://graph.instagram.com/refresh_access_token?" + form({ grant_type: "ig_refresh_token", access_token: t.access_token }));
    if (!r.ok || !r.d.access_token) return t.access_token;
    await saveTokens(ch, p, { access_token: r.d.access_token, access_expires: inSecs(r.d.expires_in || 5184000) }); return r.d.access_token;
  }
  if (left > 120000) return t.access_token;
  if (!t.refresh_token) throw new Error("The connection ran out. Connect the account again in SQ Studio.");
  const r = p === "youtube"
    ? await call("https://oauth2.googleapis.com/token", { method: "POST", headers: FORM, body: form({ client_id: a.id, client_secret: a.secret, refresh_token: t.refresh_token, grant_type: "refresh_token" }) })
    : await call("https://open.tiktokapis.com/v2/oauth/token/", { method: "POST", headers: FORM, body: form({ client_key: a.id, client_secret: a.secret, refresh_token: t.refresh_token, grant_type: "refresh_token" }) });
  if (!r.ok || !r.d.access_token) throw new Error("The connection ran out (" + why(r) + "). Connect the account again in SQ Studio.");
  await saveTokens(ch, p, { access_token: r.d.access_token, access_expires: inSecs(r.d.expires_in), ...(r.d.refresh_token ? { refresh_token: r.d.refresh_token } : {}), ...(r.d.refresh_expires_in ? { refresh_expires: inSecs(r.d.refresh_expires_in) } : {}) });
  return r.d.access_token;
}

/* ---------- posting. Each returns the fields to save on the post row. ---------- */
async function bytesOf(v: any) { const r = await fetch(fileUrl(v.storage_path)); if (!r.ok) throw new Error("The video file is missing from storage."); return new Uint8Array(await r.arrayBuffer()); }
async function postYouTube(v: any) {
  const tk = await token(v.channel_id, "youtube"), body = await bytesOf(v);
  const meta = { snippet: { title: String(v.title).slice(0, 100), description: fullCaption(v).slice(0, 4900), categoryId: "27" }, status: { privacyStatus: "public", selfDeclaredMadeForKids: false } };
  const s = await call("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status", { method: "POST", headers: { Authorization: "Bearer " + tk, "Content-Type": "application/json; charset=UTF-8", "X-Upload-Content-Type": "video/mp4", "X-Upload-Content-Length": String(body.length) }, body: JSON.stringify(meta) });
  const loc = s.headers.get("location"); if (!s.ok || !loc) throw new Error("YouTube refused the upload: " + why(s));
  const u = await call(loc, { method: "PUT", headers: { "Content-Type": "video/mp4", "Content-Length": String(body.length) }, body });
  if (!u.ok || !u.d.id) throw new Error("YouTube upload failed: " + why(u));
  // A thumbnail stored beside the video (same name, .jpg) is handed to YouTube. A failure here never fails the post.
  try { const th = await fetch(fileUrl(String(v.storage_path).replace(/\.mp4$/i, ".jpg"))); if (th.ok) await fetch("https://www.googleapis.com/upload/youtube/v3/thumbnails/set?uploadType=media&videoId=" + u.d.id, { method: "POST", headers: { Authorization: "Bearer " + tk, "Content-Type": "image/jpeg" }, body: new Uint8Array(await th.arrayBuffer()) }); } catch (_) { /* no thumbnail */ }
  const wide = /(^|\/)guide-/.test(String(v.storage_path));
  const locked = u.d.status && u.d.status.privacyStatus !== "public";
  return { status: "posted", external_id: u.d.id, url: (wide ? "https://www.youtube.com/watch?v=" : "https://www.youtube.com/shorts/") + u.d.id, error: locked ? "YouTube saved it as private. Google keeps uploads private until your project passes its check." : null };
}
async function postInstagram(v: any, post: any, acc: any) {
  const tk = await token(v.channel_id, "instagram"), ig = acc.account_id, st = post.state || {};
  if (!st.container) {
    const c = await call(IG + ig + "/media", { method: "POST", headers: FORM, body: form({ media_type: "REELS", video_url: fileUrl(v.storage_path), caption: fullCaption(v).slice(0, 2200), share_to_feed: "true", access_token: tk }) });
    if (!c.ok || !c.d.id) throw new Error("Instagram refused the video: " + why(c));
    return { status: "processing", state: { container: c.d.id, since: Date.now() } };
  }
  const q = await call(IG + st.container + "?" + form({ fields: "status_code,status", access_token: tk })), code = q.d.status_code;
  if (code === "ERROR" || code === "EXPIRED") throw new Error("Instagram could not process the video: " + (q.d.status || code));
  if (code !== "FINISHED") { if (Date.now() - (st.since || 0) > 3600000) throw new Error("Instagram was still processing after an hour."); return { status: "processing" }; }
  const pub = await call(IG + ig + "/media_publish", { method: "POST", headers: FORM, body: form({ creation_id: st.container, access_token: tk }) });
  if (!pub.ok || !pub.d.id) throw new Error("Instagram would not publish: " + why(pub));
  const link = await call(IG + pub.d.id + "?" + form({ fields: "permalink", access_token: tk }));
  return { status: "posted", external_id: pub.d.id, url: link.d.permalink || null, error: null };
}
async function postTikTok(v: any, post: any, settings: any) {
  const tk = await token(v.channel_id, "tiktok"), st = post.state || {}, H = { Authorization: "Bearer " + tk, "Content-Type": "application/json; charset=UTF-8" };
  if (!st.publish_id) {
    const ci = await call("https://open.tiktokapis.com/v2/post/publish/creator_info/query/", { method: "POST", headers: H }), opts = (ci.d.data && ci.d.data.privacy_level_options) || [];
    if (!ci.ok || !opts.length) throw new Error("TikTok would not accept a post right now: " + why(ci));
    const want = settings.tiktok_privacy, privacy = opts.includes(want) ? want : opts.includes("SELF_ONLY") ? "SELF_ONLY" : opts[0];
    const body = await bytesOf(v), info: any = { title: fullCaption(v).slice(0, 2200), privacy_level: privacy, disable_duet: false, disable_comment: false, disable_stitch: false };
    if (settings.tiktok_ai_label) info.is_aigc = true;
    const init = await call("https://open.tiktokapis.com/v2/post/publish/video/init/", { method: "POST", headers: H, body: JSON.stringify({ post_info: info, source_info: { source: "FILE_UPLOAD", video_size: body.length, chunk_size: body.length, total_chunk_count: 1 } }) });
    const d = init.d.data || {}; if (!init.ok || !d.upload_url) throw new Error("TikTok refused the video: " + why(init));
    const up = await fetch(d.upload_url, { method: "PUT", headers: { "Content-Type": "video/mp4", "Content-Length": String(body.length), "Content-Range": "bytes 0-" + (body.length - 1) + "/" + body.length }, body });
    if (!up.ok) throw new Error("TikTok upload failed (HTTP " + up.status + ").");
    return { status: "processing", state: { publish_id: d.publish_id, privacy, since: Date.now() } };
  }
  const q = await call("https://open.tiktokapis.com/v2/post/publish/status/fetch/", { method: "POST", headers: H, body: JSON.stringify({ publish_id: st.publish_id }) }), d = q.d.data || {};
  if (d.status === "FAILED") throw new Error("TikTok could not publish: " + (d.fail_reason || "no reason given"));
  if (d.status !== "PUBLISH_COMPLETE") { if (Date.now() - (st.since || 0) > 3600000) throw new Error("TikTok was still processing after an hour."); return { status: "processing" }; }
  const ids = d.publicaly_available_post_id || d.publicly_available_post_id || [];
  return { status: "posted", external_id: String(ids[0] || st.publish_id), url: null, error: st.privacy === "SELF_ONLY" ? "Posted as private (only you can see it). TikTok allows public posts once your app passes its audit." : null };
}

/* Move every open post one step forward. Long waits (Instagram and TikTok processing) carry over to the next run. */
async function advance(only?: string[]) {
  let q = sb.from("sq_posts").select("*, video:sq_videos(*)").in("status", ["pending", "processing"]).order("created_at").limit(12);
  if (only && only.length) q = q.in("id", only);
  const { data: posts } = await q; if (!posts || !posts.length) return 0;
  const { data: chans } = await sb.from("sq_channels").select("*"); const chan: any = {}; (chans || []).forEach((c: any) => chan[c.id] = c);
  const { data: accs } = await sb.from("sq_accounts").select("*"); const acc: any = {}; (accs || []).forEach((a: any) => acc[a.channel_id + "|" + a.platform] = a);
  await Promise.all(posts.map(async (p: any) => {
    let patch: any;
    try {
      if (!p.video) throw new Error("The video was deleted.");
      const mine = acc[p.video.channel_id + "|" + p.platform];
      if (!mine) throw new Error("Not connected. Connect the account in SQ Studio, then press Retry.");
      patch = p.platform === "youtube" ? await postYouTube(p.video) : p.platform === "instagram" ? await postInstagram(p.video, p, mine) : await postTikTok(p.video, p, chan[p.video.channel_id] || {});
    } catch (e) { patch = { status: "failed", error: short(e) }; }
    if (p.video && patch.status === "failed") await sb.from("sq_accounts").update({ last_error: patch.error }).eq("channel_id", p.video.channel_id).eq("platform", p.platform);
    else if (p.video && patch.status === "posted") await sb.from("sq_accounts").update({ last_error: null }).eq("channel_id", p.video.channel_id).eq("platform", p.platform);
    await sb.from("sq_posts").update({ ...patch, attempts: p.attempts + (p.status === "pending" ? 1 : 0), updated_at: new Date().toISOString() }).eq("id", p.id);
  }));
  return posts.length;
}
async function connected(ch: string) { const { data } = await sb.from("sq_accounts").select("platform").eq("channel_id", ch); return (data || []).map((a: any) => a.platform); }
/* Put one video out to the chosen platforms. */
async function send(videoId: string, platforms: string[]) {
  const rows = platforms.map((platform) => ({ video_id: videoId, platform, status: "pending", error: null, external_id: null, url: null, state: {}, updated_at: new Date().toISOString() }));
  const { data, error } = await sb.from("sq_posts").upsert(rows, { onConflict: "video_id,platform" }).select("id"); if (error) throw new Error(error.message);
  await sb.from("sq_videos").update({ status: "sent", sent_at: new Date().toISOString() }).eq("id", videoId);
  return (data || []).map((r: any) => r.id);
}
/* The daily post: once per day for each channel, at or after its chosen time, the next video in that channel's queue goes out. */
async function scheduleOne(s: any) {
  if (!s.enabled) return "off";
  const parts: any = {}; new Intl.DateTimeFormat("en-GB", { timeZone: s.tz || "Europe/London", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).forEach((x) => parts[x.type] = x.value);
  const today = parts.year + "-" + parts.month + "-" + parts.day, now = +parts.hour * 60 + +parts.minute;
  // Several posts a day: the first at post_time, the rest spread after it (at most 3 hours apart, done by 11pm). One goes out per due time; times missed while switched off are skipped, not sent in a burst.
  const [h, m] = String(s.post_time).slice(0, 5).split(":").map(Number), n = Math.min(10, Math.max(1, +s.posts_per_day || 1)), gap = n > 1 ? Math.max(20, Math.min(180, Math.floor((1380 - (h * 60 + m)) / (n - 1)))) : 0;
  const due = Array.from({ length: n }, (_, k) => Math.min(1430, h * 60 + m + k * gap)).filter((t) => t <= now).length, isToday = s.last_run_date === today, done = isToday ? (+s.sent_today || 1) : 0;
  if (done >= due) return "not due";
  const on = (await connected(s.id)).filter((p: string) => (s.platforms || {})[p] !== false); if (!on.length) return "no accounts";
  const { data: next } = await sb.from("sq_videos").select("id").eq("channel_id", s.id).eq("status", "queued").order("position").limit(1).maybeSingle(); if (!next) return "queue empty";
  // The claim only succeeds if nobody else has moved this channel on since we read it, so two runs can never post the same slot. Each channel is claimed on its own row.
  const claim = sb.from("sq_channels").update({ last_run_date: today, sent_today: due }).eq("id", s.id);
  const { data: claimed } = await (isToday ? claim.eq("last_run_date", today).eq("sent_today", +s.sent_today || 0) : claim.or("last_run_date.is.null,last_run_date.neq." + today)).select("id");
  if (!claimed || !claimed.length) return "already running";
  await send(next.id, on); return "sent";
}
async function schedule() {
  const { data: chans } = await sb.from("sq_channels").select("*").order("created_at"); const out: any = {};
  for (const c of chans || []) { try { out[c.name] = await scheduleOne(c); } catch (e) { out[c.name] = "error: " + short(e); } }
  return out;
}
async function channel(id: unknown) { const { data } = await sb.from("sq_channels").select("*").eq("id", String(id || "00000000-0000-0000-0000-000000000000")).maybeSingle(); return data; }

async function isAdmin(req: Request) {
  const tk = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, ""); if (!tk || tk.split(".").length !== 3) return false;
  const { data, error } = await sb.auth.getUser(tk); return !error && !!data.user && (data.user.app_metadata || {}).role === "admin";
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ ok: false, error: "POST only" }, 405);
  if (!SERVICE_KEY) return json({ ok: false, error: "The function is missing its service key." }, 500);
  let b: any = {}; try { b = await req.json(); } catch (_) { /* empty body */ }
  const action = String(b.action || "");
  try {
    if (action === "run") {
      const { data: k } = await sb.from("sq_secrets").select("value").eq("key", "cron").maybeSingle();
      if (!k || !same(req.headers.get("x-cron-key") || "", k.value)) return json({ ok: false, error: "Not allowed" }, 401);
      await sb.from("sq_oauth_states").delete().lt("created_at", new Date(Date.now() - 3600000).toISOString());
      const due = await schedule(), moved = await advance(); return json({ ok: true, due, moved, src: await SRC });
    }
    if (!(await isAdmin(req))) return json({ ok: false, error: "Please sign in as an admin." }, 401);
    const p = String(b.platform || "");
    if (action === "status") { const apps: any = {}; PLATFORMS.forEach((x) => apps[x] = !!(APP[x].id && APP[x].secret)); return json({ ok: true, apps, redirect: REDIRECT, instagram_unified: !!IG_CONFIG }); }
    if (action === "connect") {
      if (!PLATFORMS.includes(p)) return json({ ok: false, error: "Unknown platform" }, 400);
      if (!APP[p].id || !APP[p].secret) return json({ ok: false, error: "The app keys for this platform are not in Supabase yet." }, 400);
      const ch = await channel(b.channel_id); if (!ch) return json({ ok: false, error: "Choose a channel first." }, 400);
      const state = p + "." + crypto.randomUUID().replace(/-/g, ""); await sb.from("sq_oauth_states").insert({ state, platform: p, channel_id: ch.id });
      return json({ ok: true, url: authUrl(p, state) });
    }
    if (action === "exchange") {
      const state = String(b.state || ""), code = String(b.code || "");
      const { data: st } = await sb.from("sq_oauth_states").delete().eq("state", state).select("platform, channel_id").maybeSingle();
      if (!st || !code || !st.channel_id) return json({ ok: false, error: "That sign-in link has expired. Press Connect again." }, 400);
      const acc = await exchange(st.channel_id, st.platform, code);
      await sb.from("sq_accounts").upsert({ channel_id: st.channel_id, platform: st.platform, ...acc, connected_at: new Date().toISOString(), last_error: null }, { onConflict: "channel_id,platform" });
      return json({ ok: true, platform: st.platform, account_name: acc.account_name, channel_id: st.channel_id });
    }
    if (action === "disconnect") { const ch = String(b.channel_id || ""); if (!ch) return json({ ok: false, error: "Choose a channel first." }, 400);
      await sb.from("sq_tokens").delete().eq("channel_id", ch).eq("platform", p); await sb.from("sq_accounts").delete().eq("channel_id", ch).eq("platform", p); return json({ ok: true }); }
    if (action === "post_now") {
      const { data: vid } = await sb.from("sq_videos").select("channel_id").eq("id", String(b.video_id || "00000000-0000-0000-0000-000000000000")).maybeSingle(); if (!vid) return json({ ok: false, error: "That video is no longer in the queue." }, 400);
      const live = await connected(vid.channel_id), want = (Array.isArray(b.platforms) ? b.platforms : live).filter((x: string) => live.includes(x));
      if (!b.video_id || !want.length) return json({ ok: false, error: "Connect at least one account first." }, 400);
      const ids = await send(String(b.video_id), want); await advance(ids); return json({ ok: true });
    }
    if (action === "retry") {
      const { data: row } = await sb.from("sq_posts").update({ status: "pending", error: null, state: {}, updated_at: new Date().toISOString() }).eq("id", String(b.post_id || "")).eq("status", "failed").select("id").maybeSingle();
      if (!row) return json({ ok: false, error: "That post is not waiting for a retry." }, 400);
      await advance([row.id]); return json({ ok: true });
    }
    if (action === "caption") {
      const key = env("ANTHROPIC_API_KEY"); if (!key) return json({ ok: false, error: "Add ANTHROPIC_API_KEY to the Supabase secrets to use this button." }, 200);
      const title = String(b.title || "").slice(0, 200), draft = String(b.caption || "").slice(0, 1800); if (!title) return json({ ok: false, error: "Give the video a title first." }, 200);
      const ch = (await channel(b.channel_id)) || { name: "this channel", about: "" };
      const res: any = await new Anthropic({ apiKey: key }).beta.messages.create({
        model: env("SQ_STUDIO_MODEL") || "claude-opus-5-6", max_tokens: 2000, thinking: { type: "adaptive" }, output_config: { effort: "low" },
        betas: ["server-side-fallback-2026-07-01"], fallbacks: "default",
        system: "You write captions for short videos posted by the channel named " + JSON.stringify(ch.name) + ". About the channel, in its owner's words: " + JSON.stringify(String(ch.about || "no description given").slice(0, 600)) + ". Reply with JSON only: {\"caption\": string, \"hashtags\": string}. The caption is 1 to 3 short sentences in UK English: a hook that makes the right viewer want to watch, then one line with the channel's call to action if its description gives one. No emojis, no hashtags inside the caption, no invented facts, prices, statistics or rule numbers. hashtags is 5 to 7 relevant lowercase hashtags separated by spaces.",
        messages: [{ role: "user", content: "Video title: " + title + (draft ? "\nCurrent caption to improve: " + draft : "") }],
      } as any);
      if (res.stop_reason === "refusal") return json({ ok: false, error: "The AI declined. Try a different title." }, 200);
      const text = (res.content || []).filter((x: any) => x.type === "text").map((x: any) => x.text).join("").trim(), m = text.match(/\{[\s\S]*\}/);
      let out: any = null; try { out = JSON.parse(m ? m[0] : text); } catch (_) { /* not JSON */ }
      if (!out || !out.caption) return json({ ok: false, error: "The AI answer could not be read. Try again." }, 200);
      return json({ ok: true, caption: String(out.caption).slice(0, 1800), hashtags: String(out.hashtags || "").slice(0, 300) });
    }
    if (action === "refresh") { await advance(); return json({ ok: true }); }
    return json({ ok: false, error: "Unknown action" }, 400);
  } catch (e) { return json({ ok: false, error: short(e) }, 200); }
});
