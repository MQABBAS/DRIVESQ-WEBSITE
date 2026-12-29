"""Upbeat backing track, made from scratch (no samples, nothing copyrighted): python3 music.py <seconds> <out.wav> [seed].
A bouncy four-chord groove at 112 beats a minute: bass, off-beat chord stabs, a pluck tune, kick, clap and hi-hat.
The seed picks the key, the chord order and the tune, so videos do not all sound the same."""
import sys, numpy as np, soundfile as sf
dur = float(sys.argv[1]); seed = int(sys.argv[3]) if len(sys.argv) > 3 else 0; sr = 44100; n = int(dur * sr)
rng = np.random.default_rng(seed + 11); root = [57, 55, 60, 53, 58, 62, 52, 56][seed % 8]
prog = [[0, 4, 7], [-3, 0, 4], [5, 9, 12], [7, 11, 14]]                           # I vi IV V
if seed % 2: prog = [prog[0], prog[3], prog[1], prog[2]]                          # I V vi IV
hz = lambda m: 440 * 2 ** ((m - 69) / 12); beat = 60 / 112; bar = beat * 4; mix = np.zeros(n + sr)
def add(start, sig, gain):
    s = int(start * sr)
    if s < n: mix[s:s + len(sig)] += gain * sig[:len(mix) - s]
def tone(f, d, decay, shape=0.0):
    t = np.arange(int(d * sr)) / sr; w = np.sin(2 * np.pi * f * t) + shape * np.sign(np.sin(2 * np.pi * f * t)) * 0.3
    return w * np.exp(-t * decay) * np.minimum(1, t / 0.004)
kick = (lambda t: np.sin(2 * np.pi * (48 * t + 9 * (1 - np.exp(-t * 38)))) * np.exp(-t * 16))(np.arange(int(0.3 * sr)) / sr)
hat = (lambda t: rng.standard_normal(len(t)) * np.exp(-t * 90))(np.arange(int(0.06 * sr)) / sr); hat = np.diff(hat, prepend=0)
clap = (lambda t: rng.standard_normal(len(t)) * np.exp(-t * 34) * (1 + np.sin(2 * np.pi * 70 * t) ** 8))(np.arange(int(0.16 * sr)) / sr); clap = np.diff(clap, prepend=0)
tune = rng.integers(0, 3, 16)
for b in range(int(dur / bar) + 1):
    ch = prog[b % 4]; t0 = b * bar; full = b >= 1                                 # first bar is light, then the beat comes in
    for q in range(8):
        tq = t0 + q * beat / 2
        add(tq, tone(hz(root + ch[0] - 24 + (12 if q % 4 == 3 else 0)), 0.26, 9, 0.5), 0.34 if full else 0.2)        # bass
        if q % 2: [add(tq, tone(hz(root + iv), 0.2, 14, 0.4), 0.09) for iv in ch]                                    # off-beat stabs
        add(tq, tone(hz(root + 12 + ch[tune[(b * 8 + q) % 16]]), 0.3, 11), 0.13 if (q + b) % 3 else 0.0)             # pluck tune
        if full: add(tq, hat, 0.05 if q % 2 else 0.03)
    if full:
        for q in range(4): add(t0 + q * beat, kick, 0.5)
        for q in (1, 3): add(t0 + q * beat, clap, 0.07)
mix = mix[:n]; t = np.arange(n) / sr; mix *= np.minimum(1, t / 0.6) * np.minimum(1, (dur - t) / 1.5).clip(0); mix /= max(1e-6, np.abs(mix).max()) * 1.3
sf.write(sys.argv[2], np.stack([mix, mix], 1).astype(np.float32), sr)
