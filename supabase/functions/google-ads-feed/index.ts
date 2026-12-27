// @ts-nocheck — plain JavaScript in a .ts file
// DriveSQ — google-ads-feed: the "Learner booked (DriveSQ)" file for Google Ads, fetched by Google on a schedule.
// Google Ads › Goals › Uploads › Schedules › + › Source: HTTPS › this function's URL, with
//   …/functions/v1/google-ads-feed/learners-booked.csv  (Data Manager needs .csv; ?format=classic = manual-upload format)
//   username: drivesq   password: the GADS_FEED_KEY secret.        (or add ?key=… to the URL)
// The file holds only Google click IDs, the date booked and the referral fee: no names, phone numbers or emails.
// Secrets (Supabase → Edge Functions → Secrets):  GADS_FEED_KEY  a long random password (e.g. 40 letters and digits)
// Turn OFF "Verify JWT" for this function (Google can't send a Supabase token). CLI:
//   supabase functions deploy google-ads-feed --no-verify-jwt
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { rows, csv, csvDataManager } from "./feed.mjs";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "https://vwvbfqrlumvoabzkjxoa.supabase.co";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const KEY = Deno.env.get("GADS_FEED_KEY") || "";

function same(a, b) {  // constant-time compare
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0;
}
function given(req) {
  const q = new URL(req.url).searchParams.get("key");
  if (q) return q;
  const h = req.headers.get("authorization") || "";
  if (h.startsWith("Basic ")) { try { const s = atob(h.slice(6)); return s.slice(s.indexOf(":") + 1); } catch (_) {} }
  return "";
}

serve(async (req) => {
  if (KEY.length < 20) return new Response("Not set up: add the GADS_FEED_KEY secret (20+ characters).", { status: 503 });
  if (!same(given(req), KEY)) return new Response("Unauthorised", { status: 401, headers: { "WWW-Authenticate": 'Basic realm="DriveSQ"' } });
  const db = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });
  const since = new Date(Date.now() - 92 * 864e5).toISOString();
  const [wl, kept, refs, instrs] = await Promise.all([
    db.from("waiting_list").select("student_name,student_phone,notes,created_at").gte("created_at", since).ilike("notes", "%Google click: %").limit(5000),
    // clicks kept by the keep_google_ad_click trigger, so a booking removed from the list still counts
    db.from("google_ad_clicks").select("student_name,student_phone,click_line,created_at").gte("created_at", since).limit(5000),
    db.from("referrals").select("student_name,student_phone,amount,instructor_id,is_paid,is_cancelled,is_credit,flag_color,admin_notes,reply_status,created_at").gte("created_at", since).limit(10000),
    db.from("instructors").select("id,instructor_model")
  ]);
  if (wl.error || refs.error) return new Response("Database error", { status: 500 });
  const franchise = new Set((instrs.data || []).filter(i => String(i.instructor_model || "").toLowerCase() === "franchise").map(i => String(i.id)));
  const fee = Date.now() >= Date.parse("2027-01-01T00:00:00Z") ? 30 : 25;
  const clicks = [...(wl.data || []), ...((kept.data || []).map(k => ({ student_name: k.student_name, student_phone: k.student_phone, notes: k.click_line, created_at: k.created_at })))];
  const list = rows(clicks, refs.data, { franchise, fee });
  // Data Manager format (column names on the first line). ?format=classic gives the manual-upload format.
  const body = new URL(req.url).searchParams.get("format") === "classic" ? csv(list) : csvDataManager(list);
  return new Response(body, {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="drivesq-learners-booked.csv"', "cache-control": "no-store" }
  });
});
