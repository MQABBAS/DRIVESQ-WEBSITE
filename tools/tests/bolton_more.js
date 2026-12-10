// Bolton batch-3 SEO pages (districts, history, lessons calculator, daylight): load clean, JSON-LD valid, sitemap + internal links resolve. Needs server on :8765.
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..', '..');
const { chromium } = require('playwright');
const PAGES = ['driving-lessons-bl1-bolton','driving-lessons-bl2-bolton','driving-lessons-bl3-bolton','driving-lessons-bl4-bolton','driving-lessons-bl5-bolton','driving-lessons-bl6-bolton','driving-lessons-bl7-bolton','bolton-driving-test-pass-rate-history','how-many-driving-lessons-bolton','driving-lessons-in-the-dark-bolton','bolton-theory-test-pass-rate-history','how-busy-is-bolton-driving-test-centre','driving-lesson-app-bolton','easiest-driving-test-centre-greater-manchester'];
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
    if (n.includes('how-many')) { const t0 = await p.textContent('#hmOut'); await p.fill('#hmPro', '20'); const t1 = await p.textContent('#hmOut'); ok(/25/.test(t1) && t0 !== t1, n + ' calculator reacts (25 hours left)'); }
    if (n.includes('dark')) { await p.selectOption('#dkM', '11'); await p.fill('#dkT', '17:00'); ok(/Dark/.test(await p.textContent('#dkOut')), n + ' 5pm in December is dark'); await p.selectOption('#dkM', '5'); ok(/Daylight/.test(await p.textContent('#dkOut')), n + ' 5pm in June is daylight'); }
    if (n.includes('waiting')) { await p.fill('input[type=date]', '2027-06-30').catch(() => { }); }
    await p.close();
  }
  await b.close(); process.exit(bad ? 1 : 0);
})();
