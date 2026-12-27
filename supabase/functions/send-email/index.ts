// @ts-nocheck — plain JavaScript in a .ts file (the email designer is shared with admin.html)
// DriveSQ — send-email
// 1. POST { action: "send", messages: [...] }  — sends up to 100 emails in one Resend batch call.
//    Requires header x-admin-key = EMAIL_ADMIN_KEY. Skips unsubscribed contacts, adds a personal
//    one-click unsubscribe link + List-Unsubscribe headers to every email, records results in email_sends.
// 2. POST { action: "status" } (with x-admin-key)  — checks the function is configured.
// 4. POST { action: "monday" } (with x-admin-key)  — Monday instructor emails (weekly reminders, franchise fee, referral statement).
//    Schedule it: Supabase → Integrations → Cron → job "0 6,7 * * 1" → this function, POST body {"action":"monday","cron":true},
//    header x-admin-key. It only sends from 7am UK time and never twice in the same week.
// 3. GET/POST ?unsubscribe=1&e=<email>&t=<token>   — unsubscribe link (public, signed token).
//
// Secrets (Supabase → Edge Functions → Secrets):
//   RESEND_API_KEY     your Resend API key
//   EMAIL_ADMIN_KEY    a long random password; you enter the same value once in admin → Email → Settings
//   EMAIL_FROM         e.g.  DriveSQ <hello@drivesq.co.uk>   (domain verified in Resend)
//   EMAIL_REPLY_TO     optional, e.g. qaimabbasmohammed@gmail.com
//   UNSUBSCRIBE_SECRET optional; defaults to EMAIL_ADMIN_KEY
//   EMAIL_FUNCTION_NAME optional; the name you deployed this function as (send-email, sendemail…). Admin also sends it.
// Turn OFF "Verify JWT" for this function (dashboard: function → Details/Settings) so the unsubscribe link and
// mailbox one-click unsubscribe work. CLI:  supabase functions deploy send-email --no-verify-jwt

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "https://vwvbfqrlumvoabzkjxoa.supabase.co";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const RESEND_KEY = Deno.env.get("RESEND_API_KEY") || "";
const ADMIN_KEY = Deno.env.get("EMAIL_ADMIN_KEY") || "";
const FROM = Deno.env.get("EMAIL_FROM") || "DriveSQ <hello@drivesq.co.uk>";
const REPLY_TO = Deno.env.get("EMAIL_REPLY_TO") || "";
const UNSUB_SECRET = Deno.env.get("UNSUBSCRIBE_SECRET") || ADMIN_KEY;
// The function can be deployed as send-email, sendemail or send_email — unsubscribe links use whichever name it runs under.
const FN_NAME_RE = /^[A-Za-z][A-Za-z0-9_-]*$/;
function fnUrl(req: Request, hint?: string) {
  let name = Deno.env.get("EMAIL_FUNCTION_NAME") || "";
  if (!FN_NAME_RE.test(name) && hint && FN_NAME_RE.test(hint)) name = hint;
  if (!FN_NAME_RE.test(name)) {
    const seg = new URL(req.url).pathname.split("/").filter(Boolean);
    const i = seg.indexOf("v1"); const g = i >= 0 ? seg[i + 1] : seg[0];
    name = g && FN_NAME_RE.test(g) ? g : "send-email";
  }
  return SUPABASE_URL + "/functions/v1/" + name;
}

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-admin-key",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const EMAIL_RE = /^[^\s@<>()]+@[^\s@<>()]+\.[^\s@<>()]{2,}$/;
const norm = (e: string) => String(e || "").trim().toLowerCase();

async function sign(email: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(UNSUB_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode("unsub:" + norm(email)));
  return Array.from(new Uint8Array(sig)).slice(0, 16).map((b) => b.toString(16).padStart(2, "0")).join("");
}
function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
async function unsubUrl(email: string, base: string) {
  return base + "?unsubscribe=1&e=" + encodeURIComponent(norm(email)) + "&t=" + (await sign(email));
}
function esc(s: string) { return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string)); }

function page(title: string, msg: string, ok = true) {
  return new Response(`<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} — DriveSQ</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0204;color:#f3eeee;font-family:Inter,Arial,sans-serif;padding:20px}
.c{max-width:460px;text-align:center;background:#16080a;border:1px solid rgba(209,10,17,.35);border-radius:22px;padding:34px 26px}
h1{font-family:'Barlow Condensed',Oswald,Arial Narrow,sans-serif;text-transform:uppercase;font-size:2rem;margin:10px 0}
a{color:#F5C518}.i{font-size:2.6rem}</style></head><body><div class="c"><div class="i">${ok ? "✅" : "⚠️"}</div><h1>${esc(title)}</h1><p>${msg}</p><p><a href="https://www.drivesq.co.uk/">drivesq.co.uk</a></p></div></body></html>`,
    { status: ok ? 200 : 400, headers: { ...CORS, "Content-Type": "text/html; charset=utf-8" } });
}

// ==== GENERATED by tools/build_send_email.py — edit admin.html / monday.part.js, not here ==== START
const { build, text, personalise } = (function () {
  var ASSET = "https://www.drivesq.co.uk/email/";
  var esc = function (v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };

  var THEMES = {
    classic: { name: "Classic", page: "#f3eee8", card: "#ffffff", ink: "#1f1714", soft: "#5d534d", head: "#0b0204", accent: "#D10A11", gold: "#b07d00", box: "#fff7d6", boxInk: "#3d2f05", line: "#eee3d8", foot: "#8a7f78" },
    night: { name: "Night drive", page: "#0b0204", card: "#16080a", ink: "#f4eeee", soft: "#c9bcbc", head: "#0b0204", accent: "#D10A11", gold: "#F5C518", box: "#2a0a0d", boxInk: "#ffe680", line: "#2e1416", foot: "#8f7f80" },
    bold: { name: "Bold red", page: "#f6f1ec", card: "#ffffff", ink: "#1f1714", soft: "#5d534d", head: "#8f0007", accent: "#D10A11", gold: "#b07d00", box: "#fde8e9", boxInk: "#7a0006", line: "#f1d6d7", foot: "#8a7f78" },
    clean: { name: "Clean & professional", page: "#f4f5f7", card: "#ffffff", ink: "#1a1d21", soft: "#5b6168", head: "#111317", accent: "#C8102E", gold: "#8a6d00", box: "#f6f7f9", boxInk: "#1a1d21", line: "#e6e8eb", foot: "#8b9097" }
  };
  var BANNERS = {
    drive: { file: "banner-drive.gif", alt: "DriveSQ — Pass First Time" },
    gift: { file: "banner-gift.gif", alt: "DriveSQ Free Hour Draw — chance to win a free lesson" },
    pass: { file: "banner-pass.gif", alt: "Congratulations — another DriveSQ pass" },
    welcome: { file: "banner-welcome.gif", alt: "Welcome to DriveSQ — booking received" },
    booked: { file: "banner-booked.gif", alt: "You're booked in with DriveSQ" },
    ready: { file: "banner-ready.gif", alt: "Ready to start your driving lessons with DriveSQ?" },
    review: { file: "banner-review.gif", alt: "Help learners find DriveSQ — leave a Google review" },
    camera: { file: "banner-camera.gif", alt: "Share your DriveSQ pass photos" },
    weekly: { file: "banner-weekly.gif", alt: "DriveSQ weekly reminders for instructors" },
    voucher: { file: "banner-voucher.gif", alt: "£10 off your first 10 driving lesson hours with DriveSQ" },
    none: null
  };
  var FONT = "'Barlow Condensed','Arial Narrow',Arial,Helvetica,sans-serif", BODYF = "Inter,'Segoe UI',Arial,Helvetica,sans-serif";

  /* tiny formatting: **bold**, [text](url), blank line = new paragraph, lines starting "- " = bullets */
  function fmtInline(t, th) {
    return esc(t)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+|mailto:[^)\s]+|tel:[^)\s]+)\)/g, '<a href="$2" style="color:' + th.accent + ';font-weight:700;text-decoration:underline">$1</a>')
      .replace(/\{\{(first_name|name|email)\}\}/g, "{{$1}}");
  }
  function fmtBody(src, th, opt) {
    var isLi = function (l) { return /^\s*[-•]\s+/.test(l); };
    var list = function (lines) {
      return '<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 18px">' + lines.map(function (l) {
        return '<tr><td width="26" valign="top" style="padding:3px 0;font-family:' + BODYF + ';font-size:16px;line-height:24px;color:' + th.accent + ';font-weight:700">✓</td><td style="padding:3px 0;font-family:' + BODYF + ';font-size:16px;line-height:24px;color:' + th.ink + '">' + fmtInline(l.replace(/^\s*[-•]\s+/, ""), th) + "</td></tr>";
      }).join("") + "</table>";
    };
    var para = function (lines, last) { return '<p style="margin:0 0 ' + (last ? 18 : 8) + 'px;font-family:' + BODYF + ';font-size:16px;line-height:26px;color:' + th.ink + '">' + lines.map(function (l) { return fmtInline(l, th); }).join("<br>") + "</p>"; };
    var IMG = /^\s*!\[([^\]]*)\]\(((?:https?:\/\/|email\/)[^)\s]+)\)(\{(small|medium|full)\})?\s*$/;
    var img = function (l) {
      var m = l.match(IMG), size = m[4] || "medium", w = size === "small" ? 200 : size === "full" ? 520 : 340;
      var src = /^email\//.test(m[2]) ? (opt && opt.base ? opt.base : ASSET) + m[2].slice(6) : m[2];
      return '<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 18px"><tr><td align="center"><img src="' + esc(src) + '" width="' + w + '" alt="' + esc(m[1]) + '" style="width:100%;max-width:' + w + 'px;height:auto;border-radius:14px;display:block"></td></tr></table>';
    };
    var hr = '<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:6px 0 22px"><tr><td style="border-top:1px solid ' + th.line + ';font-size:0;line-height:0">&nbsp;</td></tr></table>';
    return String(src || "").replace(/\r/g, "").split(/\n{2,}/).map(function (b) {
      var lines = b.split("\n").filter(function (l) { return l.trim(); }), out = "", run = [], mode = null;
      var flush = function (end) { if (!run.length) return; out += mode === "li" ? list(run) : para(run, end); run = []; };
      lines.forEach(function (l, i) {
        if (IMG.test(l)) { flush(true); mode = null; out += img(l); return; }
        if (/^\s*-{3,}\s*$/.test(l)) { flush(true); mode = null; out += hr; return; }
        var m = isLi(l) ? "li" : "p"; if (m !== mode) { flush(false); mode = m; } run.push(l);
      });
      flush(true);
      return out;
    }).join("");
  }
  function button(text, url, th) {
    if (!text || !url) return "";
    var t = esc(text), u = esc(url);
    return '<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:8px auto 22px"><tr><td align="center" bgcolor="' + th.accent + '" style="border-radius:999px" class="dsq-btn">' +
      '<!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" href="' + u + '" style="height:54px;v-text-anchor:middle;width:300px" arcsize="50%" stroke="f" fillcolor="' + th.accent + '"><w:anchorlock/><center style="color:#ffffff;font-family:Arial,sans-serif;font-size:17px;font-weight:bold">' + t + "</center></v:roundrect><![endif]-->" +
      '<!--[if !mso]><!-- --><a href="' + u + '" target="_blank" style="display:inline-block;padding:17px 34px;font-family:' + BODYF + ';font-size:17px;font-weight:700;line-height:20px;color:#ffffff;text-decoration:none;border-radius:999px;background:' + th.accent + ';mso-padding-alt:0">' + t + " &rarr;</a><!--<![endif]-->" +
      "</td></tr></table>";
  }

  /* d: { theme, banner, subject, preheader, headline, greeting, body, highlightValue, highlightLabel, buttonText, buttonUrl, secondaryText, signoff, footerNote } */
  function build(d, opt) {
    opt = opt || {};
    var th = THEMES[d.theme] || THEMES.classic, base = opt.base || ASSET, bn = BANNERS[d.banner] || null;
    var pre = esc(d.preheader || "") + "&zwnj;&nbsp;".repeat(60);
    var hl = d.highlightValue ? '<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:4px 0 22px"><tr><td align="center" style="background:' + th.box + ';border-radius:16px;padding:20px 16px;border:1px solid ' + th.line + '">' +
      '<div style="font-family:' + FONT + ';font-size:44px;line-height:46px;font-weight:800;color:' + (d.theme === "night" ? th.gold : th.accent) + ';text-transform:uppercase" class="dsq-pop">' + esc(d.highlightValue) + "</div>" +
      (d.highlightLabel ? '<div style="font-family:' + BODYF + ';font-size:14px;line-height:20px;color:' + th.boxInk + ';margin-top:4px">' + fmtInline(d.highlightLabel, th) + "</div>" : "") + "</td></tr></table>" : "";
    var html = '<!DOCTYPE html><html lang="en-GB" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office"><head>' +
      '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="x-apple-disable-message-reformatting">' +
      '<meta name="color-scheme" content="' + (d.theme === "night" ? "dark" : "light") + '"><meta name="supported-color-schemes" content="' + (d.theme === "night" ? "dark" : "light") + '">' +
      "<title>" + esc(d.subject || "DriveSQ") + "</title>" +
      '<!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->' +
      '<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@700;800&family=Inter:wght@400;600;700&display=swap" rel="stylesheet">' +
      "<style>body{margin:0;padding:0;width:100%!important;-webkit-text-size-adjust:100%}img{border:0;outline:none;text-decoration:none;display:block}a{color:" + th.accent + "}" +
      "@media (max-width:620px){.dsq-wrap{width:100%!important}.dsq-pad{padding-left:22px!important;padding-right:22px!important}.dsq-h1{font-size:34px!important;line-height:36px!important}}" +
      /* gentle animation in clients that support CSS animation (Apple Mail, iOS Mail, some others) — everyone else sees the static design */
      "@keyframes dsqpulse{0%,100%{box-shadow:0 0 0 0 rgba(209,10,17,.45)}50%{box-shadow:0 0 0 10px rgba(209,10,17,0)}}" +
      "@keyframes dsqpop{0%{transform:scale(.92);opacity:.6}60%{transform:scale(1.04);opacity:1}100%{transform:scale(1)}}" +
      "@keyframes dsqshine{0%{background-position:-200% 0}100%{background-position:200% 0}}" +
      ".dsq-btn{animation:dsqpulse 2.2s ease-in-out infinite}.dsq-pop{animation:dsqpop .9s ease-out both}" +
      ".dsq-shine{background:linear-gradient(90deg,transparent 0%,rgba(255,255,255,.35) 50%,transparent 100%) no-repeat;background-size:50% 100%;animation:dsqshine 3.5s ease-in-out infinite}" +
      "@media (prefers-reduced-motion:reduce){.dsq-btn,.dsq-pop,.dsq-shine{animation:none!important}}</style></head>" +
      '<body style="margin:0;padding:0;background:' + th.page + '">' +
      '<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:' + th.page + '">' + pre + "</div>" +
      '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:' + th.page + '"><tr><td align="center" style="padding:24px 12px">' +
      '<!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->' +
      '<table role="presentation" class="dsq-wrap" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;background:' + th.card + ';border-radius:22px;overflow:hidden;border:1px solid ' + th.line + '">' +
      /* header (the animated banners already carry the logo, so the header only shows without a banner) */
      (bn ? "" : '<tr><td style="background:' + (d.theme === "bold" ? "linear-gradient(135deg,#1a0204,#8f0007 60%,#D10A11)" : th.head) + ';background-color:' + th.head + ';padding:18px 26px" class="dsq-pad">' +
      '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>' +
      '<td valign="middle" width="56"><img src="' + base + 'logo-96.png" width="44" height="44" alt="DriveSQ" style="width:44px;height:44px"></td>' +
      '<td valign="middle" style="font-family:' + FONT + ';font-size:26px;line-height:28px;font-weight:800;color:#ffffff;letter-spacing:.5px">Drive<span style="color:#ff2d35">SQ</span></td>' +
      '<td valign="middle" align="right" style="font-family:' + FONT + ';font-size:14px;line-height:16px;font-weight:700;letter-spacing:2px;color:#F5C518;text-transform:uppercase">Pass First Time</td></tr></table></td></tr>') +
      (bn ? '<tr><td style="background:' + th.head + ';line-height:0;font-size:0"><img src="' + base + bn.file + '" width="600" alt="' + esc(bn.alt) + '" style="width:100%;max-width:600px;height:auto"></td></tr>' : "") +
      /* body */
      '<tr><td class="dsq-pad" style="padding:34px 40px 10px">' +
      (d.headline ? '<h1 class="dsq-h1" style="margin:0 0 18px;font-family:' + FONT + ';font-size:40px;line-height:42px;font-weight:800;color:' + th.ink + ';text-transform:uppercase;letter-spacing:.3px">' + fmtInline(d.headline, th) + "</h1>" : "") +
      (d.greeting !== "" ? '<p style="margin:0 0 16px;font-family:' + BODYF + ';font-size:16px;line-height:26px;color:' + th.ink + ';font-weight:600">' + fmtInline(d.greeting || "Hi {{first_name}},", th) + "</p>" : "") +
      fmtBody(d.body, th, opt) + hl + button(d.buttonText, d.buttonUrl, th) +
      (d.secondaryText ? '<p style="margin:0 0 20px;font-family:' + BODYF + ';font-size:14px;line-height:22px;color:' + th.soft + ';text-align:center">' + fmtInline(d.secondaryText, th) + "</p>" : "") +
      '<p style="margin:6px 0 26px;font-family:' + BODYF + ';font-size:16px;line-height:26px;color:' + th.ink + '">' + fmtInline(d.signoff || "Speak soon,\n**The DriveSQ team**", th).replace(/\n/g, "<br>") + "</p>" +
      "</td></tr>" +
      /* contact strip */
      '<tr><td class="dsq-pad" style="padding:0 40px 26px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid ' + th.line + '"><tr>' +
      '<td style="padding-top:18px;font-family:' + BODYF + ';font-size:14px;line-height:22px;color:' + th.soft + '">' +
      '<a href="https://wa.me/447352932003" style="color:' + th.accent + ';font-weight:700;text-decoration:none">WhatsApp 07352 932003</a> &nbsp;·&nbsp; <a href="https://www.drivesq.co.uk/" style="color:' + th.accent + ';font-weight:700;text-decoration:none">drivesq.co.uk</a>' +
      "</td></tr></table></td></tr>" +
      "</table>" +
      /* footer */
      '<table role="presentation" class="dsq-wrap" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px"><tr><td class="dsq-pad" align="center" style="padding:20px 30px 6px;font-family:' + BODYF + ';font-size:12px;line-height:19px;color:' + th.foot + '">' +
      esc(d.footerNote || "You're getting this email because you booked or asked about driving lessons with DriveSQ.") +
      '<br>DriveSQ Driving School · Greater Manchester &amp; Solihull, UK<br><a href="https://www.drivesq.co.uk/terms.html" style="color:' + th.foot + ';text-decoration:underline">Terms &amp; conditions</a> · <a href="{{unsubscribe_url}}" style="color:' + th.foot + ';text-decoration:underline">Unsubscribe</a> from DriveSQ emails</td></tr></table>' +
      "<!--[if mso]></td></tr></table><![endif]-->" +
      "</td></tr></table></body></html>";
    return html;
  }

  function text(d) {
    var strip = function (s) { return String(s || "").replace(/^\s*!\[[^\]]*\]\([^)]*\)(\{\w+\})?\s*$/gm, "").replace(/^\s*-{3,}\s*$/gm, "").replace(/\*\*(.+?)\*\*/g, "$1").replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1 ($2)"); };
    return [d.headline ? strip(d.headline).toUpperCase() : "", "", strip(d.greeting || "Hi {{first_name}},"), "", strip(d.body),
      d.highlightValue ? "\n" + d.highlightValue + (d.highlightLabel ? " — " + strip(d.highlightLabel) : "") : "",
      d.buttonText && d.buttonUrl ? "\n" + d.buttonText + ": " + d.buttonUrl : "", d.secondaryText ? "\n" + strip(d.secondaryText) : "",
      "\n" + strip(d.signoff || "Speak soon,\nThe DriveSQ team"), "\n—\nDriveSQ Driving School · WhatsApp 07352 932003 · https://www.drivesq.co.uk/",
      strip(d.footerNote || "You're getting this email because you booked or asked about driving lessons with DriveSQ."), "Terms and conditions: https://www.drivesq.co.uk/terms.html", "Unsubscribe: {{unsubscribe_url}}"].join("\n").replace(/\n{3,}/g, "\n\n").trim();
  }

  /* personalise one email */
  function personalise(s, c) {
    var full = String((c && c.name) || "").trim(), first = full.split(/\s+/)[0] || "";
    first = first ? first.charAt(0).toUpperCase() + first.slice(1) : "";
    return String(s).replace(/\{\{first_name\}\}/g, esc(first || "there")).replace(/\{\{name\}\}/g, esc(full || "there")).replace(/\{\{email\}\}/g, esc((c && c.email) || ""));
  }

  return { build: build, text: text, personalise: personalise };
})();
const { STANDING, FOCUS } = (function () {
  const STANDING = "**Every lesson — the basics**\n- **Provisional licence:** check it's valid and the details match before the first drive\n- **Eyesight:** before the first lesson, check they can read a number plate from 20 metres (with glasses or lenses if they wear them)\n- **No phone:** you MUST NOT use a hand-held phone while supervising a learner (Highway Code rule 149) — put it on Do Not Disturb\n- **L plates** on the front and back, dual controls checked, seat belts on (rule 99)\n- **ADI badge** (or trainee licence) on display in the car\n- **Update the portal** after each lesson — status, lesson log and progress\n\n📘 [Open the Lesson Quality Guide](https://www.drivesq.co.uk/instructor-lesson-guide.html) — DVSA's 17 competencies and a 1-minute self-check";
  const FOCUS = [
    ["First lessons", "- Start somewhere quiet and explain the controls clearly\n- Set expectations for the first few lessons and agree a plan\n- Leave time at the end to talk through progress"],
    ["New referrals", "- Contact new students within 24 hours of being referred\n- Update their status straight away: Booked / Not booked yet / Can't reach / Not going ahead\n- If you can't take a student, tell us so we can reassign them quickly"],
    ["Rest and fatigue", "- Don't teach tired — tiredness increases the risk of collision (Highway Code rule 91)\n- Build breaks into long teaching days and keep water in the car"],
    ["Professional standards", "- Be on time and let students know early if you're running late\n- Keep messages and conversations professional and respectful\n- Take payments only as agreed with DriveSQ and the student"],
    ["Test preparation", "- Use mock tests on local routes before booking or confirming a test\n- Practise show me / tell me questions\n- Point students to the 14 theory mock tests in their Student Portal"],
    ["Weather and visibility", "- Check lights, demisting and tyres before lessons in bad weather\n- Teach longer stopping distances on wet and icy roads\n- Reschedule if conditions aren't safe for a learner"],
    ["Google reviews", "- At the end of the lesson, once you've parked and the engine is off, ask for an honest Google review before they go home\n- Hand them the DriveSQ Google review tag to tap with their phone, show the QR code in your portal, or send the link on WhatsApp — your portal reminds you when a lesson finishes\n- Ask every learner, not only the happy ones; never offer discounts or free lessons for a review, and never write one for them"],
    ["Reviews and passes", "- After a pass, ask the student for a Google review — it helps every DriveSQ instructor\n- Send us pass photos (with the student's permission) for the website"],
    ["Lesson records", "- Log every lesson in the portal so students can see their progress\n- Note the topics covered and what to work on next time"],
    ["Planning a quality lesson", "- Read last lesson's notes and agree one or two clear goals with the learner at the start\n- Choose a practice area that suits their level, and adapt the plan if it's too easy or too hard\n- Finish with the learner reflecting on their own performance (DVSA looks for this)"],
    ["Risk management", "- Agree at the start how responsibility for risk is shared, including when you'll use the dual controls\n- Give directions clearly and in good time; intervene early and in proportion\n- Debrief every intervention so it becomes a learning point. On a standards check, 7 or less on risk management is an automatic fail"],
    ["Coaching, not just instructing", "- Ask before you tell: \"What did you notice at that junction?\"\n- Match their learning style; give specific, timely feedback\n- Follow up their questions and keep a respectful, non-discriminatory manner"]];
  return { STANDING, FOCUS };
})();
// ===================== MONDAY INSTRUCTOR EMAILS =====================
// POST { action: "monday" }                      — send this week's Monday emails (each one only once per week)
// POST { action: "monday", dry: true }           — preview: returns every email without sending anything
// POST { action: "monday", cron: true }          — from Supabase Cron; waits until 7am UK time on Monday
//   • every approved instructor  → 📋 DriveSQ weekly reminders (rules + this week's focus)
//   • franchise instructors      → 💰 weekly franchise fee reminder (fee from admin → Growth settings)
//   • referral instructors       → 🧾 statement of students CONFIRMED BOOKED BY ADMIN and not yet paid, with each referral's amount
// Each one also goes to the Instructor Portal (admin_messages) and as a push notification.
const LONDON = "Europe/London";
function londonParts(d = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: LONDON, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", weekday: "short", hour12: false }).formatToParts(d).map((x) => [x.type, x.value]));
  return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour % 24, dow: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday) };
}
function londonMidnight(y, m, d) {            // the instant it is 00:00 in London on y-m-d
  const guess = Date.UTC(y, m - 1, d);
  const lp = londonParts(new Date(guess));
  const shownAsUTC = Date.UTC(lp.y, lp.m - 1, lp.d, lp.h);
  return new Date(guess - (shownAsUTC - guess));
}
function mondayStart(now = new Date()) {
  const p = londonParts(now), back = (p.dow + 6) % 7;
  const t = new Date(Date.UTC(p.y, p.m - 1, p.d) - back * 864e5);
  return londonMidnight(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}
const ukDate = (d, o) => new Date(d).toLocaleDateString("en-GB", Object.assign({ timeZone: LONDON }, o || { day: "numeric", month: "short", year: "numeric" }));
const firstName = (n) => String(n || "").trim().split(/\s+/)[0] || "";
const money = (v) => "£" + (Math.round(v * 100) / 100).toFixed(v % 1 ? 2 : 0);
const fmtPhone = (p) => { const d = String(p || "").replace(/\D/g, ""); return d.length === 11 && d[0] === "0" ? d.slice(0, 5) + " " + d.slice(5) : String(p || "").trim(); };
const PORTAL_URL = "https://www.drivesq.co.uk/dashboard.html";

function weeklyDesign(ins, ws) {
  const weekNo = Math.floor(ws.getTime() / (7 * 864e5)), f = FOCUS[weekNo % FOCUS.length], wc = ukDate(ws, { day: "numeric", month: "short" });
  return { theme: "clean", banner: "weekly", subject: `📋 DriveSQ weekly reminders: ${f[0]} (w/c ${wc})`, preheader: `This week's focus: ${f[0]} — plus the basics for every lesson.`,
    headline: `${f[0]}`, greeting: `Hi ${firstName(ins.full_name) || "there"},`,
    body: `**This week's focus: ${f[0]}**\n${f[1]}\n\n${STANDING}`, buttonText: "Open my Instructor Portal", buttonUrl: PORTAL_URL,
    signoff: "Thanks for all you do,\nThe DriveSQ team", footerNote: "You're getting this because you're a DriveSQ instructor." };
}
function franchiseDesign(ins, ws, fee) {
  const wc = ukDate(ws, { weekday: "long", day: "numeric", month: "long" });
  return { theme: "classic", banner: "none", transactional: true,
    subject: `💰 DriveSQ franchise fee: ${money(fee)} due today (w/c ${ukDate(ws, { day: "numeric", month: "short" })})`,
    preheader: `Hi ${firstName(ins.full_name)} — your weekly franchise fee is due today. Already paid? Please ignore this email.`,
    headline: "Weekly franchise **fee**", greeting: `Hi ${firstName(ins.full_name) || "there"},`,
    body: `Just a friendly reminder that this week's DriveSQ franchise fee is due today.\n\n✅ **Already paid? Please ignore this email** — thank you.\n\n- **Week:** commencing ${wc}\n- **Amount:** ${money(fee)}\n- **Due:** today\n\nPlease pay the usual way.\n\n` +
      `**How this amount is worked out**\n- It's your weekly franchise fee as agreed with DriveSQ: **${money(fee)} a week**\n- One fee per week (Monday to Sunday) — it doesn't change with the number of students or lessons that week\n- This reminder is sent automatically every Monday, so a payment made over the weekend may not show yet — if you've paid, please ignore it\n- Think the amount is wrong? Just reply and we'll check it`,
    highlightValue: money(fee), highlightLabel: `Franchise fee · week commencing ${wc}`,
    buttonText: "Open my Instructor Portal", buttonUrl: PORTAL_URL,
    secondaryText: "Any questions about your fee? Just reply to this email or [WhatsApp us](https://wa.me/447352932003).",
    signoff: "Thank you,\nThe DriveSQ team", footerNote: "You're getting this because you're a DriveSQ franchise instructor." };
}
function statementDesign(ins, ws, rows, paid) {
  const total = rows.reduce((s, r) => s + r._amt, 0), n = rows.length, wc = ukDate(ws, { day: "numeric", month: "short" });
  const line = (r, i) => `${i + 1}. **${r.student_name || "Student"}**` + (r.student_phone ? ` · ${fmtPhone(r.student_phone)}` : "") +
    (r.postcode || r.area ? ` · ${r.postcode || r.area}` : "") + ` · referred ${ukDate(r.created_at)} · **${money(r._amt)}**`;
  return { theme: "classic", banner: "none", transactional: true,
    subject: `🧾 Your DriveSQ referral statement: ${money(total)} for ${n} booked student${n > 1 ? "s" : ""} (w/c ${wc})`,
    preheader: `${n} booked student${n > 1 ? "s" : ""} · ${money(total)} in referral fees · already paid? Please ignore this email.`,
    headline: "Referral **statement**", greeting: `Hi ${firstName(ins.full_name) || "there"},`,
    body: `Here's your weekly statement of students we have down as **booked**, with the referral fee for each one.\n\n` +
      `✅ **Already paid? Please ignore this email** — thank you, and sorry for the reminder.\n\n` +
      `⚠️ **Please check this list — we may have made a mistake.** Tell us for each student whether they **booked** a lesson with you or **not**.\n\n` +
      rows.map(line).join("\n") +
      `\n\n**Total: ${money(total)}**` +
      `\n\n**Did any of these students NOT book?**\n- Just reply to this email or [WhatsApp us](https://wa.me/447352932003) with their name\n- If a student didn't book, their fee is **£0** — we'll remove it and send you a corrected total\n- If they all booked, there's nothing else you need to do` +
      (paid.length ? `\n\n**Paid since last week — thank you**\n` + paid.map((r) => `- ${r.student_name || "Student"} · ${money(r._amt)}`).join("\n") : "") +
      `\n\n**How your total is worked out**\n` +
      `- **Who is on the list:** students we referred to you who we've confirmed have booked a lesson with you (we check with you and with the student), and whose fee hasn't been paid yet\n` +
      `- **The fee for each student:** the referral fee recorded for that student in our referral records — it's shown next to each name (usually £25, or £30 for students referred from 1 January 2027)\n` +
      `- **The total:** those fees added together — ${rows.map((r) => money(r._amt)).join(" + ")} = **${money(total)}**\n` +
      `- **Not included:** students who haven't booked, students who cancelled or didn't go ahead, students moved to another instructor, replacement students we owe you, and any fee you've already paid\n` +
      `- **When it's made:** automatically every Monday from our records at that moment — so a payment made over the weekend may not show yet. If you've paid, please ignore this email`,
    highlightValue: money(total), highlightLabel: `Referral fees for ${n} student${n > 1 ? "s" : ""} marked booked · not booked = **£0**, just tell us`,
    buttonText: "Open my Instructor Portal", buttonUrl: PORTAL_URL,
    secondaryText: "Not booked, or something not right? Reply to this email or [WhatsApp us](https://wa.me/447352932003) — no charge for students who didn't book.",
    signoff: "Thank you,\nThe DriveSQ team", footerNote: "You're getting this because you're a DriveSQ referral instructor." };
}

async function resendBatch(mails) {
  if (!mails.length) return [];
  let r = null, out = null, tries = 0;
  while (tries++ < 3) {
    r = await fetch((Deno.env.get("RESEND_API_URL") || "https://api.resend.com") + "/emails/batch", { method: "POST", headers: { Authorization: "Bearer " + RESEND_KEY, "Content-Type": "application/json" }, body: JSON.stringify(mails) });
    out = await r.json().catch(() => ({}));
    if (r.status !== 429) break;
    await new Promise((res) => setTimeout(res, 1100 * tries));
  }
  const ids = out && Array.isArray(out.data) ? out.data : [];
  return mails.map((m, k) => (r && r.ok && ids[k]?.id ? { status: "sent", id: ids[k].id } : { status: "failed", error: (out && (out.message || out.error?.message)) || "Resend " + (r ? r.status : "error") }));
}

async function monday(sb, req, body) {
  const now = new Date(), lp = londonParts(now);
  if (body.cron && !body.force && (lp.dow !== 1 || lp.h < 7)) return { ok: true, waiting: "Runs from 7am UK time on Monday", london: lp };
  if (!SERVICE_KEY) return { ok: false, error: "SUPABASE_SERVICE_ROLE_KEY isn't available to the function" };
  if (!RESEND_KEY && !body.dry) return { ok: false, error: "RESEND_API_KEY is not set" };
  const ws = mondayStart(now), since = ws.toISOString(), base = fnUrl(req, String(body.fn_name || ""));
  const only = Array.isArray(body.only) ? body.only : ["W", "F", "R"];

  const cfgRow = await sb.from("growth_settings").select("value").eq("key", "config").maybeSingle();
  const cfg = Object.assign({ franchiseDef: 50, franchiseNew: 60, newFrom: "2026-11-16", franchiseBy: {}, refFee: 25 }, (cfgRow.data && cfgRow.data.value) || {});
  // a fee set on the instructor's profile wins; otherwise instructors who joined on or after cfg.newFrom (16 Nov 2026) pay franchiseNew (£60), earlier ones franchiseDef
  const feeFor = (ins) => { const v = parseFloat((cfg.franchiseBy || {})[ins.id]); if (!isNaN(v)) return v; const joined = String(ins.created_at || "").slice(0, 10); return joined && joined >= String(cfg.newFrom || "2026-11-16") ? (parseFloat(cfg.franchiseNew) || 60) : (parseFloat(cfg.franchiseDef) || 0); };
  const refAmt = (r) => parseFloat(r.amount) || 0;   // the amount in the Referrals section, exactly as admin shows it (blank = no fee)

  let insQ = sb.from("instructors").select("*").eq("status", "approved");
  if (body.instructor_id) insQ = insQ.eq("id", body.instructor_id);
  const { data: instructors, error: iErr } = await insQ;
  if (iErr) return { ok: false, error: "instructors: " + iErr.message };
  const ids = (instructors || []).map((i) => i.id);
  const { data: refs } = ids.length ? await sb.from("referrals").select("*").in("instructor_id", ids).limit(10000) : { data: [] };
  const { data: done } = ids.length ? await sb.from("admin_messages").select("instructor_id,subject").in("instructor_id", ids).gte("created_at", since) : { data: [] };
  const already = (iid, prefix) => (done || []).some((m) => m.instructor_id === iid && String(m.subject || "").startsWith(prefix));
  const { data: contactRows } = await sb.from("email_contacts").select("email_key,status,tags").limit(10000);
  const unsub = new Set((contactRows || []).filter((r) => r.status && r.status !== "subscribed").map((r) => r.email_key));
  // instructor opt-outs set from the instructor profile in admin (tags on the contact): all · fees & statements · weekly reminders
  const tagged = (tag) => new Set((contactRows || []).filter((r) => (r.tags || []).includes(tag)).map((r) => r.email_key));
  const optOutAll = tagged("opt_out_all"), optOutFees = tagged("opt_out_fees"), optOutWeekly = tagged("opt_out_weekly");
  (contactRows || []).forEach((r) => { if (r.status && r.status !== "subscribed" && !(r.tags || []).some((t) => t === "opt_out_fees" || t === "opt_out_weekly")) optOutAll.add(r.email_key); });

  // booked = confirmed by admin (same rule as _refAdminBooked in admin.html): admin's ✅, not just the instructor saying so
  const isBooked = (r) => { if (r.flag_color !== "green") return false; const n = String(r.admin_notes || ""), a = Math.max(n.lastIndexOf("✅ Booked — confirmed by admin"), n.lastIndexOf("✅ Booked — confirmed by instructor"), n.lastIndexOf("✅ Booked — confirmed by student")), b = n.lastIndexOf("↩️ Booked mark removed by admin"); return a > b || (a < 0 && r.reply_status !== "booked"); };
  const lastWeek = ws.getTime() - 7 * 864e5;
  const jobs = [];
  for (const ins of instructors || []) {
    const model = String(ins.instructor_model || "").toLowerCase();
    if (only.includes("F") && model === "franchise") {
      const fee = feeFor(ins);
      if (fee > 0 && !already(ins.id, "💰 DriveSQ franchise fee")) jobs.push({ ins, kind: "F", d: franchiseDesign(ins, ws, fee), type: "franchise_fee", amount: fee });
    }
    if (only.includes("R") && model === "referral") {
      const mine = (refs || []).filter((r) => r.instructor_id === ins.id && !r.is_cancelled && !r.is_credit && !/Reassigned to /.test(r.admin_notes || ""));
      const rows = mine.filter((r) => isBooked(r) && !r.is_paid).map((r) => Object.assign({}, r, { _amt: refAmt(r) })).filter((r) => r._amt > 0)
        .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
      const paid = mine.filter((r) => r.is_paid && r.paid_at && new Date(r.paid_at).getTime() >= lastWeek).map((r) => Object.assign({}, r, { _amt: refAmt(r) }));
      if (rows.length && !already(ins.id, "🧾 Your DriveSQ referral statement")) jobs.push({ ins, kind: "R", d: statementDesign(ins, ws, rows, paid), type: "general", amount: rows.reduce((s, r) => s + r._amt, 0), students: rows.length });
    }
    if (only.includes("W") && !already(ins.id, "📋 DriveSQ weekly reminders")) jobs.push({ ins, kind: "W", d: weeklyDesign(ins, ws), type: "general" });
  }

  if (body.dry) return { ok: true, dry: true, week: since, jobs: jobs.map((j) => ({ instructor_id: j.ins.id, name: j.ins.full_name, email: j.ins.email || null, kind: j.kind, subject: j.d.subject, amount: j.amount || null, students: j.students || null, html: personalise(build(j.d), { name: j.ins.full_name, email: j.ins.email }) })) };

  const out = [];
  for (let i = 0; i < jobs.length; i += 50) {
    const chunk = jobs.slice(i, i + 50), mails = [], at = [];
    for (let k = 0; k < chunk.length; k++) {
      const j = chunk[k], e = norm(j.ins.email || ""), d = j.d;
      // portal message first — it is also what stops a second send this week
      const plainBody = text(d).split("\n—\n")[0];
      await sb.from("admin_messages").insert([{ instructor_id: j.ins.id, subject: d.subject, body: j.kind === "W" ? d.body : plainBody, message_type: j.type, is_read: false, dismissed: false, created_at: new Date().toISOString() }]);
      try {
        await fetch(SUPABASE_URL + "/functions/v1/send-push", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + SERVICE_KEY },
          body: JSON.stringify(j.kind === "R"
            ? { instructor_id: j.ins.id, title: "💷 Referral payment due: £" + Math.round(j.amount || 0), body: (j.students || 0) + " student" + ((j.students || 0) === 1 ? "" : "s") + " booked. Tap to open your Referrals.", url: "/dashboard.html#referrals", tab: "referrals", tag: "dsq-ref-due", sound: "drivesq-reminder.wav" }
            : { instructor_id: j.ins.id, title: d.subject, body: String(d.preheader || "").slice(0, 120), url: "/dashboard.html" }) });
      } catch (_) { /* push is best effort */ }
      const res = { instructor: j.ins.full_name, kind: j.kind, subject: d.subject, email: e || null, status: "portal only" };
      out.push(res);
      if (!EMAIL_RE.test(e)) continue;
      if (optOutAll.has(e)) { res.status = "portal only (opted out of all emails)"; continue; }
      if ((j.kind === "F" || j.kind === "R") && optOutFees.has(e)) { res.status = "portal only (opted out of fee emails)"; continue; }
      if (j.kind === "W" && optOutWeekly.has(e)) { res.status = "portal only (opted out of weekly reminders)"; continue; }
      if (!d.transactional && unsub.has(e)) { res.status = "skipped (unsubscribed)"; continue; }
      const u = await unsubUrl(e, base), c = { name: j.ins.full_name, email: e };
      const mail = { from: FROM, to: [e], subject: d.subject, html: personalise(build(d), c).split("{{unsubscribe_url}}").join(u), text: personalise(text(d), c).split("{{unsubscribe_url}}").join(u),
        tags: [{ name: "campaign", value: "monday_" + j.kind }] };
      if (!d.transactional) mail.headers = { "List-Unsubscribe": `<${u}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" };
      if (REPLY_TO) mail.reply_to = REPLY_TO;
      mails.push(mail); at.push(res);
    }
    const rs = await resendBatch(mails);
    rs.forEach((r, k) => { at[k].status = r.status; if (r.error) at[k].error = r.error; });
  }
  const summary = { at: now.toISOString(), week: since, sent: out.filter((r) => r.status === "sent").length, portal: out.length, F: out.filter((r) => r.kind === "F").length, R: out.filter((r) => r.kind === "R").length, W: out.filter((r) => r.kind === "W").length, failed: out.filter((r) => r.status === "failed").length, by: body.cron ? "cron" : "admin" };
  if (out.length || body.cron) await sb.from("growth_settings").upsert({ key: "monday_last", value: summary, updated_at: now.toISOString() }, { onConflict: "key" });
  return { ok: true, ...summary, results: out };
}

// ===================== FOLLOW-UP EMAILS TO ENQUIRIES WHO HAVEN'T BOOKED =====================
// POST { action: "nurture", dry: true }                       — preview who is due what (sends nothing)
// POST { action: "nurture", test_to: "me@x.com", step: 1|2|3 } — send ONE sample to that address (no records touched)
// POST { action: "nurture", cron: true }                      — daily from Supabase Cron (9am–7pm UK only)
// OFF until switched on in admin (growth_settings "nurture_config" → enabled). Rules, every time:
//   • only website/WhatsApp enquiries created on or after the start date (default 15 Nov 2026) that left an email
//   • 3 emails at most: about 1 day, 4 days and 9 days after the enquiry (each sent once; each needs the one before)
//   • never to: students already booked (admin ✅ or paid), flagged 🚩, signed up to the Student Portal, cancelled, unsubscribed
//   • one sequence per email address; every email has an unsubscribe link
const NURTURE_AFTER_H = [0, 24, 96, 216], NURTURE_WINDOW_H = 72;
const waLink = (num, text) => "https://wa.me/" + num + "?text=" + encodeURIComponent(text);
const ukWa = (p) => { const d = String(p || "").replace(/\D/g, ""); return d.startsWith("44") ? d : d.startsWith("0") ? "44" + d.slice(1) : d.length >= 10 ? d : ""; };
function nurtureDesign(step, first, ins, place) {
  const hi = `Hi ${first || "there"},`, insFirst = ins ? firstName(ins.full_name) : "", insWa = ins ? ukWa(ins.phone) : "";
  const schoolWa = waLink("447352932003", `Hi DriveSQ, it's ${first || "a learner"} — I'd like to book driving lessons`);
  if (step === 1) {
    const body = ins
      ? `Thanks for getting in touch with DriveSQ.\n\n**${ins.full_name}** is your local instructor${place ? " for " + place : ""}. They have your details and will contact you to arrange your first lesson as soon as they're free. You're very welcome to message them first to say hello and tell them which days and times suit you.\n\nNot sure about anything yet? Just reply to this email or [WhatsApp us](${schoolWa}). No pressure.`
      : `Thanks for getting in touch with DriveSQ.\n\nWe're matching you with the best instructor${place ? " near " + place : " for you"} and they'll be in touch to arrange your first lesson. If you haven't heard from us yet, [WhatsApp us on 07352 932003](${schoolWa}) and we'll get straight back to you.\n\nNot sure about anything yet? Just reply to this email. No pressure.`;
    return { theme: "clean", banner: "welcome", subject: `Ready to start your driving lessons, ${first || "there"}?`, preheader: ins ? `${insFirst} has your details and will be in touch.` : "We're matching you with an instructor near you.",
      headline: "Ready for your **first lesson**?", greeting: hi, body, buttonText: ins && insWa ? `Message ${insFirst} on WhatsApp` : "Message us on WhatsApp",
      buttonUrl: ins && insWa ? waLink(insWa, `Hi ${insFirst}, it's ${first || "a new student"} from DriveSQ`) : schoolWa, signoff: "Best wishes,\nThe DriveSQ team", footerNote: "You're getting this because you asked DriveSQ about driving lessons." };
  }
  if (step === 2) {
    return { theme: "clean", banner: "none", subject: `${first || "Your"}${first ? "," : ""} first 10 hours for £330`, preheader: "Manual or automatic, same price, in every area we cover.",
      headline: "Your first 10 hours for **£330**", greeting: hi,
      body: `New learners at DriveSQ get their **first 10 hours for £330**, paid in advance, in every area we cover.\n\n- Manual or automatic: the same price\n- Your instructor picks you up from home, college or work\n- Patient, friendly instructors\n- 180+ five-star Google reviews\n\nWhenever you're ready, just message us and we'll get your first lesson booked.`,
      highlightValue: "£330", highlightLabel: "first 10 hours · new learners · paid in advance",
      buttonText: "Book my first lesson", buttonUrl: schoolWa, signoff: "Best wishes,\nThe DriveSQ team", footerNote: "You're getting this because you asked DriveSQ about driving lessons." };
  }
  return { theme: "clean", banner: "none", subject: `Still thinking about learning to drive, ${first || "there"}?`, preheader: "This is our last email about your enquiry.",
    headline: "Still thinking about **learning to drive**?", greeting: hi,
    body: `This is the last email from us about your enquiry, so we won't keep filling your inbox.\n\nIf you've already started lessons somewhere else, or you're just not ready yet, that's completely fine and you don't need to reply.\n\nIf you'd still like to learn with us, message us on WhatsApp and we'll pick it up straight away. Good luck, whatever you decide!`,
    buttonText: "Message us on WhatsApp", buttonUrl: schoolWa, signoff: "All the best,\nThe DriveSQ team", footerNote: "You're getting this because you asked DriveSQ about driving lessons." };
}
async function nurture(sb, req, body) {
  const now = new Date(), lp = londonParts(now);
  if (body.cron && !body.force && (lp.h < 9 || lp.h > 19)) return { ok: true, waiting: "Runs between 9am and 7pm UK time", london: lp };
  if (!RESEND_KEY && !body.dry) return { ok: false, error: "RESEND_API_KEY is not set" };
  const base = fnUrl(req, String(body.fn_name || ""));
  const cfgRow = await sb.from("growth_settings").select("value").eq("key", "nurture_config").maybeSingle();
  const cfg = Object.assign({ enabled: false, start: "2026-11-15" }, (cfgRow.data && cfgRow.data.value) || {});

  // one sample email to a test address: nothing is recorded and nobody else is emailed
  if (body.test_to) {
    const to = norm(String(body.test_to)); if (!EMAIL_RE.test(to)) return { ok: false, error: "That test email address doesn't look right" };
    const step = [1, 2, 3].includes(+body.step) ? +body.step : 1, d = nurtureDesign(step, "Sara", body.test_assigned === false ? null : { full_name: "Dawood Khan", phone: "07700900001" }, "M19");
    const u = await unsubUrl(to, base), c = { name: "Sara", email: to };
    const res = await resendBatch([{ from: FROM, to: [to], subject: "[TEST] " + d.subject, html: personalise(build(d), { name: niceFirst(c.name), email: c.email }).split("{{unsubscribe_url}}").join(u), text: lcRaw(text(d), c.name, c.email).split("{{unsubscribe_url}}").join(u), headers: { "List-Unsubscribe": `<${u}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" }, ...(REPLY_TO ? { reply_to: REPLY_TO } : {}) }]);
    return { ok: res[0].status === "sent", test: true, step, to, status: res[0].status, error: res[0].error || null };
  }
  if (!cfg.enabled && !body.dry) return { ok: true, off: true, message: "Follow-up emails are switched off in admin" };

  const startMs = new Date(String(cfg.start) + "T00:00:00Z").getTime();
  const { data: wl } = await sb.from("waiting_list").select("*").gte("created_at", new Date(startMs).toISOString()).order("created_at", { ascending: true }).limit(3000);
  const [{ data: refs }, { data: accts }, { data: ins }, { data: contacts }] = await Promise.all([
    sb.from("referrals").select("*").limit(10000), sb.from("student_accounts").select("phone,email").limit(10000),
    sb.from("instructors").select("*"), sb.from("email_contacts").select("email_key,status").limit(10000)]);
  const p10 = (p) => String(p || "").replace(/\D/g, "").slice(-10);
  const unsub = new Set((contacts || []).filter((r) => r.status && r.status !== "subscribed").map((r) => r.email_key));
  const isBooked = (r) => { if (r.is_paid) return true; if (r.flag_color !== "green") return false; const n = String(r.admin_notes || ""), a = Math.max(n.lastIndexOf("✅ Booked — confirmed by admin"), n.lastIndexOf("✅ Booked — confirmed by instructor"), n.lastIndexOf("✅ Booked — confirmed by student")), b = n.lastIndexOf("↩️ Booked mark removed by admin"); return a > b || (a < 0 && r.reply_status !== "booked"); };
  const closed = new Set(), booked = new Set();
  (refs || []).forEach((r) => { if (r.is_cancelled) return; const k = p10(r.student_phone); if (!k) return; if (isBooked(r)) booked.add(k); else if (r.flag_color === "red") closed.add(k); });
  const hasAcct = new Set(), hasAcctEmail = new Set();
  (accts || []).forEach((a) => { if (p10(a.phone)) hasAcct.add(p10(a.phone)); if (a.email) hasAcctEmail.add(norm(a.email)); });
  const insById = {}; (ins || []).forEach((i) => { insById[i.id] = i; });

  const jobs = [], seen = new Set(), skipped = { noEmail: 0, booked: 0, closed: 0, account: 0, unsubscribed: 0, cancelled: 0, notDue: 0 };
  for (const w of wl || []) {
    if (w.status === "cancelled" || w.status === "removed") { skipped.cancelled++; continue; }
    const e = lcEmailFromNotes(w.notes);
    if (!EMAIL_RE.test(e)) { skipped.noEmail++; continue; }
    if (seen.has(e)) continue; seen.add(e);
    const ph = p10(w.student_phone);
    if (ph && booked.has(ph)) { skipped.booked++; continue; }
    if (ph && closed.has(ph)) { skipped.closed++; continue; }
    if ((ph && hasAcct.has(ph)) || hasAcctEmail.has(e)) { skipped.account++; continue; }
    if (unsub.has(e)) { skipped.unsubscribed++; continue; }
    const sent = {}; String(w.notes || "").replace(/📧 Follow-up (\d) email sent/g, (_, n) => { sent[+n] = true; return ""; });
    const ageH = (now.getTime() - new Date(w.created_at).getTime()) / 36e5;
    let step = 0;
    for (const n of [3, 2, 1]) { if (!sent[n] && ageH >= NURTURE_AFTER_H[n] && ageH < NURTURE_AFTER_H[n] + NURTURE_WINDOW_H && (n === 1 || sent[n - 1])) { step = n; break; } }
    if (!step) { skipped.notDue++; continue; }
    const insr = w.assigned_instructor_id ? insById[w.assigned_instructor_id] : null, place = w.postcode ? String(w.postcode).toUpperCase().split(" ")[0] : (w.area || "");
    jobs.push({ w, e, step, d: nurtureDesign(step, firstName(w.student_name), insr, place) });
  }
  if (body.dry) return { ok: true, dry: true, enabled: !!cfg.enabled, start: cfg.start, skipped, jobs: jobs.map((j) => ({ student: j.w.student_name, email: j.e, step: j.step, subject: j.d.subject, assigned: !!j.w.assigned_instructor_id })) };

  const out = [];
  for (let i = 0; i < jobs.length; i += 50) {
    const chunk = jobs.slice(i, i + 50), mails = [], at = [];
    for (const j of chunk) {
      const u = await unsubUrl(j.e, base), c = { name: j.w.student_name, email: j.e };
      mails.push({ from: FROM, to: [j.e], subject: j.d.subject, html: personalise(build(j.d), { name: niceFirst(c.name), email: c.email }).split("{{unsubscribe_url}}").join(u), text: lcRaw(text(j.d), c.name, c.email).split("{{unsubscribe_url}}").join(u),
        headers: { "List-Unsubscribe": `<${u}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" }, tags: [{ name: "campaign", value: "followup_" + j.step }], ...(REPLY_TO ? { reply_to: REPLY_TO } : {}) });
      const res = { student: j.w.student_name, email: j.e, step: j.step, status: "pending" }; out.push(res); at.push({ res, j });
    }
    const rs = await resendBatch(mails);
    for (let k = 0; k < rs.length; k++) {
      at[k].res.status = rs[k].status; if (rs[k].error) at[k].res.error = rs[k].error;
      if (rs[k].status === "sent") {   // note it on the enquiry: this is what stops a repeat and what the student profile shows
        const w = at[k].j.w, line = `${ukDate(now)} · 📧 Follow-up ${at[k].j.step} email sent`;
        await sb.from("waiting_list").update({ notes: (w.notes ? w.notes + "\n" : "") + line }).eq("id", w.id);
      }
    }
  }
  const summary = { at: now.toISOString(), sent: out.filter((r) => r.status === "sent").length, failed: out.filter((r) => r.status === "failed").length, due: jobs.length, skipped };
  if (out.length || body.cron) await sb.from("growth_settings").upsert({ key: "nurture_last", value: summary, updated_at: now.toISOString() }, { onConflict: "key" });
  return { ok: true, ...summary, results: out };
}

// ===================== WELCOME EMAIL WHEN A WEBSITE BOOKING COMES IN =====================
// POST { action: "welcome", cron: true }   — from Supabase Cron every 2-5 minutes: emails every NEW website booking that left an email address
// POST { action: "welcome", dry: true }    — preview
// POST { action: "welcome", test_to: "me@x.com" } — one sample
// Rules: only bookings tagged [WEB] created in the last 3 days and on/after the start date; one welcome per email address (never twice);
// never to someone who unsubscribed; noted on the booking as "📧 Welcome email sent (booking received)" so admin does not send it again.
const WELCOME_PORTAL = "https://www.drivesq.co.uk/drivesq-student-portal.html", WELCOME_WA = "https://wa.me/447352932003";
// The app: one button that sends iPhone to the App Store and everyone else (Android, computers) to the Student Portal, plus both links spelled out.
const APP_STORE = "https://apps.apple.com/gb/app/id6840467373", STUDENT_PORTAL = "https://www.drivesq.co.uk/student.html", GET_APP = "https://www.drivesq.co.uk/get-app.html";
function welcomeSummary(notes) {
  const n = String(notes || ""), get = (k) => { const m = n.match(new RegExp("^" + k + ":\\s*(.+)$", "mi")); return m ? m[1].trim() : ""; };
  const pc = get("Postcode").toUpperCase().replace(/\s+/g, " "), area = pc ? pc.split(" ")[0] : "";
  return { ref: get("Ref"), rows: [["Reference", get("Ref")], ["Lessons", get("Gearbox")], ["Package", get("Package")], ["Area", area], ["Preferred start", get("Start")], ["Test date", get("Test date")]].filter((r) => r[1]) };
}
function welcomeDesign(notes) {
  const bs = welcomeSummary(notes);
  return { theme: "night", banner: "welcome", greeting: "Hi {{first_name}},", signoff: "Speak soon,\nThe DriveSQ team",
    subject: "Welcome to DriveSQ, {{first_name}} — we've received your booking" + (bs.ref ? " (" + bs.ref + ")" : ""), preheader: "Your instructor will be in touch shortly. Meanwhile, get the free DriveSQ app to confirm lessons and start learning.",
    headline: "We've got your **booking request**",
    body: "Thank you for choosing DriveSQ. We've received your details and we're already matching you with an instructor." + (bs.rows.length ? "\n\n**Your booking**\n" + bs.rows.map((r) => "- " + r[0] + ": **" + r[1] + "**").join("\n") : "") +
      "\n\n**What happens next**\n- We match you with a DVSA-approved instructor near you\n- Your instructor will contact you shortly to arrange your first lesson\n- Questions? Reply to this email or WhatsApp us — a real person will answer\n\n**📱 While you wait: get the free DriveSQ app**\nEverything for your lessons, in one place:\n- ✅ **Confirm your lessons** in one tap, with a reminder before each one\n- 📅 **Request and book lessons** with your instructor\n- 📚 **Learning resources:** 700+ theory questions, 14 mock tests, hazard perception and practical guides\n- 📈 **Track your progress** all the way to test day\n- 💬 **Message your instructor**\n\n**How to log in:** open the app and enter **the phone number you booked with**. No password needed.\n\n**On iPhone:** [Download it on the App Store](" + APP_STORE + ")\n**On Android or a computer:** [Open your free Student Portal](" + STUDENT_PORTAL + ") — it works in your browser\n\nDon't have your provisional licence yet? Apply on GOV.UK — you'll need it for your first lesson.",
    highlightValue: "10 hours for £330", highlightLabel: "New learner offer — your first 10-hour block, paid in advance (normally £350). Manual or automatic.", buttonText: "Download the free DriveSQ app", buttonUrl: GET_APP,
    secondaryText: "[Apply for a provisional licence (GOV.UK)](https://www.gov.uk/apply-first-provisional-driving-licence) · [WhatsApp us](" + WELCOME_WA + ")" + (bs.ref ? " · Please quote **" + bs.ref + "** if you contact us." : "") };
}
async function welcome(sb, req, body) {
  const now = new Date();
  if (!RESEND_KEY && !body.dry) return { ok: false, error: "RESEND_API_KEY is not set" };
  const base = fnUrl(req, String(body.fn_name || ""));
  const cfgRow = await sb.from("growth_settings").select("value").eq("key", "welcome_config").maybeSingle();
  const cfg = Object.assign({ enabled: true, start: "2026-11-22" }, (cfgRow.data && cfgRow.data.value) || {});
  if (body.test_to) {
    const to = norm(String(body.test_to)); if (!EMAIL_RE.test(to)) return { ok: false, error: "That test email address doesn't look right" };
    const d = welcomeDesign("Ref: DSQ-TEST1\nGearbox: Manual\nPackage: 10-hour block\nPostcode: M14 5AB\nStart: This week"), u = await unsubUrl(to, base), c = { name: "Sara", email: to };
    const res = await resendBatch([{ from: FROM, to: [to], subject: "[TEST] " + lcRaw(d.subject, c.name, c.email), html: personalise(build(d), { name: niceFirst(c.name), email: c.email }).split("{{unsubscribe_url}}").join(u), text: lcRaw(text(d), c.name, c.email).split("{{unsubscribe_url}}").join(u), headers: { "List-Unsubscribe": `<${u}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" }, ...(REPLY_TO ? { reply_to: REPLY_TO } : {}) }]);
    return { ok: res[0].status === "sent", test: true, to, status: res[0].status, error: res[0].error || null };
  }
  if (!cfg.enabled && !body.dry) return { ok: true, off: true, message: "Welcome emails are switched off" };
  const since = new Date(Math.max(now.getTime() - 3 * 864e5, new Date(String(cfg.start) + "T00:00:00Z").getTime())).toISOString();
  const { data: wl } = await sb.from("waiting_list").select("id,student_name,notes,status,created_at").gte("created_at", since).order("created_at", { ascending: true }).limit(500);
  const { data: contacts } = await sb.from("email_contacts").select("email_key,status").limit(10000);
  const unsub = new Set((contacts || []).filter((r) => r.status && r.status !== "subscribed").map((r) => r.email_key));
  const emailOf = (w) => lcEmailFromNotes(w.notes);
  const welcomed = new Set(); (wl || []).forEach((w) => { if (/Welcome email sent/.test(w.notes || "")) { const e = emailOf(w); if (e) welcomed.add(e); } });   // one welcome per address
  const jobs = [], skipped = { noEmail: 0, already: 0, unsubscribed: 0, notWeb: 0, cancelled: 0, failedBefore: 0 };
  for (const w of wl || []) {
    if (!/\[WEB\]/i.test(w.notes || "")) { skipped.notWeb++; continue; }
    if (/Welcome email could not be sent/.test(w.notes || "")) { skipped.failedBefore++; continue; }   // one failed attempt is noted on the booking and not repeated every run
    if (w.status === "cancelled" || w.status === "removed") { skipped.cancelled++; continue; }
    if (/Welcome email sent/.test(w.notes || "")) { skipped.already++; continue; }
    const e = emailOf(w); if (!EMAIL_RE.test(e)) { skipped.noEmail++; continue; }
    if (welcomed.has(e)) { skipped.already++; jobs.push({ w, e, mark: "dup" }); continue; }   // same address already welcomed: just note it, no second email
    if (unsub.has(e)) { skipped.unsubscribed++; jobs.push({ w, e, mark: "unsub" }); continue; }
    welcomed.add(e); jobs.push({ w, e, d: welcomeDesign(w.notes) });
  }
  if (body.dry) return { ok: true, dry: true, enabled: !!cfg.enabled, would_send: jobs.filter((j) => j.d).length, skipped, sample: jobs.filter((j) => j.d).slice(0, 5).map((j) => ({ student: j.w.student_name, email: String(j.e).replace(/^(.).*(@.*)$/, "$1***$2"), subject: j.d.subject })) };
  const real = jobs.filter((j) => j.d), out = [];
  for (let i = 0; i < real.length; i += 50) {
    const chunk = real.slice(i, i + 50), mails = [];
    for (const j of chunk) {
      const u = await unsubUrl(j.e, base), c = { name: j.w.student_name, email: j.e };
      mails.push({ from: FROM, to: [j.e], subject: lcRaw(j.d.subject, c.name, c.email), html: personalise(build(j.d), { name: niceFirst(c.name), email: c.email }).split("{{unsubscribe_url}}").join(u), text: lcRaw(text(j.d), c.name, c.email).split("{{unsubscribe_url}}").join(u),
        headers: { "List-Unsubscribe": `<${u}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" }, tags: [{ name: "campaign", value: "booking_welcome" }], ...(REPLY_TO ? { reply_to: REPLY_TO } : {}) });
    }
    const rs = await resendBatch(mails);
    for (let k = 0; k < rs.length; k++) {
      out.push({ student: chunk[k].w.student_name, status: rs[k].status, error: rs[k].error || null });
      const base = chunk[k].w.notes ? chunk[k].w.notes + "\n" : "";
      if (rs[k].status === "sent") await sb.from("waiting_list").update({ notes: base + `${ukDate(now)} · 📧 Welcome email sent (booking received) to ${chunk[k].e}` }).eq("id", chunk[k].w.id);
      else await sb.from("waiting_list").update({ notes: base + `${ukDate(now)} · 📧 Welcome email could not be sent (${String(rs[k].error || rs[k].status || "unknown").slice(0, 120)}). Not retried.` }).eq("id", chunk[k].w.id);
    }
  }
  for (const j of jobs.filter((x) => x.mark)) await sb.from("waiting_list").update({ notes: (j.w.notes ? j.w.notes + "\n" : "") + `${ukDate(now)} · 📧 Welcome email sent (booking received) — ${j.mark === "dup" ? "not sent again: this address was already welcomed" : "not sent: unsubscribed"}` }).eq("id", j.w.id);
  const sent = out.filter((r) => r.status === "sent").length, failed = out.length - sent;
  if (body.cron || sent || failed) await sb.from("growth_settings").upsert({ key: "welcome_last", value: { at: now.toISOString(), sent, failed, skipped }, updated_at: now.toISOString() }, { onConflict: "key" });
  return { ok: true, sent, failed, skipped, results: out };
}

// ===================== EMAIL LOOP: send one email to a list, N a day, round after round =====================
// Settings (admin → Email loop) are in growth_settings "emailloop"; progress is kept in growth_settings "emailloop_state".
// POST { action: "loop", dry: true }              — preview today's batch (sends nothing)
// POST { action: "loop", test_to: "me@x.com" }    — send ONE sample of the chosen email to that address
// POST { action: "loop", cron: true }             — from Supabase Cron (run it hourly; it sends once a day, from the chosen UK hour)
// Rules, always: only SUBSCRIBED contacts on the chosen list; never anyone who unsubscribed; nobody twice within the cooldown
// (minimum 7 days); a person is only sent the email once per round; every email has an unsubscribe link.
// ===================== NEW STUDENTS, MONTH BY MONTH (rolling) =====================
// listTag "__monthly_new__" in the loop settings. Every new student (Student Portal sign-up, or a website booking that was assigned) is added to the
// contacts with a month tag new-YYYY-MM. The oldest month is the TOP of the queue: its students get the chosen email, perDay a day. When everyone in a
// finished month has had it, that month is REMOVED from the queue (nobody's record is deleted) and the next month moves up. Each month can have its own email
// (monthlyDesigns["2026-12"]); a month without one uses the latest email chosen. Only subscribed people; nobody who unsubscribed; every email has an unsubscribe link.
const MONTHLY = "__monthly_new__", monthTag = (k) => "new-" + k, monthOf = (iso) => { const p = londonParts(new Date(iso)); return p.y + "-" + String(p.m).padStart(2, "0"); };
async function monthlyNew(sb, req, body, cfg, fallbackDesign, base, now, lp, today, perDay, cooldownMs) {
  const keep = Math.min(12, Math.max(1, parseInt(cfg.keepMonths, 10) || 3)), curKey = lp.y + "-" + String(lp.m).padStart(2, "0");
  const stRow = await sb.from("growth_settings").select("value").eq("key", "emailloop_monthly_state").maybeSingle();
  const st = Object.assign({ doneKeys: [], retired: [], history: [], totalSent: 0, lastRunDate: "" }, (stRow.data && stRow.data.value) || {});
  if (body.cron && !body.force) {
    if (!cfg.enabled) return { ok: true, off: true, message: "Email loop is switched off" };
    if (lp.h < (parseInt(cfg.hour, 10) || 10) || lp.h > 21) return { ok: true, waiting: `Sends from ${cfg.hour}:00 UK time`, london: lp };
    if (st.lastRunDate === today) return { ok: true, already: true, message: "Already ran today" };
  }
  if (!cfg.enabled && !body.dry && !body.force) return { ok: true, off: true, message: "Email loop is switched off" };

  // 1. bring this window's new students in as contacts (an unsubscribed person stays unsubscribed)
  const since = new Date(Date.UTC(lp.y, lp.m - 1 - (keep - 1), 1) - 864e5).toISOString(), found = new Map();
  const add = (email, name, iso) => { const e = norm(email); if (!EMAIL_RE.test(e) || !iso) return; const mk = monthOf(iso); if (!found.has(e) || mk < found.get(e).mk) found.set(e, { email: e, name: name || null, mk }); };
  try { const r = await sb.from("student_accounts").select("full_name,email,created_at").gte("created_at", since).limit(5000); (r.data || []).forEach((x) => add(x.email, x.full_name, x.created_at)); } catch (_) { /* table missing: skip */ }
  try { const r = await sb.from("waiting_list").select("student_name,notes,created_at,status").eq("status", "assigned").gte("created_at", since).limit(5000); (r.data || []).forEach((x) => { const m = String(x.notes || "").match(/(?:^|\n)\s*Email:\s*(\S+@\S+)/i); if (m) add(m[1], x.student_name, x.created_at); }); } catch (_) { /* skip */ }
  const emails = Array.from(found.keys()); let added = 0, tagged = 0;
  for (let i = 0; i < emails.length; i += 150) {
    const chunk = emails.slice(i, i + 150), { data: have } = await sb.from("email_contacts").select("id,email_key,tags,status").in("email_key", chunk), by = new Map((have || []).map((c) => [c.email_key, c]));
    for (const e of chunk) {
      const f = found.get(e), c = by.get(e), tag = monthTag(f.mk);
      if (!c) { added++; if (!body.dry) await sb.from("email_contacts").insert([{ email: e, name: f.name, sources: ["students"], tags: [tag], status: "subscribed", consent_note: "Became a DriveSQ student (soft opt-in: existing customer, similar services, opt-out in every email)" }]); }
      else if (c.status === "subscribed" && !(c.tags || []).some((t) => /^new-\d{4}-\d{2}$/.test(t))) { tagged++; if (!body.dry) await sb.from("email_contacts").update({ tags: (c.tags || []).concat(tag), updated_at: now.toISOString() }).eq("id", c.id); }
    }
  }

  // 2. the queue: oldest month first
  const { data: rows } = await sb.from("email_contacts").select("id,email,email_key,name,status,tags,last_sent_at,created_at").order("created_at", { ascending: true }).limit(20000);
  const key = (c) => c.email_key || norm(c.email), oldest = (() => { const d = new Date(Date.UTC(lp.y, lp.m - 1 - (keep - 1), 1)); return d.getUTCFullYear() + "-" + String(d.getUTCMonth() + 1).padStart(2, "0"); })();
  const cohorts = new Map(), retired = new Set((st.retired || []).map((x) => x.month));
  (rows || []).forEach((c) => {
    if (c.status !== "subscribed" || !EMAIL_RE.test(norm(c.email)) || (c.tags || []).includes("opt_out_all")) return;
    const ms = (c.tags || []).map((t) => (t.match(/^new-(\d{4}-\d{2})$/) || [])[1]).filter(Boolean).sort(); if (!ms.length) return;
    const mk = ms[0]; if (mk < oldest || retired.has(mk)) return;
    if (!cohorts.has(mk)) cohorts.set(mk, []); cohorts.get(mk).push(c);
  });
  const done = new Set(st.doneKeys || []), months = Array.from(cohorts.keys()).sort();
  const tooSoon = (c) => c.last_sent_at && now.getTime() - new Date(c.last_sent_at).getTime() < cooldownMs;
  const designFor = (mk) => (cfg.monthlyDesigns && cfg.monthlyDesigns[mk]) || fallbackDesign;
  const batch = []; let waiting = 0;
  for (const mk of months) for (const c of cohorts.get(mk)) { if (done.has(key(c))) continue; if (tooSoon(c)) { waiting++; continue; } if (batch.length < perDay) batch.push({ c, mk }); }
  const queue = () => months.map((mk) => { const all = cohorts.get(mk), dn = all.filter((c) => done.has(key(c))).length; return { month: mk, size: all.length, done: dn, remaining: all.length - dn, email: (designFor(mk) || {}).subject || "" }; });
  const info = { listTag: MONTHLY, monthly: true, keepMonths: keep, currentMonth: curKey, newStudentsFound: emails.length, newContacts: added, tagged, queue: queue(), wouldSend: batch.length, waitingCooldown: waiting, perDay, retired: (st.retired || []).slice(0, 12), enabled: !!cfg.enabled };
  if (body.dry) return { ok: true, dry: true, ...info, sample: batch.slice(0, 5).map((b) => String(b.c.email).replace(/^(.).*(@.*)$/, "$1***$2")) };

  const out = [], groups = new Map(); batch.forEach((b) => { if (!groups.has(b.mk)) groups.set(b.mk, []); groups.get(b.mk).push(b.c); });
  for (const [mk, list] of groups) {
    const d = designFor(mk); if (!d || !d.subject || !d.body) { out.push(...list.map((c) => ({ email: c.email, status: "no email chosen for " + mk }))); continue; }
    for (let i = 0; i < list.length; i += 50) {
      const chunk = list.slice(i, i + 50), mails = [];
      for (const c of chunk) {
        const e = norm(c.email), u = await unsubUrl(e, base), cc = { name: c.name || "", email: e };
        mails.push({ from: FROM, to: [e], subject: lcRaw(d.subject, cc.name, cc.email), html: personalise(build(d), { name: niceFirst(cc.name), email: cc.email }).split("{{unsubscribe_url}}").join(u), text: lcRaw(text(d), cc.name, cc.email).split("{{unsubscribe_url}}").join(u),
          headers: { "List-Unsubscribe": `<${u}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" }, tags: [{ name: "campaign", value: "monthly-new" }], ...(REPLY_TO ? { reply_to: REPLY_TO } : {}) });
      }
      const rs = await resendBatch(mails), okIds = [];
      rs.forEach((r, k) => { out.push({ email: chunk[k].email, status: r.status }); if (r.status === "sent") { okIds.push(chunk[k].id); done.add(key(chunk[k])); } });
      if (okIds.length) await sb.from("email_contacts").update({ last_sent_at: now.toISOString() }).in("id", okIds);
    }
  }
  const sent = out.filter((r) => r.status === "sent").length, failed = out.length - sent, notes = [];
  // a PAST month where everyone has had the email leaves the queue; the next month moves to the top
  for (const mk of months) { if (mk < curKey && cohorts.get(mk).every((c) => done.has(key(c)))) { st.retired = [{ month: mk, date: today, students: cohorts.get(mk).length }].concat(st.retired || []).slice(0, 36); notes.push(`${mk} finished and removed from the queue`); } }
  st.doneKeys = Array.from(done); st.lastRunDate = today; st.totalSent = (st.totalSent || 0) + sent;
  st.history = [{ date: today, sent, failed, round: 1 }].concat(st.history || []).slice(0, 30);
  await sb.from("growth_settings").upsert({ key: "emailloop_monthly_state", value: st, updated_at: now.toISOString() }, { onConflict: "key" });
  return { ok: true, sent, failed, roundNote: notes.join(". "), ...info, queue: undefined, remainingAfter: undefined };
}


// ===================== APP LAUNCH LIST ("__app_launch__") =====================
// One email to every CUSTOMER or ENQUIRER on the database (students, website bookings, draw entries): newest sign-up first, perDay a day, each person ONCE.
// When everyone has had it the list does NOT restart: every day it looks for people who joined since, and sends to them. Each run also adds new students /
// booking e-mails to the contacts first. Never emailed: anyone unsubscribed or bounced, instructors-only contacts, ADI enquirers, bought or imported lists.
const LAUNCH = "__app_launch__", LAUNCH_SRC = ["students", "bookings"];   // NOT draw entrants: the draw rules promise entering is not a marketing sign-up
async function launchPull(sb, table, cols) {
  const out = [];
  for (let from = 0; from < 40000; from += 1000) { const { data, error } = await sb.from(table).select(cols).range(from, from + 999); if (error || !data) break; out.push(...data); if (data.length < 1000) break; }
  return out;
}
async function launchSync(sb, rows, dry) {
  const have = new Set((rows || []).map((c) => c.email_key || norm(c.email))), dates = new Map(), found = new Map();
  const see = (email, name, iso, src, note) => {
    const e = norm(email); if (!EMAIL_RE.test(e)) return;
    const t = iso ? Date.parse(iso) || 0 : 0; if (t > (dates.get(e) || 0)) dates.set(e, t);
    if (!found.has(e)) found.set(e, { email: e, name: name || null, sources: [], note });
    const f = found.get(e); if (!f.sources.includes(src)) f.sources.push(src);
  };
  try { (await launchPull(sb, "student_accounts", "full_name,email,created_at")).forEach((x) => see(x.email, x.full_name, x.created_at, "students", "DriveSQ student (soft opt-in: existing customer)")); } catch (_) { /* table missing: skip */ }
  try { (await launchPull(sb, "waiting_list", "student_name,notes,created_at")).forEach((x) => { const em = lcEmailFromNotes(x.notes); if (em) see(em, x.student_name, x.created_at, "bookings", "Asked about / booked driving lessons (soft opt-in)"); }); } catch (_) { /* skip */ }
  const fresh = Array.from(found.values()).filter((f) => !have.has(f.email));   // new people only: an existing contact (and an unsubscribed one) is never touched
  let added = 0;
  if (!dry) for (let i = 0; i < fresh.length; i += 100) {
    const chunk = fresh.slice(i, i + 100).map((f) => ({ email: f.email, name: f.name, sources: f.sources, tags: ["app-launch"], status: "subscribed", consent_note: f.note }));
    const r = await sb.from("email_contacts").insert(chunk);
    if (!r.error) added += chunk.length; else for (const row of chunk) { const r2 = await sb.from("email_contacts").insert([row]); if (!r2.error) added++; }
  }
  return { dates, customers: new Set(found.keys()), fresh: fresh.length, added, pending: dry ? fresh : [] };
}

const LOOP_MAX_PER_DAY = 1000, LOOP_MIN_COOLDOWN = 7;
async function loop(sb, req, body) {
  const now = new Date(), lp = londonParts(now), today = `${lp.y}-${String(lp.m).padStart(2, "0")}-${String(lp.d).padStart(2, "0")}`;
  if (!RESEND_KEY && !body.dry) return { ok: false, error: "RESEND_API_KEY is not set" };
  const base = fnUrl(req, String(body.fn_name || ""));
  const [cfgRow, stRow] = await Promise.all([sb.from("growth_settings").select("value").eq("key", "emailloop").maybeSingle(), sb.from("growth_settings").select("value").eq("key", "emailloop_state").maybeSingle()]);
  const cfg = Object.assign({ enabled: false, listTag: "", perDay: 100, afterPerDay: 15, hour: 10, cooldownDays: 30, autoLoop: true, design: null }, (cfgRow.data && cfgRow.data.value) || {});
  let st = Object.assign({ round: 1, doneKeys: [], listTag: cfg.listTag, history: [], totalSent: 0, lastRunDate: "", finished: false }, (stRow.data && stRow.data.value) || {});
  const d = body.design || cfg.design;
  if (!d || !d.subject || !d.body) return { ok: false, error: "No email chosen yet. Pick one in admin → Email loop." };
  const perDay = Math.min(LOOP_MAX_PER_DAY, Math.max(1, parseInt(cfg.perDay, 10) || 100)), cooldownMs = Math.max(LOOP_MIN_COOLDOWN, parseInt(cfg.cooldownDays, 10) || 30) * 864e5;

  if (body.test_to) {
    const to = norm(String(body.test_to)); if (!EMAIL_RE.test(to)) return { ok: false, error: "That test email address doesn't look right" };
    const u = await unsubUrl(to, base), c = { name: "Sara", email: to };
    const res = await resendBatch([{ from: FROM, to: [to], subject: "[TEST] " + lcRaw(d.subject, c.name, c.email), html: personalise(build(d), { name: niceFirst(c.name), email: c.email }).split("{{unsubscribe_url}}").join(u), text: lcRaw(text(d), c.name, c.email).split("{{unsubscribe_url}}").join(u), headers: { "List-Unsubscribe": `<${u}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" }, ...(REPLY_TO ? { reply_to: REPLY_TO } : {}) }]);
    return { ok: res[0].status === "sent", test: true, to, status: res[0].status, error: res[0].error || null };
  }
  if (!cfg.listTag) return { ok: false, error: "No list chosen yet. Pick one in admin → Email loop." };
  if (cfg.listTag === "__monthly_new__") return await monthlyNew(sb, req, body, cfg, d, base, now, lp, today, perDay, cooldownMs);   // new students, month by month
  if (st.listTag !== cfg.listTag) st = { round: 1, doneKeys: [], listTag: cfg.listTag, history: st.history || [], totalSent: st.totalSent || 0, lastRunDate: "", finished: false };   // a new list starts from the beginning
  if (body.restart) { st = Object.assign(st, { round: (st.round || 1) + (st.finished ? 1 : 0), doneKeys: [], finished: false, lastRunDate: "" }); }

  if (body.cron && !body.force) {
    if (!cfg.enabled) return { ok: true, off: true, message: "Email loop is switched off" };
    if (lp.h < (parseInt(cfg.hour, 10) || 10) || lp.h > 21) return { ok: true, waiting: `Sends from ${cfg.hour}:00 UK time`, london: lp };
    if (st.lastRunDate === today) return { ok: true, already: true, message: "Already ran today" };
  }
  if (!cfg.enabled && !body.dry && !body.force) return { ok: true, off: true, message: "Email loop is switched off" };

  const isLaunch = cfg.listTag === LAUNCH;
  /* once EVERYONE on the database has had the app email (st.launchDoneAt), the daily number drops to afterPerDay (default 15) and only people who joined since are emailed */
  const aft = parseInt(cfg.afterPerDay, 10), perUse = isLaunch && st.launchDoneAt ? Math.min(perDay, Number.isFinite(aft) && aft >= 0 ? aft : 15) : perDay;
  const loadRows = () => sb.from("email_contacts").select("id,email,email_key,name,status,sources,tags,last_sent_at,created_at").order("created_at", { ascending: true }).limit(20000);
  let { data: rows } = await loadRows();
  const key = (c) => c.email_key || norm(c.email);
  let launch = null;
  if (isLaunch) { launch = await launchSync(sb, rows || [], !!body.dry); if (launch.added) ({ data: rows } = await loadRows()); else if (launch.pending.length) rows = (rows || []).concat(launch.pending.map((f) => ({ id: null, email: f.email, email_key: f.email, name: f.name, status: "subscribed", sources: f.sources, tags: ["app-launch"], last_sent_at: null, created_at: new Date().toISOString() }))); }   // (a preview counts the people who WOULD be added; nothing is saved)   // new students / booking e-mails join the list first
  const isCustomer = (c) => launch.customers.has(key(c)) || (c.sources || []).some((x) => LAUNCH_SRC.includes(x));
  const inList = (rows || []).filter((c) => c.status === "subscribed" && EMAIL_RE.test(norm(c.email)) && !(c.tags || []).includes("opt_out_all") && (isLaunch ? isCustomer(c) : (cfg.listTag === "__all__" || (c.tags || []).includes(cfg.listTag))));
  if (isLaunch) { const when = (c) => launch.dates.get(key(c)) || Date.parse(c.created_at) || 0; inList.sort((a, b) => when(b) - when(a)); }   // newest sign-up first
  const done = new Set(st.doneKeys || []), notDone = inList.filter((c) => !done.has(key(c)));
  const tooSoon = (c) => c.last_sent_at && now.getTime() - new Date(c.last_sent_at).getTime() < cooldownMs;
  const batch = [], skipKeys = []; let waiting = 0, earliest = null;
  for (const c of notDone) { if (tooSoon(c)) { waiting++; if (!isLaunch) skipKeys.push(key(c)); continue; } if (batch.length < perUse) batch.push(c); }   // (the app-launch list never marks someone done without emailing them: they just wait their turn)
  const info = { listTag: cfg.listTag, round: st.round || 1, listSize: inList.length, doneThisRound: inList.length - notDone.length, remaining: notDone.length, wouldSend: batch.length, waitingCooldown: waiting, perDay: perUse, firstPassDone: !!st.launchDoneAt, newStudentsOnly: !!(isLaunch && st.launchDoneAt), cooldownDays: Math.round(cooldownMs / 864e5), autoLoop: !!cfg.autoLoop, enabled: !!cfg.enabled, finished: !!st.finished, skippedRecent: waiting };
  if (body.dry) return { ok: true, dry: true, ...info, sample: batch.slice(0, 5).map((c) => String(c.email).replace(/^(.).*(@.*)$/, "$1***$2")) };
  if (st.finished && !body.force) return { ok: true, finished: true, ...info, message: "Round finished. Turn on auto-loop, use a new list or press Start again." };

  skipKeys.forEach((k) => done.add(k));   // recently emailed by another campaign: counted as done for this round, not emailed
  const out = [];
  for (let i = 0; i < batch.length; i += 50) {
    const chunk = batch.slice(i, i + 50), mails = [];
    for (const c of chunk) {
      const e = norm(c.email), u = await unsubUrl(e, base), cc = { name: c.name || "", email: e };
      mails.push({ from: FROM, to: [e], subject: lcRaw(d.subject, cc.name, cc.email), html: personalise(build(d), { name: niceFirst(cc.name), email: cc.email }).split("{{unsubscribe_url}}").join(u), text: lcRaw(text(d), cc.name, cc.email).split("{{unsubscribe_url}}").join(u),
        headers: { "List-Unsubscribe": `<${u}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" }, tags: [{ name: "campaign", value: isLaunch ? "app-launch" : "loop" }], ...(REPLY_TO ? { reply_to: REPLY_TO } : {}) });
    }
    let rs; try { rs = await resendBatch(mails); } catch (e) { rs = mails.map(() => ({ status: "failed", error: String((e && e.message) || e) })); }
    const okIds = [];
    rs.forEach((r, k) => { out.push({ email: chunk[k].email, status: r.status }); if (r.status === "sent") { okIds.push(chunk[k].id); done.add(key(chunk[k])); } });
    if (okIds.length) await sb.from("email_contacts").update({ last_sent_at: now.toISOString() }).in("id", okIds);
    st.doneKeys = Array.from(done); await sb.from("growth_settings").upsert({ key: "emailloop_state", value: st, updated_at: now.toISOString() }, { onConflict: "key" });   // saved after EVERY chunk, so a crash can never email the same people twice
  }
  const sent = out.filter((r) => r.status === "sent").length, failed = out.length - sent;
  st.doneKeys = Array.from(done); st.lastRunDate = today; st.totalSent = (st.totalSent || 0) + sent; st.listTag = cfg.listTag;
  const roundDone = inList.length > 0 && inList.every((c) => done.has(key(c)));
  if (isLaunch && roundDone && !st.launchDoneAt) st.launchDoneAt = today;   // first full pass finished: from tomorrow the lower afterPerDay rate and new students only
  let roundNote = isLaunch && roundDone ? "Everyone has had the app email. New students are added and emailed as they join." : "";
  if (roundDone && !isLaunch) { if (cfg.autoLoop) { roundNote = `Round ${st.round} finished. Starting round ${st.round + 1} from the beginning.`; st.round = (st.round || 1) + 1; st.doneKeys = []; } else { st.finished = true; roundNote = `Round ${st.round} finished. Stopped (auto-loop is off).`; } }
  st.history = [{ date: today, sent, failed, round: info.round }].concat(st.history || []).slice(0, 30);
  await sb.from("growth_settings").upsert({ key: "emailloop_state", value: st, updated_at: now.toISOString() }, { onConflict: "key" });
  return { ok: true, sent, failed, roundNote, ...info, remainingAfter: inList.length - (roundDone && cfg.autoLoop ? 0 : done.size) };
}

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

// ==== GENERATED ==== END

/* keep working after the HTTP answer has gone out (Supabase Edge Functions: EdgeRuntime.waitUntil). Returns false where that is not available. */
function background(p) { try { const er = globalThis.EdgeRuntime; if (er && typeof er.waitUntil === "function") { er.waitUntil(p); return true; } } catch (_) { /* not available */ } return false; }

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  const url = new URL(req.url);
  const sb = createClient(SUPABASE_URL, SERVICE_KEY);

  // ---------- unsubscribe (GET from the link in the email, POST from Gmail/Yahoo one-click) ----------
  if (url.searchParams.get("unsubscribe")) {
    const email = norm(url.searchParams.get("e") || ""), t = url.searchParams.get("t") || "";
    if (!email || !t || !safeEqual(t, await sign(email))) return page("Link not valid", "This unsubscribe link isn't valid. Reply to any DriveSQ email and we'll remove you straight away.", false);
    if (req.method === "GET" && !url.searchParams.get("confirm")) {
      return page("Unsubscribe?", `Stop DriveSQ marketing emails to <b>${esc(email)}</b>?<br><br>
        <form method="post" action="${esc(url.pathname + url.search)}&confirm=1"><button style="background:#D10A11;color:#fff;border:0;border-radius:999px;padding:12px 22px;font-weight:700;font-size:1rem;cursor:pointer">Yes, unsubscribe me</button></form>`);
    }
    const now = new Date().toISOString();
    const { data: ex } = await sb.from("email_contacts").select("id").eq("email_key", email).maybeSingle();
    if (ex) await sb.from("email_contacts").update({ status: "unsubscribed", unsubscribed_at: now, unsubscribe_note: req.method === "POST" && !url.searchParams.get("confirm") ? "one-click (mailbox)" : "unsubscribe link", updated_at: now }).eq("id", ex.id);
    else await sb.from("email_contacts").insert([{ email, status: "unsubscribed", unsubscribed_at: now, sources: ["unsubscribe"], unsubscribe_note: "unsubscribe link" }]);
    if (req.method === "POST" && !url.searchParams.get("confirm")) return new Response("ok", { headers: CORS });
    return page("You're unsubscribed", `We won't send marketing emails to <b>${esc(email)}</b> any more. You'll still hear from us about lessons you've booked.`);
  }

  // ---------- admin actions ----------
  const key = req.headers.get("x-admin-key") || "";
  if (!ADMIN_KEY || !safeEqual(key, ADMIN_KEY)) return json({ ok: false, error: "Wrong or missing admin email key" }, 401);
  let body: any = {};
  try { body = await req.json(); } catch { return json({ ok: false, error: "Bad JSON" }, 400); }

  if (body.action === "status") {
    const last = await sb.from("growth_settings").select("value").eq("key", "monday_last").maybeSingle();
    return json({ ok: true, from: FROM, replyTo: REPLY_TO || null, resend: !!RESEND_KEY, service: !!SERVICE_KEY, features: ["monday", "nurture", "loop", "welcome"], monday_last: (last.data && last.data.value) || null });
  }
  if (body.action === "loop") { try { if (body.cron && !body.dry && !body.test_to) { const pr = loop(sb, req, body).catch((e) => console.error("loop", e)); if (background(pr)) return json({ ok: true, accepted: true, message: "running in the background" }); return json(await pr); } return json(await loop(sb, req, body)); } catch (e) { return json({ ok: false, error: String((e && e.message) || e) }, 500); } }
  if (body.action === "welcome") { try { if (body.cron && !body.dry && !body.test_to) { const pr = welcome(sb, req, body).catch((e) => console.error("welcome", e)); if (background(pr)) return json({ ok: true, accepted: true, message: "running in the background" }); return json(await pr); } return json(await welcome(sb, req, body)); } catch (e) { return json({ ok: false, error: String((e && e.message) || e) }, 500); } }
  if (body.action === "nurture") { try { if (body.cron && !body.dry && !body.test_to) { const pr = nurture(sb, req, body).catch((e) => console.error("nurture", e)); if (background(pr)) return json({ ok: true, accepted: true, message: "running in the background" }); return json(await pr); } return json(await nurture(sb, req, body)); } catch (e) { return json({ ok: false, error: String((e && e.message) || e) }, 500); } }
  if (body.action === "lifecycle") { try { if (body.cron && !body.dry && !body.test_to) { const pr = lifecycle(sb, req, body).catch((e) => console.error("lifecycle", e)); if (background(pr)) return json({ ok: true, accepted: true, message: "running in the background" }); return json(await pr); } return json(await lifecycle(sb, req, body)); } catch (e) { return json({ ok: false, error: String((e && e.message) || e) }, 500); } }
  if (body.action === "monday") { try { if (body.cron && !body.dry && !body.test_to) { const pr = monday(sb, req, body).catch((e) => console.error("monday", e)); if (background(pr)) return json({ ok: true, accepted: true, message: "running in the background" }); return json(await pr); } return json(await monday(sb, req, body)); } catch (e) { return json({ ok: false, error: String((e && e.message) || e) }, 500); } }
  if (body.action !== "send") return json({ ok: false, error: "Unknown action" }, 400);
  if (!RESEND_KEY) return json({ ok: false, error: "RESEND_API_KEY is not set" }, 500);

  const base = fnUrl(req, String(body.fn_name || ""));
  const msgs: any[] = Array.isArray(body.messages) ? body.messages : [];
  if (!msgs.length) return json({ ok: false, error: "No messages" }, 400);
  if (msgs.length > 100) return json({ ok: false, error: "Max 100 emails per call" }, 400);

  // skip invalid + unsubscribed
  const emails = msgs.map((m) => norm(m.to));
  const { data: unsubRows } = await sb.from("email_contacts").select("email_key").in("email_key", emails).neq("status", "subscribed");
  const blocked = new Set((unsubRows || []).map((r: any) => r.email_key));
  const results: any[] = [], toSend: any[] = [], idx: number[] = [];
  for (let i = 0; i < msgs.length; i++) {
    const m = msgs[i], e = emails[i];
    if (!EMAIL_RE.test(e)) { results[i] = { to: e, status: "failed", error: "Invalid email address" }; continue; }
    if (blocked.has(e) && !body.test) { results[i] = { to: e, status: "skipped", error: "Unsubscribed" }; continue; }
    const u = await unsubUrl(e, base);
    const html = String(m.html || "").split("{{unsubscribe_url}}").join(u);
    const text = String(m.text || "").split("{{unsubscribe_url}}").join(u);
    const mail: any = {
      from: FROM, to: [e], subject: String(m.subject || "DriveSQ").slice(0, 250), html, text,
      headers: { "List-Unsubscribe": `<${u}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
      tags: [{ name: "campaign", value: String(body.campaign_id || "test").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 60) || "test" }],
    };
    if (REPLY_TO) mail.reply_to = REPLY_TO;
    toSend.push(mail); idx.push(i);
  }

  if (toSend.length) {
    let r: Response | null = null, out: any = null, tries = 0;
    while (tries++ < 3) {
      r = await fetch((Deno.env.get("RESEND_API_URL") || "https://api.resend.com") + "/emails/batch", { method: "POST", headers: { Authorization: "Bearer " + RESEND_KEY, "Content-Type": "application/json" }, body: JSON.stringify(toSend) });
      out = await r.json().catch(() => ({}));
      if (r.status !== 429) break;
      await new Promise((res) => setTimeout(res, 1100 * tries));
    }
    const ids = (out && Array.isArray(out.data)) ? out.data : [];
    idx.forEach((i, k) => {
      if (r && r.ok && ids[k]?.id) results[i] = { to: emails[i], status: "sent", id: ids[k].id };
      else results[i] = { to: emails[i], status: "failed", error: (out && (out.message || out.error?.message || out.name)) || ("Resend " + (r ? r.status : "error")) };
    });
  }

  // record results
  const now = new Date().toISOString();
  if (body.campaign_id && !body.test) {
    for (let i = 0; i < msgs.length; i++) {
      const res = results[i]; if (!res) continue;
      const patch: any = { status: res.status, provider_id: res.id || null, error: res.error || null, sent_at: res.status === "sent" ? now : null };
      if (msgs[i].send_id) await sb.from("email_sends").update(patch).eq("id", msgs[i].send_id);
    }
    const sentKeys = results.filter((r) => r && r.status === "sent").map((r) => r.to);
    if (sentKeys.length) await sb.from("email_contacts").update({ last_sent_at: now }).in("email_key", sentKeys);
  }
  return json({ ok: true, results });
});
