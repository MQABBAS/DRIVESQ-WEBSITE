// Long landscape guides (1280 x 720): each guide is an intro, a run of the short scenes as numbered questions, and an outro, with one music track under the whole thing.
// Usage: node guide.js [guide-slug ...]   Needs scripts/ built (node build-scripts.js) and the web server running (see README). Writes out/<slug>.mp4, a thumbnail out/<slug>.jpg and guide-manifest.json.
// guide-complete joins every question from the topic guides into one long video, so build the topic guides first.
const fs = require('fs'), path = require('path'), { spawnSync, spawn } = require('child_process');
const D = __dirname, GS = path.join(D, 'guide-scripts'), OUT = path.join(D, 'out'), TMP = path.join(OUT, 'guide-parts');
const GUIDES = [
  { slug: 'guide-roundabouts', name: 'Roundabouts', voice: 'bf_emma', hook: 'Six roundabout questions.<br>Most learners get <em>two wrong.</em>', chapters: ['roundabout-give-way', 'roundabout-first-exit', 'roundabout-straight-ahead', 'roundabout-turning-right', 'roundabout-cyclist', 'mini-roundabout'] },
  { slug: 'guide-motorways', name: 'Motorways', voice: 'bm_george', hook: 'Your first motorway drive.<br>Nine things <em>nobody tells you.</em>', chapters: ['joining-a-motorway', 'middle-lane-hogging', 'undertaking', 'lorry-blind-spot', 'variable-speed-limit', 'red-x', 'missed-your-exit', 'motorway-breakdown', 'merge-in-turn'] },
  { slug: 'guide-junctions', name: 'Junctions', voice: 'bf_emma', hook: 'Junctions fail more tests<br>than <em>anything else.</em>', chapters: ['give-way-emerging', 'creep-and-peep', 'left-turn-pedestrian', 'left-turn-cyclist', 'right-turn-oncoming', 'flashing-headlights', 'unmarked-crossroads', 'box-junction-right-turn', 'box-junction-blocked'] },
  { slug: 'guide-lights-and-crossings', name: 'Lights and crossings', voice: 'bm_george', hook: 'Eight questions on lights<br>and crossings. <em>Go or stop?</em>', chapters: ['amber-light', 'advanced-stop-line', 'ambulance-at-red-light', 'traffic-lights-out', 'zebra-waiting', 'pelican-flashing-amber', 'queue-over-crossing', 'school-crossing-patrol'] },
  { slug: 'guide-speed-and-space', name: 'Speed and space', voice: 'bf_emma', hook: 'Six questions on speed.<br>The limit is <em>not the answer.</em>', chapters: ['street-lights-speed-limit', 'national-speed-limit-single', 'dual-carriageway-limit', 'limit-is-not-a-target', 'two-second-rule', 'tailgater-behind'] },
  { slug: 'guide-sharing-the-road', name: 'Sharing the road', voice: 'bm_george', hook: 'Cyclists, horses, buses, kids.<br>Ten questions. <em>Who goes first?</em>', chapters: ['overtake-cyclist', 'overtake-horse', 'double-white-lines-cyclist', 'double-white-lines-slow-car', 'parked-cars-your-side', 'parked-cars-their-side', 'bus-pulling-out', 'child-between-parked-cars', 'dutch-reach', 'parking-near-junction'] },
];
GUIDES.push({ slug: 'guide-routines', name: 'Routines', voice: 'bm_george', hook: 'POM. Six point check. MSPSL.<br>Three routines <em>examiners watch for.</em>', chapters: ['pom-routine', 'six-point-check', 'mspsl-routine'] });
GUIDES.push({ slug: 'guide-complete', name: 'The learner driver quiz', voice: 'bf_emma', hook: 'Every question a learner<br>driver <em>must get right.</em>', all: true, chapters: GUIDES.flatMap(g => g.chapters) });
const { chromium } = require('playwright');
const strip = s => s.replace(/<br>/g, ' ').replace(/<[^>]+>/g, '');
const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const load = slug => JSON.parse(fs.readFileSync(path.join(D, 'scripts', slug + '.json'), 'utf8'));
function build(g) {
  const n = g.chapters.length, first = load(g.chapters[0]), parts = [], topic = {}; GUIDES.filter(x => !x.all).forEach(x => x.chapters.forEach((c, i) => topic[c] = [x, i]));
  const card = (id, duration, captions, voiceover, end) => ({ slug: id, tag: g.name, duration, voice: g.voice, world: first.world, actors: first.actors.map(a => ({ ...a, ringAt: [], brake: [] })), shots: [{ ...first.shots[0], until: 999 }], labels: [], cabins: [], captions, voiceover, end });
  const never = { from: 999, title: '', line: '', url: '', follow: '' };
  parts.push(card(g.slug + '-00', 9.4, [[0.3, 4.4, g.hook], [4.4, 7.0, `${n} questions.<br><em>Keep your score.</em>`], [7.0, 9.2, 'Answer before<br>the <em>countdown ends.</em>']],
    [[0.3, strip(g.hook), 4.0], [4.5, `${words[n]} questions. Keep your score!`, 2.4], [7.1, 'Answer before the countdown ends.', 2.2]], never));
  g.chapters.forEach((slug, i) => { const s = load(slug); const [tg, ti] = topic[slug]; parts.push({ ...s, slug: `${tg.slug}-${String(ti + 1).padStart(2, '0')}`, tag: `${tg.name} ${ti + 1}/${tg.chapters.length}`, voice: tg.voice, duration: 25.4, end: never, voiceover: s.voiceover.filter(v => v[0] < 25.4) }); });
  parts.push(card(g.slug + '-99', 10, [], [[0.6, `How many did you get right? Tell us your score in the comments. And for lessons that make sense, book with Drive S Q.`, 9]],
    { from: 0.2, title: `How many did<br>you get <b>right?</b>`, line: 'Driving lessons across Greater Manchester', url: 'drivesq.co.uk', follow: 'Subscribe for more driving guides' }));
  parts.forEach(p => fs.writeFileSync(path.join(GS, p.slug + '.json'), JSON.stringify(p)));
  return parts;
}
const run = (cmd, args) => new Promise(res => { const c = spawn(cmd, args, { cwd: D, stdio: ['ignore', 'pipe', 'pipe'] }); let o = ''; c.stdout.on('data', d => o += d); c.stderr.on('data', d => o += d); c.on('close', code => res({ code, o })); });
const secs = f => +spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).stdout.toString().trim();
// The thumbnail: a still from the first question (picture only) with the topic and the challenge in big type.
async function thumb(g) { const s = load(g.chapters[0]), n = g.chapters.length, b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await p.goto(`http://localhost:${process.env.PORT || 8777}/scene.html?s=${g.chapters[0]}&wide=1&thumb=1`); await p.waitForFunction('window.READY === true', null, { timeout: 30000 }); await p.evaluate(t => window.renderAt(t), s.quiz.at[0] + 2);
  await p.evaluate(([name, n]) => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;inset:0;background:linear-gradient(90deg,rgba(8,8,12,.94) 0,rgba(8,8,12,.82) 38%,rgba(8,8,12,0) 66%);color:#fff;font-weight:900;padding:44px 0 0 52px;line-height:1';
    d.innerHTML = `<div style="display:flex;align-items:center;gap:14px;font-size:34px"><img src="logo.png" style="width:74px;height:74px;border-radius:50%">Drive<b style="color:#ff2b2b;margin-left:-14px">SQ</b></div><div style="font-size:${name.length > 12 ? 78 : 104}px;color:#ffd23f;text-transform:uppercase;max-width:640px;margin-top:44px;letter-spacing:-1px">${name}</div><div style="font-size:60px;margin-top:22px">${n} QUESTIONS</div><div style="display:inline-block;background:#ff2b2b;border-radius:18px;padding:14px 26px;font-size:46px;margin-top:34px;transform:rotate(-3deg)">CAN YOU GET ${n}/${n}?</div>`; document.getElementById('stage').appendChild(d); }, [g.name, n]);
  await p.waitForTimeout(300); await p.screenshot({ path: path.join(OUT, g.slug + '.jpg'), type: 'jpeg', quality: 90, clip: { x: 0, y: 0, width: 1280, height: 720 } }); await b.close(); }
(async () => { fs.mkdirSync(GS, { recursive: true }); fs.mkdirSync(TMP, { recursive: true }); const want = process.argv.slice(2), manifest = []; let failed = 0;
  for (const g of GUIDES) { const n = g.chapters.length;
    manifest.push({ slug: g.slug, title: g.all ? `The learner driver quiz: ${n} questions you must get right before your test` : `${g.name}: ${n} questions every learner driver should get right`, caption: `${strip(g.hook)} Keep your score and tell us how you did.\n\nDriving lessons across Greater Manchester: drivesq.co.uk`, hashtags: `#drivingtest #learnerdriver #drivinglessons #theorytest #highwaycode #${g.name.toLowerCase().replace(/[^a-z]/g, '')} #drivesq` });
    if (want.length && !want.includes(g.slug)) continue;
    const parts = build(g), files = parts.map(p => path.join(TMP, p.slug + '.mp4')), queue = parts.map((p, i) => [p, files[i]]), problems = [];
    await Promise.all([0, 1, 2].map(async () => { for (let job; (job = queue.shift());) { if (g.all && !/-(00|99)$/.test(job[0].slug)) { if (!fs.existsSync(job[1])) problems.push(job[0].slug + ': build its topic guide first'); continue; } const r = await run('node', ['render.js', job[0].slug, job[1], '--wide', '--dir', 'guide-scripts', '--no-music']); const bad = (r.o.match(/^.*(LONG|FAST|rror|failed).*$/gm) || []).filter(l => !/NAL unit/.test(l)); if (r.code !== 0 || bad.length || !fs.existsSync(job[1])) problems.push(job[0].slug + ': ' + (bad.join(' | ') || 'exit ' + r.code)); } }));
    // every part must be the length its script says, or the guide is not built
    parts.forEach((p, i) => { if (fs.existsSync(files[i]) && Math.abs(secs(files[i]) - p.duration) > 0.15) problems.push(`${p.slug}: is ${secs(files[i])}s, should be ${p.duration}s`); });
    if (problems.length) { failed++; console.log('NOT BUILT', g.slug, '\n  ' + problems.join('\n  ')); continue; }
    const total = parts.reduce((a, p) => a + p.duration, 0), list = path.join(TMP, g.slug + '.txt'), bed = path.join(TMP, g.slug + '.bed.wav'), out = path.join(OUT, g.slug + '.mp4');
    fs.writeFileSync(list, files.map(f => `file '${f}'`).join('\n')); spawnSync('python3', [path.join(D, 'music.py'), String(total), bed, String(g.slug.length % 8)]);
    const m = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-i', bed, '-filter_complex', '[0:a]aresample=48000,asplit=2[v][k];[1:a]aresample=48000,pan=mono|c0=0.5*c0+0.5*c1,volume=0.42[m0];[m0][k]sidechaincompress=threshold=0.02:ratio=5:attack=15:release=400[m];[v][m]amix=inputs=2:normalize=0,alimiter=limit=0.89[a]', '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-t', String(total), '-movflags', '+faststart', out], { stdio: 'inherit' });
    if (m.status !== 0 || Math.abs(secs(out) - total) > 0.5) { failed++; console.log('NOT BUILT', g.slug, 'joining failed'); continue; }
    await thumb(g); fs.rmSync(list, { force: true }); fs.rmSync(bed, { force: true });
    console.log('wrote', g.slug, n, 'questions', Math.round(total) + 's'); }
  fs.writeFileSync(path.join(D, 'guide-manifest.json'), JSON.stringify(manifest, null, 1)); process.exit(failed ? 1 : 0); })();
