#!/bin/bash
# Still-frame check: bash sheet.sh <out-dir> <script> [script...] writes one row of 5 frames per script.
D="$1"; shift; mkdir -p "$D"
for s in "$@"; do node render.js "$s" "$D/$s.mp4" --stills 3,8,12.5,17.5,22 2>&1 | tail -2; ffmpeg -v error -y -i "$D/$s-3.jpg" -i "$D/$s-8.jpg" -i "$D/$s-12.5.jpg" -i "$D/$s-17.5.jpg" -i "$D/$s-22.jpg" -filter_complex "hstack=5,scale=1500:-2" "$D/row-$s.jpg"; done
