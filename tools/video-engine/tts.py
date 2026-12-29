"""Voice lines for one script: python3 tts.py <script.json> <out.wav>. Each line is [start, text, seconds allowed]; a line that runs long is re-read faster."""
import sys, json, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
S = json.load(open(sys.argv[1])); here = __file__.rsplit('/', 1)[0]
k = Kokoro(here + '/voice/kokoro-v1.0.onnx', here + '/voice/voices-v1.0.bin'); sr = 24000
out = np.zeros(int(S['duration'] * sr) + sr, dtype=np.float32); voice = S.get('voice', 'bm_george')
for t, text, slot in S.get('voiceover', []):
    for speed in (1.08, 1.2, 1.32, 1.45):
        a, _ = k.create(text, voice=voice, speed=speed, lang='en-gb')
        if len(a) / sr <= slot: break
    else: print('LONG %s %.1fs>%.1fs: %s' % (S.get('slug', ''), len(a) / sr, slot, text), file=sys.stderr)
    i = int(t * sr); a = a[:len(out) - i]; out[i:i + len(a)] += a
sf.write(sys.argv[2], np.clip(out, -1, 1), sr)
