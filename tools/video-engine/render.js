// Renders one script to an MP4: node render.js <script-name> [out.mp4] [--stills t1,t2]. Needs a local web server on this folder (see README).
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs'); const path = require('path');
(async () => { const name = process.argv[2], stillArg = process.argv.indexOf('--stills'), port = process.env.PORT || 8777, fps = 30;
  const out = process.argv[3] && !process.argv[3].startsWith('--') ? process.argv[3] : path.join(__dirname, 'out', name + '.mp4'); fs.mkdirSync(path.dirname(out), { recursive: true });
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const p = await b.newPage({ viewport: { width: 720, height: 1280 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(`http://localhost:${port}/scene.html?s=${name}`); await p.waitForFunction('window.READY === true', null, { timeout: 30000 }).catch(() => {}); if (errs.length) { console.error('page errors', errs); process.exit(1); }
  const dur = await p.evaluate('window.DUR'); const clip = { x: 0, y: 0, width: 720, height: 1280 };
  if (stillArg > 0) { for (const t of process.argv[stillArg + 1].split(',')) { await p.evaluate(t => window.renderAt(t), +t); await p.screenshot({ path: out.replace(/\.mp4$/, `-${t}.jpg`), type: 'jpeg', quality: 80, clip }); } await b.close(); return; }
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-shortest', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '21', '-preset', 'medium', '-c:a', 'aac', '-b:a', '64k', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const n = Math.round(dur * fps); for (let i = 0; i < n; i++) { await p.evaluate(t => window.renderAt(t), i / fps); const buf = await p.screenshot({ type: 'jpeg', quality: 92, clip }); if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r)); }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close(); console.log('wrote', out, n, 'frames'); })();
