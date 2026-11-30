// Builds apps/portal/www: the app's start page + the two portals, copied from the website files in the repository root.
// The live website is never changed: everything is copied and adjusted here for the app only.
import { cpSync, mkdirSync, readFileSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, ".."), root = resolve(app, "../.."), www = join(app, "www");
rmSync(www, { recursive: true, force: true }); mkdirSync(www, { recursive: true });

// 1. the start page (animated role screen + sound)
for (const f of ["index.html", "portal.css", "sfx.js", "portal-ui.js", "app-push.js"]) cpSync(join(app, "src", f), join(www, f));

// 2. the two portals, adjusted for running inside the app
const portals = { "dashboard.html": "dashboard.html", "student.html": "student.html" };
const need = new Set(["icon-192.png", "student-privacy-policy.html", "instructor-privacy-policy.html", "instructor-delete-account.html", "student-delete-account.html", "terms.html"]);
for (const [src, dst] of Object.entries(portals)) {
  let h = readFileSync(join(root, src), "utf8");
  h = h.replace(/<script[^>]*src="\/dsq-analytics\.js[^"]*"[^>]*><\/script>/g, "")      // no website analytics inside the app
       .replace(/<script[^>]*src="\/dsq-install\.js[^"]*"[^>]*><\/script>/g, "")         // the "install this web app" prompt makes no sense inside an app
       .replace(/<link[^>]*rel="manifest"[^>]*>/g, "")
       .replace(/if\('serviceWorker' in navigator\)\{(\s*)navigator\.serviceWorker\.register\('\/(student|dashboard)-sw\.js'\)/g, "if(false&&'serviceWorker' in navigator){$1navigator.serviceWorker.register('/$2-sw.js')");   // service workers do not run in the app: it works from files inside the app
  // Inside the iPhone app there is no browser push: hide the website's "enable notifications" prompts (the website itself is not changed)
  h = h.replace(/<meta name="apple-itunes-app"[^>]*>/g, "").replace(/<script src="\/dsq-app-promo\.js[^"]*" defer><\/script>/g, "");   // the app does not promote itself to its own users
  const appOnly = `<style id="app-only">#studentNotifBanner,#pushTopBanner,#pushEnableStrip,#installAppBlock,#homeInstallCard,#profileInstallCard,#homeDevicesNote{display:none!important}</style>`;
  const appOnlyJs = `<script id="app-only-js">document.addEventListener("DOMContentLoaded",function(){["enableNotifsBtn","dashEnableNotifBtn"].forEach(function(id){var b=document.getElementById(id);if(!b)return;var sec=b.closest(".profile-section");(sec||b).style.display="none";});});</script>`;
  h = h.replace("</head>", appOnly + "</head>").replace("</body>", appOnlyJs + '<script src="app-push.js"></script>' + "</body>");
  writeFileSync(join(www, dst), h);
  for (const m of h.matchAll(/(?:src|href)="\/([A-Za-z0-9_.\-\/]+\.(?:js|css|png|jpg|jpeg|svg|webp|html|ico|json))(?:\?[^"]*)?"/g)) need.add(m[1]);
  // files referenced WITHOUT a leading slash (for example theory-questions.js) must be copied too
  for (const m of h.matchAll(/(?:src|href)="(?!https?:|\/\/|\/|data:|#|mailto:|tel:|javascript:)([A-Za-z0-9_.\-\/]+\.(?:js|css|png|jpg|jpeg|svg|webp|html|ico|json))(?:\?[^"]*)?"/g)) need.add(m[1]);
}
const missing = [];
need.delete("app-push.js"); // it lives in apps/portal/src and was copied above
for (const f of need) { const s = join(root, f); if (existsSync(s)) { mkdirSync(dirname(join(www, f)), { recursive: true }); cpSync(s, join(www, f)); } else missing.push(f); }
for (const f of ["email/review-qr.png"]) { const s = join(root, f); if (existsSync(s)) { mkdirSync(dirname(join(www, f)), { recursive: true }); cpSync(s, join(www, f)); } }
console.log("www built:", need.size - missing.length + 4 + 2, "files" + (missing.length ? "; not found in the repository (skipped): " + missing.join(", ") : ""));
