// DriveSQ — "Ask AI" for Enquiries & Bookings.
// The admin page sends ONLY totals (enquiries, bookings, spend, fees per month). No names, phone numbers
// or other learner details are sent here or to Anthropic.
//
// Setup (once):
//   1. Supabase → Project settings → Edge Functions → Secrets: add ANTHROPIC_API_KEY (from console.anthropic.com).
//      EMAIL_ADMIN_KEY is already there for the email function; this function uses the same admin key.
//   2. Deploy:  supabase functions deploy growth-ai --no-verify-jwt
//
// POST { question?: string, numbers: {...} }  with header x-admin-key = EMAIL_ADMIN_KEY
// → { ok: true, answer: "..." }
import Anthropic from "npm:@anthropic-ai/sdk";

const ADMIN_KEY = Deno.env.get("EMAIL_ADMIN_KEY") || "";
const API_KEY = Deno.env.get("ANTHROPIC_API_KEY") || "";
const MODEL = Deno.env.get("GROWTH_AI_MODEL") || "claude-opus-5-6";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-admin-key",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json" } });
function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let x = 0;
  for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return x === 0;
}

const SYSTEM = `You are the numbers adviser for DriveSQ, a UK driving school in Greater Manchester that passes learners to self-employed instructors.
How the business earns: each learner who books with an instructor earns DriveSQ a referral fee (the "fee" in the data); a few instructors pay a weekly franchise fee instead. Costs are mainly Google Ads and Instagram/Facebook Ads.
Definitions used in the data (do not redefine them):
- enquiries = unique people who got in touch (same phone within 90 days counts once)
- booked = students the admin confirmed as booked (paid or ✅ confirmed) in Referrals, counted on the referral date
- rate = booked / enquiries
- spend = ad spend in GBP; months marked "estimated" use the daily budget, not the real bill
- payShare = the share of booked students whose fee actually gets paid
Rules:
- Work only from the numbers given. Show your arithmetic briefly. Never invent figures. If data is thin (under about 30 bookings), say how uncertain it is.
- Give a clear recommendation with a range (low / likely / high), not false precision.
- Money in £, UK English, short plain sentences, no jargon. At most about 250 words unless asked for more.
- Never suggest anything that breaks Google Ads policy or UK law, and never suggest paying for reviews.`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ ok: false, error: "POST only" }, 405);
  const key = req.headers.get("x-admin-key") || "";
  if (!ADMIN_KEY || !safeEqual(key, ADMIN_KEY)) return json({ ok: false, error: "Wrong or missing admin key" }, 401);
  if (!API_KEY) return json({ ok: false, error: "ANTHROPIC_API_KEY is not set in Supabase secrets yet" }, 503);

  let body: { question?: string; numbers?: unknown } = {};
  try { body = await req.json(); } catch { return json({ ok: false, error: "Bad JSON" }, 400); }
  const numbers = JSON.stringify(body.numbers ?? {});
  if (numbers.length > 20000) return json({ ok: false, error: "Too much data" }, 413);
  const question = String(body.question || "").slice(0, 600) ||
    "Check these numbers. Is the booking rate and cost per booking healthy? What daily Google Ads budget should we run next month, and roughly what profit should we expect?";

  try {
    const client = new Anthropic({ apiKey: API_KEY });
    // deno-lint-ignore no-explicit-any
    const res: any = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 4000,
      thinking: { type: "adaptive" },
      output_config: { effort: "medium" },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: SYSTEM,
      messages: [{ role: "user", content: `Numbers (JSON):\n${numbers}\n\nQuestion: ${question}` }],
    // deno-lint-ignore no-explicit-any
    } as any);
    if (res.stop_reason === "refusal") return json({ ok: false, error: "The AI declined this question. Try rewording it." }, 200);
    // deno-lint-ignore no-explicit-any
    const answer = (res.content || []).filter((b: any) => b.type === "text").map((b: any) => b.text).join("\n").trim();
    return json({ ok: true, answer: answer || "No answer came back. Try again.", model: res.model });
  } catch (e) {
    return json({ ok: false, error: "AI service error: " + ((e as Error)?.message || String(e)).slice(0, 300) }, 502);
  }
});
