"""Voice for a story script: python3 story_tts.py <stories/slug.json> <out.wav> <timing.json>
Lines are spoken one after another at a natural pace (each line's "gap" is the pause before it). Writes [start, seconds] for each line, which story.html uses to time the pictures and captions."""
import sys, json, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
S = json.load(open(sys.argv[1])); here = __file__.rsplit('/', 1)[0]
k = Kokoro(here + '/voice/kokoro-v1.0.onnx', here + '/voice/voices-v1.0.bin'); sr = 24000
BLEND = {'bf_emma': [('bf_emma', 0.45), ('bf_lily', 0.2), ('af_bella', 0.35)], 'bm_george': [('bm_fable', 0.5), ('bm_george', 0.25), ('am_puck', 0.25)]}
PITCH = 1.035
name = S.get('voice', 'bm_george'); voice = sum(k.get_voice_style(v) * w for v, w in BLEND[name]) if name in BLEND else name

def trim(a, thr=0.012, pad=0.03):
    idx = np.where(np.abs(a) > thr)[0]
    if not len(idx): return a
    a = a[max(0, idx[0] - int(pad * sr)):min(len(a), idx[-1] + int(pad * 3 * sr))].copy()
    n = int(0.012 * sr); a[:n] *= np.linspace(0, 1, n); a[-n:] *= np.linspace(1, 0, n); return a

t, clips, timing = 0.3, [], []
for l in S['lines']:
    a, _ = k.create(l['text'], voice=voice, speed=l.get('speed', S.get('speed', 1.12)), lang='en-gb'); a = trim(a)
    a = np.interp(np.arange(0, len(a), PITCH), np.arange(len(a)), a).astype(np.float32)
    t += l.get('gap', 0.3); clips.append((t, a)); timing.append([round(t, 3), round(len(a) / sr, 3)]); t += len(a) / sr
out = np.zeros(int((t + S.get('tail', 0.9)) * sr), dtype=np.float32)
for st, a in clips: i = int(st * sr); out[i:i + len(a)] += a
sf.write(sys.argv[2], np.clip(out, -1, 1), sr); json.dump(timing, open(sys.argv[3], 'w'))
