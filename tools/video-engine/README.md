# DriveSQ video engine

Makes 30-second upright driving-tip videos (720 x 1280, 30 fps) with a British voiceover, for YouTube Shorts, Instagram Reels and TikTok. Each video is drawn in 3D in the browser, captured frame by frame, and joined with the voice track.

## Files

| File | What it does |
|---|---|
| `build-scripts.js` | The list of videos (`V`) and the scene functions. Writes one file per video into `scripts/`, plus `manifest.json` (title, caption and hashtags for posting). |
| `scene.html` | Draws a script: roads, junctions, roundabouts, motorways, vehicles, labels, quiz, rule card, end card. |
| `render.js` | Renders one script to `out/<slug>.mp4` with voice and sound effects. |
| `tts.py` | Speaks the script's `voiceover` lines with a British voice (kokoro-onnx), at the most natural pace that fits. Prints FAST or LONG for a line that had to be rushed: shorten that line. |
| `music.py` | Makes the soft backing track from scratch (nothing copyrighted). |
| `render-all.sh` | Renders every script, three at a time. |
| `sheet.sh` | Writes still frames of chosen scripts for checking. |
| `upload.js` | Sends finished videos into the SQ Studio queue. |

## One-off setup

```
npm install
pip install kokoro-onnx soundfile
mkdir -p voice   # then download kokoro-v1.0.onnx and voices-v1.0.bin into it from
                 # https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/
python3 -m http.server 8777 &   # render.js loads scene.html from this
```

`voice/`, `out/` and `node_modules/` are not committed.

## Making videos

```
node build-scripts.js                                   # rewrite scripts/ and manifest.json
node render.js <slug> /tmp/check/<slug>.mp4 --stills 3,8,12.5,17.5,22   # still frames only
node render.js <slug>                                   # full video with voice, about 2 minutes
bash render-all.sh                                      # everything
node render.js <slug> --audio-only                      # keep the picture, redo voice and music (seconds, not minutes)
node render.js <slug> --no-music                        # voice and chimes only
SQ_INGEST_KEY=... node upload.js <slug> ...             # add to the SQ Studio queue (DriveSQ channel)
SQ_INGEST_KEY=... SQ_CHANNEL="Name" node upload.js ...  # add to another SQ Studio channel
```

Always look at the stills before a full render: the learner car must be in shot and clear of the quiz buttons, and every vehicle the captions mention must be visible.

## Writing a video

Each entry in `V` is: slug, topic tag, scene function, its arguments, three hook lines, the question, three options, the index of the right answer, four explanation lines, and the rule card (title and source).

Coordinates: `z` is forward (north), `x` is to the right. Traffic heading north drives at `x = -1.8` (the UK drives on the left). A path is a list of `[time, x, z]` points; vehicles move at a steady speed between points and ease into and out of stops.

Timing is fixed: story hook 0 to 6.5 s, question and quiz 6.5 to 13.1 s (answer shown at 11.4 s), the answer acted out 13.1 to 25.1 s, end card from 25.4 s.

Quote a Highway Code rule number only when certain of it. Otherwise use a section label such as "Highway Code · Junctions". An instructor should check each rule before a video is posted.

## Long landscape guides

`guide.js` joins the short scenes into long landscape videos (1280 x 720) for YouTube: an intro, each scene as a numbered question (no end card), then an outro, with one music track under the whole video.

```
node guide.js                      # every guide, then guide-complete (all questions in one long video)
node guide.js guide-roundabouts    # one guide
```

- The list of guides and their questions is `GUIDES` at the top of `guide.js`. Add a guide by adding a line there.
- Each part is rendered with `render.js --wide --dir guide-scripts`. A guide is only written if every part rendered without a rushed or cut-off voice line and is exactly the length its script says.
- Output: `out/<slug>.mp4`, a thumbnail `out/<slug>.jpg`, and `guide-manifest.json` (title, caption, hashtags). `upload.js` sends guides the same way as shorts.
- `guide-scripts/` is generated and not committed.

## "Rewind" stories (story.html)

A second format: you make a mistake on your test, the examiner picks up the pen, the video rewinds and shows what went wrong and how to do it properly. It has a dashboard view, the examiner's clipboard, numbered call-outs, a three-step strip and word-by-word captions. Output is 1080 x 1920.

```
python3 stories.py                                        # writes stories/*.json and story-manifest.json from the scripts in stories.py
node story.js <slug> --sheet /tmp/check                   # one frame per spoken line, tiled into <slug>.sheet.jpg
node story.js <slug> --stills L0+0.8,L5+2 /tmp/check     # still frames; L5+2 means 2 seconds into line 5
node story.js <slug>                                      # full video, about 4 minutes
```

Each story is one file in `stories/`. The voice is made first (`story_tts.py`) and its timing drives everything else, so times in a story are written against the spoken lines: `"3"` is the start of line 3, `"3e"` its end, `"3e-0.4"` 0.4 seconds before that. A story has:

- `lines`: what is said, with `caps` (the caption in chunks; `*yellow*`, `!red!`, `+green+`).
- `actors`: vehicles and their paths as `[world second, x, z]`. North is `-z`; traffic heading north drives at `x = -1.6`.
- `timeMap`: which world second is shown at each moment. Going backwards is the rewind; jumping to 100 starts the second, correct run.
- `shots`: `pov` (dashboard), `top` (follows an actor from above) or `fixed`.
- `overlays`: `clip` (clipboard), `rew`, `pill`, `mph`, `ring`, `arrow`, `steps`, `end`.

Worlds are built in `story.html` (`tjunction` so far). An instructor should check the rule in each story before it is posted.

Stories are written in `stories.py`, one `story(...)` call each. A slug must not match one in `manifest.json` or `guide-manifest.json`: the upload would replace that video. Worlds: `tjunction` (stop sign, optional wall) and `straight` (zebra crossing, traffic lights, speed limit sign). Also `roundabout` (four arms, clockwise; use `arc()` in stories.py for paths round it) and `dual` (dual carriageway: lane 1 is x = -5.25, lane 2 is x = -1.75). `node upload.js <slug>` reads the title, caption and hashtags from `story-manifest.json`.

Tone: short lines with a beat between them, said to the viewer in the present tense. Open on the drive, let the learner think it went well ("Perfect, right?"), the examiner picks up the pen, rewind, name the fault, give a two or three step fix, then loop back to the start.
