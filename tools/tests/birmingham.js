// Birmingham phase 1 (generate_birmingham.py): every page in the sitemap that the generator wrote (it carries id="bhamFaq"). Unique titles/descriptions, links resolve,
// App Store tag + app section, booking form, schema, DVSA figures match _data/dvsa_centres_brum.json, no Solihull wording leaks, phones don't overflow.
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const root = path.join(__dirname, '..', '..'); process.chdir(root);
let bad = 0; const ok = (c, m) => { if (!c) console.log('FAIL ' + m); else if (process.env.V) console.log('PASS ' + m); if (!c) bad++; };
const gen = fs.readFileSync('generate_birmingham_base.py', 'utf8'), TODAY = gen.match(/TODAY = "([^"]+)"/)[1];
const sm = fs.readFileSync('sitemap-1.xml', 'utf8');
const PAGES = [...sm.matchAll(/<loc>https:\/\/www\.drivesq\.co\.uk\/([^<]+)<\/loc>/g)].map((m) => m[1]).filter((f) => fs.existsSync(f) && fs.statSync(f).isFile() && fs.readFileSync(f, 'utf8').includes('id="bhamFaq"')).filter((f) => /birmingham|^driving-lessons-|^automatic-driving-lessons-|^manual-driving-lessons-|^intensive-driving-course-|^female-driving-instructor-|kingstanding|spaghetti|sutton-coldfield-driving|driving-test-routes/.test(f));
const A = JSON.parse(fs.readFileSync('_data/birmingham_areas.json', 'utf8')).areas;
ok(PAGES.length >= 243, `${PAGES.length} Birmingham pages in the sitemap`);
const un = (x) => x.replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"');
const T = new Set(), Dd = new Set();
for (const f of PAGES) {
  const h = fs.readFileSync(f, 'utf8'), t = un((h.match(/<title>([^<]*)/) || [])[1] || ''), d = un((h.match(/name="description" content="([^"]*)/) || [])[1] || '');
  T.add(t); Dd.add(d);
  const miss = [...new Set([...h.matchAll(/href="([a-z0-9-]+\.html)"/g)].map((m) => m[1]))].filter((l) => !fs.existsSync(l));
  const js = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]; let jok = js.length >= 2; try { js.forEach((m) => JSON.parse(m[1])); } catch (e) { jok = false; }
  const main = (h.match(/<main[\s\S]*<\/main>/) || [''])[0];
  ok(t.length <= 60, `${f}: title ${t.length} chars`); ok(d.length >= 70 && d.length <= 160, `${f}: description ${d.length}`);
  ok((h.match(/<h1/g) || []).length === 1, `${f}: one h1`); ok((h.match(/name="apple-itunes-app"/g) || []).length === 1, `${f}: App Store tag`);
  ok(jok, `${f}: JSON-LD parses`); ok(/DRIVESQ-INLINE-BOOKING-V1/.test(h) && /Book driving lessons in Birmingham/.test(h), `${f}: Birmingham booking form`);
  ok(miss.length === 0, `${f}: broken links ${miss.join(' ')}`); ok(/apps\.apple\.com\/gb\/app\/id6840467373/.test(main), `${f}: links the App Store app`);
  ok((main.match(/Solihull/g) || []).length <= 3, `${f}: no Solihull template wording (${(main.match(/Solihull/g) || []).length})`);
  ok(!/aggregateRating/.test(h), `${f}: no rating schema`);
}
ok(T.size === PAGES.length && Dd.size === PAGES.length, `all ${PAGES.length} titles and descriptions are different (${T.size}, ${Dd.size})`);
const C = JSON.parse(fs.readFileSync('_data/dvsa_centres_brum.json', 'utf8')).centres;
const ks = fs.readFileSync('kingstanding-driving-test-centre-pass-rate-wait-time.html', 'utf8');
ok(ks.includes(C.kingstanding.years['2025-26'].p + '%') && ks.includes('B44 9UL'), 'Kingstanding page shows its DVSA pass rate and postcode');
const land = fs.readFileSync('driving-lessons-birmingham.html', 'utf8');
ok(['kingstanding', 'garretts-green', 'south-yardley', 'kings-heath', 'shirley'].every((k) => land.includes(C[k].years['2025-26'].p + '%')), 'landing page shows all five centres\' pass rates');
ok(/£35/.test(land) && /£330/.test(land) && /£320/.test(land) && /£350/.test(land), 'landing page prices');
for (const a of A) { const h = fs.readFileSync(`driving-lessons-${a.slug}.html`, 'utf8'); ok(h.includes(a.districts[0]) && h.includes(a.roads[0].replace(/&/g, '&amp;').split(' ')[0]), `driving-lessons-${a.slug}.html shows its postcodes and roads`); }
const hub = fs.readFileSync('birmingham.html', 'utf8'); ok(PAGES.filter((f) => f !== 'birmingham.html').every((f) => hub.includes(`href="${f}"`)), 'hub links every Birmingham page');
for (const f of ['index.html', 'solihull.html', 'kings-heath-driving-test-centre-pass-rate-wait-time.html']) ok((fs.readFileSync(f, 'utf8').match(/<!-- DSQ-BIRMINGHAM -->/g) || []).length === 1, `${f} links Birmingham once`);
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 844 } }); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); await p.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  const over = [];
  for (const f of PAGES) { await p.goto('http://localhost:8765/' + f, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(120);
    if (await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) > 0) over.push(f); }
  ok(over.length === 0, 'no horizontal overflow on a phone ' + over.join(' '));
  ok(errs.length === 0, 'no JS errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(bad ? 'FAILED ' + bad : `ALL PASS (${PAGES.length} pages)`); process.exit(bad ? 1 : 0);
})();
