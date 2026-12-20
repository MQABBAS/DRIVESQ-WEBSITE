// Makes the two printable PDFs from the pages' own print styles. Run a local server first: python3 -m http.server 8765
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  for (const [page, out] of [['learning-to-drive-at-17-guide.html', 'downloads/learning-to-drive-guide.pdf'], ['learner-driver-progress-checklist.html', 'downloads/learner-driver-progress-checklist.pdf']]) {
    await p.goto('http://localhost:8765/' + page, { waitUntil: 'load' });
    await p.pdf({ path: out, format: 'A4', printBackground: false });
    console.log('wrote', out);
  }
  await b.close();
})();
