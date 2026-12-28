// WhatsApp buttons carry an "Ad ref" code only for visitors who came from a Google ad and accepted cookies.
// Run: node tools/tests/whatsapp_ad_ref.js   (no network: the database call is intercepted)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const js = fs.readFileSync(path.join(__dirname, '../../booking-capture.js'), 'utf8');
const html = `<!doctype html><html><body>
<a id="bare" href="https://wa.me/447352932003" target="_blank">WhatsApp</a>
<a id="text" href="https://wa.me/447352932003?text=Hi!%20I'd%20like%20to%20book" target="_blank"><i id="icon">x</i></a>
<a id="other" href="https://wa.me/447000000000?text=Hi" target="_blank">someone else</a>
<a id="plain" href="/contact.html">contact</a>
<script src="/booking-capture.js"></script></body></html>`;
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
async function visit(browser, { url, consent }) {
  const ctx = await browser.newContext(); const page = await ctx.newPage(); const calls = [];
  await page.route('**/*', r => {
    const u = r.request().url();
    if (u.includes('/rpc/save_wa_click_ref')) {
      const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST' };
      if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors, body: '' });
      calls.push(JSON.parse(r.request().postData())); return r.fulfill({ status: 204, headers: cors, body: '' });
    }
    if (u.startsWith('https://drivesq.test/booking-capture.js')) return r.fulfill({ contentType: 'application/javascript', body: js });
    if (u.startsWith('https://drivesq.test/')) return r.fulfill({ contentType: 'text/html', body: html });
    return r.abort();
  });
  // keepalive requests are not seen by page.route, so record them in the page
  await page.addInitScript(() => { window.__calls = []; const f = window.fetch; window.fetch = function (u, o) { if (String(u).includes('/rpc/save_wa_click_ref')) { window.__calls.push(JSON.parse(o.body)); return Promise.resolve(new Response(null, { status: 204 })); } return f.apply(this, arguments); }; });
  if (consent) await page.addInitScript(() => { try { localStorage.setItem('dsq_consent', 'granted'); } catch (e) {} });
  await page.goto(url);
  // stop the browser leaving the page; the capture-phase listener has already run by then
  await page.evaluate(() => document.addEventListener('click', e => e.preventDefault()));
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  for (const id of ['bare', 'icon', 'other', 'plain']) await page.click('#' + id);
  await page.click('#bare');
  await page.waitForTimeout(200);
  const href = id => page.evaluate(i => document.getElementById(i).getAttribute('href'), id);
  calls.push(...await page.evaluate(() => window.__calls));
  const out = { bare: await href('bare'), text: await href('text'), other: await href('other'), plain: await href('plain'), calls, errs };
  await ctx.close(); return out;
}
(async () => {
  const browser = await chromium.launch();
  const G = 'TESTclick_abcdefghij1234';
  let r = await visit(browser, { url: 'https://drivesq.test/?gclid=' + G, consent: true });
  const t1 = new URL(r.bare).searchParams.get('text') || '', t2 = new URL(r.text).searchParams.get('text') || '';
  const m1 = t1.match(/\nRef: (G-[A-HJ-NP-Z2-9]{6})$/), m2 = t2.match(/\nRef: (G-[A-HJ-NP-Z2-9]{6})$/);
  ok(!!m1 && t1.startsWith('Hi. I want to book a driving lesson.'), 'ad visitor: bare WhatsApp link gets a greeting and the code');
  ok(!!m2 && t2.startsWith("Hi! I'd like to book"), 'ad visitor: existing message is kept and the code added');
  ok(m1 && m2 && m1[1] === m2[1], 'same code on every button for the same click');
  ok((t1.match(/Ref: G-/g) || []).length === 1, 'code is not added twice on a second tap');
  if (r.calls.length !== 1) console.log('calls', JSON.stringify(r.calls));
  ok(r.calls.length === 1 && r.calls[0].p_ref === (m1 && m1[1]) && r.calls[0].p_kind === 'gclid' && r.calls[0].p_value === G, 'code saved once with the Google click');
  ok(r.other === 'https://wa.me/447000000000?text=Hi' && r.plain === '/contact.html', 'other links are untouched');
  ok(r.errs.length === 0, 'no page errors');
  r = await visit(browser, { url: 'https://drivesq.test/?gclid=' + G, consent: false });
  ok(r.bare === 'https://wa.me/447352932003' && r.calls.length === 0, 'no cookie consent: link unchanged, nothing saved');
  r = await visit(browser, { url: 'https://drivesq.test/', consent: true });
  ok(r.bare === 'https://wa.me/447352932003' && !/Ref%3A|Ref:/.test(r.text) && r.calls.length === 0, 'visitor without an ad click: links unchanged, nothing saved');
  await browser.close(); console.log(fail ? fail + ' FAILED' : 'ALL PASS'); process.exit(fail ? 1 : 0);
})();
