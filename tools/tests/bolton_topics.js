// Bolton topic SEO pages: load clean, JSON-LD valid, sitemap + internal links resolve. Needs server on :8765.
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..', '..');
const { chromium } = require('playwright');
const PAGES = ['driving-test-pass-rate-by-age-bolton', 'automatic-vs-manual-pass-rate-bolton', 'first-time-pass-rate-bolton', 'driving-test-waiting-times-bolton', 'best-month-to-take-driving-test-bolton', 'driving-test-cancelled-bolton', 'is-bolton-driving-test-hard', 'male-vs-female-driving-test-pass-rate-bolton', 'bolton-vs-nearby-driving-test-centres', 'bolton-vs-atherton-driving-test', 'bolton-vs-bury-driving-test', 'bolton-vs-chorley-driving-test', 'bolton-vs-blackburn-driving-test', 'bolton-vs-cheetham-hill-driving-test', 'bolton-vs-rochdale-driving-test'];
(async () => {
  const b = await chromium.launch(); let bad = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) bad++; };
  const sm = fs.readFileSync(path.join(root, 'sitemap-1.xml'), 'utf8');
  for (const n of PAGES) {
    const p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(`http://localhost:8765/${n}.html`); await p.waitForTimeout(800);
    const t = await p.title(), d = await p.$eval('meta[name=description]', e => e.content);
    const ld = await p.$$eval('script[type="application/ld+json"]', a => a.map(x => { try { return JSON.parse(x.textContent)['@type'] } catch (e) { return 'BAD' } }));
    ok(!errs.length, n + ' no page errors ' + errs.join());
    ok(t.length <= 60 && d.length >= 100 && d.length <= 160, n + ' title/description lengths');
    ok(ld.length >= 3 && !ld.includes('BAD') && ld.includes('FAQPage'), n + ' JSON-LD valid');
    ok(sm.includes(`/${n}.html`), n + ' in sitemap');
    ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), n + ' no horizontal overflow');
    const hrefs = await p.$$eval('a[href$=".html"]', a => [...new Set(a.map(x => x.getAttribute('href')).filter(h => h && !/^https?:|^\/\//.test(h)))]);
    const missing = hrefs.filter(h => !fs.existsSync(path.join(root, h.replace(/^\//, '').split('#')[0])));
    ok(!missing.length, n + ' internal links resolve ' + missing.join());
    if (n.includes('waiting')) { await p.fill('input[type=date]', '2027-06-30').catch(() => { }); }
    await p.close();
  }
  await b.close(); process.exit(bad ? 1 : 0);
})();
