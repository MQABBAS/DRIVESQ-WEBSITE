"""Sound for the DriveSQ night-drive ad: python3 ad_audio.py <out.wav>
Voice (two voices: a narrator and the instructor), a slow piano bed made from scratch, the car and the wind,
distant fireworks from the cliff reveal onwards, and a soft chime on the end card. Nothing sampled, nothing copyrighted."""
import sys, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
here = __file__.rsplit('/', 1)[0] if '/' in __file__ else '.'; SR = 48000; DUR = 45.0; N = int(DUR * SR); rng = np.random.default_rng(27)
k = Kokoro(here + '/voice/kokoro-v1.0.onnx', here + '/voice/voices-v1.0.bin')
VOICES = {'n': [('bf_emma', 0.5), ('bf_lily', 0.2), ('af_bella', 0.3)], 'i': [('bm_fable', 0.5), ('bm_george', 0.3), ('am_puck', 0.2)]}
LINES = [(0.7, 'n', "Her first time driving at night.", 0.95), (4.75, 'i', "Mirrors. Ease off the gas. You've got this.", 0.95), (9.8, 'n', "At Drive S Q, every lesson builds one skill at a time.", 0.98),
         (15.7, 'n', "Calm, patient instructors. Manual, and automatic.", 0.96), (23.7, 'n', "Because steady hands, come from good teaching.", 0.93),
         (33.0, 'n', "Book and confirm your lessons in the Drive S Q app. With free theory and test resources.", 1.02), (41.3, 'n', "Happy New Year, from Drive S Q.", 0.95)]
def lp(x, a):                                   # one-pole low-pass
    y = np.empty_like(x); acc = 0.0
    for i in range(len(x)): acc += a * (x[i] - acc); y[i] = acc
    return y
def put(mix, t, sig, g=1.0):
    i = int(t * SR); j = min(len(mix), i + len(sig))
    if j > i: mix[i:j] += g * sig[:j - i]
voice = np.zeros(N)
for t, who, text, speed in LINES:
    st = sum(k.get_voice_style(v) * w for v, w in VOICES[who]); a, sr = k.create(text, voice=st, speed=speed, lang='en-gb')
    idx = np.where(np.abs(a) > 0.012)[0]; a = a[max(0, idx[0] - 600):idx[-1] + 2400]; a = np.interp(np.arange(0, len(a), sr / SR), np.arange(len(a)), a)
    a = a / (np.max(np.abs(a)) + 1e-6) * 0.8; put(voice, t, a); print(f'{t:5.1f} {who} {len(a) / SR:4.1f}s  ends {t + len(a) / SR:5.1f}  {text}')
# piano: slow broken chords, Am  F  C  G, 66 beats a minute
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def note(m, d, v=1.0):
    t = np.arange(int(d * SR)) / SR; f = hz(m); s = sum(np.sin(2 * np.pi * f * h * t * (1 + 0.0004 * h * h)) * (0.6 ** h) / h for h in range(1, 7))
    return v * s * np.exp(-t * (1.1 + m / 60)) * np.minimum(1, t / 0.006)
music = np.zeros(N + SR * 6); beat = 60 / 66; prog = [[57, 64, 69, 72, 76], [53, 60, 65, 69, 72], [48, 55, 64, 67, 72], [55, 62, 67, 71, 74]]
t = 0.4; bar = 0
while t < DUR - 4:
    ch = prog[bar % 4]; put(music, t, note(ch[0] - 12, 5.5, 0.55))
    for j, ix in enumerate([0, 1, 2, 3, 4, 3, 2, 3]): put(music, t + j * beat / 2, note(ch[ix], 4.0, 0.42 if j else 0.55))
    if bar >= 4: put(music, t + beat * 2, note(ch[4] + (12 if bar % 2 else 7), 4.5, 0.26))
    t += beat * 4; bar += 1
put(music, 40.9, note(69, 6, 0.5)); put(music, 40.9, note(76, 6, 0.4)); put(music, 41.2, note(81, 6, 0.4)); put(music, 41.5, note(88, 6, 0.3))      # end-card chime
# warm strings under the piano: one slow chord per bar, swelling at the cliff reveal
def pad(ms, d, v):
    t = np.arange(int(d * SR)) / SR; env = np.minimum(1, t / 1.6) * np.minimum(1, (d - t) / 1.8); out = np.zeros(len(t))
    for m in ms:
        for det in (-0.07, 0.0, 0.08): f = hz(m + det); out += np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2 * f * t) + 0.12 * np.sin(2 * np.pi * 3 * f * t)
    return v * out * env / (3 * len(ms))
def bell(m, d, v):
    t = np.arange(int(d * SR)) / SR; f = hz(m); return v * (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 5) + 0.25 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 9)) * np.exp(-t * 1.6) * np.minimum(1, t / 0.004)
t = 0.4; bar = 0; tune = [76, 79, 81, 79, 84, 83, 79, 76, 81, 84, 88, 86, 84, 83, 81, 79]
while t < DUR - 2:
    ch = prog[bar % 4]; lift = 1.0 if t < 21 else 1.6; put(music, t, pad([ch[0] - 12, ch[1], ch[2], ch[3]], beat * 4 + 2.2, 0.5 * lift))
    if t > 21: put(music, t, pad([ch[3] + 12, ch[4] + 12], beat * 4 + 2.2, 0.28))
    if bar >= 2:
        for j in range(2): put(music, t + j * beat * 2, bell(tune[(bar * 2 + j) % len(tune)], 3.5, 0.2 if t < 21 else 0.3))
    t += beat * 4; bar += 1
music = music[:N]; wet = np.zeros(N)
for d, g in [(0.113, 0.32), (0.197, 0.24), (0.311, 0.18), (0.477, 0.12), (0.683, 0.08)]: put(wet, d, music, g)
music = music + lp(wet, 0.25)
# the car and the night: a low engine note, road hiss, wind; quieter once the camera leaves the car
tt = np.arange(N) / SR; inside = np.clip(1 - (tt - 22.2) / 3, 0.25, 1) * np.clip(tt / 1.5, 0, 1) * np.clip((DUR - tt) / 4, 0, 1)
eng = (np.sin(2 * np.pi * 46 * tt + 0.6 * np.sin(2 * np.pi * 0.31 * tt)) + 0.5 * np.sin(2 * np.pi * 92 * tt) + 0.25 * np.sin(2 * np.pi * 138 * tt)) * 0.05
hiss = lp(rng.standard_normal(N), 0.12) * 0.05 * (0.8 + 0.2 * np.sin(2 * np.pi * 0.23 * tt)); wind = lp(rng.standard_normal(N), 0.012) * 0.35 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.11 * tt + 1))
amb = (eng + hiss) * inside + wind * np.clip(tt / 2, 0, 1) * (0.5 + 0.5 * np.clip((tt - 22) / 4, 0, 1)) * np.clip((DUR - tt) / 2, 0, 1)
# fireworks, far away: a soft thump and a crackle
fw = np.zeros(N); t = 22.5
while t < DUR - 1.2:
    n = int(0.9 * SR); e = np.arange(n) / SR; th = np.sin(2 * np.pi * (70 + rng.random() * 30) * e * np.exp(-e * 2)) * np.exp(-e * 7); cr = lp(rng.standard_normal(n) * (rng.random(n) > 0.985), 0.5) * np.exp(-e * 3) * 6
    put(fw, t, th * (0.25 + rng.random() * 0.2) + np.roll(cr, int(0.12 * SR)) * 0.06); t += 0.45 + rng.random() * 1.1
fw = lp(fw, 0.18) * np.clip((tt - 22) / 3, 0, 1) * 0.8
# the display up close for the finale: a rising whistle, a bang with body, then crackle
near = np.zeros(N); t = 38.0
while t < DUR - 0.8:
    w = int(0.55 * SR); e = np.arange(w) / SR; f0 = 900 + rng.random() * 500; wh = np.sin(2 * np.pi * (f0 * e + 900 * e * e)) * np.minimum(1, e / 0.1) * np.exp(-((e - 0.45) / 0.2) ** 2) * 0.05
    n = int(1.6 * SR); e = np.arange(n) / SR; bang = np.sin(2 * np.pi * 58 * e * np.exp(-e * 1.5)) * np.exp(-e * 5) + lp(rng.standard_normal(n), 0.35) * np.exp(-e * 9) * 0.8
    cr = rng.standard_normal(n) * (rng.random(n) > 0.992) * np.clip((e - 0.15) * 6, 0, 1) * np.exp(-e * 2.2) * 2.2; g = 0.35 + rng.random() * 0.3
    put(near, t, wh); put(near, t + 0.5, bang * g + lp(cr, 0.6) * 0.16); t += 0.42 + rng.random() * 0.55
fw = fw + near * np.clip((tt - 37.8) / 0.6, 0, 1) * (1 - 0.45 * np.clip((tt - 41) / 1.0, 0, 1))
# duck the music a little under the voice, then mix
env = lp(np.abs(voice), 0.0006); duck = 1 - np.clip(env * 6, 0, 0.5)
music = music / (np.max(np.abs(music)) + 1e-6)
mix = voice * 1.0 + music * 0.5 * duck * np.clip(tt / 2, 0, 1) + amb * 0.4 + fw * 0.5
mix *= np.clip((DUR - tt) / 1.2, 0, 1); mix = np.tanh(mix * 1.15) * 0.92; sf.write(sys.argv[1], np.stack([mix, mix], 1).astype(np.float32), SR); print('wrote', sys.argv[1])
