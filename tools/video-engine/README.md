# DriveSQ video engine

Renders short vertical (720x1280, 30 fps) 3D road-rule videos from a script file. Each video is one JSON file in `scripts/`: the actors and where they drive, the camera shots, the captions, the quiz, the Highway Code rule card and the end card.

## Make a video

```
npm install
python3 -m http.server 8777 &      # from this folder
node render.js cyclist-overtake     # writes out/cyclist-overtake.mp4
node render.js cyclist-overtake out/x.mp4 --stills 3,12,18   # still frames only, for checking
```

A 30 second video takes about 50 seconds to render. `out/` and `node_modules/` are not committed.

## Script format

- `actors`: `kind` is `learner`, `car`, `van` or `bike`. `z` is distance along the road over time, `x` is position across it. Negative `x` is the left of the road as the driver sees it, so UK traffic drives at about `x = -1.8`.
- `shots`: camera position and look-at point, relative to the actor in `follow`.
- `captions`: `[start, end, text]`. Wrap the word to highlight in `<em>`.
- `quiz`, `gap`, `rule`, `end`: the on-screen cards.

## Rules for scripts

- Every rule quoted must be checked against the current Highway Code before the video is published.
- There is no voice track. Videos are captioned so they work muted; add a voiceover or sound when posting.
- Only a straight two-way road exists so far. Junctions, roundabouts and dual carriageways need new scenes.
