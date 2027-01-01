// Renders the DriveSQ night-drive ad (ad.html): node ad-render.js <out.mp4> [--wide] [--fast] [--from s] [--to s] [--stills t1,t2,...]
// Picture only. ad_audio.py makes the sound and ad-build.sh joins them. Needs a web server on this folder (see README).
const { chromium } = require('playwright'); const { spawn } = require('child_process');
(async () => { const A = process.argv, arg = n => { const i = A.indexOf(n); return i > 0 ? A[i + 1] : null; }, out = A[2], wide = A.includes('--wide'), fast = A.includes('--fast'), port = process.env.PORT || 8777, fps = 30, VW = wide ? 1280 : 720, VH = wide ? 720 : 1280;
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: VW, height: VH } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(`http://localhost:${port}/ad.html?${wide ? 'wide=1&' : ''}${fast ? 'fast=1' : ''}`); await p.waitForFunction('window.READY === true', null, { timeout: 180000 }).catch(() => {});
  if (errs.length || !(await p.evaluate('window.READY === true'))) { console.error('page errors', errs); process.exit(1); }
  const dur = await p.evaluate('window.DUR'), clip = { x: 0, y: 0, width: VW, height: VH };
  if (arg('--stills')) { for (const t of arg('--stills').split(',')) { const t0 = Date.now(); await p.evaluate(t => window.renderAt(t), +t); await p.screenshot({ path: out.replace(/\.\w+$/, '') + `-${t}.jpg`, type: 'jpeg', quality: 88, clip }); console.log(t, Date.now() - t0, 'ms'); } await b.close(); return; }
  const f0 = Math.round(+(arg('--from') || 0) * fps), f1 = Math.round(+(arg('--to') || dur) * fps);
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '17', '-preset', 'medium', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = f0; i < f1; i++) { await p.evaluate(t => window.renderAt(t), i / fps); const buf = await p.screenshot({ type: 'jpeg', quality: 95, clip }); if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r)); if ((i - f0) % 60 === 0) console.log(out, i - f0, '/', f1 - f0); }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close(); console.log('wrote', out, f1 - f0, 'frames'); })();
