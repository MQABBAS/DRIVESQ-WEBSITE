"""Voice lines for one script: python3 tts.py <script.json> <out.wav>. Each line is [start, text, seconds allowed].
Every line is read at the most natural pace that fits its slot; silence is trimmed and the ends are faded so nothing clicks."""
import sys, json, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
S = json.load(open(sys.argv[1])); here = __file__.rsplit('/', 1)[0]
k = Kokoro(here + '/voice/kokoro-v1.0.onnx', here + '/voice/voices-v1.0.bin'); sr = 24000
out = np.zeros(int(S['duration'] * sr) + sr, dtype=np.float32)
# Voices are blended for each narrator: British voices for the accent, plus a livelier voice for energy. Pronunciation stays British (lang en-gb).
BLEND = {'bf_emma': [('bf_emma', 0.45), ('bf_lily', 0.2), ('af_bella', 0.35)], 'bm_george': [('bm_fable', 0.5), ('bm_george', 0.25), ('am_puck', 0.25)]}
PITCH = 1.035   # a touch brighter and quicker: reads as more excited
name = S.get('voice', 'bm_george'); voice = sum(k.get_voice_style(v) * w for v, w in BLEND[name]) if name in BLEND else name

def trim(a, thr=0.012, pad=0.03):
    idx = np.where(np.abs(a) > thr)[0]
    if not len(idx): return a
    a = a[max(0, idx[0] - int(pad * sr)):min(len(a), idx[-1] + int(pad * 3 * sr))].copy()
    n = int(0.012 * sr); a[:n] *= np.linspace(0, 1, n); a[-n:] *= np.linspace(1, 0, n); return a

for t, text, slot in S.get('voiceover', []):
    for speed in (1.04, 1.1, 1.16, 1.24, 1.36):
        a, _ = k.create(text, voice=voice, speed=speed, lang='en-gb'); a = trim(a); a = np.interp(np.arange(0, len(a), PITCH), np.arange(len(a)), a).astype(np.float32)
        if len(a) / sr <= slot: break
    else: print('LONG %s %.1fs>%.1fs: %s' % (S.get('slug', ''), len(a) / sr, slot, text), file=sys.stderr)
    if speed > 1.2: print('FAST %s x%.2f: %s' % (S.get('slug', ''), speed, text), file=sys.stderr)
    i = int(t * sr); a = a[:len(out) - i]; out[i:i + len(a)] += a
sf.write(sys.argv[2], np.clip(out, -1, 1), sr)
