// Builds apps/theory/www from the web app in /sq-theory plus the shared data files in the repository root.
// The website is never changed: everything is copied and adjusted here for the app only.
import { cpSync, mkdirSync, readFileSync, writeFileSync, rmSync, readdirSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, ".."), root = resolve(app, "../.."), src = join(root, "sq-theory"), www = join(app, "www");
rmSync(www, { recursive: true, force: true }); mkdirSync(join(www, "img/hc"), { recursive: true });

// 1. the app itself (no service worker or web manifest: inside the app every file is already on the device)
for (const f of readdirSync(src)) if (!["sw.js", "manifest.webmanifest", "index.html"].includes(f)) cpSync(join(src, f), join(www, f));
// 2. shared data from the website
for (const f of ["theory-questions.js", "dsq-signs.js", "dsq-sectors.js"]) cpSync(join(root, f), join(www, f));
// 3. only the Highway Code pictures the app uses
const data = readFileSync(join(src, "data.js"), "utf8"), signs = readFileSync(join(root, "dsq-signs.js"), "utf8");
const pics = new Set([...(data + signs).matchAll(/"f":"([^"]+\.webp)"/g)].map(m => m[1]));
let n = 0; for (const f of pics) if (existsSync(join(root, "img/hc", f))) { cpSync(join(root, "img/hc", f), join(www, "img/hc", f)); n++; }
// 4. the page: point at the copied files and drop the web-only tags
let h = readFileSync(join(src, "index.html"), "utf8");
h = h.replace("window.SQ_BASE='../'", "window.SQ_BASE='./'").replace(/src="\.\.\//g, 'src="').replace(/<link rel="manifest"[^>]*>\n?/, "").replace(/<link rel="canonical"[^>]*>\n?/, "").replace(/<script type="application\/ld\+json">.*?<\/script>\n?/s, "");
if (h.includes("../")) throw new Error("index.html still points outside the app folder");
writeFileSync(join(www, "index.html"), h);
console.log("www built:", readdirSync(www).length, "files and", n, "pictures");
