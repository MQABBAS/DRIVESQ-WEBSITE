"""Soft backing track, made from scratch (no samples, nothing copyrighted): python3 music.py <seconds> <out.wav> [seed].
A warm four-chord pad, a light pluck and a soft pulse at 96 beats a minute. The seed picks the key and chord order."""
import sys, numpy as np, soundfile as sf
dur = float(sys.argv[1]); seed = int(sys.argv[3]) if len(sys.argv) > 3 else 0; sr = 44100; n = int(dur * sr); t = np.arange(n) / sr
rng = np.random.default_rng(seed); root = [57, 55, 60, 53][seed % 4]            # A, G, C, F
prog = [[0, 4, 7], [-3, 0, 4], [5, 9, 12], [7, 11, 14]]                          # I vi IV V
if seed % 2: prog = [prog[1], prog[2], prog[0], prog[3]]
hz = lambda m: 440 * 2 ** ((m - 69) / 12); beat = 60 / 96; bar = beat * 4; mix = np.zeros(n)
for b in range(int(dur / bar) + 1):
    ch = prog[b % 4]; s = int(b * bar * sr); e = min(n, s + int(bar * sr))
    if s >= n: break
    tt = t[s:e] - b * bar; env = np.minimum(1, tt / 0.5) * np.minimum(1, (bar - tt) / 0.4).clip(0)
    for iv in ch: f = hz(root + iv); mix[s:e] += 0.16 * env * (np.sin(2 * np.pi * f * tt) + 0.35 * np.sin(2 * np.pi * 2 * f * tt + 0.3) + 0.5 * np.sin(2 * np.pi * f / 2 * tt))
    for q in range(8):                                                            # pluck on the half beats
        ps = s + int(q * beat / 2 * sr); pe = min(n, ps + int(0.45 * sr))
        if ps >= n: break
        pt = np.arange(pe - ps) / sr; f = hz(root + 12 + ch[(q * 2 + b) % 3]); mix[ps:pe] += 0.11 * np.exp(-pt * 9) * np.sin(2 * np.pi * f * pt)
    for q in range(4):                                                            # soft pulse
        ks = s + int(q * beat * sr); ke = min(n, ks + int(0.22 * sr))
        if ks >= n: break
        kt = np.arange(ke - ks) / sr; mix[ks:ke] += 0.34 * np.exp(-kt * 22) * np.sin(2 * np.pi * (52 + 60 * np.exp(-kt * 40)) * kt)
mix *= np.minimum(1, t / 1.2) * np.minimum(1, (dur - t) / 1.5).clip(0); mix /= max(1e-6, np.abs(mix).max()) * 1.4
sf.write(sys.argv[2], np.stack([mix, mix], 1).astype(np.float32), sr)
