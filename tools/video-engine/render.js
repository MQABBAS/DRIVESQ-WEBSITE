// Renders one script to an MP4 with voice and sound: node render.js <script-name> [out.mp4] [--stills t1,t2] [--silent]. Needs a web server on this folder (see README).
const { chromium } = require('playwright'); const { spawn, spawnSync } = require('child_process'); const fs = require('fs'); const path = require('path');
(async () => { const name = process.argv[2], stillArg = process.argv.indexOf('--stills'), port = process.env.PORT || 8777, fps = 30, silent = process.argv.includes('--silent');
  const out = process.argv[3] && !process.argv[3].startsWith('--') ? process.argv[3] : path.join(__dirname, 'out', name + '.mp4'); fs.mkdirSync(path.dirname(out), { recursive: true });
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const p = await b.newPage({ viewport: { width: 720, height: 1280 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(`http://localhost:${port}/scene.html?s=${name}`); await p.waitForFunction('window.READY === true', null, { timeout: 30000 }).catch(() => {}); if (errs.length || !(await p.evaluate('window.READY === true'))) { console.error(name, 'page errors', errs); process.exit(1); }
  const dur = await p.evaluate('window.DUR'), sfx = await p.evaluate('window.SFX'), clip = { x: 0, y: 0, width: 720, height: 1280 };
  if (stillArg > 0) { for (const t of process.argv[stillArg + 1].split(',')) { await p.evaluate(t => window.renderAt(t), +t); await p.screenshot({ path: out.replace(/\.mp4$/, `-${t}.jpg`), type: 'jpeg', quality: 80, clip }); } await b.close(); return; }
  const tmp = out.replace(/\.mp4$/, '.video.mp4'), wav = out.replace(/\.mp4$/, '.wav');
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'medium', '-movflags', '+faststart', tmp], { stdio: ['pipe', 'inherit', 'inherit'] });
  const n = Math.round(dur * fps); for (let i = 0; i < n; i++) { await p.evaluate(t => window.renderAt(t), i / fps); const buf = await p.screenshot({ type: 'jpeg', quality: 93, clip }); if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r)); }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close();
  // sound: voice from tts.py, plus countdown ticks, an answer chime and an end chime
  const haveVoice = !silent && spawnSync('python3', [path.join(__dirname, 'tts.py'), path.join(__dirname, 'scripts', name + '.json'), wav], { stdio: ['ignore', 'pipe', 'inherit'] }).status === 0;
  const beeps = []; if (sfx.reveal != null) { for (const k of [3, 2, 1]) beeps.push([sfx.reveal - k, 880, 0.07, 0.25]); beeps.push([sfx.reveal, 1318, 0.28, 0.3], [sfx.reveal + 0.12, 1760, 0.4, 0.25]); } beeps.push([sfx.end, 660, 0.25, 0.2], [sfx.end + 0.18, 990, 0.45, 0.2]);
  const args = ['-v', 'error', '-y', '-i', tmp]; if (haveVoice) args.push('-i', wav); beeps.forEach(q => args.push('-f', 'lavfi', '-i', `sine=f=${q[1]}:d=${q[2]}:r=44100`));
  const off = haveVoice ? 2 : 1, parts = beeps.map((q, i) => `[${i + off}:a]afade=t=out:st=${(q[2] * 0.4).toFixed(2)}:d=${(q[2] * 0.6).toFixed(2)},volume=${q[3]},adelay=${Math.round(q[0] * 1000)}:all=1[b${i}]`);
  const mix = (haveVoice ? '[1:a]aresample=44100,volume=1.5[v];[v]' : '') + beeps.map((_, i) => `[b${i}]`).join('') + `amix=inputs=${beeps.length + (haveVoice ? 1 : 0)}:normalize=0,apad[a]`;
  args.push('-filter_complex', parts.join(';') + ';' + mix, '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-shortest', '-movflags', '+faststart', out);
  const m = spawnSync('ffmpeg', args, { stdio: 'inherit' }); fs.rmSync(tmp, { force: true }); fs.rmSync(wav, { force: true }); if (m.status !== 0) { console.error(name, 'audio mix failed'); process.exit(1); }
  console.log('wrote', name, n, 'frames', haveVoice ? 'with voice' : 'NO VOICE'); })();
