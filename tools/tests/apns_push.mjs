// send-push: the iPhone (Apple push) part. Uses a throw-away signing key and a fake Apple server. Nothing is sent anywhere.
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { stripTypeScriptTypes } from "node:module";
import { execFileSync } from "node:child_process";
import { webcrypto as crypto } from "node:crypto";

let fails = 0;
const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fails++; };
const src = readFileSync(new URL("../../supabase/functions/send-push/index.ts", import.meta.url), "utf8");
const dir = mkdtempSync(join(tmpdir(), "apns-"));

// 0. the whole function file is valid code once the types are removed
const whole = stripTypeScriptTypes(src.replace(/^import .*$/gm, ""));
writeFileSync(join(dir, "whole.mjs"), whole);
try { execFileSync(process.execPath, ["--check", join(dir, "whole.mjs")]); ok(true, "the whole send-push file has no syntax errors"); } catch (e) { ok(false, "syntax: " + e.message.slice(0, 200)); }

// 1. pull out just the Apple block
const block = src.slice(src.indexOf("// ---- APNS-BEGIN"), src.indexOf("// ---- APNS-END"));
const env = {};
globalThis.Deno = { env: { get: (k) => env[k] } };
writeFileSync(join(dir, "apns.mts"), stripTypeScriptTypes(block + "\nexport { sendApns, apnsJwt, apnsConfigured, apnsTokenIsDead };"));
const m = await import(join(dir, "apns.mts"));

// a throw-away P-256 key in the same format Apple gives (.p8 = PKCS8 PEM)
const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
const pkcs8 = Buffer.from(await crypto.subtle.exportKey("pkcs8", kp.privateKey)).toString("base64").match(/.{1,64}/g).join("\n");
const pem = "-----BEGIN PRIVATE KEY-----\n" + pkcs8 + "\n-----END PRIVATE KEY-----\n";

ok(m.apnsConfigured() === false, "without the Apple secrets, iPhone sending is switched off");
Object.assign(env, { APNS_KEY_ID: "ABC123DEFG", APNS_TEAM_ID: "RYAD5SJSD7", APNS_KEY_P8: pem });
ok(m.apnsConfigured() === true, "with the secrets set, it is switched on");

// 2. one send, against a fake Apple
let seen = null;
globalThis.fetch = async (url, init) => { seen = { url, init }; return new Response("", { status: 200 }); };
const r = await m.sendApns("a".repeat(64), { title: "Lesson booked", body: "Tue 10:00", url: "/student.html", tab: "home", tag: "drivesq-student" });
ok(r.ok === true && r.status === 200, "a 200 from Apple counts as sent");
ok(seen.url === "https://api.push.apple.com/3/device/" + "a".repeat(64), "it posts to Apple's production server for that device");
const h = seen.init.headers;
ok(h["apns-topic"] === "uk.co.drivesq.portal" && h["apns-push-type"] === "alert" && h["apns-priority"] === "10", "topic is the app's bundle id, type alert, priority 10");
const body = JSON.parse(seen.init.body);
ok(body.aps.alert.title === "Lesson booked" && body.aps.alert.body === "Tue 10:00" && body.aps.sound === "drivesq-alert.wav" && body.tab === "home", "the alert has the title, text, the DriveSQ sound and the tab to open");

// 3. the signing token is valid ES256 and carries the right team and key
const jwt = h.authorization.replace(/^bearer /, "");
const [hd, cl, sg] = jwt.split(".");
const dec = (x) => JSON.parse(Buffer.from(x, "base64url").toString());
ok(dec(hd).alg === "ES256" && dec(hd).kid === "ABC123DEFG" && dec(cl).iss === "RYAD5SJSD7" && Math.abs(dec(cl).iat - Date.now() / 1000) < 5, "token header and claims are what Apple expects");
const valid = await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, kp.publicKey, Buffer.from(sg, "base64url"), new TextEncoder().encode(hd + "." + cl));
ok(valid, "the token's signature checks out against the public key (so Apple will accept it)");
ok((await m.apnsJwt()) === jwt, "the token is re-used for 40 minutes, not re-made for every message");

// 3b. each message can pick its own bundled sound; anything else falls back to the general DriveSQ alert
await m.sendApns("a".repeat(64), { title: "x", body: "y", sound: "drivesq-reminder.wav" });
ok(JSON.parse(seen.init.body).aps.sound === "drivesq-reminder.wav", "a lesson reminder plays the reminder sound");
await m.sendApns("a".repeat(64), { title: "x", body: "y", sound: "../../evil.wav" });
ok(JSON.parse(seen.init.body).aps.sound === "drivesq-alert.wav", "an unknown sound name is ignored (falls back to the general alert)");

// 3c. alerts expire: a reminder must never show up after the lesson has started
const T0 = Math.floor(Date.now() / 1000);
await m.sendApns("a".repeat(64), { title: "x", body: "y", ttl: 1800 });
const exp = Number(seen.init.headers["apns-expiration"]);
ok(exp >= T0 + 1795 && exp <= T0 + 1805, "a 30-minute alert expires in 30 minutes (Apple drops it afterwards)");
await m.sendApns("a".repeat(64), { title: "x", body: "y" });
ok(Number(seen.init.headers["apns-expiration"]) - T0 >= 86395, "with no time given, an alert is held for a day at most");
const clamp = new Function("return (" + stripTypeScriptTypes(src.match(/function clampTtl[^\n]*/)[0]).replace(/^function clampTtl/, "function") + ")")();
ok(clamp(1800) === 1800 && clamp(5) === 60 && clamp(999999) === 86400 && clamp("x") === 86400 && clamp(undefined) === 86400 && clamp(-5) === 86400, "the valid-for time is limited to 1 minute .. 1 day, bad values fall back to a day");

// 4. a pasted key with literal \n characters still works (a common way secrets get saved)
Object.assign(env, { APNS_KEY_P8: pem.replace(/\n/g, "\\n") });
const r2 = await m.sendApns("b".repeat(64), { title: "x", body: "y" });
ok(r2.ok === true, "a key saved with \\n instead of line breaks still works");

// 5. dead tokens and errors
ok(m.apnsTokenIsDead({ status: 410, reason: "Unregistered" }) && m.apnsTokenIsDead({ status: 400, reason: "BadDeviceToken" }) && !m.apnsTokenIsDead({ status: 500, reason: "InternalServerError" }) && !m.apnsTokenIsDead({ status: 200, reason: "" }), "dead phones are removed, temporary Apple errors are not");
globalThis.fetch = async () => new Response(JSON.stringify({ reason: "BadDeviceToken" }), { status: 400 });
const r3 = await m.sendApns("c".repeat(64), { title: "x", body: "y" });
ok(r3.ok === false && r3.reason === "BadDeviceToken", "Apple's reason is passed back");
globalThis.fetch = async () => { throw new Error("network down"); };
const r4 = await m.sendApns("d".repeat(64), { title: "x", body: "y" });
ok(r4.ok === false && r4.status === 0, "a network failure never crashes the function");

// 6. sandbox switch
env.APNS_ENV = "sandbox"; let host = ""; globalThis.fetch = async (u) => { host = new URL(u).host; return new Response("", { status: 200 }); };
await m.sendApns("e".repeat(64), { title: "x", body: "y" });
ok(host === "api.sandbox.push.apple.com", "APNS_ENV=sandbox switches to Apple's test server");

console.log(fails ? "FAILED" : "ALL PASS");
process.exit(fails ? 1 : 0);
