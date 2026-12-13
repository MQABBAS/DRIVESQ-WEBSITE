// Solihull batch 3 (generate_solihull_batch3.py): 18 service pages + 36 service x area pages. Unique titles/descriptions, links resolve,
// App Store tag, booking form, sitemap, DVSA figures, prices match the Solihull landing page, area pages link their 3 services, phones don't overflow.
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const root = path.join(__dirname, '..', '..'); process.chdir(root);
let bad = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
const GRID = ['shirley', 'solihull-town-centre', 'olton', 'knowle', 'dorridge', 'chelmsley-wood', 'castle-bromwich', 'kingshurst-smiths-wood', 'marston-green', 'dickens-heath', 'balsall-common', 'hockley-heath'];
const SV = ['automatic-driving-lessons', 'intensive-driving-course', 'female-driving-instructor'];
const SERVICES = ['automatic-driving-lessons-solihull', 'intensive-driving-courses-solihull', 'female-driving-instructor-solihull', 'cheap-driving-lessons-solihull', 'driving-lessons-block-booking-solihull',
  'nervous-driver-lessons-solihull', 'refresher-driving-lessons-solihull', 'pass-plus-solihull', 'motorway-driving-lessons-solihull', 'driving-lessons-17-year-olds-solihull', 'driving-lessons-students-solihull',
  'driving-lessons-nhs-staff-solihull', 'evening-weekend-driving-lessons-solihull', 'driving-instructor-near-me-solihull', 'first-driving-lesson-solihull', 'mock-driving-test-solihull',
  'driving-lessons-mature-learners-solihull', 'best-driving-school-solihull'].map((x) => x + '.html');
const PAGES = SERVICES.concat(...SV.map((s) => GRID.map((a) => `${s}-${a}.html`)));
const sm = fs.readFileSync('sitemap-1.xml', 'utf8'), T = new Set(), Dd = new Set();
const un = (x) => x.replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"');
const land = fs.readFileSync('driving-lessons-solihull.html', 'utf8');
ok(/£350 for 10 hours/.test(land) && /10 hours for £330/.test(land) && /£320/.test(land), 'landing page still states £350 / £330 / £320 (the prices these pages use)');
for (const f of PAGES) {
  const h = fs.readFileSync(f, 'utf8'), t = un((h.match(/<title>([^<]*)/) || [])[1] || ''), d = un((h.match(/name="description" content="([^"]*)/) || [])[1] || '');
  T.add(t); Dd.add(d);
  const miss = [...new Set([...h.matchAll(/href="([a-z0-9-]+\.html)"/g)].map((m) => m[1]))].filter((l) => !fs.existsSync(l));
  const js = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]; let jok = true; try { js.forEach((m) => JSON.parse(m[1])); } catch (e) { jok = false; }
  ok(t.length <= 60 && d.length >= 70 && d.length <= 160 && (h.match(/<h1/g) || []).length === 1 && (h.match(/name="apple-itunes-app"/g) || []).length === 1 && jok
     && /DRIVESQ-INLINE-BOOKING-V1/.test(h) && sm.includes(`/${f}</loc>`) && miss.length === 0 && /£35/.test(h), `${f}: title, description, h1, app tag, schema, booking form, sitemap, price, links ${miss.join(' ')}`);
}
ok(T.size === PAGES.length && Dd.size === PAGES.length, `all ${PAGES.length} titles and descriptions are different`);
const D = JSON.parse(fs.readFileSync('_data/dvsa_centres.json', 'utf8')).centres;
ok(fs.readFileSync('automatic-driving-lessons-solihull.html', 'utf8').includes(D.shirley.auto['2025-26'].p + '%'), 'automatic page shows Shirley\'s DVSA automatic pass rate');
for (const a of GRID) { const h = fs.readFileSync(`driving-lessons-${a}.html`, 'utf8'); ok(SV.every((s) => h.includes(`href="${s}-${a}.html"`)) && (h.match(/<!-- DSQ-SOLIHULL-B3 -->/g) || []).length === 1, `driving-lessons-${a}.html links its 3 service pages, once`); }
for (const f of ['solihull.html', 'driving-lessons-solihull.html']) { const h = fs.readFileSync(f, 'utf8'); ok(SERVICES.every((s) => h.includes(`href="${s}"`)), `${f} links all 18 service pages`); }
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 844 } }); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  let over = [];
  for (const f of PAGES) { await p.goto('http://localhost:8765/' + f, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(150);
    if (await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) > 0) over.push(f); }
  ok(over.length === 0, 'no horizontal overflow on a phone (' + PAGES.length + ' pages) ' + over.join(' '));
  ok(errs.length === 0, 'no JS errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(bad ? 'FAILED ' + bad : 'ALL PASS'); process.exit(bad ? 1 : 0);
})();
