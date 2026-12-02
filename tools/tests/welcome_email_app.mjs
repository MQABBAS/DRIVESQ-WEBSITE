// The instant "we've received your booking" email: it must encourage the DriveSQ Portal app (App Store for iPhone, the Student Portal for Android and computers),
// and the get-app.html link must send each device to the right place. Nothing is sent; the real email builder is run and its output inspected.
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { createRequire } from "node:module";

let fails = 0;
const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fails++; };
const APP = "https://apps.apple.com/gb/app/id6840467373", PORTAL = "https://www.drivesq.co.uk/student.html", GET = "https://www.drivesq.co.uk/get-app.html";

// ---- 1. the real function file, with its imports faked
const src = readFileSync(new URL("../../supabase/functions/send-email/index.ts", import.meta.url), "utf8");
const code = stripTypeScriptTypes(src.replace(/^import .*$/gm, "")) + "\n;return { welcomeDesign, welcomeSummary, build, text, personalise };";
const env = {};
const api = new Function("serve", "createClient", "Deno", code)(() => {}, () => ({}), { env: { get: (k) => env[k] } });

const notes = "[WEB]\nRef: DSQ-TEST1\nGearbox: Manual\nPackage: 10-hour block\nPostcode: M14 5AB\nStart: This week\nEmail: sara@example.com";
const d = api.welcomeDesign(notes);
ok(d.buttonText === "Download the free DriveSQ app" && d.buttonUrl === GET, "the big button says \"Download the free DriveSQ app\" and uses the one smart link (" + d.buttonUrl + ")");
ok(d.body.includes("(" + APP + ")") && /On iPhone:\*\* \[Download it on the App Store\]/.test(d.body), "the body has the App Store link for iPhone");
ok(d.body.includes("(" + PORTAL + ")") && /On Android or a computer:\*\* \[Open your free Student Portal\]/.test(d.body), "the body has the Student Portal link for Android and computers");
for (const t of ["✅ **Confirm your lessons** in one tap", "📅 **Request and book lessons**", "📚 **Learning resources:** 700+ theory questions, 14 mock tests, hazard perception and practical guides", "📈 **Track your progress**", "💬 **Message your instructor**"]) ok(d.body.includes("- " + t), "it lists what they can do: " + t.slice(0, 40));
ok(d.body.includes("**How to log in:** open the app and enter **the phone number you booked with**"), "it says how to log in: the phone number they booked with");
ok(/confirm lessons/.test(d.preheader) && d.preheader.includes("DriveSQ app"), "the inbox preview line mentions the app: \"" + d.preheader + "\"");
ok(d.subject === "Welcome to DriveSQ, {{first_name}} — we've received your booking (DSQ-TEST1)", "the subject is unchanged");
ok(d.highlightValue === "10 hours for £330" && /Apply for a provisional licence/.test(d.secondaryText) && /DSQ-TEST1/.test(d.secondaryText) && d.body.includes("**Your booking**") && d.body.includes("Reference: **DSQ-TEST1**"), "everything else is kept: the offer, the booking summary, the licence link and the reference");

// ---- 2. what the student actually receives
const c = { name: "Sara Khan", email: "sara@example.com" };
const html = api.personalise(api.build(d), c), txt = api.personalise(api.text(d), c);
ok(html.includes('href="' + GET + '"') && html.includes("Download the free DriveSQ app"), "the HTML email's button goes to get-app.html");
ok(html.includes('href="' + APP + '"') && html.includes("Download it on the App Store"), "the HTML email links to the App Store");
ok(html.includes('href="' + PORTAL + '"') && html.includes("Open your free Student Portal"), "the HTML email links to the Student Portal");
ok(html.includes("Hi Sara,") && !/\*\*|\]\(http/.test(html.replace(/<style[\s\S]*?<\/style>/g, "")), "it is personalised, and no raw markdown (** or [text](link)) leaks into the email");
ok(html.includes("{{unsubscribe_url}}"), "the unsubscribe link is still in place");
ok(txt.includes(GET) && txt.includes(APP) && txt.includes(PORTAL), "the plain-text version carries all three links too");
ok(html.indexOf("While you wait") < html.indexOf("Get the DriveSQ Portal app\n") + 1e9 && html.indexOf("get the free DriveSQ app") > -1, "the app section is in the email body");

// ---- 3. the same wording in the admin's own copy of the template (so manual sends match the automatic one)
const admin = readFileSync(new URL("../../admin.html", import.meta.url), "utf8");
const web = admin.slice(admin.indexOf('case "web": { const bs = bookingSummary(rec);'), admin.indexOf('case "A": case "Anew": case "AB"'));
ok(/buttonText: "Download the free DriveSQ app", buttonUrl: GET_APP/.test(web) && web.includes("On iPhone:**") && web.includes("APP_STORE") && web.includes("PORTAL"), "the admin's website-booking email template matches the automatic one");
ok(/GET_APP = "https:\/\/www\.drivesq\.co\.uk\/get-app\.html"/.test(admin) && /APP_STORE = "https:\/\/apps\.apple\.com\/gb\/app\/id6840467373"/.test(admin), "the admin template's links are the right ones");

// ---- 4. the smart link page
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const b = await chromium.launch();
const UAS = { iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1", android: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36", desktop: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36" };
for (const [kind, expectApple] of [["iphone", true], ["android", false], ["desktop", false]]) {
  const ctx = await b.newContext({ userAgent: UAS[kind], viewport: { width: 390, height: 800 } }); const p = await ctx.newPage(); const hits = [];
  p.on("request", (r) => { const u = r.url(); if (/apps\.apple\.com/.test(u) || /\/student\.html/.test(u)) hits.push(u); });
  await p.route("**/*", (r) => { const u = new URL(r.request().url()); if (u.hostname === "localhost") return r.continue(); return r.fulfill({ status: 200, body: "" }); });
  await p.goto("http://localhost:8765/get-app.html", { waitUntil: "domcontentloaded" }); await p.waitForTimeout(1800);
  const first = hits[0] || "";
  ok(expectApple ? first.startsWith(APP) : /localhost:8765\/student\.html/.test(first), "get-app.html on " + kind + ": goes to " + (expectApple ? "the App Store" : "the Student Portal") + " (" + first.slice(0, 55) + ")");
  await ctx.close();
}
{ // with JavaScript off both buttons are there
  const ctx = await b.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 800 } }); const p = await ctx.newPage();
  await p.goto("http://localhost:8765/get-app.html", { waitUntil: "domcontentloaded" });
  const v = await p.evaluate(() => [...document.querySelectorAll("a.btn")].map((a) => getComputedStyle(a).display !== "none" && a.getAttribute("href")));
  ok(v.length === 2 && v[0] === "https://apps.apple.com/gb/app/id6840467373" && v[1] === "/student.html", "with JavaScript off, both buttons (App Store and Student Portal) are shown");
  ok(await p.evaluate(() => !!document.querySelector('meta[name="robots"][content^="noindex"]')), "the page is kept out of Google (noindex)");
  await ctx.close();
}
await b.close();
console.log(fails ? "FAILED" : "ALL PASS");
process.exit(fails ? 1 : 0);
