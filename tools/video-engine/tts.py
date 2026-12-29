"""Voice lines for one script: python3 tts.py <script.json> <out.wav>. Each line is [start, text, seconds allowed].
Every line is read at the most natural pace that fits its slot; silence is trimmed and the ends are faded so nothing clicks."""
import sys, json, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
S = json.load(open(sys.argv[1])); here = __file__.rsplit('/', 1)[0]
k = Kokoro(here + '/voice/kokoro-v1.0.onnx', here + '/voice/voices-v1.0.bin'); sr = 24000
out = np.zeros(int(S['duration'] * sr) + sr, dtype=np.float32)
# Two voices are blended for each narrator: the blend is rounder and smoother than either voice alone.
BLEND = {'bf_emma': [('bf_emma', 0.6), ('bf_isabella', 0.4)], 'bm_george': [('bm_george', 0.6), ('bm_fable', 0.4)]}
name = S.get('voice', 'bm_george'); voice = sum(k.get_voice_style(v) * w for v, w in BLEND[name]) if name in BLEND else name

def trim(a, thr=0.012, pad=0.03):
    idx = np.where(np.abs(a) > thr)[0]
    if not len(idx): return a
    a = a[max(0, idx[0] - int(pad * sr)):min(len(a), idx[-1] + int(pad * 3 * sr))].copy()
    n = int(0.012 * sr); a[:n] *= np.linspace(0, 1, n); a[-n:] *= np.linspace(1, 0, n); return a

for t, text, slot in S.get('voiceover', []):
    for speed in (0.96, 1.02, 1.08, 1.15, 1.25, 1.4):
        a, _ = k.create(text, voice=voice, speed=speed, lang='en-gb'); a = trim(a)
        if len(a) / sr <= slot: break
    else: print('LONG %s %.1fs>%.1fs: %s' % (S.get('slug', ''), len(a) / sr, slot, text), file=sys.stderr)
    if speed > 1.15: print('FAST %s x%.2f: %s' % (S.get('slug', ''), speed, text), file=sys.stderr)
    i = int(t * sr); a = a[:len(out) - i]; out[i:i + len(a)] += a
sf.write(sys.argv[2], np.clip(out, -1, 1), sr)
