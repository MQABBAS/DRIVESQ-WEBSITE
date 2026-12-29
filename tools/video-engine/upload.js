// Sends finished videos from out/ into the SQ Studio queue, with the title, caption and hashtags from manifest.json.
// Usage: SQ_INGEST_KEY=... [SQ_CHANNEL="Channel name"] node upload.js [slug ...]   Without SQ_CHANNEL the videos join the first channel (DriveSQ).
//   The key is a one-time value in the sq_secrets table (key = 'ingest').
const fs = require('fs'), path = require('path'), URL_ = 'https://vwvbfqrlumvoabzkjxoa.supabase.co/functions/v1/sq-ingest';
const key = process.env.SQ_INGEST_KEY, want = process.argv.slice(2), all = require('./manifest.json');
(async () => { if (!key) throw new Error('Set SQ_INGEST_KEY'); let ok = 0, bad = 0;
  for (const m of all.filter(x => !want.length || want.includes(x.slug))) { const f = path.join(__dirname, 'out', m.slug + '.mp4'); if (!fs.existsSync(f)) { console.log('missing', m.slug); bad++; continue; }
    const r = await fetch(URL_, { method: 'POST', headers: { 'Content-Type': 'video/mp4', 'x-ingest-key': key, 'x-meta': Buffer.from(JSON.stringify(process.env.SQ_CHANNEL ? { ...m, channel: process.env.SQ_CHANNEL } : m)).toString('base64') }, body: fs.readFileSync(f) }), d = await r.json().catch(() => ({}));
    if (d.ok) ok++; else { bad++; console.log('failed', m.slug, r.status, d.error || ''); } }
  console.log('uploaded', ok, 'failed', bad); process.exit(bad ? 1 : 0); })().catch(e => { console.error(e.message); process.exit(1); });
