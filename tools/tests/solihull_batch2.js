// Solihull batch 2 (generate_solihull_batch2.py): 12 data pages, unique titles/descriptions, links resolve, App Store tag, figures match DVSA data, hub links, no overflow on phones.
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const root = path.join(__dirname, '..', '..'); process.chdir(root);
let bad = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
const D = JSON.parse(fs.readFileSync('_data/dvsa_centres.json', 'utf8')).centres;
const others = Object.keys(D).filter((k) => k !== 'shirley');
const PAGES = others.map((k) => `shirley-vs-${k}-driving-test.html`).concat(['easiest-driving-test-centre-near-solihull.html', 'is-shirley-driving-test-hard.html',
  'what-happens-on-driving-test-solihull.html', 'driving-test-day-checklist-solihull.html', 'how-many-driving-lessons-solihull.html', 'failed-driving-test-retake-solihull.html']);
const titles = new Set(), descs = new Set(), sm = fs.readFileSync('sitemap-1.xml', 'utf8');
for (const f of PAGES) {
  const h = fs.readFileSync(f, 'utf8'), t = (h.match(/<title>([^<]*)/) || [])[1] || '', d = (h.match(/name="description" content="([^"]*)/) || [])[1] || '';
  titles.add(t); descs.add(d);
  const miss = [...new Set([...h.matchAll(/href="([a-z0-9-]+\.html)"/g)].map((m) => m[1]))].filter((l) => !fs.existsSync(l));
  ok(t.length <= 60 && d.length >= 70 && d.length <= 160 && (h.match(/<h1/g) || []).length === 1 && (h.match(/name="apple-itunes-app"/g) || []).length === 1
     && /DRIVESQ-INLINE-BOOKING-V1/.test(h) && sm.includes(`/${f}</loc>`) && miss.length === 0, `${f}: title, description, one h1, app tag, booking form, sitemap, links ${miss.join(' ')}`);
}
ok(titles.size === PAGES.length && descs.size === PAGES.length, 'titles and descriptions are all different');
const sh = D.shirley.years['2025-26'].p, gg = D['garretts-green'].years['2025-26'].p, v = fs.readFileSync('shirley-vs-garretts-green-driving-test.html', 'utf8');
ok(v.includes(`<td>${sh}%</td>`) && v.includes(`<td>${gg}%</td>`), `Shirley vs Garretts Green shows DVSA pass rates ${sh}% and ${gg}%`);
for (const f of ['solihull.html', 'shirley-driving-test-centre-pass-rate-wait-time.html', 'driving-lessons-solihull.html']) {
  const h = fs.readFileSync(f, 'utf8');
  ok((h.match(/More for Solihull learners<\/span>/g) || []).length === 1 && PAGES.every((p) => h.includes(`href="${p}"`)), `${f} links to all 12 new pages once`);
}
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 844 } }); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  for (const f of PAGES) { await p.goto('http://localhost:8765/' + f, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(300);
    const ov = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(ov <= 0, `${f} no horizontal overflow on a phone`); }
  ok(errs.length === 0, 'no JS errors ' + errs.join(' | '));
  await b.close(); console.log(bad ? 'FAILED ' + bad : 'ALL PASS'); process.exit(bad ? 1 : 0);
})();
