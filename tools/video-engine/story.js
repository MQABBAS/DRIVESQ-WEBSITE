// Renders one "rewind" story (stories/<slug>.json, drawn by story.html) to out/<slug>.mp4 at 1080 x 1920.
// node story.js <slug> [--stills t1,t2,...] [--frames-only]   Needs the web server on this folder (see README).
const { chromium } = require('playwright'); const { spawn, spawnSync } = require('child_process'); const fs = require('fs'); const path = require('path');
(async () => { const name = process.argv[2], stillArg = process.argv.indexOf('--stills'), port = process.env.PORT || 8777, fps = 30, D = __dirname, out = path.join(D, 'out', name + '.mp4');
  fs.mkdirSync(path.join(D, 'out'), { recursive: true }); const wav = out.replace(/\.mp4$/, '.voice.wav'), timing = out.replace(/\.mp4$/, '.timing.json'), tmp = out.replace(/\.mp4$/, '.video.mp4'), bed = out.replace(/\.mp4$/, '.bed.wav');
  // the voice comes first: its timing drives the pictures
  if (!(stillArg > 0 && fs.existsSync(timing))) { const r = spawnSync('python3', [path.join(D, 'story_tts.py'), path.join(D, 'stories', name + '.json'), wav, timing], { stdio: ['ignore', 'inherit', 'inherit'] }); if (r.status !== 0) { console.error('voice failed'); process.exit(1); } }
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const p = await b.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 1.5 });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(`http://localhost:${port}/story.html?s=${name}`); await p.waitForFunction('window.READY === true', null, { timeout: 30000 }).catch(() => {}); if (errs.length || !(await p.evaluate('window.READY === true'))) { console.error(name, 'page errors', errs); process.exit(1); }
  const dur = await p.evaluate('window.DUR'), sfx = await p.evaluate('window.SFX'), lines = await p.evaluate('window.LINES');
  if (stillArg > 0) { const dir = process.argv[stillArg + 2] || path.join(D, 'out'); for (const s of process.argv[stillArg + 1].split(',')) { const m = /^L(\d+)([+-][\d.]+)?$/.exec(s), t = m ? lines[+m[1]][0] + (+m[2] || 0) : +s; await p.evaluate(t => window.renderAt(t), t); await p.screenshot({ path: path.join(dir, `${name}-${s}.jpg`), type: 'jpeg', quality: 82 }); } await b.close(); console.log('duration', dur.toFixed(1)); return; }
  const n = Math.round(dur * fps), ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '21', '-preset', 'medium', '-movflags', '+faststart', tmp], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < n; i++) { await p.evaluate(t => window.renderAt(t), i / fps); const buf = await p.screenshot({ type: 'jpeg', quality: 92 }); if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r)); }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close();
  const seed = [...name].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 8; spawnSync('python3', [path.join(D, 'music.py'), String(dur), bed, String(seed)], { stdio: ['ignore', 'pipe', 'inherit'] });
  // sound effects, all made here (nothing copyrighted)
  const FX = { swoosh: ['anoisesrc=d=0.45:c=pink:r=48000:a=0.6', 'highpass=f=500,lowpass=f=6000,afade=t=in:d=0.25:curve=qsin,afade=t=out:st=0.25:d=0.2,volume=0.45'],
    rewind: d => [`aevalsrc='0.35*sin(2*PI*(2200-1500*t/${d})*t)+0.2*sin(2*PI*31*t)*sin(2*PI*900*t)':d=${d}:s=48000`, `tremolo=f=22:d=0.7,afade=t=in:d=0.05,afade=t=out:st=${(d - 0.15).toFixed(2)}:d=0.15,volume=0.4`],
    paper: ['anoisesrc=d=0.3:c=white:r=48000:a=0.5', 'highpass=f=2500,afade=t=in:d=0.1,afade=t=out:st=0.1:d=0.2,volume=0.3'], scratch: ['anoisesrc=d=0.28:c=white:r=48000:a=0.6', 'bandpass=f=3800:w=2500,tremolo=f=30:d=0.9,afade=t=out:st=0.18:d=0.1,volume=0.55'],
    thud: ["aevalsrc='0.9*sin(2*PI*(120-200*t)*t)*exp(-14*t)':d=0.4:s=48000", 'volume=0.6'], ding: ['sine=f=1318:d=0.3:r=48000', 'afade=t=out:st=0.08:d=0.22,volume=0.2'], ding2: ["aevalsrc='0.5*sin(2*PI*1046*t)+0.5*sin(2*PI*1568*t)':d=0.55:s=48000", 'afade=t=out:st=0.1:d=0.45,volume=0.22'] };
  const args = ['-v', 'error', '-y', '-i', tmp, '-i', wav, '-i', bed], parts = [], ins = ['[v]', '[m]'];
  sfx.forEach((s, i) => { const f = typeof FX[s[1]] === 'function' ? FX[s[1]](s[2]) : FX[s[1]]; args.push('-f', 'lavfi', '-i', f[0]); parts.push(`[${i + 3}:a]${f[1]},adelay=${Math.round(s[0] * 1000)}:all=1[s${i}]`); ins.push(`[s${i}]`); });
  parts.push('[1:a]aresample=48000,highpass=f=70,equalizer=f=180:t=q:w=1:g=1.5,equalizer=f=3000:t=q:w=1.5:g=1,deesser=i=0.35,lowpass=f=11000,acompressor=threshold=-22dB:ratio=2:attack=20:release=250:makeup=2,loudnorm=I=-15:TP=-2:LRA=7,aresample=48000,asplit=2[v][vk]',
    '[2:a]aresample=48000,pan=mono|c0=0.5*c0+0.5*c1,volume=0.5[m0]', '[m0][vk]sidechaincompress=threshold=0.02:ratio=5:attack=15:release=400[m]', ins.join('') + `amix=inputs=${ins.length}:normalize=0,alimiter=limit=0.89,apad[a]`);
  args.push('-filter_complex', parts.join(';'), '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest', '-movflags', '+faststart', out);
  const m = spawnSync('ffmpeg', args, { stdio: 'inherit' }); [tmp, wav, bed].forEach(f => fs.rmSync(f, { force: true })); if (m.status !== 0) { console.error(name, 'audio mix failed'); process.exit(1); }
  console.log('wrote', name, n, 'frames,', dur.toFixed(1), 's'); })();
