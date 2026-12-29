// @ts-nocheck
/* SQ Studio bulk import: adds one MP4 to the queue. Works only while a one-time key exists in sq_secrets (key = 'ingest').
   Delete that row to switch this function off. Body: the MP4 bytes. Header x-meta: base64 of JSON {slug, title, caption, hashtags, channel}.
   channel is a channel's name; left out, the video goes to the first channel.
   With thumb: true in x-meta the body is a JPEG thumbnail instead: it is stored beside that video (same name, .jpg) and YouTube is given it when the video posts. */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const sb = createClient(Deno.env.get("SUPABASE_URL"), Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });
const same = (a: string, b: string) => { if (!a || a.length !== b.length) return false; let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i); return x === 0; };
Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ ok: false, error: "POST only" }, 405);
  const { data: k } = await sb.from("sq_secrets").select("value").eq("key", "ingest").maybeSingle();
  if (!k || !same(req.headers.get("x-ingest-key") || "", k.value)) return json({ ok: false, error: "Not allowed" }, 401);
  try {
    const meta = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(req.headers.get("x-meta") || ""), (c) => c.charCodeAt(0))));
    const slug = String(meta.slug || "").replace(/[^a-z0-9-]/g, ""), bytes = new Uint8Array(await req.arrayBuffer());
    if (!slug || (!meta.title && !meta.thumb) || bytes.length < 10000) return json({ ok: false, error: "Missing slug, title or file" }, 400);
    let cq = sb.from("sq_channels").select("id").order("created_at").limit(1); if (meta.channel) cq = cq.ilike("name", String(meta.channel));
    const { data: ch } = await cq.maybeSingle(); if (!ch) return json({ ok: false, error: "No channel with that name" }, 400);
    const path = "library/" + (meta.channel ? ch.id.slice(0, 8) + "/" : "") + slug + ".mp4";
    if (meta.thumb) { if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes.length > 2000000) return json({ ok: false, error: "The thumbnail must be a JPEG under 2 MB" }, 400);
      const t = await sb.storage.from("sq-videos").upload(path.replace(/\.mp4$/, ".jpg"), bytes, { contentType: "image/jpeg", cacheControl: "3600", upsert: true }); return t.error ? json({ ok: false, error: t.error.message }, 500) : json({ ok: true, thumb: true }); }
    const up = await sb.storage.from("sq-videos").upload(path, bytes, { contentType: "video/mp4", cacheControl: "31536000", upsert: true });
    if (up.error) return json({ ok: false, error: up.error.message }, 500);
    const { data: old } = await sb.from("sq_videos").select("id").eq("storage_path", path).maybeSingle();
    const fields = { title: String(meta.title).slice(0, 100), caption: String(meta.caption || ""), hashtags: String(meta.hashtags || ""), bytes: bytes.length };
    if (old) { const r = await sb.from("sq_videos").update(fields).eq("id", old.id); if (r.error) return json({ ok: false, error: r.error.message }, 500); return json({ ok: true, updated: true }); }
    const { data: last } = await sb.from("sq_videos").select("position").eq("channel_id", ch.id).order("position", { ascending: false }).limit(1).maybeSingle();
    const r = await sb.from("sq_videos").insert({ ...fields, channel_id: ch.id, storage_path: path, position: ((last && last.position) || 0) + 1 });
    if (r.error) return json({ ok: false, error: r.error.message }, 500);
    return json({ ok: true, added: true });
  } catch (e) { return json({ ok: false, error: String((e && e.message) || e).slice(0, 300) }, 500); }
});
