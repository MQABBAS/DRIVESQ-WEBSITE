// Builds /portal.html (the website version of the DriveSQ Portal start page) as ONE self-contained file from apps/portal/src.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, ".."), root = resolve(app, "../..");
const r = (f) => readFileSync(join(app, "src", f), "utf8");
let h = r("index.html");
h = h.replace('<link rel="stylesheet" href="portal.css"/>', "<style>" + r("portal.css") + "</style>")
     .replace('<script src="sfx.js"></script>', "<script>" + r("sfx.js") + "</script>")
     .replace('<script src="portal-ui.js"></script>', "<script>" + r("portal-ui.js") + "</script>")
     .replace('<meta name="robots" content="noindex, nofollow"/>', '<meta name="robots" content="noindex, nofollow"/>\n<meta name="apple-mobile-web-app-capable" content="yes"/>\n<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"/>\n<meta name="apple-mobile-web-app-title" content="DriveSQ Portal"/>\n<link rel="manifest" href="/portal-manifest.json"/>\n<link rel="apple-touch-icon" href="/apple-touch-icon.png"/>\n<link rel="icon" href="/favicon.ico?v=2" sizes="32x32"/>');
writeFileSync(join(root, "portal.html"), h);
console.log("portal.html written:", Math.round(h.length / 1024), "KB");
